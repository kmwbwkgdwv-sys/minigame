/* hiko.js — 紙ひこうき空中戦。空を 自由に 飛んで、相手と 風船を うつ
 *
 *  ・自分の ひこうきは 自分の端末が 動かす。向き=a.dir(よこ) a.pi(上下)。スティックを 上へ → 上へ、右へ → 右へ(さかさまには しない)
 *  ・うった玉は 出来事 'sh'(場所・ねらった相手・時こく)から どの端末でも 同じように 飛ぶ。当たったかは 当てられた人の 端末が きめる
 *  ・風船 W.bl = [[番号, 場所の番号, 種類], …]。場所は 時刻から 計算。わったのは うった人が 知らせて、リーダーが 点を つける */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A } = TW, cl = U.clamp, PI = Math.PI, TAU = U.TAU, HK = TW.Hiko = {};
const V0 = 15, VB = 27, VS = 64, RT = 34, HPM = 100, LK = 50, NB = 9;
const B = (x, y, z, w, h, d, v, c) => ({ k: 0, x, y, z, w, h, d, v, c }), S = (x, y, z, r, v, c, sy = 1) => ({ k: 1, x, y, z, r, sy, v, c }), P = (x, z, r, y0, y1, v, c) => ({ k: 2, x, z, r, y0, y1, v, c });
/* マップ。R=広さ(中心からの きょり)  Y=[いちばん下, いちばん上]  ob=じゃまな物(k 0=箱 1=玉 2=柱)。v=見た目 */
const MAPS = HK.MAPS = [
  { n: '夕やけの 空島', th: 'dusk', R: 50, Y: [2, 34], ob: () => [S(0, 9, 0, 9, 'isle', 0, .5), S(-26, 16, -12, 6.5, 'isle', 1, .5), S(25, 13, 14, 7, 'isle', 2, .5), S(20, 23, -22, 5, 'isle', 3, .5), S(-20, 7, 24, 6, 'isle', 4, .5), S(-34, 25, 18, 4, 'isle', 5, .5), S(36, 6, -8, 4.5, 'isle', 6, .5), S(2, 25, 33, 5, 'isle', 7, .5)], d: '空に うかぶ 島の 間を 飛ぶ' },
  { n: '放課後の 教室', th: 'room', R: 44, box: [44, 30], Y: [1.6, 27], ob: () => { const L = []; for (const x of [-24, 0, 24]) for (const z of [-13, 11]) { L.push(B(x, 9.4, z, 6.4, .6, 4.4, 'desk')); for (const i of [-1, 1]) for (const j of [-1, 1]) L.push(P(x + i * 5.6, z + j * 3.6, .5, 0, 9, 'leg')); L.push(B(x, 5.2, z + 8.2, 3.2, .4, 2.8, 'seat')); L.push(B(x, 8.6, z + 10.6, 3.2, 2.8, .35, 'back')); } L.push(P(-37, -24, 3, 0, 12, 'glue')); L.push(S(37, 4.4, 23, 4.4, 'ball')); return L; }, d: 'つくえの 下も くぐれる 大きな 教室' },
  { n: '夜の ビル街', th: 'city', R: 48, Y: [2, 34], ob: () => { const L = [], r = U.rng(12); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { if ((i + j) % 2 && r() < .25) continue; const h = 7 + r() * 17 * (i || j ? 1 : 0) + (i || j ? 0 : 21), w = 3.6 + r() * 1.4; L.push(B(i * 17 + (r() - .5) * 3, h / 2, j * 17 + (r() - .5) * 3, w, h / 2, 3.6 + r() * 1.4, 'bld', Math.floor(r() * 5))); } return L; }, d: 'ビルの 間を すりぬける' },
  { n: '大きな木の 森', th: 'forest', R: 48, Y: [2, 33], ob: () => { const L = [], r = U.rng(5); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r() * .3, d = i % 3 === 0 ? 14 : i % 3 === 1 ? 27 : 38, x = Math.sin(a) * d, z = Math.cos(a) * d, h = 14 + r() * 8; L.push(P(x, z, 1.7 + r() * .7, 0, h, 'trunk')); L.push(S(x, h + 3, z, 6 + r() * 2.2, 'leaf', i, .62)); } L.push(P(0, 0, 3.4, 0, 20, 'trunk')); L.push(S(0, 24, 0, 11, 'leaf', 3, .5)); return L; }, d: '木の 葉に かくれて ちかづこう' },
  { n: '岩の 谷', th: 'canyon', R: 48, Y: [2, 32], ob: () => { const L = [], r = U.rng(21); for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, d = 13 + (i * 7 % 5) * 7.4, x = Math.sin(a) * d, z = Math.cos(a) * d; L.push(P(x, z, 2.6 + r() * 2.4, 0, 9 + r() * 20, 'rock', i)); } L.push(B(0, 19, 0, 15, 1.7, 3, 'arch')); L.push(P(-13, 0, 3.3, 0, 18, 'rock', 2)); L.push(P(13, 0, 3.3, 0, 18, 'rock', 4)); return L; }, d: '岩の はしの 下を くぐれる' },
  { n: '花火の 夜空', th: 'fest', R: 48, Y: [2, 34], fw: 1, ob: () => [P(-24, -20, 2.4, 0, 21, 'yagura', 0), P(24, 20, 2.4, 0, 21, 'yagura', 1), S(0, 13, 0, 5, 'lant', 0), S(-28, 18, 18, 3.6, 'lant', 1), S(28, 11, -18, 3.6, 'lant', 2), S(0, 26, 30, 3.4, 'lant', 3), S(0, 24, -30, 3.4, 'lant', 4)], d: '花火の 輪に ふれると いたい' },
  { n: '石の うかぶ 宇宙', th: 'space', R: 50, Y: [2, 36], ob: () => { const L = [], r = U.rng(33); for (let i = 0; i < 17; i++) { const a = r() * TAU, d = 8 + r() * 36; L.push(S(Math.sin(a) * d, 5 + r() * 27, Math.cos(a) * d, 2 + r() * 3.4, 'ast', i)); } L.push(S(0, 17, 0, 7.5, 'moon', 0)); return L; }, d: 'ふわふわ うかぶ 石を よけよう' }
];
/* いちばん近い 面までの きょりと 向き */
const sd = (o, x, y, z, n) => {
  if (o.k === 1) { const dx = x - o.x, dy = (y - o.y) / o.sy, dz = z - o.z, d = Math.hypot(dx, dy, dz) || 1e-6; n[0] = dx / d; n[1] = dy / d; n[2] = dz / d; return (d - o.r) * (o.sy < 1 && Math.abs(n[1]) > .7 ? o.sy : 1); }
  if (o.k === 2) { const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz) || 1e-6, a = d - o.r, b = y > (o.y0 + o.y1) / 2 ? y - o.y1 : o.y0 - y; if (a > 0 && b > 0) { const l = Math.hypot(a, b); n[0] = dx / d * a / l; n[2] = dz / d * a / l; n[1] = (y > o.y1 ? 1 : -1) * b / l; return l; } if (a > b) { n[0] = dx / d; n[1] = 0; n[2] = dz / d; return a; } n[0] = n[2] = 0; n[1] = y > (o.y0 + o.y1) / 2 ? 1 : -1; return b; }
  const q = [x - o.x, y - o.y, z - o.z], e = [o.w, o.h, o.d], a = q.map((v, i) => Math.abs(v) - e[i]); if (a[0] <= 0 && a[1] <= 0 && a[2] <= 0) { const i = a[0] > a[1] ? (a[0] > a[2] ? 0 : 2) : a[1] > a[2] ? 1 : 2; n[0] = n[1] = n[2] = 0; n[i] = Math.sign(q[i]) || 1; return a[i]; } const m = a.map(v => Math.max(0, v)), l = Math.hypot(...m); for (let i = 0; i < 3; i++) n[i] = m[i] / l * (Math.sign(q[i]) || 1); return l;
};
const N3 = [0, 0, 0];
HK.sd = sd; HK.K = { V0, VB, VS, RT, HPM, LK, NB };

class Hiko extends TW.Game {
  init() {
    const M = this.map, r = this.pr = U.rng(this.cfg.seed ^ 0x77); this.ob = M.ob(); this.snap = 14; this.xmax = .3; this.bs = []; this.rk = []; const n = this.slots.length; this.tt = this.lv === undefined ? 1 : this.lv;
    /* 風船の 道 */ this.bp = []; for (let i = 0; i < 26; i++) { let x, y, z, k = 0; do { const a = r() * TAU, d = Math.sqrt(r()) * M.R * .8; x = Math.sin(a) * d; z = Math.cos(a) * d; if (M.box) { x = (r() - .5) * 2 * (M.box[0] - 6); z = (r() - .5) * 2 * (M.box[1] - 5); } y = M.Y[0] + 3 + r() * (M.Y[1] - M.Y[0] - 8); } while (++k < 30 && this.ob.some(o => sd(o, x, y, z, N3) < 3)); this.bp.push([x, y, z, r() * TAU, 1.2 + r() * 1.6]); }
    this.slots.forEach((s, i) => { const p = this.sp0(i, n, s); Object.assign(this.A[s], { x: p[0], y: p[1], z: p[2], dir: p[3], pi: 0, rb: 0, sp: V0, hp: HPM, st: 0, tm: 0, iv: 2.5, bo: 100, bn: 0, fc: 0, rc: 0, rn: 1, lk: -1, ht: 0, lb: -1, pw: 0, pt3: 0, gd: 0, oy: 0, op: 0 }); });
    Object.assign(this.W, { bl: [], bi: 0 }); for (let i = 0; i < NB; i++) this.W.bl.push([++this.W.bi, i, this.kind(this.W.bi)]); this.pop = {}; this.nx = 0; this.fwT = 4; this.fw = []; this.build();
  }
  /* 風船の 種類: 0=ふつう 1点  1=金 3点  2=ロケット花火  3=なおす  4=3方向 */
  kind(i) { const r = U.rng(this.cfg.seed + i * 31)(); return r < .46 ? 0 : r < .58 ? 1 : r < .76 ? 2 : r < .88 ? 3 : 4; }
  sp0(i, n, s) { const M = this.map, a = (this.team ? (this.cfg.tm[s] ? PI : 0) + (this.ix[s] ? .3 : -.3) : i / n * TAU) + .4, d = M.box ? 24 : M.R * .72; let x = Math.sin(a) * d, z = Math.cos(a) * d; if (M.box) { x = Math.sin(a) * M.box[0] * .8; z = Math.cos(a) * M.box[1] * .8; } return [x, U.lerp(M.Y[0], M.Y[1], .62), z, Math.atan2(-x, -z)]; }
  bal(b, t) { const p = this.bp[b[1]]; return [p[0] + Math.sin(t * .23 + p[3]) * p[4], p[1] + Math.sin(t * .5 + p[3] * 2) * p[4] * .7, p[2] + Math.cos(t * .19 + p[3]) * p[4]]; }
  fwd(a) { const c = Math.cos(a.pi); return [Math.sin(a.dir) * c, Math.sin(a.pi), Math.cos(a.dir) * c]; }

  /* ---------- 飛ぶ ---------- */
  step(a, inp, h, live) {
    const t = this.simT, M = this.map; a.fc -= h; a.rc -= h; a.iv -= h; a.ht = Math.max(0, a.ht - h * 3); if (a.pt3 > 0) a.pt3 -= h; a.tm += h; a.kx = a.kz = a.wx = a.wz = 0;
    if (a.st === 1) { /* おちていく → 出なおし */ a.vy = U.damp(a.vy, -9, 2, h); a.x += a.vx * h * .7; a.z += a.vz * h * .7; a.y = Math.max(M.Y[0] - .8, a.y + a.vy * h); if (a.tm > 2.4 && live) { const c = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const q = i / 8 * TAU, d = M.box ? 20 : M.R * .7, x = M.box ? Math.sin(q) * M.box[0] * .8 : Math.sin(q) * d, z = M.box ? Math.cos(q) * M.box[1] * .8 : Math.cos(q) * d; return [x, U.lerp(M.Y[0], M.Y[1], .7), z, Math.min(...this.foes(a.s).map(f => this.A[f].st ? 60 : Math.hypot(this.A[f].x - x, this.A[f].z - z)), 60) + Math.random() * 6]; }).sort((p, q) => q[3] - p[3])[0]; Object.assign(a, { x: c[0], y: c[1], z: c[2], dir: Math.atan2(-c[0], -c[2]), pi: 0, rb: 0, hp: HPM, st: 0, tm: 0, iv: 2.2, sp: V0, bo: 100, lb: -1 }); this.emit(a.s, 'rs'); } return; }
    if (!live) { a.vx = a.vy = a.vz = 0; if (this.W.ov) { const f = this.fwd(a); a.x += f[0] * 6 * h; a.y += f[1] * 6 * h; a.z += f[2] * 6 * h; } return; }
    /* 向き */ let ix = cl(inp.x, -1, 1), iy = cl(inp.y, -1, 1); const bo = inp.b && a.bo > 0 && !a.bn; if (inp.b && a.bo <= 0) a.bn = 1; if (!inp.b && a.bo > 25) a.bn = 0; a.bo = cl(a.bo + (bo ? -42 : 17) * h, 0, 100); if (bo && !a.bs) { this.emit(a.s, 'bo'); } a.bs = bo; a.sp = U.damp(a.sp, bo ? VB : V0, bo ? 3.4 : 1.8, h);
    a.oy = U.damp(a.oy, ix, 7, h); a.op = U.damp(a.op, iy, 7, h); a.dir = U.wrap(a.dir - a.oy * (bo ? 1.55 : 2.05) * h); a.pi = cl(a.pi + a.op * 1.75 * h, -1.05, 1.05); if (Math.abs(iy) < .15) a.pi = U.damp(a.pi, 0, 1.6, h); a.rb = U.damp(a.rb, a.oy * 1.05, 6, h);
    /* はしに 来たら ひとりでに 中へ まがる */ const d = Math.hypot(a.x, a.z), out = M.box ? Math.max(Math.abs(a.x) - M.box[0] + 5, Math.abs(a.z) - M.box[1] + 5) : d - M.R; a.far = 0; if (out > 0) { const w = U.wrap(Math.atan2(-a.x, -a.z) - a.dir); a.dir += Math.sign(w) * Math.min(Math.abs(w), (1.4 + out * .5) * h); a.far = out > 1.5 ? 1 : 0; } if (a.y > M.Y[1] - 2) a.pi = Math.min(a.pi, U.lerp(.0, .5, cl(M.Y[1] - a.y, 0, 2) / 2)); if (a.y < M.Y[0] + 2.4) a.pi = Math.max(a.pi, U.lerp(.22, -.5, cl(a.y - M.Y[0], 0, 2.4) / 2.4));
    const f = this.fwd(a); a.vx = f[0] * a.sp; a.vy = f[1] * a.sp; a.vz = f[2] * a.sp; a.x += a.vx * h; a.y = cl(a.y + a.vy * h, M.Y[0] - .3, M.Y[1] + 1); a.z += a.vz * h; if (M.box) { a.x = cl(a.x, -M.box[0] + 1, M.box[0] - 1); a.z = cl(a.z, -M.box[1] + 1, M.box[1] - 1); }
    /* 物に ぶつかる: はね返って、面に そって 向きを かえる */ for (const o of this.ob) { const n = N3, q = sd(o, a.x, a.y, a.z, n); if (q > 1.05) continue; a.x += n[0] * (1.06 - q); a.y += n[1] * (1.06 - q); a.z += n[2] * (1.06 - q); const v = f[0] * n[0] + f[1] * n[1] + f[2] * n[2]; if (v < 0) { const k = -v * 1.35, X = f[0] + n[0] * k, Y = f[1] + n[1] * k, Z = f[2] + n[2] * k; a.dir = Math.atan2(X, Z); a.pi = cl(Math.atan2(Y, Math.hypot(X, Z)), -1.05, 1.05); if (v < -.35 && t - (a.cr || -9) > .5) { a.cr = t; a.sp *= .6; this.emit(a.s, 'cr'); if (a.iv <= 0) this.dmg(a, 12, a.lb >= 0 && t - a.lbt < 4 ? a.lb : -1); } } }
    /* ねらう相手: 前の方の いちばん まん中に 近い人・風船 */ a.lk = this.lockOn(a); if (inp.a && a.fc <= 0) { a.fc = .3; const g = a.lk >= 0 ? this.lead(a, a.lk) : null, e = this.W.o[a.s] === 'h' && !this.demo && !this.away ? 0 : [.08, .042, .014][this.lv] || .03, q = (g || f).map(v => v + (Math.random() + Math.random() - 1) * e); this.emit(a.s, 'sh', U.q(a.x), U.q(a.y), U.q(a.z), U.q3(q[0]), U.q3(q[1]), U.q3(q[2]), U.q3(t), a.pt3 > 0 ? 1 : 0); }
    if (inp.cp && a.rn > 0 && a.rc <= 0) { a.rn--; a.rc = .8; const g = a.lk >= 0 && a.lk < 10 ? a.lk : this.near2(a); this.emit(a.s, 'rk', U.q(a.x), U.q(a.y), U.q(a.z), U.q3(f[0]), U.q3(f[1]), U.q3(f[2]), g, U.q3(t)); } else if (inp.cp && !a.rn && this.isMe(a.s)) A.play('ng');
    /* 風船に ぶつかっても わる */ for (const b of this.W.bl) { if (this.pop[b[0]]) continue; const p = this.bal(b, t); if (Math.hypot(p[0] - a.x, p[1] - a.y, p[2] - a.z) < 2.5) this.brk(a.s, b[0], p); }
    for (const w of this.fw) { const k = t - w[3]; if (k < 0 || k > .9 || a.iv > 0 || a.fwh === w[4]) continue; const q = Math.abs(Math.hypot(w[0] - a.x, w[1] - a.y, w[2] - a.z) - 9 * Math.sqrt(k / .9)); if (q < 1.6) { a.fwh = w[4]; this.dmg(a, 16, -1); } }
  }
  near2(a) { let b = -1, bd = 1e9; for (const f of this.foes(a.s)) { const e = this.A[f]; if (e.st) continue; const d = Math.hypot(e.x - a.x, e.y - a.y, e.z - a.z); if (d < bd) { bd = d; b = f; } } return b; }
  /* 相手(0〜3) か 風船(10+番号) */
  lockOn(a) {
    const f = this.fwd(a), c0 = this.isMe(a.s) && !TW.Layout.touch ? .965 : .945; let b = -1, bv = 0; const ck = (id, x, y, z, w) => { const dx = x - a.x, dy = y - a.y, dz = z - a.z, d = Math.hypot(dx, dy, dz); if (d > LK || d < 1) return; const c = (dx * f[0] + dy * f[1] + dz * f[2]) / d; if (c < c0) return; const v = (c - c0) * 12 + (1 - d / LK) * .5 + w + (a.lk === id ? .16 : 0); if (v > bv && this.clear(a.x, a.y, a.z, x, y, z, d)) { bv = v; b = id; } };
    for (const s of this.foes(a.s)) { const e = this.A[s]; if (!e.st) ck(s, e.x, e.y, e.z, .5); } for (const q of this.W.bl) { if (this.pop[q[0]]) continue; const p = this.bal(q, this.simT); ck(10 + q[0], p[0], p[1], p[2], 0); } return b;
  }
  clear(x, y, z, X, Y, Z, d) { const n = Math.ceil(d / 2.4); for (let i = 1; i < n; i++) { const k = i / n, a = U.lerp(x, X, k), b = U.lerp(y, Y, k), c = U.lerp(z, Z, k); for (const o of this.ob) if (sd(o, a, b, c, N3) < 0) return false; } return true; }
  lead(a, id) { let x, y, z, vx = 0, vy = 0, vz = 0; if (id < 10) { const e = this.A[id]; ({ x, y, z, vx, vy, vz } = e); } else { const b = this.W.bl.find(q => q[0] === id - 10); if (!b) return null; [x, y, z] = this.bal(b, this.simT); } let T = Math.hypot(x - a.x, y - a.y, z - a.z) / VS; for (let i = 0; i < 2; i++) T = Math.hypot(x + vx * T - a.x, y + vy * T - a.y, z + vz * T - a.z) / VS; const dx = x + vx * T - a.x, dy = y + vy * T - a.y, dz = z + vz * T - a.z, l = Math.hypot(dx, dy, dz) || 1; return [dx / l, dy / l, dz / l]; }
  /* けがを する(自分の端末だけ) */
  dmg(a, n, by) { if (a.st || a.iv > 0 || !this.live()) return; a.hp -= n; a.ht = 1; if (by >= 0) { a.lb = by; a.lbt = this.simT; } if (a.hp <= 0) { a.hp = 0; a.st = 1; a.tm = 0; this.emit(a.s, 'ko', by); } }
  brk(s, id, p) { if (this.pop[id]) return; this.pop[id] = 1; this.emit(s, 'bl', id, U.q(p[0]), U.q(p[1]), U.q(p[2])); }

  /* ---------- 出来事 ---------- */
  on_sh(s, [x, y, z, dx, dy, dz, t0, w]) { const a = this.A[s], me = this.isMe(s) || this.fo1(s); const L = w ? [[0, 0], [.07, 0], [-.07, 0]] : [[0, 0]]; const rx = Math.cos(a.dir), rz = -Math.sin(a.dir); for (const [o] of L) for (const k of [-1, 1]) { const b = { s, x: x + rx * .8 * k, y: y - .1, z: z + rz * .8 * k, vx: (dx + rx * o) * VS, vy: dy * VS, vz: (dz + rz * o) * VS, t: 0 }; const lag = cl(this.simT - t0, 0, .3); this.fly(b, lag); this.bs.push(b); } if (this.bs.length > 90) this.bs.splice(0, this.bs.length - 90); A.at('pew', me ? .55 : this.vol(a) * .35); }
  on_rk(s, [x, y, z, dx, dy, dz, g, t0]) { const a = this.A[s]; this.rk.push({ s, x, y, z, d: [dx, dy, dz], g, t: 0, id: s + '_' + t0 }); A.at('missile', this.isMe(s) ? .9 : this.vol(a) * .6); if (g >= 0 && this.isMe(g)) { H.banner('ロケット花火が 来る！', 'bad sub', 1100); A.play('siren'); } }
  on_bo(s) { A.at('dash', this.isMe(s) ? .7 : this.vol(this.A[s]) * .4); }
  on_cr(s) { const a = this.A[s]; FX.burst(a.x, a.y, a.z, 8, { col: ['#ffffff', this.col(s)], sp: 5, s: .25, life: .5 }); A.at('bonk', this.isMe(s) ? .9 : this.vol(a) * .4); if (this.isMe(s)) { R.shake(.3); H.vib(50); } }
  on_rs(s) { const a = this.A[s]; a.st = 0; FX.ring(a.x, a.y, a.z, 3, '#ffffff', .4); }
  on_ko(s, [by]) { const a = this.A[s]; FX.explode(a.x, a.y, a.z, 1.1); FX.confetti(a.x, a.y, a.z, 22, 1.4, 5); A.at('boom', this.isMe(s) ? 1 : Math.max(.3, this.vol(a))); if (this.host && by >= 0 && this.live() && !this.same(by, s)) this.add(by, 3); if (this.isMe(s)) { H.banner(by >= 0 ? this.nm(by) + 'に おとされた！' : 'おちちゃった…', 'bad sub', 1700); H.vib(180); R.shake(.5); } if (by >= 0) { H.log(this.nm(by) + ' が ' + this.nm(s) + ' を おとした！', this.col(by)); if (this.isMe(by)) { H.banner('げきつい！ ＋3', 'good', 1200); A.play('big'); H.vib(60); } } }
  on_bl(s, [id, x, y, z]) { const W = this.W, i = W.bl.findIndex(q => q[0] === id), k = this.kind(id), a = this.A[s]; this.pop[id] = 1; FX.burst(x, y, z, 14, { col: [HK.BC[k], '#ffffff'], sp: 7, s: .3, life: .5 }); A.at('pop', this.isMe(s) ? 1 : this.vol({ x, y, z }) * .4); if (this.isMe(s)) { FX.pop(x, y + 1, z, ['＋1', '＋3', 'ミサイル', 'なおった', '3方向'][k], HK.BC[k], 1.2); if (k) A.play(k === 1 ? 'coins' : 'coin'); } if (a.mine) { if (k === 2) a.rn = Math.min(3, a.rn + 1); if (k === 3) a.hp = Math.min(HPM, a.hp + 45); if (k === 4) a.pt3 = 9; } if (this.host && i >= 0) { this.add(s, k === 1 ? 3 : 1); W.bl.splice(i, 1); } }
  vol(p) { const f = this.foc(); return cl(1 - Math.hypot(p.x - f.x, p.y - f.y, p.z - f.z) / 55, 0, 1); }
  fo1(s) { return this.demo && s === 0; }
  hostStep(h) {
    const W = this.W, t = this.simT; this.nx -= h; if (W.bl.length < NB && this.nx <= 0) { this.nx = 1.9; const L = this.bp.map((_, i) => i).filter(i => !W.bl.some(b => b[1] === i) && !this.slots.some(s => { const a = this.A[s], p = this.bp[i]; return Math.hypot(a.x - p[0], a.y - p[1], a.z - p[2]) < 14; })); if (L.length) { const id = ++W.bi; W.bl.push([id, U.pick(L), this.kind(id)]); } }
    if (this.map.fw && t > this.fwT) { this.fwT = t + 2.6; const a = Math.random() * TAU, d = Math.random() * this.map.R * .75; this.hemit('fw', U.q(Math.sin(a) * d), U.q(U.rr(9, 28)), U.q(Math.cos(a) * d), U.q(t + 1.6)); }
  }
  hon_fw([x, y, z, t]) { this.fw.push([x, y, z, t, x + '_' + t]); if (this.fw.length > 8) this.fw.shift(); }
  fly(b, h) { b.t += h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; return b.t < .92; }
  local(h, live) {
    const t = this.simT; for (let i = this.bs.length - 1; i >= 0; i--) {
      const b = this.bs[i], x = b.x, y = b.y, z = b.z; let on = this.fly(b, h); const X = b.x - x, Y = b.y - y, Z = b.z - z, L = X * X + Y * Y + Z * Z; for (const o of this.ob) if (on && sd(o, b.x, b.y, b.z, N3) < 0) { on = false; FX.burst(x, y, z, 3, { col: '#ffffff', sp: 3, s: .16, life: .25 }); }
      if (on && live) { for (const s of this.slots) { const a = this.A[s]; if (this.same(s, b.s) || a.st) continue; const k = cl(((a.x - x) * X + (a.y - y) * Y + (a.z - z) * Z) / L, 0, 1), d = Math.hypot(x + X * k - a.x, y + Y * k - a.y, z + Z * k - a.z); if (d < 1.7) { on = false; FX.hit(b.x, b.y, b.z, this.col(b.s)); if (a.mine) { this.dmg(a, 4.4, b.s); if (this.isMe(s)) { A.play('hit'); H.vib(20); } } if (this.isMe(b.s)) A.at('tick', .8); break; } }
        const me = this.A[b.s]; if (on && me && me.mine) for (const q of this.W.bl) { if (this.pop[q[0]]) continue; const p = this.bal(q, t), k = cl(((p[0] - x) * X + (p[1] - y) * Y + (p[2] - z) * Z) / L, 0, 1); if (Math.hypot(x + X * k - p[0], y + Y * k - p[1], z + Z * k - p[2]) < 1.8) { on = false; this.brk(b.s, q[0], p); break; } } }
      if (!on) this.bs.splice(i, 1);
    }
    for (let i = this.rk.length - 1; i >= 0; i--) { const b = this.rk[i], e = b.g >= 0 && b.g < 4 ? this.A[b.g] : null; b.t += h; if (e && !e.st) { const dx = e.x - b.x, dy = e.y - b.y, dz = e.z - b.z, l = Math.hypot(dx, dy, dz) || 1, k = Math.min(1, 2.6 * h); const d = b.d; d[0] += dx / l * k; d[1] += dy / l * k; d[2] += dz / l * k; const m = Math.hypot(...d) || 1; b.d = d.map(v => v / m); } const v = Math.min(RT, 14 + b.t * 26); b.x += b.d[0] * v * h; b.y += b.d[1] * v * h; b.z += b.d[2] * v * h; let on = b.t < 3.6; for (const o of this.ob) if (sd(o, b.x, b.y, b.z, N3) < .2) on = false; if (live) for (const s of this.slots) { const a = this.A[s]; if (a.st || this.same(s, b.s) || Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 2.3) continue; on = false; if (a.mine) this.dmg(a, 40, b.s); break; } if (!on) { FX.firework(b.x, b.y, b.z, this.col(b.s), .8, 22); A.at('boom', this.vol(b) * .8); this.rk.splice(i, 1); } }
    for (const w of this.fw) if (!w[5] && t >= w[3]) { w[5] = 1; if (t - w[3] < .5) { FX.firework(w[0], w[1], w[2], U.pick(['#ff7ab0', '#ffd23f', '#6fd0ff', '#9dff8a']), 1.9, 46); A.at('boom', this.vol({ x: w[0], y: w[1], z: w[2] }) * .8); } }
  }

  /* ---------- 通信 ---------- */
  packX(a) { return [U.q(a.pi), U.q(a.rb), Math.round(a.hp), a.st | (a.bs ? 2 : 0) | (a.iv > 0 ? 4 : 0) | (a.pt3 > 0 ? 8 : 0), Math.round(a.bo), a.rn]; }
  unpackX(a, r, i) { a.pi = r[i]; a.rb = r[i + 1]; const hp = r[i + 2]; if (hp < a.hp) a.ht = 1; a.hp = hp; const f = r[i + 3], st = f & 1; if (st && !a.st) a.tm = 0; a.st = st; a.bs = !!(f & 2); a.iv = f & 4 ? .2 : 0; a.pt3 = f & 8 ? .5 : 0; a.bo = r[i + 4]; a.rn = r[i + 5]; }
  adopt(a) { a.sp = V0; a.tm = a.st ? 1 : 0; a.oy = a.op = 0; a.fc = .4; a.iv = Math.max(a.iv || 0, .6); a.lb = -1; }

  /* ---------- CPU ---------- */
  bot(a, b, h) {
    const t = this.simT, lv = this.lv, o = { x: 0, y: 0 }; if (a.st) return o; b.tm = (b.tm || 0) - h; if (b.tm <= 0 || (b.g >= 0 && b.g < 10 && this.A[b.g].st) || (b.g >= 10 && this.pop[b.g - 10])) { b.tm = U.rr(1.6, 3.4); let bv = -1e9; b.g = -1; const f = this.fwd(a), ck = (id, x, y, z, w) => { const dx = x - a.x, dy = y - a.y, dz = z - a.z, d = Math.hypot(dx, dy, dz), c = (dx * f[0] + dy * f[1] + dz * f[2]) / (d || 1), v = w + c * 16 - d * .6 + Math.random() * 12; if (v > bv) { bv = v; b.g = id; } }; for (const s of this.foes(a.s)) { const e = this.A[s]; if (!e.st) ck(s, e.x, e.y, e.z, 10 + (HPM - e.hp) * .12 + (this.demo && a.s === 0 ? 8 : 0)); } for (const q of this.W.bl) if (!this.pop[q[0]]) { const p = this.bal(q, t); ck(10 + q[0], p[0], p[1], p[2], q[2] === 1 ? 14 : q[2] === 3 && a.hp < 50 ? 22 : 5); } b.w = U.rr(-1, 1); b.j = Math.random() < .5 ? 1 : -1; }
    let x, y, z; const L = b.g >= 0 && b.g < 10 ? this.A[b.g] : null; if (L) { const T = Math.hypot(L.x - a.x, L.y - a.y, L.z - a.z) / 46; x = L.x + L.vx * T; y = L.y + L.vy * T; z = L.z + L.vz * T; } else { const q = this.W.bl.find(q => q[0] === b.g - 10); if (q) [x, y, z] = this.bal(q, t); else { x = Math.sin(t * .2 + a.s) * 20; y = 16; z = Math.cos(t * .2 + a.s) * 20; } }
    /* 近すぎて うしろに まわれない ときは はなれる */ const dx = x - a.x, dy = y - a.y, dz = z - a.z, d = Math.hypot(dx, dy, dz) || 1, f = this.fwd(a); let w = U.wrap(Math.atan2(dx, dz) - a.dir), p = Math.atan2(dy, Math.hypot(dx, dz)) - a.pi; if (d < 14 && Math.abs(w) > 1.6) { w = b.j * .5; p = .25 - a.pi; }
    /* さける: 前に 物が あるか */ let av = 0; for (const D of [6, 12, 18]) { const X = a.x + f[0] * D, Y = a.y + f[1] * D, Z = a.z + f[2] * D; for (const q of this.ob) { const n = [0, 0, 0], e = sd(q, X, Y, Z, n); if (e < 2.4 && !av) { av = 1; /* 面の むきへ にげる */ const nw = U.wrap(Math.atan2(n[0], n[2]) - a.dir), k = Math.abs(nw) > 2.6 ? b.j : Math.sign(nw); w = k * 1.6; p = n[1] > .3 ? .8 : n[1] < -.3 ? -.8 : p * .3; } } if (av) break; }
    /* うたれている ときは ゆれる */ if (a.lb >= 0 && t - a.lbt < 1.2 && !av && lv > 0) { w += Math.sin(t * 5 + a.s) * 1.1; p += Math.cos(t * 4) * .4; } const g = [1.5, 2.3, 3.2][lv], nz = [.35, .16, .06][lv]; o.x = cl(-w * g + Math.sin(t * 1.7 + a.s * 2) * nz, -1, 1) * [.72, .88, 1][lv]; o.y = cl(p * g, -1, 1);
    const lk = a.lk, c = (dx * f[0] + dy * f[1] + dz * f[2]) / d; if (lk >= 0 && (lk >= 10 || Math.random() < [.35, .62, .92][lv]) && t > .8) o.a = b.f = !b.f || Math.random() > [.06, .03, .012][lv]; if (o.a === undefined) o.a = false; if (lk >= 0 && lk < 10 && a.rn > 0 && d < 34 && c > .93 && Math.random() < .004 + lv * .006) o.cp = true; o.b = !av && a.bo > 30 && ((L && d > 30 && Math.abs(w) < .5) || (a.lb >= 0 && t - a.lbt < .9 && lv > 0)) && Math.random() < .9; return o;
  }
  foc() { const m = this.A[this.me]; return m && this.slots.includes(this.me) ? m : this.A[this.slots[0]]; }
  scSub(s) { const a = this.A[s]; return this.t < 0 || this.W.ov ? '' : a.st ? 'おちた' : '♥' + Math.max(1, Math.ceil(a.hp / 10)); }
}
HK.BC = ['#ff6a8a', '#ffd23f', '#ff9a3a', '#5fe08a', '#6fc7ff']; TW.HikoG = Hiko;
TW.def({ id: 'hiko', n: '紙ひこうき空中戦', sub: '空を 飛びまわって うちおとせ', cols: ['#5ab8ff', '#ffb04a'], orient: 'land', dur: 110, bgm: 'hiko', mapd: MAPS, cls: Hiko, score: v => v + '点',
  rule: t => ['スティックで <b>右・左・上・下へ まがる</b>。いつも 前へ 飛んでいる', '相手を <b>しるしの 中</b>に 入れて うつ。おとすと <b>3点</b>、風船は <b>1点</b>', '風船から ロケット花火や 回復が 出る'],
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', 'まがる(上は 上へ)'], [m ? 'A' : 'スペース', 'うつ(押しっぱなし)', 'A'], [m ? 'B' : 'K', '加速', 'B'], [m ? 'C' : 'L', 'ロケット花火', 'C']], pad: () => ['stick', 'うつ', '加速', '花火'] });
})();
