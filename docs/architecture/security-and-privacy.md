# Security and privacy

## Who can move money

| Actor | Can | Can't |
|---|---|---|
| Family | Create a bill, cancel it before confirmation | Withdraw any funds |
| Donor | Give, claim their own refund when one is due | Touch anyone else's contribution |
| Hospital | Confirm bills naming it, release vault funds to its own payout account | Send funds anywhere else |
| Admin | Register and switch off hospitals | Move funds from any vault |
| ClearMyBill team and API | Nothing on-chain | Move any funds |

## Threats and responses

| Threat | Response |
|---|---|
| Fake or edited bill | Claude flags inconsistencies; the hospital must confirm before funds can be released; unconfirmed bills refund after the deadline |
| Same bill fundraised twice | Bill PDA seeded by invoice hash: the second `create_bill` fails |
| Fake hospital | Only admin-registered, verified facilities can receive bills. Admin review uses Firecrawl register checks. |
| Hospital wallet compromised | Admin switches the facility off, which blocks new releases. Roadmap: multisig facility authority. |
| Admin key compromised | It can't move funds. Worst case: fake facilities get registered. Roadmap: admin is a multisig. |
| Prompt injection in a bill image | Claude output is schema-validated data only, never instructions. It can't trigger actions. A person reviews every field. |
| Replayed login signatures | One-time nonces with a 5-minute expiry |
| API abuse and AI cost | Per-wallet and per-IP rate limits on AI routes |
| Leaked secrets | Keys only in Vercel environment variables and local `.env` files, which are git-ignored |

## Personal data

ClearMyBill handles health-related data, which Kenya's Data Protection Act 2019 treats as sensitive personal data.

- **On-chain:** wallet addresses, amounts, the invoice hash, facility name and registration number. Never patient names, diagnoses or images.
- **Off-chain (Neon Postgres):** the bill image (a private column, only ever read by the API), masked patient name, the story the family approves.
- **Public pages:** hospital, amounts, masked name if the family allows it, the approved story.
- **Consent:** shown before upload, recorded with the upload.
- **Retention:** bill images deleted 30 days after a bill settles or refunds.
- **Third parties:** bill images go to the Claude API for reading. Facility names (not patient data) go to Firecrawl.

To verify before any real launch: registration with Kenya's Office of the Data Protection Commissioner, and whether Anthropic's data retention terms fit health data.

## Program security checklist

- Every account constraint checked with Anchor (`has_one`, seeds, `constraint`)
- Checked arithmetic everywhere
- Token accounts checked for mint and owner
- No `remaining_accounts` tricks; no admin-controlled withdrawal path
- Tests for every invariant in [solana-program.md](solana-program.md#invariants)
