import Link from "next/link";
import { Founder } from "@/components/Founder";
import { JsonLd, breadcrumbSchema, pageMeta } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata = pageMeta({
  title: "About: why we built ClearMyBill",
  description: "ClearMyBill was built in Nairobi for the Dev3pack Global Hackathon 2026 to make medical fundraising in Kenya trustworthy, with Solana escrows that can only pay hospitals.",
  path: "/about",
});

export default function About() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "About", path: "/about" }])} />
      <section className="band flex min-h-[70svh] items-center pb-[clamp(48px,7vw,96px)] pt-[clamp(80px,12vw,160px)]">
        <div className="wrap text-center">
          <p className="eyebrow">About</p>
          <h1 className="mx-auto max-w-[18ch]">Harambee, with <span className="hl">receipts</span>.</h1>
          <p className="lead center mt-6">Kenyans have always pulled together when a hospital bill is too big for one family. We built ClearMyBill so that generosity can travel further, faster, and land exactly where it was meant to.</p>
        </div>
      </section>

      <section className="section">
        <div className="wrap grid-2 !items-start">
          <div className="prose-page">
            <h2 className="!mt-0">Why we built it</h2>
            <p>A medical fundraiser runs on trust. Donors give to a phone number and hope. Honest families have to convince every group chat that they&apos;re honest. Relatives abroad send money with no way to see it reach the ward. And the people running fake fundraisers make everyone more suspicious.</p>
            <p>None of this is new. In 2015 the High Court ruled that Pumwani Maternity Hospital unlawfully detained two mothers who couldn&apos;t pay (<a href="https://www.globalhealthrights.org/wp-content/uploads/2016/03/Petition-No.-562-2.pdf" rel="noopener">judgment</a>). Fake appeals with stolen photos of sick people have been exposed in Kenyan Facebook groups (<a href="https://nation.africa/kenya/news/how-fraudsters-exploit-the-sick-to-make-money-163630" rel="noopener">Daily Nation</a>). And Kenyans abroad sent home US$5.04 billion in 2025 (<a href="https://www.centralbank.go.ke/diaspora-remittances/" rel="noopener">Central Bank of Kenya</a>).</p>
            <p>Stablecoins and programmable escrows let us take trust out of the equation. If the code only allows money to reach the hospital, nobody has to be believed.</p>
            <h2>What it is today</h2>
            <p>ClearMyBill is a prototype built during the Dev3pack Global Hackathon (27–29 November 2026) from the Nairobi build station. It runs on Solana devnet, so no real money moves yet. Everything is open source.</p>
            <h2>What comes next</h2>
            <ul>
              <li>Payouts to hospitals in Kenyan shillings through a licensed partner</li>
              <li>Giving with M-Pesa</li>
              <li>A native Android app on the Solana dApp Store</li>
              <li>Pilots with hospital finance teams</li>
            </ul>
          </div>
          <div className="grid gap-5">
            <div className="card card-lime"><p className="text-sm font-bold uppercase tracking-wider">Built at</p><p className="mt-2 text-[28px] font-extrabold tracking-tight">Dev3pack Global Hackathon 2026</p><p className="mt-1">Nairobi build station</p></div>
            <div className="card"><p className="text-sm font-bold uppercase tracking-wider text-muted">Built with</p><p className="mt-3 text-[17px]">Solana · Anchor · USDC · Claude · Firecrawl · Pollar · Neon · Next.js</p></div>
            <div className="card card-ink"><p className="text-sm font-bold uppercase tracking-wider text-[#A1A1B0]">Open source</p><p className="mt-3 text-[17px]">MIT licence. Read, fork and audit it on GitHub.</p><a href={SITE.repo} className="btn btn-lime mt-5" rel="noopener">View the repo</a></div>
            <Link href="/how-it-works" className="arrow-link">See how it works <span aria-hidden="true">→</span></Link>
          </div>
        </div>
      </section>
      <Founder />
    </>
  );
}
