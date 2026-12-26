/* kabu.js — かぶっちゃダメヒント。自分のことばだけ 見えない。ほかの3人に ひとことずつ ヒントを 書いて、そのあと 全員が 自分のことばを 当てる
 *  同じ人に 同じヒントを 書いた人が いると、そのヒントは 消える。 点: 当てたら 3点。自分のヒントで 当ててもらえたら 1人につき 1点
 *  G={rd, w:{席:[ことばの番号, 0/1]}, hi:{もらう席:{書いた席:ヒント}}, dup:{もらう席:[かぶった席]}, an:{席:答え}, pt, used, dg} */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, TK, Table, Pen } = TW, A = TW.Audio, H = TW.HUD, { all, seg, okv } = TW.tk, norm = Pen.norm, sm = U.smooth, { TY } = Table;
const { P, yom, yomi } = TW.WOLF, cut = v => v.replace(/[<>&]/g, '').slice(0, 13);
class Kabu extends TK {
  setup3() { const o = this.cfg.opt; this.N = +(o.n || 3); this.up4 = .6; if (!this.G.hi) this.W.G = { rd: 0, w: {}, hi: {}, dup: {}, an: {}, pt: [0, 0, 0, 0], used: [], dg: 0 }; }
  begin() { this.next1(); }
  next1() { const G = this.G; if (G.rd >= this.N) { this.go('fin', this.slots[0]); return; } G.rd++; G.dg++; const I = TW.pickN(P.length, G.used, this.n); G.used.push(...I); G.w = {}; G.hi = {}; G.dup = {}; G.an = {}; this.slots.forEach((s, k) => { G.w[s] = [I[k], Math.random() < .5 ? 0 : 1]; G.hi[s] = {}; G.dup[s] = []; }); this.go('tell', this.slots[0]); }
  wd(s) { const q = this.G.w[s]; return q ? P[q[0]].w[q[1]] : ''; }
  sending() { return false; }
  /* 席 s が つぎに ヒントを 書く相手(左どなりから 順番に) */
  nxt(s) { let k = s; for (let i = 1; i < this.n; i++) { k = this.after(k); if (this.G.hi[k][s] === undefined) return k; } return -1; }
  don(s) { return this.others(s).filter(k => this.G.hi[k][s] !== undefined).length; }
  /* CPUの ヒントと 答え */
  cpH(s, k) { const G = this.G, [i, j] = G.w[k], p = P[i], r = q => U.hash(G.rd * 9 + s * 5 + k, q + this.cfg.seed % 997), L2 = r(1) < [.5, .6, .7][this.lv] ? p.h[j] : p.c; return L2[Math.floor(r(2) * L2.length)]; }
  cpA(s) { const G = this.G, n = this.others(s).filter(k => !G.dup[s].includes(k) && G.hi[s][k] !== '……').length, p = [.05, .4, .66, .84][n] + [-.14, 0, .1][this.lv], [i, j] = G.w[s], ok = U.hash(G.rd * 7 + s, this.cfg.seed % 991) < p; return yom(P[i].w[ok ? j : 1 - j])[0]; }
  camAim() { const W = this.W; if (this.t < 0 || !W.ph || W.ph === 'fin') return null; return this.cam4(this.kon ? 1.12 : 0); }
  tagOff() { return ['tell', 'fin'].includes(this.W.ph) || this.t < .1; }
  tagAt(s) { return this.tag4(s); }
  badge(s) { const W = this.W; return W.ph === 'hi' ? (this.dn(s) ? '<em>できた！</em>' : 'ヒント ' + this.don(s) + '／' + (this.n - 1)) : W.ph === 'gs' ? (this.dn(s) ? '<em>答えた！</em>' : 'かんがえ中…') : this.G.pt[s] + '点'; }
  pose(s) { const W = this.W, d = W.d, G = this.G, el = this.el; if (!W.ph || W.ph === 'fin') return null; const o = this.pose4(s); if (W.ph === 'dup' && el > 1.3 && this.slots.some(k => (G.dup[k] || []).includes(s))) o.eye = 'x'; if (W.ph === 'res') { const ok = d.ok.includes(s); o.eye = ok ? 'h' : 'c'; if (ok) o.y += Math.abs(Math.sin(el * 7 + s)) * .14; } return o; }
  /* ボード: ほかの人のは「ことば」が見える。自分のは「？」 */
  cards() {
    const W = this.W, G = this.G, d = W.d, el = this.el; this.sync(); if (this.t < 0 || !W.ph || W.ph === 'fin') return; const tg = W.ph === 'hi' && this.in && !this.dn(this.me) ? this.nxt(this.me) : -1;
    for (const s of this.slots) {
      const i = this.dink(s), b = Object.assign(this.b4(s), { ink: i }), my = s === this.my, w = this.wd(s), hs = this.others(s).map(k => [k, G.hi[s][k] || '……', G.dup[s].includes(k)]);
      if (W.ph === 'tell' || W.ph === 'hi') { if (my) i.lines(['？'], '#c9c2dc'); else i.lines([w], Pen.COL[0]); if (s === tg) { b.fr = '#ffc21a'; b.y += Math.sin(this.t * 5) * .02; } }
      else if (W.ph === 'res' && el > .5) { const ok = d.ok.includes(s); i.lines([w, (ok ? '◯ ' : '✕ ') + (G.an[s] || '（パス）')], ok ? '#1f827f' : '#c62a1c'); b.fr = ok ? '#2fa85a' : '#8f86a8'; }
      else { /* ヒントを 見せる。かぶったものは 消える */ const cr = W.ph !== 'dup' || el > 1.3, k = W.ph === 'dup' ? sm(.1, .5, el) : 1; b.turn = (1 - k) * Math.PI; i.lines(hs.map(q => q[2] && cr ? (my && W.ph !== 'res' ? '✕ かぶり' : '✕ ' + q[1]) : q[1]), Pen.COL[0]); if (hs.some(q => q[2]) && W.ph === 'dup' && el > 1.3 && el < 1.8) b.x += Math.sin(el * 40) * .03; }
      this.board3(s, b);
    }
  }
  paint() {
    const G = this.G, W = this.W, d = W.d, el = this.el, me = this.me, o = { r: G.rd ? '<b>' + G.rd + '</b>／' + this.N + '回' : '' };
    if (W.ph === 'tell') { if (el > .2) o.big = '<div class="iq dk"><small>みんなに ことばが 1つずつ</small><b>自分のだけ 見えない！</b><p>ほかの人に ヒントを 書いてあげよう。<u>おなじヒント</u>は 消えてしまう</p></div>'; }
    else if (W.ph === 'hi') {
      o.tm = d.T - el; if (this.dn(me)) { o.top = '<b class="sm">ヒントを 書いてもらっています</b>'; o.m = this.wt1(d); } else { const k = this.nxt(me); if (k >= 0) { o.top = '<small>' + this.e1(k) + ' の ことば</small><b>' + this.wd(k) + '</b>'; o.m = '<b>' + this.e1(k) + '</b> への ヒント　' + (this.don(me) + 1) + '／' + (this.n - 1); o.c = 'my'; o.kana = { id: 'h' + W.pn + '_' + k + '_' + (this.hiN || 0), max: 12, ok: 'これで いく', ph: 'ヒント', go: t => this.send('hi', [k, t], 1) }; if (this.demo) { const q = this.don(me), t0 = d.at[me] + (q - 1) * 3.2 + .3; this.dmType(this.cpH(me, k), q ? el - t0 : el, q ? .1 : .9, .24); } } }
    } else if (W.ph === 'dup') { const n = this.slots.reduce((a, s) => a + (G.dup[s].length ? 1 : 0), 0); o.top = '<b class="sm">ヒントを いっせいに 見せます</b>'; if (el > 1.3) o.m = n ? '<b>かぶった！</b> おなじヒントは 消えます' : '<b>かぶりなし！</b>'; else o.m = 'かぶりは あるかな…？'; }
    else if (W.ph === 'gs') { o.tm = d.T - el; if (this.dn(me)) { o.top = '<b class="sm">みんなが 答えています</b>'; o.m = this.wt1(d); } else { const hs = this.others(me).map(k => G.dup[me].includes(k) ? '<s>かぶり</s>' : '<b class="sm">' + U.esc(G.hi[me][k] || '……') + '</b>').join('<small>・</small>'); o.top = hs; o.m = '<b>あなたの ことば</b>は なに？'; o.c = 'my'; o.kana = { id: 'g' + W.pn, max: 12, ok: 'これだ！', ph: 'こたえ', go: t => this.send('ok', t) }; o.ask = { id: 'ps' + W.pn, c: 'bk', opts: [{ v: 0, h: 'パス' }], on: () => this.send('ok', '') }; if (this.demo) this.dmType(this.cpA(me), el, .9, .26); } }
    else if (W.ph === 'res' && el > .5) { const ok = d.ok.includes(me); o.big = '<div class="wr"><b class="' + (!this.in || ok ? '' : 'wf') + '">' + (d.ok.length === this.n ? '全員 せいかい！' : !this.in ? d.ok.length + '人 せいかい！' : ok ? 'せいかい！' : 'ざんねん…') + '</b><p>' + (this.in ? 'あなたの ことばは <u>' + this.wd(me) + '</u>' : '') + '</p></div>'; } this.ui2(o); this.mePl(this.ip && this.t > 0 ? this.me1() : '');
  }
  hon_same([s]) { if (s !== this.my) return; this.hiN = (this.hiN || 0) + 1; A.play('ng'); H.banner('ことばを そのまま 書いちゃダメ！', 'sub', 1800); }
}
Kabu.PH = {
  tell: { on: () => A.play('taiko'), t: 3.8, out(g, d, s) { const at = {}; for (const k of g.slots) at[k] = U.q(g.demo ? (k === g.me ? 4.4 : 2 + k) : 4 + Math.random() * 5); g.go('hi', s, { nd: g.slots.slice(), dn: [], at, T: 90 }); } },
  /* 1人が 3つ書く。CPUは 少しずつ 間をあけて */
  hi: {
    strict: 1, lim: (g, d) => d.T, over: (g, d, s) => { d.to = 1; return ['hi', [g.nxt(s), '……']]; }, who: (g, d) => d.nd.filter(s => !d.dn.includes(s)), think: (g, d, s) => d.at[s] + g.don(s) * (g.demo ? 3.2 : 4.5), cpu: (g, d, s) => { const k = g.nxt(s); return ['hi', [k, g.cpH(s, k)]]; }, on(g) { if (g.in) A.play('turn'); },
    act(g, s, k, v, d) { const G = g.G; if (k !== 'hi' || !Array.isArray(v) || typeof v[1] !== 'string' || v[0] === s || !G.hi[v[0]] || G.hi[v[0]][s] !== undefined || !v[1].trim()) return; const t = cut(v[1]), n = norm(t); if (yomi(g.wd(v[0])).some(y => n.includes(y))) { if (g.hum(s)) { g.hemit('same', s); return; } } G.hi[v[0]][s] = t; if (g.nxt(s) < 0) { d.dn.push(s); g.hemit('dn', s); } if (d.nd.every(q => d.dn.includes(q))) { for (const z of g.slots) { const F = g.others(z); G.dup[z] = F.filter(a => G.hi[z][a] !== '……' && F.some(b => b !== a && norm(G.hi[z][a]) === norm(G.hi[z][b]))); } g.go('dup', g.slots[0]); } }, demoEl: g => g.uKn.querySelector('.kg')
  },
  dup: { on(g) { A.play('whoosh'); g.cue(1.3, () => A.play(g.slots.some(s => g.G.dup[s].length) ? 'ng' : 'big')); }, t: 3, out(g, d, s) { const at = g.ats(4, 11); if (g.demo) at[g.me] = 4.6; g.go('gs', s, { nd: g.slots.slice(), dn: [], at, T: 60 }); } },
  gs: all({ cpu: (g, d, s) => g.cpA(s), over: () => '', take(g, s, v) { g.G.an[s] = typeof v === 'string' ? cut(v) : ''; return true; }, next(g) { const G = g.G; g.go('res', g.slots[0], { ok: g.slots.filter(s => G.an[s] && yomi(g.wd(s)).includes(norm(G.an[s]))) }); } }),
  res: { in(g, d) { const G = g.G, p = [0, 0, 0, 0]; for (const s of d.ok) { p[s] += 3; for (const k of g.others(s)) if (!G.dup[s].includes(k) && G.hi[s][k] !== '……') p[k] += 1; } d.p = p; }, on(g, d) { A.play('taiko'); g.cue(.5, () => { const ok = d.ok.includes(g.my); A.play(ok ? 'fan' : d.ok.length ? 'coin' : 'drop'); if (ok) FX.confetti(0, 2.2, 0, 44, 3, 6); }); }, step(g, d, el) { if (el > .5 && !d.pd) { d.pd = 1; g.gain(g.slots.map(s => [s, d.p[s]])); } return false; }, t: 5.6, out: g => g.next1() },
  fin: { on: () => A.play('end'), t: 1, out: g => g.finish(g.G.pt.slice(), '') }
};
TW.defCard({ id: 'kabu', tab: 'talk', n: 'かぶっちゃダメヒント', sub: '自分のことばだけ 見えない。おなじヒントは 消える', cols: ['#1f827f', '#fff0a8'], cls: Kabu, bgm: 'cardA', big: 1, all4: 1, score: v => v + '点', ctl: (t, touch) => [[touch ? 'ひらがなキー' : 'キーボード', 'ヒントと 答えを 打つ']],
  opts: o => '<span>回数</span>' + seg(o, 'n', '3', [['2', '2回'], ['3', '3回'], ['5', '5回']]), pack: o => ({ n: okv(o, 'n', '3', ['2', '3', '5']) }), note: o => '約' + Math.round(+(o.n || 3) * 1.8) + '分' });
})();
