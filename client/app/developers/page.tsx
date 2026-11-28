import { JsonLd, breadcrumbSchema, pageMeta } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata = pageMeta({
  title: "For developers: the ClearMyBill program and API",
  description: "Open-source Anchor program on Solana for hospital bill escrows: account model, instructions, events, a public read-only API and code samples.",
  path: "/developers",
});

const accounts = [
  ["Config", '["config"]', "Admin key and the accepted USDC mint"],
  ["Facility", '["facility", authority]', "Hospital wallet, payout account, registration reference, verified flag"],
  ["Bill", '["bill", invoice_hash]', "Requester, facility, target, raised, released, refunded, deadline, status"],
  ["Vault", '["vault", bill]', "USDC token account owned by the Bill PDA"],
  ["Contribution", '["contribution", bill, donor]', "A donor's running total and refund flag"],
];

const instructions = [
  ["initialize", "admin", "Sets the admin and the USDC mint"],
  ["register_facility", "admin", "Adds a hospital and its payout account"],
  ["set_facility_verified", "admin", "Switches a hospital on or off"],
  ["create_bill", "requester", "Opens an escrow for a verified hospital, one per invoice hash"],
  ["confirm_bill", "hospital", "The hospital attests the invoice is real"],
  ["contribute", "donor", "USDC into the vault, capped at what's still owed"],
  ["release", "hospital", "The vault balance to the hospital's payout account, and nowhere else"],
  ["cancel_bill", "requester", "Closes an unconfirmed bill and opens refunds"],
  ["claim_refund", "donor", "Returns a contribution from a cancelled or expired bill"],
];

const tech = {
  "@context": "https://schema.org",
  "@type": "TechArticle",
  headline: "The ClearMyBill program and API",
  about: "Solana escrow program for hospital bill fundraising",
  url: `${SITE.url}/developers`,
  isAccessibleForFree: true,
  codeRepository: SITE.repo,
};

export default function Developers() {
  return (
    <>
      <JsonLd data={[tech, breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Developers", path: "/developers" }])]} />

      <section className="band-ink py-[clamp(56px,8vw,112px)]">
        <div className="wrap text-center">
          <p className="eyebrow">For developers</p>
          <h1 className="mx-auto max-w-[16ch]">Read it. Audit it. <span className="hl">Build on it.</span></h1>
          <p className="lead center mt-6">ClearMyBill is open source under MIT. The money rules live in one Anchor program on Solana. Everything else, from the app to the API, is a convenience on top.</p>
          <div className="btn-row center mt-8">
            <a href={SITE.repo} className="btn btn-lime" rel="noopener">View on GitHub</a>
            <a href="#api" className="btn btn-ghost">Public API</a>
          </div>
          <dl className="mt-12 grid gap-4 text-left md:grid-cols-3">
            <div className="rounded-[var(--radius-m)] bg-white/10 p-5"><dt className="text-sm text-[#A1A1B0]">Program ID (devnet)</dt><dd className="mono m-0 mt-1 break-all font-bold">{SITE.programId || "Deploying to devnet"}</dd></div>
            <div className="rounded-[var(--radius-m)] bg-white/10 p-5"><dt className="text-sm text-[#A1A1B0]">Framework</dt><dd className="m-0 mt-1 font-bold">Anchor (Rust) + SPL Token</dd></div>
            <div className="rounded-[var(--radius-m)] bg-white/10 p-5"><dt className="text-sm text-[#A1A1B0]">IDL</dt><dd className="m-0 mt-1 font-bold"><a href={`${SITE.repo}/tree/main/server`} className="text-lime" rel="noopener">server/target/idl</a></dd></div>
          </dl>
        </div>
      </section>

      <section className="pb-[clamp(64px,9vw,128px)] pt-[clamp(32px,4vw,56px)]">
        <div className="wrap grid grid-cols-1 gap-16">
          <p className="answer"><strong>How does the ClearMyBill escrow work on Solana?</strong>Each bill is a program-derived account seeded by a hash of the hospital and invoice number, with a USDC vault the bill account owns. Funds can only leave the vault through <code className="mono">release</code>, to the hospital&apos;s registered payout account, or <code className="mono">claim_refund</code>, back to the original donor. The admin can register hospitals but has no path to move funds.</p>

          <div>
            <h2 className="text-[clamp(26px,2.6vw,36px)]">Account model</h2>
            <div className="table-wrap mt-6"><table>
              <thead><tr><th scope="col">Account</th><th scope="col">Seeds</th><th scope="col">Holds</th></tr></thead>
              <tbody>{accounts.map(([a, s, h]) => <tr key={a}><td className="font-bold">{a}</td><td className="mono text-sm">{s}</td><td>{h}</td></tr>)}</tbody>
            </table></div>
          </div>

          <div>
            <h2 className="text-[clamp(26px,2.6vw,36px)]">Instructions</h2>
            <div className="table-wrap mt-6"><table>
              <thead><tr><th scope="col">Instruction</th><th scope="col">Signer</th><th scope="col">Does</th></tr></thead>
              <tbody>{instructions.map(([i, s, d]) => <tr key={i}><td className="mono font-bold">{i}</td><td>{s}</td><td>{d}</td></tr>)}</tbody>
            </table></div>
          </div>

          <div className="grid-2 !items-start">
            <div>
              <h2 className="text-[clamp(26px,2.6vw,36px)]">Read a bill in ten lines</h2>
              <p className="mt-4 text-muted">Derive the Bill address from the invoice hash and fetch it with the IDL-generated client.</p>
              <h3 className="mt-10">Events</h3>
              <p className="mt-3 text-muted">For indexers: <span className="mono text-sm">BillCreated</span>, <span className="mono text-sm">BillConfirmed</span>, <span className="mono text-sm">Contributed</span>, <span className="mono text-sm">Released</span>, <span className="mono text-sm">BillCancelled</span>, <span className="mono text-sm">RefundClaimed</span>.</p>
            </div>
            <pre className="code m-0"><code>
<span className="k">import</span> {"{ Program }"} <span className="k">from</span> <span className="s">&quot;@coral-xyz/anchor&quot;</span>;{"\n"}
<span className="k">import</span> idl <span className="k">from</span> <span className="s">&quot;./clearmybill.json&quot;</span>;{"\n\n"}
<span className="c">{"// sha256(facility pubkey + normalised invoice no.)"}</span>{"\n"}
<span className="k">const</span> [bill] = PublicKey.findProgramAddressSync({"\n"}
{"  "}[Buffer.from(<span className="s">&quot;bill&quot;</span>), invoiceHash], program.programId{"\n"}
);{"\n"}
<span className="k">const</span> b = <span className="k">await</span> program.account.bill.fetch(bill);{"\n"}
console.log(b.raised, b.released, b.status);
            </code></pre>
          </div>

          <div id="api" className="grid-2 !items-start scroll-mt-24">
            <div>
              <h2 className="text-[clamp(26px,2.6vw,36px)]">Public API</h2>
              <p className="mt-4 text-muted">Read-only, no key, 60 requests a minute. Personal data is never returned.</p>
              <ul className="mt-6 grid gap-2">
                {["GET /api/v1/bills", "GET /api/v1/bills/:id", "GET /api/v1/facilities", "GET /api/v1/stats"].map((r) => <li key={r} className="mono rounded-xl bg-surface px-4 py-3 text-sm font-bold">{r}</li>)}
              </ul>
            </div>
            <pre className="code m-0"><code>
<span className="k">curl</span> {SITE.url}/api/v1/stats{"\n\n"}
{"{"}{"\n"}
{"  "}<span className="s">&quot;heldUsdc&quot;</span>: 1240.5,{"\n"}
{"  "}<span className="s">&quot;releasedUsdc&quot;</span>: 8810.0,{"\n"}
{"  "}<span className="s">&quot;refundedUsdc&quot;</span>: 75.0,{"\n"}
{"  "}<span className="s">&quot;billsCreated&quot;</span>: 14,{"\n"}
{"  "}<span className="s">&quot;billsSettled&quot;</span>: 6{"\n"}
{"}"}{"\n"}
<span className="c">{"// sample response shape"}</span>
            </code></pre>
          </div>

          <div className="card card-lime">
            <h2 className="text-center text-[clamp(24px,2.4vw,32px)]">Ideas to build</h2>
            <ul className="mt-5 grid gap-3 md:grid-cols-3">
              <li className="rounded-2xl bg-indigo p-5 text-white"><b>WhatsApp bot</b><p className="mt-1">Posts progress to the family group each time a gift lands.</p></li>
              <li className="rounded-2xl bg-indigo p-5 text-white"><b>Hospital export</b><p className="mt-1">Reconciles releases with the hospital&apos;s billing system.</p></li>
              <li className="rounded-2xl bg-indigo p-5 text-white"><b>Indexer</b><p className="mt-1">Streams program events into analytics for donors and press.</p></li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
