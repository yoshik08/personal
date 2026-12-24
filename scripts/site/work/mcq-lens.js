// Detection ported in short from utils/extract.ts. Answers are written in here: nothing is searched.
const GENERIC = [
  /\b(select|choose|pick|mark|check)\s+(one or more|all that apply|at least one( answer)?|one|an answer|the (correct|best|right) (answer|option|one))\s*[:.]?/gi,
  /\bgroup of answer choices\b/gi, /\banswer choices\b/gi, /\bquestion text\b/gi, /\brequired question\b/gi,
];
const MARKER = /^\s*(?:\(?[A-Ha-h]\)|[A-Ha-h][.:]|\(?[1-8]\))\s+\S/;
const collapse = (s) => s.replace(/\s+/g, ' ').trim();
const clean = (s) => collapse(GENERIC.reduce((t, re) => t.replace(re, ' '), s)).replace(/\s*\*+$/, '').trim();

const QS = [
  ['Which part of a cell makes most of its ATP?', ['Ribosome', 'Mitochondrion', 'Golgi body'], 1],
  ['Which gas do plants take in for photosynthesis?', ['Carbon dioxide', 'Oxygen', 'Nitrogen'], 0],
];
const radios = (o, i) => o.map((t) => `<label><input type="radio" name="ml${i}"> ${t}</label>`).join('');
const PAGES = {
  moodle: QS.map(([q, o], i) => `<fieldset><p>${q}</p><p class="sr">Select one:</p>${radios(o, i)}</fieldset>`).join(''),
  canvas: QS.map(([q, o], i) => `<fieldset><p>${q}</p><p class="sr">Group of answer choices</p>${radios(o, i)}</fieldset>`).join(''),
  plain: QS.map(([q, o], i) => `<pre><span class="t">${i + 1}. ${q}</span>${o.map((t, j) => `<span>${'ABC'[j]}) ${t}</span>`).join('')}</pre>`).join(''),
};

const root = document.querySelector('.ml');
if (root) {
  const page = root.querySelector('.ml-p'), layer = root.querySelector('.ml-o'), out = root.querySelector('.ml-r');
  let mode = 'moodle', found = [];
  const extract = () => mode === 'plain'
    ? [...page.querySelectorAll('pre')].map((b) => {
        const opts = [...b.children].filter((e) => MARKER.test(e.textContent));
        return { q: b.querySelector('.t'), opts };
      })
    : [...page.querySelectorAll('fieldset')].map((f) => ({
        q: [...f.querySelectorAll('p')].find((p) => clean(p.textContent).length >= 8),
        opts: [...f.querySelectorAll('input[type=radio]')].map((r) => r.closest('label')),
      }));
  const box = (el, cls) => {
    const range = document.createRange(); range.selectNodeContents(el);
    const r = range.getBoundingClientRect(), s = layer.getBoundingClientRect(), i = document.createElement('i');
    i.className = cls;
    i.style.cssText = `left:${r.left - s.left - 6}px;top:${r.top - s.top - 3}px;width:${r.width + 12}px;height:${r.height + 6}px`;
    layer.append(i);
  };
  const draw = () => {
    layer.textContent = '';
    found.forEach((m, n) => {
      box(m.q, 'q');
      m.opts.forEach((o, j) => box(o, j === QS[n][2] ? 'a' : ''));
    });
  };
  const show = (m) => {
    mode = m; found = []; page.innerHTML = PAGES[m]; draw(); out.textContent = '';
    root.querySelectorAll('[data-m]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === m));
  };
  root.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => show(b.dataset.m)));
  root.querySelector('.ml-go').addEventListener('click', () => {
    found = extract(); draw();
    out.textContent = `Found ${found.length} questions. Green is the suggestion. Nothing was ticked.`;
  });
  new ResizeObserver(draw).observe(page);
  show('moodle');
}
