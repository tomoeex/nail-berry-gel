import { startOfDay } from "@/lib/datetime";
import { db } from "@/server/db";
import type { PromotionRow, ServiceRow, ShopProfileRow, StaffRow } from "@/server/db/types";
import { shopProfileSeed } from "@/server/db/seed-data";

/** 2.0 จัดการข้อมูลบริการและราคา + ข้อมูลร้าน + ช่าง + โปรโมชัน */

export async function getShopProfile(): Promise<ShopProfileRow> {
  const profile = await db.shopProfile.findById("shop");
  return profile ?? shopProfileSeed;
}

export async function listServices(onlyActive = false): Promise<ServiceRow[]> {
  // เรียงตามลำดับที่เพิ่มเข้าระบบ เพื่อให้เมนูหน้าร้านเรียงเหมือนตารางราคาในเล่ม
  const rows = await db.service.findMany(onlyActive ? { isActive: true } : undefined, {
    orderBy: [["createdAt", "asc"]],
  });
  return rows;
}

export async function getService(serviceId: string): Promise<ServiceRow | null> {
  return db.service.findById(serviceId);
}

export async function listStaff(onlyActive = true): Promise<StaffRow[]> {
  return db.staff.findMany(onlyActive ? { isActive: true } : undefined, {
    orderBy: [["staffName", "asc"]],
  });
}

export async function listPromotions(): Promise<PromotionRow[]> {
  return db.promotion.findMany(undefined, { orderBy: [["createdAt", "desc"]] });
}

/** โปรโมชันที่ลูกค้าเลือกใช้ได้จริง ณ วันที่ระบุ */
export async function listSelectablePromotions(onDate: Date = new Date()): Promise<PromotionRow[]> {
  const target = startOfDay(onDate).getTime();
  const rows = await db.promotion.findMany({ isActive: true });
  return rows
    .filter(
      (promo) =>
        startOfDay(promo.startDate).getTime() <= target &&
        startOfDay(promo.endDate).getTime() >= target,
    )
    .sort((a, b) => b.discountValue - a.discountValue);
}

export async function getPromotion(promoId: string): Promise<PromotionRow | null> {
  return db.promotion.findById(promoId);
}

export interface PriceBreakdown {
  basePrice: number;
  discount: number;
  total: number;
  promotionTitle: string | null;
}

/** คำนวณราคาสุทธิหลังหักโปรโมชัน (ส่วนลดไม่เกินราคาบริการ) */
export function computePrice(
  service: Pick<ServiceRow, "servicePrice">,
  promotion?: PromotionRow | null,
): PriceBreakdown {
  const basePrice = service.servicePrice;
  if (!promotion) return { basePrice, discount: 0, total: basePrice, promotionTitle: null };

  const raw =
    promotion.discountType === "PERCENT"
      ? Math.floor((basePrice * promotion.discountValue) / 100)
      : promotion.discountValue;

  const discount = Math.max(0, Math.min(raw, basePrice));
  return {
    basePrice,
    discount,
    total: basePrice - discount,
    promotionTitle: promotion.title,
  };
}
