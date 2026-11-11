import Link from "next/link";
import { BRAND } from "@/config/brand";
import { getShopProfile } from "@/server/services/catalog";

export async function SiteFooter() {
  const shop = await getShopProfile();

  return (
    <footer className="mt-16 border-t-2 border-nb-line bg-nb-surface">
      <div className="grid w-full gap-6 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-10">
        <div>
          <p className="text-lg font-semibold italic">{shop.shopName}</p>
          <p className="mt-2 text-sm text-nb-muted">{BRAND.description}</p>
        </div>

        <div>
          <p className="nb-label">เวลาทำการ</p>
          <p className="text-sm">{shop.openDays}</p>
          <p className="text-sm">
            {shop.openTime} - {shop.closeTime} น.
          </p>
          <p className="text-sm text-nb-muted">หยุด{shop.closedDays}</p>
        </div>

        <div>
          <p className="nb-label">ที่ตั้ง</p>
          <p className="text-sm">{shop.address}</p>
          {shop.addressNote ? (
            <p className="text-sm text-nb-muted">{shop.addressNote}</p>
          ) : null}
        </div>

        <div>
          <p className="nb-label">ติดต่อ</p>
          <a
            className="text-sm font-semibold underline decoration-nb-red decoration-2 underline-offset-4"
            href={BRAND.instagram}
            target="_blank"
            rel="noreferrer"
          >
            instagram: {shop.instagram ?? BRAND.instagramHandle}
          </a>
          {shop.lineUrl ? (
            <a
              className="mt-1 block text-sm font-semibold underline decoration-nb-red decoration-2 underline-offset-4"
              href={shop.lineUrl}
              target="_blank"
              rel="noreferrer"
            >
              LINE: สะสมแต้มและสอบถาม
            </a>
          ) : null}
          <div className="mt-3 flex gap-3 text-xs font-semibold">
            <Link href="/services">ราคา</Link>
            <Link href="/gallery">ผลงาน</Link>
            <Link href="/booking">จองคิว</Link>
            <Link href="/login">เข้าสู่ระบบ</Link>
          </div>
        </div>
      </div>

      <div className="border-t border-nb-border px-4 py-4 text-center text-xs text-nb-muted">
        © {new Date().getFullYear() + 543} {shop.shopName} — ปริญญานิพนธ์ คณะวิทยาศาสตร์และเทคโนโลยี
      </div>
    </footer>
  );
}
