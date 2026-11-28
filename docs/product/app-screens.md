# App screens

Every screen works at 360px wide. Every transaction is described in plain words before the user signs.

## Family

### `/start`: start a fundraiser

| Step | Shows | Actions | States |
|---|---|---|---|
| 1. Sign in | Google (Pollar) or Phantom / Solflare | Sign in | Signed out, signing in, signed in |
| 2. Consent | What's public, what's private, how long the image is kept | Accept | Must accept to continue |
| 3. Upload bill | Camera or file picker. JPEG, PNG or PDF, up to 10 MB | Upload | Uploading, reading, failed (retry or enter by hand) |
| 4. Review | Fields Claude read (hospital, invoice no., date, total in KSh, line items), confidence per field, red flags | Edit any field, confirm | Red flags must be acknowledged |
| 5. Hospital | Registry match and the Firecrawl register check | Continue, or "Invite this hospital" | Verified, in a public register but not onboarded, not found |
| 6. Story | Claude's draft in English and Swahili | Edit, regenerate | |
| 7. Publish | Summary: hospital, amount in USDC and KSh, deadline (default 14 days) | Sign `create_bill` | Signing, confirmed, failed |

On success: the bill page, with "Share on WhatsApp" and "Copy link".

### `/dashboard`

Two tabs. **My fundraisers**: each bill's progress, status and share link, and "Cancel" while unconfirmed. **My contributions**: each gift, its status, and "Claim refund" where one is due.

## Donor

### `/b/[billId]`: public bill page

- Hospital name, verified badge, and "Confirmed by the hospital" or "Waiting for hospital confirmation"
- Amount owed, raised and released as a progress bar, in USDC with a KSh estimate
- The family's story
- "Give" button → amount sheet → sign `contribute`
- Activity feed of contributions and releases, each linking to Solana Explorer
- Deadline countdown while unconfirmed
- "Report this fundraiser" link

States: pending, confirmed, settled ("Bill cleared"), refunding, not found.

## Hospital

### `/hospital`: console (facility wallet only)

- **To confirm**: bills naming this facility, with invoice number, amount and date. Action: confirm.
- **Active**: confirmed bills with a vault balance. Action: release funds.
- **History**: releases with Explorer links. CSV export later.

Wallets that aren't a registered facility see a link to `/hospital/apply`.

### `/hospital/apply`

Facility name, registration number, county, contact, payout wallet. Sent to the API for the admin to review.

## Admin

### `/admin` (admin wallet only)

Hospital applications, with the Firecrawl register check beside each. Actions: register on-chain, switch off.
