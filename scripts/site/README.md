# How the site is made

Static HTML, generated and committed. Vercel serves the files as they are.

```sh
node scripts/site/build.mjs            # writes /, /projects, /projects/<slug>, 404, sitemap, js/widths.js
node scripts/site/build.mjs --draft    # the same, but skips projects that are not finished
node scripts/site/serve.mjs            # preview on http://127.0.0.1:7676 (/api goes to the live site)
```

**One rule:** a line is always full. Titles are stretched to the width they get by the font's own width axis, covers in one line trade width, the letters in the hero do the same.

| File | What |
| --- | --- |
| `catalog.mjs` | every project: title as set on the cover, colour, stack, links, order |
| `work/<slug>.mjs` | the page of a project, put together from the blocks in `kit.mjs`; `.js` and `.css` beside it belong to its demo |
| `kit.mjs` | the blocks: text, film, row, phones, walk, code, facts, demo, embed, wipe |
| `/assets/work/<slug>/` | its films and pictures. `cover` is the thumbnail, `hero` the big one on the page, `embed.jpg` the link preview |
| `/site.css`, `/js/site.js` | everything shared |
| `/js/type.js` | fitting a line to a width, from the table of letter widths; never measures the page |
| `/js/room.js` | the hero: one WebGL shader, letters as distance fields, a floor lit by them |
| `font/` | cuts the two typefaces out of Google Sans Flex, writes the width table and the distance fields |
| `media/rec.mjs` | films interfaces picture by picture, so nothing stutters |
| `media/covers.mjs` | `room`: the moving covers in the hero. `embed`: the link previews. Run both after changing a cover |

**A new project:** add it to `catalog.mjs`, film `cover` (960x600, loops) and `hero` (1440x900), write `work/<slug>.mjs`, build, run `covers.mjs embed <slug>`.
Files under `/assets` are cached for a year; the build puts a fingerprint behind every address, so run it after changing a film.
The ids that `live.js` uses and the lyrics view in `partials/lyrics-overlay.html` stay as they are.
