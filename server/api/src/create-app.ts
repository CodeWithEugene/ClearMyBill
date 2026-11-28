import { randomUUID } from "node:crypto";
import { Hono, type Context } from "hono";
import { z } from "zod";
import { SITE_LINKS } from "./assistant-knowledge.js";
import { issueNonce, walletFromHeader } from "./auth.js";
import { checkBill } from "./domain/checks.js";
import { chainTotals, toUsdc, type ChainBill } from "./domain/accounts.js";
import { invoiceHash, normaliseInvoice } from "./domain/invoice.js";
import type { Asker, Assistant, Bill, BillReader, ChainReader, RegisterSearch, Store, StoryWriter } from "./ports.js";

export type Deps = {
  store: Store;
  reader: BillReader;
  registers: RegisterSearch;
  writer: StoryWriter;
  asker: Asker;
  assistant: Assistant;
  chain: ChainReader;
  now: () => Date;
  /** checksPerHour caps hospital checks per caller, to keep Firecrawl inside its free tier. */
  limits: { aiPerHour: number; checksPerHour?: number; asksPerHour?: number; assistantPerHour?: number };
  /** The only wallet allowed on /api/admin routes. Unset: admin routes are closed. */
  adminWallet?: string;
};

const MAX_UPLOAD = 10 * 1024 * 1024;
const MEDIA = new Set(["image/jpeg", "image/png", "application/pdf"]);
const HOUR = 3_600_000;

const fail = (c: Context, status: 400 | 401 | 403 | 404 | 409 | 413 | 415 | 429 | 502, code: string, message: string) =>
  c.json({ error: { code, message } }, status);

export function createApp(d: Deps) {
  const app = new Hono().basePath("/api");

  /** Signed-in wallet or null. */
  const signedIn = (c: Context) => walletFromHeader(c.req.header("Authorization"), d.store, d.now());

  /** True if this caller is still under the hourly AI limit. */
  const underAiLimit = async (wallet: string) => {
    const now = d.now();
    return (await d.store.hit(`ai:${wallet}`, now, new Date(+now - HOUR))) <= d.limits.aiPerHour;
  };

  /** True if this caller IP (first X-Forwarded-For value) is still under `max` hits this hour for `kind`. */
  const underIpLimit = async (c: Context, kind: string, max: number) => {
    const now = d.now();
    const caller = c.req.header("X-Forwarded-For")?.split(",")[0]?.trim() || "anon";
    return (await d.store.hit(`${kind}:${caller}`, now, new Date(+now - HOUR))) <= max;
  };

  // One chain read per CHAIN_TTL per instance; a failed read isn't cached, so the next request retries.
  let chainCache: { at: number; bills: Promise<ChainBill[]> } | undefined;
  const chainBills = () => {
    const now = +d.now();
    if (!chainCache || now - chainCache.at >= CHAIN_TTL) {
      const bills = d.chain.bills();
      const entry = { at: now, bills };
      chainCache = entry;
      bills.catch(() => { if (chainCache === entry) chainCache = undefined; });
    }
    return chainCache.bills;
  };

  app.get("/auth/nonce", async (c) => c.json({ nonce: await issueNonce(d.store, d.now()) }));

  app.post("/bills/extract", async (c) => {
    const wallet = await signedIn(c);
    if (!wallet) return fail(c, 401, "unauthorized", "Sign in with your wallet first.");
    const form = await c.req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return fail(c, 400, "no_file", "Attach the bill as `file`.");
    if (!MEDIA.has(file.type)) return fail(c, 415, "unsupported_type", "Upload a JPEG, PNG or PDF.");
    if (file.size > MAX_UPLOAD) return fail(c, 413, "too_large", "The file must be 10 MB or smaller.");
    if (!(await underAiLimit(wallet))) return fail(c, 429, "rate_limited", "Too many bill reads. Try again in an hour.");

    const bytes = new Uint8Array(await file.arrayBuffer());
    let reading;
    try {
      reading = await d.reader.read({ bytes, mediaType: file.type });
    } catch {
      return fail(c, 502, "read_failed", "We couldn't read this bill. Try a clearer photo, or enter the details by hand.");
    }
    const { bill, redFlags } = checkBill(reading, { today: d.now() });
    const id = randomUUID();
    await d.store.saveUpload({ id, wallet, mediaType: file.type, bytes, bill, redFlags, createdAt: d.now() });
    return c.json({ uploadId: id, bill, redFlags });
  });

  app.post("/facilities/verify", async (c) => {
    const parsed = VerifyBody.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return fail(c, 400, "invalid", "Send { facilityName }.");
    const name = parsed.data.facilityName;
    if (!(await underIpLimit(c, "check", d.limits.checksPerHour ?? 20)))
      return fail(c, 429, "rate_limited", "Too many hospital checks. Try again in an hour.");
    const now = d.now();
    const facility = (await d.store.listFacilities()).find((f) => sameName(f.name, name));
    // One Firecrawl search per hospital name per week: the free tier has 1,000 credits a month.
    const key = simpleName(name);
    const cached = await d.store.getCheck(key);
    let evidence = cached && +now - +cached.checkedAt < CHECK_TTL ? cached.evidence : undefined;
    if (!evidence) {
      evidence = await d.registers.search(name).catch(() => []);
      await d.store.saveCheck(key, evidence, now);
    }
    const verdict = facility ? "registry_match" : evidence.length ? "public_register_only" : "not_found";
    return c.json({ verdict, facility: facility?.pubkey ?? null, evidence });
  });

  app.post("/bills", async (c) => {
    const wallet = await signedIn(c);
    if (!wallet) return fail(c, 401, "unauthorized", "Sign in with your wallet first.");
    const parsed = NewBill.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return fail(c, 400, "invalid", parsed.error.issues[0]?.message ?? "Invalid bill.");
    const b = parsed.data;
    const upload = b.uploadId ? await d.store.getUpload(b.uploadId) : undefined;
    if (b.uploadId && (!upload || upload.wallet !== wallet)) return fail(c, 404, "no_upload", "Upload the bill first.");
    const facility = (await d.store.listFacilities()).find((f) => f.pubkey === b.facility);
    if (!facility) return fail(c, 400, "unknown_hospital", "That hospital isn't in the ClearMyBill registry yet.");

    const hash = invoiceHash(facility.pubkey, b.invoiceNumber);
    // Entered by hand: the typed fields are the reading. checkBill masks the name, so the full name is never saved.
    const reading = upload?.bill ?? { facilityName: facility.name, patientName: b.patientName!, currency: "KES", lineItems: [] };
    const { bill: checked, redFlags } = checkBill({ ...reading, invoiceNumber: b.invoiceNumber, invoiceDate: b.invoiceDate, total: b.totalKes }, { today: d.now(), registryName: facility.name });
    const targetUsdc = Math.round((b.totalKes / KES_PER_USDC) * 100) / 100;
    const id = randomUUID().replace(/-/g, "").slice(0, 10);
    const saved = await d.store.saveBill({
      id, invoiceHash: hash, requester: wallet, facility: facility.pubkey, invoiceNumber: normaliseInvoice(b.invoiceNumber),
      invoiceDate: b.invoiceDate, totalKes: b.totalKes, targetUsdc, kesPerUsdc: KES_PER_USDC,
      patientNameMasked: checked.patientName, story: b.story, redFlags, uploadId: upload?.id, createdAt: d.now(),
    });
    if (!saved) return fail(c, 409, "duplicate", "This bill already has a fundraiser.");
    return c.json({ billId: id, invoiceHash: hash, targetUsdc, redFlags }, 201);
  });

  app.post("/story", async (c) => {
    const wallet = await signedIn(c);
    if (!wallet) return fail(c, 401, "unauthorized", "Sign in with your wallet first.");
    const parsed = StoryBody.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return fail(c, 400, "invalid", "Send { notes, hospital, totalKes }.");
    if (!(await underAiLimit(wallet))) return fail(c, 429, "rate_limited", "Too many drafts. Try again in an hour.");
    try {
      return c.json(await d.writer.story(parsed.data));
    } catch {
      return fail(c, 502, "write_failed", "We couldn't draft the story. Write your own, or try again.");
    }
  });

  app.post("/assistant", async (c) => {
    const parsed = AssistantBody.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return fail(c, 400, "invalid", parsed.error.issues[0]?.message ?? "Invalid chat.");
    if (!(await underIpLimit(c, "assistant", d.limits.assistantPerHour ?? 30)))
      return fail(c, 429, "rate_limited", "Too many messages. Try again in an hour.");
    const { messages, page, billId } = parsed.data;
    const b = billId ? await d.store.getBill(billId) : undefined;
    let reply;
    try {
      reply = await d.assistant.reply({ messages, page, bill: b && (await publicBillWithChain(b)) });
    } catch {
      return fail(c, 502, "assistant_failed", "Sorry, I can't answer right now. Try again in a moment, or see the FAQ.");
    }
    // The model picks links, so only known site paths (and this bill's page) get through: it can't send anyone to an invented URL.
    const allowed = (href: string) => Object.hasOwn(SITE_LINKS, href) || (b !== undefined && href === `/b/${b.id}`);
    return c.json({ answer: reply.answer, links: reply.links.filter((l) => allowed(l.href)).slice(0, 3) });
  });

  app.post("/facilities/apply", async (c) => {
    const parsed = Application.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return fail(c, 400, "invalid", parsed.error.issues[0]?.message ?? "Invalid application.");
    await d.store.saveApplication({ ...parsed.data, createdAt: d.now() });
    return c.json({ ok: true }, 201);
  });

  app.get("/admin/applications", async (c) => {
    const wallet = await signedIn(c);
    if (!wallet) return fail(c, 401, "unauthorized", "Sign in with your wallet first.");
    if (!d.adminWallet || wallet !== d.adminWallet) return fail(c, 403, "forbidden", "Admins only.");
    const applications = await d.store.listApplications();
    return c.json({ applications: applications.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() })) });
  });

  app.post("/reports", async (c) => {
    const parsed = Report.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return fail(c, 400, "invalid", "Send { billId, reason }.");
    await d.store.saveReport(parsed.data);
    return c.json({ ok: true }, 201);
  });

  app.get("/v1/stats", async (c) => {
    const [bills, facilities, chain] = await Promise.all([
      d.store.listBills({ limit: 10_000 }),
      d.store.listFacilities(),
      chainBills().then(chainTotals, () => null),
    ]);
    const onChain = chain ?? { billsOnChain: null, billsSettled: null, heldUsdc: null, releasedUsdc: null, refundedUsdc: null };
    return c.json({ billsCreated: bills.length, hospitals: facilities.length, ...onChain, chainError: !chain });
  });

  // ---- Public, read-only API: never returns uploads, bill images or full names.
  const publicBill = async (b: Bill) => {
    const f = (await d.store.listFacilities()).find((x) => x.pubkey === b.facility);
    return {
      id: b.id, invoiceHash: b.invoiceHash, requester: b.requester,
      hospital: f ? { name: f.name, pubkey: f.pubkey, registryRef: f.registryRef, county: f.county } : { pubkey: b.facility },
      invoiceNumber: b.invoiceNumber, invoiceDate: b.invoiceDate, totalKes: b.totalKes, targetUsdc: b.targetUsdc,
      patientNameMasked: b.patientNameMasked, story: b.story, redFlags: b.redFlags, createdAt: b.createdAt.toISOString(),
    };
  };

  app.get("/v1/bills", async (c) => {
    const limit = Math.min(Number(c.req.query("limit") ?? 20) || 20, 100);
    const requester = c.req.query("requester");
    if (requester !== undefined && !solanaAddress.safeParse(requester).success) return fail(c, 400, "invalid", "requester must be a Solana address.");
    const bills = await d.store.listBills({ facility: c.req.query("facility"), requester, limit });
    return c.json({ bills: await Promise.all(bills.map(publicBill)) });
  });

  /** The public view plus the escrow's live state. The only bill data the asker ever sees. */
  const publicBillWithChain = async (b: Bill) => {
    // The Bill PDA's seeds are ["bill", invoice_hash], so a decoded Bill with this hash is that PDA.
    const e = (await chainBills().catch(() => [])).find((x) => x.invoiceHash === b.invoiceHash);
    const onChain = e
      ? { status: e.status, raised: toUsdc(e.raised), released: toUsdc(e.released), refunded: toUsdc(e.refunded), deadline: new Date(e.deadline * 1000).toISOString() }
      : null;
    return { ...(await publicBill(b)), onChain };
  };

  app.get("/v1/bills/:id", async (c) => {
    const b = await d.store.getBill(c.req.param("id"));
    if (!b) return fail(c, 404, "not_found", "No bill with that id.");
    return c.json(await publicBillWithChain(b));
  });

  app.post("/bills/:id/ask", async (c) => {
    const parsed = AskBody.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return fail(c, 400, "invalid", "Send { question } (1 to 300 characters).");
    const b = await d.store.getBill(c.req.param("id"));
    if (!b) return fail(c, 404, "not_found", "No bill with that id.");
    if (!(await underIpLimit(c, "ask", d.limits.asksPerHour ?? 20)))
      return fail(c, 429, "rate_limited", "Too many questions. Try again in an hour.");
    try {
      return c.json(await d.asker.ask({ question: parsed.data.question, bill: await publicBillWithChain(b) }));
    } catch {
      return fail(c, 502, "ask_failed", "We couldn't answer that right now. The bill details above are still accurate; try again in a moment.");
    }
  });

  app.get("/v1/facilities", async (c) =>
    c.json({ facilities: (await d.store.listFacilities()).map(({ pubkey, name, registryRef, county, payoutWallet }) => ({ pubkey, name, registryRef, county, payoutWallet })) }));

  return app;
}

const CHECK_TTL = 7 * 24 * HOUR;
const CHAIN_TTL = 15_000;
const KES_PER_USDC = 129; // shortcut: fixed demo rate; swap for a live KES/USD feed before mainnet

const simpleName = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const sameName = (a: string, b: string) => {
  const x = simpleName(a), y = simpleName(b);
  return x.includes(y) || y.includes(x);
};

const AssistantBody = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(1000) })).min(1).max(12)
    .refine((m) => m.at(-1)?.role === "user", "The last message must be from the user."),
  page: z.string().regex(/^\//, "page must be a path").max(200).optional(),
  billId: z.string().min(1).max(40).optional(),
});
const AskBody = z.object({ question: z.string().trim().min(1).max(300) });
const VerifyBody = z.object({ facilityName: z.string().trim().min(2).max(120) });
const solanaAddress = z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/, "payoutWallet must be a Solana address");
const StoryBody = z.object({ notes: z.string().max(1000), hospital: z.string().min(2).max(120), totalKes: z.number().positive() });
const Application = z.object({
  name: z.string().trim().min(2).max(120),
  registryRef: z.string().trim().min(2).max(40),
  county: z.string().trim().min(2).max(40),
  contactEmail: z.string().email(),
  payoutWallet: solanaAddress,
});
const Report = z.object({ billId: z.string().min(1).max(40), reason: z.string().trim().min(3).max(1000) });
const NewBill = z.object({
  uploadId: z.string().uuid().optional(),
  manual: z.literal(true).optional(),
  patientName: z.string().trim().min(2).max(120).optional(),
  facility: z.string().min(32).max(44),
  invoiceNumber: z.string().trim().min(1).max(64),
  invoiceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "invoiceDate must be YYYY-MM-DD"),
  totalKes: z.number().positive().max(100_000_000),
  story: z.object({ en: z.string().max(1200), sw: z.string().max(1200) }),
}).refine((b) => b.uploadId || (b.manual && b.patientName), "Send uploadId, or manual: true with patientName.");
