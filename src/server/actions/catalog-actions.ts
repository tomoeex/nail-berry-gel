"use server";

import { revalidatePath } from "next/cache";
import { startOfDay } from "@/lib/datetime";
import { newId } from "@/lib/utils";
import { requireRole, STAFF_ROLES } from "@/lib/guard";
import { promotionSchema, serviceSchema, shopProfileSchema, staffSchema } from "@/schemas/catalog";
import { db } from "@/server/db";
import { saveUpload } from "@/server/storage";
import { fail, fromZodError, succeed, type ActionState } from "./types";

const ADMIN_ONLY = ["ADMIN"] as const;

function revalidateCatalog() {
  revalidatePath("/");
  revalidatePath("/services");
  revalidatePath("/booking");
  revalidatePath("/admin/price-list");
  revalidatePath("/admin/promotions");
}

/* ------------------------------ บริการ / ราคา ----------------------------- */

export async function saveServiceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole([...ADMIN_ONLY]);
  const parsed = serviceSchema.safeParse({
    serviceId: formData.get("serviceId") || undefined,
    serviceName: formData.get("serviceName"),
    category: formData.get("category"),
    servicePrice: formData.get("servicePrice"),
    durationMin: formData.get("durationMin"),
    extraCharge: formData.get("extraCharge") || 0,
    description: formData.get("description"),
    imageUrl: formData.get("imageUrl"),
    gallery: formData
      .getAll("gallery")
      .map((value) => String(value))
      .filter(Boolean),
    isActive: formData.get("isActive") === "on" || formData.get("isActive") === "true",
  });
  if (!parsed.success) return fromZodError(parsed.error);

  let imageUrl = parsed.data.imageUrl ?? null;
  if (imageUrl?.startsWith("data:")) {
    const upload = await saveUpload(imageUrl, "service");
    if (!upload.ok) return fail(upload.error ?? "อัปโหลดรูปไม่สำเร็จ");
    imageUrl = upload.url ?? null;
  }

  // อัปโหลดรูปเพิ่มเติมทีละรูป
  const gallery: string[] = [];
  for (const picture of parsed.data.gallery) {
    if (picture.startsWith("data:")) {
      const upload = await saveUpload(picture, "service");
      if (upload.ok && upload.url) gallery.push(upload.url);
    } else {
      gallery.push(picture);
    }
  }

  const payload = {
    serviceName: parsed.data.serviceName,
    category: parsed.data.category,
    servicePrice: parsed.data.servicePrice,
    durationMin: parsed.data.durationMin,
    extraCharge: parsed.data.extraCharge,
    description: parsed.data.description || null,
    imageUrl,
    gallery,
    isActive: parsed.data.isActive,
  };

  if (parsed.data.serviceId) {
    await db.service.update(parsed.data.serviceId, payload);
  } else {
    await db.service.create({
      serviceId: newId("svc"),
      createdAt: new Date(),
      ...payload,
    });
  }

  revalidateCatalog();
  return succeed(parsed.data.serviceId ? "แก้ไขบริการเรียบร้อย" : "เพิ่มบริการใหม่เรียบร้อย");
}

export async function deleteServiceAction(serviceId: string): Promise<ActionState> {
  await requireRole([...ADMIN_ONLY]);
  const used = await db.booking.findFirst({ serviceId });
  if (used) {
    await db.service.update(serviceId, { isActive: false });
    revalidateCatalog();
    return succeed("บริการนี้มีประวัติการจองอยู่ จึงปิดการใช้งานแทนการลบ");
  }
  await db.service.remove(serviceId);
  revalidateCatalog();
  return succeed("ลบบริการเรียบร้อย");
}

/* -------------------------------- โปรโมชัน -------------------------------- */

export async function savePromotionAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(STAFF_ROLES);
  const parsed = promotionSchema.safeParse({
    promoId: formData.get("promoId") || undefined,
    title: formData.get("title"),
    description: formData.get("description"),
    code: formData.get("code") || null,
    discountType: formData.get("discountType"),
    discountValue: formData.get("discountValue"),
    bannerUrl: formData.get("bannerUrl"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    isActive: formData.get("isActive") === "on" || formData.get("isActive") === "true",
  });
  if (!parsed.success) return fromZodError(parsed.error);

  let bannerUrl = parsed.data.bannerUrl ?? null;
  if (bannerUrl?.startsWith("data:")) {
    const upload = await saveUpload(bannerUrl, "promo");
    if (!upload.ok) return fail(upload.error ?? "อัปโหลดแบนเนอร์ไม่สำเร็จ");
    bannerUrl = upload.url ?? null;
  }

  const payload = {
    title: parsed.data.title,
    description: parsed.data.description || null,
    code: parsed.data.code ? parsed.data.code.toUpperCase() : null,
    discountType: parsed.data.discountType,
    discountValue: parsed.data.discountValue,
    bannerUrl,
    startDate: startOfDay(parsed.data.startDate),
    endDate: startOfDay(parsed.data.endDate),
    isActive: parsed.data.isActive,
  };

  if (parsed.data.promoId) {
    await db.promotion.update(parsed.data.promoId, payload);
  } else {
    await db.promotion.create({
      promoId: newId("promo"),
      createdAt: new Date(),
      ...payload,
    });
  }

  revalidateCatalog();
  revalidatePath("/owner/promotions");
  return succeed(parsed.data.promoId ? "แก้ไขโปรโมชันเรียบร้อย" : "เพิ่มโปรโมชันใหม่เรียบร้อย");
}

export async function togglePromotionAction(
  promoId: string,
  isActive: boolean,
): Promise<ActionState> {
  await requireRole(STAFF_ROLES);
  await db.promotion.update(promoId, { isActive });
  revalidateCatalog();
  revalidatePath("/owner/promotions");
  return succeed(isActive ? "เปิดใช้โปรโมชันแล้ว" : "ปิดใช้โปรโมชันแล้ว");
}

export async function deletePromotionAction(promoId: string): Promise<ActionState> {
  await requireRole(STAFF_ROLES);
  const used = await db.booking.findFirst({ promotionId: promoId });
  if (used) {
    await db.promotion.update(promoId, { isActive: false });
    revalidateCatalog();
    return succeed("โปรโมชันนี้ถูกใช้ไปแล้ว จึงปิดการใช้งานแทนการลบ");
  }
  await db.promotion.remove(promoId);
  revalidateCatalog();
  revalidatePath("/owner/promotions");
  return succeed("ลบโปรโมชันเรียบร้อย");
}

/* ---------------------------------- ช่าง ---------------------------------- */

export async function saveStaffAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(STAFF_ROLES);
  const parsed = staffSchema.safeParse({
    staffId: formData.get("staffId") || undefined,
    staffName: formData.get("staffName"),
    type: formData.get("type"),
    category: formData.get("category"),
    workStart: formData.get("workStart"),
    workEnd: formData.get("workEnd"),
    isActive: formData.get("isActive") === "on" || formData.get("isActive") === "true",
  });
  if (!parsed.success) return fromZodError(parsed.error);
  if (parsed.data.workEnd <= parsed.data.workStart) {
    return fail("เวลาเลิกงานต้องหลังเวลาเริ่มงาน");
  }

  const payload = {
    staffName: parsed.data.staffName,
    type: parsed.data.type,
    category: parsed.data.category,
    workStart: parsed.data.workStart,
    workEnd: parsed.data.workEnd,
    isActive: parsed.data.isActive,
  };

  if (parsed.data.staffId) {
    await db.staff.update(parsed.data.staffId, payload);
  } else {
    await db.staff.create({ staffId: newId("stf"), createdAt: new Date(), ...payload });
  }

  revalidatePath("/owner/staff");
  revalidatePath("/booking");
  return succeed("บันทึกข้อมูลช่างเรียบร้อย");
}

/* ------------------------------- ข้อมูลร้าน ------------------------------- */

export async function saveShopProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole([...ADMIN_ONLY]);
  const parsed = shopProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fromZodError(parsed.error);
  if (parsed.data.closeTime <= parsed.data.openTime) {
    return fail("เวลาปิดร้านต้องหลังเวลาเปิดร้าน");
  }

  const existing = await db.shopProfile.findById("shop");
  const payload = {
    shopName: parsed.data.shopName,
    tagline: parsed.data.tagline || null,
    openDays: parsed.data.openDays,
    closedDays: parsed.data.closedDays,
    openTime: parsed.data.openTime,
    closeTime: parsed.data.closeTime,
    address: parsed.data.address,
    instagram: parsed.data.instagram || null,
    phone: parsed.data.phone || null,
    depositAmount: parsed.data.depositAmount,
    depositHours: parsed.data.depositHours,
    addressNote: parsed.data.addressNote || null,
    mapUrl: parsed.data.mapUrl || null,
    lineUrl: parsed.data.lineUrl || null,
    bahtPerPoint: parsed.data.bahtPerPoint,
    pointValueBaht: parsed.data.pointValueBaht,
  };

  if (existing) {
    await db.shopProfile.update("shop", payload);
  } else {
    await db.shopProfile.create({
      id: "shop",
      logoUrl: null,
      promptPayQrUrl: null,
      ...payload,
    });
  }

  revalidateCatalog();
  revalidatePath("/admin/shop");
  revalidatePath("/contact");
  return succeed("บันทึกข้อมูลร้านเรียบร้อย");
}
