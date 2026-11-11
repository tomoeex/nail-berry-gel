import { newId } from "@/lib/utils";
import { db } from "@/server/db";
import type { PointTransactionRow, PointType } from "@/server/db/types";
import { getShopProfile } from "./catalog";

/**
 * ระบบสะสมแต้ม
 * --------------------------------------------------------------------------
 * ย้ายมาจากบัตรสะสมแต้มที่ร้านใช้ผ่าน LINE เดิม
 * กติกา (แก้ได้ที่หน้า "ข้อมูลร้าน" ของแอดมิน):
 *   - รับแต้ม : ทุก bahtPerPoint บาทที่จ่ายจริง = 1 แต้ม ตัดเศษทิ้ง ให้ตอนปิดงาน
 *   - ใช้แต้ม : 1 แต้ม = ส่วนลด pointValueBaht บาท ใช้ตอนจองคิว
 * ยอดคงเหลือคำนวณจากผลรวมรายการทั้งหมด จึงตรวจสอบย้อนหลังได้ทุกแต้ม
 */

export interface PointSettings {
  bahtPerPoint: number;
  pointValueBaht: number;
}

export async function getPointSettings(): Promise<PointSettings> {
  const shop = await getShopProfile();
  return {
    bahtPerPoint: Math.max(1, shop.bahtPerPoint),
    pointValueBaht: Math.max(1, shop.pointValueBaht),
  };
}

export async function listTransactions(custId: string): Promise<PointTransactionRow[]> {
  return db.pointTransaction.findMany({ custId }, { orderBy: [["createdAt", "desc"]] });
}

export async function getBalance(custId: string): Promise<number> {
  const rows = await db.pointTransaction.findMany({ custId });
  return rows.reduce((sum, row) => sum + row.points, 0);
}

/** ยอดแต้มของลูกค้าหลายคนพร้อมกัน (ใช้กับตารางสมาชิก) */
export async function getBalances(): Promise<Map<string, number>> {
  const rows = await db.pointTransaction.findMany();
  const map = new Map<string, number>();
  for (const row of rows) map.set(row.custId, (map.get(row.custId) ?? 0) + row.points);
  return map;
}

async function record(input: {
  custId: string;
  type: PointType;
  points: number;
  bookingId?: string | null;
  note?: string | null;
  createdBy?: string | null;
}): Promise<PointTransactionRow> {
  return db.pointTransaction.create({
    id: newId("pt"),
    custId: input.custId,
    bookingId: input.bookingId ?? null,
    type: input.type,
    points: input.points,
    note: input.note ?? null,
    createdBy: input.createdBy ?? null,
    createdAt: new Date(),
  });
}

/** คำนวณแต้มที่จะได้จากยอดเงินที่จ่ายจริง */
export function pointsFromAmount(amount: number, settings: PointSettings): number {
  return Math.floor(Math.max(0, amount) / settings.bahtPerPoint);
}

/** ให้แต้มตอนปิดงาน (เรียกครั้งเดียวต่อการจอง) */
export async function earnForBooking(bookingId: string): Promise<number> {
  const booking = await db.booking.findById(bookingId);
  if (!booking) return 0;

  const already = await db.pointTransaction.findFirst({ bookingId, type: "EARN" });
  if (already) return already.points;

  const settings = await getPointSettings();
  const points = pointsFromAmount(booking.totalPrice, settings);
  if (points <= 0) return 0;

  await record({
    custId: booking.custId,
    bookingId,
    type: "EARN",
    points,
    note: "รับแต้มจากการใช้บริการ",
  });
  await db.booking.update(bookingId, { pointsEarned: points });
  return points;
}

/** หักแต้มตอนจองคิว คืนค่าเป็นจำนวนแต้มที่ใช้จริง */
export async function redeemForBooking(
  custId: string,
  bookingId: string,
  points: number,
): Promise<number> {
  if (points <= 0) return 0;
  const balance = await getBalance(custId);
  const used = Math.min(points, balance);
  if (used <= 0) return 0;

  await record({
    custId,
    bookingId,
    type: "REDEEM",
    points: -used,
    note: "ใช้แต้มแลกส่วนลดตอนจองคิว",
  });
  return used;
}

/** คืนแต้มเมื่อคิวถูกยกเลิกหรือถูกปฏิเสธ */
export async function refundForBooking(bookingId: string): Promise<number> {
  const booking = await db.booking.findById(bookingId);
  if (!booking || booking.pointsUsed <= 0) return 0;

  const refunded = await db.pointTransaction.findFirst({ bookingId, type: "ADJUST" });
  if (refunded) return 0;

  await record({
    custId: booking.custId,
    bookingId,
    type: "ADJUST",
    points: booking.pointsUsed,
    note: "คืนแต้มจากคิวที่ถูกยกเลิก",
  });
  return booking.pointsUsed;
}

/** ร้านปรับแต้มเอง เช่น ย้ายแต้มเดิมจากบัตร LINE */
export async function adjustPoints(input: {
  custId: string;
  points: number;
  note: string;
  createdBy: string;
}): Promise<PointTransactionRow> {
  return record({
    custId: input.custId,
    type: "ADJUST",
    points: input.points,
    note: input.note,
    createdBy: input.createdBy,
  });
}

/** จำนวนแต้มสูงสุดที่ใช้ได้กับยอดเงินนี้ (ส่วนลดต้องไม่เกินยอดสุทธิ) */
export function maxRedeemable(
  balance: number,
  payable: number,
  settings: PointSettings,
): number {
  return Math.max(0, Math.min(balance, Math.floor(payable / settings.pointValueBaht)));
}

export const POINT_TYPE_LABEL: Record<PointType, string> = {
  EARN: "รับแต้ม",
  REDEEM: "ใช้แต้ม",
  ADJUST: "ปรับโดยร้าน",
};
