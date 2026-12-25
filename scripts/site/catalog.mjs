// Every project, in the order of /projects. The page of a project is work/<slug>.mjs; its footage is assets/work/<slug>/.
//   lines   the title as it is set on the cover (only used where a title has to break)
//   c       the project's colour: the mat under its films, and its name while it is being read
//   on      where it runs; also the filter on /projects
//   made    what it is made with (names from TECH)
//   cover   { win: 'cover' } one window, or { phones: ['a', 'b'] } screens side by side: names of films or pictures in assets/work/<slug>/
//   links   first one is the main button
const gh = (r) => `https://github.com/yoshik08/${r}`;

export const work = [
  { slug: 'fever-road', title: 'Fever Road', lines: ['Fever', 'Road'], c: '#9763ff', year: 2026, on: ['Web', 'Game'], made: ['TypeScript', 'Three.js', 'WebGL', 'Web Audio', 'Vite'], line: 'A dream-driving game in the browser. Every picture, sound and letter in it is made by code.',
    links: [['Play it now', 'https://fever-road.vercel.app'], ['Source', gh('fever-road')]] },
  { slug: 'sexyval', title: 'SexyVal', lines: ['SexyVal'], c: '#ff4655', year: 2026, on: ['Windows', 'Android', 'Web'], made: ['TypeScript', 'React', 'Electron', 'Tailwind CSS'], line: 'A free Valorant companion: your store, your ranks and the match you are in, without opening the game.',
    links: [['Download', gh('sexyval/releases/latest')], ['Source', gh('sexyval')]] },
  { slug: 'cadence', title: 'Cadence', lines: ['Cadence'], c: '#1ed760', year: 2026, on: ['Windows'], made: ['Rust', 'Slint', 'OpenGL', 'Spotify API'], line: 'A native Spotify client for Windows, written in Rust. No browser engine inside.',
    links: [['Download', gh('cadence/releases/latest')], ['Source', gh('cadence')]] },
  { slug: 'attenly', title: 'Attenly', lines: ['Attenly'], c: '#4590ff', year: 2026, on: ['Web', 'Android'], made: ['TypeScript', 'Next.js', 'MongoDB', 'Tailwind CSS', 'ONNX'], line: 'University attendance without the university website. It even reads the captcha for you.',
    links: [['Open Attenly', '/attenly'], ['Source', gh('attenly')]] },
  { slug: 'flick', title: 'Flick', lines: ['Flick'], c: '#c9b8ff', year: 2026, on: ['Android'], made: ['Kotlin', 'Android SDK'], line: 'Spotlight for Android. Swipe in from a corner, type, gone.', cover: { phones: ['a', 'b', 'c'] },
    links: [['Download', gh('flick/releases/latest')], ['Source', gh('flick')]] },
  { slug: 'rosint', title: 'Rosint', lines: ['Rosint'], c: '#ff6a1f', year: 2026, on: ['Browser extension'], made: ['JavaScript', 'WebExtensions'], line: 'Fills hidden Reddit profiles back in from public archives, right on the profile.',
    links: [['Get the extension', gh('ROSINT-Extension/releases/latest')], ['Source', gh('ROSINT-Extension')]] },
  { slug: 'thegram', title: 'TheGram', lines: ['The', 'Gram'], c: '#ff5fb4', year: 2026, on: ['Browser extension'], made: ['TypeScript', 'WebExtensions'], line: 'Instagram on the web, the way you want it. Every feature is a switch.',
    links: [['Get the extension', gh('TheGram-Extension/releases/latest')], ['Source', gh('TheGram-Extension')]] },
  { slug: 'notely', title: 'Notely', lines: ['Notely'], c: '#ffd23c', year: 2026, on: ['Web'], made: ['TypeScript', 'Next.js', 'Canvas', 'MongoDB'], line: 'Handwriting on an endless page, in the browser, made for Apple Pencil.',
    links: [['Open Notely', '/notes'], ['Source', gh('yoshik-notes')]] },
  { slug: 'gba', title: 'GBA', lines: ['GBA'], c: '#a7f03c', year: 2026, on: ['Web'], made: ['JavaScript', 'WebAssembly', 'Vite', 'Google Drive API'], line: 'A Game Boy Advance in a browser tab, with saves that follow you to every device.',
    links: [['Open GBA', '/gba'], ['Source', gh('gba')]] },
  { slug: 'meadow', title: 'MEADOW', lines: ['Meadow'], c: '#4fd98a', year: 2026, on: ['Web', 'Game'], made: ['TypeScript', 'WebGL', 'Web Audio'], line: 'A quiet, endless 2D nature world where every sprite and sound is made by code.',
    links: [['Source', gh('wander')]] },
  { slug: 'play', title: 'Play', lines: ['Play'], c: '#8f9bff', year: 2026, on: ['Web'], made: ['JavaScript', 'Node.js', 'Express', 'MongoDB'], line: 'A private library for the songs you own, with the words on the wall as they are sung.',
    links: [['Open Play', '/play']] },
  { slug: 'lyrics', title: 'Lyrics', lines: ['Lyrics'], c: '#ff3d8b', year: 2026, on: ['Web'], made: ['JavaScript', 'Spotify API', 'Vercel Functions'], line: 'Search a song and read it, or connect Spotify and watch every word light up as it is sung.',
    links: [['Open Lyrics', '/lyrics'], ['Source', gh('lyrics')]] },
  { slug: 'geminiswitcher', title: 'GeminiSwitcher', lines: ['Gemini', 'Switcher'], c: '#5cc8ff', year: 2026, on: ['Terminal'], made: ['TypeScript', 'Node.js', 'npm'], line: 'One terminal, several Google accounts. When one hits its limit, the next takes over.',
    links: [['Get it on npm', 'https://www.npmjs.com/package/geminiswitcher'], ['Source', gh('agy-switcher')]] },
  { slug: 'mcq-lens', title: 'MCQ Lens', lines: ['MCQ', 'Lens'], c: '#ffb01f', year: 2026, on: ['Browser extension'], made: ['JavaScript', 'WebExtensions'], line: 'Highlights the likely answer on practice quizzes. It never ticks a box for you.',
    links: [['Get the extension', gh('mcq-lens/releases/latest')], ['Source', gh('mcq-lens')]] },
  { slug: 'type', title: 'Type', lines: ['Type'], c: '#f3f3f1', year: 2026, on: ['Web'], made: ['JavaScript', 'MongoDB', 'Vercel Functions'], line: 'Fifteen seconds, one keyboard, and a leaderboard with my name on it.',
    links: [['Beat me', '/type'], ['Source', gh('personal/tree/main/type')]] },
  { slug: 'weakword', title: 'Weakword Coach', lines: ['Weak', 'word'], c: '#e2b714', year: 2026, on: ['Windows'], made: ['TypeScript', 'Electron', 'SQLite'], line: 'Finds the letters you keep missing on Monkeytype and trains exactly those.',
    links: [['Download', gh('weakword-coach/releases/latest')], ['Source', gh('weakword-coach')]] },
  { slug: 'captcha-solver', title: 'KLU Captcha Solver', lines: ['Captcha', 'Solver'], c: '#f09cff', year: 2026, on: ['Server', 'Machine learning'], made: ['Python', 'ONNX', 'CRNN'], line: 'A neural network that reads the captcha in front of the university login. It runs in this page too.',
    links: [['Source', gh('klu-captcha-solver')]] },
  { slug: 'val-web', title: 'Val for the web', lines: ['Val', 'Web'], c: '#ff8a7a', year: 2026, on: ['Web'], made: ['TypeScript', 'Next.js', 'Express', 'MongoDB'], line: 'The web-only store checker that SexyVal grew out of.',
    links: [['Source', gh('val')]] },
  { slug: 'erp-proxy', title: 'ERP Proxy', lines: ['ERP', 'Proxy'], c: '#a9b6c6', year: 2026, on: ['Server'], made: ['Python', 'Flask'], line: 'One Flask file that lets another app talk to a website that only half wants to talk.',
    links: [['Source', gh('erp-proxy')]] },
];
/** The sentence on the front page: [project, how it is called in passing]. */
export const sentence = [
  ['fever-road', 'a game about driving through a dream'], ['sexyval', 'a Valorant companion'], ['cadence', 'a Spotify client in Rust'],
  ['attenly', 'attendance without the university website'], ['notely', 'notes on an endless page'], ['flick', 'a search bar for Android'],
  ['gba', 'a Game Boy in a browser tab'], ['play', 'a music library'], ['lyrics', 'a wall of lyrics'],
];
