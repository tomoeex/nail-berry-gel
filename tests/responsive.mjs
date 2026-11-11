/**
 * ตรวจการแสดงผล 3 ขนาดจอ: จอคอม / ไอแพด (แนวตั้ง-แนวนอน) / มือถือ
 * ใช้: npm run shots:responsive
 */
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT = process.argv[2] ?? "docs/screenshots/responsive";
mkdirSync(OUT, { recursive: true });

const DEVICES = [
  { key: "desktop", width: 1536, height: 900, isMobile: false },
  { key: "ipad-land", width: 1180, height: 820, isMobile: false },
  { key: "ipad-port", width: 820, height: 1180, isMobile: true },
  { key: "mobile", width: 390, height: 844, isMobile: true },
];

const PAGES = [
  { user: "kawisara", path: "/me", name: "customer-home" },
  { user: "kawisara", path: "/me/bookings", name: "customer-bookings" },
  { user: "chompoo", path: "/owner", name: "owner-dashboard" },
  { user: "chompoo", path: "/owner/payments", name: "owner-payments" },
  { user: "admin", path: "/admin", name: "admin-dashboard" },
  { user: "admin", path: "/admin/users", name: "admin-users" },
];

const overflow = [];

async function login(page, username) {
  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await page.fill('input[name="username"]', username);
  await page.fill('input[name="password"]', "nail1234");
  await page.locator('main button[type="submit"]').first().click();
  await page.waitForURL("**/login/otp", { timeout: 20000 });
  const code = (await page.textContent("body")).match(/\b(\d{6})\b/)?.[1];
  await page.fill('input[name="code"]', code);
  await page.locator('main button[type="submit"]').first().click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 20000 });
}

const browser = await chromium.launch({ channel: "chrome", args: ["--no-sandbox"] });

for (const device of DEVICES) {
  const sessions = new Map();

  for (const target of PAGES) {
    if (!sessions.has(target.user)) {
      const context = await browser.newContext({
        viewport: { width: device.width, height: device.height },
        deviceScaleFactor: device.isMobile ? 2 : 1,
        isMobile: device.isMobile,
        hasTouch: device.isMobile,
        locale: "th-TH",
      });
      const page = await context.newPage();
      await login(page, target.user);
      sessions.set(target.user, page);
    }

    const page = sessions.get(target.user);
    await page.goto(BASE + target.path, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(700);

    // หน้าไหนกว้างเกินจอจนต้องเลื่อนซ้ายขวา ถือว่าไม่ผ่าน
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    if (scrollWidth > clientWidth + 1) {
      overflow.push(`${device.key} ${target.path} (${scrollWidth} > ${clientWidth})`);
    }

    await page.screenshot({ path: `${OUT}/${device.key}-${target.name}.png`, fullPage: false });
    console.log(`shot ${device.key}-${target.name}`);
  }

  for (const page of sessions.values()) await page.context().close();
}

await browser.close();

console.log("\n=== หน้าที่ล้นขอบจอแนวนอน ===");
console.log(overflow.length ? overflow.join("\n") : "ไม่มี");
process.exit(overflow.length ? 1 : 0);
