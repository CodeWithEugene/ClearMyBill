use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

use crate::errors::ClearMyBillError;
use crate::events::RefundClaimed;
use crate::state::{Bill, BillStatus, Contribution};

#[derive(Accounts)]
pub struct ClaimRefund<'info> {
    pub donor: Signer<'info>,
    #[account(mut)]
    pub bill: Account<'info, Bill>,
    #[account(
        mut,
        seeds = [b"contribution", bill.key().as_ref(), donor.key().as_ref()],
        bump = contribution.bump,
        has_one = bill,
        has_one = donor
    )]
    pub contribution: Account<'info, Contribution>,
    #[account(mut, seeds = [Bill::VAULT_SEED, bill.key().as_ref()], bump = bill.vault_bump)]
    pub vault: Account<'info, TokenAccount>,
    #[account(mut, token::mint = vault.mint, token::authority = donor)]
    pub donor_token: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

pub fn handler(ctx: Context<ClaimRefund>) -> Result<()> {
    let bill = &mut ctx.accounts.bill;
    let contribution = &mut ctx.accounts.contribution;
    let expired = bill.status == BillStatus::Pending && Clock::get()?.unix_timestamp > bill.deadline;
    require!(bill.status == BillStatus::Refunding || expired, ClearMyBillError::NotRefundable);
    require!(!contribution.refunded, ClearMyBillError::AlreadyRefunded);

    let amount = contribution.amount;
    let seeds: &[&[u8]] = &[Bill::SEED, bill.invoice_hash.as_ref(), &[bill.bump]];
    token::transfer(
        CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            Transfer {
                from: ctx.accounts.vault.to_account_info(),
                to: ctx.accounts.donor_token.to_account_info(),
                authority: bill.to_account_info(),
            },
            &[seeds],
        ),
        amount,
    )?;

    contribution.refunded = true;
    bill.refunded = bill.refunded.checked_add(amount).ok_or(ClearMyBillError::Overflow)?;
    bill.status = BillStatus::Refunding;
    emit!(RefundClaimed { bill: bill.key(), donor: contribution.donor, amount });
    Ok(())
}
