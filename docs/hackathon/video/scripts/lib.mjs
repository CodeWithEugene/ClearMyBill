// Shared helpers for the demo recordings: Chrome via playwright-core, a CDP screencast recorder,
// and a minimal Wallet Standard test wallet whose keys stay in Node (the page only sees signatures).
import { createRequire } from "node:module";
import { createPrivateKey, sign as edSign } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const req = createRequire("/Users/eugenius/Work/ClearMyBill/docs/branding/tools/package.json");
export const { chromium } = req("playwright-core");
const sreq = createRequire("/Users/eugenius/Work/ClearMyBill/server/package.json");
export const web3 = sreq("@solana/web3.js");
export const spl = sreq("@solana/spl-token");

export const SITE = "https://clearmybill.codewitheugene.top";
export const SCRATCH = process.env.SCRATCH;
if (!SCRATCH) throw new Error("Set SCRATCH to the scratch folder");
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const loadKeypair = (p) => web3.Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(p, "utf8"))));

const signMsg = (kp, bytes) => {
  const der = Buffer.concat([Buffer.from("302e020100300506032b657004220420", "hex"), Buffer.from(kp.secretKey.slice(0, 32))]);
  return edSign(null, Buffer.from(bytes), createPrivateKey({ key: der, format: "der", type: "pkcs8" }));
};

// Runs in the page. Registers "Devnet Test Wallet"; transaction approvals show a small in-page sheet.
function walletInit({ address, pk }) {
  const publicKey = new Uint8Array(pk);
  const chains = ["solana:devnet", "solana:testnet", "solana:mainnet", "solana:localnet"];
  const account = { address, publicKey, chains, features: ["solana:signTransaction", "solana:signMessage"], label: "Devnet test" };
  let accounts = [];
  const listeners = new Set();
  const emit = () => listeners.forEach((f) => f({ accounts }));
  const b64 = (u8) => btoa(String.fromCharCode(...u8));
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const approve = (summary) => new Promise((resolve, reject) => {
    const d = document.createElement("dialog");
    d.id = "tw";
    d.style.cssText = "border:0;padding:0;margin:auto auto 0;width:100%;max-width:100%;border-radius:24px 24px 0 0;background:#1E1E28;color:#fff;font-family:system-ui,sans-serif";
    d.innerHTML = `<div style="padding:22px 22px 30px;display:grid;gap:12px">
      <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:17px">Devnet Test Wallet</b>
      <span style="background:#FBBF24;color:#121218;font-weight:800;font-size:12px;padding:3px 10px;border-radius:99px">DEVNET</span></div>
      <div style="font-size:15px;color:#A1A1B0">${address.slice(0, 4)}…${address.slice(-4)}</div>
      <div style="font-size:19px;font-weight:700">Approve transaction</div>
      <div style="font-size:15px;color:#d0d0da">${summary}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:6px">
        <button id="tw-reject" style="height:48px;border-radius:99px;border:1px solid #6E6E80;background:none;color:#fff;font-size:16px;font-weight:700">Reject</button>
        <button id="tw-approve" style="height:48px;border-radius:99px;border:0;background:#C8F23A;color:#121218;font-size:16px;font-weight:800">Approve</button></div></div>`;
    document.body.append(d);
    d.showModal();
    d.querySelector("#tw-approve").onclick = () => { d.remove(); resolve(); };
    d.querySelector("#tw-reject").onclick = () => { d.remove(); reject(new Error("User rejected the request.")); };
  });
  const wallet = {
    version: "1.0.0", name: "Devnet Test Wallet", chains,
    icon: "data:image/svg+xml;base64," + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" rx="8" fill="#121218"/><path d="M9 17l5 5 9-11" stroke="#C8F23A" stroke-width="4" fill="none"/></svg>'),
    get accounts() { return accounts; },
    features: {
      "standard:connect": { version: "1.0.0", connect: async () => { accounts = [account]; emit(); return { accounts }; } },
      "standard:disconnect": { version: "1.0.0", disconnect: async () => { accounts = []; emit(); } },
      "standard:events": { version: "1.0.0", on: (ev, f) => { listeners.add(f); return () => listeners.delete(f); } },
      "solana:signTransaction": {
        version: "1.0.0", supportedTransactionVersions: ["legacy"],
        signTransaction: async (...inputs) => {
          const out = [];
          for (const i of inputs) {
            const summary = await window.__twDescribe(b64(i.transaction));
            await approve(summary);
            out.push({ signedTransaction: unb64(await window.__twSign("tx", b64(i.transaction))) });
          }
          return out;
        },
      },
      "solana:signMessage": {
        version: "1.0.0",
        signMessage: async (...inputs) => {
          const out = [];
          for (const i of inputs) out.push({ signedMessage: i.message, signature: unb64(await window.__twSign("msg", b64(i.message))) });
          return out;
        },
      },
    },
  };
  const cb = ({ register }) => register(wallet);
  try { window.dispatchEvent(new CustomEvent("wallet-standard:register-wallet", { detail: cb })); } catch {}
  window.addEventListener("wallet-standard:app-ready", (e) => cb(e.detail));
}

const NAMES = {
  EdW819gsRvpXcGXN4wyTZuMqL47uUqxBuEm9cH4NHQq: "ClearMyBill program",
};

/** A phone (or desktop) context, optionally with the test wallet backed by `keypair`. */
export async function newContext(browser, { phone = true, keypair = null, log = console.log } = {}) {
  const ctx = await browser.newContext(phone
    ? { viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, colorScheme: "light",
        userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" }
    : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, colorScheme: "light" });
  if (keypair) {
    await ctx.exposeBinding("__twSign", (_src, kind, data) => {
      const bytes = Buffer.from(data, "base64");
      if (kind === "msg") return Buffer.from(signMsg(keypair, bytes)).toString("base64");
      const tx = web3.Transaction.from(bytes);
      tx.partialSign(keypair);
      log(`signed tx with ${keypair.publicKey.toBase58().slice(0, 6)}`);
      return tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString("base64");
    });
    await ctx.exposeBinding("__twDescribe", (_src, data) => {
      const tx = web3.Transaction.from(Buffer.from(data, "base64"));
      const progs = [...new Set(tx.instructions.map((i) => NAMES[i.programId.toBase58()] ?? i.programId.toBase58().slice(0, 6) + "…"))];
      return `Calls ${progs.join(", ")} on Solana devnet. Network fee about 0.000005 SOL.`;
    });
    await ctx.addInitScript(walletInit, { address: keypair.publicKey.toBase58(), pk: Array.from(keypair.publicKey.toBytes()) });
  }
  return ctx;
}

/** Captures full-resolution JPEGs in a loop (up to 30 fps) with timestamps; `mark(label)` logs edit points.
 *  (Raw CDP screencast and captureScreenshot come out at the headless window size, not the emulated phone, so we poll page.screenshot.) */
export async function record(page, name) {
  const dir = join(SCRATCH, "rec", name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const frames = [], marks = [];
  const t0 = Date.now() / 1000;
  const now = () => Date.now() / 1000 - t0;
  let n = 0, running = true;
  const loop = (async () => {
    while (running) {
      const t = now();
      try {
        const buf = await page.screenshot({ type: "jpeg", quality: 88 });
        const file = `${String(n++).padStart(5, "0")}.jpg`;
        writeFileSync(join(dir, file), buf);
        frames.push({ file, t });
      } catch { await sleep(50); }
      const wait = 1000 / 30 - (now() - t) * 1000;
      if (wait > 0) await sleep(wait);
    }
  })();
  return {
    mark: (label) => { marks.push({ label, t: now() }); console.log(`[${name}] ${label} @ ${now().toFixed(2)}`); },
    stop: async () => {
      running = false;
      await loop;
      marks.push({ label: "end", t: now() });
      writeFileSync(join(dir, "index.json"), JSON.stringify({ frames, marks }, null, 1));
      console.log(`[${name}] ${frames.length} frames, ${(frames.length / now()).toFixed(1)} fps`);
      return { dir, frames, marks };
    },
  };
}

/** Scrolls an element into view smoothly, waits a beat, then taps it. */
export async function tap(page, locator, { pause = 600 } = {}) {
  await smooth(locator);
  await sleep(pause);
  await locator.click();
}
/** Smoothly scrolls an element to the middle of the screen, like a thumb would. */
export async function smooth(locator, block = "center") {
  await locator.first().evaluate((el, block) => el.scrollIntoView({ behavior: "smooth", block }), block);
  await sleep(900);
}
