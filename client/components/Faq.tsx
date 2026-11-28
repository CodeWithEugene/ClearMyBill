import type { Faq as FaqItem } from "@/lib/site";

/** One question per row; the first is open, and opening one closes the others (exclusive <details>). */
export function Faq({ items, name = "faq" }: { items: FaqItem[]; name?: string }) {
  return (
    <div className="faq">
      {items.map((f, i) => (
        <details key={f.q} name={name} open={i === 0}>
          <summary>{f.q}</summary>
          <div className="faq-a" dangerouslySetInnerHTML={{ __html: f.a }} />
        </details>
      ))}
    </div>
  );
}
