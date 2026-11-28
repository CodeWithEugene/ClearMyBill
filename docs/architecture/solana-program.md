# Solana program

Anchor program `clearmybill`, in `server/programs/clearmybill/`. Deployed to devnet. Amounts are in USDC base units (6 decimals).

## Accounts

### `Config`, seeds `["config"]`

| Field | Type | Notes |
|---|---|---|
| `admin` | `Pubkey` | Can register and switch off facilities. Can't move funds. |
| `usdc_mint` | `Pubkey` | The only mint bills accept |
| `bump` | `u8` | |

### `Facility`, seeds `["facility", authority]`

| Field | Type | Notes |
|---|---|---|
| `authority` | `Pubkey` | The hospital's wallet. Signs confirmations and releases. |
| `payout` | `Pubkey` | USDC token account that receives releases |
| `name` | `String` (max 64) | Public facility name |
| `registry_ref` | `String` (max 32) | Public registration number |
| `verified` | `bool` | Only verified facilities can receive new bills and releases |
| `bump` | `u8` | |

### `Bill`, seeds `["bill", invoice_hash]`

| Field | Type | Notes |
|---|---|---|
| `invoice_hash` | `[u8; 32]` | SHA-256 of `facility_pubkey + normalised invoice number`. Makes duplicates impossible. |
| `requester` | `Pubkey` | The family's wallet |
| `facility` | `Pubkey` | The `Facility` account |
| `target` | `u64` | Amount owed, in USDC base units |
| `raised` | `u64` | Total contributed |
| `released` | `u64` | Total paid to the facility |
| `refunded` | `u64` | Total refunded to donors |
| `deadline` | `i64` | Unix time. Unconfirmed bills become refundable after it. |
| `status` | `enum` | `Pending`, `Confirmed`, `Settled`, `Refunding` |
| `created_at` | `i64` | |
| `bump`, `vault_bump` | `u8` | |

**Vault:** a USDC token account at seeds `["vault", bill]`, with the `Bill` PDA as its authority.

### `Contribution`, seeds `["contribution", bill, donor]`

| Field | Type | Notes |
|---|---|---|
| `bill`, `donor` | `Pubkey` | |
| `amount` | `u64` | Running total from this donor to this bill |
| `refunded` | `bool` | |
| `bump` | `u8` | |

## Instructions

| Instruction | Signer | Checks | Effect |
|---|---|---|---|
| `initialize(usdc_mint)` | admin | Config doesn't exist | Creates `Config` |
| `register_facility(name, registry_ref)` | admin | Signer is `config.admin`; payout is a USDC token account | Creates `Facility` with `verified = true` |
| `set_facility_verified(bool)` | admin | Signer is `config.admin` | Switches a facility on or off |
| `create_bill(invoice_hash, target, deadline)` | requester | Facility is verified; `target > 0`; deadline between 1 and 60 days out | Creates `Bill` (status `Pending`) and its vault |
| `confirm_bill()` | facility authority | Bill is `Pending`; deadline not passed; signer matches `bill.facility`; facility still verified | Status → `Confirmed`. Emits `BillConfirmed`. |
| `contribute(amount)` | donor | Status is `Pending` or `Confirmed`; deadline not passed if `Pending`; `amount <= target - raised` | Moves USDC donor → vault; creates or adds to `Contribution` |
| `release()` | facility authority | Status `Confirmed`; facility verified; something left to release | Moves what has been contributed and not yet released (`raised − released`) → `facility.payout`. If `released == target`, status → `Settled`. |
| `cancel_bill()` | requester | Status `Pending` | Status → `Refunding` |
| `claim_refund()` | donor | Status `Refunding`, or `Pending` with deadline passed; contribution not refunded | Moves `contribution.amount` vault → donor; marks refunded. Sets status `Refunding` if needed. |

## Invariants

The test suite must prove each of these:

1. Tokens leave a vault only to `facility.payout` (via `release`) or to the original donor (via `claim_refund`).
2. `released + refunded <= raised <= target`.
3. A second `create_bill` with the same `invoice_hash` fails.
4. `release` and `confirm_bill` fail for any signer except the facility authority.
5. `claim_refund` fails for a confirmed bill, and fails twice for the same contribution.
6. `contribute` fails for a settled, refunding or expired-unconfirmed bill, and for an amount above what's still owed.
7. The admin can't move funds out of any vault.

## Events

`BillCreated { bill, facility, target, deadline }`, `BillConfirmed { bill }`, `Contributed { bill, donor, amount, raised }`, `Released { bill, amount, released }`, `BillCancelled { bill }`, `RefundClaimed { bill, donor, amount }`.

## Known limits

- A confirmed bill that never reaches its target keeps whatever was released. Nothing is refundable after confirmation, because the money is already the hospital's. This is intended: any amount reduces the bill.
- One payout account per facility, fixed at registration. Changing it isn't supported yet (re-registering the same hospital fails by design); see [program-security-review.md](program-security-review.md) for this and other roadmap items.
- `name` and `registry_ref` are public. No patient data is ever stored on-chain.
