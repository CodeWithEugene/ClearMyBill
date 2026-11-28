import { PageHero } from "@/components/PageHero";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Terms",
  description: "The terms for using the ClearMyBill prototype on Solana devnet, plus image credits.",
  path: "/terms",
});

export default function Terms() {
  return (
    <>
      <PageHero eyebrow="Legal" title="Terms" lead="Last updated 28 November 2026." />
      <section className="pb-[clamp(64px,9vw,128px)]">
        <div className="wrap prose-page">
          <h2 className="!mt-0">1. A prototype</h2>
          <p>ClearMyBill is a hackathon prototype running on Solana devnet, a test network. Tokens on devnet have no value, and no real money moves. ClearMyBill is not a licensed payment, fundraising or financial service. Nothing here is financial advice.</p>
          <h2>2. Your responsibilities</h2>
          <p>Only fundraise for bills that are real and yours (or your family&apos;s) to raise for. Don&apos;t upload anyone&apos;s medical details without their consent. Keep your wallet and sign-in secure: blockchain transactions can&apos;t be reversed.</p>
          <h2>3. Hospitals</h2>
          <p>Hospitals confirm only invoices that match their records, and keep control of their payout wallet. Confirming a bill is a statement that the invoice is genuine.</p>
          <h2>4. Open source</h2>
          <p>The code is published under the MIT licence. You use it at your own risk; it comes without warranty.</p>
          <h2>5. Changes</h2>
          <p>We may change these terms as the prototype develops. The date at the top shows the latest version.</p>
          <h2 id="credits">6. Image credits</h2>
          <p>
            The Nairobi skyline in the site footer is adapted from{" "}
            <a href="https://commons.wikimedia.org/wiki/File:Nairobi_skyline_from_Gem_Hotel.jpg">Nairobi skyline from Gem Hotel</a> by Daniel Case,{" "}
            <a href="https://commons.wikimedia.org/wiki/File:Nairobi_City_County_Skyline.jpg">Nairobi City County Skyline</a> by Antony Trivet and{" "}
            <a href="https://commons.wikimedia.org/wiki/File:Nairobi_skyline_from_Uhuru_Park.jpg">Nairobi skyline from Uhuru Park</a> by Ephymbaya, all licensed{" "}
            <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. The adapted skyline is shared under the same licence.
          </p>
        </div>
      </section>
    </>
  );
}
