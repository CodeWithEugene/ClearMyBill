import { describe, expect, it } from "vitest";
import { READING, billPhoto, setup, wallet } from "./helpers.js";

describe("POST /api/bills/extract", () => {
  it("refuses a request without a wallet signature", async () => {
    const { app } = setup();
    const res = await app.request("/api/bills/extract", { method: "POST", body: billPhoto() });
    expect(res.status).toBe(401);
  });

  it("refuses a replayed signature", async () => {
    const { app } = setup();
    const w = wallet();
    const auth = await w.auth(app);
    expect((await app.request("/api/bills/extract", { method: "POST", body: billPhoto(), headers: { Authorization: auth } })).status).toBe(200);
    expect((await app.request("/api/bills/extract", { method: "POST", body: billPhoto(), headers: { Authorization: auth } })).status).toBe(401);
  });

  it("reads the bill, masks the patient's name and returns the red flags", async () => {
    const { app } = setup({ reader: { read: async () => ({ ...READING, total: 392450 }) } });
    const w = wallet();
    const res = await app.request("/api/bills/extract", { method: "POST", body: billPhoto(), headers: { Authorization: await w.auth(app) } });
    expect(res.status).toBe(200);
    const body = await res.json() as Record<string, unknown>;
    expect(body).toMatchObject({ bill: { patientName: "J*** K***", invoiceNumber: "UCH-2026-018442" }, redFlags: ["Line items add up to KSh 382,450, not the KSh 392,450 total"] });
    expect(JSON.stringify(body)).not.toContain("Joseph");
    expect(typeof body.uploadId).toBe("string");
  });

  it("accepts JPEG, PNG and PDF only, up to 10 MB", async () => {
    const { app } = setup();
    const w = wallet();
    expect((await app.request("/api/bills/extract", { method: "POST", body: billPhoto("text/html"), headers: { Authorization: await w.auth(app) } })).status).toBe(415);
    expect((await app.request("/api/bills/extract", { method: "POST", body: billPhoto("image/png", 10 * 1024 * 1024 + 1), headers: { Authorization: await w.auth(app) } })).status).toBe(413);
    expect((await app.request("/api/bills/extract", { method: "POST", body: billPhoto("application/pdf"), headers: { Authorization: await w.auth(app) } })).status).toBe(200);
  });

  it("limits bill reads per wallet per hour", async () => {
    const { app } = setup({ limits: { aiPerHour: 2 } });
    const w = wallet();
    for (const expected of [200, 200, 429]) {
      const res = await app.request("/api/bills/extract", { method: "POST", body: billPhoto(), headers: { Authorization: await w.auth(app) } });
      expect(res.status).toBe(expected);
    }
  });
});
