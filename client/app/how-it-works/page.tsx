import Link from "next/link";
import { PageHero } from "@/components/PageHero";
import { JsonLd, breadcrumbSchema, pageMeta } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata = pageMeta({
  title: "How it works: from a hospital bill to a cleared bill",
  description: "Six steps from photographing a hospital bill to the hospital being paid, and what happens on the Solana blockchain at each step.",
  path: "/how-it-works",
});

const steps = [
  { title: "Snap the bill", see: "The family photographs the hospital bill and signs in with Google or a Solana wallet.", chain: "Nothing yet. The image is stored privately, never on-chain." },
  { title: "We read and check it", see: "ClearMyBill reads the hospital, invoice number, total and line items, and flags anything that doesn't add up. The family corrects what's wrong.", chain: "Nothing yet. Only a hash of the invoice number will go on-chain." },
  { title: "Lock the bill", see: "The family confirms the hospital from our verified registry and publishes the fundraiser.", chain: "create_bill opens an escrow keyed to the invoice hash. A second fundraiser for the same invoice is rejected." },
  { title: "The hospital confirms", see: "The hospital's finance team checks the invoice against its own records and confirms it.", chain: "confirm_bill, signed by the hospital's own wallet. The bill page shows \"Confirmed by the hospital\"." },
  { title: "Share one link", see: "Friends and family open the link on WhatsApp and give USDC from anywhere.", chain: "contribute moves USDC into the escrow and records each donor's total. Gifts are capped at what's still owed." },
  { title: "The hospital is paid", see: "The hospital releases the funds whenever money is in the escrow. The bill page shows \"Bill cleared\".", chain: "release can only send to the hospital's registered payout wallet. If the bill is never confirmed, claim_refund returns each gift." },
];

const howTo = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: "How to fundraise for a hospital bill with ClearMyBill",
  description: "From a photo of the bill to the hospital being paid directly.",
  totalTime: "PT10M",
  step: steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.title, text: s.see, url: `${SITE.url}/how-it-works#step-${i + 1}` })),
};

export default function HowItWorks() {
  return (
    <>
      <JsonLd data={[howTo, breadcrumbSchema([{ name: "Home", path: "/" }, { name: "How it works", path: "/how-it-works" }])]} />
      <PageHero
        eyebrow="How it works"
        title={<>From a bill to <span className="hl">cleared</span> in six steps.</>}
        lead="Every step has two sides: what you see in the app, and what the Solana program does underneath. Here are both."
        answer={{ q: "How does ClearMyBill work?", a: "A family photographs a hospital bill. ClearMyBill reads and checks it, then opens an escrow on Solana keyed to that invoice. The hospital confirms the bill with its own wallet. Donors give USDC through a shared link. The hospital releases the money straight to its payout wallet, or donors are refunded if it never confirms." }}
      />

      <section className="pb-[clamp(32px,4vw,56px)]">
        <div className="wrap">
          <div className="mb-4 hidden grid-cols-[80px_1fr_1fr] gap-6 px-6 text-sm font-bold uppercase tracking-[0.08em] text-muted md:grid">
            <span /> <span>What you see</span> <span>What happens on-chain</span>
          </div>
          <ol className="grid gap-4">
            {steps.map((s, i) => (
              <li key={s.title} id={`step-${i + 1}`} className="grid gap-4 rounded-[var(--radius-l)] border border-line p-6 md:grid-cols-[80px_1fr_1fr] md:gap-6 md:p-8">
                <span className="grid size-14 place-items-center rounded-full bg-lime text-xl font-extrabold text-ink">{i + 1}</span>
                <div>
                  <h2 className="text-[clamp(22px,2vw,28px)]">{s.title}</h2>
                  <p className="mt-3 text-[17px] text-muted">{s.see}</p>
                </div>
                <p className="rounded-[var(--radius-m)] bg-surface p-5 text-[15px]">
                  <span className="mono mb-2 block text-xs font-bold uppercase tracking-wider text-indigo-text">On-chain</span>
                  {s.chain}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section band-ink">
        <div className="wrap">
          <p className="eyebrow text-center">The bill&apos;s life</p>
          <h2 className="mx-auto max-w-[20ch] text-center">Every bill ends cleared or refunded. Never anywhere else.</h2>
          <div className="mt-12 grid gap-4 md:grid-cols-4">
            {[
              ["Pending", "Open for gifts. Waiting for the hospital to confirm.", "bg-white/10"],
              ["Confirmed", "The hospital said it's real. Gifts can now be released to it.", "bg-indigo"],
              ["Settled", "Fully paid to the hospital. Bill cleared.", "bg-lime text-ink"],
              ["Refunding", "Cancelled or expired unconfirmed. Donors claim their gifts back.", "bg-white/10"],
            ].map(([name, text, cls]) => (
              <div key={name} className={`rounded-[var(--radius-m)] p-6 ${cls}`}>
                <p className="mono text-sm font-bold">{name}</p>
                <p className="mt-3 text-[15px] opacity-90">{text}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 text-[#C9C9D6]">Pending → Confirmed → Settled is the happy path. Pending → Refunding happens if the family cancels, or the deadline passes before the hospital confirms.</p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="band rounded-[var(--radius-l)] px-6 py-[clamp(48px,7vw,88px)] text-center">
          <h2>Ready when you are.</h2>
          <div className="btn-row center mt-8">
            <Link href="/sign-up" className="btn btn-lime">Start a fundraiser</Link>
            <Link href="/developers" className="btn btn-ghost">Read the program</Link>
          </div>
          </div>
        </div>
      </section>
    </>
  );
}
