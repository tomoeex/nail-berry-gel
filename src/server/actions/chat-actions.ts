"use server";

import { revalidatePath } from "next/cache";
import { currentUser, requireRole, STAFF_ROLES } from "@/lib/guard";
import { sendMessageSchema } from "@/schemas/payment";
import { listMessages, markThreadRead, sendMessage } from "@/server/services/chat";
import { saveUpload } from "@/server/storage";
import { fail, fromZodError, succeed, type ActionState } from "./types";

/** ส่งข้อความในห้องแชต (ลูกค้าหรือร้าน ขึ้นกับบทบาทผู้ใช้) */
export async function sendMessageAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await currentUser();
  if (!user) return fail("กรุณาเข้าสู่ระบบ");

  const parsed = sendMessageSchema.safeParse({
    custId: formData.get("custId"),
    bookingId: formData.get("bookingId") || null,
    text: formData.get("text"),
    imageUrl: formData.get("imageUrl"),
  });
  if (!parsed.success) return fromZodError(parsed.error);

  const isShop = user.role === "OWNER" || user.role === "ADMIN";
  const custId = isShop ? parsed.data.custId : user.id;
  if (!parsed.data.text?.trim() && !parsed.data.imageUrl) {
    return fail("กรุณาพิมพ์ข้อความหรือแนบรูป");
  }

  let imageUrl: string | null = null;
  if (parsed.data.imageUrl) {
    const upload = await saveUpload(parsed.data.imageUrl, "chat");
    if (!upload.ok) return fail(upload.error ?? "อัปโหลดรูปไม่สำเร็จ");
    imageUrl = upload.url ?? null;
  }

  await sendMessage({
    custId,
    bookingId: parsed.data.bookingId ?? null,
    sender: isShop ? "SHOP" : "CUSTOMER",
    text: parsed.data.text ?? null,
    imageUrl,
  });

  revalidatePath("/me/chat");
  revalidatePath("/owner/chat");
  return succeed();
}

/** ใช้โดยหน้าแชตเพื่อดึงข้อความใหม่เป็นระยะ */
export async function pollMessagesAction(custId: string) {
  const user = await currentUser();
  if (!user) return [];
  const isShop = user.role === "OWNER" || user.role === "ADMIN";
  const target = isShop ? custId : user.id;
  await markThreadRead(target, isShop ? "SHOP" : "CUSTOMER");
  return listMessages(target);
}

export async function markThreadReadAction(custId: string): Promise<ActionState> {
  await requireRole(STAFF_ROLES);
  await markThreadRead(custId, "SHOP");
  revalidatePath("/owner/chat");
  return succeed();
}
