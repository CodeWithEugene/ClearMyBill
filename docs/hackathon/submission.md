# Submission copy

Everything we paste into the Dev3pack submission form, the demo video script, and answers for judges. Form fields and rules: [README.md](README.md). Tracks: [tracks.md](tracks.md). Final checks: [submission-checklist.md](submission-checklist.md).

## 1. Form fields

### Project name

ClearMyBill

### One-liner (107 of 120 characters)

> Hospital bill fundraisers on Solana. Donors give USDC; the escrow can only pay the hospital or refund them.

### Category

DeFi (Others if DeFi isn't offered).

### Built during the hackathon

Yes. Everything in the repository was written between 27 and 29 November 2026.

### Program address (Solana devnet)

`EdW819gsRvpXcGXN4wyTZuMqL47uUqxBuEm9cH4NHQq`

### Hub

Dev3pack Build Station (Nairobi)

### Description (299 of 300 words)

> In Kenya, a family that can't pay a hospital bill often raises the money through a WhatsApp harambee: a photo of the bill and a personal M-Pesa number. Donors can't see whether the money reached the hospital. Fake appeals with stolen photos circulate, and nothing stops the same bill being fundraised twice.
>
> ClearMyBill makes one promise: your money goes to the hospital, or it comes back to you. Nobody else can touch it, not even us.
>
> How it works. The family photographs the bill. Claude reads the hospital, invoice number, date, total and line items, and the app flags problems, such as line items that don't add up. The family picks the hospital from our on-chain registry, and Firecrawl looks for it on public Kenyan health registers. The family signs `create_bill`, which opens a USDC escrow keyed to a hash of the hospital and invoice number, so the same bill can't be listed twice. Donors give USDC from a wallet. The hospital confirms the bill with its own wallet and releases the money. The program sends it only to the hospital's registered payout account. If the hospital never confirms by the deadline, each donor claims a refund.
>
> Why Solana. Stablecoin transfers settle in seconds for a fraction of a cent, so small gifts from abroad are worth sending. The rule about where money can go lives in an Anchor program, not on our server. Our API holds no key that can move funds.
>
> What's live. The program is on devnet with tests for every money rule. The web app, public API, hospital console and live transparency page run at clearmybill.codewitheugene.top with two demo hospitals. An AI assistant answers donors' questions from each bill's live escrow state, in English or Kiswahili. It's a devnet prototype: no real money moves.

### Demo video link

https://youtu.be/OHufyuUgaT0 (1:54, under the 2:00 limit)

### Live demo link

https://clearmybill.codewitheugene.top

### Repository

https://github.com/CodeWithEugene/ClearMyBill

### Tech stack

- Solana devnet, Rust, Anchor, SPL Token (Circle devnet USDC)
- TypeScript, Hono, Node 22 (API on Vercel)
- Neon Postgres
- Claude API (`claude-haiku-5-5`): bill reading from photos and PDFs, fundraiser story in English and Kiswahili, "Ask about this bill", and the site assistant
- Firecrawl search: hospital checks against public Kenyan health registers
- Pollar (`@pollar/react`): Google and email sign-in with an embedded Solana wallet
- Phantom and Solflare through Wallet Standard
- Next.js (App Router), Tailwind CSS (client on Vercel)

### Extras worth mentioning (in the description's spare words, the README, or the video)

- **AI on every page:** a chat assistant grounded only in ClearMyBill's content (answers in Kiswahili when asked), and "Ask about this bill" on each bill page, which reads the bill's live escrow state from Solana.
- **Accessibility:** a panel on every page (text size, high contrast, pause animations, underline links, readable spacing, theme), saved and applied before the page paints. Lighthouse accessibility, SEO and best practices score 100 on the pages tested.
- **Kiswahili homepage** at `/sw`, with hreflang so search engines pair it with the English page.
- **Sourced problem statement:** 15 verified sources in `docs/product/problem.md` (High Court rulings on detaining patients and bodies, FinAccess 2024, CBK remittances, SHA claims).
- **Live transparency:** totals held, released and refunded are read from the program's accounts on devnet, not from our database.
- **Quality:** 58 API tests, 24 program tests, client tests; one command runs every check locally (`scripts/check.sh`). Security review of the program in `docs/architecture/program-security-review.md`.
- **Founder fit:** built by Eugene Mutembei, Assistant Research and Technical Officer at AHADI and CTO of MediBora (award-winning AI maternal health), who also built MediTrust, a health-financing gateway on openIMIS.

### Partner tracks to tick

| Track | How we qualify |
|---|---|
| DeFi | Conditional stablecoin payments: a per-bill USDC escrow with programmable release to one payee and donor refunds. |
| Agentic | Claude reads each bill before any money moves and the app flags what doesn't add up; "Ask about this bill" and the site assistant explain a bill's escrow state to donors from live on-chain data before they sign; Solana then enforces where the money can go. |
| Firecrawl | The hospital check searches public Kenyan registers (kmpdc.go.ke, sha.go.ke, health.go.ke) with Firecrawl `search` (`server/api/src/adapters/firecrawl.ts`). |
| Pollar | Pollar's Google and email sign-in creates a Solana wallet for donors with no seed phrase; the README has the required integration section, and the video is under 2:00. |

## 2. Demo video script (1:55)

Target 1:55, under Pollar's 2:00 limit. Screen recording of the live site on devnet, with voice-over. No slides except the opening card.

| Time | Shot | Voice-over | Demo data needed |
|---|---|---|---|
| 0:00–0:10 | A phone showing a WhatsApp message: a blurry bill photo and an M-Pesa number. Cut to the ClearMyBill home page. | "When a Kenyan family can't pay a hospital bill, they share a photo and an M-Pesa number. Donors have to trust that the money reaches the hospital." | A made-up WhatsApp screenshot. No real names or numbers. |
| 0:10–0:28 | `/start`. Upload a bill photo. Claude's reading appears: hospital, invoice number, date, total, line items, one red flag. | "On ClearMyBill, the family snaps the bill. Claude reads it, and the app flags anything that doesn't add up. Here the line items don't match the total, so the family fixes it." | A sample bill image from one of the two demo hospitals, with line items that don't sum to the total. Family wallet (Phantom, devnet) with a little SOL. |
| 0:28–0:40 | The hospital check: Uhai Community Hospital shown as a registry match, with any public register results from Firecrawl. | "They choose the hospital from our on-chain registry. Only verified hospitals, each with one payout account, can receive a bill." | Uhai Community Hospital registered on devnet and in the database. |
| 0:40–0:52 | Story draft, then "Publish". Phantom pops up for `create_bill`; approve. The bill page opens, "Waiting for hospital confirmation". | "They sign one transaction. That opens an escrow tied to this exact invoice. The same bill can't be listed twice." | A fresh invoice number, so `create_bill` doesn't hit an existing bill. |
| 0:52–1:10 | The public bill page from a second browser. Press Give, enter 10 USDC, approve in the donor's wallet. The progress bar and activity feed update. | "Anyone with the link can give. A relative abroad sends USDC, it arrives in seconds, and the gift shows up here with a link to the chain." | Donor wallet with devnet SOL and devnet USDC from faucet.circle.com. |
| 1:10–1:28 | `/hospital` with the hospital's wallet. Confirm the bill, then press Release; approve both. | "The hospital's finance office checks the invoice against its own records, confirms it, and releases what's been raised. Only the hospital's wallet can do this." | Uhai's authority keypair (from `server/scripts/.keys/`) imported into a separate Phantom profile. Use the bill just created, or bill B from `npm run demo` (confirmed, part-funded) to save time. |
| 1:28–1:40 | Click the Explorer link. Solana Explorer, devnet: the release transaction, with the USDC transfer into the hospital's payout account. | "On Solana Explorer you can see the money go from the bill's escrow straight into the hospital's payout account. Nowhere else." | The release transaction from the previous shot. |
| 1:40–1:48 | `/transparency`: verified hospitals, live totals raised and released, read from the program. | "The transparency page reads every bill and hospital from the program, so anyone can audit it." | Bills in Pending, Confirmed and Settled states (`npm run demo` seeds all three). |
| 1:48–1:55 | Home page with the guarantee on screen. Small text: "Devnet prototype. No real money moves." | "Your money goes to the hospital, or it comes back to you. Nobody else can touch it, not even us. ClearMyBill, on Solana." | None. |

Recording notes:

- Record each shot separately and cut. Wallet pop-ups and devnet confirmations take a few seconds; trim the waits.
- Show the devnet badge in the wallet at least once.
- Don't show a full patient name. The app masks it, so keep the original photo off screen after upload.
- If Pollar sign-in is shown, keep it to one second inside the donor shot ("or sign in with Google") and don't imply it signs the contribution. In the current Pollar SDK it can't sign program instructions; we use Phantom or Solflare for that.

## 3. Judge Q&A

**What stops a fake hospital?**
A bill can only be opened for a hospital in the on-chain registry, and only the ClearMyBill admin can add one (`register_facility`). Hospitals apply at `/hospital/apply`, and the admin reviews each application before registering it. The admin can switch a hospital off with `set_facility_verified(false)`, which blocks new bills and releases. The admin cannot move funds out of any vault; the tests prove it.

**What stops a fake or duplicate bill?**
Three things. Claude reads the bill and the app flags problems, such as totals that don't add up, missing invoice numbers, or dates in the future or more than 90 days old. The escrow address comes from a hash of the hospital and the invoice number, so a second fundraiser for the same invoice fails on-chain. And no money reaches anyone until the hospital itself confirms the invoice is real.

**What if the hospital never confirms?**
Every bill has a deadline, between 1 and 60 days, set when it's created. Until the hospital confirms, the money stays refundable. After the deadline, or if the family cancels, each donor calls `claim_refund` and gets back exactly what they gave. The program checks that a refund goes only to the original donor, and only once.

**What happens to money after the hospital confirms?**
It belongs to the hospital. Refunds stop, and the hospital can release whatever has been raised, even if the bill isn't fully covered, because any amount reduces the bill. When releases reach the full target, the bill is marked Settled.

**Why not just use M-Pesa?**
M-Pesa is how money moves in Kenya, and we want it as an on-ramp later. But an M-Pesa fundraiser pays a person, and nothing stops that money going elsewhere. Our rule, "this money can only reach this hospital or go back to the donor", has to be enforced by something nobody controls, including us. A Solana program does that. USDC also lets relatives abroad give in seconds for a fraction of a cent.

**How do hospitals get shillings?**
Not yet. Today the hospital receives USDC in its payout account. Turning USDC into shillings needs a licensed Kenyan off-ramp partner; that is on the roadmap, and so are M-Pesa contributions. We also use a fixed demo exchange rate (KSh 129 per USDC) to set bill targets; a live rate is needed before mainnet.

**Can ClearMyBill take the money?**
No. All money moves through the program, signed by the user's own wallet. The API holds no key that can move funds. The admin can register or switch off hospitals, but has no instruction that touches a vault. Even if our server were compromised, the money could only go to the hospital or back to donors.

**Where does AI fit, and what if Claude gets it wrong?**
Claude (`claude-haiku-5-5`) reads the bill photo into fields and drafts a short story. It never signs anything and never decides where money goes. The family reviews and corrects every field. The red-flag checks are plain code over Claude's reading. The real check is the hospital's own confirmation, which Claude can't fake.

**Is patient data on-chain?**
No. On-chain we store only the invoice hash, amounts, wallets, deadline and status. The patient's name is masked ("J*** K***") before it's saved, and the bill image is kept in a private database column, then deleted 30 days after the fundraiser ends.

**What did you build during the hackathon?**
All of it, between 27 and 29 November: the Anchor program and its tests, the API (bill reading, hospital checks, public read-only API), the web app with the family, donor and hospital flows, the transparency and developer pages, and the devnet seed and demo scripts. Third-party libraries are listed in `package.json` and `Cargo.toml`.

**How does Pollar fit if contributions use Phantom?**
Pollar gives donors who've never used crypto a wallet through Google or email sign-in. In `@pollar/core` 0.12.0, Pollar wallets can sign SOL and SPL transfers but not calls to our program, so contributions, confirmations and releases go through Phantom or Solflare. The screens say why. Details in the README's Pollar section.
