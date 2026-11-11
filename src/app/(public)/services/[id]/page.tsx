import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { GALLERY } from "@/config/brand";
import { ServiceGallery } from "@/components/services/service-gallery";
import { formatBaht } from "@/lib/utils";
import { getService, getShopProfile, listSelectablePromotions, listServices } from "@/server/services/catalog";
import { getPointSettings } from "@/server/services/points";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const service = await getService(id);
  return { title: service ? service.serviceName : "ไม่พบบริการ" };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [service, shop, promotions, all, points] = await Promise.all([
    getService(id),
    getShopProfile(),
    listSelectablePromotions(),
    listServices(true),
    getPointSettings(),
  ]);

  if (!service || !service.isActive) notFound();

  const related = all
    .filter((item) => item.category === service.category && item.serviceId !== service.serviceId)
    .slice(0, 3);

  const earnPoints = Math.floor(service.servicePrice / points.bahtPerPoint);

  // รูปหลักมาก่อน ตามด้วยรูปเพิ่มเติม ตัดรูปซ้ำออก
  const images = [...new Set([service.imageUrl, ...service.gallery].filter(Boolean))] as string[];

  return (
    <main className="w-full px-4 py-8 sm:px-6 lg:px-10">
      <nav aria-label="เส้นทางหน้า" className="mb-4 text-sm text-nb-muted">
        <Link href="/services" className="hover:underline">
          รายการบริการและราคา
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="text-nb-ink">{service.serviceName}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] xl:grid-cols-[1fr_1fr]">
        <ServiceGallery images={images} name={service.serviceName} />

        <div>
          <span className="nb-chip border-nb-line bg-nb-yellow">{service.category}</span>
          <h1 className="nb-section-title mt-3">{service.serviceName}</h1>

          <p className="nb-display mt-3 text-4xl">{formatBaht(service.servicePrice)}</p>
          <p className="text-sm text-nb-muted">
            ใช้เวลาประมาณ {service.durationMin} นาที
            {service.extraCharge > 0
              ? ` · งานเพิ่มเติมคิดเพิ่ม ${formatBaht(service.extraCharge)}`
              : ""}
          </p>

          {service.description ? (
            <p className="mt-4 max-w-prose">{service.description}</p>
          ) : null}

          <h2 className="mt-6 text-base font-semibold">รวมอยู่ในบริการนี้แล้ว</h2>
          <ul className="mt-2 space-y-1.5 text-sm">
            <li className="flex gap-2">
              <span aria-hidden="true" className="text-nb-blue">
                ✓
              </span>
              รับประกันงาน 7 วันเต็ม
            </li>
            <li className="flex gap-2">
              <span aria-hidden="true" className="text-nb-blue">
                ✓
              </span>
              ตัดแต่งทรงเล็บและตัดหนังให้ฟรี
            </li>
            <li className="flex gap-2">
              <span aria-hidden="true" className="text-nb-blue">
                ✓
              </span>
              ทากันเชื้อราและน้ำยาฆ่าเชื้ออุปกรณ์ทุกครั้ง
            </li>
            <li className="flex gap-2">
              <span aria-hidden="true" className="text-nb-blue">
                ✓
              </span>
              รับ {earnPoints} แต้มสะสมเมื่อให้บริการเสร็จสิ้น
            </li>
          </ul>

          {promotions.length > 0 ? (
            <div className="mt-6 border-l-4 border-nb-yellow bg-nb-yellow-soft p-4">
              <p className="text-sm font-semibold">โปรโมชันที่ใช้ได้ช่วงนี้</p>
              <ul className="mt-1 space-y-1 text-sm">
                {promotions.map((promo) => (
                  <li key={promo.promoId}>
                    {promo.title}
                    {promo.code ? ` · โค้ด ${promo.code}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-2">
            <Link href={`/booking?service=${service.serviceId}`} className="nb-btn nb-btn-red">
              จองบริการนี้
            </Link>
            <Link href="/gallery" className="nb-btn nb-btn-quiet">
              ดูผลงานทั้งหมด
            </Link>
          </div>

          <p className="mt-4 text-xs text-nb-muted">
            หนึ่งคิวเลือกได้หลายบริการ เช่น ล้างสีเจลเดิมแล้วทาสีใหม่ในครั้งเดียว
            เลือกเพิ่มได้ในขั้นตอนจองคิว · ร้านเปิด {shop.openDays} {shop.openTime}-{shop.closeTime} น.
          </p>
        </div>
      </div>

      <section className="mt-12" aria-labelledby="works-heading">
        <p className="nb-eyebrow">OUR WORKS</p>
        <h2 id="works-heading" className="nb-section-title">
          ตัวอย่างผลงาน
        </h2>
        <div className="nb-rule mt-2 mb-4" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {GALLERY.slice(0, 5).map((item) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={item.src}
              src={item.src}
              alt={item.alt}
              className="nb-card-flat aspect-square w-full bg-white object-cover"
            />
          ))}
        </div>
      </section>

      {related.length > 0 ? (
        <section className="mt-12" aria-labelledby="related-heading">
          <h2 id="related-heading" className="text-lg font-semibold">
            บริการอื่นในหมวด {service.category}
          </h2>
          <div className="nb-rule mt-2 mb-4 w-12" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.serviceId}
                href={`/services/${item.serviceId}`}
                className="nb-card-flat flex items-center gap-3 p-3 transition-colors hover:bg-nb-yellow-soft"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.imageUrl ?? "/gallery/work-01.jpg"}
                  alt=""
                  aria-hidden="true"
                  className="size-16 shrink-0 object-cover"
                />
                <span className="min-w-0">
                  <span className="block font-semibold text-nb-ink">{item.serviceName}</span>
                  <span className="block text-sm text-nb-muted">
                    {formatBaht(item.servicePrice)} · {item.durationMin} นาที
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
