"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { api, usdc, type PublicBill } from "@/lib/api";
import {
  PROGRAM_ID, billsByRequester, cancelBillIx, claimRefundIx, contributionsByDonor, fetchBills, fromBase, toTx,
  type BillAccount, type ContributionAccount,
} from "@/lib/program";
import { useSession } from "@/lib/wallet";
import { TxDialog, errorText } from "./TxDialog";
import { WalletChoices } from "./WalletChoices";
import { Loading, NotDeployed, Notice } from "./ui";

type Mine = { api: PublicBill | null; chain: BillAccount | null; key: string };
type Gift = { c: ContributionAccount; bill: BillAccount | null; api: PublicBill | null };

const statusText = (b: BillAccount | null, now: number) => {
  if (!b) return PROGRAM_ID ? "Escrow not open" : "Saved";
  if (b.status === "Pending" && b.deadline < now) return "Deadline passed";
  return { Pending: "Waiting for hospital", Confirmed: "Confirmed", Settled: "Bill cleared", Refunding: "Refunding" }[b.status];
};

export function Dashboard() {
  const s = useSession();
  const address = s.address;
  const [tab, setTab] = useState<"mine" | "gifts">("mine");
  const [mine, setMine] = useState<Mine[] | null>(null);
  const [gifts, setGifts] = useState<Gift[] | null>(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);

  const load = useCallback(async () => {
    if (!address) return;
    setError("");
    setNow(Date.now() / 1000);
    try {
      // shortcut: the API has no "bills by requester" filter, so read the latest 100 and filter here; add ?requester= when bills grow.
      const all = await api.bills({ limit: 100 });
      const byHash = new Map(all.map((b) => [b.invoiceHash, b]));
      const owner = new PublicKey(address);
      const fromApi = all.filter((b) => b.requester === address);
      if (!PROGRAM_ID) {
        setMine(fromApi.map((b) => ({ api: b, chain: null, key: b.id })));
        setGifts([]);
        return;
      }
      const [chainBills, contributions] = await Promise.all([billsByRequester(owner), contributionsByDonor(owner)]);
      const chainByHash = new Map(chainBills.map((b) => [b.invoiceHash, b]));
      const hashes = new Set([...fromApi.map((b) => b.invoiceHash), ...chainBills.map((b) => b.invoiceHash)]);
      setMine([...hashes].map((h) => ({ api: byHash.get(h) ?? null, chain: chainByHash.get(h) ?? null, key: h })));
      const bills = await fetchBills(contributions.map((c) => c.bill));
      setGifts(contributions.map((c, i) => ({ c, bill: bills[i] ?? null, api: bills[i] ? byHash.get(bills[i]!.invoiceHash) ?? null : null })));
    } catch (e) {
      setError(errorText(e));
    }
  }, [address]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- fetching when the wallet changes is the point
  useEffect(() => { load(); }, [load]);

  if (!address) return (
    <div className="card card-line grid max-w-[520px] gap-4">
      <h2 className="text-[22px]">Sign in to see your fundraisers and gifts</h2>
      <WalletChoices />
    </div>
  );

  return (
    <div className="grid gap-6">
      {!s.canSign && <Notice>Signed in with Google. Connect Phantom or Solflare to cancel a fundraiser or claim a refund.</Notice>}
      {!PROGRAM_ID && <NotDeployed what="Escrow balances, cancelling and refunds" />}
      <div role="tablist" aria-label="Dashboard" className="flex gap-2">
        {([["mine", "My fundraisers"], ["gifts", "My contributions"]] as const).map(([id, label]) => (
          <button key={id} id={`tab-${id}`} role="tab" type="button" aria-selected={tab === id} aria-controls={`panel-${id}`}
            className={`btn btn-sm ${tab === id ? "btn-primary" : "btn-ghost"}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      {error && <Notice tone="danger" live>{error}</Notice>}

      <div role="tabpanel" id="panel-mine" aria-labelledby="tab-mine" hidden={tab !== "mine"}>
        {!mine ? <Loading /> : mine.length === 0 ? (
          <p className="text-muted">No fundraisers yet. <Link className="arrow-link" href="/start">Start one</Link></p>
        ) : (
          <ul className="grid gap-4">
            {mine.map(({ api: b, chain, key }) => {
              const target = chain ? fromBase(chain.target) : b?.targetUsdc ?? 0;
              const raised = chain ? fromBase(chain.raised) : 0;
              return (
                <li key={key} className="card grid gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3>{b?.hospital.name ?? "Hospital bill"} <span className="mono text-base font-semibold text-muted">{b?.invoiceNumber}</span></h3>
                    <span className="chip chip-soft">{statusText(chain, now)}</span>
                  </div>
                  <progress className="bar" max={target || 1} value={raised} aria-label={`${usdc(raised)} of ${usdc(target)}`} />
                  <p className="text-sm text-muted">{usdc(raised)} raised of {usdc(target)}</p>
                  <div className="btn-row">
                    {b && <Link className="btn btn-ghost btn-sm" href={`/b/${b.id}`}>Open bill page</Link>}
                    {chain?.status === "Pending" && s.canSign && (
                      <TxDialog small primary={false} label="Cancel" title="Cancel this fundraiser?" onDone={load}
                        build={async () => toTx(await cancelBillIx({ requester: s.publicKey!, bill: chain.address }), s.publicKey!)}
                        description={<>This stops new gifts and lets every donor claim their {usdc(raised)} back. It can&apos;t be undone.</>} />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div role="tabpanel" id="panel-gifts" aria-labelledby="tab-gifts" hidden={tab !== "gifts"}>
        {!gifts ? <Loading /> : gifts.length === 0 ? <p className="text-muted">No gifts yet.</p> : (
          <ul className="grid gap-4">
            {gifts.map(({ c, bill, api: b }) => {
              const due = !!bill && !c.refunded && (bill.status === "Refunding" || (bill.status === "Pending" && bill.deadline < now));
              return (
                <li key={c.address.toBase58()} className="card grid gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3>{usdc(fromBase(c.amount))} to {b?.hospital.name ?? "a hospital bill"}</h3>
                    <span className="chip chip-soft">{c.refunded ? "Refunded" : due ? "Refund due" : statusText(bill, now)}</span>
                  </div>
                  <div className="btn-row">
                    {b && <Link className="btn btn-ghost btn-sm" href={`/b/${b.id}`}>Open bill page</Link>}
                    {due && s.canSign && (
                      <TxDialog small label="Claim refund" title="Claim your refund" onDone={load}
                        build={async () => toTx(await claimRefundIx({ donor: s.publicKey!, bill: bill.address }), s.publicKey!)}
                        description={<>Move your <b>{usdc(fromBase(c.amount))}</b> from this bill&apos;s escrow back to your wallet. The hospital didn&apos;t confirm in time, or the family cancelled.</>} />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
