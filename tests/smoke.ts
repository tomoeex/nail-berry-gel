/**
 * ชุดทดสอบย่อสำหรับตรรกะหลักของระบบ (รันด้วย: npm run test:smoke)
 * ครอบคลุม: ตรวจคิวซ้อน (Simple Booking Algorithm), คำนวณส่วนลดโปรโมชัน,
 * สร้างคำขอจอง, OTP 2 ชั้น และรายงานสรุปสถิติ
 */
import assert from "node:assert/strict";
import { toISODate } from "../src/lib/datetime";
import { findConflicts, overlaps, rangeOf } from "../src/server/booking/conflict";
import { db } from "../src/server/db";
import { computePrice, listSelectablePromotions, listServices } from "../src/server/services/catalog";
import {
  createBooking,
  depositDeadline,
  getSlots,
  sweepExpiredDeposits,
} from "../src/server/services/bookings";
import { issueOtp, verifyOtp } from "../src/server/services/accounts";
import { dashboardSummary } from "../src/server/services/reports";
import { submitDepositSlip } from "../src/server/services/payments";
import {
  adjustPoints,
  earnForBooking,
  getBalance,
  maxRedeemable,
  pointsFromAmount,
} from "../src/server/services/points";

let passed = 0;
async function test(name: string, fn: () => Promise<void> | void) {
  await fn();
  passed += 1;
  console.log(`  ok  ${name}`);
}

async function main() {
  console.log("ทดสอบตรรกะหลักของระบบจองคิวร้านทำเล็บ\n");

  await test("ช่วงเวลาที่คาบเกี่ยวกันถือว่าชนกัน", () => {
    assert.equal(overlaps(rangeOf("10:00", 60), rangeOf("10:30", 60)), true);
    assert.equal(overlaps(rangeOf("10:00", 60), rangeOf("11:00", 60)), false);
  });

  await test("findConflicts ข้ามคิวที่ถูกปฏิเสธหรือยกเลิก", async () => {
    const bookings = await db.booking.findMany();
    const target = bookings[0];
    const conflicts = findConflicts(
      {
        bookingDate: target.bookingDate,
        bookingTime: target.bookingTime,
        durationMin: target.durationMin,
        staffId: target.staffId,
      },
      bookings,
    );
    assert.ok(conflicts.length >= 1, "ควรเจอคิวเดิมที่เวลาเดียวกัน");

    const ignored = findConflicts(
      {
        bookingDate: target.bookingDate,
        bookingTime: target.bookingTime,
        durationMin: target.durationMin,
        staffId: target.staffId,
        ignoreBookingId: target.bookingId,
      },
      bookings,
    );
    assert.equal(ignored.length, 0, "ต้องไม่นับคิวของตัวเองตอนเลื่อนนัด");
  });

  await test("คำนวณส่วนลดโปรโมชันทั้งแบบ % และจำนวนเงิน", async () => {
    const services = await listServices(true);
    const pvc = services.find((item) => item.serviceId === "svc_pvc")!;
    const promotions = await listSelectablePromotions();
    const percent = promotions.find((promo) => promo.code === "BIRTH10")!;
    const amount = promotions.find((promo) => promo.code === "REVIEW20")!;

    assert.deepEqual(computePrice(pvc, percent).total, 108);
    assert.deepEqual(computePrice(pvc, amount).total, 100);
    assert.deepEqual(computePrice(pvc, null).total, 120);
  });

  await test("โปรโมชันที่ปิดใช้งานต้องไม่ถูกเสนอให้ลูกค้า", async () => {
    const promotions = await listSelectablePromotions();
    assert.equal(promotions.some((promo) => promo.code === "OPEN15"), false);
  });

  await test("getSlots ไม่คืนช่วงเวลาที่ชนกับคิวเดิม", async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const slots = await getSlots({ dateISO: toISODate(tomorrow), serviceIds: ["svc_gel"] });
    assert.ok(slots.length > 0, "ควรมีช่วงเวลาให้เลือก");
    const taken = slots.find((slot) => slot.time === "14:00");
    if (taken) assert.equal(taken.available, false, "14:00 มีคิว PVC อยู่แล้ว");
  });

  await test("จองซ้ำช่วงเวลาเดิมต้องถูกปฏิเสธ", async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const first = await createBooking({
      custId: "usr_kawisara",
      serviceIds: ["svc_gel"],
      bookingDate: toISODate(tomorrow),
      bookingTime: "10:00",
    });
    assert.equal(first.ok, true);

    const second = await createBooking({
      custId: "usr_wilairat",
      serviceIds: ["svc_gel"],
      bookingDate: toISODate(tomorrow),
      bookingTime: "10:30",
    });
    assert.equal(second.ok, false, "คิว 10:30 ต้องชนกับ 10:00 ที่ยาว 60 นาที");
  });

  await test("ปิดร้านวันอาทิตย์ จองไม่ได้", async () => {
    const sunday = new Date();
    sunday.setDate(sunday.getDate() + ((7 - sunday.getDay()) % 7 || 7));
    const result = await createBooking({
      custId: "usr_kawisara",
      serviceIds: ["svc_gel"],
      bookingDate: toISODate(sunday),
      bookingTime: "11:00",
    });
    assert.equal(result.ok, false);
  });

  await test("จองพร้อมโปรโมชันคำนวณยอดสุทธิถูกต้อง", async () => {
    const day = new Date();
    day.setDate(day.getDate() + 3);
    const result = await createBooking({
      custId: "usr_narisara",
      serviceIds: ["svc_pvc"],
      promotionId: "promo_birthday",
      bookingDate: toISODate(day),
      bookingTime: "10:00",
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.booking.basePrice, 120);
      assert.equal(result.booking.discount, 12);
      assert.equal(result.booking.totalPrice, 108);
      assert.equal(result.booking.status, "PENDING");
    }
  });

  await test("OTP ใช้ได้ครั้งเดียวและรหัสผิดต้องไม่ผ่าน", async () => {
    const otp = await issueOtp("usr_kawisara", "LOGIN");
    assert.ok(otp.devCode, "โหมด dev ต้องคืนรหัสมาให้");
    assert.equal(await verifyOtp("usr_kawisara", "000000", "LOGIN"), false);
    assert.equal(await verifyOtp("usr_kawisara", otp.devCode!, "LOGIN"), true);
    assert.equal(await verifyOtp("usr_kawisara", otp.devCode!, "LOGIN"), false);
  });

  await test("รายงานสรุปสถิติคืนค่าครบ 6 เดือน", async () => {
    const summary = await dashboardSummary();
    assert.equal(summary.monthly.length, 6);
    assert.ok(summary.totalBookings > 0);
    assert.ok(summary.popular.length > 0);
  });

  await test("แต้มสะสม: คำนวณแต้มและเพดานการใช้ถูกต้อง", () => {
    const settings = { bahtPerPoint: 100, pointValueBaht: 10 };
    assert.equal(pointsFromAmount(840, settings), 8);
    assert.equal(pointsFromAmount(99, settings), 0);
    // มี 22 แต้ม แต่ยอดเหลือ 150 บาท จึงใช้ได้มากสุด 15 แต้ม
    assert.equal(maxRedeemable(22, 150, settings), 15);
    assert.equal(maxRedeemable(5, 1000, settings), 5);
  });

  await test("แต้มสะสม: ยอดคงเหลือตรงกับรายการที่บันทึก", async () => {
    const before = await getBalance("usr_kawisara");
    assert.equal(before, 14, "ตั้งต้น 12 (ย้ายจาก LINE) + 1 + 1");

    await adjustPoints({
      custId: "usr_kawisara",
      points: 5,
      note: "ทดสอบปรับแต้ม",
      createdBy: "usr_owner",
    });
    assert.equal(await getBalance("usr_kawisara"), before + 5);
  });

  await test("แต้มสะสม: ให้แต้มตอนปิดงานครั้งเดียวเท่านั้น", async () => {
    const first = await earnForBooking("bk_1005");
    assert.equal(first, 1, "ยอด 140 บาท = 1 แต้ม");
    const second = await earnForBooking("bk_1005");
    assert.equal(second, 1, "เรียกซ้ำต้องไม่ให้แต้มเพิ่ม");
  });

  await test("จองพร้อมใช้แต้ม ยอดสุทธิลดลงและแต้มถูกหัก", async () => {
    const day = new Date();
    day.setDate(day.getDate() + 5);
    const balanceBefore = await getBalance("usr_kawisara");

    const result = await createBooking({
      custId: "usr_kawisara",
      serviceIds: ["svc_gel"],
      bookingDate: toISODate(day),
      bookingTime: "11:00",
      pointsUsed: 10,
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.booking.pointsUsed, 10);
      assert.equal(result.booking.totalPrice, 40, "140 - (10 แต้ม x 10 บาท)");
      assert.equal(await getBalance("usr_kawisara"), balanceBefore - 10);
    }
  });

  await test("เลือกได้หลายบริการในคิวเดียว รวมราคาและเวลาถูกต้อง", async () => {
    const day = new Date();
    day.setDate(day.getDate() + 6);

    // ล้างสีเจล 50 (30 นาที) + ทาสีเจล 140 (60 นาที) = 190 บาท 90 นาที
    const result = await createBooking({
      custId: "usr_wilairat",
      serviceIds: ["svc_remove", "svc_gel"],
      bookingDate: toISODate(day),
      bookingTime: "10:00",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.booking.basePrice, 190);
    assert.equal(result.booking.totalPrice, 190);
    assert.equal(result.booking.durationMin, 90);

    const items = await db.bookingItem.findMany({ bookingId: result.booking.bookingId });
    assert.equal(items.length, 2, "ต้องบันทึกรายการย่อยครบทุกบริการ");

    // คิวยาว 90 นาที ดังนั้นเวลา 11:00 ต้องชนกับคิวนี้
    const clash = await createBooking({
      custId: "usr_narisara",
      serviceIds: ["svc_gel"],
      bookingDate: toISODate(day),
      bookingTime: "11:00",
    });
    assert.equal(clash.ok, false, "ต้องกันคิวตามเวลารวมของทุกบริการ");
  });

  await test("เลยกำหนดส่งสลิปมัดจำแล้วระบบยกเลิกคิวให้เอง", async () => {
    const day = new Date();
    day.setDate(day.getDate() + 9);
    while (day.getDay() === 0) day.setDate(day.getDate() + 1);

    const result = await createBooking({
      custId: "usr_kawisara",
      serviceIds: ["svc_gel"],
      bookingDate: toISODate(day),
      bookingTime: "13:00",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;

    const shop = await db.shopProfile.findById("shop");
    assert.ok(shop);
    const bookingId = result.booking.bookingId;

    // ยังไม่ถึงกำหนด ต้องไม่ถูกยกเลิก
    await sweepExpiredDeposits(new Date());
    assert.equal((await db.booking.findById(bookingId))?.status, "PENDING");

    // ขยับเวลาไปหลังเส้นตาย
    const past = depositDeadline(result.booking.createdAt, shop.depositHours);
    await sweepExpiredDeposits(new Date(past.getTime() + 60_000));

    const cancelled = await db.booking.findById(bookingId);
    assert.equal(cancelled?.status, "CANCELLED", "ต้องยกเลิกคิวที่ไม่ส่งสลิปตามกำหนด");
    assert.match(String(cancelled?.rejectReason), /สลิปมัดจำ/);

    const notice = await db.message.findFirst({ bookingId, sender: "SHOP" });
    assert.ok(notice, "ต้องส่งข้อความแจ้งลูกค้าเมื่อระบบยกเลิกคิว");
  });

  await test("ส่งสลิปแล้วระบบต้องไม่ยกเลิกคิวแม้เลยกำหนด", async () => {
    const day = new Date();
    day.setDate(day.getDate() + 10);
    while (day.getDay() === 0) day.setDate(day.getDate() + 1);

    const result = await createBooking({
      custId: "usr_kawisara",
      serviceIds: ["svc_gel"],
      bookingDate: toISODate(day),
      bookingTime: "14:00",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;

    const bookingId = result.booking.bookingId;
    await submitDepositSlip(bookingId, "/uploads/slip-test.jpg", result.booking.depositDue);

    const shop = await db.shopProfile.findById("shop");
    assert.ok(shop);
    const past = depositDeadline(result.booking.createdAt, shop.depositHours);
    await sweepExpiredDeposits(new Date(past.getTime() + 60_000));

    assert.equal((await db.booking.findById(bookingId))?.status, "PENDING");
  });

  console.log(`\nผ่านทั้งหมด ${passed} ชุดทดสอบ`);
}

main().catch((error) => {
  console.error("\nทดสอบไม่ผ่าน:", error);
  process.exit(1);
});
