"""Writes composition/index.html (the HyperFrames composition) from composition/edit.js.
Media and captions must be static HTML for HyperFrames, so the page is generated rather than built at runtime.
House style from docs/branding/video/hero: solid Indigo/Lime grounds, floods opening from an object, words blurring in,
phones rising in, springs only for the logo tick, the logo assembling at the start and the end.
Run: python3 scripts/build_page.py
"""
import html, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
COMP = ROOT / "composition"
edit = json.loads(re.search(r"window\.EDIT = (.*);\s*$", (COMP / "edit.js").read_text(), re.S).group(1))
shots = {s["id"]: s for s in edit["shots"]}
TOTAL = edit["total"]

# On-screen copy per shot: eyebrow, headline words (the highlighted part last), optional sub line.
COPY = {
    "p1": ("The problem", ["A", "photo", "and"], "an M-Pesa number.", "Donors send money and hope it reaches the hospital."),
    "p2": ("1 · Snap the bill", ["Claude", "reads"], "the bill.", "Line items that don't add up get flagged."),
    "p3": ("2 · Check the hospital", ["Verified"], "hospitals only.", "From the on-chain registry. One payout account each."),
    "p4": ("3 · Open the escrow", ["One", "signature"], "opens the escrow.", "Tied to this exact invoice. No duplicates."),
    "p5": ("4 · Give", ["Anyone"], "can give.", "USDC from anywhere, in seconds."),
    "p6": ("5 · The hospital confirms", ["Only", "the", "hospital"], "can release.", "Confirm, then release to its payout account."),
    "p10": ("The guarantee", ["Your", "money", "goes"], "to the hospital.", "Or it comes back to you. Nobody else can touch it."),
}
FOUNDER = [
    "Assistant Research and Technical Officer, AHADI (Applied Health Analytics for Delivery and Innovation)",
    "CTO, MediBora: AI maternal health platform, winner of the U.S.–Kenya Stars of Innovation AI Challenge",
    "Built MediTrust: a healthcare financing gateway on openIMIS",
]
e = html.escape
# Wordmark letter outlines, taken from the hero film so the logo matches it exactly.
_hero = (ROOT.parent.parent / "branding/video/hero/index.html").read_text()
LETTERS_JS = json.loads(re.sub(r",\s*\]$", "]", re.search(r"const LETTERS = (\[.*?\]);", _hero, re.S).group(1).strip()))

PX, PY, PS = 1250, 14, 1.13         # phone wrapper position and scale (frame is 429 x 930 CSS px: the 852px page plus a 50px status bar)
DX, DY = 240, 26                     # desktop window position (1440 x 934 with its title bar)
PHONE_C = (PX + 429 * PS / 2, PY + 930 * PS / 2)
DESK_C = (DX + 720, DY + 467)

def fg(ground):
    return "#fff" if ground == "indigo" else "var(--ink)"

def phone_html(s):
    sid = s["id"]
    start = s["start"] + s.get("still", 0)
    still = f'<img class="still" src="assets/chat.png" alt="" id="{sid}-still" />' if s.get("still") else ""
    return f'''
      <div id="{sid}-phone" class="phw" style="left:{PX}px;top:{PY}px">
        <div class="phone"><div class="bezel"></div>
          <div class="scr">
            <div class="sb"><b>9:41</b><span class="sig"><i></i><i></i><i></i><i></i></span><span class="bat"></span></div>
            <video id="{sid}-v" src="assets/clips/{sid}.mp4" data-start="{start:.3f}" data-duration="{s['clip']:.3f}" data-track-index="1" muted playsinline></video>
            {still}
          </div><div class="di"></div>
        </div>
      </div>'''

def desk_html(s):
    sid = s["id"]
    return f'''
      <div id="{sid}-win" class="win" style="left:{DX}px;top:{DY}px">
        <div class="bar"><i></i><i></i><i></i><span class="url" data-layout-ignore>{e(s['url'])}</span></div>
        <div class="wscr"><video id="{sid}-v" src="assets/clips/{sid}.mp4" data-start="{s['start']:.3f}" data-duration="{s['clip']:.3f}" data-track-index="1" muted playsinline></video></div>
      </div>'''

def text_html(s):
    sid = s["id"]
    eyebrow, words, hl, sub = COPY[sid]
    hi = "hl" if s["ground"] == "indigo" else "hl hl-i"
    w = " ".join(f'<span id="{sid}-w{i}">{e(x)}</span>' for i, x in enumerate(words))
    return f'''
      <div id="{sid}-text" class="tx" style="color:{fg(s['ground'])}">
        <div id="{sid}-eb" class="eb">{e(eyebrow)}</div>
        <div class="t">{w}</div>
        <div class="t"><span id="{sid}-hl" class="{hi}">{e(hl)}</span></div>
        <div id="{sid}-sub" class="sub">{e(sub)}</div>
        <div id="{sid}-live" class="live"><b></b>Live site · Solana devnet</div>
      </div>'''

def logo_html(p, tag, note=""):
    return f'''
      <div id="{p}-all" class="layer">
        <svg id="{p}-mark" class="abs" style="left:330px;top:295px;overflow:visible" width="340" height="340" viewBox="0 0 512 512">
          <path id="{p}-bill" d="M76.00 100.00Q76.00 36.00 140.00 36.00L372.00 36.00Q436.00 36.00 436.00 100.00L436.00 430.00Q436.00 440.00 428.19 446.25L398.03 470.38Q391.00 476.00 383.97 470.38L351.47 444.37Q346.00 440.00 340.53 444.37L308.03 470.38Q301.00 476.00 293.97 470.38L261.47 444.37Q256.00 440.00 250.53 444.37L218.03 470.38Q211.00 476.00 203.97 470.38L171.47 444.37Q166.00 440.00 160.53 444.37L128.03 470.38Q121.00 476.00 113.97 470.38L83.81 446.25Q76.00 440.00 76.00 430.00Z" fill="#3D2BE0" stroke="#fff" stroke-width="12" stroke-linejoin="round" />
          <path id="{p}-cv" d="M228 120H284Q304 120 304 140V336Q304 356 284 356H228Q208 356 208 336V140Q208 120 228 120Z" fill="#C8F23A" />
          <path id="{p}-cl" d="M158 190H210V286H158Q138 286 138 266V210Q138 190 158 190Z" fill="#C8F23A" />
          <path id="{p}-cr" d="M302 190H354Q374 190 374 210V266Q374 286 354 286H302Z" fill="#C8F23A" />
          <path id="{p}-tick" d="M209.64 246.36Q207.51 248.49 209.64 250.61L243.23 284.20Q245.35 286.32 247.14 283.91L297.85 215.56Q299.64 213.15 297.230 211.36L282.77 200.64Q280.36 198.85 278.58 201.26L244.44 247.27Q242.65 249.68 240.53 247.56L226.61 233.64Q224.49 231.51 222.36 233.64Z" fill="#fff" />
        </svg>
        <svg id="{p}-word" class="abs" style="left:710px;top:397px;overflow:visible" width="880" height="168" viewBox="-46 -800 5542 1060">
          <defs><clipPath id="{p}-hlclip"><rect id="{p}-hlc" x="-36" y="-865" width="0" height="1015" rx="150" /></clipPath></defs>
          <rect id="{p}-hl" x="-36" y="-865" width="0" height="1015" rx="150" fill="#C8F23A" />
          <g id="{p}-letters" fill="#fff"></g>
        </svg>
        <div class="tag abs" style="left:0;width:1920px;top:695px;text-align:center">{" ".join(f'<span id="{p}-t{i}">{e(w)}</span>' for i, w in enumerate(tag.split()))}</div>
        {f'<div id="{p}-note" class="note abs">{e(note)}</div>' if note else ""}
      </div>'''

# Captions: one static div per cue; position and colour follow the shot the cue starts in.
def shot_at(t):
    cur = edit["shots"][0]
    for s in edit["shots"]:
        if s["start"] <= t + 1e-6:
            cur = s
    return cur

caps = []
for i, c in enumerate(edit["captions"]):
    s = shot_at(c["start"])
    cls = "cap cap-l" if s["kind"] == "phone" else "cap cap-c"
    caps.append(f'<div id="cap{i}" class="{cls}" style="color:{fg(s["ground"])}">{e(c["text"])}</div>')

body = []
for s in edit["shots"]:
    if s["kind"] == "phone":
        body.append(text_html(s) + phone_html(s))
    elif s["kind"] == "desk":
        body.append(desk_html(s))
body.append('''
      <div id="card7-text" class="center t" style="color:var(--ink)"><span id="card7-w0">Check</span> <span id="card7-w1">it</span> <span id="card7-hl" class="hl hl-i">on-chain.</span></div>
      <div id="founder-text" class="founder" data-hold>
        <div class="fn"><span id="founder-w0">Built</span> <span id="founder-w1">by</span> <span id="founder-w2" class="hl">Eugene Mutembei</span> <span id="founder-w3">· Nairobi</span></div>
        ''' + "".join(f'<div id="founder-l{i}" class="fl">{e(x)}</div>' for i, x in enumerate(FOUNDER)) + '''
      </div>''')
body.append(logo_html("i", "Straight to the hospital."))
body.append(logo_html("o", "Every shilling. Straight to the hospital.", "Devnet prototype. No real money moves."))

floods = []
prev = edit["shots"][0]
for s in edit["shots"][1:]:
    if s["ground"] != prev["ground"]:
        floods.append(f'<div id="fl-{s["id"]}" class="layer flood" style="background:var(--{s["ground"]})"></div>')
    prev = s

page = f'''<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <!-- Generated by scripts/build_page.py from edit.js. Edit the generator, not this file. -->
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      @font-face {{ font-family: "Plus Jakarta Sans"; src: url("assets/fonts/PlusJakartaSans.ttf") format("truetype"); font-weight: 200 800; }}
      @font-face {{ font-family: "JetBrains Mono"; src: url("assets/fonts/JetBrainsMono.ttf") format("truetype"); font-weight: 100 800; }}
      :root {{ --indigo: #3d2be0; --lime: #c8f23a; --ink: #121218; --muted: #5b5b6b; }}
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ width: 1920px; height: 1080px; overflow: hidden; background: var(--indigo); }}
      #root {{ position: relative; width: 100%; height: 100%; font-family: "Plus Jakarta Sans", sans-serif; -webkit-font-smoothing: antialiased; overflow: hidden; }}
      .layer {{ position: absolute; inset: 0; }}
      .abs {{ position: absolute; }}
      .flood {{ opacity: 0; }}
      .tx {{ position: absolute; left: 130px; top: 150px; width: 1060px; opacity: 1; }}
      .eb {{ font-weight: 800; font-size: 28px; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 26px; opacity: 0.85; }}
      .t {{ font-weight: 800; font-size: 92px; letter-spacing: -0.03em; line-height: 1.08; white-space: nowrap; }}
      .t span {{ display: inline-block; }}
      .hl {{ background: var(--lime); color: var(--ink); padding: 0 16px 6px; border-radius: 22px; margin-left: -16px; display: inline-block; }}
      .hl-i {{ background: var(--indigo); color: #fff; }}
      .sub {{ font-weight: 600; font-size: 34px; line-height: 1.3; margin-top: 30px; width: 900px; }}
      .live {{ display: inline-flex; align-items: center; gap: 12px; margin-top: 34px; font-weight: 700; font-size: 28px; padding: 9px 20px; border-radius: 99px; border: 2px solid currentColor; opacity: 0.9; }}
      .live b {{ width: 12px; height: 12px; border-radius: 99px; background: currentColor; }}
      .cap {{ position: absolute; font-weight: 700; font-size: 40px; line-height: 1.25; opacity: 0; }}
      .cap-l {{ left: 130px; top: 840px; width: 1000px; }}
      .cap-c {{ left: 160px; width: 1600px; top: 978px; text-align: center; font-size: 38px; }}
      /* Phone: the live-site recording inside an iPhone 15-style frame (Ink bezel, Dynamic Island, 55px radius), as in the hero film. */
      .phw {{ position: absolute; width: {429 * PS}px; height: {930 * PS}px; opacity: 0; }}
      .phone {{ position: absolute; left: 0; top: 0; width: 429px; height: 930px; transform: scale({PS}); transform-origin: 0 0; }}
      .bezel {{ position: absolute; left: 4px; top: 0; width: 421px; height: 930px; border-radius: 69px; background: var(--ink); box-shadow: inset 0 0 0 3px #3a3a45; }}
      .scr {{ position: absolute; left: 18px; top: 14px; width: 393px; height: 902px; border-radius: 55px; overflow: hidden; background: #fff; }}
      /* The recordings start at the page's top edge, so a status bar sits above them, as on a real iPhone; the screen is 50px taller than 852 to fit it. */
      .scr video {{ position: absolute; left: 0; top: 50px; width: 393px; height: 852px; }}
      .scr .still {{ position: absolute; left: 0; top: 0; width: 393px; height: 902px; object-fit: cover; object-position: top; z-index: 2; }}
      .sb {{ position: absolute; left: 0; top: 0; width: 393px; height: 50px; background: #fff; display: flex; align-items: center; padding: 4px 30px 0 44px; font-weight: 700; font-size: 16px; color: var(--ink); }}
      .sb b {{ flex: 1; }}
      .sig {{ display: flex; align-items: flex-end; gap: 2px; height: 12px; margin-right: 8px; }}
      .sig i {{ width: 3px; background: var(--ink); border-radius: 1px; }}
      .sig i:nth-child(1) {{ height: 4px; }} .sig i:nth-child(2) {{ height: 6px; }} .sig i:nth-child(3) {{ height: 9px; }} .sig i:nth-child(4) {{ height: 12px; }}
      .bat {{ width: 24px; height: 12px; border-radius: 4px; border: 1.5px solid var(--ink); background: linear-gradient(90deg, var(--ink) 75%, transparent 0) content-box; padding: 1.5px; }}
      .di {{ position: absolute; left: {18 + (393 - 124) / 2}px; top: 25px; width: 124px; height: 36px; border-radius: 99px; background: #000; }}
      /* Desktop: a plain browser window, 1440 x 900 page area. */
      .win {{ position: absolute; width: 1440px; height: 934px; border-radius: 18px; overflow: hidden; background: #1e1e28; opacity: 0; }}
      .bar {{ height: 34px; display: flex; align-items: center; gap: 9px; padding: 0 16px; background: #1e1e28; }}
      .bar i {{ width: 12px; height: 12px; border-radius: 99px; background: #6e6e80; }}
      .bar .url {{ margin-left: 18px; font-family: "JetBrains Mono", monospace; font-size: 16px; color: #d0d0da; background: #121218; padding: 4px 14px; border-radius: 8px; }}
      .wscr {{ position: absolute; left: 0; top: 34px; width: 1440px; height: 900px; overflow: hidden; }}
      .wscr video {{ width: 1440px; height: 900px; }}
      .center {{ position: absolute; left: 0; width: 1920px; top: 470px; text-align: center; opacity: 1; }}
      .center .hl {{ margin-left: 0; }}
      .founder {{ position: absolute; left: 180px; top: 250px; width: 1560px; color: #fff; }}
      .fn {{ font-weight: 800; font-size: 72px; letter-spacing: -0.03em; line-height: 1.1; margin-bottom: 46px; white-space: nowrap; }}
      .fn span {{ display: inline-block; }}
      .fn .hl {{ margin-left: 0; }}
      .fl {{ font-weight: 600; font-size: 34px; line-height: 1.3; margin-top: 22px; padding-left: 28px; border-left: 6px solid var(--lime); }}
      .tag {{ font-weight: 800; font-size: 48px; letter-spacing: -0.02em; color: #fff; white-space: nowrap; }}
      .tag span {{ display: inline-block; }}
      .note {{ left: 0; width: 1920px; top: 800px; text-align: center; color: #fff; font-weight: 600; font-size: 28px; opacity: 0.85; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="1920" data-height="1080" data-fps="30" data-layout-allow-overlap data-layout-allow-overflow>
      <div id="ground" class="layer" style="background:var(--indigo)">
        {"".join(floods)}
      </div>
      {"".join(body)}
      {"".join(caps)}
      <audio id="vo" src="assets/vo-mix.m4a" data-start="0" data-duration="{TOTAL}" data-track-index="10" data-volume="1"></audio>
    </div>
    <script>
      const EDIT = {json.dumps(edit)};
      const S = Object.fromEntries(EDIT.shots.map((s) => [s.id, s]));
      const PHONE_C = [{PHONE_C[0]:.0f}, {PHONE_C[1]:.0f}], DESK_C = [{DESK_C[0]:.0f}, {DESK_C[1]:.0f}], MID = [960, 540], MARK_C = [500, 465];
      const LETTERS = {json.dumps(LETTERS_JS)};
      const NS = "http://www.w3.org/2000/svg";
      const letters = (p) => LETTERS.map(([d], i) => {{
        const g = document.createElementNS(NS, "g");
        g.innerHTML = `<path d="${{d}}"/>` + (i < 5 ? `<path d="${{d}}" fill="#121218" clip-path="url(#${{p}}-hlclip)"/>` : "");
        document.getElementById(`${{p}}-letters`).append(g);
        return g;
      }});
      const LI = letters("i"), LO = letters("o");

      const tl = gsap.timeline({{ paused: true }});
      const E = "expo.out";
      const $ = (id) => document.getElementById(id);
      const ids = (p, n) => Array.from({{ length: n }}, (_, i) => `#${{p}}${{i}}`).filter((s) => $(s.slice(1)));
      const rise = (sel, at) => tl.fromTo(sel, {{ opacity: 0, y: 220 }}, {{ opacity: 1, y: 0, duration: 0.8, ease: E }}, at);
      const out = (sel, at) => tl.to(sel, {{ opacity: 0, filter: "blur(8px)", duration: 0.25, ease: "power2.in" }}, at);
      const words = (sels, at, gap = 0.12) => sels.forEach((s, i) => tl.fromTo(s, {{ opacity: 0, filter: "blur(6px)" }}, {{ opacity: 1, filter: "blur(0px)", duration: 0.18, ease: "power2.out" }}, at + i * gap));
      const flood = (sel, [x, y], at) => {{
        tl.set(sel, {{ opacity: 1 }}, at);
        tl.fromTo(sel, {{ clipPath: `circle(0px at ${{x}}px ${{y}}px)` }}, {{ clipPath: `circle(2300px at ${{x}}px ${{y}}px)`, duration: 0.45, ease: "power2.inOut" }}, at);
      }};
      const centerOf = (s) => (s.kind === "phone" ? PHONE_C : s.kind === "desk" ? DESK_C : s.kind === "logo" ? MARK_C : MID);

      // Hide everything that animates in, so each element only appears inside its own shot.
      gsap.set([".eb", ".sub", ".live", ".t span", ".fn span", ".fl", ".tag span", ".note", "[id$='-mark']", "[id$='-word']", "[id$='-letters'] g"], {{ opacity: 0 }});

      // Ground floods: each new ground colour opens from the object on screen at the end of the shot before.
      EDIT.shots.forEach((s, i) => {{
        if (i && $(`fl-${{s.id}}`)) flood(`#fl-${{s.id}}`, centerOf(EDIT.shots[i - 1]), s.start - 0.3);
      }});

      // Logo assembly (from the hero film): bill spins in, cross in three parts, white tick springs, letters drop, highlighter grows.
      const logo = (p, L, at) => {{
        tl.set([`#${{p}}-mark`, `#${{p}}-word`], {{ opacity: 1 }}, at);
        gsap.set([`#${{p}}-bill`, `#${{p}}-cv`, `#${{p}}-cl`, `#${{p}}-cr`, `#${{p}}-tick`, `#${{p}}-mark`], {{ transformOrigin: "50% 50%" }});
        gsap.set(L, {{ transformOrigin: "50% 100%" }});
        tl.fromTo(`#${{p}}-bill`, {{ opacity: 0, scale: 0.55, rotation: -18, x: -90 }}, {{ opacity: 1, scale: 1, rotation: 0, x: 0, duration: 0.7, ease: E }}, at);
        tl.fromTo(`#${{p}}-cv`, {{ opacity: 0, y: -330 }}, {{ opacity: 1, y: 0, duration: 0.5, ease: E }}, at + 0.25);
        tl.fromTo(`#${{p}}-cl`, {{ opacity: 0, x: -330 }}, {{ opacity: 1, x: 0, duration: 0.5, ease: E }}, at + 0.4);
        tl.fromTo(`#${{p}}-cr`, {{ opacity: 0, x: 330 }}, {{ opacity: 1, x: 0, duration: 0.5, ease: E }}, at + 0.5);
        tl.fromTo(`#${{p}}-tick`, {{ opacity: 0, scale: 1.9, rotation: -20 }}, {{ opacity: 1, scale: 1, rotation: 0, duration: 0.45, ease: "back.out(1.4)" }}, at + 0.95);
        L.forEach((g, i) => tl.fromTo(g, {{ opacity: 0, y: -520, rotation: -16 }}, {{ opacity: 1, y: 0, rotation: 0, duration: 0.5, ease: E }}, at + 0.35 + i * 0.05));
        tl.fromTo([`#${{p}}-hl`, `#${{p}}-hlc`], {{ attr: {{ width: 0 }} }}, {{ attr: {{ width: 2637 }}, duration: 0.45, ease: "power2.inOut" }}, at + 1.1);
        words(ids(`${{p}}-t`, 8), at + 0.95, 0.1);
      }};
      logo("i", LI, 0.1);
      out("#i-all", S.p1.start - 0.35);

      // Phone shots: headline words blur in, the phone rises, everything exits as the next flood opens.
      for (const id of ["p1", "p2", "p3", "p4", "p5", "p6", "p10"]) {{
        const s = S[id], end = s.start + s.dur;
        rise(`#${{id}}-phone`, s.start);
        words([`#${{id}}-eb`, ...ids(`${{id}}-w`, 4), `#${{id}}-hl`], s.start + 0.15);
        tl.fromTo([`#${{id}}-sub`, `#${{id}}-live`], {{ opacity: 0, filter: "blur(6px)" }}, {{ opacity: 1, filter: "blur(0px)", duration: 0.25, stagger: 0.12 }}, s.start + 0.9);
        if (id !== "p10") {{
          out(`#${{id}}-text`, end - 0.4);
          out(`#${{id}}-phone`, end - 0.25);
        }}
      }}
      // Shot 1: the made-up group chat, then the screen hands over to the real ClearMyBill home page.
      tl.to("#p1-still", {{ opacity: 0, duration: 0.3, ease: "power1.inOut" }}, S.p1.start + S.p1.still - 0.15);

      // Card: "Check it on-chain."
      words(["#card7-w0", "#card7-w1", "#card7-hl"], S.card7.start + 0.1);
      out("#card7-text", S.card7.start + S.card7.dur - 0.3);

      // Desktop shots: the window rises.
      for (const id of ["p7", "p8"]) {{
        const s = S[id], end = s.start + s.dur;
        tl.fromTo(`#${{id}}-win`, {{ opacity: 0, y: 160, scale: 0.96 }}, {{ opacity: 1, y: 0, scale: 1, duration: 0.8, ease: E }}, s.start);
        out(`#${{id}}-win`, end - 0.3);
      }}

      // Founder credit.
      words(["#founder-w0", "#founder-w1", "#founder-w2", "#founder-w3"], S.founder.start + 0.1);
      ["#founder-l0", "#founder-l1", "#founder-l2"].forEach((s, i) => tl.fromTo(s, {{ opacity: 0, x: -40 }}, {{ opacity: 1, x: 0, duration: 0.5, ease: E }}, S.founder.start + 0.6 + i * 0.25));
      out("#founder-text", S.founder.start + S.founder.dur - 0.35);

      // Closing: the guarantee on the home page, then the logo assembles and holds.
      out(["#p10-text", "#p10-phone"], S.outro.start - 0.3);
      logo("o", LO, S.outro.start + 0.1);
      tl.fromTo("#o-note", {{ opacity: 0 }}, {{ opacity: 0.85, duration: 0.4 }}, S.outro.start + 1.6);

      // Captions, synced to the voice-over.
      EDIT.captions.forEach((c, i) => {{
        tl.set(`#cap${{i}}`, {{ opacity: 1 }}, c.start);
        tl.set(`#cap${{i}}`, {{ opacity: 0 }}, c.end);
      }});

      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
'''
(COMP / "index.html").write_text(page)
print("wrote", COMP / "index.html", f"{TOTAL}s,", len(caps), "captions")
