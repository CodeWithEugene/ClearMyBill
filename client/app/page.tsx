import Link from "next/link";
import { Faq } from "@/components/Faq";
import { HeroFilm } from "@/components/HeroFilm";
import { PhoneBill } from "@/components/PhoneBill";
import { JsonLd, faqSchema, pageMeta } from "@/lib/seo";
import { DEMO, FAQ, SITE } from "@/lib/site";

export const metadata = pageMeta({
  title: "Fundraise for a hospital bill, paid straight to the hospital",
  description:
    "Kenyan families fundraise for hospital bills on ClearMyBill. Every gift is held on Solana and can only pay the hospital, or comes back to you. Free for families and donors.",
  path: "/",
});
metadata.alternates = { canonical: "/", languages: { "en-KE": "/", "sw-KE": "/sw" } };

const faqs = [...FAQ.general.slice(0, 2), FAQ.donors[0], FAQ.families[0], FAQ.donors[1], FAQ.general[2]];

const app = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE.name,
  url: SITE.url,
  applicationCategory: "FinanceApplication",
  operatingSystem: "Any (web browser)",
  description: SITE.description,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

const compare = [
  ["Where the money lands", "A personal M-Pesa number", "An escrow that can only pay the hospital"],
  ["Proof the bill is real", "A photo in a WhatsApp group", "Read and checked, then confirmed by the hospital itself"],
  ["The same bill, fundraised twice", "Easy", "Impossible: one escrow per invoice"],
  ["Giving from abroad", "Transfer fees and waiting", "Seconds, for a fraction of a cent"],
  ["If the hospital never confirms", "The money stays with the organiser", "Every donor is refunded"],
];

export default function Home() {
  return (
    <>
      <JsonLd data={[app, faqSchema(faqs)]} />

      {/* HERO: fills the first screen */}
      <section className="flex min-h-[calc(100svh-var(--header-h))] flex-col justify-center pt-12 sm:pt-16">
        <div className="wrap center text-center">
          <Link href="/about" className="chip chip-soft no-underline">
            <span className="chip chip-lime px-2.5 py-0.5 text-xs">New</span> Built at Dev3pack 2026 · live on Solana devnet →
          </Link>
          <h1 className="mx-auto mt-6 max-w-[17ch]">
            Fundraise for a hospital bill. Paid <span className="hl">straight</span> to the hospital.
          </h1>
          <p className="lead center mt-6">
            Snap the bill. We check it. Friends and family anywhere chip in, and every shilling is locked so it can only pay the hospital, or come back to them.
          </p>
          <div className="btn-row center mt-8">
            <Link href="/sign-up" className="btn btn-primary">Start a fundraiser</Link>
            <Link href="/how-it-works" className="btn btn-ghost">See how it works</Link>
          </div>
          <p className="mt-5 text-sm text-muted">Free for families and donors. Prototype on Solana devnet: no real money moves yet.</p>
          <p className="mt-2 text-sm"><Link href="/sw" hrefLang="sw" lang="sw" className="text-muted underline">Kiswahili</Link></p>
        </div>
        <div className="wrap mt-12 pb-4">
          <HeroFilm />
        </div>
      </section>

      {/* ANSWER + STATS */}
      <section className="section-tight">
        <div className="wrap grid gap-10">
          <p className="answer mx-auto">
            <strong>What is ClearMyBill?</strong>
            ClearMyBill is a way for Kenyan families to fundraise for a hospital bill where the money can only reach the hospital. Each bill gets its own escrow on the Solana blockchain. Donors give USDC, a digital dollar, from anywhere. The hospital confirms the bill and receives the funds directly. If it never confirms, every donor is refunded.
          </p>
          <ul className="stats" aria-label="ClearMyBill at a glance">
            <li><b>100%</b><span>of every gift reaches the hospital or comes back</span></li>
            <li><b>&lt;1¢</b><span>network fee per gift on Solana</span></li>
            <li><b>1 link</b><span>to share in your WhatsApp groups</span></li>
            <li><b>0</b><span>people who can divert the money, including us</span></li>
          </ul>
        </div>
      </section>

      {/* PROBLEM */}
      <section className="section band">
        <div className="wrap grid-2">
          <div>
            <p className="eyebrow">The harambee problem</p>
            <h2>Everyone gives. Nobody can <span className="hl">see</span> where it goes.</h2>
            <p className="lead mt-5">
              When a bill is too big, Kenyans pull together. But a WhatsApp fundraiser runs on trust: the money lands in someone&apos;s M-Pesa, fake appeals with stolen photos circulate, and relatives abroad wait on transfers with no proof of where the money ends up.
            </p>
            <p className="mt-4 text-sm text-[#C9C5FF]">
              Health problems are the shock Kenyan households report most (<a href="https://www.centralbank.go.ke/wp-content/uploads/2024/12/2024-FINACCESS-HOUSEHOLD-SURVEY-MAIN-REPORT.pdf" className="underline" rel="noopener">FinAccess 2024</a>). Some hospitals still hold bodies over unpaid bills, months after the High Court ruled it unconstitutional (<a href="https://www.standardmedia.co.ke/counties/article/2001551873/kin-grief-as-hospitals-defy-court-ban-on-detaining-bodies-over-bills" className="underline" rel="noopener">The Standard, 2026</a>).
            </p>
            <Link href="/how-it-works" className="btn btn-lime mt-8">How ClearMyBill fixes it</Link>
          </div>
          <div className="table-wrap border-white/15">
            <table>
              <caption className="visually-hidden">A WhatsApp and M-Pesa fundraiser compared with ClearMyBill</caption>
              <thead>
                <tr><th scope="col" className="!bg-white/10 !text-[#E3E1FF]"> </th><th scope="col" className="!bg-white/10 !text-[#E3E1FF]">WhatsApp fundraiser</th><th scope="col" className="!bg-white/10 !text-lime">ClearMyBill</th></tr>
              </thead>
              <tbody>
                {compare.map(([row, old, cmb]) => (
                  <tr key={row} className="[&>*]:border-white/15">
                    <th scope="row" className="!bg-transparent !text-[13px] !normal-case !tracking-normal text-white">{row}</th>
                    <td className="text-[#C9C5FF]">{old}</td>
                    <td className="font-semibold text-white">{cmb}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FEATURE ROWS */}
      <section className="section">
        <div className="wrap grid gap-[clamp(64px,8vw,112px)]">
          <div className="grid-2">
            <div>
              <p className="eyebrow">Before anyone gives</p>
              <h2>Snap the bill. We check it.</h2>
              <p className="lead mt-5">ClearMyBill reads the hospital, invoice number, total and every line item from a photo, then flags anything that doesn&apos;t add up. You correct what&apos;s wrong, and the hospital confirms the rest.</p>
              <Link href="/families" className="arrow-link mt-6">For families <span aria-hidden="true">→</span></Link>
            </div>
            <div className="card card-ink">
              <div className="flex items-center justify-between gap-3">
                <b className="text-lg">Here&apos;s what we read</b>
                <span className="chip chip-lime">✓ Bill checked</span>
              </div>
              <dl className="mt-6 grid gap-0 text-[15px]">
                {[["Hospital", DEMO.hospital], ["Invoice", DEMO.invoice], ["Date", "26 Nov 2026"], ["Ward charges (6 days)", "KSh 54,000"], ["Surgery and theatre", "KSh 228,000"], ["Total", `KSh ${DEMO.totalKes.toLocaleString("en-KE")}`]].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-white/10 py-3"><dt className="text-[#A1A1B0]">{k}</dt><dd className="num m-0 text-right font-bold">{v}</dd></div>
                ))}
              </dl>
              <p className="mt-4 text-sm font-semibold text-[#4ADE80]">✓ Line items add up · ✓ Hospital is in the registry</p>
            </div>
          </div>

          <div className="grid-2 flip">
            <div>
              <p className="eyebrow">While money comes in</p>
              <h2>Locked to the hospital.</h2>
              <p className="lead mt-5">Every bill gets its own escrow on Solana. The program behind it has exactly two ways out: to the hospital&apos;s verified payout wallet, or back to each donor. Read the code yourself.</p>
              <Link href="/trust" className="arrow-link mt-6">How the guarantee works <span aria-hidden="true">→</span></Link>
            </div>
            <div className="card card-lime">
              <span className="chip chip-ink">🔒 Escrow for {DEMO.invoice}</span>
              <p className="mt-6 text-[clamp(28px,3vw,40px)] font-extrabold tracking-tight num">{DEMO.raisedUsdc.toLocaleString("en-US", { minimumFractionDigits: 2 })} USDC held</p>
              <p className="mt-6 text-sm font-bold uppercase tracking-wider">Funds can only go to</p>
              <ul className="mt-3 grid gap-2 text-[16px] font-semibold">
                <li className="flex items-center justify-between rounded-2xl bg-white/60 px-4 py-3"><span>{DEMO.hospital}</span><span className="mono text-sm">7xKp…f2Qa</span></li>
                <li className="flex items-center justify-between rounded-2xl bg-white/60 px-4 py-3"><span>Back to each donor</span><span className="text-sm">if unconfirmed</span></li>
              </ul>
            </div>
          </div>

          <div className="grid-3">
            <article className="card grid content-start gap-4">
              <h3>Give from anywhere</h3>
              <p className="text-muted">Sign in with Google and get a wallet without a seed phrase, or connect Phantom or Solflare. Doha, London or Kisumu: it takes seconds.</p>
              <Link href="/donors" className="btn btn-primary mt-2 justify-self-start">For donors</Link>
            </article>
            <article className="card card-indigo grid content-start gap-4">
              <h3>Refunds are built in</h3>
              <p className="text-[#E3E1FF]">If the hospital never confirms the bill, or the family cancels it, every donor claims their full gift back from the escrow.</p>
              <Link href="/faq" className="btn btn-lime mt-2 justify-self-start">Read the FAQ</Link>
            </article>
            <article className="card grid content-start gap-4">
              <h3>Open and verifiable</h3>
              <p className="text-muted">The program, the app and the API are open source. Every gift and every payout is a public transaction anyone can check.</p>
              <Link href="/developers" className="btn btn-primary mt-2 justify-self-start">For developers</Link>
            </article>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="section band">
        <div className="wrap">
          <p className="eyebrow center text-center">How it works</p>
          <h2 className="center text-center">Clear a bill in <span className="hl hl-white">four</span> steps</h2>
          <ol className="steps">
            <li><b>Snap the bill</b><span>We read it and check it in seconds.</span></li>
            <li><b>The hospital confirms</b><span>With its own wallet, so donors know it&apos;s real.</span></li>
            <li><b>Share one link</b><span>Family and friends give from anywhere.</span></li>
            <li><b>The hospital is paid</b><span>Straight from the escrow. Bill cleared.</span></li>
          </ol>
          <div className="btn-row center mt-10"><Link href="/how-it-works" className="btn btn-ghost">The full walkthrough</Link></div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section">
        <div className="wrap">
          <div className="center text-center">
            <p className="eyebrow">FAQ</p>
            <h2>Questions</h2>
            <p className="lead center mt-4">Straight answers about where the money goes, how bills are checked and what it costs. More in the <Link href="/faq" className="arrow-link">full FAQ <span aria-hidden="true">→</span></Link></p>
          </div>
          <Faq items={faqs} />
        </div>
      </section>

      {/* CTA */}
      <section className="band mb-[clamp(48px,6vw,88px)] overflow-hidden">
        <div className="wrap">
          <div className="grid items-center gap-10 pt-[clamp(48px,7vw,96px)] lg:grid-cols-[1.2fr_1fr]">
            <div className="pb-[clamp(48px,7vw,96px)]">
              <p className="eyebrow">Free for families and donors</p>
              <h2>Clear the bill. <span className="hl">Together.</span></h2>
              <p className="lead mt-5">Start a fundraiser in minutes, or open a bill someone shared with you and give. Every shilling goes straight to the hospital.</p>
              <div className="btn-row mt-8">
                <Link href="/sign-up" className="btn btn-lime">Start a fundraiser</Link>
                <Link href="/donors" className="btn btn-ghost">I want to give</Link>
              </div>
            </div>
            <div className="-mb-24 self-end lg:justify-self-end"><PhoneBill /></div>
          </div>
        </div>
      </section>
    </>
  );
}
