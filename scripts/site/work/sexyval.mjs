export default (k) => [
  k.text('The store, without opening the game', [
    'SexyVal is a free companion app for Valorant on Windows and Android. It shows the daily store and Night Market with skin videos, ranks and match history, and a live view of the match you are in.',
    'It reads the same local and web interfaces the game client uses, and never touches the game: no injection, no memory reading.',
  ]),
  k.film('variants', 'A skin page previewing a variant while its video plays', 'Every skin opens with its levels, variants and in-game video. Screens show the built-in demo data.'),
  k.walk([
    ['Today’s four', 'Prices, wallet and the time left until the reset.', 'store', 'The daily store with four skins and their prices'],
    ['Night Market', 'Six discounts and what they save in total.', 'night-market', 'The Night Market with discounted skins'],
    ['Every store it has seen', 'Riot shows today. SexyVal keeps each day in a calendar you can search by skin.', 'history', 'A calendar of past daily stores'],
    ['Loadout', 'Skins, levels and variants for every gun, applied at once and saved as presets.', 'loadout', 'The loadout editor'],
  ]),
  k.film('agent-select', 'Agent select with the map, starting side, timer and every teammate’s rank', 'Agent select: the map, whether you start on attack or defense, and each teammate’s current and peak rank.'),
  k.row([
    ['in-game-expanded', 'Both teams with ranks and one player opened', 'Both teams once the match loads.'],
    ['overlay', 'A small overlay showing the map and starting side', 'An optional overlay that lets every click through.'],
  ]),
  k.text('Ranks have to arrive first', [
    'A full lobby asks Riot’s servers for about fifty things, and only four requests run at a time. Sent in order, one player’s rank would wait behind every other player’s match details.',
    'So the queue has priorities. Ranks and names go first, match history next, match details last. A rank that shows up late now waits for at most the four requests already running, not twenty.',
  ]),
  k.code({ file: 'shared/rateLimit.ts', href: 'https://github.com/yoshik08/sexyval/blob/main/shared/rateLimit.ts', lang: 'ts', note: ['The whole idea is a sorted insert: a request goes behind everything with the same or a higher priority. <b>raise</b> moves background work up the moment somebody is looking at it.'], src: `
/** Sorted insert: after every item with the same or a higher priority. */
private enqueue(item: Waiting): void {
  let i = this.queue.length;
  while (i > 0 && this.queue[i - 1].priority < item.priority) i--;
  this.queue.splice(i, 0, item);
}

/** Background work asked for this first and it still waits;
 *  now someone is looking at it: move it up. */
raise(key: string, priority: number): void {
  const i = this.queue.findIndex((q) => q.key === key && q.priority < priority);
  if (i < 0) return;
  const item = this.queue.splice(i, 1)[0];
  item.priority = priority;
  this.enqueue(item);
  this.next();
}` }),
  k.demo('Who won the round', [
    'SexyVal replays a match kill by kill, asks what each side’s chance was before and after, and gives the difference to the players involved. These are its starting weights; in the app they are refitted on your own matches.',
    'Tap anyone to take them out. Kill the last shooter to trade a teammate.',
  ], `<div class="sv">
<div><div class="sv-wp"><p class="sv-att">Attackers win<b>50</b></p><p class="sv-def">Defenders win<b>50</b></p></div>
<div class="sv-graph"><svg viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true"><path class="sv-fill"/><line class="sv-half" x1="0" x2="600" y1="100" y2="100"/><path class="sv-line"/></svg><i class="sv-dot"></i></div>
<p class="sv-say" aria-live="polite"></p>
<div class="sv-ctl"><button type="button" class="sv-main" data-do="play">Play a comeback</button><button type="button" data-do="plant">Plant</button><button type="button" data-do="defuse">Defuse</button><button type="button" data-do="time">Time runs out</button><button type="button" data-do="undo">Undo</button><button type="button" data-do="reset">Reset</button></div>
<div class="sv-buy"><span>Buy</span><button type="button" data-buy="even">Even</button><button type="button" data-buy="attEco">Attackers save</button><button type="button" data-buy="defEco">Defenders save</button></div></div>
<div>${[['A', '', 'Attackers'], ['D', ' d', 'Defenders']].map(([s, c, n]) => `<div class="sv-team${c}"><h3><span>${n}</span><span>Credit</span></h3>${[1, 2, 3, 4, 5].map((i) => `<button type="button" class="sv-p" data-p="${s}${i}"><i>${s}${i}</i><s><u></u></s><output>0</output></button>`).join('')}</div>`).join('')}<p class="sv-note">Credit is in points of round win chance. The app also splits a kill by damage dealt.</p></div>
</div>`),
  k.film('mmr', 'The estimated MMR screen with the rating, rank and graph', 'Riot does not publish MMR. This is an estimate from rank rating gains, losses and lobby ranks, and the screen says so.'),
  k.phones([
    ['ph-home', 'Home on Android', 'The day at a glance.'],
    ['ph-store', 'The daily store on Android', 'Also a home screen widget.'],
    ['ph-night', 'Night Market on Android', 'Six on one screen.'],
    ['ph-career', 'Career on Android', 'Saved for offline.'],
  ]),
  k.raw('<p class="prose">SexyVal is not endorsed by Riot Games. It uses unofficial endpoints that can change or stop working at any time.</p>'),
];
