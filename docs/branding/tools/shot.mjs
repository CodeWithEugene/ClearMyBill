import { chromium } from 'playwright-core';
const [url, out, w = 1400, h = 900] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', args: ['--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
await p.goto(url); await p.waitForTimeout(500);
await p.screenshot({ path: out, fullPage: true });
await b.close();
