# ClearMyBill hero film: spec

GOAL: In 18 s a visitor gets the whole promise: snap a hospital bill, the money is locked to that hospital, everyone chips in, the hospital gets paid, the bill is cleared. It loops invisibly as the website hero.

OUTPUT: HyperFrames composition, 1920 × 1080, 30 fps, silent (autoplays muted, loops forever on the site). Exports: H.264 MP4, VP9 WebM, and a poster JPG (frame 0 is a bare indigo ground, so use the final logo frame at ~16.4 s as the poster).
TIME: 18 s × 30 = 540 frames. The last frame equals the first (bare solid Indigo ground), so the loop seam is invisible.

LOOK (brand: docs/branding/README.md):
- Grounds are solid colours, never textures: Indigo #3D2BE0 (A, C, E) and Lime #C8F23A (B, D). Never white or Ink: those are the website's light and dark backgrounds, and the film must not blend into them. A ground changes by a colour flood that opens from an object on screen (clip-path circle, 0.45 s, power2.inOut).
- Text: white on Indigo, Ink #121218 on Lime. One focus per shot: on Indigo it is lime (a highlighted word on a rounded lime block, the progress bar); on a Lime ground it is Indigo (the highlight block is Indigo with white text, the stamp is Indigo with white text).
- Type: Plus Jakarta Sans 800 (docs/branding/fonts), display 112 px, tracking −3%, line height 1.0. Body 32 px, weight 600. Wallet addresses and hashes in JetBrains Mono.
- Medium: ClearMyBill's own phone screens (see SCREENS), captured as PNGs in an iPhone frame, then animated in the composition. On-screen text in the phone must be readable at 1080p (≥ 22 px after scaling).
- Logo: the final shot assembles the logo the way the 3D logo does (bill → cross in three parts → white tick → wordmark letters drop → rounded lime highlighter behind "Clear"). Use docs/branding/logo/png/clearmybill-mark-3d-dark.png for the icon and the flat wordmark SVG paths for the letters, or rebuild it from docs/branding/logo/svg.

DEMO DATA (fictional facility, marked as a demo; never use a real hospital's name):
- Hospital: Uhai Community Hospital, Nairobi. Registry ref KMPDC-DEMO-0042.
- Bill: invoice UCH-2026-018442, 26 Nov 2026, total KSh 382,450. Patient shown masked: "J*** K***".
- Target: 2,964.73 USDC (at KSh 129.00 per USDC).
- Donors: Wanjiku (Nairobi), Brian (Doha), Amina (London), Otieno (Atlanta), Grace (Kisumu), + 37 others. Total 42 donors.
- Release transaction: 5qX…9fK (shortened), devnet.

MOTION: arrivals expo.out 0.8 s; floods power2.inOut 0.45 s; exits power2.in 0.25 s with 8 px blur; words blur 6 → 0 px, 0.15 s each, 0.12 s apart; springs back.out(1.4) only for the lock, the stamp and the tick; counters and progress bars are driven by the timeline (no clocks).

SHOTS:
- A 0.0–3.6 Indigo — "A hospital bill. / KSh 382,450." (the amount on a lime block). The phone rises from +220 px showing S1 (camera over the bill); a lime scan line sweeps down the bill; the phone cross-fades to S2 (fields read, each row ticks in); a chip "✓ Bill checked" stamps. Hand-off: a Lime flood opens from the chip.
- B 3.4–7.3 Lime — "Locked to / the hospital." ("the hospital" on an Indigo block). Phone shows S3 (the bill page, "Waiting for hospital"); a padlock icon drops and snaps shut on the hospital badge (back.out); the status flips to "✓ Confirmed by the hospital". Hand-off: an Indigo flood opens from the padlock.
- C 7.2–11.0 Indigo — "Everyone / chips in." White donor chips (name + city) fly in from the left and right edges toward the phone, one after another; the phone shows S4 then S3-progress: the progress bar fills 0 → 100% in lime while "raised" counts 0 → 2,964.73 USDC and the donor count 0 → 42. Hand-off: a Lime flood opens from the full lime progress bar.
- D 10.9–14.6 Lime — "Paid straight / to the hospital." Phone shows S5 (hospital console); the "Release funds" button presses; the phone slides left and the S6 receipt card carries out of it; its lines print; the Indigo "✓ Bill cleared" stamp (white text, white rim) lands (back.out). Hand-off: an Indigo flood opens from the stamp.
- E 14.5–18.0 Indigo — the logo assembles in the centre; under it "Every shilling. Straight to the hospital." words blur in; hold; at 17.3 everything clears (exit 0.25 s) to the bare Indigo ground = frame 0.

SCREENS (build as HTML at iPhone 15 size, 393 × 852 CSS px, render at 3×, then place in an iPhone frame drawn as SVG/HTML: Ink titanium bezel, Dynamic Island, 55 px screen radius, no drop shadow):
- S1 Snap the bill: camera viewfinder with a photo-like bill (white paper, hospital header "UHAI COMMUNITY HOSPITAL", line items, total), corner guides, shutter button, step "3 of 7".
- S2 Review: "Here's what we read" — hospital, invoice no., date, total KSh 382,450, line items with confidence, a green "No red flags" row, button "Looks right".
- S3 Bill page (public): hospital name + "✓ Verified hospital" badge, status pill ("Waiting for hospital" / "✓ Confirmed by the hospital"), amount owed, raised, progress bar, donors count, short story, "Give" button. Variant S3-progress with the bar mid-fill and an activity list.
- S4 Give sheet: bottom sheet over S3: amount 20 USDC (≈ KSh 2,580), "Goes only to Uhai Community Hospital", "Sign with wallet" button.
- S5 Hospital console: "Uhai Community Hospital" header, a confirmed bill card with vault balance 2,964.73 USDC and a "Release funds" button.
- S6 Receipt: "✓ Bill cleared" card — paid to Uhai Community Hospital, 2,964.73 USDC, 42 donors, tx 5qX…9fK, "View on Solana Explorer".
All screens use the brand tokens, Plus Jakarta Sans, the status bar (9:41, signal, battery), and the ClearMyBill icon in the app header where it fits. Light theme.

BANNED: gradients, glows, blur blobs, drop shadows, glass, dark voids with tiny floating UI, three cards in a row as a feature list, tilted 3D phone mockups, logo docked in a corner, text that drifts after landing, real hospital names, made-up statistics about Kenya.

QA: snapshot 1.5, 3.0, 4.5, 6.5, 8.5, 10.0, 12.5, 14.0, 16.0, 17.9 and 0.0 (loop seam: 17.97 must match 0.0). Check every on-screen word is spelled right and the numbers above are consistent across shots.
