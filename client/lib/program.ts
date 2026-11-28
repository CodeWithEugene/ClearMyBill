// Client for the `clearmybill` Anchor program (docs/architecture/solana-program.md,
// server/programs/clearmybill). Hand-coded against the program's account structs: Anchor
// discriminators are sha256("global:<ix>") / sha256("account:<Type>"), so no IDL is needed at
// runtime. tests/program.test.ts checks the layout against the IDL once it is built.
import { Buffer } from "buffer";
import { Connection, PublicKey, SystemProgram, Transaction, TransactionInstruction, type AccountMeta } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, createAssociatedTokenAccountIdempotentInstruction, getAssociatedTokenAddressSync } from "@solana/spl-token";
import bs58 from "bs58";

// NEXT_PUBLIC_* must be read as literal `process.env.X` so Next inlines them in the browser bundle.
const parseKey = (s: string | undefined) => {
  try {
    return s ? new PublicKey(s) : null;
  } catch {
    return null;
  }
};
/** Null until the program is deployed and NEXT_PUBLIC_PROGRAM_ID is set: the UI shows "Program not deployed yet". */
export const PROGRAM_ID = parseKey(process.env.NEXT_PUBLIC_PROGRAM_ID);
/** Circle's devnet USDC by default (the mint server/scripts/seed-devnet.ts initialises Config with). */
export const USDC_MINT = parseKey(process.env.NEXT_PUBLIC_USDC_MINT) ?? new PublicKey("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU");
export const RPC_URL = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.devnet.solana.com";
export const USDC_DECIMALS = 6;
export const DEFAULT_DEADLINE_DAYS = 14;

let conn: Connection | null = null;
export const connection = () => (conn ??= new Connection(RPC_URL, "confirmed"));

export const explorerTx = (sig: string) => `https://explorer.solana.com/tx/${sig}?cluster=devnet`;
export const explorerAddress = (a: string) => `https://explorer.solana.com/address/${a}?cluster=devnet`;

/** 12.5 → 12_500_000 base units. */
export const toBase = (usdc: number) => BigInt(Math.round(usdc * 10 ** USDC_DECIMALS));
export const fromBase = (n: bigint) => Number(n) / 10 ** USDC_DECIMALS;

export class NotDeployedError extends Error {
  constructor() {
    super("Program not deployed yet.");
  }
}
const pid = () => {
  if (!PROGRAM_ID) throw new NotDeployedError();
  return PROGRAM_ID;
};

// ---- PDAs (seeds from the spec)
const enc = new TextEncoder();
const pda = (seeds: Uint8Array[], programId = pid()) => PublicKey.findProgramAddressSync(seeds, programId)[0];
export const configPda = () => pda([enc.encode("config")]);
export const facilityPda = (authority: PublicKey) => pda([enc.encode("facility"), authority.toBytes()]);
export const billPda = (invoiceHash: Uint8Array) => pda([enc.encode("bill"), invoiceHash]);
export const vaultPda = (bill: PublicKey) => pda([enc.encode("vault"), bill.toBytes()]);
export const contributionPda = (bill: PublicKey, donor: PublicKey) => pda([enc.encode("contribution"), bill.toBytes(), donor.toBytes()]);

export const hexToBytes = (hex: string) => {
  if (!/^[0-9a-f]{64}$/i.test(hex)) throw new Error("invoice hash must be 64 hex characters");
  return Uint8Array.from(hex.match(/../g)!, (h) => parseInt(h, 16));
};
export const bytesToHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");

// ---- Discriminators
const sha8 = async (s: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s))).slice(0, 8);
export const ixDiscriminator = (name: string) => sha8(`global:${name}`);
export const accountDiscriminator = (name: string) => sha8(`account:${name}`);

const u64 = (n: bigint) => {
  const b = new Uint8Array(8);
  new DataView(b.buffer).setBigUint64(0, n, true);
  return b;
};
const i64 = (n: bigint) => {
  const b = new Uint8Array(8);
  new DataView(b.buffer).setBigInt64(0, n, true);
  return b;
};
const concat = (...parts: Uint8Array[]) => Buffer.concat(parts.map((p) => Buffer.from(p)));

const w = (pubkey: PublicKey, isSigner = false): AccountMeta => ({ pubkey, isSigner, isWritable: true });
const r = (pubkey: PublicKey, isSigner = false): AccountMeta => ({ pubkey, isSigner, isWritable: false });

async function ix(name: string, keys: AccountMeta[], ...args: Uint8Array[]) {
  return new TransactionInstruction({ programId: pid(), keys, data: concat(await ixDiscriminator(name), ...args) });
}

// ---- Instruction builders. Account order matches each #[derive(Accounts)] struct.

export async function createBillIx(p: { requester: PublicKey; facility: PublicKey; invoiceHash: Uint8Array; target: bigint; deadline: bigint }) {
  const bill = billPda(p.invoiceHash);
  return ix("create_bill", [
    w(p.requester, true), r(configPda()), r(p.facility), w(bill), w(vaultPda(bill)),
    r(USDC_MINT), r(TOKEN_PROGRAM_ID), r(SystemProgram.programId),
  ], p.invoiceHash, u64(p.target), i64(p.deadline));
}

export async function contributeIx(p: { donor: PublicKey; bill: PublicKey; amount: bigint }) {
  return ix("contribute", [
    w(p.donor, true), w(p.bill), w(vaultPda(p.bill)), w(getAssociatedTokenAddressSync(USDC_MINT, p.donor)),
    w(contributionPda(p.bill, p.donor)), r(TOKEN_PROGRAM_ID), r(SystemProgram.programId),
  ], u64(p.amount));
}

export const confirmBillIx = (p: { authority: PublicKey; bill: PublicKey }) =>
  ix("confirm_bill", [r(p.authority, true), r(facilityPda(p.authority)), w(p.bill)]);

export const releaseIx = (p: { authority: PublicKey; bill: PublicKey; payout: PublicKey }) =>
  ix("release", [r(p.authority, true), r(facilityPda(p.authority)), w(p.bill), w(vaultPda(p.bill)), w(p.payout), r(TOKEN_PROGRAM_ID)]);

export const cancelBillIx = (p: { requester: PublicKey; bill: PublicKey }) =>
  ix("cancel_bill", [r(p.requester, true), w(p.bill)]);

export const claimRefundIx = (p: { donor: PublicKey; bill: PublicKey }) =>
  ix("claim_refund", [
    r(p.donor, true), w(p.bill), w(contributionPda(p.bill, p.donor)), w(vaultPda(p.bill)),
    w(getAssociatedTokenAddressSync(USDC_MINT, p.donor)), r(TOKEN_PROGRAM_ID),
  ]);

const borshString = (s: string) => {
  const b = enc.encode(s);
  const len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, b.length, true);
  return concat(len, b);
};

/** Admin only. `payout` is the facility's USDC token account (its ATA by convention). */
export const registerFacilityIx = (p: { admin: PublicKey; authority: PublicKey; payout: PublicKey; name: string; registryRef: string }) =>
  ix("register_facility", [
    w(p.admin, true), r(configPda()), r(p.authority), r(p.payout), w(facilityPda(p.authority)), r(SystemProgram.programId),
  ], borshString(p.name), borshString(p.registryRef));

export const setFacilityVerifiedIx = (p: { admin: PublicKey; facility: PublicKey; verified: boolean }) =>
  ix("set_facility_verified", [r(p.admin, true), r(configPda()), w(p.facility)], Uint8Array.of(p.verified ? 1 : 0));

export const usdcAta = (owner: PublicKey) => getAssociatedTokenAddressSync(USDC_MINT, owner);
/** Creates `owner`'s USDC account if it doesn't exist yet; `payer` pays the rent. */
export const createUsdcAtaIx = (payer: PublicKey, owner: PublicKey) =>
  createAssociatedTokenAccountIdempotentInstruction(payer, usdcAta(owner), owner, USDC_MINT);

/** Transaction with a fresh blockhash, paid by `feePayer`. */
export async function toTx(instruction: TransactionInstruction | TransactionInstruction[], feePayer: PublicKey) {
  const { blockhash, lastValidBlockHeight } = await connection().getLatestBlockhash();
  return new Transaction({ feePayer, blockhash, lastValidBlockHeight }).add(...[instruction].flat());
}

// ---- Account decoding

export const BILL_STATUS = ["Pending", "Confirmed", "Settled", "Refunding"] as const;
export type BillStatus = (typeof BILL_STATUS)[number];

export type BillAccount = {
  address: PublicKey; invoiceHash: string; requester: PublicKey; facility: PublicKey;
  target: bigint; raised: bigint; released: bigint; refunded: bigint; deadline: number; status: BillStatus; createdAt: number;
};
export type FacilityAccount = { address: PublicKey; authority: PublicKey; payout: PublicKey; name: string; registryRef: string; verified: boolean };
export type ContributionAccount = { address: PublicKey; bill: PublicKey; donor: PublicKey; amount: bigint; refunded: boolean };
export type ConfigAccount = { admin: PublicKey; usdcMint: PublicKey };

const key = (d: Uint8Array, o: number) => new PublicKey(d.subarray(o, o + 32));
const view = (d: Uint8Array) => new DataView(d.buffer, d.byteOffset, d.byteLength);

export function decodeBill(address: PublicKey, d: Uint8Array): BillAccount {
  const v = view(d);
  return {
    address, invoiceHash: bytesToHex(d.subarray(8, 40)), requester: key(d, 40), facility: key(d, 72),
    target: v.getBigUint64(104, true), raised: v.getBigUint64(112, true), released: v.getBigUint64(120, true), refunded: v.getBigUint64(128, true),
    deadline: Number(v.getBigInt64(136, true)), status: BILL_STATUS[d[144]!] ?? "Pending", createdAt: Number(v.getBigInt64(145, true)),
  };
}

export function decodeFacility(address: PublicKey, d: Uint8Array): FacilityAccount {
  const v = view(d);
  const dec = new TextDecoder();
  let o = 72;
  const str = () => {
    const n = v.getUint32(o, true);
    const s = dec.decode(d.subarray(o + 4, o + 4 + n));
    o += 4 + n;
    return s;
  };
  const name = str(), registryRef = str();
  return { address, authority: key(d, 8), payout: key(d, 40), name, registryRef, verified: d[o] === 1 };
}

export const decodeContribution = (address: PublicKey, d: Uint8Array): ContributionAccount =>
  ({ address, bill: key(d, 8), donor: key(d, 40), amount: view(d).getBigUint64(72, true), refunded: d[80] === 1 });

async function fetchDecoded<T>(type: string, address: PublicKey, decode: (a: PublicKey, d: Uint8Array) => T): Promise<T | null> {
  const info = await connection().getAccountInfo(address);
  if (!info || !info.owner.equals(pid())) return null;
  const disc = await accountDiscriminator(type);
  return disc.every((b, i) => info.data[i] === b) ? decode(address, info.data) : null;
}

export const fetchBill = (address: PublicKey) => fetchDecoded("Bill", address, decodeBill);
export const fetchFacility = (address: PublicKey) => fetchDecoded("Facility", address, decodeFacility);
export const fetchContribution = (bill: PublicKey, donor: PublicKey) => fetchDecoded("Contribution", contributionPda(bill, donor), decodeContribution);
export const fetchConfig = () => fetchDecoded("Config", configPda(), (_a, d): ConfigAccount => ({ admin: key(d, 8), usdcMint: key(d, 40) }));

/**
 * The API's `facility` field is a Solana address. Accept either the Facility PDA itself or the
 * hospital's authority wallet, and return the on-chain Facility (or null if not registered).
 */
export async function resolveFacility(address: string): Promise<FacilityAccount | null> {
  const k = new PublicKey(address);
  return (await fetchFacility(k)) ?? (await fetchFacility(facilityPda(k)));
}

async function listByOwnerField<T>(type: string, offset: number, owner: PublicKey, decode: (a: PublicKey, d: Uint8Array) => T) {
  const disc = await accountDiscriminator(type);
  const accounts = await connection().getProgramAccounts(pid(), {
    filters: [{ memcmp: { offset: 0, bytes: bs58.encode(disc) } }, { memcmp: { offset, bytes: owner.toBase58() } }],
  });
  return accounts.map((a) => decode(a.pubkey, a.account.data));
}

export const billsByRequester = (requester: PublicKey) => listByOwnerField("Bill", 40, requester, decodeBill);
export const billsByFacility = (facility: PublicKey) => listByOwnerField("Bill", 72, facility, decodeBill);
export const contributionsByDonor = (donor: PublicKey) => listByOwnerField("Contribution", 40, donor, decodeContribution);

export async function fetchBills(addresses: PublicKey[]) {
  if (!addresses.length) return [];
  const infos = await connection().getMultipleAccountsInfo(addresses);
  return infos.map((info, i) => (info && info.owner.equals(pid()) ? decodeBill(addresses[i]!, info.data) : null));
}

/** USDC held in a bill's vault, in base units (0 if the vault doesn't exist). */
export async function vaultBalance(bill: PublicKey) {
  try {
    return BigInt((await connection().getTokenAccountBalance(vaultPda(bill))).value.amount);
  } catch {
    return BigInt(0);
  }
}

/** The wallet's USDC balance in base units, or null if it has no USDC account. */
export async function usdcBalance(owner: PublicKey) {
  try {
    return BigInt((await connection().getTokenAccountBalance(usdcAta(owner))).value.amount);
  } catch {
    return null;
  }
}

export type Activity = { signature: string; time: number | null; kind: string; amount: number | null; failed: boolean };
const KINDS: Record<string, string> = {
  CreateBill: "Fundraiser opened", ConfirmBill: "Confirmed by the hospital", Contribute: "Gift", Release: "Paid to the hospital",
  CancelBill: "Fundraiser cancelled", ClaimRefund: "Refund",
};

/** Recent transactions touching a bill, newest first, with the vault's USDC change. */
export async function billActivity(bill: PublicKey, limit = 20): Promise<Activity[]> {
  const c = connection();
  const sigs = await c.getSignaturesForAddress(bill, { limit });
  if (!sigs.length) return [];
  const vault = vaultPda(bill).toBase58();
  const txs = await c.getParsedTransactions(sigs.map((s) => s.signature), { maxSupportedTransactionVersion: 0 });
  return sigs.map((s, i) => {
    const tx = txs[i];
    const logs = tx?.meta?.logMessages ?? [];
    const name = logs.map((l) => /Program log: Instruction: (\w+)/.exec(l)?.[1]).find((n) => n && KINDS[n]);
    const idx = tx?.transaction.message.accountKeys.findIndex((k) => k.pubkey.toBase58() === vault) ?? -1;
    const bal = (list?: { accountIndex: number; uiTokenAmount: { amount: string } }[] | null) =>
      Number(list?.find((b) => b.accountIndex === idx)?.uiTokenAmount.amount ?? 0);
    const delta = idx >= 0 && tx?.meta ? bal(tx.meta.postTokenBalances) - bal(tx.meta.preTokenBalances) : 0;
    return { signature: s.signature, time: s.blockTime ?? null, kind: name ? KINDS[name]! : "Transaction", amount: delta ? Math.abs(delta) / 10 ** USDC_DECIMALS : null, failed: !!s.err };
  });
}
