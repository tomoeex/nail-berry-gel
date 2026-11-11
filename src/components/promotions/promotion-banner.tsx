"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { GALLERY } from "@/config/brand";
import { formatThaiDate } from "@/lib/datetime";
import { cn, formatBaht } from "@/lib/utils";
import type { PromotionRow } from "@/server/db/types";

/**
 * แถบแบนเนอร์โปรโมชัน เลื่อนเองตามเวลาตลอด ไม่มีปุ่มให้ตั้งค่า
 * - หยุดชั่วคราวเมื่อเอาเมาส์ชี้หรือโฟกัสด้วยคีย์บอร์ด เพื่อให้อ่านทัน แล้วเลื่อนต่อเอง
 * - จุดด้านล่างเป็นตัวบอกตำแหน่ง กดข้ามไปโปรที่สนใจได้
 * - ถ้าผู้ใช้ตั้งค่าลดการเคลื่อนไหวไว้ในเครื่อง ระบบจะไม่เลื่อนเองตามมาตรฐานการเข้าถึง
 */

const INTERVAL_MS = 6000;

const TONES = [
  { panel: "bg-nb-red text-white", badge: "bg-nb-yellow text-nb-ink", cta: "nb-btn-yellow" },
  { panel: "bg-nb-blue text-white", badge: "bg-nb-yellow text-nb-ink", cta: "nb-btn-yellow" },
  { panel: "bg-nb-yellow text-nb-ink", badge: "bg-nb-ink text-white", cta: "nb-btn-red" },
];

function discountText(promo: PromotionRow) {
  return promo.discountType === "PERCENT"
    ? `ลด ${promo.discountValue}%`
    : `ลด ${formatBaht(promo.discountValue)}`;
}

export function PromotionBanner({ promotions }: { promotions: PromotionRow[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const baseId = useId();

  useEffect(() => {
    setReduceMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (paused || reduceMotion || promotions.length < 2) return;
    const timer = setInterval(
      () => setIndex((current) => (current + 1) % promotions.length),
      INTERVAL_MS,
    );
    return () => clearInterval(timer);
  }, [paused, reduceMotion, promotions.length]);

  if (promotions.length === 0) return null;

  const active = promotions[index % promotions.length];
  const tone = TONES[index % TONES.length];
  const image = active.bannerUrl ?? GALLERY[index % GALLERY.length].src;

  return (
    <section aria-labelledby={`${baseId}-heading`} aria-roledescription="แบนเนอร์เลื่อนอัตโนมัติ">
      <p className="nb-eyebrow">PROMOTIONS</p>
      <h2 id={`${baseId}-heading`} className="nb-section-title">
        โปรโมชันช่วงนี้
      </h2>
      <div className="nb-rule mt-2 mb-4" />

      <div
        className="nb-card grid overflow-hidden md:grid-cols-[1.1fr_1fr]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        <div
          className={cn("flex flex-col justify-center p-6 sm:p-8 lg:p-10", tone.panel)}
          aria-live="polite"
          aria-atomic="true"
        >
          <p className="text-sm opacity-80">
            โปรโมชันที่ {index + 1} จาก {promotions.length}
          </p>

          <span className={cn("nb-chip mt-2 w-fit border-nb-line", tone.badge)}>
            {discountText(active)}
          </span>

          <h3 className="nb-display mt-3 text-2xl sm:text-3xl">{active.title}</h3>

          {active.description ? (
            <p className="mt-2 max-w-md text-sm opacity-90">{active.description}</p>
          ) : null}

          <p className="mt-3 text-sm opacity-85">
            ใช้ได้ถึง {formatThaiDate(active.endDate)}
            {active.code ? ` · โค้ด ${active.code}` : ""}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link href={`/booking?promo=${active.promoId}`} className={cn("nb-btn", tone.cta)}>
              จองพร้อมใช้โปรนี้
            </Link>

            {promotions.length > 1 ? (
              /* จุดบอกตำแหน่ง กดข้ามไปโปรที่สนใจได้ ไม่มีปุ่มตั้งค่าการเลื่อน */
              <span className="flex items-center gap-1.5">
                {promotions.map((promo, dotIndex) => (
                  <button
                    key={promo.promoId}
                    type="button"
                    aria-label={`ดูโปรโมชัน ${promo.title}`}
                    aria-current={dotIndex === index}
                    onClick={() => setIndex(dotIndex)}
                    className={cn(
                      "size-2.5 rounded-full border border-current transition-opacity",
                      dotIndex === index ? "bg-current" : "opacity-50 hover:opacity-100",
                    )}
                  />
                ))}
              </span>
            ) : null}
          </div>
        </div>

        <div className="relative h-56 md:h-auto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={image}
            src={image}
            alt={`ภาพประกอบโปรโมชัน ${active.title}`}
            className="absolute inset-0 size-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}
