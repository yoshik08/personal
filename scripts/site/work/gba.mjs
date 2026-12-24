export default (k) => [
  k.text('A handheld in a tab', [
    'Game Boy Advance games, played in a browser on a phone or a computer. The emulator core is mGBA, somebody else\'s work, compiled to WebAssembly. What is built around it is the rest: the library, the controls, the saves and the offline app.',
    'Games are kept privately in Google Drive and reach the browser only through the backend. Saves are tied to the account, so another device carries on where this one stopped.',
  ]),
  k.text('The game in the pictures', [
    'Commercial games have no place on this page, so there is a homemade one. Dusk Fox is a real cartridge file: 936 bytes of machine code, three layers of scenery, a fox and eight coins. The emulator runs it like any other game, and anyone can play it on the front page without signing in.',
  ]),
  k.text('A shelf, not a list', 'Every game stands spine-out in the colour of its cover, and the one picked turns to face you. Arrow keys, a drag, a trackpad or a controller move along it. Only the boxes in view exist, so three hundred games cost the same as ten.'),
  k.film('library', 'A shelf of coloured spines, one box turning to the front, then the grid below being searched', 'The shelf and the grid under it, on invented titles.'),
  k.demo('One thumb, eight directions', [
    'The touch controls work out directions from where the thumb is, not from which arrow it landed on. Slide across the d-pad without lifting, or rest between A and B to press both.',
    'Touch it, or use the arrow keys, Z and X.',
  ], `<div class="gb"><div class="gb-scr"><canvas class="gb-c" width="240" height="160" aria-label="A small pixel scene: a figure walks under a night sky"></canvas></div><div class="gb-pad" data-zone="dpad" aria-label="Direction pad"><i data-k="Up"></i><i data-k="Left"></i><i data-k="Right"></i><i data-k="Down"></i></div><div class="gb-face" data-zone="face"><i data-k="B">B</i><i data-k="A">A</i></div><p class="gb-out" aria-live="polite">nothing held</p></div>`),
  k.text('A save that nobody hears about', [
    'mGBA says when a game writes its save memory, through a callback. The catch: the core only keeps callbacks that are registered after a game has loaded. Register them earlier and nothing fails, the save just never leaves the machine.',
    'So they are added on the line after loadGame. A write then waits five quiet seconds before it is uploaded, because games write in bursts.',
  ]),
  k.code({ file: 'src/play.js', href: 'https://github.com/yoshik08/gba/blob/main/src/play.js', lang: 'js', note: 'The order is the point. Load first, listen second.', src: `
const loaded = emu.loadGame(\`\${emu.filePaths().gamePath}/\${romName}\`);
if (!loaded) throw new Error('loadGame failed');
// The core only keeps callbacks registered once a game is loaded.
emu.addCoreCallbacks({
  saveDataUpdatedCallback: () => { saveEvents += 1; scheduleSram(); },
  videoFrameEndedCallback: () => { frameEvents += 1; if (running) playedSinceState = true; },
  coreCrashedCallback: () => {
    pushSram().catch(() => {});
    fail(new Error('The emulator stopped unexpectedly. Your in-game save is safe on this device.'), 'Something went wrong');
  },
});` }),
  k.text('Still there without a connection', 'It installs like an app. Games that have been played or downloaded keep working offline, and a save made offline is sent when the connection returns.'),
];
