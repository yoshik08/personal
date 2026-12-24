export default (k) => [
  k.text('Every half minute the world tears open', [
    'You have a fever and you are driving a toaster. Or a baby grand, or a rubber duck. After thirty seconds the dream rips from top to bottom and there is a different one behind it. The road goes on.',
    'Robin has been asleep for five nights, and something with a porcelain face would like to keep it that way. There are thirty doors hidden in the dreams. Drive through one and you see what really happened. Miss it, and somebody else tells you.',
  ]),
  k.embed({ src: 'https://fever-road.vercel.app', name: 'boost', alt: 'A car boosting past a black hole on a glowing road', label: 'Play it here', caption: 'The whole game, in this frame. Flashing lights: it asks before the first one and has a calm mode. Better in <a href="https://fever-road.vercel.app" target="_blank" rel="noopener">its own window</a>, with headphones.' }),
  k.walk([
    ['Hammer the boost', 'There is no fuel and no cooldown. The faster your thumb, the faster the toaster.', 'boost', 'Boosting along a road past a black hole'],
    ['Fly', 'Ramps, rings and loops. Rings, near misses and slips hang together in one chain, and a crash takes all of it.', 'fly', 'A sled jumps off a ramp and through four rings over the ice'],
    ['Slip', 'After the first night you can slide sideways through whatever is about to hit you.', 'slip', 'A lawn mower slips sideways past a road sign'],
  ]),
  k.film('all', 'Forty-eight dreams from the game on one sheet, sorted by colour', 'Forty-eight of the fifty-four dreams. Each one is a single file: put a new one into the folder and it is rolled, scored, set to music and torn down like the rest.'),
  k.demo('The road is straight', [
    'The rules of the game run on a flat, straight strip. A table of 256 positions and turns, handed to the graphics card, bends everything that is drawn. So a corkscrew costs the game nothing, and hit tests stay a subtraction.',
    'Drag the road.',
  ], `<div class="fr"><canvas class="fr-c" width="1600" height="760" aria-label="A road that bends as you drag it, and the same road as the game sees it: straight"></canvas><div class="fr-b"><button class="btn" type="button" data-w="loop">Loop</button><button class="btn" type="button" data-w="screw">Corkscrew</button><button class="btn" type="button" data-w="calm">Straight</button></div></div>`),
  k.code({ file: 'src/render/glsl.ts', href: 'https://github.com/yoshik08/fever-road/blob/main/src/render/glsl.ts', lang: 'glsl', note: ['This is the bend, as it runs for every corner of every object. <b>Hermite</b> between two samples for the position, a blended quaternion for the turn, and a second curl for roads that roll up into a tube.', 'Shadows and the mirror in the road go through the same function, so they bend along without knowing about it.'], src: `
vec3 bend(vec3 r, inout vec3 n) {
  vec3 P; vec4 Q; frameAt(r.z, P, Q);
  float c = curlAt(r.z);
  vec3 o = vec3(r.xy, 0.);
  if (abs(c) > 1e-4) {
    float R = 1./c, a = r.x*c; float cs = cos(a), sn = sin(a);
    o = vec3((R-r.y)*sn, R-(R-r.y)*cs, 0.);
    n = vec3(n.x*cs-n.y*sn, n.x*sn+n.y*cs, n.z);
  }
  n = qrot(Q, n);
  return P + qrot(Q, o);
}` }),
  k.wipe(['flat', 'The ice lake without the mirror in the road'], ['lit', 'The ice lake with the mirror in the road'], 'Drag. On the right, everything near the road is drawn once more, upside down underneath it. The image follows the road over hills and through loops.'),
  k.text('Made of nothing', [
    'There is no picture, sound, font or model in the repository. Shapes are grown when a dream loads. The music has its own band for every world and is made up as it goes. The letters are the centre lines of roads, so a word can be paved, dashed and driven along.',
    'The next dream is built during this one, a slice at a time, while you drive. When the world tears, the other one is already standing behind it.',
  ]),
  k.row([
    ['piano', 'A baby grand drives over piano keys', 'Nocturne in Asphalt. The road has perfect pitch.'],
    ['fungus', 'A drive through giant mushrooms', 'Spore Cathedral. Breathe out only.'],
    ['theatre', 'A drive across a stage in front of a full house', 'Standing Ovation. You have forgotten every line.'],
  ]),
  k.row([
    ['truth', 'A boy in front of a clock, lit warmly. Caption: I looked at the clock. If I opened those doors, I would be late.', 'What happened.'],
    ['lie', 'The same boy in cold light. Caption: You did nothing.', 'What you are told if you miss the door. All thirty scenes are staged twice.'],
  ]),
  k.facts('In numbers', [
    ['0', 'picture, sound, font or model files. One photograph for link previews, taken of the game.'],
    ['54', 'dreams, 32 cars, 30 doors, five nights and one road.'],
    ['490 KB', 'of script, compressed, is the entire game.'],
    ['173 fps', 'at 1080p on High, on a laptop with an RTX 3050.'],
  ]),
];
