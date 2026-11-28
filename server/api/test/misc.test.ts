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

describe("GET /api/admin/applications", () => {
  const apply = { name: "Mwangaza Mission Hospital", registryRef: "KMPDC-0107", county: "Kisumu", contactEmail: "finance@example.org", payoutWallet: "4wBqpZM9xaSheZzJSMawUKKwhdpChKbZ5eu5ky4Vigw" };

  it("lists hospital applications, newest first, for the admin wallet", async () => {
    const admin = wallet();
    let t = Date.parse("2026-11-28T09:00:00Z");
    const { app } = setup({ adminWallet: admin.pubkey, now: () => new Date(t) });
    await app.request("/api/facilities/apply", post(apply));
    t += 60_000;
    await app.request("/api/facilities/apply", post({ ...apply, name: "Later Hospital" }));
    const res = await app.request("/api/admin/applications", { headers: { Authorization: await admin.auth(app) } });
    expect(res.status).toBe(200);
    const { applications } = (await res.json()) as { applications: Record<string, unknown>[] };
    expect(applications.map((a) => a.name)).toEqual(["Later Hospital", "Mwangaza Mission Hospital"]);
    expect(applications[1]).toEqual({ id: expect.any(String), ...apply, status: "pending", createdAt: "2026-11-28T09:00:00.000Z" });
  });

  it("refuses other wallets, unsigned callers, and everyone when no admin is set", async () => {
    const admin = wallet(), other = wallet();
    const { app } = setup({ adminWallet: admin.pubkey });
    expect((await app.request("/api/admin/applications")).status).toBe(401);
    expect((await app.request("/api/admin/applications", { headers: { Authorization: await other.auth(app) } })).status).toBe(403);
    const noAdmin = setup();
    expect((await noAdmin.app.request("/api/admin/applications", { headers: { Authorization: await admin.auth(noAdmin.app) } })).status).toBe(403);
  });
});
