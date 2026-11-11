import Link from "next/link";
import type { Metadata } from "next";
import { BookingBadge } from "@/components/ui/status-badge";
import { formatThaiDate } from "@/lib/datetime";
import { formatBaht, receiptNumber } from "@/lib/utils";
import { listBookings } from "@/server/services/bookings";
import { paidAmount } from "@/server/services/payments";
import { serviceLabel } from "@/lib/booking-display";

export const metadata: Metadata = { title: "รายการจองทั้งหมด" };

export default async function AdminBookingsPage() {
  const bookings = (await listBookings()).sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  );

  return (
    <div>
      <h1 className="nb-display text-4xl">รายการจองทั้งหมด</h1>
      <p className="mb-5 text-sm text-nb-muted">
        ข้อมูลการจองทุกสถานะ ใช้ตรวจสอบย้อนหลังและดึงไปวิเคราะห์ต่อ
      </p>

      <div className="nb-table-wrap">
        <table className="nb-table min-w-[52rem]">
          <thead>
            <tr>
              <th scope="col">
                รหัส
              </th>
              <th scope="col">
                ลูกค้า
              </th>
              <th scope="col">
                บริการ
              </th>
              <th scope="col">
                วันเวลา
              </th>
              <th scope="col" className="text-right">
                ยอดสุทธิ
              </th>
              <th scope="col" className="text-right">
                ชำระแล้ว
              </th>
              <th scope="col">
                สถานะ
              </th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.bookingId}>
                <th scope="row">
                  <Link
                    href={`/booking/${booking.bookingId}/receipt`}
                    className="font-mono text-xs underline"
                  >
                    #{receiptNumber(booking.bookingId)}
                  </Link>
                </th>
                <td>{booking.customer?.name ?? "-"}</td>
                <td>
                  {serviceLabel(booking)}
                  {booking.promotion ? (
                    <span className="block text-xs text-nb-blue-dark">
                      {booking.promotion.title}
                    </span>
                  ) : null}
                </td>
                <td className="whitespace-nowrap">
                  {formatThaiDate(booking.bookingDate)} {booking.bookingTime}
                </td>
                <td className="text-right font-semibold whitespace-nowrap">
                  {formatBaht(booking.totalPrice)}
                </td>
                <td className="text-right whitespace-nowrap">
                  {formatBaht(paidAmount(booking))}
                </td>
                <td>
                  <BookingBadge status={booking.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
