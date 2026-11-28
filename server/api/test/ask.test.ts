import { describe, expect, it } from "vitest";
import type { Bill } from "../src/ports.js";
import { FACILITY, setup } from "./helpers.js";

const BILL: Bill = {
  id: "b1", invoiceHash: "cd".repeat(32), requester: FACILITY, facility: FACILITY, invoiceNumber: "UCH-1", invoiceDate: "2026-11-26",
  totalKes: 12900, targetUsdc: 100, kesPerUsdc: 129, patientNameMasked: "J. K.", story: { en: "Dad needs surgery.", sw: "Baba anahitaji upasuaji." },
  redFlags: [], uploadId: "11111111-1111-1111-1111-111111111111", createdAt: new Date("2026-11-28T09:00:00Z"),
};

const ask = (question: unknown, ip = "203.0.113.7") => ({
  method: "POST",
  body: JSON.stringify({ question }),
  headers: { "Content-Type": "application/json", "X-Forwarded-For": `${ip}, 10.0.0.1` },
});

describe("POST /api/bills/:id/ask", () => {
  it("answers a donor's question about the bill", async () => {
    const { app, store } = setup({ asker: { ask: async () => ({ answer: "The money can only go to Uhai Community Hospital.", sources: ["hospital.name"] }) } });
    await store.saveBill(BILL);
    const res = await app.request("/api/bills/b1/ask", ask("Where does my money go?"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ answer: "The money can only go to Uhai Community Hospital.", sources: ["hospital.name"] });
  });

  it("gives the asker only the public view: no upload, no image bytes, masked name only", async () => {
    let seen: Record<string, unknown> | undefined;
    const { app, store } = setup({ asker: { ask: async ({ bill }) => ((seen = bill), { answer: "ok", sources: [] }) } });
    await store.saveBill(BILL);
    await app.request("/api/bills/b1/ask", ask("Is this hospital verified?"));
    const text = JSON.stringify(seen);
    expect(seen).toMatchObject({ patientNameMasked: "J. K.", hospital: { name: "Uhai Community Hospital", registryRef: "KMPDC-DEMO-0042" }, onChain: null });
    expect(seen).not.toHaveProperty("uploadId");
    expect(text).not.toContain(BILL.uploadId);
    expect(text).not.toMatch(/bytes|mediaType|patientName"|Joseph/);
  });

  it("404s for an unknown bill", async () => {
    const { app } = setup();
    expect((await app.request("/api/bills/nope/ask", ask("Hello?"))).status).toBe(404);
  });

  it("rejects an empty or over-long question", async () => {
    const { app, store } = setup();
    await store.saveBill(BILL);
    expect((await app.request("/api/bills/b1/ask", ask(""))).status).toBe(400);
    expect((await app.request("/api/bills/b1/ask", ask("x".repeat(301)))).status).toBe(400);
    expect((await app.request("/api/bills/b1/ask", ask(42))).status).toBe(400);
  });

  it("limits questions per caller IP per hour", async () => {
    const { app, store } = setup({ limits: { aiPerHour: 10, asksPerHour: 2 } });
    await store.saveBill(BILL);
    const statuses = [];
    for (let i = 0; i < 3; i++) statuses.push((await app.request("/api/bills/b1/ask", ask("Where does my money go?"))).status);
    expect(statuses).toEqual([200, 200, 429]);
    expect((await app.request("/api/bills/b1/ask", ask("Where does my money go?", "198.51.100.9"))).status).toBe(200);
  });

  it("returns a friendly 502 when the model fails", async () => {
    const { app, store } = setup({ asker: { ask: async () => { throw new Error("overloaded"); } } });
    await store.saveBill(BILL);
    const res = await app.request("/api/bills/b1/ask", ask("Where does my money go?"));
    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({ error: { code: "ask_failed" } });
  });
});
