"""Cuts the site's two typefaces from Google Sans Flex (OFL) and writes the tables the title fitting needs.
Usage: python make.py <GoogleSansFlex variable ttf>
  assets/fonts/full.woff2  the display cut: weight 900, widths 25 to 151. One em IS the height of a capital, baseline at the
                           bottom of the box, so font-size: 200px means letters exactly 200px tall.
  assets/fonts/text.woff2  the reading cut: weights 400 to 700, normal width.
  scripts/site/font/widths.json  how wide each letter is, and how much air it has, at eleven widths (in capital heights).
"""
import json, sys, io, os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
from fontTools.pens.boundsPen import BoundsPen
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..')
SRC = sys.argv[1]
TEXT = [*range(0x20, 0x7F), 0xA0, 0xA9, 0xB0, 0xB1, 0xB7, 0xD7, 0xE9, 0x2009, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2190, 0x2191, 0x2192, 0x2193, 0x2197, 0x2212, 0x2248, 0x2264, 0x2265]
def cut(limits, feats):
    b = io.BytesIO(); instancer.instantiateVariableFont(TTFont(SRC), limits).save(b); b.seek(0); f = TTFont(b)
    o = subset.Options(); o.layout_features = feats; o.flavor = 'woff2'; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=TEXT); s.subset(f); return f
full = cut({'opsz': 144, 'slnt': 0, 'ROND': 0, 'wght': 900}, ['ccmp', 'locl'])
cap = full['OS/2'].sCapHeight
full['head'].unitsPerEm = cap
h, o = full['hhea'], full['OS/2']
h.ascent = o.sTypoAscender = cap; h.descent = o.sTypoDescender = 0; h.lineGap = o.sTypoLineGap = 0; o.fsSelection |= 1 << 7
o.usWinAscent = cap; o.usWinDescent = 0
full.flavor = 'woff2'; full.save(os.path.join(ROOT, 'assets/fonts/full.woff2'))
text = cut({'opsz': 18, 'slnt': 0, 'ROND': 0, 'wdth': 100, 'wght': (400, 700)}, ['kern', 'liga', 'tnum', 'ccmp', 'locl', 'mark', 'case'])
text.flavor = 'woff2'; text.save(os.path.join(ROOT, 'assets/fonts/text.woff2'))
AT = [25, 32, 40, 50, 62, 75, 88, 100, 117, 134, 151]
full.flavor = None; b = io.BytesIO(); full.save(b)
out = {}
for w in AT:
    b.seek(0); f = instancer.instantiateVariableFont(TTFont(b), {'wdth': w}); gs = f.getGlyphSet(); cm = f.getBestCmap()
    for u in range(0x20, 0x7F):
        g = cm.get(u)
        if not g: continue
        p = BoundsPen(gs); gs[g].draw(p); a = f['hmtx'][g][0]; x0, x1 = (p.bounds[0], p.bounds[2]) if p.bounds else (0, a)
        out.setdefault(chr(u), []).append([round(a / cap, 4), round(x0 / cap, 4), round((a - x1) / cap, 4)])
json.dump({'at': AT, 'g': out}, open(os.path.join(HERE, 'widths.json'), 'w'), separators=(',', ':'))
print('cap', cap, {k: os.path.getsize(os.path.join(ROOT, 'assets/fonts', k)) for k in ('full.woff2', 'text.woff2')}, 'json', os.path.getsize(os.path.join(HERE, 'widths.json')))
