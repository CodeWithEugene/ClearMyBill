use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

use crate::errors::ClearMyBillError;
use crate::events::Released;
use crate::state::{Bill, BillStatus, Facility};

#[derive(Accounts)]
pub struct Release<'info> {
    pub authority: Signer<'info>,
    #[account(
        seeds = [b"facility", authority.key().as_ref()],
        bump = facility.bump,
        has_one = authority,
        has_one = payout,
        constraint = facility.verified @ ClearMyBillError::FacilityNotVerified
    )]
    pub facility: Account<'info, Facility>,
    #[account(mut, has_one = facility)]
    pub bill: Account<'info, Bill>,
    #[account(mut, seeds = [Bill::VAULT_SEED, bill.key().as_ref()], bump = bill.vault_bump)]
    pub vault: Account<'info, TokenAccount>,
    #[account(mut, token::mint = vault.mint)]
    pub payout: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

pub fn handler(ctx: Context<Release>) -> Result<()> {
    let bill = &mut ctx.accounts.bill;
    require!(bill.status == BillStatus::Confirmed, ClearMyBillError::WrongStatus);
    // Release what the bill accounted for, not the raw vault balance: tokens sent straight
    // to the vault would otherwise push `released` past `raised` (invariant 2).
    let amount = bill
        .raised
        .checked_sub(bill.released)
        .and_then(|a| a.checked_sub(bill.refunded))
        .ok_or(ClearMyBillError::Overflow)?;
    require!(amount > 0 && ctx.accounts.vault.amount >= amount, ClearMyBillError::NothingToRelease);

    let seeds: &[&[u8]] = &[Bill::SEED, bill.invoice_hash.as_ref(), &[bill.bump]];
    token::transfer(
        CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            Transfer {
                from: ctx.accounts.vault.to_account_info(),
                to: ctx.accounts.payout.to_account_info(),
                authority: bill.to_account_info(),
            },
            &[seeds],
        ),
        amount,
    )?;

    bill.released = bill.released.checked_add(amount).ok_or(ClearMyBillError::Overflow)?;
    if bill.released == bill.target {
        bill.status = BillStatus::Settled;
    }
    emit!(Released { bill: bill.key(), amount, released: bill.released });
    Ok(())
}
