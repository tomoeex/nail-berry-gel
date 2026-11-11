import Link from "next/link";
import { BRAND, GALLERY } from "@/config/brand";
import { PromotionBanner } from "@/components/promotions/promotion-banner";
import { formatPriceTag } from "@/lib/utils";
import { getShopProfile, listSelectablePromotions, listServices } from "@/server/services/catalog";
import { listBookings } from "@/server/services/bookings";
import { popularServices } from "@/server/services/reports";

export default async function HomePage() {
  const [services, promotions, shop, bookings] = await Promise.all([
    listServices(true),
    listSelectablePromotions(),
    getShopProfile(),
    listBookings(),
  ]);

  // ติดป้าย BEST SELLER ให้บริการที่ถูกจองมากที่สุดจริง ๆ
  const bestSellerId = popularServices(bookings, 1)[0]?.serviceId ?? services[0]?.serviceId;

  const cardTone = [
    "bg-nb-surface",
    "bg-nb-blue text-white",
    "bg-nb-yellow",
    "bg-nb-blue text-white",
    "bg-nb-surface",
  ];

  return (
    <main className="w-full px-4 py-6 sm:px-6 lg:px-10">
      {/* ------------------------------ HERO ------------------------------ */}
      {/* รูปวางแบบ absolute เพื่อให้ความสูงแบนเนอร์มาจากคอลัมน์ข้อความ
          ไม่ใช่ความสูงจริงของรูป ซึ่งจะยืดจนกินทั้งหน้าจอบนจอกว้าง */}
      <section className="nb-card grid overflow-hidden md:grid-cols-2">
        <div className="flex flex-col justify-center bg-nb-red p-6 text-white sm:p-10 md:min-h-[21rem] lg:p-14">
          <h1 className="nb-display text-5xl sm:text-6xl">{shop.tagline ?? BRAND.tagline}</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/90">
            {BRAND.description}
          </p>
          <Link href="/booking" className="nb-btn nb-btn-yellow mt-6 w-fit">
            จองคิวกับเรา
          </Link>
        </div>
        <div className="relative h-64 bg-nb-surface sm:h-80 md:h-auto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BRAND.heroImage}
            alt="ผลงานเล็บเจลของร้าน nail_berry.gel"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
      </section>

      {/* ------------------------ แบนเนอร์โปรโมชัน ------------------------ */}
      <div className="mt-10">
        <PromotionBanner promotions={promotions} />
      </div>

      {/* ---------------------------- รายการบริการ ---------------------------- */}
      <section className="mt-12" aria-labelledby="menu-heading">
        <p className="nb-eyebrow">OUR MENU</p>
        <h2 id="menu-heading" className="nb-section-title">
          รายการบริการ
        </h2>
        <div className="nb-rule mt-2 mb-4 w-24" />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {services.slice(0, 6).map((service, index) => (
            <article
              key={service.serviceId}
              className={`nb-card flex flex-col justify-between p-5 ${cardTone[index % cardTone.length]}`}
            >
              <div>
                {service.serviceId === bestSellerId ? (
                  <span className="nb-chip mb-3 bg-nb-ink text-white">BEST SELLER</span>
                ) : null}
                <h3 className="text-xl font-semibold">{service.serviceName}</h3>
                {service.description ? (
                  <p className="mt-2 text-sm opacity-85">{service.description}</p>
                ) : null}
                <p className="mt-2 text-xs opacity-75">ใช้เวลาประมาณ {service.durationMin} นาที</p>
              </div>

              <div className="mt-5 flex items-end justify-between gap-3">
                <p className="nb-display text-3xl">{formatPriceTag(service.servicePrice)}</p>
                <Link
                  href={`/booking?service=${service.serviceId}`}
                  className="nb-btn nb-btn-red nb-btn-sm"
                >
                  เลือกบริการนี้
                </Link>
              </div>
            </article>
          ))}
        </div>

        <Link href="/services" className="nb-btn nb-btn-quiet mt-4">
          ดูตารางราคาทั้งหมด ({services.length} รายการ)
        </Link>
      </section>

      {/* ---------------------------- ภาพตัวอย่างงาน ---------------------------- */}
      <section className="mt-12" aria-labelledby="gallery-heading">
        <p className="nb-eyebrow">INSPIRE YOUR STYLE</p>
        <h2 id="gallery-heading" className="nb-section-title">
          ภาพตัวอย่างงาน
        </h2>
        <div className="nb-rule mt-2 mb-4 w-24" />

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

        <Link href="/gallery" className="nb-btn nb-btn-quiet mt-4">
          ดูผลงานทั้งหมด ({GALLERY.length} รูป)
        </Link>
      </section>

      {/* ------------------------------ ติดต่อ ------------------------------ */}
      <section className="mt-12 grid gap-5 lg:grid-cols-2" aria-labelledby="visit-heading">
        <div className="nb-card border-nb-red p-6">
          <h2 id="visit-heading" className="nb-section-title text-nb-red">
            มาหาเราสิ!
          </h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li>
              <span className="nb-label">ที่ตั้ง</span>
              {shop.address}
              {shop.addressNote ? (
                <span className="block text-nb-muted">{shop.addressNote}</span>
              ) : null}
            </li>
            <li>
              <span className="nb-label">เปิดให้บริการ</span>
              {shop.openDays} · {shop.openTime} - {shop.closeTime} น. (หยุด{shop.closedDays})
            </li>
            <li>
              <span className="nb-label">ช่องทางติดต่อ</span>
              <a
                className="font-semibold underline decoration-nb-red decoration-2 underline-offset-4"
                href={BRAND.instagram}
                target="_blank"
                rel="noreferrer"
              >
                instagram: {shop.instagram ?? BRAND.instagramHandle}
              </a>
            </li>
          </ul>
          <Link href="/booking" className="nb-btn nb-btn-blue mt-6">
            เริ่มจองคิว
          </Link>
        </div>

        <div className="nb-card-flat overflow-hidden">
          <iframe
            title={`แผนที่ร้าน ${shop.shopName}`}
            src={`https://maps.google.com/maps?q=${encodeURIComponent(shop.address)}&output=embed&hl=th`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-72 w-full border-0"
          />
          <p className="border-t border-nb-border p-4 text-sm text-nb-muted">
            {shop.address}
            {shop.addressNote ? ` · ${shop.addressNote}` : ""}
          </p>
          {shop.mapUrl ? (
            <a
              href={shop.mapUrl}
              target="_blank"
              rel="noreferrer"
              className="nb-btn nb-btn-quiet m-3"
            >
              เปิดใน Google Maps
            </a>
          ) : null}
        </div>
      </section>
    </main>
  );
}
