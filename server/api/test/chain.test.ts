import { describe, expect, it } from "vitest";
import type { ChainBill } from "../src/domain/accounts.js";
import type { ChainReader } from "../src/ports.js";
import { FACILITY, setup } from "./helpers.js";

const bill = (over: Partial<ChainBill>): ChainBill => ({
  pubkey: "Bill111", invoiceHash: "00".repeat(32), facility: FACILITY, target: 100_000_000n,
  raised: 0n, released: 0n, refunded: 0n, status: "pending", deadline: 1_767_225_600, ...over,
});

const chainOf = (bills: ChainBill[]): ChainReader & { calls: number } => {
  const c = { calls: 0, bills: async () => (c.calls++, bills), facilities: async () => [] };
  return c;
};

const stats = async (app: ReturnType<typeof setup>["app"]) => (await app.request("/api/v1/stats")).json();

describe("GET /api/v1/stats with the chain", () => {
  it("sums held, released and refunded USDC across on-chain bills", async () => {
    const chain = chainOf([
      bill({ raised: 100_000_000n, released: 100_000_000n, status: "settled" }), // 100 USDC paid to the hospital
      bill({ raised: 40_500_000n, status: "confirmed" }), // 40.50 USDC held
      bill({ raised: 20_000_000n, refunded: 15_250_000n, status: "refunding" }), // 4.75 held, 15.25 refunded
    ]);
    const { app } = setup({ chain });
    expect(await stats(app)).toEqual({
      billsCreated: 0, hospitals: 1, billsOnChain: 3, billsSettled: 1,
      heldUsdc: 45.25, releasedUsdc: 100, refundedUsdc: 15.25, chainError: false,
    });
  });

  it("reports zeros for a program with no bills yet", async () => {
    const { app } = setup({ chain: chainOf([]) });
    expect(await stats(app)).toMatchObject({ billsOnChain: 0, billsSettled: 0, heldUsdc: 0, releasedUsdc: 0, refundedUsdc: 0, chainError: false });
  });

  it("keeps the off-chain counts when the RPC fails", async () => {
    const chain: ChainReader = { bills: async () => { throw new Error("429 Too Many Requests"); }, facilities: async () => [] };
    const { app } = setup({ chain });
    const res = await app.request("/api/v1/stats");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      billsCreated: 0, hospitals: 1, billsOnChain: null, billsSettled: null,
      heldUsdc: null, releasedUsdc: null, refundedUsdc: null, chainError: true,
    });
  });
});

describe("chain read cache", () => {
  it("reads the chain at most once every 15 seconds", async () => {
    let t = Date.parse("2026-11-28T09:00:00Z");
    const chain = chainOf([]);
    const { app } = setup({ chain, now: () => new Date(t) });
    await stats(app);
    t += 14_999;
    await stats(app);
    expect(chain.calls).toBe(1);
    t += 1;
    await stats(app);
    expect(chain.calls).toBe(2);
  });

  it("retries straight away after a failed read", async () => {
    let fail = true, calls = 0;
    const chain: ChainReader = { bills: async () => { calls++; if (fail) throw new Error("down"); return []; }, facilities: async () => [] };
    const { app } = setup({ chain });
    expect(await stats(app)).toMatchObject({ chainError: true });
    fail = false;
    expect(await stats(app)).toMatchObject({ chainError: false });
    expect(calls).toBe(2);
  });
});

describe("GET /api/v1/bills/:id onChain", () => {
  const offChain = (invoiceHash: string) => ({
    id: "b1", invoiceHash, requester: FACILITY, facility: FACILITY, invoiceNumber: "UCH-1", invoiceDate: "2026-11-26",
    totalKes: 12900, targetUsdc: 100, kesPerUsdc: 129, patientNameMasked: "J. K.", story: { en: "", sw: "" }, redFlags: [],
    createdAt: new Date("2026-11-28T09:00:00Z"),
  });

  it("adds the escrow's live state when the bill's account exists", async () => {
    const chain = chainOf([bill({ invoiceHash: "cd".repeat(32), raised: 60_000_000n, released: 10_000_000n, status: "confirmed" })]);
    const { app, store } = setup({ chain });
    await store.saveBill(offChain("cd".repeat(32)));
    const body = await (await app.request("/api/v1/bills/b1")).json();
    expect(body.onChain).toEqual({ status: "confirmed", raised: 60, released: 10, refunded: 0, deadline: "2026-01-01T00:00:00.000Z" });
  });

  it("is null when the bill isn't on chain yet, or the RPC fails", async () => {
    const { app, store } = setup({ chain: chainOf([bill({ invoiceHash: "ef".repeat(32) })]) });
    await store.saveBill(offChain("cd".repeat(32)));
    expect((await (await app.request("/api/v1/bills/b1")).json()).onChain).toBeNull();

    const down = setup({ chain: { bills: async () => { throw new Error("down"); }, facilities: async () => [] } });
    await down.store.saveBill(offChain("cd".repeat(32)));
    const res = await down.app.request("/api/v1/bills/b1");
    expect(res.status).toBe(200);
    expect((await res.json()).onChain).toBeNull();
  });
});
