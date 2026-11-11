import { z } from "zod";

/** 2.0 จัดการข้อมูลบริการและราคา (Master Data / Price List) */
export const serviceSchema = z.object({
  serviceId: z.string().optional(),
  serviceName: z.string().min(2, "กรุณากรอกชื่อบริการ").max(80),
  category: z.string().min(1, "กรุณาเลือกหรือกรอกหมวดหมู่").max(40),
  servicePrice: z.coerce.number().int().min(0, "ราคาต้องไม่ติดลบ").max(100000),
  durationMin: z.coerce.number().int().min(15, "ขั้นต่ำ 15 นาที").max(480),
  extraCharge: z.coerce.number().int().min(0).max(100000).default(0),
  description: z.string().max(300).optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  gallery: z.array(z.string()).max(6, "ใส่รูปเพิ่มเติมได้ไม่เกิน 6 รูป").default([]),
  isActive: z.coerce.boolean().default(true),
});

/** โปรโมชัน: เลือกใช้ตอนจอง และเพิ่มได้จากหน้าแอดมิน/เจ้าของร้าน */
export const promotionSchema = z
  .object({
    promoId: z.string().optional(),
    title: z.string().min(3, "กรุณากรอกชื่อโปรโมชัน").max(100),
    description: z.string().max(300).optional().nullable(),
    code: z
      .string()
      .max(20)
      .regex(/^[A-Za-z0-9_-]*$/, "โค้ดใช้ได้เฉพาะ A-Z 0-9 - _")
      .optional()
      .nullable(),
    discountType: z.enum(["PERCENT", "AMOUNT"]),
    discountValue: z.coerce.number().int().min(1, "ส่วนลดต้องมากกว่า 0"),
    bannerUrl: z.string().optional().nullable(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "รูปแบบวันที่ไม่ถูกต้อง"),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "รูปแบบวันที่ไม่ถูกต้อง"),
    isActive: z.coerce.boolean().default(true),
  })
  .refine((value) => value.endDate >= value.startDate, {
    message: "วันสิ้นสุดต้องไม่ก่อนวันเริ่ม",
    path: ["endDate"],
  })
  .refine((value) => value.discountType !== "PERCENT" || value.discountValue <= 100, {
    message: "ส่วนลดแบบเปอร์เซ็นต์ต้องไม่เกิน 100",
    path: ["discountValue"],
  });

export const staffSchema = z.object({
  staffId: z.string().optional(),
  staffName: z.string().min(2, "กรุณากรอกชื่อช่าง").max(80),
  type: z.string().min(1).max(40),
  category: z.string().min(1).max(80),
  workStart: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
  workEnd: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
  isActive: z.coerce.boolean().default(true),
});

export const shopProfileSchema = z.object({
  shopName: z.string().min(2).max(80),
  tagline: z.string().max(120).optional().nullable(),
  openDays: z.string().min(2).max(60),
  closedDays: z.string().min(1).max(60),
  openTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
  closeTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
  address: z.string().min(3).max(200),
  instagram: z.string().max(80).optional().nullable(),
  phone: z.string().max(20).optional().nullable(),
  depositAmount: z.coerce.number().int().min(0).max(10000),
  depositHours: z.coerce.number().int().min(1).max(168),
  addressNote: z.string().max(120).optional().nullable(),
  mapUrl: z.string().max(300).optional().nullable(),
  lineUrl: z.string().max(300).optional().nullable(),
  bahtPerPoint: z.coerce.number().int().min(1).max(10000),
  pointValueBaht: z.coerce.number().int().min(1).max(1000),
});

export type ServiceInput = z.infer<typeof serviceSchema>;
export type PromotionInput = z.infer<typeof promotionSchema>;
export type StaffInput = z.infer<typeof staffSchema>;
