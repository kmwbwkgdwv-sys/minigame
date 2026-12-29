/* fps-map.js — FPS のマップ・当たり判定・CPUの道さがし
 *  物は ぜんぶ「箱(半分のはば w,d と 高さ y0〜y1)」か「円柱(rd)」。階段も 低い箱を ならべたもの。
 *  マップは 半分だけ書いて、まん中を軸に 180度まわした形を もう半分に置く(どちらのチームも 同じ条件になる) */
(function () {
'use strict';
const TW = window.TW, U = TW.U;
const STEP = .46, BODY = 1.55, CR = .36;
/* 飾りの当たり判定 [半径, 高さ]。ここに無い飾りは かべの外に置く */
const DH = { palm: [.3, 3.4], toro: [.42, 1.9], bamboo: [.5, 3.6], andon: [.32, 1.12], snowman: [.6, 1.7], crystal: [.5, 1.6], buoy: [.62, .85] };

class World {
  constructor(def, any) { if (any) return; /* 広いマップ(js/wide)は 中身だけ 借りる */
    this.S = []; this.pits = []; this.pads = []; this.guns = []; this.sp = [[], []]; this.mid = []; this.deco = []; this.X = def.X || 17; this.Z = def.Z || 13; this.gr = def.gr || 22; this.jv = def.jv || 8; this.def = def;
    const T = k => ({ k, box: (x, z, w, d, h, t, o) => this.add(x * k, z * k, w, d, h, t, Object.assign({ m: k }, o)), cyl: (x, z, r, h, t, o) => this.add(x * k, z * k, r, r, h, t, Object.assign({ rd: r, m: k }, o)),
      /* 階段。(x,z)=まん中 w=はばの半分 L=長さ h=高さ dir=のぼる向き 'x+','x-','z+','z-' */
      stair: (x, z, w, L, h, dir, t = 'stair', y = 0) => { const n = Math.max(2, Math.ceil(h / .34)), ax = dir[0] === 'x', sg = (dir[1] === '+' ? 1 : -1) * k; for (let i = 0; i < n; i++) { const c = ((i + .5) / n - .5) * L * sg, l = L / n / 2; this.add(x * k + (ax ? c : 0), z * k + (ax ? 0 : c), ax ? l : w, ax ? w : l, h * (i + 1) / n, t, { y, m: k, st: 1 }); } },
      pit: (x, z, w, d) => this.pits.push({ x: x * k, z: z * k, w, d }), pad: (x, z, v, dx = 0, dz = 0, y = 0) => this.pads.push({ x: x * k, z: z * k, y, v, dx: dx * k, dz: dz * k, r: .95 }),
      gun: (x, z, w, y = 0) => this.guns.push({ x: x * k, z: z * k, y, w }), sp: (x, z) => this.sp[k > 0 ? 0 : 1].push([x * k, z * k]), mid: (x, z) => this.mid.push([x * k, z * k]), deco: (t, x, z, s = 1, o) => { this.deco.push(Object.assign({ t, x: x * k, z: z * k, s, m: k }, o)); const q = DH[t]; if (q) this.add(x * k, z * k, q[0] * s, q[0] * s, q[1] * s, 'dk', { rd: q[0] * s, m: k }); } });
    def.half(T(1)); def.half(T(-1)); if (def.one) def.one(T(1));
    const X = this.X, Z = this.Z; for (const [x, z, w, d] of [[0, -Z - .5, X + 1, .5], [0, Z + .5, X + 1, .5], [-X - .5, 0, .5, Z + 1], [X + .5, 0, .5, Z + 1]]) this.S.push({ x, z, w, d, y0: -3, y1: 14, t: 'edge', edge: 1 });
    this.hash(); this.nav();
  }
  add(x, z, w, d, h, t, o = {}) { const y = o.y || 0, s = Object.assign({}, o, { x, z, w, d, y0: y, y1: y + h, t }); this.S.push(s); return s; }
  /* 近くの物だけを しらべるための 2mごとの表 */
  hash() { this.G = new Map(); this.S.forEach(s => { const m = .6; for (let i = Math.floor((s.x - s.w - m) / 2); i <= Math.floor((s.x + s.w + m) / 2); i++) for (let j = Math.floor((s.z - s.d - m) / 2); j <= Math.floor((s.z + s.d + m) / 2); j++) { const k = i * 1000 + j; let a = this.G.get(k); if (!a) this.G.set(k, a = []); a.push(s); } }); this.E = []; }
  near(x, z) { return this.G.get(Math.floor(x / 2) * 1000 + Math.floor(z / 2)) || this.E; }
  inPit(x, z, m = 0) { for (const p of this.pits) if (Math.abs(x - p.x) < p.w - m && Math.abs(z - p.z) < p.d - m) return true; return false; }
  over(s, x, z, m) { const X = x - s.x, Z = z - s.z; return s.rd ? X * X + Z * Z < (s.rd + m) * (s.rd + m) : Math.abs(X) < s.w + m && Math.abs(Z) < s.d + m; }
  /* 足もとの高さ。無ければ -99 */
  ground(x, z, y) { let g = this.inPit(x, z, .1) ? -99 : 0; if (g > y + STEP) g = -99; for (const s of this.near(x, z)) if (!s.edge && s.y1 > g && s.y1 <= y + STEP && this.over(s, x, z, .14)) g = s.y1; return g; }
  /* かべに めりこまない */
  push(a) { for (const s of this.near(a.x, a.z)) { if (a.y >= s.y1 - STEP || a.y + BODY <= s.y0) continue; const X = a.x - s.x, Z = a.z - s.z; if (s.rd) { const d = Math.hypot(X, Z), m = s.rd + CR; if (d < m) { const u = d > .001 ? X / d : 1, v = d > .001 ? Z / d : 0; a.x = s.x + u * m; a.z = s.z + v * m; } continue; } const w = s.w + CR, d = s.d + CR; if (Math.abs(X) >= w || Math.abs(Z) >= d) continue; if (w - Math.abs(X) < d - Math.abs(Z)) a.x = s.x + (X < 0 ? -w : w); else a.z = s.z + (Z < 0 ? -d : d); } }
  /* 頭の上に ぶつかる高さ */
  roof(x, z, y) { let r = 99; for (const s of this.near(x, z)) if (s.y0 > y + .6 && s.y0 < r && this.over(s, x, z, .2)) r = s.y0; return r; }
  /* 弾・視線。いちばん近い物までの長さと、その面の向き */
  ray(ox, oy, oz, dx, dy, dz, max = 80, cam) { /* cam: カメラ用。いちばん外の かべは すりぬける */
    let t = max, h = null, nx = 0, ny = 0, nz = 0; if (dy < -1e-6) { const q = -oy / dy; if (q > 0 && q < t && !this.inPit(ox + dx * q, oz + dz * q)) { t = q; h = 'floor'; ny = 1; } }
    for (const s of this.S) {
      if (s.nb || (cam && s.edge)) continue; if (s.rd) { const X = ox - s.x, Z = oz - s.z, A = dx * dx + dz * dz, B = X * dx + Z * dz, C = X * X + Z * Z - s.rd * s.rd; if (C > 0 && (B > 0 || A < 1e-9)) continue; const D = B * B - A * C; if (D < 0) continue; let q = (-B - Math.sqrt(D)) / A, y = oy + dy * q, top = false; if (q < 0 || y > s.y1) { if (dy < 0 && oy > s.y1) { q = (s.y1 - oy) / dy; const x = X + dx * q, z = Z + dz * q; if (x * x + z * z > s.rd * s.rd) continue; top = true; } else continue; } else if (y < s.y0) continue; if (q > 0 && q < t) { t = q; h = s; if (top) { nx = nz = 0; ny = 1; } else { nx = (X + dx * q) / s.rd; nz = (Z + dz * q) / s.rd; ny = 0; } } continue; }
      let a = 0, b = t, m = -1, sg = 0, ok = true; for (let k = 0; k < 3; k++) { const o = k ? k > 1 ? oz : oy : ox, d = k ? k > 1 ? dz : dy : dx, lo = k ? k > 1 ? s.z - s.d : s.y0 : s.x - s.w, hi = k ? k > 1 ? s.z + s.d : s.y1 : s.x + s.w; if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { ok = false; break; } continue; } let p = (lo - o) / d, q = (hi - o) / d, g = -1; if (p > q) { const z = p; p = q; q = z; g = 1; } if (p > a) { a = p; m = k; sg = g; } if (q < b) b = q; if (a > b) { ok = false; break; } }
      if (!ok || m < 0 || a >= t) continue; t = a; h = s; nx = m === 0 ? sg : 0; ny = m === 1 ? sg : 0; nz = m === 2 ? sg : 0;
    }
    return { t, h, n: [nx, ny, nz] };
  }
  /* 2点の間が 見とおせるか */
  see(a, b) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1; return this.ray(a[0], a[1], a[2], d[0] / l, d[1] / l, d[2] / l, l).t >= l - .05; }

  /* ---- 道さがし(1mごとの点。同じ場所に 高さちがいの点も持てる) ---- */
  nav() {
    const X = this.X, Z = this.Z, nx = this.nx = Math.round(X * 2), nz = this.nz = Math.round(Z * 2), N = this.N = [], C = this.C = new Map(); const free = (x, z, h) => { if (Math.abs(x) > X - .3 || Math.abs(z) > Z - .3) return false; for (const s of this.near(x, z)) if (!s.edge && s.y0 < h + 1.5 && s.y1 > h + (s.st ? 1.15 : STEP) && this.over(s, x, z, .3)) return false; return true; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = i + .5 - X, z = j + .5 - Z, H = []; if (!this.inPit(x, z, -.35)) H.push(0); for (const s of this.near(x, z)) if (!s.edge && s.y1 < 6 && this.over(s, x, z, s.st ? .02 : -.05) && !H.some(h => Math.abs(h - s.y1) < .05)) H.push(s.y1); const L = []; for (const h of H) if (free(x, z, h)) { const n = { i: N.length, x, z, y: h, e: [] }; N.push(n); L.push(n); } C.set(i * 1000 + j, L); }
    const up = this.jv * this.jv / 2 / this.gr - .18; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (const n of C.get(i * 1000 + j)) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const L = C.get((i + a) * 1000 + j + b); if (!L) continue; for (const m of L) { const dh = m.y - n.y; if (dh > Math.min(1.5, up) || dh < -4.5) continue; if (a && b) { const p = C.get((i + a) * 1000 + j), q = C.get(i * 1000 + j + b); if (!p || !q || !p.some(z => Math.abs(z.y - n.y) < STEP + .05) || !q.some(z => Math.abs(z.y - n.y) < STEP + .05) || Math.abs(dh) > STEP) continue; } n.e.push([m.i, (a && b ? 1.42 : 1) + (dh > STEP ? 2 : dh < -STEP ? .8 : 0), dh > STEP ? 1 : 0]); } }
    /* とびはね台から とどく所 */ for (const p of this.pads) { const n = this.at(p.x, p.z, p.y); if (!n) continue; const hp = p.v * p.v / 2 / this.gr + p.y, T = 1.55 * p.v / this.gr; for (const m of N) { const d = Math.hypot(m.x - p.x - p.dx * T, m.z - p.z - p.dz * T); if (d < 2.6 && m.y > n.y + .8 && m.y < hp - .4) n.e.push([m.i, 2.4, 2]); } }
    /* ひとりぼっちの点(行けない屋根の上など)は のぞく */ const R0 = N.map(() => []); N.forEach(n => n.e.forEach(e => R0[e[0]].push([n.i, e[1], e[2]]))); this.R0 = R0; const s0 = this.at(this.sp[0][0][0], this.sp[0][0][1], 0), ok = new Uint8Array(N.length), Q = [s0.i]; ok[s0.i] = 1; while (Q.length) { const i = Q.pop(); for (const e of N[i].e) if (!ok[e[0]]) { ok[e[0]] = 1; Q.push(e[0]); } } const bk = new Uint8Array(N.length), Q2 = [s0.i]; bk[s0.i] = 1; while (Q2.length) { const i = Q2.pop(); for (const e of R0[i]) if (!bk[e[0]]) { bk[e[0]] = 1; Q2.push(e[0]); } } this.good = N.filter(n => ok[n.i] && bk[n.i]); N.forEach(n => { n.ok = !!(ok[n.i] && bk[n.i]); }); this.memo = new Map();
  }
  /* いちばん近い点 */
  at(x, z, y) { let b = null, bd = 1e9; const i = Math.floor(x + this.X), j = Math.floor(z + this.Z); for (let r = 0; r < 4; r++) { for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { if (Math.max(Math.abs(a), Math.abs(c)) !== r) continue; const L = this.C.get((i + a) * 1000 + j + c); if (!L) continue; for (const n of L) { const d = Math.hypot(n.x - x, n.z - z) + Math.abs(n.y - y) * (n.y > y + .6 ? 2.2 : 1) + (n.ok === false ? 6 : 0); if (d < bd) { bd = d; b = n; } } } if (b && bd < r + .6) break; } return b; }
  /* t へ向かう道(どの点からでも つぎに行く点が分かる表)。よく使う分は とっておく */
  flow(t) {
    let f = this.memo.get(t); if (f) return f; const N = this.N, D = new Float32Array(N.length).fill(1e9), nx = new Int16Array(N.length).fill(-1), jp = new Uint8Array(N.length), H = [[0, t]]; D[t] = 0;
    while (H.length) { const [d, i] = H[0], z = H.pop(); if (H.length) { let k = 0; H[0] = z; for (;;) { let c = k * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= H[k][0]) break; const q = H[c]; H[c] = H[k]; H[k] = q; k = c; } } if (d > D[i] + 1e-3) continue; /* D は 32ビットなので、丸めの差を ゆるす */ for (const e of this.R0[i]) { const v = d + e[1]; if (v < D[e[0]] - 1e-4) { D[e[0]] = v; nx[e[0]] = i; jp[e[0]] = e[2]; H.push([v, e[0]]); let k = H.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (H[p][0] <= H[k][0]) break; const q = H[p]; H[p] = H[k]; H[k] = q; k = p; } } } }
    f = { nx, jp, D }; if (this.memo.size > 24) this.memo.delete(this.memo.keys().next().value); this.memo.set(t, f); return f;
  }
  /* まっすぐ 歩いて行けるか */
  clear(x, z, y, tx, tz) { const l = Math.hypot(tx - x, tz - z), n = Math.ceil(l / .35); let g = y; for (let i = 1; i <= n; i++) { const X = x + (tx - x) * i / n, Z = z + (tz - z) * i / n, h = this.ground(X, Z, g); if (h < g - .7) return false; for (const s of this.near(X, Z)) if (!s.edge && g < s.y1 - STEP && g + BODY > s.y0 && this.over(s, X, Z, .34)) return false; g = h; } return true; }
}

/* ================= マップ =================
 *  half(m) … 半分を書く。m.box(x,z,w,d,h,絵) m.cyl m.stair m.pit(穴) m.pad(とびはね台) m.gun(銃の台 1=ポップコーン 2=ロング 3=マメ) m.sp(はじめの場所) m.mid(個人戦の場所) m.deco(飾り)
 *  one(m)  … まん中に1つだけ置くもの */
const MAPS = [
  { n: 'おまつり広場', th: 'matsuri', X: 18, Z: 13.5, sub: 'まん中の やぐらを うばいあう',
    half(m) {
      m.sp(-6, 12); m.sp(0, 12.2); m.sp(6, 12); m.sp(12, 11.6); m.mid(-15.5, 1.5); m.mid(15.6, 7.4);
      m.stair(0, 4.4, 1.15, 3.2, 2.1, 'z-'); m.box(-7.6, 7.4, 1.7, .55, 1.05, 'stall', { c: 0 }); m.box(4.4, 8.6, 1.7, .55, 1.05, 'stall', { c: 1 }); m.box(11.4, 7.6, .55, 1.7, 1.05, 'stall', { c: 2 }); m.box(-13.6, 6.4, 1.7, .55, 1.05, 'stall', { c: 3 });
      m.box(-4.7, 3.6, .3, 1.5, 1.25, 'wood'); m.box(6.1, 4.6, 1.5, .3, 1.25, 'wood'); m.box(-10.6, 2.4, .7, .7, 1.4, 'crate'); m.box(-10.6, 3.85, .7, .7, .75, 'crate'); m.box(9.8, 2, .3, 1.8, 2.3, 'wall'); m.box(14.6, 3.4, 1.4, .3, 1.25, 'wood'); m.box(-15.8, 3.4, .75, .75, 1.5, 'crate'); m.cyl(-3.2, 9.8, .5, 1.05, 'barrel'); m.cyl(-2.2, 9.6, .5, 1.05, 'barrel'); m.cyl(8.4, 10.6, .5, 1.05, 'barrel'); m.cyl(12.8, .6, .32, 4.4, 'post'); m.cyl(-7.2, 1.2, .32, 4.4, 'post'); m.gun(-13.4, .2, 1); m.gun(8, 6.6, 3); m.deco('toro', -11, 9.6); m.deco('toro', 15.4, 10.6); m.deco('torii', 0, 16.9, 1.1);
    }, one(m) { m.box(0, 0, 2.6, 2.6, 2.1, 'stage'); m.cyl(0, 0, .45, 1.3, 'taiko', { y: 2.1 }); for (const [x, z] of [[-2.35, -2.35], [2.35, -2.35], [-2.35, 2.35], [2.35, 2.35]]) m.cyl(x, z, .14, 2.6, 'pole', { y: 2.1 }); m.gun(1.5, 0, 2, 2.1); } },
  { n: 'からくり屋敷', th: 'bamboo', X: 17, Z: 13, sub: '部屋と ろうか。まがり角に 気をつけて',
    half(m) {
      m.sp(-13, 11.4); m.sp(-6, 11.6); m.sp(3, 11.6); m.sp(12, 11.4); m.mid(15.4, .6); m.mid(-1.2, 1.4);
      m.box(-3.4, 3.8, 2.1, .2, 2.7, 'shoji'); m.box(4.2, 3.8, 1.7, .2, 2.7, 'shoji'); m.box(1.1, 3.8, 1.4, .2, 1.1, 'rail'); m.box(-5.5, 2.3, .2, 1.5, 2.7, 'shoji'); m.box(-5.5, -1.9, .2, .9, 1.1, 'rail');
      m.box(-9.6, 5.2, .2, 3, 2.7, 'shoji'); m.box(-12.6, 2.2, 1.9, .2, 2.7, 'shoji'); m.box(10, 6.9, .2, 2.4, 2.7, 'shoji'); m.box(8.2, 1.2, .2, 2, 2.7, 'shoji'); m.box(12.6, 4.5, 1.6, .2, 1.1, 'rail'); m.box(-3, 8.2, 1.6, .7, .8, 'table'); m.box(5, 8.4, .25, 1.4, 1.7, 'byobu'); m.box(-14.4, 7.6, 1.6, 1.4, 1.2, 'dan'); m.stair(-14.4, 9.9, 1.2, 1.4, 1.2, 'z-', 'dan'); m.cyl(-7.6, .4, .28, 3.4, 'post'); m.cyl(2.2, 1.6, .28, 3.4, 'post'); m.box(13.6, 8.6, .7, .7, 1.3, 'crate'); m.gun(-14.4, 7, 2, 1.2); m.gun(6.6, 5.6, 1); m.deco('bamboo', -15.6, 11.8, 1); m.deco('bamboo', 15.8, 11.6, 1); m.deco('andon', 7, 11.4); m.deco('andon', -8.6, 1.4);
    }, one(m) { m.box(0, 0, 1.5, .8, .6, 'table'); m.gun(0, 0, 3, .6); } },
  { n: 'コンテナの港', th: 'beach', X: 18.5, Z: 13.5, sub: 'コンテナの上と 下の すきま',
    half(m) {
      m.sp(-9, 12.2); m.sp(-2, 12.2); m.sp(5, 12.2); m.sp(14, 11.8); m.mid(-17, 1); m.mid(9.6, 1.4);
      m.box(-6.4, 6.6, 3, 1.25, 2.4, 'cont', { c: 0 }); m.box(6, 7, 1.25, 3, 2.4, 'cont', { c: 1 }); m.box(-13.4, 3.4, 1.25, 3, 2.4, 'cont', { c: 2 }); m.box(12.4, 4.6, 3, 1.25, 2.4, 'cont', { c: 3 }); m.box(12.9, 4.6, 1.6, 1.25, 2.3, 'cont', { c: 0, y: 2.4 });
      m.box(-10.2, 6.8, .7, .7, 1.2, 'crate'); m.box(-11.6, 7.4, .7, .7, .75, 'crate'); m.box(6, 3.2, .7, .7, 1.2, 'crate'); m.box(7.5, 2.8, .7, .7, .7, 'crate'); m.box(0, 8.4, .8, .8, 1.5, 'crate'); m.box(.2, 6.9, .6, .6, .75, 'crate'); m.box(-2.6, 3.9, .3, 1.5, 1.2, 'sand'); m.box(1.4, 11.2, 1.5, .3, 1.2, 'sand'); m.box(-16.4, 8.2, 1.4, .3, 1.2, 'sand'); m.cyl(9.4, 9.8, .5, 1.05, 'barrel'); m.cyl(10.4, 9.4, .5, 1.05, 'barrel'); m.cyl(-8.2, 1, .5, 1.05, 'barrel'); m.gun(-6.4, 6.6, 2, 2.4); m.gun(15.4, 8.8, 1); m.deco('palm', -15.8, 11.8, 1.1); m.deco('palm', 16.8, 12, 1.2); m.deco('buoy', 17, .2);
    }, one(m) { m.box(0, 0, 3.3, 1.25, 2.4, 'cont', { c: 4 }); m.box(-4.1, .4, .7, .7, 1.2, 'crate'); m.box(4.1, -.4, .7, .7, 1.2, 'crate'); m.box(-5.5, .7, .7, .7, .75, 'crate'); m.box(5.5, -.7, .7, .7, .75, 'crate'); m.gun(0, 0, 3, 2.4); } },
  { n: '雪がっせん とりで', th: 'snow', X: 18, Z: 14, sub: '自分たちの とりでから 攻めこむ',
    half(m) {
      m.sp(-5, 12.6); m.sp(0, 12.8); m.sp(5, 12.6); m.sp(-13, 12); m.mid(-16.4, 1.6); m.mid(14.6, 3);
      m.box(-4.2, 8.6, 2.2, .45, 1.2, 'snow'); m.box(4.2, 8.6, 2.2, .45, 1.2, 'snow'); m.box(-7.4, 10.4, .45, 2.2, 1.2, 'snow'); m.box(7.4, 10.4, .45, 2.2, 1.2, 'snow'); m.box(0, 9.6, 1.1, 1.1, 1.7, 'icebox'); m.stair(0, 11.6, .9, 1.8, 1.7, 'z-', 'icebox');
      m.cyl(-10.4, 6, 1.5, 1.6, 'igloo'); m.cyl(11.4, 7.2, 1.1, 2.2, 'sball'); m.cyl(-1.8, 4.2, .85, 1.3, 'sball'); m.cyl(6.4, 3.6, .85, 1.3, 'sball'); m.box(-6.2, 3, 1.5, .4, 1.2, 'snow'); m.box(-13.6, 3.2, .4, 1.6, 1.2, 'snow'); m.box(10.6, 2.2, 1.7, .4, 1.2, 'snow'); m.cyl(3.2, .9, .5, 2.4, 'icicle'); m.box(-9, 1, .7, .7, 1.6, 'icebox'); m.cyl(14.8, 9.6, .3, 3, 'trunk'); m.cyl(-15.4, 7.6, .3, 3, 'trunk'); m.gun(0, 9.6, 2, 1.7); m.gun(-13, 6.6, 1); m.gun(9, 5, 3); m.deco('snowman', -9.6, 12.4, .9); m.deco('flag', 0, 16.9, 1.2);
    }, one(m) { m.deco('pond', 0, 0, 1); } },
  { n: 'むじゅうりょく基地', th: 'space', X: 17, Z: 13, gr: 11.5, jv: 7.4, sub: 'ふわっと とべる。ゆかの 穴に ちゅうい',
    half(m) {
      m.sp(-7, 11.6); m.sp(0, 11.8); m.sp(7, 11.6); m.sp(13.4, 10.6); m.mid(-14.6, 1.6); m.mid(14.6, 4.4);
      m.pit(-5.4, 3.4, 2.2, 1.7); m.pit(9.4, 3.6, 1.7, 2.1); m.box(-10.6, 6.8, 2, 1.6, 2, 'panel'); m.box(4.6, 7.6, 1.8, 1.3, 1.5, 'panel'); m.box(-14.6, 8.7, 1.4, 1.5, 3.1, 'panel'); m.box(12.6, 8.2, .3, 1.8, 1.4, 'neon'); m.box(-1.6, 6.6, 1.6, .3, 1.3, 'neon'); m.box(-12.6, 3.4, .3, 1.5, 1.4, 'neon'); m.box(3.2, 3.4, .3, 1.5, 1.3, 'neon'); m.cyl(8.6, 10.4, .8, 2.4, 'tank'); m.cyl(-4.2, 9.4, .8, 2.4, 'tank'); m.box(14.2, 1, .8, .8, 1.5, 'panel');
      m.pad(-7.2, 9.4, 9, 0, 0); m.pad(6.2, 4.4, 8.4, -1.2, -1); m.gun(-14.6, 8.9, 2, 3.1); m.gun(4.6, 7.6, 1, 1.5); m.deco('crystal', -15.8, 5.6, 1); m.deco('crystal', 15.8, 11.4, 1.1);
    }, one(m) { m.box(0, 0, 2.4, 2, 3, 'panel'); m.gun(0, 0, 3, 3); m.pad(-4.2, 0, 9.6, 1.4, 0); m.pad(4.2, 0, 9.6, -1.4, 0); } },
  { n: 'マグマ工場', th: 'lava', X: 18, Z: 13.5, sub: 'マグマの上の 細い橋。おちたら アウト',
    half(m) {
      m.sp(-9, 12.2); m.sp(-2, 12.2); m.sp(5, 12.2); m.sp(14, 11.8); m.mid(-16.6, .8); m.mid(16.4, 5.6);
      m.pit(-6.2, 0, 3, 2.2); m.pit(0, 5.4, 2.6, 1.2); m.box(-11.6, 5.6, 2.2, 1.8, 1.9, 'rock'); m.stair(-8.1, 5.6, 1.2, 2.6, 1.9, 'x-', 'rock'); m.box(8, 7.4, .4, 2.2, 2.2, 'wall'); m.box(-4.6, 8.6, 1.6, .4, 1.25, 'pipe'); m.box(4.4, 9.8, 1.6, .4, 1.25, 'pipe'); m.box(11.8, 9.4, .75, .75, 1.5, 'crate'); m.box(13.3, 9.4, .75, .75, .8, 'crate'); m.cyl(-14.8, 9.8, .9, 2.4, 'tank'); m.cyl(5.4, 3.2, .7, 2.6, 'pillar'); m.box(11.4, 3.4, 1.9, .4, 1.25, 'pipe'); m.box(14.4, 2, .4, 1.4, 2.2, 'wall'); m.box(-2.4, 2.4, .7, .7, 1.4, 'crate'); m.gun(-11.6, 5.6, 2, 1.9); m.gun(10.4, 6, 1); m.deco('crystal', -16.6, 6.6, 1.1, { c: '#ff8a4a' }); m.deco('crystal', 16.6, 12, 1, { c: '#ff8a4a' });
    }, one(m) { m.gun(0, 0, 3); } },
  { n: 'おかしの とりで', th: 'candy', X: 17.5, Z: 13.5, sub: 'トランポリンで ケーキの上へ',
    half(m) {
      m.sp(-8, 12.2); m.sp(0, 12.2); m.sp(8, 12.2); m.sp(-14.6, 11); m.mid(-15.8, .6); m.mid(14.8, 5.2);
      m.cyl(-7.6, 5.4, 2.1, 2.3, 'cake', { c: 0 }); m.cyl(8.6, 6.4, 1.8, 1.6, 'cake', { c: 1 }); m.box(-12.4, 9, .4, 1.9, 1.25, 'choco'); m.box(2.2, 8.6, 1.9, .4, 1.25, 'choco'); m.box(-3.4, 8.8, 1, .4, 2, 'choco'); m.box(12.8, 9.4, 1.6, .4, 1.25, 'choco'); m.cyl(4.6, 4.2, .8, 1.3, 'gum', { c: 0 }); m.cyl(-3.4, 3.2, .8, 1.3, 'gum', { c: 1 }); m.cyl(-13.2, 4.4, .95, 1.5, 'gum', { c: 2 }); m.cyl(12.4, 2.4, .8, 1.3, 'gum', { c: 3 }); m.box(-10.2, 1, .4, 1.6, 1.25, 'choco'); m.cyl(5.4, 11, .3, 3.2, 'cane'); m.cyl(-10.2, 12, .3, 3.2, 'cane');
      m.pad(-4.4, 6.2, 11.6, -2.7, -.6); m.pad(11.8, 6.6, 10.2, -2.8, 0); m.gun(-7.6, 5.4, 2, 2.3); m.gun(8.6, 6.4, 1, 1.6); m.deco('lolly', -20.6, 8.4, 1.4); m.deco('lolly', 20.6, 4, 1.4); m.deco('lolly', 3, 17.4, 1.3); m.deco('lolly', -11, 17.4, 1.3);
    }, one(m) { m.cyl(0, 0, 2.3, 2.6, 'cake', { c: 2 }); m.gun(0, 0, 3, 2.6); m.pad(-3.7, -.6, 12.2, 3, .4); m.pad(3.7, .6, 12.2, -3, -.4); } }
];
TW.FpsWorld = World; TW.FpsMaps = MAPS; World.K = { STEP, BODY, CR };
})();
