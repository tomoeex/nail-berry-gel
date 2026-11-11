import { z } from "zod";

/** 4.0 จัดการข้อมูลการชำระเงินและแจ้งเตือน */
export const uploadSlipSchema = z.object({
  bookingId: z.string().min(1),
  slipUrl: z.string().min(1, "กรุณาแนบหลักฐานการโอน"),
  amount: z.coerce.number().int().min(1),
});

export const verifyPaymentSchema = z.object({
  paymentId: z.string().min(1),
  decision: z.enum(["VERIFIED", "REJECTED"]),
  rejectReason: z.string().trim().max(300).optional(),
});

export const recordBalanceSchema = z.object({
  bookingId: z.string().min(1),
  amount: z.coerce.number().int().min(0, "ยอดเงินต้องไม่ติดลบ"),
  method: z.enum(["CASH", "TRANSFER", "QR"]).default("CASH"),
});

export const sendMessageSchema = z.object({
  custId: z.string().min(1),
  bookingId: z.string().optional().nullable(),
  text: z.string().max(1000).optional().nullable(),
  imageUrl: z.string().optional().nullable(),
});
