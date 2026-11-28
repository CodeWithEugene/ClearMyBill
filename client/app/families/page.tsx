import Link from "next/link";
import { Faq } from "@/components/Faq";
import { PhoneBill } from "@/components/PhoneBill";
import { JsonLd, breadcrumbSchema, faqSchema, pageMeta } from "@/lib/seo";
import { FAQ } from "@/lib/site";

export const metadata = pageMeta({
  title: "For families: fundraise for a hospital bill donors trust",
  description: "Start a hospital bill fundraiser in minutes with a photo of the bill. Donors see the money can only reach the hospital, so they give with confidence.",
  path: "/families",
});

export default function Families() {
  return (
    <>
      <JsonLd data={[faqSchema(FAQ.families), breadcrumbSchema([{ name: "Home", path: "/" }, { name: "For families", path: "/families" }])]} />

      <section className="pt-[clamp(56px,8vw,112px)]">
        <div className="wrap grid-2">
          <div>
            <p className="eyebrow">For families</p>
            <h1 className="max-w-[14ch]">A fundraiser people <span className="hl">believe</span>.</h1>
            <p className="lead mt-6">When a loved one is in hospital, you shouldn&apos;t have to prove you&apos;re honest. ClearMyBill proves it for you: the bill is checked, the hospital confirms it, and the money can only go to the hospital.</p>
            <div className="btn-row mt-8">
              <Link href="/sign-up" className="btn btn-primary">Start a fundraiser</Link>
              <Link href="/how-it-works" className="btn btn-ghost">How it works</Link>
            </div>
            <p className="answer mt-10"><strong>How do I fundraise for a hospital bill in Kenya?</strong>Photograph the bill, sign in to ClearMyBill with Google, check the details we read, and share the link in your WhatsApp groups. The hospital confirms the bill, and every gift goes straight to it.</p>
          </div>
          <div className="pb-8"><PhoneBill confirmed={false} raised={640.25} /></div>
        </div>
      </section>

      <section className="section">
        <div className="wrap grid gap-5 md:grid-cols-3">
          {[
            ["What you need", ["A photo or PDF of the hospital bill", "A phone or laptop", "A Google account or a Solana wallet"]],
            ["What takes time", ["Upload and check: about 3 minutes", "Hospital confirmation: when its finance team reviews it", "Donations: as fast as your people share"]],
            ["What you never do", ["Handle the donations yourself", "Prove who you are to every donor", "Pay a fee to ClearMyBill"]],
          ].map(([title, items]) => (
            <div key={title as string} className="card">
              <h2 className="text-[22px]">{title}</h2>
              <ul className="mt-5 grid gap-3">
                {(items as string[]).map((i) => <li key={i} className="flex gap-3"><span className="font-extrabold text-indigo-text">✓</span><span>{i}</span></li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="section band-surface">
        <div className="wrap">
          <p className="eyebrow">Your privacy</p>
          <h2 className="max-w-[20ch]">Donors see the bill is real. Not your medical history.</h2>
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            <div className="card bg-canvas">
              <h3>Public on your bill page</h3>
              <ul className="mt-4 grid gap-2 text-muted">
                <li>• The hospital and its verified badge</li><li>• The amount owed, raised and paid</li><li>• The story you write and approve</li><li>• A masked name, if you allow it</li>
              </ul>
            </div>
            <div className="card card-ink">
              <h3>Never public, never on-chain</h3>
              <ul className="mt-4 grid gap-2 text-[#C9C9D6]">
                <li>• The bill image (private, deleted 30 days after the bill settles)</li><li>• The patient&apos;s full name</li><li>• Any diagnosis: we never ask for one</li><li>• Your phone number or email</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2 className="center text-center">Questions from families</h2>
          <Faq items={FAQ.families} />
        </div>
      </section>
    </>
  );
}
