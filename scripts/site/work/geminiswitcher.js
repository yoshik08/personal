// The rules of src/limits.ts and src/accounts.ts, in the page: what counts as a limit, who is next, and when to stop hopping.
const HARD = [
  [/resource_exhausted/i, 'RESOURCE_EXHAUSTED'], [/quota\s*exceeded/i, 'quota exceeded'], [/\brate[\s_-]*limit\b[^.\n]{0,60}\bexceeded\b/i, 'rate limit exceeded'],
  [/\b429\b[^.\n]{0,80}\b(too many requests|quota|exceeded|limit)\b/i, 'HTTP 429'], [/\b(too many requests|quota|exceeded|limit)\b[^.\n]{0,80}\b429\b/i, 'HTTP 429'],
  [/error[^.\n]{0,60}\b429\b/i, 'HTTP 429'], [/\b429\b[^.\n]{0,60}\berror\b/i, 'HTTP 429'],
];
const root = document.querySelector('.gs');
if (root) {
  const log = root.querySelector('.gs-log'), bar = root.querySelector('.gs-bar'), form = root.querySelector('form'), input = form.querySelector('input');
  let accounts, active, times, auto, clock, typed;
  const say = (text, cls = '') => { const p = document.createElement('p'); p.className = cls; p.textContent = text; log.append(p); while (log.children.length > 40) log.firstChild.remove(); log.scrollTop = log.scrollHeight; };
  const draw = () => {
    const a = accounts[active], cells = Math.round(a.q / 20);
    bar.textContent = `✦ ${a.name} · Pro · ${'▰'.repeat(cells)}${'▱'.repeat(5 - cells)} ${a.q}%   ${auto ? '⇄ auto' : '⇄ manual'}`;
  };
  const reset = () => {
    accounts = [{ name: 'personal', q: 60, used: 3 }, { name: 'work', q: 40, used: 1 }, { name: 'lab', q: 20, used: 2 }];
    active = 0; times = []; auto = true; clock = 3; typed = []; log.textContent = '';
    say('three made-up accounts, autoswitch on', 'dim'); draw();
  };
  const scan = (chunk) => {
    let text = chunk;
    for (const l of typed) if (l.length >= 3 && text.includes(l)) text = text.split(l).join(' ');
    const hit = HARD.find(([re]) => re.test(text));
    return hit && hit[1];
  };
  const output = (line) => {
    const signal = scan(line);
    say(line, signal ? 'bad' : '');
    if (!signal) return say('not a limit, nothing happens', 'dim');
    const a = accounts[active]; a.q = 0;
    if (!auto) { say(`▲ limit on ${a.name} · autoswitch is off`, 'warn'); return draw(); }
    // SwitchGuard: two automatic switches within ten minutes, then stop
    if (times.length >= 2) { auto = false; say(`limit storm: ${times.length} hops in a row, autoswitch paused`, 'warn'); return draw(); }
    // pickNextAccount: least recently used, not the current one
    const next = accounts.map((x, i) => i).filter((i) => i !== active).sort((x, y) => accounts[x].used - accounts[y].used)[0];
    say(`✦ switched ${a.name} → ${accounts[next].name}`, 'ok');
    say(`  ⎿  ${a.name} hit ${signal} · resuming with agy -c`, 'dim');
    active = next; accounts[active].used = ++clock; times.push(clock); draw();
  };
  const user = (line) => { typed = [line, ...typed].slice(0, 20); say('> ' + line, 'you'); };
  root.addEventListener('click', (e) => {
    const what = e.target.closest('[data-a]')?.dataset.a;
    if (what === 'reset') return reset();
    if (what === 'paste') { const code = 'if (res.status === 429) throw new Error("rate limit exceeded")'; user(code); say(code); say(scan(code) ? 'limit' : 'that was your own text echoed back, ignored', 'dim'); }
    if (what === 'prompt') {
      const a = accounts[active]; user('add a test');
      if (a.q <= 0) return output('Error 429: RESOURCE_EXHAUSTED: quota exceeded');
      a.q -= 20; draw();
      if (a.q <= 0) output('Error 429: RESOURCE_EXHAUSTED: quota exceeded'); else say('● done. tests pass', 'ok');
    }
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); if (input.value.trim()) output(input.value.trim()); });
  reset();
}
