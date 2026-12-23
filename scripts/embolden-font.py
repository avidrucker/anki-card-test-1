#!/usr/bin/env python3
"""Make a heavier copy of a font that has only one weight.

FreeType's outline emboldening (the same as its synthetic bold) grows every
glyph outline by STRENGTH (a fraction of the em); advances grow by the same
amount so letters keep their spacing. The result gets a new family name
(the original's licence must allow modified versions).

    pip install fonttools brotli freetype-py
    python3 scripts/embolden-font.py IN.woff2 OUT.woff2 "New Family" 0.04
"""
import ctypes
import sys
import tempfile

import freetype
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont


def embolden(src, dst, family, strength):
    font = TTFont(src)
    upem = font["head"].unitsPerEm
    grow = round(strength * upem)
    with tempfile.NamedTemporaryFile(suffix=".ttf") as tmp:
        plain = TTFont(src)
        plain.flavor = None
        plain.save(tmp.name)
        face = freetype.Face(tmp.name)
        glyf, hmtx = font["glyf"], font["hmtx"]
        for gid, name in enumerate(font.getGlyphOrder()):
            face.load_glyph(gid, freetype.FT_LOAD_NO_SCALE | freetype.FT_LOAD_NO_HINTING)
            outline = face.glyph.outline
            advance, _ = hmtx[name]
            if outline.n_points == 0:
                hmtx[name] = (advance + grow, 0)
                continue
            # Grows the outline by grow/2 on every side.
            freetype.raw.FT_Outline_Embolden(ctypes.byref(outline._FT_Outline), grow)
            pen = TTGlyphPen(None)
            shift = grow / 2  # re-centre the wider glyph in the wider advance
            pt = lambda p: (round(p.x + shift), round(p.y))
            def move_to(a, ctx): pen.moveTo(pt(a)); return 0
            def line_to(a, ctx): pen.lineTo(pt(a)); return 0
            def conic_to(a, b, ctx): pen.qCurveTo(pt(a), pt(b)); return 0
            def cubic_to(a, b, c, ctx): pen.curveTo(pt(a), pt(b), pt(c)); return 0
            started = [False]
            def move(a, ctx):
                if started[0]:
                    pen.closePath()
                started[0] = True
                return move_to(a, ctx)
            outline.decompose(None, move_to=move, line_to=line_to, conic_to=conic_to, cubic_to=cubic_to)
            pen.closePath()
            g = pen.glyph()
            g.recalcBounds(glyf)
            glyf[name] = g
            hmtx[name] = (advance + grow, g.xMin if g.numberOfContours else 0)
    # Hinting was made for the old outlines.
    for t in ("fpgm", "prep", "cvt ", "hdmx", "LTSH", "VDMX"):
        if t in font:
            del font[t]
    names = font["name"]
    for rec in list(names.names):
        if rec.nameID in (1, 4, 16):
            names.setName(family, rec.nameID, rec.platformID, rec.platEncID, rec.langID)
        elif rec.nameID == 6:
            names.setName(family.replace(" ", ""), 6, rec.platformID, rec.platEncID, rec.langID)
        elif rec.nameID == 3:
            names.setName(f"{family}; {names.getDebugName(3)}", 3, rec.platformID, rec.platEncID, rec.langID)
    names.setName(
        f"Modified from {names.getDebugName(1) or 'the original'}: outlines emboldened by {strength:g} em "
        "(scripts/embolden-font.py in avidrucker/anki-card-test-1).",
        10, 3, 1, 0x409,
    )
    font["hhea"].advanceWidthMax = max(a for a, _ in hmtx.metrics.values())
    font.flavor = "woff2"
    font.save(dst)


if __name__ == "__main__":
    embolden(sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]))
