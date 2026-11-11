import Link from "next/link";
import { BookingBadge } from "@/components/ui/status-badge";
import { formatThaiDateLong } from "@/lib/datetime";
import { requireUser } from "@/lib/guard";
import { formatBaht } from "@/lib/utils";
import { listCustomerBookings } from "@/server/services/bookings";
import { outstandingAmount, paidAmount } from "@/server/services/payments";
import { getBalance, getPointSettings } from "@/server/services/points";
import { serviceLabel } from "@/lib/booking-display";

export default async function CustomerHomePage() {
  const user = await requireUser();
  const [bookings, pointBalance, pointSettings] = await Promise.all([
    listCustomerBookings(user.id),
    getBalance(user.id),
    getPointSettings(),
  ]);

  const upcoming = bookings
    .filter((booking) => ["PENDING", "CONFIRMED", "RESCHEDULED"].includes(booking.status))
    .sort((a, b) => a.bookingDate.getTime() - b.bookingDate.getTime());

  const completed = bookings.filter((booking) => booking.status === "COMPLETED");
  const spent = completed.reduce((sum, booking) => sum + paidAmount(booking), 0);

  return (
    <div className="space-y-5">
      <section className="nb-card bg-nb-red p-6 text-white">
        <p className="text-xs tracking-[0.3em] uppercase">welcome back</p>
        <h1 className="nb-display text-4xl">{user.name}</h1>
        <p className="mt-2 text-sm text-white/85">
          ติดตามสถานะคิว ดูประวัติการใช้บริการ และคุยกับร้านได้จากหน้านี้
        </p>
        <Link href="/booking" className="nb-btn nb-btn-yellow mt-4">
          จองคิวใหม่
        </Link>
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="คิวที่กำลังจะถึง" value={String(upcoming.length)} unit="รายการ" />
        <StatTile label="ใช้บริการไปแล้ว" value={String(completed.length)} unit="ครั้ง" />
        <StatTile label="ยอดใช้จ่ายสะสม" value={formatBaht(spent)} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/me/points" className="nb-card-flat block p-4 transition-colors hover:bg-nb-yellow-soft">
          <p className="text-sm text-nb-muted">แต้มสะสม</p>
          <p className="nb-display mt-1 text-3xl">
            {pointBalance.toLocaleString("th-TH")}
            <span className="ml-1 text-sm font-normal text-nb-muted">แต้ม</span>
          </p>
          <p className="text-xs text-nb-muted">
            แลกส่วนลดได้ {formatBaht(pointBalance * pointSettings.pointValueBaht)} · ดูประวัติแต้ม
          </p>
        </Link>
        <Link href="/booking" className="nb-card-flat block p-4 transition-colors hover:bg-nb-yellow-soft">
          <p className="text-sm text-nb-muted">ใช้บริการครบ {pointSettings.bahtPerPoint} บาท</p>
          <p className="nb-display mt-1 text-3xl">รับ 1 แต้ม</p>
          <p className="text-xs text-nb-muted">แต้มเข้าระบบอัตโนมัติเมื่อร้านปิดงาน</p>
        </Link>
      </div>

      <section>
        <h2 className="nb-section-title text-2xl">คิวที่กำลังจะถึง</h2>
        <div className="nb-rule mt-2 mb-3 w-16" />

        {upcoming.length === 0 ? (
          <p className="nb-card-flat p-6 text-center text-sm text-nb-muted">
            ยังไม่มีคิวที่กำลังจะถึง กด &quot;จองคิวใหม่&quot; เพื่อเริ่มได้เลย
          </p>
        ) : (
          <ul className="space-y-3">
            {upcoming.map((booking) => (
              <li key={booking.bookingId} className="nb-card-flat p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold">{serviceLabel(booking)}</p>
                    <p className="text-sm text-nb-muted">
                      {formatThaiDateLong(booking.bookingDate)} · {booking.bookingTime} น.
                    </p>
                    {booking.promotion ? (
                      <p className="mt-1 text-xs text-nb-blue-dark">
                        ใช้โปรฯ {booking.promotion.title}
                      </p>
                    ) : null}
                  </div>
                  <div className="text-right">
                    <BookingBadge status={booking.status} />
                    <p className="mt-2 text-sm font-semibold">{formatBaht(booking.totalPrice)}</p>
                    <p className="text-xs text-nb-muted">
                      ค้างชำระ {formatBaht(outstandingAmount(booking))}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <Link
                    href={`/booking/${booking.bookingId}/receipt`}
                    className="nb-btn nb-btn-quiet"
                  >
                    ดูบิล
                  </Link>
                  <Link href="/me/bookings" className="nb-btn nb-btn-quiet">
                    จัดการคิว
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatTile({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="nb-card-flat p-4">
      <p className="nb-label">{label}</p>
      <p className="nb-display text-3xl">
        {value}
        {unit ? <span className="ml-1 text-sm font-normal text-nb-muted">{unit}</span> : null}
      </p>
    </div>
  );
}
