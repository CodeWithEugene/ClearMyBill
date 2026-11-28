import { ALL_FAQS, SITE, strip } from "./site";

const PAGES: [string, string, string][] = [
  ["/how-it-works", "How it works", "Six steps from a photo of the bill to the hospital being paid, and what happens on Solana at each one."],
  ["/families", "For families", "What you need to start a fundraiser, how long it takes, and what stays private."],
  ["/donors", "For donors", "Why a gift can only reach the hospital or come back to you, and how to give from abroad."],
  ["/hospitals", "For hospitals", "How hospitals join the registry, confirm bills and receive funds directly."],
  ["/transparency", "Transparency", "Totals held, released and refunded, read from the Solana program, and every verified hospital's payout wallet."],
  ["/developers", "Developers", "The Anchor program's accounts, instructions and events, and the public read-only API."],
  ["/trust", "Security and privacy", "Who can move money, what goes on-chain and how personal data is handled."],
  ["/faq", "FAQ", "Answers for families, donors and hospitals."],
];

export function llmsTxt(full: boolean) {
  const lines = [
    `# ${SITE.name}`,
    "",
    `> ${SITE.description}`,
    "",
    "ClearMyBill is an open-source hackathon prototype built in Nairobi for the Dev3pack Global Hackathon 2026. It runs on Solana devnet, so no real money moves yet.",
    "",
    "## Key facts",
    "- Each hospital bill gets its own escrow on Solana, keyed to a hash of the hospital and invoice number, so one bill can't be fundraised twice.",
    "- Funds can only leave the escrow to the hospital's registered payout wallet (after the hospital confirms the bill) or back to each donor (if it is cancelled or expires unconfirmed).",
    "- Donors give USDC from anywhere; they can sign in with Google (Pollar wallet, no seed phrase) or use Phantom or Solflare.",
    "- Bills are read and checked with the Claude API; hospitals are checked against public registers with Firecrawl.",
    "- No patient names, diagnoses or bill images are stored on-chain. Bill images are deleted 30 days after a bill settles.",
    "- Free for families and donors.",
    "",
    "## Pages",
    ...PAGES.map(([p, t, d]) => `- [${t}](${SITE.url}${p}): ${d}`),
    "",
    "## Source",
    `- [GitHub repository](${SITE.repo}): MIT licence`,
  ];
  if (full) {
    lines.push("", "## Questions and answers", "");
    for (const f of ALL_FAQS) lines.push(`### ${f.q}`, "", strip(f.a), "");
  }
  return lines.join("\n") + "\n";
}
