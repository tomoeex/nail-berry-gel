import type { Metadata } from "next";
import { SHOP_POSTERS } from "@/config/brand";
import { ServiceCatalog } from "@/components/services/service-catalog";
import { listServices } from "@/server/services/catalog";

export const metadata: Metadata = { title: "รายการบริการและราคา" };

export default async function ServicesPage() {
  const services = await listServices(true);

  return (
    <main className="w-full px-4 py-8 sm:px-6 lg:px-10">
      <p className="nb-eyebrow">PRICE LIST</p>
      <h1 className="nb-section-title">รายการบริการและราคา</h1>
      <div className="nb-rule mt-2 mb-3" />
      <p className="nb-lead mb-8">
        เลือกหมวดจากเมนูด้านข้างเพื่อกรองเฉพาะที่สนใจ กดการ์ดเพื่อดูรายละเอียดและตัวอย่างผลงาน
        ทุกงานรับประกัน 7 วันเต็ม พร้อมตัดแต่งทรงเล็บและทากันเชื้อราให้ฟรี
      </p>

      <ServiceCatalog services={services} />

      <section className="mt-6" aria-labelledby="poster-heading">
        <h2 id="poster-heading" className="text-lg font-semibold">
          ตารางราคาฉบับเต็มจากร้าน
        </h2>
        <p className="nb-lead mt-1 text-sm">
          ภาพนี้คือตารางราคาที่ร้านประกาศไว้ทางอินสตาแกรม
          ใช้อ้างอิงรายการย่อยที่ยังไม่ได้บันทึกลงระบบ เช่น ค่าตกแต่งรายชิ้นและเงื่อนไขการรักษาเวลา
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={SHOP_POSTERS.priceList.src}
          alt={SHOP_POSTERS.priceList.alt}
          className="nb-card mt-4 w-full max-w-xl"
        />
      </section>
    </main>
  );
}
