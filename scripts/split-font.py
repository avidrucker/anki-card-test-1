#!/usr/bin/env python3
"""Split a large font into WOFF2 files by Unicode range, plus a stylesheet.

The browser then downloads only the files whose ranges the page's text uses
(CSS `unicode-range`), the way Google Fonts serves large fonts.

    pip install fonttools brotli
    python3 scripts/split-font.py public/UnifontMedium.woff UnifontMedium public/fonts/unifont

writes public/fonts/unifont/{unifont-NN.woff2, unifont.css}. A design uses it
with:

    @import url("https://cdn.jsdelivr.net/gh/avidrucker/anki-card-test-1/public/fonts/unifont/unifont.css");
"""
import os
import sys
from fontTools.ttLib import TTFont
from fontTools import subset

# Ranges kept together because text in one script tends to use all of them.
GROUPS = [
    ("latin-symbols", [(0x0000, 0x036F), (0x2000, 0x2BFF)]),
    ("greek-cyrillic", [(0x0370, 0x052F)]),
    ("kana-punctuation", [(0x3000, 0x30FF), (0x31F0, 0x31FF), (0xFF00, 0xFFEF)]),
]
CJK = (0x4E00, 0x9FFF)  # split by codepoint into chunks
CJK_CHUNK = 1024
REST_CHUNK = 4096


def ranges_css(ranges):
    return ", ".join(f"U+{a:04X}" if a == b else f"U+{a:04X}-{b:04X}" for a, b in ranges)


def compress(cps):
    """Sorted codepoints -> list of inclusive (start, end) runs."""
    runs = []
    for cp in cps:
        if runs and cp == runs[-1][1] + 1:
            runs[-1][1] = cp
        else:
            runs.append([cp, cp])
    return [tuple(r) for r in runs]


def main(src, family, outdir):
    os.makedirs(outdir, exist_ok=True)
    cmap = set(TTFont(src).getBestCmap())
    chunks = []
    taken = set()
    for name, ranges in GROUPS:
        cps = sorted(cp for cp in cmap if any(a <= cp <= b for a, b in ranges))
        chunks.append(cps)
        taken.update(cps)
    cjk = sorted(cp for cp in cmap if CJK[0] <= cp <= CJK[1])
    for i in range(CJK[0], CJK[1] + 1, CJK_CHUNK):
        chunks.append([cp for cp in cjk if i <= cp < i + CJK_CHUNK])
    taken.update(cjk)
    rest = sorted(cmap - taken)
    for i in range(0, 0x10000 + 0x100000, REST_CHUNK):
        chunks.append([cp for cp in rest if i <= cp < i + REST_CHUNK])
    chunks = [c for c in chunks if c]

    base = os.path.basename(outdir.rstrip("/"))
    css = [f"/* {family}, split by Unicode range by scripts/split-font.py from {os.path.basename(src)}. */"]
    for n, cps in enumerate(chunks):
        file = f"{base}-{n:02d}.woff2"
        options = subset.Options()
        options.flavor = "woff2"
        options.layout_features = ["*"]
        options.name_IDs = ["*"]
        options.notdef_outline = True
        font = TTFont(src)
        sub = subset.Subsetter(options)
        sub.populate(unicodes=cps)
        sub.subset(font)
        font.flavor = "woff2"
        font.save(os.path.join(outdir, file))
        css.append(
            "@font-face {\n"
            f"  font-family: {family};\n"
            f'  src: url("{file}") format("woff2");\n'
            f"  unicode-range: {ranges_css(compress(cps))};\n"
            "}"
        )
    with open(os.path.join(outdir, f"{base}.css"), "w") as f:
        f.write("\n".join(css) + "\n")
    print(f"{len(chunks)} files in {outdir}")


if __name__ == "__main__":
    main(*sys.argv[1:4])
