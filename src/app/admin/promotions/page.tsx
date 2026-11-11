import type { Metadata } from "next";
import { PromotionManager } from "@/components/owner/promotion-manager";
import { listPromotions } from "@/server/services/catalog";

export const metadata: Metadata = { title: "จัดการโปรโมชัน" };

export default async function AdminPromotionsPage() {
  const promotions = await listPromotions();

  return (
    <div>
      <h1 className="nb-display text-4xl">จัดการโปรโมชัน</h1>
      <p className="mb-5 text-sm text-nb-muted">
        โปรโมชันที่เปิดใช้งานและอยู่ในช่วงวันที่กำหนด จะปรากฏให้ลูกค้าเลือกในหน้าจองคิว
      </p>
      <PromotionManager promotions={promotions} />
    </div>
  );
}
