import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <section className="flex min-h-[calc(100svh-var(--header-h))] items-center">
      <div className="wrap center text-center">
        <p className="eyebrow">404</p>
        <h1>This page isn&apos;t <span className="hl">here</span>.</h1>
        <p className="lead center mt-6">The link may be old, or the bill may have moved. Every bill is still safe in its escrow.</p>
        <div className="btn-row center mt-8"><Link href="/" className="btn btn-primary">Go home</Link><Link href="/faq" className="btn btn-ghost">Read the FAQ</Link></div>
      </div>
    </section>
  );
}
