/* usot.js — うそタイトル。へんなお題の絵を 1枚ずつ見せて、ほかの人が「それっぽい うそのタイトル」を作る。本物を 見やぶれ
 *  G={lp:何周目, th:{席:[ようす,ことば]}, od:見せる順, i:何枚目, pt, dg, cp}   W.d.op=[[タイトル, 作った人たち(-1=本物)]] */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, TK, Table, Pen } = TW, A = TW.Audio, H = TW.HUD, { all, seg, okv } = TW.tk, norm = Pen.norm, sm = U.smooth;
class Usot extends TK {
  setup3() { const o = this.cfg.opt; this.N = +(o.n || 1); this.T = +(o.t || 90); this.up4 = .7; if (!this.G.pt) this.W.G = { lp: 0, th: {}, od: [], i: -1, used: [], um: [], pt: [0, 0, 0, 0], dg: 0, cp: {} }; }
  begin() { this.lap1(); }
  lap1() { const G = this.G; if (G.lp >= this.N) { this.go('fin', this.slots[0]); return; } G.lp++; G.dg++; G.th = {}; G.i = -1; const K = Object.keys(TW.OEKA_D), a = TW.pickN(K.length, G.used, this.n), b = TW.pickN(TW.MODS.length, G.um, this.n); G.used.push(...a); G.um.push(...b); this.slots.forEach((s, i) => { G.th[s] = [b[i], K[a[i]]]; }); G.od = TW.shuf(this.slots.slice()); if (this.demo) G.od = G.od.filter(s => s !== this.me).concat(this.me); this.go('wr', this.slots[0], { nd: this.slots.slice(), dn: [], at: this.ats(10, Math.min(30, this.T * .55)), T: this.T }); }
  ttl(s) { const t = this.G.th[s]; return t ? TW.MODS[t[0]].t + ' ' + t[1] : ''; }
  addOf(i) { return TW.MODS[i].x; }
  plan(s) { const r = U.hash(this.G.dg * 7 + s, this.cfg.seed % 9973), t = this.G.th[s]; return [t[1], Math.floor(r * 9999) + s, U.q(U.lerp(.3, [1.9, 1.4, 1][this.lv], r)), t[0], .66, Math.floor(r * 77) % 4 ? 0 : 1 + Math.floor(r * 971) % 5, 0]; }
  sending() { return ['wr', 'wait'].includes(this.W.ph); }
  get vxT() { return 'えらべませんでした'; }
  get au() { return this.G.od[this.G.i]; }
  nx1() { const G = this.G; G.i++; if (G.i >= G.od.length) { this.lap1(); return; } const s = G.od[G.i], nd = this.others(s); this.go('ft', s, { nd, dn: [], at: this.ats(4, 11), T: 45, f: {} }); }
  camAim() { const W = this.W; if (this.t < 0 || !['ft', 'pk', 'op'].includes(W.ph)) return null; const my = W.s === this.my, rt = this.ip && !my && (W.ph === 'pk' || (W.ph === 'ft' && !this.dn(this.me))); if (my) return W.ph === 'op' ? { eye: [0, 1.5, 2.86], at: [0, .813, 0], k: 5, sh: -.3 } : null; return this.camS(W.s, rt ? .55 : W.ph === 'op' ? .62 : 0); }
  tagOff(s) { const W = this.W; return ['ft', 'pk', 'op'].includes(W.ph) && (s === W.s || (W.s === this.my && Math.abs(this.seat(s).ux) < .3)); }
  badge(s) { return this.W.ph === 'wr' ? (this.dn(s) ? '<em>できた！</em>' : 'かいています…') : this.G.pt[s] + '点'; }
  focus(s) { const W = this.W; if (W.ph === 'wr') { const q = this.seat(s); return this.dn(s) ? null : [q.ux * 1.3, .7, q.uz * 1.3]; } if (['ft', 'pk', 'op'].includes(W.ph)) return s === W.s ? null : [this.seat(W.s).ux * 1.5, 1.05, this.seat(W.s).uz * 1.5]; return null; }
  pose(s) { const W = this.W; if (W.ph === 'wr' || W.ph === 'wait') return this.dn(s) ? { armL: [.5, 1.1], armR: [.5, 1.1], eye: 'h' } : { armL: [.5, 1.05], armR: [.35 + Math.sin(this.t * 9 + s) * .12, 1.2 + Math.cos(this.t * 7 + s) * .1] }; if (['ft', 'pk', 'op'].includes(W.ph) && s === W.s) return this.poseS(s); return null; }
  cards() {
    const W = this.W, G = this.G, el = this.el; this.sync(); if (this.t < 0 || !W.ph) return; if (W.ph === 'wr' || W.ph === 'wait') { for (const s of this.slots) if (s !== this.my) this.board3(s, { w: .7, r: 1.5, y: .84, back: 1, tilt: .5 }); return; } if (!['ft', 'pk', 'op'].includes(W.ph)) return;
    const i = this.dink(0); i.set(this.str(G.dg, W.s)); this.boardS(W.s, { ink: i, k: W.ph === 'ft' ? U.backOut(sm(0, .4, el)) : 1 });
  }
  /* 発表の順: だまされた人がいる うそ → さいごに 本物 */
  opT(k) { return 1 + k * 2.1; }
  paint() {
    const G = this.G, W = this.W, d = W.d, el = this.el, me = this.me, my = W.s === me, o = { r: G.i >= 0 && W.ph !== 'wr' ? '<b>' + (G.i + 1) + '</b>／' + G.od.length + '枚目' + (this.N > 1 ? '<br>' + G.lp + '周目' : '') : '', me: this.me1() }; this.shw = ['ft', 'pk', 'op'].includes(W.ph) ? G.dg + ':' + W.s : null;
    if (W.ph === 'wr') { if (!this.dn(me)) o.pen = this.penO('お題「<b>' + this.ttl(me) + '</b>」' + this.lfT(d)); else o.m = this.wt1(d); if (this.demo) this.dmDraw(this.cpD(this.plan(me)), (el - .5) / 8.5); } else if (W.ph === 'wait') o.big = this.endT('みんな できた！');
    else if (W.ph === 'ft') { o.top = this.e1(W.s) + ' の絵'; o.tm = d.T - el; if (my) o.m = 'みんなが <b>うそのタイトル</b>を 考えています　' + d.dn.length + '／' + d.nd.length; else if (this.dn(me)) o.m = this.wt1(d); else { o.kana = { id: 'f' + W.pn, max: 16, ok: 'これで だます', ph: 'うそのタイトル', go: t => this.send('ok', t, 1) }; if (this.demo) this.dmType(this.lie(me), el, .8, .2); else o.m = 'それっぽい <b>うそ</b>を つけよう'; } }
    else if (W.ph === 'pk') { o.top = this.e1(W.s) + ' の絵'; o.tm = d.T - el; const F = d.v.some(q => q[0] === me); if (my) o.m = '本物が わかるかな…？　' + d.v.length + '／' + (this.n - 1); else if (F) o.m = 'ほかの人を まっています　<b>' + d.v.length + '／' + (this.n - 1) + '</b>'; else o.ask = { id: 'pk' + W.pn, c: 'sd', ttl: '本物の タイトルは どれ？', opts: d.op.map((q, k) => ({ v: k, h: q[0] + (q[1].includes(me) ? '<small>じぶんの うそ</small>' : ''), no: q[1].includes(me) })), on: v => this.send('pk', v) }; }
    else if (W.ph === 'op') { const L2 = d.sq, k = Math.min(L2.length - 1, Math.floor((el - 1) / 2.1)); if (k >= 0) { const q = d.op[L2[k]], V = d.v.filter(z => z[1] === L2[k]).map(z => this.e1(z[0])), re = q[1][0] < 0, dl = el - this.opT(k) > .9; o.big = '<div class="uo"><h5 class="' + (dl ? re ? 'ok' : 'ng' : '') + '">' + q[0] + '</h5><p>' + (V.length ? 'えらんだ人　<b>' + V.join('・') + '</b>' : 'だれも えらばなかった') + '</p>' + (dl ? re ? '<div class="ok">これが 本物！</div>' : '<div class="ng">うそ！　作ったのは <b>' + q[1].map(s => this.e1(s)).join('・') + '</b></div>' : '') + '</div>'; } else o.m = 'さあ、本物は どれ？'; }
    this.ui2(o);
  }
  /* CPUの うそ: ようすか ことばの 片方だけ 本物に合わせる */
  lie(s) { const G = this.G, t = G.th[this.W.s], r = k => U.hash(G.dg * 31 + this.W.s * 7 + s, k + this.cfg.seed % 997); if (!t) return 'なぞの え'; const C = Object.values(TW.CATS).find(c => c.includes(t[1])) || Object.keys(TW.OEKA_D), M = TW.MODS; if (r(1) < .55) { const j = Math.floor(r(2) * M.length); return M[j === t[0] ? (j + 1) % M.length : j].t + ' ' + t[1]; } const w = C.filter(x => x !== t[1]); return M[t[0]].t + ' ' + (w[Math.floor(r(3) * w.length)] || t[1]); }
}
Usot.PH = {
  wr: all({ take(g, s) { if (!g.hum(s)) g.G.cp[g.G.dg + ':' + s] = g.plan(s); }, next: g => g.go('wait', g.slots[0]) }), wait: { on: () => A.play('end'), t: 1.4, out: g => g.nx1() },
  ft: all({
    on() { A.play('use'); }, cpu: (g, d, s) => g.lie(s), over: (g, d, s) => g.lie(s), take(g, s, v, d) { if (typeof v !== 'string' || !v.trim()) return false; const t = v.replace(/[<>&]/g, '').slice(0, 18); if (norm(t) === norm(g.ttl(g.W.s))) { if (!g.hum(s)) { d.f[s] = 'ひみつの ' + g.G.th[g.W.s][1]; return true; } g.hemit('same', s); return false; } d.f[s] = t; return true; },
    next(g, d) { const s = g.W.s, op = [[g.ttl(s), [-1]]]; for (const k of g.others(s)) { const t = d.f[k]; if (!t) continue; const q = op.find(z => norm(z[0]) === norm(t)); if (q) q[1].push(k); else op.push([t, [k]]); } g.go('pk', s, { op: TW.shuf(op), v: [], T: 40 }); }
  }),
  pk: { strict: 1, lim: (g, d) => d.T, who: (g, d) => g.others(g.W.s).filter(s => !d.v.some(q => q[0] === s)), on(g) { A.play('taiko'); if (!g.mine()) A.play('turn'); }, think: (g, d, s) => 2 + g.rnd01(s + 5) * 3.4, cpu(g, d, s) { const R0 = d.op.findIndex(q => q[1][0] < 0), F = d.op.map((q, i) => i).filter(i => i !== R0 && !d.op[i][1].includes(s)); return ['pk', !F.length || g.rnd01(s + 9) < [.3, .45, .62][g.lv] ? R0 : F[Math.floor(g.rnd01(s + 12) * F.length)]]; }, over: () => ['pk', -1],
    act(g, s, k, v, d) { if (k !== 'pk' || (v !== -1 && (!d.op[v] || d.op[v][1].includes(s))) || d.v.some(q => q[0] === s)) return; d.v.push([s, v]); g.hemit(v < 0 ? 'vtx' : 'vtd', s); if (d.v.length >= g.n - 1) { d.v = d.v.filter(q => q[1] >= 0); const re = d.op.findIndex(q => q[1][0] < 0), sq = d.op.map((q, i) => i).filter(i => i !== re && d.v.some(z => z[1] === i)); g.go('op', g.W.s, { op: d.op, v: d.v, sq: sq.concat(re) }); } }, demoEl: (g, a) => [...g.uQ.querySelectorAll('.cqs button')][a[1]] },
  op: { on(g, d) { A.play('taiko'); d.sq.forEach((i, k) => { g.cue(g.opT(k), () => A.play('up')); g.cue(g.opT(k) + .9, () => { const re = d.op[i][1][0] < 0; A.play(re ? 'fan' : 'drop'); }); }); }, t: (g, d) => g.opT(d.sq.length - 1) + 3.6, out(g, d, s) { const P = [0, 0, 0, 0]; d.v.forEach(([k, i]) => { const by = d.op[i][1]; if (by[0] < 0) { P[k] += 2; P[s] += 1; } else by.forEach(b => { P[b] += 2; }); }); g.gain(g.slots.map(k => [k, P[k]])); g.go('gap', s); } },
  gap: { t: 1.5, out: g => g.nx1() }, fin: { on: () => A.play('end'), t: 1, out: g => g.finish(g.G.pt.slice(), '') }
};
Usot.prototype.hon_same = function ([s]) { if (s !== this.my) return; A.play('ng'); H.banner('それは 本物と おなじ！ べつの うそを', 'sub', 2000); };
TW.defCard({ id: 'usot', tab: 'talk', n: 'うそタイトル', sub: 'へんな絵の 本物の題を 見やぶれ', cols: ['#d8482a', '#ffe08a'], cls: Usot, bgm: 'cardA', big: 1, all4: 1, score: v => v + '点', ctl: (t, touch) => [[touch ? '指' : 'マウス', '絵を かく'], [touch ? 'ひらがなキー' : 'キーボード', 'うその題を つける'], ['えらぶ', '本物は どれ？']],
  opts: o => '<span>1人が かく枚数</span>' + seg(o, 'n', '1', [['1', '1枚'], ['2', '2枚'], ['3', '3枚']]) + '<span>かく時間</span>' + seg(o, 't', '90', [['60', '60秒'], ['90', '90秒'], ['150', '2分半'], ['900', 'なし']]), pack: o => ({ n: okv(o, 'n', '1', ['1', '2', '3']), t: okv(o, 't', '90', ['60', '90', '150', '900']) }), note: o => '4人で 約' + Math.round(+(o.n || 1) * 5) + '分' });
})();
