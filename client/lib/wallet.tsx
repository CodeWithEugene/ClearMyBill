"use client";

// Two ways in (see client/README.md, "Wallets"):
// - Pollar (Google): sign-in and a Pollar-held Solana wallet. Pollar's SDK signs only transfers for
//   the wallets it holds, not arbitrary program transactions or messages.
// - Wallet Standard (Phantom, Solflare, any detected wallet): signs the API login message and every
//   ClearMyBill transaction.
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { ConnectionProvider, WalletProvider, useWallet } from "@solana/wallet-adapter-react";
import { WalletReadyState, type WalletName } from "@solana/wallet-adapter-base";
import { PollarProvider, usePollar } from "@pollar/react";
import "@pollar/react/styles.css";
import type { Transaction } from "@solana/web3.js";
import { RPC_URL, connection } from "./program";
import type { Signer } from "./api";

const POLLAR_KEY = process.env.NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY;

type PollarState = {
  available: boolean;
  authenticated: boolean;
  address: string | null;
  /** Google by default; with an email, Pollar's email-code sign-in. */
  login: (email?: string) => void;
  logout: () => void;
};
const NO_POLLAR: PollarState = { available: false, authenticated: false, address: null, login: () => {}, logout: () => {} };
const PollarCtx = createContext<PollarState>(NO_POLLAR);

function PollarBridge({ children }: { children: ReactNode }) {
  const p = usePollar();
  const solana = p.wallets.find((x) => x.chain === "SOLANA") ?? null;
  const value = useMemo<PollarState>(() => ({
    available: true,
    authenticated: p.isAuthenticated,
    address: solana?.address ?? null,
    login: (email?: string) => p.login(email ? { provider: "email", email } : { provider: "google" }),
    logout: p.logout,
  }), [p, solana]);
  return <PollarCtx value={value}>{children}</PollarCtx>;
}

// Locked at first render by PollarProvider, so build it once.
const pollarClient = POLLAR_KEY ? { apiKey: POLLAR_KEY } : null;

export function Providers({ children }: { children: ReactNode }) {
  const inner = pollarClient ? <PollarProvider client={pollarClient}><PollarBridge>{children}</PollarBridge></PollarProvider> : children;
  return (
    <ConnectionProvider endpoint={RPC_URL}>
      {/* Empty list: Wallet Standard wallets (Phantom, Solflare, Backpack…) register themselves. */}
      <WalletProvider wallets={[]} autoConnect onError={() => {}}>{inner}</WalletProvider>
    </ConnectionProvider>
  );
}

export const KNOWN_WALLETS = [
  { name: "Phantom", install: "https://phantom.com/download" },
  { name: "Solflare", install: "https://solflare.com/download" },
] as const;

/** The signed-in person, however they signed in. */
export function useSession() {
  const w = useWallet();
  const pollar = useContext(PollarCtx);
  const [error, setError] = useState("");
  const address = w.publicKey?.toBase58() ?? null;

  const signer: Signer | null = address && w.signMessage ? { address, signMessage: w.signMessage } : null;

  const connect = (name: string) => {
    setError("");
    const found = w.wallets.find((x) => x.adapter.name === name);
    if (!found || (found.readyState !== WalletReadyState.Installed && found.readyState !== WalletReadyState.Loadable)) {
      setError(`${name} isn't installed in this browser.`);
      return false;
    }
    // autoConnect connects as soon as a wallet is selected.
    w.select(name as WalletName);
    return true;
  };

  /** Asks the wallet to sign and send, then waits for confirmation. Returns the signature. */
  const send = async (tx: Transaction) => {
    if (!w.publicKey) throw new Error("Connect Phantom or Solflare first.");
    const sig = await w.sendTransaction(tx, connection());
    const res = await connection().confirmTransaction(
      { signature: sig, blockhash: tx.recentBlockhash!, lastValidBlockHeight: tx.lastValidBlockHeight! }, "confirmed");
    if (res.value.err) throw new Error("The transaction failed on-chain.");
    return sig;
  };

  return {
    /** Address that signs transactions (Wallet Standard), else the Pollar wallet for display. */
    address: address ?? pollar.address,
    publicKey: w.publicKey,
    canSign: !!signer,
    signer,
    walletName: w.wallet?.adapter.name ?? null,
    connecting: w.connecting,
    detected: w.wallets.filter((x) => x.readyState === WalletReadyState.Installed).map((x) => x.adapter.name as string),
    connect,
    disconnect: () => w.disconnect(),
    send,
    error,
    pollar,
    pollarConfigured: !!POLLAR_KEY,
  };
}
export type Session = ReturnType<typeof useSession>;
