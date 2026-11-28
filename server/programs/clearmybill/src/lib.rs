#![allow(ambiguous_glob_reexports)]
use anchor_lang::prelude::*;

pub mod errors;
pub mod events;
pub mod instructions;
pub mod state;

use instructions::*;

declare_id!("EdW819gsRvpXcGXN4wyTZuMqL47uUqxBuEm9cH4NHQq");

#[program]
pub mod clearmybill {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>, usdc_mint: Pubkey) -> Result<()> {
        instructions::initialize::handler(ctx, usdc_mint)
    }

    pub fn register_facility(ctx: Context<RegisterFacility>, name: String, registry_ref: String) -> Result<()> {
        instructions::register_facility::handler(ctx, name, registry_ref)
    }

    pub fn set_facility_verified(ctx: Context<SetFacilityVerified>, verified: bool) -> Result<()> {
        instructions::set_facility_verified::handler(ctx, verified)
    }

    pub fn create_bill(ctx: Context<CreateBill>, invoice_hash: [u8; 32], target: u64, deadline: i64) -> Result<()> {
        instructions::create_bill::handler(ctx, invoice_hash, target, deadline)
    }

    pub fn confirm_bill(ctx: Context<ConfirmBill>) -> Result<()> {
        instructions::confirm_bill::handler(ctx)
    }

    pub fn contribute(ctx: Context<Contribute>, amount: u64) -> Result<()> {
        instructions::contribute::handler(ctx, amount)
    }

    pub fn release(ctx: Context<Release>) -> Result<()> {
        instructions::release::handler(ctx)
    }

    pub fn cancel_bill(ctx: Context<CancelBill>) -> Result<()> {
        instructions::cancel_bill::handler(ctx)
    }

    pub fn claim_refund(ctx: Context<ClaimRefund>) -> Result<()> {
        instructions::claim_refund::handler(ctx)
    }
}
