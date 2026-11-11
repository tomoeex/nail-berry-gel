"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { cn, formatBaht } from "@/lib/utils";
import type { ServiceRow } from "@/server/db/types";

/**
 * รายการบริการแบบการ์ด พร้อมเมนูหมวดหมู่ให้คลิกกรอง
 * เมนูอยู่ด้านข้างบนจอคอม และกลายเป็นแถบเลื่อนแนวนอนบนจอเล็ก
 */
export function ServiceCatalog({ services }: { services: ServiceRow[] }) {
  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const service of services) {
      map.set(service.category, (map.get(service.category) ?? 0) + 1);
    }
    return [...map.entries()];
  }, [services]);

  const [active, setActive] = useState<string | "all">("all");
  const shown = active === "all" ? services : services.filter((item) => item.category === active);

  const grouped = useMemo(() => {
    const map = new Map<string, ServiceRow[]>();
    for (const service of shown) {
      const list = map.get(service.category) ?? [];
      list.push(service);
      map.set(service.category, list);
    }
    return [...map.entries()];
  }, [shown]);

  return (
    <div className="grid gap-6 lg:grid-cols-[14rem_1fr] lg:items-start">
      {/* ------------------------- เมนูหมวดหมู่บริการ ------------------------- */}
      <nav aria-label="หมวดหมู่บริการ" className="lg:sticky lg:top-24">
        <p className="mb-2 text-sm font-semibold text-nb-body">หมวดบริการ</p>
        <ul className="nb-scroll flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
          <li className="shrink-0 lg:shrink">
            <button
              type="button"
              aria-current={active === "all" ? "true" : undefined}
              onClick={() => setActive("all")}
              className={cn(
                "w-full rounded-[2px] px-3 py-2.5 text-left text-sm whitespace-nowrap transition-colors",
                active === "all"
                  ? "bg-nb-yellow font-semibold text-nb-ink shadow-[inset_3px_0_0_var(--color-nb-red)]"
                  : "font-medium text-nb-body hover:bg-nb-soft",
              )}
            >
              ทั้งหมด ({services.length})
            </button>
          </li>

          {categories.map(([category, count]) => (
            <li key={category} className="shrink-0 lg:shrink">
              <button
                type="button"
                aria-current={active === category ? "true" : undefined}
                onClick={() => setActive(category)}
                className={cn(
                  "w-full rounded-[2px] px-3 py-2.5 text-left text-sm whitespace-nowrap transition-colors",
                  active === category
                    ? "bg-nb-yellow font-semibold text-nb-ink shadow-[inset_3px_0_0_var(--color-nb-red)]"
                    : "font-medium text-nb-body hover:bg-nb-soft",
                )}
              >
                {category} ({count})
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* ----------------------------- การ์ดบริการ ----------------------------- */}
      <div className="min-w-0">
        {grouped.map(([category, items]) => (
          <section key={category} className="mb-10" aria-labelledby={`cat-${category}`}>
            <h2 id={`cat-${category}`} className="text-lg font-semibold">
              {category}
            </h2>
            <div className="nb-rule mt-2 mb-4 w-12" />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((service) => (
                <article key={service.serviceId} className="nb-card-flat group flex flex-col">
                  <Link
                    href={`/services/${service.serviceId}`}
                    className="block focus-visible:outline-offset-4"
                  >
                    <span className="block aspect-4/3 overflow-hidden bg-nb-soft">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={service.imageUrl ?? "/gallery/work-01.jpg"}
                        alt={`ตัวอย่างงาน ${service.serviceName}`}
                        className="size-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                    </span>
                  </Link>

                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="font-semibold text-nb-ink">
                      <Link href={`/services/${service.serviceId}`} className="hover:underline">
                        {service.serviceName}
                      </Link>
                    </h3>

                    {service.description ? (
                      <p className="mt-1 line-clamp-2 text-sm text-nb-muted">
                        {service.description}
                      </p>
                    ) : null}

                    <p className="mt-2 text-sm text-nb-muted">ใช้เวลา {service.durationMin} นาที</p>

                    <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                      <p className="nb-display text-2xl">{formatBaht(service.servicePrice)}</p>
                      <div className="flex gap-2">
                        <Link
                          href={`/services/${service.serviceId}`}
                          className="nb-btn nb-btn-quiet"
                        >
                          รายละเอียด
                        </Link>
                        <Link
                          href={`/booking?service=${service.serviceId}`}
                          className="nb-btn nb-btn-red nb-btn-sm"
                        >
                          จอง
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
