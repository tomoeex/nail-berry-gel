"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/guard";
import { roleSchema, toggleUserSchema } from "@/schemas/account";
import { logSecurity, setActive, setRole } from "@/server/services/accounts";
import { fail, fromZodError, succeed, type ActionState } from "./types";

/** 1.0 จัดการบัญชีผู้ใช้และกำหนดสิทธิ์ (เฉพาะผู้ดูแลระบบ) */

export async function setRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireRole(["ADMIN"]);
  const parsed = roleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fromZodError(parsed.error);
  if (parsed.data.custId === admin.id) return fail("ไม่สามารถเปลี่ยนสิทธิ์ของบัญชีตัวเองได้");

  await setRole(parsed.data.custId, parsed.data.role);
  await logSecurity({
    custId: parsed.data.custId,
    action: "ROLE_CHANGED",
    detail: `ผู้ดูแลระบบ ${admin.username} เปลี่ยนสิทธิ์เป็น ${parsed.data.role}`,
  });

  revalidatePath("/admin/users");
  return succeed("เปลี่ยนสิทธิ์เรียบร้อยแล้ว");
}

export async function toggleUserAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireRole(["ADMIN"]);
  const parsed = toggleUserSchema.safeParse({
    custId: formData.get("custId"),
    isActive: formData.get("isActive") === "true",
  });
  if (!parsed.success) return fromZodError(parsed.error);
  if (parsed.data.custId === admin.id) return fail("ไม่สามารถระงับบัญชีตัวเองได้");

  await setActive(parsed.data.custId, parsed.data.isActive);
  await logSecurity({
    custId: parsed.data.custId,
    action: parsed.data.isActive ? "USER_ENABLED" : "USER_DISABLED",
    detail: `ดำเนินการโดย ${admin.username}`,
    success: true,
  });

  revalidatePath("/admin/users");
  return succeed(parsed.data.isActive ? "เปิดใช้งานบัญชีแล้ว" : "ระงับบัญชีแล้ว");
}
