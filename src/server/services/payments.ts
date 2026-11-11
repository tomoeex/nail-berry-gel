import { isSameDay } from "@/lib/datetime";
import { newId } from "@/lib/utils";
import { db } from "@/server/db";
import type { PaymentMethod, PaymentRow } from "@/server/db/types";
import { getBookingDetail, listBookings, type BookingDetail } from "./bookings";
import { earnForBooking } from "./points";

/** 4.0 จัดการข้อมูลการชำระเงินและแจ้งเตือน */

export async function getBookingPayments(bookingId: string): Promise<PaymentRow[]> {
  return db.payment.findMany({ bookingId }, { orderBy: [["createdAt", "asc"]] });
}

export async function submitDepositSlip(
  bookingId: string,
  slipUrl: string,
  amount: number,
): Promise<PaymentRow> {
  const existing = await db.payment.findFirst({ bookingId, kind: "DEPOSIT" });
  if (existing) {
    return db.payment.update(existing.paymentId, {
      slipUrl,
      amount,
      status: "PENDING",
      verifiedAt: null,
      verifiedBy: null,
    });
  }

  return db.payment.create({
    paymentId: newId("pay"),
    bookingId,
    kind: "DEPOSIT",
    amount,
    method: "QR",
    slipUrl,
    status: "PENDING",
    verifiedBy: null,
    verifiedAt: null,
    createdAt: new Date(),
  });
}

export async function verifyPayment(
  paymentId: string,
  decision: "VERIFIED" | "REJECTED",
  verifiedBy: string,
): Promise<PaymentRow> {
  return db.payment.update(paymentId, {
    status: decision,
    verifiedBy,
    verifiedAt: new Date(),
  });
}

/** บันทึกยอดคงเหลือหน้าร้านแล้วปิดงาน (สถานะ COMPLETED) */
export async function recordBalance(
  bookingId: string,
  amount: number,
  method: PaymentMethod,
  verifiedBy: string,
): Promise<PaymentRow> {
  const payment = await db.payment.create({
    paymentId: newId("pay"),
    bookingId,
    kind: "BALANCE",
    amount,
    method,
    slipUrl: null,
    status: "VERIFIED",
    verifiedBy,
    verifiedAt: new Date(),
    createdAt: new Date(),
  });

  await db.booking.update(bookingId, { status: "COMPLETED", updatedAt: new Date() });
  // ปิดงานแล้วให้แต้มสะสมอัตโนมัติ
  await earnForBooking(bookingId);
  return payment;
}

export function paidAmount(booking: BookingDetail): number {
  return booking.payments
    .filter((payment) => payment.status === "VERIFIED")
    .reduce((sum, payment) => sum + payment.amount, 0);
}

export function outstandingAmount(booking: BookingDetail): number {
  return Math.max(0, booking.totalPrice - paidAmount(booking));
}

/** รายการที่ต้องตรวจสลิป + รายการที่รอเก็บยอดหน้าร้าน */
export async function paymentWorklist() {
  const bookings = await listBookings();
  const awaitingSlip = bookings.filter((booking) =>
    booking.payments.some((payment) => payment.kind === "DEPOSIT" && payment.status === "PENDING"),
  );
  const awaitingBalance = bookings.filter(
    (booking) =>
      (booking.status === "CONFIRMED" || booking.status === "RESCHEDULED") &&
      outstandingAmount(booking) > 0,
  );
  return { awaitingSlip, awaitingBalance };
}

export async function dailyCashSummary(date: Date = new Date()) {
  const bookings = await listBookings();
  const today = bookings.filter((booking) => isSameDay(booking.bookingDate, date));
  const received = today.reduce((sum, booking) => sum + paidAmount(booking), 0);
  const expected = today
    .filter((booking) => booking.status !== "REJECTED" && booking.status !== "CANCELLED")
    .reduce((sum, booking) => sum + booking.totalPrice, 0);

  return {
    bookings: today.length,
    pending: today.filter((booking) => booking.status === "PENDING").length,
    received,
    expected,
    outstanding: Math.max(0, expected - received),
  };
}

export async function bookingWithPayments(bookingId: string) {
  return getBookingDetail(bookingId);
}
