// Preview of the site as Vercel serves it: node scripts/site/serve.mjs [port] [--lan]. /api goes to the live site; no secrets needed.
// --lan: phones and other devices on the same network can open it too.
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const args = process.argv.slice(2), lan = args.includes('--lan'), port = +(args.find((a) => /^\d+$/.test(a)) || 7676);
/** Only what the live site shows: nothing hidden, no tools, no server code. */
const CLOSED = /(^|\/)\.|^\/(node_modules|scripts|api)(\/|$)|^\/(package(-lock)?|vercel)\.json$/i;
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.json': 'application/json', '.wasm': 'application/wasm', '.xml': 'application/xml', '.txt': 'text/plain' };
const rules = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8')).headers || [];
/** A film may be replaced while somebody watches it; that must not take the server down. */
const send = (s, r) => { s.on('error', () => r.destroy()); r.on('close', () => s.destroy()); s.pipe(r); };
process.on('uncaughtException', (e) => console.log('went on after:', e.message));
createServer(async (q, r) => {
  const url = new URL(q.url, 'http://x'); let p = decodeURIComponent(url.pathname);
  if (p.startsWith('/api/') && q.method !== 'GET') { r.writeHead(501, { 'content-type': 'application/json' }); return r.end('{"error":"the preview does not write to the live site"}'); }
  if (p.startsWith('/api/')) { try { const a = await fetch('https://yoshik.xyz' + q.url); r.writeHead(a.status, { 'content-type': a.headers.get('content-type') || 'text/plain' }); r.end(Buffer.from(await a.arrayBuffer())); } catch { r.writeHead(502); r.end(); } return; }
  if (CLOSED.test(p.replace(/\\/g, '/'))) { r.writeHead(404); return r.end('not here'); }
  let f = join(ROOT, normalize(p)); if (!f.startsWith(normalize(ROOT))) { r.writeHead(403); return r.end(); }
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) { r.writeHead(404, { 'content-type': 'text/html' }); return r.end(existsSync(join(ROOT, '404.html')) ? readFileSync(join(ROOT, '404.html')) : 'not here'); }
  const size = statSync(f).size, head = { 'content-type': TYPE[extname(f)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': 'no-cache' };
  for (const x of rules) if (new RegExp('^' + x.source + '$').test(p)) for (const h of x.headers) if (h.key !== 'Cache-Control') head[h.key] = h.value;
  const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '');
  if (m) { const a = +m[1], b = m[2] ? Math.min(+m[2], size - 1) : size - 1; r.writeHead(206, { ...head, 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1 }); send(createReadStream(f, { start: a, end: b }), r); }
  else { r.writeHead(200, { ...head, 'content-length': size }); send(createReadStream(f), r); }
}).listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => { console.log('http://127.0.0.1:' + port); if (lan) for (const [n, l] of Object.entries(networkInterfaces())) for (const a of l) if (a.family === 'IPv4' && !a.internal) console.log(n + ': http://' + a.address + ':' + port); });
