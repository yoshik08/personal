/* lyrics: the wall (/wall.js), on the clock of the <audio> element. Words where a source times words, lines where it
   only times lines, a plain page to scroll where there is no timing at all. The server finds them and keeps them. */
import { api, esc, motionOK, store, sheet, toast } from "./core.js";
import { player } from "./player.js";

const memo = new Map(); // song id and name → promise
const keyOf = (s) => s.id + "|" + s.name + "|" + (s.artist || "");
function fetchLyrics(song) {
  const k = keyOf(song);
  if (!memo.has(k)) { const p = api.get(`/api/songs/${song.id}/lyrics`, { timeout: 30000 }); p.catch(() => memo.delete(k)); memo.set(k, p); }
  return memo.get(k);
}
/** ask for the next song's words while this one plays */
export const warmLyrics = (song) => { if (song) fetchLyrics(song).catch(() => {}); };

const offsets = store.get("play_lyr", {});
export const offsetOf = (s) => offsets[s.id] || 0;
function setOffset(s, ms) { if (ms) offsets[s.id] = ms; else delete offsets[s.id]; store.set("play_lyr", offsets); }

const toWall = (lines) => lines.map((l, i) => {
  const next = lines[i + 1], w = l.words && l.text.split(/\s+/);
  if (!w || w.length !== l.words.length) return { time: l.time, end: next ? Math.min(next.time, l.time + 7000) : l.time + 6000, text: l.text, gap: l.gap };
  return { time: l.time, gap: l.gap, text: l.text, words: w.map((text, j) => { const start = l.words[j]; let end = l.ends && l.ends[j] > start ? l.ends[j] : l.words[j + 1] ?? start + 500; if (l.words[j + 1] != null) end = Math.min(Math.max(end, start + 40), Math.max(l.words[j + 1], start + 40)); return { text, start, end }; }) };
});

export class LyricsView {
  constructor(host) {
    this.host = host; this.key = null; this.song = null; this.visible = false; this.synced = false; this.last = 0; this.pos = 0; this.snap = true;
    host.innerHTML = `<div class="ly-wall"></div><div class="ly-page" hidden></div>`;
    [this.stage, this.page] = host.children;
    this.wall = window.ykWall.create(this.stage, { reduced: () => !motionOK(), onSeek: (ms) => { player.seekTo((ms - offsetOf(this.song)) / 1000 + 0.01); if (!player.isPlaying) player.play(); this.snap = true; } });
    const tick = (now) => {
      requestAnimationFrame(tick);
      if (!this.visible || !this.synced || document.hidden) { this.last = now; return; }
      const dt = Math.min(100, now - this.last); this.last = now;
      /* currentTime moves in steps in some browsers: count between them, and lean back towards it */
      const real = player.time * 1000;
      this.pos = player.isPlaying && !player.buffering ? this.pos + dt : real;
      const off = real - this.pos; if (Math.abs(off) > 180) { if (Math.abs(off) > 1500) this.snap = true; this.pos = real; } else this.pos += off * 0.12;
      this.wall.update(this.pos + offsetOf(this.song) + 25, dt, this.snap); this.snap = false;
    };
    requestAnimationFrame(tick);
  }
  message(html) { this.synced = false; this.wall.clear(); this.stage.hidden = true; this.page.hidden = false; this.page.className = "ly-page ly-note"; this.page.innerHTML = html; }
  async show(song, again) {
    if (!song) { this.key = null; this.message(""); return; }
    const k = keyOf(song); this.song = song;
    if (this.key === k && !again) return;
    this.key = k; this.message(`<p>Finding the words</p>`);
    let d;
    try { d = await fetchLyrics(song); }
    catch (e) { if (this.key !== k) return; this.message(`<p>The lyrics did not load.</p><button class="btn soft" data-retry>Try again</button>`); this.page.querySelector("button").onclick = () => this.show(song, true); return; }
    if (this.key !== k) return;
    if (d.lines && d.lines.length) { this.page.hidden = true; this.stage.hidden = false; this.wall.set(toWall(d.lines)); this.synced = true; this.snap = true; this.pos = player.time * 1000; }
    else if (d.plain) { this.message(""); this.page.className = "ly-page"; this.page.innerHTML = d.plain.split(/\r?\n/).map((t) => t.trim() ? `<p>${esc(t)}</p>` : "<br>").join(""); this.page.scrollTop = 0; }
    else this.message(`<p>No lyrics for this one.</p>${song.artist ? "" : "<small>Adding the artist’s name helps to find them.</small>"}`);
  }
  setVisible(v) { if (v && !this.visible) this.snap = true; this.visible = v; }
  /** look again on the server, past what it has kept */
  async refind(song) {
    try { await api.post(`/api/songs/${song.id}/lyrics/refresh`); } catch (e) { return toast("The lyrics did not load. Try again in a moment.", { kind: "error" }); }
    memo.delete(keyOf(song)); if (this.song && this.song.id === song.id) this.show(song, true);
  }
}

export function timingSheet(view, s) {
  const s_ = sheet(`<h3 class="sheet-title">Lyrics timing</h3><p class="sheet-text">For “${esc(s.name)}” only.</p>
    <div class="nudge"><button class="btn soft" data-n="-50">Later</button><output></output><button class="btn soft" data-n="50">Earlier</button></div>
    <div class="sheet-actions"><button class="btn ghost" data-find>Look for other lyrics</button><button class="btn primary" data-close>Done</button></div>`, { cls: "narrow clear" });
  const out = s_.el.querySelector("output"), paint = () => { const v = offsetOf(s); out.textContent = v ? `${v > 0 ? "+" : "−"}${Math.abs(v)} ms` : "In time"; };
  s_.el.querySelectorAll("[data-n]").forEach((b) => { b.onclick = () => { setOffset(s, Math.max(-3000, Math.min(3000, offsetOf(s) + +b.dataset.n))); paint(); }; });
  out.onclick = () => { setOffset(s, 0); paint(); };
  s_.el.querySelector("[data-find]").onclick = () => { s_.close(); view.refind(s); };
  paint();
}
