"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { WalletChoices } from "@/components/app/WalletChoices";
import { useSession } from "@/lib/wallet";

type Role = "family" | "donor" | "hospital";
const NEXT: Record<Role, string> = { family: "/start", donor: "/dashboard", hospital: "/hospital" };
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
  const s = useSession();
  const router = useRouter();
  const emailId = useId();

  // Signed in (a signing wallet, or Google via Pollar): go where the person was heading.
  const signedIn = s.canSign || s.pollar.authenticated;
  useEffect(() => {
    if (!signedIn) return;
    const next = new URLSearchParams(window.location.search).get("next");
    router.push(next?.startsWith("/") && !next.startsWith("//") ? next : NEXT[role]);
  }, [signedIn, role, router]);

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

      <div className="mt-8"><WalletChoices /></div>

      {s.pollar.available && !s.pollar.authenticated && (
        <>
          <div className="my-6 flex items-center gap-4 text-sm text-muted"><span className="h-px flex-1 bg-line" />or use your email<span className="h-px flex-1 bg-line" /></div>
          <form onSubmit={(e) => { e.preventDefault(); s.pollar.login(String(new FormData(e.currentTarget).get("email"))); }} className="grid gap-3">
            <label htmlFor={emailId} className="text-sm font-bold">Email</label>
            <input id={emailId} type="email" name="email" required autoComplete="email" inputMode="email" placeholder="you@example.com" className="input" />
            <button type="submit" className="btn btn-primary">Email me a code</button>
          </form>
        </>
      )}

      <p className="mt-4 text-sm text-muted">
        {signUp ? <>Already have an account? <Link href="/sign-in" className="arrow-link">Sign in</Link></> : <>New here? <Link href="/sign-up" className="arrow-link">Create an account</Link></>}
      </p>
      <p className="mt-6 text-xs text-muted">By continuing you agree to our <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy policy</Link>. Prototype on Solana devnet: no real money moves.</p>
    </div>
  );
}
