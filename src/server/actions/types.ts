import type { ZodError } from "zod";

export interface ActionState {
  ok?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string[]>;
  /** ใช้ส่งค่าช่วยเหลือกลับหน้าจอ เช่น รหัส OTP ในโหมด dev */
  hint?: string;
}

export const idleState: ActionState = {};

export function fromZodError(error: ZodError): ActionState {
  const flat = error.flatten();
  return {
    ok: false,
    error: "ข้อมูลที่กรอกยังไม่ถูกต้อง",
    fieldErrors: flat.fieldErrors as Record<string, string[]>,
  };
}

export function fail(message: string): ActionState {
  return { ok: false, error: message };
}

export function succeed(message?: string, hint?: string): ActionState {
  return { ok: true, message, hint };
}
