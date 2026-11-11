import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { SlipUploadForm } from "@/components/booking/slip-upload-form";
import { PrintButton } from "@/components/ui/print-button";
import { BookingBadge, PaymentBadge } from "@/components/ui/status-badge";
import { formatThaiDateLong, formatThaiDateTime } from "@/lib/datetime";
import { currentUser } from "@/lib/guard";
import { formatBaht, receiptNumber } from "@/lib/utils";
import { depositDeadline, getBookingDetail } from "@/server/services/bookings";
import { outstandingAmount, paidAmount } from "@/server/services/payments";
import { getShopProfile } from "@/server/services/catalog";
import { serviceLabel } from "@/lib/booking-display";

export const metadata: Metadata = { title: "บิลยืนยันการจอง (E-Receipt)" };

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/login");

  const booking = await getBookingDetail(id);
  if (!booking) notFound();

  const shop = await getShopProfile();
  // เส้นตายส่งสลิปตามผังงาน เลยกำหนดแล้วระบบยกเลิกคิวให้เอง
  const slipDueAt = depositDeadline(booking.createdAt, shop.depositHours);

  const isOwnerView = user.role === "OWNER" || user.role === "ADMIN";
  if (booking.custId !== user.id && !isOwnerView) redirect("/me/bookings");

  const deposit = booking.payments.find((payment) => payment.kind === "DEPOSIT");
  const paid = paidAmount(booking);
  const outstanding = outstandingAmount(booking);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <article className="nb-card grid overflow-hidden md:grid-cols-[0.8fr_1.2fr]">
        <div className="bg-nb-blue p-6 text-white">
          <span className="nb-chip bg-nb-yellow text-nb-ink">SUCCESSFUL</span>
          <h1 className="nb-display mt-4 text-3xl">ขอบคุณที่เลือกใช้บริการ</h1>
          <p className="mt-3 text-sm text-white/85">
            เราได้รับคำขอจองคิวของคุณเรียบร้อยแล้ว
            เจ้าของร้านจะตรวจสอบรายละเอียดลายเล็บและยืนยันคิวให้อีกครั้ง
          </p>

          {booking.nailImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={booking.nailImageUrl}
              alt="รูปลายเล็บที่แนบมากับการจอง"
              className="mt-6 w-full border-2 border-white/70 object-cover"
            />
          ) : null}
        </div>

        <div className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-semibold">บิลยืนยันการจองคิว (E-Receipt)</h2>
              <p className="mt-1 text-xs tracking-widest text-nb-muted uppercase">
                transaction reference: {receiptNumber(booking.bookingId)}
              </p>
            </div>
            <BookingBadge status={booking.status} />
          </div>

          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="nb-label">รหัสการจอง</dt>
              <dd className="text-lg font-semibold text-nb-red">#{receiptNumber(booking.bookingId)}</dd>
            </div>
            <div>
              <dt className="nb-label">ชื่อลูกค้า</dt>
              <dd className="font-semibold">{booking.customer?.name ?? "-"}</dd>
            </div>
            <div>
              <dt className="nb-label">บริการที่เลือก</dt>
              <dd className="font-semibold">{serviceLabel(booking)}</dd>
            </div>
            <div>
              <dt className="nb-label">วันและเวลา</dt>
              <dd className="font-semibold">
                {formatThaiDateLong(booking.bookingDate)} {booking.bookingTime} น.
              </dd>
            </div>
            {booking.staff ? (
              <div>
                <dt className="nb-label">ช่างผู้ให้บริการ</dt>
                <dd className="font-semibold">ช่าง{booking.staff.staffName}</dd>
              </div>
            ) : null}
            {booking.promotion ? (
              <div className="sm:col-span-2">
                <dt className="nb-label">โปรโมชันที่ใช้</dt>
                <dd className="font-semibold">
                  {booking.promotion.title} (ลด {formatBaht(booking.discount)})
                </dd>
              </div>
            ) : null}
            {booking.note ? (
              <div className="sm:col-span-2">
                <dt className="nb-label">โน้ตถึงช่าง</dt>
                <dd className="text-sm">{booking.note}</dd>
              </div>
            ) : null}
          </dl>

          <div className="mt-6 border-l-4 border-nb-yellow bg-nb-paper p-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="nb-label">ยอดสุทธิ</p>
                <p className="nb-display text-3xl">{formatBaht(booking.totalPrice)}</p>
              </div>
              <div className="text-right text-xs text-nb-muted">
                <p>ชำระแล้ว {formatBaht(paid)}</p>
                <p>คงเหลือชำระหน้าร้าน {formatBaht(outstanding)}</p>
                <p className="text-nb-blue">Payment via QR PromptPay</p>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <p className="nb-label">สถานะมัดจำ</p>
            {deposit ? (
              <div className="flex items-center gap-2">
                <PaymentBadge status={deposit.status} />
                <span className="text-sm">{formatBaht(deposit.amount)}</span>
              </div>
            ) : (
              <>
                <p className="text-sm text-nb-muted">
                  ยังไม่ได้แนบหลักฐานการโอนมัดจำ {formatBaht(booking.depositDue)}
                </p>
                {booking.status === "PENDING" && booking.depositDue > 0 ? (
                  <p className="mt-2 border-l-4 border-nb-red bg-nb-yellow-soft px-3 py-2 text-sm">
                    ส่งสลิปภายใน <strong>{formatThaiDateTime(slipDueAt)} น.</strong>{" "}
                    (ภายใน {shop.depositHours} ชั่วโมงหลังกดจอง)
                    ถ้าเลยกำหนด ระบบจะยกเลิกคิวนี้อัตโนมัติและคืนแต้มที่ใช้ไปให้
                  </p>
                ) : null}
                {booking.custId === user.id ? (
                  <SlipUploadForm bookingId={booking.bookingId} amount={booking.depositDue} />
                ) : null}
              </>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-3 print:hidden">
            <PrintButton />
            <Link href="/me/bookings" className="nb-btn nb-btn-ghost">
              ดูคิวของฉัน
            </Link>
            <Link href="/" className="nb-btn nb-btn-ghost">
              กลับสู่หน้าหลัก
            </Link>
          </div>

          <p className="mt-4 text-[11px] text-nb-muted">
            กรุณาแสดงหน้านี้หรือใบเสร็จที่พิมพ์ต่อร้านก่อนเริ่มรับบริการ
          </p>
        </div>
      </article>
    </main>
  );
}
