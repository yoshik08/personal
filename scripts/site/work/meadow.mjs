export default (k) => [
  k.text('A quiet place to walk', [
    'MEADOW is a 2D nature world with no combat. You walk, notice things, collect and rest. It runs in the browser, written in TypeScript and WebGL2 with no game engine.',
  ]),
  k.embed({ src: '/assets/work/meadow/game/index.html', name: 'dusk', alt: 'A small character walking through the meadow', label: 'Walk around', caption: 'The build itself. Arrow keys or WASD, or the touch joystick.' }),
  k.film('night', 'The meadow at night', 'Night, on seed 7. A full day takes 24 minutes.'),
  k.text('Made by code', [
    'Sprites and sound are generated in code. The world comes from a seed and streams in as chunks built by a pool of workers, so it has no edge.',
  ]),
];
