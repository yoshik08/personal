# yoshik.xyz

Source for [yoshik.xyz](https://yoshik.xyz), my personal site. It is plain HTML, CSS and JS with no build step. Vercel serverless functions in `api/` provide the live data.

## Pages

| Path | What it is |
| --- | --- |
| `/` | Home: projects, stack, contact, live Discord status and a Spotify "now playing" card with synced karaoke lyrics |
| `/play` | Private, uploads-only music library (also served at `play.yoshik.xyz`). See [`play/README.md`](play/README.md) |
| `/type` | Typing test with a global leaderboard |
| `/engagement` | Engagement predictor: drop a CSV and the model runs in your browser |
| `/sportsphere` | SportSphere, a sports subscription landing page |
| `/lyrics-demo` | Per-word lyrics demo |
| `/sexyval` | Redirects to the latest [sexyval](https://github.com/yoshik08/sexyval) release |

The domain sits behind [yoshik-proxy](https://github.com/yoshik08/yoshik-proxy), which sends `/lyrics`, `/attenly`, `/notes`, `/val` and `/gba` to their own Vercel and Cloudflare projects. Everything else is served from here.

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
