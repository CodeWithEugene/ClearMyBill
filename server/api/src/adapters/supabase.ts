import { createClient } from "@supabase/supabase-js";
import type { Bill, Facility, Store } from "../ports.js";

/** Production Store: Postgres tables from supabase/migrations, bill images in the private `bills` bucket. */
export function supabaseStore(url: string, serviceKey: string): Store {
  const db = createClient(url, serviceKey, { auth: { persistSession: false } });
  const must = <T>(r: { data: T; error: { message: string } | null }) => {
    if (r.error) throw new Error(r.error.message);
    return r.data;
  };

  const toFacility = (r: Record<string, string>): Facility => ({ pubkey: r.pubkey!, name: r.name!, registryRef: r.registry_ref!, county: r.county!, payoutWallet: r.payout_wallet! });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const toBill = (r: any): Bill => ({
    id: r.id, invoiceHash: r.invoice_hash, requester: r.requester, facility: r.facility, invoiceNumber: r.invoice_number,
    invoiceDate: r.invoice_date, totalKes: Number(r.total_kes), targetUsdc: Number(r.target_usdc), kesPerUsdc: Number(r.kes_per_usdc),
    patientNameMasked: r.patient_name_masked, story: r.story, redFlags: r.red_flags, uploadId: r.upload_id, createdAt: new Date(r.created_at),
  });

  return {
    async addFacility(f) {
      must(await db.from("facilities").upsert({ pubkey: f.pubkey, name: f.name, registry_ref: f.registryRef, county: f.county, payout_wallet: f.payoutWallet }));
    },
    async listFacilities() {
      return (must(await db.from("facilities").select("*").order("name")) ?? []).map(toFacility);
    },
    async issueNonce(nonce, expiresAt) {
      must(await db.from("auth_nonces").insert({ nonce, expires_at: expiresAt.toISOString() }));
    },
    async consumeNonce(nonce, now) {
      // Delete-and-return makes each nonce single-use even under concurrent requests.
      const rows = must(await db.from("auth_nonces").delete().eq("nonce", nonce).select("expires_at")) ?? [];
      return rows.length === 1 && new Date(rows[0]!.expires_at) > now;
    },
    async hit(key, at, since) {
      must(await db.from("rate_hits").insert({ key, at: at.toISOString() }));
      const { count, error } = await db.from("rate_hits").select("*", { count: "exact", head: true }).eq("key", key).gte("at", since.toISOString());
      if (error) throw new Error(error.message);
      return count ?? 0;
    },
    async saveUpload(u) {
      const path = `${u.wallet}/${u.id}`;
      const up = await db.storage.from("bills").upload(path, u.bytes, { contentType: u.mediaType, upsert: false });
      if (up.error) throw new Error(up.error.message);
      must(await db.from("uploads").insert({ id: u.id, wallet: u.wallet, media_type: u.mediaType, storage_path: path, bill: u.bill, red_flags: u.redFlags, created_at: u.createdAt.toISOString() }));
    },
    async getUpload(id) {
      const r = must(await db.from("uploads").select("*").eq("id", id).maybeSingle());
      // Bytes stay in storage; routes only need the reading and the owner.
      return r ? { id: r.id, wallet: r.wallet, mediaType: r.media_type, bytes: new Uint8Array(), bill: r.bill, redFlags: r.red_flags, createdAt: new Date(r.created_at) } : undefined;
    },
    async saveBill(b) {
      const { error } = await db.from("bills").insert({
        id: b.id, invoice_hash: b.invoiceHash, requester: b.requester, facility: b.facility, invoice_number: b.invoiceNumber,
        invoice_date: b.invoiceDate, total_kes: b.totalKes, target_usdc: b.targetUsdc, kes_per_usdc: b.kesPerUsdc,
        patient_name_masked: b.patientNameMasked, story: b.story, red_flags: b.redFlags, upload_id: b.uploadId, created_at: b.createdAt.toISOString(),
      });
      if (error?.code === "23505") return false; // unique violation on invoice_hash
      if (error) throw new Error(error.message);
      return true;
    },
    async getBill(id) {
      const r = must(await db.from("bills").select("*").eq("id", id).maybeSingle());
      return r ? toBill(r) : undefined;
    },
    async listBills({ facility, limit }) {
      let q = db.from("bills").select("*").order("created_at", { ascending: false }).limit(limit);
      if (facility) q = q.eq("facility", facility);
      return (must(await q) ?? []).map(toBill);
    },
    async saveApplication(a) {
      must(await db.from("facility_applications").insert({ name: a.name, registry_ref: a.registryRef, county: a.county, contact_email: a.contactEmail, payout_wallet: a.payoutWallet }));
    },
    async saveReport(r) {
      must(await db.from("reports").insert({ bill_id: r.billId, reason: r.reason }));
    },
  };
}
