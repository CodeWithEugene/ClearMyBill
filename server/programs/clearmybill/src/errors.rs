use anchor_lang::prelude::*;

#[error_code]
pub enum ClearMyBillError {
    #[msg("Name or registry reference is too long")]
    StringTooLong,
    #[msg("Payout account is not a USDC token account")]
    WrongMint,
    #[msg("Facility is not verified")]
    FacilityNotVerified,
    #[msg("Target must be greater than zero")]
    ZeroTarget,
    #[msg("Deadline must be between 1 and 60 days from now")]
    BadDeadline,
    #[msg("Bill is not in the required status")]
    WrongStatus,
    #[msg("Bill deadline has passed")]
    DeadlinePassed,
    #[msg("Amount must be greater than zero")]
    ZeroAmount,
    #[msg("Amount exceeds what is still owed")]
    OverTarget,
    #[msg("Nothing to release")]
    NothingToRelease,
    #[msg("Bill is not refundable")]
    NotRefundable,
    #[msg("Contribution already refunded")]
    AlreadyRefunded,
    #[msg("Arithmetic overflow")]
    Overflow,
}
