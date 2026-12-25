// Where the six letters of the hero stand. Used by the page (places to point at) and by the thread that draws.
import { ink, MIN, MAX } from './type.js';
export const WORD = 'YOSHIK', N = 6, GAP = 0.055;

export function measure(W, H) {
  const m = Math.max(16, W * 0.022), tall = W / H < 0.95, rows = tall ? 3 : 1, inner = W - 2 * m;
  const S = tall ? Math.min(inner / 2.15, H * 0.18) : Math.min(H * 0.35, inner / 5.6);
  return { W, H, m, rows, S, orgY: tall ? Math.min(H * 0.7, 112 + S * 3 + S * GAP * 2) : Math.max(96 + S, H * 0.56) };
}
/** open: how far each letter is opened, 0 to 1. Fills x, y, w (in letter heights) and k (the width axis) of every lamp. */
export function place(g, lamps, open) {
  const per = N / g.rows, free = (g.W - 2 * g.m) / g.S - GAP * (per - 1);
  for (let r = 0; r < g.rows; r++) {
    const a = r * per, row = lamps.slice(a, a + per), op = (l) => open[lamps.indexOf(l)];
    // an opened letter takes what the others can spare without getting thin
    const wide = Math.min(1.6, g.rows > 1 ? free * 0.76 : Math.max(free * 0.3, free - row.reduce((s, l) => s + ink(l.ch, 56), 0) * (per - 1) / per));
    const total = (k) => row.reduce((s, l) => s + ink(l.ch, k) * (1 - op(l)) + wide * op(l), 0);
    let lo = MIN, hi = MAX; for (let i = 0; i < 14; i++) { const q = (lo + hi) / 2; if (total(q) > free) hi = q; else lo = q; }
    const k = (lo + hi) / 2, solid = row.reduce((s, l) => s + wide * op(l), 0), soft = total(k) - solid, sx = soft > 0.01 ? (free - solid) / soft : 1;
    let x = g.m / g.S; for (const l of row) { l.w = ink(l.ch, k) * (1 - op(l)) * sx + wide * op(l); l.x = x; l.y = (g.rows - 1 - r) * (1 + GAP); l.k = k; x += l.w + GAP; }
  }
}
