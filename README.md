<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/branding/logo/animated/clearmybill-lockup-loop-dark.webp">
  <img src="docs/branding/logo/animated/clearmybill-lockup-loop-light.webp" alt="ClearMyBill" height="120">
</picture>

**Fundraise for a hospital bill. Every shilling goes straight to the hospital.**

[![Solana devnet](https://img.shields.io/badge/Solana-devnet-3D2BE0.svg)](https://explorer.solana.com/address/EdW819gsRvpXcGXN4wyTZuMqL47uUqxBuEm9cH4NHQq?cluster=devnet) [![Anchor 0.32.1](https://img.shields.io/badge/Anchor-0.32.1-3D2BE0.svg)](server/programs/clearmybill) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

ClearMyBill is an open-source web app on Solana. A family photographs a hospital bill, and Claude reads it and checks it. Anyone, in Kenya or abroad, can then chip in USDC. The money sits in an on-chain escrow that **can only pay that hospital's verified wallet**. If the hospital never confirms the bill, every donor gets a refund.

Built for the **Dev3pack Global Hackathon** (27–29 Nov 2026), from the Nairobi build station.

**Status:** design complete, build in progress. Everything in this repository was written during the hackathon.

[Website](https://clearmybill.codewitheugene.top) · [Demo video](https://youtu.be/OHufyuUgaT0) · [Docs](docs/README.md) · [Brand](docs/branding/README.md)

</div>

## The problem

In Kenya, a hospital bill a family can't pay can keep a patient on the ward or a body in the mortuary until someone clears it. Families turn to WhatsApp fundraisers. Donors can't see whether the money reached the hospital, fake appeals circulate, and relatives abroad have no proof their money reached the ward.

Full write-up: [docs/product/problem.md](docs/product/problem.md).

## How it works

1. **Snap the bill.** Claude reads the hospital, invoice number, amount and line items, and flags anything that doesn't add up.
2. **Verify the hospital.** Firecrawl checks the facility against public registers, and the hospital must be in ClearMyBill's on-chain registry with a verified payout wallet.
3. **Lock the bill on-chain.** The Solana program creates an escrow keyed to the invoice's hash, so the same bill can't be fundraised twice.
4. **The hospital confirms.** The hospital's wallet signs that the invoice is real.
5. **Share one link.** Donors give USDC from any wallet, or sign in with Google through Pollar, with no seed phrase.
6. **Money goes to the hospital, and only the hospital.** Releases can only go to the registered facility wallet. If the bill is never confirmed by its deadline, donors claim refunds.

## Repository layout

```
client/   Next.js web app: marketing site, fundraiser app, hospital console, developer pages
server/   Anchor program (Rust) and the HTTP API (TypeScript, Hono)
docs/     product, architecture, AI, security, build plan and hackathon docs
```

| Folder | Read first |
|---|---|
| [server/](server/README.md) | Program accounts and instructions, API endpoints, environment, how to run |
| [client/](client/README.md) | Routes, pages, wallet flows, how to run |
| [docs/](docs/README.md) | The index of everything else |

## Tech stack

| Layer | Choice |
|---|---|
| On-chain | Rust, Anchor, SPL Token (USDC), Solana devnet |
| API | TypeScript, Hono, Node 22, deployed on Vercel |
| Data | Neon Postgres (via Vercel). Bill images are kept in a private database column. No personal data goes on-chain. |
| AI | Claude API: bill reading (vision), consistency checks, fundraiser story writing |
| Web data | Firecrawl: checks hospitals against public registers |
| Wallets | Pollar (Google sign-in, embedded Solana wallet), Phantom and Solflare through Wallet Standard |
| Client | Next.js (App Router), TypeScript, Tailwind CSS, deployed on Vercel |

## Deployments

| What | Where |
|---|---|
| Program (devnet) | [`EdW819gsRvpXcGXN4wyTZuMqL47uUqxBuEm9cH4NHQq`](https://explorer.solana.com/address/EdW819gsRvpXcGXN4wyTZuMqL47uUqxBuEm9cH4NHQq?cluster=devnet) |
| Web app | https://clearmybill.codewitheugene.top |
| API | https://clearmybill.codewitheugene.top/api (public read-only routes under `/api/v1`) |
| Demo hospitals (devnet) | Uhai Community Hospital `7aCMZgZKn36Q81zqT5xKNS3RL4NpjraG4qsBU62dDZmk`, Baraka Mission Hospital `5A4n8QafMG9F7SD2LRoWh6fqNovACrnTuRg5ffaneyWE` (fictional) |
| Demo video | https://youtu.be/OHufyuUgaT0 (1:54) |

## For judges: try it in three minutes

1. Install Phantom or Solflare and switch it to **devnet**. Get devnet SOL from faucet.solana.com and devnet USDC from faucet.circle.com.
2. Open https://clearmybill.codewitheugene.top/transparency to see the verified hospitals and live totals read from the program.
3. Open a demo bill from the transparency page, press **Give**, and approve the transaction. The activity feed links every gift to Solana Explorer.
4. To start your own fundraiser, go to **Start a fundraiser**, upload any bill photo (Claude reads it and flags problems), pick a hospital and publish.
5. Read the money rules yourself: [server/programs/clearmybill](server/programs/clearmybill) and [docs/architecture/solana-program.md](docs/architecture/solana-program.md). Funds can only leave a bill's vault through `release` (to the hospital's payout account) or `claim_refund` (to the original donor).

The public API needs no key: `curl https://clearmybill.codewitheugene.top/api/v1/stats`.

## How Pollar is integrated

Pollar gives donors who have never used crypto a way in: **Sign in with Google (or email)** creates a Solana wallet for them, with no seed phrase.

- `client/lib/wallet.tsx` mounts `PollarProvider` from `@pollar/react` with the test-mode publishable key (`NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY`, Solana devnet) and exposes one `useSession()` hook that covers both Pollar and Wallet Standard wallets.
- `client/components/AuthPanel.tsx` runs Pollar's Google and email sign-in on `/sign-in` and `/sign-up`, then routes the person by role (family, donor or hospital).
- **What we found:** in `@pollar/core` 0.12.0, wallets Pollar holds can sign Solana SOL and SPL **transfers**, but not arbitrary program instructions or messages. So ClearMyBill uses Pollar for identity and wallet creation, and asks for Phantom or Solflare when a transaction must call our program (`create_bill`, `contribute`, `confirm_bill`, `release`). The screens explain why. Details: [client/README.md](client/README.md#wallets).

## Quick start

See [server/README.md](server/README.md#run-locally) and [client/README.md](client/README.md#run-locally).

## Running the tests

One command runs every check (API tests and types; client lint, types, tests and build; program build and tests):

```bash
scripts/check.sh
```

Or one part at a time, from the repo root:

```bash
cd server/api && npm ci && npm test                    # API (Vitest, Claude/Firecrawl/RPC stubbed)
cd client && npm ci && npm test                        # client layout checks
cd server && npm ci && anchor build && npm test        # Anchor program in LiteSVM
```

## Hackathon tracks

Main Solana track, Kenya local track, Best DeFi App, Best Agentic App, Firecrawl, Pollar. How we meet each track's rules: [docs/hackathon/tracks.md](docs/hackathon/tracks.md).

## Team

**Eugene Mutembei** (Nairobi), founder. Assistant Research and Technical Officer at [AHADI](https://www.appliedhealthanalytics.org/our-team) (Applied Health Analytics for Delivery and Innovation), CTO of MediBora (AI maternal health, winner of the U.S.–Kenya Stars of Innovation AI Challenge), and builder of MediTrust, a healthcare financing gateway on openIMIS. [LinkedIn](https://www.linkedin.com/in/eugene-mutembei/) · [GitHub](https://github.com/CodeWithEugene)

## Built before vs during the hackathon

Everything in this repository was built during the hackathon (27–29 Nov 2026). Third-party libraries and templates are listed in each package's `package.json` and `Cargo.toml`.

## License

[MIT](LICENSE)

## Disclaimer

ClearMyBill is a hackathon prototype running on Solana devnet. It is not a licensed payment or fundraising service. No real money moves.
