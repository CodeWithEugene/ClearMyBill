# ClearMyBill client

One Next.js app serves three things on one domain:

1. **The marketing site**: what ClearMyBill is, who it's for, the transparency page and the developer pages.
2. **The fundraiser app**: start a fundraiser, the public bill page, donating, your dashboard.
3. **The hospital console**: confirm bills and release funds.

It's a **mobile-first web app, not a native app**. Families and donors arrive from a WhatsApp link on their phones, and a link that opens straight away beats an app install. Why: [docs/decisions.md](../docs/decisions.md).

> **Status:** marketing site, sign-in and sign-up, and the app screens (`/start`, `/b/[billId]`, `/dashboard`, `/hospital`, `/hospital/apply`, `/admin`) are built and wired to the API and the program. Page-by-page content: [docs/product/marketing-site.md](../docs/product/marketing-site.md) and [docs/product/app-screens.md](../docs/product/app-screens.md).

## Requirements

| Tool | Version |
|---|---|
| Node.js | 22+ |
| npm | 10+ |

Every variable is optional: a missing one degrades to a clear message, never a crash.

| Env var | Purpose | When missing |
|---|---|---|
| `API_ORIGIN` | Where `next.config.ts` proxies `/api` (server-side) | `https://clearmybill-api.vercel.app` |
| `NEXT_PUBLIC_PROGRAM_ID` | Deployed program ID (`EdW819gsRvpXcGXN4wyTZuMqL47uUqxBuEm9cH4NHQq` on devnet) | Screens show "Program not deployed yet"; fundraisers can still be saved to the API |
| `NEXT_PUBLIC_SOLANA_RPC_URL` | Devnet RPC. The public one rate-limits `getProgramAccounts`; use a Helius/Triton devnet URL for demos | `https://api.devnet.solana.com` |
| `NEXT_PUBLIC_USDC_MINT` | USDC mint the program's `Config` uses | Circle devnet USDC `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU` |
| `NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY` | Pollar test-mode key (`pub_testnet_…`) | The Google and email buttons are disabled with a note; Phantom and Solflare still work |

`NEXT_PUBLIC_*` values are inlined at build time: rebuild after changing them.

## Stack

| Concern | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Cache Components), TypeScript |
| Styling | Tailwind CSS |
| Wallets | Pollar (`@pollar/react`, Google and email sign-in) and Wallet Standard wallets (Phantom, Solflare) via `@solana/wallet-adapter-react` |
| Solana | `@solana/web3.js` v1; hand-written program client in `lib/program.ts`, checked against the Anchor IDL by `npm test` |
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

## Wallets

Two ways to sign in, wired in `lib/wallet.tsx`:

- **Pollar (Google or email).** `PollarProvider` runs when `NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY` is set. It signs the person in and gives them a Pollar-held Solana wallet, shown on the sign-in page and used to read the dashboard.
- **Wallet Standard (Phantom, Solflare, any detected wallet).** Signs everything: the API login message and every ClearMyBill transaction.

**What we found about Pollar (`@pollar/core` 0.12.0):** for wallets Pollar holds, Solana signing is limited to SOL/SPL transfers (`/tx/build-sign-submit`, `/wallet/solana/transfer`). Its `/tx/sign` route signs Stellar XDR only, and there is no message signing for held wallets (`signMessage` exists only on external-wallet adapters). So a Pollar wallet can't sign `create_bill`, `contribute` or the other program instructions, or the API's `ClearMyBill login <nonce>` message. Google sign-in therefore covers identity and wallet creation; anything that needs a signature asks for Phantom or Solflare, and says why.

API calls that need a wallet (`/api/bills/extract`, `/api/story`, `/api/bills`) each fetch a fresh nonce, so the wallet asks for one free message signature per call. The screens say so before it happens.

## Structure

```
client/
├── app/
│   ├── (app)/           sign-in, sign-up, fundraiser app, hospital console, admin (wallet providers, noindex)
│   ├── …                marketing routes, static
│   └── layout.tsx
├── components/          shared UI
│   └── app/             app screens: StartFlow, BillView, Dashboard, HospitalConsole, ApplyForm, AdminConsole, TxDialog
├── lib/
│   ├── api.ts           typed calls to the ClearMyBill API
│   ├── program.ts       PDAs, transaction builders, account readers
│   └── wallet.tsx       Pollar and Wallet Standard providers, useSession()
├── tests/               node:test checks for lib/program.ts (npm test)
└── public/
```

## Rules

- Never show a patient's full name or the bill image on public pages.
- Show every transaction to the user before they sign it, in plain words ("Send 20 USDC to Uhai Community Hospital's bill").
- Every page works at 360px wide, meets WCAG 2.2 AA contrast and works with a keyboard.
- Marketing pages are statically rendered. The transparency page reads live chain data.

## Run locally

```bash
cd client && npm install && npm run dev
```

Put the variables above in `client/.env.local` (git-ignored). For a local API, set `API_ORIGIN=http://localhost:8787` and run `npm run dev` in `server/api`.

Devnet funds for testing: SOL from faucet.solana.com, USDC from faucet.circle.com (Solana devnet).

## Known gaps

- `/admin` can't list hospital applications: the API stores them but has no list route yet.
- The dashboard finds a family's fundraisers by reading the latest 100 bills from `/api/v1/bills`; the API has no `requester` filter.
- The API doesn't return per-field confidence, so the review step shows red flags only.
- A bill can't be entered by hand when the bill reader fails: `POST /api/bills` requires an `uploadId` from a successful read.
- The bill page has no server-rendered preview (title, amount) for WhatsApp link cards yet.
