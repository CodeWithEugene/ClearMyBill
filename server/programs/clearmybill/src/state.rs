use anchor_lang::prelude::*;

#[account]
#[derive(InitSpace)]
pub struct Config {
    pub admin: Pubkey,
    pub usdc_mint: Pubkey,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Facility {
    pub authority: Pubkey,
    pub payout: Pubkey,
    #[max_len(64)]
    pub name: String,
    #[max_len(32)]
    pub registry_ref: String,
    pub verified: bool,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace, Debug)]
pub enum BillStatus {
    Pending,
    Confirmed,
    Settled,
    Refunding,
}

#[account]
#[derive(InitSpace)]
pub struct Bill {
    pub invoice_hash: [u8; 32],
    pub requester: Pubkey,
    pub facility: Pubkey,
    pub target: u64,
    pub raised: u64,
    pub released: u64,
    pub refunded: u64,
    pub deadline: i64,
    pub status: BillStatus,
    pub created_at: i64,
    pub bump: u8,
    pub vault_bump: u8,
}

impl Bill {
    pub const SEED: &'static [u8] = b"bill";
    pub const VAULT_SEED: &'static [u8] = b"vault";
}

#[account]
#[derive(InitSpace)]
pub struct Contribution {
    pub bill: Pubkey,
    pub donor: Pubkey,
    pub amount: u64,
    pub refunded: bool,
    pub bump: u8,
}
