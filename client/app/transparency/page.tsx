import Link from "next/link";
import { PageHero } from "@/components/PageHero";
import { TransparencyLive } from "@/components/TransparencyLive";
import { JsonLd, breadcrumbSchema, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Transparency: every shilling, on the record",
  description: "Live totals held in escrow, released to hospitals and refunded to donors, read straight from the ClearMyBill program on Solana. Plus every verified hospital and its payout wallet.",
  path: "/transparency",
});

export default function Transparency() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Transparency", path: "/transparency" }])} />
      <PageHero
        eyebrow="Transparency"
        title={<>Every shilling, <span className="hl">on the record</span>.</>}
        lead="These numbers come from the ClearMyBill program on Solana, not from our database. Anyone can recompute them."
        answer={{ q: "Can I see where ClearMyBill donations go?", a: "Yes. Every gift, payout and refund is a public Solana transaction. This page totals them from the program's accounts, lists every verified hospital with its payout wallet, and links each one to Solana Explorer." }}
      />

      <section className="pb-[clamp(64px,9vw,128px)]">
        <div className="wrap grid gap-12">
          <TransparencyLive />

          <div className="card grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <h2 className="text-[24px]">Recompute it yourself</h2>
              <p className="mt-2 text-muted">Fetch every Bill account from the program and add up raised, released and refunded. The developer page has a ten-line example.</p>
            </div>
            <Link href="/developers" className="btn btn-primary">For developers</Link>
          </div>
        </div>
      </section>
    </>
  );
}
