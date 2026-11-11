import dayjs from "dayjs";
import "dayjs/locale/th";
import buddhistEra from "dayjs/plugin/buddhistEra";
import customParseFormat from "dayjs/plugin/customParseFormat";
import isSameOrAfter from "dayjs/plugin/isSameOrAfter";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(buddhistEra);
dayjs.extend(customParseFormat);
dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);
dayjs.extend(relativeTime);
dayjs.locale("th");

export { dayjs };

export const THAI_DAY_SHORT = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
export const DAY_HEADERS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

/** "HH:mm" -> จำนวนนาทีนับจากเที่ยงคืน (ใช้โดย Simple Booking Algorithm) */
export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map((part) => Number.parseInt(part, 10));
  return (h || 0) * 60 + (m || 0);
}

/** จำนวนนาที -> "HH:mm" */
export function toTimeString(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** ตัดเวลาออกให้เหลือเฉพาะวันที่ (เทียบกับคอลัมน์ booking_date ชนิด DATE) */
export function startOfDay(value: Date | string): Date {
  const d = new Date(value);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function isSameDay(a: Date | string, b: Date | string): boolean {
  return startOfDay(a).getTime() === startOfDay(b).getTime();
}

/** 11 พ.ย. 2568 */
export function formatThaiDate(value: Date | string): string {
  return dayjs(value).format("D MMM BBBB");
}

/** วันอังคารที่ 11 พฤศจิกายน 2568 */
export function formatThaiDateLong(value: Date | string): string {
  return dayjs(value).format("dddd D MMMM BBBB");
}

export function formatThaiDateTime(value: Date | string): string {
  return `${dayjs(value).format("D MMM BBBB")} ${dayjs(value).format("HH:mm")} น.`;
}

export function formatRelative(value: Date | string): string {
  return dayjs(value).fromNow();
}

/** คืนค่า YYYY-MM-DD สำหรับใช้เป็นค่าใน input/query string */
export function toISODate(value: Date | string): string {
  return dayjs(value).format("YYYY-MM-DD");
}

/** ตารางวันของเดือน จัดเรียงแบบจันทร์ขึ้นต้นสัปดาห์ (ตาม Mockup หน้า Booking) */
export function monthMatrix(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leading = (first.getDay() + 6) % 7; // จันทร์ = 0
  const cells: (Date | null)[] = Array.from({ length: leading }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(new Date(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
