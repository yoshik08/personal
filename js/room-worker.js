// The dark room of the hero, drawn in a thread of its own and in step with the screen: whatever the page is busy with, the
// letters and the water keep moving. The page only says which letter is open and where the pointer is.
//   The picture plane IS the wall of letters (a shift lens), so letters are never distorted and links can lie on top of them.
//   One picture is made in this order:
//     shape   how far every point is from the edge of each letter, from the font's own curves (letters.js), only when a letter changes
//     water   a small sea on the floor: letters that land, and the pointer, push it; the waves run, meet and come back from the wall
//     wall    the light of the letters, small and with all its halvings: what the floor mirrors, and what hangs in the air
//     air     that light, spread wide
//     floor   every pixel below the letters is a point on the ground. It gets the light of all six lamps (exact for a rectangle over a
//             floor) and a mirror image that gets rougher with distance and where the ground is dry
//     final   the letters with edges worked out for this very pixel, their sides, the air, and the floor under them
import { measure, place, N, WORD } from './room-layout.js';
import { LETTERS, WIDE } from './letters.js';
const CAMZ = 4.2, PIECES = 30, PAD = 0.3, DEEP = 0.075, AIR = 0.35, SEA = 84; // PAD: air around a letter in its shape. DEEP: how thick a letter is. AIR: margin of the wall. SEA: cells of water in a capital height
/** What is spared first where the graphics card can not keep up: pixels nobody has eyes for, mirror samples, the floor's own pixels. Only then everything gets coarser. */
const TIERS = [{ dpr: 3, taps: 28, floor: 1, shape: 512 }, { dpr: 2, taps: 18, floor: 0.75, shape: 384 }, { dpr: 2, taps: 10, floor: 0.5, shape: 256 }];

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec2 uv; out vec4 o;
layout(std140) uniform Room {
  vec4 uRect[${N}]; /* left, right, bottom, top, in capital heights */ vec4 uCol[${N}]; vec4 uSt[${N}]; /* open, power, cover shown, pieces */
  vec4 uCam; /* x, y, z, time */ vec4 uView; /* width, up to the top, down to the bottom, pixels in a capital height */ vec4 uSet; /* floor is lit, mirror samples, wall pixels in a capital height, floor pixels in one */ vec4 uSea; /* left, width, depth */
};
uniform sampler2D uShape, uPts, uC0, uC1, uWall, uAir, uFloor, uWater; uniform ivec2 uSlot;
const float PAD = ${PAD}, AIR = ${AIR};
float hash(vec2 p){ vec3 a = fract(vec3(p.xyx)*.1031); a += dot(a, a.yzx+33.33); return fract((a.x+a.y)*a.z); }
/** distance to the edge of letter i, seen from the left foot of it */
float tile(int i, vec2 q){
  vec2 size = vec2(uRect[i].y-uRect[i].x, 1.)+2.*PAD, u = (q+PAD)/size, h = 1.5/vec2(textureSize(uShape, 0))*vec2(3,2), v = clamp(u, h, 1.-h);
  return textureLod(uShape, (vec2(i%3, i/3)+v)/vec2(3,2), 0.).r-length((u-v)*size);
}
vec3 face(int i, vec2 P, float lod){
  vec3 c = uCol[i].rgb; float s = uSt[i].z;
  if(s > .003){
    vec4 r = uRect[i]; vec2 at = clamp(vec2(.5+(P.x-(r.x+r.y)*.5)/1.6, 1.-(P.y-r.z)/(r.w-r.z)), .002, .998);
    vec3 t = i==uSlot.x ? textureLod(uC0, at, lod).rgb : i==uSlot.y ? textureLod(uC1, at, lod).rgb : sqrt(c);
    c = mix(c, t*t, s);
  }
  return c*uSt[i].y;
}
`;
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p, 0., 1.); }`;

/** Exact distance to a letter: every piece is a line or a quadratic curve. Inside is counted by crossings, contour by contour. */
const SHAPE = `
float cross2(vec2 a, vec2 b){ return a.x*b.y-a.y*b.x; }
float line2(vec2 p, vec2 a, vec2 b){ vec2 d = b-a, e = p-a; e -= d*clamp(dot(e,d)/max(dot(d,d),1e-12), 0., 1.); return dot(e,e); }
float curve2(vec2 p, vec2 A, vec2 B, vec2 C){
  vec2 a = B-A, b = A-2.*B+C, c = a*2., d = A-p; float bb = dot(b,b); if(bb < 2e-6*max(dot(C-A,C-A), 1e-6)) return line2(p, A, C);
  float kk = 1./bb, kx = kk*dot(a,b), ky = kk*(2.*dot(a,a)+dot(d,b))/3., kz = kk*dot(d,a), k = ky-kx*kx, q = kx*(2.*kx*kx-3.*ky)+kz, h = q*q+4.*k*k*k;
  if(h >= 0.){ h = sqrt(h); vec2 x = (vec2(h,-h)-q)*.5, r = sign(x)*pow(abs(x), vec2(1./3.)); float t = clamp(r.x+r.y-kx, 0., 1.); vec2 g = d+(c+b*t)*t; return dot(g,g); }
  float z = sqrt(-k), v = acos(clamp(q/(k*z*2.), -1., 1.))/3., m = cos(v), n = sin(v)*1.7320508; vec2 t = clamp(vec2(m+m, -n-m)*z-kx, 0., 1.);
  vec2 g = d+(c+b*t.x)*t.x, e = d+(c+b*t.y)*t.y; return min(dot(g,g), dot(e,e));
}
bool over(vec2 p, vec2 a, vec2 b){ return (a.y>p.y)!=(b.y>p.y) && p.x < (b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x; }
bool belly(vec2 p, vec2 A, vec2 B, vec2 C){ /* between a curve and its chord */
  vec2 e = B-A, f = C-A, g = p-A; float D = cross2(e,f); if(abs(D) < 1e-9) return false; float b = cross2(g,f)/D, c = cross2(e,g)/D; if(b<0.||c<0.||b+c>1.) return false; float u = b*.5+c; return u*u < c;
}
float shape(int i, vec2 q){
  vec4 r = uRect[i]; float op = uSt[i].x; vec2 h = vec2(r.y-r.x, 1.)*.5, k = abs(q-h)-h+.035; float box = -(length(max(k,0.))+min(max(k.x,k.y),0.)-.035);
  if(op > .995) return box;
  float best = 1e9, sum = -1e9; bool inside = false; int n = int(uSt[i].w);
  for(int j=0;j<${PIECES};j++){
    if(j >= n) break;
    vec4 a = texelFetch(uPts, ivec2(j*2, i), 0), b = texelFetch(uPts, ivec2(j*2+1, i), 0);
    if(b.z > .5){ best = min(best, curve2(q, a.xy, a.zw, b.xy)); inside = inside != belly(q, a.xy, a.zw, b.xy); } else best = min(best, line2(q, a.xy, b.xy));
    inside = inside != over(q, a.xy, b.xy);
    if(b.w > .5){ float s = sqrt(best)*(inside ? 1. : -1.); sum = b.w > 1.5 ? min(sum, -s) : max(sum, s); best = 1e9; inside = false; } /* a contour is closed: it adds, or it is a hole */
  }
  return mix(sum, box, op);
}
`;
const FS_SHAPE = HEAD + SHAPE + `uniform int uI; void main(){ vec4 r = uRect[uI]; o = vec4(shape(uI, uv*(vec2(r.y-r.x, 1.)+2.*PAD)-PAD), 0., 0., 1.); }`;

/** The sea: x is how high it stands, y how fast it rises. */
const FS_WATER = HEAD + `uniform vec4 uPush[8]; uniform vec2 uHow[8]; uniform int uN;
void main(){
  vec2 e = 1./vec2(textureSize(uWater, 0)), G = vec2(uSea.x+uv.x*uSea.y, uv.y*uSea.z); vec2 s = textureLod(uWater, uv, 0.).xy;
  float a = textureLod(uWater, uv+vec2(e.x,0), 0.).x+textureLod(uWater, uv-vec2(e.x,0), 0.).x+textureLod(uWater, uv+vec2(0,e.y), 0.).x+textureLod(uWater, uv-vec2(0,e.y), 0.).x;
  float v = (s.y+(a*.25-s.x)*.78)*.9935;
  for(int i=0;i<8;i++){ if(i >= uN) break; vec4 p = uPush[i]; vec2 d = p.zw-p.xy, f = G-p.xy; f -= d*clamp(dot(f,d)/max(dot(d,d),1e-6), 0., 1.); v -= uHow[i].y*exp(-dot(f,f)/(uHow[i].x*uHow[i].x)); }
  vec2 b = min(G-vec2(uSea.x, -9.), vec2(uSea.x+uSea.y, uSea.z)-G); float calm = smoothstep(0., .34, min(b.x, b.y)); /* it runs out at the sides, and comes back from the wall */
  o = vec4((s.x+v)*mix(.94, .9992, calm), v*mix(.94, 1., calm), 0., 1.);
}`;

const FS_WALL = HEAD + `void main(){
  vec2 P = vec2(uv.x*(uView.x+2.*AIR)-AIR, uv.y*(uView.y+AIR)-AIR); vec3 c = vec3(0.); float e = .75/uSet.z;
  for(int i=0;i<${N};i++){ vec4 r = uRect[i]; if(P.x<r.x-e||P.x>r.y+e||P.y<r.z-.03||P.y>r.w+.03) continue; c = mix(c, face(i, P, 1.), smoothstep(-e, e, tile(i, P-r.xz))); }
  o = vec4(c, 1.);
}`;

/** Light that hangs in the air: the halvings of the wall, each read back as a smooth surface, so nothing of their pixels is left. */
const FS_AIR = HEAD + `
vec3 soft(float lod){
  int l = int(lod); vec2 P = vec2(uv.x*uView.x, uv.y*(uView.y+uView.z)-uView.z), at = (P+AIR)/vec2(uView.x+2.*AIR, uView.y+AIR), s = vec2(textureSize(uWall, l)), p = at*s-.5, f = fract(p); p -= f;
  vec2 g = 1.-f, w0 = g*g*g/6., w1 = 2./3.-.5*f*f*(2.-f), w2 = 2./3.-.5*g*g*(2.-g), w3 = f*f*f/6., a = w0+w1, b = w2+w3, x = p-.5+w1/a, y = p+1.5+w3/b; x /= s; y /= s;
  float d = float(l); return (textureLod(uWall, x, d).rgb*a.x+textureLod(uWall, vec2(y.x,x.y), d).rgb*b.x)*a.y+(textureLod(uWall, vec2(x.x,y.y), d).rgb*a.x+textureLod(uWall, y, d).rgb*b.x)*b.y;
}
vec3 at(float r){ float l = clamp(log2(r*uSet.z), 0., 9.), f = fract(l); return mix(soft(floor(l)), soft(floor(l)+1.), f); }
void main(){ o = vec4(at(.045)*.20+at(.11)*.26+at(.26)*.30+at(.62)*.24, 1.); }`;

const FS_FLOOR = HEAD + `
float grad(ivec2 c, vec2 f){ float a = hash(vec2(c)+.5)*6.2831853; return dot(vec2(cos(a), sin(a)), f); }
float gn(vec2 p){ vec2 i = floor(p), f = p-i, u = f*f*f*(f*(f*6.-15.)+10.); ivec2 c = ivec2(i); return 1.41*mix(mix(grad(c,f), grad(c+ivec2(1,0),f-vec2(1,0)), u.x), mix(grad(c+ivec2(0,1),f-vec2(0,1)), grad(c+1,f-1.), u.x), u.y); }
const mat2 R = mat2(.8,.6,-.6,.8);
/** detail that is finer than a pixel is left out instead of flickering */
float seen(vec2 f, vec2 px){ vec2 k = f*px; return 1.-smoothstep(.22, .62, max(k.x, k.y)); }
float ang(vec2 r, float X, float q){ return (atan((r.y-X)/q)-atan((r.x-X)/q))/q; }
void main(){
  vec2 P = vec2(uv.x*uView.x, (uv.y-1.)*uView.z); float up = uCam.y-P.y, t = uCam.y/up, z = uCam.z*(1.-t); vec2 G = vec2(uCam.x+(P.x-uCam.x)*t, z), px = vec2(t, uCam.z*uCam.y/(up*up))/uSet.w;
  float T = uCam.w;
  /* the ground: a skin of water where it lies low, bare and rough where it stands out */
  vec2 q = G*vec2(1.5,2.1)+3.1; float big = gn(q)*.5+gn(R*q*2.07+7.)*.27+gn(q*4.3+3.)*.15*seen(vec2(9.), px); q = R*q; big += gn(q*8.7+11.)*.08*seen(vec2(18.), px);
  float grit = 0., lost = 0.; { float a = .5, f = 11.; vec2 g = R*G+vec2(5.,1.7); for(int i=0;i<5;i++){ float k = seen(vec2(f), px); grit += a*k*gn(g*f); lost += a*a*(1.-k); a *= .62; f *= 2.13; g = R*g; } }
  float dry = smoothstep(-.12, .30, big+.30*grit), skin = 1.-dry;
  /* what tilts it: a breath over the whole floor, the grain of the ground, the waves */
  vec2 n = vec2(gn(G*vec2(3.1,4.6)+vec2(T*.10, T*.07)), gn(G*vec2(3.7,4.1)+vec2(40.-T*.08, T*.09)))*.0062;
  n += vec2(gn(G*vec2(9.,13.)+vec2(-T*.17, T*.12)+17.), gn(G*vec2(10.,12.)+vec2(T*.13, T*.16)+63.))*.0030*seen(vec2(13.), px)*(.35+.65*skin);
  { float k = seen(vec2(64.), px); vec2 g = R*G*64.; n += vec2(gn(g), gn(g+31.))*k*mix(.0012, .020, dry); }
  { vec2 e = 1./vec2(textureSize(uWater, 0)), s = vec2((G.x-uSea.x)/uSea.y, z/uSea.z); float w = 1.6; vec2 d = e*w;
    vec2 h = vec2(textureLod(uWater, s+vec2(d.x,0), 0.).x-textureLod(uWater, s-vec2(d.x,0), 0.).x, textureLod(uWater, s+vec2(0,d.y), 0.).x-textureLod(uWater, s-vec2(0,d.y), 0.).x);
    n -= h*mix(.62, 1., skin); }
  float far = z*1.25+.02; vec2 M = vec2(P.x, -P.y)+n*far*vec2(1.7,3.6);
  /* the mirror: many looks at the wall, close together where it is wet, wide apart where it is dry. A low look draws a light out into a streak */
  float blur = .0035+z*mix(.011, .078, dry)+lost*z*.05; int taps = int(uSet.y); float step_ = 5.2/float(taps), j = hash(gl_FragCoord.xy)-.5, sum = 0.; vec3 refl = vec3(0.);
  float lod = max(0., log2(max(blur*1.45*step_*1.3, blur*.55)*uSet.z)); vec2 size = vec2(uView.x+2.*AIR, uView.y+AIR);
  for(int s=0;s<taps;s++){
    float a = (float(s)+.5+j)*step_-2.6, w = exp(-.5*a*a); vec2 Q = M+vec2(sin(float(s)*2.4+j*6.28)*.55, a*1.45)*blur; if(Q.y < 0.) Q.y = -Q.y*.4;
    refl += w*textureLod(uWall, (Q+AIR)/size, lod).rgb; sum += w;
  }
  refl /= sum;
  vec3 E = vec3(0.);
  for(int i=0;i<${N};i++){
    vec4 r = uRect[i]; float q0 = sqrt(z*z+r.z*r.z)+.004, q1 = sqrt(z*z+r.w*r.w), e = z*.5*(ang(r.xy,G.x,q0)-ang(r.xy,G.x,q1))/3.1416;
    E += uCol[i].rgb*uSt[i].y*max(e,0.)*mix(.6,1.9,uSt[i].x);
  }
  float cs = uCam.y/length(vec3(G.x-uCam.x, uCam.y, uCam.z-z)), F = .05+.95*pow(1.-cs, 4.), stone = clamp(.5+grit*1.25, 0., 1.);
  vec3 col = refl*F*mix(2.55, 1.0, dry)*mix(1., .42+1.05*stone, dry)*exp(-z*.72);
  col += E*mix(.007, .058, dry)*(.25+1.5*stone*stone); /* the bare ground, lit from the letters */
  col *= smoothstep(0., .022, -P.y)*.4+.6;
  col *= smoothstep(0., .42, P.y+uView.z)*uSet.x;
  o = vec4(col, 1.);
}`;

const FS_FINAL = HEAD + SHAPE + `
void main(){
  vec2 P = vec2(gl_FragCoord.x, gl_FragCoord.y)/uView.w-vec2(0., uView.z); vec3 air = textureLod(uAir, uv, 0.).rgb, col; float S = uView.w;
  float mist = .85+.15*sin(P.x*1.3+uCam.w*.11+sin(P.y*1.7-uCam.w*.07)*1.4);
  if(P.y < 0.) col = textureLod(uFloor, vec2(uv.x, 1.+P.y/uView.z), 0.).rgb+air*.020*mist*exp(P.y*2.2);
  else {
    col = air*air*.055*mist+air*.010*mist;
    int near = -1; float nd = 0., band = 2.6*(1.+2.*PAD)/float(textureSize(uShape, 0).y/2);
    /* the sides: a letter is as deep as a lit sign, and is looked at from where the pointer leads the eye */
    vec2 deep = (P-uCam.xy)/uCam.z*${DEEP}; float reach = max(abs(deep.x), abs(deep.y))+.02;
    for(int i=0;i<${N};i++){
      vec4 r = uRect[i]; if(P.x<r.x-reach||P.x>r.y+reach||P.y<r.z-reach||P.y>r.w+reach) continue;
      float most = -1., first = 1.; for(int k=1;k<=10;k++){ float s = float(k)*.1, d = tile(i, P+deep*s-r.xz); if(d > 0. && first >= 1.) first = s-.1; most = max(most, d); }
      vec3 c = mix(uCol[i].rgb, vec3(dot(uCol[i].rgb, vec3(.33))), .15)*uSt[i].y; col = mix(col, c*mix(.20, .018, sqrt(first)), clamp(most*S+.5, 0., 1.));
    }
    for(int i=0;i<${N};i++){
      vec4 r = uRect[i]; float e = 1./S; if(P.x<r.x-e||P.x>r.y+e||P.y<r.z-.03||P.y>r.w+.03) continue; float d = tile(i, P-r.xz); /* round letters stand a little over the line */
      if(abs(d) < band && near < 0){ near = i; continue; } /* close to the edge the distance is worked out again, exactly, for this pixel */
      vec3 f = face(i, P, 0.)*(1.-.04*exp(-max(d,0.)*26.)*(1.-uSt[i].z)); col = mix(col, f, clamp(d*S+.5, 0., 1.));
    }
    if(near >= 0){ float d = shape(near, P-uRect[near].xz); vec3 f = face(near, P, 0.)*(1.-.04*exp(-max(d,0.)*26.)*(1.-uSt[near].z)); col = mix(col, f, clamp(d*S+.5, 0., 1.)); }
  }
  col = sqrt(max(col, 0.)); vec2 g = gl_FragCoord.xy+fract(uCam.w)*61.;
  o = vec4(col+(hash(g)+hash(g+17.3)-1.)/255.*step(.0001, dot(col,col)), 1.);
}`;


const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const on = [0.1, 0.34, 0.22, 0.6, 0.46, 0.76], FALL = 0.52; // when each letter lets go, and how long it falls
const flicker = (t) => (t < 0 ? 0 : t < 0.05 ? 0.7 : t < 0.11 ? 0.06 : t < 0.16 ? 0.9 : t < 0.24 ? 0.25 : Math.min(1, 0.55 + (t - 0.24) * 1.6));
let gl, canvas, g, dpr = 1, scale = 1, tier = 0, lamps, reduce, active = -1, visible = true, dirty = true, prog = {}, tex = {}, buf = {}, slots = [], pushes = [], floor = 0, wide = 0, W = {}, was = null;
const cam = { x: 0, y: 1.25, gx: 0, gy: 1.25 }, T0 = performance.now();

onmessage = async ({ data: d }) => {
  if (d.type === 'start') return start(d);
  if (!gl) return;
  if (d.type === 'size') { g = measure(d.W, d.H); dpr = d.dpr; size(); }
  if (d.type === 'open') { active = d.i; if (d.i >= 0) { splash(d.i, 0.5); show(d.i); } wake(); }
  if (d.type === 'move') { cam.gx = g.W / 2 / g.S + (d.x / g.W - 0.5) * 1.1; cam.gy = 1.25 - (d.y / g.H - 0.5) * 0.35; stir(d.x, d.y, d.drop); wake(); }
  if (d.type === 'visible') { visible = d.on; wake(); }
};

/** The points of a letter at any width, between two of the font's own. */
const parts = [...WORD].map((ch) => LETTERS[ch].map(([hole, kinds, ...sets]) => { const at = []; let n = 0; for (const k of kinds) { at.push([n, k === '1']); n += k === '1' ? 4 : 2; } return { hole, at, sets }; }));
const pts = new Float32Array(PIECES * 2 * 4 * N), count = parts.map((c) => c.reduce((s, k) => s + k.at.length, 0));
function outline(i, k, w) {
  const a = k <= WIDE[1] ? 0 : 1, f = (k - WIDE[a]) / (WIDE[a + 1] - WIDE[a]); let o = i * PIECES * 8, right = 0;
  const v = parts[i].map((c) => { const p = c.sets[a], q = c.sets[a + 1]; return p.map((x, n) => x + (q[n] - x) * f); }); parts[i].forEach((c, n) => c.at.forEach(([m]) => { right = Math.max(right, v[n][m]); }));
  const s = w / right; parts[i].forEach((c, n) => c.at.forEach(([m, curve], j) => { const p = v[n], e = c.at[(j + 1) % c.at.length][0]; pts.set([p[m] * s, p[m + 1], curve ? p[m + 2] * s : 0, curve ? p[m + 3] : 0, p[e] * s, p[e + 1], +curve, j === c.at.length - 1 ? 1 + c.hole : 0], o); o += 8; }));
}

async function start(d) {
  canvas = d.canvas; reduce = d.reduce; g = measure(d.W, d.H); dpr = d.dpr; cam.x = cam.gx = g.W / 2 / g.S; floor = reduce ? 1 : 0;
  lamps = d.lamps.map((l, i) => ({ ch: WORD[i], c: l.c, poster: l.poster, open: 0, v: 0, flood: 0, show: 0, power: reduce ? 1 : 0, fall: reduce ? 0 : 3, hit: reduce, x: 0, y: 0, w: 0 }));
  const c = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', desynchronized: false });
  const info = c && c.getExtension('WEBGL_debug_renderer_info');
  if (!c || (info && /swiftshader|llvmpipe|software|basic render/i.test(c.getParameter(info.UNMASKED_RENDERER_WEBGL))) || !(c.getExtension('EXT_color_buffer_float') || c.getExtension('EXT_color_buffer_half_float'))) return postMessage('none'); // no graphics card: text it is
  const sh = (t, s) => { const x = c.createShader(t); c.shaderSource(x, s); c.compileShader(x); return x; }, units = { uShape: 0, uC0: 1, uC1: 2, uFloor: 3, uPts: 4, uWall: 5, uAir: 6, uWater: 7 };
  for (const [k, fs] of Object.entries({ shape: FS_SHAPE, water: FS_WATER, wall: FS_WALL, air: FS_AIR, floor: FS_FLOOR, final: FS_FINAL })) { const p = prog[k] = { id: c.createProgram() }; c.attachShader(p.id, sh(c.VERTEX_SHADER, VS)); c.attachShader(p.id, sh(c.FRAGMENT_SHADER, fs)); c.bindAttribLocation(p.id, 0, 'p'); c.linkProgram(p.id); }
  for (const p of Object.values(prog)) {
    if (!c.getProgramParameter(p.id, c.LINK_STATUS)) return postMessage('none');
    c.useProgram(p.id); c.uniformBlockBinding(p.id, c.getUniformBlockIndex(p.id, 'Room'), 0); for (const [n, u] of Object.entries(units)) { const l = c.getUniformLocation(p.id, n); if (l) c.uniform1i(l, u); }
    for (const n of ['uSlot', 'uI', 'uPush', 'uHow', 'uN']) p[n] = c.getUniformLocation(p.id, n);
  }
  gl = c; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.UNIFORM_BUFFER, gl.createBuffer()); gl.bufferData(gl.UNIFORM_BUFFER, room.byteLength, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, gl.getParameter(gl.UNIFORM_BUFFER_BINDING));
  const T = (unit, min) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min || gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, min === gl.NEAREST ? min : gl.LINEAR); return t; };
  // Two covers at most are in sight at once: the one that opens and the one that closes
  slots = [1, 2].map((unit) => { const t = T(unit, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); gl.generateMipmap(gl.TEXTURE_2D); return { unit, tex: t, lamp: -1, used: 0, has: false }; });
  tex = { pts: T(4, gl.NEAREST), shape: T(0), floor: T(3), wall: T(5, gl.LINEAR_MIPMAP_LINEAR), air: T(6), sea: [T(7), T(7)] }; gl.activeTexture(gl.TEXTURE4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, PIECES * 2, N, 0, gl.RGBA, gl.FLOAT, pts);
  for (const k of ['shape', 'floor', 'wall', 'air', 'sea0', 'sea1']) buf[k] = gl.createFramebuffer();
  // How long one picture takes here, before anything moves: a card that would not keep up starts where it does
  if (!reduce) for (const beat = 11; ; tier++) { size(); lamps.forEach((l) => { l.fall = 0; l.power = 1; }); draw(0); sync(); const t = performance.now(); was = null; draw(0); draw(0); sync(); const ms = (performance.now() - t) / 2; if (ms < beat || tier === TIERS.length - 1) break; }
  if (Date.now() > d.late) lamps.forEach((l) => { l.fall = 0; l.hit = true; l.power = 1; }); /* the letters are standing there already */ else if (!reduce) lamps.forEach((l) => { l.fall = 3; l.power = 0; });
  size(); born = performance.now(); draw(0); postMessage('ready'); wake();
  for (let i = 0; i < N; i++) await cover(i); // all pictures are ready before anybody opens a letter
}
const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
const cover = (i) => (lamps[i].img ||= fetch(lamps[i].poster).then((r) => r.blob()).then((b) => createImageBitmap(b)).catch(() => null));
async function show(i) {
  let s = slots.find((x) => x.lamp === i); if (!s) { s = slots.reduce((a, b) => (a.used < b.used ? a : b)); s.lamp = i; s.has = false; } s.used = performance.now();
  const im = await cover(i); if (!im || s.lamp !== i || s.has) return;
  gl.activeTexture(gl.TEXTURE0 + s.unit); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); s.has = true; wake();
}

// ---------- hands and letters in the water ----------
/** From one point of the floor to another, how wide and how hard. */
const push = (x0, z0, x1, z1, r, force) => { if (!reduce) pushes.push([x0, z0, x1, z1, r, force]); };
const splash = (i, force) => { const l = lamps[i]; if (l.w && l.y < 0.01) push(l.x + 0.04, 0.05, l.x + l.w - 0.04, 0.05, 0.06, force * 0.02); };
let last = null;
function stir(cx, cy, drop) {
  const X = cx / g.S, Y = (g.orgY - cy) / g.S; if (Y > -0.02) { last = null; return; }
  const t = cam.y / (cam.y - Y), p = [cam.x + (X - cam.x) * t, CAMZ * (1 - t), performance.now()];
  if (drop) push(p[0], p[1], p[0], p[1], 0.05, drop * 0.03);
  else if (last && p[2] - last[2] < 120) { const far = Math.hypot(p[0] - last[0], p[1] - last[1]); if (far < 0.012) return; push(last[0], last[1], p[0], p[1], 0.032, Math.min(0.011, 0.0022 + far * 0.05)); }
  last = p;
}

let prev = 0, born = 0, going = false, slow = 0, best = 99, owed = 0;
const wake = () => { dirty = true; if (!going && visible && gl) { going = true; prev = 0; requestAnimationFrame(frame); } };
function frame(now) {
  if (!visible) { going = false; return; }
  const raw = prev ? now - prev : 0, dt = prev ? Math.min(0.05, raw / 1000) : 0.008; prev = now;
  const t = (now - born) / 1000, clock = (now - T0) / 1000; let moving = !reduce;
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
      l.fall = f < 0 ? 3 : f < 1 ? 3 * (1 - f * f) : f < 1.62 ? 0.16 * (1 - ((f - 1.31) / 0.31) ** 2) : 0;
      if (f >= 1 && !l.hit) { l.hit = true; splash(i, 2.4); }
      if (l.power < 1) l.power = f < 1 ? 0.13 : Math.max(0.13, flicker(t - on[i] - FALL));
    }
    if (Math.abs(l.open + l.flood + l.show + l.power - was) > 1e-5) moving = true;
  });
  if (floor < 1) { floor = Math.min(1, floor + dt / 0.9); moving = true; }
  const px = cam.x, py = cam.y; cam.x = damp(cam.x, cam.gx, 4, dt); cam.y = damp(cam.y, cam.gy, 4, dt); if (Math.abs(cam.x - px) + Math.abs(cam.y - py) > 0.0003) moving = true;
  // This screen's own beat is learnt; if too many beats are missed, the picture gets coarser instead of slower
  if (moving && raw > 2) { best = Math.min(best * 1.002, raw); slow = slow * 0.96 + (raw > best * 1.7 ? 0.04 : 0); if (slow > 0.35 && (tier < TIERS.length - 1 || scale > 0.45)) { slow = 0; if (tier < TIERS.length - 1) tier++; else scale *= 0.82; size(); } }
  if (!reduce) { owed = Math.min(owed + dt * 120, 7); sea(Math.floor(owed)); owed %= 1; } // the water keeps its own time: 120 steps a second on every screen
  if (moving || dirty) draw(clock);
  if (moving) requestAnimationFrame(frame); else going = false;
}

function target(name, unit, w, h, format, levels = 1) {
  gl.activeTexture(gl.TEXTURE0 + unit); const t = name.startsWith('sea') ? tex.sea[+name[3]] : tex[name]; gl.bindTexture(gl.TEXTURE_2D, t);
  const type = format === gl.RGBA8 ? gl.UNSIGNED_BYTE : gl.HALF_FLOAT, kind = format === gl.R16F ? gl.RED : format === gl.RG16F ? gl.RG : gl.RGBA; gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, kind, type, null); if (levels > 1) gl.generateMipmap(gl.TEXTURE_2D);
  gl.bindFramebuffer(gl.FRAMEBUFFER, buf[name]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); W[name] = [w, h];
}
function size() {
  const q = TIERS[tier], d = Math.min(dpr, q.dpr) * scale, S = g.S, low = (g.H - g.orgY) / S, w = g.W / S; canvas.width = Math.round(g.W * d); canvas.height = Math.round(g.H * d);
  target('shape', 0, q.shape * 3, q.shape * 2, gl.R16F);
  target('floor', 3, Math.max(2, Math.round(canvas.width * q.floor)), Math.max(2, Math.ceil((g.H - g.orgY) * d * q.floor)), gl.RGBA16F);
  wide = Math.min(2048 / (w + 2 * AIR), S * Math.min(d, 1.5)); target('wall', 5, Math.round(wide * (w + 2 * AIR)), Math.round(wide * (g.orgY / S + AIR)), gl.RGBA16F, 2);
  target('air', 6, Math.max(2, Math.round(g.W / 3)), Math.max(2, Math.round(g.H / 3)), gl.RGBA16F);
  const deep = CAMZ * (1 - 1.06 / (1.06 + low)) + 0.1, key = [w.toFixed(2), deep.toFixed(2)].join(); if (W.key !== key) { W.key = key; W.sea = [-0.4, w + 0.8, deep]; for (const k of ['sea0', 'sea1']) target(k, 7, Math.round((w + 0.8) * SEA), Math.round(deep * SEA), gl.RG16F); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); was = null; wake();
}
const room = new Float32Array(N * 12 + 16), open = new Float32Array(N);
const use = (name, to, w, h, x = 0, y = 0) => { gl.useProgram(prog[name].id); gl.bindFramebuffer(gl.FRAMEBUFFER, to ? buf[to] : null); gl.viewport(x, y, w, h); };
const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
const paint = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
function sea(steps) {
  for (let s = 0; s < steps; s++) {
    const now = s ? [] : pushes.splice(0, 8), [w, h] = W.sea0; use('water', 'sea1', w, h); bind(7, tex.sea[0]);
    if (now.length) { gl.uniform4fv(prog.water.uPush, now.flatMap((p) => p.slice(0, 4))); gl.uniform2fv(prog.water.uHow, now.flatMap((p) => p.slice(4))); } gl.uniform1i(prog.water.uN, now.length); paint();
    tex.sea.reverse(); [buf.sea0, buf.sea1] = [buf.sea1, buf.sea0];
  }
}
function draw(clock) {
  lamps.forEach((l, i) => { open[i] = l.open; }); place(g, lamps, open);
  lamps.forEach((l, i) => { room.set([l.x, l.x + l.w, l.y + l.fall, l.y + l.fall + 1], i * 4); room.set([...l.c.map((c) => 0.93 + (c - 0.93) * l.flood), 1], (N + i) * 4); room.set([l.open, l.power, l.show, count[i]], (2 * N + i) * 4); });
  const S = g.S * canvas.width / g.W, low = (g.H - g.orgY) / g.S; room.set([cam.x, cam.y, CAMZ, clock, g.W / g.S, g.orgY / g.S, low, S, floor, TIERS[tier].taps, wide, W.floor[0] / (g.W / g.S), ...W.sea, 0], 3 * N * 4); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, room);
  const now = lamps.map((l) => `${l.k.toFixed(3)} ${l.w.toFixed(4)} ${l.open.toFixed(4)}`);
  if (!was || now.some((k, i) => k !== was[i])) {
    lamps.forEach((l, i) => outline(i, l.k, l.w)); bind(4, tex.pts); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, PIECES * 2, N, gl.RGBA, gl.FLOAT, pts); const [w, h] = [W.shape[0] / 3, W.shape[1] / 2]; bind(0, null);
    now.forEach((k, i) => { if (was && was[i] === k) return; use('shape', 'shape', w, h, (i % 3) * w, Math.floor(i / 3) * h); gl.uniform1i(prog.shape.uI, i); paint(); }); was = now;
  }
  bind(0, tex.shape); bind(7, tex.sea[0]); const lit = [slots[0].has ? slots[0].lamp : -1, slots[1].has ? slots[1].lamp : -1];
  bind(5, null); use('wall', 'wall', ...W.wall); gl.uniform2i(prog.wall.uSlot, ...lit); paint(); bind(5, tex.wall); gl.generateMipmap(gl.TEXTURE_2D);
  bind(6, null); use('air', 'air', ...W.air); paint(); bind(6, tex.air);
  bind(3, null); use('floor', 'floor', ...W.floor); paint(); bind(3, tex.floor);
  use('final', null, canvas.width, canvas.height); gl.uniform2i(prog.final.uSlot, ...lit); paint(); dirty = false;
}
