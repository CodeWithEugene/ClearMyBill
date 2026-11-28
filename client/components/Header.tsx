import Link from "next/link";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { NAV } from "@/lib/site";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-canvas/90 backdrop-blur supports-[backdrop-filter]:bg-canvas/80">
      <div className="wrap flex items-center gap-6" style={{ height: "var(--header-h)" }}>
        <Logo height={52} priority />
        <nav aria-label="Main" className="ml-4 hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="rounded-full px-4 py-2.5 font-semibold text-muted no-underline hover:bg-surface hover:text-text">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Link href="/sign-in" className="btn btn-ghost btn-sm hidden sm:inline-flex">Sign in</Link>
          <Link href="/sign-up" className="btn btn-primary btn-sm hidden md:inline-flex">Start a fundraiser</Link>
          <details className="relative lg:hidden">
            <summary className="grid size-11 cursor-pointer list-none place-items-center rounded-full border border-line [&::-webkit-details-marker]:hidden" aria-label="Menu">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </summary>
            <nav aria-label="Mobile" className="absolute right-0 top-14 w-[min(88vw,340px)] rounded-[var(--radius-m)] border border-line bg-canvas p-3 shadow-xl">
              <ul className="grid gap-1">
                {NAV.map((n) => (
                  <li key={n.href}><Link href={n.href} className="block rounded-xl px-4 py-3 font-semibold no-underline hover:bg-surface">{n.label}</Link></li>
                ))}
                <li><Link href="/families" className="block rounded-xl px-4 py-3 font-semibold no-underline hover:bg-surface">For families</Link></li>
                <li className="mt-2 grid gap-2">
                  <Link href="/sign-in" className="btn btn-ghost btn-sm">Sign in</Link>
                  <Link href="/sign-up" className="btn btn-primary btn-sm">Start a fundraiser</Link>
                </li>
              </ul>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
