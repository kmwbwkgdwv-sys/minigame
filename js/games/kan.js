/* kan.js — 缶けり。鬼に見つかったら 缶まで競走。だれかが 缶をけると、つかまった人が みんな にげられる
 *  W.can=[x,z,ようす(0=おいてある 1=けられて ころがっている 2=鬼が はこんでいる),だれ,その時こく,とび出した x,z]  W.mk[s]=見つかった時こく(0=まだ)
 *  にげる人は 参加者のほかに 住人(npc)も いる。f: 1=見つかった 2=つかまった
 *  A=かくれる(ロッカーなど)／しらべる(鬼)／ダッシュ  B=しゃがむ  C=ジャンプ。缶を ふむ・ける・ひろう は さわるだけ */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A } = TW, WD = TW.Wide, HD = TW.Hide, at = R.at, cl = U.clamp, PI = Math.PI, W1 = '#ffffff', MKT = 16, PR = 1.9, CAMP = 7, NR = 5;
class Kan extends HD {
  times(o) { return { h: 16, s: +o.sec || [90, 120, 70][+o.t || 0] || 90, r: 4 }; }
  setup(D, W) { W.can = [this.C[0], this.C[1], 0, -1, 0, 0, 0]; W.mk = [0, 0, 0, 0]; this.canCr = true; this.HM = 14; this.pen = [this.C[0] + 2.7, this.C[1] - 1.9]; this.outTxt = 'つかまった'; this.slots.forEach(s => Object.assign(this.A[s], { see: {}, camp: 0, cap: false, fz: 0 })); const r = U.rng(this.cfg.seed + 9), used = this.slots.map(s => this.who(s).sp), an = r.shuffle(Mo.all().filter(k => !used.includes(k) && k !== 9)); for (let i = 0; i < NR; i++) this.npcAdd({ an: an[i], sp: r.range(4, 4.7) }); this.npcHome(); }
  npcHome() { this.npc.forEach((n, i) => { const a = i / NR * U.TAU + .4; Object.assign(n, { x: this.C[0] + Math.sin(a) * 3.8, z: this.C[1] + Math.cos(a) * 3.8, y: 0, vx: 0, vz: 0, vy: 0, wx: 0, wz: 0, dir: a, f: 0, mk: 0, b: {}, inp: null, cr: false, ds: 0, dc: 3 }); }); }
  enter(a) { super.enter(a); Object.assign(a, { see: {}, camp: 0, cap: false, fz: 0 }); }
  reset() { this.npcHome(); const W = this.W; W.can = [this.C[0], this.C[1], 0, -1, 0, 0, 0]; W.mk = [0, 0, 0, 0]; }
  frozen(a, oni) { return super.frozen(a, oni) || a.fz > 0; }
  speed(a, oni) { const c = this.W.can; return super.speed(a) * (oni ? 1.04 : 1) * (c[2] === 2 && c[3] === a.s ? .92 : 1); }
  pre(a, inp, h) { a.fz -= h; const W = this.W; if (W.out[a.s] && !this.oni(a.s)) { if (!a.cap) { a.cap = true; a.cr = false; a.in = -1; const n = this.hiders().indexOf(a.s), an = n * 2.1; this.place(a, this.pen[0] + Math.sin(an) * .8, this.pen[1] + Math.cos(an) * .8, 0, an); } this.move(a, W.rd.p === 1 ? inp : TW.NOIN, h, true, { sp: 2.6 }); const X = a.x - this.pen[0], Z = a.z - this.pen[1], d = Math.hypot(X, Z); if (d > PR - .4) { a.x = this.pen[0] + X / d * (PR - .4); a.z = this.pen[1] + Z / d * (PR - .4); } return true; } a.cap = false; this.spotPre(a, h); return false; }
  on_ck(s, [i]) { this.spotCk(s, i); }
  caught(k, by) { this.on_fd(by, [k]); }
  act1(a, inp, h, oni) {
    if (inp.ap) this.spotA(a, oni) || this.dash(a) || (this.isMe(a.s) && A.at('ng', .4)); const W = this.W; if (!oni || W.rd.p !== 1) return;
    /* 鬼: 見えている人を 自動で「見つけた」。缶のそばに ずっと いると 見つけられない */ const c = W.can, d0 = Math.hypot(a.x - this.C[0], a.z - this.C[1]); if (d0 < 6) a.camp = Math.min(CAMP + 1, a.camp + h); else if (d0 > 8.5) a.camp = Math.max(0, a.camp - h * 4); if (c[2] !== 0 || a.camp >= CAMP) { a.see = {}; return; }
    const me = this.isMe(a.s), dir = me ? this.cy : a.dir, lv = Math.max(0, this.lv), rg = me ? 25 : [13, 16, 20][lv], need = me ? .28 : [1.1, .75, .45][lv]; for (const s of this.left().concat(this.npc.filter(n => !n.f && !n.off).map(n => 10 + n.i))) { if (s < 4 && W.mk[s]) { a.see[s] = 0; continue; } const e = s > 9 ? this.npc[s - 10] : this.A[s], X = e.x - a.x, Z = e.z - a.z, d = Math.hypot(X, Z), ok = d < rg && (d < 2.4 || Math.abs(U.wrap(Math.atan2(X, Z) - dir)) < .62) && this.sees(a, e, rg); a.see[s] = ok ? (a.see[s] || 0) + h * (e.cr && d > 7 ? (me ? .6 : .35) : 1) : Math.max(0, (a.see[s] || 0) - h); if (a.see[s] > need) { a.see[s] = 0; this.emit(a.s, 'fd', s); } }
  }
  on_fd(s, [t]) { const W = this.W; if (t > 9) { const n = this.npc[t - 10]; if (this.host && n && !n.f && W.rd.p === 1 && W.can[2] === 0) { n.f = 1; n.mk = U.q(this.simT); n.b.by = s; } if (n) { FX.pop(n.x, n.y + 2, n.z, '見つけた！', '#ff6a5a', .8); this.sfx(n.x, n.z, 'found', .6, 40); } return; } if (this.host && W.rd.p === 1 && !W.mk[t] && !W.out[t] && W.can[2] === 0 && !this.oni(t)) { W.mk[t] = U.q(this.simT); this.hemit('mk', t, s); } }
  hon_mk([t, s]) { const e = this.A[t]; this.sfx(e.x, e.z, 'found', 1, 60); FX.pop(e.x, e.y + 2.3, e.z, '見つけた！', '#ff6a5a', 1.1); if (this.isMe(t)) { H.banner('見つかった！ 缶まで 走れ！', 'bad', 1600); H.vib([50, 40, 80]); } else if (this.oni(this.foc().s)) { H.banner(this.nm(t) + ' を発見！ 缶を ふもう！', '', 1500); } this.lastBy = this.lastBy || {}; this.lastBy[t] = s; }

  /* ---- リーダー: 缶と つかまえる ---- */
  play(h, t) {
    const W = this.W, c = W.can, now = U.q(this.simT), O = this.onis().map(s => this.A[s]); this.every(8, t, () => { for (const s of this.left()) this.add(s, 1); }); for (const s of this.slots) if (W.mk[s] && now - W.mk[s] > MKT) W.mk[s] = 0; for (const n of this.npc) if (n.f === 1 && now - n.mk > MKT) n.f = 0;
    if (c[2] === 0) {
      const mk = this.left().filter(s => W.mk[s]), mn = this.npc.filter(n => n.f === 1); if (mk.length || mn.length) for (const a of O) if (Math.hypot(a.x - c[0], a.z - c[1]) < 1.05 && a.y < 1.2) { for (const s of mk) { W.out[s] = 1; W.mk[s] = 0; } for (const n of mn) this.npcCap(n); this.add(a.s, 4 * mk.length + mn.length); this.hemit('cp', a.s, mk.join(''), mn.length); return; }
      for (const s of this.left().concat(this.npc.filter(n => n.f < 2).map(n => 10 + n.i))) { const a = s > 9 ? this.npc[s - 10] : this.A[s]; if (Math.hypot(a.x - c[0], a.z - c[1]) > .95 || a.y > 1.2) continue; const v = Math.hypot(a.vx, a.vz), dx = v > 1 ? a.vx / v : Math.sin(a.dir), dz = v > 1 ? a.vz / v : Math.cos(a.dir); let n = null; for (const l of [19, 16, 13, 10]) for (const r of [0, .5, -.5, 1, -1]) { if (n) break; const x = c[0] + (dx * Math.cos(r) - dz * Math.sin(r)) * l, z = c[1] + (dx * Math.sin(r) + dz * Math.cos(r)) * l, m = this.wd.at(x, z, 0); if (m && m.ok && m.y < .2 && Math.hypot(m.x - x, m.z - z) < 1.5) n = m; } if (!n) n = this.wd.rnd(null, q => q.y < .1 && Math.abs(Math.hypot(q.x - c[0], q.z - c[1]) - 15) < 4); const fr = this.hiders().filter(k => W.out[k]), fn = this.npc.filter(n => n.f === 2).length; for (const n of this.npc) { if (n.f === 2) n.b = { go: null }; n.f = 0; } W.can = [U.q(n.x), U.q(n.z), 1, s, now, c[0], c[1]]; for (const k of fr) W.out[k] = 0; W.mk = [0, 0, 0, 0]; if (s < 4) this.add(s, 5 + fr.length * 2 + fn); this.hemit('kc', s, fr.length + fn); return; }
    } else if (c[2] === 1 && now - c[4] > 1.1) { for (const a of O) if (Math.hypot(a.x - c[0], a.z - c[1]) < 1.2) { c[2] = 2; c[3] = a.s; this.hemit('pk', a.s); return; } } else if (c[2] === 2) { const a = this.A[c[3]]; c[0] = U.q(a.x); c[1] = U.q(a.z); if (Math.hypot(a.x - this.C[0], a.z - this.C[1]) < 1.3) { W.can = [this.C[0], this.C[1], 0, -1, now, 0, 0]; this.hemit('st', a.s); } }
  }
  npcCap(n) { n.f = 2; const an = n.i * 1.57 + .7; Object.assign(n, { x: this.pen[0] + Math.sin(an) * 1.1, z: this.pen[1] + Math.cos(an) * 1.1, y: 0, vx: 0, vz: 0, wx: 0, wz: 0, cr: false }); }
  hon_cp([s, L0, nn]) { const a = this.A[s]; A.play('cage'); FX.ring(this.C[0], 0, this.C[1], 3, '#ff5148'); String(L0).split('').forEach(k => { const t = +k; H.log(this.nm(s) + ' が ' + this.nm(t) + ' を つかまえた', this.col(s)); if (this.isMe(t)) { H.banner('つかまった… 助けを まとう', 'bad', 1600); H.vib(120); } }); if (this.isMe(s)) FX.pop(a.x, a.y + 2.2, a.z, 'つかまえた！ +' + (4 * String(L0).length + (nn || 0)), '#ffe27a', 1.1); }
  hon_kc([s, nf]) { const a = s > 9 ? this.npc[s - 10] : this.A[s]; A.play('kick2'); A.play('fan'); R.shake(.25); H.vib(90); this.kT = R.t; FX.burst(this.C[0], .5, this.C[1], 22, { col: ['#ffe14a', W1, '#ff8a3a'], sp: 6, k: 3, s: .24, life: .6 }); FX.ring(this.C[0], 0, this.C[1], 5, '#ffe14a'); H.banner((s > 9 ? '住人' : this.nm(s)) + ' が 缶を けった！' + (nf ? ' ' + nf + '人 助かった！' : ''), 'big', 2200); for (const k of this.onis()) { this.A[k].fz = 1.3; this.A[k].camp = 0; } if (s < 4 && this.isMe(s)) FX.pop(a.x, a.y + 2.4, a.z, '缶けり！ +5', '#ffe27a', 1.2); }
  hon_pk([s]) { this.sfx(this.A[s].x, this.A[s].z, 'canset', 1, 60); if (this.isMe(s)) H.banner('まん中の輪へ もどそう', '', 1300); }
  hon_st() { A.play('canset'); FX.ring(this.C[0], 0, this.C[1], 2, W1); H.log('缶が もどった！ 気をつけて', '#ffc21a'); }
  done() { return !this.left().length && !this.npc.some(n => n.f < 2); }
  /* 住人の動き(リーダーの端末) */
  npcMove(n, h) { const p = this.W.rd.p, t = this.simT; n.ds -= h; n.dc -= h; if (n.f === 2 || p === 2) { this.move(n, TW.NOIN, h, false); return; } n.tk = (n.tk || n.i % 4) - 1; if (n.tk < 0) { n.tk = 3; const o = { x: 0, y: 0 }; n.inp = this.runner(n, n.b, h * 4, p, o, n.f === 1); n.inp.w = 1; if (n.inp.bp) n.cr = !n.cr; if (n.inp.ap && n.dc <= 0) { n.ds = 1; n.dc = 7; n.cr = false; } } this.move(n, n.inp || TW.NOIN, h, true, { sp: n.sp * (n.ds > 0 ? 1.55 : 1) }); if (n.inp) n.inp.cp = false; void t; }
  bonus() { const L0 = this.left(); if (this.done()) this.onis().forEach(s => this.add(s, 5)); L0.forEach(s => this.add(s, 3)); }
  seekTxt() { return '缶けり スタート！'; } endTxt(n) { return n ? n + '人 にげきった！ +3' : this.done() ? '鬼の かち！ ぜんいん つかまえた！ +5' : 'おわり！'; }

  /* ---- CPU ---- */
  think(a, b, h, p) {
    const o = { x: 0, y: 0 }, W = this.W, t = this.simT, D = this.wd, c = W.can, lv = Math.max(0, this.lv), oni = this.oni(a.s), C = [this.C[0], this.C[1], 0]; if (p === 0 && oni) return o; if (W.out[a.s] && !oni) { if (Math.random() < h * .6) o.cp = true; return o; }
    if (oni) {
      if (c[2] === 1) return this.mrg(o, this.route(a, b, [c[0], c[1], 0], .2)); if (c[2] === 2) { if (c[3] === a.s) return this.mrg(o, this.route(a, b, C, .2)); return this.mrg(o, this.route(a, b, this.prowl(a, b, 26), 1)); }
      if (this.left().some(s => W.mk[s]) || this.npc.some(n => n.f === 1)) { if (a.dc <= 0 && this.way(a, C) > 7) o.ap = true; return this.mrg(o, this.route(a, b, C, .3)); } if (a.camp > 3.5 && !b.out) { b.out = t + 5; b.go = null; } if (b.out && t > b.out) b.out = 0; let s0 = null; for (const e of this.left().map(s => this.A[s]).concat(this.npc.filter(n => !n.f))) if (this.sees(a, e, 18, .9)) s0 = e; if (s0 && a.camp < CAMP) { const r = this.route(a, b, [s0.x, s0.z, s0.y], 1); return this.mrg(o, r); }
      this.peek(a, b, o); return this.mrg(o, this.route(a, b, this.prowl(a, b, b.out ? 38 : 28), 1));
    }
    return this.runner(a, b, h, p, o, W.mk[a.s]);
  }
  /* にげる人の考え方(参加者のCPUも 住人も 同じ) */
  runner(a, b, h, p, o, mk) {
    const W = this.W, t = this.simT, D = this.wd, c = W.can, lv = Math.max(0, this.lv), C = [this.C[0], this.C[1], 0];
    const E = this.threat(a), n = this.nearest(a, E), me = this.way(a, C), od = Math.min(...E.map(e => Math.hypot(e.x - C[0], e.z - C[1]) * 1.12)), cp = this.hiders().some(s => W.out[s]) || this.npc.some(n => n.f === 2);
    if (p === 1 && c[2] === 0) { if (b.at) { if (me > od + (mk ? 6 : 3) && !mk) b.at = 0; } else if (mk ? me < od + 5 : !(a.in >= 0 && n && n.d < 10) && t > (b.aT || (b.aT = t + U.rr(3, 9)))) { b.aT = t + U.rr(.5, 1.6) * [2, 1.2, .8][lv]; if (mk || (me * [1.25, 1.1, 1][lv] + (cp ? 0 : 2.5) < od && Math.random() < (cp ? .85 : .55))) b.at = t; } if (b.at) { if (a.cr) o.bp = true; if (a.dc <= 0 && me < 15) o.ap = true; return this.mrg(o, this.route(a, b, C, .2)); } } else b.at = 0; if (a.in >= 0) return o;
    if (n && p === 1 && n.d < 13 && n.d > 4.5) { const r = this.dodge(a, b, o, n); if (r) { b.go = null; return r; } }
    if (n && p === 1 && n.d < 8 && (n.d < 3.4 || this.sees(n.o, a, 14, .95))) { if (a.cr) o.bp = true; if (n.d < 4 && a.dc <= 0) o.ap = true; b.go = null; return this.mrg(o, this.flee(a, b, E)); }
    if (!b.go || (t > b.gT && (p === 0 || !n || n.d > 13))) { const near = p === 1 && b.n1 ? 14 : 25; b.n1 = (b.n1 || 0) + (p === 1 ? 1 : 0); const q = this.findNode(q => { const d = Math.hypot(q.x - C[0], q.z - C[1]), m = Math.hypot(q.x - a.x, q.z - a.z); if (d < 8) return -99; let v = -Math.abs(d - near) * .5 - m * (p === 1 ? .4 : .12) + Math.random() * 6; if (!D.see([C[0], 1.35, C[1]], [q.x, q.y + .75, q.z])) v += 9; for (const e of E) if (p === 1 && !D.see([e.x, e.y + 1.35, e.z], [q.x, q.y + .75, q.z])) v += 4; if (D.soft(q.x, q.z) >= 0) v += 7; return v; }, 26, { x: C[0], z: C[1] }, 38); b.go = [q.x, q.z, q.y]; b.gT = t + U.rr(9, 18); b.sq = null; if (a.s !== undefined && Math.random() < .4) { let s1 = null, bv = 1e9; for (const s of D.spots) { const d = Math.hypot(s.x - C[0], s.z - C[1]), v = Math.abs(d - near) + Math.hypot(s.ex - a.x, s.ez - a.z) * .4 + Math.random() * 8 + (this.whoIn(s.i).length || s.i === a.no || d < 8 ? 99 : 0); if (v < bv) { bv = v; s1 = s; } } if (s1) { b.sq = s1; b.go = [s1.ex, s1.ez, 0]; } } }
    if (b.sq && this.spotNear(a) === b.sq && this.canIn(a, b.sq)) { o.ap = true; b.sq = null; b.gT = t + U.rr(6, 13); return o; }
    const r = this.route(a, b, b.go, .4); if (r.there && !a.cr) o.bp = true; else if (!r.there && a.cr) o.bp = true; if (r.no) b.go = null; return this.mrg(o, r);
  }

  /* ---- 画面 ---- */
  role(a) { return this.oni(a.s) ? ['👹 鬼', 'on'] : this.W.out[a.s] ? ['つかまった', 'ot'] : ['にげる人', 'hi']; }
  acts(F, oni, p) { if (this.W.out[F.s] && !oni) return [null, null, 'ジャンプ', 0, 0]; void p; return this.spotActs(F, oni); }
  say(F, oni, p, rm) {
    const W = this.W, c = W.can; if (p === 2) return ''; if (oni) { if (p === 0) return ''; if (c[2] === 1) return '缶を ひろいに行こう！'; if (c[2] === 2) return c[3] === F.s ? '缶を まん中の輪へ もどそう' : 'なかまが 缶を はこんでいる'; const m = this.left().filter(s => W.mk[s]).map(s => this.nm(s)).concat(this.npc.some(n => n.f === 1) ? ['住人'] : []); if (m.length) return '缶を ふめ！ ' + m.join('・') + ' を つかまえよう'; return F.camp >= CAMP ? '缶のそばに いすぎ！ はなれて さがそう' : 'かくれた人を 見つけよう　のこり ' + (this.left().length + this.npc.filter(n => n.f < 2).length) + '人'; }
    if (W.out[F.s]) return 'だれかが 缶をけるのを まとう'; if (F.in >= 0 && p === 1) return 'かくれていられるのは あと ' + Math.ceil(this.HM - F.hT) + '秒'; if (p === 0) return 'かくれよう！ あと ' + Math.ceil(rm) + '秒で 鬼が来る'; if (W.mk[F.s]) return '見つかった！ 鬼より先に 缶を けろ！'; if (c[2] === 0) return this.hiders().some(s => W.out[s]) || this.npc.some(n => n.f === 2) ? '缶を けって なかまを 助けよう！' : 'こっそり 缶に 近づいて けろう！'; return 'いまのうちに かくれよう！';
  }
  dots1(P, F, p) { super.dots1(P, F); const c = this.W.can; P.push([c[0], c[1], '#ffd23f', 2]); P.push([this.C[0], this.C[1], '#ffd23f', 3]); for (const s of this.slots) if (this.W.mk[s]) P.push([this.A[s].x, this.A[s].z, '#ff4d3a', 0]); for (const n of this.npc) if (n.f === 1) P.push([n.x, n.z, '#ff9a8a', 0]); if (p === 1 && !this.oni(F.s)) for (const s of this.onis()) if (this.sees(F, this.A[s], 24)) P.push([this.A[s].x, this.A[s].z, '#ff4d3a', 0]); }
  /* 缶 */
  canAt() { const c = this.W.can, t = this.simT - c[4]; if (c[2] === 1 && t < 1.05) { const u = cl(t / 1.05, 0, 1); return [U.lerp(c[5], c[0], u), Math.sin(u * PI) * 5.4, U.lerp(c[6], c[1], u), t * 17]; } if (c[2] === 2) { const a = this.A[c[3]]; return [a.x, a.y + 1.75, a.z, 0]; } return [c[0], 0, c[1], c[2] === 1 ? PI / 2 : 0]; }
  draw0() {
    const C = this.C, c = this.W.can, q = this.canAt(), T = R.t; at('ring', C[0], .05, C[1], 1.35, 1, 1.35, c[2] ? '#ffe27a' : W1, { a: .9, r: 0, ns: true, e: .6 }); R.save(); R.move(q[0], q[1] + (q[3] ? .16 : 0), q[2]); R.rx(q[3]); at('cyll', 0, 0, 0, .27, .66, .27, '#e23b30', { g: 1 }); at('cyll', 0, .2, 0, .275, .24, .275, W1); at('cyll', 0, .66, 0, .25, .03, .25, '#cfd6e2', { g: 1 }); at('cyll', 0, -.02, 0, .25, .03, .25, '#cfd6e2', { g: 1 }); R.restore(); if (c[2] !== 2) { at('cyll', q[0], q[1], q[2], .1, 12, .1, '#ffe27a', { a: .3, e: 1, r: 0 }); if (c[2]) R.glow(q[0], q[1] + .5, q[2], 1.6, '#ffe27a', .4 + .2 * Math.sin(T * 6)); }
    /* つかまった人の 場所 */ const P = this.pen; at('disc', P[0], .045, P[1], PR, 1, PR, '#ff8a6a', { a: .28, r: 0, ns: true }); for (let i = 0; i < 9; i++) { const a = i / 9 * U.TAU, x = P[0] + Math.sin(a) * PR, z = P[1] + Math.cos(a) * PR, b = a + U.TAU / 9; at('cyls', x, 0, z, .07, .85, .07, '#8a5a3c'); R.limb(x, .66, z, P[0] + Math.sin(b) * PR, .66, P[1] + Math.cos(b) * PR, .035, '#ffe08a', null, 'cyls'); }
  }
  drawNpc(n, dt) { const f = n.f; n.f = 0; n.col = '#8fd0b0'; super.drawNpc(n, dt); n.f = f; }
  draw1() { const F = this.watch(); for (const a of this.slots.map(s => this.A[s]).concat(this.npc)) { const s = a.s; if (s === undefined ? a.f === 1 : this.W.mk[s] && !this.W.out[s]) { const y = a.y + 2.5 + Math.sin(R.t * 9) * .1; R.sprite(a.x, y, a.z, .001, W1, 0); at('rbox', a.x, y + .22, a.z, .16, .46, .16, '#ff3b30', { e: .9 }); at('sphl', a.x, y - .16, a.z, .1, .1, .1, '#ff3b30', { e: .9 }); } if (a.ds > 0 && Math.random() < .4) FX.dust(a.x, a.y, a.z); } void F; this.spotRing(this.foc()); }
  showTag(a, s, F) { return super.showTag(a, s, F) || !!this.W.mk[s]; }
}
TW.def({ id: 'kan', n: '缶けり', sub: '見つからずに 缶をけろう', cat: 'hide', cols: ['#e23b30', '#ffffff'], orient: 'land', dur: 220, bgm: 'sneak', mapd: WD.MAPS, mapL: 'マップ', cls: Kan, score: v => v + '点',
  opts: o => '<span>さがす時間</span>' + HD.seg(o, 'kt', ['90秒', '120秒', '70秒']) + '<span>鬼(個人戦)</span>' + HD.seg(o, 'kon', ['2人ずつ', '1人ずつ']), inf: o => '<em>' + (+o.sec ? o.sec + '秒' : ['90秒', '120秒', '70秒'][+o.kt || 0]) + '</em>', cupOpt: () => ({ kt: '0', kon: '0', sec: 55 }), pack: o => Object.assign({ t: +o.kt || 0, on: +o.kon || 0 }, +o.sec > 0 ? { sec: +o.sec } : {}),
  ctl: (t, m) => m ? [['スティック', '動く'], ['右を なぞる', '見まわす'], ['ボタン', 'かくれる・しゃがむ・ダッシュ']] : [['WASD', '動く'], ['マウス', '見まわす'], ['左クリック', 'かくれる・ダッシュ'], ['右クリック', 'しゃがむ'], ['スペース', 'ジャンプ', 'A']], pad: () => ['cam', 'ダッシュ', 'しゃがむ', 'ジャンプ'] });
void Mo;
})();
