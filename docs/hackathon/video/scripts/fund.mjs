// Creates the on-camera family and donor keypairs in $SCRATCH/keys (never in the repo) and funds them
// from the admin wallet: a little devnet SOL each, and 3 devnet USDC for the donor. Safe to re-run.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { SCRATCH, loadKeypair, spl, web3 } from "./lib.mjs";

const USDC = new web3.PublicKey("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU");
const conn = new web3.Connection("https://api.devnet.solana.com", "confirmed");
const admin = loadKeypair(join(homedir(), ".config/solana/id.json"));
const uhai = loadKeypair("/Users/eugenius/Work/ClearMyBill/server/scripts/.keys/uhai.keypair.json");

const key = (name) => {
  const dir = join(SCRATCH, "keys"), p = join(dir, `${name}.json`);
  if (existsSync(p)) return loadKeypair(p);
  mkdirSync(dir, { recursive: true });
  const kp = web3.Keypair.generate();
  writeFileSync(p, JSON.stringify(Array.from(kp.secretKey)), { mode: 0o600 });
  return kp;
};
const family = key("family"), donor = key("donor");

const topUp = async (who, sol) => {
  const have = await conn.getBalance(who);
  const want = sol * web3.LAMPORTS_PER_SOL;
  if (have >= want * 0.8) return;
  const tx = new web3.Transaction().add(web3.SystemProgram.transfer({ fromPubkey: admin.publicKey, toPubkey: who, lamports: want - have }));
  await web3.sendAndConfirmTransaction(conn, tx, [admin]);
};
await topUp(family.publicKey, 0.05);
await topUp(donor.publicKey, 0.03);

const from = await spl.getOrCreateAssociatedTokenAccount(conn, admin, USDC, admin.publicKey);
const to = await spl.getOrCreateAssociatedTokenAccount(conn, admin, USDC, donor.publicKey);
const need = 3_000_000n - BigInt((await conn.getTokenAccountBalance(to.address)).value.amount);
if (need > 0n) await spl.transfer(conn, admin, from.address, to.address, admin, need);

for (const [n, kp] of Object.entries({ admin, family, donor, uhai })) {
  const sol = (await conn.getBalance(kp.publicKey)) / web3.LAMPORTS_PER_SOL;
  const ata = spl.getAssociatedTokenAddressSync(USDC, kp.publicKey);
  const u = await conn.getTokenAccountBalance(ata).then((r) => r.value.uiAmountString).catch(() => "0");
  console.log(n, kp.publicKey.toBase58(), `${sol.toFixed(4)} SOL`, `${u} USDC`);
}
