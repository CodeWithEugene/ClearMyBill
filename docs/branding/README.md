# ClearMyBill brand

> **Status:** draft for review (28 Nov 2026). Colours, type and logo need sign-off before the client is built.
> Open the animated logo: `docs/branding/logo/clearmybill-logo.html` (double-click it, or serve the folder). It has Replay, Pause, theme and view controls.

## 1. The idea in one line

**The cleared bill.** The logo is a hospital bill (a receipt with a tear-off edge) carrying a medical cross with a white tick on it. Bill + hospital + cleared, which is the whole product in one mark.

## 2. Colour

Three brand colours plus paper white. Everything else is a neutral or a status colour.

| Token | Hex | Name | Role | Share of a screen |
|---|---|---|---|---|
| `indigo` | **#3D2BE0** | Trust Indigo | Trust and depth. The bill in the logo, primary buttons, header bands, links on light | ~30% |
| `lime` | **#C8F23A** | Cleared Lime | "Cleared". The cross, the highlighter on "Clear", progress bars, the key number, the main call to action on dark or indigo | ≤10% |
| `ink` | **#121218** | Ink | Text, icons, the dark-mode canvas | ~60% (with white) |
| `paper` | #FFFFFF | Paper | The light canvas, text on indigo or ink | — |

Why these work:
- **Indigo** reads as calm and trustworthy, like a bank, without copying any Kenyan bank's or M-Pesa's colours. White text on it is 8.0:1.
- **Lime** is a highlighter: the colour you'd mark a bill "paid" with. It makes one thing on a screen unmissable, which is why it's rationed.
- **Ink** instead of pure black is softer on phone OLED screens.

### Rules

1. **One lime moment per view.** If two things are lime, neither stands out.
2. **Lime is never text or an icon on white** (1.29:1). On light backgrounds use a lime *fill* with ink text on it, or use indigo.
3. **Indigo is never text on ink** (2.33:1). In dark mode, accent text uses `indigo-text` (#9D92FF); indigo itself appears only as filled surfaces with white text.
4. **The logo carries the depth.** The UI stays flat: no gradients, no glows. Separate layers with colour and spacing, not shadows.

### Contrast (WCAG 2.2, computed)

| Pair | Ratio | Use |
|---|---|---|
| White on Indigo | 8.01 | Buttons, header bands |
| Indigo on White | 8.01 | Links and accent text on light |
| Ink on Lime | 14.41 | Lime buttons, the "Clear" highlight, progress labels |
| Indigo on Lime | 6.19 | Indigo marks on lime fills |
| Ink on White | 18.66 | Body text, light |
| White on Ink | 18.66 | Body text, dark |
| Lime on Ink | 14.41 | Highlights and links, dark |
| `indigo-text` #9D92FF on Ink | 7.10 | Accent text, dark |
| White on raised dark #1E1E28 | 16.52 | Dark cards |
| Lime on White | **1.29 ✗** | Never as text or icon |
| Indigo on Ink | **2.33 ✗** | Never as text |

### Neutrals

| Token | Light | Dark | Use |
|---|---|---|---|
| `canvas` | #FFFFFF | #121218 | Page |
| `surface` | #F5F5F8 | #1E1E28 | Cards, sheets, inputs |
| `line` | #E6E6EE | #2C2C38 | Dividers (decorative only) |
| `control-border` | #8A8A9A (3.40:1) | #6E6E80 (3.74:1) | Input outlines (meets the 3:1 rule for controls) |
| `text-muted` | #5B5B6B (6.66:1) | #A1A1B0 (7.32:1) | Secondary text |
| `indigo-text` | #3D2BE0 (8.01:1) | #9D92FF (7.10:1) | Links and accent text |

### Status colours (data states only, never decoration)

| Token | Light (on white) | Dark (on ink) | Use |
|---|---|---|---|
| `success` | #15803D (5.02:1) | #4ADE80 (10.71:1) | Funds released, bill confirmed |
| `danger` | #C62828 (5.62:1) | #FF6B6B (6.72:1) | Errors, failed transactions, red flags |
| `warning` | #B45309 (5.02:1) | #FBBF24 (11.18:1) | Waiting for the hospital, devnet notices |

Status always comes with an icon or a word, never colour alone.

### Theme tokens (for `client/`)

The site opens in the visitor's system theme and has a toggle that overrides it.

```css
:root {
  color-scheme: light dark;
  --indigo: #3D2BE0; --lime: #C8F23A; --ink: #121218; --paper: #FFFFFF;
  --canvas: light-dark(#FFFFFF, #121218);
  --surface: light-dark(#F5F5F8, #1E1E28);
  --line: light-dark(#E6E6EE, #2C2C38);
  --control-border: light-dark(#8A8A9A, #6E6E80);
  --text: light-dark(#121218, #FFFFFF);
  --text-muted: light-dark(#5B5B6B, #A1A1B0);
  --indigo-text: light-dark(#3D2BE0, #9D92FF);
  --success: light-dark(#15803D, #4ADE80);
  --danger: light-dark(#C62828, #FF6B6B);
  --warning: light-dark(#B45309, #FBBF24);
}
:root[data-theme="light"] { color-scheme: light; }
:root[data-theme="dark"] { color-scheme: dark; }
```

Also add `<meta name="color-scheme" content="light dark">`, and any JS that reads `matchMedia('(prefers-color-scheme: dark)')` must listen for its `change` event.

## 3. Typography

- **Plus Jakarta Sans** (open licence, in `fonts/`) for everything: ExtraBold 800 for display and the wordmark, Bold 700 for headings, SemiBold 600 for buttons and labels, Medium 500 for body. Use tabular figures (`font-variant-numeric: tabular-nums`) for every amount.
- **JetBrains Mono** (open licence) only for transaction hashes, wallet addresses and the invoice hash.
- Scale (mobile → desktop): Display 40/56 · H1 28/40 · H2 22/28 · Title 18/20 · Body 16 · Small 14 · Caption 12. Line height 1.2 for headings, 1.5 for body.

## 4. Logo

### Construction

On a 512 grid:
- **The bill:** a receipt 360 wide with rounded top corners (radius 64) and a tear-off edge of four teeth.
- **The hospital:** a medical cross (arms 236 across, bars 96 thick) centred in the body of the bill.
- **Cleared:** a tick set into the cross. In 3D it's raised white enamel; in the flat files it's indigo, so it stays visible on lime at small sizes.
- **The wordmark:** "ClearMyBill" in Plus Jakarta Sans ExtraBold, tracked −2%. "Clear" sits on a rounded lime highlighter and is always ink. "MyBill" is ink on light and white on dark.

### The animation: the logo assembles itself (2.7 s)

1. The bill spins in from behind.
2. The cross arrives in three parts: the column drops from above, then the arms slide in, and they lock together with a small press.
3. The white tick stamps into the cross.
4. The letters drop into place one by one.
5. The highlighter grows behind "Clear", and the light slides across the gloss.

It then holds the final pose (the exported files play once). The HTML version can sway gently and has a Pause button (WCAG 2.2.2). With `prefers-reduced-motion`, it shows the final pose with no motion.

### Files

| Asset | File | Use |
|---|---|---|
| **Animated logo (source)** | `logo/clearmybill-logo.html` | Marketing hero, splash, demo video. Real-time 3D (Three.js). |
| Navbar / footer animation | `logo/animated/clearmybill-nav-{light,dark}.{webp,webm,mov}` + `-poster.png` | Site header and footer. Plays once. |
| Lockup animation | `logo/animated/clearmybill-lockup-intro-{light,dark}.*` | Larger placements, slides, video |
| Icon animation | `logo/animated/clearmybill-mark-intro-{light,dark}.*` | Loading screens, app splash |
| 3D icon still | `logo/png/clearmybill-mark-3d-{light,dark}.png` (+ `-512`) | Avatars, social, anywhere a still is needed |
| 3D lockup still | `logo/png/clearmybill-lockup-3d-{light,dark}.png` | Docs, decks, README |
| Flat icon | `logo/svg/clearmybill-mark.svg` | Tiny sizes, print, places 3D can't go |
| Flat small icon | `logo/svg/clearmybill-mark-small.svg` | 16–32 px: no tick, bigger cross, three teeth |
| Flat wordmark / lockup | `logo/svg/clearmybill-{wordmark,lockup}-{light,dark}.svg` | Email, print, OG images |
| One-colour icon | `logo/svg/clearmybill-mark-mono.svg` | Embossing, one-colour print (uses `currentColor`) |

Formats: **WebP** (animated, transparent) works in every current browser. **WebM** (VP9 with alpha) is the lightest for Chrome, Edge and Firefox. **MOV** (HEVC with alpha) is for Safari and for editing the demo video on a Mac.

`light` and `dark` mean the background the file sits on: dark versions have white "MyBill" and a brighter rim light.

### Navbar and footer

Use the pre-rendered animation, not the 3D page: it plays once, weighs a fraction as much, and needs no WebGL. Show the right version for the theme, and a still for reduced motion:

```html
<a class="brand" href="/" aria-label="ClearMyBill home">
  <picture class="brand-light">
    <source srcset="/brand/clearmybill-nav-light-poster.png" media="(prefers-reduced-motion: reduce)">
    <img src="/brand/clearmybill-nav-light.webp" alt="" height="40">
  </picture>
  <picture class="brand-dark">
    <source srcset="/brand/clearmybill-nav-dark-poster.png" media="(prefers-reduced-motion: reduce)">
    <img src="/brand/clearmybill-nav-dark.webp" alt="" height="40">
  </picture>
</a>
```
```css
.brand-dark { display: none; }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .brand-light { display: none; }
  :root:not([data-theme="light"]) .brand-dark { display: block; }
}
:root[data-theme="dark"] .brand-light { display: none; }
:root[data-theme="dark"] .brand-dark { display: block; }
```

The footer uses the same markup. To replay on hover, swap to the `.webm`/`.mov` pair in a `<video muted playsinline>` and call `play()` from the start on `pointerenter`.

### Clear space, sizes, don'ts

- **Clear space:** half the icon's width on every side.
- **Minimum size:** 3D icon 40 px tall; flat icon 16 px (use the small variant up to 32 px); wordmark 18 px tall.
- **Don't:** recolour the bill or the cross; put the icon on lime; stretch it; add drop shadows; slant the highlighter; animate faster than the original; set "Clear" in any colour but ink.

## 5. Favicons and app icons

| File | Size | For |
|---|---|---|
| `favicons/favicon.ico` | 16, 32, 48 | Older browsers, Windows |
| `favicons/favicon.svg` | vector | Modern browser tabs. Adds a light rim in dark browser chrome. |
| `favicons/apple-touch-icon.png` | 180 | iOS home screen (opaque, soft paper background) |
| `favicons/icon-192.png`, `icon-512.png` | 192, 512 | Android, PWA install (3D, transparent) |
| `favicons/icon-maskable-512.png` | 512 | Android adaptive icons (art inside the 80% safe circle) |
| `favicons/site.webmanifest` | — | Name, theme colour (indigo), icons |

Tiny sizes (16–48 px) use the flat icon, because 3D detail turns to mush there. From 180 px up, the 3D icon is used.

Copy everything in `favicons/` to `client/public/`, then add to `<head>`:

```html
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#121218" media="(prefers-color-scheme: dark)">
```

## 6. Regenerating

Never hand-edit generated files. Change the source, then rebuild:

```bash
cd docs/branding/tools && npm install
```
```bash
python3 -I build_logo.py
```
```bash
node render.mjs /tmp/cmb-frames && python3 -I export_assets.py /tmp/cmb-frames
```

- `build_logo.py` (needs `fontTools`) holds the geometry and writes the flat SVGs, the favicon SVG, and the geometry inside the 3D page.
- `render.mjs` (needs Google Chrome) renders transparent stills and animation frames.
- `export_assets.py` (needs Pillow and ffmpeg) writes the WebP, WebM, MOV, PNG and favicon files.
