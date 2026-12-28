/* ============================================================
   yoshik — live widgets: spotify now-playing, synced lyrics +
   karaoke overlay, discord presence. (trimmed from the old
   script.js; no cursor / canvas / palette stuff anymore)
   ============================================================ */
(function () {
  "use strict";

  var DISCORD_ID = "746561388612157460";
  var DISCORD_USERNAME = "yoshik08";

  var root = document.documentElement;
  var motionOK = function () { return !window.matchMedia("(prefers-reduced-motion: reduce)").matches; };

  /* ---------- rAF loop watchdog ----------
     stamps every animation loop each frame. if a loop flatlines
     (dead chain after a tab switch, stray exception), the watchdog
     at the bottom restarts it. restarts are generation-guarded so
     a living loop can never double up. */
  var loopState = {};
  function loopTick(key) {
    var st = loopState[key] || (loopState[key] = { gen: 0, last: 0 });
    st.last = performance.now();
  }
  function loopGen(key) {
    var st = loopState[key] || (loopState[key] = { gen: 0, last: 0 });
    return st.gen;
  }
  function bumpLoop(key) {
    var st = loopState[key] || (loopState[key] = { gen: 0, last: 0 });
    st.gen++;
  }
  var startFxLoop = null; /* assigned by the fx module below */

  /* ---------- 10b. playback clock ----------
     Local high-resolution estimate of Spotify playback position.
     The server polls Spotify ~every 5s; each response is an anchor
     { progressMs, timestamp, isPlaying }. Between anchors the browser
     advances a monotonic performance.now() clock. Each new anchor only
     corrects drift: tiny drift is ignored, moderate drift is absorbed
     gradually over ~5s (no visible jump), large drift/seek hard-resets. */
/* core math, pasted into script.js section 10b (ES5) */
var SYNC = { POLL_MS: 3500, OPEN_POLL_MS: 2000,
             SNAP_MS: 450, IGNORE_MS: 8, SLEW_MS: 700, WINDOW: 12 };
function createPlaybackClock(nowFn) {
  nowFn = nowFn || function () { return performance.now(); };
  var baseMs = 0, basePerf = 0, playing = false, corrMs = 0, corrStart = 0;
  function get(now) {
    var pos = baseMs + (playing ? now - basePerf : 0);
    if (corrMs) { var e = now - corrStart; if (e >= SYNC.SLEW_MS) corrMs = 0; else { var q = 1 - e / SYNC.SLEW_MS; pos += corrMs * q * q; } }
    return pos;
  }
  return {
    getProgressMs: function () { return get(nowFn()); },
    isPlaying: function () { return playing; },
    hardSet: function (posMs, atPerf, isPlaying) {
      var now = nowFn(); playing = !!isPlaying;
      baseMs = posMs + (playing ? now - atPerf : 0); basePerf = now; corrMs = 0;
    },
    correct: function (targetNowMs) {           /* target already projected to nowFn() */
      var now = nowFn(), shown = get(now), drift = targetNowMs - shown, ad = Math.abs(drift);
      if (ad < SYNC.IGNORE_MS) return "ignore";
      baseMs = targetNowMs; basePerf = now;
      if (ad > SYNC.SNAP_MS) { corrMs = 0; return "snap"; }
      corrMs = shown - targetNowMs; corrStart = now; return "slew";
    }
  };
}
/* one now-playing response -> position estimate at arrival time */
function sampleFrom(d, tSend, tArrive) {
  var rtt = tArrive - tSend, hasT = d.spotifyRtt != null && d.serverHold != null;
  var net = hasT ? Math.max(0, rtt - d.serverHold) / 2 : rtt / 2;
  var age = hasT ? d.spotifyRtt / 2 + d.msSinceSpotifyResponse + net : rtt / 2;
  return { pos: (d.progressMs || 0) + (d.playing ? age : 0), at: tArrive, rtt: rtt,
           unc: hasT ? d.spotifyRtt / 2 + net : rtt / 2, d: d };
}
/* freshest-sample envelope: Spotify's progress_ms is only ever stale (late), never early,
   so among recent good samples the one projecting furthest is the least stale */
  function envelopeTarget(win, now) {
    var minUnc = Infinity, est = [], i;
    for (i = 0; i < win.length; i++) minUnc = Math.min(minUnc, win[i].unc);
    for (i = 0; i < win.length; i++) if (win[i].unc <= 2 * minUnc + 20) est.push(win[i].pos + (now - win[i].at));
    est.sort(function (a, b) { return b - a; });
    /* with enough samples, the two freshest are averaged so that one odd answer can not pull the clock ahead */
    return est.length >= 5 ? (est[0] + est[1]) / 2 : est[0];
  }

  /* lyric index lookup: advance forward from the hint when playing normally
     (O(1) amortized), binary search when seeking backward */
  function findLyricIndex(lines, pos, hint) {
    var n = lines.length, i;
    if (!n) return -1;
    i = hint < 0 ? 0 : hint >= n ? n - 1 : hint;
    if (pos >= lines[i].time) {
      while (i + 1 < n && lines[i + 1].time <= pos) i++;
      return i;
    }
    var lo = 0, hi = n - 1, ans = -1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (lines[mid].time <= pos) { ans = mid; lo = mid + 1; }
      else hi = mid - 1;
    }
    return ans;
  }

  /* ---------- 11. spotify ---------- */
  var spTrack = document.getElementById("spTrack"),
      spArtist = document.getElementById("spArtist"),
      spArt = document.getElementById("spArt"),
      spProg = document.getElementById("spProg"),
      spDot = document.getElementById("spDot"),
      spHeroLink = document.getElementById("spHeroLink"),
      spHeroArtists = document.getElementById("spHeroArtists"),
      spLabel = document.getElementById("spLabel"),
      lyricsBtn = document.getElementById("lyricsBtn");
  var spState = { key: null, title: null, artist: "", artists: [], trackUrl: null, image: null, playing: false, progressMs: null, durationMs: null };
  var playbackClock = createPlaybackClock();
  function renderHeroArtists(list) {
    spHeroArtists.textContent = "";
    if (!list || !list.length) return;
    spHeroArtists.appendChild(document.createTextNode(" — "));
    list.slice(0, 2).forEach(function (a, i) {
      if (i > 0) spHeroArtists.appendChild(document.createTextNode(", "));
      var link = document.createElement("a");
      link.textContent = a.name;
      if (a.url) {
        link.href = a.url;
        link.target = "_blank";
        link.rel = "noopener";
      }
      spHeroArtists.appendChild(link);
    });
    if (list.length > 2) spHeroArtists.appendChild(document.createTextNode(", …"));
  }

  var itunesArtCache = new Map();
  function upgradeArtwork(title, artist, trackId, fallback, callback) {
    var key = trackId || (title + " :: " + artist);
    if (itunesArtCache.has(key)) return callback(itunesArtCache.get(key));
    var term = encodeURIComponent(title + " " + artist.split(",")[0]);
    fetch("https://itunes.apple.com/search?term=" + term + "&entity=song&limit=1")
      .then(function(r) { return r.json(); })
      .then(function(data) {
        var highRes = fallback;
        if (data.results && data.results.length > 0) {
          var res = data.results[0];
          var a1 = res.artistName.toLowerCase();
          var a2 = artist.split(",")[0].toLowerCase().trim();
          if (a1.indexOf(a2) !== -1 || a2.indexOf(a1) !== -1) {
            highRes = res.artworkUrl100.replace("100x100bb", "1500x1500bb");
          }
        }
        itunesArtCache.set(key, highRes);
        callback(highRes);
      })
      .catch(function() {
        itunesArtCache.set(key, fallback);
        callback(fallback);
      });
  }

  /* quoted so a url with spaces, quotes or parentheses can't break (or inject into) the declaration */
  function cssUrl(u) { return 'url("' + String(u).replace(/["\\\n]/g, encodeURIComponent) + '")'; }

  function renderSpotify(d) {
    var title = d && d.title ? d.title : null;
    var artist = d && d.artist ? d.artist : "";
    var live = !!(d && d.playing);
    if (!title) {
      spTrack.textContent = "nothing playing rn";
      spArtist.textContent = "quiet mode";
      spHeroLink.textContent = "quiet rn";
      spHeroLink.removeAttribute("href");
      spHeroArtists.textContent = "";
      spLabel.textContent = "last played —";
      spDot.classList.remove("on");
      spArt.style.backgroundImage = ""; spArt.textContent = "♪"; /* don't leave the last cover up */
      var ab = document.getElementById("audioBars");
      if (ab) ab.classList.add("paused");
      lyricsBtn.style.display = "none";
      spState = { key: null, title: null, artist: "", artists: [], trackUrl: null, image: null, playing: false, progressMs: null, durationMs: null, deviceId: null, deviceType: null };
      playbackClock.hardSet(0, performance.now(), false);
      return;
    }
    spTrack.textContent = title;
    spArtist.textContent = (live ? "" : "last: ") + artist;
    spHeroLink.textContent = title;
    if (d.url) spHeroLink.setAttribute("href", d.url); else spHeroLink.removeAttribute("href");
    renderHeroArtists(d.artists);
    spLabel.textContent = live ? "now playing —" : "last played —";
    spDot.classList.toggle("on", live);
    var audioBars = document.getElementById("audioBars");
    if (audioBars) audioBars.classList.toggle("paused", !live);
    if (d.image) { spArt.style.backgroundImage = cssUrl(d.image); spArt.textContent = ""; }
    lyricsBtn.style.display = "";
    
    var key = d.trackId || (title + " :: " + artist);
    var isNewTrack = spState.key !== key;
    spState.key = key;
    spState.title = title;
    spState.artist = artist;
    spState.artists = d.artists || [];
    spState.trackUrl = d.url || null;
    spState.image = d.image || null;
    spState.playing = live;
    spState.progressMs = d.progressMs;
    spState.durationMs = d.durationMs;
    spState.isrc = d.isrc || null;

    /* decide this before deviceId is overwritten below (it was compared after, so it never fired) */
    var deviceChanged = !!(d && d.deviceId && d.deviceId !== spState.deviceId);
    if (deviceChanged) {
      spState.deviceId = d.deviceId;
      spState.deviceType = d.deviceType || "Device";
    } else if (d && !d.deviceId) {
      spState.deviceId = null;
      spState.deviceType = null;
    }

    if (isNewTrack || deviceChanged) {
      try {
        var savedLyr = lsInt("lLead:" + key, null);
        lTrackHasCustomLead = savedLyr !== null;
        lyrLeadMs = lTrackHasCustomLead ? savedLyr : 0;
        var savedK = lsInt("kLead:" + key, null);
        kTrackHasCustomLead = savedK !== null;
        kLeadMs = kTrackHasCustomLead ? savedK : autoKLead(key);
      } catch (e) {}
      if (typeof updateSyncLabel !== "undefined") updateSyncLabel();
    }

    if (document.getElementById("lyricsOverlay") && document.getElementById("lyricsOverlay").classList.contains("open")) {
      setLyricsHeader();
      if (isNewTrack) {
        kSnapNext = true;
        
        lyrActiveIdx = -1;
        kActiveIdx = -1;
        lyrRenderedKey = null;
        if (lyrStore.has(key)) {
          renderLyrEntry(key, d.durationMs);
        } else if (!lyrInflight[key]) {
          fetchLyrics(title, artist, d.durationMs);
        }
      }
    }

    if (d.image) {
      upgradeArtwork(title, artist, key, d.image, function(bestImg) {
        if (spState.key === key) {
          spState.image = bestImg;
          spArt.style.backgroundImage = cssUrl(bestImg);
          if (document.getElementById("lyricsOverlay").classList.contains("open")) {
            setLyricsHeader();
          }
        }
      });
    }
  }

  var spPollTimer = null, spInflight = false, spWin = [], spEpoch = null, spClockKey = null;
  var spLastActivity = 0;
  function scheduleNext(ms) {
    if (spPollTimer) clearTimeout(spPollTimer);
    if (document.hidden) return;
    var delay = ms != null ? ms : ((lyricsOverlay && lyricsOverlay.classList.contains("open")) ? SYNC.OPEN_POLL_MS : SYNC.POLL_MS);
    var now = performance.now();
    if (now - spLastActivity < 4000) delay = 700;
    else if (spState.playing && spState.durationMs && playbackClock.getProgressMs() >= spState.durationMs - 3000) delay = 500;
    spPollTimer = setTimeout(function() { pollSpotify(false); }, delay);
  }
  function pollSpotify(hardSync, doneCb) {
    if (spInflight) {
      if (doneCb) doneCb();
      return;
    }
    spInflight = true;
    if (spPollTimer) { clearTimeout(spPollTimer); spPollTimer = null; }
    var tSend = performance.now();
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var abortTimer = ctrl ? setTimeout(function() { ctrl.abort(); }, 6000) : null;
    fetch("/api/now-playing", { cache: "no-store", signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        if (abortTimer) clearTimeout(abortTimer);
        var tArr = performance.now();
        return r.json().then(function(d) { return {d: d, tSend: tSend, tArr: tArr}; });
      })
      .then(function (res) {
        spInflight = false;
        handleSample(res.d, res.tSend, res.tArr, hardSync);
        if (doneCb) doneCb();
      })
      .catch(function () {
        if (abortTimer) clearTimeout(abortTimer);
        spInflight = false;
        scheduleNext();
        if (doneCb) doneCb();
      });
  }
  function applySample(s, hard) {
    if (!s.d || !s.d.title) {
      playbackClock.hardSet(0, performance.now(), false);
      spClockKey = null;
      spWin = [];
      return "stop";
    }
    var key = s.d.trackId || (s.d.title + " :: " + s.d.artist);
    /* spotify's `timestamp` is the moment of the last playback state change (play, pause, skip,
       scrub). it stays fixed during normal playback (measured on this account: one value across 60s),
       so when it moves, every older sample describes a timeline that no longer exists. dropping them
       is what makes a short backward scrub land: before, a < 2s scrub back was not seen as a seek and
       the newest-sample envelope kept lyrics running ahead by the scrub for ~6s. */
    var epoch = key + "|" + !!s.d.playing + "|" + (s.d.spotifyTs || "");
    var newTrack = key !== spClockKey;
    var stateChanged = spEpoch !== null && epoch !== spEpoch;
    spClockKey = key;
    if (hard || newTrack || stateChanged || !s.d.playing || !playbackClock.isPlaying()) {
      playbackClock.hardSet(s.pos, s.at, !!s.d.playing);
      spWin = s.d.playing ? [s] : [];
      spEpoch = epoch;
      return newTrack ? "newtrack" : stateChanged ? "state" : "reset";
    }
    spWin.push(s);
    if (spWin.length > SYNC.WINDOW) spWin.shift();
    var now = performance.now();
    return playbackClock.correct(envelopeTarget(spWin, now));
  }
  function handleSample(d, tSend, tArr, hardSync) {
    if (!d) { scheduleNext(); return; }
    if (d.rateLimited) { scheduleNext(Math.max(6000, (d.retryAfter || 6) * 1000)); return; }
    if (d.transient) { scheduleNext(4000); return; } /* keep the current track + lyrics on screen */
    var s = sampleFrom(d, tSend, tArr);
    var key = d.trackId || (d.title ? (d.title + " :: " + d.artist) : null);
    var isNewTrack = key !== spClockKey;
    var curPos = playbackClock.getProgressMs();
    var seeked = Math.abs(s.pos - curPos) > 2000;
    var _hard = !!(hardSync || isNewTrack || seeked);
    if (_hard) spLastActivity = performance.now();
    renderSpotify(d);
    /* after a state change during playback (scrub, resume), poll quickly for a few seconds so the
       sample window refills fast; not while paused, and not for ordinary corrections */
    var applied = applySample(s, _hard);
    if (!_hard && applied === "state" && d.playing) spLastActivity = performance.now();
    scheduleNext();
  }
  /* coming back to the tab is a normal (soft) poll: a pause/skip/scrub made while away arrives as
     a new spotify timestamp and resets the clock by itself. the old hard reset threw away the
     sample history and made the lyrics step back ~100ms on every alt-tab. long absences still
     start clean (buffering stalls while away don't always move the timestamp). */
  var spHiddenAt = 0;
  document.addEventListener("visibilitychange", function() {
    if (document.hidden) { spHiddenAt = performance.now(); return; }
    pollSpotify(performance.now() - spHiddenAt > 30000);
  });
  window.addEventListener("focus", function() {
    if (!document.hidden) {
      pollSpotify(false);
    }
  });
  pollSpotify(true);

  /* ---------- 11b. synced lyrics overlay (verci-style) + karaoke ---------- */
  var lyricsOverlay = document.getElementById("lyricsOverlay"),
      lyricsBg = document.getElementById("lyricsBg"),
      lyricsLines = document.getElementById("lyricsLines"),
      lyricsHint = document.getElementById("lyricsHint"),
      lyricsTitle = document.getElementById("lyricsTitle"),
      lyricsArtist = document.getElementById("lyricsArtist"),
      lyricsArt = document.getElementById("lyricsArt"),
      lyricsProg = document.getElementById("lyricsProg"),
      karaokeToggle = document.getElementById("karaokeToggle"),
      lyricsClassicView = document.getElementById("lyricsClassicView"),
      lyricsKaraokeView = document.getElementById("lyricsKaraokeView"),
      kTopCover = document.getElementById("kTopCover"),
      kTopTitle = document.getElementById("kTopTitle"),
      kTopArtist = document.getElementById("kTopArtist"),
      kTopProg = document.getElementById("kTopProg"),
      karaokeStage = document.getElementById("karaokeStage"),
      kTapeCol = document.getElementById("kTapeCol");

  var EMOJI_MAP = {
  yeah:"🔥",yea:"🔥",yuh:"🔥",ayy:"🙌",ay:"🙌",aye:"🙌",woo:"🥳",skrrt:"🏎️",skrt:"🏎️",brr:"🥶",bet:"🤝",facts:"💯",fax:"💯",
  deadass:"💯",forreal:"💯",hundred:"💯",perfect:"💯",fire:"🔥",lit:"🔥",flame:"🔥",flames:"🔥",burn:"🔥",blaze:"🔥",hot:"🥵",
  heat:"🥵",sauce:"🥫",spicy:"🌶️",pepper:"🌶️",gas:"⛽",fuel:"⛽",valid:"✅",slay:"💅",slaps:"🔊",banger:"🔊",bop:"🎶",vibe:"🌈",
  vibes:"🌈",mood:"🌈",energy:"⚡",aura:"✨",rizz:"😏",swag:"😎",swagger:"😎",drip:"💧",drippy:"💧",wet:"💦",splash:"💦",
  flex:"💪",flexin:"💪",stunt:"😎",stuntin:"😎",style:"🕶️",fly:"🕊️",fresh:"🆕",clean:"🧼",icy:"🧊",ice:"🧊",frozen:"🧊",
  freeze:"🧊",cold:"🥶",chill:"🧊",cool:"😎",shades:"🕶️",glasses:"🕶️",sunglasses:"🕶️",money:"💸",cash:"💵",bands:"💵",
  band:"💵",racks:"💰",rack:"💰",stack:"💰",stacks:"💰",bread:"🍞",cheese:"🧀",cheddar:"🧀",paper:"📄",guap:"💰",bag:"💰",
  bags:"💰",bankroll:"💰",bank:"🏦",vault:"🏦",safe:"🔐",rich:"🤑",wealthy:"🤑",millionaire:"🤑",billionaire:"🤑",million:"🤑",
  millions:"🤑",billion:"🤑",ticket:"🎟️",dollar:"💲",dollars:"💲",dime:"🪙",penny:"🪙",coin:"🪙",coins:"🪙",crypto:"🪙",
  bitcoin:"🪙",paid:"💰",check:"💳",cheque:"💳",debt:"📉",broke:"📉",poor:"📉",profit:"📈",stocks:"📈",invest:"📈",hustle:"💼",
  grind:"⚙️",grindin:"⚙️",work:"💼",job:"💼",business:"💼",deal:"🤝",boss:"😎",ceo:"👔",suit:"👔",shop:"🛍️",shopping:"🛍️",
  mall:"🛍️",spend:"💸",spent:"💸",blow:"💸",tip:"💵",price:"🏷️",cost:"🏷️",expensive:"💎",cheap:"🏷️",luxury:"💎",
  designer:"👜",gucci:"👜",prada:"👜",louis:"👜",fendi:"👜",dior:"👜",chanel:"👜",versace:"👜",balenciaga:"👟",purse:"👜",
  wallet:"👛",diamond:"💎",diamonds:"💎",gem:"💎",jewel:"💎",jewelry:"💎",bling:"💎",chain:"⛓️",chains:"⛓️",necklace:"📿",
  pendant:"📿",rings:"💍",rolex:"⌚",watch:"⌚",wrist:"⌚",patek:"⌚",gold:"🥇",golden:"🥇",silver:"🥈",platinum:"💿",
  plaque:"💿",grammy:"🏆",award:"🏆",trophy:"🏆",medal:"🏅",crown:"👑",throne:"👑",king:"👑",kings:"👑",queen:"👸",prince:"🤴",
  princess:"👸",royal:"👑",goat:"🐐",legend:"🏆",legendary:"🏆",icon:"⭐",star:"⭐",superstar:"🌟",famous:"🌟",fame:"🌟",
  celebrity:"🌟",spotlight:"🔦",camera:"📸",cameras:"📸",paparazzi:"📸",photo:"📸",pic:"📸",selfie:"🤳",picture:"🖼️",
  frame:"🖼️",win:"🏆",winning:"🏆",winner:"🏆",won:"🏆",champion:"🏆",champ:"🏆",best:"🥇",greatest:"🐐",loser:"📉",player:"🎮",
  mvp:"🏆",goal:"🥅",aim:"🎯",target:"🎯",car:"🏎️",cars:"🚘",whip:"🏎️",ride:"🚗",drive:"🚗",drivin:"🚗",driver:"🚗",wheel:"🛞",
  wheels:"🛞",tires:"🛞",engine:"🏁",motor:"🏁",race:"🏁",racing:"🏁",speed:"💨",fast:"💨",faster:"💨",zoom:"💨",vroom:"🏎️",
  lambo:"🏎️",lamborghini:"🏎️",ferrari:"🏎️",porsche:"🏎️",benz:"🚘",mercedes:"🚘",bentley:"🚘",rolls:"🚘",bugatti:"🏎️",
  maybach:"🚘",tesla:"🚘",truck:"🛻",coupe:"🏎️",foreign:"🏎️",garage:"🏠",parking:"🅿️",road:"🛣️",roads:"🛣️",highway:"🛣️",
  freeway:"🛣️",street:"🛣️",streets:"🛣️",hood:"🏘️",city:"🏙️",town:"🏘️",downtown:"🌆",uptown:"🌆",corner:"🏘️",traffic:"🚦",
  plane:"✈️",planes:"✈️",jet:"🛩️",private:"🛩️",flight:"✈️",flights:"✈️",airport:"🛫",pilot:"✈️",boat:"🛥️",yacht:"🛥️",
  ship:"🚢",train:"🚆",bike:"🚲",bus:"🚌",taxi:"🚕",uber:"🚕",rocket:"🚀",launch:"🚀",space:"🚀",moonwalk:"🌕",travel:"🧳",
  passport:"🛂",vacation:"🏝️",trip:"🧳",world:"🌍",global:"🌍",earth:"🌎",map:"🗺️",paris:"🗼",london:"💂",tokyo:"🗼",
  miami:"🌴",vegas:"🎰",york:"🗽",atlanta:"🍑",houston:"🚀",chicago:"🌆",toronto:"🍁",cali:"🌴",california:"🌴",texas:"🤠",
  brazil:"🇧🇷",mexico:"🌮",love:"❤️",lovin:"❤️",lover:"💕",lovers:"💕",loved:"❤️",heart:"💖",hearts:"💖",heartbeat:"💓",
  heartbreak:"💔",heartbroken:"💔",broken:"💔",break:"💔",kiss:"💋",kisses:"💋",kissin:"💋",lips:"💋",hug:"🫂",hugs:"🫂",
  cuddle:"🫂",crush:"😍",cute:"🥺",pretty:"🌸",beautiful:"🌸",gorgeous:"😍",sexy:"😏",hottie:"🥵",baby:"👶",babe:"😘",bae:"😘",
  boo:"👻",shawty:"💅",darling:"🥰",honey:"🍯",sweetie:"🍬",sweet:"🍬",sugar:"🍬",candy:"🍭",lollipop:"🍭",chocolate:"🍫",
  cake:"🎂",cookie:"🍪",cherry:"🍒",cherries:"🍒",peach:"🍑",strawberry:"🍓",lemon:"🍋",lemonade:"🍋",apple:"🍎",banana:"🍌",
  grape:"🍇",watermelon:"🍉",pineapple:"🍍",mango:"🥭",coconut:"🥥",honeymoon:"🌙",dates:"🌹",valentine:"💘",cupid:"💘",
  forever:"♾️",always:"♾️",eternity:"♾️",infinity:"♾️",soulmate:"💞",wifey:"💍",wife:"💍",husband:"💍",marry:"💒",
  married:"💒",wedding:"💒",bride:"👰",propose:"💍",together:"💑",couple:"💑",relationship:"💑",exes:"🙅",lonely:"🥀",
  alone:"🥀",miss:"🥺",missin:"🥺",jealous:"😒",toxic:"☠️",cheat:"🐍",cheater:"🐍",cheated:"🐍",liar:"🤥",lie:"🤥",lies:"🤥",
  lyin:"🤥",fake:"🤡",clown:"🤡",snake:"🐍",snakes:"🐍",trust:"🤝",loyal:"🤞",loyalty:"🤞",promise:"🤞",swear:"🤞",secret:"🤫",
  secrets:"🤫",whisper:"🤫",quiet:"🤫",silence:"🤫",shh:"🤫",cry:"😭",cryin:"😭",crying:"😭",cried:"😭",tears:"😢",tear:"😢",
  sad:"😔",sadness:"😔",blue:"💙",hurt:"🤕",pain:"🩹",scar:"🩹",scars:"🩹",wound:"🩹",bleed:"🩸",bleeding:"🩸",blood:"🩸",
  sorry:"🙏",apologize:"🙏",regret:"😞",depressed:"😞",anxiety:"😰",stress:"😩",stressed:"😩",tired:"😴",sleepy:"😴",sleep:"😴",
  nap:"😴",bed:"🛏️",pillow:"🛏️",dream:"💭",dreams:"💭",dreamin:"💭",nightmare:"😱",wake:"⏰",awake:"👁️",insomnia:"🌃",
  happy:"😊",happiness:"😊",smile:"😁",smilin:"😁",laugh:"😂",laughin:"😂",lol:"😂",haha:"😂",joke:"😂",funny:"😂",fun:"🥳",
  joy:"😊",glad:"😊",excited:"🤩",amazing:"🤩",wow:"🤩",crazy:"🤪",insane:"🤯",brain:"🧠",smart:"🧠",genius:"🧠",thinkin:"🤔",
  thoughts:"💭",wonder:"🤔",wild:"🐆",savage:"😈",mad:"😤",angry:"😠",anger:"😠",rage:"😡",hate:"😤",hater:"😒",haters:"😒",
  enemy:"😤",enemies:"😤",opps:"👀",beef:"🥩",scared:"😱",scary:"😱",afraid:"😱",fear:"😱",nervous:"😬",shy:"🙈",shock:"😳",
  shook:"😳",confused:"😵",dizzy:"😵",search:"🔎",hope:"🤞",faith:"🙏",wish:"🌠",wishes:"🌠",luck:"🍀",lucky:"🍀",blessed:"🙌",
  bless:"🙌",blessing:"🙌",grateful:"🙏",thankful:"🙏",thank:"🙏",thanks:"🙏",pray:"🙏",prayer:"🙏",prayin:"🙏",god:"🙏",
  lord:"🙏",jesus:"✝️",church:"⛪",heaven:"☁️",angel:"😇",angels:"😇",halo:"😇",holy:"😇",saint:"😇",good:"😇",devil:"😈",
  demon:"👹",demons:"👹",evil:"👿",bad:"😈",sin:"😈",sins:"😈",hell:"🔥",soul:"🫀",spirit:"👻",ghost:"👻",ghosts:"👻",
  haunted:"👻",dead:"💀",death:"💀",die:"💀",dying:"💀",skull:"💀",bones:"🦴",grave:"🪦",rip:"🪦",heavenly:"☁️",karma:"☯️",
  peace:"☮️",zen:"🧘",calm:"😌",relax:"😌",breathe:"💨",party:"🎉",parties:"🎉",partyin:"🎉",celebrate:"🎊",turnt:"🎉",
  dance:"💃",dancin:"💃",dancer:"💃",twerk:"🍑",club:"🪩",clubs:"🪩",disco:"🪩",dj:"🎧",floor:"🪩",stage:"🎤",crowd:"🙌",
  concert:"🎤",tour:"🚌",festival:"🎡",rave:"🪩",night:"🌙",nights:"🌙",tonight:"🌃",midnight:"🌃",drink:"🍹",drinks:"🍹",
  drinkin:"🍹",cup:"🥤",cups:"🥤",sip:"🥤",shot:"🥃",shots:"🥃",liquor:"🥃",whiskey:"🥃",tequila:"🥃",vodka:"🍸",wine:"🍷",
  champagne:"🍾",bottle:"🍾",bottles:"🍾",toast:"🥂",cheers:"🥂",beer:"🍺",drunk:"🥴",tipsy:"🥴",smoke:"💨",smokin:"💨",
  high:"🌿",cloud:"☁️",clouds:"☁️",hookah:"💨",lighter:"🔥",ash:"🚬",food:"🍔",hungry:"🍔",eat:"🍽️",eatin:"🍽️",dinner:"🍽️",
  lunch:"🥪",breakfast:"🥞",pizza:"🍕",burger:"🍔",fries:"🍟",chicken:"🍗",wings:"🪽",steak:"🥩",sushi:"🍣",tacos:"🌮",taco:"🌮",
  noodles:"🍜",ramen:"🍜",rice:"🍚",icecream:"🍦",cream:"🍦",milk:"🥛",coffee:"☕",tea:"🍵",juice:"🧃",water:"💧",soda:"🥤",
  popcorn:"🍿",snack:"🍿",kitchen:"🍳",cook:"🍳",cookin:"🍳",chef:"🍳",recipe:"📜",phone:"📱",phones:"📱",iphone:"📱",call:"📞",
  calls:"📞",callin:"📞",text:"💬",texts:"💬",textin:"💬",message:"💌",dm:"📩",dms:"📩",inbox:"📥",email:"📧",letter:"💌",
  facetime:"🤳",insta:"📸",instagram:"📸",tiktok:"🎵",twitter:"🐦",online:"🌐",internet:"🌐",viral:"🦠",followers:"👥",
  likes:"👍",views:"👀",stream:"🎧",streams:"🎧",spotify:"🎧",radio:"📻",tv:"📺",movie:"🎬",movies:"🎬",film:"🎬",scene:"🎬",
  hollywood:"🎬",computer:"💻",laptop:"💻",code:"💻",robot:"🤖",alien:"👽",ufo:"🛸",matrix:"🕶️",glitch:"👾",video:"📹",
  records:"💿",album:"💿",mixtape:"📼",tape:"📼",studio:"🎙️",mic:"🎤",microphone:"🎤",sing:"🎤",singin:"🎤",singer:"🎤",
  song:"🎵",songs:"🎵",music:"🎶",melody:"🎶",rhythm:"🥁",beat:"🥁",beats:"🥁",drum:"🥁",drums:"🥁",bass:"🔊",loud:"🔊",
  volume:"🔊",speaker:"🔊",headphones:"🎧",guitar:"🎸",piano:"🎹",violin:"🎻",trumpet:"🎺",saxophone:"🎷",rap:"🎤",rapper:"🎤",
  verse:"📝",bars:"📝",pen:"🖊️",write:"✍️",wrote:"✍️",book:"📖",books:"📚",school:"🏫",class:"🏫",teacher:"🏫",college:"🎓",
  graduate:"🎓",degree:"🎓",plan:"📝",plans:"📝",list:"📝",notes:"🗒️",history:"📜",story:"📖",stories:"📖",chapter:"📖",
  time:"⏳",clock:"⏰",hour:"⏰",hours:"⏰",minute:"⏱️",minutes:"⏱️",seconds:"⏱️",today:"📅",tomorrow:"🌅",yesterday:"🕰️",
  morning:"🌅",sunrise:"🌅",sunset:"🌇",evening:"🌆",weekend:"🎉",monday:"😩",friday:"🎉",saturday:"🎉",sunday:"☀️",
  summer:"🏖️",winter:"❄️",spring:"🌷",autumn:"🍂",christmas:"🎄",halloween:"🎃",birthday:"🎂",year:"📅",years:"📅",new:"🆕",
  young:"🧒",old:"👴",future:"🔮",memories:"🧠",memory:"🧠",remember:"🧠",forget:"🫥",forgot:"🫥",moment:"⏱️",repeat:"🔁",
  replay:"🔁",rewind:"⏪",pause:"⏸️",run:"🏃",runnin:"🏃",runaway:"🏃",chase:"🏃",jump:"🦘",walk:"🚶",walkin:"🚶",climb:"🧗",
  flyin:"🕊️",float:"🎈",balloon:"🎈",swim:"🏊",surf:"🏄",sink:"⚓",drown:"🌊",moon:"🌙",moonlight:"🌙",sun:"☀️",sunshine:"🌞",
  sunny:"☀️",stars:"✨",starry:"✨",shine:"✨",shinin:"✨",glow:"✨",glitter:"✨",sparkle:"✨",galaxy:"🌌",universe:"🌌",
  planet:"🪐",mars:"🪐",sky:"🌌",skies:"🌌",rain:"🌧️",rainy:"🌧️",rainbow:"🌈",storm:"⛈️",thunder:"⚡",lightning:"⚡",
  wind:"🌬️",tornado:"🌪️",hurricane:"🌀",snow:"❄️",snowflake:"❄️",ocean:"🌊",sea:"🌊",wave:"🌊",waves:"🌊",tide:"🌊",
  beach:"🏝️",island:"🏝️",sand:"🏖️",river:"🏞️",lake:"🏞️",hills:"⛰️",hill:"⛰️",mountain:"🏔️",mountains:"🏔️",valley:"🏞️",
  desert:"🏜️",jungle:"🌴",forest:"🌲",tree:"🌳",trees:"🌳",palm:"🌴",leaf:"🍃",leaves:"🍂",flower:"🌸",flowers:"🌸",rose:"🌹",
  roses:"🌹",petal:"🌸",garden:"🌷",sunflower:"🌻",tulip:"🌷",lily:"🪷",grass:"🌱",seed:"🌱",grow:"🌱",growin:"🌱",
  earthquake:"🫨",volcano:"🌋",fireworks:"🎆",dark:"🌑",darkness:"🌑",shadow:"👤",shadows:"👤",black:"🖤",white:"🤍",red:"❤️",
  pink:"🩷",purple:"💜",green:"💚",yellow:"💛",orange:"🧡",colors:"🌈",eyes:"👀",eye:"👁️",look:"👀",lookin:"👀",stare:"👀",
  face:"😶",tongue:"👅",mouth:"👄",teeth:"🦷",hand:"✋",hands:"👐",finger:"☝️",fingers:"🤞",nails:"💅",hair:"💇",body:"💃",
  legs:"🦵",feet:"🦶",shoes:"👟",sneakers:"👟",kicks:"👟",jordans:"👟",nikes:"👟",boots:"👢",heels:"👠",dress:"👗",jeans:"👖",
  shirt:"👕",hoodie:"🧥",jacket:"🧥",coat:"🧥",hat:"🧢",cap:"🧢",mask:"🎭",makeup:"💄",lipstick:"💄",perfume:"🧴",mirror:"🪞",
  muscle:"💪",strong:"💪",strength:"💪",power:"⚡",powerful:"⚡",clap:"👏",hello:"👋",bye:"👋",goodbye:"👋",pinky:"🤙",
  handshake:"🤝",fist:"✊",punch:"👊",fight:"🥊",fightin:"🥊",boxing:"🥊",knockout:"🥊",war:"⚔️",battle:"⚔️",sword:"⚔️",
  shield:"🛡️",armor:"🛡️",army:"🪖",soldier:"🪖",gun:"💥",guns:"💥",shoot:"💥",shootin:"💥",bang:"💥",boom:"💥",bomb:"💣",
  blast:"💥",explode:"💥",police:"🚓",cops:"🚓",sirens:"🚨",jail:"⛓️",prison:"⛓️",freedom:"🕊️",judge:"⚖️",court:"⚖️",
  lawyer:"⚖️",crime:"🚨",danger:"⚠️",dangerous:"⚠️",risk:"🎲",dice:"🎲",casino:"🎰",gamble:"🎰",cards:"🃏",poker:"🃏",
  chess:"♟️",trap:"🪤",key:"🔑",keys:"🔑",lock:"🔒",door:"🚪",doors:"🚪",window:"🪟",house:"🏡",home:"🏠",mansion:"🏰",
  castle:"🏰",palace:"🏰",pool:"🏊",penthouse:"🏙️",roof:"🏠",room:"🚪",couch:"🛋️",tub:"🛁",shower:"🚿",girl:"💅",girls:"💅",
  woman:"👩",women:"👩",lady:"💃",ladies:"💃",boy:"🧢",boys:"🧢",man:"🧔",men:"🧔",guy:"🧔",dude:"🧔",bro:"🤜",brother:"🤜",
  brothers:"🤜",sister:"👭",sisters:"👭",friend:"🤝",friends:"🤝",homie:"🤝",homies:"🤝",dawg:"🐶",fam:"🏡",family:"🏡",
  mama:"👩",mom:"👩",mother:"👩",dad:"👨",daddy:"👨",father:"👨",son:"👦",daughter:"👧",kid:"🧒",kids:"🧒",child:"🧒",
  children:"🧒",crew:"👯",squad:"👯",team:"🤝",gang:"🤝",clique:"👯",everybody:"🙌",everyone:"🙌",people:"👥",stranger:"🕵️",
  neighbor:"🏘️",baddie:"💅",diva:"💅",bestie:"👯",dog:"🐶",dogs:"🐶",puppy:"🐶",cat:"🐱",kitty:"🐱",lion:"🦁",tiger:"🐯",
  wolf:"🐺",wolves:"🐺",bear:"🐻",fox:"🦊",bunny:"🐰",rabbit:"🐰",horse:"🐎",pony:"🐴",bird:"🐦",birds:"🐦",eagle:"🦅",dove:"🕊️",
  owl:"🦉",butterfly:"🦋",butterflies:"🦋",bee:"🐝",bees:"🐝",spider:"🕷️",shark:"🦈",fish:"🐟",whale:"🐋",dolphin:"🐬",
  monkey:"🐒",ape:"🦍",gorilla:"🦍",panda:"🐼",unicorn:"🦄",dragon:"🐉",dinosaur:"🦖",frog:"🐸",rat:"🐀",cow:"🐄",pig:"🐷",
  duck:"🦆",bull:"🐂",panther:"🐆",cheetah:"🐆",leopard:"🐆",zebra:"🦓",monster:"👾",beast:"🦍",magic:"🪄",wizard:"🧙",
  witch:"🧙",spell:"✨",potion:"🧪",crystal:"🔮",fortune:"🔮",destiny:"🔮",fate:"🔮",mystery:"🕵️",gift:"🎁",gifts:"🎁",
  surprise:"🎁",candle:"🕯️",balloons:"🎈",confetti:"🎊",ribbon:"🎀",bow:"🎀",doll:"🪆",teddy:"🧸",toy:"🧸",fairy:"🧚",
  fairytale:"🧚",hero:"🦸",superhero:"🦸",villain:"🦹",ninja:"🥷",pirate:"☠️",cowboy:"🤠",zombie:"🧟",vampire:"🧛",
  medicine:"💊",pill:"💊",pills:"💊",doctor:"🩺",hospital:"🏥",sick:"🤒",fever:"🤒",poison:"☠️",bitter:"🍋",sour:"🍋",
  salty:"🧂",fireproof:"🧯",alarm:"🚨",bell:"🔔",tick:"⏱️",
  you:"👉",u:"👉",ya:"👉",yall:"👥","y'all":"👥",your:"👉",yours:"👉",yourself:"👉",
  bruh:"😑",opp:"🎯",ops:"🎯",dripping:"💧",iced:"🧊",goated:"🐐",rollie:"⌚",psycho:"🤪",
  lunatic:"🤪",lowkey:"🤫",highkey:"📢",lmao:"😂",nocap:"🚫🧢",fr:"💯",real:"💯",sus:"🤨",
  thick:"🍑",booty:"🍑",shorty:"💃",ex:"💔",ghosted:"👻",pop:"💥",popping:"💥",poppin:"💥",
  lean:"🥤",drank:"🥤",turn:"🔄",ig:"📸",gram:"📸",pull:"🧲",slide:"🛝",glock:"🔫",
  trigger:"🔫",damn:"😳",woah:"😮",whoa:"😮",oops:"🙊",
  // --- taste-based additions (mined from library lyrics) ---
  // money / luxury / brands
  thousand:"💵",mil:"🤑",miles:"🛣️",hunnid:"💯",commas:"💰",dough:"💰",bill:"💵",card:"💳",buy:"🛒",count:"🧮",
  pocket:"👖",tiffany:"💎",birkin:"👜",mink:"🧥",nike:"👟",vip:"🥂",plug:"🔌",
  // cars / rides
  rari:"🏎️",corvette:"🏎️",wraith:"🚘",phantom:"👻",rover:"🚙",backseat:"🚘",seat:"💺",ridin:"🚗",riding:"🚗",driving:"🚗",
  metro:"🚇",
  // drugs / drinks / smoke
  drug:"💊",molly:"💊",ecstasy:"💊",percocet:"💊",needle:"💉",codeine:"🥤",wock:"🥤",syrup:"🥤",pint:"🥤",sippin:"🥤",
  sipping:"🥤",pour:"🫗",henny:"🥃",hennessy:"🥃",weed:"🌿",kush:"🍃",blunt:"🍃",hotbox:"💨",smoking:"💨",cigarette:"🚬",
  cocaine:"❄️",wasted:"🥴",faded:"🥴",geeked:"🤪",trippin:"🤪",tripping:"🤪",
  // guns / street
  pistol:"🔫",strapped:"🔫",uzi:"🔫",chopper:"🚁",choppa:"🚁",draco:"🐉",knife:"🔪",kill:"🔪",block:"🧱",stop:"🛑",
  // body / flirt
  ass:"🍑",dick:"🍆",sex:"🔞",naked:"🫣",bite:"🫦",lick:"👅",taste:"👅",nose:"👃",knees:"🧎",arms:"💪",breath:"😮‍💨",
  sweat:"💦",freak:"😜",freaky:"😜",
  // love / feels
  ring:"💍",ringing:"📞",girlfriend:"💞",boyfriend:"💞",true:"💯",mind:"🧠",lost:"🧭",hide:"🙈",scream:"😱",lame:"🥱",
  drama:"🎭",lying:"🤥",loving:"❤️",save:"🛟",free:"🕊️",
  // places / home
  crib:"🏠",hotel:"🏨",motel:"🏩",bedroom:"🛏️",sheets:"🛏️",booth:"🎙️",paradise:"🏝️",
  // party / music / play
  dancing:"💃",shake:"🫨",rock:"🤘",rockstar:"🤘",play:"🎮",game:"🎮",ball:"🏀",swimming:"🏊",running:"🏃",top:"🔝",
  crash:"💥",mustard:"🌭",
  // light / vibes / fun
  light:"💡",shining:"✨",woke:"⏰",chick:"🐥",
  // romanized hindi / punjabi
  dil:"❤️",yaar:"🤝",pyaar:"💕",pyar:"💕",jaan:"💖",raat:"🌙",taare:"✨",badal:"☁️",duniya:"🌍",aankhon:"👀",saath:"🫂",
  // spanish (normalizer only trims edge accents: bebé -> beb; inner accents stay: corazón)
  mami:"💃",noche:"🌙",amor:"❤️",fiesta:"🎉",baila:"💃",bailando:"💃",loco:"🤪",loca:"🤪",beb:"👶",bebe:"👶",
  fuego:"🔥",dinero:"💸",corazon:"❤️","corazón":"❤️"
};
  var EMOJI_STOP = {"a":1,"the":1,"i":1,"me":1,"it":1,"oh":1,"la":1,"na":1};
  function emojiFor(word) {
    var w = word.toLowerCase().replace(/[’‘]/g, "'").replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, "").replace(/^'+|'+$/g, "");
    if (!w || EMOJI_STOP[w]) return null;
    var tries = [w, w.replace(/'s$/, ""), w.replace(/in'?$/, "ing"), w.replace(/in'?$/, ""), w.replace(/ing$/, ""),
                 w.replace(/ies$/, "y"), w.replace(/es$/, ""), w.replace(/s$/, ""), w.replace(/ed$/, "")];
    for (var i = 0; i < tries.length; i++) if (tries[i] && EMOJI_MAP[tries[i]]) return EMOJI_MAP[tries[i]];
    return null;
  }

  /* ---------- apple (iOS) emojis ---------- */
  var APPLE_EMOJI_BASE = "https://cdn.jsdelivr.net/npm/emoji-datasource-apple@16.0.0/img/apple/64/";
  var EMOJI_REGEX;
  try {
    /* real emoji only: emoji-presentation chars, or pictographs explicitly followed by VS16.
       plain text symbols (↗ ⌘ ◐ ♪ ✦) must stay text — they have no apple image and each one
       used to trigger a failing image request + a flash of broken fallback. */
    EMOJI_REGEX = new RegExp("(?:\\p{Emoji_Presentation}|\\p{Extended_Pictographic}\\uFE0F)(?:\\uFE0F|\\u200D(?:\\p{Emoji_Presentation}|\\p{Extended_Pictographic}\\uFE0F?)|\\p{Emoji_Modifier})*", "gu");
  } catch (e) {
    EMOJI_REGEX = null;
  }

  var appleEmojiCache = (typeof Map !== "undefined") ? new Map() : {
    _d: {},
    get: function (k) { return this._d[k]; },
    set: function (k, v) { this._d[k] = v; },
    has: function (k) { return Object.prototype.hasOwnProperty.call(this._d, k); }
  };

  function getEmojiVariants(str) {
    var codes = [];
    if (Array.from) {
      var chars = Array.from(str);
      for (var i = 0; i < chars.length; i++) {
        codes.push(chars[i].codePointAt(0).toString(16).toLowerCase());
      }
    } else {
      for (var j = 0; j < str.length;) {
        var cp = str.codePointAt(j);
        codes.push(cp.toString(16).toLowerCase());
        j += cp > 0xffff ? 2 : 1;
      }
    }
    var raw = codes.join("-");
    var list = [raw];

    // 2. retry with every "-fe0f" removed
    var noFe0f = raw.replace(/-fe0f/g, "");
    if (noFe0f !== raw && list.indexOf(noFe0f) === -1) {
      list.push(noFe0f);
    }

    // 3. retry with "-fe0f" appended to the first codepoint
    var parts = raw.split("-");
    if (parts.length > 0 && parts[0].indexOf("fe0f") === -1) {
      var withFe0f = (parts.length > 1 && parts[1] === "fe0f")
        ? raw
        : (parts[0] + "-fe0f" + (parts.length > 1 ? "-" + parts.slice(1).join("-") : ""));
      if (withFe0f !== raw && list.indexOf(withFe0f) === -1) {
        list.push(withFe0f);
      }
    }
    return list;
  }

  function toAppleEmoji(char) {
    if (appleEmojiCache.has(char)) {
      var cached = appleEmojiCache.get(char);
      if (!cached) {
        return document.createTextNode(char);
      }
      var imgCached = document.createElement("img");
      imgCached.className = "ios-emo";
      imgCached.alt = char;
      imgCached.draggable = false;
      imgCached.decoding = "async";
      imgCached.src = APPLE_EMOJI_BASE + cached + ".png";
      imgCached.onerror = function () {
        if (imgCached.parentNode) {
          imgCached.parentNode.replaceChild(document.createTextNode(char), imgCached);
        }
      };
      return imgCached;
    }

    var variants = getEmojiVariants(char);
    var img = document.createElement("img");
    img.className = "ios-emo";
    img.alt = char;
    img.draggable = false;
    img.decoding = "async";

    var step = 0;
    img.onerror = function () {
      step++;
      if (step < variants.length) {
        img.src = APPLE_EMOJI_BASE + variants[step] + ".png";
      } else {
        appleEmojiCache.set(char, null);
        if (img.parentNode) {
          img.parentNode.replaceChild(document.createTextNode(char), img);
        }
      }
    };
    img.onload = function () {
      appleEmojiCache.set(char, variants[step]);
    };
    img.src = APPLE_EMOJI_BASE + variants[0] + ".png";
    return img;
  }

  function preloadEmoji(char) {
    if (appleEmojiCache.has(char)) {
      var cached = appleEmojiCache.get(char);
      if (cached) {
        var p = new Image();
        p.src = APPLE_EMOJI_BASE + cached + ".png";
      }
      return;
    }
    var variants = getEmojiVariants(char);
    var pImg = new Image();
    var step = 0;
    pImg.onload = function () {
      appleEmojiCache.set(char, variants[step]);
    };
    pImg.onerror = function () {
      step++;
      if (step < variants.length) {
        pImg.src = APPLE_EMOJI_BASE + variants[step] + ".png";
      } else {
        appleEmojiCache.set(char, null);
      }
    };
    pImg.src = APPLE_EMOJI_BASE + variants[0] + ".png";
  }

  function replaceEmojisInTree(rootEl) {
    if (!rootEl || !EMOJI_REGEX) return;
    try {
      var walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          if (!n || !n.nodeValue) return NodeFilter.FILTER_REJECT;
          var p = n.parentNode;
          if (!p) return NodeFilter.FILTER_REJECT;
          var tag = p.nodeName.toUpperCase();
          if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA" || tag === "INPUT") {
            return NodeFilter.FILTER_REJECT;
          }
          EMOJI_REGEX.lastIndex = 0;
          return EMOJI_REGEX.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
      }, false);

      var nodes = [];
      while (walker.nextNode()) {
        nodes.push(walker.currentNode);
      }

      for (var i = 0; i < nodes.length; i++) {
        var textNode = nodes[i];
        var text = textNode.nodeValue;
        EMOJI_REGEX.lastIndex = 0;
        var match;
        var lastIdx = 0;
        var frag = document.createDocumentFragment();
        var hasMatch = false;

        while ((match = EMOJI_REGEX.exec(text)) !== null) {
          hasMatch = true;
          if (match.index > lastIdx) {
            frag.appendChild(document.createTextNode(text.slice(lastIdx, match.index)));
          }
          frag.appendChild(toAppleEmoji(match[0]));
          lastIdx = match.index + match[0].length;
        }

        if (hasMatch) {
          if (lastIdx < text.length) {
            frag.appendChild(document.createTextNode(text.slice(lastIdx)));
          }
          if (textNode.parentNode) {
            textNode.parentNode.replaceChild(frag, textNode);
          }
        }
      }
    } catch (e) {}
  }

  function runEmojiWalker() {
    try {
      if (!EMOJI_REGEX) return;
      var header = document.querySelector("header");
      var main = document.querySelector("main");
      if (header) replaceEmojisInTree(header);
      if (main) replaceEmojisInTree(main);
    } catch (e) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runEmojiWalker);
  } else {
    runEmojiWalker();
  }
  /* integer from localStorage; 0 is a legitimate saved lead (`|| 150` used to turn it back into 150) */
  function lsInt(key, fallback) {
    try {
      var v = parseInt(localStorage.getItem(key), 10);
      return isNaN(v) ? fallback : v;
    } catch (e) { return fallback; }
  }
  /* lyric leads (ms added to the playback clock before looking up the line/word).
     line view: 0 — the clock is accurate to ~50ms and lrclib lines already sit ~50ms ahead of
     apple's, so the old 400ms default showed every non-apple line half a second early.
     karaoke: per word source (see autoKLead). a track only deviates when you nudge it. */
  var lyrLeadMs = 0;
  var kLeadMs = 150;
  try {
    if (localStorage.getItem("lyrLeadV") !== "5") {
      /* clean slate: scrolling over the sync pill used to shift and save these silently
         (±25-50ms per wheel tick, one trackpad swipe = a second or more), so saved values
         from before this fix cannot be trusted */
      var stale = [];
      for (var li = 0; li < localStorage.length; li++) {
        var lk = localStorage.key(li);
        if (/^(kLead|lLead|lyrLead):/.test(lk) || lk === "kLeadMs" || lk === "lyrLeadMs") stale.push(lk);
      }
      stale.forEach(function (k) { localStorage.removeItem(k); });
      localStorage.setItem("lyrLeadV", "5");
    }
  } catch (e) {}
  var karaokeMode = false;
  karaokeMode = true; /* always the wall; the plain list is only for lyrics without any timing */
  var karaokePref = karaokeMode; /* the user's choice; forced-off for word-less songs doesn't change it */
  /* bluetooth headphones play audio late (codec + radio buffering; spotify reports the app's position,
     not what reaches your ears). this is a manual toggle, OFF by default: -225ms is the value measured
     by ear on yoshik's own headphones, not a universal number. it applies to line and word modes alike. */
  var HEADPHONES_MS = -225;
  var headphonesOn = false;
  try { headphonesOn = localStorage.getItem("ykHeadphones") === "1"; } catch (e) {}
  var lyrStore = new Map();
  var lyrInflight = {};
  var lyrRaf = 0, lyrActiveIdx = -1, lyrUserScrollAt = 0, lyrRenderedKey = null;
  var karaokeWordList = [];
  var kActiveIdx = -1;
  var kIdleTimer = null;
  var kCamY = 0;
  var kSnapNext = true;
  var kLastFrameTime = 0;
  var kLastLyrPos = 0;
  var kTrackHasCustomLead = false;
  var lTrackHasCustomLead = false;

  function resetKIdle() {
    if (kIdleTimer) clearTimeout(kIdleTimer);
    lyricsOverlay.classList.remove("idle");
    if (karaokeMode && lyricsOverlay.classList.contains("open")) {
      kIdleTimer = setTimeout(function() {
        if (karaokeMode && lyricsOverlay.classList.contains("open")) {
          lyricsOverlay.classList.add("idle");
        }
      }, 3000);
    }
  }
  window.addEventListener("mousemove", resetKIdle);
  window.addEventListener("click", resetKIdle);
  window.addEventListener("touchstart", resetKIdle);
  window.addEventListener("resize", function() {
    kSnapNext = true;
  });

  function lyrPos() { return playbackClock.getProgressMs(); }
  function lyrPut(key, val) {
    lyrStore.set(key, val);
    if (lyrStore.size > 24) lyrStore.delete(lyrStore.keys().next().value);
  }


  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var h, s, l = (max + min) / 2;
    if (max == min) { h = s = 0; }
    else {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }
    return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
  }

  var colorToken = 0;
  function extractDominantColors(imgSrc) {
    var token = ++colorToken;
    var img = new Image();
    img.crossOrigin = "Anonymous";
    img.onerror = function () {};
    img.onload = function() {
      if (token !== colorToken) return; /* a newer track's artwork already won */
      try { paintDominantColors(img); } catch (e) { /* tainted canvas: keep the default backdrop */ }
    };
    img.src = imgSrc;
  }
  function paintCover(c) {
    var st = lyricsOverlay.style, hue = function (k) { return k[0] + " " + k[1] + "% " + k[2] + "%"; };
    for (var n in c.ink) st.setProperty("--" + n, c.ink[n]);
    st.setProperty("--b1", hue(c.a)); st.setProperty("--b2", hue(c.b));
  }
  function paintDominantColors(img) {
    var n = 28, cvs = document.createElement("canvas"), ctx = cvs.getContext("2d", { willReadFrequently: true });
    cvs.width = cvs.height = n; ctx.drawImage(img, 0, 0, n, n);
    var d = ctx.getImageData(0, 0, n, n).data, bins = [], i;
    for (i = 0; i < 24; i++) bins.push([0, 0, 0]);
    for (i = 0; i < d.length; i += 4) { var h = rgbToHsl(d[i], d[i + 1], d[i + 2]), w = Math.pow(h[1] / 100, 1.5) * (1 - Math.abs(h[2] - 52) / 60); if (w > 0.02) { var b = bins[Math.floor(h[0] / 15) % 24]; b[0] += w; b[1] += w * h[1]; b[2] += w * h[0]; } }
    var best = function (far) { var k = -1; bins.forEach(function (b, q) { if (far != null) { var a = Math.abs(q * 15 - far); if (Math.min(a, 360 - a) < 40) return; } if (b[0] > 1 && (k < 0 || b[0] > bins[k][0])) k = q; }); return k < 0 ? null : [bins[k][2] / bins[k][0], bins[k][1] / bins[k][0]]; };
    var one = best(null), two = one && (best(one[0]) || [(one[0] + 28) % 360, one[1] * 0.7]);
    var hex = function (h, s, l) { s /= 100; l /= 100; var f = function (k) { k = (k + h / 30) % 12; var v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return ("0" + Math.round(v * 255).toString(16)).slice(-2); }; return "#" + f(0) + f(8) + f(4); };
    if (!one) paintCover({ ink: { lyric: "#ffffff", highlight: "#ffffff", secondary: "#a8a8a8" }, a: [0, 0, 24], b: [0, 0, 16] });
    else paintCover({ ink: { lyric: "#ffffff", highlight: hex(one[0], Math.max(62, Math.min(96, one[1] * 1.15)), 63), secondary: hex(two[0], Math.max(38, Math.min(80, two[1])), 70) }, a: [Math.round(one[0]), Math.round(Math.max(45, one[1])), 33], b: [Math.round(two[0]), Math.round(Math.max(40, two[1])), 32] });
  }

  /* ---------- karaoke engine (karaoke.js) ---------- */
  function emojiNode(key) {
    var frag = document.createDocumentFragment();
    var parts = (EMOJI_REGEX && key.match(EMOJI_REGEX)) || [key];
    for (var i = 0; i < parts.length; i++) frag.appendChild(toAppleEmoji(parts[i]));
    return frag;
  }
  /* the wall takes words, or whole lines when a song has no word timing */
  var vk = null;
  if (window.ykWall && karaokeStage) {
    var wall = ykWall.create(karaokeStage, { reduced: function () { return !motionOK(); } });
    vk = {
      setWords: function (list) {
        var L = [], by = null;
        list.forEach(function (w) {
          if (w.whole) { L.push({ time: w.start, end: w.end, text: w.text }); return; }
          if (!by || by.li !== w.lineIdx) { by = { li: w.lineIdx, time: w.start, words: [] }; L.push(by); }
          by.words.push({ text: w.text, start: w.start, end: w.end });
        });
        wall.set(L);
      },
      update: wall.update, clear: wall.clear, resize: wall.resize
    };
  }

  var hpToggle = document.getElementById("hpToggle");
  function paintHeadphones() {
    if (!hpToggle) return;
    hpToggle.classList.toggle("active", headphonesOn);
    hpToggle.setAttribute("aria-pressed", headphonesOn ? "true" : "false");
  }
  function toggleHeadphones() {
    headphonesOn = !headphonesOn;
    try { localStorage.setItem("ykHeadphones", headphonesOn ? "1" : "0"); } catch (e) {}
    paintHeadphones();
  }
  if (hpToggle) hpToggle.addEventListener("click", toggleHeadphones);
  paintHeadphones();

  function updateKaraokeToggle(hasWords) {
    if (!hasWords) {
      karaokeToggle.classList.add("disabled");
      toggleKaraokeMode(false);
    } else {
      karaokeToggle.classList.remove("disabled");
      if (karaokePref) toggleKaraokeMode(true);
    }
  }

  function toggleKaraokeMode(force) {
    var isBool = typeof force === "boolean";
    var nextMode = isBool ? force : !karaokeMode;
    if (nextMode && (karaokeToggle.classList.contains("disabled") || !karaokeWordList.length)) {
      nextMode = false;
    }
    karaokeMode = nextMode;
    if (!isBool) { /* only a real toggle (click / K key) is a preference */
      karaokePref = karaokeMode;
      try { localStorage.setItem("karaokeMode", karaokeMode); } catch(e) {}
    }
    kSnapNext = true;
    karaokeToggle.classList.toggle("active", karaokeMode);
    lyricsOverlay.classList.toggle("karaoke-mode", karaokeMode);
    resetKIdle();
    lyricsClassicView.style.display = karaokeMode ? "none" : "";
    lyricsKaraokeView.style.display = karaokeMode ? "" : "none";
    if (!karaokeMode) {
      setLyricsPadding();
    } else {
      kActiveIdx = -1;
      if (vk) { vk.resize(); kSnapNext = true; }
    }
    if (typeof updateSyncLabel !== "undefined") updateSyncLabel();
  }

  var syncBtn = document.getElementById("syncBtn");
  var syncLabel = document.getElementById("syncLabel");
  function doSync() {
    if (syncBtn.classList.contains("spinning")) return;
    syncBtn.classList.add("spinning");
    spInflight = false;
    pollSpotify(true, function() {
      syncBtn.classList.remove("spinning");
      syncBtn.classList.add("done");
      syncLabel.textContent = "✓";
      setTimeout(function() {
        syncBtn.classList.remove("done");
        syncLabel.textContent = restingSyncLabel();
      }, 900);
    });
  }
  syncBtn.addEventListener("click", doSync);
  /* no wheel handler on purpose: scrolling over this pill used to nudge the offset ±25-50ms per
     tick and save it, so one trackpad swipe could put lyrics a second or more out of sync */
  document.getElementById("syncPlus").addEventListener("click", function() { nudgeSync(50); });
  document.getElementById("syncMinus").addEventListener("click", function() { nudgeSync(-50); });
  
  /* how early or late each source is, in ms, measured on 24 songs against Apple's own syllable timings (Dec 2026):
     NetEase words +40, KuGou words -80, Deezer words +130; LRCLIB lines +40, lrcmux +90, NetEase +120. A source that
     runs late is shown that much sooner. SEE_MS covers the frame it takes to paint. */
  var SEE_MS = 35;
  function bias(src, words) {
    src = String(src || "").toLowerCase();
    if (src === "apple") return 0;
    if (words) return src === "netease" ? 40 : src === "kugou" ? -80 : 130;
    return src === "lrclib" ? 40 : src === "netease" ? 120 : 90;
  }
  function autoKLead(key) {
    var e = lyrStore.get(key || spState.key); if (!e) return SEE_MS;
    return SEE_MS + (e.wordLines ? bias(e.wordProvider || e.calibProvider || e.wordSource, true) : bias(e.lineSource, false));
  }
  /* resting label: "Sync" when on auto, the offset itself (tinted) when this track is nudged,
     so a shifted song can never look normal */
  function restingSyncLabel() {
    var custom = karaokeMode ? kTrackHasCustomLead : lTrackHasCustomLead;
    var v = userOffset();
    syncBtn.classList.toggle("custom", custom);
    syncBtn.title = custom ? "Offset for this song (hold to reset)" : "Resync (S)";
    return custom ? (v >= 0 ? "+" : "") + v + "ms" : ("Sync");
  }
  /* what the pill shows: your tweak on top of the automatic lead (+50 means "50ms earlier") */
  function userOffset() { return karaokeMode ? kLeadMs - autoKLead() : lyrLeadMs; }
  var nudgeTimer = null;
  function updateSyncLabel(flash) {
    if (!syncLabel) return;
    if (!flash) { if (nudgeTimer) clearTimeout(nudgeTimer); syncLabel.textContent = restingSyncLabel(); return; }
    var v = userOffset();
    syncLabel.textContent = (karaokeMode ? "K " : "") + (v >= 0 ? "+" : "") + v + "ms";
    syncBtn.classList.toggle("custom", karaokeMode ? kTrackHasCustomLead : lTrackHasCustomLead);
    if (nudgeTimer) clearTimeout(nudgeTimer);
    nudgeTimer = setTimeout(function () { syncLabel.textContent = restingSyncLabel(); }, 2500);
  }

  /* +/- adjust THIS song only (saved per track; it no longer leaks into every other song) */
  function nudgeSync(delta) {
    if (!spState.key) return;
    try {
      if (karaokeMode) {
        kLeadMs = Math.max(-1000, Math.min(1000, kLeadMs + (delta > 0 ? 25 : -25)));
        kTrackHasCustomLead = true;
        localStorage.setItem("kLead:" + spState.key, kLeadMs);
      } else {
        lyrLeadMs = Math.max(-2000, Math.min(2000, lyrLeadMs + delta));
        lTrackHasCustomLead = true;
        localStorage.setItem("lLead:" + spState.key, lyrLeadMs);
      }
    } catch (e) {}
    updateSyncLabel(true);
  }
  function resetLead() {
    try {
      if (karaokeMode) { localStorage.removeItem("kLead:" + spState.key); kLeadMs = autoKLead(); kTrackHasCustomLead = false; }
      else { localStorage.removeItem("lLead:" + spState.key); lyrLeadMs = 0; lTrackHasCustomLead = false; }
    } catch (e) {}
    updateSyncLabel(true);
  }
  
  var syncPressTimer = null;
  syncBtn.addEventListener("mousedown", function() {
    syncPressTimer = setTimeout(function() { syncPressTimer = null; resetLead(); }, 600);
  });
  syncBtn.addEventListener("mouseup", function() {
    if (syncPressTimer) { clearTimeout(syncPressTimer); syncPressTimer = null; }
  });
  syncBtn.addEventListener("mouseleave", function() {
    if (syncPressTimer) { clearTimeout(syncPressTimer); syncPressTimer = null; }
  });
  syncBtn.addEventListener("touchstart", function() {
    syncPressTimer = setTimeout(function() { syncPressTimer = null; resetLead(); }, 600);
  }, {passive: true});
  syncBtn.addEventListener("touchend", function() {
    if (syncPressTimer) { clearTimeout(syncPressTimer); syncPressTimer = null; }
  });

  function renderSynced(lines, wordLines, durationMs) {
    lyricsHint.textContent = ""; lyricsHint.classList.remove("low");
    lyricsLines.innerHTML = "";
    karaokeWordList = [];
    var frag = document.createDocumentFragment();
    var anyHasWords = false;

    // Classic view uses 'lines'
    lines.forEach(function (ln, i) {
      var words = ln.text.split(/\s+/).filter(Boolean);
      var hasWords = !!(ln.words && ln.words.length === words.length);
      ln.hasWords = hasWords;
      
      var div = document.createElement("div");
      div.className = "lyr-line";

      if (hasWords) {
        words.forEach(function (w, j) {
          var ws = document.createElement("span");
          ws.className = "w";
          for (var k = 0; k < w.length; k++) {
            var ls = document.createElement("span");
            ls.className = "ch";
            ls.textContent = w[k];
            ws.appendChild(ls);
          }
          div.appendChild(ws);
          if (j < words.length - 1) div.appendChild(document.createTextNode(" "));
        });
      } else {
        div.textContent = ln.text;
      }
      frag.appendChild(div);
    });
    lyricsLines.appendChild(frag);

    // Karaoke view uses 'wordLines' (or lines if it has words as fallback)
    var kLines = (wordLines && wordLines.length > 0) ? wordLines : lines;
    kLines.forEach(function (ln, i) {
      var words = ln.text.split(/\s+/).filter(Boolean);
      var hasWords = !!(ln.words && ln.words.length === words.length);
      if (!hasWords) return; // skip lines without word timings
      anyHasWords = true;
      var nextLnTime = kLines[i + 1] ? kLines[i + 1].time : (ln.time + 8000);
      words.forEach(function (w, j) {
        var wStart = ln.words[j];
        var wEnd = (ln.ends && ln.ends.length === ln.words.length) ? ln.ends[j] : ((j + 1 < ln.words.length) ? ln.words[j + 1] : nextLnTime);
        if (wEnd <= wStart) wEnd = wStart + 1;
        karaokeWordList.push({ start: wStart, end: wEnd, text: w, lineIdx: i });
      });
    });

    if (!anyHasWords) lines.forEach(function (ln, i) { var nx = lines[i + 1]; if (ln.text) karaokeWordList.push({ start: ln.time, end: nx ? nx.time : ln.time + 6000, text: ln.text, lineIdx: i, whole: true }); });
    if (vk) { vk.setWords(karaokeWordList); kSnapNext = true; }

    updateKaraokeToggle(karaokeWordList.length > 0);
    setLyricsPadding();
  }

  function renderPlain(plain) {
    lyricsHint.textContent = "These words have no timing";
    lyricsHint.classList.add("low");
    lyricsLines.innerHTML = "";
    karaokeWordList = [];
    updateKaraokeToggle(false);
    var frag = document.createDocumentFragment();
    plain.split("\n").forEach(function (t) {
      t = t.trim();
      if (!t) return;
      var div = document.createElement("div");
      div.className = "lyr-line past";
      div.textContent = t;
      frag.appendChild(div);
    });
    lyricsLines.appendChild(frag);
    setLyricsPadding();
  }

  function renderNoLyrics() {
    lyricsLines.innerHTML = "";
    karaokeWordList = [];
    updateKaraokeToggle(false);
    lyricsHint.textContent = "No lyrics for this one";
  }

  function renderLyrEntry(key, durationMs) {
    var entry = lyrStore.get(key);
    if (!entry) return;
    lyrActiveIdx = -1; kActiveIdx = -1;
    if (entry.lines) renderSynced(entry.lines, entry.wordLines, durationMs);
    else if (entry.plain) renderPlain(entry.plain);
    else renderNoLyrics();
  }

  var lyrLastQuery = null;
  var lyrFailUntil = {}, lyrTries = {};
  function fetchLyrics(title, artist, durationMs, force) {
    var key = spState.key;
    if (!key) return;
    if (!force && (lyrStore.has(key) || lyrInflight[key])) return;
    lyrInflight[key] = true;
    lyrLastQuery = { title: title, artist: artist, durationMs: durationMs, retried: false };
    lyrActiveIdx = -1; kActiveIdx = -1; lyrRenderedKey = null;
    lyricsLines.innerHTML = "";
    if (vk) vk.clear();
    lyricsHint.textContent = "Finding the words"; lyricsHint.classList.remove("low");
    lyricsHint.style.cursor = "";
    lyricsHint.onclick = null;
    var base = "/api/lyrics?artist=" + encodeURIComponent((artist || "").split(",")[0]) +
      "&title=" + encodeURIComponent(title) +
      "&duration=" + Math.round((durationMs || 0) / 1000) + 
      (spState.isrc ? "&isrc=" + encodeURIComponent(spState.isrc) : "") + "&v=8";
      
    /* never swallow a non-ok response: a 429 must reach the rate-limit path, and a 5xx / network
       failure must NOT be cached as "this song has no lyrics". */
    function getJson(url) {
      return fetch(url).then(function (r) {
        if (r.status === 429) return { rateLimited: true };
        if (!r.ok) return { failed: true };
        return r.json();
      }).catch(function () { return { failed: true }; });
    }
    Promise.all([getJson(base + "&mode=line"), getJson(base + "&mode=word&fallback=0")]).then(function(results) {
      delete lyrInflight[key];
      var dLine = results[0], dWord = results[1];
      if ((dLine && dLine.rateLimited) || (dWord && dWord.rateLimited)) { var e = new Error("rate-limited"); e.rate = true; throw e; }
      if (dLine && dLine.failed && dWord && dWord.failed) throw new Error("lyrics upstream failed");
      if (dLine && dLine.failed) dLine = null;
      var wordFailed = !!(dWord && dWord.failed);
      if (wordFailed) dWord = null;

      var entry = { empty: true, wordFailed: wordFailed };
      if (dLine && dLine.lines && dLine.lines.length) {
        entry.lines = dLine.lines;
        entry.lineSource = dLine.source;
      } else if (dLine && dLine.plain) {
        entry.plain = dLine.plain;
      }
      
      if (dWord && dWord.lines && dWord.lines.length && dWord.wordSync) {
        entry.wordLines = dWord.lines;
        entry.calibProvider = dWord.calib ? dWord.calib.provider : null;
        entry.wordSource = dWord.source; entry.wordProvider = dWord.provider;
      }
      
      lyrPut(key, entry);
      delete lyrTries[key]; delete lyrFailUntil[key];
      /* the line request worked but the word request blew up: try the word timings once more
         in the background so karaoke can still switch on, instead of staying line-only forever */
      if (entry.wordFailed && entry.lines) {
        setTimeout(function () {
          getJson(base + "&mode=word&fallback=0").then(function (dw) {
            if (dw && dw.lines && dw.lines.length && dw.wordSync) {
              entry.wordLines = dw.lines;
              entry.calibProvider = dw.calib ? dw.calib.provider : null;
              entry.wordSource = dw.source; entry.wordProvider = dw.provider;
              entry.wordFailed = false;
              if (spState.key === key && lyricsOverlay.classList.contains("open")) { lyrRenderedKey = null; }
            }
          });
        }, 4000);
      }

      /* the source is only known now: apply its auto lead (the track-change rule ran before the
         lyrics existed, which is how apple-timed lines ended up shown 400ms early) */
      if (spState.key === key) {
        if (!kTrackHasCustomLead) kLeadMs = autoKLead(key);
        if (!lTrackHasCustomLead) lyrLeadMs = 0;
        if (typeof updateSyncLabel !== "undefined") updateSyncLabel();
      }

      if (spState.key === key && lyricsOverlay.classList.contains("open"))
        renderLyrEntry(key, durationMs);
    }).catch(function (err) {
      delete lyrInflight[key];
      /* cooldown: lyrTick auto-fetches whenever a track has no entry, so without this a failed
         request was re-issued on the very next frame (hammering the api, and "tap to retry"
         could never stay on screen). the retry counter is per track, not per call, so the
         automatic retry really happens once instead of looping every 2.5s forever. */
      var tries = lyrTries[key] || 0;
      if (!err.rate && tries < 1 && lyricsOverlay.classList.contains("open")) {
        lyrTries[key] = tries + 1;
        lyrFailUntil[key] = Date.now() + 3500;
        lyricsHint.textContent = "Trying again";
        setTimeout(function () {
          if (lyricsOverlay.classList.contains("open") && spState.key === key && !lyrStore.has(key))
            fetchLyrics(title, artist, durationMs, true);
        }, 2500);
        return;
      }
      lyrFailUntil[key] = Infinity; /* stay failed until the user taps */
      lyricsLines.innerHTML = "";
      lyricsHint.textContent = err.rate ? "Too many requests. Tap to try again" : "The lyrics did not load. Tap to try again";
      lyricsHint.style.cursor = "pointer";
      lyricsHint.onclick = function () {
        lyricsHint.style.cursor = "";
        lyricsHint.onclick = null;
        delete lyrFailUntil[key]; delete lyrTries[key];
        fetchLyrics(title, artist, durationMs, true);
      };
    });
  }

  var lastHeaderKey = null;
  function setLyricsHeader() {
    /* key on the image too, so the hi-res artwork that arrives later actually replaces the thumbnail */
    var headerKey = spState.key + "|" + (spState.image || "");
    if (lastHeaderKey === headerKey) return;
    lastHeaderKey = headerKey;
    lyricsTitle.textContent = spState.title || "";
    if (spState.trackUrl) {
      lyricsTitle.setAttribute("href", spState.trackUrl);
    } else {
      lyricsTitle.removeAttribute("href");
    }
    lyricsArtist.textContent = "";
    (spState.artists || []).forEach(function (a, i) {
      if (i > 0) {
        lyricsArtist.appendChild(document.createTextNode(", "));
      }
      var link = document.createElement("a");
      link.textContent = a.name;
      if (a.url) { link.href = a.url; link.target = "_blank"; link.rel = "noopener"; }
      lyricsArtist.appendChild(link);
    });
    if (spState.image) {
      lyricsArt.src = spState.image;
      lyricsBg.style.backgroundImage = cssUrl(spState.image);
      if (lyrLight) { lyrLight.set(spState.image); lyrLight.play(spState.playing); }
      if (kTopCover) kTopCover.src = spState.image;
      if (kTopTitle) kTopTitle.textContent = spState.title || "";
      if (kTopArtist) kTopArtist.textContent = spState.artist || "";
      extractDominantColors(spState.image);
    }
  }

  function lyrProgress() {
    if (!spState.durationMs) return;
    var pos = Math.min(lyrPos(), spState.durationMs);
    var p = (pos / spState.durationMs * 100) + "%";
    lyricsProg.style.width = p;
    if (kTopProg) kTopProg.style.width = p;
  }

  function setLyricsPadding() {
    var h = lyricsLines.clientHeight / 2;
    lyricsLines.style.paddingTop = h + "px";
    lyricsLines.style.paddingBottom = h + "px";
  }

  function findKaraokeIndex(pos, hint) {
    var n = karaokeWordList.length;
    if (!n) return -1;
    var i = hint < 0 ? 0 : hint >= n ? n - 1 : hint;
    if (pos >= karaokeWordList[i].start) {
      while (i + 1 < n && karaokeWordList[i + 1].start <= pos) i++;
      return i;
    }
    var lo = 0, hi = n - 1, ans = -1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (karaokeWordList[mid].start <= pos) { ans = mid; lo = mid + 1; }
      else hi = mid - 1;
    }
    return ans;
  }

  function lyrTick() {
    if (!lyricsOverlay.classList.contains("open")) return;
    
    var now = performance.now();
    var dt = Math.max(0, Math.min(now - (kLastFrameTime || now), 100));
    kLastFrameTime = now;
    
    lyrProgress();
    var key = spState.key;
    if (!key) return;
    if (!lyrStore.has(key)) {
      if (!lyrInflight[key] && !(lyrFailUntil[key] > Date.now())) {
        setLyricsHeader();
        fetchLyrics(spState.title, spState.artist, spState.durationMs);
      }
      return;
    }
    if (lyrRenderedKey !== key) {
      setLyricsHeader();
      renderLyrEntry(key, spState.durationMs);
      lyrRenderedKey = key;
      karaokeToggle.classList.toggle("active", karaokeMode);
      lyricsOverlay.classList.toggle("karaoke-mode", karaokeMode);
      lyricsClassicView.style.display = karaokeMode ? "none" : "";
      lyricsKaraokeView.style.display = karaokeMode ? "" : "none";
      return;
    }

    var pos = lyrPos() + (karaokeMode ? kLeadMs : lyrLeadMs) + (headphonesOn ? HEADPHONES_MS : 0);
    var entry = lyrStore.get(key);

    if (Math.abs(lyrPos() - kLastLyrPos) > 1500) kSnapNext = true;
    kLastLyrPos = lyrPos();

    if (karaokeMode && karaokeWordList.length > 0) {
      if (entry && entry.calib && !entry._logged) {
        console.info("[karaoke] provider=" + entry.calib.provider + " ref=" + entry.calib.ref + " offset=" + entry.calib.offsetMs + "ms mad=" + entry.calib.mad + " conf=" + entry.calib.confidence + " kLead=" + kLeadMs);
        entry._logged = true;
        var dbg = document.getElementById("kDebugLabel");
        if (!dbg) {
          dbg = document.createElement("div");
          dbg.id = "kDebugLabel";
          dbg.style.cssText = "position:fixed;bottom:10px;right:10px;font-size:10px;color:rgba(255,255,255,0.5);z-index:9999;display:none;pointer-events:none;";
          document.body.appendChild(dbg);
        }
        dbg.textContent = "[karaoke] p=" + entry.calib.provider + " r=" + entry.calib.ref + " off=" + entry.calib.offsetMs + " mad=" + entry.calib.mad + " conf=" + entry.calib.confidence + " lead=" + kLeadMs;
      }
    
      if (vk) { vk.update(pos, dt, kSnapNext); kSnapNext = false; }
      kActiveIdx = findKaraokeIndex(pos, kActiveIdx);
    } else if (karaokeMode && karaokeWordList.length === 0) {
      toggleKaraokeMode(false);
    } else if (!karaokeMode && entry.lines) {
      var lines = entry.lines;
      var idx = findLyricIndex(lines, pos, lyrActiveIdx);
      if (idx !== lyrActiveIdx) {
        var kids = lyricsLines.children;
        if (idx === lyrActiveIdx + 1) {
          if (lyrActiveIdx >= 0 && kids[lyrActiveIdx]) kids[lyrActiveIdx].className = "lyr-line past";
        } else {
          /* a seek or skipped lines: restyle every line, otherwise seeking back left the lines
             in between marked past and seeking forward left skipped lines unmarked */
          for (var li = 0; li < kids.length; li++) kids[li].className = li < idx ? "lyr-line past" : "lyr-line";
        }
        if (idx >= 0 && kids[idx]) {
          kids[idx].className = "lyr-line active";
          if (Date.now() - lyrUserScrollAt > 3000) {
            var _el = kids[idx];
            var scrollTarget = _el.offsetTop + _el.offsetHeight / 2 - lyricsLines.clientHeight / 2;
            lyricsLines.scrollTo({ top: Math.max(0, scrollTarget), behavior: "smooth" });
          }
        }
        lyrActiveIdx = idx;
      }
      if (idx >= 0 && lyricsLines.children[idx]) {
        var line = lines[idx];
        if (line.hasWords) {
          var wordEls = lyricsLines.children[idx].querySelectorAll(".w");
          var wt = line.words || [];
          var _nl = lines[idx + 1];
          var _lineEnd = _nl ? _nl.time : (line.time + 8000);
          for (var j = 0; j < wordEls.length; j++) {
            var wStart = wt[j] || 0;
            var wEnd = j + 1 < wt.length ? wt[j + 1] : _lineEnd;
            if (!(wEnd > wStart)) wEnd = wStart + 1;
            var chEls = wordEls[j].querySelectorAll(".ch");
            var _n = chEls.length;
            for (var k = 0; k < _n; k++) {
              var _on = pos >= wStart + (wEnd - wStart) * (k / _n);
              var _el = chEls[k];
              if (_el.classList.contains("lit") !== _on) _el.classList.toggle("lit", _on);
            }
          }
        }
      }
    }
  }

  /* ---------- 11c. continuous sync loop ---------- */
  var spEndPollAt = 0;
  var syncIdle = 0;
  function startSyncLoop() {
    clearTimeout(syncIdle);
    bumpLoop("sync");
    var gen = loopGen("sync");
    (function loop() {
      if (loopGen("sync") !== gen) return; /* superseded by a restart */
      loopTick("sync");
      
      if (spState.playing && spState.durationMs) {
        var p = playbackClock.getProgressMs();
        var progPct = Math.min(100, (p / spState.durationMs) * 100);
        spProg.style.width = progPct + "%";
        
        /* track ended: poll, but at most every 1.5s. the clock keeps running past the end, so
           while Spotify still reports the old track this fired again on the very next frame */
        if (p >= spState.durationMs && !spInflight && performance.now() - spEndPollAt > 1500) {
          spEndPollAt = performance.now();
          pollSpotify(true);
        }
      }

      if (lyricsOverlay && lyricsOverlay.classList.contains("open")) {
        lyrTick();
      }

      /* in step with the screen only while the words are on it; otherwise twice a second is plenty */
      if (lyricsOverlay && lyricsOverlay.classList.contains("open")) requestAnimationFrame(loop); else syncIdle = setTimeout(loop, 500);
    })();
  }
  startSyncLoop();
  var karaokeFontsLoaded = false;
  /* light.js: the cover's own light behind the words; made when the view opens for the first time */
  var lyrLight = null, lyrLightTried = false;
  function openLyrics() {
    if (!spState.title) return;
    if (!lyrLightTried && window.ykLight) { lyrLightTried = true; lyrLight = ykLight.create(lyricsBg, { reduced: function () { return !motionOK(); }, level: 0.9 }); lastHeaderKey = null; }
    if (lyrLight) { lyrLight.show(true); lyrLight.play(spState.playing); }
    setLyricsHeader();
    lyricsOverlay.classList.add("open");
    startSyncLoop();
    lyricsOverlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    lyrRenderedKey = null;
    karaokeToggle.classList.toggle("active", karaokeMode);
    lyricsOverlay.classList.toggle("karaoke-mode", karaokeMode);
    lyricsClassicView.style.display = karaokeMode ? "none" : "";
    lyricsKaraokeView.style.display = karaokeMode ? "" : "none";
    resetKIdle();
    if (spState.key) {
      if (lyrStore.has(spState.key)) renderLyrEntry(spState.key, spState.durationMs);
      else if (!lyrInflight[spState.key]) fetchLyrics(spState.title, spState.artist, spState.durationMs);
    }
    paintHeadphones();
    pollSpotify(false); /* fresh sample, keep the history (a hard reset here cost ~100ms of accuracy) */
  }
  function closeLyrics() {
    if (kIdleTimer) clearTimeout(kIdleTimer);
    lyricsOverlay.classList.remove("open", "idle", "karaoke-mode");
    lyricsOverlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lyrLight) setTimeout(function () { if (!lyricsOverlay.classList.contains("open")) lyrLight.show(false); }, 600);
  }
  lyricsBtn.addEventListener("click", openLyrics);
  document.getElementById("lyricsClose").addEventListener("click", closeLyrics);
  document.addEventListener("keydown", function (e) {
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || e.target.isContentEditable) return;
    if (e.key === "Escape" && lyricsOverlay.classList.contains("open")) { closeLyrics(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if ((e.key === "s" || e.key === "S") && lyricsOverlay.classList.contains("open")) doSync();
    if ((e.key === "h" || e.key === "H") && lyricsOverlay.classList.contains("open")) toggleHeadphones();
    if ((e.key === "d" || e.key === "D") && lyricsOverlay.classList.contains("open")) {
       var dbg = document.getElementById("kDebugLabel");
       if (dbg) dbg.style.display = dbg.style.display === "none" ? "block" : "none";
    }
  });
  lyricsLines.addEventListener("wheel", function () { lyrUserScrollAt = Date.now(); }, { passive: true });
  lyricsLines.addEventListener("touchmove", function () { lyrUserScrollAt = Date.now(); }, { passive: true });
  window.addEventListener("resize", function () {
    if (lyricsOverlay.classList.contains("open") && spState.key && lyrStore.get(spState.key) && lyrStore.get(spState.key).lines) {
      setLyricsPadding();
    }
  });

  /* ---------- 12. discord ---------- */
  var dcStatus = document.getElementById("dcStatus"),
      dcName = document.getElementById("dcName"),
      dcAva = document.getElementById("dcAva"),
      dcDot = document.getElementById("dcDot");
  var statusWord = { online: "online", idle: "idle", dnd: "do not disturb", offline: "offline" };
  function pollDiscord() {
    if (!DISCORD_ID || DISCORD_ID.indexOf("YOUR_") === 0) return;
    /* first-party proxy — no third-party cookies, edge-cached 25s */
    fetch("/api/discord", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.username) return;
        dcName.textContent = d.username;
        dcStatus.textContent = statusWord[d.status] || d.status || "offline";
        dcDot.classList.toggle("on", d.status === "online" || d.status === "idle" || d.status === "dnd");
        if (d.avatar) {
          dcAva.style.backgroundImage = cssUrl(d.avatar);
          dcAva.textContent = "";
        }
      })
      .catch(function () {});
  }
  pollDiscord();
  setInterval(function () { if (!document.hidden) pollDiscord(); }, 30000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) pollDiscord(); });
  /* copy the hardcoded 4L username */
  document.getElementById("dcCopyName").addEventListener("click", function () {
    var b = this;
    var done = function (ok) {
      if (ok) b.classList.add("ok");
      setTimeout(function () { b.classList.remove("ok"); }, 1200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(DISCORD_USERNAME).then(function () { done(true); }, function () { done(false); });
    } else { done(false); }
  });
  document.getElementById("dcOpen").addEventListener("click", function (e) {
    if (/android|iphone|ipad|ipod/i.test(navigator.userAgent || "")) {
      e.preventDefault();
      var t = Date.now();
      window.location.href = "discord://discord.com/users/" + DISCORD_ID;
      setTimeout(function () {
        if (Date.now() - t < 1800) {
          window.open("https://discord.com/users/" + DISCORD_ID, "_blank");
        }
      }, 1100);
    }
  });


  /* keep the lyric sync loop alive across tab switches */
  setInterval(function () {
    if (document.hidden) return;
    var st = loopState.sync;
    if (st && performance.now() - st.last > 3000) startSyncLoop();
  }, 2000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) setTimeout(startSyncLoop, 400);
  });
})();
