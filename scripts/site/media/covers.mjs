// Makes the pictures of the covers that the hero draws (assets/room/<slug>.webp; the films in it are the real ones) and every project's link preview
// (assets/work/<slug>/embed.jpg) out of the real covers.   node scripts/site/media/covers.mjs room|embed [slug...]   (the preview server must run)
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { lamps, work } from '../catalog.mjs';
import { spawnSync } from 'node:child_process';
import { FFMPEG, launch } from './rec.mjs';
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
if (what === 'room') {
  const b = await launch(), p = await b.newPage({ viewport: { width: 1120, height: 700 }, deviceScaleFactor: 1.5 });
  for (const slug of lamps) {
    if (only.length && !only.includes(slug)) continue;
    await p.goto(SITE + '/projects'); await alone(slug)(p); await p.waitForTimeout(400); const png = await p.screenshot({ type: 'png' });
    const r = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'png_pipe', '-i', '-', '-c:v', 'libwebp', '-quality', '88', `${ROOT}assets/room/${slug}.webp`], { input: png }); console.log('room', slug, String(r.stderr));
  }
  await b.close();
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
