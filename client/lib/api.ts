// Typed calls to the ClearMyBill API (server/api/src/create-app.ts is the source of truth).
// Same origin: next.config.ts proxies /api to the API project.
import bs58 from "bs58";

export type RedFlags = string[];
export type BillReading = {
  facilityName: string; invoiceNumber: string; invoiceDate: string; patientName: string;
  currency: string; total: number; lineItems: { description: string; amount: number }[];
};
export type Evidence = { source: string; url: string; match: string };
export type Verdict = "registry_match" | "public_register_only" | "not_found";
export type Story = { en: string; sw: string };
export type PublicBill = {
  id: string; invoiceHash: string; requester: string;
  hospital: { name?: string; pubkey: string; registryRef?: string; county?: string };
  invoiceNumber: string; invoiceDate: string; totalKes: number; targetUsdc: number;
  patientNameMasked: string; story: Story; redFlags: RedFlags; createdAt: string;
};
export type Facility = { pubkey: string; name: string; registryRef: string; county: string; payoutWallet: string };

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

/** Signs one login message per call: the API accepts each nonce once. */
export type Signer = { address: string; signMessage: (m: Uint8Array) => Promise<Uint8Array> };

async function authHeader(s: Signer) {
  const { nonce } = await call<{ nonce: string }>("/api/auth/nonce");
  const sig = await s.signMessage(new TextEncoder().encode(`ClearMyBill login ${nonce}`));
  return `Wallet ${s.address}:${bs58.encode(sig)}:${nonce}`;
}

async function call<T>(path: string, init: RequestInit & { signer?: Signer; json?: unknown } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.signer) headers.set("Authorization", await authHeader(init.signer));
  let body = init.body;
  if (init.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(init.json);
  }
  let res: Response;
  try {
    res = await fetch(path, { ...init, headers, body });
  } catch {
    throw new ApiError(0, "network", "Couldn't reach ClearMyBill. Check your connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error?.code ?? "error", data?.error?.message ?? `Something went wrong (${res.status}).`);
  return data as T;
}

export const api = {
  extract: (signer: Signer, file: File) => {
    const form = new FormData();
    form.set("file", file);
    return call<{ uploadId: string; bill: BillReading; redFlags: RedFlags }>("/api/bills/extract", { method: "POST", body: form, signer });
  },
  verifyFacility: (facilityName: string) =>
    call<{ verdict: Verdict; facility: string | null; evidence: Evidence[] }>("/api/facilities/verify", { method: "POST", json: { facilityName } }),
  story: (signer: Signer, input: { notes: string; hospital: string; totalKes: number }) =>
    call<Story & { whatsapp: string }>("/api/story", { method: "POST", json: input, signer }),
  createBill: (signer: Signer, b: { uploadId: string; facility: string; invoiceNumber: string; invoiceDate: string; totalKes: number; story: Story }) =>
    call<{ billId: string; invoiceHash: string; targetUsdc: number; redFlags: RedFlags }>("/api/bills", { method: "POST", json: b, signer }),
  apply: (a: { name: string; registryRef: string; county: string; contactEmail: string; payoutWallet: string }) =>
    call<{ ok: true }>("/api/facilities/apply", { method: "POST", json: a }),
  report: (billId: string, reason: string) => call<{ ok: true }>("/api/reports", { method: "POST", json: { billId, reason } }),
  bill: (id: string) => call<PublicBill>(`/api/v1/bills/${encodeURIComponent(id)}`),
  bills: (q: { facility?: string; limit?: number } = {}) => {
    const p = new URLSearchParams({ limit: String(q.limit ?? 100) });
    if (q.facility) p.set("facility", q.facility);
    return call<{ bills: PublicBill[] }>(`/api/v1/bills?${p}`).then((r) => r.bills);
  },
  facilities: () => call<{ facilities: Facility[] }>("/api/v1/facilities").then((r) => r.facilities),
};

/** KSh per USDC implied by a bill (the API fixes the rate when the bill is created). */
export const kesRate = (b: Pick<PublicBill, "totalKes" | "targetUsdc">) => (b.targetUsdc > 0 ? b.totalKes / b.targetUsdc : 129);
export const ksh = (n: number) => `KSh ${Math.round(n).toLocaleString("en-KE")}`;
export const usdc = (n: number) => `${n.toLocaleString("en-US", { maximumFractionDigits: 2 })} USDC`;
