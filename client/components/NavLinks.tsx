"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { NAV } from "@/lib/site";

const LINKS = [{ href: "/", label: "Home" }, ...NAV];

/** Main navigation; the current page is marked in indigo (lime on dark) with an underline bar. */
// Dynamic routes (/b/[billId]) only know the path at request time, so it streams in under Suspense.
export function NavLinks({ mobile = false }: { mobile?: boolean }) {
  return <Suspense fallback={<List mobile={mobile} path="" />}><Current mobile={mobile} /></Suspense>;
}

const Current = ({ mobile }: { mobile: boolean }) => <List mobile={mobile} path={usePathname()} />;

function List({ mobile, path }: { mobile: boolean; path: string }) {
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <ul className={mobile ? "grid gap-1" : "flex items-center gap-7"}>
      {LINKS.map((n) => {
        const active = isActive(n.href);
        return (
          <li key={n.href}>
            <Link
              href={n.href}
              aria-current={active ? "page" : undefined}
              className={`nav-link ${mobile ? "block px-4 py-3" : "py-2"} ${active ? "is-active" : ""}`}
            >
              {n.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
