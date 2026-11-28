// Renders each phone screen at 3x with headless Chrome, then composites it into a flat iPhone 15-style
// frame (Ink titanium bezel, Dynamic Island, 55px screen radius, no shadow) as a transparent PNG.
// Also writes layout.json: the rect of every [data-slot] element, so the film can animate on top of the PNGs.
// Run: node screens/capture.mjs   (needs Google Chrome; playwright-core lives in docs/branding/tools)
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, "../../../tools/package.json"));
const { chromium } = require("playwright-core");

const SCREENS = {
  s1: "s1-snap.html",
  s2: "s2-review.html",
  s3: "s3-bill.html?waiting",
  "s3-confirmed": "s3-bill.html?confirmed",
  "s3-progress": "s3-bill.html?progress",
  "s3-progress-blank": "s3-bill.html?progress&blank",
  s4: "s4-give.html",
  s5: "s5-console.html",
  s6: "s6-receipt.html",
};
// Frame geometry in CSS px. The screen sits at (SX, SY) inside the framed PNG.
const BTN = 4, BEZEL = 14, SW = 393, SH = 852, SR = 55;
const SX = BTN + BEZEL, SY = BEZEL, FW = SW + 2 * (BEZEL + BTN), FH = SH + 2 * BEZEL;

const frameHtml = (src) => `<!doctype html><html><head><style>
  * { margin: 0; box-sizing: border-box; } html, body { background: transparent; width: ${FW}px; height: ${FH}px; overflow: hidden; }
  .body { position: absolute; left: ${BTN}px; top: 0; width: ${SW + 2 * BEZEL}px; height: ${FH}px; border-radius: ${SR + BEZEL}px; background: #121218; box-shadow: inset 0 0 0 3px #3A3A45; }
  .scr { position: absolute; left: ${SX}px; top: ${SY}px; width: ${SW}px; height: ${SH}px; border-radius: ${SR}px; overflow: hidden; background: #fff; }
  .scr img { display: block; width: ${SW}px; height: ${SH}px; }
  .di { position: absolute; left: ${SX + (SW - 124) / 2}px; top: ${SY + 11}px; width: 124px; height: 36px; border-radius: 99px; background: #000; }
  .b { position: absolute; width: ${BTN + 2}px; background: #3A3A45; border-radius: 3px; }
</style></head><body>
  <div class="b" style="left: 0; top: 126px; height: 34px"></div>
  <div class="b" style="left: 0; top: 196px; height: 62px"></div>
  <div class="b" style="left: 0; top: 272px; height: 62px"></div>
  <div class="b" style="right: 0; top: 222px; height: 100px"></div>
  <div class="body"></div>
  <div class="scr"><img src="${src}"></div>
  <div class="di"></div>
</body></html>`;

mkdirSync(join(here, "raw"), { recursive: true });
mkdirSync(join(here, "framed"), { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: SW, height: SH }, deviceScaleFactor: 3 });
const page = await ctx.newPage();
const layout = { frame: { width: FW, height: FH, screenX: SX, screenY: SY, screenW: SW, screenH: SH }, slots: {} };

for (const [name, file] of Object.entries(SCREENS)) {
  await page.goto(pathToFileURL(join(here, file.split("?")[0])).href + (file.includes("?") ? "?" + file.split("?")[1] : ""));
  await page.waitForLoadState("load");
  await page.evaluate(async () => { await document.fonts.ready; for (const f of document.querySelectorAll("iframe")) await f.contentDocument?.fonts.ready; });
  await page.waitForTimeout(150);
  layout.slots[name] = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-slot]")].map((el) => {
    const r = el.getBoundingClientRect();
    let bg = "", n = el;
    while (n && (!bg || bg === "rgba(0, 0, 0, 0)")) { bg = getComputedStyle(n).backgroundColor; n = n.parentElement; }
    return [el.dataset.slot, { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), bg }];
  })));
  const raw = join(here, "raw", `${name}.png`);
  await page.screenshot({ path: raw });

  const fp = await ctx.newPage();
  await fp.setViewportSize({ width: FW, height: FH });
  await fp.setContent(frameHtml("data:image/png;base64," + readFileSync(raw).toString("base64")));
  await fp.waitForLoadState("load");
  await fp.screenshot({ path: join(here, "framed", `${name}.png`), omitBackground: true });
  await fp.close();
  console.log("framed", name);
}
writeFileSync(join(here, "layout.json"), JSON.stringify(layout, null, 1));
await browser.close();
