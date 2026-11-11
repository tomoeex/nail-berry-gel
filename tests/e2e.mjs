/**
 * ทดสอบการใช้งานจริงผ่านเบราว์เซอร์ (Chrome) ทุกฟังก์ชันที่ผู้ใช้กดได้
 * ใช้: npm run dev ค้างไว้ แล้ว node tests/e2e.mjs
 */
import { chromium } from "playwright-core";
import { pickFirstFreeSlot } from "./slot-helper.mjs";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const results = [];
const pageErrors = [];

let currentStep = "-";

async function step(name, fn) {
  currentStep = name;
  try {
    await fn();
    results.push(["PASS", name, ""]);
    console.log(`  PASS  ${name}`);
  } catch (error) {
    results.push(["FAIL", name, error.message.split("\n")[0]]);
    console.log(`  FAIL  ${name}\n        ${error.message.split("\n")[0]}`);
  }
}

function watch(page, tag) {
  page.on("pageerror", (e) =>
    pageErrors.push(`${tag} [${currentStep}] [${page.url()}]: ${e.message}`),
  );
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("favicon")) {
      pageErrors.push(`${tag} console: ${m.text()}`);
    }
  });
}

async function login(page, username) {
  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await page.fill('input[name="username"]', username);
  await page.fill('input[name="password"]', "nail1234");
  await page.locator('main button[type="submit"]').first().click();
  await page.waitForURL("**/login/otp", { timeout: 20000 });
  const code = (await page.textContent("body")).match(/\b(\d{6})\b/)?.[1];
  await page.fill('input[name="code"]', code);
  await page.locator('main button[type="submit"]').first().click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 20000 });
}

const browser = await chromium.launch({ channel: "chrome", args: ["--no-sandbox"] });
const viewport = { width: 1440, height: 950 };

/* ------------------------------- ลูกค้า ---------------------------------- */
const cctx = await browser.newContext({ viewport, locale: "th-TH" });
const cust = await cctx.newPage();
watch(cust, "customer");

/* แขกที่ยังไม่ได้เข้าสู่ระบบ ใช้บริบทแยกเพื่อไม่ให้ไปกวน session ของลูกค้าหลัก */
await step("ยังไม่ได้เข้าสู่ระบบ กดจองคิวแล้วเด้งไปหน้าเข้าสู่ระบบ", async () => {
  const guestCtx = await browser.newContext({ viewport, locale: "th-TH" });
  const guest = await guestCtx.newPage();
  watch(guest, "guest");

  try {
    await guest.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
    await guest.locator('a[href^="/booking"]').first().click();
    await guest.waitForURL("**/login**", { timeout: 20000 });

    const next = new URL(guest.url()).searchParams.get("next");
    if (!next || !next.startsWith("/booking")) {
      throw new Error(`ต้องจำปลายทางไว้ที่ next แต่ได้ ${guest.url()}`);
    }
    if (!(await guest.textContent("body")).includes("สมัครสมาชิก")) {
      throw new Error("หน้าเข้าสู่ระบบต้องมีทางไปสมัครสมาชิก");
    }

    // เข้าสู่ระบบจากหน้านี้แล้วต้องถูกพากลับมาหน้าจองคิว
    await guest.fill('input[name="username"]', "kawisara");
    await guest.fill('input[name="password"]', "nail1234");
    await guest.locator('main button[type="submit"]').first().click();
    await guest.waitForURL("**/login/otp", { timeout: 20000 });
    const code = (await guest.textContent("body")).match(/\b(\d{6})\b/)?.[1];
    await guest.fill('input[name="code"]', code);
    await guest.locator('main button[type="submit"]').first().click();
    await guest.waitForURL("**/booking**", { timeout: 20000 });
  } finally {
    await guestCtx.close();
  }
});

await step("สมัครสมาชิกใหม่", async () => {
  const suffix = Date.now().toString().slice(-6);
  await cust.goto(`${BASE}/register`, { waitUntil: "domcontentloaded" });
  await cust.fill('input[name="name"]', "ผู้ทดสอบ ระบบ");
  await cust.fill('input[name="username"]', `tester${suffix}`);
  await cust.fill('input[name="phone"]', "0891234567");
  await cust.fill('input[name="password"]', "nail12345");
  await cust.fill('input[name="confirmPassword"]', "nail12345");
  await cust.locator('main button[type="submit"]').first().click();
  await cust.waitForURL("**/login?registered=1", { timeout: 20000 });
});

await step("แจ้งเตือนเมื่อรหัสผ่านไม่ตรงกัน", async () => {
  await cust.goto(`${BASE}/register`, { waitUntil: "domcontentloaded" });
  await cust.fill('input[name="name"]', "ทดสอบ ผิด");
  await cust.fill('input[name="username"]', `bad${Date.now().toString().slice(-6)}`);
  await cust.fill('input[name="phone"]', "0891234567");
  await cust.fill('input[name="password"]', "nail12345");
  await cust.fill('input[name="confirmPassword"]', "nail99999");
  await cust.locator('main button[type="submit"]').first().click();
  await cust.waitForSelector("text=รหัสผ่านทั้งสองช่องไม่ตรงกัน", { timeout: 15000 });
});

await step("รหัสผ่านผิดต้องขึ้นข้อความเตือน", async () => {
  await cust.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await cust.fill('input[name="username"]', "kawisara");
  await cust.fill('input[name="password"]', "wrongpass");
  await cust.locator('main button[type="submit"]').first().click();
  await cust.waitForSelector("text=ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง", { timeout: 15000 });
});

await step("เข้าสู่ระบบลูกค้า (2FA)", async () => {
  await login(cust, "kawisara");
  if (!cust.url().includes("/me")) throw new Error(`ไปที่ ${cust.url()} แทน /me`);
});

let bookingUrl = "";
await step("จองคิวใหม่พร้อมโปรโมชันจนได้บิล", async () => {
  await cust.goto(`${BASE}/booking`, { waitUntil: "domcontentloaded" });

  // ขั้นที่ 1 เลือกบริการ
  await cust.waitForSelector('input[name="serviceChoice"]');
  await cust.locator('input[name="serviceChoice"]').first().check();
  await cust.click('button:has-text("ถัดไป: เลือกวันและเวลา")');

  // ขั้นที่ 2 เลือกวันและเวลา
  await cust.waitForSelector("text=เลือกเวลา", { timeout: 15000 });
  await pickFirstFreeSlot(cust);
  await cust.click('button:has-text("ถัดไป: กรอกรายละเอียด")');

  // ขั้นที่ 3 รายละเอียดและยืนยัน
  await cust.waitForSelector('textarea[name="note"]', { timeout: 15000 });
  await cust.fill('textarea[name="note"]', "ทดสอบจองคิวอัตโนมัติ");
  await cust.locator('input[name="promoChoice"]').nth(1).check();
  await cust.click('button[type="submit"]:has-text("ยืนยันการจอง")');
  await cust.waitForURL("**/receipt", { timeout: 25000 });
  bookingUrl = cust.url();
});

await step("เลือกได้หลายบริการในคิวเดียว", async () => {
  await cust.goto(`${BASE}/booking`, { waitUntil: "domcontentloaded" });
  await cust.waitForSelector('input[name="serviceChoice"]');

  const boxes = cust.locator('input[name="serviceChoice"]');
  await boxes.nth(0).check();
  await boxes.nth(1).check();

  const summary = await cust.textContent("main");
  if (!summary.includes("เลือกไว้ 2 รายการ")) {
    throw new Error("ไม่แสดงจำนวนบริการที่เลือกรวมกัน");
  }

  await cust.click('button:has-text("ถัดไป: เลือกวันและเวลา")');
  await pickFirstFreeSlot(cust);
  await cust.click('button:has-text("ถัดไป: กรอกรายละเอียด")');
  await cust.click('button[type="submit"]:has-text("ยืนยันการจอง")');
  await cust.waitForURL("**/receipt", { timeout: 25000 });

  const receipt = await cust.textContent("main");
  if (!receipt.includes(" + ")) throw new Error("บิลไม่แสดงบริการทั้งสองรายการ");
});

await step("เลือกช่างได้ในขั้นตอนเลือกวันและเวลา", async () => {
  await cust.goto(`${BASE}/booking`, { waitUntil: "domcontentloaded" });
  await cust.waitForSelector('input[name="serviceChoice"]');
  await cust.click('button:has-text("ถัดไป: เลือกวันและเวลา")');

  const group = cust.locator('div[role="radiogroup"][aria-label="เลือกช่าง"]');
  await group.waitFor({ timeout: 15000 });
  const options = await group.locator('input[name="staffChoice"]').count();
  if (options < 2) throw new Error(`ควรมีตัวเลือกช่างอย่างน้อย 2 แบบ แต่พบ ${options}`);

  await group.locator('input[name="staffChoice"]').nth(1).check();
  await cust.waitForTimeout(1200);

  const summary = await cust.textContent("aside");
  if (summary.includes("ร้านจัดให้")) throw new Error("เลือกช่างแล้วสรุปยังไม่เปลี่ยน");
});

await step("แถบขั้นตอน 1-2-3 ทำงานและย้อนกลับได้", async () => {
  await cust.goto(`${BASE}/booking`, { waitUntil: "domcontentloaded" });
  const steps = await cust.locator('nav[aria-label="ขั้นตอนการจองคิว"] li').count();
  if (steps !== 3) throw new Error(`ควรมี 3 ขั้นตอน แต่พบ ${steps}`);

  await cust.click('button:has-text("ถัดไป: เลือกวันและเวลา")');
  await cust.waitForSelector('button:has-text("ย้อนกลับ")', { timeout: 10000 });
  await cust.click('button:has-text("ย้อนกลับ")');
  await cust.waitForSelector('button:has-text("ถัดไป: เลือกวันและเวลา")', { timeout: 10000 });
});

await step("ปฏิทินแสดงจำนวนรอบว่างและวันที่มีคิวของเรา", async () => {
  await cust.goto(`${BASE}/booking`, { waitUntil: "domcontentloaded" });
  await cust.click('button:has-text("ถัดไป: เลือกวันและเวลา")');
  await cust.waitForTimeout(2500);

  const calendar = await cust.textContent('section:has-text("เลือกวันที่")');
  if (!calendar.includes("ว่าง")) throw new Error("ปฏิทินไม่แสดงจำนวนรอบว่าง");
  if (!calendar.includes("วันที่คุณมีคิวจองไว้แล้ว")) {
    throw new Error("ปฏิทินไม่มีคำอธิบายสัญลักษณ์คิวของตัวเอง");
  }
});

await step("บิลแสดงรหัสการจองและยอดเงิน", async () => {
  if (bookingUrl) await cust.goto(bookingUrl, { waitUntil: "domcontentloaded" });
  const text = await cust.textContent("body");
  if (!text.includes("E-Receipt")) throw new Error("ไม่พบหัวข้อ E-Receipt");
  if (!text.includes("#NB-")) throw new Error("ไม่พบรหัสการจอง");
  // ผังงานฝั่งลูกค้า: ต้องบอกเส้นตายส่งสลิป เลยกำหนดแล้วระบบยกเลิกให้เอง
  if (!text.includes("ส่งสลิปภายใน")) throw new Error("บิลไม่แจ้งกำหนดส่งสลิปมัดจำ");
  if (!text.includes("ยกเลิกคิวนี้อัตโนมัติ")) {
    throw new Error("บิลไม่แจ้งว่าเลยกำหนดแล้วระบบจะยกเลิกคิวให้เอง");
  }
});

await step("ส่งข้อความในแชตลูกค้า", async () => {
  await cust.goto(`${BASE}/me/chat`, { waitUntil: "domcontentloaded" });
  await cust.fill('input[name="text"]', "สวัสดีค่ะ ทดสอบส่งข้อความ");
  await cust.click('button[type="submit"]:has-text("ส่ง")');
  await cust.waitForSelector("text=ทดสอบส่งข้อความ", { timeout: 15000 });
});

await step("แก้ไขข้อมูลส่วนตัว", async () => {
  await cust.goto(`${BASE}/me/profile`, { waitUntil: "domcontentloaded" });
  await cust.fill('input[name="phone"]', "0822222223");
  await cust.locator('main button[type="submit"]').first().click();
  await cust.waitForSelector("text=บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว", { timeout: 15000 });
});

await step("เขียนรีวิวงานที่เสร็จแล้ว", async () => {
  await cust.goto(`${BASE}/me/bookings`, { waitUntil: "domcontentloaded" });
  const box = cust.locator('textarea[name="reviewText"]').first();
  if ((await box.count()) === 0) throw new Error("ไม่มีงานที่เสร็จแล้วและยังไม่ได้รีวิว");
  await box.waitFor({ timeout: 15000 });
  await box.fill("ทดสอบรีวิวอัตโนมัติ ลายสวยมาก");
  await cust.locator('button[type="submit"]:has-text("ส่งรีวิว")').first().click();
  await cust.waitForSelector("text=ขอบคุณสำหรับรีวิว", { timeout: 15000 });
});

await step("ยกเลิกคิวผ่านกล่องยืนยัน", async () => {
  await cust.goto(`${BASE}/me/bookings`, { waitUntil: "domcontentloaded" });
  await cust.locator('button:has-text("ยกเลิกคิว")').first().click();
  await cust.waitForSelector("dialog[open]", { timeout: 10000 });
  await cust.locator('dialog[open] button:has-text("ยกเลิกคิวนี้")').click();
  await cust.waitForTimeout(2500);
  await cust.reload({ waitUntil: "domcontentloaded" });
  if (!(await cust.textContent("body")).includes("ยกเลิก")) {
    throw new Error("ไม่พบสถานะยกเลิกหลังยืนยัน");
  }
});

await step("หน้าแต้มสะสมแสดงยอดและประวัติ", async () => {
  await cust.goto(`${BASE}/me/points`, { waitUntil: "domcontentloaded" });
  const text = await cust.textContent("main");
  if (!text.includes("แต้มคงเหลือของคุณ")) throw new Error("ไม่พบยอดแต้มคงเหลือ");
  if (!text.includes("ย้ายแต้มสะสมเดิมจากบัตรสะสมแต้มทาง LINE")) {
    throw new Error("ไม่พบประวัติแต้มที่ย้ายมาจาก LINE");
  }
});

await step("จองคิวพร้อมใช้แต้มสะสม", async () => {
  await cust.goto(`${BASE}/booking`, { waitUntil: "domcontentloaded" });
  await cust.waitForSelector('input[name="serviceChoice"]');
  await cust.locator('input[name="serviceChoice"]').first().check();
  await cust.click('button:has-text("ถัดไป: เลือกวันและเวลา")');

  await cust.waitForSelector("text=เลือกเวลา", { timeout: 15000 });
  await pickFirstFreeSlot(cust);
  await cust.click('button:has-text("ถัดไป: กรอกรายละเอียด")');

  const usePoints = cust.locator('input[type="checkbox"]').first();
  await usePoints.waitFor({ timeout: 15000 });
  await usePoints.check();

  const summary = await cust.textContent("main");
  if (!summary.includes("ส่วนลดแต้ม")) throw new Error("สรุปยอดไม่แสดงส่วนลดจากแต้ม");

  await cust.click('button[type="submit"]:has-text("ยืนยันการจอง")');
  await cust.waitForURL("**/receipt", { timeout: 25000 });
});

await step("หน้าติดต่อมีแผนที่และลิงก์ของร้านจริง", async () => {
  await cust.goto(`${BASE}/contact`, { waitUntil: "domcontentloaded" });
  const html = await cust.content();
  if (!html.includes("maps.google.com/maps?q=")) throw new Error("ไม่พบแผนที่ฝังในหน้า");
  if (!html.includes("lin.ee/")) throw new Error("ไม่พบลิงก์ LINE ของร้าน");
  if (!html.includes("คลองหก")) throw new Error("ไม่พบที่อยู่จริงจาก Google Maps");
});

await step("แบนเนอร์โปรโมชันเลื่อนเองตามเวลา", async () => {
  await cust.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  const banner = cust.locator('section[aria-roledescription="แบนเนอร์เลื่อนอัตโนมัติ"]');
  await banner.waitFor({ timeout: 15000 });

  if ((await cust.locator('[role="tab"]').count()) > 0) {
    throw new Error("ยังมีเมนูเลือกโปรด้านข้างอยู่");
  }

  // ต้องไม่มีปุ่มให้ผู้ใช้ตั้งค่าการเลื่อน เพราะเลื่อนเองตลอดอยู่แล้ว
  const toggles = await banner
    .locator('button:has-text("เลื่อนอัตโนมัติ"), button:has-text("หยุดเลื่อน")')
    .count();
  if (toggles > 0) throw new Error("ยังมีปุ่มตั้งค่าการเลื่อนอยู่ในแบนเนอร์");

  const first = await banner.innerText();
  await cust.waitForTimeout(7000);
  const second = await banner.innerText();
  if (first === second) throw new Error("แบนเนอร์ไม่เลื่อนเองตามเวลา");
});

await step("หน้าบริการเป็นการ์ดพร้อมรูปและกดดูรายละเอียดได้", async () => {
  await cust.goto(`${BASE}/services`, { waitUntil: "domcontentloaded" });

  const cards = await cust.locator("article").count();
  if (cards < 5) throw new Error(`ควรมีการ์ดบริการหลายใบ แต่พบ ${cards}`);

  const images = await cust.locator('article img').count();
  if (images < 5) throw new Error("การ์ดบริการไม่มีรูป");

  // เมนูหมวดหมู่ต้องกรองการ์ดได้
  const menu = cust.locator('nav[aria-label="หมวดหมู่บริการ"] button');
  if ((await menu.count()) < 3) throw new Error("ไม่มีเมนูหมวดหมู่บริการ");
  await menu.nth(1).click();
  await cust.waitForTimeout(400);
  const filtered = await cust.locator("article").count();
  if (filtered >= cards) throw new Error("กดเมนูหมวดแล้วการ์ดไม่ถูกกรอง");
  await menu.nth(0).click();
  await cust.waitForTimeout(300);

  await cust.locator('a:has-text("รายละเอียด")').first().click();
  await cust.waitForURL("**/services/**", { timeout: 15000 });

  const detail = await cust.textContent("main");
  if (!detail.includes("รวมอยู่ในบริการนี้แล้ว")) throw new Error("หน้ารายละเอียดไม่ครบ");
  if (!detail.includes("จองบริการนี้")) throw new Error("ไม่มีปุ่มจองในหน้ารายละเอียด");

  // ต้องมีรูปย่อยให้กดสลับดูได้หลายรูป (ใช้บริการจากข้อมูลตั้งต้นที่มีรูปครบ)
  await cust.goto(`${BASE}/services/svc_gel`, { waitUntil: "domcontentloaded" });
  const thumbs = cust.locator('button[aria-label^="ดูรูปที่"]');
  const thumbCount = await thumbs.count();
  if (thumbCount < 2) {
    throw new Error(`หน้ารายละเอียดควรมีรูปหลายรูป แต่พบ ${thumbCount}`);
  }
  await thumbs.nth(1).click();
  await cust.waitForTimeout(300);
});

await step("เมนูผลงานทั้งหมด กรองหมวดและกดดูรูปใหญ่ได้", async () => {
  await cust.click('a:has-text("ผลงาน")');
  await cust.waitForURL("**/gallery", { timeout: 15000 });

  const total = await cust.locator("ul li button").count();
  if (total < 9) throw new Error(`ควรแสดงผลงานอย่างน้อย 9 รูป แต่พบ ${total}`);

  await cust.locator('button:has-text("เพ้นท์ลาย")').first().click();
  await cust.waitForTimeout(500);
  const filtered = await cust.locator("ul li button").count();
  if (filtered >= total) throw new Error("กรองหมวดแล้วจำนวนรูปไม่ลดลง");

  await cust.locator("ul li button").first().click();
  await cust.waitForSelector("dialog[open]", { timeout: 10000 });
  await cust.locator('dialog[open] button:has-text("ปิด")').click();
});

/* ----------------------------- เจ้าของร้าน -------------------------------- */
const octx = await browser.newContext({ viewport, locale: "th-TH" });
const owner = await octx.newPage();
watch(owner, "owner");

await step("เข้าสู่ระบบเจ้าของร้าน", async () => {
  await login(owner, "chompoo");
  if (!owner.url().includes("/owner")) throw new Error(`ไปที่ ${owner.url()}`);
});

await step("อนุมัติคำขอจอง", async () => {
  await owner.goto(`${BASE}/owner/requests`, { waitUntil: "domcontentloaded" });
  await owner.locator('button:has-text("อนุมัติคิวนี้")').first().click();
  await owner.waitForSelector("text=ยืนยันคิวเรียบร้อย", { timeout: 20000 });
});

await step("ปฏิเสธคำขอจองพร้อมเหตุผล", async () => {
  await owner.goto(`${BASE}/owner/requests`, { waitUntil: "domcontentloaded" });
  const toggle = owner.locator('button:has-text("ปฏิเสธคำขอ")').first();
  await toggle.waitFor({ timeout: 10000 });
  await toggle.click();
  await owner.locator('input[name="rejectReason"]').first().fill("ทดสอบปฏิเสธอัตโนมัติ");
  await owner.locator('button:has-text("ยืนยันการปฏิเสธ")').first().click();
  await owner.waitForSelector("text=ปฏิเสธคำขอจองแล้ว", { timeout: 20000 });
});

await step("เลื่อนนัดจากหน้าปฏิทิน", async () => {
  await owner.goto(`${BASE}/owner/calendar`, { waitUntil: "domcontentloaded" });
  const summary = owner.locator('button:has-text("เลื่อนนัดหมาย")').first();
  if ((await summary.count()) === 0) throw new Error("ไม่มีนัดหมายให้เลื่อนในวันที่เลือก");
  await summary.click();
  await owner.locator('input[name="bookingTime"]').first().fill("15:00");
  await owner.locator('button:has-text("บันทึกการเลื่อนนัด")').first().click();
  await owner.waitForSelector("text=/เลื่อนนัดเรียบร้อยแล้ว|ชนกับคิวอื่น/", { timeout: 20000 });
});

await step("ตอบแชตลูกค้าจากฝั่งร้าน", async () => {
  await owner.goto(`${BASE}/owner/chat`, { waitUntil: "domcontentloaded" });
  await owner.fill('input[name="text"]', "ได้ค่ะ ทางร้านรับทราบแล้ว");
  await owner.click('button[type="submit"]:has-text("ส่ง")');
  await owner.waitForSelector("text=ทางร้านรับทราบแล้ว", { timeout: 15000 });
});

await step("ยืนยันยอดมัดจำจากสลิป", async () => {
  await owner.goto(`${BASE}/owner/payments`, { waitUntil: "domcontentloaded" });
  const btn = owner.locator('button:has-text("ยืนยันยอดมัดจำ")').first();
  if ((await btn.count()) === 0) return; // ไม่มีสลิปค้างอยู่ในรอบนี้
  await btn.click();
  await owner.waitForSelector("text=ยืนยันยอดมัดจำแล้ว", { timeout: 20000 });
});

await step("สลิปไม่ถูกต้อง ต้องแจ้งเหตุผลและยกเลิกคิว", async () => {
  await owner.goto(`${BASE}/owner/payments`, { waitUntil: "domcontentloaded" });
  const toggle = owner.locator('button:has-text("สลิปไม่ถูกต้อง")').first();
  if ((await toggle.count()) === 0) return; // ไม่มีสลิปค้างอยู่ในรอบนี้

  await toggle.click();
  const reason = owner.locator('input[id^="slip-reason-"]').first();
  await reason.waitFor({ timeout: 10000 });
  await reason.fill("ยอดโอนไม่ตรงกับยอดมัดจำ");
  await owner.click('button:has-text("ยกเลิกคิวและแจ้งเหตุผล")');
  await owner.waitForSelector("text=ปฏิเสธสลิปและยกเลิกคิวพร้อมแจ้งเหตุผลแล้ว", { timeout: 20000 });
});

await step("บันทึกยอดหน้าร้านและปิดงาน", async () => {
  await owner.goto(`${BASE}/owner/payments`, { waitUntil: "domcontentloaded" });
  const btn = owner.locator('button:has-text("บันทึกและปิดงาน")').first();
  if ((await btn.count()) === 0) return; // ไม่มีรายการค้างในรอบนี้
  await btn.click();
  await owner.waitForSelector("text=บันทึกยอดรับเงินและปิดงานเรียบร้อย", { timeout: 20000 });
});

await step("เพิ่มโปรโมชันใหม่", async () => {
  await owner.goto(`${BASE}/owner/promotions`, { waitUntil: "domcontentloaded" });
  await owner.fill('input[name="title"]', "โปรทดสอบอัตโนมัติ");
  await owner.fill('input[name="discountValue"]', "15");
  await owner.fill('input[name="code"]', `TEST${Date.now().toString().slice(-4)}`);
  await owner.click('button[type="submit"]:has-text("เพิ่มโปรโมชัน")');
  await owner.waitForSelector("text=เพิ่มโปรโมชันใหม่เรียบร้อย", { timeout: 20000 });
});

await step("ปิดใช้งานโปรโมชัน", async () => {
  await owner.goto(`${BASE}/owner/promotions`, { waitUntil: "domcontentloaded" });
  await owner.locator('button:has-text("ปิดใช้งาน")').first().click();
  await owner.waitForSelector("dialog[open]", { timeout: 10000 });
  await owner.locator('dialog[open] button:has-text("ยืนยัน")').click();
  await owner.waitForTimeout(2500);
});

await step("ร้านปรับแต้มให้ลูกค้า (ย้ายแต้มเดิมจาก LINE)", async () => {
  await owner.goto(`${BASE}/owner/members`, { waitUntil: "domcontentloaded" });
  const row = owner.locator('tr:has-text("@narisara")').first();
  const before = Number((await row.innerText()).match(/(\d+) แต้ม/)?.[1] ?? 0);
  await row.locator('button:has-text("ปรับแต้ม")').click();
  await row.locator('input[name="points"]').fill("25");
  await row.locator('input[name="note"]').fill("ย้ายแต้มเดิมจากบัตร LINE");
  await row.locator('button:has-text("บันทึกแต้ม")').click();
  await owner.waitForSelector("text=เพิ่ม 25 แต้มเรียบร้อย", { timeout: 20000 });
  await owner.reload({ waitUntil: "domcontentloaded" });
  const after = Number(
    (await owner.innerText('tr:has-text("@narisara")')).match(/(\d+) แต้ม/)?.[1] ?? 0,
  );
  if (after !== before + 25) {
    throw new Error(`ยอดแต้มควรเป็น ${before + 25} แต่ได้ ${after}`);
  }
});

await step("แก้ไขเวลาทำงานของช่าง", async () => {
  await owner.goto(`${BASE}/owner/staff`, { waitUntil: "domcontentloaded" });
  await owner.locator('button:has-text("แก้ไข")').first().click();
  await owner.locator('input[name="workEnd"]').fill("18:00");
  await owner.locator('button[type="submit"]:has-text("บันทึกการแก้ไข")').click();
  await owner.waitForSelector("text=บันทึกข้อมูลช่างเรียบร้อย", { timeout: 20000 });
});

/* ------------------------------- แอดมิน ---------------------------------- */
const actx = await browser.newContext({ viewport, locale: "th-TH" });
const admin = await actx.newPage();
watch(admin, "admin");

await step("เข้าสู่ระบบแอดมิน", async () => {
  await login(admin, "admin");
  if (!admin.url().includes("/admin")) throw new Error(`ไปที่ ${admin.url()}`);
});

await step("เพิ่มบริการใหม่ในตารางราคา", async () => {
  await admin.goto(`${BASE}/admin/price-list`, { waitUntil: "domcontentloaded" });
  await admin.fill('input[name="serviceName"]', "ทดสอบบริการใหม่");
  await admin.fill('input[name="category"]', "ทดสอบ");
  await admin.fill('input[name="servicePrice"]', "199");
  await admin.fill('input[name="durationMin"]', "30");
  await admin.click('button[type="submit"]:has-text("เพิ่มบริการ")');
  await admin.waitForSelector("text=เพิ่มบริการใหม่เรียบร้อย", { timeout: 20000 });
});

await step("แก้ไขราคาบริการ", async () => {
  await admin.goto(`${BASE}/admin/price-list`, { waitUntil: "domcontentloaded" });
  await admin.locator('button:has-text("แก้ไขราคา")').first().click();
  await admin.locator('input[name="servicePrice"]').fill("275");
  await admin.locator('button[type="submit"]:has-text("บันทึกการแก้ไข")').click();
  await admin.waitForSelector("text=แก้ไขบริการเรียบร้อย", { timeout: 20000 });
});

await step("ลบบริการที่ยังไม่มีประวัติการจอง", async () => {
  await admin.goto(`${BASE}/admin/price-list`, { waitUntil: "domcontentloaded" });
  const row = admin.locator('tr:has-text("ทดสอบบริการใหม่")').first();
  await row.getByRole("button", { name: "ลบ", exact: true }).click();
  await admin.waitForSelector("dialog[open]", { timeout: 10000 });
  await admin.locator('dialog[open] button:has-text("ลบบริการ")').click();
  await admin.waitForTimeout(2500);
});

await step("เปลี่ยนสิทธิ์ผู้ใช้", async () => {
  await admin.goto(`${BASE}/admin/users`, { waitUntil: "domcontentloaded" });
  const row = admin.locator('tr:has-text("@wilairat")').first();
  await row.locator("select").selectOption("OWNER");
  await row.locator('button:has-text("บันทึก")').click();
  await admin.waitForTimeout(2500);
  await admin.reload({ waitUntil: "domcontentloaded" });
  const value = await admin.locator('tr:has-text("@wilairat") select').first().inputValue();
  if (value !== "OWNER") throw new Error(`สิทธิ์ยังเป็น ${value}`);
});

await step("ระงับและเปิดใช้งานบัญชี", async () => {
  await admin.goto(`${BASE}/admin/users`, { waitUntil: "domcontentloaded" });
  const row = admin.locator('tr:has-text("@narisara"):visible, li:has-text("@narisara"):visible').first();
  const wasActive = (await row.innerText()).includes("ใช้งานได้");
  await row.getByRole("button", { name: wasActive ? "ระงับบัญชี" : "เปิดใช้งาน" }).click();
  await admin.waitForTimeout(2500);
  await admin.reload({ waitUntil: "domcontentloaded" });
  const nowText = await admin
    .locator('tr:has-text("@narisara"):visible, li:has-text("@narisara"):visible')
    .first()
    .innerText();
  const nowActive = nowText.includes("ใช้งานได้");
  if (nowActive === wasActive) throw new Error("สถานะบัญชีไม่เปลี่ยนหลังกดปุ่ม");
});

await step("แก้ไขข้อมูลร้าน", async () => {
  await admin.goto(`${BASE}/admin/shop`, { waitUntil: "domcontentloaded" });
  await admin.fill('input[name="closeTime"]', "19:00");
  await admin.locator('main button[type="submit"]').first().click();
  await admin.waitForSelector("text=บันทึกข้อมูลร้านเรียบร้อย", { timeout: 20000 });
});

await step("Security Log บันทึกเหตุการณ์จริง", async () => {
  await admin.goto(`${BASE}/admin/security-log`, { waitUntil: "domcontentloaded" });
  const text = await admin.textContent("body");
  if (!text.includes("เข้าสู่ระบบสำเร็จ")) throw new Error("ไม่พบเหตุการณ์เข้าสู่ระบบ");
  if (!text.includes("รหัสผ่านไม่ถูกต้อง")) throw new Error("ไม่พบเหตุการณ์ล็อกอินล้มเหลว");
});

await browser.close();

const failed = results.filter((r) => r[0] === "FAIL");
console.log(`\nสรุป: ผ่าน ${results.length - failed.length}/${results.length}`);
if (failed.length) {
  console.log("\nรายการที่ไม่ผ่าน:");
  for (const [, name, msg] of failed) console.log(`  - ${name}: ${msg}`);
}
console.log("\nError จากเบราว์เซอร์:");
console.log(pageErrors.length ? [...new Set(pageErrors)].join("\n") : "ไม่มี");
process.exit(failed.length ? 1 : 0);
