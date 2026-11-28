# Build plan

**Deadline: Sunday 29 Nov 2026, about 10:00 Nairobi time (07:00 UTC).** Target: submitted by **08:30 Nairobi**, with 90 minutes of buffer.

All times are Nairobi time (EAT). Each block has an exit check. If a block runs late, take the cut line rather than slipping the next block.

| When (EAT) | Block | Exit check | Cut line if late |
|---|---|---|---|
| Sat 10:30–11:30 | Docs, repo, Vercel projects, domain | Repo public on GitHub; `clearmybill.codewitheugene.top` resolves to Vercel | — |
| Sat 11:30–12:30 | Toolchain: Solana CLI, Anchor, devnet wallet, devnet SOL and USDC | `anchor --version`, `solana balance` on devnet | — |
| Sat 12:30–16:00 | Program: all instructions and invariant tests | `anchor test` green; deployed to devnet; program ID in README | Drop `cancel_bill` (refunds still work after the deadline) |
| Sat 16:00–18:00 | **Dev3pack feedback session** (Zoom link on the dashboard), in parallel with client scaffold | Got feedback on the idea; Next.js deployed to the domain | — |
| Sat 18:00–22:00 | Client: bill page, contribute, hospital console (confirm, release), wallet connect | Full give → confirm → release loop works on devnet in the browser | Hospital console as one page with two buttons |
| Sat 22:00–01:00 | API: bill reader (Claude), facility verify (Firecrawl), Neon Postgres, `/start` flow | Upload a real-looking bill → fields → create bill | Facility verify shows cached results only |
| Sun 01:00–03:00 | Pollar sign-in, story writer, marketing pages (home, how it works, developers, transparency) | Pages live; Google sign-in works | Pollar for sign-in only (D6); fewer marketing pages |
| Sun 03:00–04:00 | Sleep or buffer | | |
| Sun 04:00–06:00 | Seed demo data, fix bugs, README deployments table, public API | Two seeded hospitals, three demo bills in different states | |
| Sun 06:00–07:30 | Record the demo video (under 2 minutes), upload to YouTube | Video public, under 2:00 | |
| Sun 07:30–08:30 | Fill the submission form, final check against [hackathon/submission-checklist.md](hackathon/submission-checklist.md) | **Submitted** | |

## Order of risk

1. Toolchain install and first devnet deploy (blocks everything)
2. Program correctness (judges inspect code)
3. Live demo working end to end (stage 2 verifies it)
4. Pollar signing program instructions (see D6 in [decisions.md](decisions.md))
