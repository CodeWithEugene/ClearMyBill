use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

use crate::errors::ClearMyBillError;
use crate::events::Contributed;
use crate::state::{Bill, BillStatus, Contribution};

#[derive(Accounts)]
pub struct Contribute<'info> {
    #[account(mut)]
    pub donor: Signer<'info>,
    #[account(mut)]
    pub bill: Account<'info, Bill>,
    #[account(mut, seeds = [Bill::VAULT_SEED, bill.key().as_ref()], bump = bill.vault_bump)]
    pub vault: Account<'info, TokenAccount>,
    #[account(mut, token::mint = vault.mint, token::authority = donor)]
    pub donor_token: Account<'info, TokenAccount>,
    #[account(
        init_if_needed,
        payer = donor,
        space = 8 + Contribution::INIT_SPACE,
        seeds = [b"contribution", bill.key().as_ref(), donor.key().as_ref()],
        bump
    )]
    pub contribution: Account<'info, Contribution>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

pub fn handler(ctx: Context<Contribute>, amount: u64) -> Result<()> {
    require!(amount > 0, ClearMyBillError::ZeroAmount);
    let bill = &mut ctx.accounts.bill;
    match bill.status {
        BillStatus::Pending => require!(
            Clock::get()?.unix_timestamp <= bill.deadline,
            ClearMyBillError::DeadlinePassed
        ),
        BillStatus::Confirmed => {}
        _ => return err!(ClearMyBillError::WrongStatus),
    }
    let owed = bill.target.checked_sub(bill.raised).ok_or(ClearMyBillError::Overflow)?;
    require!(amount <= owed, ClearMyBillError::OverTarget);

    token::transfer(
        CpiContext::new(
            ctx.accounts.token_program.to_account_info(),
            Transfer {
                from: ctx.accounts.donor_token.to_account_info(),
                to: ctx.accounts.vault.to_account_info(),
                authority: ctx.accounts.donor.to_account_info(),
            },
        ),
        amount,
    )?;

    bill.raised = bill.raised.checked_add(amount).ok_or(ClearMyBillError::Overflow)?;
    let contribution = &mut ctx.accounts.contribution;
    if contribution.amount == 0 {
        contribution.bill = bill.key();
        contribution.donor = ctx.accounts.donor.key();
        contribution.bump = ctx.bumps.contribution;
    }
    contribution.amount = contribution.amount.checked_add(amount).ok_or(ClearMyBillError::Overflow)?;

    emit!(Contributed { bill: bill.key(), donor: contribution.donor, amount, raised: bill.raised });
    Ok(())
}
