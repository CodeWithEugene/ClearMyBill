import Link from "next/link";

/**
 * The looping animated lockup. Light and dark versions swap with the theme; a still shows
 * when the visitor prefers reduced motion.
 */
export function Logo({ height = 40, variant = "auto", priority = false }: { height?: number; variant?: "auto" | "dark"; priority?: boolean }) {
  const loading = priority ? "eager" : "lazy";
  const img = (theme: "light" | "dark") => (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- animated WebP; next/image would freeze it */}
      <img className="logo-anim" src={`/brand/clearmybill-nav-loop-${theme}.webp`} alt="" width={378} height={128} loading={loading} decoding="async" fetchPriority={priority ? "high" : "auto"} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="logo-still" src={`/brand/clearmybill-nav-${theme}-poster.png`} alt="" width={378} height={128} loading="lazy" decoding="async" />
    </>
  );
  return (
    <Link href="/" aria-label="ClearMyBill home" className="inline-flex shrink-0 items-center" style={{ height }}>
      {variant === "dark" ? (
        <span className="h-full">{img("dark")}</span>
      ) : (
        <>
          <span className="on-light h-full">{img("light")}</span>
          <span className="on-dark h-full">{img("dark")}</span>
        </>
      )}
    </Link>
  );
}
