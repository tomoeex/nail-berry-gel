import { z } from "zod";

/** 1.0 จัดการข้อมูลสมาชิกและสิทธิ์ */
export const registerSchema = z
  .object({
    name: z.string().min(2, "กรุณากรอกชื่อ-นามสกุล").max(100),
    username: z
      .string()
      .min(4, "ชื่อผู้ใช้อย่างน้อย 4 ตัวอักษร")
      .max(30)
      .regex(/^[a-zA-Z0-9._-]+$/, "ใช้ได้เฉพาะ a-z 0-9 . _ -"),
    email: z.string().email("รูปแบบอีเมลไม่ถูกต้อง").optional().or(z.literal("")),
    phone: z
      .string()
      .regex(/^0\d{8,9}$/, "เบอร์โทรต้องขึ้นต้นด้วย 0 และมี 9-10 หลัก"),
    password: z.string().min(8, "รหัสผ่านอย่างน้อย 8 ตัวอักษร").max(72),
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "รหัสผ่านทั้งสองช่องไม่ตรงกัน",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  username: z.string().min(1, "กรุณากรอกชื่อผู้ใช้"),
  password: z.string().min(1, "กรุณากรอกรหัสผ่าน"),
});

export const otpSchema = z.object({
  username: z.string().min(1),
  code: z
    .string()
    .regex(/^\d{6}$/, "รหัส OTP ต้องเป็นตัวเลข 6 หลัก"),
});

export const profileSchema = z.object({
  name: z.string().min(2, "กรุณากรอกชื่อ-นามสกุล").max(100),
  phone: z.string().regex(/^0\d{8,9}$/, "เบอร์โทรต้องขึ้นต้นด้วย 0 และมี 9-10 หลัก"),
  email: z.string().email("รูปแบบอีเมลไม่ถูกต้อง").optional().or(z.literal("")),
});

export const roleSchema = z.object({
  custId: z.string().min(1),
  role: z.enum(["CUSTOMER", "OWNER", "ADMIN"]),
});

export const toggleUserSchema = z.object({
  custId: z.string().min(1),
  isActive: z.coerce.boolean(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

/** ร้านปรับแต้มให้ลูกค้า เช่น ย้ายแต้มเดิมจากบัตร LINE */
export const adjustPointsSchema = z.object({
  custId: z.string().min(1),
  points: z.coerce.number().int().refine((value) => value !== 0, "กรุณาระบุจำนวนแต้ม"),
  note: z.string().min(2, "กรุณาระบุเหตุผล").max(200),
});
