"use client";

import Link from "next/link";
import { useId, useState, useSyncExternalStore } from "react";

type Role = "family" | "donor" | "hospital";
const ROLES: { id: Role; label: string; hint: string }[] = [
  { id: "family", label: "Start a fundraiser", hint: "For a hospital bill" },
  { id: "donor", label: "Give to a bill", hint: "From anywhere" },
  { id: "hospital", label: "A hospital", hint: "Confirm and get paid" },
];

export function AuthPanel({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [picked, setRole] = useState<Role | null>(null);
  const fromUrl = useSyncExternalStore(() => () => {}, () => {
    const as = new URLSearchParams(window.location.search).get("as");
    return as === "donor" || as === "hospital" || as === "family" ? as : null;
  }, () => null);
  const role: Role = picked ?? fromUrl ?? "family";
  const [status, setStatus] = useState("");
  const emailId = useId();

  // Wallet sign-in (Pollar and Wallet Standard) is wired in with the app; until then, say so plainly.
  const soon = (how: string) => setStatus(`${how} sign-in opens with the app on 29 November. Thanks for your patience.`);

  const signUp = mode === "sign-up";
  return (
    <div className="mx-auto w-full max-w-[440px]">
      <h1 className="text-[clamp(32px,3.6vw,44px)]">{signUp ? "Create your account" : "Welcome back"}</h1>
      <p className="mt-3 text-muted">{signUp ? "No password and no seed phrase. Your account is a wallet only you control." : "Sign in to see your fundraisers, gifts and refunds."}</p>

      {signUp && (
        <fieldset className="mt-8">
          <legend className="mb-3 text-sm font-bold">I&apos;m here to</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {ROLES.map((r) => (
              <label key={r.id} className={`cursor-pointer rounded-[var(--radius-s)] border-2 p-3 ${role === r.id ? "border-indigo bg-indigo/5" : "border-line"}`}>
                <input type="radio" name="role" value={r.id} checked={role === r.id} onChange={() => setRole(r.id)} className="visually-hidden" />
                <span className="block text-[15px] font-bold leading-tight">{r.label}</span>
                <span className="mt-1 block text-xs text-muted">{r.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="mt-8 grid gap-3">
        <button type="button" className="btn border-line bg-canvas text-text hover:bg-surface" style={{ borderColor: "var(--control-border)" }} onClick={() => soon("Google")}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
          Continue with Google
        </button>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="btn btn-ghost" onClick={() => soon("Phantom")}>Phantom</button>
          <button type="button" className="btn btn-ghost" onClick={() => soon("Solflare")}>Solflare</button>
        </div>
      </div>

      <div className="my-6 flex items-center gap-4 text-sm text-muted"><span className="h-px flex-1 bg-line" />or use your email<span className="h-px flex-1 bg-line" /></div>

      <form onSubmit={(e) => { e.preventDefault(); soon("Email"); }} className="grid gap-3">
        <label htmlFor={emailId} className="text-sm font-bold">Email</label>
        <input id={emailId} type="email" name="email" required autoComplete="email" inputMode="email" placeholder="you@example.com"
          className="min-h-[52px] rounded-[var(--radius-s)] border-2 bg-canvas px-4 text-[16px] outline-none focus:border-indigo" style={{ borderColor: "var(--control-border)" }} />
        <button type="submit" className="btn btn-primary">Email me a code</button>
      </form>

      <p role="status" aria-live="polite" className="mt-4 min-h-6 text-sm font-semibold text-warning">{status}</p>

      <p className="mt-4 text-sm text-muted">
        {signUp ? <>Already have an account? <Link href="/sign-in" className="arrow-link">Sign in</Link></> : <>New here? <Link href="/sign-up" className="arrow-link">Create an account</Link></>}
      </p>
      <p className="mt-6 text-xs text-muted">By continuing you agree to our <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy policy</Link>. Prototype on Solana devnet: no real money moves.</p>
    </div>
  );
}
