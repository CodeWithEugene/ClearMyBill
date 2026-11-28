import bs58 from "bs58";
import { BILL_DISCRIMINATOR, decodeBill, decodeFacility, FACILITY_DISCRIMINATOR } from "../domain/accounts.js";
import type { ChainReader } from "../ports.js";

/** Reads program accounts over plain Solana JSON-RPC: getProgramAccounts filtered by Anchor discriminator. */
export function rpcChainReader(rpcUrl: string, programId: string): ChainReader {
  async function accounts(discriminator: number[]): Promise<{ pubkey: string; data: Uint8Array }[]> {
    const res = await fetch(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        jsonrpc: "2.0", id: 1, method: "getProgramAccounts",
        params: [programId, { encoding: "base64", commitment: "confirmed", filters: [{ memcmp: { offset: 0, bytes: bs58.encode(Uint8Array.from(discriminator)) } }] }],
      }),
    });
    if (!res.ok) throw new Error(`Solana RPC ${res.status}`);
    const body = (await res.json()) as { result?: { pubkey: string; account: { data: [string, string] } }[]; error?: { message: string } };
    if (!body.result) throw new Error(`Solana RPC: ${body.error?.message ?? "no result"}`);
    return body.result.map((a) => ({ pubkey: a.pubkey, data: Buffer.from(a.account.data[0], "base64") }));
  }
  return {
    bills: async () => (await accounts(BILL_DISCRIMINATOR)).map((a) => decodeBill(a.pubkey, a.data)),
    facilities: async () => (await accounts(FACILITY_DISCRIMINATOR)).map((a) => decodeFacility(a.pubkey, a.data)),
  };
}
