import Link from "next/link";
import { Logo } from "./Logo";
import { NavLinks } from "./NavLinks";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-canvas">
      <div className="wrap grid grid-cols-[1fr_auto] items-center gap-6 lg:grid-cols-[1fr_auto_1fr]" style={{ height: "var(--header-h)" }}>
        <Logo height={52} priority />
        <nav aria-label="Main" className="hidden lg:block">
          <NavLinks />
        </nav>
        <div className="flex items-center justify-end gap-2">
          <ThemeToggle />
          <Link href="/sign-in" className="btn btn-ghost btn-sm hidden sm:inline-flex">Sign in</Link>
          <Link href="/sign-up" className="btn btn-primary btn-sm hidden md:inline-flex">Start a fundraiser</Link>
          <details className="relative lg:hidden">
            <summary className="grid size-11 cursor-pointer list-none place-items-center rounded-full border border-line [&::-webkit-details-marker]:hidden" aria-label="Menu">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </summary>
            <nav aria-label="Mobile" className="absolute right-0 top-14 w-[min(88vw,340px)] rounded-[var(--radius-m)] border border-line bg-canvas p-3 shadow-xl">
              <NavLinks mobile />
              <div className="mt-3 grid gap-2 border-t border-line pt-3">
                <Link href="/families" className="nav-link block px-4 py-3">For families</Link>
                <Link href="/sign-in" className="btn btn-ghost btn-sm">Sign in</Link>
                <Link href="/sign-up" className="btn btn-primary btn-sm">Start a fundraiser</Link>
              </div>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
