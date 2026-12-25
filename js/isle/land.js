/* isle/land.js — とても広い島の 地形(島で最後の1人)
 *  Isle    … 高さのある地面の 当たり・弾の線・CPUの道さがし。海の高さは y=0、深い所は 泳ぐ
 *  Builder … マップを書く道具(wide/world.js の Builder を ひろげたもの)。家の下の地面は 自動で 平らに ならす
 *  hf=2mごとの 地面の高さ  mt=道のこさ(0草 1土 2石だたみ)  pd=平らにした所  lt=物が落ちている所 */
(function () {
'use strict';
const TW = window.TW, U = TW.U, WD = TW.Wide, cl = U.clamp, sm = U.smooth, TAU = U.TAU, IS = TW.Isle = {};
const STEP = TW.FpsWorld.K.STEP, RS = 2, SWIM = IS.SWIM = -.92, WP = WD.World.prototype;

/* でこぼこの もと。n(x,z)=0〜1  n.f=細かさを重ねたもの */
IS.noise = seed => {
  const r = U.rng(seed), P = new Float32Array(4096); for (let i = 0; i < 4096; i++) P[i] = r(); const h = (i, j) => P[(Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) & 4095];
  const n = (x, z) => { const i = Math.floor(x), j = Math.floor(z); let f = x - i, g = z - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; };
  n.f = (x, z, o = 3) => { let s = 0, a = .5, t = 0; for (let k = 0; k < o; k++) { s += n(x, z) * a; t += a; a *= .5; x = x * 2.03 + 17.1; z = z * 2.03 + 9.7; } return s / t; }; return n;
};
/* 海岸線。返す値=岸から 内がわへ 何m か(海は マイナス) */
IS.coast = (seed, R0, am = .16, cx = 0, cz = 0) => { const r = U.rng(seed), K = [2, 3, 5, 8].map(k => [k, am * R0 * r.range(.5, 1.1) / Math.sqrt(k), r() * TAU]); return (x, z) => { const a = Math.atan2(z - cz, x - cx); let q = R0; for (const [k, m, p] of K) q += Math.cos(a * k + p) * m; return q - Math.hypot(x - cx, z - cz); }; };
/* 砂浜の形 */
IS.shore = d => d < 0 ? -3.6 * sm(0, -21, d) : 1.7 * sm(-2, 15, d) + .8 * sm(10, 36, d);
/* 丸い山。r=ふもとの半径 h=高さ f=てっぺんの平らな割合 */
IS.hill = (x, z, cx, cz, r, h, f = 0) => { const d = Math.hypot(x - cx, z - cz) / r; return d >= 1 ? 0 : h * sm(1, f, d); };
/* 折れ線までの長さ。[長さ, どこまで進んだか(m)] */
const toLine = IS.toLine = (L, x, z) => { let b = 1e9, bu = 0, u = 0; for (let i = 0; i < L.length - 1; i++) { const [ax, az] = L[i], [bx, bz] = L[i + 1], X = bx - ax, Z = bz - az, l2 = X * X + Z * Z || 1e-6, t = cl(((x - ax) * X + (z - az) * Z) / l2, 0, 1), d = Math.hypot(ax + X * t - x, az + Z * t - z), l = Math.sqrt(l2); if (d < b) { b = d; bu = u + l * t; } u += l; } return [b, bu]; };

class Isle extends WD.World {
  constructor(def, seed) {
    super(def, seed, true); const X = this.X = def.X || 130, Z = this.Z = def.Z || 130, nx = this.nx = Math.round(X * 2 / RS) + 1, nz = this.nz = Math.round(Z * 2 / RS) + 1; Object.assign(this, { isle: 1, pd: [], rw: [], lt: [], wind: [], poi: [], lava: [], hf: new Float32Array(nx * nz), mt: new Float32Array(nx * nz), cp: undefined, seed });
    const r = U.rng(seed || 1), q = def.land(IS.noise(seed * 7 + 5), r); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) this.hf[j * nx + i] = q(i * RS - X, j * RS - Z);
    this.h0 = this.hf.slice(); def.mk(new Builder(this, r), r); this.shape(); this.settle();
    for (const [x, z, w, d] of [[0, -Z - .5, X + 1, .5], [0, Z + .5, X + 1, .5], [-X - .5, 0, .5, Z + 1], [X + .5, 0, .5, Z + 1]]) this.S.push({ x, z, w, d, y0: -9, y1: 220, t: 'edge', edge: 1 });
    this.gh = new Map(); this.gs.forEach((g, i) => { g.i = i; for (let a = Math.floor((g.x - g.w) / 4); a <= Math.floor((g.x + g.w) / 4); a++) for (let b = Math.floor((g.z - g.d) / 4); b <= Math.floor((g.z + g.d) / 4); b++) { const k = a * 1000 + b; let L = this.gh.get(k); if (!L) this.gh.set(k, L = []); L.push(g); } });
    this.hash(); this.navi();
  }
  add(x, z, w, d, h, t, o) { const s = WP.add.call(this, x, z, w, d, h, t, o); if (this.cp !== undefined && s.g === undefined) s.g = this.cp; return s; }

  /* ---------- 地面 ---------- */
  /* 絵の三角形と ぴったり同じ高さ */
  H(x, z, f = this.hf) { const nx = this.nx, u = cl((x + this.X) / RS, 0, nx - 1.001), v = cl((z + this.Z) / RS, 0, this.nz - 1.001), i = Math.floor(u), j = Math.floor(v), k = j * nx + i, a = f[k], b = f[k + 1], c = f[k + nx], d = f[k + nx + 1], p = u - i, q = v - j; return p + q < 1 ? a + (b - a) * p + (c - a) * q : d + (c - d) * (1 - p) + (b - d) * (1 - q); }
  /* かたむき [xへ1mで 何m上がるか, z へ] */
  grad(x, z) { const e = .7; return [(this.H(x + e, z) - this.H(x - e, z)) / e / 2, (this.H(x, z + e) - this.H(x, z - e)) / e / 2]; }
  /* 道と 平らな所を 地面に入れる */
  shape() {
    const { X, Z, nx, nz, hf, mt, h0 } = this, each = (x0, z0, x1, z1, f) => { const i0 = Math.max(0, Math.floor((x0 + X) / RS)), i1 = Math.min(nx - 1, Math.ceil((x1 + X) / RS)), j0 = Math.max(0, Math.floor((z0 + Z) / RS)), j1 = Math.min(nz - 1, Math.ceil((z1 + Z) / RS)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * nx + i, i * RS - X, j * RS - Z); };
    for (const p of this.rw) { /* 道の高さは 前後 8m で ならす */ let u = 0; const H0 = []; for (let i = 0; i < p.L.length - 1; i++) { const [ax, az] = p.L[i], [bx, bz] = p.L[i + 1], l = Math.hypot(bx - ax, bz - az); while (u < l) { H0.push(this.H(ax + (bx - ax) * u / l, az + (bz - az) * u / l, h0)); u += 2; } u -= l; } if (!H0.length) continue; const S = H0.map((h, i) => { let s = 0, n = 0; for (let k = -4; k <= 4; k++) { const v = H0[cl(i + k, 0, H0.length - 1)]; s += v; n++; } return Math.max(s / n, p.lo === undefined ? .8 : p.lo); });
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of p.L) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const m = p.w + 6; each(x0 - m, z0 - m, x1 + m, z1 + m, (k, x, z) => { const [d, v] = toLine(p.L, x, z); if (d > m) return; const q = cl(v / 2, 0, S.length - 1), i = Math.floor(q), h = U.lerp(S[i], S[Math.min(S.length - 1, i + 1)], q - i); if (!p.nh) hf[k] = U.lerp(hf[k], h, sm(m, p.w + .5, d)); mt[k] = Math.max(mt[k], p.k * sm(p.w + 1.5, p.w - .6, d)); });
    }
    for (const p of this.pd) { const m = p.b; each(p.x - p.w - m, p.z - p.d - m, p.x + p.w + m, p.z + p.d + m, (k, x, z) => { const d = p.rd ? Math.max(0, Math.hypot(x - p.x, z - p.z) - p.w) : Math.hypot(Math.max(0, Math.abs(x - p.x) - p.w), Math.max(0, Math.abs(z - p.z) - p.d)), t = sm(m, 0, d); if (t <= 0) return; hf[k] = U.lerp(hf[k], p.h, t); if (p.k) mt[k] = Math.max(mt[k], p.k * sm(1.8, 0, d)); }); }
    let top = 0; for (const h of hf) if (h > top) top = h; this.top = top + .5;
  }
  /* 置いた物を 地面の高さに 合わせる。by=足もとの高さ。S は「絵を かくための元の箱(r0)」と「当たり用に 高さを足した箱」に 分ける */
  settle() {
    const low = (x, z, w, d) => Math.min(this.H(x, z), this.H(x - w, z - d), this.H(x + w, z - d), this.H(x - w, z + d), this.H(x + w, z + d)), by = o => { o.by = o.g ? o.g.h + (o.gy || 0) : o.w !== undefined && o.d !== undefined && typeof o.d === 'number' && Math.max(o.w, o.d) > .8 ? low(o.x, o.z, o.w * .9, o.d * .9) : this.H(o.x, o.z); };
    for (const L of [this.S, this.fr, this.gd, this.sg, this.spots, this.props, this.deco, this.lt, this.hs, this.fx, this.wind]) L.forEach(by); for (const g of this.gs) g.by = g.g ? g.g.h : this.H(g.x, g.z); for (const s of this.S) if (s.p && s.p.by !== undefined) s.by = s.p.by;
    this.S = this.S.map(s => { const q = Object.assign({}, s, { y0: s.y0 + s.by, y1: s.y1 + s.by, r0: s }); if (q.y0 < .05 + s.by && !s.y) q.y0 -= 1.2; return q; }); this.lt.forEach(q => { q.y = (q.y || 0) + q.by; });
  }
  ground(x, z, y) { let g = this.H(x, z); if (g < SWIM) g = SWIM; for (const s of this.near(x, z)) if (!s.edge && s.y1 > g && s.y1 <= y + STEP && this.over(s, x, z, .14)) g = s.y1; return g; }
  push(a) {
    WP.push.call(this, a); if (a.y > this.H(a.x, a.z) + .3) return; const g = this.grad(a.x, a.z), m = Math.hypot(g[0], g[1]); if (m > .98) { /* 急な がけは のぼれずに すべる */ const k = sm(.98, 1.35, m) * .125 / m; a.x -= g[0] * k; a.z -= g[1] * k; }
  }
  inside(x, z, y = 0) { for (const h of this.hs) if (y - h.by < h.h && y - h.by > -1 && Math.abs(x - h.x) < h.w && Math.abs(z - h.z) < h.d) return h.i; return -1; }
  /* いちばん先に 当たる物。箱は もとの ray、地面は 少しずつ 進んで しらべる */
  ray(ox, oy, oz, dx, dy, dz, max = 80, cam) {
    const r = WP.ray.call(this, ox, oy, oz, dx, dy, dz, max, cam); if (oy > this.top && dy >= 0) return r; const hl = Math.hypot(dx, dz) * 1.3 + Math.abs(dy) + .05; let t = 0, y = oy - this.H(ox, oz), up = y > 0; if (oy > this.top) { t = (oy - this.top) / -dy; if (t >= r.t) return r; y = this.top - this.H(ox + dx * t, oz + dz * t); up = true; }
    for (let n = 0; n < 400 && t < r.t; n++) {
      const st = Math.max(.35, Math.abs(y) / hl), t1 = Math.min(r.t, t + st), y1 = oy + dy * t1 - this.H(ox + dx * t1, oz + dz * t1); if (y1 < 0 && up) { let a = t, b = t1; for (let k = 0; k < 7; k++) { const c = (a + b) / 2; if (oy + dy * c < this.H(ox + dx * c, oz + dz * c)) b = c; else a = c; } if (a < r.t) { const g = this.grad(ox + dx * a, oz + dz * a), l = Math.hypot(g[0], 1, g[1]); return { t: a, h: 'floor', n: [-g[0] / l, 1 / l, -g[1] / l] }; } return r; }
      if (y1 > 0) up = true; y = y1; if (t1 >= r.t) break; t = t1;
    } return r;
  }

  /* ---------- CPUの道 ---------- 1mごとの マス。通れるかは 使うときに しらべて おぼえておく */
  navi() { const W = this.NW = this.X * 2, N = W * this.Z * 2; this.nf = new Uint8Array(N); this.ne = new Uint8Array(N * 4); this.ng = new Float32Array(N); this.np = new Int32Array(N); this.ns = new Int32Array(N); this.nt = 0; }
  cell(x, z) { return cl(Math.floor(z + this.Z), 0, this.Z * 2 - 1) * this.NW + cl(Math.floor(x + this.X), 0, this.NW - 1); }
  cx(k) { return k % this.NW + .5 - this.X; } cz(k) { return Math.floor(k / this.NW) + .5 - this.Z; }
  hits(x, z, m) { const h = Math.max(this.H(x, z), SWIM); for (const s of this.near(x, z)) if (!s.edge && s.y0 < h + 1.5 && s.y1 > h + STEP + .04 && this.over(s, x, z, m)) return true; return false; }
  free(k) { let v = this.nf[k]; if (v) return v === 1; const x = this.cx(k), z = this.cz(k), g = this.grad(x, z); v = Math.abs(x) > this.X - 1 || Math.abs(z) > this.Z - 1 || Math.hypot(g[0], g[1]) > (this.H(x, z) < 0 ? 1.2 : .95) || this.hot(x, z) || this.hits(x, z, .3) ? 2 : 1; this.nf[k] = v; return v === 1; }
  hot(x, z) { for (const l of this.lava) if (Math.hypot(x - l.x, z - l.z) < l.r + .8 && this.H(x, z) < l.y + .1) return true; return false; }
  /* となりへ 行けるか。q=0右 1手前 2右手前 3左手前 */
  link(k, q) { const i = k * 4 + q; let v = this.ne[i]; if (v) return v === 1; const n = k + [1, this.NW, this.NW + 1, this.NW - 1][q]; v = 1; if (!this.free(k) || !this.free(n)) v = 2; else if (q > 1 && (!this.free(k + (q === 2 ? 1 : -1)) || !this.free(k + this.NW))) v = 2; else { const x = this.cx(k), z = this.cz(k), X = this.cx(n) - x, Z = this.cz(n) - z; for (const u of [.3, .5, .7]) if (this.hits(x + X * u, z + Z * u, .26)) { v = 2; break; } } this.ne[i] = v; return v === 1; }
  /* いちばん近い 歩けるマス */
  nfree(x, z, r = 4) { let k = this.cell(x, z); if (this.free(k)) return k; let b = -1, bd = 1e9; for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { const X = x + a, Z = z + c; if (Math.abs(X) > this.X - 1 || Math.abs(Z) > this.Z - 1) continue; k = this.cell(X, Z); const d = (this.cx(k) - x) ** 2 + (this.cz(k) - z) ** 2; if (d < bd && this.free(k)) { bd = d; b = k; } } return b; }
  /* 道の はじまり。かべの むこうがわの マスを えらばない */
  nstart(x, z) { const L = []; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const X = x + a, Z = z + c; if (Math.abs(X) > this.X - 1 || Math.abs(Z) > this.Z - 1) continue; const k = this.cell(X, Z); if (this.free(k)) L.push([(this.cx(k) - x) ** 2 + (this.cz(k) - z) ** 2, k]); } L.sort((p, q) => p[0] - q[0]); for (const [d, k] of L) { const X = this.cx(k) - x, Z = this.cz(k) - z, n = Math.ceil(Math.sqrt(d) / .25); let ok = true, y = this.H(x, z); for (let i = 1; i <= n && ok; i++) { const u = x + X * i / n, v = z + Z * i / n, e = this.H(u, v); if (e - y > .27 || this.hits(u, v, .16)) ok = false; y = e; } if (ok) return k; } if (!L.length) return this.nfree(x, z, 6); /* 急な所。下のほうへ */ L.sort((p, q) => this.H(this.cx(p[1]), this.cz(p[1])) - this.H(this.cx(q[1]), this.cz(q[1]))); return L[0][1]; }
  /* 道さがし(A*)。[[x,z]…]。lim マス しらべて 着かなければ、いちばん近づいた所まで */
  path(ax, az, bx, bz, lim = 2400) {
    const s = this.nstart(ax, az), g = this.nfree(bx, bz, 6); if (s < 0 || g < 0) return null; const NW = this.NW, G = this.ng, P = this.np, M = this.ns, tk = this.nt += 2, gx = g % NW, gz = Math.floor(g / NW), hF = k => { const x = Math.abs(k % NW - gx), z = Math.abs(Math.floor(k / NW) - gz); return (x > z ? x + z * .414 : z + x * .414) * 1.02; }, hd = [hF(s)], hi = [s]; G[s] = 0; P[s] = -1; M[s] = tk; let best = s, bh = hF(s), n = 0;
    while (hd.length && n++ < lim) {
      const k = hi[0], zd = hd.pop(), zi = hi.pop(), L = hd.length; if (L) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= L) break; if (c + 1 < L && hd[c + 1] < hd[c]) c++; if (hd[c] >= zd) break; hd[i] = hd[c]; hi[i] = hi[c]; i = c; } hd[i] = zd; hi[i] = zi; } if (M[k] === tk + 1) continue; M[k] = tk + 1; if (k === g) { best = g; break; } const h0 = hF(k); if (h0 < bh) { bh = h0; best = k; }
      const y = this.H(this.cx(k), this.cz(k)); for (let q = 0; q < 8; q++) { const w = q & 3, m = q < 4 ? k + [1, NW, NW + 1, NW - 1][w] : k - [1, NW, NW + 1, NW - 1][w]; if (m < 0 || m >= NW * this.Z * 2 || M[m] === tk + 1 || !this.link(q < 4 ? k : m, w)) continue; const c = G[k] + (w > 1 ? 1.414 : 1) + Math.abs(this.H(this.cx(m), this.cz(m)) - y) * 1.6 + (y < -.45 ? 1.6 : y < -.2 ? .8 : 0); if (M[m] === tk && c >= G[m] - 1e-4) continue; G[m] = c; P[m] = k; M[m] = tk; const f = c + hF(m); let i = hd.length; hd.push(f); hi.push(m); while (i > 0) { const p = (i - 1) >> 1; if (hd[p] <= f) break; hd[i] = hd[p]; hi[i] = hi[p]; i = p; } hd[i] = f; hi[i] = m; }
    }
    const C = []; for (let k = best; k >= 0; k = P[k]) C.push([this.cx(k), this.cz(k)]); C.reverse(); /* まっすぐ行ける所は まとめる */ const O = []; let i = 0; while (i < C.length - 1) { let j = Math.min(C.length - 1, i + 22); while (j > i + 1 && !this.open(C[i][0], C[i][1], C[j][0], C[j][1])) j = j - i > 8 ? j - 4 : j - 1; O.push(C[j]); i = j; } if (!O.length) O.push(C[C.length - 1]); O.end = best === g; O.pen = !O.end && C.length < 4; /* せまい所に とじこめられている */ return O;
  }
  /* まっすぐ 歩けるか */
  open(x0, z0, x1, z1) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(l / .5); let y = Math.max(this.H(x0, z0), SWIM); for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n, h = Math.max(this.H(x, z), SWIM); if (Math.abs(h - y) > .52 || (h < -.7 && y > -.3) || this.hot(x, z) || this.hits(x, z, .36)) return false; y = h; } return true; }
  /* 歩ける場所を 1つ。(cx,cz) から r より近い所 */
  spotIn(cx, cz, r, rnd = Math.random, f) { for (let i = 0; i < 60; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; if (Math.abs(x) > this.X - 4 || Math.abs(z) > this.Z - 4 || this.H(x, z) < .5) continue; const k = this.cell(x, z); if (this.free(k) && (!f || f(this.cx(k), this.cz(k)))) return [this.cx(k), this.cz(k)]; } const k = this.nfree(cx, cz, 9); return k < 0 ? [0, 0] : [this.cx(k), this.cz(k)]; }
}

/* ---------- マップを書く道具 ---------- */
class Builder extends WD.Builder {
  /* 地面を 平らにする。o.h=高さ(なければ まわりの平均) o.b=なだらかに つなぐ はば o.k=1土 2石だたみ o.rd=丸 */
  pad(x, z, w, d = w, o = {}) { const W = this.w; let h = o.h; if (h === undefined) { let s = 0, n = 0; for (const a of [-1, -.5, 0, .5, 1]) for (const b of [-1, -.5, 0, .5, 1]) { s += W.H(x + a * w, z + b * d, W.h0); n++; } h = s / n; } h = Math.max(h + (o.up || 0), o.lo === undefined ? 1.1 : o.lo); const p = Object.assign({ b: 6 }, o, { x, z, w, d, h }); W.pd.push(p); return p; }
  padAt(x, z) { const L = this.w.pd; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; if (p.rd ? Math.hypot(x - p.x, z - p.z) < p.w : Math.abs(x - p.x) < p.w && Math.abs(z - p.z) < p.d) return p; } return null; }
  /* f の中で 置いた物は、ぜんぶ 平らな所 p の上に のる。gy=さらに上げる高さ */
  on(p, f) { const W = this.w, K = ['S', 'fr', 'gd', 'sg', 'spots', 'props', 'deco', 'lt', 'hs', 'fx', 'gs', 'wind'], n = K.map(k => W[k].length), c = W.cp; W.cp = p; const v = f(p); W.cp = c; K.forEach((k, i) => { for (let j = n[i]; j < W[k].length; j++) if (W[k][j].g === undefined) W[k][j].g = p; }); return v; }
  house(x, z, w, d, o = {}) { const p = this.w.cp || this.padAt(x, z) || this.pad(x, z, w + 1.4, d + 1.4, { b: o.pb || 5 }); return this.on(p, () => super.house(x, z, w, d, o)); }
  /* 道。L=[[x,z]…] w=はばの半分 k=1土 2石だたみ */
  path(L, w = 1.6, k = 1, o) { this.w.rw.push(Object.assign({ L, w, k }, o)); for (let i = 0; i < L.length - 1; i++) { const n = Math.ceil(Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]) / 3); for (let j = 0; j <= n; j++) this.w.kp.push([U.lerp(L[i][0], L[i + 1][0], j / n), U.lerp(L[i][1], L[i + 1][1], j / n), w + .4, w + .4]); } }
  /* 物が 落ちている所。y=床からの高さ q=1 いい物が 出やすい */
  loot(x, z, y = 0, q = 0) { const o = { x, z, y, q }; if (this.w.cp !== undefined) o.g = this.w.cp; this.w.lt.push(o); return o; }
  poi(n, x, z, r = 16) { this.w.poi.push({ n, x, z, r }); }
  /* 上に ふきあげる 風。v=いきおい */
  gust(x, z, v = 27) { this.w.wind.push({ x, z, r: 1.7, v }); this.keep(x, z, 2.6, 2.6); }
  fx(x, z, d, o) { this.w.fx.push(Object.assign({ x, z, d }, o)); }
  /* 自然の物を ばらまく。L=[[名前, 数, 大きさ, 色…]…] o.f(x,z,h)=生える所か o.cl=かたまり具合 */
  wild(L, o = {}) {
    const W = this.w, r = this.r, N = IS.noise(o.seed || 91), bag = []; for (const [k, n, s, c] of L) for (let i = 0; i < n; i++) bag.push([k, s || 1, c]); r.shuffle(bag); const A = o.a || [0, 0, W.X - 6, W.Z - 6], T = new Map(), key = (x, z) => Math.floor(x / 4) * 1000 + Math.floor(z / 4), put = (x, z, q) => { const k = key(x, z); let L0 = T.get(k); if (!L0) T.set(k, L0 = []); L0.push([x, z, q]); }, near = (x, z, q) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const e of T.get(key(x + a * 4, z + b * 4)) || []) if (Math.hypot(e[0] - x, e[1] - z) < e[2] + q) return true; return false; };
    if (!this.kpH) this.kpH = new Map(); const KH = this.kpH; if (KH.n !== W.kp.length + W.S.length) { KH.clear(); KH.n = W.kp.length + W.S.length; const add = (x, z, w, d) => { for (let a = Math.floor((x - w) / 6); a <= Math.floor((x + w) / 6); a++) for (let b = Math.floor((z - d) / 6); b <= Math.floor((z + d) / 6); b++) { const k = a * 1000 + b; let q = KH.get(k); if (!q) KH.set(k, q = []); q.push([x, z, w, d]); } }; W.kp.forEach(q => add(...q)); W.S.forEach(s => add(s.x, s.z, s.w + .9, s.d + .9)); W.pd.forEach(p => { if (!p.wild) add(p.x, p.z, p.w, p.d); }); }
    let miss = 0; for (const [k, s0, c] of bag) { let ok = false; const cols = Array.isArray(c) ? c : null, s = s0 * r.range(.82, 1.22), q = k === 'rock' ? s * .9 : .7 + s * .25; for (let t = 0; t < 26 && !ok; t++) { const x = A[0] + r.range(-1, 1) * A[2], z = A[1] + r.range(-1, 1) * A[3], h = W.H(x, z, W.h0); if (h < (o.lo === undefined ? 1.5 : o.lo) || h > (o.hi || 99) || (o.f && !o.f(x, z, h)) || (o.cl && N(x * .035, z * .035) < o.cl)) continue; const gx = W.H(x + 1.5, z, W.h0) - W.H(x - 1.5, z, W.h0), gz = W.H(x, z + 1.5, W.h0) - W.H(x, z - 1.5, W.h0); if (Math.hypot(gx, gz) / 3 > (o.st || .6)) continue; let bad = false; for (const e of KH.get(Math.floor(x / 6) * 1000 + Math.floor(z / 6)) || []) if (Math.abs(x - e[0]) < e[2] + .5 && Math.abs(z - e[1]) < e[3] + .5) { bad = true; break; } if (bad || near(x, z, q)) continue; put(x, z, q); this.deco(k, x, z, s, cols ? { c: cols[r.int(cols.length)] } : c ? { c } : undefined); ok = true; } if (!ok) miss++; } return miss;
  }
}
IS.World = Isle; IS.Builder = Builder;
const keep = []; IS.world = (def, seed) => { const k = def.n + '|' + seed; let q = keep.find(v => v.k === k); if (!q) { q = { k, w: new Isle(def, seed) }; keep.push(q); if (keep.length > 1) keep.shift(); } return q.w; };
})();
