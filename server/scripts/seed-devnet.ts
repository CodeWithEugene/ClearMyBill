// Initialises Config with Circle devnet USDC and registers two demo facilities.
// Idempotent: skips anything that already exists. Run: npm run seed
// Admin = the Solana CLI wallet (~/.config/solana/id.json). Demo facility wallets are written to
// scripts/.keys/*.keypair.json (git-ignored) so they can sign confirm/release in demos.
import { AnchorProvider, Idl, Program, Wallet } from "@coral-xyz/anchor";
import { getOrCreateAssociatedTokenAccount } from "@solana/spl-token";
import { Connection, Keypair, PublicKey, SystemProgram } from "@solana/web3.js";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { homedir } from "os";
import idl from "../target/idl/clearmybill.json";

const USDC_DEVNET = new PublicKey("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU");
const FACILITIES = [
  { key: "uhai", name: "Uhai Community Hospital", registryRef: "KMPDC-DEMO-0042" },
  { key: "baraka", name: "Baraka Mission Hospital", registryRef: "DEMO-KE-0002" },
];

const loadKeypair = (path: string) => Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(path, "utf8"))));

function facilityKeypair(key: string): Keypair {
  const dir = `${__dirname}/.keys`;
  const path = `${dir}/${key}.keypair.json`;
  if (existsSync(path)) return loadKeypair(path);
  mkdirSync(dir, { recursive: true });
  const kp = Keypair.generate();
  writeFileSync(path, JSON.stringify(Array.from(kp.secretKey)), { mode: 0o600 });
  return kp;
}

async function main() {
  const connection = new Connection(process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com", "confirmed");
  const admin = loadKeypair(process.env.ADMIN_KEYPAIR ?? `${homedir()}/.config/solana/id.json`);
  const program = new Program(idl as Idl, new AnchorProvider(connection, new Wallet(admin), {}));
  const pda = (...seeds: Buffer[]) => PublicKey.findProgramAddressSync(seeds, program.programId)[0];
  const config = pda(Buffer.from("config"));

  if (await connection.getAccountInfo(config)) {
    console.log(`Config exists: ${config.toBase58()}`);
  } else {
    const sig = await program.methods.initialize(USDC_DEVNET)
      .accountsStrict({ admin: admin.publicKey, config, systemProgram: SystemProgram.programId })
      .rpc();
    console.log(`Config initialised: ${config.toBase58()} (tx ${sig})`);
  }

  for (const f of FACILITIES) {
    const authority = facilityKeypair(f.key);
    const facility = pda(Buffer.from("facility"), authority.publicKey.toBuffer());
    if (await connection.getAccountInfo(facility)) {
      console.log(`${f.name} exists: facility ${facility.toBase58()}, authority ${authority.publicKey.toBase58()}`);
      continue;
    }
    // Admin pays for the facility's USDC payout account (its associated token account).
    const payout = await getOrCreateAssociatedTokenAccount(connection, admin, USDC_DEVNET, authority.publicKey);
    const sig = await program.methods.registerFacility(f.name, f.registryRef)
      .accountsStrict({
        admin: admin.publicKey, config, authority: authority.publicKey, payout: payout.address,
        facility, systemProgram: SystemProgram.programId,
      })
      .rpc();
    console.log(`${f.name} registered: facility ${facility.toBase58()}, authority ${authority.publicKey.toBase58()}, payout ${payout.address.toBase58()} (tx ${sig})`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
