"use server";

import { revalidatePath } from "next/cache";
import { requireRole, STAFF_ROLES } from "@/lib/guard";
import { adjustPointsSchema } from "@/schemas/account";
import { adjustPoints } from "@/server/services/points";
import { fromZodError, succeed, type ActionState } from "./types";

/** ร้านปรับแต้มให้ลูกค้า เช่น ย้ายแต้มสะสมเดิมจากบัตร LINE เข้าระบบ */
export async function adjustPointsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const staff = await requireRole(STAFF_ROLES);
  const parsed = adjustPointsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  await adjustPoints({
    custId: parsed.data.custId,
    points: parsed.data.points,
    note: parsed.data.note,
    createdBy: staff.id,
  });

  revalidatePath("/owner/members");
  revalidatePath("/admin/users");
  revalidatePath("/me/points");
  return succeed(
    parsed.data.points > 0
      ? `เพิ่ม ${parsed.data.points} แต้มเรียบร้อย`
      : `หัก ${Math.abs(parsed.data.points)} แต้มเรียบร้อย`,
  );
}
