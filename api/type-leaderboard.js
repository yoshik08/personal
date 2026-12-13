// vercel serverless: /api/type-leaderboard
// global typing-test leaderboard backed by mongodb.
// one row per name — only a personal best overwrites the stored score.
// GET  -> { scores: [{ name, wpm, acc, ts }] } (top 50 by wpm)
// POST -> { name, wpm, acc } stores iff it beats the name's best
// env needed: MONGODB_URI
import { MongoClient } from "mongodb";

let client = null;
let indexed = false;

async function col() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("missing MONGODB_URI");
  if (!client) {
    client = new MongoClient(uri, { maxPoolSize: 5 });
    await client.connect();
  }
  const c = client.db("yoshikxyz").collection("type_scores");
  if (!indexed) {
    await c.createIndex({ name: 1 }, { unique: true }).catch(() => {});
    await c.createIndex({ wpm: -1 }).catch(() => {});
    indexed = true;
  }
  return c;
}

function cleanName(raw) {
  return String(raw || "")
    .toLowerCase()
    .slice(0, 16)
    .replace(/[^a-z0-9 _-]/g, "")
    .trim();
}

const ipMap = new Map();
const RATE_MS = 10000;

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD" && req.method !== "POST") {
    res.setHeader("Allow", "GET, HEAD, POST");
    return res.status(405).json({ error: "method not allowed" });
  }
  try {
    const c = await col();

    if (req.method === "POST") {
      /* x-forwarded-for can be a list ("client, proxy1, ..."): the client is the first entry */
      const ip = String(req.headers["x-forwarded-for"] || (req.socket && req.socket.remoteAddress) || "unknown")
        .split(",")[0].trim();
      const now = Date.now();
      if (ipMap.has(ip) && now - ipMap.get(ip) < RATE_MS) {
        return res.status(429).json({ error: "rate limited" });
      }
      ipMap.set(ip, now);
      /* evict only expired entries; clearing the whole map reset everyone's limit at once */
      if (ipMap.size > 1000) for (const [k, t] of ipMap) if (now - t >= RATE_MS) ipMap.delete(k);

      const body = req.body || {};
      const name = cleanName(body.name);
      const wpm = Math.round(Number(body.wpm));
      const acc = Math.round(Number(body.acc));
      if (!name || !(wpm >= 0 && wpm <= 250) || !(acc >= 0 && acc <= 100))
        return res.status(400).json({ error: "bad score" });
      /* atomic: only matches a row with a lower score (or none). a read-then-write here let two
         concurrent submissions overwrite a personal best with the slower run */
      try {
        const r = await c.updateOne(
          { name, wpm: { $lt: wpm } },
          { $set: { name, wpm, acc, ts: Date.now() } },
          { upsert: true }
        );
        return res.status(200).json({ ok: true, best: r.modifiedCount > 0 || r.upsertedCount > 0 });
      } catch (e) {
        /* the name exists with an equal or better score: the upsert hits the unique index */
        if (e && e.code === 11000) return res.status(200).json({ ok: true, best: false });
        throw e;
      }
    }

    /* dedupe by name as a safety net — best score per name wins */
    const scores = await c
      .aggregate([
        { $sort: { wpm: -1 } },
        {
          $group: {
            _id: "$name",
            wpm: { $first: "$wpm" },
            acc: { $first: "$acc" },
            ts: { $first: "$ts" },
          },
        },
        { $sort: { wpm: -1 } },
        { $limit: 50 },
        { $project: { _id: 0, name: "$_id", wpm: 1, acc: 1, ts: 1 } },
      ])
      .toArray();
    res.setHeader("Cache-Control", "s-maxage=30, stale-while-revalidate=120");
    return res.status(200).json({ scores });
  } catch (e) {
    return res.status(500).json({ error: "leaderboard unavailable" });
  }
}
