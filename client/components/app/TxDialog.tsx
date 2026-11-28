"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import type { Transaction } from "@solana/web3.js";
import { explorerTx } from "@/lib/program";
import { useSession } from "@/lib/wallet";
import { WalletChoices } from "./WalletChoices";

export const errorText = (e: unknown) => {
  const m = e instanceof Error ? e.message : String(e);
  if (/reject|denied|cancel/i.test(m)) return "You cancelled in your wallet. Nothing was sent.";
  if (/insufficient (funds|lamports)|0x1\b/i.test(m)) return "Not enough SOL or USDC in this wallet. Get devnet SOL at faucet.solana.com and devnet USDC at faucet.circle.com.";
  return m || "Something went wrong.";
};

/**
 * A button that opens a sheet describing the transaction in plain words, then asks the wallet to sign.
 * `build` runs only when the user presses Sign; return null with a message to stop.
 */
export function TxDialog({ label, title, description, build, onDone, children, disabled, primary = true, small }: {
  label: string; title: string; description: ReactNode; children?: ReactNode; disabled?: boolean; primary?: boolean; small?: boolean;
  build: () => Promise<Transaction>; onDone?: (sig: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const s = useSession();
  const titleId = useId();
  const [state, setState] = useState<{ phase: "idle" | "signing" | "done" | "failed"; sig?: string; error?: string }>({ phase: "idle" });

  const sign = async () => {
    setState({ phase: "signing" });
    try {
      const sig = await s.send(await build());
      setState({ phase: "done", sig });
      onDone?.(sig);
    } catch (e) {
      setState({ phase: "failed", error: errorText(e) });
    }
  };

  return (
    <>
      <button type="button" className={`btn ${primary ? "btn-primary" : "btn-ghost"} ${small ? "btn-sm" : ""}`} disabled={disabled}
        onClick={() => { setState({ phase: "idle" }); ref.current?.showModal(); }}>
        {label}
      </button>
      <Sheet ref={ref} labelledBy={titleId}>
        <div className="grid gap-5 p-6 sm:p-8">
          <h2 id={titleId} className="text-[26px]">{title}</h2>
          {children}
          <div className="text-[17px]">{description}</div>
          {!s.canSign ? <WalletChoices signerOnly /> : state.phase === "done" ? (
            <p role="status" className="notice notice-success">
              Done. <a className="arrow-link" href={explorerTx(state.sig!)} target="_blank" rel="noreferrer">View on Solana Explorer ↗</a>
            </p>
          ) : (
            <>
              <p className="text-sm text-muted">Your wallet will show the same transaction. Check it, then approve.</p>
              <p role="status" aria-live="polite" className="min-h-5 text-sm font-semibold text-danger">{state.error}</p>
            </>
          )}
          <div className="btn-row">
            {s.canSign && state.phase !== "done" && (
              <button type="button" className="btn btn-primary" onClick={sign} disabled={state.phase === "signing"}>
                {state.phase === "signing" ? "Waiting for your wallet…" : "Sign in wallet"}
              </button>
            )}
            <button type="button" className="btn btn-ghost" autoFocus onClick={() => ref.current?.close()}>
              {state.phase === "done" ? "Close" : "Cancel"}
            </button>
          </div>
        </div>
      </Sheet>
    </>
  );
}

/** Modal sheet (bottom sheet on phones). Esc, back gesture and a tap outside close it. */
export function Sheet({ ref, labelledBy, children }: { ref: React.Ref<HTMLDialogElement>; labelledBy: string; children: ReactNode }) {
  return (
    <dialog ref={ref} className="sheet" aria-labelledby={labelledBy} {...({ closedby: "any" } as object)}
      onClick={(e) => {
        // Light-dismiss fallback where `closedby` is unsupported (Safari).
        const d = e.currentTarget;
        if ("closedBy" in HTMLDialogElement.prototype || e.target !== d) return;
        const r = d.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
      }}>
      {children}
    </dialog>
  );
}
