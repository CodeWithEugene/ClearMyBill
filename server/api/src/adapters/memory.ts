import { randomUUID } from "node:crypto";
import type { Bill, Evidence, Facility, Store, StoredApplication, Upload } from "../ports.js";

/**
 * In-memory Store for tests and local development.
 * shortcut: data is lost on restart and not shared across serverless instances; production uses the Neon store.
 */
export function memoryStore(): Store & { addFacility(f: Facility): void } {
  const facilities: Facility[] = [];
  const nonces = new Map<string, Date>();
  const hits = new Map<string, Date[]>();
  const uploads = new Map<string, Upload>();
  const bills = new Map<string, Bill>();
  const applications: StoredApplication[] = [];
  const reports: { billId: string; reason: string }[] = [];
  const checks = new Map<string, { evidence: Evidence[]; checkedAt: Date }>();

  return {
    addFacility: (f) => void facilities.push(f),
    listFacilities: async () => [...facilities],
    issueNonce: async (n, exp) => void nonces.set(n, exp),
    consumeNonce: async (n, now) => {
      const exp = nonces.get(n);
      nonces.delete(n);
      return !!exp && exp > now;
    },
    hit: async (key, at, since) => {
      const list = (hits.get(key) ?? []).filter((d) => d >= since);
      list.push(at);
      hits.set(key, list);
      return list.length;
    },
    saveUpload: async (u) => void uploads.set(u.id, u),
    getUpload: async (id) => uploads.get(id),
    saveBill: async (b) => {
      for (const existing of bills.values()) if (existing.invoiceHash === b.invoiceHash) return false;
      bills.set(b.id, b);
      return true;
    },
    getBill: async (id) => bills.get(id),
    listBills: async ({ facility, requester, limit }) =>
      [...bills.values()].filter((b) => (!facility || b.facility === facility) && (!requester || b.requester === requester)).sort((a, b) => +b.createdAt - +a.createdAt).slice(0, limit),
    saveApplication: async (a) => void applications.push({ id: randomUUID(), status: "pending", ...a }),
    listApplications: async () => [...applications].sort((a, b) => +b.createdAt - +a.createdAt),
    saveReport: async (r) => void reports.push(r),
    getCheck: async (name) => checks.get(name),
    saveCheck: async (name, evidence, at) => void checks.set(name, { evidence, checkedAt: at }),
  };
}
