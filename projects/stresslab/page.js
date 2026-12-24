const root = document.querySelector('.sl'), btn = root.querySelector('button'), cv = root.querySelector('canvas'), g = cv.getContext('2d');
const out = (n, v) => { root.querySelector(`[data-v="${n}"]`).textContent = v; };
let w, timers = [], raf = 0, samples = [];
function draw() {
  g.clearRect(0, 0, cv.width, cv.height);
  const max = Math.max(1, ...samples);
  g.fillStyle = '#000';
  samples.forEach((s, i) => { const h = (s / max) * 200; g.fillRect(i * 45 + 4, 220 - h, 37, h); });
}
function stop() {
  if (!w) return;
  w.terminate(); w = null; timers.forEach(clearInterval); cancelAnimationFrame(raf); btn.textContent = 'Run for 6 s';
}
function start() {
  const src = 'let n=3,ops=0,time=0,last=performance.now();(function run(){const t=performance.now();for(let b=0;b<250;b++){n+=2;if(n>2e7)n=3;for(let d=3;d*d<=n;d+=2)if(n%d===0)break}const now=performance.now();time+=now-t;ops++;if(now-last>=500){postMessage({ops,ms:time/ops});ops=0;time=0;last=now}setTimeout(run)})()';
  const url = URL.createObjectURL(new Blob([src]));
  w = new Worker(url); URL.revokeObjectURL(url);
  samples = []; draw(); out('score', 100); btn.textContent = 'Stop';
  w.onmessage = ({ data }) => {
    samples.push(data.ops); if (samples.length > 20) samples.shift();
    out('ops', data.ops); draw();
    if (samples.length < 4) return;
    const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
    const sd = Math.sqrt(samples.reduce((a, b) => a + (b - mean) ** 2, 0) / samples.length);
    let score = Math.max(10, Math.min(100, Math.round(100 - (mean > 0 ? sd / mean : 0) * 90)));
    if (data.ms > 2) score = Math.max(5, score - 15);
    out('score', score);
  };
  let prev = performance.now(), due = prev + 100;
  const frame = (t) => { out('frame', Math.max(0, t - prev).toFixed(0) + ' ms'); prev = t; raf = requestAnimationFrame(frame); };
  raf = requestAnimationFrame(frame);
  timers = [setInterval(() => { const now = performance.now(); out('lag', Math.max(0, now - due).toFixed(1) + ' ms'); due = now + 100; }, 100)];
  const mine = w; setTimeout(() => { if (w === mine) stop(); }, 6000);
}
btn.addEventListener('click', () => (w ? stop() : start()));
new IntersectionObserver(([e]) => { if (!e.isIntersecting) stop(); }).observe(root);
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
