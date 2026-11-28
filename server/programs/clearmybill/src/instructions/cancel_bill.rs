use anchor_lang::prelude::*;

use crate::errors::ClearMyBillError;
use crate::events::BillCancelled;
use crate::state::{Bill, BillStatus};

#[derive(Accounts)]
pub struct CancelBill<'info> {
    pub requester: Signer<'info>,
    #[account(mut, has_one = requester)]
    pub bill: Account<'info, Bill>,
}

pub fn handler(ctx: Context<CancelBill>) -> Result<()> {
    let bill = &mut ctx.accounts.bill;
    require!(bill.status == BillStatus::Pending, ClearMyBillError::WrongStatus);
    bill.status = BillStatus::Refunding;
    emit!(BillCancelled { bill: bill.key() });
    Ok(())
}
