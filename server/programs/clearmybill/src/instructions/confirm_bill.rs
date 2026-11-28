use anchor_lang::prelude::*;

use crate::errors::ClearMyBillError;
use crate::events::BillConfirmed;
use crate::state::{Bill, BillStatus, Facility};

#[derive(Accounts)]
pub struct ConfirmBill<'info> {
    pub authority: Signer<'info>,
    // `verified` here too: confirming ends donors' right to a refund, and a switched-off
    // facility can't release, so its confirmed bills would be frozen.
    #[account(
        seeds = [b"facility", authority.key().as_ref()],
        bump = facility.bump,
        has_one = authority,
        constraint = facility.verified @ ClearMyBillError::FacilityNotVerified
    )]
    pub facility: Account<'info, Facility>,
    #[account(mut, has_one = facility)]
    pub bill: Account<'info, Bill>,
}

pub fn handler(ctx: Context<ConfirmBill>) -> Result<()> {
    let bill = &mut ctx.accounts.bill;
    require!(bill.status == BillStatus::Pending, ClearMyBillError::WrongStatus);
    require!(Clock::get()?.unix_timestamp <= bill.deadline, ClearMyBillError::DeadlinePassed);
    bill.status = BillStatus::Confirmed;
    emit!(BillConfirmed { bill: bill.key() });
    Ok(())
}
