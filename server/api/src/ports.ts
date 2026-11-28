import type { ChainBill, ChainFacility } from "./domain/accounts.js";
import type { BillReading } from "./domain/checks.js";

/** The API's outside world. Real adapters live in src/adapters; tests pass fakes. */

export type Facility = { pubkey: string; name: string; registryRef: string; county: string; payoutWallet: string };

export type Upload = { id: string; wallet: string; mediaType: string; bytes: Uint8Array; bill: BillReading; redFlags: string[]; createdAt: Date };

export type Bill = {
  id: string;
  invoiceHash: string;
  requester: string;
  facility: string;
  invoiceNumber: string;
  invoiceDate: string;
  totalKes: number;
  targetUsdc: number;
  kesPerUsdc: number;
  patientNameMasked: string;
  story: { en: string; sw: string };
  redFlags: string[];
  /** Unset when the bill was entered by hand. */
  uploadId?: string;
  createdAt: Date;
};

export type Application = { name: string; registryRef: string; county: string; contactEmail: string; payoutWallet: string };
export type StoredApplication = Application & { id: string; status: "pending" | "approved" | "rejected"; createdAt: Date };

export type Evidence = { source: string; url: string; match: string };

export interface Store {
  addFacility(f: Facility): Promise<void> | void;
  listFacilities(): Promise<Facility[]>;
  issueNonce(nonce: string, expiresAt: Date): Promise<void>;
  /** True once, if the nonce exists and hasn't expired; then it's gone. */
  consumeNonce(nonce: string, now: Date): Promise<boolean>;
  /** Records a hit and returns how many hits the key has had since `since`. */
  hit(key: string, at: Date, since: Date): Promise<number>;
  saveUpload(u: Upload): Promise<void>;
  getUpload(id: string): Promise<Upload | undefined>;
  /** False if a bill with the same invoice hash already exists. */
  saveBill(b: Bill): Promise<boolean>;
  getBill(id: string): Promise<Bill | undefined>;
  listBills(opts: { facility?: string; requester?: string; limit: number }): Promise<Bill[]>;
  saveApplication(a: Application & { createdAt: Date }): Promise<void>;
  /** Newest first. */
  listApplications(): Promise<StoredApplication[]>;
  /** Cached public-register evidence for a normalised facility name. */
  getCheck(name: string): Promise<{ evidence: Evidence[]; checkedAt: Date } | undefined>;
  saveCheck(name: string, evidence: Evidence[], at: Date): Promise<void>;
  saveReport(r: { billId: string; reason: string }): Promise<void>;
}

export interface BillReader {
  read(file: { bytes: Uint8Array; mediaType: string }): Promise<BillReading>;
}

export interface RegisterSearch {
  /** Searches public facility registers (e.g. KMPDC, SHA lists) for a facility name. */
  search(facilityName: string): Promise<Evidence[]>;
}

export interface StoryWriter {
  story(input: { notes: string; hospital: string; totalKes: number }): Promise<{ en: string; sw: string; whatsapp: string }>;
}

/** Reads the clearmybill program's accounts on Solana. Throws when the RPC fails. */
export interface ChainReader {
  bills(): Promise<ChainBill[]>;
  facilities(): Promise<ChainFacility[]>;
}

/** Answers a donor's question from a bill's public view only (what GET /api/v1/bills/:id returns). */
export interface Asker {
  ask(input: { question: string; bill: Record<string, unknown> }): Promise<{ answer: string; sources: string[] }>;
}

export type ChatMessage = { role: "user" | "assistant"; content: string };
export type SiteLink = { label: string; href: string };

/** The site chatbot. Grounded in ClearMyBill's own content, plus one bill's public view when given. */
export interface Assistant {
  reply(input: { messages: ChatMessage[]; page?: string; bill?: Record<string, unknown> }): Promise<{ answer: string; links: SiteLink[] }>;
}
