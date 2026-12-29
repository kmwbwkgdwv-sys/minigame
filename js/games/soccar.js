/* soccar.js — 車でサッカー。ジャンプと ブーストで 大きなボールを ゴールへ
 *
 *  ・場は 角の丸い箱。床と かべの さかいは 丸くつながっていて(半径F)、車で かべも のぼれる。surf() が いちばん近い面を返す
 *  ・自分の車は 自分の端末で動かす。ボールは さわった人の端末が すぐに はねかえし、'bt' で全員に知らせる。b.n=さわった回数(大きいほど新しい)
 *  ・ゴールの判定・得点・はじめの位置に もどすのは リーダー。W.ph 0=試合中 1=ゴールのあと 2=もう一度 はじめるまで  W.pt=つぎに進む時刻
 *  ・スティックは カメラから見た向き。カメラは いつも ボールのほうを向くので、前に たおすと ボールへ 走る
 *  ・車: x,y,z=まん中(面から CR) f=前の向き n=上の向き(3次元) bs=ブーストの のこり0〜1 air fl=とびこみ中
 */
(function () {
'use strict';
const TW = window.TW, { U, FX, HUD: H, Audio: A, Kit: K } = TW, cl = U.clamp, sm = U.smooth, PI = Math.PI, SC = TW.Soccar = {};
const CR = .5, HB = [.8, .5, 1.2], GD = 3.4, HH = 9, FI = 3.6, V0 = 14.5, VB = 23, DUR = 125;
/* X,Z=広さの半分 g=車の重力 bg=ボールの重力 gr=すべりにくさ br=ボールの大きさ bo=床の はずみ bw=かべの はずみ bm=はねる物 mv=ゴールが動く n=ボールの数 jp=とび台 GW GH=ゴール */
const MAPS = SC.MAPS = [
  { n: '夕やけスタジアム', th: 'autumn' }, { n: 'つるつる 氷のドーム', th: 'snow', gr: 2.1 }, { n: '月の 競技場', th: 'space', g: 13, bg: 6.5, bo: .74 },
  { n: 'プリンアリーナ', th: 'candy', bm: [[0, -9], [0, 9], [-12, 0], [12, 0]] }, { n: '火の山ジャンプ', th: 'lava', jp: [[-13, -9], [13, 9], [-13, 9], [13, -9], [0, -11.5], [0, 11.5]] }, { n: 'うごくゴールの海', th: 'beach', mv: 6.5 },
  { n: 'ボール2こ さくら広場', th: 'sakura', nb: 2 }, { n: '竹やぶの 小さな場', th: 'bamboo', X: 20, Z: 12.5, GW: 4.2, GH: 4 }, { n: 'でっかい手まり', th: 'meadow', br: 2.7, GW: 7.4, GH: 7.2, bo: .7 }, { n: '夜まつり はねるかべ', th: 'matsuri', bw: 1.12, bo: .72 }
];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/* 床の上の向き w を、上の向きが n の面の上に うつす(かべへ向かうと 上へ のぼる) */
const lay = (w, n) => { const c = 1 + n[1], k = c < .02 ? 0 : (w[0] * n[0] + w[2] * n[2]) / c; return nrm([w[0] - k * n[0], -(w[0] * n[0] + w[2] * n[2]), w[2] - k * n[2]]); };

class Soccar extends TW.Game {
  init() {
    const M = this.map, W = this.W; this.X = M.X || 27; this.Z = M.Z || 17.5; this.C = M.X ? 6 : 8; this.F = FI; this.GW = M.GW || 5.2; this.GH = M.GH || 5; this.BR = M.br || 1.7; this.gv = M.g || 27; this.bg = M.bg || 13.5; this.GD = Math.max(GD, (M.br || 0) * 2); this.grip = M.gr || 8.5; this.env = K.env(M.th); this.env.fog = [70, 190]; this.snap = 7; this.xmax = .22; this.keepT = true; this.bnd = null; this.dur = this.cfg.opt && this.cfg.opt.s || DUR; this.d0 = this.dur;
    const nb = M.nb || 1; this.B = Array.from({ length: nb }, (_, i) => this.nb(i)); this.bm = (M.bm || []).map(p => ({ x: p[0], z: p[1], r: 1.5, t: 0 })); this.jp = (M.jp || []).map(p => ({ x: p[0], z: p[1], t: 0 }));
    this.pads = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.pads.push([sx * this.X * .72, sz * this.Z * .74, 1]); for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) this.pads.push([sx * this.X * .36, sz * this.Z * (sx ? .3 : .62), .34]); this.pt = this.pads.map(() => -9);
    Object.assign(W, { ph: 0, pt: 0, kn: 0, g: [0, 0], ex: 0, tm: 0, b: this.B.map(b => this.pk(b)) }); this.kn = 0; this.slots.forEach(s => { Object.assign(this.A[s], { bs: .4, f: [0, 0, 1], n: [0, 1, 0], air: 0, jn: 0, fl: 0, fa: 0, jt: 0, bon: false, wh: 0, sw: 0, hf: 0, spn: 0, te: -9, lt: 0, dm: -9 }); this.kick(this.A[s]); }); this.sf = 0; this.cy = undefined; this.build();
  }
  nb(i) { const k = this.map.nb > 1 ? (i ? 1 : -1) * 6 : 0; return { x: 0, y: (this.map.br || 1.7) + .02, z: k, vx: 0, vy: 0, vz: 0, n: 0, my: -9, ox: 0, oy: 0, oz: 0, q: [1, 0, 0, 0, 1, 0, 0, 0, 1], lt: -1, l2: -1, ly: 0, lx: 0, dead: 0 }; }
  pk(b) { return [U.q(b.x), U.q(b.y), U.q(b.z), U.q(b.vx), U.q(b.vy), U.q(b.vz), b.n, b.dead ? 1 : 0]; }
  /* はじめの位置 */
  kick(a) {
    const s = a.s, i = this.slots.indexOf(s), n = this.slots.length, X = this.X, Z = this.Z; let p; if (this.team) { const k = this.cfg.tm[s], b = this.ix[s]; p = [(k ? 1 : -1) * X * (b ? .72 : .5), (b ? -1 : 1) * Z * .28 * (k ? -1 : 1)]; } else { const q = n < 3 ? [[-.55, 0], [.55, 0]][i] : [[-.5, -.45], [.5, .45], [.5, -.45], [-.5, .45]][i]; p = [q[0] * X, q[1] * Z]; }
    const l = Math.hypot(p[0], p[1]) || 1; Object.assign(a, { x: p[0], y: CR, z: p[1], vx: 0, vy: 0, vz: 0, kx: 0, kz: 0, f: [-p[0] / l, 0, -p[1] / l], n: [0, 1, 0], air: 0, jn: 0, fl: 0, jt: 0, stun: 0, spn: 0, bs: Math.max(a.bs, .4) }); a.dir = a.vdir = Math.atan2(a.f[0], a.f[2]);
  }
  gz(k, t = this.simT) { return this.map.mv ? Math.sin(t * .55 + (k > 0 ? PI : 0)) * this.map.mv : 0; }

  /* ================= 場の形 ================= */
  /* はしまでの長さ(内がわが プラス)と、内がわへの向き */
  sd(x, z) { const { X, Z, C } = this, ax = Math.abs(x), az = Math.abs(z), qx = ax - X + C, qz = az - Z + C, sx = x < 0 ? 1 : -1, sz = z < 0 ? 1 : -1; if (qx > 0 && qz > 0) { const l = Math.hypot(qx, qz) || 1e-6; return [C - l, qx / l * sx, qz / l * sz]; } return X - ax < Z - az ? [X - ax, sx, 0] : [Z - az, 0, sz]; }
  /* いちばん近い面 [長さ, 向きx,y,z] */
  surf(x, y, z) {
    const { X, GW, GH } = this, k = x < 0 ? -1 : 1, ax = Math.abs(x), dz = z - this.gz(k), adz = Math.abs(dz); if (adz < GW && y < GH && ax > X - this.F - .2) { let b = [y, 0, 1, 0]; if (ax > X) { const e = GW - adz, t = GH - y, q = X + this.GD - ax; if (e < b[0]) b = [e, 0, 0, dz < 0 ? 1 : -1]; if (t < b[0]) b = [t, 0, -1, 0]; if (q < b[0]) b = [q, -k, 0, 0]; } return b; }
    const [d, nx, nz] = this.sd(x, z), F = Math.abs(nx) > .5 ? (this.map.mv ? 0 : this.F * sm(GW + .3, GW + 3.6, adz)) : this.F; if (F > .05 && d < F && y < F) { const p = F - d, q = F - y, l = Math.hypot(p, q) || 1e-6; return [F - l, nx * p / l, q / l, nz * p / l]; } const t = HH - y; if (y <= d && y <= t) return [y, 0, 1, 0]; return t < d ? [t, 0, -1, 0] : [d, nx, 0, nz];
  }
  /* ゴールの わく(柱と 上のぼう)に いちばん近い点 */
  frame(x, y, z) { const k = x < 0 ? -1 : 1, X = this.X * k, g = this.gz(k), GW = this.GW, GH = this.GH; if (Math.abs(x) < this.X - 4) return null; const zc = cl(z, g - GW, g + GW), P = [[X, cl(y, 0, GH), g - GW], [X, cl(y, 0, GH), g + GW], [X, GH, zc]]; let b = null, v = 9; for (const p of P) { const d = Math.hypot(x - p[0], y - p[1], z - p[2]); if (d < v) { v = d; b = p; } } return b && [v, b]; }

  /* ================= ボール ================= */
  phys(b, h, soft) {
    const R1 = this.BR, M = this.map; b.vy -= this.bg * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; let gr = false;
    const hit = (d, nx, ny, nz, e) => { b.x += nx * d; b.y += ny * d; b.z += nz * d; const v = b.vx * nx + b.vy * ny + b.vz * nz; if (v < 0) { const k = -v < 1.5 ? 0 : e; b.vx -= (1 + k) * v * nx; b.vy -= (1 + k) * v * ny; b.vz -= (1 + k) * v * nz; if (!soft && -v > 3.2 && this.simT > 0) { this.bsfx(b, -v); } } };
    for (let i = 0; i < 2; i++) { const s = this.surf(b.x, b.y, b.z); if (s[0] >= R1) break; if (s[2] > .7) gr = true; hit(R1 - s[0], s[1], s[2], s[3], s[2] > .7 ? M.bo || .6 : M.bw || .78); } const f = this.frame(b.x, b.y, b.z); if (f && f[0] < R1 + .2) { const p = f[1], l = f[0] || .01; hit(R1 + .2 - f[0], (b.x - p[0]) / l, (b.y - p[1]) / l, (b.z - p[2]) / l, .7); }
    for (const q of this.bm) { const x = b.x - q.x, z = b.z - q.z, d = Math.hypot(x, z) || .01, m = R1 + q.r; if (d >= m || b.y > 3.4) continue; const nx = x / d, nz = z / d, v = b.vx * nx + b.vz * nz; b.x = q.x + nx * m; b.z = q.z + nz * m; if (v < 2) { const k = Math.max(13, -v * 1.15); b.vx += nx * (k - v); b.vz += nz * (k - v); b.vy = Math.max(b.vy, 4); if (!soft) { q.t = .3; A.at('taiko', this.vol(b)); } } }
    const k = Math.exp(-(gr ? .32 : .05) * h); b.vx *= k; b.vz *= k; if (!gr) b.vy *= k; const v = Math.hypot(b.vx, b.vy, b.vz), mx = 38; if (v > mx) { b.vx *= mx / v; b.vy *= mx / v; b.vz *= mx / v; }
  }
  vol(p) { const F = this.foc(); return cl(1.1 - Math.hypot(p.x - F.x, p.z - F.z) / 46, .12, 1); }
  bsfx(b, v) { if (this.simT - (b.st || -9) < .09) return; b.st = this.simT; A.at('drop', this.vol(b) * cl(v / 14, .25, 1)); if (v > 7) FX.ring(b.x, Math.max(.05, b.y - this.BR), b.z, 1.6, '#ffffff', .3); }
  /* W の ボールを 取りこむ。自分の知っている ほうが 新しければ 待つ */
  onW() { const W = this.W; if (W.ex && this.exT === undefined) this.hon_ex(); const n = cl(this.simT - (W.tm || 0), 0, .3); W.b.forEach((w, i) => { const b = this.B[i]; if (!b) return; if ((w[6] < b.n && this.simT - b.my < .45) || (w[6] === b.n && this.simT - (b.mm || -9) < .13)) return; const q = { x: w[0], y: w[1], z: w[2], vx: w[3], vy: w[4], vz: w[5] }; if (!w[7] && W.ph !== 2) for (let k = 0; k < n * 60; k++) this.phys(q, 1 / 60, true); this.warp(b, q); b.n = w[6]; b.dead = w[7]; }); }
  warp(b, q) { b.ox += b.x - q.x; b.oy += b.y - q.y; b.oz += b.z - q.z; if (Math.hypot(b.ox, b.oy, b.oz) > 7) b.ox = b.oy = b.oz = 0; b.x = q.x; b.y = q.y; b.z = q.z; b.vx = q.vx; b.vy = q.vy; b.vz = q.vz; }
  /* 車と ボール。a は 自分の動かす車 */
  carBall(a, b, i) {
    const R1 = this.BR, rt = crs(a.n, a.f), c = [a.x + a.n[0] * .1, a.y + a.n[1] * .1, a.z + a.n[2] * .1], d = [b.x - c[0], b.y - c[1], b.z - c[2]]; if (Math.hypot(d[0], d[1], d[2]) > R1 + 1.7) return; const l = [cl(dot(d, rt), -HB[0], HB[0]), cl(dot(d, a.n), -HB[1], HB[1]), cl(dot(d, a.f), -HB[2], HB[2])], p = [0, 1, 2].map(k => c[k] + rt[k] * l[0] + a.n[k] * l[1] + a.f[k] * l[2]), e = [b.x - p[0], b.y - p[1], b.z - p[2]], m = Math.hypot(e[0], e[1], e[2]); if (m > R1) return; const n = m > .01 ? e.map(v => v / m) : [0, 1, 0]; b.x = p[0] + n[0] * R1; b.y = p[1] + n[1] * R1; b.z = p[2] + n[2] * R1; if (b.y < R1) b.y = R1;
    const rv = [b.vx - a.vx, b.vy - a.vy, b.vz - a.vz], vr = dot(rv, n); if (vr > .2) return; const j = -vr * 1.32; b.vx += n[0] * j; b.vy += n[1] * j; b.vz += n[2] * j; a.vx -= n[0] * j * .1; a.vy -= n[1] * j * .1; a.vz -= n[2] * j * .1; const sp = Math.min(20, Math.hypot(rv[0], rv[1], rv[2])); let pw = 0;
    if (sp > 3.5 || a.fl > 0) { /* きもちよく とぶように、車から ボールへの 向きに もう少し おす */ const u = nrm([d[0], d[1] * .38 + .16, d[2]]); pw = sp * .42 + (a.fl > 0 ? 6 : 0); b.vx += u[0] * pw; b.vy += u[1] * pw + (a.fl > 0 ? 1.6 : 0); b.vz += u[2] * pw; this.aim(a, b); }
    b.lt = a.s; b.my = b.mm = this.simT; const big = j + pw; if (this.simT - a.te > .1) { a.te = this.simT; b.n++; this.emit(a.s, 'bt', i, U.q(b.x), U.q(b.y), U.q(b.z), U.q(b.vx), U.q(b.vy), U.q(b.vz), U.q3(this.simT), b.n, Math.round(big)); }
  }
  /* ゴールへ むかっている球は、すこしだけ ゴールの まん中へ まげる(全員おなじ) */
  aim(a, b) { const sp = Math.hypot(b.vx, b.vz); if (sp < 7) return; let best = null, bv = .8; for (const k of [-1, 1]) { if (this.team && this.cfg.tm[a.s] === (k < 0 ? 0 : 1)) continue; const x = k * this.X - b.x, z = this.gz(k) - b.z, l = Math.hypot(x, z) || 1, c = (x * b.vx + z * b.vz) / l / sp; if (c > bv) { bv = c; best = [x / l, z / l]; } } if (!best) return; const q = .34; let x = b.vx / sp * (1 - q) + best[0] * q, z = b.vz / sp * (1 - q) + best[1] * q; const l = Math.hypot(x, z) || 1; b.vx = x / l * sp; b.vz = z / l * sp; }

  /* ================= 車 ================= */
  step(a, inp, h, live) {
    const W = this.W, T = this.simT, go = live && W.ph !== 2, me = this.isMe(a.s); if (this.kn !== W.kn) { this.kn = W.kn; for (const s of this.slots) if (this.A[s].mine) this.kick(this.A[s]); this.cy = undefined; } a.jt -= h; a.fl = Math.max(0, a.fl - h); if (a.stun > 0) a.stun -= h; if (a.spn > 0) a.spn -= h; a.bs = Math.min(1, a.bs + h * .055);
    let wx = 0, wz = 0; if (go && a.stun <= 0) { if (inp.wx !== undefined) { wx = inp.wx; wz = inp.wz; } else { const c = this.cy || 0, s = Math.sin(c), q = Math.cos(c); wx = s * inp.y - q * inp.x; wz = q * inp.y + s * inp.x; } } let m = Math.hypot(wx, wz); if (m > 1) { wx /= m; wz /= m; m = 1; } const w = m > .12 ? [wx / m, 0, wz / m] : null;
    const v = [a.vx, a.vy, a.vz], s = this.surf(a.x, a.y, a.z), n0 = [s[1], s[2], s[3]]; let gr = s[0] < CR + .12 && dot(v, n0) < 2.2 && a.jt <= 0; if (gr && n0[1] < .35 && Math.hypot(v[0], v[1], v[2]) < 5.5) gr = false; /* かべの上で とまると 落ちる */ const bon = go && a.stun <= 0 && !!inp.b && a.bs > .01 && (w || !gr); a.bon = bon; if (bon) a.bs = Math.max(0, a.bs - h * .42); let f = a.f;
    if (gr) {
      if (a.air) { a.air = 0; a.jn = 0; if (a.fa > .35 && me) A.play('hit'); a.fa = 0; } a.n = nrm([0, 1, 2].map(i => U.damp(a.n[i], n0[i], 22, h))); const n = a.n; f = nrm(f.map((q, i) => q - n[i] * dot(f, n))); let sp = dot(v, f), tg = 0; if (w) { const ft = lay(w, n), c = cl(dot(f, ft), -1, 1), an = Math.acos(c), sg = dot(crs(f, ft), n) >= 0 ? 1 : -1, rate = c < -.4 && sp < 6 ? 9 : 3.1 + 2.7 * sm(0, 9, Math.abs(sp)), da = Math.min(an, rate * h) * sg, rt = crs(n, f), cs = Math.cos(da), sn = Math.sin(da); f = nrm(f.map((q, i) => q * cs + rt[i] * sn)); a.sw = U.damp(a.sw, cl(an * sg * 1.6, -1, 1), 9, h); tg = m * Math.max(.3, c > -.4 ? .45 + .55 * Math.max(0, c) : .3) * (bon ? VB : V0) * (a.vk || 1); } else a.sw = U.damp(a.sw, 0, 9, h); if (bon) tg = Math.max(tg, VB * .9);
      const ac = sp < tg ? (bon ? 40 : 25) : w ? 17 : 11; sp += cl(tg - sp, -ac * h, ac * h); const rt = crs(n, f), sl = dot(v, rt) * Math.exp(-(a.spn > 0 ? 1 : this.grip) * h), vn = Math.min(0, dot(v, n)); for (let i = 0; i < 3; i++) v[i] = f[i] * sp + rt[i] * sl + n[i] * (vn - 9 * h); /* 坂では すべり落ちる */ const g = this.gv * (n[1] < .97 ? .55 : 0); v[1] -= g * h; const q = -g * h * n[1]; for (let i = 0; i < 3; i++) v[i] -= n[i] * q;
      if (go && inp.ap && a.stun <= 0) { for (let i = 0; i < 3; i++) v[i] += n[i] * (this.map.g ? 7.5 : 10.4); a.jt = .14; a.air = 1; a.jn = 1; a.fa = 0; if (me) A.play('jump'); FX.dust(a.x, a.y - .4, a.z); }
    } else {
      a.air = 1; a.fa += h; v[1] -= this.gv * h; a.n = nrm([0, 1, 2].map(i => U.damp(a.n[i], i === 1 ? 1 : 0, 4.5, h))); f = nrm(f.map((q, i) => q - a.n[i] * dot(f, a.n))); if (w) { const ft = lay(w, a.n), c = cl(dot(f, ft), -1, 1), sg = dot(crs(f, ft), a.n) >= 0 ? 1 : -1, da = Math.min(Math.acos(c), 3.6 * h) * sg, rt = crs(a.n, f); f = nrm(f.map((q, i) => q * Math.cos(da) + rt[i] * Math.sin(da))); v[0] += w[0] * 7 * h; v[2] += w[2] * 7 * h; a.sw = U.damp(a.sw, 0, 9, h); }
      if (bon) { const b = this.map.g ? .6 : 1; v[0] += f[0] * 17 * h; v[2] += f[2] * 17 * h; v[1] += 41 * b * h; if (v[1] > 9) v[1] = 9; const q = Math.hypot(v[0], v[2]); if (q > VB) { v[0] *= VB / q; v[2] *= VB / q; } }
      if (go && inp.ap && a.jn < 2 && a.stun <= 0) { a.jn = 2; const d = w || f; v[0] += d[0] * 9.5; v[2] += d[2] * 9.5; v[1] = Math.max(v[1], this.map.g ? 2.4 : 3.8); a.fl = .55; a.fd = Math.atan2(d[0] * f[2] - d[2] * f[0], d[0] * f[0] + d[2] * f[2]); if (me) A.play('dash'); }
    }
    a.f = f; a.x += v[0] * h; a.y += v[1] * h; a.z += v[2] * h; for (let i = 0; i < 2; i++) { const q = this.surf(a.x, a.y, a.z); if (q[0] >= CR) break; const d = CR - q[0], e = dot(v, [q[1], q[2], q[3]]); a.x += q[1] * d; a.y += q[2] * d; a.z += q[3] * d; if (e < 0) { v[0] -= e * q[1]; v[1] -= e * q[2]; v[2] -= e * q[3]; } } const fr = this.frame(a.x, a.y, a.z); if (fr && fr[0] < .95) { const p = fr[1], l = fr[0] || .01, nn = [(a.x - p[0]) / l, (a.y - p[1]) / l, (a.z - p[2]) / l], e = dot(v, nn); a.x += nn[0] * (.95 - l); a.y += Math.max(0, nn[1] * (.95 - l)); a.z += nn[2] * (.95 - l); if (e < 0) for (let i = 0; i < 3; i++) v[i] -= 1.3 * e * nn[i]; }
    for (const q of this.bm) { const x = a.x - q.x, z = a.z - q.z, d = Math.hypot(x, z) || .01; if (d > q.r + .85 || a.y > 3) continue; const nx = x / d, nz = z / d, e = v[0] * nx + v[2] * nz; a.x = q.x + nx * (q.r + .85); a.z = q.z + nz * (q.r + .85); if (e < 1) { v[0] += nx * (9 - e); v[2] += nz * (9 - e); v[1] = Math.max(v[1], 3); q.t = .3; if (me) A.play('taiko'); } } for (const q of this.jp) if (gr && Math.hypot(a.x - q.x, a.z - q.z) < 1.5 && a.jt <= 0) { v[1] = 15; a.jt = .2; a.air = 1; a.jn = 0; q.t = .4; A.at('launch', this.vol(a)); }
    a.vx = v[0]; a.vy = v[1]; a.vz = v[2]; a.wh += dot(v, f) * h * 2.4; a.dir = Math.atan2(f[0], f[2]); if (live) { this.bump(a, h); if (W.ph === 0) this.B.forEach((b, i) => { if (!b.dead) this.carBall(a, b, i); }); this.take(a); } void T;
  }
  /* 車どうし */
  bump(a) {
    for (const s of this.slots) { const b = this.A[s]; if (b === a) continue; const x = a.x - b.x, y = a.y - b.y, z = a.z - b.z, d = Math.hypot(x, y, z) || .01; if (d > 2) continue; const n = [x / d, y / d * .5, z / d], e = (a.vx - b.vx) * n[0] + (a.vz - b.vz) * n[2]; a.x += n[0] * (2 - d) * .5; a.z += n[2] * (2 - d) * .5; if (e < 0) { a.vx -= n[0] * e * .62; a.vz -= n[2] * e * .62; }
      /* ブーストで ぶつけると ふっとばす */ if (a.bon && -e > 13 && this.simT - a.dm > 1 && b.spn <= 0 && !this.same(a.s, s)) { const c = (a.f[0] * -x + a.f[2] * -z) / d; if (c > .6) { a.dm = this.simT; this.emit(a.s, 'dm', s, U.q(-x / d), U.q(-z / d)); } } }
  }
  take(a) { this.pads.forEach((p, i) => { if (this.simT < this.pt[i] || a.bs > .985 || a.y > 1.6 || Math.hypot(a.x - p[0], a.z - p[1]) > (p[2] > .5 ? 1.7 : 1.35)) return; this.pt[i] = this.simT + (p[2] > .5 ? 9 : 5); a.bs = Math.min(1, a.bs + p[2]); this.emit(a.s, 'pd', i); }); }
  on_pd(s, [i]) { const p = this.pads[i], me = this.isMe(s); this.pt[i] = Math.max(this.pt[i], this.simT + (p[2] > .5 ? 8.7 : 4.7)); FX.burst(p[0], .5, p[1], p[2] > .5 ? 12 : 6, { col: ['#ffd23f', '#ffffff'], sp: 4, k: 3, s: .22, life: .4, g: 6 }); if (me) A.play(p[2] > .5 ? 'big' : 'coin'); }
  on_dm(s, [t, x, z]) { const b = this.A[t]; FX.hit(b.x, b.y + .4, b.z, '#ffd23f'); FX.smoke(b.x, b.y, b.z, 6, '#ffffff', .6); A.at('smash', this.vol(b)); if (b.mine) { b.vx += x * 13; b.vz += z * 13; b.vy = 9; b.jt = .15; b.air = 1; b.jn = 2; b.stun = .95; b.spn = .95; } if (this.isMe(t)) { H.vib(90); R0.shake(.3); } if (this.isMe(s)) H.banner('ドカン！', 'good', 700); }
  on_bt(s, [i, x, y, z, vx, vy, vz, te, n, pw], loc) {
    const b = this.B[i], a = this.A[s]; if (!b) return; if (!loc) { if (n >= b.n && !b.dead) { const q = { x, y, z, vx, vy, vz }; for (let k = 0, m = cl(this.simT - te, 0, .3) * 60; k < m; k++) this.phys(q, 1 / 60, true); this.warp(b, q); b.n = n; b.my = this.simT; } } if (b.lh !== s) { b.l2 = b.lh; b.lh = s; } b.lt = s; b.hx = x; b.hy = y; b.hz = z; b.ht = this.simT; const v = this.vol(b); if (pw > 4) { FX.hit(x - (x - a.x) * .5, y, z - (z - a.z) * .5, pw > 20 ? '#ffd23f' : '#ffffff'); A.at(pw > 20 ? 'smash' : 'kick', v); if (this.isMe(s)) { H.vib(pw > 20 ? 40 : 15); if (pw > 20) R0.shake(.14); } } else A.at('hit', v * .4); a.hf = .2;
  }
  local(h) {
    const W = this.W; this.B.forEach(b => { const x = b.x, y = b.y, z = b.z; if (this.simT > 0 && !b.dead && W.ph !== 2) this.phys(b, h); const k = Math.exp(-9 * h); b.ox *= k; b.oy *= k; b.oz *= k; /* ころがる向き */ const dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz); if (d > 1e-5) { const an = d / this.BR * (b.y < this.BR + .3 ? 1 : .6), ux = dz / d, uz = -dx / d, c = Math.cos(an), s = Math.sin(an), t = 1 - c, m = b.q, r = [c + ux * ux * t, -uz * s, ux * uz * t, uz * s, c, -ux * s, ux * uz * t, ux * s, c + uz * uz * t], o = []; for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) o[p * 3 + q] = r[p * 3] * m[q] + r[p * 3 + 1] * m[3 + q] + r[p * 3 + 2] * m[6 + q]; b.q = o; } void y; }); for (const q of this.bm) q.t = Math.max(0, q.t - h); for (const q of this.jp) q.t = Math.max(0, q.t - h);
  }

  /* ================= リーダー ================= */
  hostStep() {
    const W = this.W, T = this.simT; if (W.ph === 0) this.B.forEach((b, i) => { if (b.dead) return; const k = b.x < 0 ? -1 : 1; if (Math.abs(b.x) > this.X + this.BR * .45 && Math.abs(b.z - this.gz(k)) < this.GW + .5 && b.y < this.GH + .3) this.goal(b, k, i); });
    else if (W.ph === 1 && T >= W.pt) { if (W.ex) { this.finish(undefined, '', W.g.slice()); return; } W.ph = 2; W.pt = U.q(T + 1.7); W.kn++; this.B.forEach((b, i) => { const n = b.n + 1, q = b.q; Object.assign(b, this.nb(i), { n, q, my: T }); b.lh = b.l2 = -1; }); } else if (W.ph === 2 && T >= W.pt) { W.ph = 0; this.hemit('go'); }
    W.b = this.B.map(b => this.pk(b)); W.tm = U.q3(T);
  }
  goal(b, k, i) {
    const W = this.W, T = this.simT, fr = this.simT - (b.ht || -99) < 14, l = fr && b.lh >= 0 ? b.lh : -1, l2 = b.l2, side = k < 0 ? 0 : 1; let sc = l, as = -1, own = 0; if (this.team) { W.g[1 - side]++; if (l >= 0 && this.cfg.tm[l] === side) { own = 1; sc = l2 >= 0 && this.cfg.tm[l2] !== side ? l2 : this.slots.find(s => this.cfg.tm[s] !== side); } else if (l < 0) sc = this.slots.find(s => this.cfg.tm[s] !== side); if (sc === undefined) sc = -1; if (!own && l2 >= 0 && l2 !== sc && sc >= 0 && this.cfg.tm[l2] === this.cfg.tm[sc]) as = l2; } else if (l2 >= 0 && l2 !== l) as = l2;
    let p = 2, nt = 0; if (sc >= 0 && !own) { if (Math.hypot(b.hx - k * this.X, b.hz) > this.X * .82) { p++; nt |= 1; } if (b.hy > 4) { p++; nt |= 2; } } if (sc >= 0) this.add(sc, own ? 1 : p); if (as >= 0) this.add(as, 1); b.dead = 1; W.ph = 1; W.pt = U.q(T + 2.4); this.hemit('gl', side, sc, as, U.q(b.x), U.q(b.y), U.q(b.z), own, nt); void i;
  }
  hon_go() { A.play('whistle'); H.big('GO！', 'go'); setTimeout(() => H.big(''), 600); }
  hon_gl([side, sc, as, x, y, z, own, nt]) {
    const c = this.team ? TW.TEAMC[1 - side][0] : sc >= 0 ? this.col(sc) : '#ffd23f'; for (const b of this.B) if (Math.hypot(b.x - x, b.z - z) < 5) b.dead = 1; FX.explode(x * .97, y, z, 2.2); FX.confetti(x * .93, 2, z, 40, 3, 11); FX.ring(x * .93, .1, z, 9, c, .8); for (let i = 0; i < 4; i++) FX.firework(x * .9 + U.rr(-3, 3), 5 + i * 1.4, z + U.rr(-6, 6), U.pick([c, '#ffd23f', '#ffffff']), 1.1, 22); A.play('dokan'); A.play('cheer'); A.play('whistle'); R0.shake(.45); this.gt = { t: this.simT, side };
    for (const s of this.slots) { const a = this.A[s]; if (!a.mine) continue; const dx = a.x - x, dz = a.z - z, d = Math.hypot(dx, dz); if (d < 16) { const p = 17 * (1 - d / 19); a.vx += dx / (d || 1) * p; a.vz += dz / (d || 1) * p; a.vy = Math.max(a.vy, p * .7); a.jt = .15; a.air = 1; a.jn = 2; } }
    const mg = this.team && this.slots.includes(this.me) ? this.cfg.tm[this.me] !== side : sc === this.me, ex = [nt & 1 ? '遠くから' : '', nt & 2 ? '空中で' : ''].filter(Boolean).join('・'); H.banner(own ? 'オウンゴール！' : sc >= 0 ? this.nm(sc) + ' が ' + ex + (ex ? ' ' : '') + 'ゴール！' : 'ゴール！', mg ? 'good' : '', 2000); if (as >= 0) H.log('アシスト ' + this.nm(as), this.col(as)); if (mg) A.play('win');
  }
  teamSc() { return this.W.g.slice(); }
  timeUp() { const W = this.W; if (W.ph === 1) { this.dur = this.simT + .1; return; } if (this.team && W.g[0] === W.g[1] && !W.ex) { W.ex = 1; this.dur += 35; this.hemit('ex'); return; } this.finish(undefined, '', this.team ? W.g.slice() : undefined); }
  hon_ex() { if (this.exT !== undefined) return; if (!this.host) this.dur = this.d0 + 35; this.exT = this.simT; H.banner('えんちょう戦！ つぎの 1点で 決まり', 'big', 2400); A.play('jin'); }

  /* ================= CPU ================= */
  bot(a, b, h) {
    const lv = cl(this.lv, 0, 2), T = this.simT, X = this.X; if (a.stun > 0 || this.W.ph === 2) return {}; a.vk = [.84, .94, 1][lv]; b.t = (b.t || 0) - h; let q = null, bc = 1e9; for (const o of this.B) { if (o.dead) continue; const c = Math.hypot(o.x - a.x, o.z - a.z); if (c < bc) { bc = c; q = o; } } if (!q) { /* ゴールのあとは よろこぶ */ return { wx: Math.sin(T * 2 + a.s * 2), wz: Math.cos(T * 2 + a.s * 2), ap: Math.random() < .02 }; }
    if (b.t < 0) { b.t = .12 + (2 - lv) * .06; const p = { x: q.x, y: q.y, z: q.z, vx: q.vx, vy: q.vy, vz: q.vz }, t = cl(bc / 17, .05, 1.3); for (let i = 0; i < t * 30; i++) this.phys(p, 1 / 30, true); b.p = p; const my = this.team ? (this.cfg.tm[a.s] ? 1 : -1) : 0; if (this.team) b.k = -my; else { const v = k => { const x = k * X - p.x, z = this.gz(k) - p.z, l = Math.hypot(x, z) || 1, cx = p.x - a.x, cz = p.z - a.z, c = Math.hypot(cx, cz) || 1; return l * .5 - (x * cx + z * cz) / l / c * 12; }; b.k = v(-1) + (b.k === -1 ? -3 : 0) < v(1) + (b.k === 1 ? -3 : 0) ? -1 : 1; } b.e = U.rr(-1, 1) * [1.5, .8, .35][lv]; const mt = this.mate(a.s); b.df = false; if (mt !== undefined) { const m = this.A[mt], dm = Math.hypot(p.x - m.x, p.z - m.z) + (m.x - p.x) * my * -.25, da = Math.hypot(p.x - a.x, p.z - a.z) + (a.x - p.x) * my * -.25; b.df = dm < da - (b.df ? 0 : 1); } }
    const p = b.p; let tx, tz, boost = false; const gx = b.k * X, gz = this.gz(b.k); if (b.df) { /* まもる人: 自分のゴールと ボールの間 */ const ox = -b.k * X, oz = this.gz(-b.k), u = q.x * -b.k > 0 ? .72 : .5; tx = U.lerp(q.x, ox, u); tz = U.lerp(q.z, oz, u); if (Math.hypot(tx - a.x, tz - a.z) < 2.4) { const x = q.x - a.x, z = q.z - a.z, l = Math.hypot(x, z) || 1; if (q.x * -b.k < X * .35 || l > 13) return { wx: x / l * .1, wz: z / l * .1 }; tx = p.x; tz = p.z; } }
    else { let ux = gx - p.x, uz = gz - p.z; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz) || 1, al = (dx * ux + dz * uz) / d; if (al > .35 || d > 15) { const bk = al > .82 ? .4 : Math.min(4.5, d * .45); tx = p.x - ux * bk - uz * b.e; tz = p.z - uz * bk + ux * b.e; boost = al > .72 && d > 4 && d < 26; } else { const sd = dx * uz - dz * ux > 0 ? 1 : -1; tx = p.x - ux * 6 - uz * sd * 4.4; tz = p.z - uz * 6 + ux * sd * 4.4; } }
    const m = this.X - 1.4, mz = this.Z - 1.4; if (Math.abs(p.x) < X - .5) { tx = cl(tx, -m, m); tz = cl(tz, -mz, mz); } /* ブーストを ひろう */ if (a.bs < .2 && bc > 9) { let v = 9; this.pads.forEach((k, i) => { if (T < this.pt[i]) return; const d = Math.hypot(k[0] - a.x, k[1] - a.z); if (d < v) { v = d; tx = k[0]; tz = k[1]; } }); }
    const x = tx - a.x, z = tz - a.z, l = Math.hypot(x, z) || 1, o = { wx: x / l, wz: z / l }; const fw = (a.f[0] * x + a.f[2] * z) / l; o.b = boost && fw > .88 && a.bs > .12 && (lv > 0 || Math.sin(T * 1.3 + a.s) > .2); /* とぶ */ const d2 = Math.hypot(q.x - a.x, q.z - a.z), hi = q.y - this.BR; b.jc = (b.jc || 0) - h; if (!a.air && b.jc < 0 && d2 < 5.2 && hi > 1 && hi < 4.6 && (q.x - a.x) * a.vx + (q.z - a.z) * a.vz > 0 && Math.random() < [.05, .1, .18][lv]) { o.ap = true; b.jc = 1.1; } if (a.air && a.jn === 1 && a.fa > .16 && d2 < this.BR + 2.3 && Math.random() < [.03, .1, .2][lv]) { o.ap = true; } else if (!a.air && b.jc < 0 && d2 < this.BR + 2.6 && fw > .9 && hi < .8 && Math.random() < [.004, .012, .024][lv]) { o.ap = true; b.jc = 1.4; } return o;
  }
  packX(a) { return [U.q(a.f[0]), U.q(a.f[1]), U.q(a.f[2]), U.q(a.n[0]), U.q(a.n[2]), (a.bon ? 1 : 0) | (a.air ? 2 : 0) | (a.fl > 0 ? 4 : 0) | (a.spn > 0 ? 8 : 0) | (a.n[1] < 0 ? 16 : 0), Math.round(a.bs * 100), Math.round((a.fd || 0) * 10)]; }
  unpackX(a, r, i) { const f = r[i + 5] | 0; a.f = nrm([+r[i] || 0, +r[i + 1] || 0, +r[i + 2] || .001]); const x = +r[i + 3] || 0, z = +r[i + 4] || 0; a.n = nrm([x, (f & 16 ? -1 : 1) * Math.sqrt(Math.max(0, 1 - x * x - z * z)), z]); a.bon = !!(f & 1); a.air = f & 2 ? 1 : 0; if (f & 4 && a.fl <= 0) a.fl = .55; if (!(f & 4)) a.fl = 0; if (f & 8) { if (a.spn <= 0) a.spn = .95; } else a.spn = 0; a.bs = (r[i + 6] | 0) / 100; a.fd = (r[i + 7] | 0) / 10; }
  ghost(a, dt) { super.ghost(a, dt); if (a.fl > 0) a.fl = Math.max(.01, a.fl - dt); if (a.spn > 0) a.spn = Math.max(.01, a.spn - dt); a.wh += (a.vx * a.f[0] + a.vy * a.f[1] + a.vz * a.f[2]) * dt * 2.4; }
  adopt(a) { a.jt = 0; a.jn = 2; a.te = this.simT; if (!a.f) a.f = [0, 0, 1]; }
  foc() { const s = this.demo ? 0 : this.slots.includes(this.me) ? this.me : this.slots[0]; return this.A[s]; }
}
const R0 = TW.R; SC.K = { CR, HB, GD, HH, FI, V0, VB, dot, crs, nrm }; TW.SoccarG = Soccar;
const seg = (o, k, L, d) => '<div class="seg" data-o="' + k + '">' + L.map(([v, t]) => '<button data-v="' + v + '" class="' + ((o[k] || d) === v ? 'on' : '') + '">' + t + '</button>').join('') + '</div>', SEC = { 90: 95, 120: 125, 180: 185 };
TW.def({ id: 'soccar', n: '車でサッカー', sub: 'ジャンプと ブーストで ゴール！', cols: ['#2f8bff', '#ffd23f'], orient: 'land', dur: DUR, bgm: 'dash', mapd: MAPS, mapL: '会場', cls: Soccar, score: (v, t) => t ? v + 'ゴール' : v + '点', tscore: v => v + 'ゴール',
  opts: o => { if (!SEC[o.st]) o.st = '120'; return '<span>時間</span>' + seg(o, 'st', [['90', '1分半'], ['120', '2分'], ['180', '3分']], '120'); }, inf: o => '<em>' + ({ 90: '1分半', 180: '3分' }[o.st] || '2分') + '</em>', cupOpt: () => ({ st: '90' }), pack: o => ({ s: SEC[o.st] || 125 }),
  ctl: (t, m) => m ? [['スティック', '走る(前は いつも ボールのほう)'], ['ジャンプ', '空中で もう1回＝とびこみ', 'A'], ['ブースト', 'おしている間 速い。空もとべる', 'B']] : [['WASD', '走る(Wは いつも ボールのほう)'], ['スペース', 'ジャンプ。空中で もう1回＝とびこみ', 'A'], ['K', 'ブースト。空もとべる', 'B']], pad: () => ['stick', 'ジャンプ', 'ブースト'] });
})();
