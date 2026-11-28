"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { api, type Facility } from "@/lib/api";
import { Notice, short } from "./app/ui";

/** Shape of GET /api/v1/stats (server/api/src/create-app.ts). Chain fields are null when Solana can't be read. */
type Stats = {
  billsCreated: number; hospitals: number; billsOnChain: number | null; billsSettled: number | null;
  heldUsdc: number | null; releasedUsdc: number | null; refundedUsdc: number | null; chainError: boolean;
};

const REFRESH_MS = 15_000;
const exact = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
// Compact from 1,000 up so the figure fits a two-column grid on a phone; the exact amount is in the title.
const usdc = (n: number | null) =>
  n === null ? "—" : (
    <data value={n} title={`${exact(n)} USDC`}>
      {n >= 1000 ? n.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 }) : exact(n)}
      <small className="ml-1 text-base font-semibold text-muted">USDC</small>
    </data>
  );

/** Live totals from the Solana program (via the API), refreshed every 15 seconds, plus the verified hospitals. */
export function TransparencyLive() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [statsFailed, setStatsFailed] = useState(false);
  const [facilities, setFacilities] = useState<Facility[] | null>(null);
  const [facilitiesFailed, setFacilitiesFailed] = useState(false);

  useEffect(() => {
    let stop = false;
    const load = async () => {
      try {
        const res = await fetch("/api/v1/stats", { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const s = (await res.json()) as Stats;
        if (!stop) { setStats(s); setStatsFailed(false); }
      } catch {
        if (!stop) setStatsFailed(true); // keep the last good totals on screen
      }
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    api.facilities().then((f) => !stop && setFacilities(f), () => !stop && setFacilitiesFailed(true));
    return () => { stop = true; clearInterval(timer); };
  }, []);

  const loading = !stats && !statsFailed;
  const chainDown = statsFailed || Boolean(stats?.chainError);
  const cells: [string, ReactNode][] = [
    ["Held in escrow", usdc(stats?.heldUsdc ?? null)],
    ["Released to hospitals", usdc(stats?.releasedUsdc ?? null)],
    ["Refunded to donors", usdc(stats?.refundedUsdc ?? null)],
    ["Bills cleared", stats?.billsSettled == null ? "—" : String(stats.billsSettled)],
  ];

  return (
    <>
      <div className="min-w-0">
        {/* Not a live region: re-announcing totals every 15 seconds would drown out a screen reader. */}
        <ul className="stats" aria-label="Totals from the Solana program" aria-busy={loading}>
          {cells.map(([label, value]) => (
            <li key={label} className="min-w-0"><b className="num">{loading ? "…" : value}</b><span>{label}</span></li>
          ))}
        </ul>
        <div className="mx-auto mt-4 grid max-w-[60ch] gap-3 text-center text-sm text-muted">
          {loading && <p>Reading the program’s accounts on Solana devnet…</p>}
          {chainDown && (
            <Notice tone="warn" live>
              {!stats ? "Couldn’t load the totals just now." : stats.chainError ? "Couldn’t read Solana devnet just now." : "Couldn’t refresh just now; showing the last totals."} Trying again every 15 seconds.
            </Notice>
          )}
          {stats && !stats.chainError && stats.billsOnChain === 0 && <p>No bills are on chain yet. Totals appear here as soon as the first escrow opens.</p>}
          {stats && !chainDown && stats.billsOnChain !== null && stats.billsOnChain > 0 && (
            <p>{stats.billsOnChain} {stats.billsOnChain === 1 ? "bill" : "bills"} on chain. Totals refresh every 15 seconds from Solana devnet.</p>
          )}
          <p>Raw data: <Link href="/developers#api" className="arrow-link">public API</Link>.</p>
        </div>
      </div>

      <div className="min-w-0">
        <h2 className="text-center text-[clamp(24px,2.4vw,32px)]">Verified hospitals</h2>
        <p className="mx-auto mt-3 max-w-[60ch] text-center text-muted">Funds can only ever be released to these payout wallets. Hospitals marked “demo” are fictional, for testing on devnet.</p>
        {facilitiesFailed ? (
          <div className="mt-6"><Notice tone="warn" live>Couldn’t load the hospital list. Refresh the page to try again.</Notice></div>
        ) : (
          <div className="table-wrap mt-6">
            <table aria-busy={!facilities}>
              <caption className="visually-hidden">Verified hospitals and their payout wallets</caption>
              <thead><tr><th scope="col">Hospital</th><th scope="col">County</th><th scope="col">Registration</th><th scope="col">Payout wallet</th></tr></thead>
              <tbody>
                {!facilities && <tr><td colSpan={4} className="text-muted">Loading hospitals…</td></tr>}
                {facilities?.length === 0 && <tr><td colSpan={4} className="text-muted">No verified hospitals yet.</td></tr>}
                {facilities?.map((f) => (
                  <tr key={f.pubkey}>
                    <td className="font-semibold">{f.name}</td><td>{f.county}</td><td className="mono text-sm">{f.registryRef}</td>
                    <td className="mono text-sm"><span title={f.payoutWallet}>{short(f.payoutWallet)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
