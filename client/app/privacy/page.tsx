import { PageHero } from "@/components/PageHero";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Privacy policy",
  description: "What personal data ClearMyBill collects, why, where it is stored, who it is shared with, how long it is kept and your rights under Kenya's Data Protection Act 2019.",
  path: "/privacy",
});

export default function Privacy() {
  return (
    <>
      <PageHero eyebrow="Legal" title="Privacy policy" lead="Last updated 28 November 2026. ClearMyBill is a hackathon prototype on Solana devnet." />
      <section className="pb-[clamp(64px,9vw,128px)]">
        <div className="wrap prose-page">
          <h2 className="!mt-0">What we collect</h2>
          <ul>
            <li><b>Account:</b> your wallet address, and the email Google shares if you sign in with Google.</li>
            <li><b>Fundraisers:</b> the bill image you upload, the details read from it (with the patient&apos;s name masked), and the story you approve.</li>
            <li><b>Hospitals:</b> facility name, registration number, county, contact email and payout wallet.</li>
            <li><b>Reports:</b> the reason you give and a hashed IP address to stop abuse.</li>
          </ul>
          <h2>Why</h2>
          <p>To run fundraisers, check bills, verify hospitals, prevent fraud and answer your questions. We don&apos;t sell data or use it for advertising.</p>
          <h2>What is public</h2>
          <p>Blockchain transactions are public and permanent: wallet addresses, amounts, a hash of the invoice number, and the hospital&apos;s name. Bill pages show the hospital, the amounts and the story you approve. Patient names, diagnoses and bill images are never public or on-chain.</p>
          <h2>Who we share it with</h2>
          <ul>
            <li>Anthropic (Claude API), to read bill images.</li>
            <li>Firecrawl, to search public registers by facility name only.</li>
            <li>Neon, which hosts our database, including private bill images.</li>
            <li>Pollar, if you sign in with Google to get a wallet.</li>
            <li>Vercel, which hosts the site.</li>
          </ul>
          <h2>How long we keep it</h2>
          <p>Bill images are deleted 30 days after a bill settles or is refunded. Other records are kept while the prototype runs and deleted when it ends, unless the law requires otherwise.</p>
          <h2>Your rights</h2>
          <p>Under Kenya&apos;s Data Protection Act 2019 you can ask to see, correct or delete your personal data, and object to how it&apos;s used. Open an issue on our GitHub repository to reach us. Data written to the blockchain can&apos;t be deleted.</p>
        </div>
      </section>
    </>
  );
}
