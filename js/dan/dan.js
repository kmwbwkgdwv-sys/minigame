/* dan.js — ダンジョン。4人で力を合わせて、下の階へ どんどん進む
 *  W.fl=いまの階 fn=何回め の階か(ふえたら 作りなおす) r=部屋ごとの[ようす 0まだ 1たたかい中 2おわり, 何回めの敵, 時刻, ゲージ]
 *  ch=たからばこ(0かくれている 1しまっている 2あいた) po=つぼ(1=われた) bl=鈴の数 b=ボス z=あとにのこる場所 nx=下の階へ行く時刻
 *  敵は ホストが動かして packP の en で配る。攻撃が当たったかどうかは それぞれの端末が 自分の分を しらべる
 *  a.st: 0ふつう 1たたいている 2よけている 3たおれた 4わざ */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Input: I } = TW, DN = TW.Dan, AT = DN.AT, SV = DN.SV, NO = TW.NOIN, PI = Math.PI, cl = U.clamp, rr = U.rr, q2 = U.q;
const RV = 1.7, FT = DN.FT, BHP = 4.7, HV = .24, BID = 7000; /* BID: ボスの番号。+1〜 は 守りの石 */
const SK = [.42, .7, .5, .5, 2.2, .5]; /* わざの間 動けない秒 */
class DanG extends TW.Game {
  init() {
    const o = this.cfg.opt || {}, W = this.W, r = U.rng(this.cfg.seed); this.noTimer = true; this.snap = 5; this.sh = []; this.fx = []; this.dr = []; this.eid = 0; this.kk = {}; this.got = []; this.gx = 0; this.gg = 0; this.bt = r.shuffle([0, 1, 2, 4, 5]); this.bt.splice(this.slots.length > 2 ? 0 : 1, 0, 3);
    Object.assign(W, { fl: cl(o.f || 1, 1, DN.MAXF), fn: 1, bl: DN.BELL, st: [0, 1, 2, 3].map(() => [0, 0, 0]) }); if (this.demo) W.fl = Math.max(W.fl, 3); this.reW();
    let bi = 0; this.slots.forEach(s => { Object.assign(this.A[s], { st: 0, tm: 9, c: 0, cT: 0, at: 0, hp: 100, mhp: 100, hd: 1, cd: 0, rc: 0, inv: 0, lk: -1, rv: 0, ht: 9, wt: 0, wl: DN.LK, al: DN.LK, cl: -1, lv: 1, S: null, slo: 0, dT: 0, dv: 0, dn: 0, hs: {}, bf: 0, rg: 0, rgT: 0, sh7: 0, shT: 0, foT: 2, auT: 2, y: 0, bk: bi++, br: 0, sy: 0 }); });
    this.load(true); if (this.setup) this.setup();
  }
  /* 出来事を ふつうより 長く とっておく(手裏剣などは 一度に たくさん 当たる。通信が おくれても 落とさない) */
  emit(s, type, ...args) { const a = this.A[s]; a.en++; a.ev.push([a.en, type, ...args]); if (a.ev.length > 16) a.ev.shift(); this.act(s, type, args, true); }
  reW() { Object.assign(this.W, { r: [], ch: '', po: '', b: null, z: [], pl: 0, nx: 0, cd: 0, vt: '' }); }
  /* いまの階を つくる */
  load(first) {
    const W = this.W, D = this.D = DN.gen(this.cfg.seed, this.mp, W.fl); this.fn = W.fn; this.fl = W.fl; this.R = D.R; this.en = []; this.pj = []; this.zn = 0; this.dr = this.dr || []; this.hq = {}; this.T = []; this.sfx1 = {}; this.lf = this.simT; this.bO = this.bpo = null;
    this.obs = D.ob.map(o => ({ x: o[0], z: o[1], r: o[2], ri: o[5], k: o[3] })); D.rm.forEach(m => { m.ob = this.obs.filter(q => q.ri === m.i); }); if (!W.r.length) { W.r = D.rm.map(m => [FT.includes(m.k) ? 0 : 2, 0, 0, 0]); W.ch = D.ch.map(c => c.hid ? '0' : '1').join(''); W.po = '0'.repeat(D.po.length); }
    this.rs = W.r.map(q => q[0]); this.cs = W.ch.split(''); this.ps = W.po.split(''); let s0 = D.start; if (this.demo) { const m = D.rm.find(q => 'FM'.includes(q.k)), d = m.dr[0]; s0 = [d.x - d.dx * 2.6, d.z - d.dz * 2.6]; }
    this.slots.forEach((s, i) => { const a = this.A[s], u = i - (this.slots.length - 1) / 2; a.x = s0[0] + u * 1.15; a.z = s0[1] + (i % 2) * .7; a.y = 0; a.vx = a.vz = a.wx = a.wz = a.kx = a.kz = 0; a.dir = a.vdir = PI; a.lk = -1; a.ri = DN.inRoom(D, a.x, a.z, .2); a.hs = {}; a.rvU = 0; a.nt = null; a.ex = a.ey = a.ez = 0; if (a.mine || first) this.reS(a, first); if (a.st === 3 || first) { a.st = 0; a.tm = 9; a.hp = first ? a.mhp : Math.round(a.mhp * .45); } else if (a.mine) { a.st = 0; a.hp = Math.min(a.mhp, a.hp + Math.round(a.mhp * .35)); } a.inv = 1.2; }); if (this.build) this.build(first);
  }
  /* その人の たたかう力 */
  reS(a, full) {
    const me = this.isMe(a.s) && !this.demo; let S; if (me) { S = SV.stat(); a.pw0 = DN.pw(S); S = DN.help(S, this.R); const E = SV.eq(), lk = o => !o ? -1 : o.u !== undefined ? o.u : DN.LK + DN.tier(o.l); a.wl = lk(E.w); a.al = lk(E.a); a.cl = lk(E.c); } else { const t = this.bt[a.bk % this.bt.length], u = this.demo ? { 0: 3, 3: 28, 5: 20, 2: 26, 1: 2, 4: 18 }[t] : undefined; S = DN.botSt(this.R, this.demo ? 2 : this.lv, t); if (u !== undefined) { const q = DN.UQ[u]; S.ef[q.ef] = 1; } a.wl = u === undefined ? DN.LK + DN.tier(this.R) : u; a.al = DN.LK + DN.tier(this.R); a.cl = -1; }
    const k = a.mhp ? a.hp / a.mhp : 1; a.S = S; if (a.wt !== S.t && (a.st === 1 || a.st === 4)) { a.st = 0; a.tm = 9; a.y = 0; } a.wt = S.t; a.lv = S.L; a.mhp = S.mhp; a.hp = full ? a.mhp : Math.round(cl(k, 0, 1) * a.mhp); this.nk = -1;
  }
  adopt(a) { const s = a.st; this.reS(a); if (s === 3) { a.st = 3; a.tm = 0; } else if (a.st !== 0) { a.st = 0; a.tm = 9; } if (a.hp <= 0 && a.st !== 3) a.hp = Math.round(a.mhp * .5); }
  up(a) { return a && a.st !== 3; } foc() { return this.A[this.me] || this.A[this.slots[0]]; } near(s) { return s === this.foc().s; } dz(x, z) { const f = this.foc(); return Math.hypot(f.x - x, f.z - z); }
  se(n, x, z, v = 1) { const d = this.dz(x, z); if (d < 16) A.play(n, v * (1 - d / 19)); }
  eAt(e) { return DN.MT[e.k].at * DN.atK(this.R) * (e.el ? 1.3 : 1); } bat() { return DN.BT[this.mp].at * DN.atK(this.R); }

  /* ---------- 1人の動き ---------- */
  step(a, inp, h, live) {
    if (!live || this.W.nx || this.fade > .4) inp = NO; const S = a.S, t = this.simT, W = this.W; if (!S) { this.reS(a, true); return; } a.tm += h; a.inv = Math.max(0, a.inv - h); a.cd = Math.max(0, a.cd - h); a.rc = Math.max(0, a.rc - h); a.cT -= h; a.ht += h; a.slo = Math.max(0, a.slo - h); a.bf = Math.max(0, a.bf - h); a.shT = Math.max(0, a.shT - h); a.ru = Math.max(0, (a.ru || 0) - h); a.am = Math.max(0, (a.am || 0) - h); if (a.rgT > 0) { a.rgT -= h; if (a.rgT <= 0) a.rg = 0; }
    if (a.st === 3) { this.down(a, h, live); return; } const T = DN.WT[a.wt];
    if (a.st === 2) { a.rl += h; const v = a.rs0 * (1 - a.rl / .34 * .45); a.vx = Math.sin(a.rd) * v; a.vz = Math.cos(a.rd) * v; a.x += a.vx * h; a.z += a.vz * h; a.wx = a.vx * .4; a.wz = a.vz * .4; if (S.ef.bowl) { const L = this.T.filter(e => !e.no && !a.bw.includes(e.i) && Math.hypot(e.x - a.x, e.z - a.z) < 1.05 + e.r); if (L.length) { L.forEach(e => a.bw.push(e.i)); this.hit(a, L, 1.5 * S.ef.bowl, { a: a.rd, kb: 9, sg: 2 }); } } if (a.rl > .3) { a.st = 0; a.tm = 9; if (S.ef.amb) a.am = 2; if (S.ef.shock) this.blast(a, a.x, a.z, 2.5, 1.4 * S.ef.shock, { kb: 5, k: 'sw' }); } }
    else if (a.st === 4) this.skStep(a, inp, h);
    else { const ice = this.onIce(a), sp = 5.3 * S.mv * (a.ru > 0 ? 1.2 : 1) * (a.slo > 0 ? .55 : 1) * (a.st === 1 ? .42 : 1); this.walk(a, inp, h, sp, ice ? 2.6 : 14); if (a.st === 1) { a.dir = U.angDamp(a.dir, a.at, 26, h); this.swing(a, T, h); } }
    if (a.st !== 2 && a.y < .2 && a.ri >= 0) for (const q of this.D.tr) if (q.k === 'fl' && q.ri === a.ri && DN.onFl(q, a.x, a.z)) { a.x += q.dx * h; a.z += q.dz * h; } /* はこばれる床 */
    this.wall(a); if (a.st !== 2) this.apart(a, .42, q => this.up(q)); if (!live) return;
    /* 回復・どく */ if (a.dT > 0) { a.dT -= h; a.dc = (a.dc || 0) + h; if (a.dc > .5) { a.dc -= .5; this.dot(a, a.dv); } } const rg = S.rg + (a.ht > 6 ? 1.6 : 0); if (rg > 0 && a.hp < a.mhp) { a.hf = (a.hf || 0) + a.mhp * rg / 100 * h; if (a.hf >= 1) { const q = Math.floor(a.hf); a.hp = Math.min(a.mhp, a.hp + q); a.hf -= q; } }
    /* そうめんの力(その場所だけの物) */ this.gear(a, h, live); if (this.W.nx) return;
    /* よける・わざ・こうげき */
    if (inp.bp && a.rc <= 0 && a.st !== 4) { const m = Math.hypot(inp.x, inp.y); a.rd = m > .3 ? Math.atan2(inp.x, -inp.y) : a.dir; this.roll(a); if (S.ef.mist) this.heal(a, a.mhp * .04 * S.ef.mist); this.emit(a.s, 'rl', q2(a.rd)); }
    else if (inp.cp && a.st < 2 && a.cd <= 0) this.skill(a, inp); else if (inp.cp && a.cd > 0 && this.isMe(a.s) && a.st !== 4) A.play('ng', .4);
    else if (a.st === 0 && (inp.ap || inp.a)) { const n = T.C.length; a.c = a.cT > 0 ? (a.c + 1) % n : 0; const q = this.aim(a, inp, T.rg); a.at = q.a; a.st = 1; a.tm = 0; a.hh = 0; this.emit(a.s, 'at', a.c, q2(a.at)); if (T.C[a.c].go) { a.kx += Math.sin(a.at) * T.C[a.c].go * 2.4; a.kz += Math.cos(a.at) * T.C[a.c].go * 2.4; } }
    /* 敵の攻撃・わな */ this.danger(a, t); this.touch(a, h);
  }
  roll(a) { a.bw = []; a.dir = a.rd; a.st = 2; a.rl = 0; a.tm = 0; a.rc = .72; a.rs0 = a.S && a.S.ef.shock ? 15 : 12.4; a.inv = Math.max(a.inv, .36); }
  onIce(a) { const D = this.D; if (a.st === 2) return false; const i = a.ri === undefined ? -1 : a.ri; return i >= 0 && !!D.rm[i] && (!!D.rm[i].ice || DN.onWx(D, i, a.x, a.z)); }
  /* かべ・置いてある物・ボス */
  wall(a, m = .42) {
    const D = this.D, W = this.W; a.ri = DN.inRoom(D, a.x, a.z, .2); if (a.lk >= 0 && (!W.r[a.lk] || W.r[a.lk][0] !== 1)) a.lk = -1; if (a.lk < 0 && a.ri >= 0 && W.r[a.ri] && W.r[a.ri][0] === 1 && DN.sdL(D.rm[a.ri].P, a.x, a.z) < -.9) a.lk = a.ri;
    for (const o of this.obs) { const dx = a.x - o.x, dz = a.z - o.z, q = o.r + m; if (dx > q || dx < -q || dz > q || dz < -q) continue; const d = Math.hypot(dx, dz); if (d < q) { const k = d > .001 ? q / d : 1; a.x = o.x + (d > .001 ? dx * k : q); a.z = o.z + (d > .001 ? dz * k : 0); } }
    if (W.b && W.b.h > 0) { const b = this.bp(), r = DN.BT[D.a].r + m - .1, dx = a.x - b[0], dz = a.z - b[1], d = Math.hypot(dx, dz) || .01; if (b[2] < 1.2 && d < r) { a.x = b[0] + dx / d * r; a.z = b[1] + dz / d * r; } } DN.keep(a.lk >= 0 ? D.rm[a.lk].P : D.P, a, m);
  }
  /* ---------- こうげき ---------- */
  /* ねらう向き
   *  md なし(こうげき) 人: いま向いている方(スティックを たおした方)の 敵に 合わせる。正面に 近い敵ほど えらばれる。
   *                    正面に いないときは、手がとどく所の敵。それも いなければ 向いている方へ そのまま。  CPU: 近い敵
   *  md=1(わざ)        人: 向いている方に 撃つ。正面から 35度までに いる敵には 合わせる
   *  md=2              向きに 関係なく 近い敵(からくり・きつね火など かってに うつ物) */
  aim(a, inp, rg, md) {
    const m = Math.hypot(inp.x || 0, inp.y || 0), hu = md !== 2 && !this.demo && !this.away && this.isMe(a.s), da = m > .3 ? Math.atan2(inp.x, -inp.y) : a.dir; let b = null, bs = 1e9;
    for (const e of this.T) {
      const dx = e.x - a.x, dz = e.z - a.z, D = Math.hypot(dx, dz), d = D - e.r; if (d > rg + .4) continue; const an = Math.atan2(dx, dz), w = Math.abs(U.wrap(an - da)); let s;
      if (!hu) s = d + w * (m > .3 ? 2.1 : .7); else { const q = Math.max(0, w - Math.atan2(e.r, Math.max(.3, D))); if (q <= (md ? .62 : 1.05)) s = d * .5 + q * 7; else if (md || (m > .3 ? d > 1 || q > 1.9 : d > 3)) continue; else s = 20 + d + q * 2; }
      if (e.no) s += 3; if (s < bs) { bs = s; b = { a: an, e, d }; }
    }
    return b || { a: da, e: null, d: 99 };
  }
  swing(a, T, h) {
    const C = T.C[a.c % T.C.length], S = a.S, k = S.sp * (a.bf > 0 ? 1.12 : 1) * (a.ru > 0 ? 1.18 : 1), t = a.tm * k; if (S.ef.pull && a.wt === 1 && a.c === T.C.length - 1 && !a.hh && !a.pd && t >= C.h - .22) { a.pd = 1; const x = a.x + Math.sin(a.at) * C.f, z = a.z + Math.cos(a.at) * C.f, L = this.T.filter(e => !e.no && !e.b && Math.hypot(e.x - x, e.z - z) < 5.8 + e.r); this.emit(a.s, 'pl', q2(x), q2(z)); if (L.length) this.hit(a, L, .22 * S.ef.pull, { a: null, x, z, kb: -9, nm: 1 }); } if (!a.hh && t >= C.h) { a.pd = 0; a.hh = 1; const q = a.at, ef = S.ef; if (C.p) this.shoot(a, q, C); else { const x = a.x + Math.sin(q) * (C.f || 0), z = a.z + Math.cos(q) * (C.f || 0), L = []; for (const e of this.T) { const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz); if (d > C.r + e.r) continue; if (C.a && d > e.r + .5 && Math.abs(U.wrap(Math.atan2(dx, dz) - q)) > C.a) continue; L.push(e); } this.pots(a, x, z, C.r, C.a ? q : undefined, C.a); this.hit(a, L, C.m, { a: q, kb: C.kb || 1.6, sg: C.sg }); if (ef.echo) { this.emit(a.s, 'ec', q2(q), q2(C.r)); if (L.length) this.later(.17, () => this.hit(a, L.filter(e => !e.e || e.e.st < 4), C.m * .45 * ef.echo, { a: q, kb: .5, nm: 1 })); } if (a.wt === 1 && this.near(a.s)) R.shake(.1 + a.c * .06); if (a.c === T.C.length - 1) { if (ef.wave) this.throw(a, q, { v: 15, r: .95, len: 9.5, pc: 1, m: 1.15 * ef.wave, k: 'wv' }); if (ef.quake) this.blast(a, x, z, 4.4, 1.15 * ef.quake, { kb: 5, k: 'qk' }); } } }
    if (t >= C.t) { a.st = 0; a.tm = 9; a.cT = .4; }
  }
  /* とぶ物。own=自分の端末で当たりを しらべる分。ほかの人の分は 絵だけ */
  shoot(a, q, C) { const P = C.p, ef = a.S.ef, k = 'abwfs'[0]; void k; let n = P.n || 1, s = P.s || 0, o = { v: P.v, r: P.r, len: P.len, m: C.m, pc: P.pc, kb: P.kb, bm: P.bm, hm: P.hm, k: ['', '', 'ar', 'mg', 'sh', 'fn'][a.wt] }; if (ef.tri) { n = 3; s = .2; o.m *= (a.wt === 5 ? .62 : .72) * ef.tri; } if (ef.home) { n = 5; s = .34; o.hm = 5; o.m *= .8 * ef.home; } if (ef.slow) { o.r *= 1.4; o.m *= ef.slow; } if (ef.disc) { n = 1; o.r = .75; o.pc = 1; o.bk = 1; o.len = 7.5; o.m = 1.05 * ef.disc; o.v = 15; o.k = 'dc'; } if (ef.beam) { o.pc = 1; o.bm = 0; o.v = 30; o.r = .5; o.len = 11; o.hm = 0; o.m *= 1.15 * ef.beam; o.k = 'bm'; } if (ef.boom) { o.bm = 1.8; o.m *= ef.boom; } if (ef.ring8) { n = 8; o.m *= 2.1 * ef.ring8; } if (ef.prc) { o.pc = 1; o.len *= 1.4; o.m *= 1.1 * ef.prc; } if (ef.seek) { o.hm = 6; o.m *= 1.1 * ef.seek; } if (ef.ric) { n = 1; o.m = 1.2 * ef.ric; o.r = .42; o.ric = 4; o.k = 'gr'; } for (let i = 0; i < n; i++) this.throw(a, q + (ef.ring8 ? i * PI / 4 : n > 1 ? (i - (n - 1) / 2) * s : 0), o); }
  throw(a, q, o) { this.pj.push(Object.assign({ s: a.s, x: a.x + Math.sin(q) * .5, z: a.z + Math.cos(q) * .5, a: q, d: 0, t: 0, hs: [], own: a.mine }, o)); }
  /* まわりを まとめて */
  blast(a, x, z, r, m, o = {}) { if (o.k) this.emit(a.s, 'bl', q2(x), q2(z), q2(r), o.k); this.hit(a, this.T.filter(e => Math.hypot(e.x - x, e.z - z) < r + e.r), m, Object.assign({ a: null, x, z }, o)); this.pots(a, x, z, r); }
  hit(a, L, m, o = {}) {
    if (!L.length || !a.mine) return; const S = a.S, ef = S.ef, P = [], kb = Math.round((o.kb || 0) * 10); let sum = 0; if (ef.amb && a.am > 0 && !o.nm) { m *= 2; a.am = 0; if (this.near(a.s)) { FX.pop(a.x, 2.7, a.z, 'かげうち！', '#c9a0ff', .9); A.play('slash', .8); } } for (const e of L.slice(0, 12)) {
      const cr = Math.random() * 100 < S.cr, gd = e.e && DN.MT[e.e.k].shd && e.e.st !== 2 && !(e.e.fz > 0) && Math.abs(U.wrap(Math.atan2(a.x - e.x, a.z - e.z) - e.e.dir)) < 1.05; let d = S.atk * m * (cr ? S.cd : 1) * rr(.92, 1.08) * (e.b ? S.bs : 1) * (1 + a.rg * .015) * (a.bf > 0 ? 1.15 : 1); if (gd) d *= .25; if (e.no) d = 0; d = Math.max(e.no ? 0 : 1, Math.round(d)); let fl = cr ? 1 : 0; if (!e.no && !gd) { if (ef.frz && Math.random() < .16 * ef.frz) fl |= 2; if (ef.burn) fl |= 4; if (ef.psn) fl |= 8; if (ef.slow) fl |= 16; } if (o.sg) fl |= 32 * Math.min(3, o.sg); P.push(e.i, d, fl); sum += d;
      if (this.near(a.s)) { if (d) FX.pop(e.x + rr(-.3, .3), (e.y || 0) + (e.b ? 3 : 1.9), e.z, DN.nf(d), gd ? '#a9a4c0' : cr ? '#ffd23f' : '#ffffff', cr ? 1.05 : .72); if (gd) { A.play('parry', .5); FX.pop(e.x, 2.4, e.z, 'ガード', '#a9d4ff', .7); } if (e.no) { A.play('parry', .4); if (!(this.noT > this.simT)) { this.noT = this.simT + 1; FX.pop(e.x, 3.6, e.z, '守られている！', '#a9d4ff', .8); } } }
    }
    if (S.lk > 0 && sum) this.heal(a, Math.min(a.mhp * .06, sum * S.lk / 100), 1); if (ef.rage) { a.rg = Math.min(20, a.rg + 1); a.rgT = 4; } if (ef.star7 && !o.st) { a.sh7 += 1; if (a.sh7 >= 7) { a.sh7 = 0; const e = L[0]; this.emit(a.s, 'sr', q2(e.x), q2(e.z)); this.later(.55, () => this.blast(a, e.x, e.z, 2.8, 4 * ef.star7, { kb: 6, st: 1 })); } }
    const an = o.a === null || o.a === undefined ? 99 : q2(U.wrap(o.a)); this.emit(a.s, 'ht', P, an, kb, o.x === undefined ? 0 : q2(o.x), o.z === undefined ? 0 : q2(o.z)); if (ef.zap && !o.nm && !(a.zpT > this.simT)) { a.zpT = this.simT + .24; const c = L[0], N = this.T.filter(e => !L.includes(e) && !e.no && Math.hypot(e.x - c.x, e.z - c.z) < 4.8 + e.r).sort((p, q) => Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z)).slice(0, 2); if (N.length) { this.emit(a.s, 'zp', [c, ...N].reduce((r, e) => r.concat(q2(e.x), q2(e.z)), [])); this.hit(a, N, m * .5 * ef.zap, { a: null, x: c.x, z: c.z, nm: 1 }); } else if (!c.no && Math.random() < .3) { this.emit(a.s, 'zp', [q2(c.x + rr(-1, 1)), q2(c.z - 1.6), q2(c.x), q2(c.z)]); this.hit(a, [c], m * .5 * ef.zap, { a: null, x: c.x, z: c.z - .1, nm: 1 }); } } if (this.near(a.s)) { A.play(a.wt === 1 ? 'heavy' : 'hit', .8); H.vib(12); }
  }
  heal(a, v, q) { v = Math.round(v); if (v <= 0 || a.st === 3 || a.hp >= a.mhp) return; v = Math.min(v, a.mhp - a.hp); a.hp += v; if (!q && this.near(a.s)) FX.pop(a.x, 2.3, a.z, '+' + DN.nf(v), '#7dffa0', .85); }
  later(t, f) { this.sh.push({ t, f }); }
  /* ---------- わざ ---------- 自分が 向いている方に 撃つ */
  skill(a, inp) { const T = DN.WT[a.wt], S = a.S, q = this.aim(a, inp, [7.5, 6, 12, 6, 6, 8][a.wt], 1); a.at = q.a; const d = q.e ? cl(Math.hypot(q.e.x - a.x, q.e.z - a.z), 1, 10) : [0, 0, 5, 0, 0, 3.2][a.wt]; a.sx = a.x + Math.sin(q.a) * d; a.sz = a.z + Math.cos(q.a) * d; a.cd = T.S.cd * S.ct; a.st = 4; a.tm = 0; a.hh = 0; a.sk = []; a.dir = a.at; this.emit(a.s, 'sk', q2(a.at), q2(a.sx), q2(a.sz)); if (S.ef.drag) { this.emit(a.s, 'dg', q2(a.at)); this.throw(a, a.at, { v: 12, r: 1.15, len: 15, pc: 1, m: 2.6 * S.ef.drag, kb: 3, k: 'dr' }); } }
  skStep(a, inp, h) {
    const w = a.wt, t = a.tm, S = a.S; if (w === 0) { /* いあい: まっすぐ かけぬける */ a.inv = Math.max(a.inv, .15); const v = t < .1 ? 0 : t < .34 ? 27 : 0; a.vx = Math.sin(a.at) * v; a.vz = Math.cos(a.at) * v; a.x += a.vx * h; a.z += a.vz * h; if (v) { const L = this.T.filter(e => !a.sk.includes(e.i) && Math.hypot(e.x - a.x, e.z - a.z) < 1.7 + e.r); if (L.length) { L.forEach(e => a.sk.push(e.i)); this.hit(a, L, 3.6, { a: a.at, kb: 3 }); } this.pots(a, a.x, a.z, 1.5); } }
    else if (w === 1) { a.inv = Math.max(a.inv, .15); a.y = Math.sin(cl(t / .46, 0, 1) * PI) * 2; const v = t < .46 ? 3.4 : 0; a.vx = Math.sin(a.at) * v; a.vz = Math.cos(a.at) * v; a.x += a.vx * h; a.z += a.vz * h; if (!a.hh && t >= .46) { a.hh = 1; a.y = 0; this.blast(a, a.x, a.z, 4.8, 4.6, { kb: 7, sg: 3, k: 'gq' }); } }
    else if (w === 4) { this.walk(a, inp, h, 5.4 * S.mv); a.vdir = a.dir; if (t >= a.hh * .2 + .1) { a.hh++; const L = this.T.filter(e => Math.hypot(e.x - a.x, e.z - a.z) < 2.9 + e.r); this.hit(a, L, .78, { a: null, x: a.x, z: a.z, kb: 1.2 }); this.pots(a, a.x, a.z, 2.6); } }
    else { a.vx = a.vz = 0; a.wx *= .8; a.wz *= .8; if (!a.hh && t >= .22) { a.hh = 1; if (w === 3) { /* いやしの輪は 近くの なかまの端末で 効く(on_sk) */ } else this.fx.push({ k: w === 2 ? 'rain' : 'tor', s: a.s, x: a.sx, z: a.sz, a: a.at, t: 0, T: w === 2 ? 2 : 2.9, n: 0, own: 1 }); } }
    if (t >= SK[w]) { a.st = 0; a.tm = 9; a.y = 0; }
  }
  /* その場所だけの物の はたらき(自分の端末) */
  gear(a, h, live) {
    const ef = a.S.ef; if (!live) return; if (ef.aura) { a.auT -= h; if (a.auT <= 0) { a.auT = .5; const L = this.T.filter(e => !e.no && Math.hypot(e.x - a.x, e.z - a.z) < 2.5 + e.r); if (L.length) this.hit(a, L, .3 * ef.aura, { a: null, x: a.x, z: a.z }); } }
    if (ef.auto) { a.auT -= h; if (a.auT <= 0) { const q = this.aim(a, NO, 9, 2); if (q.e) { a.auT = 1.3; this.emit(a.s, 'au', q2(q.a)); this.throw(a, q.a, { v: 17, r: .3, len: 11, m: .85 * ef.auto, k: 'au', hm: 2 }); } else a.auT = .3; } }
    if (ef.fox) { a.foT -= h; if (a.foT <= 0) { const q = this.aim(a, NO, 9.5, 2); if (q.e) { a.foT = 2.6; this.emit(a.s, 'fo', q2(q.a)); for (let i = -1; i <= 1; i++) this.throw(a, q.a + i * .9, { v: 9.5, r: .34, len: 14, m: .62 * ef.fox, k: 'fo', hm: 6 }); } else a.foT = .3; } }
  }
  /* ---------- うける ---------- */
  danger(a, t) {
    if (a.inv > 0 && a.st !== 3) return; const W = this.W, D = this.D;
    for (const e of this.en) { if (e.st !== 2) continue; const q = DN.MT[e.k].A[e.ak]; if (!q || q.k === 'p') continue; const w = this.wu(e, q), u = t - e.t0 - w; if (u < 0 || u > q.d || a.hs[e.i] === e.an) continue; if (Math.abs(e.ax - a.x) > 18 || Math.abs(e.az - a.z) > 18) continue; const s = AT.of(e); if (AT.hit(s[0], s[1], u, q.d, a.x, a.z)) { a.hs[e.i] = e.an; const p = s[0] === 'c' ? s[1][0] : s[0] === 'j' ? [s[1][2], s[1][3]] : [e.x, e.z]; this.hurt(a, this.eAt(e) * q.m, p[0], p[1], { pull: q.pull, kb: q.k === 'd' || q.qk ? 9 : 6 }); if (a.inv > 0) return; } }
    const b = W.b; if (b) for (const q of b.q) { if (q[1] === 'w' || q[1] === 'z') continue; const u = t - q[2] - q[3]; if (u < 0 || u > q[4] || a.hs['b' + q[0]]) continue; if (AT.hit(q[1], q[5], u, q[4], a.x, a.z)) { if (q[1] !== 'r' && q[1] !== 's') a.hs['b' + q[0]] = 1; const p = this.bp(); this.hurt(a, this.bat() * (q[6] || 1), p[0], p[1], { kb: 9 }); return; } }
    for (const p of this.pj) if (p.f && !p.dd && Math.hypot(p.x - a.x, p.z - a.z) < p.r + .3) { p.dd = 1; this.hurt(a, p.f, p.x - Math.sin(p.a), p.z - Math.cos(p.a), { kb: 4, psn: p.psn, brn: p.brn }); return; }
    if (a.ri >= 0 && W.r[a.ri]) for (const q of D.tr) { if (q.ri !== a.ri || (q.k === 'fa' && W.r[a.ri][0] !== 1)) continue; const v = DN.trap(D, q, a.x, a.z, t); if (v) { if (q.e === 's') a.slo = Math.max(a.slo, .25); else if (q.k === 'po') this.pool(a, q.e, v); else { this.hurt(a, v * 13 * DN.atK(this.R), q.x || a.x, q.z || a.z, { kb: 5 }); return; } } }
    for (const z of W.z) { if (t < z[5] || t > z[5] + z[6]) continue; if (Math.hypot(a.x - z[2], a.z - z[3]) < z[4]) { if (z[1] === 'i' || z[1] === 's') a.slo = Math.max(a.slo, .3); else this.pool(a, z[1], z[1] === 'l' ? .45 : .22); } }
  }
  pool(a, k, v) { a.slo = Math.max(a.slo, .2); a.pT = (a.pT || 0); if (this.simT - a.pT < .5) return; a.pT = this.simT; this.dot(a, v * 13 * DN.atK(this.R), k); }
  dot(a, v, k) { if (a.st === 3 || this.W.ov) return; v = Math.max(1, Math.round(v * (1 - a.S.df))); a.hp = Math.max(1, a.hp - v); a.ht = Math.min(a.ht, 3); if (this.near(a.s)) { FX.pop(a.x, 2.1, a.z, DN.nf(v), k === 'l' ? '#ff9a5a' : '#c98aff', .7); A.play('hit', .3); } }
  hurt(a, v, x, z, o = {}) {
    if (a.inv > 0 || a.st === 3 || this.W.ov || this.W.nx) return; const S = a.S; if (S.ef.shld && a.shT <= 0) { a.shT = 12; a.inv = .7; this.emit(a.s, 'gu'); return; } let d = Math.max(1, Math.round(v * (1 - S.df) * rr(.92, 1.08))); a.hp = Math.max(0, a.hp - d); a.inv = .62; a.ht = 0; const dx = a.x - x, dz = a.z - z; if (o.pull) this.knock(a, -dx, -dz, 11); else this.knock(a, dx, dz, o.kb || 6); if (o.psn) { a.dT = 3; a.dv = v * .16; } if (o.brn) { a.dT = 2; a.dv = v * .16; } if (a.st === 1 && a.wt !== 1) { a.st = 0; a.tm = 9; }
    if (S.ef.thorn) { const L = this.T.filter(e => !e.no && Math.hypot(e.x - a.x, e.z - a.z) < 3 + e.r); this.hit(a, L, .9 * S.ef.thorn, { a: null, x: a.x, z: a.z, kb: 3 }); } if (S.ef.stop && a.hp > 0 && a.hp < a.mhp * .5 && !(a.tsT > this.simT)) { a.tsT = this.simT + 25; this.emit(a.s, 'ts'); } if (a.hp <= 0) { a.st = 3; a.tm = 0; a.rv = 0; a.y = 0; a.lkD = a.lk; } this.emit(a.s, 'hu', d, a.hp <= 0 ? 1 : 0);
  }
  down(a, h, live) {
    a.wx = U.damp(a.wx, 0, 6, h); a.wz = U.damp(a.wz, 0, 6, h); const d = Math.exp(-a.kd * h); a.kx *= d; a.kz *= d; a.x += a.kx * h; a.z += a.kz * h; a.vx = a.vz = 0; a.y = 0; this.wall(a); if (!live) return; if (a.S.ef.rev && !a.rvU && a.tm > 1.3) { a.rvU = 1; this.rise(a, .5, -2); return; }
    const f = this.slots.some(s => { const c = this.A[s]; return s !== a.s && this.up(c) && Math.hypot(c.x - a.x, c.z - a.z) < 1.8; }); a.rv = f ? a.rv + h : Math.max(0, a.rv - h * .5); if (a.rv > RV) { const by = this.slots.find(s => s !== a.s && this.up(this.A[s]) && Math.hypot(this.A[s].x - a.x, this.A[s].z - a.z) < 2); this.rise(a, .45, by === undefined ? -1 : by); }
  }
  rise(a, k, by) { a.st = 0; a.tm = 9; a.hp = Math.round(a.mhp * k); a.inv = 2.2; a.rv = 0; a.dT = 0; this.emit(a.s, 'rv', by); }

  /* ---------- つぼ・たからばこ・いずみ・階段 ---------- */
  pots(a, x, z, r, q, h) { if (!a.mine) return; const D = this.D; D.po.forEach((p, i) => { if (this.ps[i] === '1' || Math.abs(p[0] - x) > r + .4 || Math.abs(p[1] - z) > r + .4) return; const d = Math.hypot(p[0] - x, p[1] - z); if (d > r + .4 || (q !== undefined && d > 1 && Math.abs(U.wrap(Math.atan2(p[0] - x, p[1] - z) - q)) > h)) return; this.pot(i); this.emit(a.s, 'pb', i); }); }
  pot(i) { if (this.ps[i] === '1') return; this.ps[i] = '1'; const p = this.D.po[i]; if (this.potFx) this.potFx(p); this.se('crack', p[0], p[1], .7); if (this.mineOK()) { const x = Math.random(), a = this.A[this.me]; if (x < .62) this.coins(p[0], p[1], rr(1.5, 4)); else if (x < .8) this.drop(p[0], p[1], { k: 'f' }); else if (x < .8 + .03 * a.S.lu) this.drop(p[0], p[1], { k: 'i', it: DN.rnd(this.R, 0, this.fl) }); } }
  on_pb(s, [i], loc) { if (!loc) this.pot(i); if (this.host && this.W.po[i] === '0') this.W.po = this.W.po.slice(0, i) + '1' + this.W.po.slice(i + 1); }
  /* 近くに いるだけで おこること */
  touch(a, h) {
    const D = this.D, W = this.W; D.ch.forEach((c, i) => { if (W.ch[i] !== '1') return; if (Math.hypot(c.x - a.x, c.z - a.z) < 1.55 && !(a.cw > this.simT)) { a.cw = this.simT + .5; this.emit(a.s, 'co', i); } });
    D.po.forEach((p, i) => { if (this.ps[i] !== '1' && Math.abs(p[0] - a.x) < .75 && Math.abs(p[1] - a.z) < .75 && Math.hypot(a.vx, a.vz) > 2) { this.pot(i); this.emit(a.s, 'pb', i); } });
    if (a.ri >= 0) { const m = D.rm[a.ri]; if (m.hl && !(a.hu || {})[a.ri + '/' + this.fn] && a.hp < a.mhp && Math.hypot(m.hl[0] - a.x, m.hl[1] - a.z) < 2.5) { (a.hu = a.hu || {})[a.ri + '/' + this.fn] = 1; a.hp = a.mhp; a.dT = 0; this.emit(a.s, 'sp'); } } void h;
  }
  on_sp(s) { const a = this.A[s]; FX.ring(a.x, 0, a.z, 1.8, '#7dffe0'); FX.burst(a.x, .8, a.z, 14, { col: ['#7dffe0', '#ffffff'], sp: 2.4, up: 2.6, k: 3, s: .22, life: .8, g: 0 }); if (this.near(s)) { A.play('back'); FX.pop(a.x, 2.6, a.z, '全回復！', '#7dffe0', 1); } }
  on_co(s, [i]) { if (!this.host || this.W.ch[i] !== '1') return; const c = this.D.ch[i], W = this.W; W.ch = W.ch.slice(0, i) + '2' + W.ch.slice(i + 1); if (c.mim) { const e = this.spawn(DN.MIMIC, c.x, c.z, c.ri, 0); e.st = 1; W.r[c.ri] = [1, 9, 0, 0]; } }
  /* たからばこが あいた(どの端末でも) */
  chest(i) {
    const c = this.D.ch[i]; if (c.mim) { this.se('siren', c.x, c.z, .7); if (this.dz(c.x, c.z) < 14) H.banner('たからばこ おばけだ！', 'bad', 1500); FX.smoke(c.x, .5, c.z, 8, '#ffffff', .8); return; } this.se('chest', c.x, c.z); this.se('fan', c.x, c.z, .7); FX.burst(c.x, 1, c.z, 22, { col: ['#ffd23f', '#ffffff', '#ff9ad0'], sp: 3.4, up: 4.4, k: 3, s: .24, life: .9, g: 5 }); FX.ring(c.x, 0, c.z, 2.4, '#ffd23f'); if (!this.mineOK()) return;
    const a = this.A[this.me], S = a.S, f = this.fl, R0 = this.R, ar = this.mp, q = c.k === 'b' ? 2 : 1, n = c.k === 'b' ? 2 + (Math.random() < .5 ? 1 : 0) : 1 + (Math.random() < .38 * S.lu ? 1 : 0); for (let j = 0; j < n; j++) this.drop(c.x, c.z, { k: 'i', it: DN.rnd(R0, q, f) }); this.coins(c.x, c.z, (c.k === 'b' ? 34 : 13) * rr(.8, 1.3)); if (Math.random() < .5) this.drop(c.x, c.z, { k: 'f' });
    if (c.k === 'b' && this.fc1 === f) { /* はじめての クリア: すごい物を 1つ */ this.fc1 = 0; const k = U.pick(['w', 'w', 'a', 'c']); this.drop(c.x, c.z, { k: 'i', it: DN.mk(k, a.wt, R0 + rr(.4, 1.4), 3) }); H.banner('はじめての クリア！ すごい物が 出た', 'good sub', 2400); }
    const u = SV.uq(ar * 5 + (c.k === 'b' ? 4 : 3), R0, f, S.lu); if (u) this.drop(c.x, c.z, { k: 'i', it: u });
  }
  /* 自分の 持ち物に入れて よいか(映像・見ている人は だめ) */
  mineOK() { return !this.demo && !!this.A[this.me] && this.isMe(this.me); }
  /* ---------- 落ちる物(自分にだけ 見える) ---------- */
  drop(x, z, o) { const an = Math.random() * U.TAU, v = rr(1.2, 2.6); this.dr.push(Object.assign({ x, z, y: .6, vx: Math.sin(an) * v, vz: Math.cos(an) * v, vy: rr(4, 5.6), t: 0, r: Math.random() * 6 }, o)); if (o.k === 'i' && o.it.r >= 3) { A.play(o.it.r > 3 ? 'rare' : 'kira'); if (o.it.r > 3) { H.vib([60, 40, 60, 40, 160]); R.shake(.3); } } }
  coins(x, z, k) { const S = this.A[this.me].S, v = Math.max(1, Math.round(k * 1.6 * DN.TU.gd * Math.pow(1.08, this.R - 1) * S.gd)), n = cl(Math.round(k / 2), 1, 7); for (let i = 0; i < n; i++) this.drop(x, z, { k: 'g', v: Math.max(1, Math.round(v / n)) }); }
  pick(d) {
    const a = this.A[this.me]; if (d.k === 'g') { this.gg += d.v; SV.gold(d.v); this.ck = this.ckT > this.simT ? Math.min(10, (this.ck || 0) + 1) : 1; this.ckT = this.simT + .8; if (A.chain) A.chain(this.ck); this.nk = -1; } else if (d.k === 'f') { const sn = a.S.ef.snack; this.heal(a, a.mhp * HV * (sn ? 2 : 1)); if (sn) a.bf = Math.max(a.bf, 10); A.play('yum'); } else if (d.k === 'm') { this.heal(a, a.mhp * .12); A.play('yum'); }
    else { const it = d.it, sold = SV.add(it); this.got.push(it); if (this.gotUI) this.gotUI(it, sold); if (it.r > 3) { A.play('win'); this.emit(a.s, 'rg', it.u); FX.confetti(a.x, 2, a.z, 40, 2, 8); H.banner('『' + DN.itN(it) + '』を 手に入れた！', 'good', 3200); } else A.play('coin'); }
  }
  on_rg(s, [u], loc) { if (loc) return; const a = this.A[s]; H.banner(this.nm(s) + 'が 『' + DN.UQ[u].n + '』を 手に入れた！', 'good sub', 2600); A.play('cheer', .6); FX.confetti(a.x, 2, a.z, 24, 2, 7); }
  gain(xp) { if (!this.mineOK()) return; xp = Math.max(1, Math.round(xp)); this.gx += xp; const up = SV.xp(xp); this.nk = -1; if (up) { const a = this.A[this.me]; this.reS(a); a.hp = a.mhp; this.emit(a.s, 'lu', a.S.L); } }
  on_lu(s, [L]) { const a = this.A[s]; a.lv = L; FX.ring(a.x, 0, a.z, 2.2, '#ffd23f'); FX.burst(a.x, .6, a.z, 18, { col: ['#ffd23f', '#ffffff'], sp: 2.6, up: 4, k: 3, s: .24, life: .9, g: 1 }); FX.pop(a.x, 2.7, a.z, 'レベル ' + L + '！', '#ffd23f', 1.1); if (this.near(s)) A.play('fan'); }

  /* ---------- 出来事(絵と音) ---------- */
  on_at(s, [c, q], loc) { const a = this.A[s]; if (!loc) { a.st = 1; a.tm = 0; a.c = c; a.at = q; a.hh = 0; } this.se(a.wt === 2 ? 'yumi' : a.wt === 3 ? 'magic' : 'whoosh', a.x, a.z, this.near(s) ? .7 : .25); a.swT = this.simT; }
  on_rl(s, [d]) { const a = this.A[s]; if (!a.mine) { a.st = 2; a.rl = 0; a.tm = 0; a.rd = d; a.dir = d; } FX.dust(a.x, 0, a.z); if (this.near(s)) A.play('dash'); }
  on_sk(s, [q, x, z], loc) {
    const a = this.A[s], w = a.wt; if (!loc) { a.st = 4; a.tm = 0; a.at = q; a.dir = q; a.sx = x; a.sz = z; a.hh = 0; if (w === 2 || w === 5) this.fx.push({ k: w === 2 ? 'rain' : 'tor', s, x, z, a: q, t: -.22, T: w === 2 ? 2 : 2.9, n: 0 }); } this.se(['slash', 'jump', 'yumi', 'kira', 'slash', 'fire'][w], a.x, a.z); if (this.near(s)) H.vib(25); if (this.near(s) || this.W.o[s] === 'h') FX.pop(a.x, 2.6, a.z, DN.WT[w].S.n, this.col(s), .85);
    if (w === 3) { this.later(.22, () => { FX.ring(a.x, 0, a.z, 5.4, '#7dffa0', .8); for (let i = 0; i < 26; i++) { const an = Math.random() * 6.28, d = Math.sqrt(Math.random()) * 5; FX.add({ x: a.x + Math.sin(an) * d, y: .1, z: a.z + Math.cos(an) * d, vy: rr(1, 2.4), life: rr(.6, 1.2), s0: .2, s1: .03, col: i % 3 ? '#7dffa0' : '#ffffff', k: 3, add: 1 }); } }); for (const k of this.slots) { const b = this.A[k]; if (b.mine) this.later(.24, () => { if (this.up(b) && Math.hypot(b.x - a.x, b.z - a.z) < 5.6) { this.heal(b, b.mhp * .35); b.bf = 6; b.dT = 0; } }); } }
  }
  on_bl(s, [x, z, r, k]) { const c = this.col(s); FX.ring(x, 0, z, r, k === 'sw' ? '#7fe0ff' : '#ffb04a', .45); FX.ring(x, 0, z, r * .66, '#ffffff', .35); if (k !== 'sw') { FX.smoke(x, .1, z, k === 'gq' ? 14 : 7, '#cbb9a4', .9); this.se('boom', x, z, .8); if (this.dz(x, z) < 12) R.shake(k === 'gq' ? .42 : .22); for (let i = 0; i < 12; i++) { const a = i / 12 * U.TAU; FX.burst(x + Math.sin(a) * r * .7, .1, z + Math.cos(a) * r * .7, 2, { col: ['#a48c74', c], sp: 2, up: 3.4, k: 1, s: .22, life: .5, g: 9 }); } } }
  on_sr(s, [x, z]) { this.fx.push({ k: 'star', s, x, z, t: 0, T: .55 }); this.later(.55, () => { FX.explode(x, .4, z, .9); FX.ring(x, 0, z, 2.9, '#ffe14a', .5); FX.burst(x, .6, z, 16, { col: ['#ffe14a', '#ffffff'], sp: 6, k: 3, s: .3, life: .6, g: 4 }); this.se('boom', x, z); if (this.dz(x, z) < 12) R.shake(.25); }); }
  on_au(s, [q], loc) { const a = this.A[s]; if (!loc) this.throw(a, q, { v: 17, r: .3, len: 11, m: 0, k: 'au', hm: 2 }); this.se('pew', a.x, a.z, .35); }
  on_fo(s, [q], loc) { const a = this.A[s]; if (!loc) for (let i = -1; i <= 1; i++) this.throw(a, q + i * .9, { v: 9.5, r: .34, len: 14, m: 0, k: 'fo', hm: 6 }); this.se('fire', a.x, a.z, .3); }
  /* いかり・鐘の すいよせ / かげの 2回目 / 伝わる かみなり / 竜 / 時間が 止まる */
  on_pl(s, [x, z]) { FX.ring(x, 0, z, 5.6, '#8fd0ff', .28); for (let i = 0; i < 16; i++) { const g = i / 16 * U.TAU; FX.add({ x: x + Math.sin(g) * 5.4, y: .3, z: z + Math.cos(g) * 5.4, vx: -Math.sin(g) * 17, vz: -Math.cos(g) * 17, life: .28, s0: .26, s1: .05, col: '#cfeaff', k: 1 }); } this.se('whoosh', x, z, .7); }
  on_ec(s, [q, r]) { const a = this.A[s]; this.fx.push({ k: 'ecs', s, x: a.x, z: a.z, a: q, r, t: -.14, T: .22 }); }
  on_zp(s, [L]) { this.fx.push({ k: 'zap', s, L, x: L[0], z: L[1], t: 0, T: .24 }); this.se('zap', L[0], L[1], .5); }
  on_dg(s, [q], loc) { const a = this.A[s]; if (!loc) this.throw(a, q, { v: 12, r: 1.15, len: 15, pc: 1, m: 0, k: 'dr' }); this.se('fire', a.x, a.z, .9); if (this.near(s)) R.shake(.2); }
  on_ts(s) { const a = this.A[s]; FX.ring(a.x, 0, a.z, 14, '#ffd88a', .8); FX.ring(a.x, 0, a.z, 7, '#ffffff', .5); FX.pop(a.x, 2.7, a.z, '時間よ 止まれ！', '#ffe08a', 1.1); this.se('gong', a.x, a.z, .7); for (const p of this.pj) if (p.f && Math.hypot(p.x - a.x, p.z - a.z) < 14) p.dd = 1; if (this.host) { for (const e of this.en) if (e.st < 4 && Math.hypot(e.x - a.x, e.z - a.z) < 14) { e.fz = e.el ? 1.8 : 3; e.fi = 5; if (e.st === 2) { e.st = 1; e.cd = 1; } } if (this.W.b && this.W.b.h > 0) this.bn = Math.max(this.bn || 0, this.simT + 2); } }
  on_gu(s) { const a = this.A[s]; FX.ring(a.x, .6, a.z, 1.5, '#9fe8ff'); FX.burst(a.x, 1, a.z, 14, { col: ['#9fe8ff', '#ffffff'], sp: 4, k: 3, s: .22, life: .5, g: 4 }); FX.pop(a.x, 2.4, a.z, 'ふせいだ！', '#9fe8ff', .9); this.se('parry', a.x, a.z, .9); }
  on_hu(s, [d, dn], loc) { const a = this.A[s]; FX.hit(a.x, 1, a.z, '#ff4a3a'); if (!loc) { a.inv = .5; if (dn) { a.st = 3; a.tm = 0; a.rv = 0; } } if (this.near(s)) { A.play('ouch'); R.shake(.2); H.vib(60); FX.pop(a.x, 2.2, a.z, '-' + DN.nf(d), '#ff6a5a', .85); if (dn) H.banner(this.slots.length > 1 ? 'たおれた… なかまを まとう' : 'たおれた…', 'bad', 1700); } else this.se('hit', a.x, a.z, .4); if (dn) { a.dn++; FX.pop(a.x, 2.4, a.z, 'たすけて！', '#ff8d7e', 1); } }
  on_rv(s, [by], loc) { const a = this.A[s]; if (!loc) { a.st = 0; a.tm = 9; } a.inv = 2.2; FX.ring(a.x, 0, a.z, 1.9, '#7dffa0'); FX.burst(a.x, 1, a.z, 14, { col: ['#7dffa0', '#ffffff'], sp: 3, k: 3, s: .22, life: .6, g: -2 }); if (this.near(s)) { A.play('back'); H.banner(by === -2 ? '包帯の力で おきあがった！' : 'ふっかつ！', 'good sub', 1000); } if (by >= 0) { if (this.host) this.W.st[by][2]++; FX.pop(this.A[by].x, 2.5, this.A[by].z, 'ナイス！', this.col(by), .9); if (this.near(by)) A.play('ok'); } }
  on_mh(s, [x, z]) { if (this.mineOK()) this.drop(x, z, { k: 'm' }); void s; }
  on_bb(s) { if (this.host && this.W.bl < 5) this.W.bl++; const a = this.A[s]; FX.pop(a.x, 2.6, a.z, '🔔 すずが ふえた！', '#ffd23f', .9); A.play('ok'); }
  on_ht(s, [P, an, kb, x, z], loc) { const a = this.A[s]; for (let i = 0; i < P.length; i += 3) { const e = P[i] >= BID ? null : this.en.find(q => q.i === P[i]), d = P[i + 1]; if (e) { e.fl = 1; if (!loc || true) FX.hit(e.x, .9 + (e.y || 0), e.z, this.col(s)); const q = an < 90 ? an : Math.atan2(e.x - x, e.z - z); e.hq = q; if (this.host) this.harm(e, d, P[i + 2], q, kb / 10, s); else if (e.st !== 4) e.hp = Math.max(1, e.hp - d); } else if (P[i] >= BID && this.W.b) { const b = this.W.b; if (P[i] === BID) { this.hitF = 1; const q = this.bp(); FX.hit(q[0] + (a.x - q[0]) * .4 + rr(-.4, .4), 1.6 + rr(-.4, .6), q[1] + (a.z - q[1]) * .4, this.col(s)); } else { const c = b.cr[P[i] - BID - 1]; if (c) FX.hit(c[0], 1.1, c[1], '#9fe8ff'); } if (this.host) this.harmB(P[i], d, P[i + 2], s); } } }

  /* ---------- 毎回(すべての端末) ---------- */
  /* ボスの いまの場所 [x, z, 高さ]。とっしん・ジャンプは おわったあとも(一らんから 消えるまで) 着いた所に いる。つぎのが 始まったら そちらを つかう */
  bp(t = this.simT) { const b = this.W.b; if (!b) return [0, 0, 0]; let o = null; for (const q of b.q) { if (t < q[2] || (q[1] !== 'd' && q[1] !== 'j')) continue; const u = t - q[2] - q[3], p = q[5], T = Math.min(.85, q[3]), k = q[1] === 'd' ? cl(u / q[4], 0, 1) : cl((u + T) / T, 0, 1); o = [U.lerp(p[0], p[2], k), U.lerp(p[1], p[3], k), q[1] === 'j' && k < 1 ? Math.sin(k * PI) * 6 : 0]; } if (o) return o; const m = b.mv, k = m[5] > m[4] ? cl((t - m[4]) / (m[5] - m[4]), 0, 1) : 1; return [U.lerp(m[0], m[2], k), U.lerp(m[1], m[3], k), 0]; }
  stun(t = this.simT) { const b = this.W.b; return !!b && b.st > t; }
  wu(e, q) { return q.w * (1 - Math.min(.22, this.fl * .011)) * (e.el ? .92 : 1); }
  /* 攻撃中の 敵の いまの場所 */
  ePos(e, t) { const q = DN.MT[e.k].A[e.ak]; if (!q) return; const u = t - e.t0 - this.wu(e, q); e.y = 0; if (q.k === 'd') { const k = cl(u / q.d, 0, 1); e.x = U.lerp(e.ax, e.tx, k); e.z = U.lerp(e.az, e.tz, k); } else if (q.k === 'j') { const k = cl((u + .42) / .42, 0, 1); e.x = U.lerp(e.ax, e.tx, k); e.z = U.lerp(e.az, e.tz, k); e.y = Math.sin(k * PI) * 1.7; } else if (q.go) { const k = cl(u / q.d, 0, 1), d = Math.hypot(e.tx - e.ax, e.tz - e.az) || 1, L = Math.max(0, d - 1); e.x = e.ax + (e.tx - e.ax) / d * L * k; e.z = e.az + (e.tz - e.az) / d * L * k; } else { e.x = e.ax; e.z = e.az; } }
  /* ねらえる相手の 一らん */
  tgs() { const o = [], b = this.W.b; for (const e of this.en) if (e.st < 4 && !(e.st === 0 && e.tm < .45)) o.push({ i: e.i, x: e.x, z: e.z, y: e.y || 0, r: DN.MT[e.k].r * (e.el ? 1.35 : 1), e }); if (b && b.h > 0 && this.simT > b.t0 + 2) { const p = this.bp(), sh = b.cr.some(c => c[2] > 0); if (p[2] < 2.4) o.push({ i: BID, x: p[0], z: p[1], y: 0, r: DN.BT[this.mp].r, b: 1, no: sh }); if (sh) b.cr.forEach((c, i) => { if (c[2] > 0) o.push({ i: BID + 1 + i, x: c[0], z: c[1], y: 0, r: .75, c: 1 }); }); } return o; }
  local(h, live) {
    const t = this.simT, W = this.W, D = this.D; if (W.fn !== this.fn) this.load();
    for (let i = this.sh.length - 1; i >= 0; i--) { const q = this.sh[i]; q.t -= h; if (q.t <= 0) { this.sh.splice(i, 1); q.f(); } } this.hitF = Math.max(0, (this.hitF || 0) - h * 7);
    for (const s of this.slots) { const a = this.A[s]; if (a.mine) continue; a.tm += h; a.inv = Math.max(0, a.inv - h); if (a.st === 2) { a.rl += h; if (a.rl > .32) a.st = 0; } if (a.st === 4) { if (a.wt === 1) a.y = Math.sin(cl(a.tm / .46, 0, 1) * PI) * 2; if (a.tm > SK[a.wt]) a.st = 0; } if (a.st === 1) { const T = DN.WT[a.wt], C = T.C[a.c % T.C.length]; if (!a.hh && a.tm >= C.h && C.p && a.S0) { a.hh = 1; const S = a.S; a.S = a.S0; this.shoot(a, a.at, C); a.S = S; } if (!a.hh && a.tm >= C.h && !C.p && a.S0) { a.hh = 1; if (a.c === T.C.length - 1 && a.S0.ef.wave) this.throw(a, a.at, { v: 15, r: .95, len: 9.5, pc: 1, m: 0, k: 'wv' }); } if (a.tm > C.t) a.st = 0; } a.ri = DN.inRoom(D, a.x, a.z, .2); }
    /* 敵 */ for (let i = this.en.length - 1; i >= 0; i--) { const e = this.en[i]; e.tm += h; e.fl = Math.max(0, (e.fl || 0) - h * 7); if (!this.host) { if (e.st === 2) this.ePos(e, t); else if (e.gx !== undefined) { const x = e.x, z = e.z; e.x = U.damp(e.x, e.gx, 11, h); e.z = U.damp(e.z, e.gz, 11, h); e.y = 0; e.vx = (e.x - x) / h; e.vz = (e.z - z) / h; } if (e.gd1 !== undefined) e.dir = U.angDamp(e.dir, e.gd1, 14, h); } if (e.st === 2) this.eFx(e, t); if (e.st >= 4) { if (!e.dead) { e.dead = 1; e.tm = 0; if (e.st === 4) this.die(e); else FX.smoke(e.x, .5, e.z, 6, '#ffe9a8', .7); } if (e.tm > .6) this.en.splice(i, 1); } }
    this.T = this.tgs(); if (this.away && !this.host) this.thr(t); this.pjStep(h, t); this.fxStep(h); this.dropStep(h); if (W.b) this.bFx(t); if (live) this.watch(t);
  }
  /* とぶ物を うごかす */
  pjStep(h, t) {
    for (let i = this.pj.length - 1; i >= 0; i--) {
      const p = this.pj[i]; if (p.f) { /* 敵のたま: 時刻から 場所を 出すので どの端末でも 同じ */ const d = Math.max(0, t - p.t0) * p.v; p.x = p.x0 + Math.sin(p.a) * d; p.z = p.z0 + Math.cos(p.a) * d; p.d = d; if (d > p.len || p.dd) { this.pj.splice(i, 1); this.pop1(p); } continue; }
      p.t += h; const st = p.v * h; if (p.hm) { let b = null, bd = 7; for (const e of this.T) { if (p.hs.includes(e.i)) continue; const d = Math.hypot(e.x - p.x, e.z - p.z), w = Math.abs(U.wrap(Math.atan2(e.x - p.x, e.z - p.z) - p.a)); if (w < 1.7 && d + w * 2 < bd) { bd = d + w * 2; b = e; } } if (b) p.a = U.angDamp(p.a, Math.atan2(b.x - p.x, b.z - p.z), p.hm, h); }
      if (p.bk && p.d > p.len * .5) { const a = this.A[p.s]; p.back = 1; p.a = Math.atan2(a.x - p.x, a.z - p.z); if (p.d > p.len * .55 && !p.b2) { p.b2 = 1; p.hs = []; } if (Math.hypot(a.x - p.x, a.z - p.z) < .8 || p.t > 2.4) { this.pj.splice(i, 1); continue; } } p.x += Math.sin(p.a) * st; p.z += Math.cos(p.a) * st; p.d += st; let end = !p.bk && p.d > p.len; if (!p.back && DN.sdL(this.D.P, p.x, p.z) > -.05) { if (p.bk) p.d = Math.max(p.d, p.len * .51); else end = true; } let hitn = false;
      for (const e of this.T) { if (p.hs.includes(e.i) || Math.hypot(e.x - p.x, e.z - p.z) > p.r + e.r) continue; p.hs.push(e.i); hitn = true; if (p.own) { const a = this.A[p.s]; if (p.bm) this.hit(a, this.T.filter(q => Math.hypot(q.x - p.x, q.z - p.z) < p.bm + q.r), p.m, { a: null, x: p.x, z: p.z, kb: p.kb || 1.4 }); else this.hit(a, [e], p.m, { a: p.a, kb: p.kb || 1.4 }); } if (!p.pc) { if (p.ric > 0) { /* つぎの敵へ はねかえる */ p.ric--; let b = null, bd = 7.5; for (const n of this.T) { if (n.i === e.i || n.no) continue; const d = Math.hypot(n.x - p.x, n.z - p.z) + (p.hs.includes(n.i) ? 3 : 0); if (d < bd) { bd = d; b = n; } } if (b) { p.hs = [e.i]; p.a = Math.atan2(b.x - p.x, b.z - p.z); p.d = 0; p.hm = 4; if (this.near(p.s)) A.play('kon', .35); break; } } end = true; break; } }
      if (p.own) this.pots(this.A[p.s], p.x, p.z, p.r); if (end) { this.pj.splice(i, 1); if (p.bm && hitn) { FX.ring(p.x, 0, p.z, p.bm * 1.1, p.k === 'ar' ? '#ffe14a' : '#bfa0ff', .32); FX.burst(p.x, .8, p.z, 10, { col: p.k === 'ar' ? ['#ffe14a', '#ff9a3a'] : ['#c9a0ff', '#ffffff'], sp: 4, k: 3, s: .24, life: .4, g: 0 }); this.se('hit', p.x, p.z, .4); } else this.pop1(p); }
    }
  }
  pop1(p) { FX.burst(p.x, .8, p.z, 4, { col: p.f ? [p.c || '#ff9a5a', '#ffffff'] : '#ffffff', sp: 2.4, k: 3, s: .16, life: .3, g: 2 }); }
  /* 矢の雨・竜まき */
  fxStep(h) {
    for (let i = this.fx.length - 1; i >= 0; i--) { const q = this.fx[i], a = this.A[q.s]; q.t += h; if (q.t >= q.T) { this.fx.splice(i, 1); continue; } if (q.t < 0) continue; if (q.k === 'tor') { q.x += Math.sin(q.a) * 1.5 * h; q.z += Math.cos(q.a) * 1.5 * h; if (this.host) for (const e of this.en) { if (e.st >= 4 || e.st === 0) continue; const dx = q.x - e.x, dz = q.z - e.z, d = Math.hypot(dx, dz); if (d < 4.4 && d > .3 && !(e.st === 2 && DN.MT[e.k].ms > 2.8)) { const v = 5.5 / DN.MT[e.k].ms * h / d; e.x += dx * v; e.z += dz * v; if (e.st === 2) { e.st = 1; e.cd = .5; } } } }
      if (q.own && a && (q.k === 'rain' || q.k === 'tor') && q.t >= q.n * .25 + .1) { q.n++; const r = q.k === 'rain' ? 3 : 2.5, L = this.T.filter(e => Math.hypot(e.x - q.x, e.z - q.z) < r + e.r); if (L.length) this.hit(a, L, q.k === 'rain' ? .92 : .66, { a: null, x: q.x, z: q.z, kb: 0 }); this.pots(a, q.x, q.z, r); } }
  }
  /* 落ちている物 */
  dropStep(h) {
    const a = this.A[this.me]; if (!this.dr.length) return; if (!a || this.demo) { this.dr.length = 0; return; } const all = this.W.nx > 0 || this.magT > this.simT; for (let i = this.dr.length - 1; i >= 0; i--) { const d = this.dr[i]; d.t += h; if (!d.fly) { d.vy -= 15 * h; d.x += d.vx * h; d.z += d.vz * h; d.y += d.vy * h; if (d.y < .28) { d.y = .28; d.vy *= -.35; d.vx *= .5; d.vz *= .5; } DN.keep(this.D.P, d, .5); }
      const dx = a.x - d.x, dz = a.z - d.z, l = Math.hypot(dx, dz); if (d.t > .55 && a.st !== 3 && (d.fly || all || l < (d.k === 'g' ? 3.4 : d.k === 'i' ? 2 : 2.2)) && (d.k === 'g' || d.k === 'i' || a.hp < a.mhp || all || (d.k === 'f' && a.S.ef.snack && a.bf < 2))) { d.fly = (d.fly || 5) + h * 32; const v = Math.min(1, d.fly * h / Math.max(.01, l)); d.x += dx * v; d.z += dz * v; d.y += (.9 - d.y) * v; if (l < .7) { this.dr.splice(i, 1); this.pick(d); continue; } } if (d.t > 60 && d.k !== 'i') this.dr.splice(i, 1); }
  }
  /* ようすの かわり目を 見つける(知らせが とどかなくても 気づける) */
  watch(t) {
    const W = this.W, D = this.D, F = this.foc(); W.r.forEach((q, i) => { if (this.rs[i] === q[0]) return; const o = this.rs[i], m = D.rm[i], nr = F.ri === i || this.dz(m.x, m.z) < 13; this.rs[i] = q[0]; if (q[0] === 1 && o !== 1) { if (nr) { A.play('gate'); if (m.k === 'M') { H.banner('つよい おばけが いる！', 'bad', 1500); A.play('siren', .7); } else if (m.k === 'P') H.banner('みんなで 光る板に のろう！', 'good', 2200); else if (m.k === 'G') H.banner('まんなかの 灯ろうを 守れ！', 'good', 2200); else if (m.k === 'Q') H.banner('こがねダヌキだ！ にげる前に たおせ！', 'good', 2000); else if (m.k === 'C') { H.banner('のろいの石を ぜんぶ こわせ！', 'bad', 2200); A.play('siren', .7); } else if (m.k === 'Z') { H.banner('よけきれ！ 上から 落ちてくるぞ！', 'bad', 2200); A.play('siren', .7); } } }
      else if (q[0] === 2 && o === 1) { this.magT = t + 2.2; if (nr) { A.play(m.k === 'B' ? 'gong' : 'chest'); if (m.k !== 'B') H.banner(m.k === 'G' && q[3] <= 0 ? '灯ろうが 消えてしまった…' : 'クリア！', m.k === 'G' && q[3] <= 0 ? 'bad' : 'good', 1100); } } });
    for (let i = 0; i < W.ch.length; i++) if (W.ch[i] !== this.cs[i]) { const o = this.cs[i]; this.cs[i] = W.ch[i]; if (W.ch[i] === '2') this.chest(i); else if (o === '0') { const c = D.ch[i]; FX.smoke(c.x, .3, c.z, 8, '#ffffff', .8); FX.ring(c.x, 0, c.z, 1.8, '#ffd23f'); this.se('kira', c.x, c.z); } } for (let i = 0; i < W.po.length; i++) if (W.po[i] === '1' && this.ps[i] !== '1') this.pot(i);
  }
  onW(o, w) { if (w.fn !== this.fn) { this.saved(this.fl); return; } if (o.b && w.b && o.b.h > 0 && w.b.h <= 0) this.saved(this.fl); }
  /* クリアした階を おぼえる */
  saved(f) { if (!this.mineOK()) return; const nw = DN.AR.map((_, i) => i).filter(i => !SV.open(i)); if (SV.clear(this.mp, f) && DN.isBoss(f)) this.fc1 = f; const op = nw.filter(i => SV.open(i)); if (op.length) this.later(4.6, () => { /* 名前の とちゅうで 行が かわらないように する */ H.banner(op.map(i => '『' + [...DN.AR[i].n.replace(/ /g, '\u00a0')].join('\u2060') + '』').join('\u200b') + 'が ひらいた！', 'good sub', 4200); A.play('fan'); }); }
  /* 敵が たおれた */
  die(e) {
    const M = DN.MT[e.k], c = e.el ? 1.5 : 1; FX.smoke(e.x, .6, e.z, e.el ? 12 : 6, '#ffffff', .7 * c); FX.burst(e.x, .9, e.z, e.el ? 18 : 9, { col: [DN.MC[e.k], '#ffffff'], sp: 4 * c, up: 2, k: 1, s: .2 * c, life: .5, g: 9 }); this.se(e.el ? 'big' : 'popb', e.x, e.z, .8); if (!this.mineOK()) return; const a = this.A[this.me], S = a.S, k = e.el ? 3.4 : 1, R0 = this.R; this.gain(M.xp * DN.TU.xp * k * Math.pow(DN.TU.xg, R0 - 1) + .5); this.coins(e.x, e.z, (e.k === DN.TANUKI ? 26 : M.c * 1.35) * k * rr(.7, 1.3)); if (S.ef.bear) this.heal(a, a.mhp * .02, 1); if (S.ef.rush && this.dz(e.x, e.z) < 11) { if (!(a.ru > 0) && this.near(a.s)) FX.ring(a.x, 0, a.z, 1.5, '#ffd86a'); a.ru = 4; }
    if (Math.random() < .05 * M.c + (e.el ? .3 : 0)) this.drop(e.x, e.z, { k: 'f' }); if (Math.random() < (e.k === DN.MIMIC || e.k === DN.TANUKI ? .8 : e.el ? .4 : DN.TU.it * M.c) * S.lu) this.drop(e.x, e.z, { k: 'i', it: DN.rnd(R0, e.el || e.k === DN.MIMIC || e.k === DN.TANUKI ? 1 : 0, this.fl) }); const j = DN.AR[this.mp].m.indexOf(e.k); if (j >= 0) { const u = SV.uq(this.mp * 5 + j, R0, this.fl, S.lu, e.el ? 4 : 1); if (u) this.drop(e.x, e.z, { k: 'i', it: u }); } const d = SV.load(); d.kl++;
  }
  /* 敵の攻撃が 出る瞬間 */
  eFx(e, t) {
    const q = DN.MT[e.k].A[e.ak]; if (!q || e.fd === e.an) return; const u = t - e.t0 - this.wu(e, q); if (u < 0) return; e.fd = e.an; if (u > .5) return; const M = DN.MT[e.k], c = DN.MC[e.k]; if (q.k === 'p') { const a0 = Math.atan2(e.tx - e.ax, e.tz - e.az), n = q.n + (e.el ? 2 : 0); for (let i = 0; i < n; i++) { const a = a0 + (n > 1 ? (i - (n - 1) / 2) * q.s / Math.max(1, q.n - 1) : 0); this.foe(e.ax + Math.sin(a) * .5, e.az + Math.cos(a) * .5, a, { v: q.v, r: q.r, len: q.len, t0: e.t0 + this.wu(e, q), f: this.eAt(e) * q.m, psn: q.psn, brn: q.brn, k: 'e' + e.k, c }); } this.se('pew', e.ax, e.az, .4); return; }
    const s = AT.of(e), p = s[1]; if (s[0] === 'c' || s[0] === 'j') { const o = s[0] === 'c' ? p[0] : [p[2], p[3], p[4]]; FX.ring(o[0], 0, o[1], o[2] * 1.1, c, .35); FX.burst(o[0], .3, o[1], 9, { col: [c, '#ffffff'], sp: 4.4, up: 2.6, k: 1, s: .24, life: .42, g: 9 }); this.se(q.qk || q.die ? 'boom' : 'drop', o[0], o[1], .6); if (q.qk && this.dz(o[0], o[1]) < 10) R.shake(.18); } else if (s[0] === 'f') { for (let i = -3; i <= 3; i++) FX.burst(p[0] + Math.sin(p[2] + i * p[3] / 3) * p[4] * .8, .5, p[1] + Math.cos(p[2] + i * p[3] / 3) * p[4] * .8, 1, { col: [c, '#ffffff'], sp: 2, k: 3, s: .3, life: .3, g: 0 }); e.sw = t; this.se(q.qk ? 'boom' : 'slash', e.x, e.z, .5); if (q.qk && this.dz(e.x, e.z) < 10) R.shake(.2); } else if (s[0] === 'l') { e.sw = t; this.se(q.beam ? 'beam' : 'whoosh', e.x, e.z, .6); } else this.se('dash', e.x, e.z, .5); void M;
  }
  /* 敵のたまを 出す(かべまでの長さは 形から) */
  foe(x, z, a, o) { let d = 0; const P = this.D.P, s = Math.sin(a), c = Math.cos(a); while (d < o.len && DN.sdL(P, x + s * d, z + c * d) < -.1) d += .4; this.pj.push(Object.assign({ x0: x, z0: z, x, z, a, d: 0 }, o, { len: d })); }
  /* ボスの攻撃の はじまり */
  bFx(t) {
    const b = this.W.b, c = DN.BT[this.mp].c; for (const q of b.q) { const u = t - q[2] - q[3], p = q[5]; if (q[1] === 'w') { const T = p[6]; for (let j = 0; j < T; j++) { const k = q[0] + '/' + j, tt = q[2] + q[3] + j * p[7]; if (t < tt || this.hq[k]) continue; this.hq[k] = 1; if (t - tt > .6) continue; for (let i = 0; i < p[3]; i++) { const a = p[2] + j * p[8] + (p[4] > 6 ? i / p[3] * U.TAU : (i - (p[3] - 1) / 2) * p[4] / Math.max(1, p[3] - 1)); this.foe(p[0] + Math.sin(a) * 1.4, p[1] + Math.cos(a) * 1.4, a, { v: p[5], r: .34, len: 22, t0: tt, f: this.bat() * .6, k: 'b' + this.mp, c }); } this.se('pew', p[0], p[1], .6); } continue; }
      if (u < 0 || this.hq[q[0]]) continue; this.hq[q[0]] = 1; if (u > .5) continue; const k = q[1]; if (k === 'c') { for (const o of p) { FX.burst(o[0], .5, o[1], 7, { col: [c, '#ffffff'], sp: 5, up: 3, k: 1, s: .3, life: .5, g: 9 }); FX.ring(o[0], 0, o[1], o[2] * 1.15, c, .35); } A.play('boom'); R.shake(.18); } else if (k === 'l') { for (const l of p) for (let i = 1; i < l[3] / 2.4; i++) FX.burst(l[0] + Math.sin(l[2]) * i * 2.4, .3, l[1] + Math.cos(l[2]) * i * 2.4, 3, { col: [c, '#ffffff'], sp: 3, up: 3, k: 1, s: .28, life: .45, g: 9 }); A.play('crack'); R.shake(.22); } else if (k === 'j') { FX.smoke(p[2], .2, p[3], 14, '#ffffff', 1); FX.ring(p[2], 0, p[3], p[4] * 1.1, c, .4); A.play('boom'); R.shake(.5); H.vib(50); } else if (k === 'd') { A.play('dash'); R.shake(.15); } else if (k === 'f') A.play('fire'); else if (k === 'n') { A.play('boom'); R.shake(.45); H.vib(40); for (let i = 0; i < 26; i++) { const a = i / 26 * U.TAU, d = p[2] + 1 + (i % 3) * 2.4, x = p[0] + Math.sin(a) * d, z = p[1] + Math.cos(a) * d; if (Math.hypot(x - p[3], z - p[4]) < p[5]) FX.burst(x, .3, z, 2, { col: [c, '#ffffff'], sp: 4, up: 4, k: 1, s: .3, life: .5, g: 9 }); } } else if (k === 'r') { A.play('drop'); R.shake(.2); } else if (k === 's') A.play('beam'); }
  }
  hon_bi() { const B = DN.BT[this.mp]; H.banner(B.n + ' あらわる！', 'bad', 2400); A.play('siren'); A.music('boss'); }
  hon_ph([n]) { H.banner(n > 1 ? DN.BT[this.mp].n + 'が 本気になった！' : '守りの石を こわせ！', 'bad', 2000); A.play('siren'); R.shake(.4); }
  hon_sb() { H.banner('守りが やぶれた！ いまだ！', 'good', 1900); A.play('fan'); R.shake(.5); const p = this.bp(); FX.explode(p[0], 2, p[1], 1.4); }
  hon_bd() { const p = this.bp(), B = DN.BT[this.mp]; this.dead = this.simT; H.banner(B.n + 'を たおした！', 'good', 2800); A.play('gong'); A.play('cheer'); A.music('result'); R.shake(.8); H.vib([80, 40, 80, 40, 200]); FX.firework(p[0], 3, p[1], '#ffd23f', 1.6, 40); FX.confetti(p[0], 3, p[1], 60, 5, 9); this.saved(this.fl); this.gain(DN.BT[this.mp].hp * .045 * Math.pow(DN.GH, this.R - 1)); }
  hon_be([n]) { for (const s of this.slots) { const a = this.A[s]; if (a.mine && a.st === 3) { a.st = 0; a.tm = 9; a.hp = Math.round(a.mhp * .6); a.inv = 3; a.rv = 0; a.dT = 0; } FX.ring(a.x, 0, a.z, 2, '#ffd23f'); FX.burst(a.x, 1, a.z, 12, { col: ['#ffd23f', '#ffffff'], sp: 3, k: 3, s: .24, life: .7, g: -1 }); } H.banner('🔔 すずの音で みんな おきあがった！ のこり ' + n, 'good', 2600); A.play('gong'); A.play('back'); }
}
DN.G = DanG; DN.K = { RV, FT, BHP, BID, SK };
/* 敵の色(こなごなになる時・たま) */
DN.MC = ['#6fdc7a', '#7a5ac8', '#9a948c', '#e86a8a', '#ffc93c', '#c98a4a', '#e8f6ff', '#9fe8ff', '#8fc8f0', '#efe4c8', '#b06ad0', '#d8a05a', '#ff8a3a', '#e84a3a', '#c8562e', '#5a4a8a', '#c0506a', '#b8443a', '#c98d52', '#ffd23f']; DN.MT.forEach((m, i) => { if (m.mc) DN.MC[i] = m.mc; });
})();
