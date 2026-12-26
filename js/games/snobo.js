/* snobo.js — 雪山スノーボード。長い 坂を すべって だれより 早く ゴールする
 *
 *  ・場所は s=スタートからの きょり、u=まん中からの 右(＋)左(−)、y=高さ。コースの 曲がりは C(s) に もっていて、pos(s,u,y) で 世界の 場所に なおす
 *  ・坂の高さ hgt(s,u) = 道の高さ + はしの 土手 + こぶ + ジャンプ台。足もとの 高さが 急に さがると そのまま 空へ 飛びだす
 *  ・空中で わざ → 回りきって 着地すると 加速。とちゅうで 着地すると ころぶ
 *  ・物や 箱は 種(seed)では なく コースごとに 決まっているので、どの端末でも 同じ */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A } = TW, cl = U.clamp, PI = Math.PI, TAU = U.TAU, SN = TW.Snobo = {};
const DS = 2, G = 21, BASE = 2000, TR = .4;
/* コース。L=[長さ, まがり(度。＋は左), かたむき, はば(半分), しかけ]  しかけ: k=ジャンプ台 K=大きい ジャンプ台 p=ハーフパイプ m=こぶ t=木 r=岩 s=雪だるま b=加速 i=雪玉の箱 g=すべる氷 */
const MAPS = SN.MAPS = [
  { n: 'はじめの ゲレンデ', th: 'day', L: [[70, 0, .2, 13, ''], [80, 30, .24, 13, 'i'], [70, -20, .26, 13, 'k'], [90, -45, .24, 12, 'st'], [70, 10, .28, 12, 'b'], [80, 40, .26, 12, 'tk'], [70, 0, .3, 13, 'iK'], [90, -50, .24, 12, 's'], [80, 30, .28, 12, 'm'], [80, 0, .28, 13, 'kb'], [90, 35, .26, 12, 'ts'], [60, 0, .3, 13, 'K'], [90, -40, .26, 12, 'ib'], [80, 30, .28, 12, 'mk'], [90, 55, .24, 12, 'st'], [80, -25, .28, 13, 'b'], [70, 0, .32, 13, 'K'], [80, 0, .16, 14, '']], d: 'きほんの コース。ジャンプ台で わざを ためそう' },
  { n: '木の あいだの 道', th: 'wood', L: [[60, 0, .22, 11, ''], [90, 40, .26, 11, 't'], [80, -50, .26, 10, 'ti'], [80, 25, .28, 11, 'tk'], [90, -35, .26, 10, 'tt'], [70, 50, .3, 10, 'b'], [90, 0, .28, 11, 'tt'], [70, -55, .26, 10, 'i'], [80, 30, .3, 11, 'tK'], [90, 30, .26, 10, 'tr'], [80, -40, .28, 11, 'tb'], [70, 0, .3, 11, 'k'], [90, 55, .26, 10, 'tti'], [80, -30, .28, 11, 'tb'], [90, 0, .3, 11, 'tm'], [80, -45, .26, 10, 'tt'], [70, 20, .3, 12, 'K'], [70, 0, .15, 13, '']], d: '木が 多い。先を 見て よけよう' },
  { n: '夜の ひかり坂', th: 'night', L: [[60, 0, .24, 12, ''], [80, -40, .28, 12, 'b'], [70, 30, .28, 12, 'k'], [90, 60, .26, 11, 'si'], [80, -60, .28, 11, 'bk'], [80, 0, .32, 12, 'm'], [90, -40, .26, 11, 'tb'], [80, 55, .28, 11, 'K'], [80, 0, .3, 12, 'is'], [90, -30, .28, 11, 'bb'], [80, 40, .28, 12, 'k'], [90, -60, .28, 11, 'bi'], [80, 0, .32, 12, 'K'], [90, 50, .26, 11, 'stb'], [80, -20, .3, 12, 'bm'], [80, 0, .32, 12, 'k'], [70, 0, .15, 13, '']], d: '青く 光る所で 加速できる' },
  { n: 'ハーフパイプの 谷', th: 'pipe', L: [[60, 0, .22, 12, ''], [110, 20, .26, 13, 'p'], [60, 0, .28, 12, 'i'], [120, -40, .26, 13, 'p'], [60, 20, .3, 12, 'K'], [130, 45, .26, 13, 'p'], [60, 0, .28, 12, 'b'], [120, -30, .28, 13, 'p'], [70, 0, .3, 12, 'ik'], [110, 30, .26, 13, 'p'], [60, 0, .3, 12, 'K'], [130, -50, .26, 13, 'p'], [60, 0, .28, 12, 'ib'], [120, 35, .28, 13, 'p'], [70, 0, .15, 13, '']], d: '左右の かべを のぼって 高く とぶ' },
  { n: 'なだれの 山', th: 'av', av: 1, L: [[60, 0, .28, 12, ''], [80, 25, .3, 12, 'r'], [80, -40, .32, 11, 'k'], [90, 35, .3, 12, 'rb'], [80, 0, .34, 12, 'm'], [90, -50, .3, 11, 'ri'], [80, 30, .32, 12, 'K'], [90, 40, .3, 11, 'rr'], [80, -30, .32, 12, 'b'], [90, 0, .32, 12, 'rk'], [80, -35, .3, 12, 'r'], [80, 0, .34, 12, 'iK'], [90, 45, .3, 11, 'rb'], [90, -45, .32, 11, 'rr'], [80, 0, .34, 12, 'mk'], [80, 25, .3, 12, 'rb'], [70, 0, .16, 14, '']], d: 'うしろから なだれが 来る。のみこまれたら ころぶ' },
  { n: '氷の 坂', th: 'ice', gr: .34, L: [[60, 0, .22, 13, ''], [90, 25, .26, 13, 'g'], [80, -30, .26, 13, 'gs'], [80, 0, .3, 13, 'k'], [90, 40, .24, 12, 'g'], [80, -35, .28, 13, 'gb'], [80, 0, .3, 13, 'iK'], [100, -40, .24, 12, 'gr'], [80, 30, .28, 13, 'k'], [90, 0, .28, 13, 'gs'], [90, 45, .26, 12, 'gi'], [80, -20, .3, 13, 'K'], [90, -45, .24, 12, 'gr'], [80, 0, .3, 13, 'gb'], [80, 30, .28, 13, 'k'], [70, 0, .15, 14, '']], d: 'つるつる すべる。早めに まがろう' },
  { n: 'おかしの 雪山', th: 'candy', L: [[60, 0, .22, 13, ''], [70, 30, .28, 12, 'K'], [80, -30, .26, 12, 's'], [70, 0, .3, 13, 'K'], [90, 45, .26, 12, 'ti'], [60, 0, .32, 13, 'K'], [90, -50, .26, 12, 'bs'], [60, 0, .32, 13, 'K'], [100, 30, .26, 12, 'm'], [60, 0, .32, 13, 'K'], [80, -20, .28, 13, 'bi'], [60, 0, .32, 13, 'K'], [90, 45, .26, 12, 'ti'], [60, 0, .32, 13, 'K'], [90, -40, .28, 12, 'sb'], [60, 0, .32, 13, 'K'], [70, 0, .15, 14, '']], d: '大きい ジャンプ台が たくさん' }
];
/* ---------- コースを 作る(1回だけ) ---------- */
const CC = {}; SN.course = mp => {
  if (CC[mp]) return CC[mp]; const M = MAPS[mp], len = M.L.reduce((q, l) => q + l[0], 0), n = Math.ceil(len / DS) + 40, r = U.rng(100 + mp * 17), K0 = new Float64Array(n), SL = new Float64Array(n), W = new Float64Array(n), P = new Float64Array(n), MG = new Float64Array(n), IC = new Float64Array(n); let q = 0; const T = { n, len, kk: [], ob: [], bo: [], ib: [], seg: [] };
  M.L.forEach((l, j) => { const m = Math.round(l[0] / DS), s0 = q * DS; T.seg.push([s0, l[0], l[4]]); for (let i = 0; i < m && q < n; i++, q++) { const f = (i + .5) / m; K0[q] = l[1] * PI / 180 / l[0] * (1 - Math.cos(f * TAU)); SL[q] = l[2]; W[q] = l[3]; P[q] = l[4].includes('p') ? Math.sin(f * PI) ** .5 : 0; MG[q] = l[4].includes('m') ? Math.sin(f * PI) : 0; IC[q] = l[4].includes('g') ? 1 : 0; }
    const w = l[3], S = s0 + l[0]; for (const c of l[4]) { if (c === 'k') { const u = (r() - .5) * w * .9; T.kk.push({ s: s0 + l[0] * .55, u, w: 3.2, l: 7.5, h: 2.1 }); } else if (c === 'K') T.kk.push({ s: s0 + l[0] * .6, u: 0, w: w * .62, l: 11, h: 3.6 }); else if (c === 't' || c === 'r' || c === 's') { const m2 = Math.round(l[0] / (c === 't' ? 8.5 : 13)); for (let i = 0; i < m2; i++) { const s = s0 + 8 + (i + r() * .6) / m2 * (l[0] - 12); let u = (r() * 2 - 1) * w * .8; T.ob.push({ k: c, s, u, r: c === 't' ? .7 : c === 'r' ? 1.15 : .85, h: c === 'r' ? 1.5 : 3, i: T.ob.length }); } } else if (c === 'b') for (let i = 0; i < 3; i++) T.bo.push({ s: s0 + l[0] * (.2 + i * .3), u: (i - 1) * w * .45 * (r() < .5 ? 1 : -1) }); else if (c === 'i') for (let i = -1; i <= 1; i++) T.ib.push({ s: s0 + l[0] * .4, u: i * w * .5, i: T.ib.length }); } void S; });
  for (; q < n; q++) { SL[q] = .05; W[q] = 14; }
  /* なめらかに */ const sm = (A2, w) => { const o = A2.slice(); for (let i = 0; i < n; i++) { let a = 0, b = 0; for (let j = -w; j <= w; j++) { const k = cl(i + j, 0, n - 1), g = w + 1 - Math.abs(j); a += o[k] * g; b += g; } A2[i] = a / b; } }; sm(SL, 9); sm(W, 9); sm(K0, 4); const X = new Float64Array(n), Y = new Float64Array(n), Z = new Float64Array(n), HD = new Float64Array(n); let h = PI; for (let i = 0; i < n; i++) { HD[i] = h; if (i < n - 1) { X[i + 1] = X[i] + Math.sin(h) * DS; Z[i + 1] = Z[i] + Math.cos(h) * DS; Y[i + 1] = Y[i] - SL[i] * DS; h += K0[i] * DS; } }
  /* ジャンプ台・箱の まわりに 物を おかない */ T.ob = T.ob.filter(o => !T.kk.some(k => o.s > k.s - k.l - 9 && o.s < k.s + 26 && Math.abs(o.u - k.u) < k.w + 3) && !T.bo.concat(T.ib).some(b => Math.abs(o.s - b.s) < 6 && Math.abs(o.u - b.u) < 2.6) && o.s > 46 && o.s < len - 30); /* 1つの 場所で 道を ふさがない */ T.ob.sort((a, b) => a.s - b.s); T.ob = T.ob.filter((o, i) => !T.ob.slice(Math.max(0, i - 5), i).some(p => o.s - p.s < 3.2 && Math.abs(o.u - p.u) < 3.4));
  Object.assign(T, { X, Y, Z, H: HD, K: K0, W, P, MG, IC, SL }); return CC[mp] = T;
};
const at1 = (T, A2, s) => { const f = cl(s / DS, 0, T.n - 1.001), i = f | 0; return A2[i] + (A2[i + 1] - A2[i]) * (f - i); };
SN.at = at1;
/* 坂の 高さ */
SN.hgt = (T, s, u, nk) => { const w = at1(T, T.W, s), a = Math.abs(u), b = a / w, p = at1(T, T.P, s); let y = at1(T, T.Y, s); if (b > .78) y += Math.min(1, (b - .78) / .22) ** 2 * 2.6 * (1 - p); if (a > w) y += (a - w) * .3; if (p) y += Math.min(1.12, b) ** 2.4 * 6.2 * p; const m = at1(T, T.MG, s); if (m) y += Math.sin(s * .55) * Math.cos(u * .5) * .55 * m; if (!nk) for (const k of T.kk) if (s <= k.s && s > k.s - k.l && Math.abs(u - k.u) < k.w) y += k.h * ((s - k.s + k.l) / k.l) ** 1.6; return y; };
SN.pos = (T, s, u, y) => { const h = at1(T, T.H, s); return [at1(T, T.X, s) - Math.cos(h) * u, y === undefined ? SN.hgt(T, s, u) : y, at1(T, T.Z, s) + Math.sin(h) * u, h]; };
const TN = ['よこ回転', 'よこ回転', '前まわり', '後ろまわり'], AN = ['', '360', '720', '1080', '1440', '1800'];

class Snobo extends TW.Game {
  init() {
    const T = this.T = SN.course(this.mp), M = this.map; this.LN = T.len; this.snap = 16; this.xmax = .3; this.sb = []; const n = this.slots.length; this.slots.forEach((s, i) => { const u = (i - (n - 1) / 2) * 3; Object.assign(this.A[s], { s: s, sx: 15, u, vs: 0, vu: 0, vy: 0, gr: true, st: 0, tm: 0, tk: -1, tp: 0, tc: 0, tt: 0, bo: 0, nb: 1, cd: 0, fn: 0, air: 0, jc: 0, got: {}, lean: 0, iv: 0, av: 0, wp: 0 }); this.put(this.A[s]); this.A[s].y = SN.hgt(T, 15, u); }); Object.assign(this.W, { ft: [0, 0, 0, 0], nf: 0, t1: 0 }); this.avs = -60; void M; this.build();
  }
  put(a) { const p = SN.pos(this.T, a.sx, a.u, a.y); a.x = p[0]; a.z = p[2]; }
  /* なだれの 先 */ avp(t) { return this.map.av ? (t < 6 ? -80 + t * 6 : -44 + (t - 6) * 20.6) : -1e9; }

  step(a, inp, h, live) {
    const T = this.T, t = this.simT, x0 = a.x, y0 = a.y, z0 = a.z; a.cd -= h; a.iv -= h; a.bo = Math.max(0, a.bo - h); if (!live && !this.W.ov) { a.vx = a.vy = a.vz = 0; a.y = SN.hgt(T, a.sx, a.u); return; } if (a.fn) inp = { x: Math.sin(a.sx * .05 + a.s) * .3, y: -1 };
    const sl = at1(T, T.SL, a.sx), k = at1(T, T.K, a.sx), w = at1(T, T.W, a.sx), ic = at1(T, T.IC, a.sx) || 0; let ix = cl(inp.x, -1, 1), iy = cl(inp.y, -1, 1); if (!live) ix = iy = 0;
    if (a.st === 1) { a.tm -= h; ix = 0; iy = 0; a.vs = U.damp(a.vs, 9, 1.8, h); if (a.tm <= 0) { a.st = 0; a.iv = 1.1; a.vs = Math.max(a.vs, 12); } }
    const y1 = SN.hgt(T, a.sx, a.u); if (a.gr) {
      let tv = 15.5 + sl * 27 + (a.bo > 0 ? 10 : 0) + iy * (iy > 0 ? 1.6 : 9) - Math.abs(ix) * 1.6; if (a.fn) tv = 0; if (a.st) tv = 8; const lead = this.rb1(a); tv += lead; a.vs = U.damp(a.vs, tv, a.vs < tv ? (a.bo > 0 ? 2.4 : .95) : a.fn ? 1.6 : iy < 0 ? 1.2 : .5, h);
      const gp = (this.map.gr || 1) * (ic ? .4 : 1); a.vu = U.damp(a.vu, ix * (7.5 + a.vs * .24), 6.5 * gp + .6, h); a.vu += k * a.vs * a.vs * .42 * h; /* 土手: 下へ もどされる */ const e = .3, du = (SN.hgt(T, a.sx, a.u + e) - SN.hgt(T, a.sx, a.u - e)) / (2 * e); a.vu -= du * 15 * h * (1 + at1(T, T.P, a.sx)); a.jc = inp.a ? Math.min(.5, a.jc + h) : a.jc;
      if (inp.ap && !a.st && !a.fn) { a.vy = a.gv + 8.6; a.gr = false; a.air = 0; a.tc = 0; a.tk = -1; this.emit(a.s, 'jp'); }
      else if (inp.bp && !a.st && !a.fn && a.nb > 0 && a.cd <= 0) { a.nb--; a.cd = .5; let g = -1, bd = 46; for (const f of this.foes(a.s)) { const o = this.A[f], d = o.sx - a.sx; if (!o.fn && d > 1 && d < bd) { bd = d; g = f; } } this.emit(a.s, 'sb', U.q(a.sx), U.q(a.u), U.q(a.vs), g, U.q3(t)); }
    } else { a.vy -= G * h; a.air += h; a.vu = U.damp(a.vu, ix * 7.5, 1.6, h); if (iy < 0) a.vs = U.damp(a.vs, a.vs * .8, .4, h);
      if (inp.bp && !a.st && !a.fn && a.tk < 0) { a.tk = Math.abs(iy) > .5 && Math.abs(iy) > Math.abs(ix) ? (iy > 0 ? 2 : 3) : ix < -.2 ? 1 : 0; a.tp = 0; a.tt = a.tk; this.emit(a.s, 'tr', a.tk); } if (a.tk >= 0) { a.tp += h / TR; if (a.tp >= 1) { a.tc++; a.tk = -1; a.tp = 0; if (this.isMe(a.s)) A.at('flip', .7); } } }
    a.sx = Math.max(2, a.sx + a.vs / Math.max(.4, 1 + k * a.u) * h); a.u += a.vu * h; const lim = w * .985; if (Math.abs(a.u) > lim) { a.u = Math.sign(a.u) * lim; if (a.vu * a.u > 0) a.vu *= -.25; }
    const gy = SN.hgt(T, a.sx, a.u), gv = (gy - y1) / h; if (a.gr) { /* 地面が 急に さがったら 飛びだす */ if (gv < a.gv - G * h * 2.6 && gv < -2 || gy < a.y + a.gv * h - .3) { a.gr = false; a.vy = Math.min(13, a.gv); a.air = 0; a.tc = 0; a.tk = -1; a.y += a.vy * h; if (a.vy > 2 && this.isMe(a.s)) A.at('whoosh', .6); } else { a.gv = U.damp(a.gv || 0, gv, 30, h); a.y = gy; a.vy = a.gv; } }
    if (!a.gr) { a.y += a.vy * h; if (a.y <= gy) { const hard = a.vy - gv; a.y = gy; a.gr = true; a.gv = gv; if (a.tk >= 0 && a.tp < .72) { this.fall(a, -1); } else { if (a.tk >= 0) a.tc++; if (a.tc > 0 && !a.st) { a.bo = Math.max(a.bo, Math.min(2.4, .55 + a.tc * .5)); this.emit(a.s, 'ld', a.tc, a.tt); } else if (hard < -9 && this.isMe(a.s)) { A.at('bonk', .4); } } a.tk = -1; a.tc = 0; a.air = 0; } }
    /* 加速の 床・雪玉の 箱・じゃまな物 */ for (const b of T.bo) if (a.gr && Math.abs(b.s - a.sx) < 2.6 && Math.abs(b.u - a.u) < 1.9 && t - (a.got['b' + b.s] || -9) > 3) { a.got['b' + b.s] = t; a.bo = Math.max(a.bo, 1.15); this.emit(a.s, 'bs'); } for (const b of T.ib) if (!a.got['i' + b.i] && Math.abs(b.s - a.sx) < 1.7 && Math.abs(b.u - a.u) < 1.7 && a.y - gy < 2.2) { a.got['i' + b.i] = 1; a.nb = Math.min(3, a.nb + 1); if (this.isMe(a.s)) { A.play('coin'); FX.pop(a.x, a.y + 2, a.z, '雪玉 ＋1', '#bfe8ff', 1); } }
    if (!a.st && a.iv <= 0 && !a.fn && live) for (const o of T.ob) { if (o.s < a.sx - 3 || o.s > a.sx + 3) continue; if (Math.hypot(o.s - a.sx, o.u - a.u) < o.r + .42 && a.y - SN.hgt(T, o.s, o.u) < o.h) { a.vu = Math.sign(a.u - o.u || 1) * 6; this.fall(a, -1); break; } }
    /* 人どうし */ for (const b of this.A) { if (!b || b === a || b.fn) continue; const ds = a.sx - b.sx, du = a.u - b.u, d = Math.hypot(ds, du); if (d < 1.15 && d > .001 && Math.abs(a.y - b.y) < 1.4) { a.u += du / d * (1.15 - d) * .5; a.vu += du / d * 2.2; } }
    if (this.map.av && live && !a.fn && !a.st && a.iv <= 0 && a.sx < this.avp(t)) { this.fall(a, -2); a.sx = Math.max(a.sx, this.avp(t) + 1); a.vs = 24; a.iv = 0; a.tm = 1.5; }
    if (!a.fn && a.sx >= this.LN && live) { a.fn = 1; this.emit(a.s, 'fn', U.q(t)); }
    this.put(a); a.vx = (a.x - x0) / h; a.vz = (a.z - z0) / h; a.vyy = (a.y - y0) / h; a.lean = U.damp(a.lean, a.vu * .06, 8, h);
    /* はなされすぎない・はなれすぎない */
  }
  rb1(a) { if (this.W.o[a.s] === 'h' && !this.demo) { const m = Math.max(...this.slots.map(s => this.A[s].sx)); return cl((m - a.sx) * .035, 0, 3.4); } const L2 = this.slots.filter(s => this.W.o[s] === 'h'), h = L2.length ? Math.max(...L2.map(s => this.A[s].sx)) : this.slots.reduce((q, s) => q + this.A[s].sx, 0) / this.slots.length; return cl((h - a.sx) * .05, -3.2, 4.4) + [-2.6, -1, .5][this.lv]; }
  fall(a, by) { if (a.st || a.fn) return; a.st = 1; a.tm = by >= 0 ? .95 : 1.15; a.vs *= .6; a.bo = 0; a.tk = -1; a.tc = 0; this.emit(a.s, 'dn', by); }

  /* ---------- 出来事 ---------- */
  near(s) { const f = this.foc(); return s === f.s; } vol(a) { return cl(1 - Math.abs(a.sx - this.foc().sx) / 50, 0, 1); }
  on_jp(s) { A.at('jump', this.near(s) ? .8 : this.vol(this.A[s]) * .3); }
  on_tr(s, [k]) { const a = this.A[s]; if (!a.mine) { a.tk = k; a.tp = 0; a.tt = k; } if (this.near(s)) A.at('whoosh', .7); }
  on_ld(s, [n, k]) { const a = this.A[s]; if (!a.mine) { a.tk = -1; } FX.burst(a.x, a.y + .2, a.z, 14, { col: '#ffffff', sp: 5, s: .3, life: .5 }); if (this.near(s)) { const nm = k > 1 ? (n > 1 ? n + '回 ' : '') + TN[k] : AN[Math.min(5, n)]; H.banner(nm + '！', n > 1 ? 'good' : 'good sub', 1000); A.play(n > 1 ? 'big' : 'coin'); A.play('dash'); H.vib(30); } }
  on_bs(s) { const a = this.A[s]; A.at('dash', this.near(s) ? .9 : this.vol(a) * .3); FX.ring(a.x, a.y, a.z, 2.2, '#6fd8ff', .3); }
  on_dn(s, [by]) { const a = this.A[s]; if (!a.mine) { a.st = 1; } FX.smoke(a.x, a.y + .3, a.z, 9, '#ffffff', 1); A.at('bonk', this.near(s) ? .9 : this.vol(a) * .4); if (this.near(s)) { R.shake(.3); H.vib(90); if (this.isMe(s)) H.banner(by >= 0 ? this.nm(by) + 'の 雪玉！' : by === -2 ? 'なだれに のまれた！' : 'ころんだ！', 'bad sub', 900); } if (by >= 0 && this.isMe(by)) { H.banner('雪玉が 当たった！', 'good sub', 1000); A.play('hit'); } }
  on_sb(s, [sx, u, v, g, t0]) { const b = { s, sx: sx + 1.4, u, v: v + 24, g, t: 0, y: 0 }; const lag = cl(this.simT - t0, 0, .4); b.sx += b.v * lag; b.t = lag; this.sb.push(b); A.at('pitch', this.near(s) ? 1 : this.vol(this.A[s]) * .4); }
  on_fn(s, [t]) { const a = this.A[s]; a.fn = 1; if (this.host && !this.W.ft[s] && !this.W.ov) { const f = this.W.ft.slice(); f[s] = t; this.W.ft = f; this.W.nf++; if (!this.W.t1) this.W.t1 = t; this.hemit('rk', s, this.W.nf, t); } }
  hon_rk([s, n, t]) { const a = this.A[s]; FX.confetti(a.x, a.y + 1, a.z, 40, 3, 8); if (this.near(s)) { H.banner(n + '位で ゴール！', n === 1 ? 'good' : 'good sub', 2200); A.play(n === 1 ? 'fan' : 'big'); H.vib([40, 40, 90]); } H.log(this.nm(s) + ' ' + n + '位 ' + t.toFixed(1) + '秒', this.col(s)); }
  hostStep() { const W = this.W, t = this.simT; if (this.slots.every(s => W.ft[s]) || (W.t1 && t > W.t1 + 22) || (W.nf && this.slots.filter(s => W.o[s] === 'h').every(s => W.ft[s]) && this.slots.some(s => W.o[s] === 'h') && t > W.t1 + 9 && t > Math.max(...W.ft) + 3)) { if (!this.eT) this.eT = t + 1.4; if (t > this.eT) this.end1(); } }
  timeUp() { this.end1(); }
  end1() { const v = [0, 0, 0, 0], W = this.W; for (const s of this.slots) v[s] = W.ft[s] ? BASE - Math.round(W.ft[s] * 10) : Math.floor(cl(this.A[s].sx / this.LN, 0, .99) * 100); let T; if (this.team) { /* 順位の 点を たす */ const o = this.slots.slice().sort((p, q) => v[q] - v[p]); T = [0, 0]; o.forEach((s, i) => { T[this.cfg.tm[s]] += [4, 3, 2, 1][i]; }); } this.finish(v, '', T); }
  local(h, live) {
    for (let i = this.sb.length - 1; i >= 0; i--) { const b = this.sb[i]; b.t += h; const e = b.g >= 0 ? this.A[b.g] : null; b.v = Math.max(20, b.v - 7 * h); b.sx += b.v * h; if (e) b.u += cl(e.u - b.u, -8 * h, 8 * h); let on = b.t < 2.6 && b.sx < this.LN + 30; if (live) for (const s of this.slots) { const a = this.A[s]; if (this.same(s, b.s) || a.st || a.fn || Math.abs(a.sx - b.sx) > 1.7 || Math.abs(a.u - b.u) > 1.25 || a.y - SN.hgt(this.T, b.sx, b.u) > 2.4) continue; on = false; if (a.mine && a.iv <= 0) this.fall(a, b.s); break; } if (!on) { const p = SN.pos(this.T, b.sx, b.u); FX.burst(p[0], p[1] + .7, p[2], 10, { col: '#ffffff', sp: 4, s: .3, life: .4 }); this.sb.splice(i, 1); } }
    for (const a of this.A) if (a && !a.mine) { if (a.tk >= 0) { a.tp += h / TR; if (a.tp >= 1) { a.tk = -1; a.tp = 0; } } a.lean = U.damp(a.lean, a.vu * .06, 8, h); }
    if (this.map.av && live) { const d = this.foc().sx - this.avp(this.simT); if (d < 26 && !this.foc().fn && Math.random() < h * 3) { R.shake(.06 + (1 - cl(d / 26, 0, 1)) * .14); A.at('boom', .12 + (1 - cl(d / 26, 0, 1)) * .25); } }
  }

  /* ---------- 通信 ---------- */
  packX(a) { return [U.q(a.sx), U.q(a.u), U.q(a.vs), U.q(a.vu), (a.gr ? 1 : 0) | (a.st ? 2 : 0) | (a.bo > 0 ? 4 : 0) | (a.fn ? 8 : 0), a.nb]; }
  unpackX(a, r, i) { a.sx = r[i]; a.u = r[i + 1]; a.vs = r[i + 2]; a.vu = r[i + 3]; const f = r[i + 4]; a.gr = !!(f & 1); a.st = f & 2 ? 1 : 0; a.bo = f & 4 ? .3 : 0; if (f & 8) a.fn = 1; a.nb = r[i + 5]; if (a.gr && a.tk >= 0 && a.tp > .5) a.tk = -1; }
  adopt(a) { a.gv = 0; a.tm = a.st ? .6 : 0; a.tk = -1; a.tc = 0; a.fn = this.W.ft[a.s] ? 1 : a.fn; a.iv = .5; if (!a.got) a.got = {}; }

  /* ---------- CPU ---------- */
  bot(a, b, h) {
    const T = this.T, t = this.simT, lv = this.lv, o = { x: 0, y: 0 }; if (a.fn) return o; b.t = (b.t || 0) - h; const w = at1(T, T.W, a.sx);
    if (b.t <= 0) { b.t = [.34, .2, .11][lv]; /* 先の 道を 見て 行きたい よこの 場所を きめる */ let bv = -1e9, bu = a.u; const L2 = 9 + a.vs * [.7, .95, 1.15][lv]; for (let i = -6; i <= 6; i++) { const u = i / 6 * w * .74; let v = -Math.abs(u - a.u) * .5 - Math.abs(u) * .12; for (const q of T.ob) { const d = q.s - a.sx; if (d < 0 || d > L2) continue; const f = Math.min(1, d / Math.max(4, a.vs * .45)), x = U.lerp(a.u, u, f), g = Math.abs(q.u - x); if (g < q.r + 1.15) v -= (q.r + 1.3 - g) * 9 * (1.4 - d / L2); } for (const q of T.bo) { const d = q.s - a.sx; if (d > 2 && d < 34) v += Math.max(0, 2.4 - Math.abs(q.u - u)) * 1.3; } for (const q of T.kk) { const d = q.s - a.sx; if (d > 2 && d < 34) v += Math.max(0, q.w - Math.abs(q.u - u)) * (lv ? 1.2 : .5); } if (a.nb < 3) for (const q of T.ib) { const d = q.s - a.sx; if (d > 1 && d < 28 && !a.got['i' + q.i]) v += Math.max(0, 2 - Math.abs(q.u - u)) * 1.6; } if (v > bv) { bv = v; bu = u; } } b.u = bu + U.rr(-1, 1) * [1.7, .8, .3][lv]; b.y = Math.random() < .8 ? 1 : 0; }
    const k = at1(T, T.K, a.sx + 5); o.x = cl((b.u - a.u) * .42 - a.vu * .06 - k * a.vs * 2.2, -1, 1); o.y = b.y;
    if (!a.gr) { /* 着地までの 時間を 見て わざ */ if (a.tk < 0) { const g = a.y - SN.hgt(T, a.sx + a.vs * .4, a.u), sl = at1(T, T.SL, a.sx) * a.vs, vy = a.vy + sl, T2 = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * G * Math.max(0, g)))) / G; if (T2 > TR * [1.7, 1.35, 1.12][lv] && Math.random() < [.03, .1, .3][lv]) { o.bp = true; o.y = Math.random() < .35 ? (Math.random() < .5 ? 1 : -1) : 0; o.x = o.y ? 0 : Math.random() < .5 ? 1 : -1; } } }
    else { for (const q of T.kk) if (q.s - a.sx > 0 && q.s - a.sx < 1.2 && Math.abs(q.u - a.u) < q.w && lv > 0 && Math.random() < .5) o.ap = true; if (a.nb > 0 && a.cd <= 0 && Math.random() < [.004, .008, .016][lv]) { for (const f of this.foes(a.s)) { const e = this.A[f], d = e.sx - a.sx; if (d > 3 && d < 24 && Math.abs(e.u - a.u) < 6 && !e.fn && !e.st) { o.bp = true; break; } } } for (const q of T.ob) if (lv > 0 && q.k === 'r' && q.s - a.sx > .5 && q.s - a.sx < a.vs * .16 && Math.abs(q.u - a.u) < q.r + .5) o.ap = true; }
    return o;
  }
  foc() { const m = this.A[this.me]; return m && this.slots.includes(this.me) ? m : this.A[this.slots[0]]; }
  rank() { const W = this.W; return this.slots.slice().sort((p, q) => (W.ft[p] && W.ft[q] ? W.ft[p] - W.ft[q] : W.ft[p] ? -1 : W.ft[q] ? 1 : this.A[q].sx - this.A[p].sx)); }
  scText(s) { return this.t < 0 ? '－' : this.rank().indexOf(s) + 1 + '位'; }
  scSub(s) { const W = this.W, a = this.A[s]; return this.t < 0 ? '' : W.ft[s] ? W.ft[s].toFixed(1) + '秒' : 'のこり' + Math.max(0, Math.round((this.LN - a.sx) / 10) * 10) + 'm'; }
  teamSc() { const T = [0, 0]; this.rank().forEach((s, i) => { T[this.cfg.tm[s]] += [4, 3, 2, 1][i]; }); return T; }
}
TW.SnoboG = Snobo; SN.K = { DS, TR, G, BASE };
TW.def({ id: 'snobo', n: '雪山スノーボード', sub: 'わざを きめて 坂を かけおりろ', cols: ['#6fc8ff', '#ffffff'], orient: 'land', dur: 150, bgm: 'snobo', mapd: MAPS, mapL: 'コース', cls: Snobo, score: v => v >= 1000 ? ((BASE - v) / 10).toFixed(1) + '秒' : v + '%まで', tscore: v => v + '点',
  rule: t => ['スティックの <b>左右で まがる</b>。上で 速く、下で ブレーキ', 'ジャンプ台で 飛んで、<b>空中で わざ</b>。回りきって 着地すると <b>加速</b>', t ? '1位4点・2位3点・3位2点・4位1点。2人の 合計で 勝負' : '先に ゴールした 順'],
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', 'まがる・スピード'], [m ? 'A' : 'スペース', 'ジャンプ', 'A'], [m ? 'B' : 'K', '空中で わざ／地面で 雪玉', 'B']], pad: () => ['stick', 'ジャンプ', 'わざ・雪玉'] });
})();
