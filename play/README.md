# play

<p align="center"><a href="https://yoshik.xyz/play?try"><img src="docs/play.webp" width="880" alt="A song starts, its words light up on a wall, and its title is dragged like a seek bar"></a></p>

**[yoshik.xyz/play](https://yoshik.xyz/play) is a private library for the songs you own.** Upload once, play on any device,
with the words on the wall as they are sung. [Try it without an account](https://yoshik.xyz/play?try): that library is
made up, songs included.

- **The title is the seek bar.** It is as wide as the screen and bright as far as the song has got. Drag along it.
- **Lyrics find themselves** when a song is added: word by word where a source has that, line by line otherwise, and
  adjustable per song.
- **Queue, shuffle, repeat, favourites, playlists, sleep timer**, media keys, and the last queue back where it was.
- **Offline copies** of what you have played, up to 300 MB.
- **Covers** are matched by name. A song without one gets a drawn cover, always the same.

<p align="center"><img src="docs/queue.webp" width="880" alt="Marking a favourite, opening the queue, moving a song up"></p>

## How it is put together

Static, plain ES modules, no build step; part of the [personal](https://github.com/yoshik08/personal) deployment. The API is
play-backend on Render (songs in Google Drive, everything else in MongoDB).

```
index.html   shell
config.js    API address, Google client id (localhost: ?api=http://localhost:3000)
style.css
js/
  app.js      shell, router, title seek bar, dock, now playing, sleep timer, keyboard
  views.js    songs, favourites, playlists, settings, landing
  player.js   one <audio>, queue, shuffle, repeat, media session, resume
  lyrics.js   the wall (/wall.js) on the clock of the audio element
  demo.js     the made-up library: songs synthesised in the page, answers the API's calls
  fit.js      one line of text exactly as wide as its room
  upload.js   tags, file names, cover matching, review, upload tray
  auth.js     Google sign-in (redirect, state checked), Drive code screen
  library.js  art.js  cache.js  core.js  icons.js
```

`#/` · `#/favourites` · `#/playlists` · `#/playlist/:id` · `#/settings`, and `?try` for the made-up library.

`scripts/mint-drive-token.js` in the backend sends Google back here with `state=drive-mint`; the page shows that code
with a copy button and never spends it as a sign-in.
