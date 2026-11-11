import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { BookingForm } from "@/components/booking/booking-form";
import { GALLERY } from "@/config/brand";
import { currentUser } from "@/lib/guard";
import { closedWeekdaysFrom, nextBookableDate } from "@/server/services/bookings";
import {
  getShopProfile,
  listSelectablePromotions,
  listServices,
  listStaff,
} from "@/server/services/catalog";
import { getBalance, getPointSettings } from "@/server/services/points";

export const metadata: Metadata = { title: "จองคิว" };

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; promo?: string }>;
}) {
  const params = await searchParams;
  const [services, promotions, shop, user, staff] = await Promise.all([
    listServices(true),
    listSelectablePromotions(),
    getShopProfile(),
    currentUser(),
    listStaff(true),
  ]);

  // ผังงานฝั่งลูกค้า: กด "จองคิว" แล้วระบบเด้งไปหน้าเข้าสู่ระบบ/สมัครสมาชิกก่อนเลือกบริการ
  if (!user) {
    const query = new URLSearchParams();
    if (params.service) query.set("service", params.service);
    if (params.promo) query.set("promo", params.promo);
    const back = query.size > 0 ? `/booking?${query.toString()}` : "/booking";
    redirect(`/login?next=${encodeURIComponent(back)}`);
  }

  const [defaultDate, pointBalance, pointSettings] = await Promise.all([
    nextBookableDate(),
    getBalance(user.id),
    getPointSettings(),
  ]);

  return (
    <main className="w-full px-4 py-8 sm:px-6 lg:px-10">
      <p className="nb-eyebrow">BOOKING</p>
      <h1 className="nb-section-title">จองคิวรับบริการร้านเล็บ</h1>
      <div className="nb-rule mt-2 mb-6 w-24" />

      <BookingForm
        services={services}
        staff={staff}
        promotions={promotions}
        shop={shop}
        closedWeekdays={closedWeekdaysFrom(shop.closedDays)}
        isLoggedIn
        pointBalance={pointBalance}
        pointSettings={pointSettings}
        defaultDate={defaultDate}
        defaultServiceId={params.service}
        defaultPromotionId={params.promo}
      />

      <section className="mt-12" aria-labelledby="inspire-heading">
        <p className="nb-eyebrow">INSPIRE YOUR STYLE</p>
        <h2 id="inspire-heading" className="nb-section-title">
          ลายยอดนิยม
        </h2>
        <div className="nb-rule mt-2 mb-4 w-24" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {GALLERY.map((item) => (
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
    </main>
  );
}
