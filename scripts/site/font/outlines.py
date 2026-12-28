"""The outlines of the six letters in the hero, for the graphics card: python outlines.py  ->  js/letters.js   (needs fonttools and brotli)
The font has three masters on its width axis (25, 100, 151) and is exactly straight between them, so three sets of points are every width
there is, without any loss. js/room-worker.js mixes them and works out the distance to the curves itself; no picture of the letters is needed.
Units are capital heights; x counts from the left edge of the ink at that width."""
import io, os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.basePen import decomposeQuadraticSegment
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..')
AT = [25, 100, 151]
src = TTFont(os.path.join(ROOT, 'assets/fonts/full.woff2')); src.flavor = None; raw = io.BytesIO(); src.save(raw)
def contours(gs, name):
    """[[[a, control or None, b], ...], ...] in font units"""
    pen = RecordingPen(); gs[name].draw(pen); out = []
    for op, p in pen.value:
        if op == 'moveTo': out.append([]); at = first = p[0]
        elif op == 'lineTo': out[-1].append((at, None, p[0])); at = p[0]
        elif op == 'qCurveTo':
            if p[-1] is None: raise ValueError('a contour without a point on it')
            for c, e in decomposeQuadraticSegment(p): out[-1].append((at, c, e)); at = e
        elif op == 'closePath':
            if at != first: out[-1].append((at, None, first))
    return out
sets = []
for w in AT:
    raw.seek(0); f = instancer.instantiateVariableFont(TTFont(raw), {'wdth': w}); gs, cm, cap = f.getGlyphSet(), f.getBestCmap(), f['OS/2'].sCapHeight; one = {}
    for ch in 'YOSHIK':
        c = contours(gs, cm[ord(ch)]); xs = [q[0] for k in c for s in k for q in s if q]; x0 = min(x for k in c for s in k for x in (s[0][0], s[2][0]))
        one[ch] = [[[None if q is None else (round((q[0] - x0) / cap, 5), round(q[1] / cap, 5)) for q in s] for s in k] for k in c]
    sets.append(one)
def tiny(piece): return all(abs(u - v) < .0016 for s in piece for q in s if q for u, v in zip(q, s[0]))
for ch in 'YOSHIK': # corners that the font can round but does not: pieces without a length at every width
    for i in range(len(sets[0][ch])):
        keep = [j for j in range(len(sets[0][ch][i])) if not tiny([s[ch][i][j] for s in sets])]
        for s in sets: s[ch][i] = [s[ch][i][j] for j in keep]; s[ch][i] = [(a, c, s[ch][i][(j + 1) % len(keep)][0]) for j, (a, c, _) in enumerate(s[ch][i])]
def area(k): return sum(a[0] * b[1] - b[0] * a[1] for a, _, b in k)
num = lambda v: ('%.5f' % v).rstrip('0').rstrip('.').replace('-0.', '-.').lstrip('0') or '0'
rows = []
for ch in 'YOSHIK':
    same = [[len(k) for k in s[ch]] for s in sets]; assert same[0] == same[1] == same[2], ch
    big = max(sets[1][ch], key=lambda k: abs(area(k))); parts = []
    for i, k in enumerate(sets[1][ch]):
        hole = int(area(k) * area(big) < 0); kinds = ''.join('0' if s[1] is None else '1' for s in k)
        assert all(kinds == ''.join('0' if x[1] is None else '1' for x in s[ch][i]) for s in sets), ch
        pts = [','.join(num(v) for a, c, b in s[ch][i] for v in (*a, *(c or ()))) for s in sets] # every piece begins where the one before it ends
        parts.append((hole, f"[{hole},'{kinds}',{','.join('[' + p + ']' for p in pts)}]"))
    rows.append(f"  {ch}: [{', '.join(p for _, p in sorted(parts, key=lambda x: x[0]))}],")
    print(ch, 'pieces', sum(same[0]), 'contours', len(same[0]), 'holes', sum(h for h, _ in parts))
open(os.path.join(ROOT, 'js/letters.js'), 'w', newline='\n').write("""// Made by scripts/site/font/outlines.py: the outlines of the hero's letters at the font's three widths, in capital heights from the left edge of the ink.
// A contour is [is a hole, kind of every piece (0 line, 1 curve), points at 25, at 100, at 151]; a piece is its first point and, if it is a curve, its control point.
export const WIDE = [25, 100, 151];
export const LETTERS = {
""" + '\n'.join(rows) + '\n};\n')
print(os.path.getsize(os.path.join(ROOT, 'js/letters.js')), 'bytes')
