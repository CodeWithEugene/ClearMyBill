use anchor_lang::prelude::*;
use anchor_spl::token::TokenAccount;

use crate::errors::ClearMyBillError;
use crate::state::{Config, Facility};

#[derive(Accounts)]
pub struct RegisterFacility<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,
    #[account(seeds = [b"config"], bump = config.bump, has_one = admin)]
    pub config: Account<'info, Config>,
    /// CHECK: the hospital's wallet; only its key is stored.
    pub authority: UncheckedAccount<'info>,
    #[account(constraint = payout.mint == config.usdc_mint @ ClearMyBillError::WrongMint)]
    pub payout: Account<'info, TokenAccount>,
    #[account(
        init,
        payer = admin,
        space = 8 + Facility::INIT_SPACE,
        seeds = [b"facility", authority.key().as_ref()],
        bump
    )]
    pub facility: Account<'info, Facility>,
    pub system_program: Program<'info, System>,
}

pub fn handler(ctx: Context<RegisterFacility>, name: String, registry_ref: String) -> Result<()> {
    require!(name.len() <= 64 && registry_ref.len() <= 32, ClearMyBillError::StringTooLong);
    let facility = &mut ctx.accounts.facility;
    facility.authority = ctx.accounts.authority.key();
    facility.payout = ctx.accounts.payout.key();
    facility.name = name;
    facility.registry_ref = registry_ref;
    facility.verified = true;
    facility.bump = ctx.bumps.facility;
    Ok(())
}
