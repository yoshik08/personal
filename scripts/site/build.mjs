// Builds the static pages: index.html, projects/index.html, projects/<slug>/index.html.
// Run after editing projects.mjs or this file:   node scripts/site/build.mjs
// The output is committed; Vercel serves it as-is (no build step).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { projects } from './projects.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const read = (p) => readFileSync(join(HERE, p), 'utf8');
const V = 'v14'; // bump to bust caches for style.css / site.js

const QUOTE = 'you met me at a very claude time in my life';
const NAV = [['Home', '/'], ['Projects', '/projects'], ['About', '/#about'], ['Live', '/#live']];
const SOCIALS = [
  ['X', 'https://x.com/yoshik767', 's-x'],
  ['LinkedIn', 'https://www.linkedin.com/in/a-yoshik-212a75362/', 's-in'],
  ['GitHub', 'https://github.com/yoshik08', 's-gh'],
  ['Instagram', 'https://www.instagram.com/yoshik767/', 's-ig'],
  ['Email', 'mailto:me@yoshik.xyz', 's-mail'],
];

const extraSymbols = `  <symbol id="i-back" viewBox="0 0 24 24"><path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-chev" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-right" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-key" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M18 13h.01M9 13h6M7 16h10"/></g></symbol>
</svg>
`;
const sprite = read('partials/sprite.svg.html').replace(/<\/svg>\n$/, extraSymbols);
const overlay = read('partials/lyrics-overlay.html');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = (s) => String(s).replace(/<[^>]+>/g, '');
const isExt = (h) => /^https?:/.test(h);
const ext = (h) => (isExt(h) ? ' target="_blank" rel="noopener"' : '');

// ---------- small partials ----------
const chip = ([id, name, c]) => `<li class="ti"${c ? ` style="--c:${c}"` : ''} tabindex="0"><svg aria-hidden="true"><use href="/assets/tech.svg#${id}"/></svg><span>${name}</span></li>`;
const tchip = ([id, name, c]) => `<span class="tchip"${c ? ` style="--c:${c}"` : ''} tabindex="0"><svg aria-hidden="true"><use href="/assets/tech.svg#${id}"/></svg><span>${name}</span></span>`;
const socialA = (cls, [n, h, i]) => `<a class="${cls}" href="${h}"${ext(h)} title="${n}" aria-label="${n}"><svg aria-hidden="true"><use href="#${i}"/></svg></a>`;
const badge = (p) => (p.status === 'live' ? '<span class="badge live"><i></i>Live</span>' : '<span class="badge ship"><i></i>Shipped</span>');

function linkIcons(p) {
  const out = [];
  const L = p.links;
  if (L.site) out.push([L.site, 'Website', 'i-web']);
  if (L.npm) out.push([L.npm, 'npm', 'i-web']);
  if (L.download) out.push([L.download, 'Download', 'i-dl']);
  if (L.github) out.push([L.github, 'GitHub', 'i-gh']);
  return out.map(([h, l, i]) => `<a href="${h}"${ext(h)} aria-label="${l}" title="${l}"><svg aria-hidden="true"><use href="#${i}"/></svg></a>`).join('');
}

// Card thumbnail: a small poster per project. A dark or light ground (set per project so the grid
// reads as a checkerboard), the project's name, and its real screenshots framed as a window,
// phones or extension panels. Decorative: the card's h3 already names the project.
const shotImg = (src) => `<img src="${src}" alt="" loading="lazy" decoding="async">`;
function thumb(p) {
  const t = p.thumb;
  if (!t) return `          <div class="pcard-shot"><img src="${p.cover}" alt="" width="1280" height="720" loading="lazy"></div>`;
  const layout = t.phones ? 'phones' : t.panels ? 'panels' : t.phone ? 'combo' : t.fit ? 'window pt-fit' : 'window';
  let art = '';
  if (t.win) art += `<div class="pt-win"${t.shift ? ` style="--shift:-${t.shift}cqw"` : ""}>${shotImg(t.win)}</div>`;
  if (t.phone) art += `<div class="pt-phone">${shotImg(t.phone)}</div>`;
  if (t.phones) art += t.phones.map((src, i) => `<div class="pt-phone n${i}">${shotImg(src)}</div>`).join('');
  if (t.panels) art += t.panels.map((src, i) => `<div class="pt-panel n${i}">${shotImg(src)}</div>`).join('');
  return `          <div class="pcard-shot pt pt-${t.theme} pt-${layout}" style="--a:${t.accent}" aria-hidden="true">
            <div class="pt-type"><span class="pt-name">${p.title}</span><span class="pt-kick"><i></i>${t.kicker}</span></div>
            <div class="pt-art">${art}</div>
          </div>`;
}

const card = (p) => `        <article class="pcard">
${thumb(p)}
          <div class="pcard-body">
            <div class="pcard-head">
              <div class="pcard-title"><h3><a href="/projects/${p.slug}">${p.title}</a></h3>${badge(p)}</div>
              <span class="pcard-year">${p.year}</span>
            </div>
            <p class="pcard-desc">${p.desc}</p>
            <div class="pcard-foot">
              <ul class="techs">${p.techs.map(chip).join('')}</ul>
              <div class="pcard-links">${linkIcons(p)}</div>
            </div>
          </div>
        </article>`;

const miniRow = (p, i) => `        <li class="mini">
          <button class="mini-btn" type="button" aria-expanded="false" aria-controls="mini-${i}">
            <span class="mini-title">${p.title}</span><span class="mini-year">${p.year}</span><svg class="mini-chev" aria-hidden="true"><use href="#i-chev"/></svg>
          </button>
          <div class="mini-panel" id="mini-${i}" hidden>
            <div class="mini-in">
              <p>${p.desc}</p>
              <div class="mini-foot"><ul class="techs">${p.techs.map(chip).join('')}</ul>${p.page === false ? `<div class="pcard-links">${linkIcons(p)}</div>` : `<a class="mini-more" href="/projects/${p.slug}">Details <svg aria-hidden="true"><use href="#i-right"/></svg></a>`}</div>
            </div>
          </div>
        </li>`;

// ---------- shell ----------
function head({ title, desc, path, extraCss = '' }) {
  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#100f0f">
<script>
(function () {
  var r = document.documentElement;
  r.className += " js";
  try {
    var t = localStorage.getItem("yk-theme");
    if (t !== "light" && t !== "dark") t = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    r.setAttribute("data-theme", t);
    if (t === "light") document.querySelector('meta[name="theme-color"]').content = "#f9f9f9";
  } catch (e) {}
})();
</script>
<link rel="preload" href="/assets/fonts/hanken-grotesk-var-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/fonts.css">
<link rel="stylesheet" href="/style.css?v=${V}">
${extraCss}<meta property="og:type" content="website">
<meta property="og:url" content="https://yoshik.xyz${path}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="https://yoshik.xyz/assets/og-image.png">
<meta name="twitter:card" content="summary_large_image">
</head>
<body>
${sprite}
<header class="nav">
  <div class="container nav-in">
    <nav class="nav-links" aria-label="primary">
      ${NAV.map(([l, h]) => `<a href="${h}"${(h === path || (h === '/projects' && path.startsWith('/projects'))) ? ' aria-current="page"' : ''}>${l}</a>`).join('\n      ')}
    </nav>
    <div class="nav-r">
      ${path === '/' ? '<a class="type-cta" href="/type"><svg aria-hidden="true"><use href="#i-key"/></svg><span class="md-only">Beat me in a typing test</span><span class="sm-only">Typing test</span></a>' : ''}
      <button class="theme-btn" id="themeBtn" type="button" aria-label="Toggle theme" title="Toggle theme">
        <svg class="sun" aria-hidden="true"><use href="#i-sun"/></svg><svg class="moon" aria-hidden="true"><use href="#i-moon"/></svg>
      </button>
    </div>
  </div>
</header>
`;
}

function foot({ scripts = '', quote = false } = {}) {
  const q = quote ? `
<div class="container quote-wrap">
  <figure class="quote reveal">
    <blockquote>"${QUOTE}"</blockquote>
    <figcaption>— yoshik</figcaption>
  </figure>
</div>
` : '\n<div class="pre-foot" aria-hidden="true"></div>\n';
  return `
<div class="bottom-fade" aria-hidden="true"></div>
${q}
<footer class="foot">
  <div class="container foot-in">
    <div class="foot-cols">
      <div class="foot-col">
        <p class="label">Navigate</p>
        <nav class="foot-nav" aria-label="footer">
          <a href="/">Home</a>
          <a href="/projects">Projects</a>
          <a href="/#about">About</a>
          <a href="/#live">Live</a>
          <a href="/play">Play</a>
          <a href="/type">Type</a>
          <a href="/lyrics">Lyrics</a>
          <a href="/attenly">Attenly</a>
          <a href="/gba">GBA</a>
          <a href="/engagement">Engagement</a>
        </nav>
      </div>
      <div class="foot-col">
        <p class="label">Connect</p>
        <div class="foot-icons">
          ${SOCIALS.map((s) => socialA('foot-icon', s)).join('\n          ')}
        </div>
      </div>
    </div>
    <div class="foot-bottom">
      <p>© 2026 yoshik. All rights reserved.</p>
    </div>
  </div>
</footer>
${scripts}<script src="/site.js?v=${V}" defer></script>
<script src="/dog.js?v=${V}" defer></script>
</body>
</html>
`;
}

// ---------- homepage ----------
const featured = projects.filter((p) => p.featured);
const SKILLS = [
  ['javascript', 'JavaScript', '#F7DF1E'], ['typescript', 'TypeScript', '#3178C6'], ['nodedotjs', 'Node.js', '#5FA04E'], ['express', 'Express'],
  ['nextdotjs', 'Next.js'], ['react', 'React', '#61DAFB'], ['mongodb', 'MongoDB', '#47A248'], ['mysql', 'SQL', '#4479A1'],
  ['tailwindcss', 'Tailwind CSS', '#06B6D4'], ['html5', 'HTML', '#E34F26'], ['css', 'CSS', '#663399'], ['python', 'Python', '#3776AB'],
  ['pandas', 'pandas'], ['scikitlearn', 'scikit-learn', '#F7931E'], ['flask', 'Flask'], ['kotlin', 'Kotlin', '#7F52FF'],
  ['android', 'Android', '#3DDC84'], ['rust', 'Rust'], ['electron', 'Electron', '#47848F'], ['git', 'Git', '#F03C2E'],
  ['github', 'GitHub'], ['vercel', 'Vercel'], ['render', 'Render'], ['postman', 'Postman', '#FF6C37'], ['razorpay', 'Razorpay', '#3395FF'],
];

const home = head({ title: 'yoshik — developer', desc: 'yoshik builds full-stack apps, android tools and ml models.', path: '/', extraCss: '<link rel="stylesheet" href="/karaoke.css?v=v7">\n<link rel="stylesheet" href="/lyrics.css?v=v7">\n' }) + `
<main id="top" class="stack">

  <!-- hero -->
  <div class="container">
    <div class="hero">
      <div class="hero-top">
        <a class="hero-avatar" href="/" aria-label="yoshik"><img src="/assets/avatar.jpg" alt="" width="96" height="96"></a>
        <div>
          <h1>yoshik</h1>
          <p class="hero-sub">
            <span class="md-only">Full-stack developer · 18 · Hyderabad</span><span class="sm-only">Developer · Hyderabad</span>
            <span>·</span>
            <button class="mail-copy" id="mailCopy" type="button" title="Copy email"><span class="md-only">me@yoshik.xyz</span><span class="sm-only">Email</span><span class="mail-ico"><svg class="ico-copy" aria-hidden="true"><use href="#i-copy"/></svg><svg class="ico-check" aria-hidden="true"><use href="#i-check"/></svg></span></button>
          </p>
        </div>
      </div>
      <p class="hero-desc">I build full-stack apps, Android apps and ML models.</p>
      <div class="sp-row">
        <p class="sp-line">
          <a class="sp-glyph" href="https://open.spotify.com/user/31updzcpgn2v2oxgmn6jcijtmxyi" target="_blank" rel="noopener" aria-label="Spotify profile"><img src="/assets/spotify.png" alt="" width="16" height="16"></a>
          <span class="sp-label" id="spLabel">last played —</span>
          <span class="sp-track"><a class="sp-song" id="spHeroLink" target="_blank" rel="noopener">quiet rn</a><span id="spHeroArtists"></span></span>
        </p>
      </div>
      <div class="socials">
        ${SOCIALS.map((s) => socialA('social', s)).join('\n        ')}
      </div>
    </div>
  </div>

  <!-- projects -->
  <div class="container">
    <section id="projects" class="sec">
      <h2 class="reveal">Projects</h2>
      <div class="pgrid reveal">
${featured.map(card).join('\n')}
      </div>
      <div class="sec-more reveal"><a class="btn-outline" href="/projects">Show all projects</a></div>
    </section>
  </div>

  <!-- about -->
  <div class="container">
    <section id="about" class="sec">
      <h2 class="reveal">About</h2>
      <div class="about reveal">
        <div class="about-img"><img src="/assets/avatar.jpg" alt="" width="160" height="160" loading="lazy"></div>
        <div class="about-body">
          <h3>yoshik</h3>
          <p>I'm 18, from Hyderabad. I like building things that actually run: apps people tap, models that predict, and tools that save me five minutes every day. No work experience yet, just ${projects.length} projects so far.</p>
          <p class="label">Skills</p>
          <ul class="techs techs-lg">${SKILLS.map(chip).join('')}</ul>
        </div>
      </div>
    </section>
  </div>

  <!-- live: spotify + discord -->
  <div class="container">
    <section id="live" class="sec">
      <h2 class="reveal">Live</h2>
      <div class="live-grid reveal">
        <article class="row-card np">
          <div class="np-art" id="spArt">♪</div>
          <div class="np-body">
            <p class="label">Now playing <span class="live-dot" id="spDot"></span><span class="audio-bars paused" id="audioBars" aria-hidden="true"><i></i><i></i><i></i><i></i></span></p>
            <p class="np-track" id="spTrack">nothing playing rn</p>
            <p class="np-artist" id="spArtist">spotify</p>
            <div class="np-bar"><i id="spProg"></i></div>
          </div>
          <button class="btn-outline np-lyrics" id="lyricsBtn" type="button" style="display:none">Lyrics <svg aria-hidden="true"><use href="#i-arrow"/></svg></button>
        </article>
        <article class="row-card dc">
          <div class="dc-ava" id="dcAva">y</div>
          <div class="dc-body">
            <p class="label">Discord <span class="live-dot" id="dcDot"></span></p>
            <p class="dc-name" id="dcName">yoshik08</p>
            <p class="dc-status" id="dcStatus">offline</p>
          </div>
          <div class="dc-actions">
            <a class="btn-outline" id="dcOpen" href="https://discord.com/users/746561388612157460" target="_blank" rel="noopener">Open</a>
            <button class="btn-outline btn-icon copy-ico" id="dcCopyName" type="button" aria-label="copy discord username" title="copy username"><svg class="ico-copy" aria-hidden="true"><use href="#i-copy"/></svg><svg class="ico-check" aria-hidden="true"><use href="#i-check"/></svg></button>
          </div>
        </article>
      </div>
    </section>
  </div>
</main>
` + foot({ quote: true, scripts: `\n${overlay}\n<script src="/karaoke.js?v=v7" defer></script>\n<script src="/live.js?v=v10" defer></script>\n` });

// ---------- /projects ----------
const grid = projects.filter((p) => p.kind === 'grid');
const minis = projects.filter((p) => p.kind === 'mini');
const list = head({ title: 'Projects — yoshik', desc: 'Things yoshik has built and shipped.', path: '/projects' }) + `
<main class="stack">
  <div class="container">
    <section class="plist">
      <div class="reveal">
        <h1 class="page-h1">Projects</h1>
        <p class="page-sub">Things I have built and shipped.</p>
      </div>
      <div class="pgrid reveal">
${grid.map(card).join('\n')}
      </div>
      <section class="minis reveal">
        <h2>Mini / Side projects</h2>
        <ul class="mini-list">
${minis.map(miniRow).join('\n')}
        </ul>
      </section>
    </section>
  </div>
</main>
` + foot();

// ---------- case studies ----------
const slugId = (s) => strip(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const paged = projects.filter((p) => p.page !== false);
function caseStudy(p, i) {
  const prev = paged[(i - 1 + paged.length) % paged.length];
  const next = paged[(i + 1) % paged.length];
  const sections = [];
  const h2 = (t) => `<h2 class="cs-h2" id="${slugId(t)}">${t}</h2>`;
  const para = (t) => `<p class="cs-p">${t}</p>`;

  sections.push(p.intro.map(para).join('\n'));
  sections.push(h2('Who it\'s for') + '\n' + p.audience.map(para).join('\n'));

  let what = h2('What it does') + '\n';
  if (p.gallery) {
    const g = p.gallery;
    what += `<figure class="cs-fig gallery">
  <figcaption class="cs-fig-head"><span>${g.title}</span>${g.items.length > 1 ? '<span class="cs-mono">pick a view</span>' : ''}</figcaption>
  ${g.items.length > 1 ? `<div class="g-tabs" role="tablist">${g.items.map((it, k) => `<button type="button" role="tab" aria-selected="${k === 0}" data-k="${k}">${it.tab}</button>`).join('')}</div>` : ''}
  ${g.items.map((it, k) => `<div class="g-pane${it.narrow ? ' narrow' : ''}" data-k="${k}"${k ? ' hidden' : ''}>
    <div class="g-frame"><img src="${it.src}" alt="${esc(it.tab + ': ' + strip(it.text))}" loading="${k ? 'lazy' : 'eager'}"></div>
    <p class="g-text"><b>${it.tab}.</b> ${it.text}</p>
  </div>`).join('\n  ')}
  ${g.foot ? `<p class="cs-fig-foot">${g.foot}</p>` : ''}
</figure>\n`;
  }
  if (p.code) what += `<div class="cs-code">${p.code.map((l, k) => `<div${k === 0 || l.startsWith('$') ? ' class="cs-cmd"' : ''}>${esc(l)}</div>`).join('')}</div>\n`;
  if (p.features) what += `<ul class="cs-list">${p.features.map((f) => `<li>${f}</li>`).join('')}</ul>`;
  sections.push(what);

  if (p.how) sections.push(h2('How it works') + '\n' + p.how.map(para).join('\n'));
  let close = '';
  if (p.stats) close += `<div class="cs-stats">${p.stats.map((s) => `<div class="cs-stat"><div class="cs-stat-v">${s.v}</div><div class="cs-stat-l">${s.l}</div>${s.s ? `<div class="cs-mono">${s.s}</div>` : ''}</div>`).join('')}</div>\n`;
  if (p.outro) close += para(p.outro);
  if (close) sections.push(h2(p.stats ? 'At a glance' : 'Try it') + '\n' + close);

  const hero = p.hero;
  return head({ title: `${p.title} — yoshik`, desc: strip(p.tagline), path: `/projects/${p.slug}` }) + `
<main class="cs container">
  <a class="cs-back" href="/projects"><svg aria-hidden="true"><use href="#i-back"/></svg>Back to Projects</a>
  <header class="cs-head">
    <h1 class="cs-h1">${p.title}</h1>
    <p class="cs-tag">${p.tagline}</p>
    <div class="cs-meta">
      <div class="cs-meta-l"><span class="cs-year">${p.year}</span>${badge(p)}${p.techs.map(tchip).join('')}</div>
      <div class="cs-meta-r">${p.actions.map((a) => `<a class="cs-btn${a.primary ? ' primary' : ''}" href="${a.href}"${ext(a.href)}>${a.label}<svg aria-hidden="true"><use href="#i-arrow"/></svg></a>`).join('')}</div>
    </div>
    <hr class="cs-hr">
  </header>
  <figure class="cs-hero">
    <div class="cs-hero-frame"><img src="${hero.src}" alt="${esc(p.title)}" width="1440" height="900"></div>
    <figcaption class="cs-mono">${hero.caption}</figcaption>
  </figure>
  <article class="cs-body">
${sections.join('\n\n')}
  </article>
  <nav class="cs-nav" aria-label="more projects">
    <a href="/projects/${prev.slug}"><span class="cs-mono">← Previous</span><b>${prev.title}</b></a>
    <a href="/projects/${next.slug}" class="r"><span class="cs-mono">Next →</span><b>${next.title}</b></a>
  </nav>
</main>
<div class="toc-pill" id="tocPill" aria-hidden="true"><i class="toc-dot"></i><span id="tocLabel"></span><svg class="toc-ring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" pathLength="100"/><circle class="toc-ring-fg" id="tocRing" cx="18" cy="18" r="15" pathLength="100"/></svg></div>
` + foot();
}

// ---------- write ----------
const out = (rel, html) => {
  const f = join(ROOT, rel);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, html);
  console.log('wrote', rel, html.length);
};
out('index.html', home);
out('projects/index.html', list);
paged.forEach((p, i) => out(`projects/${p.slug}/index.html`, caseStudy(p, i)));
