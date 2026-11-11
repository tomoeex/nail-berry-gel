import bcrypt from "bcryptjs";
import { newId } from "@/lib/utils";
import { db } from "@/server/db";
import type { CustomerRow, Role, SecurityLogRow } from "@/server/db/types";

/** 1.0 จัดการข้อมูลสมาชิกและสิทธิ์ + 2FA/OTP + Security Log */

const OTP_TTL_SECONDS = Number(process.env.OTP_TTL_SECONDS ?? 300);
const OTP_DEV_MODE = (process.env.OTP_CHANNEL ?? "dev") === "dev";

export async function findByUsername(username: string): Promise<CustomerRow | null> {
  return db.customer.findFirst({ username: username.trim().toLowerCase() });
}

export async function getCustomer(custId: string): Promise<CustomerRow | null> {
  return db.customer.findById(custId);
}

export async function listUsers(): Promise<CustomerRow[]> {
  return db.customer.findMany(undefined, { orderBy: [["createdAt", "desc"]] });
}

export async function registerCustomer(input: {
  name: string;
  username: string;
  password: string;
  phone: string;
  email?: string | null;
}): Promise<{ ok: true; customer: CustomerRow } | { ok: false; error: string }> {
  const username = input.username.trim().toLowerCase();
  if (await findByUsername(username)) {
    return { ok: false, error: "ชื่อผู้ใช้นี้ถูกใช้แล้ว" };
  }

  const customer = await db.customer.create({
    custId: newId("usr"),
    username,
    password: await bcrypt.hash(input.password, 10),
    role: "CUSTOMER",
    name: input.name.trim(),
    email: input.email?.trim() || null,
    phone: input.phone.trim(),
    avatarUrl: null,
    isActive: true,
    createdAt: new Date(),
  });

  return { ok: true, customer };
}

export async function checkPassword(customer: CustomerRow, password: string): Promise<boolean> {
  return bcrypt.compare(password, customer.password);
}

export async function updateProfile(
  custId: string,
  data: { name: string; phone: string; email?: string | null },
): Promise<CustomerRow> {
  return db.customer.update(custId, {
    name: data.name.trim(),
    phone: data.phone.trim(),
    email: data.email?.trim() || null,
  });
}

export async function setRole(custId: string, role: Role): Promise<CustomerRow> {
  return db.customer.update(custId, { role });
}

export async function setActive(custId: string, isActive: boolean): Promise<CustomerRow> {
  return db.customer.update(custId, { isActive });
}

/* ------------------------------ OTP / 2FA ------------------------------- */

export interface OtpIssueResult {
  expiresAt: Date;
  /** แสดงรหัสบนหน้าจอเฉพาะโหมด dev (ของจริงต้องส่งผ่าน SMS / WhatsApp) */
  devCode?: string;
}

export async function issueOtp(custId: string, purpose = "LOGIN"): Promise<OtpIssueResult> {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000);

  await db.otpCode.create({
    id: newId("otp"),
    custId,
    codeHash: await bcrypt.hash(code, 8),
    purpose,
    expiresAt,
    consumedAt: null,
    createdAt: new Date(),
  });

  return { expiresAt, devCode: OTP_DEV_MODE ? code : undefined };
}

export async function verifyOtp(
  custId: string,
  code: string,
  purpose = "LOGIN",
): Promise<boolean> {
  const codes = await db.otpCode.findMany({ custId, purpose }, {
    orderBy: [["createdAt", "desc"]],
    take: 5,
  });

  for (const row of codes) {
    if (row.consumedAt) continue;
    if (row.expiresAt.getTime() < Date.now()) continue;
    if (await bcrypt.compare(code, row.codeHash)) {
      await db.otpCode.update(row.id, { consumedAt: new Date() });
      return true;
    }
  }
  return false;
}

/* ---------------------------- Security Log ------------------------------ */

export async function logSecurity(input: {
  custId?: string | null;
  username?: string | null;
  action: string;
  detail?: string | null;
  success?: boolean;
  ip?: string | null;
  userAgent?: string | null;
}): Promise<void> {
  await db.securityLog.create({
    id: newId("log"),
    custId: input.custId ?? null,
    username: input.username ?? null,
    action: input.action,
    detail: input.detail ?? null,
    ip: input.ip ?? null,
    userAgent: input.userAgent ?? null,
    success: input.success ?? true,
    createdAt: new Date(),
  });
}

export async function listSecurityLogs(take = 100): Promise<SecurityLogRow[]> {
  return db.securityLog.findMany(undefined, { orderBy: [["createdAt", "desc"]], take });
}
