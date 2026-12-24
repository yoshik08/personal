export default (k) => [
  k.text('A quiet place to walk', [
    'MEADOW is a 2D nature world with no combat. You walk, notice things, collect and rest. It runs in the browser, written in TypeScript and WebGL2 with no game engine.',
  ]),
  k.embed({ src: '/assets/work/meadow/game/index.html', name: 'dusk', alt: 'A small character walking through the meadow at dusk with a lantern', label: 'Walk around', caption: 'The build itself. Arrow keys or WASD, or the touch joystick.' }),
  k.row([
    ['rain', 'Rain falling on grass, with rings where the drops land', 'Rain.'],
    ['snow', 'The character walking over snow', 'Snow.'],
  ]),
  k.demo('One word is a world', [
    'The world is not stored anywhere. A word goes in, and height, warmth and moisture come out for every spot. This is the climate, river and path code of the game, drawn as a map.',
    'Type a word, then point at the map.',
  ], `<div class="md" data-pal='{"0":"#4E8A42","1":"#549646","2":"#5A8E4C","3":"#2D542E","4":"#588B4D","5":"#6E6B5E","6":"#3E6338","7":"#3A8FD4","8":"#D4B886","9":"#5D6A38","10":"#4B6B48","11":"#EBF5FB","12":"#1B263B","13":"#2D4F28","14":"#4B7F36","15":"#2C3E50","16":"#6B9638","17":"#A39054","18":"#BA6D48","19":"#D4AF37","20":"#588B4D","21":"#D0DCE5","22":"#A9CCE3","23":"#D4E6F1","24":"#373737","25":"#3498DB","26":"#1A5276","27":"#1E4223","28":"#424949"}' data-game="/assets/work/meadow/game/index.html"><form class="md-form"><label>Seed <input class="md-word" value="meadow" maxlength="24" autocomplete="off" autocapitalize="none" spellcheck="false"></label><button class="btn md-next" type="button">Another</button></form><canvas tabindex="0" role="img" aria-label="Map of the world made from the word. Arrow keys move the marker."></canvas><div class="md-read" role="status"><b class="md-biome"></b><span>Height <i class="md-h"></i></span><span>Moisture <i class="md-m"></i></span><span>Warmth <i class="md-t"></i></span><a class="btn md-walk" href="/assets/work/meadow/game/index.html" target="_blank" rel="noopener">Go there</a></div></div>`),
  k.text('Made by code', [
    'Sprites and sound are generated in code. The world streams in as chunks built by a pool of workers, so it has no edge.',
  ]),
  k.film('night', 'The meadow at night, lit around the character', 'Night. A full day takes 24 minutes.'),
];
