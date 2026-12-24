"""Distance pictures of the letters in the hero, five widths each: python sdf.py <GoogleSansFlex ttf>  ->  assets/room/letters.png
Rows: Y O S H I K. Columns: widths 25, 50, 88, 117, 151. A cell shows the letter's ink box with PAD capital heights of air on every side.
Value 0.5 is the outline, 1 is RANGE inside, 0 is RANGE outside."""
import sys, io, os, json
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.basePen import BasePen
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..')
CELL, PAD, RANGE, SS = 256, 0.22, 0.2, 5
AT = [25, 50, 88, 117, 151]
class Flat(BasePen):
    def __init__(s, gs): super().__init__(gs); s.c = []
    def _moveTo(s, p): s.c.append([p])
    def _lineTo(s, p): s.c[-1].append(p)
    def _curveToOne(s, a, b, c):
        p = s._getCurrentPoint()
        for i in range(1, 25):
            t = i / 24; u = 1 - t; s.c[-1].append(tuple(u**3*p[k] + 3*u*u*t*a[k] + 3*u*t*t*b[k] + t**3*c[k] for k in (0, 1)))
base = io.BytesIO(); instancer.instantiateVariableFont(TTFont(sys.argv[1]), {'opsz': 144, 'slnt': 0, 'ROND': 0, 'wght': 900}).save(base)
sheet = np.zeros((CELL * 6, CELL * len(AT)), np.uint8); ink = []
for ci, w in enumerate(AT):
    base.seek(0); f = instancer.instantiateVariableFont(TTFont(base), {'wdth': w}); gs, cm, cap = f.getGlyphSet(), f.getBestCmap(), f['OS/2'].sCapHeight
    for ri, ch in enumerate('YOSHIK'):
        p = Flat(gs); gs[cm[ord(ch)]].draw(p)
        xs = [x for c in p.c for x, _ in c]; x0, x1 = min(xs), max(xs); W = (x1 - x0) / cap
        nx, ny = CELL * SS, CELL * SS
        m = np.zeros((ny, nx), np.int16)
        for c in p.c:
            im = Image.new('1', (nx, ny)); pts = [(((x - x0) / cap + PAD) / (W + 2 * PAD) * nx, (1 + PAD - y / cap) / (1 + 2 * PAD) * ny) for x, y in c]
            ImageDraw.Draw(im).polygon(pts, fill=1)
            area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(c, c[1:] + c[:1]))
            m += np.array(im, np.int16) * (1 if area > 0 else -1)
        inside = m != 0
        step = ((1 + 2 * PAD) / ny, (W + 2 * PAD) / nx)
        d = edt(inside, sampling=step) - edt(~inside, sampling=step)
        d = d.reshape(CELL, SS, CELL, SS).mean((1, 3))
        sheet[ri * CELL:(ri + 1) * CELL, ci * CELL:(ci + 1) * CELL] = np.clip((d / RANGE * .5 + .5) * 255 + .5, 0, 255)
        ink.append((ch, w, round(W, 3), round(float(inside.mean() * (W + 2 * PAD) * (1 + 2 * PAD) / W), 3)))
Image.fromarray(sheet).save(os.path.join(ROOT, 'assets/room/letters.png'), optimize=True)
print(ink); print(os.path.getsize(os.path.join(ROOT, 'assets/room/letters.png')))
