use anchor_lang::prelude::*;
use anchor_spl::token::{Mint, Token, TokenAccount};

use crate::errors::ClearMyBillError;
use crate::events::BillCreated;
use crate::state::{Bill, BillStatus, Config, Facility};

const DAY: i64 = 86_400;

#[derive(Accounts)]
#[instruction(invoice_hash: [u8; 32])]
pub struct CreateBill<'info> {
    #[account(mut)]
    pub requester: Signer<'info>,
    #[account(seeds = [b"config"], bump = config.bump, has_one = usdc_mint)]
    pub config: Account<'info, Config>,
    #[account(
        seeds = [b"facility", facility.authority.as_ref()],
        bump = facility.bump,
        constraint = facility.verified @ ClearMyBillError::FacilityNotVerified
    )]
    pub facility: Account<'info, Facility>,
    // `init` fails if a bill with this invoice hash already exists (invariant 3).
    #[account(
        init,
        payer = requester,
        space = 8 + Bill::INIT_SPACE,
        seeds = [Bill::SEED, invoice_hash.as_ref()],
        bump
    )]
    pub bill: Account<'info, Bill>,
    #[account(
        init,
        payer = requester,
        seeds = [Bill::VAULT_SEED, bill.key().as_ref()],
        bump,
        token::mint = usdc_mint,
        token::authority = bill
    )]
    pub vault: Account<'info, TokenAccount>,
    pub usdc_mint: Account<'info, Mint>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

pub fn handler(ctx: Context<CreateBill>, invoice_hash: [u8; 32], target: u64, deadline: i64) -> Result<()> {
    require!(target > 0, ClearMyBillError::ZeroTarget);
    let now = Clock::get()?.unix_timestamp;
    require!(
        deadline >= now + DAY && deadline <= now + 60 * DAY,
        ClearMyBillError::BadDeadline
    );

    let bill = &mut ctx.accounts.bill;
    bill.invoice_hash = invoice_hash;
    bill.requester = ctx.accounts.requester.key();
    bill.facility = ctx.accounts.facility.key();
    bill.target = target;
    bill.raised = 0;
    bill.released = 0;
    bill.refunded = 0;
    bill.deadline = deadline;
    bill.status = BillStatus::Pending;
    bill.created_at = now;
    bill.bump = ctx.bumps.bill;
    bill.vault_bump = ctx.bumps.vault;

    emit!(BillCreated { bill: bill.key(), facility: bill.facility, target, deadline });
    Ok(())
}
