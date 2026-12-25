

<p align="center">
  <img alt="Static site" src="https://img.shields.io/badge/site-static%20HTML%20%C2%B7%20CSS%20%C2%B7%20JS-f5f5f7?style=for-the-badge&labelColor=1c1c1e">
  <img alt="No build step" src="https://img.shields.io/badge/build%20step-none-f5f5f7?style=for-the-badge&labelColor=1c1c1e">
  <img alt="Hosted on Vercel" src="https://img.shields.io/badge/hosted%20on-Vercel-f5f5f7?style=for-the-badge&labelColor=1c1c1e">
</p>

<p align="center">
  <a href="https://yoshik.xyz"><b>Visit yoshik.xyz</b></a>
  &nbsp;·&nbsp;
  <a href="#pages">Pages</a>
  &nbsp;·&nbsp;
  <a href="#api">API</a>
  &nbsp;·&nbsp;
  <a href="#run-locally">Run locally</a>
  &nbsp;·&nbsp;
  <a href="#tests">Tests</a>
</p>

<p align="center"><a href="https://yoshik.xyz"><img src="docs/home.webp" width="880" alt="The front page: one sentence that reads itself, its films, then all projects"></a></p>

**This is the source for [yoshik.xyz](https://yoshik.xyz), my personal site.** It's plain HTML, CSS and JS; the pages are generated once and committed. Vercel serverless functions in `api/` provide the live parts: Discord status, what I'm playing on Spotify with karaoke lyrics, and the typing-test leaderboard.

<table>
  <tr><td><b>Stack</b></td><td>Static HTML, CSS and JS, plus Vercel serverless functions in <code>api/</code></td></tr>
  <tr><td><b>Dependencies</b></td><td>One: the MongoDB driver, for the typing leaderboard</td></tr>
  <tr><td><b>Routing</b></td><td>Behind <a href="https://github.com/yoshik08/yoshik-proxy">yoshik-proxy</a>, which sends <code>/lyrics</code>, <code>/attenly</code>, <code>/notes</code>, <code>/val</code> and <code>/gba</code> to their own projects. Everything else is served from here</td></tr>
</table>

## Pages

| Path | What it is |
| --- | --- |
| `/` | Home: one sentence that reads itself with a film for every phrase, all projects, a typing dare, and the last song played with synced lyrics |
| `/projects` | Every project, each with its own page, films and a demo. How it is made: [`scripts/site/README.md`](scripts/site/README.md) |
| `/play` | A private library for the songs you own; try it without an account (also served at `play.yoshik.xyz`). See [`play/README.md`](play/README.md) |
| `/type` | Fifteen seconds of typing against the ghost of my best run, with a global leaderboard |
| `/lyrics-demo` | Per-word lyrics demo |
| `/sexyval` | Redirects to the latest [SexyVal](https://github.com/yoshik08/sexyval) release |

## Other projects on the domain

| Path | Project |
| --- | --- |
| `/lyrics` | [lyrics](https://github.com/yoshik08/lyrics): any song's words, and karaoke for your Spotify |
| `/attenly` | [Attenly](https://github.com/yoshik08/attenly): KL University attendance without the ERP |
| `/notes` | [notes](https://github.com/yoshik08/yoshik-notes): handwritten notes on an infinite page |
| `/val` | [SexyVal](https://github.com/yoshik08/sexyval)'s web store |
| `/gba` | [gba](https://github.com/yoshik08/gba): a Game Boy Advance emulator in the browser |
| `/play` API | play-backend (a private repo), on Render |

## API

| Route | Does | Env vars |
| --- | --- | --- |
| `GET /api/discord` | Proxies Lanyard so the browser never calls a third party | none |
| `GET /api/now-playing` | Current Spotify track | `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN` |
| `GET /api/lyrics?artist=&title=&duration=&mode=line\|word` | Synced lyrics from three providers in parallel. Hits are edge-cached for an hour, misses for 30 s | `APPLE_DEV_TOKEN`, `APPLE_MEDIA_USER_TOKEN` (optional) |
| `GET/POST /api/type-leaderboard` | Typing-test top 50, one personal best per name | `MONGODB_URI` |

Without its Spotify vars, `/api/now-playing` returns `{}` and the home page hides the card. Without `MONGODB_URI`, the leaderboard returns a 500 error.

## Run locally

```sh
npm install        # only dependency is the MongoDB driver for the leaderboard
npx vercel dev     # serves the static pages and api/ together
```

## Tests

```sh
node --test api/*.test.mjs
```

The tests stub `fetch`, so they need no network access or keys.
