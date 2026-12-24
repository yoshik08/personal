/* a library to walk around in without an account. The songs do not exist: they are made here, with the words. Anything
   added stays in this tab and is gone when it closes. It answers the same calls as the server. */
import { api } from "./core.js";

const RATE = 22050;
const SONGS = [
  { name: "Neon Shoreline", artist: "The Night Buses", album: "Last Stop", bpm: 96, root: 45, bars: 20, wave: "sawtooth", scale: [0, 3, 7, 10, 12, 10, 7, 3], words: ["city lights are folding in the water", "every window holds a little sun", "we were never good at going home", "so take the long way round with me", "dance until the stars fall down", "and tell me what the radio said", "I heard your heart before the song", "the morning can wait its turn"] },
  { name: "Spare Key", artist: "Mira Oake", album: "Hallway Songs", bpm: 116, root: 50, bars: 24, wave: "square", scale: [0, 7, 4, 11, 12, 7, 9, 4], words: ["I left a spare key under the stone", "a kettle on, a light in the hall", "you never have to call before you come", "you never have to knock at all", "bring the rain in on your shoes", "bring the weather, bring the news", "there is a chair that knows your name", "and it has missed you just the same"] },
  { name: "Low Tide", artist: "Harbour Lights", album: "Salt", bpm: 74, root: 41, bars: 14, wave: "sine", scale: [0, 5, 7, 12, 14, 12, 7, 5], words: ["the sea went out and left its things", "a bottle, a boot, a length of string", "I walked as far as the water had been", "and found the place where the quiet begins", "low tide, low tide", "nothing here is trying to hide"] },
  { name: "Night Bus", artist: "The Night Buses", album: "Last Stop", bpm: 92, root: 43, bars: 18, wave: "triangle", scale: [0, 3, 7, 10, 12, 15, 12, 7], words: ["last bus, top deck, front seat", "the whole town going by at my feet", "somebody sleeping, somebody singing", "somebody's phone that won't stop ringing", "ding for the next one, I'll stay on", "I like how the city looks when it's gone"] },
  { name: "Paper Moons", artist: "Mira Oake", album: "Hallway Songs", bpm: 104, root: 48, bars: 20, wave: "triangle", scale: [0, 4, 7, 11, 12, 11, 7, 4], words: ["we hung paper moons from the kitchen light", "and called it a sky and called it a night", "you were the captain, I was the sea", "the table was sailing, the table was free", "keep one for the window, keep one for the door", "and one for whoever lived here before"] },
  { name: "Static", artist: "Kilo Hertz", album: "", bpm: 128, root: 38, bars: 28, wave: "square", scale: [0, 0, 12, 0, 7, 0, 10, 3], words: null },
];
const lenOf = (s) => s.bars * 240 / s.bpm;

function timed(s) {
  if (!s.words) return [];
  const span = (lenOf(s) - 6) / s.words.length;
  return s.words.map((text, i) => {
    const w = text.split(" "), total = w.reduce((a, x) => a + x.length + 2, 0), room = Math.min(span - 0.6, 3.4) * 1000;
    let t = (3 + i * span) * 1000;
    const time = Math.round(t), words = [], ends = [];
    w.forEach((x) => { const d = room * (x.length + 2) / total; words.push(Math.round(t)); ends.push(Math.round(t + d * 0.94)); t += d; });
    return { time, text, words, ends, gap: i === 4 };
  });
}
async function render(s) {
  const ac = new OfflineAudioContext(1, Math.ceil(lenOf(s) * RATE), RATE), d = 30 / s.bpm, out = ac.createDynamicsCompressor();
  out.connect(ac.destination);
  const note = (midi, at, dur, type, vol, cut = 6000) => {
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = type; o.frequency.value = 440 * 2 ** ((midi - 69) / 12); f.type = "lowpass"; f.frequency.value = cut;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, at + dur);
    o.connect(f).connect(g).connect(out); o.start(at); o.stop(at + dur + 0.02);
  };
  const steps = s.bars * 8;
  for (let n = 0; n < steps; n++) {
    const at = n * d, bar = Math.floor(n / 8), lift = [0, 0, -4, -2][bar % 4], full = bar > 1 && bar < s.bars - 1;
    if (n % 8 === 0) [0, 7, 12, 15 - (s.scale.includes(4) ? -1 : 0)].forEach((k) => note(s.root + 12 + lift + k, at, d * 8.4, "sawtooth", 0.035, 900));
    if (n % 8 === 0 || n % 8 === 5) note(s.root - 12 + lift, at, d * 3, "triangle", 0.34, 700);
    if (full && n % 4 === 0) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.11); g.gain.setValueAtTime(0.55, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.24); o.connect(g).connect(out); o.start(at); o.stop(at + 0.26); }
    note(s.root + 24 + lift + s.scale[(n + bar) % 8], at, d * 1.9, s.wave, s.wave === "square" || s.wave === "sawtooth" ? 0.045 : 0.12, 2400);
  }
  const b = (await ac.startRendering()).getChannelData(0), v = new DataView(new ArrayBuffer(44 + b.length * 2)), str = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF"); v.setUint32(4, 36 + b.length * 2, true); str(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, b.length * 2, true);
  for (let i = 0; i < b.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, b[i])) * 32000, true);
  return new Blob([v], { type: "audio/wav" });
}

const hex = (n) => (0xd3a0 + n).toString(16).padStart(24, "0");
let songs, lists, blobs, n;
function reset() {
  n = 0; blobs = new Map();
  songs = SONGS.map((s, i) => ({ id: hex(n++), name: s.name, artist: s.artist, album: s.album, artworkUrl: "", duration: lenOf(s), mimeType: "audio/wav", plays: 9 - i, liked: i === 0 || i === 2, lastPlayedAt: i < 4 ? new Date(Date.now() - i * 5e6).toISOString() : null, createdAt: new Date(Date.now() - i * 864e5).toISOString(), _s: s }));
  lists = [{ id: hex(500), name: "Late", ids: [songs[0].id, songs[3].id, songs[2].id] }];
}
const strip = ({ _s, _blob, ...s }) => ({ ...s });
const card = (p) => ({ id: p.id, name: p.name, songCount: p.ids.length, covers: p.ids.slice(0, 4).map((id) => songs.find((s) => s.id === id)).filter(Boolean).map((s) => ({ id: s.id, name: s.name, art: s.artworkUrl })) });
const no = (status, m) => Object.assign(new Error(m), { status });

const real = { call: api.call };
export const demo = {
  on: false,
  enter() {
    if (this.on) return; this.on = true; reset();
    api.demo = this; api.call = (path, o = {}) => this.answer(path, o);
    this.blob(songs[0].id); // the first one is ready before it is asked for
  },
  leave() { if (!this.on) return; this.on = false; api.demo = null; api.call = real.call; },
  blob(id) {
    const s = songs.find((x) => x.id === id);
    if (!s) return Promise.resolve(null);
    if (!blobs.has(id)) blobs.set(id, s._blob ? Promise.resolve(s._blob) : render(s._s));
    return blobs.get(id);
  },
  async upload(form, progress) {
    for (let p = 0.2; p <= 1; p += 0.2) { progress && progress(p); await new Promise((r) => setTimeout(r, 60)); }
    const s = { id: hex(n++), name: form.get("name"), artist: form.get("artist") || "", album: form.get("album") || "", artworkUrl: form.get("artworkUrl") || "", duration: +form.get("duration") || 0, plays: 0, liked: false, lastPlayedAt: null, createdAt: new Date().toISOString(), _blob: form.get("audio") };
    songs.unshift(s); return strip(s);
  },
  async answer(path, { method = "GET", body } = {}) {
    const [p] = path.split("?"), m = p.match(/^\/api\/(songs|playlists)(?:\/([^/]+))?(?:\/([^/]+))?(?:\/([^/]+))?$/);
    if (p === "/api/search") return real.call.call(api, path);
    if (!m) return {};
    const [, kind, id, sub, subId] = m;
    if (kind === "songs") {
      if (!id) return { songs: songs.map(strip) };
      const s = songs.find((x) => x.id === id); if (!s) throw no(404, "not found");
      if (sub === "lyrics" && method === "GET") {
        if (s._s) return s._s.words ? { source: "this page", wordSync: true, lines: timed(s._s) } : { source: "none", lines: [] };
        return real.call.call(api, `/api/lyrics?artist=${encodeURIComponent(s.artist)}&title=${encodeURIComponent(s.name)}&duration=${Math.round(s.duration)}`);
      }
      if (method === "PATCH") { Object.assign(s, body); return strip(s); }
      if (method === "DELETE") { songs = songs.filter((x) => x !== s); lists.forEach((l) => { l.ids = l.ids.filter((x) => x !== id); }); }
      return { ok: true };
    }
    if (!id) { if (method === "POST") { const l = { id: hex(500 + ++n), name: body.name || "New playlist", ids: [] }; lists.unshift(l); return card(l); } return { playlists: lists.map(card) }; }
    const l = lists.find((x) => x.id === id); if (!l) throw no(404, "not found");
    if (sub === "songs") { if (method === "POST" && !l.ids.includes(body.songId)) l.ids.push(body.songId); if (method === "DELETE") l.ids = l.ids.filter((x) => x !== subId); return { ok: true }; }
    if (method === "PATCH") l.name = body.name; if (method === "DELETE") lists = lists.filter((x) => x !== l);
    return { ...card(l), songs: l.ids.map((x) => songs.find((s) => s.id === x)).filter(Boolean).map(strip) };
  },
};
