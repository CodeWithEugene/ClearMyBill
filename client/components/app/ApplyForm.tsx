"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useSession } from "@/lib/wallet";
import { errorText } from "./TxDialog";
import { Notice } from "./ui";

const FIELDS = [
  { name: "name", label: "Facility name", autoComplete: "organization", hint: "As it appears on your licence." },
  { name: "registryRef", label: "Registration number", hint: "Your KMPDC (or other regulator) facility number." },
  { name: "county", label: "County", autoComplete: "address-level1" },
  { name: "contactEmail", label: "Contact email", type: "email", autoComplete: "email" },
] as const;

export function ApplyForm() {
  const s = useSession();
  const [state, setState] = useState<"idle" | "sending" | "sent" | string>("idle");

  if (state === "sent") return <Notice tone="success" live><b>Application sent.</b> The ClearMyBill team checks your registration and registers your wallet on-chain. We&apos;ll email you.</Notice>;

  return (
    <form className="grid max-w-[560px] gap-5" onSubmit={async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
      setState("sending");
      try {
        await api.apply({ name: f.name!, registryRef: f.registryRef!, county: f.county!, contactEmail: f.contactEmail!, payoutWallet: f.payoutWallet! });
        setState("sent");
      } catch (err) {
        setState(errorText(err));
      }
    }}>
      {FIELDS.map((x) => (
        <div key={x.name}>
          <label className="label" htmlFor={x.name}>{x.label}</label>
          <input id={x.name} name={x.name} className="input" required minLength={2} maxLength={x.name === "registryRef" || x.name === "county" ? 40 : 120}
            type={"type" in x ? x.type : "text"} autoComplete={"autoComplete" in x ? x.autoComplete : "off"} aria-describedby={"hint" in x ? `${x.name}-hint` : undefined} />
          {"hint" in x && <p id={`${x.name}-hint`} className="hint">{x.hint}</p>}
        </div>
      ))}
      <div>
        <label className="label" htmlFor="payoutWallet">Hospital wallet (Solana address)</label>
        <input id="payoutWallet" name="payoutWallet" className="input mono" required pattern="[1-9A-HJ-NP-Za-km-z]{32,44}" autoComplete="off" spellCheck={false}
          defaultValue={s.publicKey?.toBase58() ?? ""} key={s.publicKey?.toBase58()} aria-describedby="payout-hint" />
        <p id="payout-hint" className="hint">This wallet signs confirmations and releases. Payments go to its USDC account and nowhere else.</p>
      </div>
      {!["idle", "sending"].includes(state) && <Notice tone="danger" live>{state}</Notice>}
      <button type="submit" className="btn btn-primary w-fit" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send application"}</button>
    </form>
  );
}
