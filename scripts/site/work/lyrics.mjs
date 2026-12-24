export default (k) => [
  k.text('Any song, and its words', [
    'Search for a song and read it, large and clean, split into verses. No account. Press one button when the song starts, or tap the line that is being sung, and the page follows along.',
    'Connect Spotify and there is nothing to press. The page watches what is playing, on any device, and lights every word as it is sung.',
  ]),
  k.film('wall', 'The whole song on one wall, the word being sung in colour, then the sheet with every style and a switch to Poster', 'The wall, and twelve other ways to show the same song. Songs and words here are invented.'),
  k.row([
    ['visual', 'One large word on a pink box, earlier words fading above', 'Visual. A small drawing turns up beside some words.'],
    ['ship', 'Words stacked into a wall that drifts in depth', 'Ship. What was sung stacks into a wall.'],
    ['fisheye', 'Words on a curved stack, the current one nearest', 'Fisheye. The stack bends around a lens.'],
  ]),
  k.demo('Put your own words on stage', [
    'This is the karaoke engine from the page, with four of its looks. Type a line and it gets sung.',
  ], `<div class="ly">
  <form class="ly-say"><label class="sr" for="ly-in">A line to sing</label><input id="ly-in" type="text" maxlength="90" autocomplete="off" placeholder="type a line, press enter"><button class="btn" type="submit">Sing it</button></form>
  <div class="ly-stage"><div class="vk" data-style="visual"><div class="vk-glow"></div><div class="vk-world"></div></div></div>
  <div class="ly-bar">
    <div class="ly-set" role="group" aria-label="Look"><button type="button" data-s="visual" aria-pressed="true">Visual</button><button type="button" data-s="ship" aria-pressed="false">Ship</button><button type="button" data-s="fisheye" aria-pressed="false">Fisheye</button><button type="button" data-s="fisheye-visual" aria-pressed="false">Fisheye Visual</button></div>
    <div class="ly-set" role="group" aria-label="Highlight colour">${['#ff3d8b', '#ff6b3d', '#3db8ff', '#8b5cff', '#1f9d63'].map((c, i) => `<button type="button" class="ly-dot" data-c="${c}" style="background:${c}" aria-pressed="${!i}" aria-label="${['Pink', 'Orange', 'Blue', 'Violet', 'Green'][i]}"></button>`).join('')}</div>
    <div class="ly-set"><button type="button" class="ly-play">Pause</button></div>
  </div>
</div>`),
  k.text('The clock is the hard part', [
    'Spotify does not push the position of a song. The page asks every couple of seconds, and every answer is already a little old by the time it lands.',
    'An old answer can only be behind, never ahead. So the page keeps the last twelve, throws out the slow ones, and believes the two that put the song furthest along. Between answers it counts on its own clock, and corrections are eased in so that no word ever jumps.',
  ]),
  k.code({ file: 'script.js', href: 'https://github.com/yoshik08/lyrics/blob/main/script.js', lang: 'js', note: ['The whole estimate. <b>unc</b> is how uncertain one answer is, from how long the trip took. Anything twice as vague as the best one is ignored, and the rest are projected to now.'], src: `
/* freshest-sample envelope: Spotify's progress_ms is only ever stale (late), never early,
   so among recent good samples the one projecting furthest is the least stale */
function envelopeTarget(win, now) {
  var minUnc = Infinity, est = [], i;
  for (i = 0; i < win.length; i++) minUnc = Math.min(minUnc, win[i].unc);
  for (i = 0; i < win.length; i++) if (win[i].unc <= 2 * minUnc + 20) est.push(win[i].pos + (now - win[i].at));
  est.sort(function (a, b) { return b - a; });
  /* with enough samples, the two freshest are averaged so that one odd answer can not pull the clock ahead */
  return est.length >= 5 ? (est[0] + est[1]) / 2 : est[0];
}` }),
  k.text('Word timings are a second opinion', [
    'Line timings for a song are easy to find. Timings for every word are rare, and some arrive a few hundred milliseconds off, or belong to a different cut of the song.',
    'So the sources are asked in parallel, and a word-timed set is checked, when it can be, against ordinary line timings from another source. Matching lines are paired up, the middle of the differences becomes the correction, and a set that disagrees with itself or needs more than a second and a half is thrown away. If nothing passes, the wall goes line by line.',
    'Each source also runs a little early or late, always by about the same amount. That was measured on 24 songs against syllable timings, and is taken off before a word is shown.',
  ]),
];
