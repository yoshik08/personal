export default (k) => [
  k.text('Fifteen seconds', [
    'Type the words in front of you until the clock runs out. Then there is one number for speed, one for accuracy, and a leaderboard that keeps one row per name: your best.',
  ]),
  k.film('hero', 'A typing test being typed: letters light up word by word while the clock counts down', 'A run in progress.'),
  k.demo('Try it', ['The same scoring, in a smaller box. Nothing is sent anywhere. Tap the words and type.'],
    '<div class="ty"><div class="ty-top"><b class="ty-t">15</b><button class="btn ty-r" type="button">Again</button></div><label class="ty-box"><div class="ty-w" aria-hidden="true"></div><input class="ty-in" type="text" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" aria-label="Type the words shown"></label><p class="ty-res" role="status"></p></div>'),
  k.code({ file: 'type/script.js', lang: 'js', note: ['The score is worked out from <b>what is on the screen</b> when you finish, not added up key by key. Counting keys let a letter that was deleted and typed again score twice.'], src: `
function countCorrect() {
  var n = 0;
  for (var i = 0; i <= wordIndex && i < words.length; i++) {
    var t = typedWords[i] || "", w = words[i];
    if (i < wordIndex && t === w) { n += w.length + 1; continue; } /* letters + the space */
    for (var c = 0; c < t.length && c < w.length; c++) if (t[c] === w[c]) n++;
  }
  return n;
}` }),
  k.code({ file: 'api/type-leaderboard.js', lang: 'js', note: ['A personal best is saved in <b>one write</b>. Reading first and writing after let two submissions at once replace a best with the slower run.'], src: `
try {
  const r = await c.updateOne(
    { name, wpm: { $lt: wpm } },
    { $set: { name, wpm, acc, ts: Date.now() } },
    { upsert: true }
  );
  return res.status(200).json({ ok: true, best: r.modifiedCount > 0 || r.upsertedCount > 0 });
} catch (e) {
  /* the name exists with an equal or better score: the upsert hits the unique index */
  if (e && e.code === 11000) return res.status(200).json({ ok: true, best: false });
  throw e;
}` }),
];
