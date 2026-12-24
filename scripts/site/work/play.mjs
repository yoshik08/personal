export default (k) => [
  k.text('The title is the seek bar', [
    'A song plays, and its name runs across the whole screen, bright as far as the song has got. Drag along the letters to move through it.',
    'The words stand above it on a wall, lit one at a time as they are sung. They are found on their own when a song is added, from open sources, and kept with it.',
  ]),
  k.film('queue', 'A favourite is marked, the queue opens, a song is moved up and played', 'The queue. A song without a cover gets one drawn from its name. Songs here are invented, and Play opens with them for anyone without an account.'),
  k.demo('Three songs that do not exist', [
    'The queue and shuffle work as they do in Play. Shuffle only reorders what is still to come, and turning it off puts the old order back around the current song.',
    'The songs are made in the page when you press play. The covers come from Play\'s own code for files that arrive without one.',
  ], `<div class="pl">
<div class="pl-now"><img class="pl-art" alt="" width="200" height="200"><div class="pl-side"><b class="pl-name"></b><span class="pl-sub"></span>
<input class="pl-seek" type="range" min="0" max="1000" value="0" aria-label="Position in the song">
<div class="pl-time"><span class="pl-at">0:00</span><span class="pl-len">0:00</span></div>
<div class="pl-b"><button class="btn" type="button" data-a="prev">Back</button><button class="btn" type="button" data-a="play">Play</button><button class="btn" type="button" data-a="next">Next</button><button class="btn" type="button" data-a="shuffle" aria-pressed="false">Shuffle</button></div></div></div>
<ol class="pl-q"></ol></div>`),
  k.text('Seeking a file that is somewhere else', [
    'A song is never held whole. The player points one audio element at the API, the browser asks for byte ranges, and the server pipes each range from whichever store has the file: Google Drive, or MongoDB if Drive fails at upload.',
    'Every skip and seek drops a request half way. The server notices the closed response and tears the download down with it.',
    'A song that has been listened to is kept in the browser, up to 300 MB, oldest out first. A damaged copy is removed and streamed again.',
  ]),
  k.code({ file: 'lib/storage.js', lang: 'ts', note: ['The range header, read by hand. Three answers: a span, <b>null</b> when nothing was asked for, <b>false</b> when it cannot be satisfied.', 'The last form, <b>bytes=-n</b>, counts from the end of the file.'], src: `
function parseRange(header, size) {
  if (!header) return null;
  const m = /^bytes=(\\d*)-(\\d*)$/.exec(String(header).trim());
  if (!m || (m[1] === "" && m[2] === "")) return false;
  let start, end;
  if (m[1] === "") { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
  else { start = parseInt(m[1], 10); end = m[2] === "" ? size - 1 : Math.min(parseInt(m[2], 10), size - 1); }
  if (start > end || start >= size) return false;
  return { start, end };
}` }),
  k.facts('In numbers', [
    ['1', 'audio element plays everything.'],
    ['300 MB', 'of songs kept on the device, oldest dropped first.'],
    ['0', 'build steps in the front end. Plain modules.'],
  ]),
];
