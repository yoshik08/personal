/* yoshik.xyz — shared page behaviour: theme, copy email, reveal on scroll,
   mini-project accordion, case-study gallery tabs and the section pill. */
(function () {
  var root = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* theme toggle: circle reveal from the button where view transitions exist */
  var themeBtn = document.getElementById("themeBtn");
  if (themeBtn) themeBtn.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    if (!reduce) {
      themeBtn.classList.remove("pop");
      void themeBtn.offsetWidth; /* restart the animation on quick repeat clicks */
      themeBtn.classList.add("pop");
    }
    var apply = function () {
      root.setAttribute("data-theme", next);
      /* keep the browser chrome (mobile address bar) in step with the page */
      var tc = document.querySelector('meta[name="theme-color"]');
      if (tc) tc.content = next === "light" ? "#f9f9f9" : "#100f0f";
      try { localStorage.setItem("yk-theme", next); } catch (e) {}
    };
    if (!document.startViewTransition || reduce) { apply(); return; }
    var r = themeBtn.getBoundingClientRect();
    root.style.setProperty("--vt-x", (r.left + r.width / 2) + "px");
    root.style.setProperty("--vt-y", (r.top + r.height / 2) + "px");
    document.startViewTransition(apply);
  });

  if (themeBtn) themeBtn.addEventListener("animationend", function () { themeBtn.classList.remove("pop"); });

  /* copy email (homepage) */
  var mc = document.getElementById("mailCopy");
  var mcTimer = 0;
  if (mc) mc.addEventListener("click", function () {
    /* clear the previous timer, or a quick second click had its tick removed early by the first */
    var done = function () { mc.classList.add("ok"); clearTimeout(mcTimer); mcTimer = setTimeout(function () { mc.classList.remove("ok"); }, 1200); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText("me@yoshik.xyz").then(done, function () { location.href = "mailto:me@yoshik.xyz"; });
    else location.href = "mailto:me@yoshik.xyz";
  });

  /* fade-in-up on view */
  var els = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in-view"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -40px 0px" });
    els.forEach(function (el) { io.observe(el); });
  } else {
    els.forEach(function (el) { el.classList.add("in-view"); });
  }

  /* mini / side projects accordion (height animates like a collapsible) */
  document.querySelectorAll(".mini-btn").forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute("aria-controls"));
    if (!panel) return;
    var anim = null;
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      /* start from wherever a running animation is, and drop it: its finish handler used to hide
         a panel that had been reopened mid-close */
      var from = panel.hidden ? 0 : panel.getBoundingClientRect().height;
      if (anim) { anim.onfinish = null; anim.cancel(); anim = null; }
      if (!open) {
        panel.hidden = false;
        if (reduce) return;
        anim = panel.animate([{ height: from + "px" }, { height: panel.scrollHeight + "px" }], { duration: 200, easing: "ease-out" });
        anim.onfinish = function () { anim = null; };
      } else {
        if (reduce) { panel.hidden = true; return; }
        anim = panel.animate([{ height: from + "px" }, { height: "0px" }], { duration: 200, easing: "ease-out" });
        anim.onfinish = function () { anim = null; panel.hidden = true; };
      }
    });
  });

  /* case-study gallery tabs */
  document.querySelectorAll(".gallery").forEach(function (g) {
    var tabs = g.querySelectorAll("[role=tab]"), panes = g.querySelectorAll(".g-pane");
    var select = function (t) {
      tabs.forEach(function (x) { x.setAttribute("aria-selected", String(x === t)); x.tabIndex = x === t ? 0 : -1; });
      panes.forEach(function (p) { p.hidden = p.getAttribute("data-k") !== t.getAttribute("data-k"); });
    };
    tabs.forEach(function (t, i) {
      t.tabIndex = t.getAttribute("aria-selected") === "true" ? 0 : -1;
      t.addEventListener("click", function () { select(t); });
      /* arrow keys move between tabs, as the tab pattern expects */
      t.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        var n = tabs[(i + d + tabs.length) % tabs.length];
        select(n); n.focus();
      });
    });
  });

  /* floating section pill with reading progress (case studies) */
  var pill = document.getElementById("tocPill");
  var body = document.querySelector(".cs-body");
  if (pill && body) {
    var heads = Array.prototype.slice.call(body.querySelectorAll(".cs-h2"));
    var label = document.getElementById("tocLabel"), ring = document.getElementById("tocRing");
    var ticking = false;
    var update = function () {
      ticking = false;
      var top = body.getBoundingClientRect().top + scrollY;
      var bottom = top + body.offsetHeight;
      var y = scrollY + innerHeight * 0.35;
      var cur = null;
      heads.forEach(function (h) { if (h.getBoundingClientRect().top + scrollY <= y) cur = h; });
      var show = cur && scrollY + innerHeight < bottom + innerHeight * 0.6;
      pill.classList.toggle("on", !!show);
      if (cur) label.textContent = cur.textContent;
      var pct = Math.max(0, Math.min(1, (scrollY + innerHeight - top) / (bottom - top)));
      ring.style.strokeDashoffset = String(100 - pct * 100);
    };
    addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener("resize", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }
})();
