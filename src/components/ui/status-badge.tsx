import { cn } from "@/lib/utils";
import type { BookingStatus, PaymentStatus } from "@/server/db/types";

/** ป้ายสถานะใช้ทั้งไอคอนและข้อความ ไม่สื่อความหมายด้วยสีอย่างเดียว */

const BOOKING_LABEL: Record<BookingStatus, { text: string; className: string; mark: string }> = {
  PENDING: { text: "รออนุมัติ", className: "border-nb-line bg-nb-yellow text-nb-ink", mark: "•" },
  CONFIRMED: { text: "ยืนยันคิวแล้ว", className: "border-nb-line bg-nb-blue text-white", mark: "✓" },
  RESCHEDULED: {
    text: "เลื่อนนัด",
    className: "border-nb-blue bg-nb-blue-soft text-nb-blue-dark",
    mark: "↻",
  },
  COMPLETED: {
    text: "ให้บริการแล้ว",
    className: "border-nb-line bg-nb-ink text-white",
    mark: "✓",
  },
  REJECTED: { text: "ปฏิเสธคำขอ", className: "border-nb-line bg-nb-red text-white", mark: "✕" },
  CANCELLED: {
    text: "ยกเลิกแล้ว",
    className: "border-nb-border bg-nb-soft text-nb-body",
    mark: "✕",
  },
};

const PAYMENT_LABEL: Record<PaymentStatus, { text: string; className: string; mark: string }> = {
  PENDING: { text: "รอตรวจสอบ", className: "border-nb-line bg-nb-yellow text-nb-ink", mark: "•" },
  VERIFIED: { text: "ยืนยันแล้ว", className: "border-nb-line bg-nb-blue text-white", mark: "✓" },
  REJECTED: { text: "ไม่ผ่าน", className: "border-nb-line bg-nb-red text-white", mark: "✕" },
};

export function BookingBadge({ status, className }: { status: BookingStatus; className?: string }) {
  const item = BOOKING_LABEL[status];
  return (
    <span className={cn("nb-chip", item.className, className)}>
      <span aria-hidden="true">{item.mark}</span>
      {item.text}
    </span>
  );
}

export function PaymentBadge({ status, className }: { status: PaymentStatus; className?: string }) {
  const item = PAYMENT_LABEL[status];
  return (
    <span className={cn("nb-chip", item.className, className)}>
      <span aria-hidden="true">{item.mark}</span>
      {item.text}
    </span>
  );
}

export const bookingStatusText = (status: BookingStatus) => BOOKING_LABEL[status].text;
