/* daifu.js — 大富豪(8切り・革命・スペ3返し・都合のよいジョーカー・カード交換)
 *  G={h, pile:{c,n,v,s}|null, old:[流れる前の下の札], ps:[パスした人], fin:[上がった順], rev, rd, pt, rk:[前の回の順位], heap:枚数} */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, CD, Table, shuf } = TW, A = TW.Audio, H = TW.HUD, PI = Math.PI, { TY } = Table, esc = U.esc;
const st = id => { if (id >= 52) return 13; const r = id % 13; return r >= 2 ? r - 2 : r + 11; }, SN = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2', 'ジョーカー'], EIGHT = 5, S3 = 2;
const TT = { 2: ['大富豪', '大貧民'], 3: ['大富豪', '平民', '大貧民'], 4: ['大富豪', '富豪', '貧民', '大貧民'] };
/* a が b より強いか */
const gt = (a, b, rev) => a === 13 ? b !== 13 : b === 13 ? false : rev ? a < b : a > b;
/* 出そうとしている札の強さ(そろっていなければ -1) */
const setV = c => { const v = [...new Set(c.filter(x => x < 52).map(st))]; return !c.length || v.length > 1 ? -1 : v.length ? v[0] : 13; };
const legal = (c, pile, rev) => { const v = setV(c); if (v < 0 || c.length > 4) return false; if (!pile) return true; if (c.length !== pile.n) return false; if (pile.n === 1 && pile.v === 13 && c[0] === S3) return true; return gt(v, pile.v, rev); };
/* 手札から 出せる組を全部ならべる */
const sets = (h, pile, rev) => {
  const by = {}, J = h.filter(c => c >= 52), o = []; h.forEach(c => { if (c < 52) (by[st(c)] = by[st(c)] || []).push(c); });
  for (const k in by) for (let n = 1; n <= 4; n++) { const L = by[k]; if (L.length + J.length < n) continue; const c = L.slice(0, Math.min(n, L.length)); while (c.length < n) c.push(J[c.length - L.length]); if (pile && pile.n === 1 && pile.v === 13 && n === 1 && L.includes(S3)) c[0] = S3; if (legal(c, pile, rev)) o.push(c); }
  if (J.length) { for (let n = 1; n <= J.length; n++) { const c = J.slice(0, n); if (legal(c, pile, rev)) o.push(c); } } return o;
};

class Daifu extends Table {
  setup() { this.back = 'b1'; this.RN = +(this.cfg.opt.n || 3); if (!this.G.h) this.W.G = { h: [[], [], [], []], pile: null, old: [], ps: [], fin: [], rev: 0, rd: 0, pt: [0, 0, 0, 0], rk: null, heap: 0 }; }
  hs(s) { return this.G.h[s]; }
  out(s) { return this.G.fin.includes(s); }
  live2() { return this.slots.filter(s => !this.out(s)); }
  begin() { this.deal(); }
  deal() {
    const G = this.G, S = this.slots, D = shuf([...Array(54).keys()]); G.rd++; Object.assign(G, { pile: null, old: [], ps: [], fin: [], rev: 0, heap: 0, h: [[], [], [], []] }); let i = G.rk ? S.indexOf(G.rk[G.rk.length - 1]) : Math.floor(Math.random() * S.length); const max = S.length === 4 ? 54 : 14 * S.length;
    for (let k = 0; k < max; k++) G.h[S[(i + k) % S.length]].push(D[k]); S.forEach(s => G.h[s].sort((a, b) => st(a) - st(b) || a - b)); this.go('deal', G.rk ? G.rk[G.rk.length - 1] : S[i]);
  }
  /* つぎに出す人へ。全員がパスしたら流す */
  turn(from) {
    const G = this.G, P = G.pile, L = this.live2(); if (L.length <= 1) { if (L.length) G.fin.push(L[0]); this.go('rend', L[0] || 0); return; }
    const nx = this.after(from, s => !this.out(s) && !G.ps.includes(s)); if (P && (nx === P.s || !L.some(s => s !== P.s && !G.ps.includes(s)))) { this.go('clr', P.s); return; } this.go('play', nx);
  }
  sweep(owner) { const G = this.G; G.heap += (G.pile ? G.pile.c.length : 0) + G.old.length; G.pile = null; G.old = []; G.ps = []; this.go('play', this.out(owner) ? this.after(owner, s => !this.out(s)) : owner); }
  dirN() { return 1; }
  fanN(s) { return this.hs(s).length; }
  badge(s) { const G = this.G; if (this.out(s)) return TT[this.n][G.fin.indexOf(s)]; return (G.ps.includes(s) ? '<em>パス</em> ' : '') + this.hs(s).length + '枚'; }
  pose(s) { const W = this.W; if (this.out(s)) return { eye: 'h' }; if (W.ph === 'rev') return { eye: 'w', mouth: 'o' }; return null; }

  cards() {
    const G = this.G, W = this.W, me = this.my, dl = W.ph === 'deal'; if (this.t < 0 || !W.ph) { this.stack(0, 0, 54); return; } const tot = Math.max(...this.slots.map(s => this.hs(s).length)); if (dl) { let left = 0; this.slots.forEach(s => this.hs(s).forEach((c, i) => { if (this.el < i * .07 + .3) left++; })); this.stack(0, 0, left); }
    for (const s of this.slots) { const h = this.hs(s), o = { dl: dl ? (c, i) => i * .07 + this.slots.indexOf(s) * .015 : null }; if (s === me) this.putMine(h, Object.assign(o, { face: c => 't' + c, x: dl ? { snd: 'cdeal' } : {} })); else this.putFan(s, h, Object.assign(o, { show: W.ph === 'rend' ? c => 't' + c : null })); }
    if (W.ph === 'xgo') W.d.mv.forEach(([a, b, c], i) => c.forEach((id, k) => { const f = this.front(b, .8, (k - .5) * .3); this.put(id, 'xg', f[0], TY + .16, f[1], this.seat(b).th, -1.1, 0, { k: a === me || b === me ? 't' + id : null, s: 1, snd: 'cput', d: .7, flip: a === me || b === me ? 0 : PI }); }));
    /* 場の札 */ const P = G.pile; G.old.forEach((c, i) => { const r = U.hash(c, 4) * .16, a = U.hash(c, 8) * 6.28; this.put(c, 'old', Math.sin(a) * r, TY + .012 + i * .006, -.12 + Math.cos(a) * r, (U.hash(c, 2) - .5) * 1.1, -PI / 2, 0, { k: 't' + c, dim: 1 }); }); if (P) P.c.forEach((c, i) => this.put(c, 'p' + W.pn, ...this.show(i, P.c.length, { s: 1.42, w: 1.9, roll: .03 }), { k: 't' + c, s: 1.42, dl: i * .05, snd: i ? undefined : 'cput' })); this.stack(.92, -.72, G.heap, { ry: .5 });
  }
  /* 選んでいる札 */
  picked() { const h = this.in ? this.hs(this.me) : []; [...this.sel].forEach(c => { if (!h.includes(c)) this.sel.delete(c); }); return h.filter(c => this.sel.has(c)); }
  onCard(c) {
    const W = this.W, G = this.G, h = this.hs(this.me); if (W.ph === 'xch' && W.d.w.some(q => q[0] === this.me && !q[2])) { const q = W.d.w.find(q => q[0] === this.me); if (this.sel.has(c)) this.sel.delete(c); else { if (this.picked().length >= q[1]) this.sel.delete(this.picked()[0]); this.sel.add(c); } A.play('tick'); return; }
    if (W.ph !== 'play' || !this.mine()) { if (this.sel.has(c)) this.sel.delete(c); else { this.sel.clear(); this.sel.add(c); } A.play('tick'); return; }
    if (this.sel.has(c)) { if (G.pile) this.sel.clear(); else this.sel.delete(c); A.play('tick'); return; }
    if (G.pile) { const S = sets(h, G.pile, G.rev).filter(q => q.includes(c) || (c < 52 && setV(q) === st(c))); if (!S.length) { A.play('ng'); return; } const q = S[0].slice(); if (!q.includes(c)) q[q.findIndex(x => x < 52)] = c; this.sel = new Set(q); A.play('tick'); return; }
    if (c >= 52) { const p = this.picked(); if (p.length > 3) this.sel.clear(); this.sel.add(c); } else { const p = this.picked().filter(x => x < 52); if (p.length && st(p[0]) === st(c)) this.sel.add(c); else { const j = this.picked().filter(x => x >= 52); this.sel = new Set(h.filter(x => x < 52 && st(x) === st(c)).concat(p.length ? [] : j)); } } A.play('tick');
  }
  onFlick(c) { if (this.W.ph === 'play' && this.mine()) { if (!this.sel.has(c)) this.onCard(c); this.doPut(); } else this.onCard(c); }
  doPut() { const c = this.picked(); if (!legal(c, this.G.pile, this.G.rev)) { A.play('ng'); return; } this.sel.clear(); this.send('put', c); }
  paint() {
    const G = this.G, W = this.W, me = this.me, ip = this.in && this.t > 0 && !W.ov, h = this.in ? this.hs(me) : [], my = W.ph === 'play' && this.mine(), P = G.pile, S = my ? sets(h, P, G.rev) : [], can = new Set(), xq = W.ph === 'xch' ? W.d.w.find(q => q[0] === me && this.isMe(me) && !q[2]) : null;
    S.forEach(q => { const v = setV(q); h.forEach(c => { if (c >= 52 ? q.some(x => x >= 52) || q.length < 4 : st(c) === v) can.add(c); }); }); if (P && P.n === 1 && P.v === 13 && !S.length) can.clear(); if (P && h.some(c => c >= 52) && !S.some(q => q.some(x => x >= 52))) [52, 53].forEach(j => can.delete(j)); if (P && P.n === 1 && P.v === 13) { can.clear(); if (S.length) can.add(S3); }
    this.hand(ip ? { ids: W.ph === 'deal' ? h.filter((c, i) => this.el > i * .07 + .45) : h, face: c => 't' + c, on: my ? c => can.has(c) : null } : null); const p = this.picked();
    if (my) { this.tell(P ? (P.v === 13 && P.n === 1 ? 'ジョーカーに勝てるのは <b>♠3</b> だけ' : '<b>' + SN[P.v] + '</b>より ' + (G.rev ? '弱い数字' : '強い数字') + 'を <b>' + P.n + '枚</b> 出そう') : '好きなカードを 出そう（同じ数字は いっしょに出せる）', 'my'); this.btns([{ k: 'put', h: '出す', c: 'red', no: !legal(p, P, G.rev) }].concat(P ? [{ k: 'pass', h: S.length ? 'パス' : '出せない…<small>パス</small>', c: S.length ? '' : 'yel' }] : []), k => { if (k === 'put') this.doPut(); else { this.sel.clear(); this.send('pass'); } }); }
    else if (xq) { this.tell('いらない札を <b>' + xq[1] + '枚</b> えらんで わたそう', 'my'); this.btns([{ k: 'give', h: 'わたす', c: 'red', no: p.length !== xq[1] }], () => { this.sel.clear(); this.send('give', p); }); }
    else { this.btns([]); this.tell(W.ph === 'play' ? esc(this.nm(W.s)) + ' の番' : W.ph === 'xch' ? 'カードの交換中…' : ''); }
    this.round('<b>' + G.rd + '</b>／' + this.RN + '回戦' + (G.rev ? '<br><b style="color:#ff9a7a">革命中！</b>' : '')); const r = G.rk ? G.rk.indexOf(me) : -1; this.mePl(ip ? (this.out(me) ? TT[this.n][G.fin.indexOf(me)] : r >= 0 ? TT[this.n][r] : '') + '<b>' + G.pt[me] + '点</b>' : '');
    this.info(ip && W.ph === 'play' && G.ps.includes(me) && !this.out(me) ? '<p class="dk">場が流れるまで お休み</p>' : ''); if (W.ph === 'rend') { const f = G.fin, n = this.n; this.panel(G.rd + '回戦の 結果', f.map((s, i) => ({ s, r: i, h: TT[n][i], d: '＋' + (n - 1 - i) })), G.rd < this.RN ? '次の回は カードの交換から' : ''); } else this.panel('');
  }
  hon_ev([k, s, x]) {
    if (k === 'cut') { this.big8('8切り！', '#ffe14a'); A.play('dstop'); } else if (k === 'rev') { this.big8('革 命 ！', '#ff6a5a'); A.play('boom'); R.shake(.2); H.vib(120); } else if (k === 's3') { this.big8('スペ3返し！', '#a8b4ff'); A.play('zap'); } else if (k === 'pass') { this.bub(s, 'パス', 1100); A.play('drop'); } else if (k === 'fin') { A.play(x ? 'big' : 'fan'); this.bub(s, TT[this.n][x] + '！', 2600); const p = s === this.my ? [0, 1.2, 1] : this.headPos(s); FX.confetti(p[0], 1.6, p[2], 18, .5, 4); }
  }
  /* 真ん中に大きな文字 */
  big8(t, c) { H.banner(t, 'cbn', 1300); }
}
const next = (g, s) => g.turn(s);
Daifu.PH = {
  deal: { on: g => A.play('cmix'), t: g => Math.max(...g.slots.map(s => g.hs(s).length)) * .07 + 1.1, out(g) { const K = g.G.rk; if (K) { const n = g.n, L = n > 3 ? [[K[0], K[n - 1], 2], [K[1], K[2], 1]] : [[K[0], K[n - 1], n > 2 ? 2 : 1]]; /* 下の人の 強い札が 先に動く */ const mv = L.map(([a, b, k]) => { const h = g.hs(b), c = h.slice(-k); c.forEach(x => h.splice(h.indexOf(x), 1)); return [b, a, c]; }); g.go('xgo', K[n - 1], { mv, w: L.map(([a, b, k]) => [a, k, 0, b]) }); } else g.go('play', g.W.s); } },
  /* 交換する札が 飛んでいく */
  xgo: { on(g, d) { g.tell(d.b ? 'いらない札を わたしました' : '貧しい人は いちばん強い札を さし出します'); A.play('whoosh'); }, t: 1.5, out(g, d) { d.mv.forEach(([a, b, c]) => { g.hs(b).push(...c); g.hs(b).sort((x, y) => st(x) - st(y) || x - y); }); if (d.b) g.go('play', g.G.rk[g.G.rk.length - 1]); else g.go('xch', g.G.rk[0], { w: d.w, gv: [] }); } },
  xch: {
    who: (g, d) => d.w.filter(q => !q[2]).map(q => q[0]), lim: 30, think: (g, d, s) => 1.2 + g.rnd01(s) * .8, on: g => { g.sel.clear(); }, cpu(g, d, s) { const q = d.w.find(q => q[0] === s), h = g.hs(s); /* 弱くて ペアになっていない札から */ const L = h.slice().sort((a, b) => (st(a) + (h.filter(x => st(x) === st(a)).length - 1) * 4 + (st(a) === EIGHT ? 6 : 0)) - (st(b) + (h.filter(x => st(x) === st(b)).length - 1) * 4 + (st(b) === EIGHT ? 6 : 0))); return ['give', L.slice(0, q[1])]; },
    act(g, s, k, v, d) { const q = d.w.find(q => q[0] === s), h = g.hs(s); if (k !== 'give' || !q || q[2] || !Array.isArray(v) || v.length !== q[1] || !v.every(c => h.includes(c)) || new Set(v).size !== v.length) return; v.forEach(c => h.splice(h.indexOf(c), 1)); q[2] = 1; d.gv.push([s, q[3], v]); if (d.w.every(q => q[2])) g.go('xgo', s, { mv: d.gv, b: 1 }); }, demoCard: (g, a) => a[1][0]
  },
  play: {
    lim: 30, on(g) { if (g.mine()) A.play('turn'); else g.sel.clear(); }, think: (g, d, s) => (g.G.pile ? .8 : 1.15) + g.rnd01(1) * .9, demoCard: (g, a) => a[0] === 'put' ? a[1][0] : undefined,
    cpu(g, d, s) {
      const G = g.G, h = g.hs(s), P = G.pile, S = sets(h, P, G.rev), n = h.length, o = Math.min(...g.live2().filter(k => k !== s).map(k => g.hs(k).length)); if (!S.length) return ['pass']; const all = S.find(q => q.length === n); if (all) return ['put', all];
      const cnt = v => h.filter(c => c < 52 && st(c) === v).length, pw = v => v === 13 ? 13 : G.rev ? 12 - v : v; let b = null, bc = 1e9; for (const q of S) { const v = setV(q), j = q.filter(c => c >= 52).length, own = cnt(v); let c = pw(v) + g.rnd01(v * 7 + q.length) * [4, 1.6, .5][g.lv]; c += (own - (q.length - j)) * 3.2; if (v !== 13) c += j * 9; if (!P) c -= q.length * 1.6; if (v === EIGHT) c += n < 6 ? -4 : 3; if (q.length > 3) c += (h.reduce((a, x) => a + pw(st(x)), 0) / n < 6.5 ? -8 : 4); if (c < bc) { bc = c; b = q; } }
      /* 強い札しか出せないときは、まだ余裕があれば パスする */ const lim = n > 8 ? 11.5 : n > 5 ? 13 : 30; if (P && bc > lim && o > 3 && g.rnd01(9) < [.35, .7, .85][g.lv]) return ['pass']; return ['put', b];
    },
    act(g, s, k, v) {
      const G = g.G, h = g.hs(s), P = G.pile; if (k === 'pass') { if (!P) return; G.ps.push(s); g.hemit('ev', 'pass', s); next(g, s); return; } if (k !== 'put' || !Array.isArray(v) || new Set(v).size !== v.length || !v.every(c => h.includes(c)) || !legal(v, P, G.rev)) return;
      v.forEach(c => h.splice(h.indexOf(c), 1)); if (P) G.old.push(...P.c); const V = setV(v), s3 = P && P.n === 1 && P.v === 13 && v[0] === S3; G.pile = { c: v.slice().sort((a, b) => a - b), n: v.length, v: V, s }; if (!h.length) { G.fin.push(s); g.hemit('ev', 'fin', s, G.fin.length - 1); }
      if (v.length > 3) { G.rev ^= 1; g.hemit('ev', 'rev', s); g.go('rev', s); return; } if (V === EIGHT || s3) { g.hemit('ev', s3 ? 's3' : 'cut', s); g.go('cut', s); return; } g.go('put', s);
    }
  },
  put: { t: .55, out: (g, d, s) => g.turn(s) }, rev: { t: 1.9, out: (g, d, s) => { if (g.G.pile.v === EIGHT) g.go('cut', s); else g.turn(s); } },
  cut: { t: 1.25, out: (g, d, s) => { if (g.live2().length <= 1) g.turn(s); else g.sweep(s); } }, clr: { on: () => A.play('whoosh'), t: .75, out: (g, d, s) => g.sweep(s) },
  rend: { on(g) { A.play('taiko'); }, in(g) { const G = g.G; G.rk = G.fin.slice(); G.rk.forEach((s, i) => { G.pt[s] += g.n - 1 - i; }); }, t: 5, out(g) { const G = g.G; if (G.rd >= g.RN) g.finish(G.pt); else g.deal(); } }
};
TW.defCard({ id: 'daifu', n: '大富豪', sub: '8切り・革命・スペ3返し', cols: ['#2b3a86', '#ffc21a'], cls: Daifu, bgm: 'cardB', score: v => v + '点',
  opts: o => '<span>回数</span><div class="seg" data-o="n">' + ['1', '3', '5'].map(q => '<button data-v="' + q + '" class="' + ((o.n || '3') === q ? 'on' : '') + '">' + q + '回戦</button>').join('') + '</div>', pack: o => ({ n: o.n || '3' }), note: o => '4人で 1回戦 約3分' });
})();
