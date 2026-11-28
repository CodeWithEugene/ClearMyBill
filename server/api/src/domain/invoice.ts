import { createHash } from "node:crypto";
import bs58 from "bs58";

/** "  uch-2026-018442 " and "UCH-2026-018442" are the same invoice. */
export const normaliseInvoice = (invoiceNumber: string) => invoiceNumber.replace(/\s+/g, "").toUpperCase();

/**
 * The seed for a bill's on-chain account: sha256(facility pubkey bytes ‖ normalised invoice number), hex.
 * One hash per invoice per hospital, so the program rejects a second fundraiser for the same bill.
 */
export function invoiceHash(facility: string, invoiceNumber: string): string {
  let key: Uint8Array;
  try {
    key = bs58.decode(facility);
  } catch {
    throw new Error("facility must be a Solana address");
  }
  if (key.length !== 32) throw new Error("facility must be a Solana address");
  const invoice = normaliseInvoice(invoiceNumber);
  if (!invoice) throw new Error("invoice number is required");
  return createHash("sha256").update(key).update(invoice, "utf8").digest("hex");
}
