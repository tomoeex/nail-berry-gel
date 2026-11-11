import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { pickFirstFreeSlot } from "./slot-helper.mjs";

const BASE = "http://127.0.0.1:3000";
const OUT = process.argv[2];
mkdirSync(OUT, { recursive: true });

const errors = [];

async function shot(page, name, full = true) {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });
  console.log("shot", name);
}

async function login(page, username) {
  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await page.fill('input[name="username"]', username);
  await page.fill('input[name="password"]', "nail1234");
  await page.click('button[type="submit"]');
  await page.waitForURL("**/login/otp", { timeout: 20000 });
  const body = await page.textContent("body");
  const code = body.match(/\b(\d{6})\b/)?.[1];
  if (!code) throw new Error(`no OTP shown for ${username}`);
  await page.fill('input[name="code"]', code);
  await page.click('button[type="submit"]');
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 20000 });
  console.log("logged in as", username, "->", page.url());
}

const browser = await chromium.launch({ channel: "chrome", args: ["--no-sandbox"] });

// ---------- desktop, logged out ----------
const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: "th-TH" });
const page = await ctx.newPage();
page.on("console", (m) => {
  if (m.type() === "error") errors.push(`[${page.url()}] ${m.text()}`);
});
page.on("pageerror", (e) => errors.push(`[${page.url()}] ${e.message}`));

for (const [path, name] of [
  ["/", "01-home"],
  ["/services", "02-services"],
  ["/services/svc_gel", "02b-service-detail"],
  ["/gallery", "02c-gallery"],
  ["/promotions", "03-promotions"],
  ["/contact", "04-contact"],
  ["/booking", "05-booking-guest"],
  ["/login", "06-login"],
  ["/register", "07-register"],
]) {
  await page.goto(BASE + path, { waitUntil: "domcontentloaded" });
  await shot(page, name);
}

// ---------- mobile home ----------
const mob = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: "th-TH",
});
const mpage = await mob.newPage();
await mpage.goto(BASE + "/", { waitUntil: "domcontentloaded" });
await shot(mpage, "08-home-mobile");
await mpage.goto(BASE + "/booking", { waitUntil: "domcontentloaded" });
await shot(mpage, "09-booking-mobile");
await mob.close();

// ---------- customer ----------
const cctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: "th-TH" });
const cpage = await cctx.newPage();
cpage.on("pageerror", (e) => errors.push(`[customer ${cpage.url()}] ${e.message}`));
await login(cpage, "kawisara");
await shot(cpage, "10-me-home");

await cpage.goto(BASE + "/booking", { waitUntil: "domcontentloaded" });
await cpage.waitForTimeout(1500);
await shot(cpage, "11a-booking-step1");
await cpage.click('button:has-text("ถัดไป: เลือกวันและเวลา")');
await cpage.waitForTimeout(2500);
await shot(cpage, "11b-booking-step2");
// เลือกเวลาแรกที่ว่าง แล้วไปขั้นที่ 3 เพื่อถ่ายหน้าสรุป
await pickFirstFreeSlot(cpage);
await cpage.click('button:has-text("ถัดไป: กรอกรายละเอียด")');
await cpage.waitForTimeout(1200);
await cpage.locator('input[name="promoChoice"]').nth(1).check().catch(() => {});
await shot(cpage, "11-booking-filled");

await cpage.goto(BASE + "/me/bookings", { waitUntil: "domcontentloaded" });
await shot(cpage, "12-my-bookings");
await cpage.goto(BASE + "/me/chat", { waitUntil: "domcontentloaded" });
await cpage.waitForTimeout(800);
await shot(cpage, "13-customer-chat");
await cpage.goto(BASE + "/booking/bk_1003/receipt", { waitUntil: "domcontentloaded" });
await shot(cpage, "14-receipt");
await cpage.goto(BASE + "/me/profile", { waitUntil: "domcontentloaded" });
await shot(cpage, "15-profile");
await cpage.goto(BASE + "/me/points", { waitUntil: "domcontentloaded" });
await shot(cpage, "16-my-points");
await cctx.close();

// ---------- owner ----------
const octx = await browser.newContext({ viewport: { width: 1440, height: 950 }, locale: "th-TH" });
const opage = await octx.newPage();
opage.on("pageerror", (e) => errors.push(`[owner ${opage.url()}] ${e.message}`));
await login(opage, "chompoo");
await shot(opage, "16-owner-dashboard");
for (const [path, name] of [
  ["/owner/requests", "17-owner-requests"],
  ["/owner/calendar", "18-owner-calendar"],
  ["/owner/chat", "19-owner-chat"],
  ["/owner/payments", "20-owner-payments"],
  ["/owner/promotions", "21-owner-promotions"],
  ["/owner/members", "22-owner-members"],
  ["/owner/staff", "23-owner-staff"],
]) {
  await opage.goto(BASE + path, { waitUntil: "domcontentloaded" });
  await opage.waitForTimeout(600);
  await shot(opage, name);
}
await octx.close();

// ---------- admin ----------
const actx = await browser.newContext({ viewport: { width: 1440, height: 950 }, locale: "th-TH" });
const apage = await actx.newPage();
apage.on("pageerror", (e) => errors.push(`[admin ${apage.url()}] ${e.message}`));
await login(apage, "admin");
await shot(apage, "23-admin-dashboard");
for (const [path, name] of [
  ["/admin/price-list", "24-admin-price-list"],
  ["/admin/promotions", "25-admin-promotions"],
  ["/admin/bookings", "26-admin-bookings"],
  ["/admin/users", "27-admin-users"],
  ["/admin/shop", "28-admin-shop"],
  ["/admin/security-log", "29-admin-security-log"],
]) {
  await apage.goto(BASE + path, { waitUntil: "domcontentloaded" });
  await apage.waitForTimeout(600);
  await shot(apage, name);
}
await actx.close();

await browser.close();

console.log("\n=== console/page errors ===");
console.log(errors.length ? errors.join("\n") : "none");
