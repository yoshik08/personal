export default (k) => [
  k.text('A page that does not run out', [
    'Notely is handwritten notes in the browser. Write anywhere, keep going, find the note again in a library that shows each page as itself.',
    'It is made for an iPad with an Apple Pencil. A mouse and a finger work too. The front page has a sheet you can write on before signing in, and what you write is kept on the device and offered as your first note.',
  ]),
  k.film('cover', 'Writing on the front page of Notely', 'The front page at <a href="/notes">yoshik.xyz/notes</a>, being written on.'),
  k.demo('Where the width comes from', [
    'The stored stroke is a list of points with pressure. The shape on the paper is worked out from them. A mouse has no pressure, so speed stands in for it.',
    'Write on the sheet. Show the points to see what is actually kept.',
  ], `<div class="nt"><canvas class="nt-c" tabindex="0" aria-label="A sheet of paper to write on. Keyboard: Enter draws a sample line, Backspace undoes"></canvas><div class="nt-b"><button class="btn" type="button" data-a="undo">Undo</button><button class="btn" type="button" data-a="clear">Clear</button><button class="btn" type="button" data-a="points" aria-pressed="false">Show points</button></div></div>`),
  k.code({ file: 'lib/canvas/ink.ts', href: 'https://github.com/yoshik08/yoshik-notes/blob/main/lib/canvas/ink.ts', lang: 'ts', note: ['Run before the outline is built. Long segments get points in between, pressure included. The stored note is not touched.', 'The outline itself comes from the <b>perfect-freehand</b> library.'], src: `
function resample(points: Pt[], maxSeg: number): number[][] {
  const out: number[][] = [];
  if (!points.length) return out;
  out.push([points[0].x, points[0].y, points[0].pressure ?? 0.5]);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const pa = a.pressure ?? 0.5, pb = b.pressure ?? 0.5;
    const n = Math.min(64, Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / maxSeg)));
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      out.push([a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, pa + (pb - pa) * t]);
    }
  }
  return out;
}` }),
  k.text('An h that lost its ascender', [
    'The outline library smooths toward each new point. Give it a long segment as two points and the ink turns back before it arrives: a tall letter comes out short, a fast mouse stroke loses its corners.',
    'Cutting long segments into short ones first lets the ink reach every point that was stored. Old notes are drawn better without a single byte changing.',
  ]),
  k.row([
    ['ink', 'Handwriting on a Notely page', 'Ink is vector strokes, never screenshots.'],
    ['pages', 'The Notely library of pages', 'The library shows every page as itself.'],
  ]),
  k.text('Offline without losing a line', [
    'Every edit is written to a journal on the device before it is sent, and leaves it only after the server confirms. Each operation can be applied twice with the same result, so replaying one that had already arrived does no harm.',
    'Deleted notes stay recoverable for 30 days, and earlier versions can be restored.',
  ]),
];
