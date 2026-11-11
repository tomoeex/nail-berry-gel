import type { Metadata } from "next";
import { ShopProfileForm } from "@/components/admin/shop-profile-form";
import { getShopProfile } from "@/server/services/catalog";

export const metadata: Metadata = { title: "ข้อมูลร้าน" };

export default async function AdminShopPage() {
  const shop = await getShopProfile();

  return (
    <div>
      <h1 className="nb-display text-4xl">ข้อมูลพื้นฐานของร้าน</h1>
      <p className="mb-5 text-sm text-nb-muted">
        ข้อมูลชุดนี้ถูกใช้ทั้งหน้าแรก หน้าติดต่อ และใช้คำนวณช่วงเวลาที่เปิดให้จอง
      </p>
      <ShopProfileForm shop={shop} />
    </div>
  );
}
