// Films of real interfaces, stepped picture by picture so that nothing stutters.
//   import { record, still, encode } from '.../scripts/site/media/rec.mjs'
//   await record({ url, out: 'assets/work/x/cover', size: [960, 600], dpr: 1.5, fps: 30, before: async (page) => {}, act: async (d) => {
//     await d.hold(.5); await d.move('#button', .7); await d.click(); await d.type('hello', .06); await d.scroll(400, .9); await d.press('Escape'); } })
// Makes <out>.mp4 and <out>.webp (its first picture, or the one at `poster` seconds).
// Needs playwright (PLAYWRIGHT = folder of the module) and ffmpeg (FFMPEG = path); both only on the machine that makes the films.
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const PW = process.env.PLAYWRIGHT || 'C:/vibecoded/gba/node_modules/playwright';
export const FFMPEG = process.env.FFMPEG || 'C:/Users/yoshik/AppData/Local/Temp/claude/s/117724856253/scratchpad/bin/ffmpeg.exe';
export const { chromium } = createRequire(import.meta.url)(PW);
/** At most SLOTS browsers at once on this machine, whoever starts them; the others wait their turn. */
const SLOTS = +(process.env.SLOTS || 4), LOCKS = join(tmpdir(), 'rec-slots');
async function slot() {
  mkdirSync(LOCKS, { recursive: true });
  for (;;) {
    for (let i = 0; i < SLOTS; i++) {
      const d = join(LOCKS, String(i));
      try { if (Date.now() - statSync(d).mtimeMs > 90000) rmSync(d, { recursive: true, force: true }); } catch {}
      try { mkdirSync(d); return () => rmSync(d, { recursive: true, force: true }); } catch {}
    }
    await new Promise((r) => setTimeout(r, 300 + Math.random() * 300));
  }
}
export const launch = async (o = {}) => {
  const free = await slot(); process.once('exit', free);
  try {
    const b = await chromium.launch({ channel: 'chrome', headless: true, ...o, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--hide-scrollbars', ...(o.args || [])] });
    b.on('disconnected', free); return b;
  } catch (e) { free(); throw e; }
};
const abs = (p) => (isAbsolute(p) ? p : join(ROOT, p));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Pictures (jpg/png pattern or list pipe) or another film -> <out>.mp4 + <out>.webp */
export function encode({ input, fps = 30, out, crf = 25, width, poster = 0, vf = '', args = [] }) {
  out = abs(out); mkdirSync(dirname(out), { recursive: true });
  const f = [vf, 'format=gbrp', /* by way of rgb, or some versions of ffmpeg mix up the two ways of writing down a colour */ width ? `scale=${width}:-2:flags=lanczos:out_color_matrix=bt709:out_range=tv` : 'scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv', 'format=yuv420p'].filter(Boolean).join(',');
  const inp = input.includes('%') ? ['-framerate', String(fps), '-i', input] : ['-i', input];
  let r = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', ...args, ...inp, '-an', '-vf', f, '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', out + '.mp4'], { encoding: 'utf8' });
  if (r.status) throw new Error(r.stderr);
  r = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-ss', String(poster), '-i', out + '.mp4', '-frames:v', '1', '-vf', 'scale=in_color_matrix=bt709:in_range=tv,format=bgra', '-c:v', 'libwebp', '-quality', '84', out + '.webp'], { encoding: 'utf8' });
  if (r.status) throw new Error(r.stderr);
  console.log(out.split(/[\\/]/).slice(-2).join('/'), (statSync(out + '.mp4').size / 1024).toFixed(0) + ' KB film,', (statSync(out + '.webp').size / 1024).toFixed(0) + ' KB picture');
}

const CURSOR = `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26"><path d="M5 2.500v18l4.700-4.300 3 7 3.500-1.500-3-6.800h6.400z" fill="#000" stroke="#fff" stroke-width="1.700" stroke-linejoin="round"/></svg>`;

/** Hands for one page: every wait is counted in pictures, and time inside the page only moves with them. */
class Hands {
  constructor(page, fps, shoot) { Object.assign(this, { page, fps, shoot, x: 0, y: 0, n: 0 }); }
  async step() {
    const ms = 1000 / this.fps;
    if (this.clock) await this.page.clock.runFor(Math.round((this.n + 1) * ms) - Math.round(this.n * ms));
    await this.page.evaluate(async (ms) => {
      for (const a of document.getAnimations()) { if (a.timeline !== document.timeline) continue; /* moved by scrolling, not by time */ if (a.playState === 'running' || a._rec) { if (!a._rec) { a.pause(); a._rec = 1; } const end = a.effect?.getComputedTiming().endTime ?? Infinity; const t = (+a.currentTime || 0) + ms; if (t >= end) a.finish(); else a.currentTime = t; } }
      await Promise.all([...document.querySelectorAll('video')].map((v) => { if (v._rec === undefined) { v._rec = v.currentTime; v.pause(); v.play = () => Promise.resolve(); } if (!v.duration) return; v._rec = (v._rec + ms / 1000) % v.duration; return new Promise((r) => { const ok = () => { clearTimeout(q); r(); }; const q = window.__st ? window.__st(ok, 400) : 0; v.addEventListener('seeked', ok, { once: true }); v.currentTime = v._rec; if (!q) r(); }); }));
    }, ms).catch(() => {});
    await this.shoot(this.n++);
  }
  async hold(s) { for (let i = 0; i < Math.round(s * this.fps); i++) await this.step(); }
  async at(target) { if (Array.isArray(target)) return target; const b = await this.page.locator(target).first().boundingBox(); if (!b) throw new Error('not on the page: ' + target); return [b.x + b.width / 2, b.y + b.height / 2]; }
  /** Move the pointer to a selector or [x, y] in `s` seconds. */
  async move(target, s = 0.6) {
    const [tx, ty] = await this.at(target), [fx, fy] = [this.x, this.y], n = Math.max(1, Math.round(s * this.fps));
    for (let i = 1; i <= n; i++) { const e = ease(i / n); await this.set(fx + (tx - fx) * e, fy + (ty - fy) * e + Math.sin(e * Math.PI) * -Math.min(24, Math.abs(tx - fx) * 0.06)); await this.step(); }
  }
  async set(x, y) { this.x = x; this.y = y; await this.page.mouse.move(x, y); if (this.cursor) await this.page.evaluate(([x, y]) => { const c = document.getElementById('__cur'); if (c) c.style.transform = `translate(${x - 5}px,${y - 2.5}px)`; }, [x, y]); }
  async click(target, s = 0.6) { if (target) await this.move(target, s); await this.page.mouse.down(); await this.step(); await this.step(); await this.page.mouse.up(); await this.step(); }
  async drag(to, s = 0.8) { await this.page.mouse.down(); await this.step(); await this.move(to, s); await this.page.mouse.up(); await this.step(); }
  async type(text, s = 0.07) { for (const ch of text) { await this.page.keyboard.type(ch); await this.hold(Math.max(1 / this.fps, s)); } }
  async press(key) { await this.page.keyboard.press(key); await this.step(); }
  /** Scroll the page (or the element under `target`) by `dy` in `s` seconds. */
  async scroll(dy, s = 0.8, target = null) {
    const n = Math.round(s * this.fps); let last = 0;
    for (let i = 1; i <= n; i++) { const y = ease(i / n) * dy; await this.page.evaluate(([d, t]) => { const e = t ? document.querySelector(t) : document.scrollingElement; e.scrollBy({ top: d, behavior: 'instant' }); }, [y - last, target]); last = y; await this.step(); }
  }
}

/** fake: let the page's own time stand still between pictures (default). Turn off for pages that need real time (network, workers); then the film shows what happened in real time per step.
 *  loop: seconds at the end that melt into the beginning, so the film has no seam. */
export async function record({ url, out, size = [960, 600], dpr = 1.5, fps = 30, crf = 25, width, poster = 0, cursor = true, fake = true, loop = 0, wait = 800, context = {}, before, act, page: own }) {
  if (process.env.ONLY && !out.endsWith('/' + process.env.ONLY)) return; // ONLY=cover F60=1: just the covers, smooth and sharp
  if (process.env.F60) { fps = 60; crf = Math.min(crf, 22); width = undefined; }
  const dir = join(tmpdir(), 'rec-' + process.pid + '-' + Math.random().toString(36).slice(2)); mkdirSync(dir, { recursive: true });
  const browser = own ? null : await launch(); const ctx = own ? null : await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: dpr, colorScheme: 'dark', ...context });
  const page = own || (await ctx.newPage());
  try {
    page.on('pageerror', (e) => console.log('page error:', e.message));
    await page.addInitScript(() => { window.__st = window.setTimeout.bind(window); });
    if (fake) await page.clock.install({ time: new Date('2026-12-14T20:14:00') });
    if (url) await page.goto(url, { waitUntil: 'load' });
    if (fake) await page.clock.runFor(wait); await page.waitForTimeout(wait);
    if (before) await before(page);
    if (cursor) await page.evaluate((c) => { const d = document.createElement('div'); d.id = '__cur'; d.innerHTML = c; d.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(-60px,-60px)'; document.documentElement.append(d); }, CURSOR);
    const cdp = await page.context().newCDPSession(page);
    const shoot = async (n) => { const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 95, optimizeForSpeed: true, clip: { ...(await page.evaluate(() => ({ x: scrollX, y: scrollY }))), width: (page.viewportSize() || { width: size[0], height: size[1] }).width, height: (page.viewportSize() || { width: size[0], height: size[1] }).height, scale: dpr } }); writeFileSync(join(dir, String(n).padStart(5, '0') + '.jpg'), Buffer.from(data, 'base64')); };
    const d = new Hands(page, fps, shoot); d.clock = fake; d.cursor = cursor; d.x = size[0] * 0.8; d.y = size[1] * 1.05;
    await act(d);
    const total = d.n / fps;
    encode({ input: join(dir, '%05d.jpg'), fps, out, crf, width, poster, vf: loop ? `split[a][b];[a]trim=0:${loop},setpts=PTS-STARTPTS[h];[b]trim=${loop},setpts=PTS-STARTPTS[t];[t][h]xfade=duration=${loop}:offset=${(total - 2 * loop).toFixed(3)}` : '' });
    return total;
  } finally { if (browser) await browser.close(); rmSync(dir, { recursive: true, force: true }); }
}

/** One sharp picture: <out>.webp */
export async function still({ url, out, size = [1440, 900], dpr = 1.5, wait = 1200, context = {}, before, clip, quality = 84, page: own }) {
  if (process.env.ONLY && !out.endsWith('/' + process.env.ONLY)) return;
  const browser = own ? null : await launch(); const page = own || (await (await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: dpr, colorScheme: 'dark', ...context })).newPage());
  try {
    if (url) await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(wait); if (before) await before(page);
    const png = await page.screenshot({ type: 'png', clip }); const file = abs(out) + '.webp'; mkdirSync(dirname(file), { recursive: true });
    await new Promise((ok, no) => { const f = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'png_pipe', '-i', '-', '-c:v', 'libwebp', '-quality', String(quality), file]); f.stderr.on('data', (x) => console.log(String(x))); f.on('close', (c) => (c ? no(new Error('ffmpeg ' + c)) : ok())); f.stdin.end(png); });
    console.log(out, (statSync(file).size / 1024).toFixed(0) + ' KB');
  } finally { if (browser) await browser.close(); }
}
