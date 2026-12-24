// Three invented songs, synthesised here. Covers: play/js/art.js. Queue and shuffle: play/js/player.js.
import { genArt } from '/play/js/art.js';

const root = document.querySelector('.pl');
const $ = (s) => root.querySelector(s);
const songs = [
  { id: 'night-bus', name: 'Night bus', bpm: 92, root: 45, scale: [0, 3, 7, 10, 12, 10, 7, 3], bars: 12, wave: 'triangle' },
  { id: 'spare-key', name: 'Spare key', bpm: 116, root: 50, scale: [0, 7, 4, 11, 12, 7, 9, 4], bars: 14, wave: 'square' },
  { id: 'low-tide', name: 'Low tide', bpm: 74, root: 41, scale: [0, 5, 7, 12, 14, 12, 7, 5], bars: 9, wave: 'sine' },
];
const step = (s) => 30 / s.bpm;                       // one eighth note
const len = (s) => s.bars * 8 * step(s);
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const shuffled = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

let queue = songs.slice(), original = null, index = 0, shuffle = false;
let ac, out, timer, at = 0, t0 = 0, n = 0, playing = false;
const current = () => queue[index];
const pos = () => (playing ? Math.min(ac.currentTime - t0, len(current())) : at);

function note(midi, when, dur, type, vol) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(vol, when + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, when + dur);
  o.connect(g).connect(out); o.start(when); o.stop(when + dur);
}
function schedule() {
  const s = current(), d = step(s);
  while (n * d < len(s) && t0 + n * d < ac.currentTime + 0.2) {
    const when = Math.max(ac.currentTime, t0 + n * d), bar = Math.floor(n / 8), lift = [0, 0, -4, -2][bar % 4];
    if (n % 8 === 0) note(s.root - 12 + lift, when, d * 7, 'sine', 0.22);
    if (n % 4 === 0) note(s.root - 24, when, 0.12, 'sine', 0.4);
    note(s.root + 12 + lift + s.scale[(n + bar) % 8], when, d * 1.6, s.wave, s.wave === 'square' ? 0.035 : 0.11);
    n++;
  }
}
function halt() { clearInterval(timer); if (out) out.disconnect(); out = null; }
function pause() { at = pos(); playing = false; halt(); paint(); }
function play() {
  ac ||= new AudioContext(); ac.resume();
  halt();
  out = ac.createGain(); out.gain.value = 0.7; out.connect(ac.destination);
  t0 = ac.currentTime - at; n = Math.ceil(at / step(current())); playing = true;
  schedule(); timer = setInterval(tick, 40);
  paint();
}
function tick() { schedule(); if (ac.currentTime - t0 >= len(current())) go(index + 1); else time(); }
function go(i, start = playing) {
  halt(); playing = false; at = 0;
  index = (i + queue.length) % queue.length;
  if (start) play(); else paint();
}
function toggleShuffle() {
  shuffle = !shuffle;
  const cur = current();
  if (shuffle) {
    original = queue.slice();
    queue = queue.slice(0, index + 1).concat(shuffled(queue.slice(index + 1)));
  } else {
    queue = original; original = null;
    index = queue.indexOf(cur);
  }
  paint();
}
function time() {
  const t = pos(), d = len(current());
  $('.pl-seek').value = Math.round((t / d) * 1000);
  $('.pl-at').textContent = clock(t);
  $('.pl-len').textContent = clock(d);
}
function paint() {
  const s = current();
  $('.pl-art').src = genArt(s.id);
  $('.pl-name').textContent = s.name;
  $('.pl-sub').textContent = `Invented, ${s.bpm} beats a minute`;
  $('[data-a="play"]').textContent = playing ? 'Pause' : 'Play';
  $('[data-a="shuffle"]').setAttribute('aria-pressed', shuffle);
  $('.pl-q').replaceChildren(...queue.map((q, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button" aria-current="${i === index}"><img alt="" src="${genArt(q.id)}"><span>${q.name}</span></button>`;
    li.firstChild.onclick = () => go(i, true);
    return li;
  }));
  time();
}
root.addEventListener('click', (e) => {
  const a = e.target.closest('[data-a]')?.dataset.a;
  if (a === 'play') playing ? pause() : play();
  else if (a === 'next') go(index + 1);
  else if (a === 'prev') go(pos() > 3 || index === 0 ? index : index - 1);
  else if (a === 'shuffle') toggleShuffle();
});
$('.pl-seek').addEventListener('input', (e) => {
  const was = playing;
  if (was) { playing = false; halt(); }
  at = (e.target.value / 1000) * len(current());
  if (was) play(); else time();
});
paint();
