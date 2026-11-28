import { Keypair, PublicKey, SystemProgram, TransactionInstruction } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, createTransferInstruction } from "@solana/spl-token";
import { expect } from "chai";
import { DAY, Env, USDC, bn, invoiceHash } from "./helpers";

/** A registered hospital, a family, two funded donors and a USDC-like mint. */
async function setup() {
  const env = new Env();
  const admin = env.wallet();
  const mintAuth = env.wallet();
  const usdc = env.createMint(mintAuth);
  const m = env.program.methods;

  env.send([await m.initialize(usdc).accountsStrict({
    admin: admin.publicKey, config: env.config(), systemProgram: SystemProgram.programId,
  }).instruction()], [admin]);

  const registerIx = async (authority: PublicKey, payout: PublicKey, name: string, signer = admin) =>
    m.registerFacility(name, "KMPDC-0001").accountsStrict({
      admin: signer.publicKey, config: env.config(), authority, payout,
      facility: env.facility(authority), systemProgram: SystemProgram.programId,
    }).instruction();

  const hospital = env.wallet();
  const payout = env.createTokenAccount(hospital, usdc, hospital.publicKey);
  const other = env.wallet(); // a second, unrelated hospital
  const otherPayout = env.createTokenAccount(other, usdc, other.publicKey);

  const family = env.wallet();
  const donorA = env.wallet();
  const donorB = env.wallet();
  const attacker = env.wallet();
  const tokenOf: Record<string, PublicKey> = {};
  for (const w of [donorA, donorB, attacker, family, admin]) {
    tokenOf[w.publicKey.toBase58()] = env.createTokenAccount(w, usdc, w.publicKey);
    env.mintTo(mintAuth, usdc, tokenOf[w.publicKey.toBase58()], 10_000 * USDC);
  }
  const tok = (w: Keypair) => tokenOf[w.publicKey.toBase58()];

  const ix = {
    register: registerIx,
    setVerified: (authority: PublicKey, verified: boolean, signer = admin) =>
      m.setFacilityVerified(verified).accountsStrict({
        admin: signer.publicKey, config: env.config(), facility: env.facility(authority),
      }).instruction(),
    createBill: (hash: Buffer, target: number, deadline: number, facilityAuthority = hospital.publicKey, requester = family) => {
      const bill = env.bill(hash);
      return m.createBill([...hash], bn(target), bn(deadline)).accountsStrict({
        requester: requester.publicKey, config: env.config(), facility: env.facility(facilityAuthority),
        bill, vault: env.vault(bill), usdcMint: usdc,
        tokenProgram: TOKEN_PROGRAM_ID, systemProgram: SystemProgram.programId,
      }).instruction();
    },
    confirm: (bill: PublicKey, signer = hospital, facility = env.facility(signer.publicKey)) =>
      m.confirmBill().accountsStrict({ authority: signer.publicKey, facility, bill }).instruction(),
    contribute: (bill: PublicKey, donor: Keypair, amount: number, from = tok(donor)) =>
      m.contribute(bn(amount)).accountsStrict({
        donor: donor.publicKey, bill, vault: env.vault(bill), donorToken: from,
        contribution: env.contribution(bill, donor.publicKey),
        tokenProgram: TOKEN_PROGRAM_ID, systemProgram: SystemProgram.programId,
      }).instruction(),
    release: (bill: PublicKey, signer = hospital, to = payout, facility = env.facility(signer.publicKey)) =>
      m.release().accountsStrict({
        authority: signer.publicKey, facility, bill, vault: env.vault(bill), payout: to,
        tokenProgram: TOKEN_PROGRAM_ID,
      }).instruction(),
    cancel: (bill: PublicKey, signer = family) =>
      m.cancelBill().accountsStrict({ requester: signer.publicKey, bill }).instruction(),
    refund: (bill: PublicKey, signer: Keypair, contributionOf = signer.publicKey, to = tok(signer)) =>
      m.claimRefund().accountsStrict({
        donor: signer.publicKey, bill, contribution: env.contribution(bill, contributionOf),
        vault: env.vault(bill), donorToken: to, tokenProgram: TOKEN_PROGRAM_ID,
      }).instruction(),
  };

  return { env, admin, mintAuth, usdc, hospital, payout, other, otherPayout, family, donorA, donorB, attacker, tok, ix };
}

type Ctx = Awaited<ReturnType<typeof setup>>;

/** Registers both hospitals and opens a 1,000 USDC bill at `hospital`, due in 30 days. */
async function withBill(c: Ctx, invoice = "INV-001", target = 1_000 * USDC) {
  c.env.send([await c.ix.register(c.hospital.publicKey, c.payout, "Uhai Community Hospital")], [c.admin]);
  c.env.send([await c.ix.register(c.other.publicKey, c.otherPayout, "Baraka Mission Hospital")], [c.admin]);
  const hash = invoiceHash(c.env.facility(c.hospital.publicKey), invoice);
  c.env.send([await c.ix.createBill(hash, target, c.env.now() + 30 * DAY)], [c.family]);
  const bill = c.env.bill(hash);
  return { hash, bill, vault: c.env.vault(bill) };
}

/** Invariant 2, checked against on-chain state and the real vault balance. */
function checkAccounting(c: Ctx, bill: PublicKey) {
  const b = c.env.fetch("bill", bill);
  const raised = b.raised.toNumber(), released = b.released.toNumber(), refunded = b.refunded.toNumber();
  expect(released + refunded).to.be.at.most(raised);
  expect(raised).to.be.at.most(b.target.toNumber());
  expect(c.env.balance(c.env.vault(bill))).to.be.at.least(raised - released - refunded);
  return b;
}

const one = async (p: Promise<TransactionInstruction>) => [await p];

describe("clearmybill", () => {
  describe("setup and admin", () => {
    it("initialises Config once", async () => {
      const c = await setup();
      const cfg = c.env.fetch("config", c.env.config());
      expect(cfg.admin.toBase58()).to.equal(c.admin.publicKey.toBase58());
      expect(cfg.usdcMint.toBase58()).to.equal(c.usdc.toBase58());
      c.env.expectFail(await one(c.env.program.methods.initialize(c.usdc).accountsStrict({
        admin: c.attacker.publicKey, config: c.env.config(), systemProgram: SystemProgram.programId,
      }).instruction()), [c.attacker], "already in use");
    });

    it("only the admin registers facilities, with a USDC payout account", async () => {
      const c = await setup();
      c.env.expectFail(await one(c.ix.register(c.hospital.publicKey, c.payout, "Fake", c.attacker)), [c.attacker], "ConstraintHasOne");
      const otherMint = c.env.createMint(c.mintAuth);
      const wrongPayout = c.env.createTokenAccount(c.hospital, otherMint, c.hospital.publicKey);
      c.env.expectFail(await one(c.ix.register(c.hospital.publicKey, wrongPayout, "Uhai")), [c.admin], "WrongMint");
      c.env.expectFail(await one(c.ix.register(c.hospital.publicKey, c.payout, "x".repeat(65))), [c.admin], "StringTooLong");
      c.env.send(await one(c.ix.register(c.hospital.publicKey, c.payout, "Uhai Community Hospital")), [c.admin]);
      const f = c.env.fetch("facility", c.env.facility(c.hospital.publicKey));
      expect(f.verified).to.equal(true);
      expect(f.payout.toBase58()).to.equal(c.payout.toBase58());
      expect(f.name).to.equal("Uhai Community Hospital");
    });

    it("only the admin switches a facility off, and bills can't be opened for it", async () => {
      const c = await setup();
      c.env.send(await one(c.ix.register(c.hospital.publicKey, c.payout, "Uhai")), [c.admin]);
      c.env.expectFail(await one(c.ix.setVerified(c.hospital.publicKey, false, c.attacker)), [c.attacker], "ConstraintHasOne");
      c.env.send(await one(c.ix.setVerified(c.hospital.publicKey, false)), [c.admin]);
      const hash = invoiceHash(c.env.facility(c.hospital.publicKey), "INV-9");
      c.env.expectFail(await one(c.ix.createBill(hash, 100, c.env.now() + 10 * DAY)), [c.family], "FacilityNotVerified");
    });
  });

  describe("create_bill", () => {
    it("validates target and deadline (1 to 60 days out)", async () => {
      const c = await setup();
      c.env.send(await one(c.ix.register(c.hospital.publicKey, c.payout, "Uhai")), [c.admin]);
      const h = invoiceHash(c.env.facility(c.hospital.publicKey), "INV-1");
      const now = c.env.now();
      c.env.expectFail(await one(c.ix.createBill(h, 0, now + 10 * DAY)), [c.family], "ZeroTarget");
      c.env.expectFail(await one(c.ix.createBill(h, 100, now + DAY - 1)), [c.family], "BadDeadline");
      c.env.expectFail(await one(c.ix.createBill(h, 100, now + 60 * DAY + 1)), [c.family], "BadDeadline");
      c.env.send(await one(c.ix.createBill(h, 100, now + 60 * DAY)), [c.family]);
      const b = c.env.fetch("bill", c.env.bill(h));
      expect(b.status).to.deep.equal({ pending: {} });
      expect(b.requester.toBase58()).to.equal(c.family.publicKey.toBase58());
    });

    it("invariant 3: a second bill with the same invoice hash fails", async () => {
      const c = await setup();
      const { hash } = await withBill(c);
      // Same hash, different requester and amount: still rejected.
      c.env.expectFail(await one(c.ix.createBill(hash, 5 * USDC, c.env.now() + 5 * DAY, c.hospital.publicKey, c.attacker)), [c.attacker], "already in use");
      c.env.expectFail(await one(c.ix.createBill(hash, 5 * USDC, c.env.now() + 5 * DAY, c.other.publicKey, c.attacker)), [c.attacker], "already in use");
    });
  });

  describe("happy path", () => {
    it("contribute → confirm → release settles the bill and pays only the facility", async () => {
      const c = await setup();
      const { bill, vault } = await withBill(c);
      c.env.send(await one(c.ix.contribute(bill, c.donorA, 400 * USDC)), [c.donorA]);
      c.env.send(await one(c.ix.contribute(bill, c.donorA, 100 * USDC)), [c.donorA]);
      c.env.send(await one(c.ix.contribute(bill, c.donorB, 200 * USDC)), [c.donorB]);
      expect(c.env.fetch("contribution", c.env.contribution(bill, c.donorA.publicKey)).amount.toNumber()).to.equal(500 * USDC);
      expect(c.env.balance(vault)).to.equal(700 * USDC);
      checkAccounting(c, bill);

      c.env.send(await one(c.ix.confirm(bill)), [c.hospital]);
      c.env.send(await one(c.ix.release(bill)), [c.hospital]);
      expect(c.env.balance(c.payout)).to.equal(700 * USDC);
      expect(c.env.balance(vault)).to.equal(0);
      let b = checkAccounting(c, bill);
      expect(b.status).to.deep.equal({ confirmed: {} });

      // Nothing new to release.
      c.env.expectFail(await one(c.ix.release(bill)), [c.hospital], "NothingToRelease");

      // Confirmed bills keep accepting money (even after the deadline) until fully paid.
      c.env.setTime(c.env.now() + 45 * DAY);
      c.env.send(await one(c.ix.contribute(bill, c.donorB, 300 * USDC)), [c.donorB]);
      c.env.send(await one(c.ix.release(bill)), [c.hospital]);
      expect(c.env.balance(c.payout)).to.equal(1_000 * USDC);
      b = checkAccounting(c, bill);
      expect(b.status).to.deep.equal({ settled: {} });
      expect(b.released.toNumber()).to.equal(1_000 * USDC);
    });
  });

  describe("invariant 1: funds leave a vault only to the facility payout or the original donor", () => {
    it("release can't be pointed at any other token account", async () => {
      const c = await setup();
      const { bill } = await withBill(c);
      c.env.send(await one(c.ix.contribute(bill, c.donorA, 300 * USDC)), [c.donorA]);
      c.env.send(await one(c.ix.confirm(bill)), [c.hospital]);
      // The hospital itself can't redirect to another account it owns.
      const hospitalSide = c.env.createTokenAccount(c.hospital, c.usdc, c.hospital.publicKey);
      c.env.expectFail(await one(c.ix.release(bill, c.hospital, hospitalSide)), [c.hospital], "ConstraintHasOne");
      c.env.expectFail(await one(c.ix.release(bill, c.hospital, c.tok(c.attacker))), [c.hospital], "ConstraintHasOne");
      // Another hospital can't release to its own payout via its own facility account.
      c.env.expectFail(await one(c.ix.release(bill, c.other, c.otherPayout)), [c.other], "ConstraintHasOne");
      c.env.send(await one(c.ix.release(bill)), [c.hospital]);
      expect(c.env.balance(c.payout)).to.equal(300 * USDC);
    });

    it("refunds go only to the donor who gave, never to someone else", async () => {
      const c = await setup();
      const { bill, vault } = await withBill(c);
      c.env.send(await one(c.ix.contribute(bill, c.donorA, 250 * USDC)), [c.donorA]);
      c.env.send(await one(c.ix.cancel(bill)), [c.family]);
      // Attacker claims donor A's contribution: PDA is seeded by the signer, so it doesn't match.
      c.env.expectFail(await one(c.ix.refund(bill, c.attacker, c.donorA.publicKey, c.tok(c.attacker))), [c.attacker], "ConstraintSeeds");
      // Attacker has no contribution of their own.
      c.env.expectFail(await one(c.ix.refund(bill, c.attacker)), [c.attacker], "AccountNotInitialized");
      // Donor A can't send their refund to an account they don't own.
      c.env.expectFail(await one(c.ix.refund(bill, c.donorA, c.donorA.publicKey, c.tok(c.attacker))), [c.donorA], "ConstraintTokenOwner");
      const before = c.env.balance(c.tok(c.donorA));
      c.env.send(await one(c.ix.refund(bill, c.donorA)), [c.donorA]);
      expect(c.env.balance(c.tok(c.donorA)) - before).to.equal(250 * USDC);
      expect(c.env.balance(vault)).to.equal(0);
      checkAccounting(c, bill);
    });

    it("the vault can't be spent with a plain token transfer by anyone", async () => {
      const c = await setup();
      const { bill, vault } = await withBill(c);
      c.env.send(await one(c.ix.contribute(bill, c.donorA, 100 * USDC)), [c.donorA]);
      for (const signer of [c.admin, c.family, c.hospital, c.donorA]) {
        c.env.expectFail([createTransferInstruction(vault, c.tok(c.attacker), signer.publicKey, 1)], [signer], "owner does not match");
      }
      expect(c.env.balance(vault)).to.equal(100 * USDC);
    });
  });

  describe("invariant 2: released + refunded <= raised <= target", () => {
    it("tokens sent straight to the vault can't inflate a release", async () => {
      const c = await setup();
      const { bill, vault } = await withBill(c, "INV-2", 500 * USDC);
      c.env.send(await one(c.ix.contribute(bill, c.donorA, 200 * USDC)), [c.donorA]);
      c.env.send([createTransferInstruction(c.tok(c.attacker), vault, c.attacker.publicKey, 900 * USDC)], [c.attacker]);
      c.env.send(await one(c.ix.confirm(bill)), [c.hospital]);
      c.env.send(await one(c.ix.release(bill)), [c.hospital]);
      const b = checkAccounting(c, bill);
      expect(b.released.toNumber()).to.equal(200 * USDC);
      expect(c.env.balance(c.payout)).to.equal(200 * USDC);
    });

    it("holds across partial refunds after an expired, unconfirmed bill", async () => {
      const c = await setup();
      const { bill } = await withBill(c);
      c.env.send(await one(c.ix.contribute(bill, c.donorA, 300 * USDC)), [c.donorA]);
      c.env.send(await one(c.ix.contribute(bill, c.donorB, 700 * USDC)), [c.donorB]);
      expect(checkAccounting(c, bill).raised.toNumber()).to.equal(1_000 * USDC);
      c.env.setTime(c.env.now() + 31 * DAY);
      c.env.send(await one(c.ix.refund(bill, c.donorA)), [c.donorA]);
      let b = checkAccounting(c, bill);
      expect(b.status).to.deep.equal({ refunding: {} });
      c.env.send(await one(c.ix.refund(bill, c.donorB)), [c.donorB]);
      b = checkAccounting(c, bill);
      expect(b.refunded.toNumber()).to.equal(1_000 * USDC);
    });
  });

  describe("invariant 4: only the facility authority confirms and releases", () => {
    it("rejects every other signer", async () => {
      const c = await setup();
      const { bill } = await withBill(c);
      c.env.send(await one(c.ix.contribute(bill, c.donorA, 100 * USDC)), [c.donorA]);
      const hospitalFacility = c.env.facility(c.hospital.publicKey);
      for (const s of [c.admin, c.family, c.donorA, c.attacker]) {
        // Signer passes the real facility account: seeds don't match the signer.
        c.env.expectFail(await one(c.ix.confirm(bill, s, hospitalFacility)), [s], "ConstraintSeeds");
      }
      // A different registered hospital, with its own facility account: bill names another facility.
      c.env.expectFail(await one(c.ix.confirm(bill, c.other)), [c.other], "ConstraintHasOne");
      c.env.send(await one(c.ix.confirm(bill)), [c.hospital]);

      for (const s of [c.admin, c.family, c.donorA, c.attacker]) {
        c.env.expectFail(await one(c.ix.release(bill, s, c.payout, hospitalFacility)), [s], "ConstraintSeeds");
      }
      c.env.expectFail(await one(c.ix.release(bill, c.other, c.otherPayout)), [c.other], "ConstraintHasOne");
      c.env.send(await one(c.ix.release(bill)), [c.hospital]);
    });

    it("confirm fails twice; release fails before confirmation or once switched off", async () => {
      const c = await setup();
      const { bill } = await withBill(c);
      c.env.send(await one(c.ix.contribute(bill, c.donorA, 100 * USDC)), [c.donorA]);
      c.env.expectFail(await one(c.ix.release(bill)), [c.hospital], "WrongStatus");
      c.env.send(await one(c.ix.confirm(bill)), [c.hospital]);
      c.env.expectFail(await one(c.ix.confirm(bill)), [c.hospital], "WrongStatus");
      c.env.send(await one(c.ix.setVerified(c.hospital.publicKey, false)), [c.admin]);
      c.env.expectFail(await one(c.ix.release(bill)), [c.hospital], "FacilityNotVerified");
    });

    it("confirm fails once the deadline has passed", async () => {
      const c = await setup();
      const { bill } = await withBill(c);
      c.env.setTime(c.env.now() + 30 * DAY + 1);
      c.env.expectFail(await one(c.ix.confirm(bill)), [c.hospital], "DeadlinePassed");
    });

    it("a switched-off facility can't confirm, so its pending bills stay refundable", async () => {
      // Security review finding 1: confirming would move donors' money out of the refundable
      // state while release stays blocked, freezing it until the admin re-verifies the facility.
      const c = await setup();
      const { bill } = await withBill(c);
      c.env.send(await one(c.ix.contribute(bill, c.donorA, 100 * USDC)), [c.donorA]);
      c.env.send(await one(c.ix.setVerified(c.hospital.publicKey, false)), [c.admin]);
      c.env.expectFail(await one(c.ix.confirm(bill)), [c.hospital], "FacilityNotVerified");
      c.env.setTime(c.env.now() + 30 * DAY + 1);
      c.env.send(await one(c.ix.refund(bill, c.donorA)), [c.donorA]);
      checkAccounting(c, bill);
    });
  });

  describe("invariant 5: refunds", () => {
    it("claim_refund fails for a confirmed bill, even after its deadline", async () => {
      const c = await setup();
      const { bill } = await withBill(c);
      c.env.send(await one(c.ix.contribute(bill, c.donorA, 100 * USDC)), [c.donorA]);
      c.env.expectFail(await one(c.ix.refund(bill, c.donorA)), [c.donorA], "NotRefundable"); // pending, not expired
      c.env.send(await one(c.ix.confirm(bill)), [c.hospital]);
      c.env.expectFail(await one(c.ix.refund(bill, c.donorA)), [c.donorA], "NotRefundable");
      c.env.expectFail(await one(c.ix.cancel(bill)), [c.family], "WrongStatus");
      c.env.setTime(c.env.now() + 90 * DAY);
      c.env.expectFail(await one(c.ix.refund(bill, c.donorA)), [c.donorA], "NotRefundable");
    });

    it("claim_refund fails twice for the same contribution", async () => {
      const c = await setup();
      const { bill } = await withBill(c);
      c.env.send(await one(c.ix.contribute(bill, c.donorA, 100 * USDC)), [c.donorA]);
      c.env.send(await one(c.ix.contribute(bill, c.donorB, 100 * USDC)), [c.donorB]);
      c.env.send(await one(c.ix.cancel(bill)), [c.family]);
      c.env.send(await one(c.ix.refund(bill, c.donorA)), [c.donorA]);
      c.env.expectFail(await one(c.ix.refund(bill, c.donorA)), [c.donorA], "AlreadyRefunded");
      expect(c.env.balance(c.env.vault(bill))).to.equal(100 * USDC); // donor B's share untouched
      expect(c.env.fetch("contribution", c.env.contribution(bill, c.donorA.publicKey)).refunded).to.equal(true);
    });

    it("only the requester can cancel", async () => {
      const c = await setup();
      const { bill } = await withBill(c);
      for (const s of [c.admin, c.hospital, c.attacker]) {
        c.env.expectFail(await one(c.ix.cancel(bill, s)), [s], "ConstraintHasOne");
      }
      c.env.send(await one(c.ix.cancel(bill)), [c.family]);
      expect(c.env.fetch("bill", bill).status).to.deep.equal({ refunding: {} });
    });
  });

  describe("invariant 6: contribute is refused when it shouldn't be accepted", () => {
    it("over what's still owed, and zero", async () => {
      const c = await setup();
      const { bill } = await withBill(c);
      c.env.expectFail(await one(c.ix.contribute(bill, c.donorA, 1_000 * USDC + 1)), [c.donorA], "OverTarget");
      c.env.send(await one(c.ix.contribute(bill, c.donorA, 600 * USDC)), [c.donorA]);
      c.env.expectFail(await one(c.ix.contribute(bill, c.donorB, 400 * USDC + 1)), [c.donorB], "OverTarget");
      c.env.expectFail(await one(c.ix.contribute(bill, c.donorB, 0)), [c.donorB], "ZeroAmount");
      c.env.send(await one(c.ix.contribute(bill, c.donorB, 400 * USDC)), [c.donorB]);
      c.env.expectFail(await one(c.ix.contribute(bill, c.donorB, 1)), [c.donorB], "OverTarget");
      checkAccounting(c, bill);
    });

    it("for a settled bill", async () => {
      const c = await setup();
      const { bill } = await withBill(c, "INV-S", 50 * USDC);
      c.env.send(await one(c.ix.contribute(bill, c.donorA, 50 * USDC)), [c.donorA]);
      c.env.send(await one(c.ix.confirm(bill)), [c.hospital]);
      c.env.send(await one(c.ix.release(bill)), [c.hospital]);
      expect(c.env.fetch("bill", bill).status).to.deep.equal({ settled: {} });
      c.env.expectFail(await one(c.ix.contribute(bill, c.donorB, 1)), [c.donorB], "WrongStatus");
    });

    it("for a refunding bill", async () => {
      const c = await setup();
      const { bill } = await withBill(c);
      c.env.send(await one(c.ix.cancel(bill)), [c.family]);
      c.env.expectFail(await one(c.ix.contribute(bill, c.donorA, 1)), [c.donorA], "WrongStatus");
    });

    it("for an expired, unconfirmed bill", async () => {
      const c = await setup();
      const { bill } = await withBill(c);
      c.env.setTime(c.env.now() + 30 * DAY + 1);
      c.env.expectFail(await one(c.ix.contribute(bill, c.donorA, 1)), [c.donorA], "DeadlinePassed");
    });

    it("from a token account of another mint", async () => {
      const c = await setup();
      const { bill } = await withBill(c);
      const fakeMint = c.env.createMint(c.attacker);
      const fake = c.env.createTokenAccount(c.attacker, fakeMint, c.attacker.publicKey);
      c.env.mintTo(c.attacker, fakeMint, fake, 1_000 * USDC);
      c.env.expectFail(await one(c.ix.contribute(bill, c.attacker, 100 * USDC, fake)), [c.attacker], "ConstraintTokenMint");
    });
  });

  describe("invariant 7: the admin can't move funds out of any vault", () => {
    it("has no path to the money, even by re-registering or switching facilities", async () => {
      const c = await setup();
      const { bill, vault } = await withBill(c);
      c.env.send(await one(c.ix.contribute(bill, c.donorA, 300 * USDC)), [c.donorA]);
      c.env.send(await one(c.ix.confirm(bill)), [c.hospital]);

      // Release as admin, to the real payout or to the admin's own account.
      c.env.expectFail(await one(c.ix.release(bill, c.admin, c.payout, c.env.facility(c.hospital.publicKey))), [c.admin], "ConstraintSeeds");
      c.env.expectFail(await one(c.ix.release(bill, c.admin, c.tok(c.admin), c.env.facility(c.hospital.publicKey))), [c.admin], "ConstraintSeeds");
      // Register itself as a facility, then release from that facility.
      c.env.send(await one(c.ix.register(c.admin.publicKey, c.tok(c.admin), "Admin Clinic")), [c.admin]);
      c.env.expectFail(await one(c.ix.release(bill, c.admin, c.tok(c.admin))), [c.admin], "ConstraintHasOne");
      // Re-register the hospital with an admin-owned payout: the facility PDA already exists.
      c.env.expectFail(await one(c.ix.register(c.hospital.publicKey, c.tok(c.admin), "Uhai")), [c.admin], "already in use");
      // Claim a refund as admin.
      c.env.expectFail(await one(c.ix.refund(bill, c.admin)), [c.admin], "AccountNotInitialized");
      // Spend the vault directly.
      c.env.expectFail([createTransferInstruction(vault, c.tok(c.admin), c.admin.publicKey, 1)], [c.admin], "owner does not match");

      expect(c.env.balance(vault)).to.equal(300 * USDC);
      c.env.send(await one(c.ix.release(bill)), [c.hospital]);
      expect(c.env.balance(c.payout)).to.equal(300 * USDC);
    });
  });
});
