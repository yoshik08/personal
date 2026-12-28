// The building blocks of a project page. work/<slug>.mjs exports default (k) => [ ...blocks ] and gets this kit, bound to its slug.
import { existsSync, readFileSync, openSync, readSync, closeSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const strip = (s) => String(s).replace(/<[^>]+>/g, '');
export const ext = (h) => (/^https?:/.test(h) ? ' target="_blank" rel="noopener"' : '');
export const id = (s) => strip(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Width and height of a WebP, from its head. */
export function size(file) {
  const b = Buffer.alloc(32), f = openSync(file, 'r'); readSync(f, b, 0, 32, 0); closeSync(f);
  const t = b.toString('latin1', 12, 16);
  if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (t === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  throw new Error('not a WebP: ' + file);
}

/** The address of a file with its own fingerprint, because /assets is cached for a year. */
export const stamp = (ROOT, url) => `${url}?v=${createHash('md5').update(readFileSync(join(ROOT, url))).digest('hex').slice(0, 6)}`;

/** What stands there until the picture has come (media/previews.mjs). */
const PRE = JSON.parse(readFileSync(new URL('./media/previews.json', import.meta.url), 'utf8'));
export const pre = (url) => (PRE[url] ? `--pre:url(data:image/webp;base64,${PRE[url]})` : '');

const KEY = {
  rust: 'as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while',
  ts: 'as async await break case catch class const continue default delete do else enum export extends false finally for from function if implements import in instanceof interface let new null of private public readonly return static super switch this throw true try type typeof undefined var void while yield',
  kotlin: 'as break class companion const continue data do else enum false final for fun if import in inline interface internal is lateinit null object open override package private public return sealed super suspend this throw true try typealias val var when while',
  python: 'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield',
  java: 'abstract boolean break byte case catch char class const continue default do double else enum extends final finally float for if implements import instanceof int interface long new null package private protected public return short static super switch this throw throws true false try void volatile while',
  glsl: 'uniform in out inout vec2 vec3 vec4 mat3 mat4 float int bool void if else for return const sampler2D true false precision highp struct',
  sql: 'SELECT FROM WHERE AND OR JOIN LEFT ON GROUP BY ORDER INSERT INTO VALUES UPDATE SET CREATE TABLE PRIMARY KEY FOREIGN REFERENCES NOT NULL UNIQUE TRIGGER VIEW AS INT VARCHAR DATE ENUM DEFAULT',
};
KEY.js = KEY.ts;
/** Three tones are enough: words of the language, text, remarks. */
export function paint(src, lang) {
  const keys = new Set((KEY[lang] || '').split(' '));
  const hash = lang === 'python' || lang === 'sh';
  const re = new RegExp(String.raw`(\/\*[\s\S]*?\*\/|${hash ? '#[^\\n]*' : String.raw`\/\/[^\n]*`}${lang === 'sql' ? '|--[^\\n]*' : ''})|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|` + '`(?:\\\\.|[^`\\\\])*`' + String.raw`)|([A-Za-z_][A-Za-z0-9_]*)|(\d[\d_.a-fx]*)`, 'g');
  let out = '', at = 0;
  for (const m of src.matchAll(re)) {
    out += esc(src.slice(at, m.index)); at = m.index + m[0].length;
    out += m[1] ? `<i>${esc(m[1])}</i>` : m[2] ? `<s>${esc(m[2])}</s>` : m[3] ? (keys.has(m[3]) ? `<b>${m[3]}</b>` : esc(m[3])) : `<s>${m[4]}</s>`;
  }
  return out + esc(src.slice(at));
}

/** `small`: another picture for phones, by its path without ending; <path>-m by itself if it exists. */
export function moving(ROOT, path, { alt = '', eager = false, fit = '', small, hidden = false } = {}) {
  const has = (f) => existsSync(join(ROOT, f)), url = (f) => stamp(ROOT, f);
  const [w, h] = size(join(ROOT, path + '.webp')), film = has(path + '.mp4');
  const m = has(path + '-m.webp') ? path + '-m' : small && has(small + '.webp') ? small : '', [mw, mh] = m ? size(join(ROOT, m + '.webp')) : [];
  const st = ` style="--ar:${w}/${h}${m ? `;--arm:${mw}/${mh}` : ''}${fit};${pre(path + '.webp')}"`, who = hidden ? 'tabindex="-1" aria-hidden="true"' : `aria-label="${esc(alt)}"`;
  if (film) return `<video class="m" src="${url(path + '.mp4')}" poster="${url(path + '.webp')}"${m && has(m + '.mp4') ? ` data-m="${url(m + '.mp4')}" data-mp="${url(m + '.webp')}"` : ''} width="${w}" height="${h}"${st} muted loop playsinline preload="none" ${who}></video>`;
  const img = `<img class="m" src="${url(path + '.webp')}" alt="${esc(alt)}" width="${w}" height="${h}"${st} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  return m ? `<picture><source media="(max-width: 860px)" srcset="${url(m + '.webp')}">${img}</picture>` : img;
}

export function kit(p, ROOT) {
  const dir = `/assets/work/${p.slug}/`;
  const real = (f) => join(ROOT, 'assets', 'work', p.slug, f);
  /** A moving or still picture from assets/work/<slug>/. If <name>.mp4 exists it plays when in sight, otherwise <name>.webp is shown.
   *  If <name>-m.webp (and .mp4) exist, phones get that one: a close-up or an upright version of the same thing. */
  const media = (name, alt = '', { eager = false, fit = '' } = {}) => {
    if (!existsSync(real(name + '.webp'))) throw new Error(`${p.slug}: assets/work/${p.slug}/${name}.webp is missing`);
    return moving(ROOT, dir + name, { alt, eager, fit });
  };
  const cap = (t) => (t ? `<figcaption>${t}</figcaption>` : '');
  const paras = (t) => [].concat(t).map((x) => (/^\s*<(ul|ol|p|div|table|dl|figure)/.test(x) ? x : `<p>${x}</p>`)).join('\n');
  return {
    slug: p.slug, esc, media,
    /** Heading on the left, paragraphs on the right. */
    text: (h, body) => `<section class="b b-text"><h2 id="${id(h)}">${h}</h2><div class="prose">${paras(body)}</div></section>`,
    /** One picture or film over the whole width. alt describes it, caption is shown. */
    film: (name, alt, caption) => `<figure class="b b-film"><div class="frame">${media(name, alt)}</div>${cap(caption)}</figure>`,
    /** Two to four pictures in one line , equally tall. items: [name, alt, caption] */
    row: (items) => `<div class="b b-row" data-n="${items.length}">${items.map(([n, a, c]) => { const [w, h] = size(real(n + '.webp')); return `<figure style="flex-grow:${(w / h).toFixed(3)}"><div class="frame">${media(n, a)}</div>${cap(c)}</figure>`; }).join('')}</div>`,
    /** Phone screens side by side, at their own proportions. */
    phones: (items) => `<div class="b b-phones" data-n="${items.length}">${items.map(([n, a, c]) => `<figure><div class="phone">${media(n, a)}</div>${cap(c)}</figure>`).join('')}</div>`,
    /** The picture stands still while the text goes by. steps: [heading, text, name, alt] */
    walk: (steps, { phone = false } = {}) => `<div class="b b-walk${phone ? ' is-phone' : ''}"><div class="walk-pin"><div class="walk-stack">${steps.map(([, , n, a], i) => `<div class="walk-m${i ? '' : ' on'}">${media(n, a)}</div>`).join('')}</div></div><ol class="walk-steps">${steps.map(([h, t, n, a], i) => `<li class="walk-s${i ? '' : ' on'}"><div class="walk-inline">${media(n, a)}</div><h3>${h}</h3>${paras(t)}</li>`).join('')}</ol></div>`,
    /** Real code from the repository. note: what to look at. href: link to the file. */
    code: ({ file, href, lang, src, note }) => `<figure class="b b-code"><div class="code-t">${note ? `<div class="prose">${paras(note)}</div>` : ''}${file ? `<p class="code-f">${href ? `<a href="${href}" target="_blank" rel="noopener">${esc(file)}</a>` : esc(file)}</p>` : ''}</div><pre tabindex="0"><code>${paint(src.replace(/^\n+|\s+$/g, ''), lang)}</code></pre></figure>`,
    /** Measured or counted things. items: [value, sentence] */
    facts: (h, items) => `<section class="b b-facts"><h2 id="${id(h)}">${h}</h2><dl>${items.map(([v, l]) => `<div><dt>${v}</dt><dd>${l}</dd></div>`).join('')}</dl></section>`,
    /** Something to touch, on the project's own colour. html is free; its script is work/<slug>.js, its styles work/<slug>.css. */
    demo: (h, intro, html) => `<section class="b b-demo"><div class="demo-t"><h2 id="${id(h)}">${h}</h2>${intro ? `<div class="prose">${paras(intro)}</div>` : ''}</div><div class="demo-b" id="demo">${html}</div></section>`,
    /** Another page in a frame, loaded only when asked for. */
    embed: ({ src, name, alt, label, caption }) => `<figure class="b b-film b-embed"><div class="frame" data-embed="${esc(src)}">${media(name, alt)}<button class="btn embed-go" type="button">${label}</button></div>${cap(caption)}</figure>`,
    /** Two pictures of the same thing, one over the other, with an edge to drag. */
    wipe: ([a, altA], [b, altB], caption) => `<figure class="b b-film b-wipe"><div class="frame" style="--x:50%">${media(a, altA)}<div class="wipe-b">${media(b, altB)}</div><input type="range" min="0" max="100" value="50" step="0.5" aria-label="Move the edge between the two pictures"></div>${cap(caption)}</figure>`,
    /** Anything else. */
    raw: (html) => `<section class="b b-raw">${html}</section>`,
  };
}
