"use client";

import { KNOWN_WALLETS, useSession } from "@/lib/wallet";
import { short } from "./ui";

const GOOGLE = (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
);

/** Google (Pollar), Phantom and Solflare. `signerOnly` hides Google where a signature is required. */
export function WalletChoices({ signerOnly = false }: { signerOnly?: boolean }) {
  const s = useSession();

  if (s.canSign) {
    return (
      <div className="notice notice-success flex flex-wrap items-center justify-between gap-3" role="status">
        <span>Connected with {s.walletName}: <span className="mono">{short(s.publicKey!.toBase58())}</span></span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={s.disconnect}>Disconnect</button>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {!signerOnly && (s.pollar.authenticated ? (
        <div className="notice" role="status">
          Signed in with Google{s.pollar.address && <>: wallet <span className="mono">{short(s.pollar.address)}</span></>}.{" "}
          To sign ClearMyBill transactions, also connect Phantom or Solflare below.{" "}
          <button type="button" className="underline" onClick={s.pollar.logout}>Sign out of Google</button>
        </div>
      ) : (
        <button type="button" className="btn border-line bg-canvas text-text hover:bg-surface" style={{ borderColor: "var(--control-border)" }}
          onClick={() => s.pollar.login()} disabled={!s.pollar.available} aria-describedby={s.pollar.available ? undefined : "pollar-off"}>
          {GOOGLE} Continue with Google
        </button>
      ))}
      {!signerOnly && !s.pollar.available && (
        <p id="pollar-off" className="text-sm text-muted">Google sign-in isn&apos;t set up on this deployment yet (no Pollar key). Use Phantom or Solflare.</p>
      )}
      <div className="grid grid-cols-2 gap-3">
        {KNOWN_WALLETS.map((k) => s.detected.includes(k.name) ? (
          <button key={k.name} type="button" className="btn btn-ghost" disabled={s.connecting} onClick={() => s.connect(k.name)}>
            {s.connecting && s.walletName === k.name ? "Connecting…" : k.name}
          </button>
        ) : (
          <a key={k.name} className="btn btn-ghost" href={k.install} target="_blank" rel="noreferrer">Get {k.name}</a>
        ))}
      </div>
      {s.detected.filter((n) => !KNOWN_WALLETS.some((k) => k.name === n)).map((n) => (
        <button key={n} type="button" className="btn btn-ghost btn-sm" onClick={() => s.connect(n)}>{n}</button>
      ))}
      <p role="status" aria-live="polite" className="min-h-5 text-sm font-semibold text-danger">{s.error}</p>
    </div>
  );
}

/** Renders children once a wallet that can sign is connected; otherwise asks for one. */
export function RequireSigner({ children, why }: { children: React.ReactNode; why: string }) {
  const s = useSession();
  if (s.canSign) return <>{children}</>;
  return (
    <div className="card card-line grid max-w-[520px] gap-4">
      <h2 className="text-[22px]">Connect a wallet</h2>
      <p className="text-muted">{why} ClearMyBill uses Solana devnet: no real money moves.</p>
      <WalletChoices signerOnly={!s.pollar.authenticated} />
    </div>
  );
}
