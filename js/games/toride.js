/* toride.js — とりで防衛。おばけの行列が とりでに着くまえに、やぐらを 建てて たおす
 *
 *  ・4人とも 自分の盤(11×6マス)を もち、同じ行列が来る。自分の盤は 自分の端末で 動かし、ほかの人には 短い文字(やぐら・おばけの場所)で くばる
 *  ・コインで やぐらを 建てる・つよくする。相手に おばけを 送ることも できる('sd')。送るほど もらえるコインが ふえる
 *  ・a.h=♥ a.c=コイン a.inc=みのり(5秒ごと) a.G[マス]={k,lv,cd,an} a.E=[おばけ {k,r道,d進んだ長さ,hp,mh,sl}] a.Q=これから出るおばけ a.dn=おちた時刻
 *  ・♥が 0に なると おちる('dn')。さいごの 1人(1組)に なるか、時間で おわり
 */
(function () {
'use strict';
const TW = window.TW, { U, FX, HUD: H, Audio: A, Kit: K, R } = TW, cl = U.clamp, PI = Math.PI, TD = TW.Toride = {}, CX = 11, CZ = 6, HP0 = 20, DUR = 215, WT = 12.5, W0 = 7;
/* やぐら。c=ねだん[建てる,2,3] dm=強さ r=とどく広さ cd=うつ間かく sp=たまの速さ ar=ばくはつの広さ ch=つながる数 sl=おそくする割合 fly=空の敵に 当たるか */
const TT = TD.TT = [
  { n: '豆でっぽう', g: '豆', col: '#5fbf4a', c: [40, 45, 90], dm: [6, 11, 21], r: [2.25, 2.45, 2.7], cd: .48, sp: 13, fly: 1, t: '安くて はやい' },
  { n: '花火づつ', g: '火', col: '#ff6a4a', c: [80, 75, 140], dm: [17, 31, 56], r: [2.7, 2.9, 3.2], cd: 1.7, sp: 7, ar: [1.05, 1.15, 1.35], fly: 0, t: 'まとめて ドカン。空には 当たらない' },
  { n: '氷の せんす', g: '氷', col: '#4fb4f0', c: [60, 50, 90], dm: [3, 6, 11], r: [1.95, 2.25, 2.55], cd: 1.15, sl: [.42, .52, .62], fly: 1, t: 'まわりを おそくする' },
  { n: '弓やぐら', g: '弓', col: '#c98a3a', c: [70, 70, 125], dm: [24, 44, 82], r: [4.1, 4.5, 5], cd: 1.35, sp: 19, fly: 2, t: '遠くまで とどく。空に つよい' },
  { n: 'かみなり太鼓', g: '雷', col: '#a56af0', c: [100, 95, 165], dm: [17, 30, 54], r: [2.4, 2.6, 2.9], cd: 1.15, ch: [3, 4, 6], fly: 1, t: 'つぎつぎ つたわる' }
];
/* おばけ。m=絵の番号(おばけ大発生と 同じ) hp v=速さ dm=へる♥ c=もらえるコイン r=大きさ fly=空をとぶ */
const ET = TD.ET = [{ n: 'こおばけ', m: 1, hp: 26, v: .95, dm: 1, c: 5, s: .5 }, { n: 'ひとだま', m: 0, hp: 15, v: 1.75, dm: 1, c: 4, s: .52 }, { n: 'ちょうちん', m: 3, hp: 34, v: 1.05, dm: 1, c: 8, s: .52, fly: 1 }, { n: 'からかさ', m: 2, hp: 52, v: 1.2, dm: 2, c: 9, s: .5 }, { n: 'ぬりかべ', m: 4, hp: 150, v: .6, dm: 3, c: 20, s: .5 }, { n: 'がしゃどくろ', m: 5, hp: 620, v: .46, dm: 8, c: 70, s: .42 }, { n: 'やみおばけ', m: 6, hp: 62, v: 1.1, dm: 2, c: 11, s: .54, heal: 1 }];
/* 送る [おばけ, 数, ねだん, みのり, いつから] */
const SD = TD.SD = [{ k: 1, n: 5, c: 35, i: 1, w: 0, e: TW.Art.icon('flame') }, { k: 2, n: 4, c: 60, i: 2, w: 2, e: TW.Art.icon('lamp0') }, { k: 4, n: 2, c: 95, i: 3, w: 3, e: TW.Art.icon('wall') }, { k: 5, n: 1, c: 230, i: 6, w: 6, e: TW.Art.icon('skull') }];
/* マップ。P=道(マスの点。いくつも書くと 入口が ふえる) B=置けないマス S=力の石のマス(とどく広さ 1.3ばい) */
const MAPS = TD.MAPS = [
  { n: 'むらの まがり道', th: 'meadow', P: [[[-1, 1], [2, 1], [2, 4], [5, 4], [5, 1], [8, 1], [8, 4], [10, 4]]], B: [[0, 3], [10, 0], [4, 5]], S: [[3, 2], [6, 3]] },
  { n: 'さくらの うずまき', th: 'sakura', P: [[[-1, 0], [10, 0], [10, 5], [0, 5], [0, 2], [8, 2], [8, 3], [5, 3]]], B: [[2, 3], [9, 4]], S: [[4, 1], [7, 4]] },
  { n: 'ふたつの入口', th: 'desert', P: [[[-1, 0], [3, 0], [3, 2], [10, 2]], [[-1, 5], [6, 5], [6, 2], [10, 2]]], B: [[1, 2], [8, 5], [9, 0]], S: [[4, 3], [7, 1]] },
  { n: 'こおった 山道', th: 'snow', P: [[[-1, 3], [1, 3], [1, 0], [4, 0], [4, 5], [7, 5], [7, 1], [10, 1], [10, 3]]], B: [[0, 5], [6, 0], [9, 5]], S: [[5, 2], [8, 3]] },
  { n: 'お菓子の ジグザグ', th: 'candy', P: [[[-1, 5], [1, 5], [1, 0], [3, 0], [3, 5], [5, 5], [5, 0], [7, 0], [7, 5], [9, 5], [9, 2]]], B: [[0, 0], [10, 0]], S: [[2, 2], [6, 3]] },
  { n: 'まつりの 十字路', th: 'matsuri', P: [[[-1, 2], [8, 2], [8, 5], [4, 5], [4, 0], [10, 0], [10, 3]]], B: [[1, 5], [6, 4], [1, 0]], S: [[5, 3], [3, 1]] },
  { n: '火の山の 細い道', th: 'lava', P: [[[-1, 4], [3, 4], [3, 1], [6, 1], [6, 4], [9, 4], [9, 1]]], B: [[0, 2], [1, 1], [5, 5], [7, 0], [8, 2], [10, 5], [1, 5], [4, 0]], S: [[4, 2], [7, 3]] },
  { n: '星の ワープ道', th: 'space', P: [[[-1, 1], [4, 1], null, [0, 4], [6, 4], [6, 1], [9, 1], [9, 4]]], B: [[2, 2], [10, 0], [8, 5]], S: [[5, 2], [7, 3]] }
];
const ci = (x, z) => x + z * CX, wx = x => x - (CX - 1) / 2, wz = z => z - (CZ - 1) / 2;
/* 道を 長さで 引けるように */
const route = P => { const S = []; let L = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (!a || !b) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); S.push({ s: L, l, x: wx(a[0]), z: wz(a[1]), dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l }); L += l; } return { S, L }; };
const at = (rt, d) => { let q = rt.S[0]; for (const s of rt.S) if (d >= s.s) q = s; else break; const u = cl(d - q.s, -1, q.l); return [q.x + q.dx * u, q.z + q.dz * u, q.dx, q.dz]; };
const AB = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+-*/=!?.,:;()[]{}<>@#$%&~^_|', NB = AB.length, e2 = v => { const n = cl(Math.round(v * (NB * NB - 1)), 0, NB * NB - 1); return AB[Math.floor(n / NB)] + AB[n % NB]; }, d2 = (s, i) => (AB.indexOf(s[i]) * NB + AB.indexOf(s[i + 1])) / (NB * NB - 1);

class Toride extends TW.Game {
  init() {
    const M = this.map, W = this.W, o = this.cfg.opt || {}; this.env = K.env(M.th); this.env.sh = [0, 0, 0, 8.5]; this.dur = o.q ? 150 : DUR; this.hk = o.q ? 1.45 : 1; this.noTimer = false; this.bnd = null; this.keepT = true;
    this.rt = M.P.map(route); this.L = Math.max(...this.rt.map(r => r.L)); this.vs0 = Math.pow(this.L / 23, .55); this.pc = new Set(); for (const P of M.P) for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (!a || !b) continue; const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); for (let k = 0; k <= n; k++) { const x = Math.round(U.lerp(a[0], b[0], k / n)), z = Math.round(U.lerp(a[1], b[1], k / n)); if (x >= 0 && x < CX) this.pc.add(ci(x, z)); } } this.bl = new Set((M.B || []).map(p => ci(p[0], p[1]))); this.ps = new Set((M.S || []).map(p => ci(p[0], p[1]))); const e = M.P[0][M.P[0].length - 1]; this.ft = [wx(e[0]), wz(e[1])]; this.fl = this.rt.map(r => { const a = at(r, 0); return Math.hypot(this.ft[0] - a[0], this.ft[1] - a[1]); });
    Object.assign(W, { dt: [0, 0, 0, 0] }); this.eid = 0; this.slots.forEach(s => Object.assign(this.A[s], { h: HP0, c: 170, inc: 12, it: 5, G: {}, E: [], Q: [], P: [], wk: 0, dn: 0, sd: [0, 0, 0, 0], tg: -1, hf: 0, lk: 0, up: 0 })); W.sc = [0, 1, 2, 3].map(s => this.cfg.pl[s] ? HP0 : 0); this.cov = this.cover(); this.sel = 0; this.pop = -1; this.vw = this.slots.includes(this.me) ? this.me : this.slots[0]; this.build();
  }
  /* マスごとに、道の どれだけを 見わたせるか(CPU用) */
  cover() { const C = {}; for (let x = 0; x < CX; x++) for (let z = 0; z < CZ; z++) { const i = ci(x, z); if (!this.can0(i)) continue; const q = [0, 0]; for (const r of this.rt) for (let d = 0; d < r.L; d += .25) { const p = at(r, d), l = Math.hypot(p[0] - wx(x), p[1] - wz(z)); if (l < 2.3) q[0] += .25; if (l < 4.1) q[1] += .25; } C[i] = q; } return C; }
  can0(i) { return i >= 0 && i < CX * CZ && !this.pc.has(i) && !this.bl.has(i); }
  /* ---------- 行列の 中身(みんな同じ) ---------- */
  wave(k) {
    const r = U.rng(this.cfg.seed + k * 977 + 13), L = []; let t = 0; const add = (e, n, g) => { for (let i = 0; i < n; i++) { L.push([t, e]); t += g; } }; if (k % 5 === 4) { add(5, k > 8 ? 2 : 1, 2.4); add(k > 7 ? 6 : 0, 4 + Math.floor(k / 2), .55); } else { const T = [['0'], ['0', '1'], ['0', '2'], ['1', '3'], [], ['3', '4'], ['2', '6'], ['4', '1'], ['6', '3']][k] || r.shuffle(['1', '2', '3', '4', '6']).slice(0, 2); for (const q of T) { const e = +q; add(e, Math.round([6 + k * .8, 6 + k * .7, 4 + k * .45, 4 + k * .5, 1 + k * .32, 1, 3 + k * .5][e]), [.72, .42, .8, .75, 1.7, 1, .75][e] / (1 + k * .02)); } } return L;
  }
  hs(k) { return (1 + .17 * k + .046 * k * k) * (k > 11 ? Math.pow(1.13, k - 11) : 1) * this.hk; }
  tw(k) { return W0 + k * WT; }
  wn() { return Math.max(0, Math.floor((this.simT - W0) / WT)); }

  /* ================= 1人ぶんの盤 ================= */
  step(a, inp, h, live) {
    const T = this.simT; a.x = a.y = a.z = a.vx = a.vz = 0; for (let i = 0; i < 4; i++) a.sd[i] = Math.max(0, a.sd[i] - h); if (!live || a.dn) return; a.it -= h; if (a.it <= 0) { a.it += 5; a.c += a.inc; if (this.isMe(a.s)) this.cg = [a.inc, T]; }
    while (T >= this.tw(a.wk)) { const k = a.wk++, t0 = this.tw(k), s = this.hs(k); this.wave(k).forEach(([t, e], i) => a.Q.push({ t: t0 + t, k: e, s, r: i % this.rt.length })); if (k) a.c += 14 + k * 2; if (this.isMe(a.s)) { A.play(k % 5 === 4 ? 'oni' : 'jin'); if (k % 5 === 4) H.banner('がしゃどくろが 来た！', 'bad', 1500); } }
    for (let i = 0; i < a.Q.length; i++) if (T >= a.Q[i].t) { const q = a.Q[i]; a.Q.splice(i--, 1); const m = ET[q.k].hp * q.s; a.E.push({ id: this.eid++, k: q.k, r: q.r, d: 0, hp: m, mh: m, sl: 0, sp: 0, fz: 0, f: q.f, w: 0, hf: 0 }); }
    if (inp.act) this.act2(a, inp.act); this.sim(a, h, false);
  }
  epos(e) { const E = ET[e.k]; if (E.fly) { const p = at(this.rt[e.r] || this.rt[0], 0), u = cl(e.d / this.fl[e.r || 0], 0, 1), dx = this.ft[0] - p[0], dz = this.ft[1] - p[1], l = Math.hypot(dx, dz) || 1; return [p[0] + dx * u, p[1] + dz * u, dx / l, dz / l]; } return at(this.rt[e.r] || this.rt[0], e.d); }
  /* vis=ほかの人の盤を 見ているとき(絵だけ。体力は へらさない) */
  sim(a, h, vis) {
    const me = a.s === this.vw, see = me && !vis || vis; a.hf = Math.max(0, a.hf - h);
    for (let i = a.E.length - 1; i >= 0; i--) { const e = a.E[i], E = ET[e.k]; e.hf = Math.max(0, (e.hf || 0) - h); if (e.sp > 0) e.sp -= h; else e.sl = 0; if (E.heal && e.hp < e.mh && !vis) e.hp = Math.min(e.mh, e.hp + e.mh * .035 * h); e.d += E.v * (E.fly ? 1 : this.vs0) * (1 - (e.sl || 0)) * h; const p = this.epos(e); e.x = p[0]; e.z = p[1]; e.dx = p[2]; e.dz = p[3]; if (vis) continue; if (e.d >= (E.fly ? this.fl[e.r] : this.rt[e.r].L)) { a.E.splice(i, 1); a.h = Math.max(0, a.h - E.dm); a.hf = .4; a.lk++; if (this.isMe(a.s)) { A.play('bad'); H.vib(60); R.shake(.12); } if (me) FX.pop(this.ft[0], 1.9, this.ft[1], '♥−' + E.dm, '#ff6a7a', 1); if (a.h <= 0 && !a.dn) { a.dn = U.q(this.simT); this.emit(a.s, 'dn', a.dn); return; } } }
    for (const i in a.G) { const g = a.G[i], T1 = TT[g.k], v = g.lv, x = wx(i % CX), z = wz(Math.floor(i / CX)), rg = T1.r[v] * (this.ps.has(+i) ? 1.3 : 1); g.cd -= h; g.rc = Math.max(0, (g.rc || 0) - h * 5); let b = null, bv = -1; for (const e of a.E) { if (e.x === undefined || (ET[e.k].fly && !T1.fly)) continue; const d = Math.hypot(e.x - x, e.z - z); if (d > rg || e.d < -.4) continue; const q = e.d + (T1.fly === 2 && ET[e.k].fly ? 30 : 0) + (g.k === 2 && !e.sl ? 6 : 0); if (q > bv) { bv = q; b = e; } } if (b) g.an = U.angDamp(g.an || 0, Math.atan2(b.x - x, b.z - z), 14, h); if (!b || g.cd > 0) continue; g.cd = T1.cd; g.rc = 1; this.shoot(a, g, i, x, z, b, rg, vis, me); }
    for (let i = a.P.length - 1; i >= 0; i--) { const p = a.P[i]; p.t += h; const u = p.t / p.T, e = p.e; if (e && e.hp > 0 && e.x !== undefined && p.k !== 1) { p.x1 = e.x; p.z1 = e.z; } if (u < 1) continue; a.P.splice(i, 1); if (p.k === 1) { if (me) { FX.explode(p.x1, .3, p.z1, .5 + p.ar * .25); FX.ring(p.x1, .05, p.z1, p.ar, '#ffb02e', .3); A.at('boom', this.isMe(a.s) ? .3 : .15); } for (const q of a.E.slice()) if (q.x !== undefined && !ET[q.k].fly && Math.hypot(q.x - p.x1, q.z - p.z1) < p.ar) this.dmg(a, q, p.dm, vis, me); } else { if (e && e.hp > 0) this.dmg(a, e, p.dm * (p.k === 3 && ET[e.k].fly ? 1.5 : 1), vis, me); if (me) FX.hit(p.x1, .5 + (e && ET[e.k].fly ? .9 : 0), p.z1, p.k === 3 ? '#ffe9a8' : '#c8ff9a'); } } void see;
  }
  shoot(a, g, i, x, z, b, rg, vis, me) {
    const T1 = TT[g.k], v = g.lv, dm = T1.dm[v], d = Math.hypot(b.x - x, b.z - z); if (g.k === 2) { for (const e of a.E) if (e.x !== undefined && Math.hypot(e.x - x, e.z - z) < rg) { e.sl = Math.max(e.sl || 0, ET[e.k].m === 5 ? T1.sl[v] * .5 : T1.sl[v]); e.sp = 1.5; this.dmg(a, e, dm, vis, false); } if (me) { FX.ring(x, .12, z, rg, '#9fe0ff', .45); if (this.isMe(a.s)) A.at('whoosh', .12); } return; }
    if (g.k === 4) { const L = [b]; let c = b; for (let n = 1; n < T1.ch[v]; n++) { let q = null, bd = 1.9; for (const e of a.E) { if (L.includes(e) || e.x === undefined) continue; const l = Math.hypot(e.x - c.x, e.z - c.z); if (l < bd) { bd = l; q = e; } } if (!q) break; L.push(q); c = q; } if (me) { (a.Z = a.Z || []).push({ t: 0, L: [[x, 1.15, z]].concat(L.map(e => [e.x, .5 + (ET[e.k].fly ? .9 : 0), e.z])) }); A.at('zap', this.isMe(a.s) ? .22 : .1); } L.forEach((e, n) => this.dmg(a, e, dm * Math.pow(.88, n), vis, me)); return; }
    const p = { k: g.k, x0: x, z0: z, x1: b.x, z1: b.z, t: 0, T: Math.max(.06, d / T1.sp), dm, e: b, ar: T1.ar ? T1.ar[v] : 0, fly: ET[b.k].fly ? .9 : 0 }; if (g.k === 1) { /* 着くころに いる所を ねらう */ const q = this.epos(Object.assign({}, b, { d: b.d + ET[b.k].v * this.vs0 * (1 - (b.sl || 0)) * p.T })); p.x1 = q[0]; p.z1 = q[1]; } a.P.push(p); if (me) A.at(g.k === 0 ? 'mame' : g.k === 1 ? 'cannon' : 'yumi', this.isMe(a.s) ? .16 : .08);
  }
  dmg(a, e, d, vis, me) { e.hf = .12; if (vis || e.hp <= 0) return; e.hp -= d; if (e.hp > 0) return; const k = a.E.indexOf(e); if (k >= 0) a.E.splice(k, 1); a.c += ET[e.k].c; this.addKill(a); if (me || a.s === this.vw) this.popE(e); }
  addKill(a) { a.up++; }
  popE(e) { const E = ET[e.k]; FX.smoke(e.x, .5 + (E.fly ? .9 : 0), e.z, 3, '#d9c8ff', .4); FX.burst(e.x, .6 + (E.fly ? .9 : 0), e.z, 5, { col: ['#c9a0ff', '#ffffff'], sp: 2.6, k: 3, s: .18, life: .4 }); if (this.isMe(this.vw)) { FX.pop(e.x, 1.2, e.z, '+' + E.c, '#ffd23f', .55); A.at('pop', .25); } }
  /* 建てる・つよくする・うる・送る。c=['b',マス,種類] ['u',マス] ['s',マス] ['e',種類,相手] */
  act2(a, c) {
    const me = this.isMe(a.s), no = () => { if (me) A.play('ng'); return false; }; if (a.dn) return no(); if (c[0] === 'b') { const T1 = TT[c[2]], i = c[1]; if (!T1 || !this.can0(i) || a.G[i] || a.c < T1.c[0]) return no(); a.c -= T1.c[0]; a.G[i] = { k: c[2], lv: 0, cd: .3, an: 0, b: this.simT, sp: T1.c[0] }; if (a.s === this.vw) { FX.dust(wx(i % CX), 0, wz(Math.floor(i / CX))); FX.ring(wx(i % CX), .1, wz(Math.floor(i / CX)), .8, T1.col, .35); } if (me) { A.play('kon'); H.vib(15); } return true; }
    if (c[0] === 'u') { const g = a.G[c[1]]; if (!g || g.lv > 1 || a.c < TT[g.k].c[g.lv + 1]) return no(); const p = TT[g.k].c[++g.lv]; a.c -= p; g.sp += p; g.b = this.simT; if (a.s === this.vw) FX.confetti(wx(c[1] % CX), 1, wz(Math.floor(c[1] / CX)), 10, .5, 4); if (me) { A.play('big'); H.vib(20); } return true; }
    if (c[0] === 's') { const g = a.G[c[1]]; if (!g) return no(); a.c += Math.floor(g.sp * .7); delete a.G[c[1]]; if (a.s === this.vw) FX.smoke(wx(c[1] % CX), .4, wz(Math.floor(c[1] / CX)), 4, '#ffffff', .5); if (me) A.play('coin'); return true; }
    if (c[0] === 'e') { const S = SD[c[1]], t = c[2]; if (!S || this.wn() < S.w || a.sd[c[1]] > 0 || a.c < S.c || !this.foes(a.s).includes(t) || this.A[t].dn || this.simT < W0) return no(); a.c -= S.c; a.inc += S.i; a.sd[c[1]] = 3.5; this.emit(a.s, 'sd', t, c[1], this.wn()); return true; } return false;
  }
  on_sd(s, [t, k, w]) { const S = SD[k], b = this.A[t]; if (!b || !S) return; if (b.mine && !b.dn) for (let i = 0; i < S.n; i++) b.Q.push({ t: this.simT + 1 + i * [.38, .6, 1.5, 1][k], k: S.k, s: this.hs(Math.max(0, w - .5)) * .92, r: i % this.rt.length, f: s }); if (this.isMe(t)) { A.play('bad'); H.log(this.nm(s) + 'から ' + S.e + '×' + S.n, this.col(s)); this.wr = { t: this.simT, s }; } else if (this.isMe(s)) { A.play('launch'); H.log(this.nm(t) + 'へ ' + S.e + '×' + S.n, this.col(t)); } }
  on_dn(s, [t]) { const a = this.A[s]; a.dn = t || this.simT; a.h = 0; a.E = []; a.Q = []; a.P = []; if (this.host && !this.W.dt[s]) this.W.dt[s] = a.dn; if (s === this.vw) { FX.explode(this.ft[0], .6, this.ft[1], 1.6); FX.smoke(this.ft[0], .8, this.ft[1], 12, '#c9c2dc', 1); A.play('dokan'); R.shake(.35); } if (this.isMe(s)) { A.play('lose'); H.banner('とりでが おちた…', 'bad', 2200); this.pop = -1; } else { A.at('dokan', .3); H.log(this.nm(s) + 'の とりでが おちた', this.col(s)); } this.dT = this.simT; }
  alive() { return this.slots.filter(s => !this.A[s].dn && !this.W.dt[s]); }
  hostStep() {
    const W = this.W, T = this.simT; for (const s of this.slots) W.sc[s] = this.A[s].dn ? 0 : this.A[s].h; const L = this.alive(), end = this.team ? new Set(L.map(s => this.cfg.tm[s])).size < 2 : L.length < (this.slots.length > 1 ? 2 : 1); if (end) { if (!this.eT) this.eT = T; else if (T > this.eT + 1.4) this.timeUp(); }
  }
  timeUp() { const v = [0, 0, 0, 0], Q = [0, 0]; for (const s of this.slots) { const a = this.A[s], d = this.W.dt[s] || a.dn; v[s] = d ? Math.max(1, Math.round(d)) : 1000 + a.h; if (this.team) Q[this.cfg.tm[s]] += d ? 0 : a.h; } /* 2対2で どちらも 0のときは 長く のこった組 */ if (this.team && Q[0] === Q[1]) { const m = k => Math.max(...this.slots.filter(s => this.cfg.tm[s] === k).map(s => v[s])); if (m(0) !== m(1)) Q[m(0) > m(1) ? 0 : 1] += 1; } this.finish(v, '', this.team ? Q : undefined); }
  scText(s) { return this.W.dt[s] || this.A[s].dn ? '×' : '♥' + this.A[s].h; }
  teamSc() { const T = [0, 0]; for (const s of this.slots) T[this.cfg.tm[s]] += this.A[s].dn ? 0 : this.A[s].h; return T; }
  local(h, live) { for (const s of this.slots) { const a = this.A[s]; if (a.mine) continue; if (a.dn) continue; if (s === this.vw && live) this.sim(a, h, true); else for (const e of a.E) e.d += ET[e.k].v * (ET[e.k].fly ? 1 : this.vs0) * (1 - (e.sl || 0)) * h; } }

  /* ================= CPU ================= */
  bot(a, b, h) {
    const lv = cl(this.lv, 0, 2), T = this.simT, k = this.wn(); b.t = (b.t === undefined ? .6 + a.s * .2 : b.t) - h; if (b.t > 0 || a.dn) return {}; b.t = U.rr(.5, 1.1) * [1.7, 1.1, .7][lv]; if (!b.pl) b.pl = { ag: U.rr(.6, 1.5), w: [U.rr(.8, 1.3), U.rr(.8, 1.3), U.rr(.5, .9), U.rr(.7, 1.2), U.rr(.7, 1.2)] };
    const n = {}, G = Object.keys(a.G); G.forEach(i => { n[a.G[i].k] = (n[a.G[i].k] || 0) + 1; }); const danger = a.E.reduce((v, e) => v + (e.d > this.L * .62 ? 1 : 0), 0), need = !G.length || danger > 2;
    /* 送る */ if (T > W0 + WT * 1.5 && !danger && Math.random() < [.12, .26, .36][lv] * b.pl.ag) { const F = this.foes(a.s).filter(s => !this.A[s].dn), L = SD.map((s, i) => i).filter(i => k >= SD[i].w && a.sd[i] <= 0 && a.c >= SD[i].c * 1.15); if (F.length && L.length) { const t = Math.random() < .6 ? F.slice().sort((p, q) => this.A[q].h - this.A[p].h)[0] : U.pick(F); return { act: ['e', L[L.length - 1 - (Math.random() < .3 && L.length > 1 ? 1 : 0)], t] }; } }
    /* つよくする */ if (G.length > 3 + (lv < 1 ? 2 : 0) && Math.random() < .62) { const U0 = G.filter(i => a.G[i].lv < 2).sort((p, q) => (this.cov[q] || [0])[0] - (this.cov[p] || [0])[0]); for (const i of U0.slice(0, 4)) if (a.c >= TT[a.G[i].k].c[a.G[i].lv + 1]) return { act: ['u', +i] }; if (!need && Math.random() < .5) return {}; }
    if (G.length >= 7 + k * 1.1 && !need) return {}; /* 建てる */ const fly = k > 0 && !(n[3] || 0) && !(n[0] > 2), W1 = TT.map((q, i) => a.c < q.c[0] ? 0 : b.pl.w[i] * [n[0] > 4 ? .3 : 1.4, k > 0 ? 1.1 : .4, n[2] ? (n[2] > 1 + k / 4 ? 0 : .4) : k > 1 ? 1.2 : .2, fly ? 2 : .8, k > 2 ? 1.3 : .3][i]); const s = W1.reduce((p, q) => p + q, 0); if (!s) return {}; let u = Math.random() * s, t = 0; for (let i = 0; i < 5; i++) if ((u -= W1[i]) < 0) { t = i; break; } if (t === 0 && G.length > 5 && a.c < 110 && !need) return {};
    let bi = -1, bv = -1; for (const i in this.cov) { if (a.G[i]) continue; const c = this.cov[i], v = (t === 3 ? c[1] * .55 : c[0]) * (this.ps.has(+i) ? 1.35 : 1) * (1 + U.rr(-1, 1) * [.45, .25, .1][lv]); if (v > bv) { bv = v; bi = +i; } } return bi < 0 ? {} : { act: ['b', bi, t] };
  }

  /* ================= 通信 ================= */
  gstr(a) { let s = ''; for (const i in a.G) s += AB[+i] + AB[a.G[i].k * 3 + a.G[i].lv]; return s; }
  estr(a) { let s = ''; for (const e of a.E.slice(0, 70)) s += AB[e.k * 4 + (e.r || 0)] + AB[(e.id || 0) % NB] + e2(cl((e.d + 1) / 60, 0, 1)) + AB[Math.round(cl(e.hp / e.mh, 0, 1) * 40) + (e.sl > 0 ? 45 : 0)]; return s; }
  packX(a) { return [a.h, a.dn || 0, a.inc, this.gstr(a), this.estr(a), Math.round(a.c)]; }
  unpackX(a, r, i) {
    a.h = r[i] | 0; if (r[i + 1] && !a.dn) a.dn = r[i + 1]; a.inc = r[i + 2] | 0; a.c = r[i + 5] | 0; const g = String(r[i + 3] || ''); if (g !== a.gs) { a.gs = g; const G = {}; for (let k = 0; k < g.length; k += 2) { const c = AB.indexOf(g[k]), v = AB.indexOf(g[k + 1]), o = a.G[c], t = Math.floor(v / 3), l = v % 3; G[c] = o && o.k === t ? Object.assign(o, { lv: l, b: o.lv !== l ? this.simT : o.b }) : { k: t, lv: l, cd: .3, an: 0, b: this.simT, sp: 0 }; } a.G = G; }
    const s = String(r[i + 4] || ''), O = new Map(a.E.map(e => [e.id + '_' + e.k, e])), E = []; for (let k = 0; k + 4 < s.length; k += 5) { const c = AB.indexOf(s[k]), id = AB.indexOf(s[k + 1]), d = d2(s, k + 2) * 60 - 1, q = AB.indexOf(s[k + 4]), t = Math.floor(c / 4), o = O.get(id + '_' + t); if (!ET[t]) continue; const sl = q >= 45 ? .5 : 0, hp = (q % 45) / 40; if (o && Math.abs(o.d - d) < 1.6) { o.d += (d - o.d) * .4; o.hp = hp; o.sl = sl; o.sp = sl ? 1 : 0; o.sn = 1; E.push(o); } else E.push({ id, k: t, r: c % 4, d, hp, mh: 1, sl, sp: sl ? 1 : 0 }); } if (a.s === this.vw && this.gotE) for (const e of a.E) if (!E.includes(e) && e.x !== undefined && e.d < this.L - .8) this.popE(e); a.E = E; this.gotE = true;
  }
  adopt(a) { a.P = []; const k = this.wn(); a.wk = this.simT < W0 ? 0 : k + 1; if (!a.Q) a.Q = []; const s = this.hs(k); for (const e of a.E) { const m = ET[e.k].hp * s; e.hp = e.hp * m; e.mh = m; e.id = this.eid++; } for (const i in a.G) if (!a.G[i].sp) a.G[i].sp = TT[a.G[i].k].c.slice(0, a.G[i].lv + 1).reduce((p, q) => p + q, 0); if (a.it === undefined) a.it = 5; }
}
TD.K = { CX, CZ, HP0, W0, WT, ci, wx, wz, at, PI }; TW.TorideG = Toride;
const seg = (o, k, L, d) => '<div class="seg" data-o="' + k + '">' + L.map(([v, t]) => '<button data-v="' + v + '" class="' + ((o[k] || d) === v ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
TW.def({ id: 'toride', n: 'とりで防衛', sub: 'やぐらを 建てて おばけを 止める', cols: ['#7a5bd6', '#ffd23f'], orient: 'land', dur: DUR, bgm: 'spooky', mapd: MAPS, mapL: 'マップ', cls: Toride, score: (v, t) => t ? '♥' + v : v >= 1000 ? '♥' + (v - 1000) : v + '秒 もった', tscore: v => '♥' + v,
  opts: o => { if (o.tl !== '1') o.tl = '0'; return '<span>長さ</span>' + seg(o, 'tl', [['0', 'ふつう'], ['1', '短い']], '0'); }, inf: o => '<em>' + (o.tl === '1' ? '短い' : 'ふつう') + '</em>', cupOpt: () => ({ tl: '1' }), pack: o => ({ q: o.tl === '1' ? 1 : 0 }),
  ctl: (t, m) => m ? [['右の札', 'やぐらを えらぶ'], ['草の上を タップ', '建てる'], ['やぐらを タップ', 'つよくする・うる'], ['左の札', 'おばけを 相手に 送る']] : [['1〜5・右の札', 'やぐらを えらぶ'], ['草の上を クリック', '建てる'], ['やぐらを クリック', 'つよくする・うる'], ['Q W E R・左の札', '相手に 送る']], pad: () => ['none', null, null] });
})();
