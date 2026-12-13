// Project data for the homepage, /projects and /projects/<slug>.
// Order here = order on /projects and the prev/next links on case-study pages.
// kind: "grid" = card on /projects (featured: true also puts it on the homepage)
//       "mini" = row in "Mini / Side projects"
// Text fields may contain simple inline HTML (<b>, <a>, <code>, <em>).

const T = {
  next: ['nextdotjs', 'Next.js'],
  ts: ['typescript', 'TypeScript', '#3178C6'],
  js: ['javascript', 'JavaScript', '#F7DF1E'],
  mongo: ['mongodb', 'MongoDB', '#47A248'],
  tw: ['tailwindcss', 'Tailwind CSS', '#06B6D4'],
  vercel: ['vercel', 'Vercel'],
  electron: ['electron', 'Electron', '#47848F'],
  react: ['react', 'React', '#61DAFB'],
  rust: ['rust', 'Rust'],
  opengl: ['opengl', 'OpenGL', '#5586A4'],
  spotify: ['spotify', 'Spotify API', '#1ED760'],
  chrome: ['googlechrome', 'Chrome', '#4285F4'],
  firefox: ['firefoxbrowser', 'Firefox', '#FF7139'],
  kotlin: ['kotlin', 'Kotlin', '#7F52FF'],
  android: ['android', 'Android', '#3DDC84'],
  vite: ['vite', 'Vite', '#9135FF'],
  drive: ['googledrive', 'Google Drive', '#4285F4'],
  node: ['nodedotjs', 'Node.js', '#5FA04E'],
  express: ['express', 'Express'],
  razorpay: ['razorpay', 'Razorpay', '#3395FF'],
  chartjs: ['chartdotjs', 'Chart.js', '#FF6384'],
  apple: ['applemusic', 'Apple Music', '#FA243C'],
  npm: ['npm', 'npm', '#CB3837'],
};

export const projects = [
  {
    slug: 'attenly',
    title: 'Attenly',
    year: 2026,
    kind: 'grid',
    featured: true,
    status: 'live',
    cover: '/assets/projects/attenly.jpg',
    tagline: 'KL University attendance without opening the ERP.',
    desc: 'Pulls your college attendance from the ERP by itself, solves the captcha for you and tells you how many classes you can still skip.',
    techs: [T.next, T.ts, T.mongo, T.tw, T.vercel],
    links: { site: '/attenly', github: 'https://github.com/yoshik08/attenly' },
    actions: [
      { label: 'Open Attenly', href: '/attenly', primary: true },
      { label: 'Android app', href: 'https://github.com/yoshik08/attenly/releases/tag/android-latest' },
    ],
    hero: { src: '/assets/projects/attenly/landing.webp', caption: 'The sign-in page · yoshik.xyz/attenly' },
    intro: [
      'Checking attendance at KL University means logging into the ERP, typing a captcha, waiting for slow pages and then doing maths in your head. Attenly does all of that for you. You link your ERP account once and it keeps your attendance, timetable and CGPA up to date by itself.',
    ],
    audience: [
      'KL University students who want to know, at a glance, whether they can skip the next class. It is a student project and has nothing to do with the university officially.',
    ],
    gallery: {
      title: 'What you see after linking',
      items: [
        { tab: 'Attendance', src: '/assets/projects/attenly/attendance.webp', text: 'Every course with a dot per class, weighted the way the ERP does it, and how many you can still miss.' },
        { tab: 'Timetable', src: '/assets/projects/attenly/timetable.webp', text: 'The week at a glance, also available as a calendar feed for Apple or Google Calendar.' },
        { tab: 'Calculator', src: '/assets/projects/attenly/calculator.webp', text: 'Try a target and see what it takes to get there before you bunk.' },
        { tab: 'Phone', src: '/assets/projects/attenly/phone.webp', narrow: true, text: 'The same numbers on a phone, with an Android build and an iOS widget through Scriptable.' },
      ],
      foot: 'Screens from the test setup, with made-up data.',
    },
    features: [
      'Attendance per course, weighted like the ERP (lecture 100, tutorial 100, practical 50, skilling 25) and rounded the same way, so the numbers match.',
      'How many lectures, tutorials, practicals or skilling sessions you can miss before dropping under your target: 85% by default, or any number per course.',
      'Up next: your next class and whether you can skip it.',
      'Plan the day, forecast to the last instruction day, and pick the days you can take off for a target.',
      'Marks, CGPA, fee payments, circulars, and a button that fills every pending feedback form.',
    ],
    how: [
      'The login captcha is read by a small model on the server, so you never type it. A background job syncs every account every 10 minutes, and opening the app syncs again if your data is more than 3 minutes old. When the ERP is slow, <b>Force sync</b> waits for it instead of giving up.',
      'Passwords are encrypted with AES-256-GCM with a key only the server has, and unlinking deletes the password and everything synced for it. Attenly only reads from the ERP, except when you press the feedback button.',
    ],
    stats: [
      { v: '10 min', l: 'between background syncs for every account' },
      { v: '0', l: 'captchas to type: a small model reads them' },
      { v: '4', l: 'class types weighted exactly like the ERP' },
      { v: '85%', l: 'default target, changeable per course' },
    ],
    outro: 'If you study at KL, open <a href="/attenly">yoshik.xyz/attenly</a> and sign in with Google.',
  },
  {
    slug: 'sexyval',
    title: 'SexyVal',
    year: 2026,
    kind: 'grid',
    featured: true,
    status: 'ship',
    cover: '/assets/projects/sexyval.jpg',
    tagline: 'A free Valorant companion app for Windows and Android.',
    desc: 'Your daily store with skin videos, collection and loadout, missions, ranks, match history and a live view of the match, without touching the game.',
    techs: [T.electron, T.ts, T.react, T.tw],
    links: { download: 'https://github.com/yoshik08/sexyval/releases/latest', github: 'https://github.com/yoshik08/sexyval' },
    actions: [
      { label: 'Download for Windows', href: 'https://github.com/yoshik08/sexyval/releases/latest', primary: true },
      { label: 'GitHub', href: 'https://github.com/yoshik08/sexyval' },
    ],
    hero: { src: '/assets/projects/sexyval/skin.webp', caption: 'A skin page with its in-game video, price, levels and variants' },
    intro: [
      'Valorant only shows your store inside the game, and everything else (missions, your collection, how a match is going) is spread across menus. SexyVal puts it all in one app that works with the Riot Client running or on its own after you sign in with Riot, and installs its own updates at a quiet moment, never during a match.',
    ],
    audience: [
      'Valorant players on Windows 10 or 11, and on Android 8+, who want to check their store, plan a loadout or see who is in their match without launching the game. It is free: no ads, no account to create, no purchases.',
    ],
    gallery: {
      title: 'A tour of the app',
      items: [
        { tab: 'Store', src: '/assets/projects/sexyval/store.webp', text: 'Your daily four with prices and time left, plus bundles and the Night Market with the total you save.' },
        { tab: 'Collection', src: '/assets/projects/sexyval/collection.webp', text: 'Every skin you own, with filters, levels and variants.' },
        { tab: 'Live', src: '/assets/projects/sexyval/live.webp', text: 'While you play: both teams with ranks, the starting side and recent form.' },
        { tab: 'MMR', src: '/assets/projects/sexyval/mmr.webp', text: 'An estimate of your hidden MMR from your recent games.' },
        { tab: 'Android', src: '/assets/projects/sexyval/phone.webp', narrow: true, text: 'The whole app on your phone, including Live from a match running on your PC.' },
      ],
      foot: 'Screenshots use the app\'s demo data, so names and stats are made up. Skins, videos and prices are real.',
    },
    features: [
      'Store, Night Market and bundles with skin videos, and a history of every store it has seen.',
      'Collection, loadout editor, missions, mastery, profiles and match history with round-by-round analysis.',
      'Friends from Riot\'s chat with what each one is doing, and switching between several Riot accounts.',
      'A phone page, an Android widget and an iPhone widget for your store.',
    ],
    how: [
      'SexyVal talks to the Riot Client\'s own local API and Riot\'s web services, the same ones the game uses. It never touches the game itself: no injection, no memory reading, no automation, nothing near Vanguard.',
    ],
    stats: [
      { v: '0', l: 'injection, memory reading or automation' },
      { v: '2', l: 'platforms: Windows 10/11 and Android 8+' },
      { v: 'Free', l: 'no ads, no account, no purchases' },
      { v: 'Auto', l: 'updates itself, never during a match' },
    ],
    outro: 'Grab the latest build from <a href="https://github.com/yoshik08/sexyval/releases/latest" target="_blank" rel="noopener">GitHub releases</a>.',
  },
  {
    slug: 'cadence',
    title: 'Cadence',
    year: 2026,
    kind: 'grid',
    featured: true,
    status: 'ship',
    cover: '/assets/projects/cadence.jpg',
    tagline: 'A native Spotify client for Windows, written in Rust.',
    desc: 'No Electron, no Chromium, no webview. 320 kbps gapless playback, Spotify Connect and word-synced lyrics at a fraction of the official app\'s RAM.',
    techs: [T.rust, T.opengl, T.spotify],
    links: { download: 'https://github.com/yoshik08/cadence/releases/latest/download/cadence.exe', github: 'https://github.com/yoshik08/cadence' },
    actions: [
      { label: 'Download cadence.exe', href: 'https://github.com/yoshik08/cadence/releases/latest/download/cadence.exe', primary: true },
      { label: 'GitHub', href: 'https://github.com/yoshik08/cadence' },
    ],
    hero: { src: '/assets/projects/cadence/now-playing.webp', caption: 'Now playing with synced lyrics' },
    intro: [
      'The official Spotify desktop app is a web page in a browser engine, and it uses hundreds of megabytes of RAM to play music. Cadence is a native Windows app instead: a Slint UI drawn with OpenGL, streaming through librespot, in one 22 MB exe with nothing to install.',
    ],
    audience: [
      'Spotify Premium users on Windows 10 or 11 who want a fast, light player that stays out of the way. You also create a free Spotify developer app of your own; the setup card walks you through it in about two minutes.',
    ],
    gallery: {
      title: 'Lyrics, two ways',
      items: [
        { tab: 'Lines', src: '/assets/projects/cadence/lyrics.webp', text: 'Synced lines next to the cover, the current line in focus.' },
        { tab: 'Word by word', src: '/assets/projects/cadence/karaoke.webp', text: 'Songs with word timings light up word by word.' },
        { tab: 'Now playing', src: '/assets/projects/cadence/now-playing.webp', text: 'Big cover art and lyrics while a song plays.' },
      ],
    },
    features: [
      '320 kbps gapless playback with loudness normalisation, and a Spotify Connect device named "Cadence".',
      'Queue, playlists, albums, artists, podcasts, search, and local files from folders you choose.',
      'Media keys, the Windows media flyout, a tray icon, global hotkeys and an always-on-top mini player.',
    ],
    how: [
      'Playback goes through <a href="https://github.com/librespot-org/librespot" target="_blank" rel="noopener">librespot</a> and your library through the Spotify Web API with your own Client ID (PKCE, no secret), so your access belongs to you. Updates come from Settings, only when you click.',
    ],
    stats: [
      { v: '55–70 MB', l: 'of RAM while playing', s: 'official app: ~300–500 MB' },
      { v: '22 MB', l: 'one exe, no installer' },
      { v: '<1 s', l: 'to start' },
      { v: '320 kbps', l: 'gapless, with normalisation' },
    ],
    outro: 'Free and MIT-licensed. Download <a href="https://github.com/yoshik08/cadence/releases/latest" target="_blank" rel="noopener">the latest release</a>.',
  },
  {
    slug: 'rosint',
    title: 'Rosint',
    year: 2026,
    kind: 'grid',
    featured: true,
    status: 'ship',
    cover: '/assets/projects/rosint.jpg',
    tagline: 'See what a Reddit profile hides.',
    desc: 'A Chrome and Firefox extension that fills a hidden Reddit profile back in with what public archives saved, styled like Reddit\'s own feed.',
    techs: [T.js, T.chrome, T.firefox],
    links: { download: 'https://github.com/yoshik08/ROSINT-Extension/releases/latest', github: 'https://github.com/yoshik08/ROSINT-Extension' },
    actions: [
      { label: 'Get the extension', href: 'https://github.com/yoshik08/ROSINT-Extension/releases/latest', primary: true },
      { label: 'GitHub', href: 'https://github.com/yoshik08/ROSINT-Extension' },
    ],
    hero: { src: '/assets/projects/rosint.jpg', caption: 'A hidden profile filled back in, right where the history would be' },
    intro: [
      'Reddit lets accounts hide their posts and comments. Rosint fills the profile back in with the history that public archives saved. The rows look like Reddit\'s own feed, follow light and dark mode, and sit right where the history would be: no new tab, no search box.',
    ],
    audience: [
      'Anyone who needs context on a Reddit account before replying, trading or trusting it: moderators, researchers and regular readers. It runs in Chrome, Edge, Brave and other Chromium browsers, and in Firefox on desktop and Android.',
    ],
    gallery: {
      title: 'The popup',
      items: [
        { tab: 'Restored', src: '/assets/projects/rosint/restored.webp', narrow: true, text: 'How many posts and comments were restored, how far back they go, and the status of each archive.' },
        { tab: 'Archived', src: '/assets/projects/rosint/archive.webp', narrow: true, text: 'When Reddit can\'t confirm a row right now, it says these are archived copies.' },
        { tab: 'Public', src: '/assets/projects/rosint/public.webp', narrow: true, text: 'A profile that already shows its history gets nothing extra.' },
      ],
    },
    features: [
      '<b>Honest about where rows come from.</b> A header says how many items were restored and whether they were checked against Reddit or are archived copies.',
      '<b>Respects removals.</b> Accounts that asked to be removed are never shown, and if that can\'t be confirmed, nothing is shown.',
      '<b>Fast on revisits.</b> Profiles you opened before paint instantly from a copy kept in your browser.',
      '<b>Quiet Reddit.</b> Signed out, Reddit stops nagging you to sign in or hiding posts behind its age gate. One switch turns it off.',
    ],
    how: [
      'On a profile, the extension checks whether the account hides its history, asks the public archives (Arctic Shift and PullPush) for what they saved, and renders it in place. There are no accounts, no analytics and no tracking.',
    ],
    stats: [
      { v: '0', l: 'trackers or analytics' },
      { v: '2', l: 'public archives behind every lookup' },
      { v: 'Chrome', l: 'and every Chromium browser, 111+' },
      { v: 'Firefox', l: '140+, desktop and Android' },
    ],
    outro: 'Store listings are on the way. Until then, install it from <a href="https://github.com/yoshik08/ROSINT-Extension/releases/latest" target="_blank" rel="noopener">GitHub releases</a>.',
  },
  {
    slug: 'flick',
    title: 'Flick',
    year: 2026,
    kind: 'grid',
    status: 'ship',
    cover: '/assets/projects/flick.jpg',
    tagline: 'Spotlight-style search for Android.',
    desc: 'Swipe in from a bottom corner and the search panel is on screen in about 20 ms, already showing your most-used apps.',
    techs: [T.kotlin, T.android],
    links: { download: 'https://github.com/yoshik08/flick/releases/latest', github: 'https://github.com/yoshik08/flick' },
    actions: [
      { label: 'Download APK', href: 'https://github.com/yoshik08/flick/releases/latest', primary: true },
      { label: 'GitHub', href: 'https://github.com/yoshik08/flick' },
    ],
    hero: { src: '/assets/projects/flick.jpg', caption: 'The panel when it opens, while typing, and as a calculator' },
    intro: [
      'On a Mac you press a key and type the app you want. On Android you dig through a launcher. Flick brings the Spotlight feel to Android: swipe in diagonally from either bottom corner, type, tap or hit Enter, and Flick is gone.',
    ],
    audience: [
      'Android users who launch apps by name and want it to feel instant. Flick is tuned for one phone, the OnePlus Nord 4 (Android 16, 120 Hz), and needs Android 16 on an arm64 device.',
    ],
    gallery: {
      title: 'Three states of the panel',
      items: [
        { tab: 'Open', src: '/assets/projects/flick/open.webp', narrow: true, text: 'Your most-used apps, ready before you type.' },
        { tab: 'Typing', src: '/assets/projects/flick/typing.webp', narrow: true, text: 'Matching apps, and an Ask AI card above the field once you type.' },
        { tab: 'Maths', src: '/assets/projects/flick/calculator.webp', narrow: true, text: 'Type a sum and the answer is the top row. Tap to copy.' },
      ],
      foot: 'Rendered from the real panel code with placeholder icons.',
    },
    features: [
      'Opens from the assistant gesture, so it works over any app.',
      'The highlighted row is always what Enter does, for exactly what is in the field.',
      'Apps open with Android\'s own launch animation, growing out of the icon you touched.',
      'A Status card in Settings shows whether the service is running and how many apps are loaded.',
    ],
    how: [
      'Flick registers as the phone\'s assistant, keeps an index of your apps ready, and draws the panel the moment the gesture fires. A lot of the work went into staying fast when the phone\'s memory guard kills it in the background: restarts reuse the saved index instead of rebuilding it.',
    ],
    stats: [
      { v: '~20 ms', l: 'from swipe to panel on screen' },
      { v: '120 Hz', l: 'tuned for the Nord 4\'s display' },
    ],
    outro: 'Download the APK from <a href="https://github.com/yoshik08/flick/releases/latest" target="_blank" rel="noopener">the latest release</a>.',
  },
  {
    slug: 'gba',
    title: 'GBA',
    year: 2026,
    kind: 'grid',
    status: 'live',
    cover: '/assets/projects/gba.jpg',
    tagline: 'Your Game Boy Advance library, in any browser.',
    desc: 'A GBA emulator in the browser. Your ROMs live privately in Google Drive and your saves follow you to every device.',
    techs: [T.vite, T.js, T.drive],
    links: { site: '/gba', github: 'https://github.com/yoshik08/gba' },
    actions: [
      { label: 'Open GBA', href: '/gba', primary: true },
      { label: 'GitHub', href: 'https://github.com/yoshik08/gba' },
    ],
    hero: { src: '/assets/projects/gba/landing.webp', caption: 'The sign-in page · yoshik.xyz/gba' },
    intro: [
      'Emulators usually tie your games and saves to one machine. GBA runs mGBA compiled to WebAssembly right in the browser, streams your own ROMs from your Google Drive, and keeps saves and save states with your account.',
    ],
    audience: [
      'People who own GBA games and want to keep playing them on a laptop, a phone or someone else\'s computer, picking up exactly where they left off.',
    ],
    gallery: {
      title: 'Library and play',
      items: [
        { tab: 'Library', src: '/assets/projects/gba/library.webp', text: 'Your games with box art, search and filters.' },
        { tab: 'Phone', src: '/assets/projects/gba/phone.webp', text: 'On-screen controls for touch, in landscape.' },
      ],
      foot: 'Screens from the local preview, which runs a test ROM.',
    },
    features: [
      'Google login. ROMs are stored privately in your Google Drive and streamed through the backend only.',
      'In-game saves and save states, kept per Google account.',
      'GameShark and Action Replay cheats, 2× fast-forward and on-screen touch controls.',
      'Installable as an app. Games you\'ve played keep working offline, and offline saves sync when you\'re back.',
    ],
    how: [
      'The emulator core is mGBA compiled to WebAssembly. The page is built with Vite, the backend keeps saves in MongoDB keyed by your Google account, and a service worker caches games for offline play.',
    ],
    outro: 'Sign in at <a href="/gba">yoshik.xyz/gba</a>.',
  },
  {
    slug: 'play',
    title: 'Play',
    year: 2026,
    kind: 'grid',
    status: 'live',
    cover: '/assets/projects/play.jpg',
    tagline: 'A private library for the songs you own.',
    desc: 'Upload once, play anywhere: real search, word-level synced lyrics, liked songs and playlists per Google account.',
    techs: [T.node, T.express, T.mongo, T.js],
    links: { site: '/play', github: 'https://github.com/yoshik08/play-backend' },
    actions: [
      { label: 'Open Play', href: '/play', primary: true },
      { label: 'GitHub', href: 'https://github.com/yoshik08/play-backend' },
    ],
    hero: { src: '/assets/projects/play/landing.webp', caption: 'The sign-in page · yoshik.xyz/play' },
    intro: [
      'Some songs aren\'t on any streaming service: remixes, live sets, old rips. Play is a music player for those. You upload the files once and play them from any browser, with the same polish as a streaming app.',
    ],
    audience: [
      'People with their own music files who want them in one place, synced across devices, with lyrics that follow along.',
    ],
    gallery: {
      title: 'On every screen',
      items: [
        { tab: 'Desktop', src: '/assets/projects/play/landing.webp', text: 'A library, playlists and settings in a sidebar.' },
        { tab: 'Phone', src: '/assets/projects/play/phone.webp', narrow: true, text: 'The same library with a bottom bar on phones.' },
      ],
    },
    features: [
      'Search that matches your uploads to real song names and artwork.',
      'Word-level synced lyrics, falling back to line-level when that\'s all there is.',
      'Liked songs and playlists per Google account, and volume, shuffle and repeat remembered.',
      'Audio cached in the browser for instant replay.',
    ],
    how: [
      'An Express API checks your Google sign-in on every request, stores audio in Google Drive (with MongoDB as a fallback) and streams it in chunks. Search uses Spotify and iTunes for names and artwork only, never audio, and lyrics come from lrcmux with LRCLIB as a fallback.',
    ],
    outro: 'Sign in at <a href="/play">yoshik.xyz/play</a>.',
  },
  {
    slug: 'sportsphere',
    title: 'SportSphere',
    year: 2026,
    kind: 'grid',
    status: 'live',
    cover: '/assets/projects/sportsphere.jpg',
    tagline: 'Book sports venues, programs and coaches.',
    desc: 'A booking platform for sports venues, programs and coaches, with Google login, Razorpay payments and an admin panel.',
    techs: [T.node, T.express, T.mongo, T.razorpay],
    links: { site: '/sportsphere', github: 'https://github.com/yoshik08/DBSE-PROJECT' },
    actions: [
      { label: 'Open SportSphere', href: '/sportsphere', primary: true },
      { label: 'GitHub', href: 'https://github.com/yoshik08/DBSE-PROJECT' },
    ],
    hero: { src: '/assets/projects/sportsphere/landing.webp', caption: 'The home page · yoshik.xyz/sportsphere' },
    intro: [
      'Finding a coaching program, a court and a coach usually means calling around. SportSphere puts sports, programs and venues on one site, so you can pick a sport, see the programs and book a place with an online payment.',
    ],
    audience: [
      'Athletes and parents looking for training, and the academy staff who run the programs and need to see bookings and invoices.',
    ],
    gallery: {
      title: 'Browse and book',
      items: [
        { tab: 'Sports', src: '/assets/projects/sportsphere/sports.webp', text: 'Ten sports, each with its programs.' },
        { tab: 'Venues', src: '/assets/projects/sportsphere/venues.webp', text: 'Venues on a map with directions and booking.' },
      ],
    },
    features: [
      'Google login, programs per sport, memberships and venue booking.',
      'Razorpay payments.',
      'An admin panel with live invoice sync.',
    ],
    how: [
      'A Node and Express backend with MongoDB Atlas behind a static front end.',
    ],
    outro: 'Have a look at <a href="/sportsphere">yoshik.xyz/sportsphere</a>.',
  },
  {
    slug: 'lyrics',
    title: 'Lyrics',
    year: 2026,
    kind: 'mini',
    status: 'live',
    cover: '/assets/projects/lyrics.jpg',
    tagline: 'Synced lyrics for whatever you play on Spotify.',
    desc: 'Connect your Spotify and get synced lyrics for whatever is playing, line by line or word by word, with playback controls.',
    techs: [T.spotify, T.apple, T.js, T.vercel],
    links: { site: '/lyrics', github: 'https://github.com/yoshik08/lyrics' },
    actions: [
      { label: 'Open Lyrics', href: '/lyrics', primary: true },
      { label: 'GitHub', href: 'https://github.com/yoshik08/lyrics' },
    ],
    hero: { src: '/assets/projects/lyrics/karaoke.webp', caption: 'Word-by-word mode on the demo page' },
    intro: [
      'Spotify\'s own lyrics are small and line by line. Lyrics shows them big, synced to what is playing on any of your devices, with a word-by-word mode for songs that have word timings.',
    ],
    audience: [
      'Spotify listeners who want to sing along on a laptop or a TV. Each person connects their own Spotify account.',
    ],
    gallery: {
      title: 'Two steps',
      items: [
        { tab: 'Connect', src: '/assets/projects/lyrics/connect.webp', text: 'One button to connect Spotify.' },
        { tab: 'Sing', src: '/assets/projects/lyrics/karaoke.webp', text: 'Lines light up as the song plays.' },
      ],
    },
    features: [
      'Lined view by default, and a word-by-word karaoke mode one click away.',
      'Playback controls, a sync button and a headphones offset for Bluetooth delay.',
    ],
    how: [
      'Each visitor signs in with Spotify (PKCE). The session lives in an encrypted cookie, and the server refreshes the token when it expires. Lyrics come from the same pipeline as the overlay on this site\'s homepage.',
    ],
    outro: 'Try it at <a href="/lyrics">yoshik.xyz/lyrics</a>.',
  },
  {
    slug: 'engagement',
    title: 'Engagement Predictor',
    year: 2026,
    kind: 'mini',
    status: 'live',
    cover: '/assets/projects/engagement.jpg',
    tagline: 'Train a model on your post data, right in the tab.',
    desc: 'Drop in a CSV of post data and it trains a random forest in your browser. Charts, batch predictions and a playground, with no server and no upload.',
    techs: [T.js, T.chartjs],
    links: { site: '/engagement', github: 'https://github.com/yoshik08/engagement-predictor' },
    actions: [
      { label: 'Open the predictor', href: '/engagement', primary: true },
      { label: 'GitHub', href: 'https://github.com/yoshik08/engagement-predictor' },
    ],
    hero: { src: '/assets/projects/engagement/charts.webp', caption: 'Results after training on the sample data' },
    intro: [
      'Most "what makes a post do well" tools want your data on their server. This one trains a random forest on your CSV inside the browser tab, so your numbers never leave your machine.',
    ],
    audience: [
      'Creators and students who want to see which features of their posts actually go with high engagement.',
    ],
    gallery: {
      title: 'From CSV to predictions',
      items: [
        { tab: 'Data', src: '/assets/projects/engagement/data.webp', text: 'Drop a CSV or load the sample data and check the columns.' },
        { tab: 'Results', src: '/assets/projects/engagement/charts.webp', text: 'Class balance, accuracy, feature importance and a confusion matrix.' },
      ],
    },
    features: [
      'A real random forest trained in the tab, with charts of how it did.',
      'Batch predictions for a whole file, and a playground for one post at a time.',
    ],
    outro: 'Open <a href="/engagement">yoshik.xyz/engagement</a> and press "use sample data".',
  },
  {
    slug: 'geminiswitcher',
    title: 'GeminiSwitcher',
    year: 2026,
    kind: 'mini',
    status: 'ship',
    cover: '/assets/projects/geminiswitcher.jpg',
    tagline: 'A home for the Antigravity CLI with several Google accounts.',
    desc: 'A terminal wrapper for Google\'s Antigravity CLI that juggles several Google AI Pro/Plus accounts and switches when one hits its limit.',
    techs: [T.node, T.ts, T.npm],
    links: { npm: 'https://www.npmjs.com/package/geminiswitcher', github: 'https://github.com/yoshik08/agy-switcher' },
    actions: [
      { label: 'npm install', href: 'https://www.npmjs.com/package/geminiswitcher', primary: true },
      { label: 'GitHub', href: 'https://github.com/yoshik08/agy-switcher' },
    ],
    hero: { src: '/assets/projects/geminiswitcher.jpg', caption: 'npm install -g geminiswitcher' },
    intro: [
      'When you work with Google\'s Antigravity CLI (<code>agy</code>) and hit your plan\'s limit, you\'re stuck until it resets. GeminiSwitcher runs <code>agy</code> for you across several Google AI Pro/Plus accounts, and when one hits its limit it switches to the next and resumes where you left off.',
    ],
    audience: [
      'Developers who use <code>agy</code> with more than one Google account on macOS, Windows or Linux.',
    ],
    code: ['$ npm install -g geminiswitcher', '$ geminiswitcher', '  ◆ geminiswitcher  v2.0.0', '  autoswitch   on · launching agy…'],
    features: [
      'A status bar pinned to the bottom of the terminal with the account in use.',
      'Press <code>/</code> or <code>Ctrl+G</code> for a command palette with fuzzy search.',
      'Tokens stay in your OS keyring. No telemetry.',
    ],
    outro: 'Install it with <code>npm install -g geminiswitcher</code>.',
  },
];
