import Link from "next/link";
import type { Metadata } from "next";
import {
  CancelBookingButton,
  ReviewForm,
} from "@/components/booking/customer-booking-actions";
import { BookingBadge, PaymentBadge } from "@/components/ui/status-badge";
import { formatThaiDateLong } from "@/lib/datetime";
import { requireUser } from "@/lib/guard";
import { formatBaht, receiptNumber } from "@/lib/utils";
import { listCustomerBookings } from "@/server/services/bookings";
import { outstandingAmount } from "@/server/services/payments";
import { serviceLabel } from "@/lib/booking-display";

export const metadata: Metadata = { title: "คิวของฉัน" };

export default async function MyBookingsPage() {
  const user = await requireUser();
  const bookings = await listCustomerBookings(user.id);

  return (
    <div>
      <h1 className="nb-section-title text-3xl">คิวของฉัน</h1>
      <div className="nb-rule mt-2 mb-5 w-16" />

      {bookings.length === 0 ? (
        <p className="nb-card-flat p-6 text-center text-sm text-nb-muted">
          ยังไม่มีประวัติการจอง{" "}
          <Link href="/booking" className="font-semibold underline">
            เริ่มจองคิวแรก
          </Link>
        </p>
      ) : (
        <ul className="space-y-4">
          {bookings.map((booking) => {
            const deposit = booking.payments.find((payment) => payment.kind === "DEPOSIT");
            const canCancel = ["PENDING", "CONFIRMED", "RESCHEDULED"].includes(booking.status);

            return (
              <li key={booking.bookingId} className="nb-card p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs tracking-wide text-nb-muted">
                      #{receiptNumber(booking.bookingId)}
                    </p>
                    <h2 className="text-lg font-semibold">{serviceLabel(booking)}</h2>
                    <p className="text-sm text-nb-muted">
                      {formatThaiDateLong(booking.bookingDate)} · {booking.bookingTime} น. ·{" "}
                      {booking.durationMin} นาที
                    </p>
                    {booking.staff ? (
                      <p className="text-xs text-nb-muted">ช่าง: {booking.staff.staffName}</p>
                    ) : null}
                  </div>

                  <div className="text-right">
                    <BookingBadge status={booking.status} />
                    <p className="mt-2 nb-display text-2xl">{formatBaht(booking.totalPrice)}</p>
                    {booking.discount > 0 ? (
                      <p className="text-xs text-nb-red">ส่วนลด {formatBaht(booking.discount)}</p>
                    ) : null}
                  </div>
                </div>

                {booking.note ? (
                  <p className="mt-3 border-l-4 border-nb-yellow bg-nb-paper p-3 text-sm">
                    {booking.note}
                  </p>
                ) : null}

                {booking.rejectReason ? (
                  <p className="mt-3 border-l-4 border-nb-red bg-nb-red/5 p-3 text-sm">
                    เหตุผลที่ร้านปฏิเสธ: {booking.rejectReason}
                  </p>
                ) : null}

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="nb-label mb-0">มัดจำ</span>
                  {deposit ? (
                    <PaymentBadge status={deposit.status} />
                  ) : (
                    <span className="text-nb-muted">ยังไม่ได้แนบสลิป</span>
                  )}
                  <span className="text-nb-muted">
                    ค้างชำระ {formatBaht(outstandingAmount(booking))}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={`/booking/${booking.bookingId}/receipt`}
                    className="nb-btn nb-btn-quiet"
                  >
                    ดูบิล / แนบสลิป
                  </Link>
                  <Link href="/me/chat" className="nb-btn nb-btn-quiet">
                    สอบถามร้าน
                  </Link>
                  {canCancel ? <CancelBookingButton bookingId={booking.bookingId} /> : null}
                </div>

                {booking.status === "COMPLETED" && !booking.review ? (
                  <ReviewForm bookingId={booking.bookingId} />
                ) : null}

                {booking.review ? (
                  <p className="mt-3 border-t border-nb-border pt-3 text-sm">
                    <span className="nb-label">รีวิวของคุณ ({booking.review.rating}/5)</span>
                    {booking.review.reviewText}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
