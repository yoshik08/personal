export default (k) => [
  k.text('Fifteen seconds against me', [
    'You type, and a ghost with my name on it runs through the same words at the speed of my best run on the board. The line at the top says who is ahead.',
    'Start typing and it starts. It only asks for a name afterwards, if you want to be on the board.',
  ]),
  k.embed({ src: '/type', name: 'cover', alt: 'Words as wide as the window, being typed, with a second caret marked yoshik running ahead', label: 'Race me here', caption: 'The whole thing, in this frame. It is also at <a href="/type">yoshik.xyz/type</a>.' }),
  k.text('Every line is full', [
    'Each line of words is stretched to exactly the width of the window by the font itself. The letter you are on is wide and the others make room, so the line never changes its length while you type.',
    'Nothing on the page is measured for that. A small table knows how wide every letter is at eleven stops of the font, and the rest is arithmetic, done again for every picture.',
  ]),
  k.code({ file: 'type/script.js', href: 'https://github.com/yoshik08/personal/blob/main/type/script.js', lang: 'js', note: ['<b>pull</b> is how much each letter wants to be wider. The search finds the one width for all the others that makes the line fit again.'], src: `
const total = (base) => {
  let s = 0;
  for (let i = 0; i < n - 1; i++)
    s += metrics(l.text[i], clamp(base + l.pull[i] * span))[0];
  return s;
};
let lo = MIN - span, hi = MAX;
for (let k = 0; k < 14; k++) {
  const m = (lo + hi) / 2;
  if (total(m) > ratio) hi = m; else lo = m;
}` }),
  k.code({ file: 'api/type-leaderboard.js', href: 'https://github.com/yoshik08/personal/blob/main/api/type-leaderboard.js', lang: 'js', note: ['A personal best is saved in <b>one write</b>. Reading first and writing after let two runs handed in at once replace a best with the slower one.'], src: `
const r = await c.updateOne(
  { name, wpm: { $lt: wpm } },
  { $set: { name, wpm, acc, ts: Date.now() } },
  { upsert: true }
);` }),
];
