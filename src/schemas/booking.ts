import { z } from "zod";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "รูปแบบวันที่ไม่ถูกต้อง");

const timeOfDay = z
  .string()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "รูปแบบเวลาไม่ถูกต้อง");

export const createBookingSchema = z.object({
  serviceIds: z
    .array(z.string().min(1))
    .min(1, "กรุณาเลือกบริการอย่างน้อย 1 รายการ")
    .max(10, "เลือกได้ไม่เกิน 10 รายการต่อหนึ่งคิว"),
  staffId: z.string().optional().nullable(),
  promotionId: z
    .string()
    .optional()
    .nullable()
    .transform((value) => (value ? value : null)),
  bookingDate: isoDate,
  bookingTime: timeOfDay,
  note: z.string().max(500, "รายละเอียดยาวเกิน 500 ตัวอักษร").optional().nullable(),
  nailImageUrl: z.string().optional().nullable(),
  pointsUsed: z.coerce.number().int().min(0).max(100000).optional(),
  slipUrl: z.string().optional().nullable(),
});

export const rescheduleBookingSchema = z.object({
  bookingId: z.string().min(1),
  bookingDate: isoDate,
  bookingTime: timeOfDay,
});

export const decideBookingSchema = z.object({
  bookingId: z.string().min(1),
  decision: z.enum(["CONFIRMED", "REJECTED"]),
  rejectReason: z.string().max(200).optional().nullable(),
});

export const reviewSchema = z.object({
  bookingId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  reviewText: z.string().min(5, "กรุณาเขียนรีวิวอย่างน้อย 5 ตัวอักษร").max(500),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type DecideBookingInput = z.infer<typeof decideBookingSchema>;
