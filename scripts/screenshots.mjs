// Screenshot the running app (mock mode). Needs playwright: `npm i -D playwright && npx playwright install chromium`.
// Usage: BASE=http://localhost:5173 node scripts/screenshots.mjs
import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BASE = process.env.BASE || "http://localhost:5173";
const OUT = process.env.OUT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../screenshots");
// fixed grain/vignette overlays only cover the first viewport in a full-page capture, so hide them there
const shot = async (page, name, opts = {}) => {
  if (opts.fullPage) await page.addStyleTag({ content: ".grain,.vignette{display:none!important}" }).catch(() => {});
  await page.screenshot({ path: path.join(OUT, name), ...opts });
  if (opts.fullPage) await page.evaluate(() => document.querySelectorAll("style").forEach((s) => s.textContent.includes(".grain,.vignette{display:none") && s.remove()));
};
const waitDone = (page) => page.waitForSelector(".credits >> text=valid OpenUI Lang", { timeout: 60000 });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 820 }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

await page.goto(BASE, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await shot(page, "01-lobby.png");

await page.click("text=Geng Mamak (Manglish)");
await page.waitForTimeout(700);
await shot(page, "02-curtain.png");
await page.waitForSelector(".poster", { timeout: 20000 });
await page.waitForTimeout(900);
await shot(page, "03-streaming-poster.png");
await waitDone(page);
await page.waitForTimeout(1500);
await shot(page, "04-mamak-film-full.png", { fullPage: true });

await page.click("text=Show OpenUI Lang");
await page.waitForTimeout(400);
await page.evaluate(() => window.scrollTo(0, 0));
await shot(page, "05-openui-lang-split.png");
await page.click("text=Hide OpenUI Lang");

await page.click("button.recut >> text=Recut as Horror");
await page.waitForTimeout(2500);
await shot(page, "06-recut-horror-streaming.png");
await waitDone(page);
await page.waitForTimeout(1500);
await page.evaluate(() => window.scrollTo(0, 0));
await shot(page, "07-horror-film-full.png", { fullPage: true });

await page.click("button.recut >> text=K-Drama");
await waitDone(page);
await page.waitForTimeout(1500);
await page.evaluate(() => window.scrollTo(0, 0));
await shot(page, "08-kdrama-poster.png");

for (const [label, file] of [["Q4 Launch Squad (office)", "09-office-film-full.png"], ["Keluarga Bahagia (family)", "10-family-film-full.png"]]) {
  await page.click("text=New chat");
  await page.click(`text=${label}`);
  await waitDone(page);
  await page.waitForTimeout(1500);
  await shot(page, file, { fullPage: true });
}

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await mobile.goto(BASE, { waitUntil: "networkidle" });
await mobile.click("text=Geng Mamak (Manglish)");
await mobile.waitForSelector(".credits >> text=valid OpenUI Lang", { timeout: 60000 });
await mobile.waitForTimeout(1500);
await shot(mobile, "11-mobile-poster.png");

await browser.close();
console.log(errors.length ? `page errors:\n${errors.join("\n")}` : "no page errors");
