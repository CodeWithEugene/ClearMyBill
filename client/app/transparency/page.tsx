import Link from "next/link";
import { PageHero } from "@/components/PageHero";
import { JsonLd, breadcrumbSchema, pageMeta } from "@/lib/seo";
import { DEMO, SITE } from "@/lib/site";

export const metadata = pageMeta({
  title: "Transparency: every shilling, on the record",
  description: "Live totals held in escrow, released to hospitals and refunded to donors, read straight from the ClearMyBill program on Solana. Plus every verified hospital and its payout wallet.",
  path: "/transparency",
});

const facilities = [
  { name: `${DEMO.hospital} (demo)`, county: "Nairobi", ref: "KMPDC-DEMO-0042", wallet: "7xKp…f2Qa" },
  { name: "Mwangaza Mission Hospital (demo)", county: "Kisumu", ref: "KMPDC-DEMO-0107", wallet: "9Rt4…Lm8e" },
];

export default function Transparency() {
  const live = Boolean(SITE.programId);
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
          <div>
            <ul className="stats" aria-label="Totals from the Solana program">
              {[["Held in escrow"], ["Released to hospitals"], ["Refunded to donors"], ["Bills cleared"]].map(([label]) => (
                <li key={label}><b className="num">{live ? "…" : "—"}</b><span>{label}</span></li>
              ))}
            </ul>
            <p className="mt-4 text-center text-sm text-muted">
              {live ? "Totals refresh every 15 seconds from Solana devnet." : "Live totals appear here once the program is deployed to Solana devnet during the hackathon."}{" "}
              Raw data: <Link href="/developers#api" className="arrow-link">public API</Link>.
            </p>
          </div>

          <div>
            <h2 className="text-center text-[clamp(24px,2.4vw,32px)]">Verified hospitals</h2>
            <p className="mx-auto mt-3 max-w-[60ch] text-center text-muted">Funds can only ever be released to these payout wallets. Hospitals marked “demo” are fictional, for testing on devnet.</p>
            <div className="table-wrap mt-6">
              <table>
                <caption className="visually-hidden">Verified hospitals and their payout wallets</caption>
                <thead><tr><th scope="col">Hospital</th><th scope="col">County</th><th scope="col">Registration</th><th scope="col">Payout wallet</th></tr></thead>
                <tbody>
                  {facilities.map((f) => (
                    <tr key={f.ref}><td className="font-semibold">{f.name}</td><td>{f.county}</td><td className="mono text-sm">{f.ref}</td><td className="mono text-sm">{f.wallet}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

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
