"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { newId } from "@/lib/utils";
import { currentUser, requireRole, requireUser, STAFF_ROLES } from "@/lib/guard";
import {
  createBookingSchema,
  decideBookingSchema,
  rescheduleBookingSchema,
  reviewSchema,
} from "@/schemas/booking";
import { recordBalanceSchema, uploadSlipSchema, verifyPaymentSchema } from "@/schemas/payment";
import { db } from "@/server/db";
import {
  createBooking,
  getSlots,
  monthAvailability,
  rescheduleBooking,
  setBookingStatus,
} from "@/server/services/bookings";
import { recordBalance, submitDepositSlip, verifyPayment } from "@/server/services/payments";
import { sendMessage } from "@/server/services/chat";
import { refundForBooking } from "@/server/services/points";
import { saveUpload } from "@/server/storage";
import { fail, fromZodError, succeed, type ActionState } from "./types";

/** ดึงช่วงเวลาว่างแบบ real-time ให้หน้าจอจอง */
export async function fetchSlotsAction(
  dateISO: string,
  serviceIds: string[],
  staffId?: string | null,
) {
  if (!dateISO || serviceIds.length === 0) return [];
  return getSlots({ dateISO, serviceIds, staffId: staffId || undefined });
}

/** สถานะรายวันทั้งเดือน ใช้ระบายปฏิทินหน้าจองคิว */
export async function fetchMonthAvailabilityAction(monthISO: string, serviceIds: string[]) {
  if (!monthISO || serviceIds.length === 0) return [];
  const user = await currentUser();
  return monthAvailability(monthISO, serviceIds, user?.id);
}

/** ลูกค้าสร้างคำขอจองคิว (3.0) */
export async function createBookingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await currentUser();
  if (!user) return fail("กรุณาเข้าสู่ระบบก่อนทำการจอง");

  const parsed = createBookingSchema.safeParse({
    serviceIds: String(formData.get("serviceIds") ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean),
    staffId: formData.get("staffId") || null,
    promotionId: formData.get("promotionId") || null,
    bookingDate: formData.get("bookingDate"),
    bookingTime: formData.get("bookingTime"),
    note: formData.get("note"),
    nailImageUrl: formData.get("nailImageUrl"),
    pointsUsed: formData.get("pointsUsed"),
    slipUrl: formData.get("slipUrl"),
  });
  if (!parsed.success) return fromZodError(parsed.error);

  let nailImageUrl: string | null = null;
  if (parsed.data.nailImageUrl) {
    const upload = await saveUpload(parsed.data.nailImageUrl, "nail");
    if (!upload.ok) return fail(upload.error ?? "อัปโหลดรูปลายเล็บไม่สำเร็จ");
    nailImageUrl = upload.url ?? null;
  }

  const result = await createBooking({
    custId: user.id,
    serviceIds: parsed.data.serviceIds,
    staffId: parsed.data.staffId ?? null,
    promotionId: parsed.data.promotionId,
    bookingDate: parsed.data.bookingDate,
    bookingTime: parsed.data.bookingTime,
    note: parsed.data.note ?? null,
    nailImageUrl,
    pointsUsed: parsed.data.pointsUsed ?? 0,
  });
  if (!result.ok) return fail(result.error);

  if (parsed.data.slipUrl) {
    const slip = await saveUpload(parsed.data.slipUrl, "slip");
    if (slip.ok && slip.url) {
      await submitDepositSlip(result.booking.bookingId, slip.url, result.booking.depositDue);
    }
  }

  await sendMessage({
    custId: user.id,
    bookingId: result.booking.bookingId,
    sender: "CUSTOMER",
    text: `ขอจองคิว ${parsed.data.bookingDate} เวลา ${parsed.data.bookingTime} ค่ะ/ครับ`,
  });

  revalidatePath("/owner/requests");
  revalidatePath("/me/bookings");
  redirect(`/booking/${result.booking.bookingId}/receipt`);
}

/** ลูกค้าแนบสลิปมัดจำภายหลัง */
export async function uploadSlipAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = uploadSlipSchema.safeParse({
    bookingId: formData.get("bookingId"),
    slipUrl: formData.get("slipUrl"),
    amount: formData.get("amount"),
  });
  if (!parsed.success) return fromZodError(parsed.error);

  const booking = await db.booking.findById(parsed.data.bookingId);
  if (!booking || booking.custId !== user.id) return fail("ไม่พบรายการจองของคุณ");

  const upload = await saveUpload(parsed.data.slipUrl, "slip");
  if (!upload.ok || !upload.url) return fail(upload.error ?? "อัปโหลดสลิปไม่สำเร็จ");

  await submitDepositSlip(booking.bookingId, upload.url, parsed.data.amount);
  revalidatePath(`/booking/${booking.bookingId}/receipt`);
  revalidatePath("/owner/payments");
  return succeed("ส่งหลักฐานการโอนเรียบร้อยแล้ว รอร้านตรวจสอบ");
}

/** ลูกค้ายกเลิกคิวของตัวเอง */
export async function cancelBookingAction(bookingId: string): Promise<ActionState> {
  const user = await requireUser();
  const booking = await db.booking.findById(bookingId);
  if (!booking || booking.custId !== user.id) return fail("ไม่พบรายการจองของคุณ");
  if (booking.status === "COMPLETED") return fail("รายการนี้ให้บริการไปแล้ว");

  await setBookingStatus(bookingId, "CANCELLED");
  await refundForBooking(bookingId);
  revalidatePath("/me/bookings");
  revalidatePath("/owner/requests");
  return succeed("ยกเลิกคิวเรียบร้อยแล้ว");
}

/** เจ้าของร้านอนุมัติหรือปฏิเสธคำขอจอง */
export async function decideBookingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(STAFF_ROLES);
  const parsed = decideBookingSchema.safeParse({
    bookingId: formData.get("bookingId"),
    decision: formData.get("decision"),
    rejectReason: formData.get("rejectReason"),
  });
  if (!parsed.success) return fromZodError(parsed.error);

  const booking = await db.booking.findById(parsed.data.bookingId);
  if (!booking) return fail("ไม่พบรายการจอง");

  await setBookingStatus(booking.bookingId, parsed.data.decision, parsed.data.rejectReason);
  if (parsed.data.decision === "REJECTED") await refundForBooking(booking.bookingId);
  await sendMessage({
    custId: booking.custId,
    bookingId: booking.bookingId,
    sender: "SHOP",
    text:
      parsed.data.decision === "CONFIRMED"
        ? "ยืนยันคิวเรียบร้อยแล้วค่ะ แล้วเจอกันนะคะ"
        : `ขออภัยค่ะ ไม่สามารถรับคิวนี้ได้ ${parsed.data.rejectReason ?? ""}`.trim(),
  });

  revalidatePath("/owner/requests");
  revalidatePath("/owner/calendar");
  revalidatePath("/me/bookings");
  return succeed(
    parsed.data.decision === "CONFIRMED" ? "ยืนยันคิวเรียบร้อย" : "ปฏิเสธคำขอจองแล้ว",
  );
}

/** เลื่อนนัด (ตรวจคิวซ้อนซ้ำอีกครั้ง) */
export async function rescheduleBookingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(STAFF_ROLES);
  const parsed = rescheduleBookingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  const result = await rescheduleBooking(
    parsed.data.bookingId,
    parsed.data.bookingDate,
    parsed.data.bookingTime,
  );
  if (!result.ok) return fail(result.error);

  await sendMessage({
    custId: result.booking.custId,
    bookingId: result.booking.bookingId,
    sender: "SHOP",
    text: `ขอเลื่อนนัดเป็นวันที่ ${parsed.data.bookingDate} เวลา ${parsed.data.bookingTime} นะคะ`,
  });

  revalidatePath("/owner/calendar");
  revalidatePath("/me/bookings");
  return succeed("เลื่อนนัดเรียบร้อยแล้ว");
}

/** เจ้าของร้านตรวจสลิปมัดจำ */
export async function verifyPaymentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole(STAFF_ROLES);
  const parsed = verifyPaymentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  const payment = await verifyPayment(parsed.data.paymentId, parsed.data.decision, user.id);
  const booking = await db.booking.findById(payment.bookingId);

  if (booking) {
    if (parsed.data.decision === "VERIFIED") {
      // ผังงานฝั่งเจ้าของร้าน: สลิปถูกต้อง → กดยืนยันเพื่อ Lock คิวในปฏิทิน
      if (booking.status === "PENDING") {
        await setBookingStatus(booking.bookingId, "CONFIRMED");
      }
      await sendMessage({
        custId: booking.custId,
        bookingId: booking.bookingId,
        sender: "SHOP",
        text: "ตรวจสลิปมัดจำเรียบร้อยแล้วค่ะ ล็อกคิวในปฏิทินให้แล้วนะคะ",
      });
    } else {
      // สลิปไม่ถูกต้อง → ยกเลิกคิวพร้อมแจ้งเหตุผล
      const reason = parsed.data.rejectReason?.trim() || "สลิปมัดจำไม่ถูกต้อง";
      await setBookingStatus(booking.bookingId, "CANCELLED", reason);
      await refundForBooking(booking.bookingId);
      await sendMessage({
        custId: booking.custId,
        bookingId: booking.bookingId,
        sender: "SHOP",
        text: `ขออภัยค่ะ ตรวจสลิปมัดจำแล้วไม่ผ่าน (${reason}) จึงขอยกเลิกคิวนี้ก่อนนะคะ ส่งสลิปใหม่แล้วจองเข้ามาได้เลยค่ะ`,
      });
    }
  }

  revalidatePath("/owner/payments");
  revalidatePath("/owner/calendar");
  revalidatePath("/owner/requests");
  revalidatePath("/me/bookings");
  return succeed(
    parsed.data.decision === "VERIFIED"
      ? "ยืนยันยอดมัดจำและล็อกคิวในปฏิทินแล้ว"
      : "ปฏิเสธสลิปและยกเลิกคิวพร้อมแจ้งเหตุผลแล้ว",
  );
}

/** บันทึกยอดคงเหลือหน้าร้านและปิดงาน */
export async function recordBalanceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole(STAFF_ROLES);
  const parsed = recordBalanceSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  await recordBalance(parsed.data.bookingId, parsed.data.amount, parsed.data.method, user.id);
  revalidatePath("/owner/payments");
  revalidatePath("/owner");
  revalidatePath("/admin/reports");
  return succeed("บันทึกยอดรับเงินและปิดงานเรียบร้อย");
}

/** ลูกค้ารีวิวหลังรับบริการ */
export async function createReviewAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = reviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  const booking = await db.booking.findById(parsed.data.bookingId);
  if (!booking || booking.custId !== user.id) return fail("ไม่พบรายการจองของคุณ");
  if (booking.status !== "COMPLETED") return fail("รีวิวได้เมื่อรับบริการเสร็จแล้ว");

  const existing = await db.review.findFirst({ bookingId: booking.bookingId });
  if (existing) return fail("รายการนี้รีวิวไปแล้ว");

  await db.review.create({
    reviewId: newId("rev"),
    bookingId: booking.bookingId,
    custId: user.id,
    reviewText: parsed.data.reviewText,
    rating: parsed.data.rating,
    discount: 0,
    createdAt: new Date(),
  });

  revalidatePath("/me/bookings");
  return succeed("ขอบคุณสำหรับรีวิวค่ะ");
}
