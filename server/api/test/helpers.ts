import { generateKeyPairSync, sign } from "node:crypto";
import bs58 from "bs58";
import { createApp, type Deps } from "../src/create-app.js";
import { memoryStore } from "../src/adapters/memory.js";
import type { BillReading } from "../src/domain/checks.js";

export const READING: BillReading = {
  facilityName: "Uhai Community Hospital",
  invoiceNumber: "UCH-2026-018442",
  invoiceDate: "2026-11-26",
  patientName: "Joseph Kamau",
  currency: "KES",
  total: 382450,
  lineItems: [
    { description: "Theatre and surgery", amount: 168500 },
    { description: "Ward, 5 nights", amount: 96000 },
    { description: "Pharmacy", amount: 61250 },
    { description: "Laboratory", amount: 56700 },
  ],
};

export const FACILITY = "4wBqpZM9xaSheZzJSMawUKKwhdpChKbZ5eu5ky4Vigw";

/** A test app with fake outside services. Override any of them per test. */
export function setup(overrides: Partial<Deps> = {}) {
  const store = memoryStore();
  store.addFacility({ pubkey: FACILITY, name: "Uhai Community Hospital", registryRef: "KMPDC-DEMO-0042", county: "Nairobi", payoutWallet: "7xKpExamplePayoutWallet11111111111111111111" });
  const deps: Deps = {
    store,
    reader: { read: async () => READING },
    registers: { search: async () => [] },
    writer: { story: async () => ({ en: "Story", sw: "Hadithi", whatsapp: "Please help" }) },
    asker: { ask: async () => ({ answer: "Answer", sources: [] }) },
    assistant: { reply: async () => ({ answer: "Answer", links: [] }) },
    chain: { bills: async () => [], facilities: async () => [] },
    now: () => new Date("2026-11-28T09:00:00Z"),
    limits: { aiPerHour: 10 },
    ...overrides,
  };
  return { app: createApp(deps), store: deps.store };
}

/** A real ed25519 wallet that can sign the login message, like Phantom or Pollar would. */
export function wallet() {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const raw = publicKey.export({ format: "jwk" }).x!;
  const pubkey = bs58.encode(Buffer.from(raw, "base64url"));
  return {
    pubkey,
    async auth(app: ReturnType<typeof createApp>) {
      const { nonce } = (await (await app.request("/api/auth/nonce")).json()) as { nonce: string };
      const sig = sign(null, Buffer.from(`ClearMyBill login ${nonce}`), privateKey);
      return `Wallet ${pubkey}:${bs58.encode(sig)}:${nonce}`;
    },
  };
}

export function billPhoto(type = "image/jpeg", size = 1000) {
  const form = new FormData();
  form.append("file", new File([new Uint8Array(size)], "bill.jpg", { type }));
  return form;
}
