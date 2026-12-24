export default (k) => [
  k.text('It practises what you get wrong', [
    'Weakword Coach is a Windows app around the real Monkeytype typing test. Your ordinary tests show it which letters and pairs slow you down, it builds short practice rounds for them, then retests you against a baseline frozen before the first round.',
    'Unofficial: Monkeytype is the work of Miodec and its contributors.',
  ]),
  k.film('after', 'The Coach panel open over Monkeytype after a session', 'The Coach over Monkeytype. All pictures and films here use made-up typing data, so the numbers say nothing about how much it helps.'),
  k.demo('Type, and see what it would pick', [
    'Type the line a few times. Keys light up by how slow or how often missed they are, and the app\'s own scoring picks what to practise. It waits for 15 tries over 2 lines before calling anything weak.',
  ], `<div class="ww"><p class="ww-line" aria-live="off"></p><input class="ww-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Type the line above" placeholder="Type here"><div class="ww-kb" aria-label="Keyboard heat map"></div><p class="ww-why">Nothing measured yet.</p><p class="ww-words"></p><button class="btn ww-x" type="button">Start over</button></div>`),
  k.text('A bad letter or a bad day', [
    'Miss q once in two tries and the raw error rate is 50%. So every rate starts from your own usual one, as if you had already typed the key 12 times, and timings work the same way with 6. Recent tests count more: one that is ten tests older counts half.',
    'What is left gets ranked by how often the pattern appears in the word list times the time it costs you. A fast key you miss often can outrank a slow key you rarely meet.',
  ]),
  k.code({ file: 'src/shared/diagnose.ts', href: 'https://github.com/yoshik08/weakword-coach/blob/main/src/shared/diagnose.ts', lang: 'ts', note: ['The whole judgement. <b>Frequency times cost times reliability</b>, and a pattern with too few tries is only ever "learning".'], src: `
const smoothedErrorRate = (g.we + tuning.errorPrior * bErr) / (g.wa + tuning.errorPrior);
const errExcess = Math.max(0, smoothedErrorRate - bErr);
const errCost = errExcess * tuning.errorCostKeys * keyMs;
const costMs = timeCost + errCost;
const reliability = g.a / (g.a + tuning.reliabilityK);
const impact = frequency * costMs * reliability;
const learning = g.a < tuning.minAttempts || g.runs < tuning.minRuns;
const lags = errExcess >= tuning.errorMargin || lagPerChar >= bMs * tuning.slowMargin;
const status = learning ? 'learning'
  : impact >= tuning.weakImpactMin && lags ? 'weak' : 'ok';` }),
  k.row([
    ['step', 'A practice round loaded in Monkeytype with a strip of instructions above the words', 'A practice round, typed in Monkeytype itself.'],
    ['trade', 'A result row where speed rose and accuracy fell', 'Faster but sloppier is shown as exactly that.'],
  ]),
];
