import Link from "next/link";
import type { Metadata } from "next";
import { formatThaiDate } from "@/lib/datetime";
import { formatBaht } from "@/lib/utils";
import { SHOP_POSTERS } from "@/config/brand";
import { PromotionBanner } from "@/components/promotions/promotion-banner";
import { listSelectablePromotions } from "@/server/services/catalog";

export const metadata: Metadata = { title: "โปรโมชัน" };

export default async function PromotionsPage() {
  const promotions = await listSelectablePromotions();

  return (
    <main className="w-full px-4 py-8 sm:px-6 lg:px-10">
      <h1 className="sr-only">โปรโมชันที่ใช้ได้ตอนนี้</h1>

      <PromotionBanner promotions={promotions} />

      <h2 className="nb-section-title mt-12">รายละเอียดโปรโมชันทั้งหมด</h2>
      <div className="nb-rule mt-2 mb-6" />

      {promotions.length === 0 ? (
        <p className="nb-card-flat p-6 text-center text-sm text-nb-muted">
          ช่วงนี้ยังไม่มีโปรโมชัน ติดตามได้ทางอินสตาแกรมของร้านนะคะ
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {promotions.map((promo) => (
            <article key={promo.promoId} className="nb-card flex flex-col p-5">
              <span className="nb-chip w-fit bg-nb-red text-white">
                {promo.discountType === "PERCENT"
                  ? `ลด ${promo.discountValue}%`
                  : `ลด ${formatBaht(promo.discountValue)}`}
              </span>
              <h2 className="mt-3 text-xl font-semibold">{promo.title}</h2>
              {promo.description ? (
                <p className="mt-2 text-sm text-nb-muted">{promo.description}</p>
              ) : null}

              <dl className="mt-4 space-y-1 text-xs text-nb-muted">
                <div className="flex gap-2">
                  <dt className="font-semibold">ระยะเวลา</dt>
                  <dd>
                    {formatThaiDate(promo.startDate)} - {formatThaiDate(promo.endDate)}
                  </dd>
                </div>
                {promo.code ? (
                  <div className="flex gap-2">
                    <dt className="font-semibold">โค้ด</dt>
                    <dd className="font-mono tracking-widest">{promo.code}</dd>
                  </div>
                ) : null}
              </dl>

              <Link
                href={`/booking?promo=${promo.promoId}`}
                className="nb-btn nb-btn-blue mt-5 w-full"
              >
                จองพร้อมใช้โปรนี้
              </Link>
            </article>
          ))}
        </div>
      )}

      <section className="mt-10 grid gap-5 md:grid-cols-2" aria-labelledby="poster-heading">
        <div>
          <h2 id="poster-heading" className="text-lg font-semibold">
            โปสเตอร์โปรโมชันจากร้าน
          </h2>
          <p className="nb-lead mt-1 text-sm">
            ประกาศฉบับเต็มที่ร้านโพสต์ทางอินสตาแกรม
            บางรายการเป็นแพ็กเกจราคาเหมาที่ยังไม่ได้บันทึกเป็นรายการในระบบ
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={SHOP_POSTERS.monthly.src}
            alt={SHOP_POSTERS.monthly.alt}
            className="nb-card mt-4 w-full"
          />
        </div>

        <div>
          <h2 className="text-lg font-semibold">ผ่อนชำระได้</h2>
          <p className="nb-lead mt-1 text-sm">
            ร้านรับผ่อนผ่าน SPayLater ไม่มีขั้นต่ำ สอบถามรายละเอียดกับร้านได้ที่ระบบแชต
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={SHOP_POSTERS.installment.src}
            alt={SHOP_POSTERS.installment.alt}
            className="nb-card mt-4 w-full"
          />
        </div>
      </section>
    </main>
  );
}
