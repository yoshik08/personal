# How the site is made

Static HTML, generated and committed. Vercel serves the files as they are.

```sh
node scripts/site/build.mjs            # writes /, /projects, /projects/<slug>, 404, sitemap, js/widths.js
node scripts/site/build.mjs --draft    # the same, but skips projects that are not finished
node scripts/site/serve.mjs            # preview on http://127.0.0.1:7676 (/api goes to the live site)
```

**One rule:** quiet. Plain type at reading size, one film moving at a time, and nothing changes size when it is touched.
The front page is a sentence that reads itself: what has been read is white, what is being read has its colour and its film.

| File | What |
| --- | --- |
| `catalog.mjs` | every project: title, colour, stack, links, order, and the sentence of the front page |
| `work/<slug>.mjs` | the page of a project, put together from the blocks in `kit.mjs`; `.js` and `.css` beside it belong to its demo |
| `kit.mjs` | the blocks: text, film, row, phones, walk, code, facts, demo, embed, wipe |
| `/assets/work/<slug>/` | its films and pictures. `cover` is the thumbnail, `hero` the big one on the page, `embed.jpg` the link preview |
| `/site.css`, `/js/site.js` | everything shared |
| `/js/type.js` | fitting a line to a width; only `/type` uses it |
| `font/` | cuts the two typefaces out of Google Sans Flex, writes the width table and the distance fields |
| `media/rec.mjs` | films interfaces picture by picture, so nothing stutters |
| `media/covers.mjs` | the link previews. Run it after changing a cover |

**A new project:** add it to `catalog.mjs`, film `cover` (960x600, loops) and `hero` (1440x900), write `work/<slug>.mjs`, build, run `covers.mjs <slug>`.
Files under `/assets` are cached for a year; the build puts a fingerprint behind every address, so run it after changing a film.
The ids that `live.js` uses and the lyrics view in `partials/lyrics-overlay.html` stay as they are.
