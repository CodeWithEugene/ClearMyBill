"""Turn the frames from render.mjs into the final logo, animation and favicon files.

Run:  python3 -I docs/branding/tools/export_assets.py <framesDir>     (needs Pillow and ffmpeg)
"""
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
FR = Path(sys.argv[1])
PNG, ANIM, FAV = ROOT / "logo" / "png", ROOT / "logo" / "animated", ROOT / "favicons"
for d in (PNG, ANIM, FAV):
    d.mkdir(parents=True, exist_ok=True)
PAPER = (245, 245, 248, 255)  # soft paper, the light "surface" neutral


def alpha_box(im, threshold=6):
    return im.getchannel("A").point(lambda a: 255 if a > threshold else 0).getbbox()


def trim(im, pad=0.03):
    im = im.crop(alpha_box(im))
    p = int(max(im.size) * pad)
    out = Image.new("RGBA", (im.width + 2 * p, im.height + 2 * p), (0, 0, 0, 0))
    out.paste(im, (p, p))
    return out


def square(im, size, fill=None, scale=0.86):
    """Centre a trimmed image on a square canvas; `scale` is the share of the side it fills."""
    im = im.crop(alpha_box(im))
    k = size * scale / max(im.size)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    out = Image.new("RGBA", (size, size), fill or (0, 0, 0, 0))
    out.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2))
    return out


# ---------------------------------------------------------------- stills
for theme in ("light", "dark"):
    mark = trim(Image.open(FR / f"mark-{theme}.png"))
    mark.save(PNG / f"clearmybill-mark-3d-{theme}.png", optimize=True)
    square(mark, 512, scale=0.92).save(PNG / f"clearmybill-mark-3d-{theme}-512.png", optimize=True)
    trim(Image.open(FR / f"lockup-{theme}.png")).save(PNG / f"clearmybill-lockup-3d-{theme}.png", optimize=True)


# ---------------------------------------------------------------- animations
def animation(name, out_base, loop=1):
    frames = sorted((FR / name).glob("*.png"))
    ims = [Image.open(f).convert("RGBA") for f in frames]
    boxes = [b for b in (alpha_box(i) for i in ims) if b]
    x0, y0 = min(b[0] for b in boxes), min(b[1] for b in boxes)
    x1, y1 = max(b[2] for b in boxes), max(b[3] for b in boxes)
    pad = 8
    x0, y0, x1, y1 = max(0, x0 - pad), max(0, y0 - pad), x1 + pad, y1 + pad
    x1 += (x1 - x0) % 2  # video encoders need even sizes
    y1 += (y1 - y0) % 2
    ims = [i.crop((x0, y0, x1, y1)) for i in ims]
    # Animated WebP: plays once and holds the final pose (loop=1). Works in every current browser.
    ims[0].save(out_base.with_suffix(".webp"), save_all=True, append_images=ims[1:],
                duration=1000 // 30, loop=loop, quality=86, method=6, minimize_size=True)
    with tempfile.TemporaryDirectory() as tmp:
        for k, im in enumerate(ims):
            im.save(Path(tmp) / f"{k:04d}.png")
        seq = str(Path(tmp) / "%04d.png")
        # WebM VP9 with alpha: Chrome, Edge, Firefox.
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", seq,
                        "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "0", "-crf", "28",
                        "-row-mt", "1", str(out_base.with_suffix(".webm"))], check=True)
        # HEVC with alpha: Safari, and editing in iMovie / Final Cut / CapCut on Mac.
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", seq,
                        "-c:v", "hevc_videotoolbox", "-allow_sw", "1", "-alpha_quality", "0.8",
                        "-q:v", "70", "-tag:v", "hvc1", "-pix_fmt", "bgra",
                        str(out_base.with_suffix(".mov"))], check=True)
    ims[-1].save(out_base.parent / (out_base.name + "-poster.png"), optimize=True)


for theme in ("light", "dark"):
    animation(f"anim-mark-{theme}", ANIM / f"clearmybill-mark-intro-{theme}")
    animation(f"anim-lockup-{theme}", ANIM / f"clearmybill-lockup-intro-{theme}")
    animation(f"anim-nav-{theme}", ANIM / f"clearmybill-nav-{theme}")
    # loop=0 repeats forever: navbar, footer, README
    animation(f"loop-nav-{theme}", ANIM / f"clearmybill-nav-loop-{theme}", loop=0)
    animation(f"loop-lockup-{theme}", ANIM / f"clearmybill-lockup-loop-{theme}", loop=0)

# ---------------------------------------------------------------- favicons and app icons
mark3d = Image.open(PNG / "clearmybill-mark-3d-light.png")
icos = [Image.open(FR / f"ico-{s}.png").convert("RGBA") for s in (16, 32, 48)]
icos[2].save(FAV / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)], append_images=icos[:2])
icos[1].save(FAV / "favicon-32.png")
icos[0].save(FAV / "favicon-16.png")
square(mark3d, 180, fill=PAPER, scale=0.78).convert("RGB").save(FAV / "apple-touch-icon.png", optimize=True)
square(mark3d, 192, scale=0.92).save(FAV / "icon-192.png", optimize=True)
square(mark3d, 512, scale=0.92).save(FAV / "icon-512.png", optimize=True)
# Maskable: Android crops to a circle of 80% of the side; keep the art inside it.
square(mark3d, 512, fill=PAPER, scale=0.6).convert("RGB").save(FAV / "icon-maskable-512.png", optimize=True)

(FAV / "site.webmanifest").write_text(json.dumps({
    "name": "ClearMyBill",
    "short_name": "ClearMyBill",
    "description": "Fundraise for a hospital bill. Every shilling goes straight to the hospital.",
    "start_url": "/",
    "display": "standalone",
    "background_color": "#FFFFFF",
    "theme_color": "#3D2BE0",
    "icons": [
        {"src": "/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
        {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
        {"src": "/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
    ],
}, indent=2) + "\n")

for d in (PNG, ANIM, FAV):
    print(d.relative_to(ROOT), sorted(f"{p.name} ({p.stat().st_size // 1024} KB)" for p in d.iterdir()))
