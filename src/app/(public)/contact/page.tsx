import Link from "next/link";
import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { formatBaht } from "@/lib/utils";
import { getShopProfile, listStaff } from "@/server/services/catalog";
import { getPointSettings } from "@/server/services/points";

export const metadata: Metadata = { title: "ติดต่อเรา" };

export default async function ContactPage() {
  const [shop, staff, points] = await Promise.all([
    getShopProfile(),
    listStaff(),
    getPointSettings(),
  ]);

  return (
    <main className="w-full px-4 py-8 sm:px-6 lg:px-10">
      <p className="nb-eyebrow">CONTACT</p>
      <h1 className="nb-section-title">ติดต่อร้าน</h1>
      <div className="nb-rule mt-2 mb-6" />

      <div className="grid gap-5 md:grid-cols-2">
        <section className="nb-card p-6">
          <h2 className="text-lg font-semibold">ข้อมูลร้าน</h2>
          <dl className="mt-4 space-y-4 text-sm">
            <div>
              <dt className="nb-label">ชื่อร้าน</dt>
              <dd>{shop.shopName}</dd>
            </div>
            <div>
              <dt className="nb-label">เวลาทำการ</dt>
              <dd>
                {shop.openDays} · {shop.openTime} - {shop.closeTime} น.
              </dd>
              <dd className="text-nb-muted">หยุด{shop.closedDays}</dd>
            </div>
            <div>
              <dt className="nb-label">ที่ตั้ง</dt>
              <dd>{shop.address}</dd>
              {shop.addressNote ? <dd className="text-nb-muted">{shop.addressNote}</dd> : null}
            </div>
            <div>
              <dt className="nb-label">ช่องทางติดต่อ</dt>
              <dd className="flex flex-wrap gap-2">
                <a
                  className="nb-btn nb-btn-quiet"
                  href={BRAND.instagram}
                  target="_blank"
                  rel="noreferrer"
                >
                  Instagram
                </a>
                {shop.lineUrl ? (
                  <a
                    className="nb-btn nb-btn-quiet"
                    href={shop.lineUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    LINE ของร้าน
                  </a>
                ) : null}
                {shop.mapUrl ? (
                  <a
                    className="nb-btn nb-btn-quiet"
                    href={shop.mapUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    นำทางด้วย Google Maps
                  </a>
                ) : null}
              </dd>
            </div>
          </dl>
        </section>

        <section className="nb-card overflow-hidden">
          <iframe
            title={`แผนที่ร้าน ${shop.shopName}`}
            src={`https://maps.google.com/maps?q=${encodeURIComponent(shop.address)}&output=embed&hl=th`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-80 w-full border-0"
          />
          <p className="border-t border-nb-border p-4 text-sm text-nb-muted">
            {shop.address}
            {shop.addressNote ? ` · ${shop.addressNote}` : ""}
          </p>
        </section>

        <section className="nb-card bg-nb-blue p-6 text-white">
          <h2 className="text-lg font-semibold">ข้อมูลช่าง</h2>
          <ul className="mt-4 space-y-4 text-sm">
            {staff.map((person) => (
              <li key={person.staffId}>
                <p className="text-base font-semibold">{person.staffName}</p>
                <p className="text-white/85">ความถนัด: {person.category}</p>
                <p className="text-white/85">
                  เวลาทำการ {person.workStart} - {person.workEnd} น.
                </p>
              </li>
            ))}
          </ul>

          <p className="mt-6 text-sm text-white/85">
            สอบถามรายละเอียดลายเล็บหรือราคาก่อนจอง คุยกับร้านผ่านระบบแชตในเว็บได้หลังเข้าสู่ระบบ
          </p>
          <Link href="/me/chat" className="nb-btn nb-btn-yellow mt-4 w-full">
            เปิดระบบแชต
          </Link>
        </section>

        <section className="nb-card p-6">
          <h2 className="text-lg font-semibold">บัตรสะสมแต้ม</h2>
          <p className="mt-2 text-sm text-nb-muted">
            ย้ายจากบัตรสะสมแต้มทาง LINE มาอยู่ในเว็บแล้ว ไม่ต้องพกบัตรและไม่ต้องกดสะสมเอง
          </p>
          <ul className="mt-4 space-y-2 text-sm">
            <li className="flex gap-2">
              <span aria-hidden="true">•</span>ใช้บริการครบ {points.bahtPerPoint} บาท รับ 1 แต้ม
              อัตโนมัติเมื่อร้านปิดงาน
            </li>
            <li className="flex gap-2">
              <span aria-hidden="true">•</span>1 แต้ม = ส่วนลด {formatBaht(points.pointValueBaht)}{" "}
              เลือกใช้ได้ตอนจองคิว
            </li>
            <li className="flex gap-2">
              <span aria-hidden="true">•</span>แต้มเดิมที่สะสมไว้ทาง LINE
              แจ้งทางร้านเพื่อย้ายเข้าระบบได้
            </li>
          </ul>
          <Link href="/me/points" className="nb-btn nb-btn-red mt-5 w-full">
            ดูแต้มสะสมของฉัน
          </Link>
        </section>
      </div>
    </main>
  );
}
