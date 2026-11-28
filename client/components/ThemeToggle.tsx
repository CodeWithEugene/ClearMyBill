"use client";

import { useSyncExternalStore } from "react";

export type Theme = "system" | "light" | "dark";
const NEXT: Record<Theme, Theme> = { system: "light", light: "dark", dark: "system" };
const LABEL: Record<Theme, string> = { system: "System theme", light: "Light theme", dark: "Dark theme" };

export function read(): Theme {
  try {
    const t = localStorage.getItem("cmb-theme");
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

export function applyTheme(t: Theme) {
  const root = document.documentElement;
  if (t === "system") delete root.dataset.theme;
  else root.dataset.theme = t;
  try {
    if (t === "system") localStorage.removeItem("cmb-theme");
    else localStorage.setItem("cmb-theme", t);
  } catch {}
  window.dispatchEvent(new Event("cmb-theme"));
}

export const subscribe = (cb: () => void) => {
  window.addEventListener("cmb-theme", cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener("cmb-theme", cb); window.removeEventListener("storage", cb); };
};

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, read, () => "system" as Theme);
  const next = NEXT[theme];
  return (
    <button
      type="button"
      className="grid size-11 place-items-center rounded-full border border-line hover:bg-surface"
      aria-label={`${LABEL[theme]}. Switch to ${LABEL[next].toLowerCase()}`}
      title={LABEL[theme]}
      onClick={() => applyTheme(next)}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {theme === "light" && (<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>)}
        {theme === "dark" && <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />}
        {theme === "system" && (<><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></>)}
      </svg>
    </button>
  );
}

/** Runs before paint (inlined in <head>) so a saved theme and accessibility settings never flash. */
export const PREPAINT = `try{var t=localStorage.getItem("cmb-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`
  // Accessibility panel settings (AccessibilityPanel.tsx): {text, contrast, motion, links, font} → data-a11y-* on <html>
  + `try{var a=JSON.parse(localStorage.getItem("cmb-a11y")||"{}"),d=document.documentElement.dataset;for(var k in a)if(/^(text|contrast|motion|links|font)$/.test(k)&&typeof a[k]==="string")d["a11y"+k[0].toUpperCase()+k.slice(1)]=a[k]}catch(e){}`;
