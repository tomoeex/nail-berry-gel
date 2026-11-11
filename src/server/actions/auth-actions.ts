"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/lib/auth";
import { homeForRole } from "@/lib/guard";
import { loginSchema, otpSchema, profileSchema, registerSchema } from "@/schemas/account";
import {
  checkPassword,
  findByUsername,
  getCustomer,
  issueOtp,
  logSecurity,
  registerCustomer,
  updateProfile,
} from "@/server/services/accounts";
import { fail, fromZodError, succeed, type ActionState } from "./types";

const PENDING_COOKIE = "nb_pending_login";
const DEV_CODE_COOKIE = "nb_dev_otp";
const PENDING_TTL = 60 * 5;
const NEXT_COOKIE = "nb_after_login";

/** รับเฉพาะเส้นทางภายในเว็บ กัน open redirect ไปเว็บอื่น */
function safeNext(value: FormDataEntryValue | string | null | undefined): string | null {
  const path = typeof value === "string" ? value.trim() : "";
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  return path;
}

async function requestMeta() {
  const list = await headers();
  return {
    ip: list.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    userAgent: list.get("user-agent"),
  };
}

/** ขั้นที่ 1: ตรวจชื่อผู้ใช้และรหัสผ่าน แล้วส่ง OTP */
export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  const meta = await requestMeta();
  const customer = await findByUsername(parsed.data.username);
  const nextPath = safeNext(formData.get("next"));

  if (!customer || !(await checkPassword(customer, parsed.data.password))) {
    await logSecurity({
      username: parsed.data.username,
      action: "LOGIN_FAILED",
      detail: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง",
      success: false,
      ...meta,
    });
    return fail("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
  }

  if (!customer.isActive) {
    await logSecurity({
      custId: customer.custId,
      username: customer.username,
      action: "LOGIN_BLOCKED",
      detail: "บัญชีถูกระงับการใช้งาน",
      success: false,
      ...meta,
    });
    return fail("บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ");
  }

  const otp = await issueOtp(customer.custId, "LOGIN");
  const jar = await cookies();
  jar.set(PENDING_COOKIE, customer.custId, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: PENDING_TTL,
    path: "/",
  });
  if (otp.devCode) {
    jar.set(DEV_CODE_COOKIE, otp.devCode, { sameSite: "lax", maxAge: PENDING_TTL, path: "/" });
  }

  await logSecurity({
    custId: customer.custId,
    username: customer.username,
    action: "OTP_ISSUED",
    detail: "ออกรหัส OTP สำหรับเข้าสู่ระบบ",
    ...meta,
  });

  if (nextPath) {
    jar.set(NEXT_COOKIE, nextPath, { sameSite: "lax", maxAge: PENDING_TTL, path: "/" });
  } else {
    jar.delete(NEXT_COOKIE);
  }

  redirect("/login/otp");
}

/** ขั้นที่ 2: ตรวจ OTP แล้วออก session */
export async function verifyOtpAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const jar = await cookies();
  const custId = jar.get(PENDING_COOKIE)?.value;
  if (!custId) return fail("หมดเวลายืนยันตัวตน กรุณาเข้าสู่ระบบใหม่");

  const customer = await getCustomer(custId);
  if (!customer) return fail("ไม่พบบัญชีผู้ใช้");

  const parsed = otpSchema.safeParse({
    username: customer.username,
    code: String(formData.get("code") ?? ""),
  });
  if (!parsed.success) return fromZodError(parsed.error);

  try {
    await signIn("credentials", { custId, code: parsed.data.code, redirect: false });
  } catch {
    return fail("รหัส OTP ไม่ถูกต้องหรือหมดอายุแล้ว");
  }

  const nextPath = safeNext(jar.get(NEXT_COOKIE)?.value);
  jar.delete(PENDING_COOKIE);
  jar.delete(DEV_CODE_COOKIE);
  jar.delete(NEXT_COOKIE);
  // กลับไปหน้าที่กดมาก่อนถูกเด้งมาเข้าสู่ระบบ เช่น หน้าจองคิว
  redirect(nextPath ?? homeForRole(customer.role));
}

/** ขอรหัสใหม่ */
export async function resendOtpAction(): Promise<ActionState> {
  const jar = await cookies();
  const custId = jar.get(PENDING_COOKIE)?.value;
  if (!custId) return fail("หมดเวลายืนยันตัวตน กรุณาเข้าสู่ระบบใหม่");

  const otp = await issueOtp(custId, "LOGIN");
  if (otp.devCode) {
    jar.set(DEV_CODE_COOKIE, otp.devCode, { sameSite: "lax", maxAge: PENDING_TTL, path: "/" });
  }
  return succeed("ส่งรหัสใหม่เรียบร้อยแล้ว", otp.devCode);
}

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  const result = await registerCustomer({
    name: parsed.data.name,
    username: parsed.data.username,
    password: parsed.data.password,
    phone: parsed.data.phone,
    email: parsed.data.email || null,
  });
  if (!result.ok) return fail(result.error);

  await logSecurity({
    custId: result.customer.custId,
    username: result.customer.username,
    action: "REGISTER",
    detail: "สมัครสมาชิกใหม่",
  });

  const nextPath = safeNext(formData.get("next"));
  redirect(
    nextPath ? `/login?registered=1&next=${encodeURIComponent(nextPath)}` : "/login?registered=1",
  );
}

export async function updateProfileAction(
  custId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  await updateProfile(custId, {
    name: parsed.data.name,
    phone: parsed.data.phone,
    email: parsed.data.email || null,
  });
  return succeed("บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว");
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}
