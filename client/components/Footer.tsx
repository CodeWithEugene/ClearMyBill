import Link from "next/link";
import { Logo } from "./Logo";
import { FOOTER_NAV, SITE } from "@/lib/site";

// Nairobi skyline: an alpha mask (buildings opaque, sky transparent), aspect 929/8959.
// Credited on /terms. Phones get a 1000px-wide slice so the buildings stay legible.
const W = "max(100vw, 1000px)";
const H = `calc(${W} * 0.1037)`;
const MASK = {
  maskImage: "url(/brand/nairobi-skyline-mask.png), linear-gradient(#000, #000)",
  WebkitMaskImage: "url(/brand/nairobi-skyline-mask.png), linear-gradient(#000, #000)",
  maskSize: `${W} auto, 100% 100%`,
  WebkitMaskSize: `${W} auto, 100% 100%`,
  maskPosition: `center top, 0 calc(${H} - 10px)`,
  WebkitMaskPosition: `center top, 0 calc(${H} - 10px)`,
  maskRepeat: "no-repeat",
  WebkitMaskRepeat: "no-repeat",
} as const;

export function Footer() {
  const external = (href: string) => href.startsWith("http");
  return (
    <footer className="band relative mt-0" style={MASK}>
      <div className="wrap pb-8" style={{ paddingTop: `calc(${H} + 40px)` }}>
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 text-center lg:grid-cols-[1.3fr_repeat(4,1fr)] lg:text-left">
          <div className="col-span-2 grid content-start justify-items-center gap-5 lg:col-span-1 lg:justify-items-start">
            <Logo height={64} variant="dark" />
            <p className="max-w-[34ch] text-[#E3E1FF]">{SITE.tagline}</p>
            <p className="text-sm text-[#C9C5FF]">Built in Nairobi for the Dev3pack Global Hackathon 2026.</p>
          </div>
          {FOOTER_NAV.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="mb-4 text-sm font-bold uppercase tracking-[0.08em] text-lime">{col.title}</h2>
              <ul className="grid gap-3">
                {col.links.map((l) => (
                  <li key={l.href}>
                    {external(l.href) ? (
                      <a href={l.href} className="text-[#E3E1FF] no-underline hover:text-white hover:underline" rel="noopener">{l.label}</a>
                    ) : (
                      <Link href={l.href} className="text-[#E3E1FF] no-underline hover:text-white hover:underline">{l.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mt-14 border-t border-white/15 pt-6 text-center text-sm text-[#C9C5FF]">
          © 2026 ClearMyBill · Open source (MIT) · Prototype on Solana devnet. No real money moves.
        </p>
      </div>
    </footer>
  );
}
