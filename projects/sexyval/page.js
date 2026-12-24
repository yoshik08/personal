// SexyVal's round model, as in shared/rounds.ts: the starting weights, winProb and the way one round's swing is shared out.
// Attackers are A1 to A5, defenders D1 to D5. A tap is a death; the shooter is the other side's armed player.
const PRIOR = { c0: -0.12, a: 0.45, b: 1.9, c: 1.0, e: 1.3 };
const sigmoid = (x) => 1 / (1 + Math.exp(-x));

/** P(attackers win) in a state. Decided states are exact: nobody left on a side ends the round. */
function winProb(s, m = PRIOR) {
  if (s.def === 0) return 1;
  if (s.att === 0) return s.planted ? sigmoid(m.c0 + m.c - 1.6 + 0.35 * (1 - s.def)) : 0;
  const f = [1, s.att - s.def, Math.log((s.att + 0.5) / (s.def + 0.5)), s.planted ? 1 : 0, s.econ];
  const w = [m.c0, m.a, m.b, m.c, m.e];
  return sigmoid(f.reduce((acc, x, i) => acc + x * w[i], 0));
}

const BUYS = { even: 0, attEco: Math.log(1000 / 3900), defEco: Math.log(3900 / 1000) };
const TRADE_S = 5, STEP_S = 3;
const IDS = ['A1', 'A2', 'A3', 'A4', 'A5', 'D1', 'D2', 'D3', 'D4', 'D5'];
const att = (p) => p[0] === 'A';

const root = document.querySelector('.sv');
const el = (q) => root.querySelector(q);
const still = matchMedia('(prefers-reduced-motion: reduce)');
let buy = 'even', log = [], armed = { A: 'A1', D: 'D1' }, playing = 0;

/** The whole round is worked out again from the list of things that happened. */
function replay() {
  const alive = new Set(IDS), swing = Object.fromEntries(IDS.map((p) => [p, 0])), deaths = [], events = [];
  const econ = BUYS[buy];
  let planted = false, over = null, t = 0;
  const state = () => ({ att: [...alive].filter(att).length, def: [...alive].filter((p) => !att(p)).length, planted, econ });
  let wp = winProb(state());
  const start = wp;
  const forTeam = (p, d) => (att(p) ? d : -d);
  for (const ev of log) {
    if (over !== null) break;
    t += STEP_S;
    if (ev.kind === 'kill') {
      if (!alive.has(ev.victim)) continue;
      const before = wp;
      alive.delete(ev.victim);
      wp = winProb(state());
      const d = wp - before;
      swing[ev.killer] += forTeam(ev.killer, d);
      swing[ev.victim] += forTeam(ev.victim, d);
      // a trade: the one who just died had killed a teammate of the shooter, moments ago
      const traded = deaths.find((x) => x.killer === ev.victim && att(x.victim) === att(ev.killer) && t - x.t <= TRADE_S && !x.traded);
      if (traded) traded.traded = true;
      deaths.push({ t, killer: ev.killer, victim: ev.victim, d });
      events.push({ wp, text: `${ev.killer} kills ${ev.victim}${traded ? `, trading ${traded.victim}` : ''}`, d });
      const s = state();
      if (s.def === 0 || (s.att === 0 && !planted)) over = s.def === 0 ? 1 : 0;
    } else if (ev.kind === 'plant') {
      const before = wp;
      planted = true;
      wp = winProb(state());
      swing[ev.by] += wp - before;
      events.push({ wp, text: `${ev.by} plants the spike`, d: wp - before });
    } else if (ev.kind === 'defuse') {
      swing[ev.by] += wp;
      events.push({ wp: 0, text: `${ev.by} defuses`, d: -wp });
      wp = 0;
      over = 0;
    } else over = ev.won;
  }
  if (over !== null) {
    // Whatever is left (time ran out, the spike went off, a failed retake) goes to the survivors.
    const rest = over - wp;
    if (Math.abs(rest) > 1e-6) {
      for (const side of [true, false]) {
        const a = [...alive].filter((p) => att(p) === side);
        for (const p of a) swing[p] += (side ? rest : -rest) / a.length;
      }
      wp = over;
      events.push({ wp, text: over ? 'Attackers take the round' : 'Defenders take the round', d: rest });
    }
    for (const x of deaths) if (x.traded) swing[x.victim] += Math.abs(x.d) / 2;
  }
  return { alive, swing, events, wp, start, over, planted };
}

const pc = (v) => Math.round(v * 100);
const signed = (v) => (pc(v) > 0 ? '+' : '') + pc(v);

function chart(r) {
  const pts = [r.start, ...r.events.map((e) => e.wp)];
  const n = Math.max(9, pts.length), X = (i) => (i / (n - 1)) * 600, Y = (v) => 188 - v * 176;
  let d = `M0 ${Y(pts[0])}`;
  for (let i = 1; i < pts.length; i++) d += `H${X(i)}V${Y(pts[i])}`;
  el('.sv-line').setAttribute('d', d);
  el('.sv-fill').setAttribute('d', `${d}V200H0Z`);
  el('.sv-dot').style.left = `${(X(pts.length - 1) / 600) * 100}%`;
  el('.sv-dot').style.top = `${(Y(pts[pts.length - 1]) / 200) * 100}%`;
}

function draw() {
  const r = replay();
  el('.sv-att b').textContent = pc(r.wp);
  el('.sv-def b').textContent = 100 - pc(r.wp);
  chart(r);
  for (const b of root.querySelectorAll('.sv-p')) {
    const p = b.dataset.p, dead = !r.alive.has(p), arm = armed[p[0]] === p && !dead;
    b.classList.toggle('dead', dead);
    b.classList.toggle('arm', arm);
    b.disabled = r.over !== null || dead;
    b.setAttribute('aria-label', `${p}, ${dead ? 'dead' : 'alive'}. Tap to take them out.`);
    const v = r.swing[p];
    b.querySelector('output').textContent = signed(v);
    b.querySelector('u').style.cssText = `width:${Math.min(50, Math.abs(v) * 70)}%;${v < 0 ? 'right:50%' : 'left:50%'}`;
    b.classList.toggle('neg', v < 0);
  }
  const last = r.events[r.events.length - 1];
  el('.sv-say').textContent = last ? `${last.text}. ${signed(last.d)} for the attackers.` : 'Five against five. Tap anyone to take them out.';
  el('[data-do="plant"]').disabled = r.planted || r.over !== null || ![...r.alive].some(att);
  el('[data-do="defuse"]').disabled = !r.planted || r.over !== null || ![...r.alive].some((p) => !att(p));
  el('[data-do="time"]').disabled = r.over !== null;
  el('[data-do="undo"]').disabled = !log.length;
}

const living = (side) => IDS.filter((p) => p[0] === side && replay().alive.has(p));
function shoot(victim) {
  const other = victim[0] === 'A' ? 'D' : 'A', a = living(other);
  if (!a.length) return;
  const killer = a.includes(armed[other]) ? armed[other] : a[0];
  log.push({ kind: 'kill', killer, victim });
  // the next shot comes from somebody else, unless the reader picks one
  armed[other] = a[(a.indexOf(killer) + 1) % a.length];
}

// A lost round that one player takes back: two attackers against one defender, and then it turns.
const SCRIPT = [
  ['kill', 'A1', 'D1'], ['kill', 'D2', 'A2'], ['kill', 'A1', 'D2'], ['kill', 'D3', 'A3'], ['kill', 'A4', 'D3'], ['kill', 'A1', 'D4'],
  ['plant', 'A1'], ['kill', 'D5', 'A4'], ['kill', 'D5', 'A5'], ['kill', 'D5', 'A1'], ['defuse', 'D5'],
];
const stop = () => { clearInterval(playing); playing = 0; el('[data-do="play"]').textContent = 'Play a comeback'; };
function play() {
  if (playing) return stop();
  log = []; buy = 'even'; mark(); draw();
  let i = 0;
  const next = () => {
    const [kind, a, b] = SCRIPT[i++];
    log.push(kind === 'kill' ? { kind, killer: a, victim: b } : { kind, by: a });
    draw();
    if (i >= SCRIPT.length) stop();
  };
  if (still.matches) { while (i < SCRIPT.length) next(); return; }
  el('[data-do="play"]').textContent = 'Stop';
  playing = setInterval(next, 900);
}

const mark = () => root.querySelectorAll('[data-buy]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.buy === buy));
root.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const what = b.dataset.do;
  if (what === 'play') return play();
  stop();
  if (b.dataset.p) shoot(b.dataset.p);
  else if (b.dataset.buy) { buy = b.dataset.buy; log = []; }
  else if (what === 'plant') log.push({ kind: 'plant', by: living('A')[0] });
  else if (what === 'defuse') log.push({ kind: 'defuse', by: living('D')[0] });
  else if (what === 'time') { const r = replay(); log.push({ kind: 'end', won: r.planted ? 1 : 0 }); }
  else if (what === 'undo') log.pop();
  else if (what === 'reset') { log = []; armed = { A: 'A1', D: 'D1' }; }
  mark();
  draw();
});
mark();
draw();
