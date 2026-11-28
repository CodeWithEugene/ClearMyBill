"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PublicKey } from "@solana/web3.js";
import { api, ksh, usdc, type BillReading, type Evidence, type Story, type Verdict } from "@/lib/api";
import { DEFAULT_DEADLINE_DAYS, PROGRAM_ID, createBillIx, hexToBytes, resolveFacility, toBase, toTx } from "@/lib/program";
import { useSession } from "@/lib/wallet";
import { errorText } from "./TxDialog";
import { WalletChoices } from "./WalletChoices";
import { NotDeployed, Notice } from "./ui";

const STEPS = ["Sign in", "Consent", "Upload bill", "Review", "Hospital", "Story", "Publish"];
const SIGN_NOTE = "Your wallet will ask you to sign a short login message. It's free and isn't a transaction.";

type Fields = { facilityName: string; invoiceNumber: string; invoiceDate: string; totalKes: number };
type Check = { verdict: Verdict; facility: string | null; evidence: Evidence[] };
type Published = { billId: string; invoiceHash: string; targetUsdc: number; sig?: string };

export function StartFlow() {
  const s = useSession();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const [upload, setUpload] = useState<{ uploadId: string; bill: BillReading; redFlags: string[] } | null>(null);
  const [fields, setFields] = useState<Fields>({ facilityName: "", invoiceNumber: "", invoiceDate: "", totalKes: 0 });
  const [flagsOk, setFlagsOk] = useState(false);
  const [check, setCheck] = useState<Check | null>(null);
  const [notes, setNotes] = useState("");
  const [story, setStory] = useState<Story>({ en: "", sw: "" });
  const [whatsapp, setWhatsapp] = useState("");
  const [days, setDays] = useState(DEFAULT_DEADLINE_DAYS);
  const [published, setPublished] = useState<Published | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // Move focus to each new step's heading so screen readers announce it.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    heading.current?.focus();
  }, [step]);

  const go = (n: number) => { setError(""); setStep(n); };
  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(label); setError("");
    try { await fn(); } catch (e) { setError(errorText(e)); } finally { setBusy(""); }
  };

  const doUpload = (file: File) => run("Reading your bill…", async () => {
    if (file.size > 10 * 1024 * 1024) throw new Error("The file must be 10 MB or smaller.");
    const r = await api.extract(s.signer!, file);
    setUpload(r);
    setFields({ facilityName: r.bill.facilityName, invoiceNumber: r.bill.invoiceNumber, invoiceDate: r.bill.invoiceDate, totalKes: r.bill.total });
    setFlagsOk(r.redFlags.length === 0);
    go(3);
  });

  const doCheck = () => run("Checking the hospital…", async () => {
    setCheck(await api.verifyFacility(fields.facilityName));
    go(4);
  });

  const doStory = () => run("Drafting your story…", async () => {
    const r = await api.story(s.signer!, { notes, hospital: fields.facilityName, totalKes: fields.totalKes });
    setStory({ en: r.en, sw: r.sw });
    setWhatsapp(r.whatsapp);
  });

  const doPublish = () => run("Publishing…", async () => {
    let p = published;
    if (!p) {
      p = await api.createBill(s.signer!, { uploadId: upload!.uploadId, facility: check!.facility!, ...fields, story });
      setPublished(p);
    }
    if (!PROGRAM_ID) return;
    const facility = await resolveFacility(check!.facility!);
    if (!facility?.verified) throw new Error("This hospital isn't registered on-chain yet, so the escrow can't open. Your fundraiser is saved; try again later.");
    const deadline = BigInt(Math.floor(Date.now() / 1000) + days * 86_400);
    const tx = await toTx(await createBillIx({
      requester: s.publicKey!, facility: facility.address, invoiceHash: hexToBytes(p.invoiceHash), target: toBase(p.targetUsdc), deadline,
    }), s.publicKey!);
    const sig = await s.send(tx);
    setPublished({ ...p, sig });
  });

  const done = published && (published.sig || !PROGRAM_ID);
  const url = published ? `${typeof window === "undefined" ? "" : window.location.origin}/b/${published.billId}` : "";

  return (
    <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
      <ol className="hidden gap-2 lg:grid" aria-label="Steps">
        {STEPS.map((t, i) => (
          <li key={t} aria-current={i === step ? "step" : undefined}
            className={`rounded-full px-4 py-2 text-[15px] font-bold ${i === step ? "bg-indigo text-white" : i < step ? "text-indigo-text" : "text-muted"}`}>
            {i + 1}. {t}
          </li>
        ))}
      </ol>
      <section className="card card-line grid max-w-[720px] gap-6" aria-labelledby="step-title">
        <p className="text-sm font-bold text-muted">Step {step + 1} of {STEPS.length}</p>
        <h2 id="step-title" ref={heading} tabIndex={-1} className="-mt-4 text-[clamp(24px,3vw,32px)] outline-none">{STEPS[step]}</h2>

        {step === 0 && (<>
          <p className="text-muted">Sign in with Phantom or Solflare. Your wallet signs the fundraiser, so only you can cancel it.</p>
          <WalletChoices />
          <Next disabled={!s.canSign} onClick={() => go(1)} />
        </>)}

        {step === 1 && (<>
          <ul className="grid list-disc gap-2 pl-5 text-muted">
            <li><b className="text-text">Public:</b> the hospital, invoice number, amount, your story, and the patient&apos;s initials (like J*** K***).</li>
            <li><b className="text-text">Private:</b> the bill photo and the patient&apos;s full name. Only the hospital sees the bill when it confirms.</li>
            <li>We keep the bill image for 30 days after the fundraiser ends, then delete it.</li>
            <li>The money can only go to the hospital&apos;s registered account, or back to donors.</li>
          </ul>
          <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 size-5" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> I understand and agree.</label>
          <Nav back={() => go(0)}><Next disabled={!consent} onClick={() => go(2)} /></Nav>
        </>)}

        {step === 2 && (<>
          <p className="text-muted">Take a photo of the bill or pick a file. JPEG, PNG or PDF, up to 10 MB. Claude reads it; you check every field next.</p>
          <label className="btn btn-primary w-fit cursor-pointer">
            {busy || "Choose or take a photo"}
            <input type="file" accept="image/jpeg,image/png,application/pdf" capture="environment" className="visually-hidden" disabled={!!busy}
              onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) doUpload(f); }} />
          </label>
          <p className="hint">{SIGN_NOTE}</p>
          {error && <Notice tone="danger" live>{error}</Notice>}
          <Nav back={() => go(1)} />
        </>)}

        {step === 3 && upload && (<>
          <p className="text-muted">Check what Claude read. Fix anything that&apos;s wrong.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Hospital" value={fields.facilityName} onChange={(v) => setFields({ ...fields, facilityName: v })} />
            <Field label="Invoice number" value={fields.invoiceNumber} onChange={(v) => setFields({ ...fields, invoiceNumber: v })} />
            <Field label="Invoice date" type="date" value={fields.invoiceDate} onChange={(v) => setFields({ ...fields, invoiceDate: v })} />
            <Field label="Total (KSh)" type="number" value={String(fields.totalKes || "")} onChange={(v) => setFields({ ...fields, totalKes: Number(v) })} />
          </div>
          <p className="text-sm text-muted">Patient: <span className="mono">{upload.bill.patientName || "not read"}</span> (only initials are kept)</p>
          {upload.bill.lineItems.length > 0 && (
            <div className="table-wrap"><table><thead><tr><th>Item</th><th className="num">KSh</th></tr></thead>
              <tbody>{upload.bill.lineItems.map((l, i) => <tr key={i}><td>{l.description}</td><td className="num">{Math.round(l.amount).toLocaleString("en-KE")}</td></tr>)}</tbody></table></div>
          )}
          {upload.redFlags.length > 0 && (
            <Notice tone="warn">
              <b>Things to check</b>
              <ul className="mt-2 list-disc pl-5">{upload.redFlags.map((f) => <li key={f}>{f}</li>)}</ul>
              <p className="mt-2 text-sm">The hospital sees these when it confirms the bill.</p>
              <label className="mt-3 flex items-start gap-3 font-semibold"><input type="checkbox" className="mt-1 size-5" checked={flagsOk} onChange={(e) => setFlagsOk(e.target.checked)} /> I&apos;ve checked these.</label>
            </Notice>
          )}
          <Nav back={() => go(2)}>
            <Next label={busy || "Check the hospital"} disabled={!flagsOk || !!busy || !fields.facilityName.trim() || !fields.invoiceNumber.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(fields.invoiceDate) || !(fields.totalKes > 0)} onClick={doCheck} />
          </Nav>
          {error && <Notice tone="danger" live>{error}</Notice>}
        </>)}

        {step === 4 && check && (<>
          {check.verdict === "registry_match" ? (
            <Notice tone="success"><b>{fields.facilityName}</b> is in the ClearMyBill registry. Money can only be paid to its registered account.</Notice>
          ) : check.verdict === "public_register_only" ? (
            <Notice tone="warn"><b>{fields.facilityName}</b> is in a public register but hasn&apos;t joined ClearMyBill yet, so it can&apos;t receive funds.</Notice>
          ) : (
            <Notice tone="danger">We couldn&apos;t find <b>{fields.facilityName}</b> in the registry or in public registers. Check the name on the bill.</Notice>
          )}
          {check.evidence.length > 0 && (
            <ul className="grid gap-2 text-sm">{check.evidence.map((e) => (
              <li key={e.url}><a className="arrow-link" href={e.url} target="_blank" rel="noreferrer">{e.source} ↗</a> <span className="text-muted">{e.match}</span></li>
            ))}</ul>
          )}
          {check.verdict !== "registry_match" && (
            <p className="text-muted">Ask the hospital to join: send them <Link className="arrow-link" href="/hospital/apply">the application link</Link>.</p>
          )}
          <Nav back={() => go(3)}><Next disabled={check.verdict !== "registry_match" || !check.facility} onClick={() => go(5)} /></Nav>
        </>)}

        {step === 5 && (<>
          <p className="text-muted">A few lines about what happened. Claude drafts a short story in English and Swahili. Don&apos;t include full names.</p>
          <div><label className="label" htmlFor="notes">Your notes</label>
            <textarea id="notes" className="input" maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="My father was admitted for six days after a fall…" /></div>
          <button type="button" className="btn btn-ghost w-fit" onClick={doStory} disabled={!!busy}>{busy || (story.en ? "Draft again" : "Draft my story")}</button>
          <p className="hint -mt-4">{SIGN_NOTE}</p>
          {error && <Notice tone="danger" live>{error}</Notice>}
          <div><label className="label" htmlFor="en">Story (English)</label>
            <textarea id="en" className="input" maxLength={1200} value={story.en} onChange={(e) => setStory({ ...story, en: e.target.value })} /></div>
          <div><label className="label" htmlFor="sw">Hadithi (Kiswahili)</label>
            <textarea id="sw" className="input" maxLength={1200} value={story.sw} onChange={(e) => setStory({ ...story, sw: e.target.value })} /></div>
          <Nav back={() => go(4)}><Next disabled={!story.en.trim()} onClick={() => go(6)} /></Nav>
        </>)}

        {step === 6 && !done && (<>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Item k="Hospital" v={fields.facilityName} />
            <Item k="Invoice" v={fields.invoiceNumber} />
            <Item k="Amount" v={`${ksh(fields.totalKes)} (about ${usdc(published?.targetUsdc ?? Math.round((fields.totalKes / 129) * 100) / 100)})`} />
            <div><dt className="text-sm text-muted">Deadline for the hospital to confirm</dt><dd>
              <select className="input mt-1" value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Deadline">
                {[7, 14, 21, 30, 45, 60].map((d) => <option key={d} value={d}>{d} days</option>)}
              </select></dd></div>
          </dl>
          {!PROGRAM_ID && <NotDeployed what="The escrow" />}
          <div className="text-[17px]">
            {PROGRAM_ID ? <>You&apos;ll sign one transaction that opens an escrow for <b>{fields.facilityName}</b>&apos;s bill. Donors&apos; USDC can only be paid to the hospital&apos;s registered account, or refunded if the hospital doesn&apos;t confirm within {days} days. It costs a little devnet SOL for storage.</>
              : <>We&apos;ll save your fundraiser now. The escrow opens when the program is live.</>}
          </div>
          <p className="hint">{published ? "Saved. Now sign the transaction." : SIGN_NOTE}</p>
          {error && <Notice tone="danger" live>{error}</Notice>}
          <Nav back={published ? undefined : () => go(5)}>
            <button type="button" className="btn btn-primary" onClick={doPublish} disabled={!!busy}>
              {busy || (PROGRAM_ID ? (published ? "Sign create_bill again" : "Publish and sign") : "Save fundraiser")}
            </button>
          </Nav>
        </>)}

        {step === 6 && done && (<>
          <Notice tone="success" live>
            {published.sig ? "Your fundraiser is live. The escrow is open on Solana." : "Your fundraiser is saved. The escrow opens when the program is live."}
          </Notice>
          <div className="btn-row">
            <Link className="btn btn-primary" href={`/b/${published.billId}`}>Open the bill page</Link>
            <a className="btn btn-lime" href={`https://wa.me/?text=${encodeURIComponent(`${whatsapp || "Please help us clear this hospital bill. Every shilling goes straight to the hospital."} ${url}`)}`} target="_blank" rel="noreferrer">Share on WhatsApp</a>
            <CopyLink url={url} />
          </div>
        </>)}
      </section>
    </div>
  );
}

const Next = ({ label = "Continue", ...p }: { label?: string; disabled?: boolean; onClick: () => void }) =>
  <button type="button" className="btn btn-primary" {...p}>{label}</button>;

const Nav = ({ back, children }: { back?: () => void; children?: ReactNode }) => (
  <div className="btn-row">{children}{back && <button type="button" className="btn btn-ghost" onClick={back}>Back</button>}</div>
);

function Field({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  const id = label.toLowerCase().replace(/\W+/g, "-");
  return <div><label className="label" htmlFor={id}>{label}</label><input id={id} className="input" type={type} required value={value} min={type === "number" ? 1 : undefined} onChange={(e) => onChange(e.target.value)} /></div>;
}

const Item = ({ k, v }: { k: string; v: string }) => <div><dt className="text-sm text-muted">{k}</dt><dd className="font-bold">{v}</dd></div>;

export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" className="btn btn-ghost" onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true))}>
      <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
    </button>
  );
}

export const isAddress = (a: string) => { try { return !!new PublicKey(a); } catch { return false; } };
