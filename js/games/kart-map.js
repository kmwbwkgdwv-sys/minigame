/* kart-map.js — ぶっとびカートのコース。
 *  通る点 [x, z, 高さ, 道の半分のはば] を なめらかに つないで、道・カベ・しかけ・景色を作る。
 *  コースの中の場所は s(スタートからの長さ m) と u(道のまん中からの ずれ。右が +) で あらわす。
 *  コースの設定の中の 0〜1 の数字は「1周の どのあたりか」 */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, Kit: K } = TW, at = R.at, PI = Math.PI, N0 = { r: 0 }, KT = TW.KT = { DS: 1.25 };
const DS = KT.DS, mod = (a, n) => ((a % n) + n) % n;

/* p=通る点 th=景色 rd=道の色 cb=縁石の色 g=道の外の土の はば box=アイテムの列 bst=ダッシュ板[場所,横] ramp=ジャンプ台[場所,長さ,高さ] gap=道がない所 br=橋(下が空いている) nw=カベがない所 hz=しかけ ds=遠くの飾り */
KT.MAPS = [
  { n: 'はらっぱサーキット', lv: 1, th: 'meadow', g: 4, rd: ['#8f93a6', '#80849a', 8, 1.2], cb: ['#e5352d', '#ffffff'], w: 6.4,
    p: [[0, 40], [0, 0], [0, -46], [12, -82], [46, -98], [82, -84], [94, -50], [78, -22], [52, -6, 1.5], [46, 22, 2.5], [68, 46, 1.5], [74, 80], [48, 102], [12, 88]],
    box: [.12, .42, .72], bst: [[.03, 0], [.5, -2.5], [.8, 2]], ramp: [[.56, 5, 1.1]], hz: [['cow', .3, 4, .7], ['cow', .66, 4.4, .6]] },
  { n: 'おかしの国ハイウェイ', lv: 1, th: 'candy', g: 4, rd: ['#a8683f', '#955a35', 8, 1.6], cb: ['#ff7fb0', '#ffffff'], w: 6.2,
    p: [[0, 30], [0, -10], [-4, -48], [-30, -72], [-64, -66], [-78, -36], [-62, -8, 1], [-34, 6, 3], [-32, 34, 4], [-58, 52, 3], [-92, 50, 1], [-112, 74], [-98, 104], [-62, 110], [-24, 100], [4, 74]],
    box: [.09, .38, .7], bst: [[.24, 0], [.53, 0], [.86, 2.4], [.86, -2.4]], ramp: [[.555, 5, 1.2]], gap: [[.566, .578]], hz: [['jelly', .15, 3], ['jelly', .33, -3], ['roll', .78, 4, .8]] },
  { n: '雪山スラローム', lv: 2, th: 'snow', g: 3.6, rd: ['#93a7c2', '#8297b4', 8, 1.2], cb: ['#2f6bff', '#ffffff'], w: 5.9, ice: [[.17, .25], [.6, .72]],
    p: [[0, 44], [0, 6, 1], [2, -34, 4], [22, -62, 7], [54, -66, 10], [74, -42, 12.5], [62, -14, 13.5], [70, 14, 12], [98, 24, 10.5], [122, 4, 9], [150, 6, 7], [158, 38, 5], [136, 60, 3.6], [104, 58, 2.4], [80, 78, 1.4], [46, 92, .6], [12, 78]],
    box: [.1, .36, .58, .82], bst: [[.05, 0], [.44, 0], [.9, -2.2]], ramp: [[.47, 5, 1.2]], hz: [['snow', .3, 4.4, .75], ['snow', .54, 4.2, .85], ['snow', .77, 4.2, .7]] },
  { n: '海ぞいビーチロード', lv: 1, th: 'beach', g: 3.8, rd: ['#e0c48c', '#d2b47a', 8, 1.2], cb: ['#ff7a4a', '#ffffff'], w: 6.1, sea: 1,
    p: [[0, 50], [-2, 8], [-14, -32], [-46, -52], [-82, -42], [-104, -12], [-140, -8, 1.2], [-168, 16, 2.4], [-162, 48, 2.4], [-130, 62, 2.2], [-98, 52, 1], [-72, 70], [-68, 104], [-38, 120], [-8, 96]],
    box: [.13, .4, .74], bst: [[.27, 0], [.56, 2.2], [.56, -2.2]], ramp: [[.325, 5, 1]], br: [[.34, .6]], hz: [['crab', .2, 4, .9], ['crab', .68, 3.8, 1], ['pudl', .1, 2.6], ['pudl', .84, -2.4]] },
  { n: '大火山ロード', lv: 3, th: 'lava', g: 2.8, rd: ['#6d5f6c', '#5b4e5b', 6, .5], cb: ['#ff8a2e', '#3a2a36'], w: 5.6,
    p: [[0, 40], [0, 2], [-8, -38, 2], [-38, -56, 5], [-68, -40, 8], [-72, -8, 9.5], [-96, 12, 10], [-128, 2, 9.5], [-152, -20, 8], [-178, -6, 6], [-180, 26, 5], [-156, 46, 4], [-122, 44, 3], [-94, 60, 2], [-86, 90, 1], [-54, 104], [-18, 88]],
    box: [.1, .27, .64, .83], bst: [[.045, 0], [.3, 0], [.545, 0], [.93, 2]], ramp: [[.325, 5, 1.3], [.57, 5, 1.4]], gap: [[.336, .352], [.581, .6]], hz: [['fire', .17, 0, 2.6], ['fire', .45, 1.5, 2.8], ['fire', .47, -1.8, 2.8], ['fire', .76, 0, 2.6]] },
  { n: '夜のお祭り通り', lv: 2, th: 'matsuri', g: 1.6, rd: ['#9a8aa6', '#87789a', 6, .7], cb: ['#e5352d', '#ffc21a'], w: 6,
    p: [[0, 44], [0, 6], [0, -34], [-10, -56], [-34, -62], [-62, -60], [-76, -46], [-78, -18], [-90, -4], [-114, -4], [-128, 10], [-128, 38], [-116, 52], [-90, 54], [-78, 68], [-76, 92], [-62, 106], [-32, 108], [-8, 98], [0, 76]],
    box: [.1, .33, .58, .84], bst: [[.05, 0], [.44, 0], [.9, 0]], ramp: [[.21, 4.5, 1]], hz: [['drum', .16, 2.6], ['drum', .28, -2.4], ['drum', .49, 0], ['drum', .7, 2.4], ['drum', .74, -2.4]] },
  { n: '空のゆうえんち', lv: 3, th: 'sky', g: .5, rd: ['#e9c88e', '#dcb676', 6, .55], cb: ['#ff7ab0', '#ffffff'], w: 5.8, fl: 1,
    p: [[0, 46], [0, 6], [6, -34, 2], [34, -58, 5], [68, -52, 8], [86, -22, 9], [78, 12, 7.5], [92, 40, 6], [124, 44, 5], [150, 22, 4.5], [182, 24, 4], [192, 56, 3], [168, 80, 2.2], [130, 82, 1.6], [96, 96, 1], [60, 112, .4], [22, 98]],
    box: [.1, .37, .62, .86], bst: [[.045, 0], [.22, 0], [.52, 0], [.77, 0]], ramp: [[.245, 5, 1.3], [.545, 5, 1.4], [.795, 5, 1.3]], gap: [[.256, .275], [.556, .58], [.806, .826]], nw: [[.4, .5], [.62, .72]], hz: [['bal', .33, 3.4, .8], ['bal', .67, 3, .9]] },
  { n: '宇宙ハイウェイ', lv: 2, th: 'space', g: .5, rd: ['#4a5290', '#3e4680', 12, .3], cb: ['#4be0ff', '#d58bff'], w: 6.4, fl: 1, lg: .62,
    p: [[0, 50], [0, 8], [0, -36], [20, -66], [56, -70], [78, -44], [66, -10, 1], [32, 10, 4.5], [-8, 22, 8], [-46, 36, 8.5], [-74, 62, 7], [-104, 58, 5.5], [-114, 26, 4.5], [-94, -2, 3.5], [-66, -14, 2.4], [-60, -46, 1.2], [-88, -70, .6], [-124, -60, .4], [-150, -26, .4], [-156, 20, .4], [-142, 72, .4], [-104, 102, .3], [-54, 104, .2], [-14, 88]],
    box: [.08, .3, .55, .8], bst: [[.04, 0], [.24, 0], [.42, 0], [.7, 2.4], [.7, -2.4], [.9, 0]], ramp: [[.44, 5, 1.2], [.73, 5, 1.2]], gap: [[.451, .465], [.741, .756]], nw: [[.52, .6]], hz: [['bal', .18, 3.6, .8], ['bal', .64, 3.4, .9]] }
];

/* ---------- なめらかな線 ---------- */
class Track {
  constructor(m, mir) {
    this.m = m; const P = m.p.map(q => [mir ? -q[0] : q[0], q[1], q[2] || 0, q[3] || m.w]), n = P.length, D = []; this.mir = mir ? -1 : 1;
    /* 点と点の あいだを 曲線でつなぐ(間が ちがっても ふくらまない形) */
    for (let i = 0; i < n; i++) { const a = P[mod(i - 1, n)], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n], q = (u, v) => Math.pow(Math.max(.01, Math.hypot(u[0] - v[0], u[1] - v[1])), .5), t0 = 0, t1 = t0 + q(a, b), t2 = t1 + q(b, c), t3 = t2 + q(c, d); for (let k = 0; k < 24; k++) { const t = t1 + (t2 - t1) * k / 24, L = (x, y, p0, p1) => { const f = (t - x) / (y - x); return p0.map((v, j) => v + (p1[j] - v) * f); }, A1 = L(t0, t1, a, b), A2 = L(t1, t2, b, c), A3 = L(t2, t3, c, d), B1 = L(t0, t2, A1, A2), B2 = L(t1, t3, A2, A3); D.push(L(t1, t2, B1, B2)); } }
    let len = 0; const S = [0]; for (let i = 0; i < D.length; i++) { const a = D[i], b = D[(i + 1) % D.length]; len += Math.hypot(b[0] - a[0], b[1] - a[1]); S.push(len); }
    const N = this.n = Math.round(len / DS); this.L = len; this.ds = len / N; const F = k => new Float32Array(N); this.x = F(); this.z = F(); this.y = F(); this.w = F(); this.fx = F(); this.fz = F(); this.k = F(); this.gr = F(); let j = 0;
    for (let i = 0; i < N; i++) { const s = i * this.ds; while (S[j + 1] < s) j++; const f = (s - S[j]) / (S[j + 1] - S[j] || 1), a = D[j], b = D[(j + 1) % D.length]; this.x[i] = U.lerp(a[0], b[0], f); this.z[i] = U.lerp(a[1], b[1], f); this.y[i] = U.lerp(a[2], b[2], f); this.w[i] = U.lerp(a[3], b[3], f); }
    for (let q = 0; q < 3; q++) { const y = this.y.slice(); for (let i = 0; i < N; i++) this.y[i] = (y[mod(i - 2, N)] + y[mod(i - 1, N)] + y[i] + y[(i + 1) % N] + y[(i + 2) % N]) / 5; }
    for (let i = 0; i < N; i++) { const a = mod(i - 1, N), b = (i + 1) % N, X = this.x[b] - this.x[a], Z = this.z[b] - this.z[a], l = Math.hypot(X, Z); this.fx[i] = X / l; this.fz[i] = Z / l; this.gr[i] = (this.y[b] - this.y[a]) / l; }
    /* 曲がりぐあい(右が +) */ const k0 = F(); for (let i = 0; i < N; i++) { const a = mod(i - 2, N), b = (i + 2) % N, c = this.fx[a] * this.fz[b] - this.fz[a] * this.fx[b]; k0[i] = Math.asin(U.clamp(c, -1, 1)) / (4 * this.ds); } for (let i = 0; i < N; i++) { let s = 0; for (let q = -3; q <= 3; q++) s += k0[mod(i + q, N)]; this.k[i] = s / 7; }
    const I = f => Math.round(f * N) % N; this.gw = m.g; this.fl = m.fl; const rg = L => (L || []).map(([a, b]) => [I(a), I(b)]), inr = (L, i) => L.some(([a, b]) => a <= b ? i >= a && i < b : i >= a || i < b);
    const gp = rg(m.gap), br = rg(m.br), nw = rg(m.nw), ic = rg(m.ice); this.gap = new Uint8Array(N); this.br = new Uint8Array(N); this.nw = new Uint8Array(N); this.ic = new Uint8Array(N); for (let i = 0; i < N; i++) { this.gap[i] = inr(gp, i) ? 1 : 0; this.br[i] = m.fl || inr(br, i) || this.gap[i] ? 1 : 0; this.nw[i] = inr(nw, i) ? 1 : 0; this.ic[i] = inr(ic, i) ? 1 : 0; }
    this.rp = (m.ramp || []).map(([f, l, h]) => { const a = I(f), q = Math.round(l / this.ds); return { a, n: q, h, l: q * this.ds }; }); this.ru = new Float32Array(N + 1); for (const r of this.rp) for (let q = 0; q <= r.n; q++) this.ru[mod(r.a + q, N)] = r.h * q / r.n;
    const pt = (f, u) => { const i = I(f), p = this.at(i, u * this.mir); return { i, u: u * this.mir, x: p[0], y: p[1], z: p[2], ry: Math.atan2(this.fx[i], this.fz[i]) }; };
    this.box = []; for (const f of m.box) for (const u of [-3.6, -1.2, 1.2, 3.6]) this.box.push(Object.assign(pt(f, u), { t: -9 })); this.bst = (m.bst || []).map(([f, u]) => Object.assign(pt(f, u || 0), { w: 1.7, d: 2.6 }));
    this.hz = (m.hz || []).map(([t, f, a, b], k) => Object.assign(pt(f, t === 'fire' || t === 'jelly' || t === 'drum' || t === 'pudl' ? a : 0), { t, A: a, v: b || 1, ph: k * 1.9 }));
    this.r = Math.max(...this.x.map(Math.abs), ...this.z.map(Math.abs));
  }
  /* s番めの点・横のずれ u → [x,y,z] */
  at(i, u = 0, y = 0) { i = mod(i, this.n); return [this.x[i] - this.fz[i] * u, this.y[i] + y, this.z[i] + this.fx[i] * u]; }
  /* いちばん近い所(前にいた所の まわりだけ さがす) → {i, f:つぎの点までの わりあい, u} */
  loc(x, z, i0, o, rng = 9) {
    const n = this.n; let b = i0, bd = 1e9; for (let q = -rng; q <= rng; q++) { const i = mod(i0 + q, n), X = x - this.x[i], Z = z - this.z[i], d = X * X + Z * Z; if (d < bd) { bd = d; b = i; } }
    const X = x - this.x[b], Z = z - this.z[b], t = X * this.fx[b] + Z * this.fz[b]; let f = t / this.ds, i = b; if (f < 0) { i = mod(b - 1, n); f += 1; } o.i = i; o.f = U.clamp(f, 0, 1); const j = (i + 1) % n, FX = U.lerp(this.fx[i], this.fx[j], o.f), FZ = U.lerp(this.fz[i], this.fz[j], o.f), cx = U.lerp(this.x[i], this.x[j], o.f), cz = U.lerp(this.z[i], this.z[j], o.f); o.u = (x - cx) * -FZ + (z - cz) * FX; o.fx = FX; o.fz = FZ; o.w = U.lerp(this.w[i], this.w[j], o.f); return o;
  }
  /* 地面の高さ。道がないときは null */
  h(o) { const i = o.i, j = (i + 1) % this.n; if (this.gap[i]) return null; const e = Math.abs(o.u), nw = this.nw[i]; if (e > o.w + (nw ? .35 : this.gw + 1.2)) return null; let r = this.ru[i], r2 = this.ru[j]; if (r2 < r) r2 = r; /* 台の はしは すとんと落ちる */ return U.lerp(this.y[i], this.y[j], o.f) + (e < o.w ? U.lerp(r, r2, o.f) : 0); }
  s(o) { return (o.i + o.f) * this.ds; }
}
KT.Track = Track;

/* ---------- 形を作る ---------- */
/* 左のふち A(i)・右のふち B(i) の あいだに 帯をはる */
const strip = (T, A, B, on, up) => {
  const g = { p: [], n: [], i: [] }; let pv = -1; const N = T.n; for (let k = 0; k <= N; k++) { const i = k % N; if (on && !on(i, k)) { if (pv >= 0) { /* 切れ目の はしまで のばす */ const a = A(i), b = B(i), q = g.p.length / 3; put(g, T, i, a, b, up); g.i.push(pv, q, pv + 1, pv + 1, q, q + 1); } pv = -1; continue; } const a = A(i), b = B(i), q = g.p.length / 3; put(g, T, i, a, b, up); if (pv >= 0) g.i.push(pv, q, pv + 1, pv + 1, q, q + 1); pv = q; }
  return g;
};
const put = (g, T, i, a, b, up) => { const X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], tx = T.fx[i], ty = T.gr[i], tz = T.fz[i]; let nx = ty * Z - tz * Y, ny = tz * X - tx * Z, nz = tx * Y - ty * X; const l = Math.hypot(nx, ny, nz) || 1; let s = 1 / l; if (up ? up(nx, ny, nz, i) < 0 : ny < 0) s = -s; nx *= s; ny *= s; nz *= s; g.p.push(...a, ...b); g.n.push(nx, ny, nz, nx, ny, nz); };
let mid = 0; const add = (g, col, o) => { if (!g.i.length) return; const nm = 'kt' + (mid++ % 60); R.defMesh(nm, g); at(nm, 0, 0, 0, 1, 1, 1, col, o); };
/* 道・縁石・土手・カベ */
KT.road = (T, m, th) => {
  const N = T.n, t = K.TH[th], out = t.out || t.fld, g = T.gw, yb = T.yb, ok = i => !T.gap[i], e = i => T.w[i], cb = m.cb, rc = i => T.ru[i], sd = [-1, 1];
  R.noShadow(1);
  add(strip(T, i => T.at(i, -e(i), rc(i) + .02), i => T.at(i, e(i), rc(i) + .02), ok), m.rd[0], { p: m.rd[2], c2: m.rd[1], s: m.rd[3], r: .3 });
  if (m.ice) add(strip(T, i => T.at(i, -e(i) + .3, .035), i => T.at(i, e(i) - .3, .035), i => T.ic[i]), '#e4f6ff', { p: 4, c2: '#a9d8f6', s: 1.6, g: 1 });
  /* まん中の点線 */ add(strip(T, i => T.at(i, -.14, .035), i => T.at(i, .14, .035), i => ok(i) && !rc(i) && !T.ic[i] && i % 6 < 3), T.m.lg ? '#8ff0ff' : '#ffffff', { r: 0, e: T.m.lg ? 1 : .1 });
  for (const s of sd) { add(strip(T, i => T.at(i, s * (e(i) - .42), rc(i) + .04), i => T.at(i, s * (e(i) + .12), rc(i) + .04), i => ok(i) && i % 4 < 2), cb[0], { r: .2, e: T.m.lg ? .7 : 0 }); add(strip(T, i => T.at(i, s * (e(i) - .42), rc(i) + .04), i => T.at(i, s * (e(i) + .12), rc(i) + .04), i => ok(i) && i % 4 >= 2), cb[1], { r: .2, e: T.m.lg ? .7 : 0 }); }
  if (g > 1) for (const s of sd) add(strip(T, i => T.at(i, s * (e(i) + .1)), i => T.at(i, s * (e(i) + (T.nw[i] ? .4 : g))), ok), out[0], { p: out[2], c2: out[1], s: out[3], r: .3 });
  R.noShadow(0);
  /* カベ: 2色の かたまりを 交互に */
  const wl = i => ok(i) && !T.nw[i], W = [[cb[0], 0], [cb[1], 3]], wh = .62; for (const [c, q] of W) for (const s of sd) { const O = i => wl(i) && i % 6 >= q && i % 6 < q + 3, a = i => e(i) + g; add(strip(T, i => T.at(i, s * a(i), -.1), i => T.at(i, s * a(i), wh), O, (x, y, z, i) => -s * (x * -T.fz[i] + z * T.fx[i])), c, { r: .3, e: T.m.lg ? .55 : 0 }); add(strip(T, i => T.at(i, s * a(i), wh), i => T.at(i, s * (a(i) + .4), wh), O), c, { r: .3, e: T.m.lg ? .55 : .05 }); add(strip(T, i => T.at(i, s * (a(i) + .4), wh), i => T.at(i, s * (a(i) + .4), -.3), O, (x, y, z, i) => s * (x * -T.fz[i] + z * T.fx[i])), R.mul(c, .8), { r: .3 }); }
  /* 橋や 空の道は、うすい板。地面の道は 土手 */
  const sc = R.mul(m.rd[1], .72); for (const s of sd) { const a = i => e(i) + (T.nw[i] ? .4 : g + .4); add(strip(T, i => T.at(i, s * a(i), -.02), i => T.at(i, s * (a(i) - .5), -1), i => ok(i) && T.br[i], (x, y, z, i) => s * (x * -T.fz[i] + z * T.fx[i])), sc, { r: .4 }); if (!T.fl) add(strip(T, i => T.at(i, s * a(i), -.02), i => { const p = T.at(i, s * (a(i) + Math.max(1, (T.y[i] - yb) * 1.25))); p[1] = yb - .1; return p; }, i => ok(i) && !T.br[i]), out[1], { p: out[2], c2: R.mul(out[1], .9), s: out[3], r: .2 }); }
  add(strip(T, i => T.at(i, -(e(i) + g - .1), -1), i => T.at(i, e(i) + g - .1, -1), i => ok(i) && T.br[i], (x, y) => -y), R.mul(sc, .8), { r: 0 });
  /* 道の切れ目の 断面 */ for (let i = 0; i < N; i++) if (T.gap[i] !== T.gap[(i + 1) % N]) { const j = T.gap[i] ? (i + 1) % N : i, p = T.at(j + (T.gap[i] ? 0 : 1), 0), w = e(j) + g, ry = Math.atan2(T.fx[j], T.fz[j]); R.save(); R.move(p[0], p[1], p[2]); R.ry(ry); at('box', 0, -.55 + rc(j) / 2, 0, w * 2, 1.1 + rc(j), .3, cb[0], { p: 10, c2: cb[1], s: .8 }); R.restore(); }
  /* ジャンプ台の 横の板と しま */ for (const r of T.rp) for (let q = 0; q < r.n; q++) { const i = mod(r.a + q, N), p = T.at(i, 0), h = T.ru[i], ry = Math.atan2(T.fx[i], T.fz[i]); R.save(); R.move(p[0], p[1], p[2]); R.ry(ry); for (const s of sd) at('box', s * (e(i) - .15), h / 2, .6, .3, h + .1, T.ds + .1, '#ffb02e'); if (q % 2 === 0) { R.save(); R.move(0, h + .1, T.ds * .5); R.rx(-Math.atan2(r.h, r.l)); for (const u of [-3, 0, 3]) at('chev', u, 0, 0, 1.6, .04, 1.1, '#ffe14a', { e: .6, r: 0, ns: true }); R.restore(); } R.restore(); if (q === r.n - 1) { const p2 = T.at(i + 1, 0); R.save(); R.move(p2[0], p2[1], p2[2]); R.ry(ry); at('box', 0, r.h / 2, -.12, e(i) * 2, r.h, .24, '#e58a1e', { p: 10, c2: '#ffffff', s: .7 }); R.restore(); } }
  /* 橋の足 */ if (!T.fl) for (let i = 0; i < N; i += 14) if (T.br[i] && ok(i)) for (const s of sd) { const p = T.at(i, s * (e(i) + .3)); at('cyll', p[0], yb - 3, p[2], .42, p[1] - yb + 2.4, .42, '#8a5f3c'); }
};
/* 飾り。コースに かからない所だけに置く */
KT.free = (T, x, z, r) => { const m = (r + T.gw + 1.2); for (let i = 0; i < T.n; i += 2) { const X = x - T.x[i], Z = z - T.z[i], q = T.w[i] + m; if (X * X + Z * Z < q * q) return false; } return true; };
KT.deco = (T, m, th, ch, CH) => {
  const t = K.TH[th], r = U.rng(31 + ch), yb = T.yb, N = T.n, a0 = Math.floor(ch * N / CH), a1 = Math.floor((ch + 1) * N / CH); let c = ch * 7;
  for (let i = a0; i < a1; i += 6) for (const s of [-1, 1]) for (const [d, pr] of [[4.5, .75], [11, .45], [20, .28]]) {
    if (r() > pr) continue; c++; R.lite = d > 5 ? 2 : true; const o = t.ob[(c * 5 + r.int(3)) % t.ob.length], sz = o[1] * r.range(.85, 1.35) * (d > 9 ? 1.25 : 1), e = T.w[i] + T.gw + Math.max(0, T.fl ? 0 : (T.y[i] - yb) * 1.25) + d + r() * 2, p = T.at(i, s * e); if (!KT.free(T, p[0], p[2], 1.6 * sz)) continue; if (/pine|cloud|planet|crystal/.test(o[0])) R.lite = 2;
    R.save(); if (T.fl || (m.sea && T.br[i]) || (th === 'lava' && d > 8)) { const yy = T.fl ? T.y[i] - 1.5 - r() * 7 : yb; R.move(p[0], yy, p[2]); at('sphs', 0, -.35, 0, 1.9 * sz, .6, 1.7 * sz, R.mul(t.fld[0], .9)); at('conel', 0, -.35, 0, 1.8 * sz, -2.2 * sz, 1.6 * sz, R.mul(t.fld[1], .7)); } else R.move(p[0], yb, p[2]);
    (K.O[o[0]] || K.O.rock)(0, 0, sz, c, o[2]); R.restore();
  }
  R.lite = true;
  /* 道をまたぐ かざり(ちょうちん・旗・輪) */
  const st = Math.round(N / 9); for (let k = 0; k < 9; k++) { let i = 16 + k * st; if (i < a0 || i >= a1 || T.gap[i] || T.ru[i] || T.nw[i]) continue; const p = T.at(i, 0), w = T.w[i] + T.gw + .7, ry = Math.atan2(T.fx[i], T.fz[i]); R.save(); R.move(p[0], p[1], p[2]); R.ry(ry); KT.arch(th, w, k, T.ds); R.restore(); }
  if (th === 'matsuri') for (let i = a0 - a0 % 7 + 3; i < a1; i += 7) for (const s of [-1, 1]) { const e = T.w[i] + T.gw + 2.6, p = T.at(i, s * e); if (Math.abs(T.k[i]) > .035 || !KT.free(T, p[0], p[2], .5)) continue; const cs = [['#ffc21a', '#e5352d'], ['#35bdb8', '#ffffff'], ['#e5352d', '#ffffff'], ['#2672ff', '#ffffff'], ['#ff7fb0', '#ffffff']][(i + (s > 0 ? 2 : 0)) % 5]; Mo.stall(p[0], p[2], Math.atan2(-s * -T.fz[i], -s * T.fx[i]), cs[0], cs[1]); }
  /* コースの場所ごとの かざり: 曲がり角の 矢印の看板 */
  for (let i = a0; i < a1; i += 5) { const k = T.k[i]; if (Math.abs(k) < .045 || !((i / 5 | 0) % 2 === 0) || T.gap[i] || T.nw[i]) continue; const s = k > 0 ? -1 : 1, p = T.at(i, s * (T.w[i] + T.gw + .9)), ry = Math.atan2(-T.fz[i] * -s, T.fx[i] * -s); R.save(); R.move(p[0], p[1], p[2]); R.ry(ry); at('rbox', 0, 1.35, 0, 1.9, 1.1, .16, '#2f3650'); R.save(); R.move(0, 1.35, .1); R.rx(PI / 2); R.ry((k > 0 ? 1 : -1) * PI / 2); at('chev', 0, 0, 0, 1, .05, 1.1, '#ffd23f', { e: .7, r: 0 }); R.restore(); for (const q of [-.7, .7]) at('cyll', q, -.2, 0, .06, 1.2, .06, '#8f97a8'); R.restore(); }
};
KT.arch = (th, w, k) => {
  const pole = (c, h = 5.6) => { for (const s of [-1, 1]) { at('cyll', s * w, -.4, 0, .15, h + .4, .15, c); at('sphl', s * w, h, 0, .26, .26, .26, '#ffc93a', { g: 1 }); } };
  if (th === 'matsuri') { pole('#4b3a33'); if (k % 3 === 1) Mo.torii(0, 0, 3.5 * w / 6.6); else for (const z of [0, 1.6]) Mo.lanternLine([-w, 5.5 - z * .4, z], [w, 5.5 - z * .4, z], 8, ['#ffb347', '#ff6b52', '#ffd86b'], .9, 1.25); return; }
  if (th === 'sky' || th === 'space') { const c = th === 'sky' ? ['#ffd34d', '#ff9ac4', '#8fd0ff'][k % 3] : ['#4be0ff', '#d58bff', '#ff7ad0'][k % 3]; R.save(); R.move(0, 1.4, 0); R.rx(PI / 2); at('torust', 0, 0, 0, w + 1.6, 3.4, w + 1.6, c, { e: th === 'space' ? .9 : .1, g: 1 }); R.restore(); return; }
  if (th === 'candy') { for (const s of [-1, 1]) { let p = [s * w, -.2, 0]; for (let q = 1; q <= 12; q++) { const u = q / 12, n = u < .55 ? [s * w, u / .55 * 4.2, 0] : [s * (w - (1 - Math.cos((u - .55) / .45 * PI)) * 1.3), 4.2 + Math.sin((u - .55) / .45 * PI) * 1.5, 0]; R.limb(p[0], p[1], p[2], n[0], n[1], n[2], .34, q % 2 ? '#ffffff' : '#e5352d', { g: .6 }, 'cyll'); p = n; } } return; }
  if (th === 'lava') { for (const s of [-1, 1]) { at('rock', s * (w + .6), 1.4, 0, 1.5, 3, 1.5, '#4a3c48'); at('rock', s * (w - .4), 4.2, 0, 1.6, 1.8, 1.4, '#54444f'); } at('rock', 0, 5.6, 0, w * .92, 1.3, 1.5, '#4a3c48'); return; }
  if (th === 'snow' && k % 2) { for (const s of [-1, 1]) { at('hex', s * w, -.3, 0, .5, 4.4, .5, '#a9e2ff', { e: .3, g: 1 }); at('pyr', s * w, 4.1, 0, .8, 1.4, .8, '#a9e2ff', { e: .4, g: 1 }); } }
  pole('#fffaf0'); const F = ['#e5352d', '#ffc21a', '#35bdb8', '#2672ff', '#ff7fb0']; let p = null; for (let q = 0; q <= 16; q++) { const u = q / 16, x = -w + u * w * 2, y = 5.4 - Math.sin(u * PI) * .8; if (p) R.limb(p[0], p[1], 0, x, y, 0, .035, '#ffffff', N0, 'cyll'); if (q && q < 16) { R.save(); R.move(x, y, 0); R.rx(PI); at('pyr', 0, .02, 0, .42, .8, .06, F[(q + k) % 5], N0); R.restore(); } p = [x, y]; }
};
/* スタートの門 */
KT.gate = (T, m, th) => {
  const i = 2, p = T.at(i, 0), ry = Math.atan2(T.fx[i], T.fz[i]), w = T.w[i] + Math.min(1.2, T.gw); R.save(); R.move(p[0], p[1], p[2]); R.ry(ry); R.noShadow(1); at('plane', 0, .05, 0, T.w[i] * 2, 1, 2.6, '#ffffff', { p: 1, c2: '#26213a', s: 1.15, r: 0 }); R.noShadow(0);
  for (const s of [-1, 1]) { at('rcyl', s * (w + .5), 0, 0, .42, 6.4, .42, m.cb[0], { p: 18, c2: '#ffffff', s: 4 }); at('sphl', s * (w + .5), 6.6, 0, .55, .55, .55, '#ffc93a', { g: 1 }); } at('rbox', 0, 5.7, 0, w * 2 + 1.6, 1.7, .5, m.cb[0]); at('rbox', 0, 5.7, 0, w * 2 + 1.2, 1.3, .56, '#fff8e8');
  R.save(); R.move(0, 5.7, -.3); R.ry(PI); R.decal(R.label('スタート', { c: '#e5352d', o: '#ffffff', w: 512, h: 128, fs: 104 }), 6, 1.5); R.restore(); R.save(); R.move(0, 5.7, .3); R.decal(R.label('ぶっとびカート', { c: '#2672ff', o: '#ffffff', w: 768, h: 128, fs: 100 }), 8.4, 1.4); R.restore(); R.restore();
};
})();
