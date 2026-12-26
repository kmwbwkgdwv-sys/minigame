/* wide/world.js — 広いマップの土台(かくれんぼ・島で最後の1人・ダンジョン で使う)
 *  World   … 家・へい・小物の当たり判定、視線、道さがし。FPS の World を ひろげたもの
 *  Builder … マップを書くための道具。箱・かべ(とびら/まど つき)・家・小物・かくれる場所・ばらまき
 *  物は ぜんぶ「たて よこ まっすぐの箱」か「円柱」。x は 右、z は 手前、y は 上。w,d は 半分の大きさ */
(function () {
'use strict';
const TW = window.TW, U = TW.U, cl = U.clamp, WD = TW.Wide = {};
/* 飾りの当たり判定 [半径, 高さ] */
const DH = WD.DH = { tree: [.3, 3], pine: [.34, 3], snowpine: [.34, 3], palm: [.3, 3.4], cactus: [.42, 1.8], bamboo: [.46, 3.6], rock: [.6, .75], toro: [.42, 1.9], lolly: [.14, 2], cane: [.18, 2.2], cake: [.7, 1.5], pillar: [1.12, 2.8], fountain: [1.02, .62], statue: [.72, 2], stump: [.8, .5], taiko: [1, 1.5], crystal: [.42, 1.5], snowman: [.58, 1.7], fire: [.5, .5], planet: [.2, 1.2] };

class World extends TW.FpsWorld {
  constructor(def, seed, raw) {
    super(def, true); Object.assign(this, { S: [], pits: [], pads: [], guns: [], sp: [[], []], mid: [], deco: [], X: def.X || 42, Z: def.Z || 32, gr: def.gr || 22, jv: def.jv || 8, def, hs: [], gd: [], fr: [], sg: [], spots: [], props: [], sl: [], kp: [], ds: [], pt: {}, fx: [], gs: [], stamp: 0, ins: -1 }); if (raw) return; /* 島(js/isle)は 入れ物だけ 使う */
    const r = U.rng(seed || 1); def.mk(new Builder(this, r), r); const X = this.X, Z = this.Z;
    /* 細い物(木のみき・柱・机の足)では カメラを 近づけない。前に あるときは すかす */ for (const s of this.S) if (s.hi === undefined && (s.rd || Math.max(s.w, s.d)) <= (def.rin ? .95 : .62)) s.nc = 1;
    for (const [x, z, w, d] of [[0, -Z - .5, X + 1, .5], [0, Z + .5, X + 1, .5], [-X - .5, 0, .5, Z + 1], [X + .5, 0, .5, Z + 1]]) this.S.push({ x, z, w, d, y0: -3, y1: 16, t: 'edge', edge: 1 });
    this.gh = new Map(); this.gs.forEach((g, i) => { g.i = i; for (let a = Math.floor((g.x - g.w) / 4); a <= Math.floor((g.x + g.w) / 4); a++) for (let b = Math.floor((g.z - g.d) / 4); b <= Math.floor((g.z + g.d) / 4); b++) { const k = a * 1000 + b; let L = this.gh.get(k); if (!L) this.gh.set(k, L = []); L.push(g); } });
    this.hash(); if (!def.nonav) { this.nav(); this.tidy(); }
  }
  /* 道さがしの点と線(1mごと)。うすい かべの むこうへは つながない。ひくい さくは とびこえる(3) */
  nav() {
    const X = this.X, Z = this.Z, nx = this.nx = Math.round(X * 2), nz = this.nz = Math.round(Z * 2), N = this.N = [], C = this.C = new Map(), K = TW.FpsWorld.K, STEP = K.STEP, up = this.jv * this.jv / 2 / this.gr - .18;
    /* def.jr=ろうやの大きさ(ケイドロだけ)。道は ろうやを よける */ const J = this.def.jr && this.pt.jail, jr = J ? (this.def.jr + .3) ** 2 : 0; const free = (x, z, h) => { if (Math.abs(x) > X - .3 || Math.abs(z) > Z - .3 || (J && (x - J[0]) ** 2 + (z - J[1]) ** 2 < jr)) return false; for (const s of this.near(x, z)) if (!s.edge && s.y0 < h + 1.5 && s.y1 > h + (s.st ? 1.15 : STEP) && this.over(s, x, z, .3)) return false; return true; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = i + .5 - X, z = j + .5 - Z, H = []; if (!this.inPit(x, z, -.35)) H.push(0); for (const s of this.near(x, z)) if (!s.edge && !s.nb && s.y1 < 6 && this.over(s, x, z, s.st ? .02 : -.05) && !H.some(h => Math.abs(h - s.y1) < .05)) H.push(s.y1); const L = []; for (const h of H) if (free(x, z, h)) { const n = { i: N.length, x, z, y: h, e: [] }; N.push(n); L.push(n); } C.set(i * 1000 + j, L); }
    /* n から m の間の じゃま。0=なし 1=とべば こせる 2=通れない */
    const gate = (n, m) => { const lo = Math.min(n.y, m.y), hi = Math.max(n.y, m.y); let r = 0; for (const u of [.3, .5, .7]) { const x = n.x + (m.x - n.x) * u, z = n.z + (m.z - n.z) * u; let top = 0, rf = 99; for (const s of this.near(x, z)) { if (s.edge || s.st || s.y1 <= hi + STEP || !this.over(s, x, z, .26)) continue; if (s.y0 > lo + .3) { rf = Math.min(rf, s.y0); continue; } if (s.nb || s.y1 > lo + up) return 2; top = Math.max(top, s.y1); } if (rf < hi + 1.5 || (top && rf < top + 1.7)) return 2; if (top) r = 1; } return r; };
    const up1 = Math.min(1.5, up), link = (n, m, dg, g) => { const dh = m.y - n.y; if (dh > up1 || dh < -4.5 || (dg && Math.abs(dh) > STEP)) return; n.e.push([m.i, (dg ? 1.42 : 1) + (dh > STEP ? 2 : dh < -STEP ? .8 : 0) + (g ? 2.4 : 0), g ? 3 : dh > STEP ? 1 : 0]); }, lev = (L, y) => { for (const z of L) if (Math.abs(z.y - y) < STEP + .05) return true; return false; };
    /* 行きと 帰りの じゃまは 同じなので、点どうしは 1回だけ しらべる */ for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (const n of C.get(i * 1000 + j)) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const L = C.get((i + a) * 1000 + j + b); if (!L) continue; const dg = a && b; let p, q; if (dg) { p = C.get((i + a) * 1000 + j); q = C.get(i * 1000 + j + b); if (!p || !q || !p.length || !q.length) continue; } for (const m of L) { const dh = Math.abs(m.y - n.y); if (dh > 4.5) continue; if (dg && (dh > STEP || !lev(p, n.y) || !lev(q, n.y) || !lev(p, m.y) || !lev(q, m.y))) continue; const g = gate(n, m); if (g > 1 || (g && dg)) continue; link(n, m, dg, g); link(m, n, dg, g); } }
    for (const p of this.pads) { const n = this.at(p.x, p.z, p.y); if (!n) continue; const hp = p.v * p.v / 2 / this.gr + p.y, T = 1.55 * p.v / this.gr; for (const m of N) { const d = Math.hypot(m.x - p.x - p.dx * T, m.z - p.z - p.dz * T); if (d < 2.6 && m.y > n.y + .8 && m.y < hp - .4) n.e.push([m.i, 2.4, 2]); } }
    /* 行って もどってこられる点だけを つかう */ const R0 = this.R0 = N.map(() => []); N.forEach(n => n.e.forEach(e => R0[e[0]].push([n.i, e[1], e[2]]))); const s0 = this.at(this.sp[0][0][0], this.sp[0][0][1], 0), fill = f => { const k = new Uint8Array(N.length), Q = [s0.i]; k[s0.i] = 1; while (Q.length) { const i = Q.pop(); for (const e of f(i)) if (!k[e[0]]) { k[e[0]] = 1; Q.push(e[0]); } } return k; }, ok = fill(i => N[i].e), bk = fill(i => R0[i]); this.good = N.filter(n => ok[n.i] && bk[n.i]); N.forEach(n => { n.ok = !!(ok[n.i] && bk[n.i]); }); this.memo = new Map();
  }
  /* 行けない所にある かくれ場所・小物は「さがす物」から はずす */
  tidy() {
    this.spots = this.spots.filter(q => { const n = this.at(q.ex, q.ez, 0), ok = n && n.ok && Math.hypot(n.x - q.ex, n.z - q.ez) < 1.25; if (ok) q.n = n; return ok; }); this.spots.forEach((q, i) => { q.i = i; });
    this.props = this.props.filter(q => { for (let k = 0; k < 8; k++) { const a = k * .785, x = q.x + Math.sin(a) * (q.r + .7), z = q.z + Math.cos(a) * (q.r + .7), n = this.at(x, z, q.y || 0); if (n && n.ok && Math.hypot(n.x - x, n.z - z) < .9) { q.n = n; return true; } } return false; }); this.props.forEach((q, i) => { q.i = i; });
  }
  /* どの家の中か(-1=外) */
  inside(x, z, y = 0) { for (const h of this.hs) if (y < h.h && Math.abs(x - h.x) < h.w && Math.abs(z - h.z) < h.d) return h.i; return -1; }
  /* 線が いちばん先に当たる物。2mごとのマスを たどるので、物が多くても 軽い。cam=カメラ用(外のかこい・小物は すりぬける。まどは ふさがっている あつかい) */
  ray(ox, oy, oz, dx, dy, dz, max = 80, cam) {
    let t = max, h = null, nx = 0, ny = 0, nz = 0; if (dy < -1e-6) { const q = -oy / dy; if (q > 0 && q < t && !this.inPit(ox + dx * q, oz + dz * q)) { t = q; h = 'floor'; ny = 1; } }
    const st = ++this.stamp, G = this.G, si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, zx = Math.abs(dx) < 1e-9, zz = Math.abs(dz) < 1e-9, tx = zx ? 1e9 : 2 / Math.abs(dx), tz = zz ? 1e9 : 2 / Math.abs(dz); let i = Math.floor(ox / 2), j = Math.floor(oz / 2), ax = zx ? 1e9 : ((dx > 0 ? i + 1 : i) * 2 - ox) / dx, az = zz ? 1e9 : ((dz > 0 ? j + 1 : j) * 2 - oz) / dz;
    for (let n = 0; n < 260; n++) {
      const L = G.get(i * 1000 + j); if (L) for (const s of L) {
        if (s.q === st || s.nb) continue; s.q = st; if (cam && (s.edge || s.nc)) continue;
        if (s.rd) { const X = ox - s.x, Z = oz - s.z, A = dx * dx + dz * dz, B = X * dx + Z * dz, C = X * X + Z * Z - s.rd * s.rd; if (C > 0 && (B > 0 || A < 1e-9)) continue; const D = B * B - A * C; if (D < 0) continue; let q = (-B - Math.sqrt(D)) / A, y = oy + dy * q, top = false; if (q < 0 || y > s.y1) { if (dy < 0 && oy > s.y1) { q = (s.y1 - oy) / dy; const x = X + dx * q, z = Z + dz * q; if (x * x + z * z > s.rd * s.rd) continue; top = true; } else continue; } else if (y < s.y0) continue; if (q > 0 && q < t) { t = q; h = s; if (top) { nx = nz = 0; ny = 1; } else { nx = (X + dx * q) / s.rd; nz = (Z + dz * q) / s.rd; ny = 0; } } continue; }
        let a = 0, b = t, m = -1, sg = 0, ok = true; for (let k = 0; k < 3; k++) { const o = k ? k > 1 ? oz : oy : ox, d = k ? k > 1 ? dz : dy : dx, lo = k ? k > 1 ? s.z - s.d : s.y0 : s.x - s.w, hi = k ? k > 1 ? s.z + s.d : s.y1 : s.x + s.w; if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { ok = false; break; } continue; } let p = (lo - o) / d, q = (hi - o) / d, g = -1; if (p > q) { const z = p; p = q; q = z; g = 1; } if (p > a) { a = p; m = k; sg = g; } if (q < b) b = q; if (a > b) { ok = false; break; } }
        if (!ok || m < 0 || a >= t) continue; t = a; h = s; nx = m === 0 ? sg : 0; ny = m === 1 ? sg : 0; nz = m === 2 ? sg : 0;
      }
      if (Math.min(ax, az) > t) break; if (ax < az) { i += si; ax += tx; } else { j += sj; az += tz; }
    }
    if (cam) for (const f of this.wins || (this.wins = this.fr.filter(f => f.k === 'w'))) { const d = f.hz ? dz : dx; if (Math.abs(d) < 1e-6) continue; const q = ((f.hz ? f.z - oz : f.x - ox)) / d; if (q <= .02 || q >= t) continue; const u = f.hz ? ox + dx * q - f.x : oz + dz * q - f.z, y = oy + dy * q - (f.by || 0); if (Math.abs(u) < f.w && y > f.y && y < f.h) { t = q; h = f; nx = f.hz ? 0 : -Math.sign(dx); nz = f.hz ? -Math.sign(dz) : 0; ny = 0; } }
    return { t, h, n: [nx, ny, nz] };
  }
  /* (x,z) から (dx,dz)の向きへ l m 進む間で、y より上にある いちばん低い 天井の高さ */
  ceil(x, z, dx, dz, l, y) { let r = 99; const n = Math.ceil(l / .4); for (let i = 0; i <= n; i++) { const u = n ? l * i / n : 0, X = x + dx * u, Z = z + dz * u; for (const s of this.near(X, Z)) if (s.y0 > y && s.y0 < r && !s.edge && !s.nc && !s.nb && this.over(s, X, Z, .2)) r = s.y0; } return r; }
  see(a, b) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1; return this.ray(a[0], a[1], a[2], d[0] / l, d[1] / l, d[2] / l, l).t >= l - .05; }
  /* t へ向かう道の表。マップが広いので、s から行ける所まで 分かったら 止めて、つづきは 必要なときに しらべる */
  flow(t, s) { let f = this.memo.get(t); if (f) this.memo.delete(t); else { const n = this.N.length; f = { t, nx: new Int32Array(n).fill(-1), jp: new Uint8Array(n), D: new Float32Array(n).fill(1e9), hd: [0], hi: [t], end: false }; f.D[t] = 0; if (this.memo.size > 30) this.memo.delete(this.memo.keys().next().value); } this.memo.set(t, f); return this.grow(f, s); }
  grow(f, s) {
    if (f.end || (s !== undefined && f.D[s] < 1e8 && f.hd[0] > f.D[s] + 6)) return f; const { D, nx, jp, hd, hi } = f, R0 = this.R0;
    while (hd.length) {
      if (s !== undefined && D[s] < 1e8 && hd[0] > D[s] + 14) return f; const d = hd[0], i = hi[0], zd = hd.pop(), zi = hi.pop(), n = hd.length; if (n) { let k = 0; for (;;) { let c = k * 2 + 1; if (c >= n) break; if (c + 1 < n && hd[c + 1] < hd[c]) c++; if (hd[c] >= zd) break; hd[k] = hd[c]; hi[k] = hi[c]; k = c; } hd[k] = zd; hi[k] = zi; } if (d > D[i] + 1e-3) continue;
      for (const e of R0[i]) { const v = d + e[1], j = e[0]; if (v < D[j] - 1e-4) { D[j] = v; nx[j] = i; jp[j] = e[2]; let k = hd.length; hd.push(v); hi.push(j); while (k > 0) { const p = (k - 1) >> 1; if (hd[p] <= v) break; hd[k] = hd[p]; hi[k] = hi[p]; k = p; } hd[k] = v; hi[k] = j; } }
    } f.end = true; return f;
  }
  /* 草むらの中か(しゃがむと 見えなくなる所)。番号 か -1 */
  soft(x, z) { const L = this.gh && this.gh.get(Math.floor(x / 4) * 1000 + Math.floor(z / 4)); if (L) for (const g of L) if (g.rd ? ((x - g.x) / g.w) ** 2 + ((z - g.z) / g.d) ** 2 < 1 : Math.abs(x - g.x) < g.w && Math.abs(z - g.z) < g.d) return g.i; return -1; }
  /* (x,z) から r より近い所の 歩ける点。f(n)=えらぶ条件 */
  rndNear(x, z, r, f) { for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r, L = this.C.get(Math.floor(x + Math.sin(a) * d + this.X) * 1000 + Math.floor(z + Math.cos(a) * d + this.Z)); if (!L || !L.length) continue; const n = L[Math.floor(Math.random() * L.length)]; if (n.ok && (!f || f(n))) return n; } return null; }
  /* 歩ける場所を 1つ。f(n)=えらぶ条件 */
  rnd(r, f) { const G = this.good; for (let i = 0; i < 60; i++) { const n = G[Math.floor((r || Math.random)() * G.length)]; if (!f || f(n)) return n; } return G[0]; }
}

/* ---------- マップを書く道具 ---------- */
class Builder {
  constructor(w, r) { this.w = w; this.r = r; }
  box(x, z, w, d, h, t, o) { return this.w.add(x, z, w, d, h, t, o || {}); }
  cyl(x, z, r, h, t, o) { return this.w.add(x, z, r, r, h, t, Object.assign({ rd: r }, o)); }
  /* 階段。(x,z)=まん中 w=はばの半分 L=長さ h=高さ dir=のぼる向き */
  stair(x, z, w, L, h, dir, t = 'stair', y = 0, o) { const n = Math.max(2, Math.ceil(h / .34)), ax = dir[0] === 'x', sg = dir[1] === '+' ? 1 : -1; for (let i = 0; i < n; i++) { const c = ((i + .5) / n - .5) * L * sg, l = L / n / 2; this.box(x + (ax ? c : 0), z + (ax ? 0 : c), ax ? l : w, ax ? w : l, h * (i + 1) / n, t, Object.assign({ y, st: 1 }, o)); } this.keep(x, z, (ax ? L / 2 : w) + .9, (ax ? w : L / 2) + .9); }
  sp(x, z) { this.w.sp[0].push([x, z]); }
  /* 名前つきの場所(缶の場所・ろうや など) */
  mark(k, x, z) { this.w.pt[k] = [x, z]; this.keep(x, z, 3.4, 3.4); }
  deco(t, x, z, s = 1, o) { this.w.deco.push(Object.assign({ t, x, z, s, m: 1, i: this.w.deco.length }, o)); const q = DH[t]; if (q && !(o && o.ghost)) this.w.add(x, z, q[0] * s, q[0] * s, q[1] * s, 'dk', { rd: q[0] * s, nc: q[0] * s < .5 ? 1 : 0 }); }
  /* ならべて植える */
  row(t, x0, z0, x1, z1, n, s = 1, o) { for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : .5; this.deco(t, U.lerp(x0, x1, u), U.lerp(z0, z1, u), s * this.r.range(.9, 1.15), typeof o === 'function' ? o(i) : o); } }
  /* 地面の色ちがい(道・広場・床) */
  gnd(x, z, w, d, c, c2, p = 0, s = 1, y, o) { this.w.gd.push(Object.assign({ x, z, w, d, c, c2, p, s, y: y === undefined ? .012 + this.w.gd.length * .0012 : y }, o)); }
  road(x0, z0, x1, z1, w, c = '#e3cfa8', c2 = '#d3bc90', p = 6, s = 1, keep = 1) { const X = (x0 + x1) / 2, Z = (z0 + z1) / 2, a = Math.abs(x1 - x0) / 2 + (x0 === x1 ? w : 0), b = Math.abs(z1 - z0) / 2 + (z0 === z1 ? w : 0); this.gnd(X, Z, a, b, c, c2, p, s); if (keep) this.keep(X, Z, a - .3, b - .3); }
  /* ここには ばらまかない */
  keep(x, z, w, d) { this.w.kp.push([x, z, w, d]); }
  /* 草むら。中で しゃがむと 遠くから 見えなくなる。k=しゅるい(parts.js の WD.GR)。物は ばらまかない */
  grass(x, z, w, d, k = 'kusa', o) { const g = Object.assign({ x, z, w, d, k }, o); this.w.gs.push(g); this.keep(x, z, w * .9, d * .9); return g; }
  /* 池など: 入れないが、むこうは見える */
  water(x, z, w, d, o = {}) { this.w.gd.push(Object.assign({ x, z, w, d, c: '#3f9fdc', c2: '#63bdf0', p: 7, s: 1.1, y: .05, rim: '#d9d2c4' }, o)); this.box(x, z, w, d, 1.6, 'none', { nb: 1, y: 0 }); }
  sign(x, y, z, ry, tx, w, h, c = '#ffffff', bg = '#e5533d') { this.w.sg.push({ x, y, z, ry, tx, w, h, c, bg }); }
  /* かべ・へい。(x0,z0)→(x1,z1)。op=[[はじめからの長さ, はば, 'd'とびら 'w'まど 'g'すきま]] */
  run(x0, z0, x1, z1, h, t, o = {}) {
    const w = this.w, hz = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = hz ? Math.abs(x1 - x0) : Math.abs(z1 - z0), sx = Math.sign(x1 - x0), sz = Math.sign(z1 - z0), th = (o.th || .24) / 2, P = u => [x0 + (hz ? sx * u : 0), z0 + (hz ? 0 : sz * u)];
    const seg = (a, b, y0, y1, lo) => { if (b - a < .06 || y1 - y0 < .06) return; const [x, z] = P((a + b) / 2), l = (b - a) / 2; w.add(x, z, hz ? l : th, hz ? th : l, y1 - y0, t, Object.assign({ y: y0, lo }, o.s)); };
    let u = 0; const dh = o.dh || 2.2; for (const [p, q, k] of (o.op || []).slice().sort((a, b) => a[0] - b[0])) {
      const a = p - q / 2, b = p + q / 2, c = P(p); seg(u, a, 0, h); if (k === 'd') { seg(a, b, dh, h, 1); if (o.fr !== 0) w.fr.push({ x: c[0], z: c[1], hz, w: q / 2, k: 'd', h: dh, th, c: o.fc, s: o.s }); } else if (k === 'w') { seg(a, b, 0, .95, 2); seg(a, b, 2.05, h, 1); if (o.fr !== 0) w.fr.push({ x: c[0], z: c[1], hz, w: q / 2, k: 'w', h: 2.05, y: .95, th, c: o.fc, s: o.s }); }
      if (k !== 'w') { w.ds.push([c[0], c[1], q / 2]); this.keep(c[0], c[1], hz ? q / 2 + .15 : 1.5, hz ? 1.5 : q / 2 + .15); } u = b;
    } seg(u, len, 0, h);
  }
  /* 家。n(おく) s(手前) e(右) w(左) = [[まん中からのずれ, はば, 'd'|'w'|'g']] */
  house(x, z, w, d, o = {}) {
    const S = WD.STY[o.sty || 'eu'], h = o.h || S.h || 2.8, q = { i: this.w.hs.length, x, z, w, d, h, sty: o.sty || 'eu', c: o.c || S.c, rc: o.rc || S.rc, roof: o.roof || S.roof, rh: o.rh || S.rh || 1.7, ch: o.ch, o }; this.w.hs.push(q); const s = { c: q.c, sty: q.sty, hi: q.i }, fc = o.fc, op = (L, len, fl) => (L || []).map(a => [fl ? len - (a[0] + len / 2) : a[0] + len / 2, a[1], a[2]]), T = o.th || .24, dh = o.dh || 2.2;
    this.run(x - w, z - d, x + w, z - d, h, 'hw', { op: op(o.n, w * 2), s, fc, th: T, dh }); this.run(x - w, z + d, x + w, z + d, h, 'hw', { op: op(o.s, w * 2), s, fc, th: T, dh }); this.run(x - w, z - d, x - w, z + d, h, 'hw', { op: op(o.w, d * 2), s, fc, th: T, dh }); this.run(x + w, z - d, x + w, z + d, h, 'hw', { op: op(o.e, d * 2), s, fc, th: T, dh });
    for (const e of this.w.S) if (e.hi === q.i && e.t === 'hw' && !e.inn) { const hz = e.w > e.d; e.iu = hz ? [0, e.z < z ? 1 : -1] : [e.x < x ? 1 : -1, 0]; }
    if (q.roof !== 'none') this.box(x, z, w + .35, d + .35, q.rh, 'none', { y: h, hi: q.i, rf: 1 }); const f = o.fl || S.fl; this.gnd(x, z, w, d, f[0], f[1], f[2], f[3], undefined, { fl: 1 }); this.keep(x, z, w + .2, d + .2); q.kp = this.w.kp.length - 1; return q;
  }
  /* 家の中の しきり */
  inner(H, x0, z0, x1, z1, op) { this.run(H.x + x0, H.z + z0, H.x + x1, H.z + z1, H.h, 'hw', { op: (op || []), s: { c: H.c, sty: H.sty, hi: H.i, inn: 1 } }); }
  prop(k, x, z, ry = 0, o) { const p = WD.PR[k]; if (!p) throw new Error('prop ' + k); const b = p.b, turn = b && Math.abs(Math.sin(ry)) > .7, q = Object.assign({ k, x, z, ry, r: p.r, y: 0 }, o); this.w.add(x, z, b ? (turn ? b[1] : b[0]) : p.r, b ? (turn ? b[0] : b[1]) : p.r, p.h, 'pr', { y: q.y, rd: b ? undefined : p.r, p: q, nc: 1 }); this.w.props.push(q); return q; }
  /* かくれられる場所。f=正面の向き(0=手前) */
  spot(k, x, z, f = 0, o) { const p = WD.SK[k]; if (!p) throw new Error('spot ' + k); const b = p.b, turn = b && Math.abs(Math.sin(f)) > .7, w = b ? (turn ? b[1] : b[0]) : p.r, d = b ? (turn ? b[0] : b[1]) : p.r, q = Object.assign({ k, x, z, f, r: Math.max(w, d), ex: x + Math.sin(f) * ((b ? b[1] : p.r) + .62), ez: z + Math.cos(f) * ((b ? b[1] : p.r) + .62) }, o); this.w.add(x, z, w, d, p.h, 'sp', { rd: b ? undefined : p.r, p: q, nc: p.h < 1.7 ? 1 : 0 }); this.w.spots.push(q); return q; }
  /* あいている所か。pad=まわりの すきま */
  fits(x, z, r, pad, flush) {
    const w = this.w; if (Math.abs(x) > w.X - r - .3 || Math.abs(z) > w.Z - r - .3) return false; for (const s of w.S) { if (s.y0 > 1.7) continue; const X = Math.abs(x - s.x), Z = Math.abs(z - s.z), g = s === flush ? .03 : (s.t === 'pr' || s.t === 'sp' || s.t === 'dk') ? pad : flush ? .5 : .95; if (s.rd) { if (Math.hypot(X, Z) < s.rd + r + g) return false; } else if (X < s.w + r + g && Z < s.d + r + g) return false; }
    for (const p of w.pits) if (Math.abs(x - p.x) < p.w + r + 1 && Math.abs(z - p.z) < p.d + r + 1) return false; return true;
  }
  /* ばらまく。L=[[名前, 数]…]、kind='prop'|'spot'、o.a=[x,z,w,d] 場所をかぎる、o.wall=かべぎわに置く割合、o.inn=家の中 */
  scatter(kind, L, o = {}) {
    const w = this.w, r = this.r, T = kind === 'spot' ? WD.SK : WD.PR, bag = []; L.forEach(([k, n]) => { for (let i = 0; i < n; i++) bag.push(k); }); r.shuffle(bag); const hs = o.inn ? w.hs.filter(h => h.o.fur !== 0) : null, A0 = o.a || [0, 0, w.X - 1.4, w.Z - 1.4], WL = w.S.filter(s => s.t !== 'pr' && s.t !== 'sp' && s.t !== 'dk' && s.t !== 'none' && !s.rd && s.y0 < .1 && s.y1 > 1.3 && Math.max(s.w, s.d) > .9 && Math.abs(s.x - A0[0]) < A0[2] + 1 && Math.abs(s.z - A0[1]) < A0[3] + 1); let hi = 0, left = 0;
    for (const k of bag) {
      const p = T[k], R0 = p.b ? Math.max(p.b[0], p.b[1]) : p.r, dp = p.b ? p.b[1] : p.r; let ok = false; for (let tr = 0; tr < 70 && !ok; tr++) {
        const wall = o.wall === undefined ? .62 : o.wall; let x, z, f, fl = null; const Hh = hs && hs.length ? hs[(hi + (tr > 34 ? tr : 0)) % hs.length] : null;
        if (r() < wall || Hh) { const C = Hh ? WL.filter(s => s.hi === Hh.i) : WL; if (!C.length) break; const s = C[r.int(C.length)], hz = s.w > s.d, l = hz ? s.w : s.d; let sd = r() < .5 ? 1 : -1; if (Hh && !s.inn) sd = hz ? (s.z < Hh.z ? 1 : -1) : (s.x < Hh.x ? 1 : -1); else if (s.hi !== undefined && !s.inn && !hs) { const h = w.hs[s.hi]; sd = hz ? (s.z < h.z ? -1 : 1) : (s.x < h.x ? -1 : 1); } if (l < R0 + .1) continue; const u = r.range(-l + R0, l - R0); x = s.x + (hz ? u : sd * (s.w + dp + .07)); z = s.z + (hz ? sd * (s.d + dp + .07) : u); f = hz ? (sd > 0 ? 0 : Math.PI) : sd * Math.PI / 2; fl = s; }
        else { x = A0[0] + r.range(-1, 1) * A0[2]; z = A0[1] + r.range(-1, 1) * A0[3]; f = r.int(4) * Math.PI / 2; }
        const rr = Math.max(p.b ? Math.min(p.b[0], p.b[1]) : 0, p.r || 0) || R0; if (!this.fits(x, z, fl ? Math.min(rr, dp) : R0, o.gap || 1.05, fl)) continue; if (fl && R0 > dp + .1 && !this.side(x, z, R0, f, fl)) continue;
        let bad = false; for (let i = 0; i < w.kp.length; i++) { const q = w.kp[i]; if (hs && w.hs.some(h => h.kp === i)) continue; if (Math.abs(x - q[0]) < q[2] + dp * .6 && Math.abs(z - q[1]) < q[3] + dp * .6) { bad = true; break; } } if (bad) continue;
        if (!hs && w.hs.some(h => Math.abs(x - h.x) < h.w && Math.abs(z - h.z) < h.d)) continue; /* かべぎわは 正面が ふさがっていないこと */ if (kind === 'spot' && !this.fits(x + Math.sin(f) * (dp + .75), z + Math.cos(f) * (dp + .75), .3, .15, fl)) continue;
        if (kind === 'spot') this.spot(k, x, z, f); else this.prop(k, x, z, fl || p.b ? f : r() * 6.28); ok = true; hi++;
      } if (!ok) left++;
    } return left;
  }
  side(x, z, R0, f, fl) { const cx = Math.abs(Math.cos(f)) > .7 ? 1 : 0; for (const k of [-1, 1]) if (!this.fits(x + (cx ? k * (R0 - .2) : 0), z + (cx ? 0 : k * (R0 - .2)), .22, .3, fl)) return false; return true; }
}
WD.World = World; WD.Builder = Builder;
/* 同じマップを くりかえし遊ぶときのために 2つまで とっておく */
const keep = []; WD.world = (def, seed) => { const k = def.n + '|' + seed + '|' + (def.jr || ''); let q = keep.find(v => v.k === k); if (!q) { q = { k, w: new World(def, seed) }; keep.push(q); if (keep.length > 2) keep.shift(); } return q.w; };
})();
