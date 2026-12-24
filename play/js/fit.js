/* One line of text, exactly as wide as the room it gets. The font's width axis does the work; what is left over at
   either end is made up with scale. "Full" is drawn so that 1em is the height of a capital. */
const STOPS = [25, 50, 75, 100, 125, 151];
const cache = new Map();
let probe;
function widths(text) {
  if (cache.has(text)) return cache.get(text);
  if (!probe) {
    probe = document.createElement("span");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;font:900 100px Full,system-ui,sans-serif";
    document.body.append(probe);
  }
  probe.textContent = text;
  const w = STOPS.map((s) => { probe.style.fontStretch = s + "%"; return probe.getBoundingClientRect().width / 100; });
  if (cache.size > 300) cache.clear();
  cache.set(text, w);
  return w;
}
export function fitLine(text, width, cap) {
  const w = widths(text), want = width / cap;
  let stretch = STOPS[0];
  if (want >= w[w.length - 1]) stretch = 151;
  else for (let i = 1; i < w.length; i++) if (want <= w[i]) { stretch = STOPS[i - 1] + Math.max(0, (want - w[i - 1]) / (w[i] - w[i - 1] || 1)) * (STOPS[i] - STOPS[i - 1]); break; }
  const natural = want < w[0] ? w[0] : Math.min(want, w[w.length - 1]);
  return { stretch, scale: want / (natural || 1) };
}
export const fontReady = Promise.race([document.fonts.load("900 40px Full", "Aa").catch(() => {}), new Promise((r) => setTimeout(r, 1500))]).then(() => cache.clear());
