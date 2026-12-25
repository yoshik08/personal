// The dark room in the hero: six letters that are lamps, standing on a wet floor. Each letter is a project; opened, it
// widens into that project's cover and the others make room, so the line stays full. One picture, one shader, no library.
//   The picture plane IS the wall of letters (a shift lens), so letters are never distorted and links can lie on top of them.
//   Every pixel below the letters is a point on the floor. It gets the light of all six lamps (exact for a rectangle over a
//   floor) and a mirror image that gets rougher with distance, where the ground is dry, and where somebody touches the water.
import { ink, metrics, MIN, MAX } from './type.js';

const N = 6, WORD = 'YOSHIK', KEYS = [25, 50, 88, 117, 151], DROPS = 8;
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2D;
out vec4 o;
uniform vec2 uOrg; uniform float uS, uT, uPx, uIn; uniform vec3 uCam;
uniform vec4 uRect[${N}]; uniform vec4 uCol[${N}]; uniform vec4 uSt[${N}]; /* key, open, power, cover shown */
uniform sampler2D uSdf, uC0, uC1, uFl; uniform vec3 uPass; /* 1 while the floor is drawn; otherwise how to look it up */ uniform ivec2 uSlot; uniform vec4 uDrop[${DROPS}];
const float PAD = .22, RANGE = .2, CELL = 256.;
/* how wide the ink is in every cell of the picture of letters */
const float INK[30] = float[30](.638,.793,1.029,1.355,1.859, .652,.790,1.,1.289,1.735, .582,.691,.856,1.104,1.496, .608,.714,.875,1.132,1.545, .276,.304,.347,.411,.512, .624,.742,.921,1.215,1.695);
float cell(int i, float col, vec2 q){
  float W = INK[i*5+int(col)]; q.x = (PAD+(q.x<0. ? q.x : q.x>1. ? W+q.x-1. : q.x*W))/(W+2.*PAD);
  q = clamp(q, .5/CELL, 1.-.5/CELL); return textureLod(uSdf, vec2((col+q.x)/5., (float(i)+q.y)/6.), 0.).r; }
float sdf(int i, vec2 P){
  vec4 r = uRect[i]; float w = r.y-r.x;
  vec2 c = vec2((r.x+r.y)*.5, (r.z+r.w)*.5), h = vec2(w, r.w-r.z)*.5;
  vec2 q = abs(P-c)-h+.035; float box = -(length(max(q,0.))+min(max(q.x,q.y),0.)-.035);
  float op = uSt[i].y; if(op > .995) return box;
  float t = P.x<r.x ? P.x-r.x : P.x>r.y ? 1.+P.x-r.y : (P.x-r.x)/w; /* 0 to 1 on the letter, beyond that in capital heights */
  vec2 u = vec2(t, (r.w-P.y+PAD)/(1.+2.*PAD));
  float g = -RANGE;
  if(t>-PAD&&t<1.+PAD&&u.y>0.&&u.y<1.){ float k = uSt[i].x, a = min(floor(k), 3.); g = (mix(cell(i,a,u), cell(i,a+1.,u), k-a)-.5)*2.*RANGE; }
  else g = -RANGE - max(max(-t-PAD, t-1.-PAD), max(-u.y, u.y-1.));
  return mix(g, box, op);
}
vec3 face(int i, vec2 P, float lod){
  vec3 c = uCol[i].rgb; float s = uSt[i].w;
  if(s > .003){
    vec4 r = uRect[i]; vec2 uv = vec2(.5+(P.x-(r.x+r.y)*.5)/1.6, 1.-(P.y-r.z)/(r.w-r.z)); uv = clamp(uv, .002, .998);
    vec3 t = i==uSlot.x ? textureLod(uC0, uv, lod).rgb : i==uSlot.y ? textureLod(uC1, uv, lod).rgb : c;
    c = mix(c, t*t, s);
  }
  return c*uSt[i].z;
}
float hash(vec2 p){ vec3 a = fract(vec3(p.xyx)*.1031); a += dot(a, a.yzx+33.33); return fract((a.x+a.y)*a.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ return noise(p)*.5+noise(p*2.03+7.)*.27+noise(p*4.1+3.)*.15+noise(p*8.3)*.08; }
float ang(vec2 r, float X, float q){ return (atan((r.y-X)/q)-atan((r.x-X)/q))/q; }
void main(){
  vec2 P = (vec2(gl_FragCoord.x, gl_FragCoord.y)-uOrg)/uS;
  vec3 col = vec3(0.);
  if(uPass.x < .5 && P.y < 0.){ o = vec4(textureLod(uFl, gl_FragCoord.xy*uPass.yz, 0.).rgb+(hash(gl_FragCoord.xy+fract(uT)*61.)-.5)/255., 1.); return; }
  if(P.y >= 0.){
    for(int i=0;i<${N};i++){
      vec4 r = uRect[i]; if(P.x<r.x-.5||P.x>r.y+.5||P.y<r.z-.5||P.y>r.w+.5) continue;
      float d = sdf(i, P), a = smoothstep(-uPx, uPx, d);
      vec3 f = face(i, P, 0.);
      col = mix(col, f, a);
    }
  } else {
    float t = uCam.y/(uCam.y-P.y), z = uCam.z*(1.-t);
    vec2 G = vec2(uCam.x+(P.x-uCam.x)*t, z);
    /* the ground: wet where the noise is low, dry and rough where it is high */
    float big = fbm(G*vec2(2.3,3.4)+3.1), fine = fbm(G*vec2(26.,30.));
    float dry = smoothstep(.40, .78, big+.34*(fine-.5));
    vec2 n = (vec2(noise(G*vec2(5.,9.)+uT*.16), noise(G*vec2(6.,8.)-uT*.13+40.))-.5)*.011;
    n += (vec2(noise(G*90.), noise(G*90.+17.))-.5)*mix(.006,.042,dry);
    for(int i=0;i<${DROPS};i++){
      vec4 d = uDrop[i]; float age = uT-d.z; if(d.w<=0.||age>2.6) continue;
      vec2 v = G-d.xy; float l = length(v), front = age*.62;
      float w = sin((l-front)*46.)*exp(-pow((l-front)*7.,2.))*exp(-age*1.7)*d.w;
      n += v/max(l,.01)*w*.05;
    }
    float dist = z*1.25+.02;
    vec2 M = vec2(P.x, -P.y) + n*dist*vec2(1.6,3.4);
    float blur = .004+z*mix(.014,.085,dry), lod = clamp(log2(blur*640.), 0., 7.);
    vec3 refl = vec3(0.); float j = hash(gl_FragCoord.xy)-.5;
    for(int s=0;s<5;s++){
      vec2 Q = M; Q.y += (float(s)-2.+j)*blur*.95; if(Q.y<0.) Q.y = -Q.y*.4;
      vec3 c = vec3(0.); for(int i=0;i<${N};i++){
        vec4 r = uRect[i]; if(Q.x<r.x-.3||Q.x>r.y+.3||Q.y>r.w+.3||Q.y<r.z-.3) continue;
        c += face(i, Q, lod)*smoothstep(-blur, blur, sdf(i, Q));
      }
      refl += c;
    }
    refl *= .2;
    vec3 E = vec3(0.);
    for(int i=0;i<${N};i++){
      vec4 r = uRect[i]; float q0 = sqrt(z*z+r.z*r.z)+.004, q1 = sqrt(z*z+r.w*r.w);
      float e = z*.5*(ang(r.xy,G.x,q0)-ang(r.xy,G.x,q1))/3.1416;
      E += uCol[i].rgb*uSt[i].z*max(e,0.)*mix(.6,1.9,uSt[i].y);
    }
    float cs = uCam.y/length(vec3(G.x-uCam.x, uCam.y, uCam.z-z));
    float F = .05+.95*pow(1.-cs, 4.);
    col = refl*F*mix(2.5,1.05,dry)*mix(1.,.45+1.1*fine,dry)*exp(-z*.75) + E*mix(.006,.05,dry)*smoothstep(.25,.8,fine);
    col *= smoothstep(0., .02, -P.y)*.35+.65;
    float bottom = uOrg.y/uS; col *= smoothstep(-bottom, -bottom+.42, P.y)*uIn;
  }
  col = sqrt(max(col, 0.));
  o = vec4(col+(hash(gl_FragCoord.xy+fract(uT)*61.)-.5)/255.*step(.0001, dot(col,col)), 1.);
}`;

const lin = (hex) => [1, 3, 5].map((k) => (parseInt(hex.slice(k, k + 2), 16) / 255) ** 2);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export function room(hero) {
  const canvas = hero.querySelector('canvas');
  const links = [...hero.querySelectorAll('.lamp')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  const lamps = links.map((a, i) => ({ a, ch: WORD[i], c: lin(a.dataset.c), poster: a.dataset.cover, film: a.dataset.film, w: 0, open: 0, flood: 0, show: 0, power: reduce ? 1 : 0, x: 0, y: 0, fall: reduce ? 0 : 3, hit: reduce }));
  let W = 0, H = 0, S = 1, dpr = 1, scale = 1, m = 0, rows = 1, orgY = 0, active = -1, dirty = true, visible = true, settle = true, settled = 0, ready = false; // ready: the picture can be drawn; until then (or without WebGL for good) the letters are text
  const GAP = 0.055;

  // ---------- where everything stands (CSS pixels; also used without WebGL) ----------
  function measure() {
    W = hero.clientWidth; H = hero.clientHeight;
    m = Math.max(16, W * 0.022);
    const tall = W / H < 0.95;
    rows = tall ? 3 : 1;
    const inner = W - 2 * m;
    if (tall) { S = Math.min(inner / 2.15, H * 0.18); orgY = Math.min(H * 0.7, 112 + S * 3 + S * GAP * 2); }
    else { S = Math.min(H * 0.35, inner / 5.6); orgY = Math.max(96 + S, H * 0.56); }
    dirty = true;
  }
  function place() {
    const per = N / rows, inner = (W - 2 * m) / S;
    for (let r = 0; r < rows; r++) {
      const row = lamps.slice(r * per, r * per + per);
      const free = inner - GAP * (per - 1);
      /* an opened letter takes what the others can spare without getting thin */
      const wide = Math.min(1.6, rows > 1 ? free * 0.76 : Math.max(free * 0.3, free - row.reduce((s, l) => s + ink(l.ch, 56), 0) * (per - 1) / per));
      const total = (k) => row.reduce((s, l) => s + ink(l.ch, k) * (1 - l.open) + wide * l.open, 0);
      let lo = MIN, hi = MAX;
      for (let k = 0; k < 14; k++) { const q = (lo + hi) / 2; if (total(q) > free) hi = q; else lo = q; }
      const k = (lo + hi) / 2;
      const solid = row.reduce((s, l) => s + wide * l.open, 0), soft = total(k) - solid;
      const sx = soft > 0.01 ? (free - solid) / soft : 1;
      let x = m / S;
      for (const l of row) {
        l.w = ink(l.ch, k) * (1 - l.open) * sx + wide * l.open; l.x = x; l.y = (rows - 1 - r) * (1 + GAP); l.k = k; x += l.w + GAP;
        /* the links are only places to point at while the picture is drawn: they need not follow every frame */
        if (!ready || settle) { l.a.style.transform = `translate(${(l.x * S).toFixed(1)}px, ${(orgY - (l.y + l.fall + 1) * S).toFixed(1)}px)`; l.a.style.width = (l.w * S).toFixed(1) + 'px'; l.a.style.height = S.toFixed(1) + 'px'; }
        if (!ready) { const sx = (l.w / ink(l.ch, k)).toFixed(4); l.t.style.fontSize = S.toFixed(1) + 'px'; l.t.style.fontVariationSettings = `"wdth" ${k.toFixed(2)}`; l.t.style.transform = `scaleX(${sx}) translateX(${(-metrics(l.ch, k)[1] * S).toFixed(2)}px)`; l.t.style.opacity = l.power * (1 - l.show); l.a.style.setProperty('--show', l.show.toFixed(3)); }
      }
    }
  }

  // ---------- picture ----------
  let floorTex, floorBuf, floorW = 1, floorH = 1;
  let U = {}, slots = [], drops = [], dropAt = 0;
  /** Translating the shader can take a second or two on Windows. It happens beside the page, never in front of it. */
  async function prepare() {
    const info = gl && gl.getExtension('WEBGL_debug_renderer_info');
    if (!gl || (info && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))) return; // no graphics card: text it is
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    const par = gl.getExtension('KHR_parallel_shader_compile'), im = new Image(); im.src = hero.dataset.sdf;
    if (par) while (!gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 30));
    if (gl.isContextLost() || !gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    await im.decode();
    {
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      for (const n of ['uIn', 'uOrg', 'uS', 'uT', 'uPx', 'uCam', 'uRect', 'uCol', 'uSt', 'uSdf', 'uC0', 'uC1', 'uFl', 'uPass', 'uSlot', 'uDrop']) U[n] = gl.getUniformLocation(pr, n);
      const tex = (unit, mip) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); return t; };
      tex(0, false); gl.uniform1i(U.uSdf, 0); gl.uniform1i(U.uC0, 1); gl.uniform1i(U.uC1, 2);
      // Two covers at most are in sight at once: the one that opens and the one that closes
      slots = [1, 2].map((unit) => ({ unit, tex: tex(unit, true), lamp: -1, used: 0 }));
      floorTex = tex(3, false); gl.uniform1i(U.uFl, 3); floorBuf = gl.createFramebuffer();
    }
    gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im);
    canvas.addEventListener('webglcontextlost', () => { ready = false; hero.classList.remove('gl'); dirty = true; });
    ready = true; size(); place(); draw((performance.now() - T0) / 1000, performance.now()); hero.classList.add('gl');
    (window.requestIdleCallback || setTimeout)(() => lamps.forEach((_, i) => load(i)));
    if (active >= 0) take(active);
  }

  function put(slot, src) {
    gl.activeTexture(gl.TEXTURE0 + slot.unit); gl.bindTexture(gl.TEXTURE_2D, slot.tex);
    const w = src.videoWidth || src.naturalWidth, h = src.videoHeight || src.naturalHeight;
    /* the room for the picture is made once; every further frame of a film is copied into it */
    if (slot.w === w && slot.h === h) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); slot.w = w; slot.h = h; }
    gl.generateMipmap(gl.TEXTURE_2D); dirty = true;
  }
  function load(i) {
    const l = lamps[i];
    if (!l.img) { l.img = new Image(); l.img.decoding = 'async'; l.img.src = l.poster; l.ready = l.img.decode().catch(() => {}); }
    return l.ready;
  }
  async function take(i) {
    let s = slots.find((x) => x.lamp === i);
    if (!s) { s = slots.reduce((a, b) => (a.used < b.used ? a : b)); s.lamp = i; s.has = false; }
    s.used = performance.now();
    await load(i);
    if (s.lamp !== i) return;
    if (!s.has && lamps[i].img.naturalWidth) { put(s, lamps[i].img); s.has = true; }
    if (reduce || !lamps[i].film || navigator.connection?.saveData) return;
    const l = lamps[i];
    if (!l.v) { l.v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: l.film }); }
    if (active === i) l.v.play().catch(() => {});
  }

  // ---------- opening and closing ----------
  const say = hero.querySelector('.say'), about = hero.querySelector('.tell');
  function open(i) {
    if (i === active) return;
    if (active >= 0) lamps[active].v?.pause();
    active = i; dirty = true;
    links.forEach((a, k) => a.classList.toggle('on', k === i));
    hero.classList.toggle('opened', i >= 0);
    if (i >= 0) {
      const d = links[i].dataset;
      about.querySelector('.tell-n').textContent = d.name; about.querySelector('.tell-l').textContent = d.line; about.querySelector('.tell-a').href = links[i].href;
      hero.style.setProperty('--c', d.c);
      splash(i, 1.1);
      if (ready) take(i);
    }
    say.toggleAttribute('inert', i >= 0); about.toggleAttribute('inert', i < 0);
  }
  let hands = false, turn = -1, next = Infinity;
  const pause = hero.querySelector('.pause');
  const stopShow = () => { hands = true; pause?.remove(); };
  links.forEach((a, i) => {
    a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { stopShow(); open(i); } });
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) { stopShow(); open(i); } });
    // A finger opens first and follows the link with its second tap
    let shown = false, finger = false;
    a.addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; shown = active === i && hands; });
    a.addEventListener('click', (e) => { if (finger && !shown) { e.preventDefault(); stopShow(); open(i); } });
  });
  hero.querySelector('.lamps').addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && !about.contains(e.relatedTarget)) open(-1); });
  about.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') open(-1); });
  hero.addEventListener('focusout', (e) => { if (!hero.contains(e.relatedTarget) && hands) open(-1); });
  pause?.addEventListener('click', () => { stopShow(); open(-1); });

  // ---------- water ----------
  const cam = { x: 0, y: 1.25, gx: 0, gy: 1.25 };
  let lastDrop = 0, T0 = performance.now();
  const drop = (cx, cy, force) => {
    const r = hero.getBoundingClientRect(), X = (cx - r.left) / S, Y = (orgY - (cy - r.top)) / S;
    if (Y > -0.02) return;
    const t = cam.y / (cam.y - Y), z = CAMZ * (1 - t), x = cam.x + (X - cam.x) * t;
    drops[dropAt] = [x, z, (performance.now() - T0) / 1000, force]; dropAt = (dropAt + 1) % DROPS; dirty = true;
  };
  const CAMZ = 4.2;
  /** A ring in the water at the foot of a letter. */
  function splash(i, force) { const l = lamps[i]; if (reduce || !l.w || l.y > 0.01) return; drops[dropAt] = [l.x + l.w / 2, 0.1, (performance.now() - T0) / 1000, force]; dropAt = (dropAt + 1) % DROPS; dirty = true; }
  if (!reduce) hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    cam.gx = (W / 2 / S) + ((e.clientX - r.left) / W - 0.5) * 1.1; cam.gy = 1.25 - ((e.clientY - r.top) / H - 0.5) * 0.35;
    dirty = true;
    const now = performance.now();
    if (now - lastDrop > 170) { lastDrop = now; drop(e.clientX, e.clientY, 0.55); }
  }, { passive: true });
  hero.addEventListener('pointerdown', (e) => { if (!reduce) drop(e.clientX, e.clientY, 1.6); }, { passive: true });

  // ---------- time ----------
  const on = [0.1, 0.34, 0.22, 0.6, 0.46, 0.76], FALL = 0.52; // when each letter lets go, and how long it falls
  const flicker = (t) => (t < 0 ? 0 : t < 0.05 ? 0.7 : t < 0.11 ? 0.06 : t < 0.16 ? 0.9 : t < 0.24 ? 0.25 : Math.min(1, 0.55 + (t - 0.24) * 1.6));
  let prev = 0, slow = 0, born = 0;
  function frame(now) {
    if (!visible) { prev = 0; return; }
    requestAnimationFrame(frame);
    const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0.016; const raw = now - prev; prev = now;
    if (!born) { born = now; next = now + 4200; }
    const t = (now - born) / 1000;
    // Left alone, the room shows its six doors by itself
    if (!hands && !reduce && now > next) { if (active < 0) { turn = (turn + 1) % N; open(turn); next = now + 3600; } else { open(-1); next = now + 1300; } }
    let moving = false;
    lamps.forEach((l, i) => {
      const goal = i === active ? 1 : 0, was = l.open + l.flood + l.show + l.power;
      const k = reduce ? 60 : 8.5;
      l.v0 = l.v0 || 0;
      // A spring without overshoot: starts gently, settles softly
      const acc = (goal - l.open) * k * k - 2 * k * l.v0; l.v0 += acc * dt; l.open += l.v0 * dt;
      if (Math.abs(goal - l.open) < 0.0006 && Math.abs(l.v0) < 0.004) { l.open = goal; l.v0 = 0; }
      l.flood = damp(l.flood, goal, goal ? 14 : 7, dt); if (Math.abs(goal - l.flood) < 0.002) l.flood = goal;
      const s = !ready || slots.find((x) => x.lamp === i && x.has) ? Math.min(1, Math.max(0, (l.open - 0.3) / 0.6)) : 0;
      l.show = goal ? damp(l.show, s, 12, dt) : Math.min(l.show, s); if (Math.abs(s - l.show) < 0.002) l.show = s;
      if (!reduce) {
        const s = (t - on[i]) / FALL; // it falls, lands with a splash, jumps once a little, and its light comes on
        const up = s < 0 ? 3 : s < 1 ? 3 * (1 - s * s) : s < 1.62 ? 0.16 * (1 - ((s - 1.31) / 0.31) ** 2) : 0;
        if (up !== l.fall) { l.fall = up; moving = true; }
        if (s >= 1 && !l.hit) { l.hit = true; splash(i, 2.4); }
        if (l.power < 1) l.power = s < 1 ? 0.13 : Math.max(0.13, flicker(t - on[i] - FALL));
      }
      if (Math.abs(l.open + l.flood + l.show + l.power - was) > 1e-5) moving = true;
    });
    if (ready && floor < 1) { floor = Math.min(1, floor + dt / 0.9); moving = true; }
    const px = cam.x, py = cam.y;
    cam.x = damp(cam.x, cam.gx || W / 2 / S, 4, dt); cam.y = damp(cam.y, cam.gy, 4, dt);
    if (Math.abs(cam.x - px) + Math.abs(cam.y - py) > 0.0004) moving = true;
    const clock = (now - T0) / 1000;
    if (drops.some((d) => d && clock - d[2] < 2.6)) moving = true;
    if (moving) settled = now; settle = !moving || now - settled > 90 || !ready; if (moving || dirty) place();
    if (!ready) { dirty = false; return; }
    const v = active >= 0 && lamps[active].v, slot = v && slots.find((x) => x.lamp === active);
    if (v && slot && v.readyState >= 2 && !v.paused && v.currentTime !== v._t) { v._t = v.currentTime; put(slot, v); slot.has = true; }
    // The water never quite stands still, but it only needs a few pictures a second for that
    if (!moving && !dirty && (reduce || now - drawn < 50)) return;
    // Too slow for this machine: draw fewer pixels
    if (moving && raw > 0) { slow = slow * 0.94 + (raw > 24 ? 1 : 0) * 0.06; if (slow > 0.6) { slow = 0; if (scale > 0.5) { scale *= 0.8; size(); } else { ready = false; hero.classList.remove('gl'); place(); return; } } }
    draw(clock, now);
  }
  let drawn = 0, floor = reduce ? 1 : 0; // the floor comes in slowly once it can be drawn
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2) * scale;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const k = 0.56 / Math.max(1, dpr / 1.25); floorW = Math.max(2, Math.round(canvas.width * k)); floorH = Math.max(2, Math.ceil((H - orgY) * dpr * (floorW / canvas.width)) + 1);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, floorTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, floorW, floorH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, floorBuf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, floorTex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); dirty = true;
  }
  const rect = new Float32Array(N * 4), colr = new Float32Array(N * 4), stat = new Float32Array(N * 4), dropv = new Float32Array(DROPS * 4);
  function draw(clock, now) {
    lamps.forEach((l, i) => {
      rect.set([l.x, l.x + l.w, l.y + l.fall, l.y + l.fall + 1], i * 4);
      colr.set([0, 1, 2].map((c) => 0.93 + (l.c[c] - 0.93) * l.flood).concat(1), i * 4);
      const w = l.k; let a = 0; while (a < 3 && w > KEYS[a + 1]) a++;
      stat.set([a + Math.min(1, Math.max(0, (w - KEYS[a]) / (KEYS[a + 1] - KEYS[a]))), l.open, l.power, l.show], i * 4);
    });
    dropv.fill(0); drops.forEach((d, i) => d && dropv.set(d, i * 4));
    gl.uniform1f(U.uIn, floor); gl.uniform1f(U.uT, clock); gl.uniform3f(U.uCam, cam.x, cam.y, CAMZ);
    gl.uniform4fv(U.uRect, rect); gl.uniform4fv(U.uCol, colr); gl.uniform4fv(U.uSt, stat); gl.uniform4fv(U.uDrop, dropv);
    gl.uniform2i(U.uSlot, slots[0].has ? slots[0].lamp : -1, slots[1].has ? slots[1].lamp : -1);
    /* the floor is soft, so it is drawn small, once, and laid under the sharp letters */
    const k = floorW / canvas.width;
    gl.bindFramebuffer(gl.FRAMEBUFFER, floorBuf); gl.viewport(0, 0, floorW, floorH);
    gl.uniform3f(U.uPass, 1, 0, 0); gl.uniform2f(U.uOrg, 0, (H - orgY) * dpr * k); gl.uniform1f(U.uS, S * dpr * k); gl.uniform1f(U.uPx, 0.7 / (S * dpr * k));
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, floorTex);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform3f(U.uPass, 0, k / floorW, k / floorH); gl.uniform2f(U.uOrg, 0, (H - orgY) * dpr); gl.uniform1f(U.uS, S * dpr); gl.uniform1f(U.uPx, 0.7 / (S * dpr));
    gl.drawArrays(gl.TRIANGLES, 0, 3); dirty = false; drawn = now;
  }

  const ro = new ResizeObserver(() => { measure(); if (ready) size(); place(); });
  new IntersectionObserver(([e]) => { const v = e.isIntersecting; if (v && !visible) { visible = true; requestAnimationFrame(frame); } visible = v; if (!v) lamps.forEach((l) => l.v?.pause()); else if (active >= 0) lamps[active].v?.play().catch(() => {}); }).observe(hero);
  links.forEach((a, i) => { lamps[i].t = a.querySelector('.lamp-t'); a.style.setProperty('--cover', `url(${a.dataset.cover})`); });
  measure(); cam.x = W / 2 / S; place(); ro.observe(hero); hero.classList.add('lit'); requestAnimationFrame(frame);
  prepare().catch(() => {});
  // For making pictures of the room by hand
  hero.room = { open, lamps, hands: stopShow };
}
