# The solution

## One sentence

A fundraiser for a hospital bill where the money is held on-chain and can only ever be paid to that hospital, or back to the donors.

## The guarantee

This is the line every page, the video and the pitch repeat:

> **Your money goes to the hospital, or it comes back to you. Nobody else can touch it, not even us.**

The Solana program enforces it. The API can't move funds, and the ClearMyBill team can't either.

## What it is

- **A mobile-first web app** with a marketing site, on one domain. No install: a WhatsApp link opens the bill page straight away.
- **A Solana program** that holds each bill's escrow.
- **An API** that reads bills with Claude and checks hospitals with Firecrawl.
- **A public developer API** and documented program, so anyone can build on it or audit it.

Why web and not native: [../decisions.md](../decisions.md).

## The three sides

| Side | What they do | What they get |
|---|---|---|
| Family (requester) | Photographs the bill, reviews what Claude read, shares a link | A fundraiser donors trust, live in minutes |
| Donor | Opens the link, gives USDC | Proof the money reached the hospital, or a refund |
| Hospital | Joins the registry once, confirms bills, releases funds | Bills paid directly, without chasing families |

Plus an **admin** (the ClearMyBill operator) who approves hospitals into the registry.

## Journeys

### Family: start a fundraiser

1. Open `/start` and sign in with Google (Pollar creates a Solana wallet) or connect Phantom or Solflare.
2. Accept the consent notice (health data, what's public, what isn't).
3. Photograph or upload the bill.
4. Claude returns the hospital, invoice number, date, total and line items, plus any red flags. The family corrects anything wrong.
5. ClearMyBill matches the hospital to the on-chain registry and shows the public register check from Firecrawl. If the hospital isn't in the registry yet, the fundraiser waits and the hospital is invited.
6. Claude drafts a short story in English and Swahili. The family edits it. No diagnosis is required.
7. The family signs `create_bill`. The bill page goes live, marked "Waiting for hospital confirmation".
8. The family shares the link on WhatsApp.

### Hospital: confirm and get paid

1. The hospital's finance officer opens `/hospital` with the facility wallet.
2. They see bills naming their facility, with the invoice number and amount. They check these against their own system.
3. They sign `confirm_bill`. The bill page shows "Confirmed by the hospital".
4. Whenever there's money in the vault, they sign `release`. The USDC goes to the facility's payout account, and the bill page shows the release transaction.

### Donor: give

1. Open `/b/[billId]` from the link.
2. See the amount owed, amount raised, hospital badge, confirmation status and every on-chain contribution and release.
3. Tap "Give". Sign in with Google (Pollar) or connect a wallet.
4. Enter an amount in USDC (with a KSh estimate). Contributions are capped at what's still owed.
5. Sign. The progress bar updates.
6. If the bill is cancelled or expires unconfirmed, the donor's dashboard shows "Claim refund".

## Bill lifecycle

```mermaid
stateDiagram-v2
    [*] --> Pending: create_bill
    Pending --> Confirmed: confirm_bill (hospital)
    Pending --> Refunding: cancel_bill, or deadline passes
    Confirmed --> Confirmed: contribute / release
    Confirmed --> Settled: raised = target and fully released
    Refunding --> [*]: all refunds claimed
    Settled --> [*]
```

Donors can give while a bill is `Pending`, so momentum isn't lost while the hospital confirms. Their money stays refundable until the hospital confirms.

## In scope for the hackathon

- Program with every instruction in [../architecture/solana-program.md](../architecture/solana-program.md), deployed to devnet
- Bill reading and red flags (Claude), hospital register check (Firecrawl)
- Family, donor and hospital flows end to end on devnet USDC
- Marketing pages, including `/developers` and `/transparency`
- Public read-only API

## Out of scope (roadmap)

- Turning USDC into shillings for hospitals (an off-ramp partner such as a licensed Kenyan provider)
- M-Pesa contributions (an on-ramp partner)
- Integration with hospital billing systems and SHA claims
- Native Android app on the Solana dApp Store
- Mainnet deployment and a legal entity

## Business model (for the pitch)

- Free for families and donors.
- A small, transparent platform fee charged to hospitals on released funds, which they pay instead of debt collection costs.
- Later: a service for hospital finance teams (reconciliation, reporting).
