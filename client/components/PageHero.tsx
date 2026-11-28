import type { ReactNode } from "react";

/** Inner-page header: eyebrow, H1, lead and a direct answer an answer engine can quote. */
export function PageHero({ eyebrow, title, lead, answer, children, tone = "plain" }: {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  answer?: { q: string; a: ReactNode };
  children?: ReactNode;
  tone?: "plain" | "band" | "band-ink" | "band-lime";
}) {
  return (
    <section className={`${tone === "plain" ? "" : tone} pb-[clamp(48px,7vw,96px)] pt-[clamp(56px,8vw,112px)]`}>
      <div className="wrap">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="max-w-[18ch]">{title}</h1>
        {lead && <p className="lead mt-6">{lead}</p>}
        {children && <div className="mt-8">{children}</div>}
        {answer && (
          <p className="answer mt-10">
            <strong>{answer.q}</strong>
            {answer.a}
          </p>
        )}
      </div>
    </section>
  );
}
