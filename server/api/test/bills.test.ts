import { describe, expect, it } from "vitest";
import { invoiceHash } from "../src/domain/invoice.js";
import { FACILITY, billPhoto, setup, wallet } from "./helpers.js";

type App = ReturnType<typeof setup>["app"];
const json = (body: unknown, auth?: string) => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json", ...(auth ? { Authorization: auth } : {}) },
});

async function uploaded(app: App, w: ReturnType<typeof wallet>) {
  const res = await app.request("/api/bills/extract", { method: "POST", body: billPhoto(), headers: { Authorization: await w.auth(app) } });
  return ((await res.json()) as { uploadId: string }).uploadId;
}

const newBill = (uploadId: string) => ({
  uploadId, facility: FACILITY, invoiceNumber: "UCH-2026-018442", invoiceDate: "2026-11-26", totalKes: 382450,
  story: { en: "Dad needs surgery.", sw: "Baba anahitaji upasuaji." },
});

describe("POST /api/facilities/verify", () => {
  it("matches a hospital in our registry and returns public register evidence", async () => {
    const evidence = [{ source: "KMPDC", url: "https://example.org/kmpdc", match: "Uhai Community Hospital, Nairobi" }];
    const { app } = setup({ registers: { search: async () => evidence } });
    const res = await app.request("/api/facilities/verify", json({ facilityName: "UHAI COMMUNITY HOSPITAL" }));
    expect(await res.json()).toEqual({ verdict: "registry_match", facility: FACILITY, evidence });
  });

  it("says when a hospital is only in a public register, or nowhere", async () => {
    const found = setup({ registers: { search: async () => [{ source: "SHA", url: "https://example.org/sha", match: "Mwangaza Mission Hospital" }] } });
    expect(await (await found.app.request("/api/facilities/verify", json({ facilityName: "Mwangaza Mission Hospital" }))).json())
      .toMatchObject({ verdict: "public_register_only", facility: null });
    const none = setup();
    expect(await (await none.app.request("/api/facilities/verify", json({ facilityName: "Nowhere Clinic" }))).json())
      .toMatchObject({ verdict: "not_found", facility: null, evidence: [] });
  });

  it("searches public registers once per hospital name, then answers from the cache (Firecrawl free tier)", async () => {
    let calls = 0;
    const { app } = setup({ registers: { search: async () => { calls++; return [{ source: "SHA", url: "https://example.org/sha", match: "Mwangaza" }]; } } });
    await app.request("/api/facilities/verify", json({ facilityName: "Mwangaza Mission Hospital" }));
    const again = await app.request("/api/facilities/verify", json({ facilityName: "  mwangaza mission hospital " }));
    expect(calls).toBe(1);
    expect(await again.json()).toMatchObject({ verdict: "public_register_only" });
  });

  it("limits hospital checks per caller per hour", async () => {
    const { app } = setup({ limits: { aiPerHour: 10, checksPerHour: 2 } });
    const statuses = [];
    for (const name of ["A Hospital", "B Hospital", "C Hospital"]) {
      statuses.push((await app.request("/api/facilities/verify", { ...json({ facilityName: name }), headers: { "Content-Type": "application/json", "X-Forwarded-For": "203.0.113.7" } })).status);
    }
    expect(statuses).toEqual([200, 200, 429]);
  });

  it("rejects a missing facility name", async () => {
    const { app } = setup();
    expect((await app.request("/api/facilities/verify", json({}))).status).toBe(400);
  });
});

describe("POST /api/bills", () => {
  it("saves the bill and returns the invoice hash the program uses as the seed", async () => {
    const { app } = setup();
    const w = wallet();
    const res = await app.request("/api/bills", json(newBill(await uploaded(app, w)), await w.auth(app)));
    expect(res.status).toBe(201);
    const body = (await res.json()) as { billId: string; invoiceHash: string; targetUsdc: number };
    expect(body.invoiceHash).toBe(invoiceHash(FACILITY, "UCH-2026-018442"));
    expect(body.targetUsdc).toBe(2964.73); // KSh 382,450 at KSh 129 per USDC
  });

  it("rejects the same invoice at the same hospital twice", async () => {
    const { app } = setup();
    const w = wallet();
    await app.request("/api/bills", json(newBill(await uploaded(app, w)), await w.auth(app)));
    const again = await app.request("/api/bills", json(newBill(await uploaded(app, w)), await w.auth(app)));
    expect(again.status).toBe(409);
  });

  it("only lets the wallet that uploaded the bill use it, and only for a registered hospital", async () => {
    const { app } = setup();
    const owner = wallet(), other = wallet();
    const uploadId = await uploaded(app, owner);
    expect((await app.request("/api/bills", json(newBill(uploadId), await other.auth(app)))).status).toBe(404);
    expect((await app.request("/api/bills", json({ ...newBill(uploadId), facility: "11111111111111111111111111111111" }, await owner.auth(app)))).status).toBe(400);
    expect((await app.request("/api/bills", json(newBill(uploadId)))).status).toBe(401);
  });
});

describe("POST /api/bills entered by hand", () => {
  const manual = { manual: true, patientName: "Joseph Kamau", facility: FACILITY, invoiceNumber: "UCH-2026-018442", invoiceDate: "2026-01-05", totalKes: 382450,
    story: { en: "Dad needs surgery.", sw: "Baba anahitaji upasuaji." } };

  it("saves a bill without an upload, masks the patient's name, and checks the typed fields", async () => {
    const { app } = setup();
    const w = wallet();
    const res = await app.request("/api/bills", json(manual, await w.auth(app)));
    expect(res.status).toBe(201);
    const { billId, redFlags } = (await res.json()) as { billId: string; redFlags: string[] };
    expect(redFlags).toEqual(["The invoice is more than 90 days old"]);
    const pub = await (await app.request(`/api/v1/bills/${billId}`)).json();
    expect(pub).toMatchObject({ patientNameMasked: "J*** K***", totalKes: 382450 });
    expect(JSON.stringify(pub)).not.toContain("Joseph");
  });

  it("needs the patient's name", async () => {
    const { app } = setup();
    const w = wallet();
    const { patientName: _, ...noName } = manual;
    expect((await app.request("/api/bills", json(noName, await w.auth(app)))).status).toBe(400);
  });
});

describe("public API", () => {
  it("shows a bill without the upload, the bill image or the patient's name", async () => {
    const { app } = setup();
    const w = wallet();
    const { billId } = (await (await app.request("/api/bills", json(newBill(await uploaded(app, w)), await w.auth(app)))).json()) as { billId: string };
    const res = await app.request(`/api/v1/bills/${billId}`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ id: billId, hospital: { name: "Uhai Community Hospital", pubkey: FACILITY }, totalKes: 382450, patientNameMasked: "J*** K***" });
    const text = JSON.stringify(body);
    expect(text).not.toContain("uploadId");
    expect(text).not.toContain("Joseph");
  });

  it("returns 404 for an unknown bill, and lists bills and verified hospitals", async () => {
    const { app } = setup();
    expect((await app.request("/api/v1/bills/nope")).status).toBe(404);
    expect(await (await app.request("/api/v1/bills")).json()).toEqual({ bills: [] });
    expect(await (await app.request("/api/v1/facilities")).json()).toMatchObject({ facilities: [{ name: "Uhai Community Hospital", pubkey: FACILITY }] });
  });

  it("filters bills by requester wallet, and rejects a value that isn't a Solana address", async () => {
    const { app } = setup();
    const a = wallet(), b = wallet();
    await app.request("/api/bills", json(newBill(await uploaded(app, a)), await a.auth(app)));
    await app.request("/api/bills", json({ ...newBill(await uploaded(app, b)), invoiceNumber: "UCH-2026-000001" }, await b.auth(app)));
    const res = await app.request(`/api/v1/bills?requester=${a.pubkey}`);
    const { bills } = (await res.json()) as { bills: { requester: string }[] };
    expect(bills.map((x) => x.requester)).toEqual([a.pubkey]);
    expect((await app.request("/api/v1/bills?requester=not-a-wallet")).status).toBe(400);
  });
});
