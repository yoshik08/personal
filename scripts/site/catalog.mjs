// Every project, in the order of /projects. The page of a project is work/<slug>.mjs; its footage is assets/work/<slug>/.
//   lines   the title as it is set on the cover (each line is stretched to the full width)
//   c       the project's ground colour; type on it is always black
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
  { slug: 'thegram', title: 'TheGram', lines: ['The', 'Gram'], c: '#ff5fb4', year: 2026, on: ['Browser extension'], made: ['TypeScript', 'WebExtensions'], line: 'Instagram on the web, the way you want it: no ads, no read receipts, no autoplay.',
    links: [['Get the extension', gh('TheGram-Extension/releases/latest')], ['Source', gh('TheGram-Extension')]] },
  { slug: 'notely', title: 'Notely', lines: ['Notely'], c: '#ffd23c', year: 2026, on: ['Web'], made: ['TypeScript', 'Next.js', 'Canvas', 'MongoDB'], line: 'Handwriting on an endless page, in the browser, made for Apple Pencil.',
    links: [['Open Notely', '/notes'], ['Source', gh('yoshik-notes')]] },
  { slug: 'gba', title: 'GBA', lines: ['GBA'], c: '#a7f03c', year: 2026, on: ['Web'], made: ['JavaScript', 'WebAssembly', 'Vite', 'Google Drive API'], line: 'A Game Boy Advance in a browser tab, with saves that follow you to every device.',
    links: [['Open GBA', '/gba'], ['Source', gh('gba')]] },
  { slug: 'meadow', title: 'MEADOW', lines: ['Meadow'], c: '#4fd98a', year: 2026, on: ['Web', 'Game'], made: ['TypeScript', 'WebGL', 'Web Audio'], line: 'A quiet, endless 2D nature world where every sprite and sound is made by code.',
    links: [['Source', gh('wander')]] },
  { slug: 'play', title: 'Play', lines: ['Play'], c: '#8f9bff', year: 2026, on: ['Web'], made: ['JavaScript', 'Node.js', 'Express', 'MongoDB'], line: 'A private music library for the songs no streaming service has.',
    links: [['Open Play', '/play']] },
  { slug: 'lyrics', title: 'Lyrics', lines: ['Lyrics'], c: '#ff3d8b', year: 2026, on: ['Web'], made: ['JavaScript', 'Spotify API', 'Vercel Functions'], line: 'Whatever you play on Spotify, sung along word by word on a big screen.',
    links: [['Open Lyrics', '/lyrics'], ['Source', gh('lyrics')]] },
  { slug: 'geminiswitcher', title: 'GeminiSwitcher', lines: ['Gemini', 'Switcher'], c: '#5cc8ff', year: 2026, on: ['Terminal'], made: ['TypeScript', 'Node.js', 'npm'], line: 'One terminal, several Google accounts. When one hits its limit, the next takes over.',
    links: [['Get it on npm', 'https://www.npmjs.com/package/geminiswitcher'], ['Source', gh('agy-switcher')]] },
  { slug: 'mcq-lens', title: 'MCQ Lens', lines: ['MCQ', 'Lens'], c: '#ffb01f', year: 2026, on: ['Browser extension'], made: ['JavaScript', 'WebExtensions'], line: 'Highlights the likely answer on practice quizzes. It never ticks a box for you.',
    links: [['Get the extension', gh('mcq-lens/releases/latest')], ['Source', gh('mcq-lens')]] },
  { slug: 'type', title: 'Type', lines: ['Type'], c: '#f3f3f1', year: 2026, on: ['Web'], made: ['JavaScript', 'MongoDB', 'Vercel Functions'], line: 'Fifteen seconds, one keyboard, and a leaderboard with my name on it.',
    links: [['Beat me', '/type'], ['Source', gh('personal/tree/main/type')]] },
  { slug: 'weakword', title: 'Weakword Coach', lines: ['Weak', 'word'], c: '#e2b714', year: 2026, on: ['Windows'], made: ['TypeScript', 'Electron', 'SQLite'], line: 'Finds the letters you keep missing on Monkeytype and trains exactly those.',
    links: [['Download', gh('weakword-coach/releases/latest')], ['Source', gh('weakword-coach')]] },
  { slug: 'engagement', title: 'Engagement Predictor', lines: ['Engage', 'ment'], c: '#2fd6c3', year: 2026, on: ['Web', 'Machine learning'], made: ['JavaScript', 'Random forest', 'Chart.js'], line: 'Drop in a CSV and a random forest trains right there in the tab.',
    links: [['Open it', '/engagement'], ['Source', gh('Team21-Engagement-Classification')]] },
  { slug: 'captcha-solver', title: 'KLU Captcha Solver', lines: ['Captcha', 'Solver'], c: '#f09cff', year: 2026, on: ['Server', 'Machine learning'], made: ['Python', 'ONNX', 'CRNN'], line: 'A neural network that reads the captcha in front of the university login. It runs in this page too.',
    links: [['Source', gh('klu-captcha-solver')]] },
  { slug: 'sportsphere', title: 'SportSphere', lines: ['Sport', 'Sphere'], c: '#d2ff3c', year: 2026, on: ['Web'], made: ['JavaScript', 'Node.js', 'Express', 'MongoDB', 'Razorpay'], line: 'Pick a sport, find a court and a coach, pay online, show up.',
    links: [['Open SportSphere', '/sportsphere'], ['Source', gh('DBSE-PROJECT')]] },
  { slug: 'stresslab', title: 'StressLab', lines: ['Stress', 'Lab'], c: '#7df0e0', year: 2026, on: ['Web'], made: ['JavaScript', 'Web Workers'], line: 'Pushes your processor and memory from a browser tab and draws what happens.',
    links: [['Open StressLab', 'https://yoshik08.github.io/OS_Hackathon/'], ['Source', gh('OS_Hackathon')]] },
  { slug: 'val-web', title: 'Val for the web', lines: ['Val', 'Web'], c: '#ff8a7a', year: 2026, on: ['Web'], made: ['TypeScript', 'Next.js', 'Express', 'MongoDB'], line: 'The web-only store checker that SexyVal grew out of.',
    links: [['Source', gh('val')]] },
  { slug: 'asset-manager', title: 'Asset Manager', lines: ['Asset', 'Manager'], c: '#b4c6ff', year: 2026, on: ['Web', 'Machine learning'], made: ['Python', 'Flask', 'SQLite', 'NumPy'], line: 'Follows every laptop in a company, and predicts which one will need service next.',
    links: [['Open it', 'https://corporate-asset-management.vercel.app'], ['Source', gh('corporate-asset-management')]] },
  { slug: 'assetx', title: 'AssetX', lines: ['AssetX'], c: '#3ee0ff', year: 2026, on: ['Web'], made: ['React', 'Express', 'MySQL', 'Tailwind CSS'], line: 'The same problem, solved with a properly normalised database, for a hackathon.',
    links: [['Source', gh('dbms-hackathon')]] },
  { slug: 'erp-proxy', title: 'ERP Proxy', lines: ['ERP', 'Proxy'], c: '#a9b6c6', year: 2026, on: ['Server'], made: ['Python', 'Flask'], line: 'One Flask file that lets another app talk to a website that only half wants to talk.',
    links: [['Source', gh('erp-proxy')]] },
  { slug: 'record-search', title: 'Student Record Search', lines: ['Record', 'Search'], c: '#ffb199', year: 2026, on: ['Terminal'], made: ['Java', 'KMP'], line: 'Searches student records in a Java console, with the string matching written by hand.',
    links: [['Source', gh('KLH_CSE_2025-26_S9_TEAM_1_RECORD_SEARCH')]] },
  { slug: 'ml-skill', title: 'ML Skill', lines: ['ML', 'Skill'], c: '#dcf59a', year: 2026, on: ['Machine learning'], made: ['Python', 'pandas', 'scikit-learn', 'SHAP'], line: 'Eleven small machine learning projects, from messy table to explained prediction.',
    links: [['Source', gh('ml-skill')]] },
];
/** The six letters of the hero. */
export const lamps = ['fever-road', 'cadence', 'sexyval', 'attenly', 'notely', 'flick'];
/** The rows on the front page. */
export const front = [['fever-road', 'sexyval'], ['cadence', 'attenly', 'flick'], ['rosint', 'thegram', 'notely'], ['gba', 'meadow', 'play', 'lyrics']];
