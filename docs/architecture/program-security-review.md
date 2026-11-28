# Program security review

A focused review of the `clearmybill` Anchor program, done on 28 November 2026 against commit `bfa1f1e`. It found one real issue, now fixed and covered by a test. It also lists what was checked and found fine, and the risks that remain.

## Scope

- Code: `server/programs/clearmybill/src/` (all 9 instructions, `state.rs`, `errors.rs`).
- Spec: [solana-program.md](solana-program.md), which defines the accounts, instructions and invariants 1 to 7.
- Out of scope: the API, the client, the seed and demo scripts, the SPL Token program and the Anchor framework itself.

## Method

1. Read every `#[derive(Accounts)]` struct and handler against the spec. For each account, asked: who can pass it, what ties it to the other accounts, and what happens if an attacker substitutes a different account of the same type.
2. Played three hostile roles against each instruction: a requester, a donor and a hospital. Each role tried crafted or substituted accounts: a fake mint, a fake vault, someone else's `Contribution`, a `Facility` for a different authority, a `Bill` for a different facility. The admin got the same treatment (invariant 7).
3. Traced every token transfer out of a vault, every status change and every arithmetic operation.
4. Wrote each real issue as a failing test in `server/tests/clearmybill.ts` (LiteSVM, with clock control) before changing the program. Then fixed it and re-ran the full suite.

## Findings

### 1. A switched-off facility could still confirm bills, freezing donors' money (Medium, fixed)

- **Where:** `instructions/confirm_bill.rs`, the `facility` account constraint.
- **Problem:** `release` and `create_bill` both require `facility.verified`, but `confirm_bill` did not. Confirming moves a bill from `Pending` to `Confirmed`, and `claim_refund` refuses confirmed bills. So once the admin had switched a facility off (fraud, or a compromised hospital key), the facility or whoever held its key could still confirm its pending bills. The donors on those bills then lost their right to a refund. Release stays blocked for an unverified facility, so the money would sit frozen in the vault. The only way out was for the admin to re-verify the facility it had just switched off, which pays it.
- **Who is affected:** donors to any pending bill at a switched-off facility.
- **Fix:** `confirm_bill` now has the same `constraint = facility.verified @ FacilityNotVerified` as `release`. Pending bills at a switched-off facility stay pending and become refundable after their deadline. Account layouts and the IDL are unchanged.
- **Test:** `invariant 4 › a switched-off facility can't confirm, so its pending bills stay refundable`. It failed before the fix ("expected failure (FacilityNotVerified) but the transaction succeeded") and passes after it.

No other issue in the reviewed code lets anyone take funds or break invariants 1 to 7.

## Checked and found fine

**Account binding**
- `Config`, `Facility`, `Bill` and `Contribution` are typed `Account<…>`, so Anchor checks both the owner (this program) and the 8-byte discriminator. A forged account, or an account of a different type, is rejected.
- **Vault:** every instruction that touches it re-derives `["vault", bill]` with the stored `vault_bump`. A fake vault fails `ConstraintSeeds`. `create_bill` creates the vault with `token::mint = usdc_mint` and `token::authority = bill`. Only the program can sign for the bill PDA, using seeds `["bill", invoice_hash, bump]`. Signing for a different bill's seeds would yield a different key than the vault's owner, so the token program refuses it.
- **Fake mint:** `create_bill` pins `usdc_mint` to `config.usdc_mint` through `has_one`. `contribute` and `claim_refund` require `donor_token.mint == vault.mint`. `release` requires `payout.mint == vault.mint`, and `register_facility` requires `payout.mint == config.usdc_mint`. A token account of another mint is rejected (tested).
- **Someone else's `Contribution`:** its seeds are `["contribution", bill, signer]` plus `has_one = bill` and `has_one = donor`. A donor can only reach their own record, and refunds go only to a token account the donor owns (`token::authority = donor`). Tested.
- **A `Facility` for a different authority:** in `confirm_bill` and `release`, the facility seeds are derived from the signer's key, and the account also has `has_one = authority`. Tested with the admin, the family, a donor, an attacker and a second hospital.
- **A `Bill` for a different facility:** `has_one = facility` on the bill in `confirm_bill` and `release`. Tested.
- **Payout:** `release` requires `has_one = payout`, so the destination is exactly the account the admin registered. Tested with the hospital's own second account, an attacker's account and another hospital's payout.

**How funds can leave a vault**
- Only two instructions sign for the bill PDA. `release` pays `facility.payout`. `claim_refund` pays the original donor. Nothing else in the program calls `invoke_signed` or uses a `CpiContext` with signer seeds.
- The admin has no instruction that touches a vault. Registering itself as a facility, re-registering an existing facility with a new payout (the PDA already exists), and transferring from the vault directly all fail. Tested (invariant 7).

**Arithmetic and over-contribution**
- Every add and subtract that changes `raised`, `released`, `refunded` or `Contribution.amount` uses `checked_*`. A contribution is capped at `target - raised`. `release` pays the accounted amount (`raised - released - refunded`), not the raw vault balance, so tokens sent straight to the vault can't inflate it (tested).
- `released + refunded <= raised` holds: refunds happen only in `Refunding`, releases only in `Confirmed`, and the program never moves a bill from one of those states to the other.

**Deadlines and status changes**
- Pending → Confirmed (facility, up to and including the deadline); Pending → Refunding (requester cancels, or a donor claims after the deadline); Confirmed → Settled (when `released == target`). Nothing else moves a bill to a new status. Settled and Refunding are terminal. The deadline comparisons are consistent: `<=` for confirm and contribute, `>` for an expiry refund. So no moment allows both confirming and refunding.
- `create_bill` limits the deadline to between 1 and 60 days, so an `i64` overflow can't happen.

**Double refunds and re-initialisation**
- `Contribution.refunded` is set in the same instruction as the transfer. A second claim fails with `AlreadyRefunded` (tested).
- `Config`, `Facility` and `Bill` use `init`, so a second call fails with "already in use". `Contribution` uses `init_if_needed`, but Anchor verifies owner and discriminator on an existing account. The fields are only written when `amount == 0`, which only happens at creation, because an `amount` of zero makes the transfer fail and the whole transaction reverts. The program has no close instruction, so no account can be closed and re-created with fresh state.

**Roles**
- Only the requester can cancel, and only while the bill is `Pending`. Cancelling can only send money back to donors.
- The hospital can't redirect a release, refund to itself, or act on another facility's bills.

## Residual risks and roadmap

These are known and accepted for the hackathon build. None of them lets anyone take donors' money.

1. **One key is both upgrade authority and admin.** `3npo…kC6` can replace the program, which overrides every guarantee above, and it is also `config.admin`. Roadmap: move both to a Squads multisig, put a timelock on upgrades, and make the program immutable once it has been audited.
2. **The admin can freeze, but not move, confirmed funds.** `set_facility_verified(false)` blocks `release`, and confirmed bills aren't refundable. This is a deliberate kill switch for a compromised hospital. However, the same multisig and timelock should govern it. `contribute` also doesn't check `facility.verified`, because it takes no `Facility` account. So donors can keep paying into a confirmed bill whose facility has been switched off. Roadmap: add the facility account to `contribute` (a client-facing instruction change), and add a refund path for bills whose facility has stayed off for a set time.
3. **The facility authority is a single key.** If it is stolen, the thief can confirm and release, but only to the registered payout account. The admin can switch the facility off. Roadmap: a multisig hospital authority.
4. **Invoice-hash squatting.** The program doesn't check that `invoice_hash` is `sha256(facility + invoice number)`. That can't be checked on-chain without publishing the invoice number. Anyone who can guess a hospital's invoice number can create that bill first, with any target and a 1-day deadline. That permanently blocks the genuine bill for the invoice. No money is at risk: the squatted bill can only pay the facility it names, and the hospital won't confirm a wrong amount. Adding the facility to the bill seeds would fix this, but it would change existing bill addresses and the vault signer seeds, which would break the live bills. Roadmap for a v2 layout. Until then, the API should show requesters when an invoice is already taken.
5. **Changing a payout account.** [solana-program.md](solana-program.md) says to switch the facility off and re-register it. Re-registering the same authority fails because the facility PDA already exists. The invariant 7 test relies on this, since it is what stops the admin redirecting payouts. Changing a payout really means registering a new authority, after which the old facility's confirmed bills stay frozen unless it is switched back on. The spec should be corrected.
6. **`initialize` is unguarded.** The first caller becomes admin and chooses the mint. On devnet it was called at deployment by the expected admin, and it can't be called again. A fresh deployment must call it in the same step, or check the program's upgrade authority.
7. **Rent and stray tokens.** The program never closes `Bill`, vault or `Contribution` accounts, so their rent stays locked. Tokens sent straight to a vault (outside `contribute`) are never released or refunded. Neither is a security issue. A future `close_bill` could reclaim both after a bill is settled or fully refunded.
8. **Spec drift.** The spec says `release` moves "the whole vault balance". The code moves `raised - released - refunded`, which is the safer behaviour. The spec should say so.

## Deployment

The fix was deployed to devnet at the same program ID, `EdW819gsRvpXcGXN4wyTZuMqL47uUqxBuEm9cH4NHQq`, in slot 527217848. The program data account was first extended by 10,240 bytes, because the new binary is 56 bytes larger. The bytes on chain match `target/deploy/clearmybill.so`. Account layouts and the IDL are unchanged. All six existing bills, both facilities and the config still decode with the committed IDL, and `/api/v1/stats` still reports 6 bills on chain, 4 of them settled.
