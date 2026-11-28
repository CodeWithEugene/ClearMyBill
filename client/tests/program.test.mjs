// Run: npm test (Node 22.18+ strips the types from lib/program.ts).
// Checks the hand-coded account layouts and, once the Anchor build has produced it, the IDL.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { Keypair } from "@solana/web3.js";

process.env.NEXT_PUBLIC_PROGRAM_ID = "EdW819gsRvpXcGXN4wyTZuMqL47uUqxBuEm9cH4NHQq";
const p = await import("../lib/program.ts");
const IDL = new URL("../../server/target/idl/clearmybill.json", import.meta.url);

const le = (n, bytes = 8) => {
  const b = Buffer.alloc(bytes);
  if (bytes === 8) b.writeBigInt64LE(BigInt(n));
  else b.writeUInt32LE(n);
  return b;
};

test("decodeBill reads every field at the right offset", async () => {
  const [hash, requester, facility] = [Buffer.alloc(32, 7), Keypair.generate().publicKey, Keypair.generate().publicKey];
  const data = Buffer.concat([Buffer.from(await p.accountDiscriminator("Bill")), hash, requester.toBuffer(), facility.toBuffer(),
    le(5_000_000), le(3_000_000), le(1_000_000), le(500_000), le(1_800_000_000), Buffer.of(1), le(1_700_000_000), Buffer.of(254, 253)]);
  const b = p.decodeBill(p.billPda(hash), data);
  assert.equal(b.invoiceHash, "07".repeat(32));
  assert.ok(b.requester.equals(requester) && b.facility.equals(facility));
  assert.deepEqual([b.target, b.raised, b.released, b.refunded], [5_000_000n, 3_000_000n, 1_000_000n, 500_000n]);
  assert.equal(b.deadline, 1_800_000_000);
  assert.equal(b.status, "Confirmed");
  assert.equal(b.createdAt, 1_700_000_000);
});

test("decodeFacility reads the two strings and the flag after them", () => {
  const [authority, payout] = [Keypair.generate().publicKey, Keypair.generate().publicKey];
  const str = (s) => Buffer.concat([le(Buffer.byteLength(s), 4), Buffer.from(s)]);
  const data = Buffer.concat([Buffer.alloc(8), authority.toBuffer(), payout.toBuffer(), str("Uhai Community Hospital"), str("KMPDC-DEMO-0042"), Buffer.of(1, 255)]);
  const f = p.decodeFacility(p.facilityPda(authority), data);
  assert.deepEqual([f.name, f.registryRef, f.verified], ["Uhai Community Hospital", "KMPDC-DEMO-0042", true]);
  assert.ok(f.authority.equals(authority) && f.payout.equals(payout));
});

test("create_bill data is discriminator + hash + target + deadline", async () => {
  const requester = Keypair.generate().publicKey;
  const ix = await p.createBillIx({ requester, facility: p.facilityPda(requester), invoiceHash: new Uint8Array(32), target: 1n, deadline: 2n });
  assert.equal(ix.data.length, 8 + 32 + 8 + 8);
  assert.equal(ix.keys.length, 8);
  assert.ok(ix.keys[0].isSigner && ix.keys[0].pubkey.equals(requester));
});

test("matches the Anchor IDL", { skip: !existsSync(IDL) && "IDL not built yet" }, async () => {
  const idl = JSON.parse(readFileSync(IDL, "utf8"));
  for (const ix of idl.instructions) assert.deepEqual([...await p.ixDiscriminator(ix.name)], ix.discriminator, ix.name);
  for (const a of idl.accounts ?? []) assert.deepEqual([...await p.accountDiscriminator(a.name)], a.discriminator, a.name);
  const order = Object.fromEntries(idl.instructions.map((ix) => [ix.name, ix.accounts.map((a) => a.name)]));
  assert.deepEqual(order.create_bill, ["requester", "config", "facility", "bill", "vault", "usdc_mint", "token_program", "system_program"]);
  assert.deepEqual(order.contribute, ["donor", "bill", "vault", "donor_token", "contribution", "token_program", "system_program"]);
  assert.deepEqual(order.release, ["authority", "facility", "bill", "vault", "payout", "token_program"]);
  assert.deepEqual(order.claim_refund, ["donor", "bill", "contribution", "vault", "donor_token", "token_program"]);
});
