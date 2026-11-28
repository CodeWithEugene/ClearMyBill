# ClearMyBill client

One Next.js app serves three things on one domain:

1. **The marketing site**: what ClearMyBill is, who it's for, the transparency page and the developer pages.
2. **The fundraiser app**: start a fundraiser, the public bill page, donating, your dashboard.
3. **The hospital console**: confirm bills and release funds.

It's a **mobile-first web app, not a native app**. Families and donors arrive from a WhatsApp link on their phones, and a link that opens straight away beats an app install. Why: [docs/decisions.md](../docs/decisions.md).

> **Status:** marketing site, sign-in and sign-up pages built (static). App screens and wallet sign-in come next. Page-by-page content: [docs/product/marketing-site.md](../docs/product/marketing-site.md) and [docs/product/app-screens.md](../docs/product/app-screens.md).

## Requirements

| Tool | Version |
|---|---|
| Node.js | 22+ |
| npm | 10+ |

| Env var | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | ClearMyBill API base URL |
| `NEXT_PUBLIC_SOLANA_RPC_URL` | Devnet RPC |
| `NEXT_PUBLIC_PROGRAM_ID` | Deployed program ID |
| `NEXT_PUBLIC_USDC_MINT` | Devnet USDC mint |
| `NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY` | Pollar test-mode key (`pub_testnet_…`) |

## Stack

| Concern | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Cache Components), TypeScript |
| Styling | Tailwind CSS |
| Wallets | Pollar (`@pollar/react`, Google sign-in) and Wallet Standard wallets (Phantom, Solflare) |
| Solana | Program client generated from the Anchor IDL |
| Forms | Native form validation, plus Zod for the bill review form |
| Hosting | Vercel |

## Routes

**Marketing**

| Route | Page |
|---|---|
| `/` | Home: the problem, how it works, the guarantee, live stats, two calls to action |
| `/how-it-works` | The six steps, with what happens on-chain at each one |
| `/families` | For families: what you need, how fast, privacy |
| `/donors` | For donors: why your money can't be diverted, giving from abroad |
| `/hospitals` | For hospitals: get paid directly, how to join the registry |
| `/transparency` | Live totals held, released and refunded, plus the on-chain ledger |
| `/developers` | Program ID, IDL, account model, public API, code samples, open source |
| `/trust` | Security and privacy: what's on-chain, what isn't, who can move money |
| `/faq` | Questions from families, donors and hospitals |
| `/about` | The story, the team, the hackathon |
| `/privacy`, `/terms` | Legal pages (terms include image credits) |
| `/sign-in`, `/sign-up` | Google (Pollar), email, Phantom or Solflare; sign-up asks family, donor or hospital |
| `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt` | SEO and answer-engine files, generated from `lib/site.ts` |

**App**

| Route | Who | Screen |
|---|---|---|
| `/start` | Family | Sign in → upload bill → review what Claude read → hospital check → story → publish |
| `/b/[billId]` | Anyone | Public bill page: progress, hospital badge, donate, on-chain activity |
| `/dashboard` | Signed-in user | My fundraisers and my contributions, refunds to claim |
| `/hospital` | Hospital wallet | Bills waiting for confirmation, confirm, release funds, history |
| `/hospital/apply` | Hospital | Apply to join the registry |
| `/admin` | Admin wallet | Approve or switch off facilities |

## Structure

```
client/
├── app/
│   ├── (marketing)/     marketing routes, static where possible
│   ├── (app)/           fundraiser app, hospital console, admin
│   └── layout.tsx
├── components/          shared UI
├── lib/
│   ├── api.ts           typed calls to the ClearMyBill API
│   ├── program.ts       program client and transaction builders
│   └── wallet.tsx       Pollar and Wallet Standard providers
└── public/
```

## Rules

- Never show a patient's full name or the bill image on public pages.
- Show every transaction to the user before they sign it, in plain words ("Send 20 USDC to Mbagathi Hospital's bill").
- Every page works at 360px wide, meets WCAG 2.2 AA contrast and works with a keyboard.
- Marketing pages are statically rendered. The transparency page reads live chain data.

## Run locally

```bash
cd client && npm install && npm run dev
```

Copy `client/.env.example` to `.env.local` and fill in the variables above.
