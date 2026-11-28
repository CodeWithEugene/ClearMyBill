"use client";

import { useEffect, useRef, useState } from "react";

/** The looping, silent hero film. Starts paused for visitors who prefer reduced motion or chose "Pause animations". */
export function HeroFilm() {
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(true);

  useEffect(() => {
    const v = ref.current!;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const want = () => mq.matches || document.documentElement.dataset.a11yMotion === "paused";
    const set = (p: boolean) => {
      setPaused(p);
      if (p) v.pause();
      else v.play().catch(() => setPaused(true));
    };
    set(want());
    const onChange = () => set(want());
    mq.addEventListener("change", onChange);
    window.addEventListener("cmb-a11y", onChange); // fired by AccessibilityPanel
    return () => { mq.removeEventListener("change", onChange); window.removeEventListener("cmb-a11y", onChange); };
  }, []);

  const toggle = () => {
    const v = ref.current!;
    if (v.paused) { v.play().catch(() => {}); setPaused(false); } else { v.pause(); setPaused(true); }
  };

  return (
    <figure className="relative m-0">
      <video
        ref={ref}
        className="block aspect-video w-full rounded-[var(--radius-l)] bg-indigo object-cover"
        muted
        loop
        playsInline
        preload="metadata"
        poster="/media/clearmybill-hero-poster.jpg"
        aria-label="ClearMyBill product film: a family photographs a hospital bill, the money is locked to the hospital, friends and family chip in, and the hospital is paid directly."
      >
        <source src="/media/clearmybill-hero.webm" type="video/webm" />
        <source src="/media/clearmybill-hero.mp4" type="video/mp4" />
      </video>
      <button
        type="button"
        onClick={toggle}
        aria-label={paused ? "Play the film" : "Pause the film"}
        className="absolute bottom-4 right-4 grid size-12 place-items-center rounded-full border-2 border-white bg-ink font-extrabold text-white"
      >
        <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span>
      </button>
    </figure>
  );
}
