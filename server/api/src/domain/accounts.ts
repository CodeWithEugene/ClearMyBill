import bs58 from "bs58";

/** Decoders for the clearmybill program's Anchor accounts. Layout follows server/programs/clearmybill/src/state.rs. */

export const BILL_DISCRIMINATOR = [70, 76, 251, 175, 212, 227, 212, 179]; // sha256("account:Bill")[0..8]
export const FACILITY_DISCRIMINATOR = [16, 190, 236, 249, 84, 151, 160, 37]; // sha256("account:Facility")[0..8]

const STATUSES = ["pending", "confirmed", "settled", "refunding"] as const;
export type BillStatus = (typeof STATUSES)[number];

/** Amounts are USDC base units (6 decimals); deadline is unix seconds. */
export type ChainBill = {
  pubkey: string;
  invoiceHash: string;
  facility: string;
  target: bigint;
  raised: bigint;
  released: bigint;
  refunded: bigint;
  status: BillStatus;
  deadline: number;
};

export type ChainFacility = { pubkey: string; authority: string; payout: string; name: string; registryRef: string; verified: boolean };

/** A cursor over Borsh bytes that throws on a short read. */
function reader(pubkey: string, data: Uint8Array, discriminator: number[], name: string) {
  if (data.length < 8 || discriminator.some((x, i) => data[i] !== x)) throw new Error(`${pubkey} is not a ${name} account`);
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let at = 8;
  const take = (n: number) => {
    if (at + n > data.length) throw new Error(`${pubkey}: ${name} account is too short`);
    const start = at;
    at += n;
    return start;
  };
  return {
    bytes: (n: number) => data.subarray(take(n), at),
    key: () => bs58.encode(data.subarray(take(32), at)),
    u8: () => view.getUint8(take(1)),
    u64: () => view.getBigUint64(take(8), true),
    i64: () => view.getBigInt64(take(8), true),
    string: () => new TextDecoder().decode(data.subarray(take(view.getUint32(take(4), true)), at)),
  };
}

export function decodeBill(pubkey: string, data: Uint8Array): ChainBill {
  const r = reader(pubkey, data, BILL_DISCRIMINATOR, "Bill");
  const invoiceHash = Buffer.from(r.bytes(32)).toString("hex");
  r.key(); // requester
  const facility = r.key();
  const [target, raised, released, refunded] = [r.u64(), r.u64(), r.u64(), r.u64()];
  const deadline = Number(r.i64());
  const status = STATUSES[r.u8()];
  if (!status) throw new Error(`${pubkey}: unknown bill status`);
  r.i64(); // created_at
  r.u8(); // bump
  r.u8(); // vault_bump
  return { pubkey, invoiceHash, facility, target, raised, released, refunded, status, deadline };
}

export function decodeFacility(pubkey: string, data: Uint8Array): ChainFacility {
  const r = reader(pubkey, data, FACILITY_DISCRIMINATOR, "Facility");
  const authority = r.key();
  const payout = r.key();
  const name = r.string();
  const registryRef = r.string();
  const verified = r.u8() === 1;
  r.u8(); // bump
  return { pubkey, authority, payout, name, registryRef, verified };
}

/** USDC base units to a JSON number (6 decimals). */
export const toUsdc = (units: bigint) => Number(units) / 1e6;

/** Totals across on-chain bills: what escrows hold now, what went to hospitals, what went back to donors. */
export function chainTotals(bills: ChainBill[]) {
  let held = 0n, released = 0n, refunded = 0n;
  for (const b of bills) {
    held += b.raised - b.released - b.refunded;
    released += b.released;
    refunded += b.refunded;
  }
  return {
    billsOnChain: bills.length,
    billsSettled: bills.filter((b) => b.status === "settled").length,
    heldUsdc: toUsdc(held),
    releasedUsdc: toUsdc(released),
    refundedUsdc: toUsdc(refunded),
  };
}
