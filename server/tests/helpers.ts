import { AnchorProvider, Program, Wallet, BN, Idl } from "@coral-xyz/anchor";
import {
  ACCOUNT_SIZE,
  AccountLayout,
  MINT_SIZE,
  TOKEN_PROGRAM_ID,
  createInitializeAccount3Instruction,
  createInitializeMint2Instruction,
  createMintToInstruction,
} from "@solana/spl-token";
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import { createHash } from "crypto";
import { FailedTransactionMetadata, LiteSVM } from "litesvm";
import { expect } from "chai";
import idl from "../target/idl/clearmybill.json";

export const DAY = 86_400;
export const USDC = 1_000_000; // 6 decimals

export class Env {
  svm = new LiteSVM();
  // The provider is only used to build instructions; transactions go through LiteSVM.
  program = new Program(
    idl as Idl,
    new AnchorProvider(new Connection("http://127.0.0.1:1"), new Wallet(Keypair.generate()), {})
  );
  programId = new PublicKey((idl as Idl).address);

  constructor() {
    this.svm.addProgramFromFile(this.programId, `${__dirname}/../target/deploy/clearmybill.so`);
    this.setTime(1_800_000_000);
  }

  now(): number {
    return Number(this.svm.getClock().unixTimestamp);
  }

  setTime(t: number) {
    const c = this.svm.getClock();
    c.unixTimestamp = BigInt(t);
    this.svm.setClock(c);
  }

  wallet(sol = 10): Keypair {
    const kp = Keypair.generate();
    this.svm.airdrop(kp.publicKey, BigInt(sol * LAMPORTS_PER_SOL));
    return kp;
  }

  /** Sends one transaction; returns the failure (or null on success). */
  trySend(ixs: TransactionInstruction[], signers: Keypair[]): FailedTransactionMetadata | null {
    const tx = new Transaction();
    tx.recentBlockhash = this.svm.latestBlockhash();
    tx.feePayer = signers[0].publicKey;
    tx.add(...ixs);
    tx.sign(...signers);
    const res = this.svm.sendTransaction(tx);
    this.svm.expireBlockhash(); // so an identical retry is a new transaction, not a duplicate
    return res instanceof FailedTransactionMetadata ? res : null;
  }

  send(ixs: TransactionInstruction[], signers: Keypair[]) {
    const failed = this.trySend(ixs, signers);
    if (failed) throw new Error(`tx failed: ${failed.toString()}\n${failed.meta().logs().join("\n")}`);
  }

  /** Asserts the transaction fails and its logs mention `reason`. */
  expectFail(ixs: TransactionInstruction[], signers: Keypair[], reason: string) {
    const failed = this.trySend(ixs, signers);
    expect(failed, `expected failure (${reason}) but the transaction succeeded`).to.not.equal(null);
    const logs = failed!.meta().logs().join("\n") + "\n" + failed!.toString();
    expect(logs).to.contain(reason);
  }

  // --- SPL token helpers -------------------------------------------------

  createMint(authority: Keypair): PublicKey {
    const mint = Keypair.generate();
    this.send(
      [
        SystemProgram.createAccount({
          fromPubkey: authority.publicKey,
          newAccountPubkey: mint.publicKey,
          lamports: Number(this.svm.minimumBalanceForRentExemption(BigInt(MINT_SIZE))),
          space: MINT_SIZE,
          programId: TOKEN_PROGRAM_ID,
        }),
        createInitializeMint2Instruction(mint.publicKey, 6, authority.publicKey, null),
      ],
      [authority, mint]
    );
    return mint.publicKey;
  }

  createTokenAccount(payer: Keypair, mint: PublicKey, owner: PublicKey): PublicKey {
    const acct = Keypair.generate();
    this.send(
      [
        SystemProgram.createAccount({
          fromPubkey: payer.publicKey,
          newAccountPubkey: acct.publicKey,
          lamports: Number(this.svm.minimumBalanceForRentExemption(BigInt(ACCOUNT_SIZE))),
          space: ACCOUNT_SIZE,
          programId: TOKEN_PROGRAM_ID,
        }),
        createInitializeAccount3Instruction(acct.publicKey, mint, owner),
      ],
      [payer, acct]
    );
    return acct.publicKey;
  }

  mintTo(mintAuthority: Keypair, mint: PublicKey, to: PublicKey, amount: number) {
    this.send([createMintToInstruction(mint, to, mintAuthority.publicKey, amount)], [mintAuthority]);
  }

  balance(tokenAccount: PublicKey): number {
    const acct = this.svm.getAccount(tokenAccount);
    return Number(AccountLayout.decode(Buffer.from(acct!.data)).amount);
  }

  fetch(name: string, address: PublicKey): any {
    const acct = this.svm.getAccount(address);
    if (!acct) return null;
    return this.program.coder.accounts.decode(name, Buffer.from(acct.data));
  }

  // --- PDAs ---------------------------------------------------------------

  pda(...seeds: (Buffer | Uint8Array)[]): PublicKey {
    return PublicKey.findProgramAddressSync(seeds, this.programId)[0];
  }
  config() {
    return this.pda(Buffer.from("config"));
  }
  facility(authority: PublicKey) {
    return this.pda(Buffer.from("facility"), authority.toBuffer());
  }
  bill(invoiceHash: Buffer) {
    return this.pda(Buffer.from("bill"), invoiceHash);
  }
  vault(bill: PublicKey) {
    return this.pda(Buffer.from("vault"), bill.toBuffer());
  }
  contribution(bill: PublicKey, donor: PublicKey) {
    return this.pda(Buffer.from("contribution"), bill.toBuffer(), donor.toBuffer());
  }
}

export function invoiceHash(facility: PublicKey, invoiceNumber: string): Buffer {
  return createHash("sha256")
    .update(Buffer.concat([facility.toBuffer(), Buffer.from(invoiceNumber.replace(/\s+/g, "").toUpperCase())]))
    .digest();
}

export const bn = (n: number) => new BN(n);
