#!/usr/bin/env python3
"""Render the same code sample in Lilex and JetBrains Mono for comparison.

Uses hb-view (HarfBuzz + cairo) for shaping, so ligatures behave like an editor.
Both fonts have a 600/1000 em advance, so equal font-size => equal column width.
"""

import io
import subprocess
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

# Fonts come from the GitHub release zips bundled in ./fonts (see README/md):
#   Lilex 2.630:  https://github.com/mishamyrt/Lilex/releases/download/2.630/Lilex.zip
#   JBM 2.304:    https://github.com/JetBrains/JetBrainsMono/releases/download/v2.304/JetBrainsMono-2.304.zip
FONT_DIR = Path(__file__).parent / "fonts"
if not (FONT_DIR / "Lilex-Regular.ttf").exists():
    raise SystemExit("fonts/ missing — run ./download-fonts.sh first")
FONTS = {
    "lilex": str(FONT_DIR / "Lilex-Regular.ttf"),
    "jbmono": str(FONT_DIR / "JetBrainsMono-Regular.ttf"),
}
LABEL_FONT = str(FONT_DIR / "Lilex-Regular.ttf")
OUT = Path(__file__).parent / "out"
OUT.mkdir(exist_ok=True)

# --- palette -------------------------------------------------------------
BG = (24, 26, 30, 255)          # panel background
BG_HEAD = (33, 36, 42, 255)     # header strip
FG = (222, 226, 232, 255)       # code text
FG_DIM = (120, 128, 140, 255)   # comments / line numbers
FG_ACC = (140, 190, 255, 255)   # labels
GRID = (44, 48, 56, 255)

# Ascent/descent forced identical (in px) for both fonts, so every rendered line
# box is exactly the same size => perfect baseline alignment across panels.
DESC_RATIO = 0.32  # descent as fraction of font size (both fonts ~0.30-0.32 em)


def render(text, font, size, color, features=None, upm=1000):
    """Shape+render a single line with HarfBuzz; returns an RGBA image."""
    cmd = [
        "hb-view",
        f"--font-size={size}",
        f"--font-extents={size},{round(DESC_RATIO * size)},0",
        "--margin=0,0,0,0",
        "--logical",
        "--background=none",
        f"--foreground={color[0]:02x}{color[1]:02x}{color[2]:02x}{color[3]:02x}",
        f"--text={text}",
        "-O", "png",
        font,
    ]
    if features:
        cmd.insert(-1, f"--features={features}")
    out = subprocess.run(cmd, capture_output=True, check=True)
    im = Image.open(io.BytesIO(out.stdout)).convert("RGBA")
    return im


def cell(size):
    return 0.6 * size


def line_h(size):
    return size + round(DESC_RATIO * size)


# --- content -------------------------------------------------------------
CODE = r'''/* Lilex vs JetBrains Mono — same text, same size */
interface Range<T extends number> {
  readonly from: T
  readonly to: T
}

export function clamp<T extends number>(
  value: T,
  { from, to }: Range<T>,
): T {
  return value < from ? from : value > to ? to : value
}

const hex = [0x00FF, 0x1AbC, 0b1010, 0o777]
const truthy = a !== b && a <= b || a >= b
const nullish = cache ??= new Map<string, T>()
const arrow = (x: T) => (y: T) => x === y
const bits = (x << 2) >> 1 & 0xFF | 0b0101 ^ ~x
const path = `~/dev/${repo}/src/index.ts`
// ambiguity: 0O Il1 | 5S 2Z 8B 9g q6 rn m ,; :: =
// brackets: {} [] () <> «» quotes: " ' ` ’ “ ”
const re = /^[\w.-]+@[a-z\d]+\.[a-z]{2,}$/i
const nums = [1.0e-3, 0x1F, 0o17, 1_000_000, .5, 3.14159]
type Fn = <A, B>(a: A) => (b: B) => Promise<A | B>
const sel = items.filter(i => i.ok).map(i => i.id)
export default class Store<S extends object> { #size = 0 }'''.splitlines()


def panel(lines, font, size, label, sub, width_cols=None):
    """One code panel: header + optionally numbered code lines."""
    cols = width_cols or max(len(l) for l in lines)
    pad = round(cell(size) * 1.4)
    gutter = round(cell(size) * 2.2)
    head_h = round(size * 2.1)
    lh = line_h(size)
    w = gutter + round(cols * cell(size)) + pad * 2
    h = head_h + lh * len(lines) + pad

    im = Image.new("RGBA", (w, h), BG)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w, head_h], fill=BG_HEAD)
    d.line([(0, head_h), (w, head_h)], fill=GRID)

    lab = render(label, LABEL_FONT, round(size * 0.86), FG_ACC)
    im.alpha_composite(lab, (pad, (head_h - lab.height) // 2))
    sb = render(sub, LABEL_FONT, round(size * 0.62), FG_DIM) if sub else None
    if sb:
        im.alpha_composite(sb, (pad + lab.width + round(cell(size)), (head_h - sb.height) // 2 + 1))

    for i, line in enumerate(lines):
        y = head_h + i * lh
        num = render(str(i + 1).rjust(2), LABEL_FONT, round(size * 0.62), (70, 76, 88, 255))
        im.alpha_composite(num, (pad, y + round(lh * 0.5) - round(num.height * 0.62)))
        if not line.strip():
            continue
        color = FG_DIM if line.lstrip().startswith("//") else FG
        txt = render(line, font, size, color)
        im.alpha_composite(txt, (gutter + pad, y))
    return im


def interleaved(size=24):
    """Alternating rows: Lilex / JetBrains Mono, on one shared baseline grid."""
    cols = max(len(l) for l in CODE)
    pad = round(cell(size) * 1.4)
    lh = line_h(size)
    head_h = round(size * 2.6)
    w = pad * 2 + round(cell(size) * 3) + round(cols * cell(size))
    h = head_h + lh * len(CODE) + pad
    im = Image.new("RGBA", (w, h), BG)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w, head_h], fill=BG_HEAD)
    lab = render("interleaved — odd rows Lilex, even rows JetBrains Mono",
                 LABEL_FONT, round(size * 0.72), FG_ACC)
    im.alpha_composite(lab, (pad, (head_h - lab.height) // 2))
    for i, line in enumerate(CODE):
        y = head_h + i * lh
        tag = "Lj"[i % 2]
        t = render(tag, LABEL_FONT, round(size * 0.55), (90, 96, 110, 255))
        im.alpha_composite(t, (pad, y + round(lh * 0.5) - round(t.height * 0.55)))
        if not line.strip():
            continue
        font = FONTS["lilex"] if i % 2 == 0 else FONTS["jbmono"]
        color = FG_DIM if line.lstrip().startswith("//") else FG
        txt = render(line, font, size, color)
        im.alpha_composite(txt, (pad + round(cell(size) * 2.6), y))
    return im


ZOO = [
    ("lookalikes 0/O, 1/I/l/|, 5/S, 2/Z, 8/B", "0OoQ  1Il|!  iL  jJ  5Ss  2Z  8B  9g q6 G6 rn m"),
    ("punctuation, ligatures OFF",            ", ; : :: := = == === != !== <= >= => -> .. ... .' \"`"),
    ("brackets & math",                       "{} [] () <> « »  /* */  ~ - _ + ^ * &  # @ $ % \\ |"),
    ("uppercase",                             "ZYXWVUTSRQPONMLKJIHGFEDCBA"),
    ("lowercase",                             "zyxwvutsrqponmlkjihgfedcba"),
    ("digits & ascii",                        "0123456789  ASCII  a b c d e f g  {}"),
]


def glyph_zoo(size=22):
    pad = round(size * 1.6)
    lh = line_h(size)
    head_h = round(size * 3.4)
    cols = max(len(t) for _, t in ZOO) + 2
    colw = round(cols * cell(size))
    w = pad * 2 + colw * 2 + round(size * 4)
    h = head_h + pad + len(ZOO) * lh * 2
    im = Image.new("RGBA", (w, h), BG)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w, head_h], fill=BG_HEAD)
    for i, (name, key) in enumerate([("Lilex Regular", "lilex"),
                                     ("JetBrains Mono Regular", "jbmono")]):
        x = pad + i * (colw + round(size * 4))
        lab = render(name, LABEL_FONT, round(size * 0.95), FG_ACC)
        im.alpha_composite(lab, (x, (head_h - lab.height) // 2))
    y0 = head_h + pad
    for r, (title, text) in enumerate(ZOO):
        y = y0 + r * lh * 2
        for i, key in enumerate(["lilex", "jbmono"]):
            x = pad + i * (colw + round(size * 4))
            t = render(text, FONTS[key], size, FG, features="-calt,-liga,-dlig")
            im.alpha_composite(t, (x, y + lh // 2))
        tt = render(title, LABEL_FONT, round(size * 0.6), FG_DIM)
        im.alpha_composite(tt, (pad, y + round(lh * 0.05)))
    return im


LIGS = [
    "-> => <- != === !== == <= >= <==>",
    "|> <| :: ::= := <=> >>= <<= ... ..",
    "/* */ // /** */ ## *** &&& |||",
    "<> <= >= == != === !== ++ -- ~~",
    "x => x === y ? a : b != c ?? d",
]


def ligatures(size=22):
    pad = round(size * 1.6)
    lh = line_h(size)
    head_h = round(size * 3.6)
    cols = max(len(t) for t in LIGS) + 2
    colw = round(cols * cell(size))
    rowh = lh
    w = pad * 2 + (colw + round(size * 1.5)) * 2 + round(size * 6)
    h = head_h + pad + len(LIGS) * rowh * 2 + round(size * 2.6)
    im = Image.new("RGBA", (w, h), BG)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w, head_h], fill=BG_HEAD)
    x_l = pad
    x_j = pad + colw + round(size * 6)
    for x, name in ((x_l, "Lilex  (ligatures on)"), (x_j, "JetBrains Mono  (ligatures on)")):
        lab = render(name, LABEL_FONT, round(size * 0.95), FG_ACC)
        im.alpha_composite(lab, (x, (head_h - lab.height) // 2))
    y0 = head_h + pad
    for r, text in enumerate(LIGS):
        y = y0 + r * rowh * 2
        im.alpha_composite(render(text, FONTS["lilex"], size, FG), (x_l, y))
        im.alpha_composite(render(text, FONTS["jbmono"], size, FG), (x_j, y))
        off = "-calt,-liga,-dlig"
        im.alpha_composite(render(text, FONTS["lilex"], size, FG, features=off), (x_l, y + rowh))
        im.alpha_composite(render(text, FONTS["jbmono"], size, FG, features=off), (x_j, y + rowh))
    # bottom note about the second row: raw glyphs, features off
    y = y0 + len(LIGS) * 2 * rowh
    note = render("each pair: top row = ligatures ON (calt/liga), bottom row = ligatures OFF",
                  LABEL_FONT, round(size * 0.6), FG_DIM)
    im.alpha_composite(note, (x_l, y))
    return im


def side_by_side(size=26):
    left = panel(CODE, FONTS["lilex"], size,
                 "Lilex", "v2.630 · adv 600/1000 · x-height 516 · cap 698")
    right = panel(CODE, FONTS["jbmono"], size,
                  "JetBrains Mono", "v2.304 · adv 600/1000 · x-height 550 · cap 730")
    gap = round(size * 1.6)
    w = left.width + right.width + gap * 3
    h = left.height + gap * 2
    im = Image.new("RGBA", (w, h), (12, 13, 16, 255))
    im.alpha_composite(left, (gap, gap))
    im.alpha_composite(right, (gap * 2 + left.width, gap))
    return im


def overlay(size=26):
    """Lilex in red, JetBrains Mono in cyan, added together: white = identical."""
    cols = max(len(l) for l in CODE)
    pad = round(cell(size) * 1.4)
    lh = line_h(size)
    head_h = round(size * 3.2)
    w = pad * 2 + round(cols * cell(size))
    h = head_h + lh * len(CODE) + pad
    im = Image.new("RGB", (w, h), (0, 0, 0))
    for i, line in enumerate(CODE):
        if not line.strip():
            continue
        y = head_h + i * lh
        a = render(line, FONTS["lilex"], size, (255, 70, 60, 255)).convert("RGB")
        b = render(line, FONTS["jbmono"], size, (0, 210, 230, 255)).convert("RGB")
        box = (pad, y)
        base = im.crop((box[0], box[1], box[0] + a.width, box[1] + a.height))
        im.paste(ImageChops.add(ImageChops.add(base, a), b), box)
    im = im.convert("RGBA")
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w, head_h], fill=BG_HEAD)
    l1 = render("Lilex", LABEL_FONT, round(size * 0.95), (255, 120, 110, 255))
    l2 = render("JetBrains Mono", LABEL_FONT, round(size * 0.95), (90, 220, 235, 255))
    l3 = render("overlap = white: identical position & shape", LABEL_FONT, round(size * 0.6), FG_DIM)
    im.alpha_composite(l1, (pad, (head_h - l1.height) // 2))
    im.alpha_composite(l2, (pad + l1.width + round(cell(size)), (head_h - l2.height) // 2))
    im.alpha_composite(l3, (pad + l1.width + l2.width + round(cell(size) * 2.5), (head_h - l3.height) // 2 + 2))
    return im


WEIGHTS = [("Thin", "Thin"), ("Light", "Light"), ("Regular", "Regular"),
           ("Medium", "Medium"), ("SemiBold", "SemiBold"), ("Bold", "Bold"),
           ("Regular Italic", "Italic"), ("Bold Italic", "BoldItalic")]
WSAMPLE = "const clamp = (n: number) => n < 0 ? 0 : n // 1234567890"


def weights(size=20):
    pad = round(size * 1.6)
    lh = line_h(size)
    head_h = round(size * 3.0)
    colw = round((len(WSAMPLE) + 2) * cell(size))
    w = pad * 2 + colw * 2 + round(size * 4)
    h = head_h + pad + len(WEIGHTS) * lh * 2
    im = Image.new("RGBA", (w, h), BG)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w, head_h], fill=BG_HEAD)
    for i, name in enumerate(["Lilex", "JetBrains Mono"]):
        lab = render(name, LABEL_FONT, round(size * 1.0), FG_ACC)
        im.alpha_composite(lab, (pad + i * (colw + round(size * 4)), (head_h - lab.height) // 2))
    for r, (name, suffix) in enumerate(WEIGHTS):
        y = head_h + pad + r * lh * 2
        for i, key in enumerate(["lilex", "jbmono"]):
            path = FONTS[key].replace("Regular.ttf", suffix + ".ttf")
            x = pad + i * (colw + round(size * 4))
            im.alpha_composite(render(WSAMPLE, path, size, FG), (x, y))
        tag = render(name, LABEL_FONT, round(size * 0.6), FG_ACC)
        im.alpha_composite(tag, (pad + round((colw + size * 4) * 0.5 - tag.width * 0.5), y - round(lh * 0.78)))
    return im


if __name__ == "__main__":
    jobs = {
        "01-side-by-side.png": side_by_side,
        "02-interleaved.png": interleaved,
        "03-glyphs.png": glyph_zoo,
        "04-ligatures.png": ligatures,
        "05-overlay.png": overlay,
        "06-weights.png": weights,
    }
    for name, fn in jobs.items():
        img = fn()
        img.save(OUT / name)
        print(f"{name:22} {img.width}x{img.height}")
    for key, path in FONTS.items():
        p = panel(CODE, path, 26, "Lilex" if key == "lilex" else "JetBrains Mono", "")
        p.save(OUT / f"{key}-code.png")
        print(f"{key}-code.png       {p.width}x{p.height}")
