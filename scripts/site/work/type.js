const root = document.querySelector('.ty'), box = root.querySelector('.ty-w'), inp = root.querySelector('.ty-in'), time = root.querySelector('.ty-t'), res = root.querySelector('.ty-res');
const LIST = 'the be to of and a in that have it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come'.split(' ');
let words, typed, at, keys, good, end, timer, done;
function paint() {
  box.textContent = '';
  let cur;
  words.forEach((w, i) => {
    const el = document.createElement('span'), t = typed[i] || '';
    el.className = 'ty-word' + (i === at ? ' on' : '');
    for (let j = 0; j < Math.max(w.length, t.length); j++) {
      const l = document.createElement('i');
      l.textContent = j < w.length ? w[j] : t[j];
      if (j < t.length) l.className = j < w.length && t[j] === w[j] ? 'ok' : 'no';
      if (i === at && j === t.length) l.className = 'here';
      el.append(l);
    }
    box.append(el);
    if (i === at) cur = el;
  });
  box.scrollTop = Math.max(0, cur.offsetTop - box.firstChild.offsetTop - cur.offsetHeight);
}
function reset() {
  clearInterval(timer);
  words = Array.from({ length: 80 }, () => LIST[Math.floor(Math.random() * LIST.length)]);
  typed = []; at = 0; keys = 0; good = 0; end = 0; done = false;
  inp.value = ''; inp.readOnly = false; time.textContent = 15; res.textContent = '';
  paint();
}
function correct() {
  let n = 0;
  for (let i = 0; i <= at && i < words.length; i++) {
    const t = typed[i] || '', w = words[i];
    if (i < at && t === w) { n += w.length + 1; continue; }
    for (let c = 0; c < t.length && c < w.length; c++) if (t[c] === w[c]) n++;
  }
  return n;
}
function finish() {
  clearInterval(timer); done = true; inp.readOnly = true; inp.blur(); time.textContent = 0;
  res.textContent = `${Math.round(correct() / 5 / (15 / 60))} wpm, ${keys ? Math.round((good / keys) * 100) : 100}% accuracy`;
}
inp.addEventListener('input', () => {
  if (done) return;
  if (!end) {
    end = performance.now() + 15000;
    timer = setInterval(() => { const s = Math.ceil((end - performance.now()) / 1000); if (s <= 0) finish(); else time.textContent = s; }, 100);
  }
  const val = inp.value, prev = typed[at] || '', w = words[at];
  if (val.endsWith(' ')) {
    const t = val.trim();
    inp.value = '';
    if (!t) return;
    typed[at] = t; keys += 1 + Math.max(0, w.length - t.length); if (t === w) good++;
    at = Math.min(at + 1, words.length - 1);
  } else {
    for (let i = prev.length; i < val.length; i++) { keys++; if (val[i] === w[i]) good++; }
    typed[at] = val;
  }
  paint();
});
inp.addEventListener('keydown', (e) => {
  if (e.key === 'Backspace' && !inp.value && at > 0 && !done) { e.preventDefault(); at--; inp.value = typed[at] || ''; paint(); }
});
inp.addEventListener('paste', (e) => e.preventDefault());
inp.addEventListener('drop', (e) => e.preventDefault());
root.querySelector('.ty-r').addEventListener('click', () => { reset(); inp.focus({ preventScroll: true }); });
reset();
