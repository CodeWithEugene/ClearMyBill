<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/branding/logo/animated/clearmybill-lockup-loop-dark.webp">
  <img src="docs/branding/logo/animated/clearmybill-lockup-loop-light.webp" alt="ClearMyBill" height="120">
</picture>

**Fundraise for a hospital bill. Every shilling goes straight to the hospital.**

ClearMyBill is an open-source web app on Solana. A family photographs a hospital bill, and Claude reads it and checks it. Anyone, in Kenya or abroad, can then chip in USDC. The money sits in an on-chain escrow that **can only pay that hospital's verified wallet**. If the hospital never confirms the bill, every donor gets a refund.

Built for the **Dev3pack Global Hackathon** (27–29 Nov 2026), from the Nairobi build station.

**Status:** design complete, build in progress. Everything in this repository was written during the hackathon.

[Website](https://clearmybill.codewitheugene.top) · [Docs](docs/README.md) · [Brand](docs/branding/README.md)

</div>

## The problem

In Kenya, a hospital bill a family can't pay can keep a patient on the ward or a body in the mortuary until someone clears it. Families turn to WhatsApp fundraisers. Donors can't see whether the money reached the hospital, fake fundraisers are common, and relatives abroad lose a large share of every transfer to fees.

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
| Web app | https://clearmybill.codewitheugene.top (goes live with the first client deploy) |
| API | https://clearmybill.codewitheugene.top/api |
| Demo video | `TBD` (under 2 minutes) |

## Quick start

See [server/README.md](server/README.md#run-locally) and [client/README.md](client/README.md#run-locally).

## Hackathon tracks

Main Solana track, Kenya local track, Best DeFi App, Best Agentic App, Firecrawl, Pollar. How we meet each track's rules: [docs/hackathon/tracks.md](docs/hackathon/tracks.md).

## Built before vs during the hackathon

Everything in this repository was built during the hackathon (27–29 Nov 2026). Third-party libraries and templates are listed in each package's `package.json` and `Cargo.toml`.

## License

[MIT](LICENSE)

## Disclaimer

ClearMyBill is a hackathon prototype running on Solana devnet. It is not a licensed payment or fundraising service. No real money moves.
