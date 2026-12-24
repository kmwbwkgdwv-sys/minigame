/* kake.js — お絵かき対決。全員が 同じお題を かいて、いっせいに 見せる。いちばん いい絵に 投票
 *  G={rd, m:ようすの番号, w:ことば, used, pt, dg, cp} */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, TK, Table } = TW, A = TW.Audio, H = TW.HUD, { all, vote, seg, okv, qual } = TW.tk, sm = U.smooth;
class Kake extends TK {
  setup3() { const o = this.cfg.opt; this.N = +(o.n || 3); this.T = +(o.t || 60); if (!this.G.pt) this.W.G = { rd: 0, m: 0, w: '', used: [], um: [], pt: [0, 0, 0, 0], dg: 0, cp: {} }; }
  begin() { this.next1(); }
  next1() { const G = this.G; if (G.rd >= this.N) { this.go('fin', this.slots[0]); return; } G.rd++; G.dg++; G.cp = {}; const K = Object.keys(TW.OEKA_D), i = TW.pickN(K.length, G.used, 1)[0], j = TW.pickN(TW.MODS.length, G.um, 1)[0]; G.used.push(i); G.um.push(j); G.w = K[i]; G.m = j; this.go('q', this.slots[0]); }
  thm() { const G = this.G; return TW.MODS[G.m].t + ' <b>' + G.w + '</b>'; }
  addOf(i) { return TW.MODS[i].x; }
  plan(s) { const r = U.hash(this.G.dg * 7 + s, this.cfg.seed % 9973); return [this.G.w, Math.floor(r * 9999) + s, U.q(U.lerp(.3, [2.2, 1.7, 1.2][this.lv], r)), this.G.m, U.q(U.lerp(.6, .8, U.hash(s, this.G.dg))), Math.floor(r * 97) % 6, [0, 0, 1, 2, 3, 4, 0][Math.floor(r * 331) % 7]]; }
  sending() { return ['wr', 'wait', 'open', 'vt'].includes(this.W.ph); }
  camAim() { const W = this.W; return this.t < 0 || !['open', 'vt', 'res'].includes(W.ph) ? null : this.cam4(); }
  tagAt(s) { return ['open', 'vt', 'res'].includes(this.W.ph) ? this.tag4(s) : [this.seat(s).ux * 1.95 + (Math.abs(this.seat(s).ux) < .3 ? .9 : 0), .6, this.seat(s).uz * 1.95]; }
  tagOff() { return ['q', 'vt', 'fin'].includes(this.W.ph); }
  badge(s) { return this.W.ph === 'wr' ? (this.dn(s) ? '<em>できた！</em>' : 'かいています…') : this.G.pt[s] + '点'; }
  focus(s) { const W = this.W; if (W.ph === 'wr') { const q = this.seat(s); return this.dn(s) ? null : [q.ux * 1.3, .7, q.uz * 1.3]; } if (W.ph === 'vt' || W.ph === 'open') { const O = this.others(s); return this.eyeOf(O[Math.floor(this.el / 1.3 + s) % O.length]); } return null; }
  pose(s) { const W = this.W, d = W.d; if (W.ph === 'wr' || W.ph === 'wait') return this.dn(s) ? { armL: [.5, 1.1], armR: [.5, 1.1], eye: 'h' } : { armL: [.5, 1.05], armR: [.35 + Math.sin(this.t * 9 + s) * .12, 1.2 + Math.cos(this.t * 7 + s) * .1] }; if (W.ph === 'res') { const w = d.win.includes(s) && this.el > this.rT(d); return this.pose4(s, w ? { eye: 'h' } : {}, w ? Math.abs(Math.sin(this.el * 7)) * .16 : 0); } if (W.ph === 'open' || W.ph === 'vt') return this.pose4(s); return null; }
  rT(d) { return .6 + d.v.length * .45; }
  cards() {
    const W = this.W, d = W.d, el = this.el, G = this.G; this.sync(); if (this.t < 0 || !W.ph || W.ph === 'fin' || W.ph === 'q') return;
    for (const s of this.slots) { if (W.ph === 'wr' || W.ph === 'wait') { if (s !== this.my) this.board3(s, { w: .7, r: 1.5, y: .84, back: 1, tilt: .5 }); continue; } if (!['open', 'vt', 'res'].includes(W.ph)) continue; const i = this.dink(s); i.set(this.str(G.dg, s)); const b = Object.assign(this.b4(s), { ink: i }); if (W.ph === 'open') { const k = sm(.05, .42, el); b.turn = (1 - k) * Math.PI; if (s === this.my) b.k = k; b.y += Math.sin(k * Math.PI) * .25; } if (W.ph === 'res' && el > this.rT(d) && d.win.includes(s)) b.fr = '#ffc21a'; this.board3(s, b); if (W.ph === 'res') { const n = d.v.filter((q, i2) => q[1] === s && el > .8 + i2 * .45).length, p = this.b4(s); if (n) this.pin('v' + s, '<b>' + n + '</b>票', [p.x + p.w * .36, p.y + p.w * .3, p.z + .06], el > this.rT(d) && d.win.includes(s) ? 'no1' : ''); } }
    if (W.ph === 'res') this.arrows(d.v, el);
  }
  paint() {
    const G = this.G, W = this.W, d = W.d, el = this.el, me = this.me, o = { r: G.rd ? '<b>' + G.rd + '</b>／' + this.N + '回戦' : '', me: this.me1() }, on = ['open', 'vt', 'res'].includes(W.ph); this.shw = on ? G.dg + ':' + me : null;
    if (W.ph === 'q') { if (el > .2) o.big = '<div class="iq"><small>おなじ お題で 対決！</small><b>' + this.thm().replace(/<\/?b>/g, '') + '</b></div>'; } else if (W.ph === 'wr') { if (!this.dn(me)) o.pen = this.penO(this.thm() + '　のこり ' + Math.max(0, Math.ceil(d.T - el)) + '秒'); else o.m = this.wt1(d); if (this.demo) this.dmDraw(this.cpD(this.plan(me)), (el - .5) / 9); } else if (W.ph === 'wait') o.big = '<div class="ttl rd">そこまで！</div>'; else if (W.ph === 'open') { o.top = this.thm(); o.m = 'みんなの絵は こちら！'; } else if (W.ph === 'vt') { o.top = this.thm(); o.topc = 'lf'; if (this.ip && !d.v.some(q => q[0] === me)) { o.m = 'いちばん いい絵は <b>どれ？</b>'; o.c = 'my'; o.tg = s => s !== me; o.ton = s => this.send('vt', s); o.tl = 'vote'; } else o.m = 'ほかの人の 投票を まっています　<b>' + d.v.length + '／' + this.n + '</b>'; } else if (W.ph === 'res' && el > this.rT(d)) { o.big = '<div class="ttl yl">' + (d.win.length > 1 ? '引き分け！' : this.e1(d.win[0]) + ' の 勝ち！') + '</div>'; }
    this.ui2(o);
  }
  tgP(s) { const b = this.b4(s); return [b.x, b.y + b.w * .36 + .5, b.z]; }
  cpuV(s) { const O = this.others(s); let b = O[0], bv = -1; for (const k of O) { const v = qual(this.str(this.G.dg, k)) * .75 + Math.random() * .6; if (v > bv) { bv = v; b = k; } } return b; }
}
Kake.PH = {
  q: { on: () => A.play('taiko'), t: 2.6, out(g, d, s) { g.go('wr', s, { nd: g.slots.slice(), dn: [], at: g.ats(9.5, Math.min(26, g.T * .6)), T: g.T }); } },
  wr: all({ take(g, s) { if (!g.hum(s)) g.G.cp[g.G.dg + ':' + s] = g.plan(s); }, next: g => g.go('wait', g.slots[0]) }),
  wait: { on: () => A.play('end'), t: 1.4, out: g => g.go('open', g.slots[0]) }, open: { on: () => A.play('fan'), t: 2.8, out: g => g.go('vt', g.slots[0], { v: [], ok: g.slots.slice(), T: 40 }) },
  vt: vote({ cpu: (g, s) => g.cpuV(s), next(g, d) { const c = [0, 0, 0, 0]; d.v.forEach(q => c[q[1]]++); const m = Math.max(...c), win = g.slots.filter(s => c[s] === m); g.go('res', win[0], { v: d.v, win, c }); } }),
  res: { on(g, d) { A.play('big'); d.v.forEach((q, i) => g.cue(.55 + i * .45, () => A.play('pop'))); g.cue(g.rT(d), () => { A.play('fan'); d.win.forEach(s => { const p = s === g.my ? [0, 1.4, 1.4] : g.headPos(s); FX.confetti(p[0], 2, p[2], 34, 1, 5); }); }); }, t: (g, d) => g.rT(d) + 3.2, out(g, d) { g.gain(g.slots.map(s => [s, d.c[s] * 2 + (d.win.includes(s) && d.win.length < g.n ? 1 : 0)])); g.go('gap', g.slots[0]); } },
  gap: { t: 1.2, out: g => g.next1() }, fin: { on: () => A.play('end'), t: 1, out: g => g.finish(g.G.pt.slice(), '') }
};
TW.defCard({ id: 'kake', tab: 'talk', n: 'お絵かき対決', sub: 'おなじ お題で だれが いちばん？', cols: ['#e0559a', '#fff0c2'], cls: Kake, bgm: 'cardA', big: 1, all4: 1, score: v => v + '点', ctl: (t, touch) => [[touch ? '指' : 'マウス', '絵を かく'], ['▼名前', 'いい絵に 投票']],
  opts: o => '<span>回数</span>' + seg(o, 'n', '3', [['2', '2回'], ['3', '3回'], ['5', '5回']]) + '<span>かく時間</span>' + seg(o, 't', '60', [['30', '30秒'], ['60', '60秒'], ['90', '90秒']]), pack: o => ({ n: okv(o, 'n', '3', ['2', '3', '5']), t: okv(o, 't', '60', ['30', '60', '90']) }), note: o => '約' + Math.round(+(o.n || 3) * 1.6) + '分' });
})();
