import type { Metadata } from "next";
import { ServiceManager } from "@/components/admin/service-manager";
import { listServices } from "@/server/services/catalog";

export const metadata: Metadata = { title: "รายการราคาบริการ" };

export default async function AdminPriceListPage() {
  const services = await listServices(false);

  return (
    <div>
      <h1 className="nb-display text-4xl">
        จัดการรายการราคาบริการ <span className="text-nb-blue">(PRICE LIST)</span>
      </h1>
      <p className="mb-5 text-sm text-nb-muted">
        จัดการเพิ่มลบและแก้ไขอัตราค่าบริการของร้าน ข้อมูลจะอัปเดตที่หน้าลูกค้าทันที
      </p>
      <ServiceManager services={services} />
    </div>
  );
}
