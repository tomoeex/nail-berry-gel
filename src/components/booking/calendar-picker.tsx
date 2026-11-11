"use client";

import { useMemo, useState } from "react";
import { DAY_HEADERS, dayjs, monthMatrix, startOfDay, toISODate } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import type { DayAvailability } from "@/server/services/bookings";

interface CalendarPickerProps {
  value: string;
  onChange: (iso: string) => void;
  closedWeekdays: number[];
  /** สถานะรายวันของเดือนที่กำลังดูอยู่ (ว่างกี่รอบ / มีคิวของเราไหม) */
  availability?: Map<string, DayAvailability>;
  onMonthChange?: (monthISO: string) => void;
  loading?: boolean;
  /** จำนวนวันล่วงหน้าที่เปิดให้จอง */
  horizonDays?: number;
}

/** ปฏิทินเลือกวันจอง พร้อมแสดงว่าวันไหนเต็ม ว่างกี่รอบ และวันไหนเรามีคิวอยู่แล้ว */
export function CalendarPicker({
  value,
  onChange,
  closedWeekdays,
  availability,
  onMonthChange,
  loading,
  horizonDays = 60,
}: CalendarPickerProps) {
  const today = startOfDay(new Date());
  const [cursor, setCursor] = useState(() => dayjs(value || today).startOf("month"));

  const cells = useMemo(() => monthMatrix(cursor.year(), cursor.month()), [cursor]);
  const maxDate = dayjs(today).add(horizonDays, "day");

  function moveMonth(delta: number) {
    const next = cursor.add(delta, "month");
    setCursor(next);
    onMonthChange?.(next.format("YYYY-MM"));
  }

  function isDisabled(date: Date) {
    const day = dayjs(date);
    if (day.isBefore(dayjs(today), "day")) return true;
    if (day.isAfter(maxDate, "day")) return true;
    if (closedWeekdays.includes(date.getDay())) return true;
    const info = availability?.get(toISODate(date));
    return info ? info.free === 0 : false;
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          className="nb-btn nb-btn-quiet"
          onClick={() => moveMonth(-1)}
          aria-label="เดือนก่อนหน้า"
        >
          ‹
        </button>
        <p className="text-sm font-semibold">
          {cursor.format("MMMM BBBB")}
          {loading ? <span className="ml-2 font-normal text-nb-muted">กำลังโหลด...</span> : null}
        </p>
        <button
          type="button"
          className="nb-btn nb-btn-quiet"
          onClick={() => moveMonth(1)}
          aria-label="เดือนถัดไป"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-nb-muted">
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
          const info = availability?.get(iso);
          const disabled = isDisabled(date);
          const selected = iso === value;
          const isToday = iso === toISODate(today);

          const label = info
            ? info.closed
              ? "ร้านปิด"
              : info.past
                ? "ผ่านไปแล้ว"
                : info.free === 0
                  ? "เต็ม"
                  : `ว่าง ${info.free} รอบ`
            : undefined;

          return (
            <button
              key={iso}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              aria-label={label ? `${date.getDate()} ${label}` : String(date.getDate())}
              title={label}
              onClick={() => onChange(iso)}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[2px] border px-1 py-1.5 text-sm transition-colors",
                selected
                  ? "border-nb-line bg-nb-red font-semibold text-white"
                  : disabled
                    ? "border-nb-border bg-nb-soft/50 text-nb-muted/60"
                    : "border-nb-border bg-white hover:border-nb-line hover:bg-nb-yellow-soft",
                !selected && isToday && "border-nb-line font-semibold",
              )}
            >
              <span>{date.getDate()}</span>

              {/* แถบสถานะใต้ตัวเลขวันที่ */}
              {info && !info.closed && !info.past ? (
                info.free === 0 ? (
                  <span
                    className={cn("text-[10px] leading-none", selected ? "text-white" : "text-nb-red")}
                  >
                    เต็ม
                  </span>
                ) : (
                  <span
                    className={cn(
                      "text-[10px] leading-none",
                      selected ? "text-white" : "text-nb-muted",
                    )}
                  >
                    ว่าง {info.free}
                  </span>
                )
              ) : null}

              {/* จุดสีน้ำเงิน = วันที่เรามีคิวจองไว้แล้ว */}
              {info && info.mine > 0 ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-1.5 rounded-full",
                    selected ? "bg-white" : "bg-nb-blue",
                  )}
                />
              ) : null}
            </button>
          );
        })}
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-nb-muted">
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2.5 rounded-full bg-nb-blue" />
          วันที่คุณมีคิวจองไว้แล้ว
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2.5 border border-nb-border bg-nb-soft/50" />
          ร้านปิด / เต็ม / เลยวันไปแล้ว
        </li>
      </ul>
    </div>
  );
}
