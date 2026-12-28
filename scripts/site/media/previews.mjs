// A breath of every picture, twenty pixels wide, written into the page itself: what stands in a frame until the picture has come.
//   node scripts/site/media/previews.mjs   ->  scripts/site/media/previews.json      Run it after changing a film or a picture, before the build. Needs ffmpeg (FFMPEG = path).
import { spawnSync } from 'node:child_process';
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../../../', import.meta.url)), out = {};
for (const dir of readdirSync(join(ROOT, 'assets/work')).sort()) for (const f of readdirSync(join(ROOT, 'assets/work', dir)).sort()) {
  if (!f.endsWith('.webp')) continue;
  const r = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-loglevel', 'error', '-i', join(ROOT, 'assets/work', dir, f), '-vf', 'scale=20:-2:flags=area', '-c:v', 'libwebp', '-quality', '34', '-f', 'webp', '-'], { maxBuffer: 1e8 });
  if (r.status) throw new Error(f + ': ' + r.stderr); out[`/assets/work/${dir}/${f}`] = r.stdout.toString('base64');
}
writeFileSync(new URL('./previews.json', import.meta.url), JSON.stringify(out, null, 0).replace(/","/g, '",\n"') + '\n');
console.log(Object.keys(out).length, 'previews,', Math.round(Object.values(out).reduce((s, x) => s + x.length, 0) / Object.keys(out).length), 'letters each');
