"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, ksh, usdc, type Facility, type PublicBill } from "@/lib/api";
import {
  PROGRAM_ID, billsByFacility, confirmBillIx, explorerAddress, facilityPda, fetchFacility, fromBase, releaseIx, toTx,
  type BillAccount, type FacilityAccount,
} from "@/lib/program";
import { useSession } from "@/lib/wallet";
import { TxDialog, errorText } from "./TxDialog";
import { Loading, NotDeployed, Notice, short } from "./ui";

type Row = { chain: BillAccount; api: PublicBill | null };

export function HospitalConsole() {
  const s = useSession();
  const wallet = s.publicKey!;
  const [facility, setFacility] = useState<FacilityAccount | null | undefined>(undefined);
  const [listed, setListed] = useState<Facility | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [apiOnly, setApiOnly] = useState<PublicBill[]>([]);
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);

  const load = useCallback(async () => {
    setError("");
    setNow(Date.now() / 1000);
    try {
      const me = wallet.toBase58();
      const f = (await api.facilities()).find((x) => x.pubkey === me || x.payoutWallet === me) ?? null;
      setListed(f);
      if (!PROGRAM_ID) {
        setFacility(null);
        setApiOnly(f ? await api.bills({ facility: f.pubkey }) : []);
        return;
      }
      const pda = facilityPda(wallet);
      const onchain = await fetchFacility(pda);
      setFacility(onchain);
      if (!onchain) return;
      // The API keys bills by the facility address it was given: the PDA or the authority wallet.
      const [bills, a, b] = await Promise.all([billsByFacility(pda), api.bills({ facility: pda.toBase58() }), api.bills({ facility: me })]);
      const byHash = new Map([...a, ...b].map((x) => [x.invoiceHash, x]));
      setRows(bills.sort((x, y) => y.createdAt - x.createdAt).map((chain) => ({ chain, api: byHash.get(chain.invoiceHash) ?? null })));
    } catch (e) {
      setError(errorText(e));
    }
  }, [wallet]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- fetching when the wallet changes is the point
  useEffect(() => { load(); }, [load]);

  if (error) return <Notice tone="danger" live>{error}</Notice>;
  if (facility === undefined) return <Loading />;

  if (!PROGRAM_ID) return (
    <div className="grid gap-6">
      <NotDeployed what="Confirming bills and releasing funds" />
      {listed ? <BillTable title={`Bills naming ${listed.name}`} bills={apiOnly} /> : <NotRegistered />}
    </div>
  );
  if (!facility) return <NotRegistered />;

  const toConfirm = rows.filter((r) => r.chain.status === "Pending" && r.chain.deadline > now);
  const held = (b: BillAccount) => b.raised - b.released - b.refunded;
  const active = rows.filter((r) => r.chain.status === "Confirmed" && held(r.chain) > BigInt(0));
  const history = rows.filter((r) => r.chain.released > BigInt(0));

  return (
    <div className="grid gap-10">
      <Notice tone={facility.verified ? "success" : "warn"}>
        <b>{facility.name}</b> · {facility.registryRef} · payout <span className="mono">{short(facility.payout.toBase58())}</span>
        {!facility.verified && " · switched off: you can't receive new bills or releases."}
      </Notice>

      <Section title="To confirm" empty="No bills waiting for you.">
        {toConfirm.map(({ chain, api: b }) => (
          <Card key={chain.invoiceHash} b={b} chain={chain}>
            {b && b.redFlags.length > 0 && <Notice tone="warn"><b>Flags the family acknowledged</b><ul className="mt-1 list-disc pl-5">{b.redFlags.map((f) => <li key={f}>{f}</li>)}</ul></Notice>}
            <TxDialog small label="Confirm this bill" title="Confirm this bill" onDone={load}
              build={async () => toTx(await confirmBillIx({ authority: wallet, bill: chain.address }), wallet)}
              description={<>Confirm that invoice <b className="mono">{b?.invoiceNumber ?? short(chain.invoiceHash)}</b> for <b>{usdc(fromBase(chain.target))}</b>{b && <> ({ksh(b.totalKes)})</>} is a real, unpaid bill at {facility.name}. After this, donors can&apos;t get refunds: everything raised is yours to release.</>} />
          </Card>
        ))}
      </Section>

      <Section title="Active" empty="No confirmed bills holding funds.">
        {active.map(({ chain, api: b }) => (
          <Card key={chain.invoiceHash} b={b} chain={chain}>
            <TxDialog small label={`Release ${usdc(fromBase(held(chain)))}`} title="Release funds" onDone={load}
              build={async () => toTx(await releaseIx({ authority: wallet, bill: chain.address, payout: facility.payout }), wallet)}
              description={<>Move <b>{usdc(fromBase(held(chain)))}</b> from this bill&apos;s escrow to {facility.name}&apos;s registered payout account <span className="mono">{short(facility.payout.toBase58())}</span>.</>} />
          </Card>
        ))}
      </Section>

      <Section title="History" empty="No releases yet.">
        {history.map(({ chain, api: b }) => (
          <Card key={chain.invoiceHash} b={b} chain={chain}>
            <p className="text-sm">Released {usdc(fromBase(chain.released))} · {chain.status === "Settled" ? "Bill cleared" : "Still raising"} ·{" "}
              <a className="arrow-link" href={explorerAddress(chain.address.toBase58())} target="_blank" rel="noreferrer">Explorer ↗</a></p>
          </Card>
        ))}
      </Section>
    </div>
  );
}

const NotRegistered = () => (
  <div className="card card-line grid max-w-[560px] gap-3">
    <h2 className="text-[22px]">This wallet isn&apos;t a registered hospital</h2>
    <p className="text-muted">Hospitals join the ClearMyBill registry before they can confirm bills and receive funds.</p>
    <Link className="btn btn-primary w-fit" href="/hospital/apply">Apply to join</Link>
  </div>
);

function Section({ title, empty, children }: { title: string; empty: string; children: React.ReactNode[] }) {
  return (
    <section className="grid gap-4" aria-labelledby={`h-${title}`}>
      <h2 id={`h-${title}`} className="text-[28px]">{title} <span className="text-muted">({children.length})</span></h2>
      {children.length ? <ul className="grid gap-4">{children}</ul> : <p className="text-muted">{empty}</p>}
    </section>
  );
}

function Card({ b, chain, children }: { b: PublicBill | null; chain: BillAccount; children: React.ReactNode }) {
  return (
    <li className="card grid gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="mono">{b?.invoiceNumber ?? short(chain.invoiceHash)}</h3>
        <span className="text-muted">{b?.invoiceDate}</span>
      </div>
      <p>{usdc(fromBase(chain.raised))} raised of {usdc(fromBase(chain.target))}{b && <> · {ksh(b.totalKes)} · patient {b.patientNameMasked}</>}</p>
      {children}
    </li>
  );
}

function BillTable({ title, bills }: { title: string; bills: PublicBill[] }) {
  return (
    <section className="grid gap-3">
      <h2 className="text-[28px]">{title}</h2>
      {bills.length === 0 ? <p className="text-muted">None yet.</p> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Invoice</th><th>Date</th><th className="num">Amount</th></tr></thead>
          <tbody>{bills.map((b) => <tr key={b.id}><td className="mono">{b.invoiceNumber}</td><td>{b.invoiceDate}</td><td className="num">{ksh(b.totalKes)}</td></tr>)}</tbody>
        </table></div>
      )}
    </section>
  );
}
