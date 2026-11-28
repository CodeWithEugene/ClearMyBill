# Submission checklist

Go through this before pressing submit. Target: submitted by Sunday 08:30 Nairobi time.

## Repo

- [ ] Public on GitHub, MIT license
- [ ] Root README: what it is, program ID, live link, video link, setup, tracks, "built before vs during"
- [ ] Pollar integration section in the README
- [ ] `server/README.md` and `client/README.md` setup steps actually work from a fresh clone
- [ ] No secrets committed (`git log -p | grep -i -E "sk-|secret|private"` is clean)

## Program

- [ ] Deployed to devnet; ID matches `Anchor.toml`, README and the client env
- [ ] `anchor test` passes
- [ ] IDL published (in the repo, and linked from `/developers`)

## Live demo

- [ ] https://clearmybill.codewitheugene.top loads on a phone
- [ ] Seeded: 2 verified hospitals, bills in `Pending`, `Confirmed` and `Settled` states
- [ ] A judge can: open a bill → give devnet USDC → see it on Explorer
- [ ] Hospital console works with the demo hospital wallet (instructions in the README for judges)
- [ ] `/developers` and `/transparency` load with live data

## Video

- [ ] **Under 2:00** (Pollar's limit; the main limit is 3:00)
- [ ] Shows the product working: snap bill → Claude reads it → create → give → hospital confirms → release on Explorer
- [ ] Public on YouTube or Loom

## Form

- [ ] Name: ClearMyBill
- [ ] One-liner (max 120 chars): "Fundraise for a hospital bill on Solana. Every shilling is escrowed and can only pay the hospital."
- [ ] Partner tracks ticked: DeFi, Agentic, Firecrawl, Pollar, Supabase
- [ ] Category: DeFi (or Others)
- [ ] Built during the hackathon
- [ ] Program address
- [ ] Hub: Dev3pack Build Station (Nairobi)
- [ ] Description (max 300 words), tech stack, images, links, team
