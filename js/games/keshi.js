/* keshi.js — 消しゴム落とし。みんな いっせいに ねらって、いっせいに はじく。机から おとした方が 勝ち
 *
 *  ・1回の流れ W.ph: 0=ねらう(みんなが きめるか 時間切れまで) 1=はじく 2=ひとやすみ
 *  ・ねらった向きと強さは はじくまで 見せない。リーダーが W.sh に あつめて W.ph=1 にすると、どの端末も 同じ計算(stepB)で 同じ動きになる
 *  ・動きおわった場所は リーダーが W.ps で 配りなおすので、ずれは のこらない
 *  ・ぜんぶ おとされた人は つぎから「けしカス」を 飛ばして じゃまができる */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Input: I, Kit: K } = TW, cl = U.clamp, KE = TW.Keshi = {};
const BX = 8.1, BZ = 4.65, NP = 3, DT = 1 / 120, FR = 8.6, VM = 13.2, MAXT = 12;
/* 物の種類: L=まん中から はしまで r=太さ m=重さ h=高さ */
const KD = KE.KD = [{ L: .5, r: .5, m: 1.9, h: .52, n: '大' }, { L: .38, r: .39, m: 1.1, h: .46, n: '中' }, { L: .25, r: .31, m: .62, h: .4, n: '小' }, { L: 0, r: .24, m: .5, h: .24, n: 'けしカス' }, { L: 0, r: .5, m: 1, h: .5, n: 'みかん' }, { L: 1.05, r: .17, m: .7, h: .3, n: 'えんぴつ' }]; KD.forEach(k => { k.I = k.m * ((k.L + k.r) * (k.L + k.r) + k.r * k.r) / 3; k.R = k.L + k.r; });
/* マップ。wl=うごかない箱 [x,z,w,d,種類]  po=丸い物 [x,z,r,はね返り,種類]  mv=うごく物 [種類,x,z,向き]  ho=あな [x,z,r]  fr=すべりにくさ  wd=風  rot=まわる台の半径  e=はしの さく */
const MAPS = KE.MAPS = [
  { n: '教室の つくえ', th: 'school', wl: [[0, -.2, 1.45, .42, 'pcase'], [0, -BZ + .16, 3.2, .16, 'ruler', 1], [0, BZ - .16, 3.2, .16, 'ruler', 1]], d: 'ふでばこと ものさしが じゃまをする' },
  { n: 'ノートの 上', th: 'note', fr: 1.3, po: [-3.6, -1.8, 0, 1.8, 3.6].map(z => [0, z, .27, .7, 'ring']), mv: [[5, -3.6, 0, .5], [5, 3.6, 0, .5]], d: 'すべりにくい。えんぴつは うごかせる' },
  { n: '給食の おぼん', th: 'tray', fr: .85, wl: [[-BX + .16, -1.9, .16, 2.4, 'rim', 1], [BX - .16, 1.9, .16, 2.4, 'rim', 1], [-3.4, -BZ + .16, 3, .16, 'rim', 1], [3.4, BZ - .16, 3, .16, 'rim', 1], [3.4, -2, .55, .55, 'milk']], po: [[-3.2, 1.7, 1.05, .5, 'bowl'], [.4, .2, .8, .5, 'pudding']], d: 'ふちが ある所は おちない' },
  { n: '理科室の 台', th: 'lab', ho: [[-3.7, 0, 1.15], [3.7, 0, 1.15]], po: [[0, -2.5, .5, .6, 'beaker'], [0, 2.5, .5, .6, 'beaker']], d: '2つの ながしに おちても アウト' },
  { n: 'こたつの みかん', th: 'kotatsu', mv: [[4, 0, 0, 0], [4, -2.3, -1.6, 0], [4, 2.3, 1.6, 0], [4, 2.3, -1.6, 0], [4, -2.3, 1.6, 0], [4, 0, 3, 0], [4, 0, -3, 0]], d: 'みかんを ぶつけて おせる' },
  { n: '氷の 台', th: 'ice', fr: .42, po: [[0, 0, .75, .9, 'ice'], [-4.4, -2.2, .5, .9, 'ice'], [4.4, 2.2, .5, .9, 'ice']], d: 'とても よく すべる。そっと はじこう' },
  { n: 'まわる すし台', th: 'sushi', rot: 3.5, po: [[0, 0, .7, .5, 'teapot']], d: '1回ごとに まん中が まわる' },
  { n: 'せんぷうきの へや', th: 'wind', wd: 3.4, wl: [[-2.6, 0, .4, 1.1, 'book'], [2.6, 0, .4, 1.1, 'book']], d: 'うごいている間 風に ながされる。やじるしを 見よう' },
  { n: 'はね返りの 台', th: 'neon', fr: .8, po: [[0, 0, .8, 1.5, 'bump'], [-4.2, -2, .6, 1.5, 'bump'], [4.2, 2, .6, 1.5, 'bump'], [-4.2, 2.2, .6, 1.5, 'bump'], [4.2, -2.2, .6, 1.5, 'bump']], d: '丸い台に 当たると いきおいよく はね返る' }
];
/* はじめの場所。4すみに 3こずつ */
const COR = [[-1, 1], [1, -1], [-1, -1], [1, 1]], SPOT = [[5.9, 1.9], [6.6, 3.5], [4.6, 3.4]];
const inR = (b, x, z, w, d) => Math.abs(b.x - x) < w && Math.abs(b.z - z) < d;

/* ---------- 計算 ---------- B=物の並び [{k,s,x,z,a,vx,vz,w,on,ag}]  on: 1=台の上 2=おちた 0=ない  ag=だれが 動かしたか */
const hit2 = (a, b, nx, nz, px, pz, e, mu) => { /* n は a→b の向き。b が null なら うごかない物 */
  const A1 = KD[a.k], ox = px - a.x, oz = pz - a.z, B1 = b && KD[b.k], qx = b ? px - b.x : 0, qz = b ? pz - b.z : 0;
  let rx = -(a.vx + a.w * oz), rz = -(a.vz - a.w * ox); if (b) { rx += b.vx + b.w * qz; rz += b.vz - b.w * qx; } const vn = rx * nx + rz * nz; if (vn >= 0) return 0;
  const ra = nx * oz - nz * ox, rb = b ? nx * qz - nz * qx : 0, k = 1 / A1.m + ra * ra / A1.I + (b ? 1 / B1.m + rb * rb / B1.I : 0), j = -(1 + e) * vn / k; const tx = -nz, tz = nx, vt = rx * tx + rz * tz, ta = tx * oz - tz * ox, tb = b ? tx * qz - tz * qx : 0, kt = 1 / A1.m + ta * ta / A1.I + (b ? 1 / B1.m + tb * tb / B1.I : 0), f = cl(-vt / kt, -mu * j, mu * j), X = nx * j + tx * f, Z = nz * j + tz * f;
  a.vx -= X / A1.m; a.vz -= Z / A1.m; a.w -= (X * oz - Z * ox) / A1.I; if (b) { b.vx += X / B1.m; b.vz += Z / B1.m; b.w += (X * qz - Z * qx) / B1.I; } return -vn;
};
/* 2つの線分(物の しん)の いちばん近い所 */
const near2 = (a, b) => {
  const la = KD[a.k].L, lb = KD[b.k].L, ux = Math.sin(a.a), uz = Math.cos(a.a), vx = Math.sin(b.a), vz = Math.cos(b.a), dx = b.x - a.x, dz = b.z - a.z, d = ux * vx + uz * vz, e = dx * ux + dz * uz, f = dx * vx + dz * vz, q = 1 - d * d; let s = q > 1e-4 ? cl((e - f * d) / q, -la, la) : cl(e * .5, -la, la), t = cl(s * d - f, -lb, lb); s = cl(t * d + e, -la, la); return [a.x + ux * s, a.z + uz * s, b.x + vx * t, b.z + vz * t];
};
KE.step = (B, M, h, ev, T, sz, wd) => {
  let mv = false; const F = FR * (M.fr || 1), n = B.length;
  for (const b of B) { if (b.on !== 1) continue; const v = Math.hypot(b.vx, b.vz), D = KD[b.k]; if (v > 0 || b.w) { const d = Math.min(v, F * h); if (v > 0) { b.vx -= b.vx / v * d; b.vz -= b.vz / v * d; } const q = F * 1.15 / D.R * h; b.w = Math.abs(b.w) <= q ? 0 : b.w - Math.sign(b.w) * q; if (wd && v > .5) { b.vx += wd[0] * h; b.vz += wd[1] * h; } b.x += b.vx * h; b.z += b.vz * h; b.a += b.w * h; if (v > .04 || Math.abs(b.w) > .06) mv = true; } }
  for (let i = 0; i < n; i++) { const a = B[i]; if (a.on !== 1) continue; const Ra = KD[a.k].R, sa = a.vx || a.vz || a.w; for (let j = i + 1; j < n; j++) { const b = B[j]; if (b.on !== 1 || !(sa || b.vx || b.vz || b.w)) continue; const X = b.x - a.x, Z = b.z - a.z, m = Ra + KD[b.k].R; if (X * X + Z * Z > m * m) continue; const p = near2(a, b), nx0 = p[2] - p[0], nz0 = p[3] - p[1], d = Math.hypot(nx0, nz0), r = KD[a.k].r + KD[b.k].r; if (d >= r) continue; const nx = d > 1e-5 ? nx0 / d : 1, nz = d > 1e-5 ? nz0 / d : 0, o = r - d, ma = KD[a.k].m, mb = KD[b.k].m, q = o / (ma + mb); a.x -= nx * q * mb; a.z -= nz * q * mb; b.x += nx * q * ma; b.z += nz * q * ma; const va = Math.hypot(a.vx, a.vz), vb = Math.hypot(b.vx, b.vz), I0 = hit2(a, b, nx, nz, p[0] + nx * KD[a.k].r, p[1] + nz * KD[a.k].r, .62, .18); if (I0 > .05) { if (va > vb) { if (a.ag >= 0) b.ag = a.ag; } else if (b.ag >= 0) a.ag = b.ag; if (ev && I0 > .6) ev.push(['b', (p[0] + p[2]) / 2, (p[1] + p[3]) / 2, I0]); } mv = true; } }
  for (const a of B) { if (a.on !== 1) continue; const D = KD[a.k];
    if (a.vx || a.vz || a.w) { const ux = Math.sin(a.a), uz = Math.cos(a.a);
      if (M.wl) for (const w of M.wl) { if (w[5] && sz) continue; if (Math.abs(a.x - w[0]) > w[2] + D.R || Math.abs(a.z - w[1]) > w[3] + D.R) continue; let bd = 1e9, bx = 0, bz = 0, bu = 0, bv = 0; for (let k = -2; k <= 2; k++) { if (!D.L && k) continue; const x = a.x + ux * D.L * k / 2, z = a.z + uz * D.L * k / 2, X = cl(x, w[0] - w[2], w[0] + w[2]), Z = cl(z, w[1] - w[3], w[1] + w[3]); let dx = X - x, dz = Z - z, d = Math.hypot(dx, dz); if (d < 1e-5) { /* 中に 入った: 近い面へ */ const px = w[2] - Math.abs(x - w[0]), pz = w[3] - Math.abs(z - w[1]); if (px < pz) { dx = x > w[0] ? -1 : 1; dz = 0; d = -px; } else { dx = 0; dz = z > w[1] ? -1 : 1; d = -pz; } } else { dx /= d; dz /= d; } if (d < bd) { bd = d; bx = dx; bz = dz; bu = X; bv = Z; } } if (bd < D.r) { a.x -= bx * (D.r - bd); a.z -= bz * (D.r - bd); const q = hit2(a, null, bx, bz, bu, bv, .5, .15); if (ev && q > .8) ev.push(['w', bu, bv, q]); } }
      if (M.po) for (let i = 0; i < M.po.length; i++) { const p = M.po[i], t = cl((p[0] - a.x) * ux + (p[1] - a.z) * uz, -D.L, D.L), x = a.x + ux * t, z = a.z + uz * t, dx = p[0] - x, dz = p[1] - z, d = Math.hypot(dx, dz) || 1e-5, r = p[2] + D.r; if (d >= r) continue; const nx = dx / d, nz = dz / d; a.x -= nx * (r - d); a.z -= nz * (r - d); const q = hit2(a, null, nx, nz, x + nx * D.r, z + nz * D.r, p[3], .15); if (ev && q > .6) ev.push(['p', i, 0, q]); } }
    const X = BX - (sz || 0) * 1.15, Z = BZ - (sz || 0) * .82; let o = Math.abs(a.x) > X || Math.abs(a.z) > Z, hl = 0; if (!o && M.ho) for (const q of M.ho) if (Math.hypot(a.x - q[0], a.z - q[1]) < q[2] * .86) { o = true; hl = 1; } if (o) { a.on = 2; a.ft = T; a.hl = hl; a.y = 0; a.vy = 0; if (ev) ev.push(['f', a.x, a.z, B.indexOf(a)]); }
  } return mv;
};
const cp = B => B.map(b => ({ k: b.k, s: b.s, x: b.x, z: b.z, a: b.a, vx: 0, vz: 0, w: 0, on: b.on === 1 ? 1 : 0, ag: -1 }));
const V = (k, p) => VM * (.16 + .84 * p) * [.92, 1, 1.06, 1.15][k];
/* いっせいに はじく */
const fire = (B, sh) => { for (const s of [0, 1, 2, 3]) { const q = sh[s]; if (!q) continue; const b = B[q[0]]; if (!b || b.on !== 1) continue; const v = V(b.k, q[2]); b.vx = Math.sin(q[1]) * v; b.vz = Math.cos(q[1]) * v; b.ag = s; } };
KE.V = V; KE.FR = FR; KE.BX = BX; KE.BZ = BZ;

class Keshi extends TW.Game {
  init() {
    const M = this.map, W = this.W; this.snap = 99; this.noTimer = 1; this.nn = 12 + (M.mv ? M.mv.length : 0); this.cr = r => this.cfg.seed * 7.31 + r;
    this.slots.forEach((s, i) => { const a = this.A[s]; Object.assign(a, { pc: -1, an: 0, pw: 0, ok: 0, ac: 0, x: 0, z: 0 }); });
    const P2 = []; const n = this.slots.length, cs = {}; this.slots.forEach((s, i) => { /* 味方どうしは となり(左の2すみ・右の2すみ) */ cs[s] = this.team ? (this.cfg.tm[s] ? [1, 3][this.ix[s]] : [0, 2][this.ix[s]]) : n === 2 ? i : i; }); this.cs = cs;
    for (let s = 0; s < 4; s++) for (let j = 0; j < NP; j++) { if (!this.cfg.pl[s]) { P2.push([0, 0, 0, 0]); continue; } const c = COR[cs[s]], q = SPOT[j], x = q[0] * c[0], z = q[1] * c[1]; P2.push([1, x, z, Math.atan2(-x, -z)]); } (M.mv || []).forEach(q => P2.push([1, q[1], q[2], q[3]]));
    Object.assign(W, { ph: 0, tn: 1, pt: 0, ps: this.enc(P2), sh: [0, 0, 0, 0], sz: 0, ot: [0, 0, 0, 0], ko: [0, 0, 0, 0], w2: 0 }); this.B = []; this.load(); this.key = ''; this.sT = 0; this.rot0 = 0; this.build();
  }
  /* 場所を 短い文字に する */
  enc(P) { return P.map(p => p[0] ? [Math.round(p[1] * 100), Math.round(p[2] * 100), Math.round(U.wrap(p[3]) * 100)].join(',') : '').join(';'); }
  load() { const L = this.W.ps.split(';'), M = this.map; this.B = L.map((t, i) => { const q = t ? t.split(',').map(Number) : null, o = this.B && this.B[i]; const b = { k: i < 12 ? i % NP : M.mv[i - 12][0], s: i < 12 ? Math.floor(i / NP) : -1, x: q ? q[0] / 100 : 0, z: q ? q[1] / 100 : 0, a: q ? q[2] / 100 : 0, vx: 0, vz: 0, w: 0, on: q ? 1 : 0, ag: -1 }; if (!q && o && o.on === 2) { o.on = 2; return o; } if (q && o && o.on === 1 && !M.rot) { b.ox = o.x - b.x; b.oz = o.z - b.z; } return b; }); }
  left(s) { let n = 0; for (let j = 0; j < NP; j++) { const b = this.B[s * NP + j]; if (b && b.on === 1) n++; } return n; }
  /* けしカスを おく所(すみ) */
  crumb(s) { const c = COR[this.cs[s]], z = this.W.sz; return [c[0] * (BX - z * 1.15 - .4), c[1] * (BZ - z * .82 - .4)]; }
  wind() { const w = this.map.wd; if (!w) return null; const r = U.rng(this.cfg.seed + this.W.tn * 97), a = Math.floor(r() * 8) / 8 * U.TAU; return [Math.sin(a) * w, Math.cos(a) * w, a]; }
  aimT() { return this.W.tn === 1 ? 13 : this.W.tn > 6 ? 8 : 10; }
  alive() { return this.slots.filter(s => !this.W.ot[s]); }

  /* ---------- 1人の動き ---------- */
  step(a, inp, h, live) {
    a.vx = a.vz = 0; const W = this.W; if (!live) return; if (a.tn !== W.tn) { a.tn = W.tn; a.ok = 0; a.pw = 0; a.pc = this.pick(a); if (a.pc >= 0) { const b = this.B[a.pc]; a.an = Math.atan2(-b.x, -b.z); } else { const c = this.crumb(a.s); a.an = Math.atan2(-c[0], -c[1]); } }
    if (W.ph !== 0) { this.dg = a === this.A[this.me] ? null : this.dg; return; }
    if (this.isMe(a.s) && !this.demo) { if (Math.abs(inp.x) > .2 || Math.abs(inp.y) > .2) { a.ok = 0; a.an -= inp.x * h * 1.9; a.pw = cl((a.pw || .5) + inp.y * h * .75, .06, 1); this.kb = 1; } if (inp.bp) this.turn(a); if (inp.ap && a.pw > .05) this.lock(a); }
  }
  pick(a) { const b = this.B, i0 = a.s * NP; for (const j of [1, 0, 2]) if (b[i0 + j] && b[i0 + j].on === 1) return i0 + j; return -1; }
  turn(a) { if (a.pc < 0) return; for (let k = 1; k < NP; k++) { const i = a.s * NP + (a.pc % NP + k) % NP; if (this.B[i].on === 1) { a.pc = i; a.ok = 0; A.play('tick'); return; } } }
  lock(a) { if (a.ok || !this.live() || this.W.ph) return; a.ok = 1; if (this.isMe(a.s)) { A.play('ok'); H.vib(20); } }
  /* 指・マウス: 自分の けしゴムを さわって、うしろへ 引いて はなす */
  ptr(k, p, e) {
    const a = this.A[this.me]; if (!a || this.demo || I.block || !this.isMe(a.s) || !this.live() || this.W.ph) { if (k !== 'move') this.dg = null; return k !== 'move'; } const rem = TW.Layout.rem;
    if (k === 'down') { if (e.button > 0) return true; const g = R.ground(p.x, p.y, .3); if (g && a.pc >= 0) { let bd = 1.7, bi = -1; for (let j = 0; j < NP; j++) { const b = this.B[a.s * NP + j]; if (b.on !== 1) continue; const d = Math.hypot(b.x - g[0], b.z - g[1]) - KD[b.k].R * .4; if (d < bd) { bd = d; bi = a.s * NP + j; } } if (bi >= 0 && bi !== a.pc) { a.pc = bi; a.ok = 0; a.pw = 0; A.play('tick'); } } this.dg = { id: e.pointerId, x: p.x, y: p.y }; this.kb = 0; return true; }
    const D = this.dg; if (!D || D.id !== e.pointerId) return k === 'up'; const dx = p.x - D.x, dy = p.y - D.y, l = Math.hypot(dx, dy) / rem;
    if (k === 'move') { D.mx = p.x; D.my = p.y; if (l < .9) { if (D.on) a.pw = 0; return true; } const g0 = R.ground(D.x, D.y, .3), g1 = R.ground(p.x, p.y, .3); if (g0 && g1) { a.an = Math.atan2(g0[0] - g1[0], g0[1] - g1[1]); a.pw = cl((l - .9) / 8.5, .03, 1); a.ok = 0; const q = Math.floor(a.pw * 10); if (q !== D.q) { D.q = q; A.play('tick'); } D.on = 1; } return true; }
    this.dg = null; if (e.type === 'pointercancel') { a.pw = 0; return true; } if (D.on && a.pw > .04) this.lock(a); return true;
  }

  /* ---------- リーダー ---------- */
  hostStep(h) {
    const W = this.W, t = this.simT, L2 = this.slots;
    if (W.ph === 0) { const el = t - W.pt, all = L2.every(s => this.A[s].ok); if (all && !this.aT) this.aT = t; if (!all) this.aT = 0; if ((el > this.aimT() || (all && el > 1.4 && t - this.aT > .5)) && el > .5) { this.aT = 0; W.sh = [0, 1, 2, 3].map(s => { const a = this.A[s]; if (!a || !(a.pw > .02)) return 0; return [a.pc < 0 ? this.nn + s : a.pc, U.q3(U.wrap(a.an)), U.q(a.pw)]; }); W.ph = 1; W.pt = U.q3(t + .12); } }
    else if (W.ph === 1) { if (this.sdn && this.key === W.tn + '/1') { this.result(); W.ph = 2; W.pt = U.q3(t); } }
    else if (t - W.pt > (W.w2 ? 1.9 : 1.05)) { if (!this.ck()) { W.tn++; W.w2 = 0; W.sh = [0, 0, 0, 0]; W.ph = 0; W.pt = U.q3(t); } }
  }
  /* 1回ぶんの けっか */
  result() {
    const W = this.W, B = this.B.slice(0, this.nn), ot = W.ot.slice(), ko = W.ko.slice(); const fell = B.filter(b => b.on === 2 && b.s >= 0 && b.nw); const OU = []; for (const b of fell) { const by = b.ag >= 0 && !this.same(b.ag, b.s) ? b.ag : -1; if (by >= 0) ko[by]++; OU.push([b.s, by, b.k]); }
    /* つくえが せまくなる: 6回め・9回めの おわり */ const sz = W.tn >= 9 ? 2 : W.tn >= 6 ? 1 : 0; if (sz > W.sz) { W.sz = sz; W.w2 = 1; const X = BX - sz * 1.15, Z = BZ - sz * .82; for (const b of B) if (b.on === 1 && (Math.abs(b.x) > X || Math.abs(b.z) > Z)) { b.on = 2; b.y = 0; b.vy = 0; b.vx = b.vz = 0; if (b.s >= 0) OU.push([b.s, -1, b.k]); } this.hemit('sz', sz); } if (OU.length) this.hemit('ou', OU);
    /* まわる台: まわったあとの 場所を 配る */ const P = B.map(b => { let x = b.x, z = b.z, a = b.a; if (this.map.rot && b.on === 1 && Math.hypot(x, z) < this.map.rot) { const c = Math.cos(1.05), n = Math.sin(1.05); [x, z] = [x * c + z * n, -x * n + z * c]; a += 1.05; } return [b.on === 1 ? 1 : 0, x, z, a]; });
    for (const s of this.slots) if (!ot[s] && !B.some(b => b.s === s && b.on === 1)) { ot[s] = W.tn; this.hemit('al', s); } W.ot = ot; W.ko = ko; W.ps = this.enc(P);
  }
  ck() { const L2 = this.alive(), W = this.W; if (L2.length > 1 && !(this.team && L2.every(s => this.same(s, L2[0]))) && W.tn < MAXT) return false; this.end1(); return true; }
  end1() { const W = this.W, v = [0, 0, 0, 0]; for (const s of this.slots) v[s] = W.ot[s] ? W.ot[s] * 10 + Math.min(9, W.ko[s]) : 1000 + this.left(s) * 10 + Math.min(9, W.ko[s]); let T; if (this.team) { T = [0, 0]; for (const s of this.slots) T[this.cfg.tm[s]] += this.left(s); } this.finish(v, '', T); }
  timeUp() { this.end1(); }
  hon_ou([L2]) { let g = 0, m = 0; for (const [s, by] of L2) { const n = this.nm(s); H.log(by >= 0 ? this.nm(by) + ' が ' + n + ' を おとした！' : n + ' の けしゴムが おちた', this.col(by >= 0 ? by : s)); if (by >= 0 && this.isMe(by)) g++; if (this.isMe(s)) m++; } if (g) { H.banner(g > 1 ? g + 'こ おとした！' : 'おとした！', 'good', 1100); A.play('big'); } else if (m) { H.banner('おちちゃった…', 'bad', 1000); A.play('lose'); H.vib(80); } }
  hon_al([s]) { if (this.isMe(s)) H.banner('ぜんぶ おちた… けしカスで じゃましよう', 'bad sub', 2400); else H.banner(this.nm(s) + ' が ぜんめつ！', 'sub', 1300); }
  hon_sz([k]) { this.sg = this.simT; H.banner('つくえの はしが くずれた！', 'bad', 1500); A.play('boom'); R.shake(.3); }

  /* ---------- みんなの端末で 同じ計算 ---------- */
  local(h, live) {
    const W = this.W, k = W.tn + '/' + W.ph; if (k !== this.key) { const o = this.key; this.key = k; if (W.ph === 0) { this.load(); this.sdn = 0; this.rn = 0; if (this.live() && W.tn > 1) A.play('whoosh'); if (W.tn === 6 || W.tn === 9) H.banner('この回が おわると はしが くずれる！', 'bad sub', 2200); } if (W.ph === 1) { if (o !== W.tn + '/0') this.load(); this.start(); } if (W.ph === 2) { this.finR = this.simT; } void o; }
    if (this.lsz === undefined) this.lsz = W.sz; if (W.sz !== this.lsz) { this.lsz = W.sz; if (!this.host) { const X = BX - W.sz * 1.15, Z = BZ - W.sz * .82; for (const b of this.B) if (b.on === 1 && (Math.abs(b.x) > X || Math.abs(b.z) > Z)) { b.on = 2; b.y = 0; b.vy = 0; b.vx = b.vz = 0; } } }
    if (this.rn && !this.sdn) { let n = 0; while (this.sT + DT <= this.simT - this.pt0 && n++ < 60 && !this.sdn) { this.sT += DT; const ev = this.ev = []; const mv = KE.step(this.B, this.map, DT, ev, W.pt + this.sT, W.sz, this.wn); for (const e of ev) this.see(e); if (!mv && this.sT > .15 || this.sT > 7) this.sdn = 1; } }
    /* おちていく物 */ for (const b of this.B) if (b.on === 2 && b.y > -14) { b.vy -= 22 * h; b.y += b.vy * h; b.x += b.vx * h * .8; b.z += b.vz * h * .8; b.tu = (b.tu || 0) + h * 7; if (b.y < -9 && !b.bg) { b.bg = 1; FX.smoke(b.x, -9, b.z, 3, '#ffffff', .5); A.at('bonk', .35); } }
    for (const b of this.B) if (b.ox || b.oz) { const f = Math.exp(-h * 9); b.ox *= f; b.oz *= f; }
  }
  start() { const W = this.W; for (const b of this.B) { b.nw = 0; b.ox = b.oz = 0; } this.B.length = this.nn; for (const s of this.slots) if (W.ot[s] && W.sh[s]) { const c = this.crumb(s); this.B[this.nn + s] = { k: 3, s: -1, cs: s, x: c[0], z: c[1], a: 0, vx: 0, vz: 0, w: 0, on: 1, ag: -1 }; } for (let i = this.nn; i < this.nn + 4; i++) if (!this.B[i]) this.B[i] = { k: 3, s: -1, x: 0, z: 0, a: 0, vx: 0, vz: 0, w: 0, on: 0, ag: -1 }; fire(this.B, W.sh); this.wn = this.wind(); this.sT = 0; this.sdn = 0; this.rn = 1; this.pt0 = W.pt; A.play('flip'); A.play('whoosh'); H.vib(25); for (const s of this.slots) if (W.sh[s]) { const b = this.B[W.sh[s][0]]; if (b && b.on === 1) FX.dust(b.x, .1, b.z); } }
  see(e) {
    const [k, x, z, v] = e; if (k === 'b') { FX.hit(x, .45, z, '#ffffff'); if (v > 2.5) FX.burst(x, .45, z, Math.min(9, Math.round(v)), { col: ['#ffe14a', '#ffffff'], sp: 2.5 + v * .3, s: .12, life: .4 }); A.at('kotsu', cl(v / 7, .15, 1)); if (v > 5) R.shake(.08); } else if (k === 'w') A.at('kotsu', cl(v / 10, .1, .6)); else if (k === 'p') { const p = this.map.po[x]; this.bp = this.bp || {}; this.bp[x] = this.simT; if (p[3] > 1) { A.at('boing', .8); FX.ring(p[0], .3, p[1], p[2] * 1.7, '#ffffff', .3); } else A.at('kotsu', cl(v / 9, .1, .7)); }
    else if (k === 'f') { const b = this.B[v]; b.nw = 1; b.vy = 0; b.y = 0; A.at('flip', .8); if (b.s >= 0) { FX.pop(cl(x, -BX, BX), 1.2, cl(z, -BZ, BZ), 'おちた！', this.col(b.s), 1); } }
  }

  /* ---------- 通信 ---------- */
  packX(a) { return [a.pc, U.q3(U.wrap(a.an)), U.q(a.pw), a.ok, a.tn || 0]; }
  unpackX(a, r, i) { if (r[i + 4] !== this.W.tn) { a.ok = 0; a.pw = 0; return; } a.pc = r[i]; a.an = r[i + 1]; a.pw = r[i + 2]; a.ok = r[i + 3]; }
  adopt(a) { a.tn = -1; a.ok = 0; }

  /* ---------- CPU ---------- 頭の中で いろいろ はじいてみて、いちばん よい はじき方を えらぶ */
  bot(a, b, h) {
    const W = this.W, t = this.simT; if (W.ph || a.tn !== W.tn) { b.tn = -1; return {}; } if (b.tn !== W.tn) { b.tn = W.tn; b.C = null; b.bs = -1e9; b.n = 0; b.w = Math.floor(Math.random() * 4); b.go = t + (this.demo ? U.rr(1.7, 2.3) : U.rr(1.8, 5.2)); b.N = [7, 18, 36][this.lv]; } if (a.ok) return {}; const out = a.pc < 0;
    if (b.n < b.N && ++b.w % 3 === 0) {
      b.n++; const own = out ? [this.nn + a.s] : [0, 1, 2].map(j => a.s * NP + j).filter(i => this.B[i].on === 1), i = U.pick(own), S = cp(this.B.slice(0, this.nn)); let me; if (out) { const c = this.crumb(a.s); me = { k: 3, s: -1, x: c[0], z: c[1], a: 0, vx: 0, vz: 0, w: 0, on: 1, ag: -1 }; S[i] = me; for (let j = this.nn; j < i; j++) if (!S[j]) S[j] = { k: 3, s: -1, x: 0, z: 0, a: 0, vx: 0, vz: 0, w: 0, on: 0, ag: -1 }; } else me = S[i];
      const E = S.filter(q => q.on === 1 && q.s >= 0 && !this.same(q.s, a.s)); if (!E.length) return {}; const e = U.pick(E), an = Math.atan2(e.x - me.x, e.z - me.z) + U.rr(-.16, .16) * (b.n % 3 ? 1 : 2.4), pw = U.rr(.42, 1); const q0 = S.map(q => q.on === 1 ? this.edge(q) : 9), v = V(me.k, pw); me.vx = Math.sin(an) * v; me.vz = Math.cos(an) * v; me.ag = a.s; const wn = this.wind(); for (let k = 0; k < 170; k++) if (!KE.step(S, this.map, 1 / 60, null, 0, W.sz, wn) && k > 3) break;
      let sc = -pw * .4; S.forEach((q, j) => { if (!q || q.s < 0 || !q0[j] || this.B[j].on !== 1) return; const m = this.same(q.s, a.s); if (q.on === 2) sc += m ? (q.s === a.s ? -13 : -11) : 10 + (this.left(q.s) === 1 ? 5 : 0); else { const d = this.edge(q), c = x => x < 1.1 ? 1.1 - x : 0; sc += (m ? -2.2 : 1.5) * (c(d) - c(q0[j])); } }); if (sc > b.bs) { b.bs = sc; b.C = [out ? -1 : i, an, pw]; }
    }
    if (t > b.go && b.C && (b.n >= b.N || t - W.pt > this.aimT() - 1.5)) { const e = [.13, .055, .018][this.lv], g = () => Math.random() + Math.random() - 1; a.pc = b.C[0]; a.an = b.C[1] + g() * e; b.pw = cl(b.C[2] + g() * e, .1, 1); b.C = null; b.pl = t; b.dn = W.tn; if (!(this.demo && a.s === 0)) { a.pw = b.pw; this.lock(a); } }
    if (this.demo && a.s === 0 && b.dn === W.tn && !a.ok) { const f = (t - b.pl) / .95; a.pw = b.pw * U.smooth(0, 1, f); if (f >= 1.12) this.lock(a); }
    return {};
  }
  /* はしまでの きょり */
  edge(q) { const z = this.W.sz; let d = Math.min(BX - z * 1.15 - Math.abs(q.x), BZ - z * .82 - Math.abs(q.z)); if (this.map.ho) for (const p of this.map.ho) d = Math.min(d, Math.hypot(q.x - p[0], q.z - p[1]) - p[2]); return d; }
  scText(s) { return this.left(s); }
  scSub(s) { const W = this.W; return this.t < 0 || W.ov ? '' : W.ph === 0 ? (this.A[s].ok ? 'きめた' : W.ot[s] ? 'けしカス' : 'ねらい中') : W.ot[s] ? 'けしカス' : 'のこり'; }
  teamSc() { const T = [0, 0]; this.slots.forEach(s => { T[this.cfg.tm[s]] += this.left(s); }); return T; }
}
TW.KeshiG = Keshi; KE.K = { NP, VM, COR, MAXT, DT };
TW.def({ id: 'keshi', n: '消しゴム落とし', sub: 'いっせいに はじいて 机から おとせ', cols: ['#ff8fc0', '#5ad0ff'], orient: 'land', dur: 200, bgm: 'keshi', mapd: MAPS, cls: Keshi, score: v => v >= 1000 ? 'のこり' + Math.floor((v - 1000) / 10) + 'こ' : Math.floor(v / 10) + '回めで ぜんめつ', tscore: v => 'のこり' + v + 'こ',
  rule: t => ['自分の けしゴムを さわって、<b>うしろへ 引いて はなす</b>', 'みんなが きめたら <b>いっせいに 飛ぶ</b>。机から おちた けしゴムは なくなる', t ? 'さいごまで けしゴムが のこった チームの勝ち' : 'さいごまで けしゴムが のこった人の 勝ち'],
  ctl: (t, m) => m ? [['引いて はなす', '向きと 強さを きめて はじく']] : [['マウス', '引いて はなす'], ['← → ↑ ↓', '向き・強さ'], ['スペース', 'きめる', 'A'], ['K', 'けしゴムを かえる', 'B']], pad: () => ['none', null, null] });
})();
