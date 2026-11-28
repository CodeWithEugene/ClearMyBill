// Shot 5: a donor (second browser) gives on the new bill. Shot 6: Uhai's wallet confirms and releases it.
// Then shot 7 (Explorer, the release tx) and shot 8 (/transparency) at desktop size, and the home page at phone size.
import { readFileSync, writeFileSync } from "node:fs";
import { chromium, newContext, loadKeypair, record, tap, smooth, sleep, SITE, SCRATCH } from "./lib.mjs";

const state = JSON.parse(readFileSync(`${SCRATCH}/state.json`, "utf8"));
const INVOICE = "UCH-2026-11-0459";
const only = process.argv[2]; // optional: donor | hospital | explorer | transparency | home
const b = await chromium.launch({ channel: "chrome" });
const run = async (name, fn) => {
  if (only && only !== name) return;
  const p = await fn.ctx();
  p.setDefaultTimeout(45_000);
  const r = await record(p, name);
  try { await fn.go(p, r); } catch (e) { console.error(name, "FAILED", e.message); await p.screenshot({ path: `${SCRATCH}/${name}-fail.png` }); }
  finally { await r.stop(); await p.context().close(); }
};
const phonePage = async (key, path) => {
  const ctx = await newContext(b, { keypair: key ? loadKeypair(key) : null });
  const p = await ctx.newPage();
  await p.goto(SITE + path);
  await p.waitForLoadState("networkidle");
  return p;
};
const approve = async (p, r) => {
  await p.locator("#tw-approve").waitFor({ timeout: 60_000 });
  r.mark("wallet-popup");
  await sleep(2000);
  await p.locator("#tw-approve").click();
  r.mark("approved");
  await p.getByText("Done.").waitFor({ timeout: 90_000 });
  r.mark("done");
};

// onDone reloads the page data, which can unmount the sheet by itself.
const closeIfOpen = async (p) => {
  const c = p.getByRole("button", { name: "Close" }).filter({ visible: true });
  if (await c.count()) await tap(p, c.first()).catch(() => {});
};

await run("donor", {
  ctx: () => phonePage(`${SCRATCH}/keys/donor.json`, `/b/${state.billId}`),
  go: async (p, r) => {
    await p.getByText("Waiting for hospital").first().waitFor();
    await sleep(2500);
    await tap(p, p.getByRole("button", { name: "Give", exact: true }));
    await sleep(1200);
    await tap(p, p.getByRole("button", { name: "Devnet Test Wallet" }));
    await p.getByRole("button", { name: "Sign in wallet" }).waitFor();
    r.mark("connected");
    await sleep(800);
    await tap(p, p.getByRole("button", { name: "All that's owed" }));
    await sleep(1500);
    await tap(p, p.getByRole("button", { name: "Sign in wallet" }));
    await approve(p, r);
    state.giveTx = (await p.getByRole("link", { name: /View on Solana Explorer/ }).getAttribute("href"));
    await sleep(1800);
    await closeIfOpen(p);
    await p.waitForFunction(() => /3(\.00)? USDC raised|100%/.test(document.body.innerText) || document.querySelector("progress")?.value >= 3, null, { timeout: 30_000 }).catch(() => {});
    r.mark("updated");
    await sleep(2500);
    await smooth(p.getByRole("heading", { name: "Activity" }), "start");
    r.mark("activity");
    await sleep(3500);
  },
});

await run("donor-after", {
  ctx: () => phonePage(null, `/b/${state.billId}`),
  go: async (p, r) => {
    await p.getByText(/raised of/).first().waitFor();
    await sleep(3000);
    r.mark("top");
    await smooth(p.getByRole("heading", { name: "Activity" }), "start");
    r.mark("activity");
    await sleep(4000);
  },
});

await run("hospital", {
  ctx: () => phonePage("/Users/eugenius/Work/ClearMyBill/server/scripts/.keys/uhai.keypair.json", "/hospital"),
  go: async (p, r) => {
    await sleep(1500);
    await tap(p, p.getByRole("button", { name: "Devnet Test Wallet" }));
    const card = p.locator("li", { hasText: INVOICE });
    await card.getByRole("button", { name: "Confirm this bill" }).waitFor();
    r.mark("console");
    await smooth(card, "start");
    await sleep(2500);
    await tap(p, card.getByRole("button", { name: "Confirm this bill" }));
    await sleep(1500);
    await tap(p, p.getByRole("button", { name: "Sign in wallet" }).filter({ visible: true }));
    await approve(p, r);
    state.confirmTx = await p.getByRole("link", { name: /View on Solana Explorer/ }).filter({ visible: true }).getAttribute("href");
    await sleep(1500);
    await closeIfOpen(p);
    const rel = p.locator("li", { hasText: INVOICE }).getByRole("button", { name: /^Release/ });
    await rel.waitFor({ timeout: 60_000 });
    r.mark("active");
    await smooth(rel);
    await sleep(2000);
    await tap(p, rel);
    await sleep(1500);
    await tap(p, p.getByRole("button", { name: "Sign in wallet" }).filter({ visible: true }));
    await approve(p, r);
    state.releaseTx = await p.getByRole("link", { name: /View on Solana Explorer/ }).filter({ visible: true }).getAttribute("href");
    await sleep(2500);
    await closeIfOpen(p);
    await sleep(1500);
    await smooth(p.getByRole("heading", { name: /History/ }), "start");
    r.mark("history");
    await sleep(3000);
  },
});

const desk = async (url) => {
  const ctx = await newContext(b, { phone: false });
  const p = await ctx.newPage();
  await p.goto(url);
  await p.waitForLoadState("networkidle").catch(() => {});
  return p;
};
await run("explorer", {
  ctx: async () => {
    // A slightly narrower window at a higher pixel ratio, so Explorer's small text reads at 1080p.
    const ctx = await b.newContext({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 2.25, colorScheme: "dark" });
    const p = await ctx.newPage();
    await p.goto(state.releaseTx);
    await p.getByText("Finalized").first().waitFor({ timeout: 60_000 }).catch(() => {});
    await sleep(1500);
    return p;
  },
  go: async (p, r) => {
    await sleep(3500);
    r.mark("top");
    const to = (re) => p.evaluate((src) => {
      const re = new RegExp(src);
      const el = [...document.querySelectorAll("h1,h2,h3,h4,div,span,td")].find((e) => e.children.length === 0 && re.test(e.textContent.trim()));
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return !!el;
    }, re.source);
    console.log("tokens", await to(/^Tokens$/));
    await sleep(1200);
    r.mark("tokens");
    await sleep(4500);
    console.log("transfer", await to(/^Token Program: Transfer$/));
    await sleep(1200);
    r.mark("transfer");
    await sleep(4500);
  },
});

await run("transparency", {
  ctx: () => desk(SITE + "/transparency"),
  go: async (p, r) => {
    await sleep(5000);
    r.mark("top");
    for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, 180); await sleep(700); }
    await sleep(3000);
  },
});

await run("home", {
  ctx: () => phonePage(null, "/"),
  go: async (p, r) => {
    await sleep(4000);
    r.mark("hero");
    await smooth(p.getByRole("heading", { name: "Locked to the hospital." }), "start");
    r.mark("guarantee");
    await sleep(5000);
  },
});

writeFileSync(`${SCRATCH}/state.json`, JSON.stringify(state, null, 1));
console.log(state);
await b.close();
