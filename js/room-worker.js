// The dark room of the hero, drawn in a thread of its own and in step with the screen: whatever the page is busy with, the
// letters and the water keep moving. The page only says which letter is open and where the pointer is.
//   The picture plane IS the wall of letters (a shift lens), so letters are never distorted and links can lie on top of them.
//   Every pixel below the letters is a point on the floor. It gets the light of all six lamps (exact for a rectangle over a
//   floor) and a mirror image that gets rougher with distance, where the ground is dry, and where somebody touches the water.
import { measure, place, N, WORD } from './room-layout.js';
const KEYS = [25, 50, 88, 117, 151], DROPS = 8, CAMZ = 4.2;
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


const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const on = [0.1, 0.34, 0.22, 0.6, 0.46, 0.76], FALL = 0.52; // when each letter lets go, and how long it falls
const flicker = (t) => (t < 0 ? 0 : t < 0.05 ? 0.7 : t < 0.11 ? 0.06 : t < 0.16 ? 0.9 : t < 0.24 ? 0.25 : Math.min(1, 0.55 + (t - 0.24) * 1.6));
let gl, canvas, g, dpr = 1, scale = 1, lamps, reduce, active = -1, visible = true, dirty = true, U = {}, slots = [], drops = [], dropAt = 0, floorTex, floorBuf, floorW = 1, floorH = 1, floor = 0;
const cam = { x: 0, y: 1.25, gx: 0, gy: 1.25 }, T0 = performance.now();

onmessage = async ({ data: d }) => {
  if (d.type === 'start') return start(d);
  if (!gl) return;
  if (d.type === 'size') { g = measure(d.W, d.H); dpr = d.dpr; size(); }
  if (d.type === 'open') { active = d.i; if (d.i >= 0) { splash(d.i, 1.1); show(d.i); } wake(); }
  if (d.type === 'move') { cam.gx = g.W / 2 / g.S + (d.x / g.W - 0.5) * 1.1; cam.gy = 1.25 - (d.y / g.H - 0.5) * 0.35; if (d.drop) drop(d.x, d.y, d.drop); wake(); }
  if (d.type === 'visible') { visible = d.on; wake(); }
};

async function start(d) {
  canvas = d.canvas; reduce = d.reduce; g = measure(d.W, d.H); dpr = d.dpr; cam.x = cam.gx = g.W / 2 / g.S; floor = reduce ? 1 : 0;
  lamps = d.lamps.map((l, i) => ({ ch: WORD[i], c: l.c, poster: l.poster, open: 0, v: 0, flood: 0, show: 0, power: reduce ? 1 : 0, fall: reduce ? 0 : 3, hit: reduce, x: 0, y: 0, w: 0 }));
  const c = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', desynchronized: false });
  const info = c && c.getExtension('WEBGL_debug_renderer_info');
  if (!c || (info && /swiftshader|llvmpipe|software|basic render/i.test(c.getParameter(info.UNMASKED_RENDERER_WEBGL)))) return postMessage('none'); // no graphics card: text it is
  const sh = (t, s) => { const x = c.createShader(t); c.shaderSource(x, s); c.compileShader(x); return x; }, pr = c.createProgram();
  c.attachShader(pr, sh(c.VERTEX_SHADER, VS)); c.attachShader(pr, sh(c.FRAGMENT_SHADER, FS)); c.linkProgram(pr);
  const image = fetch(d.sdf).then((r) => r.blob()).then((b) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }));
  if (!c.getProgramParameter(pr, c.LINK_STATUS)) return postMessage('none');
  const im = await image; gl = c; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  for (const n of ['uIn', 'uOrg', 'uS', 'uT', 'uPx', 'uCam', 'uRect', 'uCol', 'uSt', 'uSdf', 'uC0', 'uC1', 'uFl', 'uPass', 'uSlot', 'uDrop']) U[n] = gl.getUniformLocation(pr, n);
  const tex = (unit, mip) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); return t; };
  tex(0, false); gl.uniform1i(U.uSdf, 0); gl.uniform1i(U.uC0, 1); gl.uniform1i(U.uC1, 2); gl.uniform1i(U.uFl, 3);
  // Two covers at most are in sight at once: the one that opens and the one that closes
  slots = [1, 2].map((unit) => ({ unit, tex: tex(unit, true), lamp: -1, used: 0, has: false })); floorTex = tex(3, false); floorBuf = gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im);
  if (Date.now() > d.late) lamps.forEach((l) => { l.fall = 0; l.hit = true; l.power = 1; }); // the letters are standing there already
  size(); born = performance.now(); draw(0); postMessage('ready'); wake();
  for (let i = 0; i < N; i++) await cover(i); // all pictures are ready before anybody opens a letter
}
const cover = (i) => (lamps[i].img ||= fetch(lamps[i].poster).then((r) => r.blob()).then((b) => createImageBitmap(b)).catch(() => null));
async function show(i) {
  let s = slots.find((x) => x.lamp === i); if (!s) { s = slots.reduce((a, b) => (a.used < b.used ? a : b)); s.lamp = i; s.has = false; } s.used = performance.now();
  const im = await cover(i); if (!im || s.lamp !== i || s.has) return;
  gl.activeTexture(gl.TEXTURE0 + s.unit); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); s.has = true; wake();
}
const splash = (i, force) => { const l = lamps[i]; if (reduce || !l.w || l.y > 0.01) return; ring(l.x + l.w / 2, 0.1, force); };
function ring(x, z, force) { drops[dropAt] = [x, z, (performance.now() - T0) / 1000, force]; dropAt = (dropAt + 1) % DROPS; }
function drop(cx, cy, force) { const X = cx / g.S, Y = (g.orgY - cy) / g.S; if (Y > -0.02) return; const t = cam.y / (cam.y - Y); ring(cam.x + (X - cam.x) * t, CAMZ * (1 - t), force); }

let prev = 0, born = 0, going = false, slow = 0, best = 99;
const wake = () => { dirty = true; if (!going && visible && gl) { going = true; prev = 0; requestAnimationFrame(frame); } };
function frame(now) {
  if (!visible) { going = false; return; }
  const raw = prev ? now - prev : 0, dt = prev ? Math.min(0.05, raw / 1000) : 0.008; prev = now;
  const t = (now - born) / 1000, clock = (now - T0) / 1000; let moving = false;
  lamps.forEach((l, i) => {
    const goal = i === active ? 1 : 0, was = l.open + l.flood + l.show + l.power, k = reduce ? 60 : 9.5;
    // exact critically damped spring: the same movement at 60 and at 180 pictures a second
    const x = l.open - goal, q = (l.v + k * x) * dt, e = Math.exp(-k * dt); l.v = (l.v - k * q) * e; l.open = goal + (x + q) * e;
    if (Math.abs(l.open - goal) < 0.0005 && Math.abs(l.v) < 0.004) { l.open = goal; l.v = 0; }
    l.flood = damp(l.flood, goal, goal ? 14 : 7, dt); if (Math.abs(goal - l.flood) < 0.002) l.flood = goal;
    const s = slots.find((z) => z.lamp === i && z.has) ? Math.min(1, Math.max(0, (l.open - 0.3) / 0.6)) : 0;
    l.show = goal ? damp(l.show, s, 12, dt) : Math.min(l.show, s); if (Math.abs(s - l.show) < 0.002) l.show = s;
    if (!reduce && (l.power < 1 || l.fall)) {
      const f = (t - on[i]) / FALL; // it falls, lands with a splash, jumps once a little, and its light comes on
      l.fall = f < 0 ? 3 : f < 1 ? 3 * (1 - f * f) : f < 1.62 ? 0.16 * (1 - ((f - 1.31) / 0.31) ** 2) : 0; moving = true;
      if (f >= 1 && !l.hit) { l.hit = true; splash(i, 2.4); }
      if (l.power < 1) l.power = f < 1 ? 0.13 : Math.max(0.13, flicker(t - on[i] - FALL));
    }
    if (Math.abs(l.open + l.flood + l.show + l.power - was) > 1e-5) moving = true;
  });
  if (floor < 1) { floor = Math.min(1, floor + dt / 0.9); moving = true; }
  const px = cam.x, py = cam.y; cam.x = damp(cam.x, cam.gx, 4, dt); cam.y = damp(cam.y, cam.gy, 4, dt); if (Math.abs(cam.x - px) + Math.abs(cam.y - py) > 0.0003) moving = true;
  if (drops.some((d) => d && clock - d[2] < 2.6)) moving = true;
  // This screen's own beat is learnt; if too many beats are missed, the picture gets coarser instead of slower
  if (moving && raw > 2) { best = Math.min(best * 1.002, raw); slow = slow * 0.96 + (raw > best * 1.7 ? 0.04 : 0); if (slow > 0.35 && scale > 0.45) { slow = 0; scale *= 0.82; size(); } }
  if (moving || dirty || !reduce) draw(clock);
  // The water never quite stands still, but at rest a few pictures a second are enough for that
  if (moving) requestAnimationFrame(frame); else if (reduce) going = false; else { prev = 0; setTimeout(() => (visible ? requestAnimationFrame(frame) : (going = false)), 60); }
}
function size() {
  const d = Math.min(dpr, 2) * scale; canvas.width = Math.round(g.W * d); canvas.height = Math.round(g.H * d);
  floorW = Math.max(2, Math.round(canvas.width * 0.5 / Math.max(1, d / 1.25))); floorH = Math.max(2, Math.ceil((g.H - g.orgY) * d * (floorW / canvas.width)) + 1);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, floorTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, floorW, floorH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, floorBuf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, floorTex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); wake();
}
const rect = new Float32Array(N * 4), colr = new Float32Array(N * 4), stat = new Float32Array(N * 4), dropv = new Float32Array(DROPS * 4), open = new Float32Array(N);
function draw(clock) {
  lamps.forEach((l, i) => { open[i] = l.open; }); place(g, lamps, open);
  lamps.forEach((l, i) => {
    rect.set([l.x, l.x + l.w, l.y + l.fall, l.y + l.fall + 1], i * 4); for (let c = 0; c < 3; c++) colr[i * 4 + c] = 0.93 + (l.c[c] - 0.93) * l.flood;
    let a = 0; while (a < 3 && l.k > KEYS[a + 1]) a++; stat.set([a + Math.min(1, Math.max(0, (l.k - KEYS[a]) / (KEYS[a + 1] - KEYS[a]))), l.open, l.power, l.show], i * 4);
  });
  dropv.fill(0); drops.forEach((d, i) => d && dropv.set(d, i * 4));
  const d = canvas.width / g.W, k = floorW / canvas.width, org = (g.H - g.orgY) * d, S = g.S * d;
  gl.uniform1f(U.uIn, floor); gl.uniform1f(U.uT, clock); gl.uniform3f(U.uCam, cam.x, cam.y, CAMZ); gl.uniform4fv(U.uRect, rect); gl.uniform4fv(U.uCol, colr); gl.uniform4fv(U.uSt, stat); gl.uniform4fv(U.uDrop, dropv);
  gl.uniform2i(U.uSlot, slots[0].has ? slots[0].lamp : -1, slots[1].has ? slots[1].lamp : -1);
  // the floor is soft, so it is drawn small, once, and laid under the sharp letters
  gl.bindFramebuffer(gl.FRAMEBUFFER, floorBuf); gl.viewport(0, 0, floorW, floorH); gl.uniform3f(U.uPass, 1, 0, 0); gl.uniform2f(U.uOrg, 0, org * k); gl.uniform1f(U.uS, S * k); gl.uniform1f(U.uPx, 0.7 / (S * k));
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, floorTex);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform3f(U.uPass, 0, k / floorW, k / floorH); gl.uniform2f(U.uOrg, 0, org); gl.uniform1f(U.uS, S); gl.uniform1f(U.uPx, 0.7 / S);
  gl.drawArrays(gl.TRIANGLES, 0, 3); dirty = false;
}
