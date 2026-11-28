import { z } from "zod";

/** What the bill reader extracts from a photo of a hospital bill. */
export const BillReading = z.object({
  facilityName: z.string(),
  invoiceNumber: z.string(),
  invoiceDate: z.string(), // YYYY-MM-DD, or "" if unreadable
  patientName: z.string(),
  currency: z.string(),
  total: z.number().nonnegative(),
  lineItems: z.array(z.object({ description: z.string(), amount: z.number() })),
});
export type BillReading = z.infer<typeof BillReading>;

const DAY = 86_400_000;
const MAX_AGE_DAYS = 90;
const kes = (n: number) => `KSh ${Math.round(n).toLocaleString("en-US")}`;
const simple = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

/** "Joseph Kamau" → "J*** K***". The full name is never stored or shown. */
export const maskName = (name: string) =>
  name.trim().split(/\s+/).filter(Boolean).map((w) => `${w[0]!.toUpperCase()}***`).join(" ");

/**
 * Consistency checks on a bill reading. Red flags are warnings for the family and the hospital;
 * the hospital's own confirmation is the real check.
 */
export function checkBill(reading: BillReading, opts: { today: Date; registryName?: string }) {
  const redFlags: string[] = [];

  if (reading.lineItems.length > 0) {
    const sum = reading.lineItems.reduce((a, i) => a + i.amount, 0);
    if (Math.abs(sum - reading.total) >= 1) redFlags.push(`Line items add up to ${kes(sum)}, not the ${kes(reading.total)} total`);
  }

  if (!reading.invoiceNumber.trim()) redFlags.push("No invoice number");
  if (!reading.facilityName.trim()) redFlags.push("No hospital name");
  if (!reading.invoiceDate.trim()) {
    redFlags.push("No invoice date");
  } else {
    const date = Date.parse(`${reading.invoiceDate}T00:00:00Z`);
    const startOfToday = Date.UTC(opts.today.getUTCFullYear(), opts.today.getUTCMonth(), opts.today.getUTCDate());
    if (Number.isNaN(date)) redFlags.push("The invoice date can't be read");
    else if (date > startOfToday) redFlags.push("The invoice is dated in the future");
    else if ((startOfToday - date) / DAY > MAX_AGE_DAYS) redFlags.push(`The invoice is more than ${MAX_AGE_DAYS} days old`);
  }

  if (opts.registryName && reading.facilityName.trim()) {
    const a = simple(reading.facilityName), b = simple(opts.registryName);
    if (!a.includes(b) && !b.includes(a)) redFlags.push(`The bill names ${reading.facilityName.trim()}, not ${opts.registryName}`);
  }

  return { bill: { ...reading, patientName: maskName(reading.patientName) }, redFlags };
}
