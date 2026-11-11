import Link from "next/link";
import type { Metadata } from "next";
import { BookingDecision, RescheduleForm } from "@/components/owner/booking-decision";
import { BookingBadge } from "@/components/ui/status-badge";
import { formatThaiDateLong, toISODate } from "@/lib/datetime";
import { formatBaht, receiptNumber } from "@/lib/utils";
import { listPendingRequests } from "@/server/services/bookings";
import { dailyCashSummary } from "@/server/services/payments";
import { serviceLabel } from "@/lib/booking-display";

export const metadata: Metadata = { title: "รายการคำขอจองใหม่" };

export default async function OwnerRequestsPage() {
  const [requests, summary] = await Promise.all([listPendingRequests(), dailyCashSummary()]);

  return (
    <div>
      <h1 className="nb-display text-4xl">
        BOOKING <span className="text-nb-red">REQUESTS</span>
      </h1>
      <p className="mt-1 text-sm text-nb-muted">คุณมี {requests.length} คำขอที่รอการยืนยัน</p>
      <div className="nb-rule mt-3 mb-5 w-24" />

      {requests.length === 0 ? (
        <p className="nb-card-flat p-8 text-center text-sm text-nb-muted">
          ไม่มีคำขอจองใหม่ในขณะนี้
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {requests.map((booking) => (
            <article key={booking.bookingId} className="nb-card flex gap-4 p-4">
              <div className="hidden w-28 shrink-0 sm:block">
                {booking.nailImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={booking.nailImageUrl}
                    alt={`ลายเล็บที่ ${booking.customer?.name} ต้องการ`}
                    className="h-full w-full border-2 border-nb-line object-cover"
                  />
                ) : (
                  <div className="grid h-full place-items-center border-2 border-dashed border-nb-line text-[11px] text-nb-muted">
                    ไม่มีรูปแนบ
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] tracking-widest text-nb-blue uppercase">
                      {booking.promotion ? "ใช้โปรโมชัน" : "ลูกค้า"}
                    </p>
                    <h2 className="text-lg font-semibold">{booking.customer?.name}</h2>
                  </div>
                  <BookingBadge status={booking.status} />
                </div>

                <dl className="mt-2 space-y-1 text-sm">
                  <div className="flex gap-2">
                    <dt className="text-nb-muted">เวลา</dt>
                    <dd className="font-semibold">
                      {booking.bookingTime} · {formatThaiDateLong(booking.bookingDate)}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="text-nb-muted">บริการ</dt>
                    <dd className="font-semibold">{serviceLabel(booking)}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="text-nb-muted">ยอด</dt>
                    <dd className="font-semibold">
                      {formatBaht(booking.totalPrice)}
                      {booking.discount > 0 ? (
                        <span className="ml-1 text-xs text-nb-red">
                          (ลด {formatBaht(booking.discount)})
                        </span>
                      ) : null}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="text-nb-muted">รหัส</dt>
                    <dd className="font-mono text-xs">#{receiptNumber(booking.bookingId)}</dd>
                  </div>
                </dl>

                {booking.note ? (
                  <p className="mt-2 border-l-4 border-nb-yellow bg-nb-paper p-2 text-xs">
                    {booking.note}
                  </p>
                ) : null}

                <BookingDecision bookingId={booking.bookingId} />
                <RescheduleForm
                  bookingId={booking.bookingId}
                  defaultDate={toISODate(booking.bookingDate)}
                  defaultTime={booking.bookingTime}
                />

                <Link
                  href="/owner/chat"
                  className="mt-3 inline-block text-xs font-semibold underline"
                >
                  คุยกับลูกค้าก่อนตัดสินใจ
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <section className="nb-card mt-8 bg-nb-blue p-5 text-white">
        <h2 className="nb-display text-2xl">สถานะร้านวันนี้</h2>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Tile label="คิววันนี้" value={String(summary.bookings)} unit="รายการ" />
          <Tile label="รออนุมัติ" value={String(summary.pending)} unit="รายการ" accent />
          <Tile label="ยอดเงินที่รับแล้ว" value={formatBaht(summary.received)} />
          <Tile label="คงเหลือเก็บหน้าร้าน" value={formatBaht(summary.outstanding)} />
        </div>
        <Link href="/owner/payments" className="nb-btn nb-btn-yellow mt-4">
          ยืนยันยอดเงินหน้าร้าน
        </Link>
      </section>
    </div>
  );
}

function Tile({
  label,
  value,
  unit,
  accent,
}: {
  label: string;
  value: string;
  unit?: string;
  accent?: boolean;
}) {
  return (
    <div>
      <p className="text-sm text-white/80">{label}</p>
      <p className={`nb-display text-3xl ${accent ? "text-nb-yellow" : ""}`}>{value}</p>
      {unit ? <p className="text-xs text-white/75">{unit}</p> : null}
    </div>
  );
}
