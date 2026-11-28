import Link from "next/link";
import { Faq } from "@/components/Faq";
import { JsonLd, breadcrumbSchema, faqSchema, pageMeta } from "@/lib/seo";
import { DEMO, FAQ } from "@/lib/site";

export const metadata = pageMeta({
  title: "For hospitals: get bills paid directly",
  description: "Hospitals join the ClearMyBill registry once, confirm the bills families fundraise for, and receive the funds directly to their payout wallet.",
  path: "/hospitals",
});

export default function Hospitals() {
  return (
    <>
      <JsonLd data={[faqSchema(FAQ.hospitals), breadcrumbSchema([{ name: "Home", path: "/" }, { name: "For hospitals", path: "/hospitals" }])]} />

      <section className="band-ink py-[clamp(56px,8vw,112px)]">
        <div className="wrap grid-2">
          <div>
            <p className="eyebrow">For hospitals</p>
            <h1 className="max-w-[14ch]">Bills paid. <span className="hl">Directly.</span></h1>
            <p className="lead mt-6">Families fundraise. Donors give. The money waits in an escrow that only your hospital can release, to your own payout wallet. No chasing, no middlemen.</p>
            <div className="btn-row mt-8">
              <Link href="/sign-up?as=hospital" className="btn btn-lime">Apply to join</Link>
              <Link href="/developers" className="btn btn-ghost">Technical details</Link>
            </div>
          </div>
          <div className="edge-dark rounded-[var(--radius-l)] bg-canvas p-6 text-text">
            <div className="flex items-center justify-between">
              <b>{DEMO.hospital}</b>
              <span className="chip chip-soft">Hospital console</span>
            </div>
            <p className="mt-6 text-sm font-bold uppercase tracking-wider text-muted">To confirm</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-m)] border border-line p-4">
              <div><p className="font-bold">INV UCH-2026-018503</p><p className="num text-sm text-muted">KSh 96,300 · 27 Nov 2026</p></div>
              <span className="btn btn-primary btn-sm">Confirm bill</span>
            </div>
            <p className="mt-6 text-sm font-bold uppercase tracking-wider text-muted">Ready to release</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-m)] bg-lime p-4 text-ink">
              <div><p className="font-bold">INV {DEMO.invoice}</p><p className="num text-sm">{DEMO.targetUsdc.toLocaleString("en-US")} USDC in escrow · {DEMO.donors} donors</p></div>
              <span className="btn btn-sm bg-ink text-white">Release funds</span>
            </div>
          </div>
        </div>
      </section>

      <section className="pb-[clamp(64px,9vw,128px)] pt-[clamp(32px,4vw,56px)]">
        <div className="wrap">
          <p className="answer"><strong>How do hospitals receive money from ClearMyBill?</strong>A hospital registers once with a payout wallet. When a family fundraises for one of its bills, the hospital confirms the invoice from its console. It can then release whatever is in that bill&apos;s escrow at any time, and the funds go only to its registered wallet.</p>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {[
              ["See what's pledged", "Every bill naming your hospital, with the invoice number, amount and how much is already in escrow."],
              ["You decide what's real", "Nothing reaches you unless you confirm the invoice matches your records. Fake bills never get paid."],
              ["Release any time", "Any amount in escrow reduces the bill. Release partial funds as they arrive, or wait until it's full."],
            ].map(([t, d]) => (
              <article key={t} className="card"><h2 className="text-[22px]">{t}</h2><p className="mt-3 text-muted">{d}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section className="section band">
        <div className="wrap">
          <p className="eyebrow center text-center">Joining</p>
          <h2 className="center text-center">Live in <span className="hl hl-white">four</span> steps</h2>
          <ol className="steps">
            <li><b>Apply</b><span>Facility name, registration number, county and a contact.</span></li>
            <li><b>Add a payout wallet</b><span>The only address funds can ever be released to.</span></li>
            <li><b>We verify you</b><span>Against public facility registers, then register you on-chain.</span></li>
            <li><b>Confirm and release</b><span>From the hospital console, whenever bills come in.</span></li>
          </ol>
          <p className="mt-8 text-center text-[#C9C5FF]">Roadmap: payouts in Kenyan shillings through a licensed partner.</p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2 className="center text-center">Questions from hospitals</h2>
          <Faq items={FAQ.hospitals} />
        </div>
      </section>
    </>
  );
}
