import { createPublicKey, randomBytes, verify } from "node:crypto";
import bs58 from "bs58";
import type { Store } from "./ports.js";

const NONCE_TTL_MS = 5 * 60_000;
export const loginMessage = (nonce: string) => `ClearMyBill login ${nonce}`;

export async function issueNonce(store: Store, now: Date) {
  const nonce = randomBytes(16).toString("hex");
  await store.issueNonce(nonce, new Date(+now + NONCE_TTL_MS));
  return nonce;
}

/**
 * Checks `Authorization: Wallet <pubkey>:<signature>:<nonce>`, where the wallet signed
 * "ClearMyBill login <nonce>". Each nonce works once. Returns the wallet address or null.
 */
export async function walletFromHeader(header: string | undefined, store: Store, now: Date): Promise<string | null> {
  const m = /^Wallet ([1-9A-HJ-NP-Za-km-z]{32,44}):([1-9A-HJ-NP-Za-km-z]{64,90}):([0-9a-f]{32})$/.exec(header ?? "");
  if (!m) return null;
  const [, pubkey, signature, nonce] = m as unknown as [string, string, string, string];
  try {
    const raw = bs58.decode(pubkey);
    const sig = bs58.decode(signature);
    if (raw.length !== 32 || sig.length !== 64) return null;
    const key = createPublicKey({ key: { kty: "OKP", crv: "Ed25519", x: Buffer.from(raw).toString("base64url") }, format: "jwk" });
    if (!verify(null, Buffer.from(loginMessage(nonce)), key, sig)) return null;
  } catch {
    return null;
  }
  return (await store.consumeNonce(nonce, now)) ? pubkey : null;
}
