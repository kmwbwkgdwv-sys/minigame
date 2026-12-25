/* kabu.js — かぶっちゃダメヒント(協力)。答える人いがいが ひとことヒントを書く。同じヒントを書いた人がいると、そのヒントは 消える
 *  G={rd, q:[ことばの番号, 0/1], ans:答える人, hi:{席:ヒント}, dup:[かぶった席], ok:正解の数, used, dg} */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, TK, Table, Pen } = TW, A = TW.Audio, H = TW.HUD, { all, seg, okv } = TW.tk, norm = Pen.norm, sm = U.smooth, { TY } = Table;
const { P, yom, yomi } = TW.WOLF;
class Kabu extends TK {
  setup3() { const o = this.cfg.opt; this.N = +(o.n || 6); if (!this.G.hi) this.W.G = { rd: 0, q: [0, 0], ans: 0, hi: {}, dup: [], ok: 0, used: [], dg: 0, st: this.slots[Math.floor(Math.random() * this.n)], log: [] }; }
  begin() { this.next1(); }
  next1() { const G = this.G; if (G.rd >= this.N) { this.go('fin', this.slots[0]); return; } G.rd++; G.dg++; const i = TW.pickN(P.length, G.used, 1)[0]; G.used.push(i); G.q = [i, Math.random() < .5 ? 0 : 1]; G.ans = this.demo ? this.slots[(G.rd) % this.n] : G.rd === 1 ? G.st : this.after(G.ans); G.hi = {}; G.dup = []; this.go('tell', G.ans); }
  wd() { const G = this.G; return P[G.q[0]].w[G.q[1]]; }
  sending() { return false; }
  /* CPUの ヒント */
  cpH(s) { const G = this.G, p = P[G.q[0]], r = k => U.hash(G.rd * 9 + s, k + this.cfg.seed % 997), L2 = r(1) < [.45, .55, .65][this.lv] ? p.h[G.q[1]] : p.c; return L2[Math.floor(r(2) * L2.length)]; }
  camAim() { const W = this.W; if (this.t < 0 || !W.ph || W.ph === 'fin') return null; return this.cam4(this.kon ? 1.12 : 0); }
  tagOff(s) { return ['tell', 'fin'].includes(this.W.ph) || this.t < .1; }
  tagAt(s) { return this.tag4(s); }
  badge(s) { const W = this.W; if (s === this.G.ans) return '<em>答える人</em>'; return W.ph === 'hi' ? (this.dn(s) ? 'できた！' : 'かんがえ中…') : ''; }
  focus(s) { const W = this.W; if (W.ph === 'gs' || W.ph === 'res') return s === this.G.ans ? null : this.eyeOf(this.G.ans); return null; }
  pose(s) { const W = this.W, d = W.d, G = this.G, el = this.el; if (!W.ph || W.ph === 'fin') return null; const o = this.pose4(s); if (s === G.ans && ['tell', 'hi'].includes(W.ph)) { o.eye = 'c'; o.armL = [1.5, 1.7]; o.armR = [1.5, 1.7]; } if (W.ph === 'dup' && el > 1.3 && G.dup.includes(s)) o.eye = 'x'; if (W.ph === 'res') { o.eye = d.ok ? 'h' : 'c'; if (d.ok) o.y += Math.abs(Math.sin(el * 7 + s)) * .14; } return o; }
  cards() {
    const W = this.W, G = this.G, d = W.d, el = this.el; this.sync(); if (this.t < 0 || !W.ph || W.ph === 'fin') return; const sh = ['dup', 'gs', 'res'].includes(W.ph);
    for (const s of this.slots) { const i = this.dink(s), b = Object.assign(this.b4(s), { ink: i }), an = s === G.ans, dp = G.dup.includes(s); if (an) { if (W.ph === 'tell' || W.ph === 'hi') { if (s !== this.my) continue; } if (W.ph === 'res' && el > .5) i.lines([d.a || '（パス）'], d.ok ? '#1f827f' : '#c62a1c'); else i.lines(['？'], '#c9c2dc'); } else if (!sh) { if (W.ph === 'tell') continue; if (s === this.me && this.in && !this.dn(s)) continue; i.lines([this.dn(s) ? '✓' : '…'], '#b9aed2'); } else { const k = W.ph === 'dup' ? sm(.1, .5, el) : 1; b.turn = (1 - k) * Math.PI; const t = G.hi[s] || '……', cr = dp && (W.ph !== 'dup' || el > 1.3); if (cr) { const see = G.ans !== this.me || W.ph === 'res'; i.lines(see ? [t, '✕ かぶり！'] : ['✕ かぶり！'], '#b9aed2'); b.fr = '#8f86a8'; if (W.ph === 'dup' && el < 1.8) b.x += Math.sin(el * 40) * .03; } else i.lines([t], Pen.COL[0]); } this.board3(s, b); }
  }
  paint() {
    const G = this.G, W = this.W, d = W.d, el = this.el, me = this.me, an = G.ans === me && this.in, o = { r: G.rd ? '<b>' + G.rd + '</b>／' + this.N + '問<br>正解 <b>' + G.ok + '</b>' : '' }, th = an ? '' : '<small>ことば</small><b>' + this.wd() + '</b>';
    if (W.ph === 'tell') { if (el > .2) o.big = an ? '<div class="iq dk"><small>あなたが</small><b>答える人！</b><p>みんなの ヒントを 見て、ことばを 当てよう</p></div>' : '<div class="iq"><small>' + this.e1(G.ans) + ' に ヒントを 出そう</small><b class="lg">' + this.wd() + '</b><p>ほかの人と <u>おなじヒント</u>だと 消えてしまう！</p></div>'; }
    else if (W.ph === 'hi') { o.top = th || '<b class="sm">ヒントを 書いてもらっています</b>'; o.tm = d.T - el; if (an) o.m = '目を つぶって まっててね　<b>' + d.dn.length + '／' + d.nd.length + '</b>'; else if (this.dn(me)) o.m = this.wt1(d); else { o.m = '<b>ひとこと</b>で ヒント'; o.c = 'my'; o.kana = { id: 'h' + W.pn, max: 12, ok: 'これで いく', ph: 'ヒント', go: t => this.send('ok', t, 1) }; if (this.demo) this.dmType(this.cpH(me), el, .8, .26); } }
    else if (W.ph === 'dup') { o.top = th; if (el > 1.3) o.m = G.dup.length ? '<b>かぶった！</b> おなじヒントは 消えます' : '<b>かぶりなし！</b>'; else o.m = 'かぶりは あるかな…？'; }
    else if (W.ph === 'gs') { o.top = th || '<b class="sm">このヒントの ことばは なに？</b>'; o.tm = d.T - el; if (an) { o.kana = { id: 'g' + W.pn, max: 12, ok: 'これだ！', ph: 'こたえ', go: t => this.send('an', t) }; o.ask = { id: 'ps' + W.pn, c: 'bk', opts: [{ v: 0, h: 'パス' }], on: () => this.send('an', '') }; if (this.demo) this.dmType(d.pl, el, .9, .26); } else o.m = this.e1(G.ans) + ' が 考えています…'; }
    else if (W.ph === 'res' && el > .5) o.big = '<div class="wr"><b class="' + (d.ok ? '' : 'wf') + '">' + (d.ok ? 'せいかい！' : d.a ? 'ざんねん…' : 'パス') + '</b><p>ことばは <u>' + this.wd() + '</u></p></div>'; this.ui2(o); this.mePl(this.ip && this.t > 0 ? '正解<b>' + G.ok + '問</b>' : '');
  }
  hon_same([s]) { if (s !== this.my) return; A.play('ng'); H.banner('ことばを そのまま 書いちゃダメ！', 'sub', 1800); }
}
Kabu.PH = {
  tell: { on: () => A.play('taiko'), t: 3.8, out(g, d, s) { const at = g.ats(4, 13); if (g.demo) at[g.me] = 4.5; g.go('hi', s, { nd: g.others(s), dn: [], at, T: 45 }); } },
  hi: all({ cpu: (g, d, s) => g.cpH(s), over: () => '……', take(g, s, v) { if (typeof v !== 'string' || !v.trim()) return false; const t = v.replace(/[<>&]/g, '').slice(0, 13), n = norm(t); if (yomi(g.wd()).some(y => n.includes(y))) { g.hemit('same', s); return false; } g.G.hi[s] = t; return true; }, next(g) { const G = g.G, S = Object.keys(G.hi).map(Number); G.dup = S.filter(a => G.hi[a] !== '……' && S.some(b => b !== a && norm(G.hi[a]) === norm(G.hi[b]))); g.go('dup', G.ans); } }),
  dup: { on(g) { A.play('whoosh'); g.cue(1.3, () => A.play(g.G.dup.length ? 'ng' : 'big')); }, t: 3, out(g, d, s) { const G = g.G, n = Object.keys(G.hi).length - G.dup.length, p = [.1, .42, .68, .86][n] + [-.12, 0, .1][g.lv], r = g.rnd01(6), pr = P[G.q[0]], ok = r < p; g.go('gs', s, { T: 50, pl: n || ok ? yom(ok ? g.wd() : pr.w[1 - G.q[1]])[0] : '' }); } },
  gs: { strict: 1, lim: (g, d) => d.T, over: () => ['an', ''], on(g) { if (g.mine()) A.play('turn'); }, think: (g, d) => 3 + g.rnd01(2) * 2.5, cpu: (g, d) => ['an', d.pl], act(g, s, k, v, d) { if (k !== 'an' || typeof v !== 'string') return; const t = v.replace(/[<>&]/g, '').slice(0, 13), ok = !!t && yomi(g.wd()).includes(norm(t)); if (ok) g.G.ok++; g.G.log.push(ok ? 1 : 0); g.go('res', s, { a: t, ok: ok ? 1 : 0 }); }, demoEl: g => g.uKn.querySelector('.kg') },
  res: { on(g, d) { A.play('taiko'); g.cue(.5, () => { A.play(d.ok ? 'fan' : 'drop'); if (d.ok) FX.confetti(0, 2.2, 0, 44, 3, 6); }); }, t: 3.6, out: g => g.next1() },
  fin: { on: () => A.play('end'), t: 1, out(g) { const k = g.G.ok / g.N, v = [0, 1, 2, 3].map(s => g.slots.includes(s) ? g.G.ok : 0); g.finish(v, g.N + '問中 ' + g.G.ok + '問 せいかい！ ' + (k === 1 ? '息ぴったり！' : k >= .7 ? 'いいチーム！' : k >= .4 ? 'なかなか' : 'つぎは がんばろう')); } }
};
TW.defCard({ id: 'kabu', tab: 'talk', n: 'かぶっちゃダメヒント', sub: 'みんなで 協力。おなじヒントは 消える', cols: ['#1f827f', '#fff0a8'], cls: Kabu, bgm: 'cardA', big: 1, all4: 1, coop: 1, score: v => v + '問', ctl: (t, touch) => [[touch ? 'ひらがなキー' : 'キーボード', 'ヒントを ひとこと'], ['答える人', '残ったヒントで 当てる']],
  opts: o => '<span>問題の数</span>' + seg(o, 'n', '6', [['4', '4問'], ['6', '6問'], ['10', '10問']]), pack: o => ({ n: okv(o, 'n', '6', ['4', '6', '10']) }), note: o => '約' + Math.round(+(o.n || 6) * .8) + '分' });
})();
