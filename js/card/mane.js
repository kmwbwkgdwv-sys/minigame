/* mane.js — まねっこお絵かき。お手本を 数秒だけ見て、おぼえて かく。どれだけ にているかを 機械が 採点する
 *  G={rd, w:お題, used, pt, dg, cp}   採点は リーダーの端末が、みんなの線から まとめて行う */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, TK, Pen } = TW, A = TW.Audio, H = TW.HUD, { drawOf, like, all, seg, okv } = TW.tk, sm = U.smooth;
class Mane extends TK {
  setup3() { const o = this.cfg.opt; this.N = +(o.n || 3); this.T = +(o.t || 45); this.S = { 0: 8, 1: 5, 2: 3 }[o.s || '1'] || 5; if (!this.G.pt) this.W.G = { rd: 0, w: '', used: [], pt: [0, 0, 0, 0], dg: 0, cp: {} }; }
  begin() { this.next1(); }
  next1() { const G = this.G; if (G.rd >= this.N) { this.go('fin', this.slots[0]); return; } G.rd++; G.dg++; G.cp = {}; const K = Object.keys(TW.OEKA_D), i = TW.pickN(K.length, G.used, 1)[0]; G.used.push(i); G.w = K[i]; this.go('look', this.slots[0]); }
  /* CPUの まね(うまさは 強さと 運しだい) */
  plan(s) { const r = U.hash(this.G.dg * 5 + s, this.cfg.seed % 9973), j = U.lerp(...[[1.5, 2.9], [.9, 2.3], [.4, 1.5]][this.lv], r); return [this.G.w, Math.floor(r * 9999) + s, U.q(this.demo && s === this.me ? .7 : j)]; }
  sending() { return this.W.ph === 'wr' || this.W.ph === 'wait'; }
  camAim() { const W = this.W; if (this.t < 0) return null; if (W.ph === 'look') return this.camC(); if (W.ph === 'open') return this.cam4(); return null; }
  tagAt(s) { return this.W.ph === 'open' ? this.tag4(s) : [this.seat(s).ux * 1.95 + (Math.abs(this.seat(s).ux) < .3 ? .9 : 0), .6, this.seat(s).uz * 1.95]; }
  tagOff(s) { return this.W.ph === 'look' && Math.abs(this.seat(s).ux) < .3; }
  badge(s) { return this.W.ph === 'wr' ? (this.dn(s) ? '<em>できた！</em>' : 'かいています…') : this.G.pt[s] + '点'; }
  focus(s) { const W = this.W; if (W.ph === 'look') return [0, 1.2, 0]; if (W.ph === 'wr') { const q = this.seat(s); return this.dn(s) ? null : [q.ux * 1.3, .7, q.uz * 1.3]; } return null; }
  pose(s) { const W = this.W, d = W.d; if (W.ph === 'wr' || W.ph === 'wait') return this.dn(s) ? { armL: [.5, 1.1], armR: [.5, 1.1], eye: 'h' } : { armL: [.5, 1.05], armR: [.35 + Math.sin(this.t * 9 + s) * .12, 1.2 + Math.cos(this.t * 7 + s) * .1] }; if (W.ph === 'open') { const k = d.od.indexOf(s), on = this.el > this.at2(k); return this.pose4(s, on ? { eye: k === d.od.length - 1 ? 'h' : d.sc[s] < 40 ? 'x' : undefined } : {}, on && k === d.od.length - 1 ? Math.abs(Math.sin(this.el * 7)) * .14 : 0); } return null; }
  at2(k) { return .9 + k * 1.15; }
  cards() {
    const W = this.W, d = W.d, el = this.el, G = this.G; this.sync(); if (this.t < 0 || !W.ph || W.ph === 'fin') return; const ref = this.dink(0); ref.set(drawOf(G.w));
    if (W.ph === 'look') { this.boardC(ref, { k: U.backOut(sm(.1, .5, el)) * (1 - sm(this.S + 1.05, this.S + 1.25, el)) }); return; }
    for (const s of this.slots) { if (W.ph === 'wr' || W.ph === 'wait') { if (s !== this.my) this.board3(s, { w: .7, r: 1.5, y: .84, back: 1, tilt: .5 }); continue; } if (W.ph !== 'open') continue; const i = this.dink(s + 1); i.set(this.str(G.dg, s)); const k = sm(.05, .42, el), b = Object.assign(this.b4(s), { ink: i }); b.turn = (1 - k) * Math.PI; if (s === this.my) b.k = k; this.board3(s, b); const n = d.od.indexOf(s), q = el - this.at2(n); if (q > 0) { const v = Math.round(d.sc[s] * sm(0, .7, q)), p = this.b4(s); this.pin('s' + s, '<b>' + v + '</b>点', [p.x + p.w * .36, p.y + p.w * .3, p.z + .06], q > .75 && n === d.od.length - 1 ? 'no1' : ''); } }
  }
  paint() {
    const G = this.G, W = this.W, d = W.d, el = this.el, me = this.me, o = { r: G.rd ? '<b>' + G.rd + '</b>／' + this.N + '枚目' : '', me: this.me1() }; this.shw = W.ph === 'open' ? G.dg + ':' + me : null;
    if (W.ph === 'look') { const n = Math.ceil(this.S + .6 - el); o.top = '<small>お手本</small><b>おぼえて！</b>'; o.tm = Math.max(0, n); } else if (W.ph === 'wr') { if (!this.dn(me)) o.pen = this.penO('お手本を <b>思い出して</b> かこう　のこり ' + Math.max(0, Math.ceil(d.T - el)) + '秒'); else o.m = this.wt1(d); this.dmDraw(this.demo ? drawOf(...this.plan(me)) : '', (el - .5) / 8); } else if (W.ph === 'wait') o.big = '<div class="ttl rd">そこまで！</div>'; else if (W.ph === 'open') { o.m = el > this.at2(this.n) ? '1位は <b>' + this.e1(d.od[this.n - 1]) + '</b>！' : 'お手本に いちばん 近いのは…'; }
    this.smp(W.ph === 'open' ? this.dink(0) : null); this.ui2(o);
  }
}
Mane.PH = {
  look: { on(g) { A.play('taiko'); for (let i = 0; i < 3; i++) g.cue(g.S - 2.4 + i, () => A.play('tick')); g.cue(g.S + 1.05, () => A.play('whoosh')); }, t: g => g.S + 1.35, out(g, d, s) { g.go('wr', s, { nd: g.slots.slice(), dn: [], at: g.ats(8.5, Math.min(22, g.T * .7)), T: g.T }); } },
  wr: all({ take(g, s) { if (!g.hum(s)) g.G.cp[g.G.dg + ':' + s] = g.plan(s); }, next: (g, d) => g.go('wait', g.slots[0]) }),
  wait: { on: () => A.play('end'), t: 1.5, out(g) { const sc = {}, r = drawOf(g.G.w); g.slots.forEach(s => { sc[s] = like(r, g.str(g.G.dg, s)); }); g.go('open', g.slots[0], { sc, od: g.slots.slice().sort((a, b) => sc[a] - sc[b]) }); } },
  open: { on(g, d) { A.play('big'); d.od.forEach((s, k) => { g.cue(g.at2(k), () => A.play('up')); g.cue(g.at2(k) + .7, () => { A.play(k === g.n - 1 ? 'fan' : 'don'); if (k === g.n - 1) { const p = s === g.my ? [0, 1.4, 1.4] : g.headPos(s); FX.confetti(p[0], 2, p[2], 30, 1, 5); } }); }); }, t: g => g.at2(g.n - 1) + 3.4, out(g, d) { g.gain(g.slots.map(s => [s, d.sc[s]])); g.go('gap', g.slots[0]); } },
  gap: { t: 1.3, out: g => g.next1() }, fin: { on: () => A.play('end'), t: 1, out: g => g.finish(g.G.pt.slice(), '') }
};
TW.defCard({ id: 'mane', tab: 'talk', n: 'まねっこお絵かき', sub: 'お手本を おぼえて そっくりに かけ', cols: ['#1fa367', '#ffe9a8'], cls: Mane, bgm: 'cardA', big: 1, score: v => v + '点', ctl: (t, touch) => [[touch ? '指' : 'マウス', 'お手本を 思い出して かく'], ['できた！', '出す']],
  opts: o => '<span>枚数</span>' + seg(o, 'n', '3', [['3', '3枚'], ['5', '5枚'], ['8', '8枚']]) + '<span>お手本</span>' + seg(o, 's', '1', [['0', '8秒'], ['1', '5秒'], ['2', '3秒']]) + '<span>かく時間</span>' + seg(o, 't', '45', [['30', '30秒'], ['45', '45秒'], ['60', '60秒']]), pack: o => ({ n: okv(o, 'n', '3', ['3', '5', '8']), s: okv(o, 's', '1', ['0', '1', '2']), t: okv(o, 't', '45', ['30', '45', '60']) }), note: o => '約' + Math.round((+(o.n || 3)) * 1.2) + '分' });
})();
