// The karaoke engine of the lyrics page (karaoke.js, unchanged) on a line of your own. Words are timed the way a slow
// song is: longer words get longer, with a breath at the end of each line.
await import('/assets/work/lyrics/vk.js');
const root = document.querySelector('.ly');
const stage = root.querySelector('.vk');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const vk = window.ykVK.create(stage, { reduced: () => still.matches });
const SONG = ['tell me what you saw tonight', 'every window holds a light', 'we were dancing by the door', 'never cared what time it was', 'one more song and then we go', 'stars are falling on the pier'];
let words = [], end = 0, pos = 0, last = 0, playing = true, seen = false, snap = true;

function set(lines) {
  words = [];
  let t = 500;
  lines.forEach((line, li) => {
    for (const text of line.split(/\s+/).filter(Boolean)) {
      const d = 220 + Math.min(text.length, 10) * 55;
      words.push({ text, start: t, end: t + d * 0.9, lineIdx: li });
      t += d;
    }
    t += 500;
  });
  end = t + 900;
  pos = 520;
  snap = true;
  vk.setWords(words);
}

function frame(now) {
  if (!seen) { last = 0; return; }
  requestAnimationFrame(frame);
  const dt = last ? Math.min(100, now - last) : 16;
  last = now;
  if (playing) { pos += dt; if (pos > end) { pos = 0; snap = true; } }
  vk.update(pos, dt, snap);
  snap = false;
}

const input = root.querySelector('input');
root.querySelector('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const line = input.value.trim();
  set(line ? [line] : SONG);
  play(true);
});
const button = root.querySelector('.ly-play');
const play = (on) => { playing = on; button.textContent = on ? 'Pause' : 'Play'; };
button.addEventListener('click', () => play(!playing));
root.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => {
  vk.setStyle(b.dataset.s);
  snap = true;
  root.querySelectorAll('[data-s]').forEach((o) => o.setAttribute('aria-pressed', o === b));
}));
root.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => {
  vk.setColors({ highlight: b.dataset.c });
  root.querySelectorAll('[data-c]').forEach((o) => o.setAttribute('aria-pressed', o === b));
}));

set(SONG);
new IntersectionObserver(([e]) => {
  const was = seen;
  seen = e.isIntersecting;
  if (seen && !was) requestAnimationFrame(frame);
}).observe(stage);
