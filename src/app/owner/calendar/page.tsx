import Link from "next/link";
import type { Metadata } from "next";
import { RescheduleForm } from "@/components/owner/booking-decision";
import { BookingBadge } from "@/components/ui/status-badge";
import {
  DAY_HEADERS,
  dayjs,
  formatThaiDateLong,
  isSameDay,
  monthMatrix,
  startOfDay,
  toISODate,
} from "@/lib/datetime";
import { cn, formatBaht } from "@/lib/utils";
import { listBookings } from "@/server/services/bookings";
import { serviceLabel } from "@/lib/booking-display";

export const metadata: Metadata = { title: "ปฏิทินงานนัดหมาย" };

export default async function OwnerCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const params = await searchParams;
  const selected = startOfDay(params.date ?? new Date());
  const cursor = dayjs(selected);
  const cells = monthMatrix(cursor.year(), cursor.month());

  const bookings = await listBookings();
  const monthBookings = bookings.filter(
    (booking) => dayjs(booking.bookingDate).format("YYYY-MM") === cursor.format("YYYY-MM"),
  );
  const dayBookings = bookings
    .filter((booking) => isSameDay(booking.bookingDate, selected))
    .sort((a, b) => a.bookingTime.localeCompare(b.bookingTime));

  const prevMonth = toISODate(cursor.subtract(1, "month").startOf("month").toDate());
  const nextMonth = toISODate(cursor.add(1, "month").startOf("month").toDate());

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="nb-display text-4xl">ปฏิทินงานนัดหมาย</h1>
          <p className="text-sm text-nb-muted">
            เดือน {cursor.format("MMMM BBBB")} · {monthBookings.length} นัดหมาย
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/owner/calendar?date=${prevMonth}`} className="nb-btn nb-btn-quiet">
            ‹ เดือนก่อน
          </Link>
          <Link href={`/owner/calendar?date=${nextMonth}`} className="nb-btn nb-btn-quiet">
            เดือนถัดไป ›
          </Link>
        </div>
      </header>

      <section className="nb-card p-3 sm:p-4">
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold tracking-wider text-nb-muted">
          {DAY_HEADERS.map((day) => (
            <div key={day} className="py-1">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((date, index) => {
            if (!date) return <div key={`empty-${index}`} aria-hidden="true" />;
            const iso = toISODate(date);
            const dayItems = monthBookings.filter((booking) =>
              isSameDay(booking.bookingDate, date),
            );
            const isSelected = isSameDay(date, selected);
            const isToday = isSameDay(date, new Date());

            return (
              <Link
                key={iso}
                href={`/owner/calendar?date=${iso}`}
                aria-current={isSelected ? "date" : undefined}
                className={cn(
                  "min-h-16 border-2 p-1 text-left text-xs transition-colors",
                  isSelected
                    ? "border-nb-line bg-nb-yellow"
                    : "border-nb-border bg-white hover:border-nb-line",
                )}
              >
                <span className={cn("font-semibold", isToday && "text-nb-red")}>{date.getDate()}</span>
                {dayItems.length > 0 ? (
                  <span className="mt-1 block border-2 border-nb-line bg-nb-blue px-1 text-center text-[10px] text-white">
                    {dayItems.length} คิว
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold">{formatThaiDateLong(selected)}</h2>
        <div className="nb-rule mt-2 mb-3 w-16" />

        {dayBookings.length === 0 ? (
          <p className="nb-card-flat p-6 text-center text-sm text-nb-muted">
            วันนี้ไม่มีนัดหมาย
          </p>
        ) : (
          <ul className="space-y-3">
            {dayBookings.map((booking) => (
              <li key={booking.bookingId} className="nb-card-flat p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">
                      {booking.bookingTime} · {serviceLabel(booking)}
                    </p>
                    <p className="text-sm text-nb-muted">
                      {booking.customer?.name} · {booking.customer?.phone ?? "ไม่มีเบอร์"}
                    </p>
                    <p className="text-xs text-nb-muted">
                      ใช้เวลา {booking.durationMin} นาที · ช่าง {booking.staff?.staffName ?? "-"}
                    </p>
                  </div>
                  <div className="text-right">
                    <BookingBadge status={booking.status} />
                    <p className="mt-2 font-semibold">{formatBaht(booking.totalPrice)}</p>
                  </div>
                </div>

                <RescheduleForm
                  bookingId={booking.bookingId}
                  defaultDate={toISODate(booking.bookingDate)}
                  defaultTime={booking.bookingTime}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
