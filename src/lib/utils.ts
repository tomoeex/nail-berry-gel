/** รวม className แบบไม่ต้องพึ่ง dependency ภายนอก */
export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

/** รหัสใหม่ เช่น bk_3f9a12 (อ่านง่ายกว่า uuid เต็ม ๆ เวลาโชว์ในบิล) */
export function newId(prefix: string): string {
  return `${prefix}_${globalThis.crypto.randomUUID().replace(/-/g, "").slice(0, 10)}`;
}

/** ฿1,250 */
export function formatBaht(amount: number): string {
  return `฿${amount.toLocaleString("th-TH")}`;
}

/** 1,250.- (รูปแบบที่ใช้ในเมนูราคาตาม Mockup) */
export function formatPriceTag(amount: number): string {
  return `${amount.toLocaleString("th-TH")}.-`;
}

/** เลขอ้างอิงบิล เช่น NB-3F9A12 */
export function receiptNumber(bookingId: string): string {
  return `NB-${bookingId.split("_").pop()?.toUpperCase() ?? bookingId.toUpperCase()}`;
}

export function initials(name: string): string {
  return name.trim().slice(0, 1).toUpperCase();
}
