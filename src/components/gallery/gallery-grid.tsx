"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { GalleryItem } from "@/config/brand";

/**
 * ตารางผลงาน กรองตามหมวดได้ และกดดูรูปขนาดเต็มใน <dialog>
 * ใช้ <dialog> ของเบราว์เซอร์จึงได้ focus trap, ปิดด้วย Esc และ ::backdrop มาให้เอง
 */
export function GalleryGrid({ items, tags }: { items: GalleryItem[]; tags: string[] }) {
  const [active, setActive] = useState<string | "all">("all");
  const [preview, setPreview] = useState<GalleryItem | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const shown = active === "all" ? items : items.filter((item) => item.tag === active);

  function open(item: GalleryItem) {
    setPreview(item);
    dialogRef.current?.showModal();
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={active === "all"}
          onClick={() => setActive("all")}
          className={cn(
            "nb-btn nb-btn-sm",
            active === "all" ? "nb-btn-red" : "nb-btn-quiet",
          )}
        >
          ทั้งหมด ({items.length})
        </button>
        {tags.map((tag) => {
          const count = items.filter((item) => item.tag === tag).length;
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={active === tag}
              onClick={() => setActive(tag)}
              className={cn("nb-btn nb-btn-sm", active === tag ? "nb-btn-red" : "nb-btn-quiet")}
            >
              {tag} ({count})
            </button>
          );
        })}
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {shown.map((item) => (
          <li key={item.src}>
            <button
              type="button"
              onClick={() => open(item)}
              className="nb-card-flat group block w-full overflow-hidden text-left"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.src}
                alt={item.alt}
                className="aspect-square w-full bg-white object-cover transition-transform duration-200 group-hover:scale-105"
              />
              <span className="block px-3 py-2 text-xs text-nb-muted">{item.tag}</span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        aria-label={preview?.alt ?? "ดูรูปผลงานขนาดเต็ม"}
        closedby="any"
        className="nb-card m-auto w-[min(44rem,92vw)] p-4"
        onClose={() => setPreview(null)}
      >
        {preview ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview.src} alt={preview.alt} className="w-full object-contain" />
            <p className="mt-3 text-sm">{preview.alt}</p>
            <p className="text-xs text-nb-muted">หมวด: {preview.tag}</p>

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <Link href="/booking" className="nb-btn nb-btn-red nb-btn-sm">
                จองคิวลายแบบนี้
              </Link>
              <form method="dialog">
                <button type="submit" className="nb-btn nb-btn-quiet" autoFocus>
                  ปิด
                </button>
              </form>
            </div>
          </>
        ) : null}
      </dialog>
    </>
  );
}
