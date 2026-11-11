import type { Metadata } from "next";
import { BalanceForm, VerifySlipForm } from "@/components/owner/payment-forms";
import { StatTile } from "@/components/dashboard/stat-tiles";
import { BookingBadge, PaymentBadge } from "@/components/ui/status-badge";
import { formatThaiDateLong } from "@/lib/datetime";
import { formatBaht, receiptNumber } from "@/lib/utils";
import { dailyCashSummary, outstandingAmount, paymentWorklist } from "@/server/services/payments";
import { serviceLabel } from "@/lib/booking-display";

export const metadata: Metadata = { title: "รับเงินและตรวจสลิป" };

export default async function OwnerPaymentsPage() {
  const [{ awaitingSlip, awaitingBalance }, cash] = await Promise.all([
    paymentWorklist(),
    dailyCashSummary(),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="nb-display text-4xl">รับเงินและตรวจสลิป</h1>
        <p className="text-sm text-nb-muted">
          ตรวจสลิปมัดจำ และบันทึกยอดคงเหลือหลังให้บริการเสร็จสิ้นเพื่อปิดงาน
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="คิววันนี้" value={String(cash.bookings)} tone="blue" />
        <StatTile label="รับเงินแล้ววันนี้" value={formatBaht(cash.received)} tone="yellow" />
        <StatTile label="ยอดคงเหลือวันนี้" value={formatBaht(cash.outstanding)} />
      </div>

      <section>
        <h2 className="text-lg font-semibold">สลิปมัดจำที่รอตรวจสอบ ({awaitingSlip.length})</h2>
        <div className="nb-rule mt-2 mb-3 w-16" />

        {awaitingSlip.length === 0 ? (
          <p className="nb-card-flat p-6 text-center text-sm text-nb-muted">
            ไม่มีสลิปที่รอตรวจสอบ
          </p>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {awaitingSlip.map((booking) => {
              const deposit = booking.payments.find(
                (payment) => payment.kind === "DEPOSIT" && payment.status === "PENDING",
              );
              if (!deposit) return null;

              return (
                <li key={booking.bookingId} className="nb-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs text-nb-muted">
                        #{receiptNumber(booking.bookingId)}
                      </p>
                      <h3 className="text-base font-semibold">{booking.customer?.name}</h3>
                      <p className="text-sm text-nb-muted">
                        {formatThaiDateLong(booking.bookingDate)} · {booking.bookingTime} น.
                      </p>
                    </div>
                    <PaymentBadge status={deposit.status} />
                  </div>

                  {deposit.slipUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={deposit.slipUrl}
                      alt="สลิปโอนมัดจำที่ลูกค้าแนบมา"
                      className="mt-3 max-h-56 w-full border-2 border-nb-line bg-white object-contain"
                    />
                  ) : (
                    <p className="mt-3 text-sm text-nb-muted">ลูกค้ายังไม่ได้แนบรูปสลิป</p>
                  )}

                  <p className="mt-2 text-sm">
                    ยอดมัดจำที่แจ้ง: <strong>{formatBaht(deposit.amount)}</strong>
                  </p>

                  <VerifySlipForm paymentId={deposit.paymentId} />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold">รอเก็บยอดหน้าร้าน ({awaitingBalance.length})</h2>
        <div className="nb-rule mt-2 mb-3 w-16" />

        {awaitingBalance.length === 0 ? (
          <p className="nb-card-flat p-6 text-center text-sm text-nb-muted">
            ไม่มีรายการค้างชำระ
          </p>
        ) : (
          <ul className="space-y-3">
            {awaitingBalance.map((booking) => (
              <li key={booking.bookingId} className="nb-card-flat p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold">
                      {booking.customer?.name} · {serviceLabel(booking)}
                    </h3>
                    <p className="text-sm text-nb-muted">
                      {formatThaiDateLong(booking.bookingDate)} · {booking.bookingTime} น.
                    </p>
                  </div>
                  <div className="text-right">
                    <BookingBadge status={booking.status} />
                    <p className="mt-2 text-sm">
                      ยอดสุทธิ {formatBaht(booking.totalPrice)} · ค้าง{" "}
                      <strong>{formatBaht(outstandingAmount(booking))}</strong>
                    </p>
                  </div>
                </div>

                <BalanceForm
                  bookingId={booking.bookingId}
                  outstanding={outstandingAmount(booking)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
