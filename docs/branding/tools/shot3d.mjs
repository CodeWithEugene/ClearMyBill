// Quick look: render the 3D logo at given moments. node tools/shot3d.mjs <outDir> <view> <theme> <t...>
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const [out, view = 'lockup', theme = 'light', ...ts] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: +(process.env.W||1200), height: +(process.env.H||520) }, deviceScaleFactor: +(process.env.DPR||1), colorScheme: theme });
p.on('console', m => m.type() === 'error' && console.error('page:', m.text()));
p.on('pageerror', e => console.error('pageerror:', e.message));
const url = 'file://' + path.join(here, '../logo/clearmybill-logo.html') + `?view=${view}&theme=${theme}&ui=1&idle=0&t=0`;
await p.goto(url);
await p.waitForFunction(() => window.logo?.ready, null, { timeout: 20000 });
for (const t of ts) {
  await p.evaluate(t => window.logo.draw(+t), t);
  await p.screenshot({ path: path.join(out, `${view}-${theme}-${t}.png`) });
}
await b.close();
