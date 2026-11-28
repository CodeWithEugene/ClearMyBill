import { describe, expect, it } from "vitest";
import { setup, wallet } from "./helpers.js";

const post = (body: unknown, auth?: string) => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json", ...(auth ? { Authorization: auth } : {}) },
});

describe("POST /api/story", () => {
  it("drafts the story in English and Swahili for a signed-in family", async () => {
    const { app } = setup();
    const w = wallet();
    const res = await app.request("/api/story", post({ notes: "Baba was in a road accident.", hospital: "Uhai Community Hospital", totalKes: 382450 }, await w.auth(app)));
    expect(await res.json()).toEqual({ en: "Story", sw: "Hadithi", whatsapp: "Please help" });
  });

  it("needs a signed-in wallet and counts against the AI limit", async () => {
    const { app } = setup({ limits: { aiPerHour: 1 } });
    const body = { notes: "x", hospital: "Uhai Community Hospital", totalKes: 1000 };
    expect((await app.request("/api/story", post(body))).status).toBe(401);
    const w = wallet();
    expect((await app.request("/api/story", post(body, await w.auth(app)))).status).toBe(200);
    expect((await app.request("/api/story", post(body, await w.auth(app)))).status).toBe(429);
  });
});

describe("hospital applications and reports", () => {
  it("accepts a complete hospital application and rejects a bad payout wallet", async () => {
    const { app } = setup();
    const good = { name: "Mwangaza Mission Hospital", registryRef: "KMPDC-0107", county: "Kisumu", contactEmail: "finance@example.org", payoutWallet: "4wBqpZM9xaSheZzJSMawUKKwhdpChKbZ5eu5ky4Vigw" };
    expect((await app.request("/api/facilities/apply", post(good))).status).toBe(201);
    expect((await app.request("/api/facilities/apply", post({ ...good, payoutWallet: "nope" }))).status).toBe(400);
  });

  it("accepts a report about a fundraiser", async () => {
    const { app } = setup();
    expect((await app.request("/api/reports", post({ billId: "abc123", reason: "This bill is from last year." }))).status).toBe(201);
    expect((await app.request("/api/reports", post({ billId: "abc123", reason: "" }))).status).toBe(400);
  });
});

describe("GET /api/v1/stats", () => {
  it("counts bills and verified hospitals", async () => {
    const { app } = setup();
    expect(await (await app.request("/api/v1/stats")).json()).toMatchObject({ billsCreated: 0, hospitals: 1 });
  });
});
