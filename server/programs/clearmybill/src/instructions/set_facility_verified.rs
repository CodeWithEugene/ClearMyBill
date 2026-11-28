use anchor_lang::prelude::*;

use crate::state::{Config, Facility};

#[derive(Accounts)]
pub struct SetFacilityVerified<'info> {
    pub admin: Signer<'info>,
    #[account(seeds = [b"config"], bump = config.bump, has_one = admin)]
    pub config: Account<'info, Config>,
    #[account(mut, seeds = [b"facility", facility.authority.as_ref()], bump = facility.bump)]
    pub facility: Account<'info, Facility>,
}

pub fn handler(ctx: Context<SetFacilityVerified>, verified: bool) -> Result<()> {
    ctx.accounts.facility.verified = verified;
    Ok(())
}
