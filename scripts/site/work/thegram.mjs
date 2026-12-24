export default (k) => [
  k.text('Instagram Web, with switches', [
    'TheGram is a browser extension for Chrome and Firefox. It works inside the Instagram tab you are already signed in to: a quieter feed, ghost mode (reading without the read receipt), downloads, a private gallery.',
    'No account, no server, no analytics. It never asks for a password. Early days: it passes 802 automated tests, and only part of it has been checked on the live site, in Chrome.',
  ]),
  k.demo('Flip one', [
    'An invented feed with five of the switches. The page changes while you hold it, the way the extension does it.',
  ], `<div class="tg"></div>`),
  k.film('dash', 'The TheGram dashboard with its settings', 'The dashboard. Settings are kept apart for every Instagram account you use.'),
  k.row([
    ['menu', 'The TheGram menu opened on a page', 'A menu where you already are.'],
    ['page', 'A test page with TheGram at work', 'Built against made-up Instagram pages first.'],
  ]),
  k.text('A receipt that waits', [
    'Instagram reports "seen" through ordinary requests and a WebSocket. A blocker that only reads addresses cannot tell them apart. So a script runs in the page before Instagram does, and wraps <b>fetch</b>, <b>XMLHttpRequest</b>, <b>sendBeacon</b> and <b>WebSocket.send</b>.',
    'A held receipt is answered at once with a fake success, so the page never waits. The extension keeps a way to send that exact request later, because Instagram only asks once.',
  ]),
  k.code({ file: 'src/core/search.ts', href: 'https://github.com/yoshik08/TheGram-Extension/blob/main/src/core/search.ts', lang: 'ts', note: ['Settings search forgives typos. A swapped pair of letters counts as one mistake, and short words get none.', 'Behaviours the extension does not offer are searchable too, so you get a reason instead of nothing.'], src: `
function allowedTypos(length: number): number {
  if (length <= 3) return 0;
  if (length <= 6) return 1;
  return 2;
}

function wordScore(query: string, word: string): number {
  if (word === query) return 1;
  if (word.startsWith(query)) return 0.9;
  if (query.length >= 3 && word.includes(query)) return 0.6;
  const max = allowedTypos(query.length);
  if (max === 0) return 0;
  const whole = editDistance(query, word, max);
  const prefix = word.length > query.length ? editDistance(query, word.slice(0, query.length), max) : whole;
  const distance = Math.min(whole, prefix);
  return distance <= max ? 0.5 - 0.1 * distance : 0;
}` }),
  k.film('found', 'Searching the settings', 'Search in the dashboard.'),
  k.facts('In numbers', [
    ['802', 'automated tests, run in Chrome and Firefox on test pages.'],
    ['2', 'permissions, storage and downloads, plus Instagram itself.'],
    ['0', 'servers, accounts or trackers.'],
  ]),
];
