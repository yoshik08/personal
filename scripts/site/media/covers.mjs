// Makes the moving covers of the room in the hero (assets/room/<slug>.mp4/.webp) and every project's link preview
// (assets/work/<slug>/embed.jpg) out of the real covers.   node scripts/site/media/covers.mjs room|embed [slug...]   (the preview server must run)
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { lamps, work } from '../catalog.mjs';
import { launch, record } from './rec.mjs';
const [, , what, ...only] = process.argv, SITE = 'http://127.0.0.1:' + (process.env.PORT || 7676), ROOT = fileURLToPath(new URL('../../../', import.meta.url));
/** The page keeps nothing but one cover, as large as the window. */
const alone = (slug) => async (page) => {
  await page.evaluate(async (slug) => {
    const { setCover } = await import('/js/type.js'); await document.fonts.ready;
    const o = document.querySelector(`.cell .cov[data-slug="${slug}"]`), c = o.cloneNode(true), ground = o.closest('.cell').style.getPropertyValue('--c');
    document.body.replaceChildren(c); document.documentElement.style.cssText = document.body.style.cssText = 'overflow:hidden;margin:0;padding:0';
    c.style.cssText = 'position:fixed;inset:0;height:auto;border-radius:0;--c:' + ground; delete c.querySelector('.ti')._lines; c.firstElementChild.style.cssText = '';
    setCover(c, innerWidth, innerHeight, Math.round(innerHeight * 0.045));
    await Promise.all([...c.querySelectorAll('video')].map((v) => { v.preload = 'auto'; v.autoplay = false; v.load(); return new Promise((r) => { v.addEventListener('loadeddata', r, { once: true }); }); }));
  }, slug);
};
if (what === 'room') for (const slug of lamps) {
  if (only.length && !only.includes(slug)) continue;
  await record({ url: SITE + '/projects', out: 'assets/room/' + slug, size: [1120, 700], dpr: 1, fps: 30, crf: +(process.env.CRF || (slug === 'fever-road' ? 32 : 27)), cursor: false, fake: false, loop: 0.3, wait: 500, before: alone(slug), act: async (d) => {
    const s = await d.page.evaluate(() => Math.min(6, Math.max(0, ...[...document.querySelectorAll('video')].map((v) => v.duration)) || 0.1)); await d.hold(s);
  } });
}
if (what === 'embed') {
  const b = await launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const { slug } of work) {
    if (only.length && !only.includes(slug)) continue;
    await p.goto(SITE + '/projects'); await alone(slug)(p); await p.waitForTimeout(250);
    writeFileSync(`${ROOT}assets/work/${slug}/embed.jpg`, await p.screenshot({ type: 'jpeg', quality: 84 })); console.log('embed', slug);
  }
  await b.close();
}
