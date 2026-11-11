import { formatThaiDate, isSameDay, startOfDay, toISODate, toMinutes } from "@/lib/datetime";
import { newId } from "@/lib/utils";
import { db } from "@/server/db";
import type {
  BookingItemRow,
  BookingRow,
  BookingStatus,
  CustomerRow,
  PaymentRow,
  PromotionRow,
  ReviewRow,
  ServiceRow,
  StaffRow,
} from "@/server/db/types";
import { buildSlots, findConflicts, type SlotOption } from "@/server/booking/conflict";
import { computePrice, getShopProfile } from "./catalog";
import { sendMessage } from "./chat";
import {
  getBalance,
  getPointSettings,
  maxRedeemable,
  redeemForBooking,
  refundForBooking,
} from "./points";

/** 3.0 จัดการข้อมูลการจองคิว */

export interface BookingDetail extends BookingRow {
  /** บริการทั้งหมดในคิวนี้ (หนึ่งคิวเลือกได้หลายบริการ) */
  items: BookingItemRow[];
  /** บริการหลัก ใช้ตอนต้องแสดงชื่อเดียว */
  service: ServiceRow | null;
  customer: CustomerRow | null;
  staff: StaffRow | null;
  promotion: PromotionRow | null;
  payments: PaymentRow[];
  review: ReviewRow | null;
}

async function hydrate(bookings: BookingRow[]): Promise<BookingDetail[]> {
  const [services, customers, staff, promotions, payments, reviews, items] = await Promise.all([
    db.service.findMany(),
    db.customer.findMany(),
    db.staff.findMany(),
    db.promotion.findMany(),
    db.payment.findMany(),
    db.review.findMany(),
    db.bookingItem.findMany(undefined, { orderBy: [["sortOrder", "asc"]] }),
  ]);

  const serviceMap = new Map(services.map((row) => [row.serviceId, row]));
  const customerMap = new Map(customers.map((row) => [row.custId, row]));
  const staffMap = new Map(staff.map((row) => [row.staffId, row]));
  const promoMap = new Map(promotions.map((row) => [row.promoId, row]));

  return bookings.map((booking) => ({
    ...booking,
    items: items.filter((item) => item.bookingId === booking.bookingId),
    service: serviceMap.get(booking.serviceId) ?? null,
    customer: customerMap.get(booking.custId) ?? null,
    staff: booking.staffId ? (staffMap.get(booking.staffId) ?? null) : null,
    promotion: booking.promotionId ? (promoMap.get(booking.promotionId) ?? null) : null,
    payments: payments.filter((payment) => payment.bookingId === booking.bookingId),
    review: reviews.find((review) => review.bookingId === booking.bookingId) ?? null,
  }));
}

export async function listBookings(where?: Partial<BookingRow>): Promise<BookingDetail[]> {
  await sweepThrottled();
  const rows = await db.booking.findMany(where, {
    orderBy: [
      ["bookingDate", "asc"],
      ["bookingTime", "asc"],
    ],
  });
  return hydrate(rows);
}

export async function getBookingDetail(bookingId: string): Promise<BookingDetail | null> {
  const row = await db.booking.findById(bookingId);
  if (!row) return null;
  return (await hydrate([row]))[0] ?? null;
}

export async function listCustomerBookings(custId: string): Promise<BookingDetail[]> {
  const rows = await db.booking.findMany({ custId }, {
    orderBy: [
      ["bookingDate", "desc"],
      ["bookingTime", "desc"],
    ],
  });
  return hydrate(rows);
}

export async function listPendingRequests(): Promise<BookingDetail[]> {
  return listBookings({ status: "PENDING" });
}

export async function listBookingsOnDate(date: Date): Promise<BookingDetail[]> {
  const all = await listBookings();
  return all.filter((booking) => isSameDay(booking.bookingDate, date));
}

export interface SlotQuery {
  dateISO: string;
  /** บริการที่เลือกไว้ทั้งหมด เวลาที่ใช้คือผลรวมของทุกบริการ */
  serviceIds: string[];
  staffId?: string | null;
}

/** รวมราคาและเวลาของบริการที่เลือกไว้ */
export async function summarizeServices(serviceIds: string[]) {
  const services = await db.service.findMany({ isActive: true });
  const picked = serviceIds
    .map((id) => services.find((service) => service.serviceId === id))
    .filter((service): service is ServiceRow => Boolean(service));

  return {
    services: picked,
    totalPrice: picked.reduce((sum, service) => sum + service.servicePrice, 0),
    totalDuration: picked.reduce((sum, service) => sum + service.durationMin, 0),
  };
}

export async function getSlots({ dateISO, serviceIds, staffId }: SlotQuery): Promise<SlotOption[]> {
  const [summary, shop, bookings, staffList] = await Promise.all([
    summarizeServices(serviceIds),
    getShopProfile(),
    db.booking.findMany(),
    db.staff.findMany({ isActive: true }),
  ]);
  if (summary.services.length === 0) return [];

  const staff = staffId ? staffList.find((row) => row.staffId === staffId) : staffList[0];
  const openTime = staff ? maxTime(shop.openTime, staff.workStart) : shop.openTime;
  const closeTime = staff ? minTime(shop.closeTime, staff.workEnd) : shop.closeTime;

  return buildSlots({
    date: startOfDay(dateISO),
    durationMin: summary.totalDuration,
    openTime,
    closeTime,
    staffId: staff?.staffId ?? null,
    existing: bookings,
    closedWeekdays: closedWeekdaysFrom(shop.closedDays),
  });
}

function maxTime(a: string, b: string) {
  return a > b ? a : b;
}
function minTime(a: string, b: string) {
  return a < b ? a : b;
}

/** แปลงข้อความ "วันอาทิตย์" เป็นเลขวันในสัปดาห์ (0 = อาทิตย์) */
export function closedWeekdaysFrom(closedDays: string): number[] {
  const map: Record<string, number> = {
    อาทิตย์: 0,
    จันทร์: 1,
    อังคาร: 2,
    พุธ: 3,
    พฤหัสบดี: 4,
    ศุกร์: 5,
    เสาร์: 6,
  };
  const found = Object.entries(map)
    .filter(([name]) => closedDays.includes(name))
    .map(([, index]) => index);
  return found.length ? found : [];
}

export interface CreateBookingArgs {
  custId: string;
  /** บริการที่เลือก เลือกได้มากกว่าหนึ่งรายการต่อหนึ่งคิว */
  serviceIds: string[];
  staffId?: string | null;
  promotionId?: string | null;
  bookingDate: string;
  bookingTime: string;
  note?: string | null;
  nailImageUrl?: string | null;
  /** จำนวนแต้มที่ลูกค้าขอใช้แลกส่วนลด */
  pointsUsed?: number;
}

export type BookingResult =
  | { ok: true; booking: BookingRow }
  | { ok: false; error: string };

/** สร้างคำขอจอง พร้อมตรวจคิวซ้อนอีกครั้งฝั่งเซิร์ฟเวอร์ก่อนบันทึก */
export async function createBooking(args: CreateBookingArgs): Promise<BookingResult> {
  const [summary, shop, existing] = await Promise.all([
    summarizeServices(args.serviceIds),
    getShopProfile(),
    db.booking.findMany(),
  ]);

  if (summary.services.length === 0) {
    return { ok: false, error: "กรุณาเลือกบริการอย่างน้อย 1 รายการ" };
  }

  const date = startOfDay(args.bookingDate);
  if (closedWeekdaysFrom(shop.closedDays).includes(date.getDay())) {
    return { ok: false, error: `ร้านปิดทำการ${shop.closedDays}` };
  }

  const staffId = args.staffId ?? (await db.staff.findFirst({ isActive: true }))?.staffId ?? null;

  const conflicts = findConflicts(
    {
      bookingDate: date,
      bookingTime: args.bookingTime,
      durationMin: summary.totalDuration,
      staffId,
    },
    existing,
  );

  if (conflicts.length > 0) {
    return { ok: false, error: "ช่วงเวลานี้มีคิวแล้ว กรุณาเลือกเวลาอื่น" };
  }

  const promotion = args.promotionId ? await db.promotion.findById(args.promotionId) : null;
  const price = computePrice({ servicePrice: summary.totalPrice }, promotion);

  // ส่วนลดจากแต้มสะสม คิดหลังหักโปรโมชัน และต้องไม่ทำให้ยอดติดลบ
  const pointSettings = await getPointSettings();
  const balance = await getBalance(args.custId);
  const pointsToUse = maxRedeemable(
    Math.min(balance, Math.max(0, args.pointsUsed ?? 0)),
    price.total,
    pointSettings,
  );
  const pointDiscount = pointsToUse * pointSettings.pointValueBaht;

  const booking: BookingRow = {
    bookingId: newId("bk"),
    bookingDate: date,
    bookingTime: args.bookingTime,
    durationMin: summary.totalDuration,
    custId: args.custId,
    serviceId: summary.services[0].serviceId,
    staffId,
    promotionId: promotion?.promoId ?? null,
    nailImageUrl: args.nailImageUrl ?? null,
    note: args.note ?? null,
    status: "PENDING",
    basePrice: price.basePrice,
    discount: price.discount + pointDiscount,
    pointsUsed: pointsToUse,
    pointsEarned: 0,
    totalPrice: price.total - pointDiscount,
    // มัดจำต้องไม่เกินยอดสุทธิ (กรณีใช้โปรแล้วยอดเหลือน้อยกว่าค่ามัดจำ)
    depositDue: Math.min(shop.depositAmount, price.total - pointDiscount),
    rejectReason: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const created = await db.booking.create(booking);

  // เก็บทุกบริการที่เลือกไว้เป็นรายการย่อย พร้อมราคาและเวลา ณ วันที่จอง
  for (const [index, service] of summary.services.entries()) {
    await db.bookingItem.create({
      id: newId("bki"),
      bookingId: created.bookingId,
      serviceId: service.serviceId,
      serviceName: service.serviceName,
      unitPrice: service.servicePrice,
      durationMin: service.durationMin,
      sortOrder: index,
      createdAt: new Date(),
    });
  }

  if (pointsToUse > 0) await redeemForBooking(args.custId, created.bookingId, pointsToUse);
  return { ok: true, booking: created };
}

export async function setBookingStatus(
  bookingId: string,
  status: BookingStatus,
  rejectReason?: string | null,
): Promise<BookingRow> {
  return db.booking.update(bookingId, {
    status,
    rejectReason: rejectReason ?? null,
    updatedAt: new Date(),
  });
}

export async function rescheduleBooking(
  bookingId: string,
  bookingDate: string,
  bookingTime: string,
): Promise<BookingResult> {
  const booking = await db.booking.findById(bookingId);
  if (!booking) return { ok: false, error: "ไม่พบรายการจอง" };

  const existing = await db.booking.findMany();
  const conflicts = findConflicts(
    {
      bookingDate: startOfDay(bookingDate),
      bookingTime,
      durationMin: booking.durationMin,
      staffId: booking.staffId,
      ignoreBookingId: bookingId,
    },
    existing,
  );
  if (conflicts.length > 0) return { ok: false, error: "เวลาใหม่ชนกับคิวอื่น" };

  const updated = await db.booking.update(bookingId, {
    bookingDate: startOfDay(bookingDate),
    bookingTime,
    status: "RESCHEDULED",
    updatedAt: new Date(),
  });
  return { ok: true, booking: updated };
}

export interface DayAvailability {
  /** YYYY-MM-DD */
  date: string;
  closed: boolean;
  past: boolean;
  /** จำนวนรอบที่ยังว่าง */
  free: number;
  /** จำนวนรอบทั้งหมดของวันนั้น */
  total: number;
  /** จำนวนคิวของผู้ใช้คนนี้เองในวันนั้น */
  mine: number;
}

/**
 * สรุปสถานะรายวันทั้งเดือน ใช้ระบายสถานะลงบนปฏิทินหน้าจองคิว
 * ให้ลูกค้าเห็นตั้งแต่ก่อนกดว่าวันไหนเต็ม วันไหนว่างกี่รอบ และวันไหนตัวเองมีคิวอยู่แล้ว
 */
export async function monthAvailability(
  monthISO: string,
  serviceIds: string[],
  custId?: string,
): Promise<DayAvailability[]> {
  const [summary, shop, bookings] = await Promise.all([
    summarizeServices(serviceIds),
    getShopProfile(),
    db.booking.findMany(),
  ]);
  if (summary.services.length === 0) return [];

  const closedWeekdays = closedWeekdaysFrom(shop.closedDays);
  const staff = await db.staff.findFirst({ isActive: true });
  const openTime = staff ? maxTime(shop.openTime, staff.workStart) : shop.openTime;
  const closeTime = staff ? minTime(shop.closeTime, staff.workEnd) : shop.closeTime;

  const [year, month] = monthISO.split("-").map((part) => Number.parseInt(part, 10));
  const daysInMonth = new Date(year, month, 0).getDate();
  const now = new Date();
  const today = startOfDay(now);

  const result: DayAvailability[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month - 1, day);
    const closed = closedWeekdays.includes(date.getDay());
    const past = date.getTime() < today.getTime();
    const mine = custId
      ? bookings.filter(
          (booking) =>
            booking.custId === custId &&
            isSameDay(booking.bookingDate, date) &&
            booking.status !== "CANCELLED" &&
            booking.status !== "REJECTED",
        ).length
      : 0;

    if (closed || past) {
      result.push({ date: toISODate(date), closed, past, free: 0, total: 0, mine });
      continue;
    }

    const slots = buildSlots({
      date,
      durationMin: summary.totalDuration,
      openTime,
      closeTime,
      staffId: staff?.staffId ?? null,
      existing: bookings,
      now,
      closedWeekdays,
    });

    result.push({
      date: toISODate(date),
      closed,
      past,
      free: slots.filter((slot) => slot.available).length,
      total: slots.length,
      mine,
    });
  }

  return result;
}

/**
 * วันแรกที่ยังจองได้จริง ใช้เป็นค่าตั้งต้นของหน้าจองคิว
 * ถ้าวันนี้ร้านปิด หรือเลยเวลาจนไม่เหลือรอบให้จองแล้ว จะข้ามไปวันถัดไปให้อัตโนมัติ
 * ผู้ใช้จะได้ไม่เปิดหน้าจองมาเจอ "ไม่มีรอบให้บริการ" แล้วต้องไล่กดหาวันเอง
 */
export async function nextBookableDate(now: Date = new Date()): Promise<string> {
  const [shop, services] = await Promise.all([getShopProfile(), db.service.findMany({ isActive: true })]);
  const closed = closedWeekdaysFrom(shop.closedDays);
  const shortest = Math.min(60, ...services.map((service) => service.durationMin));
  const latestStart = toMinutes(shop.closeTime) - shortest;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const cursor = startOfDay(now);
  for (let offset = 0; offset < 30; offset += 1) {
    const day = new Date(cursor);
    day.setDate(day.getDate() + offset);

    if (closed.includes(day.getDay())) continue;
    // วันนี้ต้องยังเหลือเวลาพอให้เริ่มงานอย่างน้อยหนึ่งรอบ
    // เผื่อเวลาให้ลูกค้ากรอกฟอร์มอย่างน้อยครึ่งชั่วโมงก่อนรอบสุดท้ายของวัน
    if (offset === 0 && nowMinutes + 30 >= latestStart) continue;
    return toISODate(day);
  }

  return toISODate(cursor);
}

/** ใช้บนหน้าปฏิทินของเจ้าของร้าน */
export async function bookingsGroupedByDate(
  bookings: BookingDetail[],
): Promise<Record<string, BookingDetail[]>> {
  return bookings.reduce<Record<string, BookingDetail[]>>((acc, booking) => {
    const key = toISODate(booking.bookingDate);
    (acc[key] ??= []).push(booking);
    return acc;
  }, {});
}

/* ------------------------------------------------------------------------ */
/* เส้นตายมัดจำ                                                              */
/* ผังงานฝั่งลูกค้า: "ส่งสลิปภายในเวลาที่กำหนดหรือไม่" → ถ้าไม่ ระบบยกเลิกรายการจอง */
/* ------------------------------------------------------------------------ */

/** เส้นตายส่งสลิป = เวลาที่กดจอง + จำนวนชั่วโมงที่ตั้งไว้ในข้อมูลร้าน */
export function depositDeadline(createdAt: Date, depositHours: number): Date {
  return new Date(createdAt.getTime() + depositHours * 60 * 60 * 1000);
}

/** เวลาที่เหลือก่อนหมดเขตส่งสลิป (นาที) ติดลบแปลว่าเลยกำหนดแล้ว */
export function minutesLeftForDeposit(createdAt: Date, depositHours: number, now = new Date()) {
  return Math.round((depositDeadline(createdAt, depositHours).getTime() - now.getTime()) / 60000);
}

/**
 * ยกเลิกคิวที่รอมัดจำและเลยกำหนดส่งสลิปแล้วให้อัตโนมัติ
 * คืนแต้มที่ใช้ไป และแจ้งเหตุผลเข้าห้องแชตของลูกค้า
 */
export async function sweepExpiredDeposits(now: Date = new Date()): Promise<number> {
  const shop = await getShopProfile();
  const hours = shop.depositHours;
  if (hours <= 0) return 0;

  const waiting = await db.booking.findMany({ status: "PENDING" });
  let cancelled = 0;

  for (const booking of waiting) {
    if (booking.depositDue <= 0) continue;
    if (depositDeadline(booking.createdAt, hours).getTime() > now.getTime()) continue;

    // ส่งสลิปมาแล้วและยังไม่ถูกปฏิเสธ ถือว่าทำตามเงื่อนไขแล้ว
    const slip = await db.payment.findFirst({ bookingId: booking.bookingId, kind: "DEPOSIT" });
    if (slip && slip.status !== "REJECTED") continue;

    const reason = `ไม่ได้รับสลิปมัดจำภายใน ${hours} ชั่วโมง ระบบจึงยกเลิกคิวอัตโนมัติ`;
    await setBookingStatus(booking.bookingId, "CANCELLED", reason);
    await refundForBooking(booking.bookingId);
    await sendMessage({
      custId: booking.custId,
      bookingId: booking.bookingId,
      sender: "SHOP",
      text: `คิววันที่ ${formatThaiDate(booking.bookingDate)} เวลา ${booking.bookingTime} น. ถูกยกเลิกแล้วค่ะ เพราะ${reason} จองเข้ามาใหม่ได้ตลอดนะคะ`,
    });
    cancelled += 1;
  }

  return cancelled;
}

let lastSweepAt = 0;

/** เรียกจาก listBookings ให้เส้นตายทำงานเองโดยไม่ต้องตั้ง cron อย่างมากนาทีละครั้ง */
async function sweepThrottled(): Promise<void> {
  const now = Date.now();
  if (now - lastSweepAt < 60_000) return;
  lastSweepAt = now;
  try {
    await sweepExpiredDeposits(new Date(now));
  } catch {
    // เส้นตายทำงานไม่ได้ ต้องไม่ทำให้หน้าที่กำลังเปิดอยู่พัง
  }
}
