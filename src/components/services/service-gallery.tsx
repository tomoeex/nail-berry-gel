"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * รูปของบริการหนึ่งรายการ
 * รูปใหญ่หนึ่งรูป พร้อมแถวรูปย่อยให้กดสลับดู
 */
export function ServiceGallery({ images, name }: { images: string[]; name: string }) {
  const [index, setIndex] = useState(0);
  const list = images.length > 0 ? images : ["/gallery/work-01.jpg"];
  const current = list[Math.min(index, list.length - 1)];

  return (
    <div>
      <div className="nb-card overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current}
          alt={`ตัวอย่างงาน ${name} รูปที่ ${index + 1}`}
          className="aspect-square w-full object-cover"
        />
      </div>

      {list.length > 1 ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {list.map((src, imageIndex) => (
            <li key={src}>
              <button
                type="button"
                aria-label={`ดูรูปที่ ${imageIndex + 1} ของ ${name}`}
                aria-current={imageIndex === index}
                onClick={() => setIndex(imageIndex)}
                className={cn(
                  "block size-20 overflow-hidden rounded-[2px] border transition-colors",
                  imageIndex === index
                    ? "border-nb-line ring-2 ring-nb-red"
                    : "border-nb-border hover:border-nb-line",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" aria-hidden="true" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
