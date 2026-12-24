// Below: utils/text.ts, redact.ts, extract.ts and match.ts of MCQ Lens with the types stripped, plus notes on which rule fired.
// Made by a script; the demo itself is at the end.
let trace = { threw: new Set() };
const note = (from, t) => ((trace.from = from), t);
const LETTERS = 'ABCDEFGHIJKLMNOP';

function collapse(s) {
  return s.replace(/\s+/g, ' ').trim();
}

function stripOptionMarker(s) {
  return collapse(s)
    .replace(/^\(?([A-Pa-p]|[1-9])\)\s*/, '')
    .replace(/^([A-Pa-p]|[1-9])[.:]\s+/, '')
    .trim();
}

function hash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

function mcqKey(question, options) {
  return hash(collapse(question).toLowerCase() + '\u0001' + options.map((o) => collapse(o).toLowerCase()).join('\u0002'));
}

function buildPrompt(question, options, multi) {
  const lines = [
    multi
      ? 'Answer only with the correct option. More than one option may be correct; list every correct letter.'
      : 'Answer only with the correct option.',
    '',
    `Question: ${question}`,
    ...options.map((o, i) => `${LETTERS[i]}) ${o}`),
  ];
  return lines.join('\n');
}


const RULES = [

  [/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, () => '[token]'],
  [/\b[A-Za-z0-9_-]{32,}\b/g, () => '[token]'],

  [/\bhttps?:\/\/\S+/gi, () => '[link]'],

  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, () => '[email]'],

  [/\b(?:\d[ -]?){12,18}\d\b/g, () => '[number]'],

  [/\+?\d[\d ()-]{8,}\d/g, (m) => (m.replace(/\D/g, '').length >= 10 ? '[phone]' : m)],
];

function redact(text) {
  let out = text;
  for (const [re, fn] of RULES) out = out.replace(re, fn);
  return out;
}


const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'BUTTON']);
const CHOICE = 'input[type=radio], input[type=checkbox]';
const SENSITIVE_INPUTS = 'input[type=password], input[type=email], input[type=tel], input[autocomplete*="cc-"], input[autocomplete*="password"]';
const OPTION_MARKER = /^\s*(?:\(?[A-Ha-h]\)|[A-Ha-h][.:]|\(?[1-8]\))\s+\S/;
const BLOCK = /^(DIV|P|LI|BR|H[1-6]|TR|TD|TH|SECTION|LABEL|LEGEND|FIELDSET|UL|OL|TABLE|FORM|ARTICLE|HEADER|FOOTER)$/;

const CHROME = 'nav, header, footer, [role=navigation], [role=banner], [role=contentinfo]';
const MIN_QUESTION = 8;
const MAX_QUESTION = 700;
const MAX_OPTION = 240;

const GENERIC = [
  /\b(select|choose|pick|mark|check)\s+(one or more|all that apply|at least one( answer)?|one|an answer|the (correct|best|right) (answer|option|one))\s*[:.]?/gi,
  /\bgroup of answer choices\b/gi,
  /\banswer choices\b/gi,
  /\bquestion text\b/gi,
  /\brequired question\b/gi,
  /^\s*(options|answers?|choices)\s*:?\s*$/gi,
];

function cleanQuestion(t) {
  let s = t;
  for (const re of GENERIC) s = s.replace(re, (x) => { if (trace) trace.threw.add(x.trim()); return ' '; });
  return collapse(s).replace(/\s*\*+$/, '').trim();
}

function defaultVisible(el) {
  const anyEl = el;
  if (typeof anyEl.checkVisibility === 'function') {
    if (!anyEl.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  }
  return true; // environments without layout (unit tests)
}

function textOf(root, exclude = [], visible = defaultVisible) {
  const ex = exclude instanceof Set ? exclude : new Set(exclude);
  const parts = [];
  const walk = (node) => {
    if (node.nodeType === 3) {
      parts.push(node.nodeValue ?? '');
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node;
    const tag = el.tagName.toUpperCase();
    if (el !== root && SKIP_TAGS.has(tag)) return;
    if (el.getAttribute('aria-hidden') === 'true' || (el).hidden) return;
    if ((el).isContentEditable && el !== root) return;
    if (ex.has(el)) return;
    if (el !== root && !visible(el)) return;
    if (tag === 'IMG') {
      parts.push(' ' + (el.getAttribute('alt') ?? '') + ' ');
      return;
    }
    const block = BLOCK.test(tag);
    if (block) parts.push(' ');
    el.childNodes.forEach(walk);
    if (block) parts.push(' ');
  };
  walk(root);
  return collapse(parts.join(''));
}

function anchorEl(a) {
  return a instanceof Element ? a : ((a.startContainer.nodeType === 1 ? a.startContainer : a.startContainer.parentElement));
}

function commonAncestor(els) {
  if (!els.length) return null;
  let anc = els[0].parentElement;
  while (anc && !els.every((e) => anc .contains(e))) anc = anc.parentElement;
  return anc;
}

function rootOf(n) {
  const r = n.getRootNode();
  return r instanceof ShadowRoot ? r : (n.ownerDocument ?? (r));
}

function anchorForInput(input, visible) {
  const root = rootOf(input);
  if (input.id) {
    const lab = root.querySelector(`label[for="${CSS.escape(input.id)}"]`);
    if (lab) return lab;
  }
  const wrapping = input.closest('label');
  if (wrapping) return wrapping;
  const labelled = input.getAttribute('aria-labelledby');
  if (labelled) {
    const el = (root).getElementById?.(labelled.split(/\s+/)[0]) ?? root.querySelector(`#${CSS.escape(labelled.split(/\s+/)[0])}`);
    if (el) return el;
  }

  let el = input.parentElement;
  for (let up = 0; el && up < 3; up++, el = el.parentElement) {
    if (el.querySelectorAll(CHOICE).length !== 1) break;
    if (textOf(el, [], visible)) return el;
  }

  const doc = input.ownerDocument;
  const range = doc.createRange();
  range.setStartAfter(input);
  let end = input;
  for (let n = input.nextSibling; n; n = n.nextSibling) {
    if (n.nodeType === 1) {
      const t = (n).tagName.toUpperCase();
      if (t === 'BR' || t === 'INPUT' || BLOCK.test(t)) break;
    }
    end = n;
  }
  if (end === input) return input;
  range.setEndAfter(end);
  return range;
}

function anchorText(a, visible) {
  if (a instanceof Range) return stripOptionMarker(collapse(a.toString())).slice(0, MAX_OPTION);
  if (a instanceof HTMLInputElement) return collapse(a.getAttribute('aria-label') ?? '');
  return stripOptionMarker(textOf(a, [], visible)).slice(0, MAX_OPTION);
}

function precedingText(el, visible) {
  let cur = el;
  for (let up = 0; cur && up < 4; up++, cur = cur.parentElement) {
    let prev = cur.previousElementSibling;
    for (let hops = 0; prev && hops < 4; hops++, prev = prev.previousElementSibling) {
      if (prev.matches(CHROME) || prev.closest(CHROME)) return '';
      if (prev.matches(CHOICE) || prev.tagName === 'BR') continue;
      if (prev.querySelector(CHOICE)) return '';
      const t = cleanQuestion(textOf(prev, [], visible));
      if (t.length >= MIN_QUESTION) return t;
    }
  }
  return '';
}

function questionFor(anchors, inputs, groupEl, visible) {
  const els = anchors.map(anchorEl);
  const root = rootOf(els[0]);
  const labelledBy = groupEl?.getAttribute('aria-labelledby');
  if (labelledBy) {
    const t = cleanQuestion(
      labelledBy
        .split(/\s+/)
        .map((id) => root.querySelector(`#${CSS.escape(id)}`))
        .filter((e) => !!e)
        .map((e) => textOf(e, [], visible))
        .join(' '),
    );
    if (t.length >= MIN_QUESTION) return note('the element named by aria-labelledby', t);
  }
  const ariaLabel = cleanQuestion(groupEl?.getAttribute('aria-label') ?? '');
  if (ariaLabel.length >= MIN_QUESTION) return note('the group’s aria-label', ariaLabel);

  const fieldset = els[0].closest('fieldset');
  if (fieldset && els.every((o) => fieldset.contains(o))) {
    const legend = fieldset.querySelector(':scope > legend');
    if (legend) {
      const t = cleanQuestion(textOf(legend, [], visible));
      if (t.length >= MIN_QUESTION) return note('the fieldset’s legend', t);
    }
  }

  const mine = new Set ([...els, ...inputs]);
  const exclude = new Set (els);
  let container = commonAncestor([...els, ...inputs]);
  for (let depth = 0; container && depth < 4; depth++) {
    if (container.matches(CHROME) || container === root.ownerDocument?.body || container.tagName === 'BODY') break;

    const foreign = [...container.querySelectorAll(CHOICE + ', [role=radio], [role=checkbox]')].some((c) => !mine.has(c) && ![...mine].some((m) => m.contains(c)));
    if (foreign) break;
    const own = cleanQuestion(textOf(container, exclude, visible));
    if (own.length >= MIN_QUESTION) return note('text around the options', own);
    const before = precedingText(container, visible);
    if (before) return note('the block above the options', before);
    container = container.parentElement;
  }

  return note('the block just before the first option', precedingText(inputs[0] ?? els[0], visible));
}

function finish(question, options, optionEls, multi, source) {
  const why = { source, from: trace.from, threw: [...trace.threw] };
  trace = { threw: new Set() };
  const q = redact(cleanQuestion(question)).slice(0, MAX_QUESTION);
  const opts = options.map((o) => redact(o));
  if (q.length < MIN_QUESTION || opts.length < 2 || opts.some((o) => !o)) return null;
  if (new Set(opts.map((o) => o.toLowerCase())).size < opts.length) return null;
  return { key: mcqKey(q, opts), question: q, options: opts, optionEls, multi, trace: why };
}

function groupContainer(input) {
  let el = input.parentElement;
  for (let up = 0; el && up < 5; up++, el = el.parentElement) {
    if (el.querySelectorAll(`input[type=${input.type}]`).length >= 2) return el;
    if (el.matches('form, fieldset, [role=group], [role=radiogroup]')) return el;
  }
  return null;
}

function fromInputs(root, claimed, visible) {
  const out = [];
  const inputs = [...root.querySelectorAll (CHOICE)].filter((i) => !i.closest('[data-mcq-lens-ignore]') && !claimed.has(i));
  const groups = new Map ();
  const containerIds = new Map ();
  for (const input of inputs) {
    let key;
    const sameName = input.name ? inputs.filter((i) => i.name === input.name && i.form === input.form && i.type === input.type).length : 0;
    if (input.type === 'radio' && input.name) key = `r|${input.name}|${input.form ? 'f' + [...input.ownerDocument.forms].indexOf(input.form) : rootOf(input) === input.ownerDocument ? 'd' : 's'}`;
    else if (sameName >= 2) key = `c|${input.name}`;
    else {
      const c = groupContainer(input);
      if (!containerIds.has(c)) containerIds.set(c, containerIds.size);
      key = `x|${input.type}|${containerIds.get(c)}`;
    }
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key) .push(input);
  }
  for (const run of groups.values()) {
    if (run.length < 2 || run.length > 12) continue;
    if (run[0].form?.querySelector(SENSITIVE_INPUTS)) continue;
    if (run[0].closest(CHROME) || run[0].closest('aside')) continue;
    const anchors = run.map((i) => anchorForInput(i, visible));
    if (!run.some(visible) && !anchors.some((a) => a instanceof Element && visible(a))) continue;
    const groupEl = run[0].closest('[role=radiogroup], [role=group], fieldset');
    const mcq = finish(
      questionFor(anchors, run, groupEl, visible),
      anchors.map((a) => anchorText(a, visible)),
      anchors,
      run[0].type === 'checkbox',
      `${run.length} ${run[0].type === 'checkbox' ? 'checkboxes' : 'radio buttons'} in one group`,
    );
    if (mcq) {
      run.forEach((e) => claimed.add(e));
      anchors.forEach((a) => a instanceof Element && claimed.add(a));
      out.push(mcq);
    }
  }
  return out;
}

function fromAria(root, claimed, visible) {
  const out = [];
  for (const group of root.querySelectorAll('[role=radiogroup], [role=listbox], [role=group]')) {
    const items = [...group.querySelectorAll('[role=radio], [role=option], [role=checkbox], [role=menuitemradio]')].filter((e) => !(e instanceof HTMLInputElement));
    if (items.length < 2 || items.length > 12 || items.some((e) => claimed.has(e))) continue;
    if (group.closest(CHROME)) continue;

    const anchors = items.map((e) => {
      const lab = e.closest('label');
      return lab && group.contains(lab) ? lab : e;
    });
    if (!anchors.some(visible)) continue;
    const mcq = finish(
      questionFor(anchors, items, group, visible),
      items.map((e, i) => collapse(e.getAttribute('aria-label') ?? '') || anchorText(anchors[i], visible)),
      anchors,
      group.getAttribute('aria-multiselectable') === 'true' || items[0].getAttribute('role') === 'checkbox',
      `${items.length} elements with a radio role`,
    );
    if (mcq) {
      [...items, ...anchors].forEach((e) => claimed.add(e));
      out.push(mcq);
    }
  }
  return out;
}

const PLACEHOLDER = /^\s*(?:-{2,}.*|(?:-+\s*)?(?:choose|select|pick|please)\b(?:\s+(?:one|an?|the|your)\b.*)?\s*(?:\.{2,}|…|:)?\s*-*\s*)$/i;
const isPlaceholder = (o) =>
  o.value === '' || o.disabled || (o.index === 0 && PLACEHOLDER.test(o.text));

function fromSelects(root, claimed, visible) {
  const out = [];
  for (const sel of root.querySelectorAll('select')) {
    if (claimed.has(sel) || !visible(sel) || sel.closest(CHROME) || sel.form?.querySelector(SENSITIVE_INPUTS)) continue;

    const texts = [...sel.options]
      .filter((o) => !isPlaceholder(o))
      .map((o) => collapse(o.text))
      .filter(Boolean);
    if (texts.length < 2 || texts.length > 12) continue;
    const r = rootOf(sel);
    let question = '';
    if (sel.id) {
      const lab = r.querySelector(`label[for="${CSS.escape(sel.id)}"]`);
      if (lab) question = cleanQuestion(textOf(lab, [], visible));
    }
    if (!question) question = cleanQuestion(sel.getAttribute('aria-label') ?? '');
    if (!question) {
      const lab = sel.closest('label');
      if (lab) question = cleanQuestion(textOf(lab, [], visible));
    }
    if (question.length < MIN_QUESTION) question = questionFor([sel], [sel], sel.closest('[role=group], fieldset'), visible);
    const mcq = finish(question, texts, texts.map(() => sel), sel.multiple, 'a select box');
    if (mcq) {
      claimed.add(sel);
      out.push(mcq);
    }
  }
  return out;
}

function fromTextLists(root, claimed, visible) {
  const out = [];
  const seenParents = new Set ();
  const candidates = root.querySelectorAll('li, p, div, span, label, button, a, [role=button], [role=option], td');
  for (const el of candidates) {
    const parent = el.parentElement;
    if (!parent || seenParents.has(parent)) continue;
    seenParents.add(parent);

    if (parent.childElementCount > 30 || parent.closest(CHROME)) continue;
    const kids = [...parent.children].filter((k) => !SKIP_TAGS.has(k.tagName.toUpperCase()) || k.tagName === 'BUTTON');

    const texts = kids.map((k) => ((k.textContent?.length ?? 0) > 1000 ? '' : textOf(k, [], visible)));
    const marked = kids.filter((_, i) => OPTION_MARKER.test(texts[i]) && texts[i].length <= MAX_OPTION + 6);

    let optionEls = [];
    if (marked.length >= 2 && marked.length <= 10) {
      optionEls = marked;
    } else {

      const isList = /^(UL|OL)$/.test(parent.tagName) || kids.every((k) => k.tagName === 'BUTTON' || k.getAttribute('role') === 'button' || k.getAttribute('role') === 'option');
      if (!isList || kids.length < 2 || kids.length > 8) continue;
      if (texts.some((t) => !t || t.length > 120)) continue;
      const prevText = precedingText(parent, visible);
      if (!/[?:]\s*$/.test(prevText)) continue;
      optionEls = kids;
    }
    if (optionEls.some((e) => claimed.has(e) || e.querySelector('input'))) continue;
    if (!optionEls.some(visible)) continue;

    let question = cleanQuestion(textOf(parent, optionEls, visible));
    if (question.length < MIN_QUESTION) question = note('the block above the options', precedingText(parent, visible));
    else note('text above the lettered lines', question);
    const mcq = finish(question, optionEls.map((e) => anchorText(e, visible)), optionEls, false, `${optionEls.length} lines marked A), B), C)`);
    if (mcq) {
      optionEls.forEach((e) => claimed.add(e));
      out.push(mcq);
    }
  }
  return out;
}

function allRoots(root) {
  const roots = [root];
  const doc = root instanceof Document ? root : root.ownerDocument;
  const visit = (start) => {
    const walker = doc.createTreeWalker(start, NodeFilter.SHOW_ELEMENT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.shadowRoot) {
        roots.push(n.shadowRoot);
        visit(n.shadowRoot);
      }
    }
  };
  visit(root);
  return roots;
}

function anchorRect(a) {
  try {
    return typeof a.getBoundingClientRect === 'function' ? a.getBoundingClientRect() : null;
  } catch {
    return null;
  }
}

function distanceFromViewport(mcq) {
  const r = anchorRect(mcq.optionEls[0]);
  if (!r) return 0;
  const vh = anchorEl(mcq.optionEls[0]).ownerDocument.defaultView?.innerHeight ?? 800;
  if (r.bottom >= 0 && r.top <= vh) return 0;
  return r.top < 0 ? -r.bottom : r.top - vh;
}

function extractMcqs(root, opts = {}) {
  const visible = opts.isVisible ?? defaultVisible;
  const claimed = new Set ();
  const all = [];
  for (const r of allRoots(root)) {
    all.push(...fromInputs(r, claimed, visible), ...fromAria(r, claimed, visible), ...fromSelects(r, claimed, visible), ...fromTextLists(r, claimed, visible));
  }

  const unique = [...new Map(all.map((m) => [m.key, m])).values()];
  unique.sort((a, b) => distanceFromViewport(a) - distanceFromViewport(b));
  return unique.slice(0, opts.maxQuestions ?? 12);
}


function norm(s) {
  return collapse(
    s
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[“”"'‘’`*_]/g, '')
      .replace(/[^\p{L}\p{N}%.+\-−=/<>^ ]+/gu, ' '),
  );
}

function lines(response) {
  return response
    .replace(/\*\*?|__/g, '') // markdown bold/italics
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
}

function lettersInLine(line, push) {
  const trimmed = line.replace(/^\W*(the\s+)?(correct\s+)?(answers?|options?|choices?)\s*(is|are)?\s*[:\-]?\s*/i, '');
  const before = new Set ();
  const add = (ch) => (before.add(ch), push(ch));

  let m = /^\(?([A-P])\)?[.!]?$/.exec(trimmed);
  if (m) return add(m[1]), true;

  m = /^(?:\(([A-Pa-p])\)|([A-P])\s*[.:\-–]\s|([A-Pa-p])\s*\))/.exec(trimmed);
  if (m) {
    add(m[1] ?? m[2] ?? m[3]);

    for (const more of trimmed.slice(m[0].length).matchAll(/(?:^|[,;&]|\band\b)\s*\(?([A-P])\s*[).:]/g)) add(more[1]);
    return true;
  }

  m = /^([A-P])((?:\s*(?:,|&|and)\s*\(?[A-P]\)?)+)\.?$/.exec(trimmed);
  if (m) {
    add(m[1]);
    for (const more of m[2].matchAll(/([A-P])/g)) add(more[1]);
    return true;
  }

  m = /\b[Oo]ptions\s+\(?([A-P])\)?((?:\s*(?:,|&|and)\s*\(?[A-P]\)?(?![a-z]))+)/.exec(line);
  if (m) {
    add(m[1]);
    for (const more of m[2].matchAll(/([A-P])/g)) add(more[1]);
    return true;
  }

  for (const mm of line.matchAll(/\b(?:option|answer|choice)\s*(?:is\s*)?[:\-]?\s*\(?([A-P])\)?(?![a-z])/gi)) add(mm[1]);
  return before.size > 0;
}

function findLetters(all, count, multi) {
  const valid = LETTERS.slice(0, count);
  const found = [];
  const push = (ch) => {
    const i = valid.indexOf(ch.toUpperCase());
    if (i >= 0 && !found.includes(i)) found.push(i);
  };
  if (!all.length) return found;
  lettersInLine(all[0], push);

  if (multi && found.length) {
    for (const line of all.slice(1, 8)) {
      if (!/^\(?[A-P]\s*[).:]/.test(line)) break;
      lettersInLine(line, push);
    }
  }
  return found;
}

function findByText(text, options) {
  const t = ' ' + norm(text) + ' ';
  let best = -1;
  let bestPos = Infinity;
  let bestLen = 0;
  options.forEach((opt, i) => {
    const o = norm(opt);
    if (!o) return;

    const re = new RegExp(`(?:^|[^\\p{L}\\p{N}])${o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^\\p{L}\\p{N}])`, 'u');
    const m = re.exec(t);
    if (!m) return;
    const pos = m.index;

    if (pos < bestPos || (pos === bestPos && o.length > bestLen)) {
      best = i;
      bestPos = pos;
      bestLen = o.length;
    }
  });
  return best >= 0 ? [best] : [];
}

function matchAnswer(response, options, multi = false) {
  const all = lines(response);
  const head = all[0] ?? '';
  if (!head) return { indices: [], via: 'none' };

  const letters = findLetters(all, options.length, multi);
  if (letters.length) return { indices: multi ? letters : letters.slice(0, 1), via: 'letter' };

  const byHead = findByText(head, options);
  if (byHead.length) return { indices: byHead, via: 'text' };

  const byBody = findByText(all.join('\n').slice(0, 600), options);
  if (byBody.length) return { indices: byBody, via: 'text' };

  return { indices: [], via: 'none' };
}

// ---- the demo around it. The replies are written in; nothing is searched.
const root = document.querySelector('.ml');
if (root) {
  const page = root.querySelector('.ml-p'), layer = root.querySelector('.ml-o'), why = root.querySelector('.ml-w'), count = root.querySelector('.ml-n');
  const Q = {
    cell: { q: 'Which part of a cell makes most of its ATP?', o: ['Ribosome', 'Mitochondrion', 'Golgi body'], reply: 'B) Mitochondrion' },
    gas: { q: 'Which of these are noble gases?', o: ['Neon', 'Oxygen', 'Argon'], reply: 'A, C', multi: true },
    mars: { q: 'Which planet is called the Red Planet?', o: ['Venus', 'Mars', 'Jupiter'], reply: 'Mars is the Red Planet.' },
  };
  const input = (m, n, i) => `<input type="${m.multi ? 'checkbox' : 'radio'}" name="ml-${n}" id="ml-${n}-${i}">`;
  const PAGES = {
    moodle: [Q.cell, Q.gas].map((m, n) => `<div class="que"><small class="num">Question ${n + 1}</small><div class="qtext">${m.q}</div><fieldset><legend>${m.multi ? 'Select one or more:' : 'Select one:'}</legend><div class="answer">${m.o.map((t, i) => `<div class="opt">${input(m, n, i)}<div id="ml-l${n}-${i}"><span aria-hidden="true">${'abc'[i]}. </span>${t}</div></div>`).join('')}</div></fieldset></div>`).join(''),
    canvas: [Q.cell, Q.mars].map((m, n) => `<div class="que"><p class="qtext">${m.q}</p><fieldset><legend>Group of answer choices</legend>${m.o.map((t, i) => `<label class="opt">${input(m, n, i)} <span>${t}</span></label>`).join('')}</fieldset></div>`).join(''),
    buttons: [Q.mars, Q.cell].map((m, n) => `<div class="que"><p class="qtext" id="ml-h${n}">${m.q}</p><div role="radiogroup" aria-labelledby="ml-h${n}">${m.o.map((t) => `<button type="button" role="radio" aria-checked="false" class="opt">${t}</button>`).join('')}</div></div>`).join(''),
    plain: [Q.mars, Q.cell].map((m, n) => `<div class="que"><p class="qtext">${n + 1}. ${m.q}</p>${m.o.map((t, i) => `<p class="opt">${'ABC'[i]}) ${t}</p>`).join('')}</div>`).join(''),
  };
  let found = [], picked = 0, ran = false;
  const known = (m) => Object.values(Q).find((x) => m.question.includes(x.q));
  const rect = (a, b) => { const s = layer.getBoundingClientRect(), r = a.getBoundingClientRect(), i = document.createElement('i'); i.style.cssText = `left:${r.left - s.left - 4}px;top:${r.top - s.top - 3}px;width:${r.width + 8}px;height:${r.height + 6}px`; i.className = b; layer.append(i); return i; };
  const draw = () => {
    layer.textContent = '';
    found.forEach((m, n) => {
      const on = n === picked ? ' on' : '';
      if (m.questionEl) rect(m.questionEl, 'q' + on);
      m.optionEls.forEach((o, j) => rect(o, (m.answer.indices.includes(j) ? 'a' : 'o') + on));
    });
  };
  const explain = () => {
    const m = found[picked];
    if (!m) { why.innerHTML = '<p class="ml-hint">Press “Read the page”. The boxes and the reasons come from the extension’s own code.</p>'; return; }
    const row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
    why.innerHTML = `<h3>Question ${picked + 1} of ${found.length}</h3><dl>` +
      row('Options found by', m.trace.source) +
      row('Question taken from', m.trace.from) +
      (m.trace.threw.length ? row('Thrown out', m.trace.threw.map((t) => `<s>${esc(t)}</s>`).join(' ')) : '') +
      row('Sent', `<pre>${esc(buildPrompt(m.question, m.options, m.multi))}</pre>`) +
      row('Written-in reply', `<code>${esc(m.reply)}</code>`) +
      row('Matched', `${m.answer.indices.map((i) => `<b>${LETTERS[i]}) ${esc(m.options[i])}</b>`).join(' ')} by ${m.answer.via === 'letter' ? 'the letter' : 'the words of the option'}. Nothing was ticked.`) + '</dl>';
  };
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const read = () => {
    found = extractMcqs(page).map((m) => { const k = known(m); return { ...m, reply: k?.reply ?? '', answer: matchAnswer(k?.reply ?? '', m.options, m.multi) }; });
    // page order, not distance from the screen, so the numbers stay put
    found.sort((a, b) => (a.optionEls[0].compareDocumentPosition(b.optionEls[0]) & 4 ? -1 : 1));
    for (const m of found) m.questionEl = [...page.querySelectorAll('.qtext')].find((q) => m.question.includes(q.textContent.replace(/^\d+\.\s*/, '')));
    count.textContent = `${found.length} questions found`;
    ran = true; draw(); explain();
  };
  const show = (mode) => {
    page.innerHTML = PAGES[mode]; found = []; picked = 0; count.textContent = '';
    root.querySelectorAll('[data-m]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === mode));
    ran ? read() : (draw(), explain());
  };
  root.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => show(b.dataset.m)));
  root.querySelector('.ml-go').addEventListener('click', read);
  page.addEventListener('click', (e) => {
    const q = e.target.closest('.que');
    if (!q || !found.length) return;
    const n = found.findIndex((m) => q.contains(m.optionEls[0]));
    if (n >= 0 && n !== picked) { picked = n; draw(); explain(); }
  });
  page.addEventListener('change', () => ran && draw());
  new ResizeObserver(draw).observe(page);
  show('moodle');
}
