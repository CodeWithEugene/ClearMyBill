"""Build every flat ClearMyBill logo asset from one geometry, and inject that geometry
into the animated 3D logo so the 3D and flat versions always match.

Run from anywhere:  python3 -I docs/branding/tools/build_logo.py   (needs fontTools)
Writes docs/branding/logo/svg/*, docs/branding/favicons/favicon.svg, and updates the
GEOMETRY block inside docs/branding/logo/clearmybill-logo.html. Never hand-edit outputs.
"""
import json
import math
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[1]
LOGO, FAV = ROOT / "logo", ROOT / "favicons"
INDIGO, LIME, INK, WHITE = "#3D2BE0", "#C8F23A", "#121218", "#FFFFFF"

# ---------------------------------------------------------------- mark geometry (512 grid)
# The bill: a receipt with rounded top corners and a serrated tear-off edge (4 teeth).
LEFT, RIGHT, TOP, BASE, TIP = 76, 436, 36, 440, 476
TEETH = 4


def receipt_points():
    pts = [(LEFT, TOP, 64), (RIGHT, TOP, 64), (RIGHT, BASE, 10)]
    step = (RIGHT - LEFT) / TEETH
    for i in range(TEETH):
        x0 = RIGHT - i * step
        pts.append((x0 - step / 2, TIP, 9))           # tooth tip
        if i < TEETH - 1:
            pts.append((x0 - step, BASE, 7))           # valley
    pts.append((LEFT, BASE, 10))
    return pts


# The hospital: a medical cross, centred in the body of the bill.
CX, CY, ARM, BAR, R_OUT, R_IN = 256, 238, 118, 96, 20, 8


def cross_points(grow=0.0):
    a, b = ARM + grow, BAR / 2 + grow
    ro, ri = R_OUT + grow * 0.6, max(R_IN - grow * 0.2, 2)
    c = [(-b, -a, ro), (b, -a, ro), (b, -b, ri), (a, -b, ro), (a, b, ro), (b, b, ri),
         (b, a, ro), (-b, a, ro), (-b, b, ri), (-a, b, ro), (-a, -b, ro), (-b, -b, ri)]
    return [(CX + x, CY + y, r) for x, y, r in c]


def cross_pieces():
    """The cross as three parts (column, left arm, right arm) for the assembly animation."""
    a, b, ro = ARM, BAR / 2, R_OUT
    parts = {
        "v": [(-b, -a, ro), (b, -a, ro), (b, a, ro), (-b, a, ro)],
        "l": [(-a, -b, ro), (-b, -b, 0), (-b, b, 0), (-a, b, ro)],
        "r": [(b, -b, 0), (a, -b, ro), (a, b, ro), (b, b, 0)],
    }
    return {k: [(CX + x, CY + y, r) for x, y, r in v] for k, v in parts.items()}


# Cleared: a check cut through the cross. It starts in the left arm, dips into the
# lower column and rises into the top arm, so it reads as "cross, checked".
CHECK = [(216, 240), (244, 268), (290, 206)]
CHECK_W = 24


def stroke_polygon(pts, w):
    """Outline of a polyline stroke with mitred joins and square-ish caps."""
    h = w / 2

    def norm(dx, dy):
        l = math.hypot(dx, dy)
        return -dy / l, dx / l

    left, right = [], []
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        if i == 0:
            nx, ny = norm(pts[1][0] - x, pts[1][1] - y)
            m = 1.0
        elif i == n - 1:
            nx, ny = norm(x - pts[i - 1][0], y - pts[i - 1][1])
            m = 1.0
        else:
            n1 = norm(x - pts[i - 1][0], y - pts[i - 1][1])
            n2 = norm(pts[i + 1][0] - x, pts[i + 1][1] - y)
            nx, ny = n1[0] + n2[0], n1[1] + n2[1]
            l = math.hypot(nx, ny)
            nx, ny = nx / l, ny / l
            m = 1 / max(nx * n1[0] + ny * n1[1], 0.35)
        left.append((x + nx * h * m, y + ny * h * m))
        right.append((x - nx * h * m, y - ny * h * m))
    poly = left + right[::-1]
    radii = [3] * len(poly)  # soften corners slightly
    return [(px, py, r) for (px, py), r in zip(poly, radii)]


def rounded_path(points, scale=1.0, dx=0.0, dy=0.0):
    """SVG path for a polygon whose corners are rounded with quadratic curves.
    The JS builder uses the same algorithm so flat and 3D shapes match."""
    out = []
    n = len(points)
    for i in range(n):
        x, y, r = points[i]
        px, py, _ = points[i - 1]
        nx_, ny_, _ = points[(i + 1) % n]
        d1, d2 = math.hypot(x - px, y - py), math.hypot(nx_ - x, ny_ - y)
        r = min(r, d1 / 2, d2 / 2)
        ax, ay = x + (px - x) * r / d1, y + (py - y) * r / d1
        bx, by = x + (nx_ - x) * r / d2, y + (ny_ - y) * r / d2
        f = lambda v, o: f"{v * scale + o:.2f}"
        out.append(("M" if i == 0 else "L") + f"{f(ax, dx)} {f(ay, dy)}")
        out.append(f"Q{f(x, dx)} {f(y, dy)} {f(bx, dx)} {f(by, dy)}")
    return "".join(out) + "Z"


# ---------------------------------------------------------------- wordmark
font = instancer.instantiateVariableFont(
    TTFont(ROOT / "fonts" / "PlusJakartaSans[wght].ttf"), {"wght": 800})
GLYPHS, CMAP = font.getGlyphSet(), font.getBestCmap()
UPM = font["head"].unitsPerEm
CAP = font["OS/2"].sCapHeight
TRACK = -0.02 * UPM
WORD = "ClearMyBill"
HL_END = 5  # "Clear" gets the highlighter


def glyph_path(name, x):
    rec = RecordingPen()
    GLYPHS[name].draw(TransformPen(rec, (1, 0, 0, -1, x, 0)))  # y down, baseline at 0
    return expand_qcurves(rec.value)


def expand_qcurves(ops):
    """TrueType qCurveTo can carry implied on-curve points; expand them for SVG."""
    d = []
    for op, args in ops:
        if op == "moveTo":
            d.append(f"M{args[0][0]:.1f} {args[0][1]:.1f}")
        elif op == "lineTo":
            d.append(f"L{args[0][0]:.1f} {args[0][1]:.1f}")
        elif op == "curveTo":
            d.append("C" + " ".join(f"{a:.1f} {b:.1f}" for a, b in args))
        elif op == "qCurveTo":
            *offs, on = args
            if on is None:  # closed contour of only off-curve points
                on = ((offs[-1][0] + offs[0][0]) / 2, (offs[-1][1] + offs[0][1]) / 2)
            for j, c in enumerate(offs):
                if j < len(offs) - 1:
                    nxt = offs[j + 1]
                    end = ((c[0] + nxt[0]) / 2, (c[1] + nxt[1]) / 2)
                else:
                    end = on
                d.append(f"Q{c[0]:.1f} {c[1]:.1f} {end[0]:.1f} {end[1]:.1f}")
        elif op == "closePath":
            d.append("Z")
    return "".join(d)


def build_wordmark():
    x, letters = 0.0, []
    for ch in WORD:
        name = CMAP[ord(ch)]
        letters.append({"ch": ch, "d": glyph_path(name, x), "x": round(x, 1)})
        x += GLYPHS[name].width + TRACK
        if len(letters) == HL_END:
            x += 90  # breathing room so the highlighter ends before "My"
    width = x - TRACK
    pen = BoundsPen(GLYPHS)
    for i, ch in enumerate(WORD[:HL_END]):
        GLYPHS[CMAP[ord(ch)]].draw(TransformPen(pen, (1, 0, 0, 1, letters[i]["x"], 0)))
    hl_x0, _, hl_x1, _ = pen.bounds
    asc = max(CAP, 760) + 40  # room above caps/ascenders ("l", "B")
    desc = 260               # room below baseline ("y")
    # Highlighter: a rounded rectangle behind "Clear".
    pad_x, top, bot = 80, -CAP - 120, 150
    hl = {"x": round(hl_x0 - pad_x, 1), "y": top, "w": round(hl_x1 - hl_x0 + 2 * pad_x, 1),
          "h": bot - top, "rx": 150}
    left = hl["x"] - 10
    right = width + 10
    return {
        "letters": letters, "highlightEnd": HL_END, "highlight": hl,
        "viewBox": [round(left, 1), -asc, round(right - left, 1), asc + desc],
    }


# ---------------------------------------------------------------- SVG writers
def svg(vb, body, title, extra=""):
    vbs = " ".join(f"{v:g}" for v in vb)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vbs}" role="img" '
            f'aria-labelledby="t"><title id="t">{title}</title>{extra}{body}</svg>\n')


def mark_body(receipt=INDIGO, cross=LIME, tick=INDIGO, dx=0, dy=0, s=1.0):
    r = rounded_path(receipt_points(), s, dx, dy)
    c = rounded_path(cross_points(), s, dx, dy)
    k = rounded_path(stroke_polygon(CHECK, CHECK_W), s, dx, dy)
    return (f'<path class="r" d="{r}" fill="{receipt}"/>'
            f'<path d="{c}" fill="{cross}"/><path d="{k}" fill="{tick}"/>')


def wordmark_body(wm, text, dx=0, dy=0, s=1.0):
    end, h = wm["highlightEnd"], wm["highlight"]
    paths = lambda ls: "".join(f'<path d="{l["d"]}"/>' for l in ls)
    return (f'<g transform="translate({dx:g} {dy:g}) scale({s:g})">'
            f'<rect x="{h["x"]}" y="{h["y"]}" width="{h["w"]}" height="{h["h"]}" rx="{h["rx"]}" fill="{LIME}"/>'
            f'<g fill="{INK}">{paths(wm["letters"][:end])}</g>'  # "Clear" sits on lime: always ink
            f'<g fill="{text}">{paths(wm["letters"][end:])}</g></g>')


def main():
    wm = build_wordmark()
    out = LOGO / "svg"
    out.mkdir(parents=True, exist_ok=True)
    FAV.mkdir(parents=True, exist_ok=True)

    (out / "clearmybill-mark.svg").write_text(svg([0, 0, 512, 512], mark_body(), "ClearMyBill"))
    (out / "clearmybill-mark-mono.svg").write_text(svg(
        [0, 0, 512, 512],
        f'<path d="{rounded_path(receipt_points())}{rounded_path(cross_points())}'
        f'{rounded_path(stroke_polygon(CHECK, CHECK_W))}" fill="currentColor" fill-rule="evenodd"/>',
        "ClearMyBill"))

    vb = wm["viewBox"]
    for theme, text in (("light", INK), ("dark", WHITE)):
        (out / f"clearmybill-wordmark-{theme}.svg").write_text(
            svg(vb, wordmark_body(wm, text), "ClearMyBill"))
        # Lockup: mark (512) + gap + wordmark scaled so its cap height is ~38% of the mark.
        s = 512 * 0.40 / CAP
        wm_w, wm_h = vb[2] * s, vb[3] * s
        gap = 56
        body = mark_body() + wordmark_body(wm, text, 512 + gap - vb[0] * s, 256 + CAP * s / 2, s)
        (out / f"clearmybill-lockup-{theme}.svg").write_text(
            svg([0, 0, round(512 + gap + wm_w), 512], body, "ClearMyBill"))

    # Small mark (16–32 px): no check (it turns to mush), bigger cross, 3 bolder teeth.
    small_receipt = [(LEFT, TOP, 64), (RIGHT, TOP, 64), (RIGHT, BASE - 10, 10)]
    step = (RIGHT - LEFT) / 3
    for i in range(3):
        x0 = RIGHT - i * step
        small_receipt.append((x0 - step / 2, TIP + 6, 10))
        if i < 2:
            small_receipt.append((x0 - step, BASE - 10, 8))
    small_receipt.append((LEFT, BASE - 10, 10))
    big_cross = [(CX + (x - CX) * 1.18, CY + (y - CY) * 1.18, r) for x, y, r in cross_points()]
    (out / "clearmybill-mark-small.svg").write_text(svg(
        [0, 0, 512, 512],
        f'<path d="{rounded_path(small_receipt)}" fill="{INDIGO}"/>'
        f'<path d="{rounded_path(big_cross)}" fill="{LIME}"/>', "ClearMyBill"))

    # Favicon: same mark, plus a soft light rim in dark browser chrome so indigo doesn't sink.
    style = ('<style>@media (prefers-color-scheme: dark){.r{stroke:#fff;stroke-opacity:.55;'
             'stroke-width:18;paint-order:stroke}}</style>')
    (FAV / "favicon.svg").write_text(svg([0, 0, 512, 512], mark_body(), "ClearMyBill", style))

    geometry = {
        "receipt": receipt_points(), "cross": cross_points(), "pocket": cross_points(9), "floor": cross_points(26), "pieces": cross_pieces(),
        "check": stroke_polygon(CHECK, CHECK_W), "checkLine": CHECK,
        "colors": {"indigo": INDIGO, "lime": LIME, "ink": INK},
        "wordmark": wm, "capHeight": CAP,
    }
    html = LOGO / "clearmybill-logo.html"
    if html.exists():
        src = html.read_text()
        a, b = "/*GEOMETRY*/", "/*END_GEOMETRY*/"
        i, j = src.index(a) + len(a), src.index(b)
        html.write_text(src[:i] + json.dumps(geometry, separators=(",", ":")) + src[j:])
    print("built", sorted(p.name for p in out.iterdir()), "+ favicon.svg",
          "+ html" if html.exists() else "(html not found)")


if __name__ == "__main__":
    main()
