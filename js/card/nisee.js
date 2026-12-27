/* nisee.js — ニセ絵師をさがせ。1枚の絵を 1人1本ずつ かき足していく。1人だけ お題を 知らない「ニセ絵師」がまじっている
 *  G={rd, w:お題, cat:なかま, fk:ニセ絵師, od:かく順, ln:[[席, 線]], used, pt, dg, tn:何番目}   線は 短いので そのまま G に のせる */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, TK, Pen, Table } = TW, A = TW.Audio, H = TW.HUD, { drawOf, pts, vote, seg, okv } = TW.tk, sm = U.smooth, { TY } = Table, CO = [1, 5, 3, 4], MAXL = 900;
class Nisee extends TK {
  setup3() { const o = this.cfg.opt; this.N = +(o.n || 3); this.LP = +(o.l || 2); this.up4 = .7; if (!this.G.pt) this.W.G = { rd: 0, w: '', cat: '', fk: -1, od: [], ln: [], used: [], pt: [0, 0, 0, 0], dg: 0, tn: 0 }; }
  begin() { this.next1(); }
  next1() { const G = this.G; if (G.rd >= this.N) { this.go('fin', this.slots[0]); return; } G.rd++; const C = Object.keys(TW.CATS), K = C.flatMap((c, i) => TW.CATS[c].map(w => [i, w])).filter(q => TW.OEKA_D[q[1]]), i = TW.pickN(K.length, G.used, 1)[0]; G.used.push(i); G.cat = C[K[i][0]]; G.w = K[i][1]; const S = this.slots; G.fk = S[Math.floor(Math.random() * S.length)]; const a = Math.floor(Math.random() * S.length); G.od = S.map((_, k) => S[(a + k) % S.length]); G.ln = []; G.tn = 0; this.go('tell', G.od[0]); }
  /* いまの絵(決まった線) */
  base1() { return this.G.ln.map(q => q[1]).join(''); }
  sending() { return this.W.ph === 'one' && this.W.s === this.me; }
  /* 送るのは 自分が 足した分だけ */
  packP() { this.sync(); const k = this.inks[this.me], b = this.bs; if (!k || !b || !this.sending()) return super.packP(); const f = k.str; k.str = f.startsWith(b) ? f.slice(b.length) : f; try { return super.packP(); } finally { k.str = f; } }
  inkOf(s) { return CO[s] === undefined ? 0 : CO[s]; }
  /* CPUの1本: 本物は お題の絵から、ニセ絵師は ほかの絵から まだ かいていない線を 1本 */
  one2(s) {
    const G = this.G, fk = s === G.fk; let w = G.w; if (fk) { const C = TW.CATS[G.cat].filter(q => q !== G.w && TW.OEKA_D[q]); w = C[Math.floor(U.hash(G.rd * 7 + s, G.tn + 3) * C.length)] || G.w; } const L2 = Pen.dec(drawOf(w, G.rd, .15)).filter(l => { const P = l.p, x = P.map(p => p[0]), y = P.map(p => p[1]), d = Math.max(...x) - Math.min(...x) + Math.max(...y) - Math.min(...y); return l.c !== 9 && P.length > 3 && d > 26 && !(l.w > 1 && P.length > 40); }); const len = l => l.p.length; L2.sort((a, b) => len(b) - len(a)); const n = G.ln.filter(q => (q[0] === G.fk) === fk && q[2]).length, l = L2[Math.min(n, L2.length - 1)] || { p: [[200, 160], [300, 160]] }; return Pen.encL([{ c: this.inkOf(s), w: 1, p: l.p }]).slice(0, MAXL);
  }
  camAim() { const W = this.W, my = W.s === this.my; if (this.t < 0) return null; if (W.ph === 'one' && !my) return this.camS(W.s); const sd = this.ip && ((W.ph === 'vt' && !W.d.v.some(q => q[0] === this.me)) || (W.ph === 'guess' && my)); return ['look', 'guess', 'vt', 'open'].includes(W.ph) ? this.camC(sd ? .52 : 0) : null; }
  tagOff(s) { const W = this.W; return (W.ph === 'one' && s === W.s) || W.ph === 'tell' || (['look', 'vt', 'open', 'guess', 'res'].includes(W.ph) && Math.abs(this.seat(s).ux) < .3); }
  tagAt(s) { const q = this.seat(s); return [q.ux * 1.95 + (Math.abs(q.ux) < .3 ? .9 : 0), .56, q.uz * 1.95]; }
  badge(s) { return this.G.pt[s] + '点'; }
  focus(s) { const W = this.W; if (W.ph === 'one') return s === W.s ? null : [this.seat(W.s).ux * 1.5, 1.05, this.seat(W.s).uz * 1.5]; if (W.ph === 'look' || W.ph === 'vt') { const O = this.others(s), k = Math.floor(this.el / 1.2 + s) % (O.length + 1); return k === O.length ? [0, 1, 0] : this.eyeOf(O[k]); } if (W.ph === 'guess' && s !== W.s) return this.eyeOf(W.s); return null; }
  pose(s) { const W = this.W, d = W.d; if (W.ph === 'one' && s === W.s) return this.poseS(s); if (W.ph === 'open' && this.el > this.oT(d)) return s === d.c ? (d.hit ? { eye: 'x', mouth: 'o' } : { eye: 'c' }) : { eye: d.hit ? 'h' : 'w' }; if (W.ph === 'res') return d.win.includes(s) ? { cheer: 1, eye: 'h' } : { eye: 'c' }; return null; }
  oT(d) { return .8 + d.v.length * .5; }
  cards() {
    const W = this.W, d = W.d, el = this.el, G = this.G; this.sync(); if (this.t < 0 || !G.od.length || ['', 'tell', 'fin', 'gap'].includes(W.ph)) return; const b = this.base1(), i = this.dink(0); let s = b;
    if (W.ph === 'one') { const c = d.c; if (c) s = b + c.slice(0, Math.floor(c.length * U.clamp((el - .5) / d.dT, 0, 1))); else if (W.s === this.me && this.in) { const k = this.ink(this.me); if (this.bp !== W.pn) { this.bp = W.pn; this.bs = b; k.set(''); k.set(b); k.pen = null; this.penLo = k.L.length; } s = k.str.startsWith(b) ? k.str : b; } else { const r = this.rx[W.s]; s = b + (r && r.g === this.gen ? r.s : ''); } }
    i.set(s); if (W.ph === 'one') { if (W.s !== this.my) this.boardS(W.s, { ink: i, k: U.backOut(sm(0, .3, el)) }); else if (d.c && this.demo) { const k = this.ink(this.me); k.set(s); const l = k.L[k.L.length - 1], c = this.uPn.querySelector('.pc'); if (l && c && el > .5 && el < d.dT + .5) { const p = l.p[l.p.length - 1]; TW.Demo.on2(c, p[0] / Pen.W, p[1] / Pen.H); } } else if (d.c) this.boardC(i, { w: 1.62 }); } else this.boardC(i, { w: 1.66 });
    if (W.ph === 'open') this.G.od.forEach(k => { const n = d.v.filter((q, j) => q[1] === k && el > .8 + j * .5).length; if (n && k !== this.my) { const h = this.headPos(k); if (Math.abs(this.seat(k).ux) > .3) this.pin('v' + k, '<b>' + n + '</b>票', [h[0], h[1] + .62, h[2]]); } });
  }
  paint() {
    const G = this.G, W = this.W, d = W.d, el = this.el, me = this.me, o = { r: G.rd ? '<b>' + G.rd + '</b>／' + this.N + '回戦' : '', me: this.me1() }, fk = G.fk === me && this.in, th = fk ? '<small>あなたは</small><b>ニセ絵師</b><small>（' + G.cat + '）</small>' : '<small>お題</small><b>' + G.w + '</b>', my = W.s === me;
    if (W.ph === 'tell') { if (el > .2) o.big = !this.ip ? '' : fk ? '<div class="iq bad"><small>あなたは…</small><b>ニセ絵師！</b><p>お題は <b>' + G.cat + '</b> の どれか。<br>みんなに 合わせて、バレないように かこう</p></div>' : '<div class="iq"><small>お題</small><b class="lg">' + G.w + '</b><p>1人だけ お題を 知らない <u>ニセ絵師</u>が いる。<br>かきすぎると、お題が バレる！</p></div>'; }
    else if (W.ph === 'one') { o.top = th; o.tm = d.c ? undefined : d.T - el; o.r += '<br>' + (G.tn + 1) + '／' + G.od.length * this.LP + '本目'; if (my && (!d.c || this.demo) && this.ip) { o.top = ''; o.tm = undefined; o.pen = { on: 1, k: 'p' + W.pn, one: 1, cols: [this.inkOf(me)], wid: 0, ttl: (fk ? 'ニセ絵師（' + G.cat + '）' : 'お題「<b>' + G.w + '</b>」') + '　<b>1本だけ</b> かき足そう　' + Math.max(0, Math.ceil(d.T - el)), done: 'けってい', go: () => this.put1() }; } else o.m = this.e1(W.s) + ' が 1本 かき足しています'; }
    else if (W.ph === 'look') { o.top = th; o.m = 'かんせい！　あやしい線は <b>どれだ？</b>'; } else if (W.ph === 'vt') { o.top = th; o.topc = 'lf'; if (d.T - el < 11) o.tm = d.T - el; const F = d.v.some(q => q[0] === me); if (this.ip && !F) { o.ask = { id: 'vt' + W.pn, c: 'sd', ttl: 'ニセ絵師は だれ？', opts: this.others(me).map(s => ({ v: s, h: '<i style="display:inline-block;width:1.5rem;height:1.5rem;border-radius:50%;margin-right:.8rem;vertical-align:-.1rem;background:' + Pen.COL[this.inkOf(s)] + '"></i>' + this.e1(s) + '<small>の線</small>' })), on: v => this.send('vt', v) }; } else o.m = 'ほかの人の 投票を まっています　<b>' + d.v.length + '／' + this.n + '</b>'; }
    else if (W.ph === 'open') { if (el > this.oT(d)) o.m = d.c < 0 ? '票が 割れた…！' : '<b>' + this.e1(d.c) + '</b> は ' + (d.hit ? '<b>ニセ絵師 でした！</b>' : '本物の 絵師 でした…'); else o.m = 'みんなの 投票は…'; } else if (W.ph === 'guess') { if (my && this.ip) o.ask = { id: 'gs' + W.pn, c: 'sd', ttl: '逆転の チャンス！ お題は どれ？', opts: d.op.map(w => ({ v: w, h: w })), on: v => this.send('gs', v) }; else o.m = this.e1(W.s) + ' の 逆転チャンス！ お題を 当てられる？'; }
    else if (W.ph === 'res') { const t = d.r === 0 ? 'ニセ絵師の 勝ち！' : d.r === 1 ? '逆転！ ニセ絵師の 勝ち！' : 'ニセ絵師を つかまえた！'; o.big = '<div class="wr"><b class="' + (d.r < 2 ? 'wf' : '') + '">' + t + '</b><p>お題 <u>' + G.w + '</u>　ニセ絵師 <u class="r">' + this.e1(G.fk) + '</u></p></div>'; }
    this.ui2(o);
  }
  /* かいた1本を 決める */
  put1() { const k = this.ink(this.me), n = Pen.dec(k.str), b = Pen.dec(this.bs || '').length, l = n[b]; if (!l) { A.play('ng'); H.banner('線を 1本 かこう', 'sub', 1200); return; } let P = l.p; while (P.length > 200) P = P.filter((_, i) => !(i % 2) || i === P.length - 1); A.play('ok'); this.send('ok', Pen.encL([{ c: this.inkOf(this.me), w: 1, p: P }]).slice(0, MAXL * 2)); }
  get one1() { return this.W.ph === 'one'; }
  /* あやしさ: お題の絵から どれくらい はなれた線か */
  sus(k) { const G = this.G, ref = pts(drawOf(G.w, G.rd, .15)); let s = 0, n = 0; for (const q of G.ln) if (q[0] === k) { for (const p of pts(q[1])) { let m = 1e9; for (const r of ref) { const e = (p[0] - r[0]) ** 2 + (p[1] - r[1]) ** 2; if (e < m) m = e; } s += Math.min(70, Math.sqrt(m)); n++; } } return n ? s / n / 70 : .5; }
  cpuV(s) { const G = this.G, O = this.others(s); if (s === G.fk) return O[Math.floor(Math.random() * O.length)]; let b = O[0], bv = -1; for (const k of O) { const v = this.sus(k) * [.6, .85, 1.1][this.lv] + Math.random() * [1, .8, .6][this.lv]; if (v > bv) { bv = v; b = k; } } return b; }
}
Nisee.PH = {
  tell: { on(g) { A.play('taiko'); if (g.G.fk === g.me && g.in) H.vib(60); }, t: 4.6, out: (g, d, s) => g.nx1(s) },
  one: {
    strict: 1, lim: (g, d) => d.T + 1.2, t: (g, d) => d.c ? d.dT + 1.1 : 1e6, on(g, d, s) { if (g.mine() && !d.c) A.play('turn'); else A.play('use'); }, think: 1e6, cpu: () => null, over: (g, d, s) => { const r = g.rx[s], t = r && r.g === g.gen && Pen.dec(r.s)[0]; return ['ok', t ? Pen.encL([{ c: g.inkOf(s), w: 1, p: t.p.slice(0, 200) }]).slice(0, MAXL * 2) : g.one2(s)]; },
    step(g, d) { if (!d.c && !g.hum(g.W.s) && !g.away1(g.W.s, 1)) { d.c = g.one2(g.W.s); d.dT = 1.1 + d.c.length / 260; g.W.pt = U.q(g.simT); } return false; },
    act(g, s, k, v, d) { if (k !== 'ok' || typeof v !== 'string' || v[0] !== '!' || s !== g.W.s) return; g.G.ln.push([s, v.slice(0, MAXL * 2), g.hum(s) ? 0 : 1]); g.nx2(); }, out(g, d, s) { g.G.ln.push([s, d.c, 1]); g.nx2(); }, demoBtn: () => ''
  },
  look: { on: () => A.play('fan'), t: 3, out: g => g.go('vt', g.slots[0], { v: [], ok: g.slots.slice(), T: 45 }) },
  vt: Object.assign(vote({ aud: 0, cpu: (g, s) => g.cpuV(s), next(g, d) { const c = [0, 0, 0, 0]; d.v.forEach(q => c[q[1]]++); const m = Math.max(...c), T = g.slots.filter(s => c[s] === m), w = T.length === 1 ? T[0] : -1; g.go('open', w < 0 ? g.G.fk : w, { v: d.v, c: w, hit: w === g.G.fk ? 1 : 0 }); } }), { demoEl: (g, a) => [...g.uQ.querySelectorAll('.cqs button')][g.others(g.me).indexOf(a[1])] }),
  open: { on(g, d) { A.play('taiko'); d.v.forEach((q, i) => g.cue(.8 + i * .5, () => A.play('pop'))); g.cue(g.oT(d), () => A.play(d.hit ? 'big' : 'drop')); }, t: (g, d) => g.oT(d) + 2.4, out(g, d) { const G = g.G; if (!d.hit) { g.end1(0, d.v); return; } const C = TW.CATS[G.cat].filter(w => w !== G.w), op = TW.shuf(C).slice(0, 5).concat(G.w); g.go('guess', G.fk, { op: TW.shuf(op), v: d.v }); } },
  guess: { strict: 1, lim: 25, over: (g, d) => ['gs', d.op[0]], on(g, d, s) { if (g.mine()) A.play('turn'); }, think: 2.6, cpu(g, d) { const r = g.rnd01(9); return ['gs', r < [.2, .35, .5][g.lv] ? g.G.w : d.op[Math.floor(g.rnd01(4) * d.op.length)]]; }, act(g, s, k, v, d) { if (k !== 'gs' || !d.op.includes(v)) return; g.hemit('gs', s, v); g.end1(v === g.G.w ? 1 : 2, d.v); }, demoEl: (g, a) => [...g.uQ.querySelectorAll('.cqs button')][g.W.d.op.indexOf(a[1])] },
  res: { on(g, d) { A.play(d.r === 2 ? 'fan' : 'gong'); }, t: 4.4, out: g => g.next1() }, fin: { on: () => A.play('end'), t: 1, out: g => g.finish(g.G.pt.slice(), '') }
};
Object.assign(Nisee.prototype, {
  nx1(s) { const G = this.G; G.dg++; this.go('one', s, { T: 25 }); },
  nx2() { const G = this.G; G.tn++; if (G.tn >= G.od.length * this.LP) { this.go('look', G.od[0]); return; } this.nx1(G.od[G.tn % G.od.length]); },
  hon_gs([s, w]) { this.bub(s, w + '！', 2200); A.play('pop'); },
  /* r: 0=つかまらなかった 1=つかまったけど 当てた 2=つかまえた */
  end1(r, V) { const G = this.G, vs = this.slots.filter(s => s !== G.fk), win = r < 2 ? [G.fk] : vs; this.go('res', G.fk, { r, win }); this.gain(r === 0 ? [[G.fk, 5]] : r === 1 ? [[G.fk, 3]] : vs.map(s => [s, 2 + (V.some(q => q[0] === s && q[1] === G.fk) ? 1 : 0)])); }
});
TW.defCard({ id: 'nisee', tab: 'talk', n: 'ニセ絵師を さがせ', sub: '1人1本ずつ。お題を 知らないのは だれ？', cols: ['#7a2fb0', '#ffd95a'], cls: Nisee, bgm: 'cardB', big: 1, all4: 1, score: v => v + '点', ctl: (t, touch) => [[touch ? '指' : 'マウス', '線を 1本 かき足す'], ['けってい', 'つぎの人へ']],
  opts: o => '<span>回数</span>' + seg(o, 'n', '3', [['2', '2回'], ['3', '3回'], ['5', '5回']]) + '<span>1人が かく本数</span>' + seg(o, 'l', '2', [['1', '1本'], ['2', '2本'], ['3', '3本']]), pack: o => ({ n: okv(o, 'n', '3', ['2', '3', '5']), l: okv(o, 'l', '2', ['1', '2', '3']) }), note: o => '約' + Math.round(+(o.n || 3) * (1 + (+(o.l || 2)) * .8)) + '分' });
})();
