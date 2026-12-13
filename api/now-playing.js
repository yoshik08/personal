// vercel serverless: GET /api/now-playing
// env needed: SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN
let cachedToken = null;
let tokenExpiresAt = 0;
const isrcCache = new Map();

export default async function handler(req, res) {
  const tStart = performance.now();
  res.setHeader("Cache-Control", "no-store");
  const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN } =
    process.env;
  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET || !SPOTIFY_REFRESH_TOKEN) {
    return res.status(200).json({});
  }
  try {
    if (!cachedToken || Date.now() > tokenExpiresAt - 60000) {
      const basic = Buffer.from(
        `${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`
      ).toString("base64");

      const tok = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: {
          Authorization: `Basic ${basic}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: SPOTIFY_REFRESH_TOKEN,
        }),
      });
      const data = await tok.json();
      if (!data.access_token) return res.status(200).json({ transient: true });
      cachedToken = data.access_token;
      tokenExpiresAt = Date.now() + (data.expires_in || 3600) * 1000;
    }
    const auth = { Authorization: `Bearer ${cachedToken}` };

    const pick = async (t, outer) => {
      let isrc = (t.external_ids && t.external_ids.isrc) || null;
      if (!isrc && t.id) {
        if (isrcCache.size > 500) isrcCache.clear();
        if (isrcCache.has(t.id)) {
          isrc = isrcCache.get(t.id);
        } else {
          try {
            const tr = await fetch("https://api.spotify.com/v1/tracks/" + t.id, { headers: auth, cache: "no-store" });
            if (tr.ok) {
              const td = await tr.json();
              if (td.external_ids && td.external_ids.isrc) {
                isrc = td.external_ids.isrc;
              }
            }
          } catch {}
          if (isrc) isrcCache.set(t.id, isrc);
        }
      }
      return {
        trackId: t.id || null,
        title: t.name,
        artist: (t.artists || []).map((a) => a.name).join(", "),
        artists: (t.artists || []).map((a) => ({
          name: a.name,
          url: a.external_urls ? a.external_urls.spotify : null,
        })),
        image: t.album && t.album.images && t.album.images.length
          ? t.album.images[0].url
          : null,
        url: t.external_urls ? t.external_urls.spotify : null,
        progressMs: outer ? outer.progress_ms : null,
        durationMs: t.duration_ms || null,
        isrc
      };
    };

    const spSend = performance.now();
    let now = await fetch(
      "https://api.spotify.com/v1/me/player",
      { headers: auth, cache: "no-store" }
    );
    let spRecv = performance.now();
    
    if (now.status === 401 || now.status === 403) {
      now = await fetch(
        "https://api.spotify.com/v1/me/player/currently-playing",
        { headers: auth, cache: "no-store" }
      );
      spRecv = performance.now();
    }

    if (now.status === 429) {
      return res.status(200).json({ rateLimited: true, retryAfter: +now.headers.get("retry-after") || 10 });
    }
    if (now.status === 401 || now.status === 403) {
      cachedToken = null;
      return res.status(200).json({});
    }
    
    if (now.status === 200) {
      const d = await now.json();
      if (d && d.item) {
        /* resolve the track (may cost an extra isrc lookup) BEFORE stamping the timings:
           measuring first under-reported how long the response was held, which made the
           client place the first sample of a new track late by half that lookup */
        const track = await pick(d.item, d);
        const tOut = performance.now();
        return res.status(200).json({
          playing: d.is_playing,
          timestamp: Date.now(),
          deviceId: d.device ? d.device.id : null,
          deviceType: d.device ? d.device.type : null,
          ...track,
          spotifyTs: d.timestamp || null,
          spotifyRtt: Math.round(spRecv - spSend),
          msSinceSpotifyResponse: Math.round(tOut - spRecv),
          serverHold: Math.round(tOut - tStart),
          serverNow: Date.now()
        });
      }
    }
    // nothing playing right now: fall back to last played
    const recent = await fetch(
      "https://api.spotify.com/v1/me/player/recently-played?limit=1",
      { headers: auth, cache: "no-store" }
    );
    if (recent.status === 429) {
      return res.status(200).json({ rateLimited: true, retryAfter: +recent.headers.get("retry-after") || 10 });
    }
    /* an upstream hiccup is not "nothing played": keep what the client is showing */
    if (!recent.ok) return res.status(200).json({ transient: true });
    const r = await recent.json();
    if (r.items && r.items.length)
      return res.status(200).json({ playing: false, timestamp: Date.now(), ...(await pick(r.items[0].track)) });
    return res.status(200).json({});
  } catch {
    // network blip / upstream error: tell the client to keep what it has instead of showing "nothing playing"
    return res.status(200).json({ transient: true });
  }
}
