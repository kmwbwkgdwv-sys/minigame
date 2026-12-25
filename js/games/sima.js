/* sima.js — 島で最後の1人
 *
 *  ・空から 和傘で おりて、落ちている銃や 食べ物を ひろい、さいごまで 残った人(2対2は 組)が 勝ち。1度 やられたら 観戦
 *  ・s=0〜3 は 参加者、4〜 は 島の ほかの人(CPU)。4〜は リーダーの端末が動かして、居場所を 短い文字(p.np)で くばる
 *  ・安全な場所(アンチ)は cfg.seed から きまる。this.Z に ぜんぶの段が 入っている
 *  ・W.hp ar dt pl kc = 体力・よろい・やられた時刻・順位・たおした数(番号の順)  W.lt = 落ちている物(1つ 1文字)  W.dp = やられた人が 落とした場所
 *  ・a.fly 1=傘でおりる 2=傘をとじて急降下 3=風で ふきあげられている  a.rr=銃の よさ(0〜2)  a.ng=足もとの銃 */
(function () {
'use strict';
const TW = window.TW, { U, FX, HUD: H, Audio: A, Input: I, Layout: L, Kit: K, R } = TW, IS = TW.Isle, WD = TW.Wide, cl = U.clamp, sm = U.smooth, TAU = U.TAU, PI = Math.PI, { fwd, STEP } = TW.Fps.K, EYE = 1.34, SPD = 6, HP = 100, ARM = 50, HY = 80;
/* 銃の表(しくみは fps.js の WP と同じ)。bst=1回で 出る数 bg=つぎまでの間 pj=とんでいく玉 pv=速さ pg=おちる力 er=ばくはつの広さ wu=回りはじめるまで sl=持ったときの足の速さ qt=音が小さい v=CPUから見た よさ w=出やすさ */
const WQ = [
  { n: 'ミニコルク', e: '🔫', rt: .2, dmg: 17, hd: 1.6, mag: 12, rl: 1.1, pel: 1, sp: .024, sz: .01, mv: .012, kc: .012, fov: 44, bk: 2.6, r0: 16, r1: 44, mn: .45, s: 'cork', c: '#d8c3a4', v: 2, w: 2 },
  { n: 'コルクライフル', e: '🔫', rt: .13, dmg: 14, hd: 1.6, mag: 28, rl: 1.5, pel: 1, sp: .02, sz: .0045, mv: .014, kc: .0075, fov: 36, bk: 2.6, r0: 28, r1: 64, mn: .6, s: 'cork', c: '#e8693e', v: 5, w: 3 },
  { n: 'マメマシンガン', e: '🫘', rt: .075, dmg: 9, hd: 1.4, mag: 42, rl: 1.7, pel: 1, sp: .036, sz: .017, mv: .01, kc: .0046, fov: 43, bk: 2.6, r0: 14, r1: 38, mn: .45, s: 'mame', c: '#35c46a', v: 4.4, w: 3 },
  { n: 'ポップコーンガン', e: '🍿', rt: .78, dmg: 12, hd: 1.3, mag: 6, rl: 1.9, pel: 9, sp: .075, sz: .055, mv: .008, kc: .04, fov: 44, bk: 2.7, r0: 8, r1: 22, mn: .2, s: 'corks', c: '#ffc21a', v: 3.8, w: 2.6 },
  { n: 'ロングコルク', e: '🎯', rt: 1.25, dmg: 78, hd: 1.7, mag: 5, rl: 2.3, pel: 1, sp: .07, sz: 0, mv: .04, kc: .05, fov: 13, bk: .9, r0: 99, r1: 200, mn: 1, s: 'corkz', c: '#2f8bff', sc: 1, v: 4.2, w: 1.6 },
  { n: 'さんれんコルク', e: '🔱', rt: .07, bst: 3, bg: .36, dmg: 17, hd: 1.6, mag: 27, rl: 1.6, pel: 1, sp: .018, sz: .004, mv: .012, kc: .008, fov: 30, bk: 2.4, r0: 34, r1: 74, mn: .7, s: 'cork', c: '#a05ad8', v: 4.8, w: 2 },
  { n: '花火づつ', e: '🎆', rt: .9, dmg: 74, hd: 1, mag: 2, rl: 2.4, pel: 1, sp: .02, sz: .006, mv: .02, kc: .05, fov: 42, bk: 2.7, r0: 99, r1: 60, mn: 1, s: 'cannon', c: '#ff5a7a', pj: 1, pv: 34, pg: 9, er: 3.9, v: 4, w: 1.1 },
  { n: '弓矢', e: '🏹', rt: .85, dmg: 52, hd: 1.9, mag: 6, rl: 1.5, pel: 1, sp: .03, sz: .002, mv: .03, kc: .02, fov: 26, bk: 2.2, r0: 50, r1: 110, mn: .8, s: 'yumi', c: '#c98a3a', qt: 1, v: 3.8, w: 1.5 },
  { n: 'ガトリングまめ', e: '⚙️', rt: .05, dmg: 7.5, hd: 1.3, mag: 120, rl: 3, pel: 1, sp: .05, sz: .03, mv: .006, kc: .0026, fov: 46, bk: 2.9, r0: 18, r1: 46, mn: .4, s: 'mame', c: '#ff8a2a', wu: .4, sl: .8, v: 5, w: .9 },
  { n: 'ダブルポップ', e: '💥', rt: .28, dmg: 11, hd: 1.2, mag: 2, rl: 1.5, pel: 13, sp: .1, sz: .08, mv: .006, kc: .06, fov: 48, bk: 2.8, r0: 5, r1: 16, mn: .12, s: 'corks', c: '#e5352d', v: 3.4, w: 1.4 }
];
const RM = [1, 1.17, 1.36], RN = ['', 'いい ', 'すごい '], RC = ['#f2ece0', '#4aa8ff', '#ffc21a'];
/* 銃いがいの 落とし物。番号 40〜 */
const IT = { 40: { n: 'おにぎり', e: '🍙', hp: 40 }, 41: { n: 'おべんとう', e: '🍱', hp: 100 }, 42: { n: 'かぶと', e: '🪖', ar: ARM } };
const LC = v => String.fromCharCode(48 + v), NODR = 16;
/* 安全な場所の きまり方 [つぎを知らせる, せまくなり始め, おわり, 半径, 外にいるときの 1秒のダメージ] */
const ZT = [[13, 36, 66, 84, 2], [66, 86, 112, 54, 4], [112, 128, 152, 33, 6], [152, 166, 188, 18, 9], [188, 199, 216, 8, 13], [216, 223, 240, 0, 18]], ZQ = [[6, 16, 34, 46, 3], [34, 44, 62, 27, 6], [62, 71, 88, 14, 9], [88, 96, 111, 6, 13], [111, 117, 131, 0, 18]];
const NN = ['ゴンベ', 'サスケ', 'オハナ', 'ヤスケ', 'トメ', 'クマ八', 'オギン', 'ゲンタ', 'オツル', 'ハチベエ', 'オミツ', 'ロクスケ', 'キンタ', 'オフネ', 'タゴサク', 'ウメ', 'シロベエ', 'オチヨ', 'カンタ', 'ミノル'], NC = ['#9a86b8', '#7f97a8', '#a8876f', '#86a077', '#b07f8e', '#8f8a9c'];
/* 居場所を 短い文字に */
const AB = (() => { let s = ''; for (let i = 35; i < 127; i++) if (i !== 92) s += String.fromCharCode(i); return s; })(), NB = AB.length, e2 = v => { const n = cl(Math.round(v * (NB * NB - 1)), 0, NB * NB - 1); return AB[Math.floor(n / NB)] + AB[n % NB]; }, d2 = (s, i) => (AB.indexOf(s[i]) * NB + AB.indexOf(s[i + 1])) / (NB * NB - 1), e1 = v => AB[cl(Math.round(v), 0, NB - 1)];
const wpick = (r, L0) => { let t = 0; for (const w of L0) t += w; let u = r() * t; for (let i = 0; i < L0.length; i++) if ((u -= L0[i]) < 0) return i; return 0; };

class Sima extends TW.Fps {
  get wt() { return WQ; } get gn() { return TW.FpsDraw.GUNS2; } P(s) { return this.B[s]; }
  init() {
    const M = this.map, o = this.cfg.opt || {}, W = this.W, D = this.wd = IS.world(M, M.seed || 7), r = U.rng(this.cfg.seed ^ 77); this.env = Object.assign(K.env(M.th), M.env || {}); this.fog0 = (M.fog || [66, 182]).slice(); this.env.fog = this.fog0.slice(); this.quick = !!o.q; this.wb = 0; this.free = true; this.dur = this.quick ? 146 : 260; this.snap = 9; this.xmax = .2; this.keepT = true;
    this.lvn = this.demo ? 1 : cl(this.lv < 0 ? 1 : this.lv, 0, 2); const N = this.nn = cl(o.n === undefined ? 12 : +o.n, 0, 16); this.B = this.A.slice(); this.ids = this.slots.slice(); const nm = r.shuffle(NN.slice()), sp = r.shuffle(TW.Mo.SP.map((q, i) => i)); this.np = []; for (let i = 0; i < N; i++) { const n = { s: 4 + i, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, kx: 0, kz: 0, kd: 5, dir: 0, vdir: 0, mv: 0, run: i, stun: 0, fl: 0, pt: 0, inp: TW.NOIN, mine: this.host, nm: nm[i], sp: sp[i % sp.length] }; this.B[4 + i] = n; this.ids.push(4 + i); this.np.push(n); this.brain[4 + i] = {}; }
    const n1 = 4 + N, z = v => Array(n1).fill(v); Object.assign(W, { hp: z(HP), ar: z(0), dt: z(0), pl: z(0), kc: z(0), lh: [0, 0, 0, 0], zx: 0, dp: [], ds: 0, sd: 0 }); this.la = z(0).map(() => [-1, -99]); this.hr = z(-99); this.sh = z(-99); this.tk = {}; this.zones(); this.loots(); void L;
    /* はじめ: 島の 真ん中の 空に ならんで いる */ const c = this.quick ? this.Z0 : { x: 0, z: 0 }, ord = r.shuffle(this.ids.slice()), W0 = WQ.map((w, i) => i === 8 ? 0 : i === 6 ? .4 : w.w); this.hy = this.quick ? 46 : HY; this.ids.forEach(s => { const a = this.B[s], k = ord.indexOf(s), an = k / ord.length * TAU, q = this.slots.includes(s) ? 5 + this.slots.indexOf(s) * .2 : 11 + (k % 3) * 2.4, w = wpick(r, W0); Object.assign(a, { x: c.x + Math.sin(an) * q, z: c.z + Math.cos(an) * q, y: this.hy + (k % 4) * 1.3, yw: an, pi: -.25, wp: w, rr: 0, st: true, mg: WQ[w].mag, cl: .3, rl: 0, zk: 0, zo: false, bl: 0, gr: false, cj: 0, jb: 0, sn: 0, ls: 0, sv: 0, dd: false, fd: false, dy: 0, fly: 1, ng: -1, bq: 0, wu: 0, cv: false, shT: -9, pvy: 0 }); a.dir = a.vdir = an; });
    this.arcs = []; this.shots = []; this.pj = []; this.nav = []; this.str = 0; this.strT = -99; this.kby = -1; this.aT = -1; this.aS = -1; this.kf = 1; this.pq = 0; this.lh0 = [0, 0, 0, 0]; this.spc = undefined; this.endT = 0; this.zk0 = -1; this.wasH = this.host; this.rkT = 0; this.build(); this.mkHud();
  }
  who(s) { return s > 3 ? this.B[s] || { nm: '', sp: 0 } : super.who(s); }
  col(s) { return s > 3 ? NC[(this.team ? (s >> 1) : s) % NC.length] : super.col(s); }
  /* 組。2対2では 島の人も 2人組 */
  sq(s) { return s < 4 ? (this.team ? 100 + this.cfg.tm[s] : s) : this.team ? s >> 1 : s; }
  same(a, b) { return a === b || this.sq(a) === this.sq(b); }
  foes(s) { const L0 = [], q = this.sq(s); for (const k of this.ids) if (k !== s && !this.W.dt[k] && this.sq(k) !== q) L0.push(k); return L0; }
  up(s) { const a = this.B[s]; return !!a && !this.W.dt[s] && a.fly !== 1 && a.fly !== 2; }
  safe() { return false; }
  put() {}
  live1() { return this.ids.filter(s => !this.W.dt[s]); }
  isHum(s) { return s < 4 && this.W.o[s] === 'h'; }
  teamSc() { const T = [0, 0]; this.slots.forEach(s => { T[this.cfg.tm[s]] += this.W.kc[s]; }); return T; }

  /* ================= 安全な場所 ================= */
  zones() {
    const D = this.wd, r = U.rng(this.cfg.seed ^ 9137), land = (x, z, q) => { let n = D.H(x, z) > .8 ? 2 : 0; for (let i = 0; i < 10; i++) { const a = i * .628; if (D.H(x + Math.sin(a) * q * .6, z + Math.cos(a) * q * .6) > .7) n++; } return n / 12; }, T = this.quick ? ZQ : ZT; let c = this.quick ? null : { x: 0, z: 0, r: 196 }; if (!c) { let b = -1; for (let i = 0; i < 30; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 50, x = Math.sin(a) * d, z = Math.cos(a) * d, v = land(x, z, 60) + (D.poi.some(p => Math.hypot(p.x - x, p.z - z) < 45) ? .2 : 0) + r() * .1; if (v > b) { b = v; c = { x, z, r: 76 }; } } } this.Z0 = c; this.Z = [];
    T.forEach(([a, b, e, q, d], k) => { let best = null, bv = -1; for (let i = 0; i < 40; i++) { const an = r() * TAU, m = k === 0 && !this.quick ? 60 : Math.max(0, c.r - q) * (q < 1 ? .5 : .94), l = Math.sqrt(r()) * m, x = c.x + Math.sin(an) * l, z = c.z + Math.cos(an) * l; let v = land(x, z, Math.max(3, q)) + r() * .22; if (q < 20) { const g = D.grad(x, z); v -= Math.hypot(g[0], g[1]) * .5; if (!D.free(D.cell(x, z))) v -= .5; } if (v > bv) { bv = v; best = { x, z }; } } c = { x: best.x, z: best.z, r: q, a, b, c: e, d, k }; this.Z.push(c); });
  }
  zt() { return this.simT + (this.W.zx || 0); }
  /* いまの円。n=つぎの円 ph 0=まだ 1=つぎが 決まった 2=せまくなっている 3=おわり tm=つぎの区切りまで */
  zone() {
    const T = this.zt(); if (this.zc && this.zc.T === T) return this.zc; let c = this.Z0, n = null, ph = 3, tm = 0, k = 0; const Z = this.Z; for (; k < Z.length; k++) { const z = Z[k]; if (T < z.a) { ph = 0; tm = z.a - T; break; } if (T < z.b) { n = z; ph = 1; tm = z.b - T; break; } if (T < z.c) { const u = (T - z.b) / (z.c - z.b); c = { x: U.lerp(c.x, z.x, u), z: U.lerp(c.z, z.z, u), r: U.lerp(c.r, z.r, u) }; n = z; ph = 2; tm = z.c - T; break; } c = z; } return this.zc = { T, x: c.x, z: c.z, r: c.r, n, ph, tm, k, d: Z[Math.min(k, Z.length - 1)].d };
  }
  outZ(a, m = 0) { const z = this.zone(); return Math.hypot(a.x - z.x, a.z - z.z) - z.r + m; }

  /* ================= 落ちている物 ================= */
  loots() {
    const D = this.wd, r = U.rng(this.cfg.seed ^ 4211), L0 = this.LP = [], ww = WQ.map((w, i) => i ? w.w : .5), wv = q => { const u = r(), P = [[.7, .25], [.32, .5], [0, .5]][q || 0]; return wpick(r, ww) * 3 + (u < P[0] ? 0 : u < P[0] + P[1] ? 1 : 2); }, iv = () => { const u = r(); return 40 + (u < .52 ? 0 : u < .64 ? 1 : 2); }; let s = ''; const add = (x, z, y, v) => { L0.push({ x, z, y }); s += LC(v); };
    for (const p of D.lt) { const y = D.ground(p.x, p.z, p.y + .3); add(p.x, p.z, y, r() < .74 ? wv(p.q) : iv()); if (p.q || r() < .45) { const a = r() * TAU, x = p.x + Math.sin(a) * 1.25, z = p.z + Math.cos(a) * 1.25, y2 = D.ground(x, z, y + .3); if (Math.abs(y2 - y) < .35) add(x, z, y2, r() < .3 ? wv(p.q) : iv()); } }
    for (const p of D.poi) for (let i = 0; i < 2; i++) { const q = D.spotIn(p.x, p.z, p.r + 6, r); add(q[0], q[1], D.H(q[0], q[1]), r() < .6 ? wv(0) : iv()); } for (let i = 0; i < 14; i++) { const q = D.spotIn(0, 0, 96, r); add(q[0], q[1], D.H(q[0], q[1]), r() < .6 ? wv(0) : iv()); }
    this.l0 = L0.length; for (let i = 0; i < NODR; i++) { L0.push(null); s += '.'; } /* 空から とどく箱 */ this.sup = (this.quick ? [[28, 1]] : [[54, 1], [120, 2]]).map(([t, k]) => { const z = this.Z[k], p = D.spotIn(z.x, z.z, z.r * .55, r), b = L0.length, w = wpick(r, WQ.map((q, i) => i === 0 ? 0 : i === 8 ? 3 : i === 6 ? 2.4 : 1)), w2 = 1 + r.int(9); [w * 3 + 2, w2 * 3 + 2, 42].forEach((v, i) => { const a = i / 3 * TAU + .5, x = p[0] + Math.sin(a) * 1.5, z2 = p[1] + Math.cos(a) * 1.5; L0.push({ x, z: z2, y: D.ground(x, z2, D.H(x, z2) + .3) }); s += '.'; }); return { t, x: p[0], z: p[1], y: D.H(p[0], p[1]), b, v: [w * 3 + 2, w2 * 3 + 2, 42] }; }); this.W.lt = s;
  }
  slot(i) { return i >= this.l0 && i < this.l0 + NODR ? this.W.dp[i - this.l0] && { x: this.W.dp[i - this.l0][0], y: this.W.dp[i - this.l0][1], z: this.W.dp[i - this.l0][2] } : this.LP[i]; }
  lcode(i) { const c = this.W.lt.charCodeAt(i); return c === 46 || !(c > 0) ? -1 : c - 48; }
  setL(i, v) { const t = this.W.lt; this.W.lt = t.slice(0, i) + (v < 0 ? '.' : LC(v)) + t.slice(i + 1); }
  /* いる物か。u=この銃に かえたほうが よいか */
  useful(a, v) { const W = this.W; if (v >= 42) return W.ar[a.s] < ARM - 1; if (v >= 40) return W.hp[a.s] < 90; return false; }
  better(a, v) { const w = Math.floor(v / 3), r = v % 3; return WQ[w].v * RM[r] > WQ[a.wp].v * RM[a.rr] + .35; }
  pick(a, inp) {
    a.ng = -1; const W = this.W, t = this.simT; let k = -1, bd = 1.4; for (let i = 0; i < this.LP.length; i++) { const v = this.lcode(i); if (v < 0 || this.tk[i] > t) continue; const p = this.slot(i); if (!p) continue; const X = p.x - a.x, Z = p.z - a.z; if (X > 1.5 || X < -1.5 || Z > 1.5 || Z < -1.5 || Math.abs(p.y - a.y) > 1.2) continue; const d = Math.hypot(X, Z); if (v >= 40) { if (d < 1.35 && this.useful(a, v)) { this.take(a, i, v, -1); } continue; } if (d < bd) { bd = d; k = i; } } if (k < 0) return false;
    const v = this.lcode(k), up1 = v % 3 > a.rr && (Math.floor(v / 3) === a.wp || (a.st && this.better(a, v))); a.ng = k; if ((up1 && a.rl <= 0 && a.cl < 0 && !(a.nk === k)) || inp.rp) { const o = a.wp * 3 + a.rr; a.nk = k; this.take(a, k, v, o); a.wp = Math.floor(v / 3); a.rr = v % 3; a.mg = WQ[a.wp].mag; a.rl = 0; a.cl = .32; a.bq = 0; a.wu = 0; a.st = false; a.ng = -1; if (this.isMe(a.s)) I.unzoom(); return true; } void W; return false;
  }
  take(a, i, v, o) { this.tk[i] = this.simT + .7; if (a.s < 4) this.emit(a.s, 'pk', i, v, o); else this.took(a.s, i, v, o); }
  on_pk(s, [i, v, o]) { this.took(s, i, v, o); }
  /* v=ひろった物 o=かわりに 置いた銃 */
  took(s, i, v, o) {
    const p = this.slot(i), W = this.W, a = this.B[s]; if (!a) return; if (p) FX.ring(p.x, p.y + .1, p.z, 1, v < 40 ? RC[v % 3] : '#8fe08a', .35); this.tk[i] = Math.max(this.tk[i] || 0, this.simT + .5); const q = IT[v]; if (this.host) { if (this.lcode(i) >= 0) { this.setL(i, o); if (q) { if (q.hp) W.hp[s] = Math.min(HP, W.hp[s] + q.hp); if (q.ar) W.ar[s] = ARM; } } }
    if (this.isMe(s)) { if (q) { A.play(q.ar ? 'big' : 'chew'); this.got(q.e + ' ' + q.n, q.ar ? 'よろい +' + ARM : '体力 +' + q.hp); } else { A.play('big'); this.got(RN[v % 3] + WQ[Math.floor(v / 3)].n, 'を ひろった', v % 3 === 2); } } else if (p) this.sfx(p, 'big', .4);
  }

  /* ================= 動き ================= */
  flyStep(a, inp, h, live) {
    const D = this.wd; if (!live) { a.vy = 0; a.y = a.y; return; } const y = a.yw, fx = Math.sin(y), fz = Math.cos(y), ix = inp.x || 0, iy = inp.y || 0, X = -fz * ix + fx * iy, Z = fx * ix + fz * iy, g0 = D.ground(a.x, a.z, a.y), up = a.y - g0;
    if (inp.ap) { a.fly = a.fly === 1 && up > 14 ? 2 : 1; if (this.isMe(a.s)) A.play(a.fly === 2 ? 'dash' : 'kasa'); } if (a.fly === 2 && up < 13) { a.fly = 1; if (this.isMe(a.s)) A.play('kasa'); } const dv = a.fly === 2, sp = dv ? 9 : 12.5; a.wx = U.damp(a.wx, X * sp, dv ? 1.6 : 2.2, h); a.wz = U.damp(a.wz, Z * sp, dv ? 1.6 : 2.2, h); a.vx = a.wx; a.vz = a.wz; a.x = cl(a.x + a.vx * h, -D.X + 4, D.X - 4); a.z = cl(a.z + a.vz * h, -D.Z + 4, D.Z - 4); a.vy = U.damp(a.vy, dv ? -21 : -5.4, dv ? 2.4 : 5, h); a.y += a.vy * h; a.dir = a.yw; a.gr = false; D.push(a); a.dy = 0;
    const g = D.ground(a.x, a.z, a.y + .15); if (a.y <= g + .02) { a.y = g; a.fly = 0; a.gr = true; a.vy = 0; a.cl = Math.max(a.cl, .3); if (Math.hypot(a.x - this.watchP()[0], a.z - this.watchP()[2]) < 40) FX.dust(a.x, g, a.z); if (this.isMe(a.s)) { A.play('hop'); this.landT = this.simT; } }
  }
  watchP() { return this.eyD || [0, 0, 0]; }
  step(a, inp, h, live) {
    const W = this.W, D = this.wd, s = a.s; if (W.dt[s]) { a.dd = true; a.vx = a.vy = a.vz = 0; a.zo = false; a.zk = U.damp(a.zk, 0, 12, h); return; } if (a.fly === 1 || a.fly === 2) { this.flyStep(a, inp, h, live); return; }
    const w = WQ[a.wp], me = this.isMe(s); a.cl -= h; a.cj -= h; a.jb -= h; a.bl = Math.max(0, a.bl - h * .09); a.zo = !!inp.zm && a.rl <= 0 && live && !a.fly; a.zk = U.damp(a.zk, a.zo ? 1 : 0, 15, h);
    const y = a.yw, fx = Math.sin(y), fz = Math.cos(y), ix = inp.x || 0, iy = inp.y || 0, wet = a.y < -.45, sp = (s > 3 ? 5.6 : SPD) * (a.zo ? (w.sc ? .4 : .55) : 1) * (inp.fr && !a.zo ? .88 : 1) * (iy < -.2 ? .86 : 1) * (wet ? .62 : 1) * (w.sl || 1); a.kd = a.gr ? 7 : .25;
    this.walk(a, { x: -fz * ix + fx * iy, y: -(fx * ix + fz * iy) }, h, sp, a.gr ? 13 : 3.4); a.dir = a.yw; if (inp.ap) a.jb = .13; if (a.jb > 0 && (a.gr || a.cj > 0) && live) { a.vy = D.jv; a.gr = false; a.jb = a.cj = 0; if (me) A.play('jump'); }
    D.push(a); a.vy = Math.max(-24, a.vy - D.gr * h); const y0 = a.y; a.y += a.vy * h; if (a.vy > 0) { const r = D.roof(a.x, a.z, a.y); if (a.y + 1.55 > r) { a.y = r - 1.55; a.vy = 0; } }
    if (a.fly === 3 && a.vy < 1.5) { a.fly = 1; a.wx = a.vx; a.wz = a.vz; if (me) A.play('kasa'); return; }
    const g = D.ground(a.x, a.z, Math.max(a.y, y0)); if (a.vy <= 0 && a.y <= g + (a.gr ? .2 : .03)) { if (!a.gr && a.vy < -7 && me) FX.dust(a.x, g, a.z); if (g - a.y > .05) a.dy -= g - y0; a.y = g; a.vy = 0; a.gr = true; a.cj = .1; for (const p of D.wind) if (live && Math.abs(p.by - a.y) < 1 && Math.hypot(a.x - p.x, a.z - p.z) < p.r) { a.vy = p.v; a.gr = false; a.cj = 0; a.fly = 3; a.zo = false; if (s < 4) this.emit(s, 'jp'); } } else a.gr = false; a.dy = U.damp(a.dy, 0, 14, h);
    if (D.lava.length && live) { a.lvT = (a.lvT || 0) - h; for (const l of D.lava) if (a.lvT <= 0 && a.y < l.y + .2 && Math.hypot(a.x - l.x, a.z - l.z) < l.r - .2) { a.lvT = .7; a.vy = 12.5; a.gr = false; if (s < 4) this.emit(s, 'lv'); else this.hurt(s, 16, -2, 0, -2); } }
    if (!live || a.fly) return; if (this.pick(a, inp)) return;
    /* 銃 */ if (w.wu) a.wu = inp.fr && a.rl <= 0 ? Math.min(1, a.wu + h / w.wu) : Math.max(0, a.wu - h * 2.5); if (a.rl > 0) { a.rl -= h; if (a.rl <= 0) { a.mg = w.mag; if (me) A.play('rel1'); } return; } if (a.bq > 0 && a.mg > 0) { if (a.cl <= 0) { this.fire(a); if (--a.bq <= 0) a.cl = w.bg; } return; } a.bq = 0;
    if ((inp.rp && a.ng < 0 && a.mg < w.mag) || (a.mg <= 0 && a.cl < -.05)) { a.rl = w.rl; if (me) { A.play('rel0'); I.unzoom(); } return; } if (inp.fr && a.cl <= 0 && a.mg > 0 && (!w.wu || a.wu >= 1)) { this.fire(a); if (w.bst) a.bq = Math.min(w.bst - 1, a.mg); }
  }
  on_jp(s) { const a = this.B[s]; this.sfx(a, 'flip', .9); FX.ring(a.x, a.y, a.z, 1.8, '#ffffff', .4); FX.smoke(a.x, a.y + .2, a.z, 6, '#ffffff', .6); }
  on_lv(s) { const a = this.B[s]; this.sfx(a, 'ouch', 1); FX.smoke(a.x, a.y + .3, a.z, 5, '#ff8a3a'); if (this.host) this.hurt(s, 16, -2, 0, -2); }

  /* ================= 撃つ ================= */
  dm(a, t) { let k = RM[a.rr || 0]; if (!this.isHum(a.s)) k *= this.isHum(t) ? [.42, .66, .95][this.lvn] : this.kf; return k; }
  fire(a) {
    a.shT = this.simT; const w = WQ[a.wp]; if (!w.pj) { super.fire(a); return; } const me = this.isMe(a.s), D = this.wd, sp = U.lerp(w.sp, w.sz, a.zk), an = Math.random() * TAU, q = sp * Math.sqrt(Math.random()), d = fwd(a.yw + Math.cos(an) * q, a.pi + Math.sin(an) * q); a.cl = w.rt; a.mg--; a.sn = (a.sn + 1) % 250; a.ls = a.sn; let v = d.map(k => k * w.pv); const m0 = [a.x, a.y + EYE, a.z];
    if (me && this.eye0) { /* 画面の まん中の点に とどくように。落ちる分も 足す */ const c = this.cbk + .35, o = this.eye0.map((k, i) => k + d[i] * c), h = D.ray(o[0], o[1], o[2], d[0], d[1], d[2], 80), f = this.foeOn(a.s, o, d, h.t, 1.3), u = f ? f.t : h.t, P = o.map((k, i) => k + d[i] * u), e = P.map((k, i) => k - m0[i]), l = Math.hypot(e[0], e[1], e[2]) || 1, T = l / w.pv; v = [e[0] / T, e[1] / T + w.pg * T / 2, e[2] / T]; }
    a.bl = Math.min(.034, a.bl + .02); if (me && !this.demo) { a.pi = cl(a.pi + w.kc, -1.2, 1.15); R.shake(.12); H.vib(40); } this.launch(a, w, m0, v, !!a.mine);
  }
  launch(a, w, o, v, own) { const l = Math.hypot(v[0], v[1], v[2]) || 1, q = this.wd.ray(o[0], o[1], o[2], v[0] / l, v[1] / l, v[2] / l, 1.2), k = Math.max(0, Math.min(1, q.t - .2)); this.pj.push({ s: a.s, x: o[0] + v[0] / l * k, y: o[1] + v[1] / l * k, z: o[2] + v[2] / l * k, vx: v[0], vy: v[1], vz: v[2], t: 0, own, w: a.wp, rr: a.rr || 0 }); a.fl2 = .08; a.shT = this.simT; this.sfx(a, w.s, 1); }
  ghostFire(a) { const w = WQ[a.wp]; a.shT = this.simT; if (!w.pj) { super.ghostFire(a); return; } a.yw = a.dir; this.launch(a, w, [a.x, a.y + EYE, a.z], fwd(a.dir, a.pi || 0).map(k => k * w.pv), false); }
  /* 弾は 遠くの人の分は 近くだけ 音を出す */
  sfx(a, n, v = 1) { const f = this.foc(); if (a !== f && f && Math.hypot(a.x - f.x, a.z - f.z) > 85) return; super.sfx(a, n, v); }
  projs(h) {
    const D = this.wd; for (let i = this.pj.length - 1; i >= 0; i--) { const p = this.pj[i], w = WQ[p.w]; p.t += h; p.vy -= w.pg * h; const l = Math.hypot(p.vx, p.vy, p.vz) * h || .01, e = [p.vx * h / l, p.vy * h / l, p.vz * h / l], q = D.ray(p.x, p.y, p.z, e[0], e[1], e[2], l + .1); let u = q.t < l + .05 ? Math.max(0, q.t - .1) : -1; if (u < 0) for (const t of this.foes(p.s)) { if (!this.up(t)) continue; const b = this.B[t], X = b.x - p.x, Y = b.y + .9 - p.y, Z = b.z - p.z, c = cl(X * e[0] + Y * e[1] + Z * e[2], 0, l); if (Math.hypot(X - e[0] * c, (Y - e[1] * c) * .7, Z - e[2] * c) < .72) { u = c; break; } } if (u < 0 && p.t < 4) { p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; continue; } this.pj.splice(i, 1); if (u > 0) { p.x += e[0] * u; p.y += e[1] * u; p.z += e[2] * u; } this.burst1(p, w); }
  }
  burst1(p, w) {
    const f = this.foc(), d0 = Math.hypot(p.x - f.x, p.z - f.z); if (d0 < 90) { FX.ring(p.x, p.y + .15, p.z, w.er, w.c, .45); FX.burst(p.x, p.y + .4, p.z, 26, { col: ['#ff5a7a', '#ffd23f', '#5fd0ff', '#ffffff'], sp: 9, k: 1, s: .3, life: .8, add: 1 }); FX.smoke(p.x, p.y + .4, p.z, 8, '#ffffff', .9); this.sfx(p, 'dokan', 1.1); if (d0 < 14) R.shake(.3 * (1 - d0 / 16)); } if (!p.own) return; const a = this.B[p.s], D = this.wd; if (!a) return;
    for (const t of this.foes(p.s)) { if (!this.up(t)) continue; const b = this.B[t], d = Math.hypot(b.x - p.x, (b.y + .8 - p.y) * .8, b.z - p.z); if (d > w.er || !(d < 1.4 || D.see([p.x, p.y + .4, p.z], [b.x, b.y + 1.1, b.z]))) continue; this.deal(p.s, t, Math.round(w.dmg * RM[p.rr] / RM[a.rr || 0] * this.dm(a, t) * (1 - .62 * d / w.er)), 0, p.w); }
  }
  deal(s, t, d, hd, w) { if (s < 4) { super.deal(s, t, d, hd, w); return; } if (!this.host) return; const a = this.B[t]; this.brain[s].ok = this.simT; this.hurt(t, d, s, hd, w); a.hf = .16; if (Math.hypot(a.x - this.watchP()[0], a.z - this.watchP()[2]) < 60) FX.burst(a.x, a.y + (hd ? 1.4 : .95), a.z, 4, { col: ['#ffe14a', '#ffffff'], sp: 3.4, k: 1, s: .17, life: .3 }); }
  hurt(t, d, s, hd, w) {
    const W = this.W, b = this.B[t]; if (W.ov || !b || W.dt[t] || b.fly === 1 || b.fly === 2 || (s >= 0 && s !== t && this.same(s, t))) return; d = Math.round(d); if (this.demo && t === 0 && this.simT < 33) d = Math.min(d, W.hp[0] - 14); if (d <= 0) return; const ab = s === -1 ? 0 : Math.min(W.ar[t], d); W.ar[t] -= ab; W.hp[t] = Math.max(0, Math.round((W.hp[t] - d + ab) * 10) / 10); this.hr[t] = this.simT; if (s >= 0) this.la[t] = [s, this.simT]; if (t < 4 && (s > 3 || s < 0)) W.lh[t] = ((Math.floor(W.lh[t] / 32) + 1) % 4000) * 32 + (s < 0 ? s === -1 ? 31 : 30 : s); if (W.hp[t] <= 0) this.kill(t, s, w, hd);
  }
  kill(t, s, w, hd) {
    const W = this.W, D = this.wd, a = this.B[t]; W.dt[t] = U.q(Math.max(.01, this.simT)); W.hp[t] = 0; W.ar[t] = 0; const al = this.live1(), sq = new Set(al.map(k => this.sq(k))); W.pl[t] = this.team ? sq.size + (al.some(k => this.sq(k) === this.sq(t)) ? 0 : 1) : al.length + 1; if (this.team) for (const k of this.ids) if (k !== t && this.sq(k) === this.sq(t) && W.dt[k]) W.pl[k] = Math.min(W.pl[k] || 99, W.pl[t]); if (s >= 0 && !this.same(s, t)) { W.kc[s]++; if (s < 4) this.add(s, 1); }
    /* 持ち物を 落とす */ const y = D.ground(a.x, a.z, Math.max(a.y, D.H(a.x, a.z))), L0 = [a.wp * 3 + a.rr]; if (Math.random() < .55) L0.push(Math.random() < .6 ? 40 : 42); L0.forEach((v, i) => { const k = W.ds++ % NODR, x = a.x + (i ? .9 : 0), z = a.z + (i ? .3 : 0); W.dp[k] = [U.q(x), U.q(D.ground(x, z, y + .4)), U.q(z)]; for (let q = 0; q < NODR; q++) if (!W.dp[q]) W.dp[q] = 0; this.setL(this.l0 + k, v); }); this.hemit('kl', s, t, w === undefined ? -1 : w, hd ? 1 : 0, W.pl[t]);
  }
  hon_kl([s, t, w, hd, pl]) {
    const a = this.P(t), me = this.me; if (!a) return; const near = Math.hypot(a.x - this.watchP()[0], a.z - this.watchP()[2]) < 90; if (near) { FX.smoke(a.x, a.y + .8, a.z, 7, '#ffffff'); FX.burst(a.x, a.y + 1, a.z, 16, { col: [this.col(t), '#ffe14a', '#ffffff'], sp: 5, k: 3, s: .26, life: .6 }); this.sfx(a, 'pop', 1); } a.dx = a.x; a.dz = a.z; a.dyy = a.y;
    const big = t < 4 || (s >= 0 && s < 4) || this.live1().length < 6; if (big) H.log(s >= 0 ? this.nm(s) + ' ' + (w >= 0 ? WQ[w].e : '💥') + (hd ? '★' : '') + ' ' + this.nm(t) : (s === -1 ? '🌀 ' : '🔥 ') + this.nm(t), s >= 0 && s < 4 ? this.col(s) : this.col(t));
    if (t === me && this.isMe(t)) { this.kby = s; this.arcs = []; I.unzoom(); H.vib([60, 40, 90]); A.play('bad'); this.deadPl = pl; } if (s === me && s !== t && this.isMe(s)) { this.str = this.simT - this.strT < 8 ? this.str + 1 : 1; this.strT = this.simT; A.play('kil'); H.vib(40); this.got(this.str > 1 ? this.str + '連続！' : hd ? 'ヘッドショット！' : 'たおした！', this.nm(t), this.str > 1); }
  }

  /* ================= リーダーの仕事 ================= */
  hostStep(h) {
    const W = this.W, T = this.simT, z = this.zone(); this.pq = 0; for (const n of this.np) { if (W.dt[n.s]) continue; const o = Object.assign({}, TW.NOIN, this.bot(n, this.brain[n.s], h)); n.inp = o; this.step(n, o, h, true); this.hide1(n); }
    /* 安全な場所の外 */ this.zdT = (this.zdT || 0) + h; if (this.zdT > .5) { const k = this.zdT; this.zdT = 0; if (z.k || z.ph > 1) for (const s of this.ids) { const a = this.B[s]; if (!W.dt[s] && !(a.fly === 1 || a.fly === 2) && Math.hypot(a.x - z.x, a.z - z.z) > z.r + .3) this.hurt(s, z.d * k, -1, 0, -1); } for (const s of this.ids) if (!W.dt[s] && W.hp[s] < 60 && T - this.hr[s] > 7) W.hp[s] = Math.min(60, W.hp[s] + 4 * k); /* 島の人どうしの へり方を ちょうどよく */ const al = this.live1().length, N = this.ids.length, u = this.zt() / this.Z[this.Z.length - 1].c, want = N * [1, .95, .86, .74, .58, .43, .29, .16, .06][cl(Math.floor(u * 8), 0, 8)]; this.kf = cl(.5 + (al - want) * .3, .1, 2.2); }
    /* 人が みんな やられたら 時間を 早送り */ if (!this.demo && this.slots.some(s => this.isHum(s)) && !this.slots.some(s => this.isHum(s) && !W.dt[s])) W.zx = U.q3(W.zx + h * 1.3);
    /* 空からの 箱 */ const k = this.sup[W.sd]; if (k && T > k.t + 11) { k.v.forEach((v, i) => this.setL(k.b + i, v)); W.sd++; }
    /* おわり */ const al = this.live1(), sq = new Set(al.map(s => this.sq(s))), me = this.slots.some(s => !W.dt[s]); if ((sq.size <= 1 && this.ids.length > 1) || !me) { if (!this.endT) { this.endT = T; if (sq.size === 1 && me) this.hemit('wn', al[0]); } else if (T > this.endT + (me ? 1.5 : 1.9)) this.fin(); }
  }
  hon_wn([s]) { A.play('win'); H.banner(this.team ? 'さいごまで のこった！' : this.nm(s) + ' が さいごの 1人！', 'big', 2600); FX.burst(this.B[s].x, this.B[s].y + 2, this.B[s].z, 40, { col: ['#ffd23f', '#ff5a7a', '#5fd0ff', '#ffffff'], sp: 7, k: 3, s: .3, life: 1.4 }); }
  timeUp() { this.fin(); }
  fin() { const W = this.W, v = [0, 0, 0, 0], T = [0, 0]; for (const s of this.slots) { const p = W.dt[s] ? W.pl[s] || 20 : 1; v[s] = (100 - p) * 100 + Math.min(99, W.kc[s]); if (this.team) T[this.cfg.tm[s]] = Math.max(T[this.cfg.tm[s]], 100 - p); } this.finish(v, '', this.team ? T : undefined); }
  /* 草むらに かくれているか */
  hide1(a) { a.hdT = (a.hdT || 0) - this.h; if (a.hdT > 0) return; a.hdT = .25; const i = this.wd.gs.length && a.gr ? this.wd.soft(a.x, a.z) : -1; a.cv = i >= 0 && (!!WD.GR[this.wd.gs[i].k].tall || Math.hypot(a.vx, a.vz) < 1.2) && this.simT - a.shT > 1.5; }
  local(h, live) {
    const W = this.W; if (this.host !== this.wasH) { this.wasH = this.host; for (const n of this.np) { n.mine = this.host; if (this.host) { this.adopt(n); this.brain[n.s] = {}; n.sn = n.ls; } } } for (const s of this.slots) this.hide1(this.A[s]); this.projs(h); if (!this.host) this.npGhost(h);
    for (const n of this.np) { const v = Math.hypot(n.vx, n.vz); n.mv = U.damp(n.mv, cl(v / 3.2, 0, 1), 12, h); n.run += Math.min(9, v) * h * 2.5; n.vdir = U.angDamp(n.vdir, n.dir, 18, h); }
    /* 島の人や 円の外から うけたダメージ */ const me = this.me, q = W.lh && W.lh[me]; if (q !== undefined && q !== this.lh0[me]) { const s = q % 32, first = this.lh0[me] === 0 && q === 0; this.lh0[me] = q; if (!first && this.isMe(me) && live) { if (s < 30) { this.arcs.push({ s, t: this.simT }); if (this.arcs.length > 4) this.arcs.shift(); } A.play('ouch'); H.vib(30); R.shake(.05); this.zhT = s > 29 ? this.simT : this.zhT; } }
    /* 円の知らせ */ const z = this.zone(), k = z.k * 4 + z.ph; if (live && k !== this.zk0) { const o = this.zk0; this.zk0 = k; if (o >= 0 && this.simT > 2) { if (z.ph === 1) { A.play('turn'); H.banner('つぎの 安全な場所が 決まった！', '', 2000); } else if (z.ph === 2) { A.play('siren'); H.banner('安全な場所が せまくなる！', 'warn', 1900); } } }
    for (const p of this.sup) { if (!p.a && this.simT > p.t && this.simT < p.t + 10) { p.a = 1; A.play('gong'); H.banner('空から すごい箱が とどくよ！', 'big', 2200); } if (!p.l && this.simT > p.t + 11 && this.simT < p.t + 13) { p.l = 1; FX.ring(p.x, p.y + .1, p.z, 3, '#ffc21a', .6); FX.smoke(p.x, p.y + .3, p.z, 8, '#ffffff', .8); this.sfx(p, 'chest', 1); } }
    /* 自動で 進む向きへ(観戦の人) */ void sm;
  }

  /* ================= CPU ================= */
  bot(a, b, h) {
    const W = this.W, D = this.wd, t = this.simT, o = { x: 0, y: 0 }; if (W.dt[a.s] || W.ov) return o; const lv = this.demo && a.s === 0 ? 2 : a.s > 3 ? this.lvn : cl(this.lv < 0 ? 1 : this.lv, 0, 2); if (b.sk === undefined) { b.sk = .8 + Math.random() * .5; b.sd = Math.random() < .5 ? 1 : -1; b.lt = b.s0 = -9; b.tg = -1; b.vT = t + Math.random() * .2; b.sT = b.eT = b.bT = 0; b.ex = b.ey = 0; b.ok = -9; }
    if (a.fly === 1 || a.fly === 2) return this.botFly(a, b, o, h); if (t > b.vT) { b.vT = t + .13 + Math.random() * .07; this.sense(a, b, t); } if (t > (b.gT || 0)) { b.gT = t + .45 + Math.random() * .3; this.plan(a, b, t); }
    const w = WQ[a.wp], e = b.tg >= 0 && this.up(b.tg) ? this.B[b.tg] : null, hp = W.hp[a.s] + W.ar[a.s]; let yaw = null, pit = 0; o.wx = o.wz = 0;
    if (e) {
      const er = [.15, .1, .052][lv] * b.sk; if (t > b.eT) { b.eT = t + U.rr(.22, .5); const k = er * (.5 + .9 * Math.exp(-(t - b.s0) / [2, 1.3, .7][lv])); b.gx = U.rr(-1, 1) * k; b.gy = U.rr(-1, 1) * k * .55; } b.ex = U.damp(b.ex, b.gx || 0, 6, h); b.ey = U.damp(b.ey, b.gy || 0, 6, h);
      const X = e.x - a.x, Z = e.z - a.z, d = Math.hypot(X, Z), hd = b.hi ? 1.42 : [.8, .88, d < 16 ? 1.05 : .95][lv]; if (w.pj) { const T = d / w.pv; yaw = Math.atan2(X + e.vx * T * .7, Z + e.vz * T * .7) + b.ex * .6; pit = Math.atan2(e.y + .25 - a.y - EYE + w.pg * T * T / 2, d) + b.ey * .4; } else { yaw = Math.atan2(X, Z) + b.ex; pit = Math.atan2(e.y + hd - a.y - EYE, d) + b.ey; } const off = Math.abs(U.wrap(yaw - a.yw)), T0 = [.95, .6, .28][lv] * b.sk, sz = Math.atan(.55 / Math.max(1, d)) + .02, can = t - b.s0 > T0 && t - b.lt < .2 && off < sz * 1.7 && !(w.pj && d < 6);
      if (t > b.bT) { b.bo = !b.bo; b.bT = t + (b.bo ? U.rr(.35, [.6, .8, 1][lv]) : U.rr(.2, [1.1, .7, .3][lv])); } o.fr = can && (b.bo || w.pel > 1 || w.sc || w.pj || w.wu); o.zm = d > (w.sc ? 6 : 13) && w.pel < 2 && t - b.s0 > .15; if (w.sc && a.zk < .8 && d > 6) o.fr = false; if (w.pel > 1 && d > w.r1 * 1.25) o.fr = false;
      if (t > b.sT) { b.sT = t + U.rr(.5, 1.4); if (Math.random() < .7) b.sd *= -1; if (Math.random() < [.05, .13, .24][lv] && a.gr) o.ap = true; } const id = w.sc ? 40 : w.pel > 1 ? 6 : w.pj ? 17 : Math.min(26, w.r0); let fy = d > id * 1.3 ? 1 : d < id * .5 ? -1 : 0, sx = b.sd * [.6, .85, 1][lv]; if (hp < 40 && lv > 0) fy = -1; const zo = this.outZ(a, 1.5) > 0;
      const S = Math.sin(a.yw), C = Math.cos(a.yw), ok = (x, y) => { const vx = -C * x + S * y, vz = S * x + C * y, l = Math.hypot(vx, vz) || 1, q = D.ground(a.x + vx / l * 1.2, a.z + vz / l * 1.2, a.y); return q > -.7 && Math.abs(q - a.y) < 1.4; }; if (zo || (t - b.ok > 3.4 && d > 8) || (w.pel > 1 && d > 14)) { /* 円の外・当たらないまま・遠すぎるとき は 道をたどる */ const G = zo ? b.g : b.cg && t < b.cgT ? b.cg : (b.cgT = t + 1.4, b.cg = { x: e.x, z: e.z, k: 'c', t: t + 6 }); if (G) { this.go(a, b, o, G, h); sx = null; } if (t - b.ok > 6) b.ok = t; } if (sx !== null) { if (!ok(sx, 0)) { b.sd *= -1; sx *= -1; if (!ok(sx, 0)) sx = 0; } if (fy && !ok(0, fy)) fy = 0; o.x = sx; o.y = fy; o.wx = undefined; } if (a.mg < w.mag * .12 && w.mag > 9 && d > 12) o.rp = a.ng < 0;
    } else {
      if (a.mg < w.mag * .6 && t - b.lt > 1.2 && a.ng < 0) o.rp = true; if (a.ng >= 0) { const v = this.lcode(a.ng); if (v >= 0 && this.better(a, v)) o.rp = true; } if (b.g) this.go(a, b, o, b.g, h); if (o.wy !== undefined) yaw = o.wy + Math.sin(t * .8 + a.s) * .22; if (t - b.lt < 1.8 && b.lp) yaw = Math.atan2(b.lp[0] - a.x, b.lp[1] - a.z); const l = this.la[a.s]; if (l[0] >= 0 && t - l[1] < 1.3 && t - l[1] > [.5, .35, .18][lv] && this.up(l[0])) { const q = this.B[l[0]]; yaw = Math.atan2(q.x - a.x, q.z - a.z); }
    }
    if (yaw !== null) { const m = [3.2, 4.8, 7.2][lv] * h, dy = U.wrap(yaw - a.yw), k = 1 - Math.exp(-(e ? 11 : 6) * h); a.yw = U.wrap(a.yw + cl(dy * k, -m, m)); a.pi = cl(a.pi + cl((pit - a.pi) * k, -m, m), -1.1, 1.1); } if (o.wx !== undefined && (o.wx || o.wz)) { const C = Math.cos(a.yw), S = Math.sin(a.yw); o.x = -C * o.wx + S * o.wz; o.y = S * o.wx + C * o.wz; } return o;
  }
  /* おりる所を えらんで、そこへ すべっていく */
  botFly(a, b, o, h) {
    const D = this.wd, t = this.simT, W = this.W; if (!b.ld) { const c = this.quick ? this.Z0 : { x: 0, z: 0, r: 118 }, L0 = D.poi.filter(p => Math.hypot(p.x - c.x, p.z - c.z) < c.r * .92); const cnt = p => this.ids.filter(s => this.brain[s].lp0 === p).length; let p = null, bv = 1e9; for (const q of L0) { const v = cnt(q) * 2 - q.r * .1 + Math.random() * 3 + Math.hypot(q.x - a.x, q.z - a.z) * .008; if (v < bv) { bv = v; p = q; } } if (this.team && a.s < 4) { const m = this.mate(a.s); if (m !== undefined && this.brain[m].lp0) p = this.brain[m].lp0; } p = p || { x: c.x, z: c.z, r: 30 }; b.lp0 = p; const q = D.spotIn(p.x, p.z, p.r); b.ld = [q[0], q[1]]; }
    /* 人が 操作する仲間には ついていく */ if (this.team && a.s < 4) { const m = this.mate(a.s); if (m !== undefined && this.isHum(m) && !W.dt[m]) { const q = this.A[m]; b.ld = [q.x + 4, q.z + 2]; } }
    const X = b.ld[0] - a.x, Z = b.ld[1] - a.z, d = Math.hypot(X, Z), up = a.y - D.H(a.x, a.z), y = Math.atan2(X, Z); a.yw = U.angDamp(a.yw, d > 2 ? y : a.yw, 2.4, h); a.pi = U.damp(a.pi, -.25, 2, h); const C = Math.cos(a.yw), S = Math.sin(a.yw), k = Math.min(1, d / 5); o.x = (-C * X + S * Z) / (d || 1) * k; o.y = (S * X + C * Z) / (d || 1) * k; const need = d / 12 + 1; if (a.fly === 1 && up > 22 && need < up / 5.4 - 5 && t > 1 + (b.sk - .8) * 4) o.ap = true; if (a.fly === 2 && need > up / 5.4) o.ap = true; return o;
  }
  onTg(s, me) { let n = 0; for (const k of this.ids) if (k !== me && this.brain[k] && this.brain[k].tg === s && !this.W.dt[k] && !this.isHum(k)) n++; return n; }
  sense(a, b, t) {
    const W = this.W, D = this.wd, w = WQ[a.wp], me = a.s, R0 = w.sc ? 78 : w.pel > 1 ? 36 : 52, eye = [a.x, a.y + 1.4, a.z], q0 = this.sq(me); let best = -1, bv = 1e9; for (const s of this.ids) { if (s === me || !this.up(s) || this.sq(s) === q0) continue; const e = this.B[s], X = e.x - a.x, Z = e.z - a.z, d = Math.hypot(X, Z); if (d > R0) continue; const an = Math.abs(U.wrap(Math.atan2(X, Z) - a.yw)), hot = this.la[me][0] === s && t - this.la[me][1] < 3; if (an > 1.3 && d > 6 && !hot && b.tg !== s) continue; if (e.cv && d > 7 && !hot) continue; let v = d + an * 5 - (s === b.tg ? 6 : 0) + (W.hp[s] + W.ar[s]) * .05 - (hot ? 10 : 0); if (this.isHum(s)) v += Math.max(0, this.onTg(s, me) - 1) * 24 + (t - (this.landT || 0) < 6 ? 14 : 0); if (v >= bv) continue; const c1 = D.see(eye, [e.x, e.y + .95, e.z]); if (!c1 && !D.see(eye, [e.x, e.y + 1.42, e.z])) continue; bv = v; best = s; b.hi = !c1; }
    if (best >= 0) { if (b.tg !== best) { b.tg = best; b.s0 = b.ok = t; } b.lt = t; const e = this.B[best]; b.lp = [e.x, e.z]; } else if (b.tg >= 0 && t - b.lt > .6) b.tg = -1;
  }
  /* つぎに 行く所 b.g={x,z,k:わけ,t:期限} */
  plan(a, b, t) {
    const D = this.wd, W = this.W, z = this.zone(), q = z.n || z, dn = Math.hypot(a.x - q.x, a.z - q.z) - q.r * .8, set = (x, y, k, T, e) => { b.g = Object.assign({ x, z: y, k, t: t + T }, e); b.pa = null; }; if (dn > 0 && (z.ph === 2 || z.ph === 3 || (z.ph === 1 && z.tm < dn / 4.6 + 6 + b.sk * 5) || this.outZ(a, 2) > 0)) { if (!(b.g && b.g.k === 'zone' && b.g.zk === z.k && t < b.g.t)) { const p = D.spotIn(q.x, q.z, Math.max(1.2, q.r * .62)); set(p[0], p[1], 'zone', 40, { zk: z.k }); } return; } if (b.g && b.g.k === 'zone' && dn > -1.5) return; if (b.g && t < b.g.t && b.g.k !== 'zone') return; b.g = null;
    const isIn = (x, y) => Math.hypot(x - z.x, y - z.z) < z.r - 4 && (z.ph !== 1 || z.tm > 12 || Math.hypot(x - q.x, y - q.z) < q.r); /* 物を さがす */ let k = -1, bv = 46; for (let i = 0; i < this.LP.length; i++) { const v = this.lcode(i); if (v < 0 || (b.sk0 && b.sk0[i] > t)) continue; const p = this.slot(i); if (!p || !isIn(p.x, p.z)) continue; const d = Math.hypot(p.x - a.x, p.z - a.z); if (d > 46 || p.y - D.H(p.x, p.z) > .8) continue; let c = d; if (v >= 40) { if (!this.useful(a, v)) continue; c += W.hp[a.s] < 50 ? -8 : 6; } else { if (!this.better(a, v)) continue; c -= (v % 3) * 7; } if (c < bv) { bv = c; k = i; } } if (k >= 0) { const p = this.slot(k); (b.sk0 = b.sk0 || {})[k] = t + 22; set(p.x, p.z, 'loot', 16); return; }
    if (this.team) { const m = this.ids.find(s => s !== a.s && !W.dt[s] && this.sq(s) === this.sq(a.s)); if (m !== undefined) { const e = this.B[m], d = Math.hypot(e.x - a.x, e.z - a.z); if (d > 13 && isIn(e.x, e.z) && (a.s < 4 || a.s > m)) { const p = D.spotIn(e.x, e.z, 7); set(p[0], p[1], 'mate', 5); return; } } }
    /* 音のするほうへ・近くの人をさがす */ const al = this.live1().length; if (Math.random() < (al < 6 ? .75 : .42)) { let e = null, bd = 85; for (const s of this.foes(a.s)) { if (!this.up(s)) continue; const f = this.B[s], d = Math.hypot(f.x - a.x, f.z - a.z) - (t - f.shT < 6 ? 25 : 0); if (d < bd && isIn(f.x, f.z)) { bd = d; e = f; } } if (e) { const p = D.spotIn(e.x, e.z, 13); set(p[0], p[1], 'hunt', 12); return; } }
    const Q = D.poi.filter(p => isIn(p.x, p.z) && Math.hypot(p.x - a.x, p.z - a.z) > 14), p0 = Q.length && Math.random() < .6 ? U.pick(Q) : { x: q.x, z: q.z, r: q.r * .85 }, p = D.spotIn(p0.x, p0.z, Math.max(2, p0.r)); set(p[0], p[1], 'roam', 20);
  }
  /* 道を たどる。o.wx,o.wz=進む向き(世界) o.wy=顔の向き */
  go(a, b, o, g, h) {
    const D = this.wd, t = this.simT; if (!b.pa || b.pk !== g || t > b.pT) { if (this.pq < 2) { this.pq++; b.pa = D.path(a.x, a.z, g.x, g.z); if (!b.pa || b.pa.pen) { b.pa = [[g.x, g.z]]; b.pT = t + 2.5; } b.pi = 0; b.pk = g; b.pT = t + (b.pa.end ? 14 : b.pa.length < 2 && b.pa[0][0] === g.x ? 2.5 : 5); } else if (!b.pa) b.pa = [[g.x, g.z]], b.pi = 0; } let p = b.pa[b.pi]; while (p && Math.hypot(p[0] - a.x, p[1] - a.z) < (b.pi < b.pa.length - 1 ? .75 : .5)) p = b.pa[++b.pi]; if (!p) { const d = Math.hypot(g.x - a.x, g.z - a.z); if (d < 2.2 || b.pa.end || (b.pq0 === g && d > b.pqd - 3)) { /* 着いた・行けない所だった */ if (b.g === g) b.g = null; } b.pq0 = g; b.pqd = d; b.pa = null; return; }
    const X = p[0] - a.x, Z = p[1] - a.z, l = Math.hypot(X, Z) || 1; o.wx = X / l; o.wz = Z / l; o.wy = Math.atan2(X, Z); if (Math.hypot(a.x - (b.px || 0), a.z - (b.pz || 0)) > .6) { b.px = a.x; b.pz = a.z; b.pt = t; b.jm = 0; } else if (t - (b.pt || t) > .7) { if (a.gr) o.ap = true; b.jm = (b.jm || 0) + h; const s = Math.sin(a.s * 7 + Math.floor(t * .8) * 2.4) > 0 ? 1 : -1, c = o.wx; if (b.jm > .5) { o.wx = o.wx * .35 + o.wz * s; o.wz = o.wz * .35 - c * s; } if (b.jm > 1.6) { b.pa = null; } if (b.jm > 7 && a.s > 3) { const q = D.spotIn(a.x, a.z, 5); a.x = q[0]; a.z = q[1]; a.y = D.H(q[0], q[1]); b.jm = 0; b.pa = null; } }
  }

  /* ================= 通信 ================= */
  packX(a) { return [(a.gr ? 1 : 0) | (a.zo ? 2 : 0) | (a.rl > 0 ? 4 : 0) | (a.fly << 3), Math.round(a.pi * 100) / 100, a.wp | a.rr << 4, a.sn]; }
  unpackX(a, r, i) { const f = r[i] | 0, w = r[i + 2] | 0; a.gr = !!(f & 1); a.zo = !!(f & 2); a.rl = f & 4 ? .5 : 0; a.fly = f >> 3 & 3; a.pi = +r[i + 1] || 0; a.wp = cl(w & 15, 0, WQ.length - 1); a.rr = cl(w >> 4 & 3, 0, 2); a.sn = r[i + 3] | 0; }
  adopt(a) { a.yw = a.dir; a.mg = WQ[a.wp].mag; a.rl = 0; a.bl = 0; a.dy = 0; a.cl = .2; a.bq = 0; a.wu = 0; a.wx = a.vx; a.wz = a.vz; a.kx = a.kz = 0; }
  packP() { const o = super.packP(); if (this.np.length && this.host) { const D = this.wd; o.np = this.np.map(n => this.W.dt[n.s] ? ' ' : e2((n.x + D.X) / D.X / 2) + e2((n.z + D.Z) / D.Z / 2) + e2((n.y + 3) / 100) + e1((U.wrap(n.dir) + PI) / TAU * (NB - 1)) + e1((n.pi + 1.3) / 2.6 * (NB - 1)) + e1((n.gr ? 1 : 0) | (n.zo ? 2 : 0) | (n.rl > 0 ? 4 : 0) | n.fly << 3) + e1(n.wp * 3 + n.rr) + e1(n.sn % 90)).join(''); } return o; }
  recvP(from, p) { super.recvP(from, p); if (p.np === undefined || this.host || from !== TW.Net.hostSlot()) return; const D = this.wd, s = p.np; let i = 0; for (const n of this.np) { if (s[i] === ' ' || s[i] === undefined) { i++; continue; } const x = d2(s, i) * D.X * 2 - D.X, z = d2(s, i + 2) * D.Z * 2 - D.Z, y = d2(s, i + 4) * 100 - 3; if (n.tx === undefined || Math.hypot(n.x - x, n.y - y, n.z - z) > 9) { n.x = x; n.z = z; n.y = y; } n.tx = x; n.tz = z; n.ty = y; n.td = AB.indexOf(s[i + 6]) / (NB - 1) * TAU - PI; n.pi = AB.indexOf(s[i + 7]) / (NB - 1) * 2.6 - 1.3; const f = AB.indexOf(s[i + 8]), w = AB.indexOf(s[i + 9]), q = AB.indexOf(s[i + 10]); n.gr = !!(f & 1); n.zo = !!(f & 2); n.rl = f & 4 ? .5 : 0; n.fly = f >> 3 & 3; n.wp = cl(Math.floor(w / 3), 0, WQ.length - 1); n.rr = w % 3; if (n.sq === undefined) n.sq = q; const k = (q - n.sq + 90) % 90; if (k && k < 40) { n.sn = (n.ls + k) % 250; } n.sq = q; i += 11; } }
  npGhost(h) { for (const n of this.np) { if (n.tx === undefined || this.W.dt[n.s]) continue; const x = n.x, z = n.z, y = n.y; n.x = U.damp(n.x, n.tx, 11, h); n.z = U.damp(n.z, n.tz, 11, h); n.y = U.damp(n.y, n.ty, 13, h); n.dir = n.yw = U.angDamp(n.dir, n.td, 14, h); n.vx = (n.x - x) / h; n.vz = (n.z - z) / h; n.vy = (n.y - y) / h; } }
}
TW.Sima = Sima; Sima.K = { WQ, RM, RN, RC, IT, HP, ARM, HY };
void STEP;
})();
