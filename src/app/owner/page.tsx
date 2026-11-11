import Link from "next/link";
import { BookingDecision } from "@/components/owner/booking-decision";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { ServiceBarList, StatTile } from "@/components/dashboard/stat-tiles";
import { BookingBadge } from "@/components/ui/status-badge";
import { formatThaiDateLong } from "@/lib/datetime";
import { formatBaht, receiptNumber } from "@/lib/utils";
import { listBookingsOnDate, listPendingRequests } from "@/server/services/bookings";
import { dailyCashSummary, outstandingAmount, paymentWorklist } from "@/server/services/payments";
import { dashboardSummary } from "@/server/services/reports";
import { serviceLabel } from "@/lib/booking-display";

export default async function OwnerDashboardPage() {
  const [summary, today, cash, pending, worklist] = await Promise.all([
    dashboardSummary(),
    listBookingsOnDate(new Date()),
    dailyCashSummary(),
    listPendingRequests(),
    paymentWorklist(),
  ]);

  const todaySorted = [...today].sort((a, b) => a.bookingTime.localeCompare(b.bookingTime));

  return (
    <div className="space-y-8">
      <header>
        <h1 className="nb-display text-3xl">แดชบอร์ดภาพรวม</h1>
        <p className="text-sm text-nb-muted">{formatThaiDateLong(new Date())}</p>
      </header>

      {/* ---------------------- ตัวเลขที่ต้องรู้ก่อนเปิดร้าน ---------------------- */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="คำขอรออนุมัติ"
          value={String(pending.length)}
          caption={pending.length > 0 ? "ต้องตอบลูกค้าวันนี้" : "ตอบครบแล้ว"}
          tone="red"
          href="/owner/requests"
        />
        <StatTile
          label="คิววันนี้"
          value={String(todaySorted.length)}
          caption={`${formatThaiDateLong(new Date())}`}
          tone="blue"
        />
        <StatTile
          label="รับเงินแล้ววันนี้"
          value={formatBaht(cash.received)}
          caption={`ค้างเก็บอีก ${formatBaht(cash.outstanding)}`}
          tone="yellow"
          href="/owner/payments"
        />
        <StatTile
          label="รายได้รวมสะสม"
          value={formatBaht(summary.totalRevenue)}
          caption={
            summary.growthPercent === null
              ? "ยังไม่มีข้อมูลเดือนก่อนหน้า"
              : `${summary.growthPercent >= 0 ? "+" : ""}${summary.growthPercent}% จากเดือนก่อน`
          }
        />
      </div>

      {/* ------------------------ งานที่ต้องลงมือตอนนี้ ------------------------ */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="nb-card-flat p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">คำขอจองที่รออนุมัติ</h2>
            <Link href="/owner/requests" className="text-sm font-semibold underline underline-offset-4">
              ดูทั้งหมด
            </Link>
          </div>

          {pending.length === 0 ? (
            <p className="mt-4 rounded-[2px] border border-nb-border bg-nb-paper p-5 text-center text-sm text-nb-muted">
              ไม่มีคำขอที่รอการยืนยัน
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {pending.slice(0, 3).map((booking) => (
                <li key={booking.bookingId} className="border border-nb-border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-nb-ink">{booking.customer?.name}</p>
                      <p className="text-sm text-nb-muted">
                        {serviceLabel(booking)} · {formatBaht(booking.totalPrice)}
                      </p>
                      <p className="text-sm text-nb-muted">
                        {formatThaiDateLong(booking.bookingDate)} เวลา {booking.bookingTime} น.
                      </p>
                    </div>
                    <span className="font-mono text-xs text-nb-muted">
                      #{receiptNumber(booking.bookingId)}
                    </span>
                  </div>
                  <BookingDecision bookingId={booking.bookingId} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="nb-card-flat p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">ตารางงานวันนี้</h2>
            <Link href="/owner/calendar" className="text-sm font-semibold underline underline-offset-4">
              ดูปฏิทิน
            </Link>
          </div>

          {todaySorted.length === 0 ? (
            <p className="mt-4 rounded-[2px] border border-nb-border bg-nb-paper p-5 text-center text-sm text-nb-muted">
              วันนี้ยังไม่มีนัดหมาย
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {todaySorted.map((booking) => (
                <li
                  key={booking.bookingId}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 border border-nb-border p-3"
                >
                  <span className="font-semibold text-nb-ink">{booking.bookingTime}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{booking.customer?.name}</span>
                    <span className="block text-sm text-nb-muted">
                      {serviceLabel(booking)}
                    </span>
                  </span>
                  <BookingBadge status={booking.status} />
                </li>
              ))}
            </ul>
          )}

          {worklist.awaitingBalance.length > 0 ? (
            <div className="mt-4 border-l-4 border-nb-yellow bg-nb-yellow-soft p-3 text-sm">
              <p className="font-semibold">
                มี {worklist.awaitingBalance.length} รายการรอเก็บยอดหน้าร้าน รวม{" "}
                {formatBaht(
                  worklist.awaitingBalance.reduce(
                    (sum, booking) => sum + outstandingAmount(booking),
                    0,
                  ),
                )}
              </p>
              <Link href="/owner/payments" className="underline underline-offset-4">
                ไปหน้ารับเงินและตรวจสลิป
              </Link>
            </div>
          ) : null}
        </section>
      </div>

      {/* ------------------------------ สถิติย้อนหลัง ----------------------------- */}
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="nb-card-flat p-5">
          <h2 className="text-lg font-semibold">รายได้ 6 เดือนล่าสุด</h2>
          <p className="mb-3 text-sm text-nb-muted">
            นับเฉพาะคิวที่ยืนยันแล้ว เลื่อนนัด และให้บริการเสร็จสิ้น
          </p>
          <RevenueChart data={summary.monthly} />
        </section>

        <section className="nb-card-flat p-5">
          <h2 className="text-lg font-semibold">บริการที่ลูกค้าเลือกมากที่สุด</h2>
          <div className="mt-4">
            <ServiceBarList items={summary.popular} />
          </div>
        </section>
      </div>
    </div>
  );
}
