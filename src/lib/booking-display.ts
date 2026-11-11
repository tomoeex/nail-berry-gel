import type { BookingItemRow, ServiceRow } from "@/server/db/types";

interface BookingLike {
  items?: BookingItemRow[];
  service?: ServiceRow | null;
}

/**
 * ชื่อบริการของคิวหนึ่ง ๆ
 * หนึ่งคิวเลือกได้หลายบริการ จึงต่อชื่อด้วย " + "
 * ถ้าเป็นข้อมูลเก่าที่ยังไม่มีรายการย่อย จะถอยไปใช้บริการหลักแทน
 */
export function serviceLabel(booking: BookingLike): string {
  if (booking.items?.length) {
    return booking.items.map((item) => item.serviceName).join(" + ");
  }
  return booking.service?.serviceName ?? "-";
}

/** จำนวนบริการในคิวนั้น ใช้แสดงป้าย "+2 รายการ" */
export function serviceCount(booking: BookingLike): number {
  return booking.items?.length ?? (booking.service ? 1 : 0);
}
