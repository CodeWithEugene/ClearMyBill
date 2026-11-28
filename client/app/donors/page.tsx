import Link from "next/link";
import { Faq } from "@/components/Faq";
import { JsonLd, breadcrumbSchema, faqSchema, pageMeta } from "@/lib/seo";
import { FAQ, SITE } from "@/lib/site";

export const metadata = pageMeta({
  title: "For donors: give to a hospital bill with proof",
  description: "Give USDC to a hospital bill from anywhere. Your gift can only be paid to the hospital or refunded to you, and you can verify every step on Solana.",
  path: "/donors",
});

export default function Donors() {
  return (
    <>
      <JsonLd data={[faqSchema(FAQ.donors), breadcrumbSchema([{ name: "Home", path: "/" }, { name: "For donors", path: "/donors" }])]} />

      <section className="band-lime flex min-h-[70svh] items-center py-[clamp(56px,8vw,112px)]">
        <div className="wrap text-center">
          <p className="eyebrow">For donors</p>
          <h1 className="mx-auto max-w-[16ch]">Your money goes to the hospital, or <span className="hl">comes back</span> to you.</h1>
          <p className="lead center mt-6">No middleman, no personal M-Pesa, no hoping. The escrow behind every bill has two exits, and neither of them is somebody&apos;s pocket.</p>
          <p className="answer mt-12"><strong>Is it safe to donate to a hospital bill fundraiser online?</strong>On ClearMyBill, yes: your gift is held on the Solana blockchain in an escrow that can only release to the hospital&apos;s verified wallet, after the hospital confirms the bill. If it never confirms, you claim a full refund.</p>
        </div>
      </section>

      <section className="section">
        <div className="wrap grid gap-5 md:grid-cols-3">
          {[
            ["01", "Checked before you give", "We read the bill and flag inconsistencies. The hospital must be in our verified registry, and it confirms the bill with its own wallet."],
            ["02", "Locked while you wait", "Your gift sits in the bill's escrow, visible on Solana Explorer. The family can't withdraw it. Neither can we."],
            ["03", "Paid or refunded", "The hospital releases funds to its registered wallet. If it never confirms, or the family cancels, you claim your gift back."],
          ].map(([n, t, d]) => (
            <article key={n} className="card card-line">
              <p className="mono text-sm font-bold text-indigo-text">{n}</p>
              <h2 className="mt-3 text-[24px]">{t}</h2>
              <p className="mt-3 text-muted">{d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section band">
        <div className="wrap grid-2">
          <div>
            <p className="eyebrow">Giving from abroad</p>
            <h2>From Doha to Kisumu in seconds.</h2>
            <p className="lead mt-5">Sign in with Google and ClearMyBill creates a Solana wallet for you, no seed phrase. Or connect Phantom or Solflare. Each gift costs a fraction of a cent in network fees.</p>
          </div>
          <ul className="grid gap-3">
            {[["Brian", "Doha", "120.00"], ["Amina", "London", "50.00"], ["Otieno", "Atlanta", "75.00"], ["Grace", "Kisumu", "10.00"]].map(([n, c, a]) => (
              <li key={n} className="flex items-center justify-between rounded-[var(--radius-m)] bg-white/10 px-5 py-4">
                <span><b>{n}</b> <span className="text-[#E3E1FF]">· {c}</span></span>
                <span className="num font-extrabold text-lime">+{a} USDC</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="wrap grid-2">
          <div>
            <p className="eyebrow">Don&apos;t trust us. Check.</p>
            <h2>Verify any bill yourself.</h2>
            <ol className="mt-6 grid gap-4 text-[17px] text-muted">
              <li><b className="text-text">1.</b> Open the bill page and tap any gift or payout.</li>
              <li><b className="text-text">2.</b> It opens the transaction on Solana Explorer.</li>
              <li><b className="text-text">3.</b> Check the destination is the hospital&apos;s registered payout wallet, listed on our <Link href="/transparency" className="arrow-link">transparency page</Link>.</li>
            </ol>
          </div>
          <div className="code">
            <div><span className="c">{"// Every payout is a public transaction"}</span></div>
            <div><span className="k">instruction</span>: release</div>
            <div><span className="k">from</span>: vault(bill UCH-2026-018442)</div>
            <div><span className="k">to</span>: <span className="s">Uhai Community Hospital · 7xKp…f2Qa</span></div>
            <div><span className="k">amount</span>: 2,964.73 USDC</div>
            <div><span className="k">signed by</span>: hospital wallet</div>
            <div className="mt-3"><a href={SITE.explorer} className="text-lime">explorer.solana.com →</a></div>
          </div>
        </div>
      </section>

      <section className="section band-surface">
        <div className="wrap">
          <h2 className="center text-center">Questions from donors</h2>
          <Faq items={FAQ.donors} />
        </div>
      </section>
    </>
  );
}
