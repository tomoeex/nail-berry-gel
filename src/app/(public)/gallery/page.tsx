import Link from "next/link";
import type { Metadata } from "next";
import { BRAND, GALLERY } from "@/config/brand";
import { GalleryGrid } from "@/components/gallery/gallery-grid";

export const metadata: Metadata = { title: "ผลงานทั้งหมด" };

export default function GalleryPage() {
  const tags = [...new Set(GALLERY.map((item) => item.tag))];

  return (
    <main className="w-full px-4 py-8 sm:px-6 lg:px-10">
      <p className="nb-eyebrow">OUR WORKS</p>
      <h1 className="nb-section-title">ผลงานทั้งหมด</h1>
      <div className="nb-rule mt-2 mb-3" />
      <p className="nb-lead mb-6">
        ผลงานจริงจากร้าน กดที่รูปเพื่อดูขนาดเต็ม เลือกหมวดเพื่อกรองเฉพาะงานที่สนใจ
        แล้วกดจองคิวได้เลย
      </p>

      <GalleryGrid items={GALLERY} tags={tags} />

      <section className="nb-card mt-12 grid gap-5 p-6 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <h2 className="text-lg font-semibold">อยากได้ลายแบบไหนบอกได้เลย</h2>
          <p className="nb-lead mt-1 text-sm">
            แนบรูปลายที่อยากได้ตอนจองคิว ช่างจะเตรียมอุปกรณ์ให้ตรงกับงาน
            หรือสอบถามราคาก่อนผ่านระบบแชตก็ได้
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/booking" className="nb-btn nb-btn-red">
            จองคิว
          </Link>
          <a
            href={BRAND.instagram}
            target="_blank"
            rel="noreferrer"
            className="nb-btn nb-btn-quiet"
          >
            ดูเพิ่มทางอินสตาแกรม
          </a>
        </div>
      </section>
    </main>
  );
}
