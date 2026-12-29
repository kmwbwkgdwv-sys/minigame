/* hide.js — 「かくれんぼ」の なかま 共通の土台(広いマップは js/wide)
 *
 *  W.rd = { n:何回戦, p:0かくれる時間 1さがす時間 2けっか, t:その時間の はじまり, k:点をつけた回数 }  W.out[s]=見つかった人(1)
 *  鬼の組は sets[n]。2対2は チームで交代、個人戦は 2人ずつ(o.on=1 なら 1人ずつ)交代
 *  a.in=入っている かくれ場所の番号(-1=外)  a.k=へんしん中の物の番号  a.dz=くらくらの のこり時間  a.cv=草むらに しゃがんでいて 見えない
 *  HM 秒まで かくれ場所に 入れる種目は spotPre / spotA / caught を使う(缶けり・ふえおに・ケイドロ)
 *  住人(npc)は リーダーの端末が動かして、居場所を 短い文字にして配る */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Input: I, Layout: L } = TW, WD = TW.Wide, at = R.at, cl = U.clamp, PI = Math.PI, TAU = U.TAU, NO = TW.NOIN, W1 = '#ffffff', N0 = { r: 0 };
/* 足の速さ。逃げる人は 鬼より おそい。ダッシュを ぜんぶ 使っても 平らな所では 追いつかれる(ならすと 逃げ 5.1 / 鬼 6.4)。にげきるには かくれる・まがる・見えなくなる */
const SP = 5.2, OSP = 5.9, RSP = 4.9, DK = [1.42, 1.5], DTM = [.85, 1.05], DCD = [8, 6];
const AB = (() => { let s = ''; for (let i = 35; i < 127; i++) if (i !== 92) s += String.fromCharCode(i); return s; })(), NB = AB.length, e2 = v => { const n = cl(Math.round(v * (NB * NB - 1)), 0, NB * NB - 1); return AB[Math.floor(n / NB)] + AB[n % NB]; }, d2 = (s, i) => (AB.indexOf(s[i]) * NB + AB.indexOf(s[i + 1])) / (NB * NB - 1);

class Hide extends WD.Game {
  init() {
    const o = this.o = this.cfg.opt || {}, W = this.W; this.world(this.map, 11 + (this.cfg.seed % 3) * 7); const D = this.wd; this.C = D.pt.can || D.sp[0][0]; this.sets = this.roles(o); this.RN = this.sets.length; this.T = Object.assign({ h: 12, s: 60, r: 3.6 }, this.times(o)); Object.assign(W, { rd: { n: 0, p: 0, t: 0, k: 0 }, out: [0, 0, 0, 0] }); this.npc = [];
    this.slots.forEach(s => { Object.assign(this.A[s], { rn: -1, in: -1, ds: 0, dc: 0, cd: 0, cd2: 0, sw: -9, dz: 0, k: -1, shv: 0, rm: 0, go: false, hT: 0, no: -1, noT: 0, cv: false }); }); this.dur = this.RN * (this.T.h + this.T.s + this.T.r) + 30; this.danger = 0; this.lbl = ''; this.setup(D, W, o); this.slots.forEach(s => this.enter(this.A[s])); this.mkHud(); this.fixY = false;
  }
  setup() {} times() { return {}; } onSeek() {} play() {} done() { return false; } bonus() {} reset() {}
  roles(o) {
    const S = this.slots.slice(), r = U.rng(this.cfg.seed ^ 77); if (this.solo) return [[]]; if (this.team) { const t = this.demo ? 1 : this.cfg.seed & 1, T = k => S.filter(s => this.cfg.tm[s] === k); return [T(t), T(1 - t)]; }
    if (this.demo) return [[2, 3], [0, 1]]; r.shuffle(S); if (S.length < 4 || +o.on === 1) return S.map(s => [s]); return [S.slice(0, 2), S.slice(2)];
  }
  oni(s) { return this.sets[this.W.rd.n].includes(s) || !!(this.W.nw && this.W.nw[s]); }
  /* にげる側で まだ つかまっていない人 */
  alive(s) { return !this.oni(s) && !this.W.out[s]; }
  onis() { return this.slots.filter(s => this.oni(s)); }
  hiders() { return this.slots.filter(s => !this.oni(s)); }
  left() { return this.hiders().filter(s => !this.W.out[s]); }
  phT() { return this.simT - this.W.rd.t; }
  remain() { const q = this.W.rd; return Math.max(0, [this.T.h, this.T.s, this.T.r][q.p] - this.phT()); }

  /* ---------- 1回戦ごとの はじめ ---------- */
  enter(a) {
    const n = this.W.rd.n, L0 = this.slots, i = L0.indexOf(a.s), an = i / L0.length * TAU + .6; a.rn = n; Object.assign(a, { in: -1, ds: 0, dc: 0, cd: .3, cd2: 2, dz: 0, k: -1, cr: false, shv: 0, rm: 0, sw: -9, stun: 0, hT: 0, no: -1, noT: 0 }); const o = this.oni(a.s), p = this.startAt(a, o, an); this.place(a, p[0], p[1], 0, p[2]); this.brain[a.s] = {}; if (this.isMe(a.s)) { this.cy = p[2]; this.cp = .3; this.wsl = undefined; }
  }
  startAt(a, o, an) { const r = o ? 1.1 : 2.6; return [this.C[0] + Math.sin(an) * r, this.C[1] + Math.cos(an) * r, an]; }

  /* ---------- 動き ---------- */
  step(a, inp, h, live) {
    const W = this.W, q = W.rd; if (a.rn !== q.n) this.enter(a); a.ds -= h; a.dc -= h; a.cd -= h; a.cd2 -= h; if (a.dz > 0) a.dz -= h; if (!live) { this.move(a, NO, h, false); return; }
    if (this.pre && this.pre(a, inp, h)) return; const oni = this.oni(a.s), fz = this.frozen(a, oni);
    if (a.in >= 0) { const s = this.wd.spots[a.in]; a.x = s.x; a.z = s.z; a.y = 0; a.vx = a.vy = a.vz = a.wx = a.wz = 0; a.go = false; if (!fz) this.inside1(a, inp, h, s); return; }
    if (inp.bp && !fz && this.canCr) a.cr = !a.cr; const sp = this.speed(a, oni) * (a.ds > 0 ? DK[oni || this.chase === false ? 1 : 0] : 1); this.move(a, fz || a.dz > 0 || a.rm > 0 ? NO : inp, h, !fz && a.dz <= 0 && a.rm <= 0, { sp, nj: a.nj }); this.bump(a); if (!fz && a.dz <= 0) this.act1(a, inp, h, oni);
  }
  frozen(a, oni) { const p = this.W.rd.p; return p === 2 || (p === 0 && oni); }
  /* chase=false の種目(宝かくし)は みんな 同じ速さ */
  speed(a, oni) { return (this.chase === false ? SP : oni ? OSP : RSP) * (this.W.o[a.s] === 'b' ? (oni ? [.92, .97, 1] : [.86, .94, 1])[this.lv < 0 ? 1 : this.lv] : 1); }
  act1() {} inside1(a, inp) { if (inp.ap || inp.cp || Math.hypot(inp.x, inp.y) > .9) this.leave(a); }
  /* ダッシュ */
  dash(a) { if (a.dc > 0) return false; const k = this.oni(a.s) || this.chase === false ? 1 : 0; a.ds = DTM[k]; a.dc = DCD[k]; a.cr = false; this.emit(a.s, 'ds'); return true; }
  on_ds(s) { const a = this.A[s]; if (!a.mine) a.ds = DTM[this.oni(s) || this.chase === false ? 1 : 0]; this.sfx(a.x, a.z, 'dash', .8, 16); FX.smoke(a.x, a.y + .1, a.z, 4, W1, .4); }
  /* 人や へんしんした物に ぶつかる */
  bump(a) { for (const s of this.slots) { const b = this.A[s]; if (b === a || b.in >= 0 || Math.abs(b.y - a.y) > 1.2 || this.ghosty(b) || this.ghosty(a)) continue; const X = a.x - b.x, Z = a.z - b.z, d = Math.hypot(X, Z), pr = b.k >= 0, m = pr ? .36 + this.prK(b.k).r : .68; if (d < m && d > .01) { const p = (m - d) * (pr ? 1 : .5); a.x += X / d * p; a.z += Z / d * p; } } }
  ghosty(a) { return !!this.W.out[a.s] && this.outGhost; }
  prK(k) { return WD.PR[Hide.PK[k]]; }

  /* ---------- かくれ場所 ---------- */
  spotNear(a, r = 1.05) { let b = null, bd = 1e9; for (const q of this.wd.spots) { const d = Math.min(Math.hypot(a.x - q.ex, a.z - q.ez), Math.hypot(a.x - q.x, a.z - q.z) - q.r); if (d < r && d < bd) { bd = d; b = q; } } return b; }
  whoIn(i) { return this.slots.filter(s => this.A[s].in === i); }
  getIn(a, q) { a.in = q.i; a.cr = false; a.x = q.x; a.z = q.z; a.y = 0; a.gr = true; this.emit(a.s, 'in', q.i); }
  leave(a, q = this.wd.spots[a.in]) { if (a.in < 0) return; a.in = -1; a.no = q.i; a.noT = Math.max(a.noT || 0, 1.4); this.place(a, q.ex, q.ez, 0, q.f); this.emit(a.s, 'ot', q.i); }
  on_in(s, [i]) { const q = this.wd.spots[i]; if (!q) return; this.sfx(q.x, q.z, 'gasa', .8, 14); if (this.quietIn) return; FX.smoke(q.ex, .4, q.ez, 5, W1, .4); }
  on_ot(s, [i]) { const q = this.wd.spots[i]; if (!q) return; this.sfx(q.x, q.z, 'gasa', .8, 14); FX.smoke(q.ex, .5, q.ez, 5, W1, .45); }

  /* 参加者が 入って かくれる。HM秒で あつくなって 出る。出た所へは 8秒 もどれない */
  spotPre(a, h) {
    if (a.noT > 0) a.noT -= h; else a.no = -1; if (a.in >= 0) { a.hT += h; const l = this.HM - a.hT, W = this.W; if (this.isMe(a.s) && l < 3 && Math.floor(l * 2) !== Math.floor((l + h) * 2)) A.at('tick', .8); if (l < 0 || this.oni(a.s) || W.out[a.s] || (W.mk && W.mk[a.s])) { a.no = a.in; a.noT = 8; this.leave(a); if (l < 0 && this.isMe(a.s)) H.log('あつい！ もう がまんできない'); } } else a.hT = Math.max(0, a.hT - h * .8); this.rum(a, h);
  }
  canIn(a, q) { return !!q && q.i !== a.no && a.hT < this.HM * .6; }
  /* A を かくれ場所に つかったら true */
  spotA(a, oni) { const q = this.spotNear(a); if (!q) return false; if (oni) { this.rumGo(a, q); return true; } if (!this.canIn(a, q)) return false; if (this.whoIn(q.i).length) { if (this.isMe(a.s)) { A.play('ng'); H.log('もう だれか 入っている！'); } } else this.getIn(a, q); return true; }
  spotCk(s, i) { const q = this.wd.spots[i]; if (!q) return; FX.smoke(q.ex, .5, q.ez, 5, W1, .45); if (!this.host || this.W.rd.p !== 1) return; const L0 = this.whoIn(i).filter(k => !this.oni(k)); for (const k of L0) this.caught(k, s); if (!L0.length && this.isMe(s)) FX.pop(q.x, 1.9, q.z, 'いない…', '#dfe6f4', .8); }
  caught() {}
  spotRing(F) { const q = this.spotNear(F), oni = this.oni(F.s); if (q && F.in < 0 && this.W.rd.p < 2 && !this.W.out[F.s] && (oni || this.canIn(F, q))) Mo.ring(q.x, .04, q.z, oni ? '#ff5148' : '#5fd0ff', q.r + .3 + Math.sin(R.t * 7) * .04, .95); }
  /* ボタンの名前: 近くに かくれ場所が あれば かわる */
  spotActs(F, oni) { if (F.in >= 0) return ['でる', null, null, 0, 0]; const q = this.spotNear(F), ok = q && (oni || this.canIn(F, q)); return [ok ? oni ? 'しらべる' : 'かくれる' : 'ダッシュ', F.cr ? '立つ' : 'しゃがむ', 'ジャンプ', ok ? 0 : F.dc, 0]; }
  /* CPU: 鬼に 見られていなければ 近くの かくれ場所か 草むらへ。 n=いちばん近い鬼 */
  dodge(a, b, o, n) {
    const t = this.simT, D = this.wd; if (n.d < 4.5) { b.dg = null; return null; } let g = b.dg; if (g && t > g.t) g = b.dg = null;
    if (!g) {
      if (t < (b.dN || 0)) return null; if (this.sees(n.o, a, 16, 1.4)) { b.dN = t + .7; return null; } let q = null, bd = 9; if (a.s !== undefined && a.hT < 3) for (const s of D.spots) { const d = Math.hypot(s.ex - a.x, s.ez - a.z); if (d < bd && s.i !== a.no && Math.hypot(s.ex - n.o.x, s.ez - n.o.z) > 5 && !this.whoIn(s.i).length) { bd = d; q = s; } }
      if (q) g = { sp: q, x: q.ex, z: q.ez, y: 0, t: t + 4 }; else if (this.canCr) { bd = 13; for (const s of D.gs) { const d = Math.max(0, Math.hypot(s.x - a.x, s.z - a.z) - Math.min(s.w, s.d) * .6); if (d < bd && Math.hypot(s.x - n.o.x, s.z - n.o.z) > d + 3) { const m = D.rndNear(s.x, s.z, Math.min(s.w, s.d) * .9, m => m.y < .3 && D.soft(m.x, m.z) === s.i); if (m) { bd = d; g = { gs: s.i, x: m.x, z: m.z, y: m.y, t: t + 5 }; } } } } if (!g) { b.dN = t + 1.2; return null; } b.dg = g;
    }
    if (g.sp) { if (this.spotNear(a) === g.sp) { b.dg = null; if (!this.canIn(a, g.sp) || this.whoIn(g.sp.i).length) return null; o.ap = true; return o; } } else if (D.soft(a.x, a.z) === g.gs && Math.hypot(a.x - g.x, a.z - g.z) < .8) { g.t = t + 1.5; if (!a.cr) o.bp = true; return o; }
    const r = this.route(a, b, [g.x, g.z, g.y], .3); if (r.no) { b.dg = null; b.dN = t + 2; } return this.mrg(o, r);
  }
  /* さいごに見た所が かくれ場所なら のぞく(目の前で かくれた相手)。b.lp=[x,z,y] */
  lpSpot(a, b, o) { const q = b.lp && this.spotNear(a); if (!q || Math.hypot(q.x - b.lp[0], q.z - b.lp[1]) > q.r + 1.1) return false; b.lp = null; b.lq = q.i; if (Math.random() < [.4, .65, .9][Math.max(0, this.lv)]) o.ap = true; return true; }
  /* CPUの鬼: 通りがかりの かくれ場所を のぞく */
  peek(a, b, o) { const q = this.spotNear(a, .9); if (q && b.lq !== q.i && a.rm <= 0) { b.lq = q.i; if (Math.random() < [.22, .4, .65][Math.max(0, this.lv)]) o.ap = true; } }

  /* ガサゴソ しらべる。おわったら ck が出る */
  rumGo(a, q, T = .42) { if (a.rm > 0) return; a.rm = T; a.rq = q.i; a.dir = Math.atan2(q.x - a.x, q.z - a.z); this.emit(a.s, 'rg', q.i); }
  rum(a, h) { if (a.rm > 0) { a.rm -= h; if (a.rm <= 0 && a.rq !== undefined) { const i = a.rq; a.rq = undefined; this.emit(a.s, 'ck', i); } } }
  on_rg(s, [i]) { const q = this.wd.spots[i]; if (q) { this.sfx(q.x, q.z, 'gasa', .8, 15); FX.smoke(q.ex, .5, q.ez, 3, W1, .35); } }

  /* ---------- リーダーの仕事 ---------- */
  hostStep(h) {
    const W = this.W, q = W.rd, t = this.phT(), T = this.T, now = U.q(this.simT); if (this.npc.length) this.npcStep(h);
    if (q.p === 0) { if (t >= T.h) { q.p = 1; q.t = now; q.k = 0; this.onSeek(); this.hemit('go'); } else if (this.prep) this.prep(h, t); } else if (q.p === 1) { this.play(h, t); if (!W.ov && (t >= T.s || this.done())) { q.p = 2; q.t = now; this.bonus(t); this.hemit('er', this.left().length); } } else if (t >= T.r) { if (q.n + 1 >= this.RN) this.finish(); else { q.n++; q.p = 0; q.t = now; q.k = 0; W.out = [0, 0, 0, 0]; this.reset(); this.hemit('rn', q.n); } }
  }
  /* sec秒ごとに 1回 f を呼ぶ(点の計算) */
  every(sec, t, f) { const q = this.W.rd, n = Math.floor(t / sec); while (q.k < n) { q.k++; f(q.k); } }
  out1(t, by) { const W = this.W; if (W.out[t] || this.oni(t)) return false; W.out[t] = 1; void by; return true; }
  hon_go() { A.play('go'); H.big(''); H.banner(this.seekTxt ? this.seekTxt() : 'さがす時間 スタート！', 'big', 1500); }
  hon_er([n]) { A.play('end'); H.banner(this.endTxt ? this.endTxt(n) : 'おわり！', 'big', 2400); }
  hon_rn([n]) { this.fxClear(); A.play('turn'); H.banner((n + 1) + '回戦　役を こうたい！', 'big', 1700); }
  fxClear() {}
  timeUp() { this.finish(); }

  /* ================= 住人(CPUが動かす 参加者ではない人) ================= */
  npcAdd(o) { const n = this.body(Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, kx: 0, kz: 0, kd: 5, dir: 0, vdir: 0, mv: 0, run: Math.random() * 6, stun: 0, s: undefined, i: this.npc.length, f: 0, b: {}, sp: 4 }, o)); this.npc.push(n); return n; }
  npcStep(h) { for (const n of this.npc) if (!n.off) this.npcMove(n, h); }
  npcMove() {}
  packP() { const o = super.packP(); if (this.npc.length && this.host) { const D = this.wd; /* n は 通信が「何試合めか」に つかう名前なので、住人は np に入れる */ o.np = this.npc.map(n => n.off ? ' ' : e2((n.x + D.X) / D.X / 2) + e2((n.z + D.Z) / D.Z / 2) + AB[cl(Math.round(n.y * 18), 0, NB - 1)] + AB[Math.round((U.wrap(n.dir) + PI) / TAU * (NB - 1))] + AB[cl((n.f & 7) | (n.cr ? 8 : 0) | (n.fz > 0 ? 16 : 0), 0, NB - 1)]).join(''); } return o; }
  recvP(from, p) { super.recvP(from, p); if (p.np === undefined || this.host || from !== TW.Net.hostSlot()) return; const D = this.wd, s = p.np; let i = 0; for (const n of this.npc) { if (s[i] === ' ' || s[i] === undefined) { n.off = true; i++; continue; } const x = d2(s, i) * D.X * 2 - D.X, z = d2(s, i + 2) * D.Z * 2 - D.Z; if (n.off || n.tx === undefined || Math.hypot(n.x - x, n.z - z) > 6) { n.x = x; n.z = z; } n.off = false; n.tx = x; n.tz = z; n.ty = AB.indexOf(s[i + 4]) / 18; n.td = AB.indexOf(s[i + 5]) / (NB - 1) * TAU - PI; const f = AB.indexOf(s[i + 6]); n.f = f & 7; n.cr = !!(f & 8); n.fz = f & 16 ? .2 : 0; i += 7; } }
  npcGhost(h) { for (const n of this.npc) { if (n.off || n.tx === undefined) continue; const x = n.x, z = n.z; n.x = U.damp(n.x, n.tx, 9, h); n.z = U.damp(n.z, n.tz, 9, h); n.y = U.damp(n.y, n.ty, 12, h); n.dir = U.angDamp(n.dir, n.td, 12, h); n.vx = (n.x - x) / h; n.vz = (n.z - z) / h; } }
  /* 草むらで しゃがんでいると 見えない。動くと ガサガサ */
  cover(a, h) {
    const D = this.wd, i = D.gs.length && !(a.in >= 0) && a.y < .5 ? D.soft(a.x, a.z) : -1, q = i < 0 ? null : WD.GR[D.gs[i].k], oni = a.s === undefined ? !!(a.f & 1) && this.npcOni : this.oni(a.s); a.cv = !!q && !oni && !(a.ds > 0) && (a.cr || !!q.tall || (a.k >= 0 && this.prK(a.k).h < 1.3)); if (!q) return; a.gT = (a.gT || 0) - h * Math.min(1.6, Math.hypot(a.vx, a.vz) / 2.6); if (a.gT < 0) { a.gT = .42; const f = this.watch(), d = Math.hypot(f.x - a.x, f.z - a.z); if (d < 20) FX.burst(a.x, .75, a.z, 2, { col: q.c, sp: 1.7, k: 3, s: .13, life: .5 }); this.sfx(a.x, a.z, 'gasa', a.cr ? .22 : .4, 12); }
  }
  /* 見ている人から 見えないか */
  unseen(a, F) { return a.cv && a !== F && this.W.rd.p === 1 && this.oni(F.s) && !(a.s !== undefined && this.same(a.s, F.s)) && Math.hypot(a.x - F.x, a.z - F.z) > 2.8; }
  local(h) { for (const s of this.slots) this.cover(this.A[s], h); for (const n of this.npc) if (!n.off) this.cover(n, h);
    if (this.npc.length) { if (!this.host) this.npcGhost(h); for (const n of this.npc) { const v = Math.hypot(n.vx, n.vz); n.mv = U.damp(n.mv, cl(v / 3.2, 0, 1), 12, h); n.run += Math.min(9, v) * h * 2.5; n.vdir = U.angDamp(n.vdir, n.dir, 14, h); if (!this.host) n.ck = U.damp(n.ck, n.cr ? 1 : 0, 12, h); } } for (const s of this.slots) { const a = this.A[s]; if (a.shv > 0) a.shv -= h; if (!a.mine) { a.ds -= h; if (a.rm > 0) a.rm -= h; if (a.dz > 0) a.dz -= h; } } this.local1(h); }
  local1() {}

  /* ================= CPU ================= */
  bot(a, b, h) { const q = this.W.rd, o = { x: 0, y: 0, w: 1 }; if (q.p === 2 || a.rn !== q.n) return o; const r = this.think(a, b, h, q.p) || o; r.w = 1; if (this.demo && a.s === 0) { /* 説明の映像: スティックの向きを カメラに合わせる */ const Y = this.cy, X = r.x || 0, Z = -(r.y || 0), fx = Math.sin(Y), fz = Math.cos(Y); r.x = -fz * X + fx * Z; r.y = fx * X + fz * Z; r.w = 0; } return r; }
  think() {}
  mrg(o, r) { o.x = r.x; o.y = r.y; if (r.cp) o.cp = true; o.no = r.no; o.there = r.there; return o; }
  /* しらべていない所へ 見回りに行く */
  prowl(a, b, rng = 99, c = this.C) {
    const D = this.wd, t = this.simT, M = b.vis || (b.vis = {}), key = (x, z) => Math.floor(x / 8) + ',' + Math.floor(z / 8); M[key(a.x, a.z)] = t; if (!b.go || t > b.gT || Math.hypot(b.go[0] - a.x, b.go[1] - a.z) < 1.3) { let bv = -1e9; for (let i = 0; i < 18; i++) { const n = (i < 10 && D.rndNear(a.x, a.z, 32)) || D.rnd(), d = Math.hypot(n.x - a.x, n.z - a.z); if (Math.hypot(n.x - c[0], n.z - c[1]) > rng) continue; const v = Math.min(45, t - (M[key(n.x, n.z)] === undefined ? -60 : M[key(n.x, n.z)])) - d * .85 + Math.random() * 9 + (D.inside(n.x, n.z) >= 0 ? 4 : 0); if (v > bv) { bv = v; b.go = [n.x, n.z, n.y]; } } b.gT = t + 10; if (!b.go) b.go = [a.x, a.z, 0]; } return b.go;
  }
  /* 相手から遠く、見えない所。f(n)=点数 */
  findNode(f, N = 22, c, r = 26) { const D = this.wd; let b = null, bv = -1e9; for (let i = 0; i < N; i++) { const n = (c && D.rndNear(c.x, c.z, r)) || D.rnd(), v = f(n); if (v > bv) { bv = v; b = n; } } return b; }
  /* いちばん近い 相手 */
  nearest(a, L0) { let b = null, bd = 1e9; for (const o of L0) { if (!o || o === a) continue; const d = Math.hypot(o.x - a.x, o.z - a.z) + Math.abs(o.y - a.y); if (d < bd) { bd = d; b = o; } } return b ? { o: b, d: bd } : null; }
  /* にげる向き。鬼たちから はなれる点を えらぶ */
  flee(a, b, E) { const D = this.wd, t = this.simT; if (!b.fl || t > b.fT || Math.hypot(b.fl[0] - a.x, b.fl[1] - a.z) < 1.4) { const n = this.findNode(n => { const d = Math.hypot(n.x - a.x, n.z - a.z); if (d < 6 || d > 26) return -99; let v = Math.random() * 3 - Math.abs(d - 14) * .15; for (const e of E) { const q = Math.hypot(n.x - e.x, n.z - e.z); v += Math.min(q, 26) * .5; const ax = n.x - a.x, az = n.z - a.z, ex = e.x - a.x, ez = e.z - a.z, c = (ax * ex + az * ez) / (Math.hypot(ax, az) * Math.hypot(ex, ez) || 1); v -= Math.max(0, c) * 14; } if (E[0] && !D.see([E[0].x, E[0].y + 1.3, E[0].z], [n.x, n.y + 1, n.z])) v += 5; if (D.soft(n.x, n.z) >= 0) v += 2; return v; }, 24, a, 26); b.fl = [n.x, n.z, n.y]; b.fT = t + 1.6; } return this.route(a, b, b.fl); }

  /* ================= 通信 ================= */
  packX(a) { return [(a.gr ? 1 : 0) | (a.cr ? 2 : 0) | (a.dz > 0 ? 4 : 0) | (a.rm > 0 ? 8 : 0), a.in, a.k, ...this.packH(a)]; }
  unpackX(a, r, i) { const f = r[i] | 0; a.gr = !!(f & 1); a.cr = !!(f & 2); a.dz = f & 4 ? Math.max(a.dz, .2) : 0; a.rm = f & 8 ? Math.max(a.rm, .15) : 0; a.in = r[i + 1] === undefined ? -1 : r[i + 1]; a.k = r[i + 2] === undefined ? -1 : r[i + 2]; a.rn = this.W.rd.n; this.unpackH(a, r, i + 3); }
  packH() { return []; } unpackH() {}
  adopt(a) { if (a.rn === undefined) a.rn = -1; a.dy = 0; }

  /* ================= 画面 ================= */
  mkHud() {
    const e = H.ui('<div class="hd"><div class="vg"></div><canvas class="mm"></canvas><div class="rl"></div><div class="cvb">' + TW.Art.icon('seed') + ' 見えていない</div>' + (this.hudX ? this.hudX() : '') + '<div class="cov"><i>' + TW.Art.icon('find') + '</i><b></b><em></em></div></div>'); this.e = { r: e.querySelector('.hd'), vg: e.querySelector('.vg'), rl: e.querySelector('.rl'), cvb: e.querySelector('.cvb'), cov: e.querySelector('.cov'), ct: e.querySelector('.cov b'), cn: e.querySelector('.cov em') }; this.miniInit(e.querySelector('.mm')); if (this.hudI) this.hudI(e);
  }
  /* だれの目で 見ているか */
  watch() { const F = this.foc(); return this.spec && this.A[this.spec - 1] && this.slots.includes(this.spec - 1) ? this.A[this.spec - 1] : F; }
  role(a) { return this.oni(a.s) ? ['鬼', 'on'] : this.W.out[a.s] ? ['見つかった', 'ot'] : ['かくれる人', 'hi']; }
  scSub(s) { const p = this.W.rd.p; return p === 2 && this.over ? '' : this.oni(s) ? '鬼' : this.W.out[s] ? this.outTxt || '見つかった' : ''; }
  acts() { return [null, null, 'ジャンプ', 0, 0]; }
  hud(dt) {
    const F = this.foc(), W = this.W, q = W.rd, oni = this.oni(F.s), p = q.p, rm = this.remain(), e = this.e; this.timerTxt = W.ov || this.t < 0 ? '' : p === 2 ? '' : String(Math.ceil(rm)); const T = document.getElementById('timer'); if (T) { const c = p === 1 && rm < 10.5 && !W.ov ? 'txt hot' : 'txt'; if (T.className !== c) T.className = c; }
    const r = this.role(F), s = (this.RN > 1 ? '<small>' + (q.n + 1) + '／' + this.RN + '回戦</small>' : '') + '<b class="' + r[1] + '">' + r[0] + '</b>'; if (this.rs !== s) { this.rs = s; e.rl.innerHTML = s; } H.mission(W.ov || this.t < 0 ? '' : this.say(F, oni, p, rm) || '');
    /* 鬼は 数えている間 目をかくす */ const cv = p === 0 && oni && F === this.watch() && !W.ov && this.t > -3 && (!this.demo) && this.blind !== false; if (this.cvs !== cv) { this.cvs = cv; e.cov.classList.toggle('on', cv); } if (cv) { e.ct.textContent = rm > 2.2 ? 'もう いいかい？' : 'もう いいよ！'; e.cn.textContent = Math.ceil(rm); }
    const cb = !!F.cv && !oni && p < 2 && !W.ov && !W.out[F.s]; if (this.cbs !== cb) { this.cbs = cb; e.cvb.classList.toggle('on', cb); }
    /* 鬼が近いと 画面のふちが赤くなり、心ぞうの音がする */ let d = 0; if (!oni && !W.out[F.s] && p === 1 && !W.ov) for (const k of this.threat(F)) d = Math.max(d, cl(1 - (Math.hypot(k.x - F.x, k.z - F.z) - 3) / 11, 0, 1)); this.danger = U.damp(this.danger, d, 6, dt); e.vg.style.opacity = (this.danger * .85).toFixed(2); if (d > .15 && !this.demo) { this.hbT = (this.hbT || 0) - dt; if (this.hbT <= 0) { this.hbT = U.lerp(1.15, .5, d); A.at('dokun', .3 + d * .6); } }
    this.pads(F); this.mapDots(F, p); if (this.hud1) this.hud1(dt, F, oni, p, rm);
  }
  threat() { return this.onis().map(s => this.A[s]); }
  say() { return ''; }
  /* ボタンの名前は 場面で かわる */
  pads(F) { const q = this.acts(F, this.oni(F.s), this.W.rd.p), k = q.slice(0, 3).join('|'); if (this.lbl !== k && this.cdn < 4) { const ok = this.demo || this.slots.includes(this.me); if (ok) { this.lbl = k; I.set('cam', q[0], q[1], q[2]); } } for (const [i, id] of [[3, 'btnA'], [4, 'btnB']]) { const e = document.getElementById(id), c = (q[i] || 0) > 0; if (e && e._cl !== c) { e._cl = c; e.classList.toggle('cool', c); } } }
  mapDots(F, p) { const P = []; this.dots1(P, F, p); const w = this.watch(); P.push([w.x, w.z, '#ffffff', 1, this.cy]); this.miniDraw(P, this.mapOver ? (g, m) => this.mapOver(g, m) : null); }
  dots1(P, F) { for (const s of this.slots) if (s !== F.s && this.same(s, F.s) && this.A[s].in < 0) P.push([this.A[s].x, this.A[s].z, this.col(s), 0]); }

  /* ================= 絵 ================= */
  draw(dt) {
    this.scene(dt); const F = this.watch(), W = this.W; if (this.draw0) this.draw0(dt, F);
    for (const s of this.slots) { const a = this.A[s]; if (a.in >= 0) { this.drawIn(a, s); continue; } if (this.unseen(a, F)) continue; this.drawOne(a, s, a === F, dt); if (a.cv && (a === F || this.same(s, F.s))) this.mark1(a, s); } for (const n of this.npc) if (!n.off && !this.unseen(n, F)) this.drawNpc(n, dt); if (this.draw1) this.draw1(dt, F); void W;
  }
  /* 草むらの中に いる自分・なかまの しるし */
  mark1(a, s) { const q = this.wd.soft(a.x, a.z), h = q < 0 ? 1.4 : WD.GR[this.wd.gs[q].k].h; R.save(); R.move(a.x, a.y + Math.max(1.9, h + .55) + Math.sin(R.t * 4) * .08, a.z); R.rx(PI); at('rcone', 0, 0, 0, .15, .28, .15, this.col(s), { e: .8 }); R.restore(); }
  drawIn(a, s) { const q = this.wd.spots[a.in]; if (!q) return; const F = this.foc(), own = s === F.s, mate = this.same(s, F.s); if (own || mate || this.W.rd.p === 2) { const y = WD.SK[q.k].h + .5 + Math.sin(R.t * 4) * .08; R.save(); R.move(q.x, y, q.z); R.rx(PI); at('rcone', 0, 0, 0, .16, .3, .16, this.col(s), { e: .8 }); R.restore(); if (!own || this.W.rd.p === 2) this.tag(a, WD.SK[q.k].h + .7 - a.y); } }
  drawOne(a, s, me, dt) {
    const W = this.W, oni = this.oni(s), F = this.foc(), hid = me && this.near; if (a.k >= 0 && !W.out[s]) { const sh = a.shv > 0 ? Math.sin(R.t * 60) * .06 : 0, q = Hide.PK[a.k]; if (!(me && this.near)) { if (me && this.ownA < 1) R.fade(this.ownA); R.save(); R.move(a.x + sh, a.y + (a.dy || 0) + (a.mv > .15 && a.gr ? Math.abs(Math.sin(a.run * 1.3)) * .07 : 0), a.z); R.ry(a.vdir); if (a.mv > .15) R.rz(Math.sin(a.run * 1.3) * .06 * a.mv); WD.PR[q].d(); R.restore(); R.fade(1); } if (this.same(s, F.s)) { this.footRing(a, this.prK(a.k).r + .2, .7); if (!me) this.tag(a, this.prK(a.k).h + .4); } return; }
    if (hid) { this.footRing(a); return; } const g = Math.min(W.out[s] && this.outGhost ? .45 : 1, me ? this.ownA : 1); if (g < 1) R.fade(g); this.person(a, Object.assign({ onHead: oni ? horns : undefined, eye: a.dz > 0 ? 'x' : undefined, stun: a.dz > 0 }, this.pose(a, s, oni, dt))); R.fade(1); this.footRing(a); if (oni) { const y = a.y + .06; at('ring', a.x, y, a.z, .8 + Math.sin(R.t * 5) * .05, 1, .8 + Math.sin(R.t * 5) * .05, this.oniC || '#ff3b30', { a: .55, r: 0, ns: true, e: .7 }); }
    if (!me && this.showTag(a, s, F)) this.tag(a, 2.1 - (a.ck || 0) * .5);
  }
  /* 名前: なかまと 鬼は 見える。かくれている人の名前は、鬼には 出さない */
  showTag(a, s, F) { if (this.W.rd.p === 2 || this.same(s, F.s)) return true; const d = Math.hypot(a.x - F.x, a.z - F.z); return d < 26 && (this.oni(s) || this.W.out[s] || !this.oni(F.s)) && this.vis1(a); }
  vis1(a) { const q = a.vq || (a.vq = { t: -9, on: false }); if (this.t > q.t) { q.t = this.t + .2; const e = this.vc ? this.vc.eye : [0, 0, 0]; q.on = this.wd.see(e, [a.x, a.y + 1.5, a.z]); } return q.on; }
  pose() { return {}; }
  drawNpc(n) { Mo.animal({ x: n.x, y: n.y + (n.dy || 0), z: n.z, ry: n.vdir, sp: n.an || 0, col: n.col || '#b9b4c6', seed: n.i, run: n.run, mv: n.mv, s: n.sc || .82, band: null, air: !n.gr && Math.abs(n.vy) > 1.5, onHead: n.f & 1 ? horns : undefined, stun: n.fz > 0, sq: n.ck > .02 ? 1 - n.ck * .34 : undefined }); }
}
/* 鬼のつの(頭の中心が原点) */
const horns = () => { for (const k of [-1, 1]) { R.save(); R.move(k * .2, .34, .1); R.rz(-k * .32); at('rcone', 0, 0, 0, .1, .3, .1, '#ffe27a', { g: .8 }); at('torust', 0, .09, 0, .088, .1, .088, '#e8a93a', N0); R.restore(); } };
/* ピコピコハンマー。手の先が原点 */
Hide.hammer = (x, y, z, a = 0) => { R.save(); R.move(x, y, z); R.rx(-a); R.limb(0, -.12, 0, 0, .62, 0, .035, '#ffd34d', null, 'cyls'); R.move(0, .62, 0); R.rx(PI / 2); at('rcyl', 0, -.24, 0, .17, .48, .17, '#ff4d5e', { g: .6 }); for (const k of [-1, 1]) at('rcyl', 0, k * .24 - .05, 0, .2, .1, .2, '#ffe08a'); R.restore(); };
Hide.PK = Object.keys(WD.PR); Hide.horns = horns; Hide.K = { SP, OSP, RSP, DTM, DCD }; TW.Hide = Hide;
/* 選ぶボタン */
Hide.seg = (o, k, L0) => { if (!L0.some((_, i) => o[k] === String(i))) o[k] = '0'; return '<div class="seg" data-o="' + k + '">' + L0.map((t, i) => '<button data-v="' + i + '" class="' + (o[k] === String(i) ? 'on' : '') + '">' + t + '</button>').join('') + '</div>'; };
})();
