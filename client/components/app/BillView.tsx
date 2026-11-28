"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useId, useRef, useState } from "react";
import { ApiError, api, kesRate, ksh, usdc, type PublicBill } from "@/lib/api";
import {
  DEFAULT_DEADLINE_DAYS, PROGRAM_ID, billActivity, billPda, contributeIx, createBillIx, explorerAddress, explorerTx, fetchBill, fromBase,
  hexToBytes, resolveFacility, toBase, toTx, usdcBalance, type Activity, type BillAccount, type FacilityAccount,
} from "@/lib/program";
import { useSession } from "@/lib/wallet";
import { Sheet, TxDialog, errorText } from "./TxDialog";
import { AppMain, Loading, NotDeployed, Notice } from "./ui";
import { CopyLink } from "./StartFlow";

type Chain = { bill: BillAccount | null; facility: FacilityAccount | null; activity: Activity[] } | null;

export function BillView({ params }: { params: Promise<{ billId: string }> }) {
  const { billId } = use(params);
  const s = useSession();
  const [bill, setBill] = useState<PublicBill | null | "missing">(null);
  const [chain, setChain] = useState<Chain>(null);
  const [chainError, setChainError] = useState("");
  const [lang, setLang] = useState<"en" | "sw">("en");
  const [amount, setAmount] = useState(10);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now() / 1000);
    const t = setInterval(tick, 30_000);
    queueMicrotask(tick);
    return () => clearInterval(t);
  }, []);

  const load = useCallback(async () => {
    let b: PublicBill;
    try {
      b = await api.bill(billId);
      setBill(b);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) setBill("missing");
      else setChainError(errorText(e));
      return;
    }
    if (!PROGRAM_ID) return;
    try {
      const address = billPda(hexToBytes(b.invoiceHash));
      const [onchain, facility, activity] = await Promise.all([fetchBill(address), resolveFacility(b.hospital.pubkey), billActivity(address)]);
      setChain({ bill: onchain, facility, activity });
    } catch (e) {
      setChainError(`Couldn't read Solana: ${errorText(e)}`);
    }
  }, [billId]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- fetching on mount is the point
  useEffect(() => { load(); }, [load]);

  if (bill === "missing") return (
    <AppMain narrow>
      <p className="eyebrow">Not found</p>
      <h1 className="text-[clamp(32px,4vw,48px)]">No fundraiser with this link.</h1>
      <p className="lead mt-4">Check the link you were sent. <Link className="arrow-link" href="/">Go home</Link></p>
    </AppMain>
  );
  if (!bill) return <AppMain narrow>{chainError ? <Notice tone="danger" live>{chainError}</Notice> : <Loading label="Loading the bill…" />}</AppMain>;

  const rate = kesRate(bill);
  const onchain = chain?.bill ?? null;
  const target = onchain ? fromBase(onchain.target) : bill.targetUsdc;
  const raised = onchain ? fromBase(onchain.raised) : 0;
  const released = onchain ? fromBase(onchain.released) : 0;
  const remaining = Math.max(0, Math.round((target - raised) * 100) / 100);
  const expired = onchain?.status === "Pending" && now > 0 && onchain.deadline < now;
  const hospital = chain?.facility?.name ?? bill.hospital.name ?? "the hospital";
  const canGive = !!onchain && (onchain.status === "Confirmed" || (onchain.status === "Pending" && !expired)) && remaining > 0;
  const isRequester = s.publicKey?.toBase58() === bill.requester;

  const status = !PROGRAM_ID ? null : !chain ? "Reading Solana…"
    : !onchain ? "Escrow not open yet"
    : onchain.status === "Settled" ? "Bill cleared"
    : onchain.status === "Refunding" ? "Refunding donors"
    : onchain.status === "Confirmed" ? "Confirmed by the hospital"
    : expired ? "Deadline passed: refunds open" : "Waiting for hospital confirmation";

  return (
    <AppMain>
      <div className="grid gap-10 lg:grid-cols-[1fr_400px]">
        <article className="grid content-start gap-6">
          <div className="flex flex-wrap gap-2">
            {chain?.facility?.verified && <span className="chip chip-lime">✓ Verified hospital</span>}
            {status && <span className={`chip ${onchain?.status === "Confirmed" || onchain?.status === "Settled" ? "chip-indigo" : "chip-soft"}`}>{status}</span>}
          </div>
          <h1 className="text-[clamp(32px,4.4vw,56px)]">Help clear a bill at <span className="hl">{hospital}</span></h1>
          <p className="text-muted">
            Invoice <span className="mono">{bill.invoiceNumber}</span> · {bill.invoiceDate} · patient {bill.patientNameMasked}
            {bill.hospital.county && <> · {bill.hospital.county}</>}
          </p>
          <section aria-labelledby="story-h" className="grid gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 id="story-h" className="text-[24px]">{lang === "en" ? "Our story" : "Hadithi yetu"}</h2>
              <div className="flex gap-1" role="group" aria-label="Language">
                {(["en", "sw"] as const).map((l) => (
                  <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}
                    className={`chip ${lang === l ? "chip-indigo" : "chip-soft"}`}>{l === "en" ? "English" : "Kiswahili"}</button>
                ))}
              </div>
            </div>
            <p lang={lang} className="whitespace-pre-line text-[18px] leading-relaxed">{bill.story[lang] || bill.story.en}</p>
          </section>
          {bill.redFlags.length > 0 && (
            <Notice><b>Checks the family acknowledged</b><ul className="mt-2 list-disc pl-5 text-muted">{bill.redFlags.map((f) => <li key={f}>{f}</li>)}</ul>
              <p className="mt-2 text-sm text-muted">The hospital&apos;s confirmation is the real check.</p></Notice>
          )}
          {onchain && <Feed activity={chain!.activity} />}
          <section aria-labelledby="ask-bill" className="card grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <h2 id="ask-bill" className="text-[20px]">Questions before you give?</h2>
              <p className="mt-1 text-muted">Our AI assistant answers from this bill&apos;s public details and its escrow on Solana. It never asks for keys or personal data.</p>
            </div>
            <button type="button" className="btn btn-primary" onClick={() =>
              window.dispatchEvent(new CustomEvent("cmb-chat-open", { detail: { question: "What should I know about this bill before I give?" } }))}>
              Ask about this bill
            </button>
          </section>
          <ReportLink billId={bill.id} />
        </article>

        <aside className="card grid content-start gap-5 lg:sticky lg:top-[calc(var(--header-h)+24px)]">
          <div>
            <p className="text-[clamp(28px,3vw,40px)] font-extrabold leading-none tracking-tight">{usdc(raised)}</p>
            <p className="mt-1 text-muted">raised of {usdc(target)} · about {ksh(target * rate)}</p>
          </div>
          <progress className="bar" max={target || 1} value={raised} aria-label={`${usdc(raised)} raised of ${usdc(target)}`} />
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-muted">Paid to hospital</dt><dd className="font-bold">{usdc(released)}</dd></div>
            <div><dt className="text-muted">Still owed</dt><dd className="font-bold">{usdc(remaining)}</dd></div>
            {onchain?.status === "Pending" && !expired && now > 0 && <div className="col-span-2"><dt className="text-muted">Hospital must confirm within</dt><dd className="font-bold">{countdown(onchain.deadline - now)}</dd></div>}
          </dl>

          {!PROGRAM_ID ? <NotDeployed what="Giving and the escrow" /> : chainError ? <Notice tone="danger">{chainError}</Notice> : !chain ? null : !onchain ? (
            isRequester ? <FinishPublishing bill={bill} facility={chain.facility} onDone={load} /> : <Notice>The family hasn&apos;t opened the escrow yet. Check back soon.</Notice>
          ) : canGive ? (
            <TxDialog label="Give" title="Give to this bill" onDone={load}
              build={async () => {
                if (!(amount > 0 && amount <= remaining)) throw new Error(`Enter an amount between 0.01 and ${remaining} USDC.`);
                const bal = await usdcBalance(s.publicKey!);
                if (bal === null || bal < toBase(amount)) throw new Error("This wallet doesn't have enough devnet USDC. Get some free at faucet.circle.com.");
                return toTx(await contributeIx({ donor: s.publicKey!, bill: onchain.address, amount: toBase(amount) }), s.publicKey!);
              }}
              description={<>Send <b>{usdc(amount || 0)}</b> (about {ksh((amount || 0) * rate)}) from your wallet into this bill&apos;s escrow. It can only be paid to <b>{hospital}</b>&apos;s registered account, or refunded to you if the hospital doesn&apos;t confirm in time.</>}>
              <div>
                <label className="label" htmlFor="amt">Amount (USDC)</label>
                <input id="amt" className="input" type="number" inputMode="decimal" min={0.01} step={0.01} max={remaining} value={amount || ""}
                  onChange={(e) => setAmount(Number(e.target.value))} />
                <div className="mt-2 flex flex-wrap gap-2">
                  {[5, 10, 20, 50].filter((n) => n <= remaining).map((n) => (
                    <button key={n} type="button" className="chip chip-soft" onClick={() => setAmount(n)}>{n} USDC</button>
                  ))}
                  <button type="button" className="chip chip-soft" onClick={() => setAmount(remaining)}>All that&apos;s owed</button>
                </div>
              </div>
            </TxDialog>
          ) : <Notice>{onchain.status === "Settled" ? "This bill is fully paid. Thank you." : "This fundraiser isn't taking gifts."}</Notice>}

          <div className="btn-row">
            <a className="btn btn-lime btn-sm" target="_blank" rel="noreferrer"
              href={`https://wa.me/?text=${encodeURIComponent(`Help clear a hospital bill at ${hospital}. Every shilling goes straight to the hospital. ${typeof window === "undefined" ? "" : window.location.href}`)}`}>Share on WhatsApp</a>
            <CopyLink url={typeof window === "undefined" ? "" : window.location.href} />
          </div>
          {onchain && <a className="arrow-link text-sm" href={explorerAddress(onchain.address.toBase58())} target="_blank" rel="noreferrer">Escrow on Solana Explorer ↗</a>}
        </aside>
      </div>
    </AppMain>
  );
}

function countdown(sec: number) {
  const d = Math.floor(sec / 86_400), h = Math.floor((sec % 86_400) / 3600);
  return d > 0 ? `${d} day${d === 1 ? "" : "s"} ${h} h` : `${h} h ${Math.floor((sec % 3600) / 60)} min`;
}

function Feed({ activity }: { activity: Activity[] }) {
  return (
    <section aria-labelledby="act-h" className="grid gap-3">
      <h2 id="act-h" className="text-[24px]">Activity</h2>
      {activity.length === 0 ? <p className="text-muted">Nothing yet.</p> : (
        <ul className="grid gap-2">
          {activity.map((a) => (
            <li key={a.signature} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2">
              <span><b>{a.kind}</b>{a.amount !== null && <> · {usdc(a.amount)}</>}{a.failed && <span className="text-danger"> · failed</span>}</span>
              <span className="text-sm text-muted">
                {a.time && new Date(a.time * 1000).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" })}{" "}
                <a className="arrow-link" href={explorerTx(a.signature)} target="_blank" rel="noreferrer">Explorer ↗</a>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FinishPublishing({ bill, facility, onDone }: { bill: PublicBill; facility: FacilityAccount | null; onDone: () => void }) {
  const s = useSession();
  if (!facility?.verified) return <Notice tone="warn">{bill.hospital.name ?? "This hospital"} isn&apos;t registered on-chain yet, so the escrow can&apos;t open.</Notice>;
  return (
    <TxDialog label="Open the escrow" title="Open the escrow" onDone={onDone}
      build={async () => toTx(await createBillIx({
        requester: s.publicKey!, facility: facility.address, invoiceHash: hexToBytes(bill.invoiceHash), target: toBase(bill.targetUsdc),
        deadline: BigInt(Math.floor(Date.now() / 1000) + DEFAULT_DEADLINE_DAYS * 86_400),
      }), s.publicKey!)}
      description={<>Your fundraiser is saved but its escrow isn&apos;t open. Sign one transaction to open it for {usdc(bill.targetUsdc)}. Gifts can only be paid to <b>{facility.name}</b>, or refunded if it doesn&apos;t confirm within {DEFAULT_DEADLINE_DAYS} days.</>} />
  );
}

function ReportLink({ billId }: { billId: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [state, setState] = useState<"idle" | "sending" | "sent" | string>("idle");
  return (
    <>
      <button type="button" className="w-fit text-sm font-semibold text-muted underline" onClick={() => { setState("idle"); ref.current?.showModal(); }}>
        Report this fundraiser
      </button>
      <Sheet ref={ref} labelledBy={id}>
        <form className="grid gap-4 p-6 sm:p-8" onSubmit={async (e) => {
          e.preventDefault();
          setState("sending");
          try { await api.report(billId, String(new FormData(e.currentTarget).get("reason"))); setState("sent"); } catch (err) { setState(errorText(err)); }
        }}>
          <h2 id={id} className="text-[26px]">Report this fundraiser</h2>
          {state === "sent" ? <Notice tone="success" live>Thanks. We&apos;ll look into it.</Notice> : (<>
            <p className="text-muted">Tell us what&apos;s wrong. Reports go to the ClearMyBill team, not the family.</p>
            <label className="label" htmlFor={`${id}-r`}>What&apos;s wrong?</label>
            <textarea id={`${id}-r`} name="reason" className="input -mt-3" required minLength={3} maxLength={1000} />
            {!["idle", "sending"].includes(state) && <Notice tone="danger" live>{state}</Notice>}
          </>)}
          <div className="btn-row">
            {state !== "sent" && <button type="submit" className="btn btn-primary" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send report"}</button>}
            <button type="button" className="btn btn-ghost" onClick={() => ref.current?.close()}>Close</button>
          </div>
        </form>
      </Sheet>
    </>
  );
}
