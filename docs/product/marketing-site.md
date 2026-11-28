# Marketing site

The marketing site lives in the same Next.js app as the product (`client/app/(marketing)`), at **https://clearmybill.codewitheugene.top**. Its job is to make a donor trust the guarantee within 10 seconds, and to make a judge understand the product within 30.

## Sitemap

```
/                 Home
/how-it-works     How it works
/families         For families
/donors           For donors
/hospitals        For hospitals
/transparency     Live ledger
/developers       For developers
/trust            Security and privacy
/faq              FAQ
/about            About
/privacy          Privacy policy
/terms            Terms
```

**Header:** How it works · Donors · Hospitals · Developers · Transparency, then a "Start a fundraiser" button.
**Footer:** every page, the GitHub repo, the program ID on Solana Explorer, and "Built at Dev3pack 2026".

## Pages

### `/` Home

1. **Hero.** "Fundraise for a hospital bill. Every shilling goes straight to the hospital." Buttons: "Start a fundraiser" and "See a live bill".
2. **The guarantee**, in one card: "Your money goes to the hospital, or it comes back to you."
3. **The problem**, in three short points: donors can't see where money goes, fake bills, costly giving from abroad.
4. **How it works**, in four steps: snap the bill → hospital confirms → share the link → hospital gets paid.
5. **Live numbers** read from the chain: held in escrow, released to hospitals, refunded, bills cleared.
6. **For each audience**: three cards linking to `/families`, `/donors`, `/hospitals`.
7. **Open and verifiable**: program ID, GitHub link and a link to `/developers`.
8. **FAQ teaser** and a final call to action.

### `/how-it-works`

The six steps from the root README. Each step has two columns: "What you see" and "What happens on-chain". Ends with the bill lifecycle diagram.

### `/families`

What you need (a photo of the bill, a phone). How long it takes (minutes). What's public (hospital, amount, the story you approve) and what isn't (the bill image, your full name, any diagnosis). What happens if the hospital isn't in the registry yet.

### `/donors`

Why your money can't be diverted, in plain words, with a link to the program code. Giving from abroad without owning crypto (Google sign-in). How refunds work. How to check any bill on Solana Explorer.

### `/hospitals`

Get paid directly and see what's pledged to your facility. Joining takes one application and one wallet. What confirming a bill means. Roadmap: payouts in shillings. Button: "Apply to join" → `/hospital/apply`.

### `/transparency`

Live from the chain: total held, released and refunded; a table of recent bills (hospital, amount owed, raised, status, Explorer link); the verified hospitals and their payout wallets.

### `/developers` (required)

1. **Overview**: ClearMyBill is open source. Anyone can read the program, audit a bill or build on top.
2. **Program**: program ID (devnet), link to the source, link to the IDL file.
3. **Account model**: `Config`, `Facility`, `Bill`, `Contribution` and their seeds.
4. **Instructions**: every instruction, its signer and what it checks.
5. **Read a bill in 10 lines**: a TypeScript sample that fetches a `Bill` account by invoice hash.
6. **Public API**: `GET /api/v1/bills`, `/api/v1/bills/:id`, `/api/v1/stats`, with a curl example and a sample response.
7. **Events**: `BillCreated`, `BillConfirmed`, `Contributed`, `Released`, `RefundClaimed`, for anyone building an indexer.
8. **Run it yourself**: links to the server and client READMEs.
9. **Ideas to build**: a WhatsApp bot that posts bill progress, a hospital reconciliation export, an indexer.

### `/trust`

What's on-chain (amounts, wallets, invoice hash, status) and what never is (names, diagnoses, bill images). Who can move money: a table for family, donor, hospital, admin and the ClearMyBill team. How bill images are stored and deleted. Kenya Data Protection Act 2019 notes. How to report a fake bill.

### `/faq`

Grouped by family, donor and hospital. Includes: "What if the hospital never confirms?", "Can I give in shillings?" (not yet), "Is this real money?" (devnet during the hackathon), "What does ClearMyBill charge?".

### `/about`

Why we built it, the team, Dev3pack 2026, the Nairobi build station.

## Content rules

- Kenyan English, with Swahili where it helps ("harambee").
- No crypto jargon above the fold. Say "USDC, a digital dollar" the first time.
- Every number on the site is either live from the chain or has a source.
