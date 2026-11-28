import { neon } from "@neondatabase/serverless";
import type { Bill, Evidence, Facility, Store, StoredApplication } from "../ports.js";

/** Production Store on Neon Postgres (db/schema.sql). Bill images live in a private bytea column. */
export function neonStore(databaseUrl: string): Store {
  const sql = neon(databaseUrl);

  const toFacility = (r: Record<string, string>): Facility => ({ pubkey: r.pubkey!, name: r.name!, registryRef: r.registry_ref!, county: r.county!, payoutWallet: r.payout_wallet! });
  const toBill = (r: Record<string, unknown>): Bill => ({
    id: r.id as string, invoiceHash: r.invoice_hash as string, requester: r.requester as string, facility: r.facility as string,
    invoiceNumber: r.invoice_number as string, invoiceDate: new Date(r.invoice_date as string).toISOString().slice(0, 10),
    totalKes: Number(r.total_kes), targetUsdc: Number(r.target_usdc), kesPerUsdc: Number(r.kes_per_usdc),
    patientNameMasked: r.patient_name_masked as string, story: r.story as Bill["story"], redFlags: r.red_flags as string[],
    uploadId: (r.upload_id as string | null) ?? undefined, createdAt: new Date(r.created_at as string),
  });

  return {
    async addFacility(f) {
      await sql`insert into facilities (pubkey, name, registry_ref, county, payout_wallet)
        values (${f.pubkey}, ${f.name}, ${f.registryRef}, ${f.county}, ${f.payoutWallet})
        on conflict (pubkey) do update set name = excluded.name, registry_ref = excluded.registry_ref, county = excluded.county, payout_wallet = excluded.payout_wallet`;
    },
    async listFacilities() {
      return ((await sql`select * from facilities order by name`) as Record<string, string>[]).map(toFacility);
    },
    async issueNonce(nonce, expiresAt) {
      await sql`insert into auth_nonces (nonce, expires_at) values (${nonce}, ${expiresAt.toISOString()})`;
    },
    async consumeNonce(nonce, now) {
      // Delete-and-return makes each nonce single-use even under concurrent requests.
      const rows = (await sql`delete from auth_nonces where nonce = ${nonce} returning expires_at`) as { expires_at: string }[];
      return rows.length === 1 && new Date(rows[0]!.expires_at) > now;
    },
    async hit(key, at, since) {
      const rows = (await sql`with ins as (insert into rate_hits (key, at) values (${key}, ${at.toISOString()}) returning 1)
        select (select count(*) from rate_hits where key = ${key} and at >= ${since.toISOString()}) + 1 as n`) as { n: string }[];
      return Number(rows[0]?.n ?? 1);
    },
    async saveUpload(u) {
      const hex = Buffer.from(u.bytes).toString("hex");
      await sql`insert into uploads (id, wallet, media_type, bytes, bill, red_flags, created_at)
        values (${u.id}, ${u.wallet}, ${u.mediaType}, decode(${hex}, 'hex'), ${JSON.stringify(u.bill)}::jsonb, ${JSON.stringify(u.redFlags)}::jsonb, ${u.createdAt.toISOString()})`;
    },
    async getUpload(id) {
      // Routes only need the reading and the owner; the image bytes stay in the database.
      const rows = (await sql`select id, wallet, media_type, bill, red_flags, created_at from uploads where id = ${id}`) as Record<string, unknown>[];
      const r = rows[0];
      return r ? { id: r.id as string, wallet: r.wallet as string, mediaType: r.media_type as string, bytes: new Uint8Array(), bill: r.bill as never, redFlags: r.red_flags as string[], createdAt: new Date(r.created_at as string) } : undefined;
    },
    async saveBill(b) {
      const rows = await sql`insert into bills (id, invoice_hash, requester, facility, invoice_number, invoice_date, total_kes, target_usdc, kes_per_usdc,
          patient_name_masked, story, red_flags, upload_id, created_at)
        values (${b.id}, ${b.invoiceHash}, ${b.requester}, ${b.facility}, ${b.invoiceNumber}, ${b.invoiceDate}, ${b.totalKes}, ${b.targetUsdc}, ${b.kesPerUsdc},
          ${b.patientNameMasked}, ${JSON.stringify(b.story)}::jsonb, ${JSON.stringify(b.redFlags)}::jsonb, ${b.uploadId ?? null}, ${b.createdAt.toISOString()})
        on conflict (invoice_hash) do nothing returning id`;
      return (rows as unknown[]).length === 1;
    },
    async getBill(id) {
      const rows = (await sql`select * from bills where id = ${id}`) as Record<string, unknown>[];
      return rows[0] ? toBill(rows[0]) : undefined;
    },
    async listBills({ facility = null, requester = null, limit }) {
      const rows = (await sql`select * from bills
        where (${facility}::text is null or facility = ${facility}) and (${requester}::text is null or requester = ${requester})
        order by created_at desc limit ${limit}`) as Record<string, unknown>[];
      return rows.map(toBill);
    },
    async saveApplication(a) {
      await sql`insert into facility_applications (name, registry_ref, county, contact_email, payout_wallet, created_at)
        values (${a.name}, ${a.registryRef}, ${a.county}, ${a.contactEmail}, ${a.payoutWallet}, ${a.createdAt.toISOString()})`;
    },
    async listApplications() {
      const rows = (await sql`select * from facility_applications order by created_at desc`) as Record<string, string>[];
      return rows.map((r) => ({
        id: r.id!, name: r.name!, registryRef: r.registry_ref!, county: r.county!, contactEmail: r.contact_email!,
        payoutWallet: r.payout_wallet!, status: r.status as StoredApplication["status"], createdAt: new Date(r.created_at!),
      }));
    },
    async saveReport(r) {
      await sql`insert into reports (bill_id, reason) values (${r.billId}, ${r.reason})`;
    },
    async getCheck(name) {
      const rows = (await sql`select evidence, checked_at from facility_checks where name = ${name}`) as { evidence: Evidence[]; checked_at: string }[];
      return rows[0] ? { evidence: rows[0].evidence, checkedAt: new Date(rows[0].checked_at) } : undefined;
    },
    async saveCheck(name, evidence, at) {
      await sql`insert into facility_checks (name, evidence, checked_at) values (${name}, ${JSON.stringify(evidence)}::jsonb, ${at.toISOString()})
        on conflict (name) do update set evidence = excluded.evidence, checked_at = excluded.checked_at`;
    },
  };
}
