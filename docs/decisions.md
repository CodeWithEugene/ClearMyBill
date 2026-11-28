# Decisions

Short records of choices that shape the build. Add new ones at the bottom. Don't edit old ones: write a new record that replaces them.

## D1. Mobile-first web app, not a native app

**Date:** 2026-11-28
**Decision:** Build a responsive web app. No native app for the hackathon.
**Why:** Donors arrive from a WhatsApp link. A page that opens straight away converts better than an install. The Solana Mobile track requires a native app built from their template with Mobile Wallet Adapter, which we can't do well in the time.
**Cost:** We don't enter the Solana Mobile track. A native Android app is on the roadmap.

## D2. One domain, two Vercel projects

**Date:** 2026-11-28
**Decision:** Serve everything from `clearmybill.codewitheugene.top`. The client (Vercel project `clearmybill`, root `client/`) rewrites `/api/*` to the API (Vercel project `clearmybill-api`, root `server/api/`). DNS is Cloudflare; the zone's wildcard record already routes the subdomain to Vercel.
**Why:** One origin means no CORS and one link to share. Separate projects keep `client/` and `server/` independent, as the repo layout intends.

## D3. The program holds the money; the API holds none

**Date:** 2026-11-28
**Decision:** All fund movement happens in the Solana program, signed by the user's own wallet. The API never holds a key that can move funds.
**Why:** The product's only promise is "the money goes to the hospital or back to you". That has to hold even if our server is compromised.

## D4. Escrow keyed by invoice hash

**Date:** 2026-11-28
**Decision:** The `Bill` PDA is seeded by `sha256(facility + normalised invoice number)`.
**Why:** It makes fundraising the same bill twice impossible at the program level, which fixes one of the most common scams.

## D5. Claude for reading and checking, never for signing

**Date:** 2026-11-28
**Decision:** Use the Claude API (default `claude-haiku-5-5`) for bill reading, red flags, hospital verification and story writing. Every output is reviewed by a person.
**Why:** The team has a Claude API key and no ElevenLabs account. Cheap model by default to keep costs near zero.

## D6. Pollar for donor sign-in, with a fallback

**Date:** 2026-11-28
**Decision:** Offer Pollar's Google sign-in and embedded Solana wallet alongside Phantom and Solflare.
**Why:** Donors abroad mostly don't own a crypto wallet. It also enters the Pollar track.
**Risk:** Pollar's docs show `sendPayment` for Solana but don't clearly show signing arbitrary program instructions. Check this first. If it can't, Pollar is used to create the wallet and fund it with devnet USDC, and contributions are signed through the Wallet Standard adapter. Pollar has no Kenyan cash-in or cash-out rails, so payouts in shillings stay on the roadmap.

## D7. Devnet USDC

**Date:** 2026-11-28
**Decision:** Bills use Circle's devnet USDC (from faucet.circle.com). Local tests create their own mint. The mint is stored in `Config`, so nothing is hard-coded.

## D8. Neon Postgres instead of Supabase

**Date:** 2026-11-28
**Decision:** Store off-chain data in Neon Postgres, provisioned through the Vercel Marketplace (free plan, `fra1`), with bill images in a private `bytea` column. Schema: `server/api/db/schema.sql`.
**Why:** The team already runs everything on Vercel Pro; one less account, and the database URL is set on the API project automatically.
**Cost:** We don't enter the Supabase partner track (credits only).

## D9. Pollar for sign-in; Wallet Standard for program signatures

**Date:** 2026-11-28
**Decision:** Pollar handles Google and email sign-in and wallet creation. Phantom or Solflare (Wallet Standard) sign the API login message and every program instruction.
**Why:** In `@pollar/core` 0.12.0, wallets Pollar holds can sign Solana SOL and SPL transfers but not arbitrary program instructions or messages (this replaces the open risk in D6). The screens explain why a second wallet is needed.

## D10. Checks run locally, not on GitHub Actions

**Date:** 2026-11-28
**Decision:** `scripts/check.sh` runs the API, client and program checks locally. The GitHub workflow is manual-only.
**Why:** Limited GitHub Actions minutes.

## D11. Firecrawl free tier: cache and limit hospital checks

**Date:** 2026-11-28
**Decision:** One Firecrawl search per hospital name per week (cached in `facility_checks`), at most 20 checks per caller per hour, search results only (no page scraping).
**Why:** The free plan has 1,000 credits a month.
