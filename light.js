/* light.js: the light of a cover, behind the words. The picture itself, far out of focus, stirred slowly like ink in water.
     var l = ykLight.create(host, { reduced: function () {}, level: 1 });   null where there is no WebGL: what is in the host then stays as it is
     l.set(url);  l.play(true or false);  l.show(true or false);  l.destroy();
   The host gets the class "lit" once there is something to see. Used by the lyrics view of the front page and by /play. */
(function (root) {
  "use strict";
  var VS = "attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
  var FS = "precision highp float;varying vec2 u;uniform sampler2D a,b;uniform vec4 k;uniform float r;" + /* k: time, how much of b, level, width over height */
    "float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}" +
    "vec2 fold(vec2 p){return abs(mod(p,2.)-1.);}" +
    "vec3 at(sampler2D t,vec2 p){vec3 c=vec3(0.);for(int i=0;i<8;i++){float n=float(i)*.7854;c+=texture2D(t,fold(p+vec2(cos(n),sin(n))*(mod(float(i),2.)<.5?.055:.11))).rgb;}return c/8.;}" +
    "void main(){vec2 p=(u-.5)*vec2(min(k.w,1.8),1.)*.62+.5;float t=k.x;" +
    "for(int i=1;i<5;i++){float n=float(i);p+=vec2(sin(p.y*n*1.7+t*(.21+.05*n)+n*1.9),cos(p.x*n*1.5-t*(.17+.04*n)+n*2.7))*.21/n;}" +
    "float s=sin(t*.05)*.5,c=cos(t*.05);p=(p-.5)*mat2(c,s,-s,c)+.5;" +
    "vec3 m=mix(at(a,p),at(b,p+.07),k.y);float g=dot(m,vec3(.3,.6,.1));m=max(mix(vec3(g),m,1.55),0.);" +
    "float v=.78+.22*sin(p.x*2.3+p.y*1.7+t*.13);m*=v*k.z*(1.-.45*smoothstep(.35,1.05,length((u-.5)*vec2(1.15,1.))));" +
    "gl_FragColor=vec4(m+(h(gl_FragCoord.xy+fract(t)*91.)+h(gl_FragCoord.yx+fract(t)*37.)-1.)/255.,1.);}";
  function create(host, opts) {
    opts = opts || {}; var level = 0.34 * (opts.level || 1), c = document.createElement("canvas"), g = c.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true }), info = g && g.getExtension("WEBGL_debug_renderer_info"); if (!g || (info && /swiftshader|llvmpipe|software|basic render/i.test(g.getParameter(info.UNMASKED_RENDERER_WEBGL)))) return null;
    function sh(t, s) { var x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); return x; }
    var pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null; g.useProgram(pr);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); var l = g.getAttribLocation(pr, "p"); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
    var K = g.getUniformLocation(pr, "k"), tex = [0, 1].map(function (n) { var t = g.createTexture(); g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, t); [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach(function (w) { g.texParameteri(g.TEXTURE_2D, w, g.CLAMP_TO_EDGE); }); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); g.uniform1i(g.getUniformLocation(pr, n ? "b" : "a"), n); return t; });
    var small = document.createElement("canvas"); small.width = small.height = 16; var s2 = small.getContext("2d");
    var t = Math.random() * 90, side = 0, mix = 0, goal = 0, pace = 1, want = 1, shown = false, raf = 0, last = 0, url = "", dead = false;
    c.className = "light"; c.setAttribute("aria-hidden", "true"); host.appendChild(c);
    function size() { var w = Math.max(2, Math.round(host.clientWidth / 1.5)), h = Math.max(2, Math.round(host.clientHeight / 1.5)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; g.viewport(0, 0, w, h); } }
    function draw() { g.uniform4f(K, t, mix, level, c.width / Math.max(1, c.height)); g.drawArrays(g.TRIANGLES, 0, 3); }
    function frame(now) {
      raf = 0; if (dead || !shown || document.hidden) { last = 0; return; }
      var dt = Math.min(0.06, (now - (last || now)) / 1000), still = opts.reduced && opts.reduced(); last = now; pace += (want - pace) * (1 - Math.exp(-dt * 1.4)); if (!still) t += dt * pace * 2.1; mix += (goal - mix) * (still ? 1 : 1 - Math.exp(-dt * 2.2)); if (Math.abs(goal - mix) < 0.002) mix = goal;
      size(); draw(); if (!still || mix !== goal) raf = requestAnimationFrame(frame); else last = 0;
    }
    function go() { if (!raf && shown && !dead) raf = requestAnimationFrame(frame); }
    document.addEventListener("visibilitychange", go); addEventListener("resize", go); c.addEventListener("webglcontextlost", function () { dead = true; host.classList.remove("lit"); });
    return {
      set: function (u) {
        if (!u || u === url) return; url = u; var im = new Image(); if (!/^(data|blob):/.test(u)) im.crossOrigin = "anonymous";
        im.onload = function () {
          if (dead || u !== url) return; try { s2.clearRect(0, 0, 16, 16); s2.imageSmoothingQuality = "high"; s2.drawImage(im, 0, 0, 16, 16); side = goal ? 0 : 1; g.activeTexture(g.TEXTURE0 + side); g.bindTexture(g.TEXTURE_2D, tex[side]); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, small); } catch (e) { host.classList.remove("lit"); return; } // a server that does not lend its picture: the old way
          goal = side; if (!host.classList.contains("lit")) mix = goal; host.classList.add("lit"); go();
        };
        im.onerror = function () { if (u === url) host.classList.remove("lit"); }; im.src = u;
      },
      play: function (on) { want = on ? 1 : 0.22; go(); }, show: function (on) { shown = on; go(); }, destroy: function () { dead = true; document.removeEventListener("visibilitychange", go); removeEventListener("resize", go); c.remove(); host.classList.remove("lit"); }
    };
  }
  root.ykLight = { create: create };
})(window);
