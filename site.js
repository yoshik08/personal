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
  if (mc) mc.addEventListener("click", function () {
    var done = function () { mc.classList.add("ok"); setTimeout(function () { mc.classList.remove("ok"); }, 1200); };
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
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      if (!open) {
        panel.hidden = false;
        if (reduce) return;
        var h = panel.scrollHeight;
        panel.animate([{ height: "0px" }, { height: h + "px" }], { duration: 200, easing: "ease-out" });
      } else {
        if (reduce) { panel.hidden = true; return; }
        var a = panel.animate([{ height: panel.scrollHeight + "px" }, { height: "0px" }], { duration: 200, easing: "ease-out" });
        a.onfinish = function () { panel.hidden = true; };
      }
    });
  });

  /* case-study gallery tabs */
  document.querySelectorAll(".gallery").forEach(function (g) {
    var tabs = g.querySelectorAll("[role=tab]"), panes = g.querySelectorAll(".g-pane");
    tabs.forEach(function (t) {
      t.addEventListener("click", function () {
        tabs.forEach(function (x) { x.setAttribute("aria-selected", String(x === t)); });
        panes.forEach(function (p) { p.hidden = p.getAttribute("data-k") !== t.getAttribute("data-k"); });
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
    addEventListener("resize", update);
    update();
  }
})();
