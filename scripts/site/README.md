# How the site is made

Static HTML, generated and committed. Vercel serves the files as they are.

```sh
node scripts/site/build.mjs            # writes /, /projects, /projects/<slug>, 404, sitemap, js/widths.js
node scripts/site/build.mjs --draft    # the same, but skips projects that are not finished
node scripts/site/serve.mjs            # preview on http://127.0.0.1:7676 (/api goes to the live site)
```

**Two rules.** Letters are big but never stretched past reading. And nothing that moves is laid out again: covers slide and
show more or less of themselves (`transform`, `clip-path`), one film of the covers plays at a time. The hero is drawn as finely as the screen shows it; a graphics
card that can not keep up gets fewer mirror samples and a smaller floor first (`TIERS` in `room-worker.js`), and only then a coarser picture.

| File | What |
| --- | --- |
| `catalog.mjs` | every project: title as set on the cover, colour, stack, links, order |
| `work/<slug>.mjs` | the page of a project, put together from the blocks in `kit.mjs`; `.js` and `.css` beside it belong to its demo |
| `kit.mjs` | the blocks: text, film, row, phones, walk, code, facts, demo, embed, wipe |
| `/assets/work/<slug>/` | its films and pictures. `cover` is the thumbnail, `hero` the big one on the page, `embed.jpg` the link preview |
| `/site.css`, `/js/site.js` | everything shared |
| `/js/type.js` | fitting a line to a width, from the table of letter widths; never measures the page |
| `/js/room-worker.js`, `/js/room-layout.js`, `/js/room.js` | the hero: drawn in its own thread, in step with the screen; where the letters stand; the links and films on the page |
| `/js/letters.js` | the outlines of the hero's six letters, made by `font/outlines.py`; the graphics card works out their edges from these |
| `/light.js` | the slow light of a cover behind the lyrics, on the front page and in `/play`; without WebGL the blurred cover stays |
| `partials/dot.js` | how one page turns into the next: the dot, the door, and the plain way |
| `font/` | cuts the two typefaces out of Google Sans Flex, writes the width table and the outlines of the hero's letters (`sdf.py` and `/assets/room/letters.png` are the older way, no longer used) |
| `media/rec.mjs` | films interfaces picture by picture, so nothing stutters |
| `media/previews.mjs` | a breath of every picture, written into the page, that stands there until the picture has come. Run it after changing a film or a picture, before the build |
| `media/covers.mjs` | `room`: the moving covers in the hero. `embed`: the link previews. Run both after changing a cover |

**A new project:** add it to `catalog.mjs`, film `cover` (960x600, loops) and `hero` (1440x900), write `work/<slug>.mjs`, build, run `covers.mjs embed <slug>`.
Files under `/assets` are cached for a year; the build puts a fingerprint behind every address, so run it after changing a film.
The ids that `live.js` uses and the lyrics view in `partials/lyrics-overlay.html` stay as they are.
