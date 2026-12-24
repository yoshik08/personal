export default (k) => [
  k.text('A Spotify client with no browser inside', [
    'The official desktop app is a web page in a window. Cadence is one Windows program written in Rust: it draws its own interface, plays the audio itself and needs nothing installed.',
    'It needs Spotify Premium and your own Spotify developer app, and it is not made or endorsed by Spotify. It plays through librespot, an unofficial library that Spotify\'s terms do not allow.',
  ]),
  k.film('search', 'Typing daft punk into Cadence: the artist, songs and more artists appear', 'Results arrive while you type. This is the app itself; my playlists are cut out of the picture.'),
  k.demo('Every word on time', [
    'The word timing from Cadence, on a made-up song. The box lands on a word as it starts, the camera moves 70 ms early so that it feels on time, and each letter gets its own moment.',
    'Press sound for a tune. Drag to scrub.',
  ], `<div class="cd"><canvas tabindex="0" aria-label="Karaoke stage and word timeline for an invented song. Arrow keys scrub, space pauses."></canvas><div class="cd-bar"><button type="button" class="btn" data-a="sound" aria-pressed="false">Sound off</button><button type="button" class="btn" data-a="play">Pause</button><button type="button" class="btn" data-a="slow" aria-pressed="false">Quarter speed</button></div></div>`),
  k.text('Headphones that arrive late', [
    'The audio library opens a sound device once, at the start. Connect Bluetooth headphones after that and the music stays on the speakers.',
    'So Cadence has its own output. A thread of its own holds the Windows audio device, asks twice a second which one is the default, and reopens on the new one. A device that vanishes is handled the same way.',
  ]),
  k.code({ file: 'src/audio.rs', href: 'https://github.com/yoshik08/cadence/blob/main/src/audio.rs', lang: 'rust', note: ['The check, twice a second. <b>wanted</b> is the chosen device or the Windows default. Trimmed: the Bluetooth bookkeeping around it pauses and resumes.'], src: `
if last_check.elapsed() >= Duration::from_millis(500) {
    last_check = Instant::now();
    let selected = lock(s).selected.clone();
    let want = wanted(&en, &selected);
    let same = matches!((&current, &want), (Some((a, _)), Some((b, _))) if a == b);
    if !same {
        current = None;
        if let Some((id, dev)) = want {
            match open(&dev) {
                Ok(st) => current = Some((id, st)),
                Err(e) => logln!("audio: cannot open device: {e}"),
            }
        }
        s.cv.notify_all();
    }
}` }),
  k.facts('What it weighs', [
    ['22 MB', 'is the download: one file, no installer.'],
    ['25 MB', 'average memory over ten minutes of playback, with the library open in a 1200 by 780 window.'],
    ['53 MB', 'in a 1500 by 900 window with the lyrics page closed, about 66 MB with it open.'],
    ['180', 'frames a second for the karaoke stage, on a 180 Hz screen.'],
  ]),
  k.text('Each word is drawn once', [
    'Large text that moves, tilts and fades is expensive if it is shaped again for every frame. Cadence turns each word into a picture one time, then lets the graphics card scale and turn that picture.',
    'A frame only happens when the screen asks for one. Paused, nothing runs at all.',
  ]),
];
