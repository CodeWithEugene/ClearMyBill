import type { ReactNode } from "react";

export function Notice({ tone = "info", children, live }: { tone?: "info" | "warn" | "danger" | "success"; children: ReactNode; live?: boolean }) {
  return (
    <div className={`notice ${tone === "info" ? "" : `notice-${tone}`}`} role={live ? (tone === "danger" ? "alert" : "status") : undefined}>
      {children}
    </div>
  );
}

export const NotDeployed = ({ what = "On-chain actions" }: { what?: string }) => (
  <Notice tone="warn"><b>Program not deployed yet.</b> {what} open once the ClearMyBill program is live on devnet.</Notice>
);

export const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

export function PageHead({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-8">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="text-[clamp(32px,4.4vw,56px)]">{title}</h1>
      {children && <p className="lead mt-4">{children}</p>}
    </header>
  );
}

export function AppMain({ children, narrow }: { children: ReactNode; narrow?: boolean }) {
  return <div className={`wrap py-10 sm:py-14 ${narrow ? "max-w-[720px]" : ""}`}>{children}</div>;
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return <p role="status" className="text-muted">{label}</p>;
}
