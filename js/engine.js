/* engine.js — 自前の軽量3Dエンジン(WebGL2・外部ライブラリなし)
 * 毎フレーム「形・位置・色」を並べるだけで、同じ形をまとめて描く方式。 */
(function () {
'use strict';
const TW = window.TW, U = TW.U;
const R = TW.R = {};
let gl = null, cv = null, gen = 0, lost = false;
R.w = 1; R.h = 1; R.scale = 1.5; R.maxScale = 2; R.t = 0; R.shadowSize = 1024; R.quality = 'auto';

/* ---------- 色 ---------- */
const colCache = new Map();
const toLin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
const C = R.C = h => {
  if (typeof h !== 'string') return h;
  let c = colCache.get(h);
  if (!c) { let q = h.slice(1); if (q.length === 3) q = q[0] + q[0] + q[1] + q[1] + q[2] + q[2]; const n = parseInt(q, 16); c = [toLin(n >> 16 & 255), toLin(n >> 8 & 255), toLin(n & 255)]; colCache.set(h, c); }
  return c;
};
R.mix = (a, b, t) => { a = C(a); b = C(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
R.mul = (a, k) => { a = C(a); return [a[0] * k, a[1] * k, a[2] * k]; };

/* ---------- 形(ジオメトリ) ---------- */
const meshes = [];
const MESH = R.MESH = {};
function finalize(g) {
  const n = g.p.length / 3, v = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) { v[i * 6] = g.p[i * 3]; v[i * 6 + 1] = g.p[i * 3 + 1]; v[i * 6 + 2] = g.p[i * 3 + 2]; v[i * 6 + 3] = g.n[i * 3]; v[i * 6 + 4] = g.n[i * 3 + 1]; v[i * 6 + 5] = g.n[i * 3 + 2]; }
  const ix = [];
  for (let t = 0; t < g.i.length; t += 3) {
    let a = g.i[t], b = g.i[t + 1], c = g.i[t + 2];
    const ax = g.p[a * 3], ay = g.p[a * 3 + 1], az = g.p[a * 3 + 2];
    const ux = g.p[b * 3] - ax, uy = g.p[b * 3 + 1] - ay, uz = g.p[b * 3 + 2] - az, wx = g.p[c * 3] - ax, wy = g.p[c * 3 + 1] - ay, wz = g.p[c * 3 + 2] - az;
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    if (nx * nx + ny * ny + nz * nz < 1e-14) continue;
    const s = nx * (g.n[a * 3] + g.n[b * 3] + g.n[c * 3]) + ny * (g.n[a * 3 + 1] + g.n[b * 3 + 1] + g.n[c * 3 + 1]) + nz * (g.n[a * 3 + 2] + g.n[b * 3 + 2] + g.n[c * 3 + 2]);
    if (s < 0) { const q = b; b = c; c = q; }
    ix.push(a, b, c);
  }
  return { v, i: new Uint16Array(ix), count: ix.length };
}
const G = R.G = {};
G.sphere = (w, h) => {
  const g = { p: [], n: [], i: [] };
  for (let j = 0; j <= h; j++) { const th = j / h * Math.PI, y = Math.cos(th), r = Math.sin(th); for (let i = 0; i <= w; i++) { const ph = i / w * U.TAU, x = r * Math.cos(ph), z = r * Math.sin(ph); g.p.push(x, y, z); g.n.push(x, y, z); } }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + w + 1; g.i.push(a, b, a + 1, a + 1, b, b + 1); }
  return g;
};
/* 回転体: prof=[[半径,高さ]...] 下→上 */
G.lathe = (prof, w, crease = 40) => {
  const g = { p: [], n: [], i: [] }, m = prof.length - 1, ns = [], cc = Math.cos(crease * Math.PI / 180);
  for (let k = 0; k < m; k++) { const dr = prof[k + 1][0] - prof[k][0], dy = prof[k + 1][1] - prof[k][1], l = Math.hypot(dr, dy) || 1; ns.push([dy / l, -dr / l]); }
  for (let k = 0; k < m; k++) {
    const a = ns[k], pr = ns[k - 1], nx = ns[k + 1];
    let n0 = a, n1 = a;
    if (pr && a[0] * pr[0] + a[1] * pr[1] > cc) { n0 = [a[0] + pr[0], a[1] + pr[1]]; const l = Math.hypot(n0[0], n0[1]); n0 = [n0[0] / l, n0[1] / l]; }
    if (nx && a[0] * nx[0] + a[1] * nx[1] > cc) { n1 = [a[0] + nx[0], a[1] + nx[1]]; const l = Math.hypot(n1[0], n1[1]); n1 = [n1[0] / l, n1[1] / l]; }
    const base = g.p.length / 3;
    for (let i = 0; i <= w; i++) { const ph = i / w * U.TAU, c = Math.cos(ph), s = Math.sin(ph); g.p.push(prof[k][0] * c, prof[k][1], prof[k][0] * s, prof[k + 1][0] * c, prof[k + 1][1], prof[k + 1][0] * s); g.n.push(n0[0] * c, n0[1], n0[0] * s, n1[0] * c, n1[1], n1[0] * s); }
    for (let i = 0; i < w; i++) { const b = base + i * 2; g.i.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  }
  return g;
};
G.box = () => {
  const g = { p: [], n: [], i: [] }, F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  F.forEach(n => { const u = [n[1], n[2], n[0]], v = [n[2], n[0], n[1]], b = g.p.length / 3; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(q => { for (let k = 0; k < 3; k++) g.p.push((n[k] + u[k] * q[0] + v[k] * q[1]) * .5); g.n.push(...n); }); g.i.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  return g;
};
G.rbox = (r, fine) => {
  const g = { p: [], n: [], i: [] }, F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], e = .5 - r;
  const L = fine ? [-.5, -.5 + r * .22, -.5 + r * .55, -e, e, .5 - r * .55, .5 - r * .22, .5] : [-.5, -.5 + r * .36, -e, e, .5 - r * .36, .5], m = L.length;
  F.forEach(n => {
    const u = [n[1], n[2], n[0]], v = [n[2], n[0], n[1]], b = g.p.length / 3;
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const p = [0, 1, 2].map(k => n[k] * .5 + u[k] * L[i] + v[k] * L[j]), q = p.map(a => U.clamp(a, -e, e)), d = p.map((a, k) => a - q[k]), l = Math.hypot(...d) || 1;
      for (let k = 0; k < 3; k++) g.p.push(q[k] + d[k] / l * r);
      g.n.push(d[0] / l, d[1] / l, d[2] / l);
    }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const a = b + j * m + i; g.i.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
  });
  return g;
};
/* 多角形の柱(平らな面)。r0=下の半径 r1=上の半径 */
G.prism = (n, r0, r1, off = 0) => {
  const pt = (k, r) => { const a = (k + off) / n * U.TAU; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const lo = [], hi = []; for (let k = 0; k < n; k++) { lo.push(pt(k, r0)); hi.push(pt(k, r1)); }
  return G.loft(lo, hi);
};
G.loft = (lo, hi) => {
  const g = { p: [], n: [], i: [] }, n = lo.length;
  for (let k = 0; k < n; k++) {
    const a = lo[k], b = lo[(k + 1) % n], c = hi[(k + 1) % n], d = hi[k], q = g.p.length / 3;
    const ux = b[0] - a[0], uz = b[1] - a[1], w = Math.hypot(d[0] - a[0], d[1] - a[1]) > 1e-6 || Math.hypot(ux, uz) > 1e-6 ? [d[0] - a[0], 1, d[1] - a[1]] : [0, 1, 0];
    let nx = 0 * w[2] - uz * w[1], ny = uz * w[0] - ux * w[2], nz = ux * w[1] - 0 * w[0]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (nx * mx + nz * mz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    g.p.push(a[0], 0, a[1], b[0], 0, b[1], c[0], 1, c[1], d[0], 1, d[1]); for (let t = 0; t < 4; t++) g.n.push(nx, ny, nz); g.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
  }
  [[lo, 0, -1], [hi, 1, 1]].forEach(([poly, y, ny]) => { const q = g.p.length / 3; g.p.push(0, y, 0); g.n.push(0, ny, 0); poly.forEach(p => { g.p.push(p[0], y, p[1]); g.n.push(0, ny, 0); }); for (let k = 0; k < n; k++) g.i.push(q, q + 1 + k, q + 1 + (k + 1) % n); });
  return g;
};
G.extrude = poly => G.loft(poly, poly);
G.torus = (r, a, b, arc = 1) => {
  const g = { p: [], n: [], i: [] };
  for (let i = 0; i <= a; i++) { const u = i / a * U.TAU * arc, cu = Math.cos(u), su = Math.sin(u); for (let j = 0; j <= b; j++) { const v = j / b * U.TAU, cv2 = Math.cos(v), sv = Math.sin(v); g.p.push((1 + r * cv2) * cu, r * sv, (1 + r * cv2) * su); g.n.push(cv2 * cu, sv, cv2 * su); } }
  for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const p = i * (b + 1) + j, q = p + b + 1; g.i.push(p, q, p + 1, p + 1, q, q + 1); }
  return g;
};
G.ring = (r0, w) => { const g = { p: [], n: [], i: [] }; for (let i = 0; i <= w; i++) { const a = i / w * U.TAU, c = Math.cos(a), s = Math.sin(a); g.p.push(c * r0, 0, s * r0, c, 0, s); g.n.push(0, 1, 0, 0, 1, 0); } for (let i = 0; i < w; i++) { const b = i * 2; g.i.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } return g; };
G.plane = () => ({ p: [-.5, 0, -.5, .5, 0, -.5, .5, 0, .5, -.5, 0, .5], n: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], i: [0, 1, 2, 0, 2, 3] });
G.wedge = () => { /* 手前(-z)が低く奥(+z)が高い坂 */
  const g = { p: [], n: [], i: [] }, q = (a, b, c, d) => { const u = b.map((x, k) => x - a[k]), v = c.map((x, k) => x - a[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n), m = [0, 1, 2].map(k => (a[k] + b[k] + c[k] + (d || c)[k]) / 4 - [0, .3, .15][k]), s = n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? -1 : 1, b0 = g.p.length / 3; [a, b, c, d].filter(Boolean).forEach(p => { g.p.push(...p); g.n.push(...n.map(x => x / l * s)); }); g.i.push(b0, b0 + 1, b0 + 2); if (d) g.i.push(b0, b0 + 2, b0 + 3); };
  const A = [-.5, 0, -.5], B = [.5, 0, -.5], Cc = [.5, 0, .5], D = [-.5, 0, .5], E = [.5, 1, .5], F = [-.5, 1, .5];
  q(A, B, E, F); q(A, B, Cc, D); q(Cc, D, F, E); q(A, D, F); q(B, Cc, E); return g;
};
/* 同じ名前の形を 作りなおす(島の地面のように、マップごとに 形が かわるもの) */
R.reMesh = (name, geo) => { const i = MESH[name]; if (i === undefined) return mesh(name, geo); const q = meshes[i]; if (q.gen === gen && gl) { gl.deleteBuffer(q.vb); gl.deleteBuffer(q.ib); if (q.vao) gl.deleteVertexArray(q.vao); } q.g = finalize(geo); q.gen = -1; q.vao = null; return i; };
function mesh(name, geo) { MESH[name] = meshes.length; meshes.push({ g: finalize(geo), vao: null, gen: -1, name }); return MESH[name]; }
R.defMesh = mesh; R.triOf = id => meshes[id].g.count / 3;
const star = (n, r) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * U.TAU - Math.PI / 2, q = i % 2 ? r : 1; p.push([Math.cos(a) * q, Math.sin(a) * q]); } return p; };
const arcProf = (r, y0, h, a0, a1, n, o = []) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([Math.max(0, r * Math.cos(a)), y0 + h * Math.sin(a)]); } return o; };
mesh('sph', G.sphere(22, 14)); mesh('sphl', G.sphere(12, 8)); mesh('sphs', G.sphere(8, 6)); mesh('box', G.box()); mesh('rbox', G.rbox(.12)); mesh('rboxs', G.rbox(.3, true));
mesh('cyl', G.lathe([[0, 0], [1, 0], [1, 1], [0, 1]], 28)); mesh('cyll', G.lathe([[0, 0], [1, 0], [1, 1], [0, 1]], 12));
mesh('rcyl', G.lathe([[0, 0], [.86, 0], [.96, .04], [1, .14], [1, .86], [.96, .96], [.86, 1], [0, 1]], 28, 60));
mesh('rcyls', G.lathe([[0, 0], [1, 0], [1, .78], [.93, 1], [0, 1]], 22, 60)); mesh('cone', G.lathe([[0, 0], [1, 0], [0, 1]], 20)); mesh('rcone', G.lathe([[0, 0], [.9, 0], [1, .08], [.9, .22], [.18, .92], [.08, .99], [0, 1]], 16, 70)); mesh('pyr', G.prism(4, 1, .001, .5));
mesh('cap', G.lathe([[0, 0], [.55, .03], [.88, .1], [1, .2], [1, .8], [.88, .9], [.55, .97], [0, 1]], 14, 80));
mesh('dome', G.lathe([[0, 0], ...arcProf(1, 0, 1, 0, Math.PI / 2, 8)], 24, 50)); mesh('hex', G.prism(6, 1, 1)); mesh('oct', G.prism(8, 1, 1, .5)); mesh('frus', G.lathe([[0, 0], [1, 0], [.7, 1], [0, 1]], 24)); mesh('frus4', G.prism(4, 1, .72, .5));
mesh('conel', G.lathe([[0, 0], [1, 0], [0, 1]], 9)); mesh('cyls', G.lathe([[0, 0], [1, 0], [1, 1], [0, 1]], 8)); mesh('torul', G.torus(.1, 16, 5));
mesh('torus', G.torus(.3, 26, 10)); mesh('torust', G.torus(.1, 30, 8)); mesh('torush', G.torus(.12, 18, 8, .5)); mesh('disc', G.lathe([[1, 0], [0, 0]], 32)); mesh('ring', G.ring(.84, 40)); mesh('ringt', G.ring(.94, 48)); mesh('plane', G.plane()); mesh('wedge', G.wedge());
mesh('star', G.extrude(star(5, .45))); mesh('gear', G.extrude(star(10, .8))); mesh('spark', G.extrude(star(8, .5)));
mesh('arrow', G.extrude([[0, .5], [.5, 0], [.22, 0], [.22, -.5], [-.22, -.5], [-.22, 0], [-.5, 0]])); mesh('chev', G.loft([[0, .5], [.5, .05], [.5, -.4], [0, .05], [-.5, -.4], [-.5, .05]], [[0, .5], [.5, .05], [.5, -.4], [0, .05], [-.5, -.4], [-.5, .05]]));
mesh('koban', G.lathe([[0, -.09], [.9, -.09], [1, -.03], [1, .03], [.9, .09], [0, .09]], 26, 50));
mesh('egg', G.lathe((() => { const o = []; for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 + Math.PI * i / 14, y = Math.sin(a), r = Math.cos(a) * (1 - .16 * y); o.push([Math.max(0, r), y * (y > 0 ? 1.28 : 1.02)]); } return o; })(), 20, 60));
mesh('drop', G.lathe([[0, -1], [.5, -.86], [.86, -.5], [1, 0], [.88, .4], [.55, .95], [.22, 1.5], [0, 2]], 16, 70));
mesh('lantern', G.lathe((() => { const o = [[.42, -1]]; for (let i = 0; i <= 18; i++) { const y = -1 + 2 * i / 18, r = .42 + .58 * Math.pow(Math.max(0, 1 - y * y * .98), .5); o.push([r * (i % 2 ? 1.0 : .945), y]); } o.push([.42, 1]); return o; })(), 22, 75));
mesh('lantl', G.lathe([[.42, -1], [.74, -.74], [.97, -.3], [.97, .3], [.74, .74], [.42, 1]], 11, 80));
mesh('puff', G.lathe([[0, 0], [.72, .01], [.94, .12], [1, .3], [.9, .5], [.96, .62], [.84, .82], [.55, .98], [.25, 1.05], [0, 1.06]], 22, 60));
mesh('daruma', G.lathe([[0, 0], [.62, .0], [.86, .1], [.98, .34], [1, .6], [.94, .95], [.86, 1.25], [.72, 1.55], [.46, 1.76], [.2, 1.84], [0, 1.86]], 30, 70));
mesh('body', G.lathe([[0, 0], [.6, .01], [.86, .1], [1, .3], [.98, .52], [.86, .74], [.68, .92], [.5, 1], [0, 1.02]], 20, 70));
mesh('wool', (() => { const g = G.sphere(18, 12); for (let i = 0; i < g.p.length; i += 3) { const x = g.p[i], y = g.p[i + 1], z = g.p[i + 2], a = Math.atan2(z, x), k = 1 + .09 * Math.abs(Math.sin(a * 4.5)) * Math.sqrt(Math.max(0, 1 - y * y)) + .07 * Math.abs(Math.sin(Math.acos(U.clamp(y, -1, 1)) * 4)); g.p[i] *= k; g.p[i + 1] *= k; g.p[i + 2] *= k; } return g; })());
mesh('rock', (() => { const g = G.sphere(7, 5), f = { p: [], n: [], i: [] }, h = (x, y, z) => 1 + .22 * Math.sin(x * 5.1 + y * 3.3) * Math.cos(z * 4.7 - y * 2.1); for (let t = 0; t < g.i.length; t += 3) { const v = [0, 1, 2].map(k => { const q = g.i[t + k] * 3, x = g.p[q], y = g.p[q + 1], z = g.p[q + 2], s = h(x, y, z); return [x * s, y * s, z * s]; }); const a = v[1].map((q, k) => q - v[0][k]), b = v[2].map((q, k) => q - v[0][k]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n); if (l < 1e-6) continue; const s = n[0] * v[0][0] + n[1] * v[0][1] + n[2] * v[0][2] < 0 ? -1 : 1; v.forEach(p => { f.i.push(f.p.length / 3); f.p.push(...p); f.n.push(...n.map(q => q / l * s)); }); } return f; })());

/* ---------- シェーダー ---------- */
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
layout(location=2) in vec4 m0; layout(location=3) in vec4 m1; layout(location=4) in vec4 m2;
layout(location=5) in vec4 iC; layout(location=6) in vec4 iD; layout(location=7) in vec4 iE;
uniform mat4 uVP; uniform mat4 uSMat;
out vec3 vW; out vec3 vN; out vec4 vL; out vec3 vS; flat out vec4 vC; flat out vec4 vD; flat out vec4 vE;
void main(){
  vec4 p=vec4(aP,1.0); vec3 w=vec3(dot(m0,p),dot(m1,p),dot(m2,p));
  vec3 a=vec3(m0.x,m1.x,m2.x), b=vec3(m0.y,m1.y,m2.y), c=vec3(m0.z,m1.z,m2.z);
  vec3 n=aN.x*cross(b,c)+aN.y*cross(c,a)+aN.z*cross(a,b);
  float l=length(n); n=l>0.0?n/l:vec3(0.0,1.0,0.0);
  vW=w; vN=n; vL=vec4(aP,l); vC=iC; vD=iD; vE=iE;
  vS=(uSMat*vec4(w+n*0.045,1.0)).xyz*0.5+0.5;
  gl_Position=uVP*vec4(w,1.0);
}`;
const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec3 vW; in vec3 vN; in vec4 vL; in vec3 vS; flat in vec4 vC; flat in vec4 vD; flat in vec4 vE;
uniform vec3 uEye,uSun,uSunC,uSky,uGnd,uFogC; uniform vec2 uFog; uniform float uT; uniform float uShOn; uniform float uPx;
uniform vec4 uPL[4]; uniform vec3 uPC[4]; uniform vec4 uTr[5]; uniform sampler2DShadow uSM;
out vec4 o;
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*0.55+vn(p*2.13+7.1)*0.3+vn(p*4.7+3.3)*0.15; }
vec3 pat(int k,vec3 a,vec3 b,float s,vec3 n,inout float em,inout float gl){
  vec3 an=abs(n); vec2 q=an.y>0.55?vW.xz:(an.x>an.z?vW.zy:vW.xy);
  if(k==1){ vec2 f=floor(q*s); return mix(a,b,mod(f.x+f.y,2.0)); }
  if(k==2){ return mix(a,b,step(0.5,fract(q.x*s))); }
  if(k==3){ float m=fbm(q*0.45*s), t=vn(q*11.0*s); vec3 c=mix(a,b,smoothstep(0.3,0.68,m)); c*=0.93+0.14*t; return c*(1.0+0.045*(step(0.5,fract(q.x*0.25*s))*2.0-1.0)); }
  if(k==4){ float m=fbm(q*0.5*s); vec3 c=mix(a,b,m); float l=smoothstep(0.035,0.0,abs(vn(q*1.1*s+3.0)-0.5)); float l2=smoothstep(0.02,0.0,abs(vn(q*2.3*s+9.0)-0.5)); gl+=0.25; return c+(l*0.14+l2*0.07); }
  if(k==5){ float r=floor(q.y*s); float g=vn(vec2(q.x*1.2+r*13.7,q.y*s*7.0)); float f=fract(q.y*s); float e=smoothstep(0.0,0.05,min(f,1.0-f)); float cx=fract(q.x*0.33+h21(vec2(r,2.0))); float e2=smoothstep(0.0,0.012,min(cx,1.0-cx)); vec3 c=mix(a,b,g*0.7+0.3*h21(vec2(r,floor(q.x*0.33+h21(vec2(r,2.0)))))); return c*(0.6+0.4*e*e2); }
  if(k==6){ vec2 c=q*s; c.x+=0.5*mod(floor(c.y),2.0); vec2 f=fract(c); float e=min(min(f.x,1.0-f.x),min(f.y,1.0-f.y)); vec3 z=mix(a,b,h21(floor(c))); z*=0.94+0.1*vn(q*6.0); return z*(0.64+0.36*smoothstep(0.0,0.06,e)); }
  if(k==7){ vec2 p=q*s; float w=vn(p+vec2(uT*0.32,uT*0.13))+vn(p*1.63-vec2(uT*0.21,-uT*0.17)); float l=smoothstep(0.075,0.0,abs(w-1.0)); gl+=0.35; return mix(a,b,fbm(p*0.45+uT*0.03))+l*0.22; }
  if(k==8){ float m=fbm(q*0.8*s); float t=h21(floor(q*9.0*s)); return mix(a,b,m)*(0.93+0.1*t); }
  if(k==9){ vec2 c=q*s; vec2 f=fract(c); float e=min(min(f.x,1.0-f.x),min(f.y,1.0-f.y)); float rv=smoothstep(0.045,0.03,length(abs(f-0.5)-0.4)); vec3 z=mix(a,b,h21(floor(c))*0.6+0.4*vn(vec2(q.x*0.7,q.y*22.0))); gl+=0.2; return z*(0.7+0.3*smoothstep(0.0,0.035,e))*(1.0+rv*0.3); }
  if(k==10){ return mix(a,b,step(0.5,fract((q.x+q.y)*s))); }
  if(k==11){ vec2 f=fract(q*s)-0.5; return mix(a,b,smoothstep(0.27,0.23,length(f))); }
  if(k==12){ vec2 f=abs(fract(q*s)-0.5); float l=smoothstep(0.462,0.495,max(f.x,f.y)); em=max(em,l*0.85); return mix(a,b,l); }
  if(k==13){ float g=atan(vL.z,vL.x)/6.28318+0.5; float c=step(0.5,fract(g*s)); c=mix(c,0.0,step(0.93,abs(vL.y))); return mix(a,b,c); }
  if(k==14){ float m=fbm(q*0.35*s); float sp=step(0.988,h21(floor(q*16.0)))*(0.5+0.5*sin(uT*3.0+h21(floor(q*16.0)+3.0)*60.0)); return mix(a,b,m)+sp*0.35; }
  if(k==15){ return mix(a,b,step(0.5,fract((vL.x+0.5)*s))); }
  if(k==16){ vec2 p=q*s; float m=fbm(p+vec2(uT*0.12,uT*0.07)+fbm(p*1.7-uT*0.1)); float l=smoothstep(0.42,0.62,m); em=max(em,0.55+0.45*l); return mix(a,b,l); }
  if(k==17){ vec2 c=q*s; float r=mod(floor(c.x)+floor(c.y),2.0); vec2 f=fract(c); float w=r>0.5?q.x:q.y; float e=r>0.5?min(f.x,1.0-f.x):min(f.y,1.0-f.y); vec3 z=a*(0.92+0.1*step(0.5,fract(w*16.0))); return mix(b,z,smoothstep(0.03,0.045,e)); }
  if(k==18){ return mix(a,b,step(0.5,fract((vL.y+0.5)*s))); }
  if(k==19){ vec2 p=q*s; p.y*=2.0; float row=floor(p.y); float best=0.0; for(int j=0;j<2;j++){ float ry=row-float(j); vec2 c=vec2(floor(p.x-0.5*mod(ry,2.0)+0.5)+0.5*mod(ry,2.0),ry); vec2 d=vec2(p.x-c.x,(p.y-c.y)*0.5); float l=length(d)*2.0; if(l<1.0){ best=step(0.5,fract(l*2.5)); break; } } return mix(a,b,best); }
  /* 建物の窓。20=夜(ところどころ明かりがつく) 21=昼(白いわくの窓) */
  if(k==20||k==21){ if(an.y>0.55) return a*0.9; vec2 c=q*s*vec2(1.0,0.82), f=fract(c); float r=h21(floor(c)+floor(vC.rg*37.0)); vec2 d=abs(f-0.5);
    if(k==20){ float w=step(d.x,0.27)*step(d.y,0.31), lit=step(0.4,r); em=max(em,w*lit*(0.55+0.45*r)); return mix(a,mix(a*0.4,b*(0.75+0.35*r),lit),w); }
    float o=step(d.x,0.31)*step(d.y,0.35), w=step(d.x,0.23)*step(d.y,0.27); return mix(mix(a,vec3(1.0),o*0.8),b*(0.8+0.4*r),w); }
  /* 島の地面。法線の長さ-1 = 道のこさ(0〜1 土, 1〜2 石だたみ)。a=草 b=岩 uTr: 0砂(w=砂の高さ) 1土 2石だたみ 3草の色ちがい 4山の上(w=その高さ) */
  if(k==22){ float w=vL.w-1.0, m=fbm(vW.xz*0.09), t=vn(vW.xz*2.6), u=vn(vW.xz*0.62), f=u-0.5;
    vec3 c=mix(a,uTr[3].rgb,smoothstep(0.36,0.68,m))*(0.93+0.13*t); c=mix(c,uTr[4].rgb*(0.95+0.08*t),smoothstep(uTr[4].w-0.8,uTr[4].w+0.8,vW.y+f*3.0));
    c=mix(c,uTr[0].rgb*(0.95+0.08*t),smoothstep(uTr[0].w+0.35,uTr[0].w-0.35,vW.y+f*1.3)); float r=smoothstep(0.83,0.70,n.y+f*0.10);
    c=mix(c,b*(0.80+0.30*vn(vec2((vW.x+vW.z)*0.7,vW.y*1.9))),r); c=mix(c,uTr[1].rgb*(0.92+0.13*t),smoothstep(0.32,0.62,w+f*0.42)*(1.0-r*0.7));
    if(w>1.0){ vec2 q2=vW.xz*0.8; q2.x+=0.5*mod(floor(q2.y),2.0); vec2 g=fract(q2); float e=min(min(g.x,1.0-g.x),min(g.y,1.0-g.y)); c=mix(c,uTr[2].rgb*(0.86+0.2*h21(floor(q2)))*(0.72+0.28*smoothstep(0.0,0.07,e)),smoothstep(1.3,1.7,w+f*0.5)); }
    return c*mix(0.66,1.0,smoothstep(-0.05,0.34,vW.y+f*0.2)); }
  /* 島のまわりの海。法線の長さ-1 = 岸に近いほど 1 */
  if(k==23){ vec2 p=vW.xz*s; float d=vL.w-1.0, w=vn(p+vec2(uT*0.32,uT*0.13))+vn(p*1.63-vec2(uT*0.21,-uT*0.17)), l=smoothstep(0.075,0.0,abs(w-1.0)), e=d+(vn(vW.xz*0.55+uT*0.17)-0.5)*0.16; gl+=0.45;
    float fo=smoothstep(0.90,0.98,e), bd=smoothstep(0.075,0.02,abs(fract(e*3.2-uT*0.13)-0.5))*smoothstep(0.42,0.86,e)*0.45; return mix(mix(a,b,d*d)+l*(0.07+0.13*d),vec3(1.0),clamp(fo*0.85+bd,0.0,0.92)*uTr[1].w); }
  /* ダンジョンの床。法線の長さ-1 = かべからの遠さ(0〜1)。uTr: 0すみに生える物(w=こさ) 1つぎ目(w=光) 2(x=床のかたち y=かべのかたち) 3かべの上 4やみ
   *  床: 0石だたみ 1草 2氷 3レンガ 5板 6竹の葉 7海の砂 8ワッフル 9鉄板 10大理石 / かべ: 0岩 1木 2氷 3レンガ 4鉄 5しっくい 6竹 7ケーキ 8雲 */
  if(k==24){ float d=vL.w-1.0, st=uTr[2].x; vec2 p=vW.xz; float n1=vn(p*0.52), n2=vn(p*2.7); vec3 c; float j=0.0;
    if(st<0.5||(st>3.5&&st<4.5)){ vec2 q2=p*s, g=floor(q2-0.5), id=g; float f1=9.0,f2=9.0; for(int y=0;y<2;y++) for(int x=0;x<2;x++){ vec2 o=g+vec2(float(x),float(y)); vec2 e=o+0.5+(vec2(h21(o),h21(o+17.3))-0.5)*0.62-q2; float l=max(abs(e.x)*0.92+abs(e.y)*0.38,abs(e.y)*0.92+abs(e.x)*0.38); if(l<f1){ f2=f1; f1=l; id=o; } else if(l<f2) f2=l; } j=smoothstep(0.10,0.02,f2-f1); c=mix(a,b,h21(id+3.7))*(0.86+0.2*n2); }
    else if(st<1.5){ float m=fbm(p*0.6*s), t=vn(p*8.0); c=mix(a,b,smoothstep(0.34,0.62,m))*(0.88+0.2*t); vec2 q3=p*4.2; vec2 o3=vec2(h21(floor(q3)+5.0),h21(floor(q3)+9.0))*0.4+0.3; j=step(0.982,h21(floor(q3)))*smoothstep(0.24,0.13,length(fract(q3)-o3)); }
    else if(st<2.5){ float m=fbm(p*0.4*s); c=mix(a,b,m)*(0.95+0.08*n2); j=smoothstep(0.022,0.0,abs(vn(p*0.9*s+3.0)-0.5))*0.7+smoothstep(0.014,0.0,abs(vn(p*2.1*s+9.0)-0.5))*0.35; gl+=0.55; }
    else if(st<3.5){ vec2 q2=p*s; q2.x+=0.5*mod(floor(q2.y),2.0); vec2 f=fract(q2); float e=min(min(f.x,1.0-f.x),min(f.y,1.0-f.y)); j=smoothstep(0.065,0.015,e); c=mix(a,b,h21(floor(q2)))*(0.88+0.17*n2); }
    else if(st>9.5){ vec2 q2=vec2(p.x+p.y,p.x-p.y)*s, f=fract(q2), g=floor(q2); float e=min(min(f.x,1.0-f.x),min(f.y,1.0-f.y)); j=smoothstep(0.045,0.015,e); c=mix(a,b,mod(g.x+g.y,2.0))*(0.93+0.09*n2); c*=1.0-0.10*smoothstep(0.03,0.0,abs(vn(p*1.3+g*3.1)-0.5)); gl+=0.5; }
    else if(st>8.5){ vec2 q2=p*s, f=fract(q2); float e=min(min(f.x,1.0-f.x),min(f.y,1.0-f.y)), rv=smoothstep(0.05,0.035,length(abs(f-0.5)-0.4)); j=smoothstep(0.030,0.010,e); c=mix(a,b,h21(floor(q2))*0.7+0.3*vn(vec2(p.x*0.9,p.y*20.0)))*(1.0+rv*0.45)*(0.92+0.1*n2); gl+=0.35; }
    else if(st>7.5){ vec2 q2=p*s, f=abs(fract(q2)-0.5); float e=max(f.x,f.y); c=mix(a,b,smoothstep(0.42,0.32,e))*(0.93+0.1*n2); vec2 q3=p*1.9, g3=floor(q3); float r3=h21(g3); if(r3>0.80){ float ag=r3*97.0; vec2 d3=fract(q3)-0.5; d3=vec2(d3.x*cos(ag)+d3.y*sin(ag),d3.y*cos(ag)-d3.x*sin(ag)); vec3 cs=r3>0.93?vec3(1.0,0.22,0.42):(r3>0.87?vec3(0.18,0.56,1.0):vec3(1.0,0.80,0.12)); c=mix(c,cs,smoothstep(1.0,0.75,length(d3*vec2(4.6,13.0)))); } }
    else if(st>6.5){ float r=sin(p.y*5.0+vn(p*0.9)*5.0+p.x*0.7); c=mix(a,b,smoothstep(-0.2,0.9,r)*0.6+0.3*n1)*(0.93+0.1*n2); float w=vn(p*1.1+vec2(uT*0.30,uT*0.12))+vn(p*1.75-vec2(uT*0.22,-uT*0.16)); j=smoothstep(0.085,0.0,abs(w-1.0))*0.62; }
    else if(st>5.5){ float m=fbm(p*0.6*s), t=vn(p*8.0); c=mix(a,b,smoothstep(0.3,0.66,m))*(0.9+0.17*t); vec2 q3=p*1.45, g3=floor(q3); float r3=h21(g3), ag=r3*6.283; vec2 d3=fract(q3)-0.5-vec2(h21(g3+3.0)-0.5,h21(g3+7.0)-0.5)*0.4; d3=vec2(d3.x*cos(ag)+d3.y*sin(ag),d3.y*cos(ag)-d3.x*sin(ag)); j=step(0.42,h21(g3+11.0))*smoothstep(1.0,0.7,length(d3*vec2(3.4,12.0))); }
    else { float r=floor(p.y*s), f=fract(p.y*s), o=h21(vec2(r,2.0)), cx=fract(p.x*0.3+o); c=mix(a,b,vn(vec2(p.x*1.1+r*13.7,p.y*s*7.0))*0.7+0.3*h21(vec2(r,floor(p.x*0.3+o)))); j=max(smoothstep(0.07,0.01,min(f,1.0-f)),smoothstep(0.012,0.0,min(cx,1.0-cx))); gl+=0.18; }
    c=mix(c,uTr[1].rgb,j*0.8); em=max(em,j*uTr[1].w*(0.55+0.45*vn(p*0.8+uT*0.35))); c=mix(c,uTr[0].rgb*(0.82+0.34*n2),smoothstep(0.62,0.12,d+(n1-0.5)*0.85)*uTr[0].w);
    return c*mix(st>9.5?0.8:(st>7.5&&st<8.5?0.62:0.42),1.0,smoothstep(0.0,0.62,d+(n2-0.5)*0.12)); }
  /* ダンジョンのかべ。法線の長さ-1 = 0ねもと 1上のはし 2やみ */
  if(k==25){ float w=vL.w-1.0, st=uTr[2].y; float n1=vn(q*0.7), n2=vn(q*3.1); vec3 c; float j=0.0;
    if(st<0.5){ float r=vn(vec2(q.x*0.5,q.y*1.9))*0.6+n2*0.4; c=mix(a,b,smoothstep(0.25,0.7,r))*(0.9+0.16*vn(q*7.0)); }
    else if(st<1.5){ float r=vn(vec2(q.x*2.6,q.y*0.45)); c=mix(a,b,r)*(0.8+0.35*vn(vec2(q.x*7.0,q.y*0.8))); }
    else if(st<2.5){ vec2 c2=q*vec2(0.62,0.85); c2.x+=0.5*mod(floor(c2.y),2.0); vec2 f=fract(c2); float e=min(min(f.x,1.0-f.x)*1.2,min(f.y,1.0-f.y)); j=smoothstep(0.09,0.01,e)*0.7; c=mix(a,b,h21(floor(c2))*0.6+n1*0.4); gl+=0.5; }
    else if(st>7.5){ c=mix(b,a,smoothstep(0.05,0.8,w+(n1-0.5)*0.9))*(0.96+0.06*n2); }
    else if(st>6.5){ float z=fract(w*2.6+0.05*sin(q.x*2.0)+0.03*n2); c=mix(a,b,step(0.60,z)); c=mix(c,uTr[0].rgb,step(0.72,z)*step(z,0.86)); c*=0.92+0.12*n2; float dr=0.86-0.20*abs(sin(q.x*1.9+1.6*sin(q.x*0.8))); c=mix(c,uTr[3].rgb,smoothstep(dr,dr+0.03,w)); }
    else if(st>5.5){ float x=q.x*2.1, id=floor(x), f=fract(x)-0.5, y=q.y*0.8+h21(vec2(id,3.0))*3.0; c=mix(a,b,h21(vec2(id,9.0)))*(1.08-1.7*f*f)*(0.93+0.1*n2); c=mix(c,vec3(0.72,0.80,0.45),smoothstep(0.05,0.015,abs(fract(y)-0.5))*0.6); c*=smoothstep(0.5,0.42,abs(f))*0.6+0.4; }
    else if(st<3.5||st>4.5){ vec2 c2=q*vec2(0.72,1.5); c2.x+=0.5*mod(floor(c2.y),2.0); vec2 f=fract(c2); float e=min(min(f.x,1.0-f.x)*1.6,min(f.y,1.0-f.y)); j=smoothstep(0.1,0.02,e); c=mix(a,b,h21(floor(c2)))*(0.88+0.18*n2); if(st>4.5){ c=mix(a,b,n2*0.5); float z=fract(q.x*0.31); j=0.0; c=mix(c,uTr[1].rgb,max(step(z,0.09),step(0.86,w)*step(w,1.0))); } }
    else { vec2 c2=q*vec2(0.55,0.8), f=fract(c2); float e=min(min(f.x,1.0-f.x),min(f.y,1.0-f.y)); j=smoothstep(0.05,0.01,e); float rv=smoothstep(0.06,0.04,length(abs(f-0.5)-0.38)); c=mix(a,b,h21(floor(c2))*0.6+n2*0.4)*(1.0+rv*0.5); gl+=0.25; }
    c=mix(c,uTr[1].rgb*0.7,j*0.65); em=max(em,j*uTr[1].w*0.7*(1.0-smoothstep(0.0,0.75,w))); c=mix(c,uTr[0].rgb*(0.72+0.42*n2),smoothstep(0.4,0.1,w+(n1-0.5)*0.55+(n2-0.5)*0.35)*uTr[0].w*0.8); c*=mix(st>6.5?0.82:0.6,1.0,smoothstep(0.0,0.42,w));
    c=mix(c,uTr[3].rgb*(0.85+0.3*vn(vW.xz*1.3)),smoothstep(1.0,1.12,w)); if(w>1.25){ c=mix(c,uTr[4].rgb,smoothstep(1.3,1.95,w)); em=max(em,smoothstep(1.5,1.95,w)*0.8); } return c; }
  return a;
}
float shd(){
  if(uShOn<0.5) return 1.0;
  vec3 p=vS; if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0||p.z>1.0) return 1.0;
  float z=p.z-0.0012, e=uPx*0.75;
  float s=texture(uSM,vec3(p.xy+vec2(-e,-e),z))+texture(uSM,vec3(p.xy+vec2(e,-e),z))+texture(uSM,vec3(p.xy+vec2(-e,e),z))+texture(uSM,vec3(p.xy+vec2(e,e),z));
  return s*0.25;
}
void main(){
  /*CUT*/
  vec3 N=normalize(vN), V=normalize(uEye-vW); if(!gl_FrontFacing) N=-N;
  float em=vC.w, gl=vE.x; vec3 a=vC.rgb; int k=int(vD.w+0.5);
  if(k>0) a=pat(k,a,vD.rgb,vE.z,N,em,gl);
  float nl=dot(N,uSun), sh=nl>-0.1?shd():1.0;
  float d=smoothstep(-0.12,0.62,nl)*sh;
  vec3 amb=mix(uGnd,uSky,N.y*0.5+0.5);
  vec3 c=a*(amb+uSunC*d);
  for(int i=0;i<4;i++){ vec4 L=uPL[i]; if(L.w>0.0){ vec3 v=L.xyz-vW; float r=length(v); float t=clamp(1.0-r/L.w,0.0,1.0); c+=a*uPC[i]*(t*t*(0.3+0.7*max(dot(N,v/max(r,0.001)),0.0))); } }
  float fr=1.0-max(dot(N,V),0.0); fr=fr*fr*fr; c+=(uSky*0.75+uSunC*0.12)*fr*vE.y*(0.45+0.55*max(N.y,0.0));
  if(gl>0.0){ vec3 H=normalize(uSun+V); float sp=pow(max(dot(N,H),0.0),42.0); c+=uSunC*sp*gl*sh*0.8; }
  c=mix(c,a*1.25,clamp(em,0.0,1.0)); if(em>1.0) c+=a*(em-1.0);
  float ds=distance(uEye,vW); c=mix(c,uFogC,smoothstep(uFog.x,uFog.y,ds));
  vec3 s=0.72+0.28*(1.0-exp(-(c-0.72)/0.28)); c=mix(c,s,step(0.72,c));
  o=vec4(pow(max(c,0.0),vec3(0.4545)),1.0)*abs(vE.w);
}`;
const SVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=2) in vec4 m0; layout(location=3) in vec4 m1; layout(location=4) in vec4 m2;
uniform mat4 uVP;
void main(){ vec4 p=vec4(aP,1.0); gl_Position=uVP*vec4(dot(m0,p),dot(m1,p),dot(m2,p),1.0); }`;
const SFS = `#version 300 es
precision mediump float;
void main(){}`;
const KVS = `#version 300 es
precision highp float;
out vec2 vU; void main(){ vec2 p=vec2(gl_VertexID==1?3.0:-1.0,gl_VertexID==2?3.0:-1.0); vU=p; gl_Position=vec4(p,0.99999,1.0); }`;
const KFS = `#version 300 es
precision highp float;
in vec2 vU; uniform mat4 uIVP; uniform vec3 uEye,uTop,uMid,uBot,uSun,uSunCol; uniform vec4 uP; uniform float uT; out vec4 o;
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*0.5+vn(p*2.1+7.0)*0.27+vn(p*4.3+3.0)*0.15+vn(p*8.7+1.0)*0.08; }
void main(){
  vec4 a=uIVP*vec4(vU,1.0,1.0); vec3 d=normalize(a.xyz/a.w-uEye); float y=d.y;
  vec3 c=y>0.0?mix(uMid,uTop,pow(clamp(y*1.25,0.0,1.0),0.62)):mix(uMid,uBot,pow(clamp(-y*1.6,0.0,1.0),0.5));
  if(uP.x>0.0){ vec2 q=d.xz/(abs(y)+0.35)*26.0; vec2 g=floor(q),f=fract(q)-0.5; float r=h21(g); vec2 of=(vec2(h21(g+3.1),h21(g+7.7))-0.5)*0.6; float s=smoothstep(0.11,0.0,length(f-of))*step(0.86,r)*(0.55+0.45*sin(uT*2.0+r*90.0)); c+=s*uP.x*smoothstep(0.0,0.25,y); }
  if(uP.z>0.0&&y>0.02){ vec2 q=d.xz/(y+0.22); float w=fbm(vec2(q.x*1.1+uT*0.02,uT*0.035)); float b=smoothstep(0.32,0.0,abs(q.y*0.36+0.55-w)); float r=0.6+0.4*vn(vec2(q.x*9.0,uT*0.5)); c+=(mix(vec3(0.05,0.75,0.45),vec3(0.35,0.2,0.85),clamp(y*1.6,0.0,1.0)))*b*r*uP.z*smoothstep(0.02,0.25,y); }
  if(uP.w>0.0){ float s=max(dot(d,normalize(uSun)),0.0); c+=uSunCol*(smoothstep(uP.w,uP.w+0.0018,s)*0.9+pow(s,60.0)*0.22+pow(s,8.0)*0.10); }
  if(uP.y>0.0&&y>0.0){ vec2 q=d.xz/(y+0.16)*0.75; float f=fbm(q+vec2(uT*0.012,0.0)); float m=smoothstep(0.50,0.72,f)*smoothstep(0.0,0.16,y); c=mix(c,mix(uMid,vec3(1.0),0.75),m*uP.y); }
  o=vec4(pow(max(c,0.0),vec3(0.4545)),1.0);
}`;
const PVS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aQ; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec4 c;
uniform mat4 uVP; uniform vec3 uR,uU; out vec2 vQ; flat out vec4 vB; flat out vec4 vC;
void main(){ float s=sin(c.y),k=cos(c.y); vec2 q=vec2(aQ.x*c.w,aQ.y); q=vec2(q.x*k-q.y*s,q.x*s+q.y*k)*a.w; vQ=aQ; vB=b; vC=c; gl_Position=uVP*vec4(a.xyz+uR*q.x+uU*q.y,1.0); }`;
const PFS = `#version 300 es
precision highp float;
in vec2 vQ; flat in vec4 vB; flat in vec4 vC; out vec4 o;
void main(){
  int k=int(vC.x+0.5); float r=length(vQ), a=0.0; vec3 c=vB.rgb;
  if(k==0){ a=max(0.0,1.0-r); a*=a; }
  else if(k==1){ a=smoothstep(1.0,0.9,r); }
  else if(k==2){ a=smoothstep(1.0,0.93,r)*smoothstep(0.62,0.8,r); }
  else if(k==3){ vec2 q=sqrt(abs(vQ)); a=smoothstep(1.0,0.75,q.x+q.y); }
  else if(k==4){ a=smoothstep(1.0,0.45,r)*0.9; c*=0.82+0.25*vQ.y; }
  else if(k==5){ a=1.0; c*=0.85+0.15*vQ.y; }
  else if(k==6){ a=max(0.0,1.0-abs(vQ.x))*max(0.0,1.0-vQ.y*vQ.y); a*=a; }
  else if(k==7){ vec2 q=vec2(vQ.x/(0.72-0.42*vQ.y),vQ.y); float l=length(q); a=smoothstep(1.0,0.6,l); c=mix(c,vec3(1.0,0.95,0.6),smoothstep(0.7,0.0,length(q+vec2(0.0,0.35)))); }
  else if(k==8){ vec2 q=vQ*1.15; q.y=q.y*0.95+0.12-abs(q.x)*0.62; a=smoothstep(0.78,0.7,length(q)); }
  a*=vB.a; if(a<0.004) discard;
  c=pow(max(c,0.0),vec3(0.4545)); o=vec4(c*a,a*(1.0-vC.z));
}`;
const DVS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aQ; uniform mat4 uVP; uniform vec4 uM0,uM1,uM2; out vec2 vU; out vec3 vW;
void main(){ vec4 p=vec4(aQ*0.5,0.0,1.0); vec3 w=vec3(dot(uM0,p),dot(uM1,p),dot(uM2,p)); vU=vec2(aQ.x*0.5+0.5,0.5-aQ.y*0.5); vW=w; gl_Position=uVP*vec4(w,1.0); }`;
const DFS = `#version 300 es
precision highp float;
in vec2 vU; in vec3 vW; uniform sampler2D uTx; uniform vec4 uCol; uniform vec3 uEye,uFogC; uniform vec2 uFog; out vec4 o;
void main(){ vec4 t=texture(uTx,vU); t.rgb*=uCol.rgb; t*=uCol.a; float f=smoothstep(uFog.x,uFog.y,distance(uEye,vW)); t.rgb=mix(t.rgb,pow(uFogC,vec3(0.4545))*t.a,f); if(t.a<0.01) discard; o=t; }`;

function prog(vs, fs) {
  const mk = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + gl.getShaderInfoLog(h)); return h; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('link: ' + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}
let P = {}, dyn = null, quad = null, sprBuf = null, sprVao = null, decVao = null, shFbo = null, shTex = null, big = new Float32Array(24 * 1024), emptyVao = null;

R.init = canvas => {
  cv = canvas;
  gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return false;
  R.gl = gl;
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => { lost = false; setup(); });
  setup();
  return true;
};
function setup() {
  gen++;
  /* cut: カメラと 自分の間にある物を 丸く すかす(広いマップ用)。discard は 重いので べつの プログラムにして、はじめて使うときに 作る */ P = { main: prog(VS, FS), cutf: () => P.cut || (P.cut = prog(VS, FS.replace('out vec4 o;', 'out vec4 o; uniform vec4 uCut;').replace('/*CUT*/', 'if(uCut.w>0.0&&vE.w>0.0){ vec3 A=uCut.xyz-uEye,w=vW-uEye; float t=dot(w,A)/dot(A,A); if(t<0.84){ float q=uCut.w*max(t,0.0), k=smoothstep(q+0.16,q*0.8,length(w-A*t)); k=max(k,smoothstep(2.4,1.3,length(w))); if(k*0.96>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))) discard; } }'))), sh: prog(SVS, SFS), sky: prog(KVS, KFS), spr: prog(PVS, PFS), dec: prog(DVS, DFS) };
  dyn = gl.createBuffer(); sprBuf = gl.createBuffer(); quad = gl.createBuffer(); emptyVao = gl.createVertexArray();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  sprVao = gl.createVertexArray(); gl.bindVertexArray(sprVao); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, sprBuf); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
  decVao = gl.createVertexArray(); gl.bindVertexArray(decVao); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  mkShadow();
}
function mkShadow() {
  const S = R.shadowSize;
  if (shTex) { gl.deleteTexture(shTex); gl.deleteFramebuffer(shFbo); }
  shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, S, S, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  shFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  R.shadowOK = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
R.setShadowSize = n => { if (R.shadowSize !== n) { R.shadowSize = n; if (gl && !lost) mkShadow(); } };

/* ---------- 行列スタック(3x4) ---------- */
let m = new Float32Array(12); const stack = []; let sp = 0;
const ident = a => { a.fill(0); a[0] = a[5] = a[10] = 1; };
ident(m);
R.reset = () => { sp = 0; ident(m); };
R.save = () => { if (!stack[sp]) stack[sp] = new Float32Array(12); stack[sp++].set(m); };
R.restore = () => { m.set(stack[--sp]); };
R.move = (x, y, z) => { m[3] += m[0] * x + m[1] * y + m[2] * z; m[7] += m[4] * x + m[5] * y + m[6] * z; m[11] += m[8] * x + m[9] * y + m[10] * z; };
R.scl = (x, y, z) => { if (y === undefined) y = z = x; m[0] *= x; m[4] *= x; m[8] *= x; m[1] *= y; m[5] *= y; m[9] *= y; m[2] *= z; m[6] *= z; m[10] *= z; };
const rot2 = (i, j, c, s) => { for (let r = 0; r < 12; r += 4) { const a = m[r + i], b = m[r + j]; m[r + i] = a * c + b * s; m[r + j] = b * c - a * s; } };
R.rx = a => rot2(1, 2, Math.cos(a), Math.sin(a));
R.ry = a => rot2(2, 0, Math.cos(a), Math.sin(a));
R.rz = a => rot2(0, 1, Math.cos(a), Math.sin(a));
R.basis = (xx, xy, xz, yx, yy, yz, zx, zy, zz) => { for (let r = 0; r < 12; r += 4) { const a = m[r], b = m[r + 1], c = m[r + 2]; m[r] = a * xx + b * xy + c * xz; m[r + 1] = a * yx + b * yy + c * yz; m[r + 2] = a * zx + b * zy + c * zz; } };
R.pos = () => [m[3], m[7], m[11]];
R.tp = (x, y, z) => [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]];

/* ---------- 描画リスト ---------- */
class Buck { constructor() { this.n = 0; this.a = new Float32Array(24 * 8); } room() { if ((this.n + 1) * 24 > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; } } }
/* 0=影あり 1=影なし 2=すきとおる物 3=うすくした体(中の顔などが すけないように、先に 奥ゆきだけ かく) */ const newLists = () => [[], [], [], []];
let lists = newLists(), cur = lists, statics = [], decals = [], noSh = 0;
let spr = new Float32Array(12 * 256), sprN = 0; const lights = [];
const OD = {};
R.noShadow = v => { noSh = v ? 1 : 0; };
/* これから描く物を まとめて すきとおらせる(1で もとどおり) */
let ga = 1; R.fade = v => { ga = v; };
/* 家のかべ・天井など、カメラの前でも すかさない物。すきとおり度の 符号を しるしに つかう */
let gs = 1; R.solid = v => { gs = v ? -1 : 1; };
/* mesh名, 位置, 大きさ, 色, {e発光 g光沢 p模様 c2模様色 s模様の細かさ a透明度 r縁の光} */
/* 数の多い動かない絵(すごろくの町)で、小さい物の形を 軽いものに かえる */
const LITE2 = { rcone: 'conel', cone: 'conel', sph: 'sphs', sphl: 'sphs', rcyl: 'cyls', cyll: 'cyls', cyl: 'cyls', cap: 'cyls', rbox: 'box', rboxs: 'box', dome: 'sphs', frus: 'cyls', torust: 'torul' };
/* 広いマップ用。3=近く 4=遠く。角のまるい形も 三角形を へらした物に かえる */
G.chm = b => { const g = { p: [], n: [], i: [] }, id = (s, a) => (s[0] > 0 ? 4 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 1 : 0) + a * 8, S = []; for (let a = 0; a < 3; a++) for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const s = [x, y, z], q = s.map((v, k) => k === a ? v * .5 : v * (.5 - b)), n = s.map((v, k) => k === a ? v : v * .16), l = Math.hypot(...n); g.p.push(...q); g.n.push(...n.map(v => v / l)); S.push([s, a]); } const tri = (A, B, C) => { const P = [A, B, C].map(i => g.p.slice(i * 3, i * 3 + 3)), u = P[1].map((v, k) => v - P[0][k]), w = P[2].map((v, k) => v - P[0][k]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = P[0].map((v, k) => v + P[1][k] + P[2][k]); c[0] * m[0] + c[1] * m[1] + c[2] * m[2] < 0 ? g.i.push(A, C, B) : g.i.push(A, B, C); }, quad = (A, B, C, D) => { tri(A, B, C); tri(A, C, D); };
  for (let a = 0; a < 3; a++) { const u = (a + 1) % 3, v = (a + 2) % 3; for (const e of [-1, 1]) { const s = (p, q) => { const o = [0, 0, 0]; o[a] = e; o[u] = p; o[v] = q; return o; }; quad(id(s(-1, -1), a), id(s(1, -1), a), id(s(1, 1), a), id(s(-1, 1), a)); } /* へり */ for (const p of [-1, 1]) for (const q of [-1, 1]) { const s = e => { const o = [0, 0, 0]; o[a] = e; o[u] = p; o[v] = q; return o; }; quad(id(s(-1), u), id(s(1), u), id(s(1), v), id(s(-1), v)); } } for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(id([x, y, z], 0), id([x, y, z], 1), id([x, y, z], 2)); return g; };
mesh('sphx', G.sphere(6, 4)); mesh('rboxl', G.chm(.1)); mesh('rcyll', G.lathe([[0, 0], [.9, 0], [1, .1], [1, .9], [.9, 1], [0, 1]], 14, 60)); mesh('capl', G.lathe([[0, 0], [.72, .05], [1, .2], [1, .8], [.72, .95], [0, 1]], 9, 80)); mesh('domel', G.lathe([[0, 0], ...arcProf(1, 0, 1, 0, Math.PI / 2, 4)], 12, 50)); mesh('torusl', G.torus(.3, 14, 6)); mesh('torusf', G.torus(.3, 9, 4)); mesh('bodyl', G.lathe([[0, 0], [.86, .06], [1, .32], [.92, .66], [.55, .98], [0, 1.02]], 12, 70)); mesh('eggl', G.lathe((() => { const o = []; for (let i = 0; i <= 7; i++) { const a = -Math.PI / 2 + Math.PI * i / 7, y = Math.sin(a); o.push([Math.max(0, Math.cos(a) * (1 - .16 * y)), y * (y > 0 ? 1.28 : 1.02)]); } return o; })(), 12, 60)); mesh('darumal', G.lathe([[0, 0], [.8, .02], [.98, .34], [1, .6], [.88, 1.2], [.5, 1.74], [0, 1.86]], 14, 70));
const LITE3 = { rcyl: 'rcyll', cap: 'capl', egg: 'eggl', torus: 'torusl', torust: 'torul', body: 'bodyl', daruma: 'darumal', rcone: 'cone', conel: 'cone' }, LITE4 = { rcyl: 'cyls', egg: 'sphs', torus: 'torusf', body: 'cyls', drop: 'conel', puff: 'sphs', daruma: 'sphs', torush: 'torul', frus: 'cyls' };
const wideName = (n, x, y, z) => { const M = Math.max(x, y, z); if (R.lite === 4) { const q = LITE4[n] || LITE2[n] || n; return q === 'sphs' && M < .4 ? 'sphx' : q; } if (M < .13 && (n === 'sphs' || n === 'sphl' || n === 'sph')) return 'sphx'; if (n === 'sph') return M < .3 ? 'sphs' : M < .8 ? 'sphl' : n; if (n === 'rbox' || n === 'rboxs') return M < 5 ? 'rboxl' : n === 'rboxs' ? 'rbox' : n; if (n === 'dome') return M < 1.3 ? 'domel' : n; if (n === 'cyl') return Math.max(x, z) < .75 ? 'cyll' : n; if (n === 'cyls') return 'cyll'; if (n === 'rcyl' && Math.max(x, z) > 1.3) return n; return LITE3[n] || n; };
const liteName = (n, x, y, z) => n === 'sphl' && x < .8 && y < .8 && z < .8 ? 'sphs' : n === 'rbox' && (x < .32 || y < .32 || z < .32) ? 'box' : n === 'cap' && x < .2 ? 'cyll' : n === 'puff' && x < 1 ? 'sphl' : n;
R.at = (name, x, y, z, sx, sy, sz, col, o) => {
  if (R.lite) { name = liteName(name, sx, sy, sz); /* 2=遠くの飾り: もっと軽い形 */ if (R.lite === 2) name = LITE2[name] || name; else if (R.lite > 2) name = wideName(name, sx, sy, sz); }
  o = o || OD; const id = R.lod && name === 'sphl' && sx < .16 && sy < .16 && sz < .16 ? MESH.sphs : MESH[name], c = C(col), al = (o.a === undefined ? 1 : o.a) * ga, L = cur[al < 1 ? (ga < 1 && !(o.a < 1) ? 3 : 2) : (noSh || o.ns ? 1 : 0)];
  let b = L[id]; if (!b) b = L[id] = new Buck(); b.room();
  const a = b.a; let k = b.n++ * 24;
  if (sx === 0) sx = 1e-4; if (sy === 0) sy = 1e-4; if (sz === 0) sz = 1e-4;
  a[k] = m[0] * sx; a[k + 1] = m[1] * sy; a[k + 2] = m[2] * sz; a[k + 3] = m[0] * x + m[1] * y + m[2] * z + m[3];
  a[k + 4] = m[4] * sx; a[k + 5] = m[5] * sy; a[k + 6] = m[6] * sz; a[k + 7] = m[4] * x + m[5] * y + m[6] * z + m[7];
  a[k + 8] = m[8] * sx; a[k + 9] = m[9] * sy; a[k + 10] = m[10] * sz; a[k + 11] = m[8] * x + m[9] * y + m[10] * z + m[11];
  a[k + 12] = c[0]; a[k + 13] = c[1]; a[k + 14] = c[2]; a[k + 15] = o.e || 0;
  if (o.c2) { const d = C(o.c2); a[k + 16] = d[0]; a[k + 17] = d[1]; a[k + 18] = d[2]; } else { a[k + 16] = a[k + 17] = a[k + 18] = 0; }
  a[k + 19] = o.p || 0; a[k + 20] = o.g || 0; a[k + 21] = o.r === undefined ? 1 : o.r; a[k + 22] = o.s || 1; a[k + 23] = al * gs;
};
/* 2点を結ぶ棒 */
R.limb = (x0, y0, z0, x1, y1, z1, r, col, o, name) => {
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dx, dy, dz) || 1e-4, ux = dx / l, uy = dy / l, uz = dz / l;
  let ax, ay, az; if (Math.abs(uy) < .95) { ax = uz; ay = 0; az = -ux; } else { ax = 0; ay = -uz; az = uy; }
  const k = Math.hypot(ax, ay, az) || 1; ax /= k; ay /= k; az /= k;
  const bx = ay * uz - az * uy, by = az * ux - ax * uz, bz = ax * uy - ay * ux;
  R.save(); R.move(x0, y0, z0); R.basis(ax, ay, az, ux, uy, uz, bx, by, bz); R.at(name || 'cap', 0, 0, 0, r, l, r, col, o); R.restore();
};
R.sprite = (x, y, z, size, col, alpha, shape, rot, add, asp) => {
  if ((sprN + 1) * 12 > spr.length) { const b = new Float32Array(spr.length * 2); b.set(spr); spr = b; }
  const c = C(col), k = sprN++ * 12; spr[k] = x; spr[k + 1] = y; spr[k + 2] = z; spr[k + 3] = size; spr[k + 4] = c[0]; spr[k + 5] = c[1]; spr[k + 6] = c[2]; spr[k + 7] = alpha === undefined ? 1 : alpha; spr[k + 8] = shape || 0; spr[k + 9] = rot || 0; spr[k + 10] = add ? 1 : 0; spr[k + 11] = asp || 1;
};
R.glow = (x, y, z, size, col, alpha) => R.sprite(x, y, z, size, col, alpha === undefined ? .6 : alpha, 0, 0, 1);
R.glowL = (x, y, z, size, col, alpha) => { const p = R.tp(x, y, z); R.glow(p[0], p[1], p[2], size, col, alpha); };
R.light = (x, y, z, rad, col, k) => { if (lights.length < 4) { const c = C(col); lights.push([x, y, z, rad, c[0] * k, c[1] * k, c[2] * k]); } };
/* 動かない背景を1回だけ組み立てる */
R.makeStatic = fn => { const keep = cur, ks = m.slice(), kp = sp, nsv = noSh, ns = newLists(); cur = ns; noSh = 0; ident(m); fn(); cur = keep; m.set(ks); sp = kp; noSh = nsv; const parts = []; ns.forEach((L, pass) => L.forEach((b, id) => { if (b && b.n) parts.push({ pass, id, n: b.n, a: b.a.slice(0, b.n * 24), vbo: null, vao: null, gen: -1 }); })); return { parts }; };
R.freeStatic = s => { if (s && gl) s.parts.forEach(p => { if (p.gen === gen) { gl.deleteBuffer(p.vbo); gl.deleteVertexArray(p.vao); } p.gen = -1; }); };
/* ns=1: 影をおとす範囲の外なので、影の計算からは はぶく */
/* far=1: 遠いので 小さい物(部品の後ろのほうに ならべてある nl 個めから)を はぶく */
R.drawStatic = (s, ns, far, cut) => { if (s) { s.ns = ns; s.far = far; s.cut = cut; statics.push(s); } };

/* ---------- 文字や絵のテクスチャ ---------- */
const texs = new Map();
const FONT = R.FONT = '"Potta One","Hiragino Maru Gothic ProN","Noto Sans CJK JP","Noto Sans JP",sans-serif';
R.tex = (key, w, h, draw) => { let t = texs.get(key); if (!t) { t = { w, h, draw, gen: -1, tex: null }; texs.set(key, t); } return t; };
/* 中身が どんどん変わる絵(ホワイトボード)。t.g に描いて t.dirty=1 にすると、つぎに使うときに 送りなおす */
R.dyn = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return { w, h, cv: c, g: c.getContext('2d'), gen: -1, tex: null, dirty: 1 }; };
R.freeDyn = t => { if (t && t.gen === gen) gl.deleteTexture(t.tex); if (t) t.gen = -1; };
/* ななめから見た札や牌の絵が ぼやけないようにする(異方性フィルタ。使えない端末では ふつうの絵) */
let ani = null, aniG = -9;
function mips() { mipsBase(); if (aniG !== gen) { aniG = gen; const e = gl.getExtension('EXT_texture_filter_anisotropic'); ani = e ? [e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1)] : null; } if (ani) gl.texParameterf(gl.TEXTURE_2D, ani[0], ani[1]); }
function mipsBase() { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
function bindTex(t) {
  t.u = R.t;
  if (t.cv) {
    if (t.gen !== gen) { t.tex = gl.createTexture(); t.gen = gen; t.dirty = 1; } gl.bindTexture(gl.TEXTURE_2D, t.tex);
    if (t.dirty) { t.dirty = 0; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t.cv); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); mips(); } return;
  }
  if (t.gen !== gen) {
    const c = document.createElement('canvas'); c.width = t.w; c.height = t.h; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; t.draw(g, t.w, t.h);
    t.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    mips(); t.gen = gen;
  } else gl.bindTexture(gl.TEXTURE_2D, t.tex);
}
/* 札や文字の絵が ふえすぎたら、しばらく使っていないものを すてる(また使うときに 描きなおす) */
let swept = 0;
const sweepTex = () => { if (R.t >= swept && R.t - swept < 8) return; swept = R.t; let n = 0; texs.forEach(t => { if (t.gen === gen) n++; }); if (n > 72) texs.forEach(t => { if (n > 48 && t.gen === gen && R.t - t.u > 30) { gl.deleteTexture(t.tex); t.tex = null; t.gen = -1; n--; } }); };
R.refreshText = () => { texs.forEach(t => { if (t.gen === gen) { gl.deleteTexture(t.tex); t.gen = -1; } }); };
/* 今の行列の XY 平面(手前向き)に貼る。地面には rx(-90°) してから */
R.decal = (t, w, h, alpha, tint) => { decals.push({ t, m: m.slice(), w, h, a: alpha === undefined ? 1 : alpha, c: tint || null }); };
R.label = (txt, o) => { o = o || {}; const fs = o.fs || 96, key = 'L|' + txt + '|' + (o.c || '') + '|' + (o.o || '') + '|' + (o.bg || '') + '|' + fs + '|' + (o.w || ''); return R.tex(key, o.w || 512, o.h || 128, (g, w, h) => { if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); } g.font = '900 ' + fs + 'px ' + FONT; const mw = g.measureText(txt).width; g.save(); g.translate(w / 2, h / 2); if (mw > w * .92) g.scale(w * .92 / mw, 1); if (o.o) { g.strokeStyle = o.o; g.lineWidth = fs * .2; g.strokeText(txt, 0, 0); } g.fillStyle = o.c || '#fff'; g.fillText(txt, 0, 0); g.restore(); }); };

/* ---------- カメラ ---------- */
const mul4 = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const inv4 = a => { const o = new Float32Array(16), b = []; const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = a; b[0] = a00 * a11 - a01 * a10; b[1] = a00 * a12 - a02 * a10; b[2] = a00 * a13 - a03 * a10; b[3] = a01 * a12 - a02 * a11; b[4] = a01 * a13 - a03 * a11; b[5] = a02 * a13 - a03 * a12; b[6] = a20 * a31 - a21 * a30; b[7] = a20 * a32 - a22 * a30; b[8] = a20 * a33 - a23 * a30; b[9] = a21 * a32 - a22 * a31; b[10] = a21 * a33 - a23 * a31; b[11] = a22 * a33 - a23 * a32; let d = b[0] * b[11] - b[1] * b[10] + b[2] * b[9] + b[3] * b[8] - b[4] * b[7] + b[5] * b[6]; d = 1 / d; o[0] = (a11 * b[11] - a12 * b[10] + a13 * b[9]) * d; o[1] = (a02 * b[10] - a01 * b[11] - a03 * b[9]) * d; o[2] = (a31 * b[5] - a32 * b[4] + a33 * b[3]) * d; o[3] = (a22 * b[4] - a21 * b[5] - a23 * b[3]) * d; o[4] = (a12 * b[8] - a10 * b[11] - a13 * b[7]) * d; o[5] = (a00 * b[11] - a02 * b[8] + a03 * b[7]) * d; o[6] = (a32 * b[2] - a30 * b[5] - a33 * b[1]) * d; o[7] = (a20 * b[5] - a22 * b[2] + a23 * b[1]) * d; o[8] = (a10 * b[10] - a11 * b[8] + a13 * b[6]) * d; o[9] = (a01 * b[8] - a00 * b[10] - a03 * b[6]) * d; o[10] = (a30 * b[4] - a31 * b[2] + a33 * b[0]) * d; o[11] = (a21 * b[2] - a20 * b[4] - a23 * b[0]) * d; o[12] = (a11 * b[7] - a10 * b[9] - a12 * b[6]) * d; o[13] = (a00 * b[9] - a01 * b[7] + a02 * b[6]) * d; o[14] = (a31 * b[1] - a30 * b[3] - a32 * b[0]) * d; o[15] = (a20 * b[3] - a21 * b[1] + a22 * b[0]) * d; return o; };
const look = (e, t, up) => { let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2]; let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l; let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx; l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l; const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx; return { v: new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]), r: [xx, xy, xz], u: [yx, yy, yz], f: [-zx, -zy, -zz] }; };
let VP = null, IVP = null, cam = null, shake = 0, basis = null;
R.shake = v => { shake = Math.max(shake, v); };
R.shift = [0, 0];
/* c: {eye,at,fov(度),near,far,up} */
R.camera = c => {
  cam = c; const asp = R.w / R.h, f = 1 / Math.tan((c.fov || 40) * Math.PI / 360), n = c.near || .3, fr = c.far || 160;
  let e = c.eye, a = c.at;
  if (shake > .002) { const s = shake, q = R.t * 47, ox = Math.sin(q * 1.3) * s, oy = Math.sin(q * 1.7 + 2) * s; e = [e[0] + ox, e[1] + oy, e[2]]; a = [a[0] + ox * .7, a[1] + oy * .7, a[2]]; }
  basis = look(e, a, c.up || [0, 1, 0]); cam.e = e;
  const sx = R.shift[0], sy = R.shift[1];
  const pr = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, -sx, -sy, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0]);
  VP = mul4(pr, basis.v); IVP = inv4(VP);
};
R.camBasis = () => basis;
R.project = (x, y, z) => { const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15], X = VP[0] * x + VP[4] * y + VP[8] * z + VP[12], Y = VP[1] * x + VP[5] * y + VP[9] * z + VP[13]; return { x: (X / w * .5 + .5) * R.w, y: (.5 - Y / w * .5) * R.h, w, ok: w > .1 }; };
R.ray = (px, py) => { const X = px / R.w * 2 - 1, Y = 1 - py / R.h * 2, un = z => { const w = IVP[3] * X + IVP[7] * Y + IVP[11] * z + IVP[15]; return [(IVP[0] * X + IVP[4] * Y + IVP[8] * z + IVP[12]) / w, (IVP[1] * X + IVP[5] * Y + IVP[9] * z + IVP[13]) / w, (IVP[2] * X + IVP[6] * Y + IVP[10] * z + IVP[14]) / w]; }; const a = un(-1), b = un(1), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); return { o: a, d: d.map(v => v / l) }; };
R.ground = (px, py, y = 0) => { const r = R.ray(px, py); if (Math.abs(r.d[1]) < 1e-5) return null; const t = (y - r.o[1]) / r.d[1]; return t > 0 ? [r.o[0] + r.d[0] * t, r.o[2] + r.d[2] * t] : null; };
/* pts が全部おさまるカメラ位置を計算する */
R.fit = o => {
  const fov = o.fov || 34, p = (o.pitch || 55) * Math.PI / 180, yw = (o.yaw || 0) * Math.PI / 180, dir = [Math.sin(yw) * Math.cos(p), Math.sin(p), Math.cos(yw) * Math.cos(p)];
  const T = Math.tan(fov * Math.PI / 360), asp = R.w / R.h, x0 = -1 + (o.ml || .03) * 2, x1 = 1 - (o.mr || .03) * 2, y0 = -1 + (o.mb || .03) * 2, y1 = 1 - (o.mt || .1) * 2;
  let at = (o.c || [0, 0, 0]).slice(), d = o.d0 || 20; /* 広いものを写すときは d0(はじめの距離)を渡す。近すぎると 後ろの点で 計算がくるう */
  for (let it = 0; it < 26; it++) {
    const e = [at[0] + dir[0] * d, at[1] + dir[1] * d, at[2] + dir[2] * d], b = look(e, at, [0, 1, 0]); let ax = 9, bx = -9, ay = 9, by = -9;
    for (const q of o.pts) { const v = [q[0] - e[0], q[1] - e[1], q[2] - e[2]], z = Math.max(.5, v[0] * b.f[0] + v[1] * b.f[1] + v[2] * b.f[2]), X = (v[0] * b.r[0] + v[1] * b.r[1] + v[2] * b.r[2]) / (z * T * asp), Y = (v[0] * b.u[0] + v[1] * b.u[1] + v[2] * b.u[2]) / (z * T); if (X < ax) ax = X; if (X > bx) bx = X; if (Y < ay) ay = Y; if (Y > by) by = Y; }
    const s = Math.max((bx - ax) / (x1 - x0), (by - ay) / (y1 - y0)), mx = ((ax + bx) - (x0 + x1)) / 2 * d * T * asp, my = ((ay + by) - (y0 + y1)) / 2 * d * T;
    for (let k = 0; k < 3; k++) at[k] += (b.r[k] * mx + b.u[k] * my) * .9;
    d *= Math.pow(s, .85); d = U.clamp(d, 3, o.d0 ? 260 : 140);
  }
  return { eye: [at[0] + dir[0] * d, at[1] + dir[1] * d, at[2] + dir[2] * d], at, fov, far: Math.max(120, d * 3.2), near: Math.max(.3, d * .03) };
};

/* ---------- 1フレーム ---------- */
R.env = null;
const ENV0 = { sun: [.45, .8, .4], sunC: '#fff2d8', sunK: 1.0, sky: '#9fb8e8', skyK: .55, gnd: '#8a7a70', gndK: .35, fog: [60, 160], fogC: '#bcd6f5', top: '#4b8fe0', mid: '#cfe8ff', bot: '#8fb7d8', stars: 0, clouds: 0, aurora: 0, disc: 0, sh: [0, 0, 0, 14] };
R.setEnv = e => { R.env = Object.assign({}, ENV0, e || {}); };
R.setEnv();
R.begin = dt => { R.t += dt; R.cut = null; ga = 1; sweepTex(); R.reset(); for (const L of lists) for (const b of L) if (b) b.n = 0; cur = lists; noSh = 0; sprN = 0; statics.length = 0; decals.length = 0; lights.length = 0; shake = shake > .002 ? shake * Math.exp(-dt * 7) : 0; };
const ptr = off => { for (let i = 0; i < 6; i++) gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 96, off + i * 16); };
function meshVao(me, vbo) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  if (me.gen !== gen) { me.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, me.vb); gl.bufferData(gl.ARRAY_BUFFER, me.g.v, gl.STATIC_DRAW); me.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, me.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, me.g.i, gl.STATIC_DRAW); me.gen = gen; me.vao = null; }
  gl.bindBuffer(gl.ARRAY_BUFFER, me.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, me.ib); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribDivisor(2 + i, 1); } ptr(0); return vao;
}
const TR0 = new Float32Array(20); /* 島の地面の色(p:22)。R.tr に 5色ぶん 入れる */ R.tr = null;
const drawn = { inst: 0, tri: 0, calls: 0 }; R.stats = drawn;
R.end = () => {
  if (!gl || lost || gl.isContextLost()) return;
  drawn.inst = drawn.tri = drawn.calls = 0;
  /* 動くものを1本のバッファにまとめて送る */
  let tot = 0; for (const L of lists) for (const b of L) if (b) tot += b.n * 24;
  if (big.length < tot) big = new Float32Array(Math.ceil(tot * 1.4));
  let off = 0; const batch = [[], [], [], []];
  lists.forEach((L, ps) => L.forEach((b, id) => { if (b && b.n) { big.set(b.a.subarray(0, b.n * 24), off); batch[ps].push({ id, n: b.n, off: off * 4 }); off += b.n * 24; } }));
  gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, dyn); if (tot) gl.bufferData(gl.ARRAY_BUFFER, big.subarray(0, tot), gl.DYNAMIC_DRAW);
  const sb = [[], [], [], []], ss = [], sc = [], cut = R.cut; statics.forEach(s => s.parts.forEach(p => { p.m = s.far && p.nl !== undefined ? p.nl : p.n; if (!p.m) return; if (cut && s.cut && p.pass < 2) sc.push(p); else sb[p.pass].push(p); if (!p.pass && !s.ns) ss.push(p); }));
  const run = (ps, L) => {
    for (const p of L || sb[ps]) { const me = meshes[p.id]; if (p.gen !== gen) { p.vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, p.vbo); gl.bufferData(gl.ARRAY_BUFFER, p.a, gl.STATIC_DRAW); p.vao = meshVao(me, p.vbo); p.gen = gen; } gl.bindVertexArray(p.vao); gl.drawElementsInstanced(gl.TRIANGLES, me.g.count, gl.UNSIGNED_SHORT, 0, p.m); drawn.inst += p.m; drawn.tri += p.m * me.g.count / 3; drawn.calls++; }
    if (batch[ps]) for (const b of batch[ps]) { const me = meshes[b.id]; if (me.gen !== gen || !me.vao) me.vao = meshVao(me, dyn); gl.bindVertexArray(me.vao); gl.bindBuffer(gl.ARRAY_BUFFER, dyn); ptr(b.off); gl.drawElementsInstanced(gl.TRIANGLES, me.g.count, gl.UNSIGNED_SHORT, 0, b.n); drawn.inst += b.n; drawn.tri += b.n * me.g.count / 3; drawn.calls++; }
  };
  const E = R.env, sl = Math.hypot(...E.sun), sun = E.sun.map(v => v / sl);
  /* 影 */
  let SM = null; const shOn = R.shadowOK && E.sh;
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
  if (shOn) {
    const [cx, cy, cz, r] = E.sh, D = r * 2.2 + 10, up = Math.abs(sun[1]) > .98 ? [0, 0, 1] : [0, 1, 0], b = look([cx + sun[0] * D, cy + sun[1] * D, cz + sun[2] * D], [cx, cy, cz], up);
    const nr = .5, fr = D * 2, or = new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, 2 / (nr - fr), 0, 0, 0, (fr + nr) / (nr - fr), 1]); SM = mul4(or, b.v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo); gl.viewport(0, 0, R.shadowSize, R.shadowSize); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(P.sh.p); gl.uniformMatrix4fv(P.sh.u.uVP, false, SM);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); run(0, ss); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const setU = P1 => { const u = P1.u; gl.useProgram(P1.p); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uEye, cam.e); gl.uniform3fv(u.uSun, sun); gl.uniform3fv(u.uSunC, R.mul(E.sunC, E.sunK)); gl.uniform3fv(u.uSky, R.mul(E.sky, E.skyK)); gl.uniform3fv(u.uGnd, R.mul(E.gnd, E.gndK)); gl.uniform3fv(u.uFogC, C(E.fogC)); gl.uniform2fv(u.uFog, E.fog); gl.uniform1f(u.uT, R.t % 1000); gl.uniform1f(u.uShOn, shOn ? 1 : 0); gl.uniform1f(u.uPx, 1 / R.shadowSize); if (SM) gl.uniformMatrix4fv(u.uSMat, false, SM);
  const la = new Float32Array(16), lc = new Float32Array(12); lights.forEach((l, i) => { la.set(l.slice(0, 4), i * 4); lc.set(l.slice(4, 7), i * 3); }); gl.uniform4fv(u.uPL, la); gl.uniform3fv(u.uPC, lc); if (u.uTr) gl.uniform4fv(u.uTr, R.tr || TR0);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.uniform1i(u.uSM, 0); };
  if (sc.length) { const q = P.cutf(); setU(q); gl.uniform4fv(q.u.uCut, cut); run(9, sc); } setU(P.main); run(0); run(1);
  /* 空 */
  const k = P.sky.u; gl.useProgram(P.sky.p); gl.bindVertexArray(emptyVao); gl.disable(gl.CULL_FACE); gl.uniformMatrix4fv(k.uIVP, false, IVP); gl.uniform3fv(k.uEye, cam.e); gl.uniform3fv(k.uTop, C(E.top)); gl.uniform3fv(k.uMid, C(E.mid)); gl.uniform3fv(k.uBot, C(E.bot)); gl.uniform4f(k.uP, E.stars, E.clouds, E.aurora, E.disc); gl.uniform1f(k.uT, R.t % 1000); gl.uniform3fv(k.uSun, sun); gl.uniform3fv(k.uSunCol, C(E.sunC)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  /* 半透明 */
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  if (decals.length) { const d = P.dec.u; gl.useProgram(P.dec.p); gl.bindVertexArray(decVao); gl.uniformMatrix4fv(d.uVP, false, VP); gl.uniform1i(d.uTx, 0); gl.uniform3fv(d.uEye, cam.e); gl.uniform3fv(d.uFogC, C(E.fogC)); gl.uniform2fv(d.uFog, E.fog); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4); for (const q of decals) { bindTex(q.t); const a = q.m; gl.uniform4f(d.uM0, a[0] * q.w, a[1] * q.h, a[2], a[3]); gl.uniform4f(d.uM1, a[4] * q.w, a[5] * q.h, a[6], a[7]); gl.uniform4f(d.uM2, a[8] * q.w, a[9] * q.h, a[10], a[11]); const c = q.c || [1, 1, 1]; gl.uniform4f(d.uCol, c[0], c[1], c[2], q.a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); drawn.calls++; } gl.disable(gl.POLYGON_OFFSET_FILL); }
  if (batch[2].length || sb[2].length || batch[3].length) { gl.useProgram(P.main.p); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.enable(gl.CULL_FACE); run(2); if (batch[3].length) { gl.colorMask(false, false, false, false); gl.depthMask(true); run(3); gl.colorMask(true, true, true, true); gl.depthMask(false); run(3); } gl.disable(gl.CULL_FACE); }
  if (sprN) { const s = P.spr.u; gl.useProgram(P.spr.p); gl.bindVertexArray(sprVao); gl.bindBuffer(gl.ARRAY_BUFFER, sprBuf); gl.bufferData(gl.ARRAY_BUFFER, spr.subarray(0, sprN * 12), gl.DYNAMIC_DRAW); gl.uniformMatrix4fv(s.uVP, false, VP); gl.uniform3fv(s.uR, basis.r); gl.uniform3fv(s.uU, basis.u); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, sprN); drawn.calls++; }
  gl.depthMask(true); gl.bindVertexArray(null);
};
R.resize = () => {
  const L = TW.Layout; R.w = Math.max(1, L.w); R.h = Math.max(1, L.h);
  const q = R.scale * (L.demo ? R.dk || 1 : 1), w = Math.round(R.w * q), h = Math.round(R.h * q);
  if (cv && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
};
/* 重い端末では解像度を自動で下げる */
let ft = 16, slow = 0, fast = 0;
R.autoQuality = ms => {
  if (R.quality !== 'auto') return; ft += (Math.min(ms, 80) - ft) * .05;
  if (ft > 23) { slow++; fast = 0; } else if (ft < 17.5) { fast++; slow = 0; } else { slow = 0; }
  if (slow > 50 && R.scale > .75) { R.scale = Math.max(.75, R.scale * .82); slow = 0; ft = 17; R.resize(); if (R.scale < 1) R.setShadowSize(512); }
  if (fast > 900 && R.scale < R.maxScale) { R.scale = Math.min(R.maxScale, R.scale * 1.12); fast = 0; R.resize(); }
};
})();
