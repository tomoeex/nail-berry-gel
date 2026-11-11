import { SLOT_BUCKETS, type SlotBucketKey } from "@/config/brand";
import { isSameDay, toMinutes, toTimeString } from "@/lib/datetime";
import type { BookingRow, BookingStatus } from "@/server/db/types";

/**
 * Simple Booking Algorithm
 * ---------------------------------------------------------------------------
 * อ้างอิงงานวิจัย Kumar, N., et al. (2025) และ Arora, J. K., et al. (2025)
 * หลักการ: ไล่ตรวจรายการจองเดิมทีละรายการ (Linear Scan) เปรียบเทียบเวลาเริ่ม-จบ
 * ถ้าช่วงเวลาทับซ้อนกันแม้เพียงนาทีเดียว ถือว่าคิวชนและปฏิเสธการจองนั้น
 *
 * เงื่อนไขทับซ้อน: startA < endB && startB < endA
 */

/** สถานะที่ยังกินคิวอยู่จริง (REJECTED / CANCELLED ไม่นับ) */
export const BLOCKING_STATUSES: BookingStatus[] = [
  "PENDING",
  "CONFIRMED",
  "RESCHEDULED",
  "COMPLETED",
];

export interface TimeRange {
  start: number; // นาทีนับจากเที่ยงคืน
  end: number;
}

export function rangeOf(time: string, durationMin: number): TimeRange {
  const start = toMinutes(time);
  return { start, end: start + durationMin };
}

export function overlaps(a: TimeRange, b: TimeRange): boolean {
  return a.start < b.end && b.start < a.end;
}

export interface ConflictCheckInput {
  bookingDate: Date | string;
  bookingTime: string;
  durationMin: number;
  staffId?: string | null;
  /** ใช้ตอนเลื่อนนัด เพื่อไม่ให้คิวของตัวเองชนกับตัวเอง */
  ignoreBookingId?: string;
}

/** คืนรายการจองเดิมที่ชนกับคิวที่ขอจองใหม่ (ว่าง = จองได้) */
export function findConflicts(
  candidate: ConflictCheckInput,
  existing: BookingRow[],
): BookingRow[] {
  const candidateRange = rangeOf(candidate.bookingTime, candidate.durationMin);

  return existing.filter((booking) => {
    if (booking.bookingId === candidate.ignoreBookingId) return false;
    if (!BLOCKING_STATUSES.includes(booking.status)) return false;
    if (!isSameDay(booking.bookingDate, candidate.bookingDate)) return false;
    if (candidate.staffId && booking.staffId && booking.staffId !== candidate.staffId) return false;
    return overlaps(candidateRange, rangeOf(booking.bookingTime, booking.durationMin));
  });
}

export function isSlotFree(candidate: ConflictCheckInput, existing: BookingRow[]): boolean {
  return findConflicts(candidate, existing).length === 0;
}

export interface SlotOption {
  time: string;
  bucket: SlotBucketKey;
  available: boolean;
  reason?: string;
}

export interface BuildSlotsInput {
  date: Date;
  durationMin: number;
  openTime: string;
  closeTime: string;
  stepMin?: number;
  staffId?: string | null;
  existing: BookingRow[];
  now?: Date;
  closedWeekdays?: number[]; // 0 = อาทิตย์
}

function bucketOf(time: string): SlotBucketKey {
  const minutes = toMinutes(time);
  const found = SLOT_BUCKETS.find(
    (bucket) => minutes >= toMinutes(bucket.from) && minutes <= toMinutes(bucket.to),
  );
  return (found?.key ?? "LATE") as SlotBucketKey;
}

/**
 * สร้างรายการช่วงเวลาที่เปิดให้จองในวันนั้น พร้อมสถานะว่าง/ไม่ว่าง
 * (หน้าจอ Booking จะจัดกลุ่มเป็น MORNING / AFTERNOON / LATE ตาม Mockup)
 */
export function buildSlots(input: BuildSlotsInput): SlotOption[] {
  const {
    date,
    durationMin,
    openTime,
    closeTime,
    stepMin = 30,
    staffId,
    existing,
    now = new Date(),
    closedWeekdays = [0],
  } = input;

  if (closedWeekdays.includes(date.getDay())) return [];

  const open = toMinutes(openTime);
  const close = toMinutes(closeTime);
  const slots: SlotOption[] = [];

  for (let start = open; start + durationMin <= close; start += stepMin) {
    const time = toTimeString(start);
    const isToday = isSameDay(date, now);
    const alreadyPassed = isToday && start <= now.getHours() * 60 + now.getMinutes();

    if (alreadyPassed) {
      slots.push({ time, bucket: bucketOf(time), available: false, reason: "เลยเวลาแล้ว" });
      continue;
    }

    const free = isSlotFree(
      { bookingDate: date, bookingTime: time, durationMin, staffId },
      existing,
    );

    slots.push({
      time,
      bucket: bucketOf(time),
      available: free,
      reason: free ? undefined : "มีคิวแล้ว",
    });
  }

  return slots;
}
