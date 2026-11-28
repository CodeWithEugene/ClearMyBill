# ClearMyBill server

Everything that runs off the user's device:

- **`programs/clearmybill/`**: the Anchor program (Rust) that holds bill escrows on Solana. This is the source of truth for money.
- **`api/`**: the HTTP API (TypeScript, Hono). It handles AI bill reading, hospital verification, off-chain metadata and the public developer API. **The API never holds or moves funds.**

> **Status:** the API (58 tests) is live at https://clearmybill-api.vercel.app/api and proxied by the site at `/api`. The Anchor program (24 tests) is deployed on devnet at `EdW819gsRvpXcGXN4wyTZuMqL47uUqxBuEm9cH4NHQq`; see the [security review](../docs/architecture/program-security-review.md). Design detail: [docs/architecture/](../docs/architecture/README.md).

## Requirements

| Tool | Version | Why |
|---|---|---|
| Rust | stable (via `rustup`) | Program |
| Solana CLI (Agave) | latest stable | Build, deploy, local validator, devnet faucet |
| Anchor CLI (via `avm`) | latest stable | Program framework, IDL, tests |
| Node.js | 22+ | API and program tests |
| npm | 10+ | Packages |

Accounts and keys (all have free tiers):

| Service | Used for | Env var |
|---|---|---|
| Anthropic | Bill reading, checks, story writing | `ANTHROPIC_API_KEY` |
| Firecrawl | Hospital register checks | `FIRECRAWL_API_KEY` |
| Neon Postgres (Vercel Marketplace) | Off-chain data and private bill images | `DATABASE_URL` |
| Pollar | Verifying Pollar sessions (test mode) | `POLLAR_SECRET_KEY` |
| Solana RPC | Reading accounts, sending admin transactions | `SOLANA_RPC_URL` (default: devnet) |

## Structure

```
server/
├── Anchor.toml
├── Cargo.toml                 Rust workspace
├── programs/
│   └── clearmybill/
│       └── src/
│           ├── lib.rs         instruction entry points
│           ├── state.rs       Config, Facility, Bill, Contribution
│           ├── errors.rs
│           ├── events.rs
│           └── instructions/  one file per instruction
├── tests/                     program tests (TypeScript, Anchor + LiteSVM)
├── scripts/                   deploy, seed facilities, devnet USDC helpers
└── api/
    ├── package.json
    ├── src/
    │   ├── index.ts           Hono app, routes mounted here
    │   ├── routes/            bills, facilities, ai, public (v1)
    │   ├── ai/                Claude prompts and JSON schemas
    │   ├── verify/            Firecrawl register checks
    │   ├── solana/            program client (generated from the IDL), RPC reads
    │   ├── adapters/          Claude, Firecrawl, Neon and in-memory implementations of the ports
    │   └── env.ts             env parsing, fails fast on missing keys
    └── test/                  Vitest, with Claude, Firecrawl and RPC stubbed
```

## The Solana program

Money rules live here, not in the API. Full spec: [docs/architecture/solana-program.md](../docs/architecture/solana-program.md).

**Accounts**

| Account | Seeds | Holds |
|---|---|---|
| `Config` | `["config"]` | Admin key, USDC mint |
| `Facility` | `["facility", authority]` | Hospital wallet, payout token account, register reference, verified flag |
| `Bill` | `["bill", invoice_hash]` | Requester, facility, target, raised, released, deadline, status |
| Vault | token account owned by the `Bill` PDA | The escrowed USDC |
| `Contribution` | `["contribution", bill, donor]` | Donor's running total and refund flag |

**Instructions**

| Instruction | Signer | What it does |
|---|---|---|
| `initialize` | admin | Sets the admin and the USDC mint |
| `register_facility` / `set_facility_verified` | admin | Adds a hospital and its payout wallet, or switches it off |
| `create_bill` | requester | Opens a bill for a verified facility. One bill per invoice hash. |
| `confirm_bill` | facility | The hospital attests the invoice is real |
| `contribute` | donor | Moves USDC into the vault, capped at what's still owed |
| `release` | facility | Sends the vault balance to the facility's payout account, and nowhere else |
| `cancel_bill` | requester | Closes an unconfirmed bill and opens refunds |
| `claim_refund` | donor | Returns a contribution if the bill was cancelled, or expired unconfirmed |

**Invariants the tests must prove**

1. Funds can only leave the vault to the bill's facility payout account or back to the original donor.
2. `released + refunded <= raised` at all times.
3. A second bill with the same invoice hash fails.
4. Contributions to an unverified facility, an expired bill or a settled bill fail.
5. Only the facility can confirm and release. Only the donor can claim their refund.

## The API

Full spec: [docs/architecture/api.md](../docs/architecture/api.md).

| Method and path | Purpose |
|---|---|
| `POST /api/bills/extract` | Bill photo → structured fields and red flags (Claude vision) |
| `POST /api/facilities/verify` | Facility name → register matches (Firecrawl) and a Claude verdict |
| `POST /api/bills` | Saves off-chain metadata and returns the invoice hash for `create_bill` |
| `POST /api/bills/:id/story` | Drafts the fundraiser story in English and Swahili |
| `GET /api/bills/:id` | Bill metadata merged with on-chain state |
| `POST /api/facilities/apply` | A hospital applies to join the registry |
| `GET /api/v1/bills`, `GET /api/v1/bills/:id`, `GET /api/v1/stats` | Public, read-only developer API |

Rules:
- Validate every request body with a schema (Zod) at the edge.
- Rate-limit the AI routes per IP and per wallet.
- Never return bill images or patient names from public routes.
- Claude defaults to the cheapest capable model (`claude-haiku-5-5`). The model is set in one place.

## Run locally

API (in-memory store unless `DATABASE_URL` is set):

```bash
cd server/api && npm install && npm test && npm run dev
```

Program (Anchor 0.32.1, Solana CLI 4.x). The tests run in LiteSVM, so they need no devnet SOL:

```bash
cd server && npm install && anchor build && anchor test
```

Seed devnet. It's idempotent: `Config` with Circle devnet USDC, plus two demo facilities, whose keypairs go to the git-ignored `scripts/.keys/`.

```bash
cd server && npm run seed
```

The IDL and TypeScript types for clients are in [`idl/`](idl/). After a program change, refresh them with `cp target/idl/clearmybill.json target/types/clearmybill.ts idl/`.

Database: run `psql "$DATABASE_URL" -f server/api/db/schema.sql` once (tables and a demo hospital; safe to re-run).

Copy `server/api/.env.example` to `.env` and fill in the keys from the table above.

## Deploy

- Program: `anchor deploy --provider.cluster devnet`. Record the program ID in the root README and in `client/.env`.
- API: Vercel, as serverless functions.
