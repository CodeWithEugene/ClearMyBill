use anchor_lang::prelude::*;

#[event]
pub struct BillCreated {
    pub bill: Pubkey,
    pub facility: Pubkey,
    pub target: u64,
    pub deadline: i64,
}

#[event]
pub struct BillConfirmed {
    pub bill: Pubkey,
}

#[event]
pub struct Contributed {
    pub bill: Pubkey,
    pub donor: Pubkey,
    pub amount: u64,
    pub raised: u64,
}

#[event]
pub struct Released {
    pub bill: Pubkey,
    pub amount: u64,
    pub released: u64,
}

#[event]
pub struct BillCancelled {
    pub bill: Pubkey,
}

#[event]
pub struct RefundClaimed {
    pub bill: Pubkey,
    pub donor: Pubkey,
    pub amount: u64,
}
