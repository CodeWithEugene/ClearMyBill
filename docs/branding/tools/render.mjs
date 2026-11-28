// Render transparent PNG stills and animation frames of the 3D logo with local Chrome.
// Usage: node tools/render.mjs <framesDir>     (then: python3 -I tools/export_assets.py <framesDir>)
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = process.argv[2];
const page = path.join(here, '../logo/clearmybill-logo.html');
const FPS = 30;

const jobs = [
  // name, view, theme, icon size (CSS px), animate?
  ['mark-light', 'icon', 'light', 1024, false],
  ['mark-dark', 'icon', 'dark', 1024, false],
  ['lockup-light', 'lockup', 'light', 600, false],
  ['lockup-dark', 'lockup', 'dark', 600, false],
  ['anim-mark-light', 'icon', 'light', 512, true],
  ['anim-mark-dark', 'icon', 'dark', 512, true],
  ['anim-lockup-light', 'lockup', 'light', 300, true],
  ['anim-lockup-dark', 'lockup', 'dark', 300, true],
  // Navbar / footer size: lighter files, sharp up to ~48px tall on 2x screens.
  ['anim-nav-light', 'lockup', 'light', 120, true, '&wm=0.3'],
  ['anim-nav-dark', 'lockup', 'dark', 120, true, '&wm=0.3'],
  // Looping versions (hold the assembled logo, then rebuild): navbar, footer, README.
  ['loop-nav-light', 'lockup', 'light', 120, 2.5, '&wm=0.3'],
  ['loop-nav-dark', 'lockup', 'dark', 120, 2.5, '&wm=0.3'],
  ['loop-lockup-light', 'lockup', 'light', 300, 2.5],
  ['loop-lockup-dark', 'lockup', 'dark', 300, 2.5],
];
const only = process.env.ONLY; // e.g. ONLY=loop- renders just the jobs whose name starts with it

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] });
for (const [name, view, theme, size, animate, extra = ''] of jobs) {
  if (only && !name.startsWith(only)) continue;
  const ctx = await browser.newContext({ viewport: { width: size * 4, height: size * 1.5 }, deviceScaleFactor: 1, colorScheme: theme });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.error(name, 'pageerror:', e.message));
  await p.goto(`file://${page}?view=${view}&theme=${theme}&ui=0&idle=0&t=0&size=${size}${extra}`);
  await p.waitForFunction(() => window.logo?.ready, null, { timeout: 30000 });
  await p.waitForTimeout(300);
  const el = await p.$('#logo');
  if (!animate) {
    await p.evaluate(() => window.logo.draw(window.logo.duration));
    await el.screenshot({ path: path.join(out, `${name}.png`), omitBackground: true });
  } else {
    const dir = path.join(out, name);
    mkdirSync(dir, { recursive: true });
    const hold = animate === true ? 0.6 : animate; // seconds to hold the end pose
    const total = Math.ceil((await p.evaluate(() => window.logo.duration) + hold) * FPS);
    for (let i = 0; i < total; i++) {
      await p.evaluate(t => window.logo.draw(Math.min(t, window.logo.duration)), i / FPS);
      await el.screenshot({ path: path.join(dir, `${String(i).padStart(4, '0')}.png`), omitBackground: true });
    }
  }
  console.log('rendered', name);
  await ctx.close();
}
if (!only) {
// Flat SVG marks rasterised for favicon.ico (tiny sizes stay crisp as flat vectors).
for (const [file, size] of [['clearmybill-mark-small.svg', 16], ['clearmybill-mark-small.svg', 32], ['clearmybill-mark.svg', 48]]) {
  const ctx = await browser.newContext({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  await p.goto(`file://${path.join(here, '../logo/svg', file)}`); // viewBox-only SVG fills the viewport
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(out, `ico-${size}.png`), omitBackground: true });
  await ctx.close();
}
}
await browser.close();
