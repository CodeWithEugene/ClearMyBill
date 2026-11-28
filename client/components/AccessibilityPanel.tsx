"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { applyTheme, read as readTheme, subscribe as subscribeTheme, type Theme } from "./ThemeToggle";

/** Settings live as data-a11y-* on <html> (styles in globals.css) and in localStorage "cmb-a11y".
 *  PREPAINT in ThemeToggle.tsx re-applies them before first paint. */
type Settings = { text?: "115" | "130"; contrast?: "high"; motion?: "paused"; links?: "underline"; font?: "readable" };
const KEYS = ["text", "contrast", "motion", "links", "font"] as const;
const dataKey = (k: string) => "a11y" + k[0].toUpperCase() + k.slice(1);

function current(): Settings {
  const d = document.documentElement.dataset;
  return Object.fromEntries(KEYS.filter((k) => d[dataKey(k)]).map((k) => [k, d[dataKey(k)]]));
}

function save(s: Settings) {
  const d = document.documentElement.dataset;
  for (const k of KEYS) {
    if (s[k]) d[dataKey(k)] = s[k];
    else delete d[dataKey(k)];
  }
  try {
    if (Object.keys(s).length) localStorage.setItem("cmb-a11y", JSON.stringify(s));
    else localStorage.removeItem("cmb-a11y");
  } catch {}
  window.dispatchEvent(new Event("cmb-a11y"));
}

const TOGGLES = [
  { key: "contrast", on: "high", label: "High contrast", hint: "Stronger text and borders" },
  { key: "motion", on: "paused", label: "Pause animations", hint: "Stops the moving logo and the film" },
  { key: "links", on: "underline", label: "Underline links", hint: "" },
  { key: "font", on: "readable", label: "Readable spacing", hint: "Wider letters, words and lines" },
] as const;
const SIZES = [{ v: "", label: "100%" }, { v: "115", label: "115%" }, { v: "130", label: "130%" }] as const;
const THEMES: { v: Theme; label: string }[] = [{ v: "system", label: "System" }, { v: "light", label: "Light" }, { v: "dark", label: "Dark" }];

export function AccessibilityPanel() {
  const ref = useRef<HTMLDialogElement>(null);
  const [s, setS] = useState<Settings>({});
  const [said, setSaid] = useState("");
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "system" as Theme);

  const open = () => { setS(current()); setSaid(""); ref.current?.showModal(); };
  const update = (next: Settings, message: string) => { save(next); setS(next); setSaid(message); };
  const set = <K extends keyof Settings>(k: K, v: Settings[K] | "", message: string) => {
    const next = { ...s };
    if (v) next[k] = v as Settings[K];
    else delete next[k];
    update(next, message);
  };

  return (
    <>
      <button type="button" className="ft-btn ft-btn-a11y" aria-label="Accessibility settings" aria-haspopup="dialog" onClick={open}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="4.5" r="1.8" fill="currentColor" stroke="none" />
          <path d="M4.5 8.5 12 10l7.5-1.5M12 10v4.5M12 14.5 9 21M12 14.5l3 6.5" />
        </svg>
      </button>
      <dialog ref={ref} className="ft-panel ft-a11y" aria-labelledby="a11y-title" {...{ closedby: "any" }}>
        <div className="ft-head">
          <h2 id="a11y-title" className="ft-title">Accessibility</h2>
          <form method="dialog"><button className="ft-close" aria-label="Close accessibility settings">✕</button></form>
        </div>
        <div className="ft-body">
          <fieldset className="ft-field">
            <legend className="ft-legend">Text size</legend>
            <div className="ft-seg">
              {SIZES.map((o) => (
                <label key={o.label}>
                  <input type="radio" name="a11y-text" checked={(s.text ?? "") === o.v} onChange={() => set("text", o.v, `Text size ${o.label}`)} />
                  <span>{o.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="ft-field">
            <legend className="ft-legend">Theme</legend>
            <div className="ft-seg">
              {THEMES.map((o) => (
                <label key={o.v}>
                  <input type="radio" name="a11y-theme" checked={theme === o.v} onChange={() => { applyTheme(o.v); setSaid(`${o.label} theme`); }} />
                  <span>{o.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <ul className="ft-toggles">
            {TOGGLES.map((t) => (
              <li key={t.key}>
                <label className="ft-toggle">
                  <input type="checkbox" checked={s[t.key] === t.on} onChange={(e) => set(t.key, e.target.checked ? t.on : "", `${t.label} ${e.target.checked ? "on" : "off"}`)} />
                  <span><b>{t.label}</b>{t.hint && <small>{t.hint}</small>}</span>
                </label>
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { update({}, "All settings reset"); applyTheme("system"); }}>Reset all</button>
          <p role="status" className="visually-hidden">{said}</p>
        </div>
      </dialog>
    </>
  );
}
