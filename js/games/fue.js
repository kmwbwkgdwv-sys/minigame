/* fue.js — ふえおに。赤おにに つかまると、その人も 鬼になる。さいごまで のこれるかな
 *  町には 住人(npc)も いる。f: 1=鬼 2=くらくら。W.nw[s]=鬼になった参加者
 *  A=かくれる(ロッカーなど)／しらべる(鬼)／ダッシュ  B=しゃがむ */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A } = TW, WD = TW.Wide, HD = TW.Hide, at = R.at, cl = U.clamp, W1 = '#ffffff', HM = 12, NR = 12;
class Fue extends HD {
  times(o) { return { h: 10, s: +o.sec || [110, 150, 80][+o.t || 0] || 110, r: 3.4 }; }
  roles() { return [[]]; }
  setup(D, W) {
    W.nw = [0, 0, 0, 0]; this.canCr = true; this.HM = HM; this.npcOni = true; this.outTxt = '鬼'; this.slots.forEach(s => Object.assign(this.A[s], { fz: 0 })); const r = U.rng(this.cfg.seed + 5), J = D.pt.jail || D.sp[0][0]; const m2 = D.at(-J[0] * .9, -J[1] * .9, 0); this.home = [J, [m2.x, m2.z]]; const used = this.slots.map(s => this.who(s).sp), an = r.shuffle(Mo.all().filter(k => !used.includes(k) && k !== 9)); const n = this.cfg.opt && +this.cfg.opt.n === 1 ? 18 : NR;
    for (const q of this.home) this.npcAdd({ x: q[0], z: q[1], f: 1, an: 9, sc: 1.12, sp: [4.4, 4.9, 5.3][Math.max(0, this.lv)], boss: 1 }); for (let i = 0; i < n; i++) { const a = i / n * U.TAU; this.npcAdd({ x: this.C[0] + Math.sin(a) * 4.4, z: this.C[1] + Math.cos(a) * 4.4, an: an[i % an.length], sp: r.range(3.7, 4.5), dir: a, vdir: a }); }
  }
  startAt(a, o, an) { return [this.C[0] + Math.sin(an) * 2.3, this.C[1] + Math.cos(an) * 2.3, an]; }
  frozen(a) { return this.W.rd.p === 2 || a.fz > 0; }
  speed(a, oni) { return super.speed(a) * (oni ? 1.06 : 1); }
  threat(F) { const L0 = this.onis().map(s => this.A[s]).concat(this.npc.filter(n => n.f & 1 && !n.off)); return L0.filter(q => q !== F); }
  prep() {} /* はじめの 10秒: 赤おには おりの中 */
  pre(a, inp, h) { if (a.fz > 0) a.fz -= h; this.spotPre(a, h); return false; }
  act1(a, inp, h, oni) { if (inp.ap && !this.spotA(a, oni) && !this.dash(a) && this.isMe(a.s)) A.at('ng', .4); }
  on_ck(s, [i]) { this.spotCk(s, i); }
  caught(k, by) { this.turn(k, by, -1); }
  /* s が鬼になる。by=つかまえた参加者 n=つかまえた住人 */
  turn(s, by, n) { const W = this.W; if (W.nw[s]) return; W.nw[s] = 1; if (by >= 0) this.add(by, 3); this.hemit('tn', s, by, n); }
  hon_tn([s, by]) { const a = this.A[s]; a.fz = 1.4; a.rm = 0; FX.explode && FX.smoke(a.x, a.y + .7, a.z, 14, '#ff6a5a', .9); this.sfx(a.x, a.z, 'oni', .9, 40); H.log((by >= 0 ? this.nm(by) : '赤おに') + ' が ' + this.nm(s) + ' を つかまえた', '#ff5148'); if (this.isMe(s)) { H.banner('つかまった！ こんどは 鬼だ！', 'bad', 1900); H.vib([60, 40, 90]); R.shake(.25); } else if (by >= 0 && this.isMe(by)) FX.pop(a.x, a.y + 2.3, a.z, 'つかまえた！ +3', '#ffe27a', 1.1); }
  hon_nt([i, by]) { const n = this.npc[i]; if (!n) return; FX.smoke(n.x, n.y + .6, n.z, 9, '#ff8a7a', .7); this.sfx(n.x, n.z, 'oni', .45, 26); if (by >= 0 && this.isMe(by)) { FX.pop(n.x, n.y + 2, n.z, '+1', '#ffe27a', .9); A.at('coin', .8); } }

  /* ---- リーダー ---- */
  runners() { return this.slots.filter(s => !this.W.nw[s]); }
  play(h, t) {
    const W = this.W; this.every(4, t, () => { for (const s of this.runners()) this.add(s, 1); }); const O = this.slots.filter(s => W.nw[s] && !(this.A[s].fz > 0) && this.A[s].in < 0).map(s => [this.A[s], s]).concat(this.npc.filter(n => n.f & 1 && !(n.fz > 0)).map(n => [n, -1]));
    for (const [o, by] of O) { for (const s of this.runners()) { const a = this.A[s]; if (a.in < 0 && Math.hypot(a.x - o.x, a.z - o.z) < .98 && Math.abs(a.y - o.y) < 1.1) this.turn(s, by, o.i); } for (const n of this.npc) if (!(n.f & 1) && Math.hypot(n.x - o.x, n.z - o.z) < .95 && Math.abs(n.y - o.y) < 1.1) { n.f = 1; n.fz = 1.6; n.b = {}; if (by >= 0) this.add(by, 1); this.hemit('nt', n.i, by); } }
  }
  done() { return !this.runners().length && !this.npc.some(n => !(n.f & 1)); }
  bonus() { for (const s of this.runners()) this.add(s, 6); }
  seekTxt() { return '赤おに 2ひきが 出てきた！'; } endTxt() { const n = this.runners(); return n.length ? 'にげきった！ ' + n.map(s => this.nm(s)).join('・') + ' +6' : 'みんな 鬼になった！'; }

  /* ---- 住人の動き(リーダーの端末) ---- */
  npcMove(n, h) {
    const p = this.W.rd.p, t = this.simT; n.fz = (n.fz || 0) - h; if (p === 2 || n.fz > 0 || (n.boss && p === 0)) { this.move(n, TW.NOIN, h, false); return; } n.tk = (n.tk || n.i % 4) - 1; if (n.tk < 0) { n.tk = 3; n.inp = this.npcThink(n, n.b, t, p); if (n.f & 1) n.cr = false; else if (n.inp.bp) n.cr = !n.cr; } this.move(n, n.inp || TW.NOIN, h, true, { sp: n.f & 1 ? Math.max(n.sp, 4.7) : n.sp * (n.b.sc > t ? 1.12 : .8) }); if (n.inp) n.inp.cp = false;
    for (const m of this.npc) { if (m === n) continue; const X = n.x - m.x, Z = n.z - m.z, d = Math.hypot(X, Z); if (d < .7 && d > .01 && (m.f & 1) === (n.f & 1)) { n.x += X / d * (.7 - d) * .5; n.z += Z / d * (.7 - d) * .5; } }
  }
  npcThink(n, b, t, p) {
    const o = { x: 0, y: 0, w: 1 }; if (n.f & 1) { const T = this.runners().map(s => this.A[s]).filter(a => a.in < 0).concat(this.npc.filter(m => !(m.f & 1))); let e = null, bd = 1e9; for (const q of T) { const d = Math.hypot(q.x - n.x, q.z - n.z); if (d < bd && d < 20 && (q === b.tg || this.sees(n, q, 20, 1.7))) { bd = d; e = q; } } if (e) { b.tg = e; b.lt = t; b.lp = [e.x, e.z, e.y]; } else if (b.tg && t - b.lt > 1.6) b.tg = null;
      /* かくれるのを 見ていたら のぞきに来る */ if (b.lp && !b.tg) for (const s of this.runners()) { const a = this.A[s]; if (a.in >= 0 && b.sw !== a.in && Math.hypot(a.x - b.lp[0], a.z - b.lp[1]) < 2.6 && t - b.lt < 5) { const q = this.wd.spots[a.in]; if (Math.hypot(q.ex - n.x, q.ez - n.z) < 1) { b.wt = (b.wt || t); if (t - b.wt > [2.2, 1.5, .9][Math.max(0, this.lv)]) { b.wt = 0; if (Math.random() < [.3, .5, .75][Math.max(0, this.lv)]) this.turn(s, -1, n.i); b.sw = a.in; } return o; } return this.route(n, b, [q.ex, q.ez, 0], .5); } }
      if (e || (b.lp && t - b.lt < 4)) { const q = e ? [e.x + (e.vx || 0) * .25, e.z + (e.vz || 0) * .25, e.y] : b.lp; if (e && bd < 2.2) { const X = e.x - n.x, Z = e.z - n.z, l = Math.hypot(X, Z) || 1; o.x = X / l; o.y = -Z / l; return o; } return this.route(n, b, q, .3); } b.lp = null; /* 足あとを たどる: だれかの いるほうへ だいたいの見当で 行く */ if (n.boss && (!b.go || t > (b.sT || 0))) { b.sT = t + 11; const L0 = T.map(q => [q, Math.hypot(q.x - n.x, q.z - n.z)]).sort((x, y) => x[1] - y[1]).slice(0, 5); if (L0.length) { const q = U.pick(L0)[0], m = this.wd.rndNear(q.x, q.z, 13); if (m) { b.go = [m.x, m.z, m.y]; b.gT = t + 14; } } } return this.route(n, b, this.prowl(n, b), 1); }
    const E = this.threat(n), q = this.nearest(n, E); if (q && p === 1 && q.d < 14 && q.d > 4.5) { const r = this.dodge(n, b, o, q); if (r) { b.go = null; if (r !== o) o.w = 1; return o; } } if (n.cr) o.bp = true; if (q && p === 1 && q.d < 9.5 && (q.d < 5 || this.sees(n, q.o, 10))) { b.sc = t + 1.6; b.go = null; return this.mrg(o, this.flee(n, b, E)); } if (!b.go || t > b.gT) { const m = this.findNode(m => -Math.abs(Math.hypot(m.x - n.x, m.z - n.z) - 12) + Math.random() * 14 + (q ? Math.min(24, Math.hypot(m.x - q.o.x, m.z - q.o.z)) * .5 : 0) + (this.wd.soft(m.x, m.z) >= 0 ? 3 : 0), 12, n, 22); b.go = [m.x, m.z, m.y]; b.gT = t + U.rr(8, 16); } return this.mrg(o, this.route(n, b, b.go, .6));
  }

  /* ---- CPU ---- */
  think(a, b, h, p) {
    const o = { x: 0, y: 0 }, t = this.simT, lv = Math.max(0, this.lv); if (a.fz > 0) return o;
    if (this.oni(a.s)) { const T = this.runners().map(s => this.A[s]).filter(q => q.in < 0).concat(this.npc.filter(m => !(m.f & 1))); let e = null, bd = 1e9; for (const q of T) { const d = Math.hypot(q.x - a.x, q.z - a.z) * (q.s === undefined ? 1.25 : 1); if (d < bd && d < 24 && (q === b.tg || this.sees(a, q, 24, 1.7))) { bd = d; e = q; } } b.tg = e; if (e) { if (bd > 3 && bd < 9 && a.dc <= 0) o.ap = !this.spotNear(a); if (bd < 2) { const X = e.x - a.x, Z = e.z - a.z, l = Math.hypot(X, Z) || 1; o.x = X / l; o.y = -Z / l; return o; } return this.mrg(o, this.route(a, b, [e.x + (e.vx || 0) * .2, e.z + (e.vz || 0) * .2, e.y], .2)); } this.peek(a, b, o); return this.mrg(o, this.route(a, b, this.prowl(a, b), 1)); }
    const E = this.threat(a), n = this.nearest(a, E); if (a.in >= 0) { if (!n || n.d > 11 || a.hT > HM - .6) { if (a.hT > 2.5) o.ap = true; } return o; }
    if (n && p === 1 && n.d < 12 && (n.d < 6 || this.sees(a, n.o, 14) || this.sees(n.o, a, 14, 1.5))) { const r = this.dodge(a, b, o, n); if (r) { b.go = null; return r; } if (a.cr) o.bp = true; if (n.d < 4.4 && a.dc <= 0 && !this.spotNear(a)) o.ap = true; b.go = null; return this.mrg(o, this.flee(a, b, E)); }
    if (!b.go || t > b.gT) { const q = this.findNode(q => { let v = Math.random() * 7 - Math.hypot(q.x - a.x, q.z - a.z) * .22; for (const e of E) v += Math.min(22, Math.hypot(q.x - e.x, q.z - e.z)) * .4; return v + (this.wd.inside(q.x, q.z) >= 0 ? 2 : 0) + (this.wd.soft(q.x, q.z) >= 0 ? 4 : 0); }, 18, a, 34); b.go = [q.x, q.z, q.y]; b.gT = t + U.rr(8, 16); } const r = this.route(a, b, b.go, .5); if (r.there !== undefined ? !a.cr : a.cr) o.bp = true; return this.mrg(o, r);
  }

  /* ---- 画面 ---- */
  role(a) { return this.oni(a.s) ? ['👹 鬼', 'on'] : a.in >= 0 ? ['かくれ中', 'hi'] : ['にげる人', 'hi']; }
  acts(F, oni) { return this.spotActs(F, oni); }
  say(F, oni, p, rm) { if (p === 2) return ''; if (p === 0) return 'あと ' + Math.ceil(rm) + '秒で 赤おにが 出てくる！ にげよう'; const n = this.runners().length + this.npc.filter(q => !(q.f & 1)).length; if (oni) return 'にげている人を つかまえよう　のこり ' + n + '人'; if (F.in >= 0) return 'かくれていられるのは あと ' + Math.ceil(HM - F.hT) + '秒'; return '鬼から にげきろう　のこり ' + n + '人'; }
  dots1(P, F, p) { super.dots1(P, F); const oni = this.oni(F.s), T = this.phT(); for (const q of this.threat(F)) if (oni || Math.hypot(q.x - F.x, q.z - F.z) < 20) P.push([q.x, q.z, '#ff4d3a', 0]); /* のこりが少なくなったら、ときどき 居場所が わかる */ if (p === 1 && (oni || this.T.s - T < 30) && T % 8 < 2.4) for (const q of this.runners().map(s => this.A[s]).concat(this.npc.filter(n => !(n.f & 1)))) if (q !== F) P.push([q.x, q.z, '#7fe0ff', 0]); }
  local1(h) { for (const n of this.npc) if (n.f & 1 && !n.off) { n.stT = (n.stT || 0) - h; if (n.boss && n.stT < 0 && Math.hypot(n.vx, n.vz) > 1) { n.stT = .42; this.sfx(n.x, n.z, 'stomp', .8, 17); } } }
  drawNpc(n, dt) { n.col = n.f & 1 ? '#e23b30' : '#cfc8dc'; super.drawNpc(n, dt); if (n.f & 1) at('ring', n.x, n.y + .06, n.z, .7, 1, .7, '#ff3b30', { a: .5, r: 0, ns: true, e: .7 }); }
  draw0() { /* 赤おにの おり */ const p = this.W.rd.p, u = p === 0 ? 0 : cl(this.phT() / .5, 0, 1); if (p === 1 && this.phT() > 6) return; for (const J of this.home) { for (let i = 0; i < 10; i++) { const a = i / 10 * U.TAU; at('cyls', J[0] + Math.sin(a) * 1.5, -u * 2.6, J[1] + Math.cos(a) * 1.5, .07, 2.6, .07, '#5a6474'); } at('torust', J[0], 2.55 - u * 2.6, J[1], 1.5, 1, 1.5, '#5a6474'); if (p === 0) R.glow(J[0], 1.2, J[1], 3.4, '#ff4a3a', .4 + .2 * Math.sin(R.t * 5)); } }
  draw1() { this.spotRing(this.foc()); }
}
TW.def({ id: 'fue', n: 'ふえおに', sub: 'つかまった人も 鬼になる', cat: 'hide', cols: ['#d8322a', '#ffd0a8'], orient: 'land', dur: 124, bgm: 'spooky', mapd: WD.MAPS, mapL: 'マップ', cls: Fue, score: v => v + '点',
  opts: o => '<span>時間</span>' + HD.seg(o, 'ut', ['110秒', '150秒', '80秒']) + '<span>住人</span>' + HD.seg(o, 'un', ['12人', '18人']), inf: o => '<em>' + (+o.sec ? o.sec + '秒' : ['110秒', '150秒', '80秒'][+o.ut || 0]) + '</em>', cupOpt: () => ({ ut: '0', un: '0', sec: 80 }), pack: o => Object.assign({ t: +o.ut || 0, n: +o.un || 0 }, +o.sec > 0 ? { sec: +o.sec } : {}),
  ctl: (t, m) => m ? [['スティック', '動く'], ['右を なぞる', '見まわす'], ['ボタン', 'かくれる・ダッシュ・ジャンプ']] : [['WASD', '動く'], ['マウス', '見まわす'], ['左クリック', 'かくれる・ダッシュ'], ['右クリック', 'しゃがむ'], ['スペース', 'ジャンプ', 'A']], pad: () => ['cam', 'ダッシュ', 'しゃがむ', 'ジャンプ'] });
})();
