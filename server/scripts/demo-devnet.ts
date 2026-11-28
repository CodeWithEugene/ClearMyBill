// End-to-end devnet demo that leaves data for judges: three bills created through the live API,
// then on-chain: A stays Pending, B is confirmed and part-funded, C is fully funded, released and Settled.
// Safe to re-run: every step checks on-chain state first. Run after `npm run seed`: npm run demo
// The admin wallet (~/.config/solana/id.json) pays SOL and supplies the donors' devnet USDC.
// Demo wallets (family, donors) are kept in scripts/.keys/*.keypair.json (git-ignored).
import { AnchorProvider, BN, Idl, Program, Wallet, utils } from "@coral-xyz/anchor";
import { TOKEN_PROGRAM_ID, getOrCreateAssociatedTokenAccount, transfer } from "@solana/spl-token";
import {
  Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction,
} from "@solana/web3.js";
import { createHash, createPrivateKey, sign } from "crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { homedir } from "os";
import idl from "../target/idl/clearmybill.json";

const API = process.env.API_URL ?? "https://clearmybill-api.vercel.app/api";
const USDC = new PublicKey("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU");
const UNIT = 1_000_000;
const DAY = 86_400;
const explorer = (kind: "tx" | "address", id: string) => `https://explorer.solana.com/${kind}/${id}?cluster=devnet`;

const loadKeypair = (path: string) => Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(path, "utf8"))));
function demoKeypair(key: string): Keypair {
  const dir = `${__dirname}/.keys`;
  const path = `${dir}/${key}.keypair.json`;
  if (existsSync(path)) return loadKeypair(path);
  mkdirSync(dir, { recursive: true });
  const kp = Keypair.generate();
  writeFileSync(path, JSON.stringify(Array.from(kp.secretKey)), { mode: 0o600 });
  return kp;
}

const connection = new Connection(process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com", "confirmed");
const admin = loadKeypair(process.env.ADMIN_KEYPAIR ?? `${homedir()}/.config/solana/id.json`);
const program = new Program(idl as Idl, new AnchorProvider(connection, new Wallet(admin), { commitment: "confirmed" }));
const m = program.methods;
const pda = (...seeds: Buffer[]) => PublicKey.findProgramAddressSync(seeds, program.programId)[0];
const facilityPda = (authority: PublicKey) => pda(Buffer.from("facility"), authority.toBuffer());
const fetchBill = (bill: PublicKey) => (program.account as any).bill.fetchNullable(bill);
const fetchContribution = (c: PublicKey) => (program.account as any).contribution.fetchNullable(c);

const family = demoKeypair("family");
const donors = [demoKeypair("donor1"), demoKeypair("donor2")];
const uhai = loadKeypair(`${__dirname}/.keys/uhai.keypair.json`);
const baraka = loadKeypair(`${__dirname}/.keys/baraka.keypair.json`);

// Targets: KSh 387 = 3 USDC, 516 = 4 USDC, 258 = 2 USDC (the API converts at KSh 129 per USDC).
const BILLS = [
  {
    key: "A", hospital: uhai, invoiceNumber: "UCH-DEMO-2026-0101", totalKes: 387, patientName: "Achieng Otieno",
    story: {
      en: "Achieng was treated for malaria at Uhai Community Hospital. Help her family clear the bill so she can go home.",
      sw: "Achieng alitibiwa malaria katika Hospitali ya Jamii ya Uhai. Saidia familia yake kulipa bili ili aende nyumbani.",
    },
    contributions: [] as number[], confirm: false, release: false,
  },
  {
    key: "B", hospital: baraka, invoiceNumber: "BMH-DEMO-2026-0207", totalKes: 516, patientName: "Kamau Njoroge",
    story: {
      en: "Kamau had surgery on a broken leg at Baraka Mission Hospital. Every shilling goes straight to the hospital.",
      sw: "Kamau alifanyiwa upasuaji wa mguu uliovunjika katika Hospitali ya Misheni ya Baraka. Kila shilingi inaenda moja kwa moja hospitalini.",
    },
    contributions: [1.5 * UNIT], confirm: true, release: false,
  },
  {
    key: "C", hospital: uhai, invoiceNumber: "UCH-DEMO-2026-0315", totalKes: 258, patientName: "Wanjiru Mwangi",
    story: {
      en: "Wanjiru's newborn spent three nights in the Uhai Community Hospital nursery. The bill is now fully paid.",
      sw: "Mtoto mchanga wa Wanjiru alikaa usiku tatu katika kitalu cha Hospitali ya Jamii ya Uhai. Bili sasa imelipwa yote.",
    },
    contributions: [1.2 * UNIT, 0.8 * UNIT], confirm: true, release: true,
  },
];

async function login(kp: Keypair): Promise<string> {
  const { nonce } = (await (await fetch(`${API}/auth/nonce`)).json()) as { nonce: string };
  const key = createPrivateKey({
    key: {
      kty: "OKP", crv: "Ed25519",
      d: Buffer.from(kp.secretKey.slice(0, 32)).toString("base64url"),
      x: kp.publicKey.toBuffer().toString("base64url"),
    },
    format: "jwk",
  });
  const sig = sign(null, Buffer.from(`ClearMyBill login ${nonce}`), key);
  return `Wallet ${kp.publicKey.toBase58()}:${utils.bytes.bs58.encode(sig)}:${nonce}`;
}

/** Same formula as server/api/src/domain/invoice.ts. */
const invoiceHash = (facility: PublicKey, invoiceNumber: string) =>
  createHash("sha256").update(facility.toBuffer()).update(invoiceNumber.replace(/\s+/g, "").toUpperCase(), "utf8").digest("hex");

async function createApiBill(b: (typeof BILLS)[number]) {
  const facility = facilityPda(b.hospital.publicKey);
  const res = await fetch(`${API}/bills`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: await login(family) },
    body: JSON.stringify({
      manual: true, facility: facility.toBase58(), invoiceNumber: b.invoiceNumber,
      invoiceDate: new Date(Date.now() - 3 * DAY * 1000).toISOString().slice(0, 10),
      totalKes: b.totalKes, patientName: b.patientName, story: b.story,
    }),
  });
  const body: any = await res.json();
  if (res.status === 201) return { billId: body.billId as string, invoiceHash: body.invoiceHash as string, targetUsdc: body.targetUsdc as number };
  if (res.status === 409) {
    // Already created on an earlier run: rebuild what the API would have returned.
    return { billId: "(created earlier)", invoiceHash: invoiceHash(facility, b.invoiceNumber), targetUsdc: Math.round((b.totalKes / 129) * 100) / 100 };
  }
  throw new Error(`POST /bills ${res.status}: ${JSON.stringify(body)}`);
}

async function topUpSol(to: PublicKey, min = 0.05 * LAMPORTS_PER_SOL) {
  if ((await connection.getBalance(to)) >= min) return;
  await sendAndConfirmTransaction(connection, new Transaction().add(
    SystemProgram.transfer({ fromPubkey: admin.publicKey, toPubkey: to, lamports: 0.1 * LAMPORTS_PER_SOL })), [admin]);
}

async function main() {
  const log: string[] = [];
  const tx = (label: string, sig: string) => log.push(`  ${label}: ${explorer("tx", sig)}`);

  for (const w of [family, ...donors, uhai, baraka]) await topUpSol(w.publicKey);

  // Donors' USDC comes from the admin wallet; only what each donor still has to give is sent.
  const adminUsdc = await getOrCreateAssociatedTokenAccount(connection, admin, USDC, admin.publicKey);
  const donorUsdc = await Promise.all(donors.map((d) => getOrCreateAssociatedTokenAccount(connection, admin, USDC, d.publicKey)));
  const config = (await (program.account as any).config.fetch(pda(Buffer.from("config"))));
  if (!config.usdcMint.equals(USDC)) throw new Error("Config mint is not Circle devnet USDC; run the seed first");

  // Check USDC before creating anything, so a short balance doesn't leave half a demo behind.
  let needed = 0;
  for (const b of BILLS) {
    const bill = pda(Buffer.from("bill"), Buffer.from(invoiceHash(facilityPda(b.hospital.publicKey), b.invoiceNumber), "hex"));
    for (const [i, amount] of b.contributions.entries()) {
      if (!(await fetchContribution(pda(Buffer.from("contribution"), bill.toBuffer(), donors[i].publicKey.toBuffer())))) needed += amount;
    }
  }
  const balance = async (a: PublicKey) => Number((await connection.getTokenAccountBalance(a)).value.amount);
  const available = (await balance(adminUsdc.address)) + (await balance(donorUsdc[0].address)) + (await balance(donorUsdc[1].address));
  if (available < needed) {
    throw new Error(`Not enough devnet USDC: send ${(needed - available) / UNIT} USDC to ${admin.publicKey.toBase58()}`);
  }

  for (const b of BILLS) {
    const api = await createApiBill(b);
    const hash = Buffer.from(api.invoiceHash, "hex");
    const bill = pda(Buffer.from("bill"), hash);
    const vault = pda(Buffer.from("vault"), bill.toBuffer());
    const facility = facilityPda(b.hospital.publicKey);
    log.push(`Bill ${b.key}: API id ${api.billId}, target ${api.targetUsdc} USDC, on-chain ${explorer("address", bill.toBase58())}`);

    if (!(await fetchBill(bill))) {
      const sig = await m.createBill([...hash], new BN(Math.round(api.targetUsdc * UNIT)), new BN(Math.floor(Date.now() / 1000) + 30 * DAY))
        .accountsStrict({
          requester: family.publicKey, config: pda(Buffer.from("config")), facility, bill, vault, usdcMint: USDC,
          tokenProgram: TOKEN_PROGRAM_ID, systemProgram: SystemProgram.programId,
        }).signers([family]).rpc();
      tx("create_bill", sig);
    }

    if (b.confirm && "pending" in (await fetchBill(bill)).status) {
      const sig = await m.confirmBill().accountsStrict({ authority: b.hospital.publicKey, facility, bill }).signers([b.hospital]).rpc();
      tx("confirm_bill", sig);
    }

    for (const [i, amount] of b.contributions.entries()) {
      const donor = donors[i];
      const contribution = pda(Buffer.from("contribution"), bill.toBuffer(), donor.publicKey.toBuffer());
      if (await fetchContribution(contribution)) continue;
      const have = Number((await connection.getTokenAccountBalance(donorUsdc[i].address)).value.amount);
      if (have < amount) {
        const need = amount - have;
        const adminHas = Number((await connection.getTokenAccountBalance(adminUsdc.address)).value.amount);
        if (adminHas < need) {
          throw new Error(`Not enough devnet USDC: send at least ${(need - adminHas) / UNIT} USDC to ${admin.publicKey.toBase58()}`);
        }
        await transfer(connection, admin, adminUsdc.address, donorUsdc[i].address, admin, need);
      }
      const sig = await m.contribute(new BN(amount)).accountsStrict({
        donor: donor.publicKey, bill, vault, donorToken: donorUsdc[i].address, contribution,
        tokenProgram: TOKEN_PROGRAM_ID, systemProgram: SystemProgram.programId,
      }).signers([donor]).rpc();
      tx(`contribute ${amount / UNIT} USDC from donor ${i + 1}`, sig);
    }

    const state = await fetchBill(bill);
    if (b.release && "confirmed" in state.status && state.raised.gt(state.released)) {
      const payout = (await (program.account as any).facility.fetch(facility)).payout;
      const sig = await m.release().accountsStrict({
        authority: b.hospital.publicKey, facility, bill, vault, payout, tokenProgram: TOKEN_PROGRAM_ID,
      }).signers([b.hospital]).rpc();
      tx("release", sig);
    }

    const end = await fetchBill(bill);
    log.push(`  status ${Object.keys(end.status)[0]}, raised ${end.raised.toNumber() / UNIT}, released ${end.released.toNumber() / UNIT} USDC`);
  }

  console.log(log.join("\n"));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
