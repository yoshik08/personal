// [who is active, title, lines]; line = [name, value, 'drop' | 'new']
const STEPS = [
  [0, 'The app sends a request', [['POST', '/login'], ['Host', 'proxy.example'], ['Content-Length', '64'], ['User-Agent', 'the-app'], ['Cookie', 'PHPSESSID=demo']]],
  [1, 'The proxy edits three headers', [['POST', '/login'], ['Host', 'proxy.example', 'drop'], ['Content-Length', '64', 'drop'], ['User-Agent', 'Mozilla/5.0 ... Chrome/126.0', 'new'], ['Cookie', 'PHPSESSID=demo']]],
  [2, 'Sent on, redirects off, 25 s limit', [['url', 'erp.example/login', 'new'], ['cookies', 'as received'], ['body', 'as received'], ['allow_redirects', 'False'], ['timeout', '25']]],
  [2, 'The ERP answers', [['302', 'Found'], ['Location', 'https://erp.example/home'], ['Content-Encoding', 'gzip'], ['Set-Cookie', 'PHPSESSID=demo'], ['Set-Cookie', '_csrf=demo'], ['Set-Cookie', 'SERVERID=demo']]],
  [1, 'The redirect points back here', [['302', 'Found'], ['Location', 'https://proxy.example/home', 'new'], ['Content-Encoding', 'gzip', 'drop'], ['Set-Cookie', 'PHPSESSID=demo'], ['Set-Cookie', '_csrf=demo'], ['Set-Cookie', 'SERVERID=demo']]],
  [0, 'Three cookies arrive as three', [['302', 'Found'], ['Location', 'https://proxy.example/home'], ['Set-Cookie', 'PHPSESSID=demo', 'new'], ['Set-Cookie', '_csrf=demo', 'new'], ['Set-Cookie', 'SERVERID=demo', 'new']]],
];
for (const el of document.querySelectorAll('.ep')) {
  el.innerHTML = '<div class="ep-top"><span>App</span><span>Proxy</span><span>ERP</span></div><h4 aria-live="polite"></h4><ul></ul><div class="ep-b"><button type="button">Back</button><button type="button">Next</button></div>';
  let i = 0;
  const show = (n) => {
    i = (n + STEPS.length) % STEPS.length;
    const [who, title, lines] = STEPS[i];
    el.querySelectorAll('.ep-top span').forEach((s, j) => s.classList.toggle('on', j === who));
    el.querySelector('h4').textContent = title;
    el.querySelector('ul').innerHTML = lines.map(([a, b, c = ''], j) => `<li class="${c}" style="animation-delay:${j * 40}ms"><b>${a}</b> ${b}</li>`).join('');
  };
  const [back, next] = el.querySelectorAll('button');
  back.onclick = () => show(i - 1);
  next.onclick = () => show(i + 1);
  el.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(i + 1); if (e.key === 'ArrowLeft') show(i - 1); });
  show(0);
  if (window.__film) setInterval(() => show(i + 1), window.__film);
}
