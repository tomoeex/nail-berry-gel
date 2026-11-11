/**
 * เลือกรอบเวลาแรกที่ว่างบนหน้าจองคิว
 * ถ้าวันที่กำลังดูอยู่เต็มแล้ว จะกดปุ่ม "ดูวันถัดไปที่ร้านเปิด" ให้เอง
 * (ชุดทดสอบรันได้ทุกช่วงเวลาของวัน ไม่ต้องพึ่งว่ายังมีรอบเหลือวันนี้)
 */
export async function pickFirstFreeSlot(page) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    await page.waitForTimeout(900);

    const slot = page
      .locator("button:not([disabled])")
      .filter({ hasText: /^\d{2}:\d{2}$/ })
      .first();

    if (await slot.count()) {
      await slot.click();
      return;
    }

    const nextDay = page.locator('button:has-text("ดูวันถัดไปที่ร้านเปิด")');
    if (await nextDay.count()) await nextDay.click();
  }

  throw new Error("หาเวลาว่างไม่ได้ภายใน 8 วัน");
}
