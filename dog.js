/* yoshik.xyz — a tiny pixel dog that follows the cursor.
   Starts at the top left, runs after the pointer, flies (ears up, legs out) to catch up
   when the cursor is far, sits when it arrives, falls asleep when you stop, and hops with a
   heart when you click. Drawn in code (no sprite sheet), ~30x24 px on screen, never takes
   pointer events, hidden for reduced motion and while the lyrics overlay is open. */
(function () {
  /* only where there is a cursor to follow, and never for reduced motion */
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  var GW = 20, GH = 22;            /* drawing grid: 20 wide, 22 tall (top rows hold hearts / z's) */
  var SCALE = 1.5;                 /* css px per grid cell */
  var dpr = Math.min(window.devicePixelRatio || 1, 3);
  var cv = document.createElement("canvas");
  cv.className = "dog";
  cv.setAttribute("aria-hidden", "true");
  cv.width = Math.round(GW * SCALE * dpr);
  cv.height = Math.round(GH * SCALE * dpr);
  cv.style.width = GW * SCALE + "px";
  cv.style.height = GH * SCALE + "px";
  var ctx = cv.getContext("2d");
  var U = SCALE * dpr;

  var C = { b: "#d99a52", d: "#9c5f2a", w: "#fff3df", k: "#1b1410", p: "#ff8fa3", h: "#ff5c7a", z: "#9aa3b5" };

  function px(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x * U), Math.round(y * U), Math.ceil(w * U), Math.ceil(h * U)); }

  /* all poses face right; grid y=21 is the ground */
  function drawDog(pose, f, blink) {
    var lift = pose === "fly" ? -2 : 0;
    var g = 21 + lift;
    if (pose === "sleep") {
      px(4, g - 4, 10, 4, C.b);           /* body lying down */
      px(6, g - 1, 6, 1, C.w);
      px(12, g - 6, 6, 6, C.b);           /* head resting */
      px(17, g - 3, 2, 2, C.w);
      px(18, g - 3, 1, 1, C.k);           /* nose */
      px(14, g - 4, 2, 1, C.k);           /* closed eye */
      px(12, g - 6, 2, 3, C.d);           /* ear flat */
      px(2, g - 2, 3, 1, C.b);            /* tail curled */
      return;
    }
    if (pose === "sit") {
      px(7, g - 9, 6, 7, C.b);            /* upright body */
      px(9, g - 6, 3, 4, C.w);            /* chest */
      px(5, g - 4, 5, 4, C.b);            /* haunch */
      px(10, g - 2, 1, 2, C.b); px(12, g - 2, 1, 2, C.b);      /* front legs */
      px(10, g - 1, 1, 1, C.w); px(12, g - 1, 1, 1, C.w);
      var wag = f % 2 ? 0 : 1;
      px(2 + wag, g - 2 - wag, 3, 1, C.b); /* wagging tail */
      drawHead(10, g - 15, false, blink);
      return;
    }
    /* run / fly / jump: horizontal body */
    px(4, g - 9, 10, 5, C.b);
    px(7, g - 5, 6, 1, C.w);              /* belly */
    if (pose === "fly") {
      px(13, g - 6, 3, 1, C.b); px(1, g - 6, 3, 1, C.b);       /* legs stretched out like superman */
      px(15, g - 6, 1, 1, C.w); px(1, g - 6, 1, 1, C.w);
      px(2, g - 11, 2, 2, C.b);                                 /* tail up */
    } else {
      var a = f % 2;                                            /* two-frame gallop */
      var front = a ? [12, 13] : [11, 14], back = a ? [5, 6] : [4, 7];
      [front[0], front[1], back[0], back[1]].forEach(function (x, i) {
        var hgt = (a ? i % 2 === 0 : i % 2 === 1) ? 4 : 3;
        px(x, g - 4, 1, hgt, C.b); px(x, g - 4 + hgt - 1, 1, 1, C.w);
      });
      px(2, g - 10 + (a ? 0 : 1), 2, 2, C.b);                   /* tail bobbing */
    }
    drawHead(12, g - 14, pose === "fly" || pose === "jump", blink);
  }

  function drawHead(x, y, earsUp, blink) {
    px(x, y, 6, 6, C.b);                  /* head */
    px(x + 5, y + 3, 3, 2, C.w);          /* snout */
    px(x + 7, y + 3, 1, 1, C.k);          /* nose */
    if (blink) px(x + 3, y + 2, 2, 1, C.k); else px(x + 3, y + 1, 1, 2, C.k);   /* eye */
    px(x + 6, y + 5, 1, 1, C.p);          /* tongue */
    if (earsUp) { px(x, y - 3, 2, 3, C.d); px(x + 2, y - 2, 1, 2, C.d); }       /* ears flapping up */
    else px(x - 1, y, 2, 4, C.d);         /* floppy ear */
  }

  function drawHeart(x, y, c) {
    px(x, y + 1, 1, 1, c); px(x + 2, y + 1, 1, 1, c); px(x + 1, y + 1, 1, 1, c);
    px(x, y, 1, 1, c); px(x + 2, y, 1, 1, c); px(x + 1, y + 2, 1, 1, c);
  }

  /* ---------- state ---------- */
  var saved = null;
  try { saved = JSON.parse(sessionStorage.getItem("yk-dog") || "null"); } catch (e) {}
  var x = saved ? saved.x : 18, y = saved ? saved.y : 18;    /* top-left corner of the sprite, viewport px */
  var tx = x, ty = y, face = saved ? saved.face : 1;
  var pose = "sit", frame = 0, lastFrame = 0, lastMove = performance.now();
  var jumpT = -1, hearts = [], blinkUntil = 0;
  var W = GW * SCALE, H = GH * SCALE;
  /* a position saved in a wider window can be off screen in this one */
  x = tx = Math.max(4, Math.min(innerWidth - W - 4, x)); y = ty = Math.max(4, Math.min(innerHeight - H - 4, y));
  var lastSig = "", lastTf = "", lastVis = "";

  function setTarget(cx, cy) {
    /* sit just below-left of the cursor so it never covers what you're pointing at */
    tx = Math.max(4, Math.min(innerWidth - W - 4, cx - W - 10));
    ty = Math.max(4, Math.min(innerHeight - H - 4, cy - H + 18));
    lastMove = performance.now();
  }
  addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") setTarget(e.clientX, e.clientY); }, { passive: true });
  addEventListener("click", function (e) {
    if (e.clientX || e.clientY) setTarget(e.clientX, e.clientY);
    if (jumpT < 0) jumpT = 0;
    hearts.push({ t: 0, x: 8 + Math.random() * 4 });
    lastMove = performance.now();
  }, { passive: true });
  addEventListener("resize", function () { x = Math.min(x, innerWidth - W - 4); y = Math.min(y, innerHeight - H - 4); tx = Math.min(tx, innerWidth - W - 4); ty = Math.min(ty, innerHeight - H - 4); });

  var overlay = document.getElementById("lyricsOverlay");
  var prev = performance.now();
  function tick(now) {
    var dt = Math.min(48, now - prev) / 16.67; prev = now;
    var dx = tx - x, dy = ty - y, dist = Math.hypot(dx, dy);
    var moving = dist > 3;
    if (moving) {
      var fly = dist > 260;
      var speed = fly ? Math.min(14, dist * 0.09) : Math.min(5.5, 1.2 + dist * 0.05);
      var step = Math.min(dist, speed * dt);
      x += dx / dist * step; y += dy / dist * step;
      if (Math.abs(dx) > 2) face = dx > 0 ? 1 : -1;
      pose = fly ? "fly" : "run";
    } else {
      var idle = now - lastMove;
      pose = idle > 9000 ? "sleep" : "sit";
    }
    if (jumpT >= 0) { jumpT += dt; if (jumpT > 24) jumpT = -1; }
    if (now - lastFrame > (pose === "fly" ? 90 : pose === "run" ? 110 : 420)) { frame++; lastFrame = now; }
    if (pose === "sit" && Math.random() < 0.004) blinkUntil = now + 140;

    var hop = jumpT >= 0 ? Math.sin(jumpT / 24 * Math.PI) * 10 : (pose === "fly" ? Math.sin(now / 90) * 2 : 0);
    /* only touch the dom and redraw when something changed: sitting or asleep, most frames are
       identical, and this used to clear and repaint the canvas 60 times a second regardless */
    var tf = "translate3d(" + x.toFixed(1) + "px," + (y - hop).toFixed(1) + "px,0)";
    if (tf !== lastTf) { cv.style.transform = tf; lastTf = tf; }
    var vis = overlay && overlay.classList.contains("open") ? "hidden" : "visible";
    if (vis !== lastVis) { cv.style.visibility = vis; lastVis = vis; }
    var drawPose = jumpT >= 0 ? "jump" : pose, blinking = now < blinkUntil;
    var sig = drawPose + frame + face + blinking + (pose === "sleep" ? Math.floor((now / 700) % 3 * 8) : "");
    if (sig === lastSig && !hearts.length) { requestAnimationFrame(tick); return; }
    lastSig = sig;

    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.save();
    if (face < 0) { ctx.translate(cv.width, 0); ctx.scale(-1, 1); }
    drawDog(drawPose, frame, blinking);
    ctx.restore();
    /* hearts float up from the dog; z's while asleep */
    hearts = hearts.filter(function (hh) { hh.t += dt; return hh.t < 40; });
    hearts.forEach(function (hh) { ctx.globalAlpha = 1 - hh.t / 40; drawHeart(face > 0 ? hh.x + 4 : GW - hh.x - 7, 5 - hh.t / 8, C.h); ctx.globalAlpha = 1; });
    if (pose === "sleep") {
      var zt = (now / 700) % 3;
      ctx.fillStyle = C.z; ctx.font = (4 * U) + "px monospace";
      ctx.globalAlpha = 0.8; ctx.fillText("z", (face > 0 ? 15 : 3) * U, (8 - zt) * U); ctx.globalAlpha = 1;
    }
    requestAnimationFrame(tick);
  }

  addEventListener("pagehide", function () { try { sessionStorage.setItem("yk-dog", JSON.stringify({ x: Math.round(x), y: Math.round(y), face: face })); } catch (e) {} });
  document.body.appendChild(cv);
  requestAnimationFrame(tick);
})();
