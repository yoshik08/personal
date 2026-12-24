/* artwork: drawn covers for songs without art, and accent colour
   extraction from real covers (drives the now-playing light + accents). */

export function hash(s) {
  let x = 2166136261;
  s = String(s || "");
  for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); }
  return x >>> 0;
}

const genCache = new Map();
/** a cover for a song that came without one: a few flat shapes, always the same for the same song */
const INKS = [["#ff4d2e", "#ffd23f", "#1b1b3a"], ["#2b59ff", "#ff8fb1", "#f4efe6"], ["#0fa36b", "#ffe45c", "#0b2a22"], ["#ff3d8b", "#ffb347", "#2a1150"], ["#7a3cff", "#5ce1ff", "#120c2b"], ["#f2a900", "#d7263d", "#22130b"], ["#00b2c2", "#f5f1e3", "#07333a"], ["#e8e3d5", "#ff5a36", "#1d1d1f"]];
export function genArt(seed) {
  seed = String(seed || "play");
  if (genCache.has(seed)) return genCache.get(seed);
  const n = hash(seed), m = hash(seed + "+"), [a, b, c] = INKS[m % INKS.length], kind = (n >>> 5) % 6, turn = ((n >>> 9) % 4) * 90, bit = (n >>> 13) % 2;
  const shape = [
    () => `<circle cx="50" cy="${bit ? 58 : 44}" r="31" fill="${b}"/><path d="M0 ${bit ? 58 : 64}h100v50H0z" fill="${c}"/>`,
    () => [0, 1, 2, 3].map((i) => `<circle r="${96 - i * 24}" fill="${[c, b, a, c][i]}"/>`).join(""),
    () => [0, 1, 2, 3, 4].map((i) => `<rect x="${8 + i * 18}" y="${18 + ((n >>> (i * 3 + 2)) % 5) * 9}" width="11" height="100" fill="${i % 2 ? c : b}"/>`).join(""),
    () => `<path d="M0 0h50v50H0zM50 50h50v50H50z" fill="${c}"/><circle cx="${bit ? 25 : 75}" cy="${bit ? 75 : 25}" r="25" fill="${b}"/><path d="M50 50h50a50 50 0 0 1-50 50z" fill="${b}"/>`,
    () => `<path d="M-10 78 40 18l34 40 14-16 30 36v40H-10z" fill="${c}"/><circle cx="${bit ? 76 : 24}" cy="24" r="11" fill="${b}"/>`,
    () => [44, 33, 22, 11].map((r, i) => `<circle cx="50" cy="50" r="${r}" fill="${[c, b, a, c][i]}"/>`).join(""),
  ][kind]();
  const spin = kind === 1 || kind === 3 ? ` transform="rotate(${turn} 50 50)"` : "";
  const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="${a}" d="M0 0h100v100H0z"/><g${spin}>${shape}</g></svg>`);
  genCache.set(seed, url);
  return url;
}
const seedHue = (seed) => { const [a, b] = INKS[hash(String(seed) + "+") % INKS.length].map((h) => rgbToHsl(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)))); const k = a[1] > 45 ? a : b; return hsl(k[0], Math.max(70, Math.min(95, k[1])), 66); };

export const artOf = (song) => (song && song.artworkUrl) || genArt(song ? song.id || song.name : "");
export const fallbackOf = (song) => genArt(song ? song.id || song.name : "");

/* broken cover urls fall back to the generative cover (images carry data-fb) */
document.addEventListener("error", (e) => {
  const img = e.target;
  if (img && img.tagName === "IMG" && img.dataset.fb && img.src !== img.dataset.fb) img.src = img.dataset.fb;
}, true);

/* ---------- accent colour ---------- */
const accentCache = new Map();
function hsl(hh, s, l) { return `hsl(${Math.round(hh)} ${Math.round(s)}% ${Math.round(l)}%)`; }
const seedAccent = (seed) => seedHue(seed);

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let hh = 0, s = 0;
  const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hh *= 60;
  }
  return [hh, s * 100, l * 100];
}

/** vivid, readable-on-black accent for a song. resolves fast, never throws. */
export function accentOf(song) {
  const seed = song ? song.id || song.name : "";
  const url = song && song.artworkUrl;
  if (!url) return Promise.resolve(seedAccent(seed));
  if (accentCache.has(url)) return Promise.resolve(accentCache.get(url));
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    const done = (c) => { accentCache.set(url, c); resolve(c); };
    const t = setTimeout(() => done(seedAccent(seed)), 2500);
    img.onload = () => {
      clearTimeout(t);
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 28;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, 28, 28);
        const d = ctx.getImageData(0, 0, 28, 28).data;
        // hue histogram weighted by saturation × mid-lightness: picks the colour you notice
        const bins = new Array(36).fill(0), sat = new Array(36).fill(0);
        let total = 0;
        for (let i = 0; i < d.length; i += 4) {
          const [hh, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
          const w = (s / 100) * (1 - Math.abs(l - 50) / 50);
          const b = Math.floor(hh / 10) % 36;
          bins[b] += w; sat[b] += s * w; total += w;
        }
        let best = 0;
        for (let i = 1; i < 36; i++) if (bins[i] > bins[best]) best = i;
        if (total < 4 || bins[best] < 1) return done(hsl(0, 0, 86)); // greyscale cover → soft white
        const s = Math.min(92, Math.max(55, sat[best] / bins[best] + 10));
        done(hsl(best * 10 + 5, s, 68));
      } catch (e) { done(seedAccent(seed)); } // tainted canvas (no cors) → seeded colour
    };
    img.onerror = () => { clearTimeout(t); done(seedAccent(seed)); };
    img.src = url;
  });
}
