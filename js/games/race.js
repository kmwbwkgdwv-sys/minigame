/* どたばた障害物レース — しかけだらけの道を、いちばんにゴールまで走りぬける
 *
 * コースは「部品」を並べて作る(下の PT)。1文字が1つのしかけ、F4 は「平らな道4m」。
 * 向きは奥が前。p=スタートからの距離(画面の奥行きは z=-p)。
 * しかけの動きは時刻だけで決まるので、全員の画面で同じ位置になる。
 */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Kit: K } = TW;
const HW = 3.7, SP = 6.3, JV = 7.7, GR = 21, BR = .42, STEP = .37, Z3 = [0, 0, 0], NO = TW.NOIN;
const a_ = o => o.x + o.vx * .2, mod = (a, n) => ((a % n) + n) % n, slab = (q0, len, o) => Object.assign({ x: 0, q: q0 + len / 2, w: HW, d: len / 2, y: 0, h: .9 }, o || {});
const gate = (t, a) => U.smooth(-.18, .18, Math.sin(t * 1.9 + a));
const press = (z, t) => { const u = mod(t + z.a, z.T) / z.T; return u < .5 ? 2.7 : u < .62 ? 2.7 + Math.sin(u * 400) * .06 : u < .67 ? 2.7 * (1 - (u - .62) / .05) : u < .84 ? 0 : 2.7 * (u - .84) / .16; };
const glove = (z, t) => { const u = mod(t + z.a, z.T) / z.T; return u < .07 ? u / .07 : u < .26 ? 1 : u < .5 ? 1 - (u - .26) / .24 : u > .84 ? -.07 - Math.sin(u * 160) * .03 : 0; };
const ham = (z, t) => { const s = Math.sin(t * z.w + z.a); return [z.A * s, 1.0 + s * s * .85]; };

/* ---------- しかけの部品 ---------- */
const PT = {
  F: n => ({ len: n, rail: 1, cp: 1, bl: [slab(0, n, { f: 1 })] }), /* 平らな道(ここから やり直し) */
  H: () => ({ len: 12.6, rail: 1, bl: [slab(0, 12.6), ...[2.6, 6.4, 10.2].map((q, i) => ({ x: 0, q, w: HW, d: .34, y: .76, h: .76, k: 'foam', i }))] }), /* とびこえる */
  V: () => ({ len: 14, rail: 1, bl: [slab(0, 14), ...[2.2, 5.4, 8.6, 11.8].map((q, i) => ({ x: (i % 2 ? 1 : -1) * 1.35, q, w: HW - 1.35, d: .35, y: 1.8, h: 1.8, k: 'foam', i }))], ai: (a, b, t, q) => { const i = [2.2, 5.4, 8.6, 11.8].findIndex(v => v + .5 > q); return i < 0 ? {} : { x: i % 2 ? -2.9 : 2.9, sq: 1 }; } }), /* ジグザグの壁 */
  B: (n, r) => { const d = r() < .5 ? 1 : -1; return { len: 12.6, rail: 1, bl: [slab(0, 12.6)], hz: [{ t: 'bar', x: 0, q: 3.5, L: 3.3, w: 1.6 * d, a: r() * 6 }, { t: 'bar', x: 0, q: 9.1, L: 3.3, w: -2 * d, a: r() * 6 }] }; }, /* 回る棒 */
  P: (n, r) => ({ len: 15, bl: [slab(0, 15, { w: 1.6 })], hz: [3.5, 7.6, 11.7].map((q, i) => ({ t: 'ham', q, A: 3.1, w: 2.2 + i * .13, a: i * 1.9 + r() * 6 })), ai: (a, b) => ({ x: b.ln * .36 }) }), /* ゆれるハンマー */
  M: (n, r) => { const a = r() * 6, X = (i, t) => 2.1 * Math.sin(t * 1.25 + i * 1.8 + a), Q = [0, 1, 2, 3].map(i => 2.1 + i * 4.07); return { len: 16.4, bl: Q.map((q, i) => ({ x: 0, q, w: 1.5, d: 1.32, y: 0, h: .5, k: 'mv', mv: t => [X(i, t), 0, 0] })), ai: (o, b, t, q) => { if (!o.gr) { let j = 0; while (j < 4 && Q[j] + 1.1 < q) j++; return { x: j > 3 ? 0 : X(j, t + .22), nd: 1 }; } let i = 0; while (i < 4 && Q[i] - 1 < q) i++; const c = i - 1; if (i > 3) return { x: U.clamp(0, X(3, t) - 1, X(3, t) + 1) }; const nx = X(i, t + (Q[i] - q) / 6); return { x: c < 0 ? nx : U.clamp(nx, X(c, t) - 1.15, X(c, t) + 1.15), lx: nx, nd: 1, wait: Math.abs(nx - a_(o)) > 1.15 }; } }; }, /* 動く足場 */
  D: (n, r) => { const bl = [slab(0, 10.6)]; [3, 7.6].forEach((q, j) => { const ok = r.shuffle([0, 1, 2, 3]).slice(0, j ? 1 : 2); for (let i = 0; i < 4; i++) bl.push({ x: -HW + (i + .5) * HW / 2, q, w: HW / 4, d: .16, y: 2.4, h: 2.4, k: 'door', br: ok.includes(i), i, j }); }); return { len: 10.6, rail: 1, bl, ai(a, b, t, q) { const j = q < 3.1 ? 0 : q < 7.7 ? 1 : 2; if (j > 1) return {}; const L = this.bl.filter(x => x.k === 'door' && x.j === j), o = L.find(x => x.off !== undefined); if (o) return { x: o.x, sq: 1 }; const k = 'd' + this.i + j; if (b[k] === undefined || (a.bmp && t - a.bmp < .3 && !(b.bt > t))) { b[k] = L.filter(x => !(b.no || {})[this.i + '_' + j + x.i])[0 | Math.random() * 3] || L[0 | Math.random() * 4]; b.bt = t + .5; } return { x: b[k].x, sq: 1 }; } }; }, /* 本物と にせもののとびら */
  R: (n, r) => { const sd = r.int(1e6); return { len: 18, rail: 1, bl: [slab(0, 18)], hz: [{ t: 'ball', q: 0, T: 1.05, v: 6.2, sd, len: 18 }], ai(a, b, t, q) { let bx = b.ln, bc = 1e9; for (const x of [-2.4, 0, 2.4]) { let c = Math.abs(x - a.x) * .55; for (const o of balls(this.hz[0], t)) if (Math.abs(o.x - x) < 1 && o.q > q - 1 && o.q < q + 11) c += 9 - (o.q - q) * .5; if (c < bc) { bc = c; bx = x; } } return { x: bx }; } }; }, /* ころがる玉 */
  C: (n, r) => { const f = r.int(3), g = (f + 1 + r.int(2)) % 3, bl = []; for (const s of [0, 1]) for (let i = 0; i < 3; i++) bl.push({ x: (i - 1) * HW * 2 / 3, q: .4 + s * 6.4 + 3.1, w: HW / 3, d: 3.2, y: 0, h: .9, k: 'belt', v: i === (s ? g : f) ? 3.1 : -2.8 }); return { len: 13.2, rail: 1, bl: [slab(0, .4), ...bl, slab(13, .2)], ai: (a, b, t, q) => ({ x: ((q < 6.2 ? f : g) - 1) * HW * 2 / 3 }) }; }, /* ベルトコンベア */
  T: (n, r) => { const S = 2.3, bl = [], pa = [r.int(3)]; for (let j = 1; j < 6; j++) pa.push(U.clamp(pa[j - 1] + r.int(3) - 1, 0, 2)); for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) bl.push({ x: (i - 1) * S, q: .3 + S / 2 + j * S, w: S * .46, d: S * .46, y: 0, h: .4, k: 'tile', tr: i === pa[j] || (j < 4 && i === pa[j + 1]) ? 1 : 0, i, j });
    return { len: 12.1, bl, ai(a, b, t, q) { if (q > 11.2) return {}; const L = this.bl, k = 't' + this.i, cj = Math.floor((q - .3) / S), ci = U.clamp(Math.round(a.x / S), -1, 1) + 1; if (!b[k]) b[k] = L.map(() => 1.4 + Math.random() * 1.6); const co = L.map((x, n) => x.off !== undefined ? 99 : x.lit ? 1 : b[k][n]), D = new Array(15).fill(999); for (let e = 0; e < 9; e++) for (let n = 0; n < 15; n++) { const i = n % 3, j = n / 3 | 0; let m = j === 4 ? 0 : D[n + 3]; if (i > 0) m = Math.min(m, D[n - 1]); if (i < 2) m = Math.min(m, D[n + 1]); D[n] = Math.min(D[n], m + co[n]); } if (cj < 0) { let bi = 0; for (let i = 1; i < 3; i++) if (D[i] + Math.abs(i - 1 - a.x / S) * .4 < D[bi] + Math.abs(bi - 1 - a.x / S) * .4) bi = i; return { x: (bi - 1) * S, sq: 1, stop: Math.abs((bi - 1) * S - a.x) > .5 }; } const n = Math.min(4, cj) * 3 + ci; let bn = cj >= 4 ? -1 : n + 3, bc = cj >= 4 ? 0 : D[n + 3]; if (ci > 0 && D[n - 1] < bc) { bc = D[n - 1]; bn = n - 1; } if (ci < 2 && D[n + 1] < bc) { bc = D[n + 1]; bn = n + 1; } if (bn < 0) return { x: (ci - 1) * S }; const T = L[bn]; if (T.j === cj) return { x: T.x, y: U.clamp((L[n].q - q) * 2, -.6, .6), nj: 1 }; return { x: T.x }; } }; }, /* 落ちる床と 落ちない床 */
  W: (n, r) => { const a = r() * 6; return { len: 14, bl: [slab(0, 14, { w: 2.1 })], wind: t => 3.5 * Math.sin(t * 1.35 + a), ai(o, b, t) { return { x: -Math.sign(this.wind(t + .2)) * .8 }; } }; }, /* 横風 */
  O: (n, r) => { const d = r() < .5 ? 1 : -1; return { len: 14, bl: [{ x: 0, q: 3.5, rd: 3.1, w: 3.1, d: 3.1, y: 0, h: .5, v: .95 * d, k: 'disc' }, { x: 0, q: 10.5, rd: 3.1, w: 3.1, d: 3.1, y: 0, h: .5, v: -1.1 * d, k: 'disc' }], hz: [{ t: 'bar', x: 0, q: 10.5, L: 2.6, w: 1.25 * d, a: r() * 6, one: 1 }], ai: () => ({ x: 0 }) }; }, /* 回る円盤 */
  X: (n, r) => { const s = r() < .5 ? 1 : -1; return { len: 13.4, rail: 1, bl: [slab(0, 13.4)], hz: [2.6, 5.3, 8, 10.7].map((q, i) => ({ t: 'glove', q, sd: i % 2 ? s : -s, T: 2.5, a: i * .8 + r() })), ai(a, b, t, q) { const z = this.hz.find(z => z.q + .8 > q); if (!z) return {}; const x = -z.sd * 2.95, T = Math.max(0, z.q - q) / SP; let bad = false; for (const d of [-.12, 0, .14, .28]) if (glove(z, t + T + d) > .08) bad = true; return { x, stop: bad && z.q - q < 1.75 && z.q - q > .2 && Math.abs(x - a.x) > .75 }; } }; }, /* パンチグローブ */
  U: (n, r) => { const a = r() * 6; return { len: 12.6, rail: 1, bl: [slab(0, 12.6), ...[2.6, 6.3, 10].flatMap((q, j) => [0, 1].map(i => ({ x: (i ? 1 : -1) * HW / 2, q, w: HW / 2 - .03, d: .28, y: 1.7, h: 1.75, k: 'gate', i, mv: t => [0, -1.68 * gate(t, a + j * 2.1 + i * Math.PI), 0] })))], ai(o, b, t, q) { const g = this.bl.filter(x => x.k === 'gate' && x.q + .5 > q).slice(0, 2); if (g.length < 2) return {}; const T = Math.max(0, g[0].q - q) / SP, y = g.map(x => x.mv(t + T + .12)[1]); const k = y[0] < y[1] ? 0 : 1; return { x: g[k].x * .9, stop: g[0].q - q < 1.3 && y[k] > -1.2 }; } }; }, /* のびちぢみする壁 */
  J: () => ({ len: 12, rail: 1, bl: [slab(0, 4.3), ...[-2.3, 0, 2.3].map(x => ({ x, q: 2.6, w: .95, d: .95, y: .16, h: .3, k: 'tramp', sp: 12.4 })), { x: 0, q: 6.5, w: HW, d: 1.9, y: 2.5, h: 3.4, k: 'foam', i: 0, big: 1 }, slab(8.4, 3.6)], ai: (a, b, t, q) => q < 3.4 && a.y < .5 ? { x: Math.round(U.clamp(a.x / 2.3, -1, 1)) * 2.3, nj: 1 } : q < 4.6 && a.y < .5 && a.gr ? { x: Math.round(U.clamp(a.x / 2.3, -1, 1)) * 2.3, y: -.9, nj: 1 } : {} }), /* トランポリン */
  K: (n, r) => ({ len: 12.4, rail: 1, bl: [slab(0, 12.4)], hz: [3.2, 8.6].flatMap((q, j) => [-1, 0, 1].map(i => ({ t: 'press', x: i * 2.45, q, w: 1.13, T: 2.7, a: (i + 1) * .9 + j * 1.3 + r() * .4 }))), ai(a, b, t, q) { const L = this.hz.filter(z => z.q + 1.5 > q).slice(0, 3); if (!L.length) return {}; const T = Math.max(0, L[0].q - q) / SP; const s = L.map(z => { let ok = 1; for (const d of [-.25, 0, .2, .35]) if (press(z, t + T + d) < 1.9) ok = 0; return ok; }); let k = -1, bd = 9; s.forEach((v, i) => { const d = Math.abs(L[i].x - a.x); if (v && d < bd) { bd = d; k = i; } }); return k < 0 ? { x: a.x, stop: L[0].q - 1.7 < q + .4 } : { x: L[k].x, stop: bd > .7 && L[0].q - 1.75 < q + .3 }; } }), /* プレス */
  N: () => ({ len: 10.4, bl: [-2.3, 0, 2.3].map((x, i) => ({ x, q: 5.2, w: .46, d: 5.3, y: 0, h: .5, k: 'beam', i })), ai: (a) => ({ x: Math.round(U.clamp(a.x / 2.3, -1, 1)) * 2.3, sq: 1 }) }), /* 細い一本橋 */
  S: () => ({ len: 14, bl: [slab(0, 2.4, { ic: 1 }), slab(2.4, 3, { ic: 1, x: -2.5, w: 1.2 }), slab(2.4, 3, { ic: 1, x: 2.5, w: 1.2 }), slab(5.4, 2.4, { ic: 1 }), slab(7.8, 3, { ic: 1, w: 1.35 }), slab(10.8, 3.2, { ic: 1 })], ai: (a, b, t, q) => q > .6 && q < 5 ? { x: a.x < 0 ? -2.5 : 2.5, sq: 1 } : q > 5.6 && q < 10.6 ? { x: 0, sq: 1 } : {} }), /* 穴のあいた氷 */
  Z: () => ({ len: 17, rail: 1, bl: [slab(0, 17, { f: 1 })] })
};
function balls(z, t) { const o = [], F = .5, L = z.len - 1.2; for (let k = Math.floor((t - F - L / z.v - .2) / z.T); k * z.T <= t; k++) { const d = t - k * z.T, q = L - z.v * Math.max(0, d - F); if (q < .2 || d < 0) continue; const h = Math.floor(U.hash(z.sd, k) * 3); o.push({ x: (h - 1) * 2.4, q, k, y: d < F ? 6 * (1 - d * d / F / F) : 0, s: Math.min(1, (q - .2) * 1.4) }); } return o; }

class Course {
  constructor(s, seed) {
    const r = U.rng(seed); this.m = []; this.L = 0;
    if (s === '*') { const L = r.shuffle('HVBPMDRCTWOXUJKNS'.split('')).slice(0, 8); s = 'F8 ' + L.join(' F3.4 ') + ' F4'; }
    for (const q of (s + ' Z').split(' ')) { const M = PT[q[0]](+q.slice(1) || 4, r); M.k = q[0]; M.p0 = this.L; M.i = this.m.length; this.m.push(M); this.L += M.len; M.bl.forEach((b, i) => { b.p = M.p0 + b.q; b.id = i; b.M = M; }); (M.hz || []).forEach(z => { z.p = M.p0 + z.q; z.M = M; }); }
    this.goal = this.m[this.m.length - 1].p0 + 3;
  }
  idx(p) { let i = 0; while (i < this.m.length - 1 && this.m[i + 1].p0 <= p) i++; return i; }
  near(p, f) { const i = this.idx(p); for (let k = Math.max(0, i - 1); k <= Math.min(this.m.length - 1, i + 1); k++) f(this.m[k]); }
  floor(x, p, y, t) {
    let g = null; this.near(p, M => { for (const b of M.bl) { if (b.off !== undefined && t > b.off + .14) continue; const o = b.mv ? b.mv(t) : Z3, X = x - b.x - o[0], P = p - b.p - o[2], Y = b.y + o[1]; if (b.rd ? X * X + P * P > (b.rd + .1) * (b.rd + .1) : Math.abs(X) > b.w + .13 || Math.abs(P) > b.d + .13) continue; if (y < Y - STEP) continue; if (!g || Y > g.y) g = { y: Y, b }; } }); return g;
  }
  solid(a, t) {
    let hit = null; const p = -a.z; this.near(p, M => { for (const b of M.bl) { if (b.rd || (b.off !== undefined && t > b.off)) continue; const o = b.mv ? b.mv(t) : Z3, Y = b.y + o[1]; if (a.y >= Y - STEP || a.y + 1.15 < Y - b.h) continue; const X = a.x - b.x - o[0], P = -a.z - b.p - o[2], w = b.w + BR * .9, d = b.d + BR * .9; if (Math.abs(X) >= w || Math.abs(P) >= d) continue; const px = w - Math.abs(X), pp = d - Math.abs(P); if (pp < px || b.k === 'door') a.z = -(b.p + o[2] + (P < 0 ? -1 : 1) * d); else a.x = b.x + o[0] + (X < 0 ? -1 : 1) * w; hit = b; } }); return hit;
  }
  cp(p) { let v = this.m[0].p0 + 2; for (const M of this.m) if (M.cp && M.p0 + .4 <= p) v = M.p0 + (M.i ? 1.2 : 2); return v; }
}

const MAPS = [
  { n: 'はらっぱサーキット', th: 'meadow', c: 'F8 H F3.4 B F3.4 M F3.4 D F3.4 R F3.4 X F3.4 P F4', pal: { f: ['#ffe08a', '#ffd15c'], s: ['#fff3dc', '#ffe2b4', 2, .45], sd: '#ff8f5a', a: ['#ff5f7e', '#38b6ff'] } },
  { n: 'おかし工場', th: 'candy', c: 'F8 C F3.4 K F3.4 O F3.4 T F3.4 J F3.4 X F3.4 V F4', pal: { f: ['#fff3dc', '#ffe6c0'], s: ['#ffd3e4', '#ffbdd6', 1, .5], sd: '#c98050', a: ['#ff6fa5', '#5fc9c0'] } },
  { n: '雪山くだり', th: 'snow', c: 'F8 S F3.4 R F3.4 N F3.4 U F3.4 M F3.4 B F3.4 H F4', pal: { f: ['#ffffff', '#e6f2fc'], s: ['#cfe8fa', '#b6dbf4', 2, .45], sd: '#6fa8d8', a: ['#ff5f5f', '#3f8fe8'] } },
  { n: '火山からくり城', th: 'lava', c: 'F8 K F3.4 P F3.4 T F3.4 U F3.4 X F3.4 B F3.4 N F4', pal: { f: ['#8a7484', '#786474'], s: ['#6e5e6c', '#5e505e', 6, .8], sd: '#40343e', a: ['#ff9a2e', '#ff5a3a'] } },
  { n: 'そらの宮殿', th: 'sky', c: 'F8 W F3.4 O F3.4 M F3.4 J F3.4 T F3.4 W F3.4 D F4', pal: { f: ['#fff8e6', '#f6e8c8'], s: ['#f2ecff', '#ddd2f6', 1, .5], sd: '#b9a6e0', a: ['#ffc93a', '#7fb8ff'] } },
  { n: '夜まつり横丁', th: 'matsuri', c: 'F8 D F3.4 X F3.4 H F3.4 B F3.4 P F3.4 K F3.4 R F4', pal: { f: ['#d9c6d6', '#c6b0c4'], s: ['#a894ba', '#9682aa', 6, .8], sd: '#5a4878', a: ['#e5352d', '#ffc21a'] } },
  { n: '毎回ちがう道', th: 'beach', c: '*', pal: { f: ['#fff0c8', '#f8dfa2'], s: ['#d6f3ff', '#b8e6fa', 2, .45], sd: '#3f9fd0', a: ['#ff7a5a', '#2fb8a8'] } }
];

class Race extends TW.Game {
  init() {
    const M = this.map; this.env = K.env(M.th); this.env.fog = [34, 92]; this.noTimer = true; this.timerTxt = ''; this.snap = 4.5; this.xmax = .22; const C = this.C = new Course(M.c, M.c === '*' ? this.cfg.seed : this.mp * 77 + 5); if (M.c === '*') { const th = U.rng(this.cfg.seed + 9).pick(['beach', 'autumn', 'desert', 'space', 'sakura']); this.th = th; this.env = K.env(th); this.env.fog = [34, 92]; } else this.th = M.th;
    Object.assign(this.W, { fn: [0, 0, 0, 0], ft: 0 }); this.cy = 0; this.cx = 0; this.cz = 0; this.rk = [0, 1, 2, 3];
    this.slots.forEach((s, i) => { const a = this.A[s]; Object.assign(a, { x: (i - (this.slots.length - 1) / 2) * 1.5, z: -2.4, y: 0, vy: 0, gr: true, cj: 0, jb: 0, dc: 0, dv: 0, tb: 0, iv: 0, rs: 0, fn: 0, mxp: 2, ro: 0, sq: 0, bmp: 0, dir: Math.PI }); a.vdir = a.dir; });
    this.build();
    this.ui = H.ui('<div class="rbar pr-course">' + this.slots.map(s => '<i data-s="' + s + '" style="--c:' + this.col(s) + '"></i>').join('') + '<b></b></div>'); this.mk = [...this.ui.querySelectorAll('.rbar i')]; this.bn = 0;
    this.ribbon = this.mk[0].parentElement;
    for (const m of this.C.m) if (m.cp && m.i && m.p0+1 < this.C.goal) {
      const mark=document.createElement('span'); mark.style.left=U.clamp(100*(m.p0+1-2.4)/(this.C.goal-2.4),0,100)+'%';this.ribbon.prepend(mark);
    }
  }
  prog(a) { return U.clamp((-a.z - 2.4) / (this.C.goal - 2.4), 0, 1); }

  /* ---- 動き ---- */
  step(a, inp, h, live) {
    const C = this.C, t = this.simT; a.iv -= h; a.dc -= h; a.cj -= h; a.jb -= h; if (a.sq > 0) a.sq -= h; if (a.rs > 0) { a.rs -= h; if (a.rs <= 0) this.respawn(a); return; }
    if (a.fn && t > a.fn + 1.5) { const k = Math.max(0, this.rk.indexOf(a.s)); if (!a.pd) { a.pd = 1; this.emit(a.s, 'pd'); } a.x = [0, -2.6, 2.6, 4.9][k]; a.y = [1.1, .75, .5, 0][k]; a.z = -C.goal - 11.4; a.vx = a.vy = a.vz = a.wx = a.wz = a.kx = a.kz = 0; a.gr = true; a.dir = Math.PI; return; }
    if (inp.ap) a.jb = .15; const was = a.tb > 0 || a.dv > 0; if (a.tb > 0) a.tb -= h; if (a.dv > 0) a.dv -= h; let I = was || !live ? NO : inp; if (a.fn) I = { x: U.clamp((this.gx(a.s) - a.x) * 1.5, -1, 1), y: U.clamp((C.goal + 7 + a.z) * .6, -1, 1) };
    const f = a.fb, ic = f && f.ic; a.kd = a.gr ? (ic ? 1.6 : 4.6) : 1.1; this.walk(a, I, h, SP, a.gr ? (ic ? 2.6 : 13) : 5);
    if (a.gr && f) { if (f.mv) { const p = f.mv(t), q = f.mv(t - h); a.x += p[0] - q[0]; a.z -= p[2] - q[2]; } if (f.k === 'belt') a.z -= f.v * h; if (f.rd) { const q = f.v * h, c = Math.cos(q), s = Math.sin(q), dx = a.x - f.x, dz = a.z + f.p; a.x = f.x + dx * c - dz * s; a.z = -f.p + dx * s + dz * c; } }
    const mo = C.m[C.idx(-a.z)]; if (mo.wind && a.y > -.5) a.x += mo.wind(t) * h * (a.gr ? .62 : 1);
    if (a.jb > 0 && (a.gr || a.cj > 0) && !was && live && !a.fn) { a.vy = JV; a.gr = false; a.cj = a.jb = 0; if (this.isMe(a.s)) A.play('jump'); }
    if (inp.bp && a.dc <= 0 && !was && live && !a.fn) { const m = Math.hypot(inp.x, inp.y) > .2, u = m ? Math.atan2(inp.x, -inp.y) : a.dir; a.dir = u; a.kx += Math.sin(u) * 5; a.kz += Math.cos(u) * 5; a.vy = Math.max(a.vy, a.gr ? 3.6 : 3); a.gr = false; a.dv = .6; a.dc = 1.15; if (this.isMe(a.s)) A.play('dash'); }
    a.vy -= GR * h; a.y += a.vy * h; const hb = C.solid(a, t); if (hb) this.bump(a, hb, t); this.apart(a, BR, b => !b.rs && Math.abs(b.y - a.y) < 1);
    if (mo.rail && a.y > -.6) { const m = HW - .3; if (a.x < -m) { a.x = -m; a.kx = Math.abs(a.kx) * .4; } if (a.x > m) { a.x = m; a.kx = -Math.abs(a.kx) * .4; } }
    if (-a.z < .5) a.z = -.5;
    const g = C.floor(a.x, -a.z, a.y, t); if (g && a.vy <= 0 && a.y <= g.y + .03) { if (!a.gr && a.vy < -5 && this.isMe(a.s)) { FX.dust(a.x, g.y, a.z); FX.dust(a.x, g.y, a.z); } a.y = g.y; a.vy = 0; a.gr = true; a.fb = g.b; a.cj = .1; if (g.b.f) a.mxp = Math.max(a.mxp, -a.z); if (g.b.k === 'tramp' && live) { a.vy = g.b.sp; a.gr = false; a.cj = 0; this.emit(a.s, 'sp'); } if (g.b.k === 'tile' && live) { if (!g.b.tr && g.b.off === undefined) this.emit(a.s, 'ft', g.b.M.i, g.b.id); else if (g.b.tr && !g.b.lit) this.emit(a.s, 'lt', g.b.M.i, g.b.id); } } else { a.gr = false; if (!g) a.fb = null; }
    if (live) this.hazard(a, t, h);
    if (a.y < -4.6) { a.rs = .85; this.emit(a.s, 'dr'); return; }
    if (live && !a.fn && -a.z >= C.goal && a.gr) { a.fn = U.q(t); this.emit(a.s, 'go', a.fn); }
  }
  gx(s) { return (this.slots.indexOf(s) - (this.slots.length - 1) / 2) * 1.6; }
  respawn(a) { const p = this.C.cp(a.mxp); Object.assign(a, { x: this.gx(a.s), z: -p, y: 3.2, vy: 0, wx: 0, wz: 0, kx: 0, kz: 0, vx: 0, vz: 0, tb: 0, dv: 0, iv: 1.4, gr: false, fb: null, rs: 0, dir: Math.PI }); a.vdir = a.dir; }
  bump(a, b, t) { if (b.k !== 'door' || b.off !== undefined || !this.live()) return; if (b.br) this.emit(a.s, 'db', b.M.i, b.id); else if (t - a.bmp > .5) { a.bmp = t; a.kz += 4.4; a.tb = .32; const q = this.brain[a.s]; (q.no = q.no || {})[b.M.i + '_' + b.j + b.i] = 1; this.emit(a.s, 'bk'); } }
  /* ぶっとばされる(自分の端末のキャラだけ) */
  hurt(a, dx, dp, pow, up, k) { const l = Math.hypot(dx, dp) || 1; a.kx = dx / l * pow; a.kz = -dp / l * pow; a.wx *= .2; a.wz *= .2; a.vy = up; a.gr = false; a.tb = .85; a.iv = 1.25; a.dv = 0; this.emit(a.s, 'hi', k); }
  hazard(a, t, h) {
    if (a.fn) return; const p = -a.z; let done = false; this.C.near(p, M => { for (const z of M.hz || []) { if (done) return;
      if (z.t === 'bar') { const dx = a.x - z.x, dz = a.z + z.p, d = Math.hypot(dx, dz); if (d < .5 + BR && a.y < 1.2) { a.x = z.x + dx / (d || 1) * (.5 + BR); a.z = -z.p + dz / (d || 1) * (.5 + BR); } if (a.iv > 0 || a.y > .66 || a.y < -.5 || d > z.L + BR) continue; const th = t * z.w + z.a; for (const s of z.one ? [1] : [1, -1]) { const c = Math.cos(th) * s, q = Math.sin(th) * s, al = dx * c + dz * q, e = Math.abs(-dx * q + dz * c); if (al > .3 && al < z.L + .2 && e < BR + .2) { const g = Math.sign(z.w); this.hurt(a, -q * g * 1.2 + c * .5, -(c * g * 1.2 + q * .5), 7.2, 5, 0); done = true; break; } } }
      else if (z.t === 'ham') { if (a.iv > 0 || Math.abs(p - z.p) > 1.3) continue; const q = ham(z, t), dx = a.x - q[0], dy = a.y + .7 - q[1]; if (Math.hypot(dx, dy, p - z.p) < .82 + BR) { this.hurt(a, Math.cos(t * z.w + z.a) * z.w, .15, 9, 5.4, 1); done = true; } }
      else if (z.t === 'ball') { if (a.iv > 0) continue; for (const b of balls(z, t)) { const dx = a.x - b.x, dp = p - z.M.p0 - b.q; if (Math.hypot(dx, dp) < .95 + BR * .8 && a.y < 1.7 && b.y < 1.4) { this.hurt(a, dx * .8, -1, 8, 5, 2); done = true; break; } } }
      else if (z.t === 'glove') { if (a.iv > 0) continue; const e = glove(z, t); if (e < .12) continue; const x = z.sd * (HW + .35 - e * 5.3); if (Math.hypot(a.x - x, p - z.p, (a.y + .7 - .85) * .8) < .62 + BR || (Math.abs(p - z.p) < .5 && (a.x - x) * z.sd > 0 && a.y < 1.1)) { this.hurt(a, -z.sd, -.25, 8.6, 5, 3); done = true; } }
      else if (z.t === 'press') { const y = press(z, t), dx = a.x - z.x, dp = p - z.p, w = z.w + BR * .7; if (Math.abs(dx) > w || Math.abs(dp) > w || y > 1.15) continue; const f = y - press(z, t - h); if (f < 0 && a.iv <= 0 && Math.abs(dx) < z.w + .1 && Math.abs(dp) < z.w + .1) { a.sq = 1.1; a.tb = 1.1; a.iv = 1.8; a.wx = a.wz = a.kx = a.kz = 0; this.emit(a.s, 'pr'); } else if (a.sq <= 0) { if (w - Math.abs(dx) < w - Math.abs(dp)) a.x = z.x + (dx < 0 ? -w : w); else a.z = -(z.p + (dp < 0 ? -w : w)); } }
    } });
    /* とびこみをくらった */
    if (a.iv <= 0 && !done) for (const b of this.A) if (b && b !== a && b.dv > .1 && Math.hypot(b.x - a.x, b.z - a.z) < 1.02 && Math.abs(b.y - a.y) < 1.1) { a.kx += (a.x - b.x) * 2 + b.vx * .45; a.kz += (a.z - b.z) * 2 + b.vz * .45; a.tb = .4; a.iv = .9; this.emit(a.s, 'hi', 4); break; }
  }
  /* ---- 出来事 ---- */
  on_hi(s, [k]) { const a = this.A[s]; FX.hit(a.x, a.y + .8, a.z, k === 4 ? '#ffffff' : '#ffe14a'); if (this.close(a)) { A.play(k === 3 ? 'punch' : 'bonk'); } if (this.isMe(s)) { R.shake(.22); H.vib(60); } }
  on_pr(s) { const a = this.A[s]; a.sq = 1.1; FX.smoke(a.x, .1, a.z, 5); if (this.close(a)) A.play('punch'); if (this.isMe(s)) { R.shake(.2); H.vib(80); H.banner('ぺちゃんこ！', 'bad sub', 900); } }
  on_sp(s) { const a = this.A[s]; if (this.close(a)) A.play('flip'); FX.ring(a.x, a.y, a.z, 1.4, '#ffffff', .35); }
  on_ft(s, [i, k]) { const b = this.C.m[i].bl[k]; if (b.off === undefined) { b.off = this.simT; if (this.close(this.A[s])) A.play('crack'); } }
  on_lt(s, [i, k]) { const b = this.C.m[i].bl[k]; if (!b.lit) { b.lit = 1; if (this.close(this.A[s])) A.play('coin'); } }
  on_db(s, [i, k]) { const b = this.C.m[i].bl[k]; if (b.off === undefined) { b.off = this.simT; if (this.close(this.A[s])) A.play('punch'); FX.burst(b.x, 1.2, -b.p, 14, { col: ['#ffffff', b.i % 2 ? this.map.pal.a[0] : this.map.pal.a[1]], sp: 5, s: .28, k: 1, life: .6 }); } }
  on_bk(s) { const a = this.A[s]; if (this.close(a)) A.play('bonk'); if (this.isMe(s)) FX.pop(a.x, 2, a.z, 'ゴン！', '#ffb0a0', .8); }
  on_dr(s) { const a = this.A[s]; if (this.close(a)) A.play('splash'); if (K.TH[this.th].out) FX.splash(a.x, -4.6, a.z, this.th === 'lava' ? '#ffb04a' : '#d8f4ff'); else FX.smoke(a.x, -4, a.z, 5); }
  on_go(s, [t]) { const a = this.A[s], n = this.W.fn.filter(v => v).length; a.fn = t; if (this.host && !this.W.fn[s]) { this.W.fn[s] = t; if (!this.W.ft) this.W.ft = t; } FX.confetti(a.x, a.y + 1, a.z, 30, 1.6); A.play(this.isMe(s) ? 'big' : 'coin'); if (this.isMe(s)) H.banner((n + (this.W.fn[s] && !this.host ? 0 : 1)) + '位で ゴール！', 'good', 2200); else H.log(this.nm(s) + ' がゴール！', this.col(s)); }
  on_pd(s) { const a = this.A[s]; FX.smoke(a.x, a.y + .3, a.z, 6); if (this.close(a)) A.play('pop'); }
  close(a) { const m = this.A[this.me] || this.A[this.slots[0]]; return Math.hypot(a.x - m.x, a.z - m.z) < 16; }
  hostStep() { const W = this.W; if (this.slots.every(s => W.fn[s])) { if (!this.eT) this.eT = this.simT + 1.6; if (this.simT > this.eT) this.done(); } else if (W.ft && this.simT > W.ft + 20) this.done(); }
  timeUp() { this.done(); }
  done() {
    const W = this.W, v = [0, 0, 0, 0]; for (const s of this.slots) v[s] = W.fn[s] ? U.q(2000 - W.fn[s] * 10) : Math.floor(this.prog(this.A[s]) * 99); const ord = this.slots.slice().sort((a, b) => v[b] - v[a]); let T; if (this.team) { T = [0, 0]; ord.forEach((s, i) => { T[this.cfg.tm[s]] += [5, 3, 2, 1][i]; }); } this.finish(v, W.ft ? '1位のタイム ' + W.ft.toFixed(1) + '秒' : 'だれもゴールできなかった！', T);
  }
  teamSc() { const T = [0, 0]; if (this.simT < 0) return T; this.rk.forEach((s, i) => { if (this.cfg.pl[s]) T[this.cfg.tm[s]] += [5, 3, 2, 1][i]; }); return T; }

  /* ---- CPU ---- */
  bot(a, b, h) {
    if (a.fn || a.rs > 0) return {}; const C = this.C, t = this.simT, p = -a.z, lv = this.lv; if (b.ln === undefined) { b.ln = U.rr(-2, 2); b.lt = 0; b.mp = p; b.mt = t; b.hs = 0; } if (t > b.lt) { b.lt = t + U.rr(1.5, 4); b.ln = U.rr(-2.4, 2.4); b.er = Math.random() < [.42, .2, .06][lv]; if (Math.random() < [.3, .14, .04][lv]) b.hs = t + U.rr(.2, .7); }
    if (p > b.mp + .6) { b.mp = p; b.mt = t; } const stuck = t - b.mt; const M = C.m[C.idx(p + .55)], q = p - M.p0, r = M.ai ? M.ai(a, b, t, q, this) : {}; let tx = r.x === undefined ? b.ln : r.x, go = r.y !== undefined ? r.y : r.stop && !b.er ? 0 : 1, jump = false, dive = false;
    if (stuck > 3.5) { tx = Math.sin(t * 2.3 + a.s) * 2; if (stuck > 5.5) { b.mt = t - 1; jump = true; } }
    const v = SP * .95, off = Math.abs(tx - a.x);
    if (a.gr) {
      const f0 = C.floor(a.x, p + .72, a.y, t + .1); if (r.sq && off > .55 && go) { const wl = this.ahead(a.x, p, a.y, t, 1.5); if (wl || !C.floor(a.x, p + 1.3, a.y, t)) go = 0; }
      if (!f0 && r.y === undefined) { const lx = r.lx === undefined ? U.lerp(a.x, tx, .6) : U.lerp(a.x, r.lx, .5); if (C.floor(tx, p + .8, a.y, t) && off > .3) go = 0; else { let ok = false; for (const d of [1.9, 2.7, 3.5, 4.1]) { const g = C.floor(lx, p + d, a.y + .7, t + d / v); if (g && g.y < a.y + .8) ok = true; } if ((ok && !r.wait) || stuck > 4) { jump = true; this.C.near(p, m => { for (const z of m.hz || []) if (z.t === 'bar' && z.p > p + 1.5 && z.p - p < 5.6 && !b.er) { const th = (t + .52) * z.w + z.a, dx = a.x * .6 - z.x, dz = z.p - p - 2.9; for (const s of z.one ? [1] : [1, -1]) { const c = Math.cos(th) * s, k = Math.sin(th) * s; if (dx * c + dz * k > 0 && Math.abs(-dx * k + dz * c) < 1.15) { jump = false; go = 0; } } } }); } else go = 0; } }
      const wl = this.ahead(a.x, p, a.y, t, .95); if (wl && wl.y - a.y < 1.25 && wl.b.k !== 'door' && !r.nj) jump = true;
      this.C.near(p, m => { for (const z of m.hz || []) if (z.t === 'bar') { let nz = p + go * v * .24, nx = a.x; const fb = a.fb; if (fb && fb.rd) { const w = fb.v * .24, ox = a.x - fb.x, oz = a.z + fb.p; nx -= oz * w; nz -= ox * w; } const d = Math.hypot(nx - z.x, nz - z.p); if (d > z.L + .5) continue; const th = (t + .24) * z.w + z.a, dx = nx - z.x, dz = -(nz - z.p); for (const s of z.one ? [1] : [1, -1]) { const c = Math.cos(th) * s, k = Math.sin(th) * s, al = dx * c + dz * k, e = -dx * k + dz * c; if (al > .2 && al < z.L + .4 && Math.abs(e) < .95 && !b.er) jump = true; } if (Math.abs(z.p - p) < 2 && Math.abs(a.x) < 1 && z.p > p - .2) tx = a.x < 0 ? -1.7 : 1.7; } else if (z.t === 'ham' && z.p > p + .5 && z.p < p + 2.5 && !b.er) { const T = (z.p - p) / v; let bad = false; for (const d of [-.12, .05, .2]) if (Math.abs(ham(z, t + T + d)[0] - a.x) < 1.35) bad = true; if (bad && z.p - p < 2.1) go = z.p - p < 1.35 ? -.5 : 0; } });
    } else if (a.vy < 0 && !C.floor(a.x, p + .5, a.y, t) && a.y > -.4 && a.dc <= 0 && !C.floor(a.x, p + 1.2, a.y + 1, t) && C.floor(a.x, p + 2.6, a.y + 1, t) && lv > 0 && !r.nd) dive = true;
    if (t < b.hs) go = 0; const k = [.84, .93, 1][lv]; return { x: U.clamp((tx - a.x) * 1.5, -1, 1) * (go ? .8 : 1), y: go * k, ap: jump, bp: dive };
  }
  ahead(x, p, y, t, d) { let g = null; this.C.near(p, M => { for (const b of M.bl) { if (b.rd || b.off !== undefined) continue; const o = b.mv ? b.mv(t) : Z3, Y = b.y + o[1]; if (Y < y + STEP || Y - b.h > y + 1) continue; if (Math.abs(x - b.x - o[0]) < b.w + .3 && b.p - b.d > p && b.p - b.d < p + d + BR) g = { y: Y, b }; } }); return g; }
  packX(a) { return [(a.gr ? 1 : 0) | (a.dv > 0 ? 2 : 0) | (a.tb > 0 ? 4 : 0) | (a.rs > 0 ? 8 : 0), a.fn || 0]; }
  unpackX(a, r, i) { const f = r[i]; a.gr = !!(f & 1); a.dv = f & 2 ? .2 : 0; a.tb = f & 4 ? .2 : 0; a.rs = f & 8 ? .2 : 0; a.fn = r[i + 1]; if (a.gr) a.mxp = Math.max(a.mxp, -a.z); }

  /* ---- 絵 ---- */
  build() {
    const C = this.C, P = this.map.pal, th = K.TH[this.th], N0 = { r: 0 }; const G = []; const add = (p, f) => { const k = Math.max(0, Math.floor(p / 28)); (G[k] = G[k] || []).push(f); };
    this.st = R.makeStatic(() => { R.noShadow(1); if (th.out) R.at('plane', 0, -5, -C.L / 2, 260, 1, C.L + 220, th.out[0], { p: th.out[2], c2: th.out[1], s: th.out[3] * .8 }); R.noShadow(0); });
    const rail = (p0, p1) => { const n = Math.max(1, Math.round((p1 - p0) / 2.1)); for (const k of [-1, 1]) for (let i = 0; i < n; i++) { const a = U.lerp(p0, p1, i / n), b = U.lerp(p0, p1, (i + 1) / n); R.limb(k * (HW + .14), .2, -a - .06, k * (HW + .14), .2, -b + .06, .24, i % 2 ? P.a[0] : '#fffaf0', { g: .5 }, 'cap'); } };
    for (const M of C.m) add(M.p0, () => {
      if (M.rail) rail(M.p0, M.p0 + M.len);
      for (const b of M.bl) {
        if (b.k === 'foam') { const c = b.i % 2 ? P.a[0] : P.a[1]; R.at('rbox', b.x, b.y - b.h / 2, -b.p, b.w * 2, b.h, b.d * 2, c, { p: 10, c2: R.mix(c, '#ffffff', .35), s: .7, g: .4 }); if (!b.big) R.at('rbox', b.x, b.y - .03, -b.p, b.w * 2 + .06, .12, b.d * 2 + .08, '#fffaf0'); }
        else if (!b.k || b.k === 'belt') { const s = b.f ? P.f : P.s, ic = b.ic; R.at('box', b.x, b.y - b.h / 2, -b.p, b.w * 2, b.h, b.d * 2, P.sd, { p: 2, c2: R.mul(P.sd, .86), s: 1 }); if (b.k !== 'belt') R.at('plane', b.x, b.y + .006, -b.p, b.w * 2, 1, b.d * 2, ic ? '#e4f6ff' : s[0], { p: ic ? 4 : b.f ? 11 : s[2], c2: ic ? '#a8daf6' : s[1], s: ic ? .9 : b.f ? .8 : s[3], g: ic ? 1 : 0, ns: true }); if (!M.rail) for (const k of [-1, 1]) R.limb(b.x + k * b.w, b.y - .06, -(b.p - b.d), b.x + k * b.w, b.y - .06, -(b.p + b.d), .13, k < 0 ? P.a[0] : P.a[1], { g: .5 }, 'cyll'); }
        else if (b.k === 'beam') { R.at('rbox', b.x, -.25, -b.p, b.w * 2, .5, b.d * 2, b.i === 1 ? P.a[0] : P.a[1], { p: 2, c2: '#fffaf0', s: .5 }); }
      }
      for (const z of M.hz || []) if (z.t === 'ham') { const c = P.a[0]; for (const k of [-1, 1]) { R.limb(k * 3.9, -4.6, -z.p, k * 3.5, 5.7, -z.p, .17, '#fffaf0', { p: 18, c2: c, s: 1.2 }, 'cyll'); } R.limb(-3.6, 5.7, -z.p, 3.6, 5.7, -z.p, .2, c, null, 'cyll'); }
        else if (z.t === 'press') { if (z.x === 0) { for (const k of [-1, 1]) R.at('rbox', k * (HW + .5), 3, -z.p, .55, 7, .9, '#7f8798', { p: 9, c2: '#6a7284', s: 1 }); R.at('rbox', 0, 6.5, -z.p, HW * 2 + 1.6, .7, 1.1, '#7f8798', { p: 9, c2: '#6a7284', s: 1 }); } }
        else if (z.t === 'glove') { R.at('rbox', z.sd * (HW + 1), .85, -z.p, 1.1, 1.7, 1.5, '#8a93a8', { p: 9, c2: '#747d94', s: 1.2 }); }
      if (M.wind) for (const k of [-1, 1]) for (const q of [3.5, 10.5]) { R.limb(k * 5.4, -4.6, -M.p0 - q, k * 5.4, 1.4, -M.p0 - q, .22, '#fffaf0', null, 'cyll'); }
      if (M.cp && M.i) TW.Prizes.checkpoint(HW,-M.p0-1);
    });
    /* まわりの飾り */
    const r = U.rng(this.cfg.seed % 97 + 3), L = th.ob; for (let i = 0, p = -8; p < C.L + 46; p += 5.4, i++) for (const k of [-1, 1]) { const o = L[(i * 2 + (k > 0 ? 1 : 0)) % L.length], s = o[1] * r.range(1.5, 2.3), x = k * r.range(11, 19), z = -p + r.range(-2, 2), y = th.out ? -5 : -6 + r.range(-1, 2.5), i0 = i; add(p, () => { R.save(); R.move(0, y, 0); if (th.isle || !th.out) R.at('dome', x, -.25, z, 2 * s, .8, 1.8 * s, R.mul(th.fld[0], .94)); K.O[o[0]](x, z, s, i0, o[2]); R.restore(); }); }
    /* スタートとゴールの門 */
    for (const [p, c] of [[4.4, P.a[1]], [C.goal, P.a[0]]]) add(p, () => { R.save(); R.move(0,0,-p); TW.Prizes.gate(HW+.3,6.7,c,false); R.restore(); for (const k of [-1, 1]) { R.limb(k * (HW + .3), -.2, -p, k * (HW + .3), 6.5, -p, .3, c, { p: 18, c2: '#fffaf0', s: 1.1 }, 'cyl'); R.at('sph', k * (HW + .3), 7.3, -p, .5, .5, .5, '#ffc21a', { g: 1 }); } R.at('rbox', 0, 6.7, -p, HW * 2 + .8, 1.15, .4, c); });
    add(C.goal, () => { for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) R.at('box', -HW + (i + .5) * HW / 6, .012, -C.goal - .3 + j * .6, HW / 6, .02, .6, (i + j) % 2 ? '#2a2033' : '#ffffff', N0);
    for (let i = 0; i < 3; i++) { const x = [0, -2.6, 2.6][i], y = [1.1, .75, .5][i]; R.at('rbox', x, y / 2, -C.goal - 11.4, 2.4, y, 1.6, ['#ffd23f', '#d5dbe8', '#e0a070'][i], { g: .5 }); } }); if (th.lan) for (let p = 6; p < C.L; p += 16) add(p, () => { for (const k of [-1, 1]) R.limb(k * 7, -5, -p, k * 7, 9, -p, .12, '#4b3a33', null, 'cyll'); Mo.lanternLine([-7, 8.9, -p], [7, 8.9, -p], 7, ['#ffb347', '#ff6b52', '#ffd86b'], .9, 1.4); });
    this.gs = []; G.forEach((L, k) => { if (L) this.gs.push({ k, s: R.makeStatic(() => L.forEach(f => f())) }); });
  }
  dispose() { (this.gs || []).forEach(g => R.freeStatic(g.s)); }
  foc() { return this.A[this.me] || this.A[this.slots[0]]; }
  camera(dt) {
    const a = this.foc(), t = this.t, fin = a.fn && t > a.fn + .9; const ty = Math.max(-.5, a.rs > 0 ? 0 : a.gr ? a.y : Math.min(a.y, this.cy + 1.1)); if (!this.ci || Math.abs(a.z - this.cz) > 14) { this.ci = 1; this.cx = a.x; this.cz = a.z; this.cy = ty; } this.cx = U.damp(this.cx, a.x, 6, dt); this.cz = a.rs > 0 ? this.cz : U.damp(this.cz, a.z, 13, dt); this.cy = U.damp(this.cy, ty, 5, dt);
    this.fk = U.damp(this.fk || 0, fin || this.W.ov ? 1 : 0, 2.6, dt); const f = this.fk, G = this.C.goal, x = this.cx, z = this.cz, y = this.cy, L = (p, q) => U.lerp(p, q, U.smooth(0, 1, f)); let eye = [L(x * .72, 2.6), L(y + 4.5, 3.2), L(z + 7.4, -G - 20)], at = [L(x * .86, .9), L(y + .75, 1.3), L(z - 4.6, -G - 10)];
    if (t < 0 && t > -90) { const q = 1 - U.smooth(-3.6, -.5, t); eye = [eye[0] + q * 6, eye[1] + q * 1.2, U.lerp(eye[2], z - 9, q)]; at = [at[0], at[1], U.lerp(at[2], z, q)]; } this.env.sh = [at[0] * .5, 0, U.lerp(z - 3.6, -G - 10, f), 12.5]; R.env.sh = this.env.sh; return { eye, at, fov: 52, near: .3, far: 170 };
  }
  draw(dt) {
    const C = this.C, P = this.map.pal, t = this.simT, cp = -this.cz, N = { r: 0 }; R.drawStatic(this.st); for (const g of this.gs) if (g.k * 28 < cp + 84 && g.k * 28 + 46 > cp - (this.fk > .1 ? 60 : 9)) R.drawStatic(g.s); K.fall(this.th, dt, 10, this.cz - 16, this.cz + 3); this.env.sh && (R.env.sh = this.env.sh);
    for (const M of C.m) {
      if (M.p0 > cp + 62 || M.p0 + M.len < cp - (this.fk > .1 ? 40 : 9)) continue; const far = M.p0 > cp + 34;
      for (const b of M.bl) {
        const o = b.mv ? b.mv(t) : Z3, x = b.x + o[0], z = -b.p - o[2], y = b.y + o[1];
        if (b.k === 'mv') { R.at('rbox', x, y - .25, z, b.w * 2, .5, b.d * 2, P.a[1], { p: 2, c2: '#fffaf0', s: .7 }); R.at('plane', x, y + .01, z, b.w * 1.7, 1, b.d * 1.6, '#fffaf0', { ns: true }); R.at('cyll', x, y - .9, z, .2, .5, .2, '#8f97a8'); R.limb(-4.4, y - .9, z, 4.4, y - .9, z, .08, '#8f97a8', N, 'cyll'); }
        else if (b.k === 'tile') { const e = b.off === undefined ? 0 : t - b.off, dy = e > .1 ? -(e - .1) * (e - .1) * 14 : 0; if (dy < -8) continue; const c = b.lit ? '#8be08a' : e ? '#ff8a7a' : (b.i + b.j) % 2 ? P.a[0] : P.a[1]; R.at('rbox', x + (e && e < .12 ? Math.sin(t * 90) * .05 : 0), y - .2 + dy, z, b.w * 2, .4, b.d * 2, c, { g: .5, e: b.lit ? .25 : 0 }); if (!e) { R.save(); R.move(x, .02, z); R.rx(-1.5708); R.decal(R.label(b.lit ? '○' : '？', { w: 128, fs: 100, c: '#fffaf0' }), .9, .9, .92); R.restore(); } }
        else if (b.k === 'door') { if (b.p < cp - .9 && cp - b.p < 9) continue; const c = b.i % 2 ? P.a[0] : P.a[1], e = b.off === undefined ? 0 : Math.min(1, (t - b.off) * 3.4); if (e >= 1) { if (!far) R.at('rbox', x, .07, z - 1.25, b.w * 1.9, .12, 2.3, c); } else { R.save(); R.move(x, 0, z); R.rx(-e * 1.5); R.at('rbox', 0, 1.2, 0, b.w * 1.94, 2.4, .2, c, { g: .3 }); R.at('rbox', 0, 1.25, .1, b.w * 1.4, 1.8, .06, R.mix(c, '#ffffff', .3), N); R.at('sphl', b.w * .6, 1.1, .2, .1, .1, .1, '#ffe08a', { g: 1 }); R.restore(); } if (b.i === 0) { for (let i = 0; i <= 4; i++) R.at('rbox', -HW + i * HW / 2, 1.35, z, .16, 2.7, .42, '#fffaf0'); R.at('rbox', 0, 2.72, z, HW * 2 + .3, .3, .5, '#fffaf0'); } }
        else if (b.k === 'belt') { const s = b.v > 0; R.at('box', x, y - .02, z, b.w * 2 - .06, .06, b.d * 2, s ? '#3fbf8f' : '#e8665a', { p: 9, c2: s ? '#36aa7e' : '#d25548', s: 1, ns: true }); for (let i = 0; i < 4; i++) { const u = mod(i / 4 + b.v * t / (b.d * 2), 1) * 2 - 1; R.save(); R.move(x, y + .03, z - u * b.d); R.ry(s ? Math.PI : 0); R.at('chev', 0, 0, 0, 1.1, .01, .8, '#ffffff', { a: .85 * Math.min(1, (1 - Math.abs(u)) * 5), r: 0, e: .4 }); R.restore(); } }
        else if (b.k === 'disc') { R.save(); R.move(x, y, z); R.ry(-b.v * t); R.at('cyl', 0, -.5, 0, b.rd, .5, b.rd, P.a[0], { p: 13, c2: '#fffaf0', s: 7 }); R.at('disc', 0, .008, 0, b.rd * .96, 1, b.rd * .96, '#fffaf0', { ns: true }); for (let i = 0; i < 6; i++) { R.save(); R.ry(i * U.TAU / 6); R.at('box', 0, .012, b.rd * .5, b.rd * .24, .012, b.rd * .86, i % 2 ? P.a[0] : P.a[1], { r: 0, ns: true }); R.restore(); } R.restore(); R.at('cyll', x, y - 5, z, .5, 4.6, .5, '#8f97a8'); }
        else if (b.k === 'gate') { R.at('rbox', x, y - b.h / 2, z, b.w * 2, b.h, b.d * 2, b.i ? P.a[0] : P.a[1], { p: 10, c2: '#fffaf0', s: .9 }); R.at('box', x, .015, z, b.w * 2, .02, b.d * 2 + .24, '#4d4358', N); }
        else if (b.k === 'tramp') { let q = 0; for (const a of this.A) if (a && Math.abs(a.x - b.x) < 1 && Math.abs(-a.z - b.p) < 1 && a.vy > 6 && a.y < 2) q = .16; R.at('torus', x, .16, z, 1.0, .9, 1.0, P.a[0], { p: 13, c2: '#fffaf0', s: 6 }); R.at('disc', x, .2 + q, z, .86, 1, .86, '#3f4a78', { p: 11, c2: '#5a66a0', s: 4 }); R.save(); R.move(x, .24 + q, z); R.ry(Math.PI); R.at('chev', 0, 0, 0, .8, .01, .6, '#ffe14a', { e: .8, r: 0 }); R.restore(); }
      }
      if (M.wind) { const w = M.wind(t); for (const k of [-1, 1]) for (const q of [3.5, 10.5]) Mo.pinwheel(k * 5.4, 1.6, -M.p0 - q, 1.25, t * w * 3, [P.a[0], '#fffaf0', P.a[1], '#fffaf0'], k < 0 ? 1.2 : -1.2); if (Math.random() < dt * 22 && Math.abs(w) > 1.2) FX.add({ x: -Math.sign(w) * 4, y: U.rr(.3, 1.8), z: -M.p0 - U.rr(0, M.len), vx: w * 3.4, life: .8, s0: .12, s1: .5, asp: 4, col: '#ffffff', k: 4, a: .6 }); }
      for (const z of M.hz || []) {
        if (z.t !== 'bar' && z.t !== 'ball' && z.p < cp - 1.1 && z.p > cp - 9.5) continue; /* 通りすぎたしかけは、カメラの前に来るので描かない */
        if (z.t === 'bar') { const th = t * z.w + z.a; R.save(); R.move(z.x, 0, -z.p); R.at('rcyl', 0, 0, 0, .5, 1.15, .5, P.a[1], { p: 18, c2: '#fffaf0', s: 3 }); R.at('sph', 0, 1.25, 0, .42, .32, .42, '#ffc21a', { g: 1 }); R.ry(-th); for (const s of z.one ? [1] : [-1, 1]) R.limb(s * .4, .46, 0, s * z.L, .46, 0, .2, P.a[0], { p: 15, c2: '#fffaf0', s: 1.3, g: .5 }); R.restore(); }
        else if (z.t === 'ham') { const q = ham(z, t); R.limb(0, 5.6, -z.p, q[0], q[1], -z.p, .09, '#8f97a8', null, 'cyll'); R.save(); R.move(q[0], q[1], -z.p); R.rz(Math.atan2(q[0], 5.6 - q[1])); R.rz(Math.PI / 2); R.at('rcyl', 0, -.86, 0, .72, 1.72, .72, P.a[0], { p: 18, c2: '#fffaf0', s: 1.4, g: .5 }); R.restore(); }
        else if (z.t === 'ball') { for (const b of balls(z, t)) { const s = .95 * b.s, bz = -(M.p0 + b.q); R.save(); R.move(b.x, s + b.y, bz); R.rx(-b.q / .95 * -1); if (this.th === 'snow') R.at('sph', 0, 0, 0, s, s, s, '#ffffff', { p: 14, c2: '#d5e8f8' }); else R.at('sph', 0, 0, 0, s, s, s, b.k % 2 ? P.a[0] : P.a[1], { p: 13, c2: '#fffaf0', s: 4, g: .7 }); R.restore(); } for (const x of [-2.4, 0, 2.4]) R.at('disc', x, .02, -(M.p0 + .35), 1, 1, .5, '#4d4358', N); }
        else if (z.t === 'glove') { const e = glove(z, t), x = z.sd * (HW + .35 - e * 5.3), zz = -z.p; R.limb(z.sd * (HW + .6), .85, zz, x + z.sd * .3, .85, zz, .16, '#cfd6e4', { p: 15, c2: '#8f97a8', s: 5 }, 'cyll'); R.save(); R.move(x, .85, zz); R.at('sph', 0, 0, 0, .58, .56, .54, '#e8332e', { g: .9 }); R.at('sphl', -z.sd * .1, .3, .34, .26, .22, .2, '#e8332e', { g: .9 }); R.save(); R.move(z.sd * .5, 0, 0); R.rz(1.5708); R.at('rcyl', 0, -.12, 0, .42, .3, .42, '#fffaf0'); R.restore(); R.restore(); R.at('box', 0, .012, zz, HW * 1.9, .014, .16, '#ff8a7a', { r: 0, a: .5 }); }
        else if (z.t === 'press') { const y = press(z, t), zz = -z.p; R.at('rbox', z.x, y + .7, zz, z.w * 2, 1.4, z.w * 2, P.a[0], { p: 10, c2: '#fffaf0', s: .8 }); R.at('rbox', z.x, y + .1, zz, z.w * 2.06, .2, z.w * 2.06, '#5b5264'); R.at('cyll', z.x, y + 1.3, zz, .22, Math.max(.1, 5 - y), .22, '#cfd6e4'); R.at('plane', z.x, .012, zz, z.w * 2, 1, z.w * 2, '#ff6a5a', { a: .28 + (y < 2.8 && y !== 2.7 ? .3 : 0), r: 0 }); if (y < .02 && z.pv >= .02 && Math.abs(zz - this.cz) < 14) { FX.dust(z.x - 1, 0, zz); FX.dust(z.x + 1, 0, zz); A.play('hit'); } z.pv = y; }
      }
    }
    for (const [p, tx] of [[4.4, 'スタート'], [C.goal, 'ゴール']]) if (Math.abs(p - cp) < 70) { R.save(); R.move(0, 6.7, -p + .22); R.decal(R.label(tx, { c: '#ffffff', o: '#2a2033', fs: 100 }), 4.4, 1.1); R.restore(); }
    for (const s of this.slots) { const a = this.A[s]; if (a.rs > 0) continue; const air = !a.gr, tb = a.tb > 0 && a.sq <= 0; a.ro = tb ? a.ro + dt * 11 : 0; this.ringOf(a, Math.max(0, a.gr ? a.y : (C.floor(a.x, -a.z, a.y + .3, t) || { y: -9 }).y)); this.animal(a, { air: air && a.dv <= 0 ? 1 : 0, roll: tb ? a.ro : 0, pitch: a.dv > 0 ? 1.25 : 0, sq: a.sq > 0 ? .3 : 1, push: a.dv > 0 ? 1 : 0, eye: tb || a.sq > 0 ? 'x' : a.fn ? 'h' : undefined, cheer: a.fn ? 1 : 0, mouth: air ? 'o' : undefined }); this.tag(a); }
  }
  scText(s) { const f = this.W.fn[s] || this.A[s].fn; return f ? f.toFixed(1) : Math.floor(this.prog(this.A[s]) * 100) + '%'; }
  hud() {
    const L = this.slots.slice().sort((p, q) => { const a = this.W.fn[p] || this.A[p].fn, b = this.W.fn[q] || this.A[q].fn; return a && b ? a - b : a ? -1 : b ? 1 : this.A[p].z - this.A[q].z; }); this.rk = L.concat([0, 1, 2, 3].filter(s => !L.includes(s)));
    this.mk.forEach(e => { const s = +e.dataset.s, k = (this.prog(this.A[s]) * 100).toFixed(1); if (e._v !== k) { e._v = k; e.style.left = k + '%'; } const t = Mo.SP[this.who(s).sp].e; if (e._t !== t) { e._t = t; e.innerHTML = t; } const m = this.isMe(s); if (m) this.ribbon.style.setProperty('--finish', k + '%'); if (e._m !== m) { e._m = m; e.className = m ? 'me' : ''; } });
    const W = this.W; this.timerTxt = W.ov ? '' : W.ft ? 'あと' + Math.max(0, Math.ceil(W.ft + 20 - this.t)) : this.t < 0 ? '' : this.t.toFixed(0) + '秒'; if (W.ft && !this.bn) { this.bn = 1; if (!this.W.fn[this.me] && !this.slots.every(s => W.fn[s])) H.banner('あと20秒で しめきり！', 'bad sub', 1800); }
  }
}
TW.def({ id: 'race', n: 'どたばた障害物レース', sub: 'しかけだらけの道をかけぬける', cols: ['#ff7a4a', '#ffd23f'], orient: 'land', dur: 110, bgm: 'dash', mapd: MAPS, mapL: 'コース', cls: Race, score: v => v >= 800 ? ((2000 - v) / 10).toFixed(1) + '秒' : v + '%まで',
  rule: t => ['回る棒、ゆれるハンマー、にせもののとびら…しかけだらけの道を走ってゴールをめざす', '落ちても、少し手前からすぐやり直せる', t ? '1位から順に <b>5・3・2・1点</b>。2人の合計が多いチームの勝ち' : 'だれかがゴールしたら <b>あと20秒</b> でしめきり'],
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', '走る'], [m ? 'A' : 'スペース', 'ジャンプ', 'A'], [m ? 'B' : 'K', 'とびこみ(遠くへ・相手にぶつかる)', 'B']], pad: () => ['stick', 'ジャンプ', 'とびこみ'] });
})();
