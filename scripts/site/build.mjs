// Builds the static pages: /, /projects, /projects/<slug>, js/widths.js, sitemap.xml.   node scripts/site/build.mjs
// Content: catalog.mjs (what every project is) and work/<slug>.mjs (its page). The output is committed; Vercel serves it as it is.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { front, lamps, work } from './catalog.mjs';
import { esc, ext, kit, moving, pre, stamp, strip } from './kit.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const by = Object.fromEntries(work.map((p) => [p.slug, p]));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const put = (p, s) => { const f = join(ROOT, p); mkdirSync(dirname(f), { recursive: true }); if (!existsSync(f) || readFileSync(f, 'utf8') !== s) writeFileSync(f, s); };
/** /site.css?v=<its own hash>, so a changed file is never served from an old cache */
const v = (p) => `/${p}?v=${createHash('md5').update(readFileSync(join(ROOT, p))).digest('hex').slice(0, 8)}`;
const draft = process.argv.includes('--draft'); // lets projects without a page or footage through

// ---------- widths of the letters that titles use ----------
{
  const { at, g } = JSON.parse(readFileSync(join(HERE, 'font/widths.json'), 'utf8'));
  const need = new Set('yoshikYOSHIKme@.xyznABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 ,%&-+');
  const out = Object.entries(g).filter(([c]) => need.has(c)).map(([c, r]) => `${JSON.stringify(c)}:${JSON.stringify(r).replace(/0\./g, '.')}`).join(',');
  put('js/widths.js', `// Made by scripts/site/build.mjs from font/widths.json: [advance, air left, air right] of each letter at each width, in capital heights\nexport const AT = ${JSON.stringify(at)};\nexport const G = {${out}};\n`);
}

const LINKS = [['GitHub', 'https://github.com/yoshik08'], ['LinkedIn', 'https://www.linkedin.com/in/a-yoshik-212a75362/'], ['X', 'https://x.com/yoshik767'], ['Instagram', 'https://www.instagram.com/yoshik767/'], ['Discord', 'https://discord.com/users/746561388612157460']];

// ---------- a cover: the thumbnail of a project, the same everywhere ----------
const has = (p, f) => existsSync(join(ROOT, 'assets/work', p.slug, f));
const src = (p, f) => stamp(ROOT, `/assets/work/${p.slug}/${f}`);
function shot(p, name) {
  if (!has(p, name + '.webp')) { if (draft) return '<div class="m none"></div>'; throw new Error(`${p.slug}: no ${name}.webp`); }
  const st = ` style="${pre(`/assets/work/${p.slug}/${name}.webp`)}"`;
  return has(p, name + '.mp4')
    ? `<video class="m"${st} src="${src(p, name + '.mp4')}" poster="${src(p, name + '.webp')}" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video>`
    : `<img class="m"${st} src="${src(p, name + '.webp')}" alt="" loading="lazy" decoding="async">`;
}
const art = (p) => { const c = p.cover || { win: 'cover' }; return c.phones ? `<span class="ph">${c.phones.map((n) => `<span class="phone">${shot(p, n)}</span>`).join('')}</span>` : `<span class="win">${shot(p, c.win)}</span>`; };
const title = (p) => `<span class="ti" aria-hidden="true">${p.lines.map((l) => `<span class="ln">${l}</span>`).join('')}</span>`;
const cover = (p, { grow = 1, line = true, tag = 'h3' } = {}) => `<article class="cell" style="--c:${p.c}" data-on="${esc(p.on.join('|'))}" data-made="${esc(p.made.join('|'))}"${grow !== 1 ? ` data-grow="${grow}"` : ''}>
  <a class="cov" href="/projects/${p.slug}" data-slug="${p.slug}"><span class="in">${title(p)}${art(p)}</span></a>
  <${tag} class="sr">${p.title}</${tag}>${line ? `<p class="cov-l">${p.line}</p>` : ''}
</article>`;

// ---------- the frame of every page ----------
/** how projects open and close (partials/dot.js) */
const DOT = readFileSync(join(HERE, 'partials/dot.js'), 'utf8').trim();
function page({ path, name, desc, image, body, css = [], js = [], cls = '', head = '', color = '#000000', preload = '', open = [] }) {
  const url = 'https://yoshik.xyz' + (path === '/' ? '/' : path);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(name)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="${color}">
<meta name="color-scheme" content="dark">
<style>@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }</style>
<script>${DOT}</script>
<script type="speculationrules">${JSON.stringify({ prerender: [...open, { where: { selector_matches: 'a.cov, .lamp, .nav a[href^="/"], .more' }, eagerness: 'conservative' }] })}</script>
<link rel="canonical" href="${url}">
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/full.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/text.woff2" as="font" type="font/woff2" crossorigin>
${preload}<link rel="stylesheet" href="${v('feel.css')}">
<link rel="stylesheet" href="${v('site.css')}">
${css.map((c) => `<link rel="stylesheet" href="${c}">\n`).join('')}<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(name)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="https://yoshik.xyz${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${head}</head>
<body${cls ? ` class="${cls}"` : ''}>
<a class="skip" href="#main">Skip to the content</a>
${body}
<script type="module" src="${v('js/site.js')}"></script>
${js.join('\n')}
</body>
</html>
`;
}
const NOW = `<div class="now" id="live">
    <span class="now-art" id="spArt" aria-hidden="true"></span>
    <p class="now-t"><span id="spLabel">last played —</span> <a id="spHeroLink" target="_blank" rel="noopener">quiet</a><span id="spHeroArtists"></span></p>
    <button class="now-b" id="lyricsBtn" type="button" style="display:none">Lyrics</button>
    <div hidden><span id="spTrack"></span><span id="spArtist"></span><span id="spDot"></span><i id="spProg"></i><span id="audioBars"></span><span id="dcAva"></span><span id="dcName"></span><span id="dcStatus"></span><span id="dcDot"></span><a id="dcOpen"></a><button id="dcCopyName" type="button"></button></div>
  </div>`;
const nav = (here, home = false) => `<header class="nav${home ? ' nav-h' : ''}">${home ? NOW : '<a class="nav-y" href="/">yoshik</a>'}<nav aria-label="Main"><a href="/projects"${here === 'projects' ? ' aria-current="page"' : ''}>Projects</a><a href="https://github.com/yoshik08" target="_blank" rel="noopener">GitHub</a><a href="#contact">Contact</a></nav>${home ? '<a class="dare" href="/type">Beat me in a typing test?</a>' : ''}</header>`;
const foot = (live = '') => `<footer class="foot" id="contact">
  <a class="foot-mail" href="mailto:me@yoshik.xyz" aria-label="me@yoshik.xyz"><span class="living" data-living="me@yoshik.xyz" aria-hidden="true">me@yoshik.xyz</span></a>
  <div class="foot-r"><nav aria-label="Elsewhere">${LINKS.map(([n, h]) => `<a href="${h}" target="_blank" rel="noopener">${n}</a>`).join('')}</nav>${live}</div>
</footer>`;

// ---------- / ----------
const TECH = ['TypeScript', 'Rust', 'Kotlin', 'Python', 'JavaScript', 'React', 'Next.js', 'Electron', 'Node.js', 'WebGL', 'WebAssembly', 'WebExtensions', 'MongoDB', 'ONNX'];
const uses = (t) => work.filter((p) => p.made.includes(t) || (t === 'WebGL' && p.made.includes('Three.js')));
const home = page({
  path: '/', name: 'yoshik', desc: 'Software developer', image: '/assets/embed.png', cls: 'home', open: [{ where: { selector_matches: '.tech dd a' }, eagerness: 'moderate' }], // the page behind a name is ready by the time its dot is
  css: [v('wall.css'), v('lyrics.css')],
  js: [`<script src="${v('wall.js')}" defer></script>`, `<script src="${v('light.js')}" defer></script>`, `<script src="${v('live.js')}" defer></script>`],
  head: `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Person', name: 'Yoshik', alternateName: 'yoshik08', url: 'https://yoshik.xyz/', jobTitle: 'Software developer', sameAs: LINKS.slice(0, 4).map((l) => l[1]) })}</script>\n`,
  body: `<div class="hero">
  <canvas aria-hidden="true"></canvas>
  ${nav('', true)}
  <h1 class="sr">yoshik, software developer</h1>
  <div class="lamps">${lamps.map((s, i) => { const p = by[s]; return `<a class="lamp" href="/projects/${s}" data-name="${p.title}" data-line="${esc(p.line)}" data-c="${p.c}" data-slug="${s}" data-cover="${stamp(ROOT, `/assets/room/${s}.webp`)}"><span class="lamp-t" aria-hidden="true">${'YOSHIK'[i]}</span><span class="sr">${p.title}</span></a>`; }).join('')}</div>
  <div class="under"><p class="say">Software developer</p><div class="tell" inert><p class="tell-n"></p><p class="tell-l"></p><a class="tell-a" href="/projects">Open</a></div></div>
  <button class="pause" type="button" aria-label="Stop the letters from opening by themselves">Pause</button>
</div>
<main id="main">
  <section class="rows" aria-label="Projects">
${front.map((r) => `    <div class="trade covers" data-n="${r.length}">${r.map((s, i) => cover(by[s], { grow: r.length === 2 && !i ? 1.45 : 1, tag: 'h2' })).join('\n')}</div>`).join('\n')}
    <p class="rows-more"><a class="more" href="/projects"><span class="living" data-living="All ${work.length} projects" aria-hidden="true">All ${work.length} projects</span><span class="sr">All ${work.length} projects</span></a></p>
  </section>
  <section class="tech" aria-label="What they are made with">
    <dl>${TECH.map((t) => [t, uses(t)]).filter(([, u]) => u.length).sort((a, b) => b[1].length - a[1].length).map(([t, u]) => `<div><dt>${t}</dt><dd>${u.map((p) => `<a href="/projects/${p.slug}" style="--c:${p.c}"><span>${p.title}</span></a>`).join('')}</dd></div>`).join('')}</dl>
  </section>
</main>
${foot()}
${readFileSync(join(HERE, 'partials/lyrics-overlay.html'), 'utf8')}`,
});
put('index.html', home);

// ---------- /projects ----------
const KINDS = ['Web', 'Windows', 'Android', 'Browser extension', 'Game', 'Machine learning', 'Terminal', 'Server'];
put('projects/index.html', page({
  path: '/projects', name: 'Projects by yoshik', desc: work.slice(0, 5).map((p) => p.title).join(', ') + ` and ${work.length - 5} more.`, image: '/assets/embed.png', cls: 'list',
  body: `${nav('projects')}
<main id="main">
  <h1 class="sr">Projects</h1>
  <div class="filter" role="group" aria-label="Show only"><button type="button" aria-pressed="true" data-k="">All <span>${work.length}</span></button>${KINDS.map((k) => `<button type="button" aria-pressed="false" data-k="${k}">${k} <span>${work.filter((p) => p.on.includes(k)).length}</span></button>`).join('')}</div>
  <div class="wall" data-wall>
${work.map((p) => cover(p, { tag: 'h2' })).join('\n')}
  </div>
</main>
${foot()}`,
}));

// ---------- /projects/<slug> ----------
for (const [i, p] of work.entries()) {
  const file = join(HERE, 'work', p.slug + '.mjs');
  if (!existsSync(file)) { if (!draft) throw new Error('no page: ' + p.slug); console.log('no page yet:', p.slug); }
  let blocks = '';
  if (existsSync(file)) try { blocks = (await import(pathToFileURL(file))).default(kit(p, ROOT), p).filter(Boolean).join('\n'); } catch (e) { if (!draft) throw e; console.log('SKIPPED', p.slug, '-', e.message); }
  const css = existsSync(join(HERE, 'work', p.slug + '.css')), js = existsSync(join(HERE, 'work', p.slug + '.js'));
  if (css) put(`projects/${p.slug}/page.css`, readFileSync(join(HERE, 'work', p.slug + '.css'), 'utf8'));
  if (js) put(`projects/${p.slug}/page.js`, readFileSync(join(HERE, 'work', p.slug + '.js'), 'utf8'));
  const next = work[(i + 1) % work.length];
  put(`projects/${p.slug}/index.html`, page({
    path: `/projects/${p.slug}`, name: p.title, desc: strip(p.line), image: has(p, 'embed.jpg') ? src(p, 'embed.jpg') : '/assets/embed.png', cls: 'work', color: p.c,
    css: css ? [v(`projects/${p.slug}/page.css`)] : [], js: js ? [`<script type="module" src="${v(`projects/${p.slug}/page.js`)}"></script>`] : [],
    head: `<style>:root{--c:${p.c}}</style>\n`,
    body: `<div class="top" data-slug="${p.slug}">
  ${nav('projects')}
  <h1 class="top-t${/[gjpqy]/.test(p.lines.at(-1)) ? ' tail' : ''}" style="--n:${p.lines.length}" aria-label="${esc(p.title)}">${p.lines.map((l) => `<span class="living" data-living="${esc(l)}" aria-hidden="true">${l}</span>`).join('')}</h1>
  <div class="top-l"><p>${p.line}</p><div class="top-a">${p.links.map(([n, h], k) => `<a class="btn${k ? ' two' : ''}" href="${h}"${ext(h)}>${n}</a>`).join('')}</div></div>
  <div class="top-w">${p.cover?.phones ? art(p) : `<div class="win">${moving(ROOT, `/assets/work/${p.slug}/${has(p, 'hero.webp') ? 'hero' : 'cover'}`, { small: `/assets/work/${p.slug}/cover`, hidden: true, eager: true })}</div>`}</div>
</div>
<main id="main" class="body">
  <dl class="spec"><div><dt>Runs on</dt><dd>${p.on.join(', ')}</dd></div><div><dt>Made with</dt><dd>${p.made.join(', ')}</dd></div></dl>
${blocks}
</main>
<div class="next" style="--c:${next.c}"><a class="cov" href="/projects/${next.slug}" data-slug="${next.slug}" aria-label="Next: ${esc(next.title)}"><span class="in">${title(next)}${art(next)}</span></a></div>
${foot()}`,
  }));
}

put('404.html', page({
  path: '/404', name: 'Not here', desc: 'There is no page at this address.', image: '/assets/embed.png', cls: 'lost', head: '<meta name="robots" content="noindex">\n',
  body: `${nav('')}\n<main id="main"><h1 class="lost-n" aria-label="404"><span class="living" data-living="404" aria-hidden="true">404</span></h1><p>No page at this address. <a href="/projects">All ${work.length} projects</a> are over there.</p></main>`,
}));
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', '/projects', ...work.map((p) => '/projects/' + p.slug), '/attenly', '/lyrics', '/gba', '/notes', '/type'].map((u) => `  <url><loc>https://yoshik.xyz${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log('built', work.length, 'projects');
