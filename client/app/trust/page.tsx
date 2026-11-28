import Link from "next/link";
import { PageHero } from "@/components/PageHero";
import { JsonLd, breadcrumbSchema, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Security and privacy: who can move the money",
  description: "How ClearMyBill keeps donations safe and medical details private: who can move funds, what goes on-chain, how bill images are stored, and how to report a fake bill.",
  path: "/trust",
});

const who = [
  ["Family", "Create a bill, cancel it before the hospital confirms", "Withdraw any funds"],
  ["Donor", "Give, and claim their own refund when one is due", "Touch anyone else's gift"],
  ["Hospital", "Confirm its own bills, release funds to its own payout wallet", "Send funds anywhere else"],
  ["Admin", "Register and switch off hospitals", "Move funds from any escrow"],
  ["ClearMyBill team", "Run the app and the API", "Move any funds, ever"],
];

export default function Trust() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Security & privacy", path: "/trust" }])} />
      <PageHero
        eyebrow="Security & privacy"
        title={<>Built so nobody <span className="hl">has to be trusted</span>.</>}
        lead="Not the family, not a middleman, not us. The rules for money live in code anyone can read, and medical details never touch the blockchain."
        answer={{ q: "Can ClearMyBill take the donations?", a: "No. Funds sit in a per-bill escrow controlled by a Solana program. It only allows two transfers: to the hospital's registered payout wallet after the hospital confirms the bill, or back to each donor. ClearMyBill's servers hold no key that can move funds." }}
      />

      <section className="pb-[clamp(64px,9vw,128px)]">
        <div className="wrap grid gap-16">
          <div>
            <h2 className="text-[clamp(26px,2.6vw,36px)]">Who can move money</h2>
            <div className="table-wrap mt-6"><table>
              <thead><tr><th scope="col">Who</th><th scope="col">Can</th><th scope="col">Can&apos;t</th></tr></thead>
              <tbody>{who.map(([w, c, n]) => <tr key={w}><td className="font-bold">{w}</td><td>{c}</td><td className="font-semibold text-danger">{n}</td></tr>)}</tbody>
            </table></div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="card card-indigo">
              <h2 className="text-[24px]">On-chain, public forever</h2>
              <ul className="mt-4 grid gap-2 text-[#E3E1FF]"><li>• Wallet addresses and amounts</li><li>• A hash of the invoice number</li><li>• The hospital&apos;s name and registration number</li><li>• Bill status: pending, confirmed, settled, refunding</li></ul>
            </div>
            <div className="card">
              <h2 className="text-[24px]">Never on-chain</h2>
              <ul className="mt-4 grid gap-2 text-muted"><li>• Patient names and diagnoses</li><li>• Bill images</li><li>• Phone numbers and emails</li><li>• Anything a family didn&apos;t approve</li></ul>
            </div>
          </div>

          <div className="prose-page">
            <h2>How we handle personal data</h2>
            <p>Kenya&apos;s Data Protection Act 2019 treats health information as sensitive personal data, and we design for that. Bill images are stored in a private bucket, shown only to the family and the hospital named on the bill, and deleted 30 days after the bill settles or is refunded.</p>
            <p>To read a bill, we send the image to the Claude API. To verify a hospital, we search public facility registers with Firecrawl, using only the facility name. Neither receives donor data.</p>
            <h2>What protects against fraud</h2>
            <ul>
              <li><b>Fake or edited bills:</b> automated checks flag inconsistencies, and the hospital must confirm the bill before any money can reach it.</li>
              <li><b>The same bill twice:</b> each escrow is keyed to the invoice, so a duplicate is rejected by the program.</li>
              <li><b>Fake hospitals:</b> only hospitals we verify against public registers can receive bills.</li>
              <li><b>A compromised hospital wallet:</b> the admin can switch the hospital off, blocking new releases.</li>
            </ul>
            <h2>Report a fake fundraiser</h2>
            <p>Every bill page has a “Report this fundraiser” link. You can also open an issue on <Link href="/developers">GitHub</Link>.</p>
          </div>
        </div>
      </section>
    </>
  );
}
