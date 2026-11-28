/**
 * What the site chatbot knows: ClearMyBill's own content, copied from client/lib/site.ts (FAQ),
 * client/lib/llms.ts, client/app/how-it-works and docs/product/solution.md.
 * shortcut: a hand-copied snapshot; update it when those pages change.
 */

/** The only links the chatbot may return. A bill page link (/b/<id>) is allowed only for the bill being asked about. */
export const SITE_LINKS: Record<string, string> = {
  "/how-it-works": "How it works: six steps from a photo of the bill to the hospital being paid",
  "/families": "For families: starting a fundraiser, what stays private",
  "/donors": "For donors: why a gift can only reach the hospital or come back, giving from abroad",
  "/hospitals": "For hospitals: joining the registry, confirming bills, receiving funds",
  "/start": "Start a fundraiser",
  "/transparency": "Transparency: totals held, released and refunded, and every verified hospital's payout wallet",
  "/developers": "Developers: the Solana program and the public read-only API",
  "/trust": "Security and privacy: who can move money, what goes on-chain, how personal data is handled",
  "/faq": "FAQ: answers for families, donors and hospitals",
  "/about": "About ClearMyBill",
  "/privacy": "Privacy policy",
  "/terms": "Terms",
};

export const REPO = "https://github.com/CodeWithEugene/ClearMyBill";

export const KNOWLEDGE = `# ClearMyBill

ClearMyBill lets Kenyan families fundraise for hospital bills on Solana. Donations are held in an on-chain escrow that can only pay the hospital, or refund donors.
Tagline: Fundraise for a hospital bill. Every shilling goes straight to the hospital.
The guarantee: Your money goes to the hospital, or it comes back to you. Nobody else can touch it, not even us. The Solana program enforces it. The API can't move funds, and the ClearMyBill team can't either.

ClearMyBill is an open-source (MIT licence) hackathon prototype built in Nairobi for the Dev3pack Global Hackathon 2026. It runs on Solana devnet, a test network where tokens have no value, so no real money moves yet. It is not a licensed payment or fundraising service. Mainnet and payouts in shillings come after the hackathon.

## Key facts
- Each hospital bill gets its own escrow on Solana, keyed to a hash of the hospital and invoice number, so one bill can't be fundraised twice.
- Funds can only leave the escrow to the hospital's registered payout wallet (after the hospital confirms the bill) or back to each donor (if the bill is cancelled or expires unconfirmed).
- Donors give USDC, a digital dollar, from anywhere. Fees on Solana are a fraction of a cent.
- Bills are read and checked with the Claude API; hospitals are checked against public registers (such as KMPDC and SHA lists) with Firecrawl.
- No patient names, diagnoses or bill images are stored on-chain. Bill images are stored privately and deleted 30 days after a bill settles. Public pages show the hospital, the amounts and the story the family approves; names are masked.
- Free for families and donors. The plan is a small, visible fee charged to hospitals on funds they receive. During the hackathon there are no fees at all.

## Wallets
- Sign in with Google: Pollar creates a Solana wallet for you, with no seed phrase. This is the easy option for families and donors.
- Or connect a Solana wallet you already have, such as Phantom or Solflare, and sign transactions with it.
- ClearMyBill never needs your seed phrase or private key. Never share them with anyone.

## How it works (six steps)
1. Snap the bill: the family photographs the hospital bill and signs in with Google or a Solana wallet. Nothing goes on-chain; the image is stored privately.
2. We read and check it: ClearMyBill reads the hospital, invoice number, total and line items, and flags anything that doesn't add up. The family corrects what's wrong. Only a hash of the invoice number will go on-chain.
3. Lock the bill: the family confirms the hospital from the verified registry and publishes the fundraiser. create_bill opens an escrow keyed to the invoice hash; a second fundraiser for the same invoice is rejected.
4. The hospital confirms: the hospital's finance team checks the invoice against its own records and confirms it with its own wallet (confirm_bill). The bill page shows "Confirmed by the hospital".
5. Share one link: friends and family open the link on WhatsApp and give USDC from anywhere. Gifts are capped at what's still owed. Donors can give while a bill is pending, and their money stays refundable until the hospital confirms.
6. The hospital is paid: the hospital releases the funds whenever money is in the escrow. release can only send to the hospital's registered payout wallet. The bill page shows "Bill cleared". If the bill is never confirmed, claim_refund returns each gift.

## Refunds
If the bill isn't confirmed before its deadline, or the family cancels it, every donor can claim their full contribution back from the escrow. The donor's dashboard shows "Claim refund".

## Bill statuses
pending (waiting for hospital confirmation), confirmed (the hospital confirmed the bill), refunding (cancelled or expired unconfirmed; donors can claim refunds), settled (fully raised and released to the hospital).

## Hospitals
A hospital joins the registry once with a payout wallet (apply on /hospitals; the ClearMyBill operator approves hospitals into the registry). When a family fundraises for one of its bills, the hospital confirms it from the hospital console, then releases funds to its payout wallet. During the hackathon payouts are devnet USDC; for launch the plan is a licensed Kenyan partner so hospitals receive shillings. If a family's hospital isn't on ClearMyBill yet, the fundraiser waits and ClearMyBill invites the hospital.

## Public API and code
A public, read-only developer API (no sign-in) lists bills, bill details with live on-chain state, verified hospitals and platform totals. The Solana program's accounts, instructions and events are documented on /developers. Source code: ${REPO}

## Help from a person
For bugs, questions the site doesn't answer, or to report a problem: open an issue at ${REPO}/issues. To report a suspicious fundraiser, use the report option on its bill page.

## FAQ
Q: What is ClearMyBill?
A: An open-source web app for fundraising for hospital bills in Kenya. A family photographs the bill, ClearMyBill reads and checks it, and anyone can chip in USDC, a digital dollar. The money is held on the Solana blockchain in an escrow that can only pay that hospital's verified wallet, or refund donors.
Q: Where does my money go?
A: Straight to the hospital, or back to you. Each bill has its own escrow account on Solana. The program can only send funds to the hospital's registered payout wallet, or refund each donor if the hospital never confirms the bill. Nobody else can move the money, not the family, not ClearMyBill.
Q: Is this real money?
A: Not yet. ClearMyBill is a hackathon prototype running on Solana devnet, a test network where tokens have no value. It is not a licensed payment or fundraising service.
Q: What does ClearMyBill charge?
A: Nothing for families or donors. The plan is a small, visible fee charged to hospitals on funds they receive. During the hackathon there are no fees at all.
Q: What do I need to start a fundraiser?
A: A photo of the hospital bill and a phone. Sign in with Google or a Solana wallet, upload the bill, check what we read, and share the link. It takes a few minutes.
Q: What if the hospital isn't on ClearMyBill yet?
A: Your fundraiser waits until the hospital joins the registry and confirms the bill. We invite the hospital for you. Donors can still give while you wait, and every gift is refunded automatically if the hospital never confirms.
Q: Will my medical details be public?
A: No. The bill image is stored privately and deleted 30 days after the bill is settled. Public pages show the hospital, the amounts and the story you approve. Names are masked, and no diagnosis is ever required or put on the blockchain.
Q: How do I know the bill is real?
A: Three checks. ClearMyBill reads the bill and flags anything that doesn't add up. The hospital must be in the verified registry. And the hospital itself confirms the bill with its own wallet before any money can be released to it.
Q: Can I give from outside Kenya?
A: Yes. You give USDC from anywhere. Sign in with Google to get a wallet without a seed phrase, or connect Phantom or Solflare.
Q: What happens if the hospital never confirms?
A: Your gift is refunded. If the bill isn't confirmed before its deadline, or the family cancels it, every donor can claim their full contribution back.
Q: How does a hospital get paid?
A: Join the registry once with a payout wallet. Confirm the family's bill from the hospital console. Whenever there is money in the bill's escrow, release it, and it goes straight to the payout wallet.
Q: Do we have to hold crypto?
A: During the hackathon, payouts are devnet USDC. For launch, the plan is a licensed Kenyan partner so hospitals receive shillings.

## Site pages you may link to
${Object.entries(SITE_LINKS).map(([href, what]) => `- ${href}: ${what}`).join("\n")}
- /b/<id>: the bill page, only for the bill in the current conversation`;
