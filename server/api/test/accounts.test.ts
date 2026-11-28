import bs58 from "bs58";
import { describe, expect, it } from "vitest";
import { decodeBill, decodeFacility } from "../src/domain/accounts.js";
import { FACILITY } from "./helpers.js";

/** Bytes laid out by hand from state.rs: 8-byte discriminator, then Borsh fields in order, little-endian. */
function billBytes() {
  const b = new Uint8Array(155);
  const v = new DataView(b.buffer);
  b.set([70, 76, 251, 175, 212, 227, 212, 179], 0); // sha256("account:Bill")[0..8]
  b.fill(0xab, 8, 40); // invoice_hash
  b.fill(0x07, 40, 72); // requester
  b.set(bs58.decode(FACILITY), 72);
  v.setBigUint64(104, 2_964_730_000n, true); // target: 2,964.73 USDC
  v.setBigUint64(112, 1_500_000_000n, true); // raised
  v.setBigUint64(120, 1_000_000_000n, true); // released
  v.setBigUint64(128, 250_000_000n, true); // refunded
  v.setBigInt64(136, 1_767_225_600n, true); // deadline 2026-01-01T00:00:00Z
  b[144] = 2; // status Settled
  v.setBigInt64(145, 1_764_000_000n, true); // created_at
  b[153] = 254; // bump
  b[154] = 253; // vault_bump
  return b;
}

describe("decodeBill", () => {
  it("reads every field of a Bill account", () => {
    expect(decodeBill("BiLLPubkey1111111111111111111111111111111111", billBytes())).toEqual({
      pubkey: "BiLLPubkey1111111111111111111111111111111111",
      invoiceHash: "ab".repeat(32),
      facility: FACILITY,
      target: 2_964_730_000n,
      raised: 1_500_000_000n,
      released: 1_000_000_000n,
      refunded: 250_000_000n,
      status: "settled",
      deadline: 1_767_225_600,
    });
  });

  it("rejects bytes that aren't a Bill account", () => {
    const wrong = billBytes();
    wrong[0] = 0;
    expect(() => decodeBill("x", wrong)).toThrow();
    expect(() => decodeBill("x", billBytes().slice(0, 100))).toThrow();
  });
});

describe("decodeFacility", () => {
  it("reads a Facility account with its Borsh strings", () => {
    const name = new TextEncoder().encode("Uhai Community Hospital"); // 23 bytes
    const ref = new TextEncoder().encode("KMPDC-DEMO-0042"); // 15 bytes
    const b = new Uint8Array(8 + 32 + 32 + 4 + 23 + 4 + 15 + 1 + 1);
    const v = new DataView(b.buffer);
    b.set([16, 190, 236, 249, 84, 151, 160, 37], 0); // sha256("account:Facility")[0..8]
    b.set(bs58.decode(FACILITY), 8); // authority
    b.set(bs58.decode(FACILITY), 40); // payout
    v.setUint32(72, 23, true);
    b.set(name, 76);
    v.setUint32(99, 15, true);
    b.set(ref, 103);
    b[118] = 1; // verified
    b[119] = 255; // bump
    expect(decodeFacility("FacPda", b)).toEqual({
      pubkey: "FacPda", authority: FACILITY, payout: FACILITY, name: "Uhai Community Hospital", registryRef: "KMPDC-DEMO-0042", verified: true,
    });
  });
});
