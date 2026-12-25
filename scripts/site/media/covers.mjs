// Every project's link preview (assets/work/<slug>/embed.jpg): its picture on its colour, its name above.
//   PORT=7676 node scripts/site/media/covers.mjs [slug...]   (the preview server must run; build again afterwards)
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { work } from '../catalog.mjs';
import { launch } from './rec.mjs';
const only = process.argv.slice(2), SITE = 'http://127.0.0.1:' + (process.env.PORT || 7676), ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const b = await launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(SITE + '/projects'); await p.addStyleTag({ content: 'body{overflow:hidden}.one{position:fixed;inset:0;z-index:99;background:var(--c);color:#000}.one h2{position:absolute;left:72px;top:46px;font-size:46px;font-weight:650;letter-spacing:-.02em;line-height:1.2}.one .pic{position:absolute;inset:122px 0 0;aspect-ratio:auto;border-radius:0;background:none}.one .pic .win{inset:0 72px 0}.one .pic .ph{inset:0 72px 0}' });
for (const { slug } of work) {
  if (only.length && !only.includes(slug)) continue;
  await p.evaluate(async (slug) => {
    document.querySelector('.one')?.remove(); const c = document.querySelector(`.pic[data-slug="${slug}"]`).closest('.card').cloneNode(true); c.className = 'one'; document.body.append(c);
    await Promise.all([...c.querySelectorAll('video')].map((v) => { const i = new Image(); i.src = v.poster; i.className = 'm'; v.replaceWith(i); return i.decode(); }).concat([...c.querySelectorAll('img')].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })));
  }, slug);
  writeFileSync(`${ROOT}assets/work/${slug}/embed.jpg`, await p.screenshot({ type: 'jpeg', quality: 86 })); console.log('embed', slug);
}
await b.close();
