/* hen.js — へんしんかくれんぼ。町の物に へんしんして かくれる人と、ハンマーで さがす鬼
 *  かくれる人: A=へんしん(近くの物と 同じになる)/もどる  B=口ぶえ(点になる。音で ばれる)
 *  鬼: A=たたく(ちがう物を たたくと 1秒 くらくら)  B=すず(近くの人が ぶるっと ふるえる) */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A } = TW, WD = TW.Wide, HD = TW.Hide, at = R.at, cl = U.clamp, PI = Math.PI, PK = HD.PK, { SP } = HD.K;
class Hen extends HD {
  times(o) { return { h: 20, s: +o.sec || [65, 80, 110][o.t === undefined ? 1 : +o.t] || 80 }; }
  setup() { this.outGhost = true; this.slots.forEach(s => { Object.assign(this.A[s], { sz: 0, tg: null }); }); }
  enter(a) { super.enter(a); a.sz = 0; a.tg = null; }
  speed(a, oni) { return super.speed(a, oni) * (!oni && a.k >= 0 ? .55 : 1); }
  /* たたける物(おいてある物も へんしんした人も まぜて、いちばん 正面のもの) */
  target(a, dir) { let b = null, bv = 1e9; const see = (x, z, r, o) => { const X = x - a.x, Z = z - a.z, d = Math.hypot(X, Z), g = d - r; if (g > 1.35 || Math.abs((o.y || 0) - a.y) > 1.3) return; const an = Math.abs(U.wrap(Math.atan2(X, Z) - dir)); if (an > 1.25 && g > .25) return; const v = g + an * .7; if (v < bv) { bv = v; b = Object.assign({ x, z, r }, o); } }; for (const s of this.wd.near(a.x, a.z)) if (s.t === 'pr' || s.t === 'sp') see(s.x, s.z, s.rd || Math.min(s.w, s.d), { y: s.y0, i: 1 }); for (const s of this.slots) { const e = this.A[s]; if (e === a || !this.alive(s)) continue; see(e.x, e.z, e.k >= 0 ? this.prK(e.k).r : .4, { y: e.y, s }); } return b; }
  propNear(a) { let b = null, bd = 1.5; for (const q of this.wd.props) { const d = Math.hypot(q.x - a.x, q.z - a.z) - q.r; if (d < bd && Math.abs(q.y - a.y) < 1.5) { bd = d; b = q; } } return b; }
  act1(a, inp, h, oni) {
    const W = this.W, p = W.rd.p; if (oni) {
      a.tg = this.target(a, this.isMe(a.s) && !a.go ? this.cy : a.dir); if (inp.ap && a.cd <= 0) { const t = a.tg; a.cd = .62; if (t) a.dir = Math.atan2(t.x - a.x, t.z - a.z); else if (this.isMe(a.s) && !a.go) a.dir = this.cy; a.sw = this.simT; this.emit(a.s, 'sw', t ? (t.s === undefined ? -1 : t.s) : -2, t ? U.q(t.x) : 0, t ? U.q(t.z) : 0); if (t && t.s === undefined) a.dz = 1; }
      if (inp.bp && a.cd2 <= 0) { a.cd2 = 14; this.emit(a.s, 'bl'); } return;
    }
    if (W.out[a.s]) { if (inp.bp && a.cd2 <= 0) { a.cd2 = 5; this.emit(a.s, 'wh', 1); } return; }
    if (inp.ap && a.cd <= 0) { a.cd = .35; const q = this.propNear(a), k = q ? PK.indexOf(q.k) : -1; if (q && k !== a.k) { a.k = k; a.dir = q.ry; this.emit(a.s, 'tf', k); } else if (a.k >= 0) { a.k = -1; this.emit(a.s, 'tf', -1); } else if (this.isMe(a.s)) { A.play('ng'); H.log('へんしんしたい物の 近くで おしてね'); } }
    if (p !== 1) return; a.sz += h; if (inp.bp && a.cd2 <= 0) { a.cd2 = 5; a.sz = 0; this.emit(a.s, 'wh', 0); } else if (a.sz > 26) { a.sz = 0; this.emit(a.s, 'sn'); }
  }
  /* ---- 出来事 ---- */
  on_tf(s, [k]) { const a = this.A[s]; if (!a.mine) a.k = k; FX.smoke(a.x, a.y + .5, a.z, 9, '#ffffff', .6); this.sfx(a.x, a.z, 'poof', .9, 15); if (this.isMe(s) && k >= 0) FX.pop(a.x, a.y + 1.9, a.z, WD.PR[PK[k]].n + 'に へんしん', '#ffe27a', .8); }
  on_sw(s, [t, x, z]) {
    const a = this.A[s]; if (!a.mine) { a.sw = this.simT; if (t === -1) a.dz = 1; } this.sfx(a.x, a.z, t === -2 ? 'hop' : 'pico', .9, 22); if (t === -2) return; if (t === -1) { FX.hit(x, .9, z, '#cfd6e4'); if (Math.hypot(this.foc().x - x, this.foc().z - z) < 18) FX.pop(x, 1.9, z, 'はずれ', '#dfe6f4', .8); return; }
    const e = this.A[t]; FX.hit(e.x, e.y + .8, e.z); if (this.host && this.W.rd.p === 1 && this.out1(t, s)) { this.add(s, 5); this.hemit('fd', t, s); }
  }
  hon_fd([t, s]) { const e = this.A[t]; e.k = -1; e.shv = 0; FX.smoke(e.x, e.y + .6, e.z, 12, '#ffffff', .8); FX.confetti(e.x, e.y + 1.2, e.z, 14, 1, 5); this.sfx(e.x, e.z, 'found', 1, 40); H.log(this.nm(s) + ' が ' + this.nm(t) + ' を見つけた', this.col(s)); if (this.isMe(t)) { H.banner('見つかった！', 'bad', 1500); H.vib([50, 40, 90]); R.shake(.2); } else if (this.isMe(s)) { FX.pop(e.x, e.y + 2.2, e.z, '見つけた！ +5', '#ffe27a', 1.1); H.vib(50); } }
  on_wh(s, [g]) { const a = this.A[s], y = a.y + (a.k >= 0 ? this.prK(a.k).h : 1.5); this.note(a.x, y, a.z, '♪', '#9fe6ff'); this.sfx(a.x, a.z, 'fuee', 1, 34); this.heard(a, g ? 4 : 2.2); if (this.host && !g && this.W.rd.p === 1 && !this.W.out[s]) { const n = this.nearest(a, this.threat(a)); this.add(s, n && n.d < 18 ? 2 : 1); } if (this.isMe(s) && !g) FX.pop(a.x, y + .5, a.z, '+1', '#9fe6ff', .8); }
  on_sn(s) { const a = this.A[s]; this.note(a.x, a.y + (a.k >= 0 ? this.prK(a.k).h : 1.5), a.z, 'ハクション！', '#ffd1dc'); this.sfx(a.x, a.z, 'achoo', 1, 30); a.shv = .5; this.heard(a, 3); }
  /* 音を聞いた CPUの鬼は 見に行く */
  heard(a, er) { for (const s of this.onis()) { const o = this.A[s], b = this.brain[s]; if (!o.mine || this.isMe(s)) continue; if (Math.hypot(o.x - a.x, o.z - a.z) < 34) b.hear = [a.x + U.rr(-er, er), a.z + U.rr(-er, er), a.y, this.simT]; } }
  note(x, y, z, t, c) { const f = this.watch(); if (Math.hypot(f.x - x, f.z - z) < 32) FX.pop(x, y + .3, z, t, c, .95); FX.ring(x, y - .3, z, 1.1, c, .5); }
  on_bl(s) { const a = this.A[s]; this.sfx(a.x, a.z, 'bell', 1, 40); for (let i = 0; i < 2; i++) FX.add({ x: a.x, y: a.y + .2 + i * .2, z: a.z, mesh: 'ring', s0: .6, s1: 18 - i * 3, sy: .01, col: '#ffe27a', life: .8 + i * .12, fade: 1, e: .9, a: .7, ease: 1 }); for (const t of this.left()) { const e = this.A[t]; if (Math.hypot(e.x - a.x, e.z - a.z) > 18) continue; e.shv = 1.3; this.sfx(e.x, e.z, 'gasa', .9, 16); if (this.isMe(t)) { FX.pop(e.x, e.y + 1.7, e.z, 'ぶるっ！', '#9fe6ff', .9); H.vib(60); } const b = this.brain[s]; if (a.mine && !this.isMe(s) && this.wd.see([a.x, a.y + 1.4, a.z], [e.x, e.y + .6, e.z]) && Math.random() < [.18, .32, .6][Math.max(0, this.lv)]) (b.su || (b.su = {}))[t] = 1.2; } }
  /* ---- 点 ---- */
  play(h, t) { this.every(6, t, () => { for (const s of this.left()) this.add(s, 1); }); }
  done() { return !this.left().length; }
  bonus() { for (const s of this.left()) this.add(s, 5); }
  seekTxt() { return 'さがす時間 スタート！'; } endTxt(n) { return n ? n + '人 かくれきった！ +5' : 'みんな 見つかった！'; }

  /* ---- CPU ---- */
  think(a, b, h, p) {
    const o = { x: 0, y: 0 }, t = this.simT, D = this.wd, lv = Math.max(0, this.lv), oni = this.oni(a.s); if (p === 0 && oni) return o;
    if (oni) {
      const S = b.su || (b.su = {}); let tg = -1; for (const s of this.left()) { const e = this.A[s], d = Math.hypot(e.x - a.x, e.z - a.z); if (this.sees(a, e, 16, 1.2)) { let r = e.k >= 0 ? (e.mv > .2 ? 1.8 : e.shv > 0 ? .5 : [.006, .012, .028][lv] * (d < 5 ? 2 : 1)) : 3; if (b.hear && Math.hypot(b.hear[0] - e.x, b.hear[1] - e.z) < 5 && d < 7) r *= [3, 5, 9][lv]; S[s] = Math.min(1.6, (S[s] || 0) + r * h); if (S[s] >= 1) b.st = t; } else S[s] = Math.max(0, (S[s] || 0) - h * .22); if ((S[s] || 0) >= 1 && (tg < 0 || d < Math.hypot(this.A[tg].x - a.x, this.A[tg].z - a.z))) tg = s; }
      if (tg >= 0) { const e = this.A[tg], d = Math.hypot(e.x - a.x, e.z - a.z) - (e.k >= 0 ? this.prK(e.k).r : .4); this.mrg(o, this.route(a, b, [e.x, e.z, e.y], .5)); if (d < 1.15) { const y = Math.atan2(e.x - a.x, e.z - a.z); o.x = Math.sin(y) * .4; o.y = -Math.cos(y) * .4; if (Math.abs(U.wrap(y - a.dir)) < .5 && t > (b.hT || 0)) { o.ap = true; b.hT = t + [.9, .75, .65][lv]; } } return o; }
      if (a.cd2 <= 0 && Math.random() < h * .25) o.bp = true; if (b.hear && t - b.hear[3] < 9) { const r = this.route(a, b, b.hear, 1.2); if (r.there || r.no) { b.hear[3] = Math.min(b.hear[3], t - 7.4); b.go = null; } return this.mrg(o, r); } b.hear = null;
      /* ときどき あやしい物を たたいてみる */ if (t > (b.ck || (b.ck = t + 4))) { b.ck = t + U.rr(7, 13); const L0 = D.props.filter(q => Math.hypot(q.x - a.x, q.z - a.z) < 6); b.cq = L0.length ? U.pick(L0) : null; b.cT = t + 4; } if (b.cq && t < b.cT) { const q = b.cq, d = Math.hypot(q.x - a.x, q.z - a.z) - q.r; if (d < 1.1) { const y = Math.atan2(q.x - a.x, q.z - a.z); o.x = Math.sin(y) * .35; o.y = -Math.cos(y) * .35; if (Math.abs(U.wrap(y - a.dir)) < .5) { o.ap = true; b.cq = null; } return o; } return this.mrg(o, this.route(a, b, [q.x + (a.x - q.x) / (d + q.r) * (q.r + .8), q.z + (a.z - q.z) / (d + q.r) * (q.r + .8), q.y], .3)); }
      return this.mrg(o, this.route(a, b, this.prowl(a, b), 1));
    }
    if (this.W.out[a.s]) { const n = this.nearest(a, this.threat(a)); if (a.cd2 <= 0 && Math.random() < h * .4) o.bp = true; if (!b.go || t > b.gT) { const q = this.findNode(q => -Math.abs(Math.hypot(q.x - (n ? n.o.x : 0), q.z - (n ? n.o.z : 0)) - 9) + Math.random() * 6); b.go = [q.x, q.z, q.y]; b.gT = t + 5; } return this.mrg(o, this.route(a, b, b.go, 1)); }
    /* かくれる人: 物の となりへ行って、同じ物になる */
    const E = this.threat(a), n = this.nearest(a, E); if (b.run && p === 1) { if (!n || n.d > 17 || t > b.run) { b.run = 0; b.pl = null; } else { if (a.k >= 0 && a.cd <= 0) { o.ap = !this.propNear(a) || PK[a.k] === this.propNear(a).k; } return this.mrg(o, this.flee(a, b, E)); } }
    if (!b.pl) { let bv = -1e9; for (let i = 0; i < 26; i++) { const q = D.props[Math.floor(Math.random() * D.props.length)], d = Math.hypot(q.x - this.C[0], q.z - this.C[1]); let v = Math.random() * 12 - Math.abs(d - 30) * .35 - Math.hypot(q.x - a.x, q.z - a.z) * (p === 1 ? .5 : .1) + (D.inside(q.x, q.z) >= 0 ? 2 : 0); if (p === 1 && n) v += Math.min(20, Math.hypot(q.x - n.o.x, q.z - n.o.z)) * .5; for (const s of this.hiders()) if (s !== a.s && this.brain[s].pl) v -= Math.max(0, 9 - Math.hypot(this.brain[s].pl.x - q.x, this.brain[s].pl.z - q.z)); if (v > bv) { bv = v; b.pl = q; } } const q = b.pl, L0 = D.good.filter(m => { const d = Math.hypot(m.x - q.x, m.z - q.z); return d > q.r + .5 && d < q.r + 1.5 && Math.abs(m.y - q.y) < .4; }); const m = L0.length ? U.pick(L0) : q.n; b.ps = [m.x + U.rr(-.2, .2), m.z + U.rr(-.2, .2), m.y]; b.dn = false; b.pt = t; }
    if (!b.dn) { const r = this.route(a, b, b.ps, .3); if (r.there || (t - b.pt > 14 && this.propNear(a))) { b.dn = true; b.dt = t; } else if (r.no && t - b.pt > 3) b.pl = null; if (n && p === 1 && n.d < 9 && this.sees(n.o, a, 14, 1.3) && a.k < 0) b.run = t + 6; return this.mrg(o, r); }
    if (a.k < 0 && a.cd <= 0) { if (this.propNear(a)) o.ap = true; else b.pl = null; } if (p !== 1) return o;
    if (n && n.d < 3.4 && n.o.sw > t - .5 && t - b.dt > 1 && Math.random() < h * [.6, 1.4, 2.4][lv]) b.run = t + 7; if (a.cd2 <= 0 && t > (b.wT || (b.wT = t + U.rr(2, 8)))) { b.wT = t + U.rr(6, 14); if (!n || n.d > [16, 11, 8][lv]) o.bp = true; } return o;
  }

  /* ---- 画面 ---- */
  packH(a) { return [a.sw > this.simT - .3 ? 1 : 0]; } unpackH() {}
  acts(F, oni, p) { if (oni) return ['たたく', 'すず', 'ジャンプ', 0, F.cd2]; if (this.W.out[F.s]) return [null, 'にせの\n口ぶえ', 'ジャンプ', 0, F.cd2]; const q = this.propNear(F); return [F.k >= 0 && !(q && PK.indexOf(q.k) !== F.k) ? 'もどる' : 'へんしん', '口ぶえ', 'ジャンプ', F.k < 0 && !q ? 1 : 0, p === 1 ? F.cd2 : 1]; }
  say(F, oni, p, rm) { if (p === 2) return ''; if (oni) return p === 0 ? '' : 'へんしんした人を さがして たたこう　のこり ' + this.left().length + '人'; if (this.W.out[F.s]) return 'おばけになった！ にせの口ぶえで 鬼を まよわせよう'; if (p === 0) return F.k < 0 ? '物の近くで「へんしん」して かくれよう' : 'いいね！ あと ' + Math.ceil(rm) + '秒で 鬼が来る'; return F.k < 0 ? '見つかりやすいよ！ 物に へんしんしよう' : '口ぶえで +1点。でも 音で ばれるかも'; }
  pose(a, s, oni) { if (!oni) return {}; const u = (this.simT - a.sw) / .32, k = u >= 0 && u < 1 ? Math.sin(u * PI) : 0; return { armR: [.3, .5 + (u >= 0 && u < 1 ? 1.9 - u * 1.6 : 0)], tool: (q, x, y, z) => { if (q > 0) HD.hammer(x, y, z, -.5 + k * 1.9 - (u >= 0 && u < .3 ? .9 : 0)); } }; }
  draw1(dt, F) { const p = this.W.rd.p; if (F !== this.foc() && !this.demo) return; if (this.oni(F.s) && p === 1 && F.tg && F.dz <= 0) { const q = F.tg; Mo.ring(q.x, (q.y || 0) + .03, q.z, '#ff5148', q.r + .28 + Math.sin(R.t * 8) * .04, .95); } if (!this.oni(F.s) && this.alive(F.s)) { const q = this.propNear(F); if (q && PK.indexOf(q.k) !== F.k) Mo.ring(q.x, q.y + .03, q.z, '#5fd0ff', q.r + .26 + Math.sin(R.t * 6) * .04, .95); }
    if (p === 2) for (const s of this.left()) { const a = this.A[s]; at('cone', a.x, a.y + 9, a.z, .9, -8, .9, '#ffe27a', { a: .28, e: 1, r: 0 }); } }
}
TW.def({ id: 'hen', n: 'へんしんかくれんぼ', sub: '物に へんしんして かくれよう', cat: 'hide', cols: ['#7a5ad8', '#ffe08a'], orient: 'land', dur: 208, bgm: 'sneak', mapd: WD.MAPS, mapL: 'マップ', cls: Hen, score: v => v + '点',
  opts: o => '<span>さがす時間</span>' + HD.seg(o, 'ht', ['80秒', '110秒', '65秒']) + '<span>鬼(個人戦)</span>' + HD.seg(o, 'hon', ['2人ずつ', '1人ずつ']), inf: o => '<em>' + (+o.sec ? o.sec + '秒' : ['80秒', '110秒', '65秒'][+o.ht || 0]) + '</em>', cupOpt: () => ({ ht: '0', hon: '0', sec: 55 }), pack: o => Object.assign({ t: [1, 2, 0][+o.ht || 0], on: +o.hon || 0 }, +o.sec > 0 ? { sec: +o.sec } : {}),
  ctl: (t, m) => m ? [['スティック', '動く'], ['右を なぞる', '見まわす'], ['ボタン', 'へんしん・たたく・口ぶえ']] : [['WASD', '動く'], ['マウス', '見まわす'], ['左クリック', 'へんしん・たたく'], ['右クリック', '口ぶえ・すず'], ['スペース', 'ジャンプ', 'A']], pad: g => { const q = g.acts(g.foc(), g.oni(g.foc().s), 0); return ['cam', q[0], q[1], q[2]]; } });
void Mo; void SP; void cl;
})();
