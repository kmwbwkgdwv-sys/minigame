/* dengon.js — 伝言お絵かき。ことば → 絵 → ことば → 絵 … と つぎの人へ まわす。さいごに 1冊ずつ めくって 答え合わせ
 *  G={st:いま何回目(0=絵 1=ことば…), S:全部で何回, bk:[冊ごとの [ことば…]], g:[絵の回の 世代], i:見せる冊, p:見せるページ, pt, dg, cp}
 *  冊 b の k ページめを 作る人 = 席の (b+k) 番目。 ことばは bk[b][k](絵のページは null) */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, TK, Table, Pen } = TW, A = TW.Audio, H = TW.HUD, { all, seg, okv } = TW.tk, norm = Pen.norm, sm = U.smooth, esc = U.esc;
/* 2つのことばの ちがい(文字の入れかえの回数) */
const dist = (a, b) => { const m = [...a], n = [...b], d = [...Array(n.length + 1).keys()]; m.forEach((c, i) => { let p = d[0]; d[0] = i + 1; n.forEach((e, j) => { const t = d[j + 1]; d[j + 1] = Math.min(t + 1, d[j] + 1, p + (c === e ? 0 : 1)); p = t; }); }); return d[n.length]; };
/* 文 → [ようすの番号(-1=なし), 物のことば]。「ないてる おに」のように 言いかたが 少し ちがっても わかる */
const STM = 'おこ,ないて|ないた|なみだ|なきむし,ねむ|ねて|ねる,とぶ|とん|そら,めがね,ぼうし,もえ|ひのつい|ほのお,はし|だっしゅ,まほう|まじょ,おうさま|おうじ|きんぐ,おど|だんす,かぜ|ますく|びょうき|ねつ,おしゃれ|りぼん,うた|からおけ,こわ,うちゅう,つり|つっ,ふろ|おんせん,なみ|さーふ,かさ|あめ,ぷれぜんと|たんじょう,せいぎ|ひーろー,びっくり|おどろ,おなか|はらぺこ|くうふく,まんと,むきむき|きんにく|まっちょ,ちいさ|ちび,ぞんび,ろぼっと,あいどる,まいご|まよ,おかね|かねもち|せれぶ,びんぼ,3|さんびき|さんにん|みっつ,あし,ぱそこん|しごと,まけ|くやし,かった|かち|ゆうしょう|とろふぃ,こっく|しぇふ|りょうり,おまわり|けいさつ|ぽりす,ふと|めたぼ,こお|つめた,たから|ざいほう,100|ひゃく|おじい|としより'.split(',').map(q => q.split('|').map(norm));
let KN = null; const prs = t => { if (!KN) KN = Object.keys(TW.OEKA_D).map(k => [k, norm(k)]); const n = norm(t || ''); let b = null, be = -1; for (const [k, m] of KN) { const i = n.lastIndexOf(m); if (i < 0) continue; const e = (i + m.length) * 100 + m.length; if (e > be) { be = e; b = [k, i, m.length]; } } const r = b ? n.slice(0, b[1]) + n.slice(b[1] + b[2]) : n; return [r ? STM.findIndex(q => q.some(x => r.includes(x))) : -1, b ? b[0] : null]; };
class Dengon extends TK {
  setup3() { const o = this.cfg.opt; this.N = +(o.n || 1); this.T = +(o.t || 90); this.EZ1 = o.d === '0'; this.up4 = .7; if (!this.G.pt) this.W.G = { lp: 0, st: -1, S: 0, w0: [], bk: [], g: [], i: -1, p: 0, used: [], um: [], pt: [0, 0, 0, 0], dg: 0, cp: {} }; }
  begin() { this.lap1(); }
  lap1() { const G = this.G; if (G.lp >= this.N) { this.go('fin', this.slots[0]); return; } G.lp++; G.st = -1; G.S = this.n > 3 ? 4 : this.n === 3 ? 3 : 2; const K = Object.keys(TW.OEKA_D), a = TW.pickN(K.length, G.used, this.n); G.used.push(...a); const m = this.EZ1 ? [] : TW.pickN(TW.MODS.length, G.um, this.n); G.um.push(...m); G.w0 = a.map((i, j) => this.EZ1 ? K[i] : TW.MODS[m[j]].t + ' ' + K[i]); G.bk = G.w0.map(() => []); G.g = []; G.i = -1; G.cp = {}; this.nxS(); }
  /* 冊 b の k ページめの人 / 席 s が 回 k で うけもつ冊 */
  au(b, k) { return this.slots[(b + k) % this.n]; }
  bo(s, k) { return (this.slots.indexOf(s) - k + this.n * 4) % this.n; }
  /* 席 s が いま 見ている 元のことば */
  src1(s) { const G = this.G, b = this.bo(s, G.st); return G.st === 0 ? G.w0[b] : G.bk[b][G.st - 1]; }
  nxS() { const G = this.G; G.st++; if (G.st >= G.S) { G.i = -1; this.nxB(); return; } const dr = G.st % 2 === 0; if (dr) G.dg++; G.g[G.st] = G.dg; this.go(dr ? 'dr' : 'gs', this.slots[0], { nd: this.slots.slice(), dn: [], at: dr ? this.ats(9, Math.min(26, this.T * .6)) : this.ats(4, 12), T: dr ? this.T : 40 }); }
  nxB() { const G = this.G; G.i++; if (G.i >= this.n) { this.lap1(); return; } G.p = -1; this.nxG(); }
  nxG() { const G = this.G; G.p++; if (G.p > G.S) { this.go('ans', this.au(G.i, 0), this.judge(G.i)); return; } this.go('pg', G.p === 0 ? this.au(G.i, 0) : this.au(G.i, G.p - 1)); }
  /* 近いことば(CPUが 絵にするとき) */
  nr(w) { if (TW.OEKA_D[w]) return w; const q = norm(w); let b = null, bd = 99; for (const k of Object.keys(TW.OEKA_D)) { const v = dist(norm(k), q) - (norm(k)[0] === q[0] ? .4 : 0); if (v < bd) { bd = v; b = k; } } return bd <= Math.max(2, q.length * .67) ? b : '？'; }
  addOf(i) { return TW.MODS[i].x; }
  plan(s) { const r = U.hash(this.G.dg * 7 + s, this.cfg.seed % 9973), [m, w] = prs(this.src1(s)); return [w || this.nr(this.src1(s) || ''), Math.floor(r * 9999) + s, U.q(U.lerp(.3, [2.1, 1.6, 1.1][this.lv], r)), m >= 0 ? m : null, m >= 0 ? .7 : 1, 0, 0]; }
  /* CPUの答え。元のことばを 当てるか、なかまの ことばに まちがえる */
  gue(s) { const G = this.G, b = this.bo(s, G.st), t = G.st === 1 ? G.w0[b] : G.bk[b][G.st - 2], h = k => U.hash(G.dg * 11 + s + k * 31, this.cfg.seed % 997 + G.st), [m, w] = prs(t), o = w || this.nr(t || ''), C = Object.values(TW.CATS).find(c => c.includes(o)) || Object.keys(TW.OEKA_D), L2 = C.filter(x => x !== o), n = h(1) < [.55, .7, .84][this.lv] && TW.OEKA_D[o] ? o : L2[Math.floor(h(2) * L2.length)]; if (m < 0) return n; const M = TW.MODS, j = h(3) < [.5, .66, .8][this.lv] ? m : Math.floor(h(4) * M.length); return Pen.kata(M[j].t).replace(/ /g, '') + n; }
  sending() { return ['dr', 'wait'].includes(this.W.ph); }
  camAim() {
    const W = this.W, G = this.G; if (this.t < 0) return null; if (W.ph === 'gs' && !this.dn(this.me) && this.in) { const p = this.au(this.bo(this.me, G.st), G.st - 1); return this.camS(p, .55); }
    if (W.ph === 'pg' || W.ph === 'ans') { if (W.s === this.my) return null; return this.camS(W.s); } return null;
  }
  tagOff(s) { const W = this.W; return (W.ph === 'gs' && !this.dn(this.me)) || (['pg', 'ans'].includes(W.ph) && (s === W.s || Math.abs(this.seat(s).ux) < .3)); }
  badge(s) { return ['dr', 'gs'].includes(this.W.ph) ? (this.dn(s) ? '<em>できた！</em>' : this.W.ph === 'dr' ? 'かいています…' : 'かんがえ中…') : this.G.pt[s] + '点'; }
  focus(s) { const W = this.W; if (W.ph === 'dr') { const q = this.seat(s); return this.dn(s) ? null : [q.ux * 1.3, .7, q.uz * 1.3]; } if (['pg', 'ans'].includes(W.ph)) return s === W.s ? null : [this.seat(W.s).ux * 1.5, 1.05, this.seat(W.s).uz * 1.5]; return null; }
  hold(s) { const W = this.W, G = this.G; if (['pg', 'ans'].includes(W.ph)) return s === W.s; return W.ph === 'gs' && this.in && !this.dn(this.me) && s === this.au(this.bo(this.me, G.st), G.st - 1); }
  pose(s) { const W = this.W, d = W.d; if (this.hold(s)) return this.poseS(s, W.ph === 'ans' && this.el > 1.2 ? { eye: d.ok ? 'h' : 'x' } : {}); if (W.ph === 'dr' || W.ph === 'wait') return this.dn(s) ? { armL: [.5, 1.1], armR: [.5, 1.1], eye: 'h' } : { armL: [.5, 1.05], armR: [.35 + Math.sin(this.t * 9 + s) * .12, 1.2 + Math.cos(this.t * 7 + s) * .1] }; return null; }
  /* 冊 b の k ページめ(0=元のことば)を インクに出す */
  page(i, b, p) { const G = this.G; if (p === 0) { i.text(G.w0[b], Pen.COL[1]); return; } const k = p - 1; if (k % 2 === 0) { if (i.txt) i.reset(); i.set(this.str(G.g[k], this.au(b, k))); } else i.text(G.bk[b][k] || '……', Pen.COL[0]); }
  cards() {
    const W = this.W, G = this.G, el = this.el; this.sync(); if (this.t < 0 || !W.ph) return; if (W.ph === 'dr' || W.ph === 'wait') { for (const s of this.slots) if (s !== this.my) this.board3(s, { w: .7, r: 1.5, y: .84, back: 1, tilt: .5 }); return; }
    if (W.ph === 'gs' && this.in && !this.dn(this.me)) { const b = this.bo(this.me, G.st), p = this.au(b, G.st - 1), i = this.dink(1); this.page(i, b, G.st); this.boardS(p, { ink: i, k: U.backOut(sm(0, .4, el)) }); return; }
    if (W.ph === 'pg') { const i = this.dink(2 + G.p % 2); this.page(i, G.i, G.p); const k = sm(0, .38, el); this.boardS(W.s, { ink: i, turn: (1 - k) * Math.PI, y: Math.sin(k * Math.PI) * .1 }); } else if (W.ph === 'ans') { const i = this.dink(4); if (el < 1.2) i.text(G.w0[G.i], Pen.COL[1]); else i.lines([G.w0[G.i], '↓', W.d.last || '……'], W.d.ok ? '#1f827f' : '#c62a1c'); this.boardS(W.s, { ink: i, y: W.d.ok && el > 1.2 ? Math.abs(Math.sin(el * 7)) * .08 : 0 }); }
  }
  paint() {
    const G = this.G, W = this.W, d = W.d, el = this.el, me = this.me, o = { me: this.me1(), r: this.N > 1 ? '<b>' + G.lp + '</b>／' + this.N + '周' : '' }, w = this.in && G.st >= 0 && G.st < G.S ? this.src1(me) || '' : ''; const kk = []; if (['pg', 'ans'].includes(W.ph)) for (let k = 0; k < G.S; k += 2) if (this.au(G.i, k) === me) kk.push(G.g[k]); if (W.ph === 'gs' && G.st > 0) kk.push(G.g[G.st - 1]); this.shw = kk.length ? kk[Math.floor(this.t / 2) % kk.length] + ':' + me : null;
    if (W.ph === 'dr') { if (!this.dn(me)) o.pen = this.penO((G.st ? '前の人の 答え' : 'お題') + '「<b>' + esc(w) + '</b>」を 絵に！' + this.lfT(d)); else o.m = this.wt1(d); if (this.demo) this.dmDraw(this.cpD(this.plan(me)), (el - .5) / 7.5); } else if (W.ph === 'wait') o.big = this.endT('つぎの人へ！');
    else if (W.ph === 'gs') { o.tm = d.T - el; if (!this.dn(me)) { o.top = this.e1(this.au(this.bo(me, G.st), G.st - 1)) + ' の絵'; o.kana = { id: 'g' + W.pn, max: 18, ok: 'これだ！', ph: this.EZ1 ? 'これは なに？' : 'どんな なに？', go: t => this.send('ok', t) }; if (!this.EZ1) o.m = '<b>どんな</b> ＋ <b>なに</b>？　れい：「ないている おに」'; if (this.demo) this.dmType(this.gue(me), el, .8, .26); } else { o.top = '答えを 考えています'; o.m = this.wt1(d); } }
    else if (W.ph === 'pg') { o.r = '<b>' + (G.i + 1) + '</b>／' + this.n + '冊目'; const p = G.p, a = this.e1(W.s); o.big = '<div class="ttl ' + (p === 0 ? 'rd' : p % 2 ? 'vi' : '') + '">' + (p === 0 ? '元の お題' : p % 2 ? a + ' の絵' : a + ' の答え') + '</div>'; }
    else if (W.ph === 'ans') { o.r = '<b>' + (G.i + 1) + '</b>／' + this.n + '冊目'; if (el > 1.2) o.big = '<div class="ttl ' + (d.ok ? '' : 'rd') + '">' + (d.ok ? 'ちゃんと つたわった！' : 'ぜんぜん ちがう！') + '</div>'; } this.ui2(o);
  }
  /* 点: 当てた人と その前の絵の人に 2点ずつ。さいごまで 同じなら 全員に もう1点 */
  judge(b) { const G = this.G, P = [0, 0, 0, 0], sc = (t, q) => { /* 物と ようすで 1点ずつ。物だけの お題は 2点 */ if (norm(t) === norm(q)) return 2; const [m, w] = prs(t), [m0, w0] = prs(q); return m0 < 0 ? (w && w === w0 ? 2 : 0) : (w && w === w0 ? 1 : 0) + (m === m0 ? 1 : 0); }; let pre = G.w0[b], ok = 1, last = ''; for (let k = 1; k < G.S; k += 2) { const t = G.bk[b][k] || '', n = sc(t, pre); last = t; P[this.au(b, k)] += n; P[this.au(b, k - 1)] += n; if (sc(t, G.w0[b]) < 2) ok = 0; pre = t; } if (ok) this.slots.forEach(s => { P[s] += 1; }); return { ok, last, P }; }
}
Dengon.PH = {
  dr: all({ take(g, s) { if (!g.hum(s)) g.G.cp[g.G.dg + ':' + s] = g.plan(s); g.G.bk[g.bo(s, g.G.st)][g.G.st] = null; }, next: g => g.go('wait', g.slots[0]) }), wait: { on: () => A.play('whoosh'), t: 1.5, out: g => g.nxS() },
  gs: all({ cpu: (g, d, s) => g.gue(s), over: () => 'わからない', take(g, s, v) { if (typeof v !== 'string' || !v.trim()) return false; g.G.bk[g.bo(s, g.G.st)][g.G.st] = v.replace(/[<>&]/g, '').slice(0, 20); return true; }, next: g => g.nxS() }),
  pg: { on(g) { A.play(g.G.p ? 'cflip' : 'taiko'); if (g.G.p) A.play('pop'); }, t: g => g.G.p === 0 ? 2.1 : g.G.p % 2 ? 2.9 : 2.5, out: g => g.nxG() },
  ans: { on(g, d) { A.play('taiko'); g.cue(1.2, () => { A.play(d.ok ? 'fan' : 'drop'); if (d.ok) FX.confetti(0, 2.2, .4, 40, 2, 5); }); }, t: 3.9, out(g, d) { g.gain(g.slots.map(s => [s, d.P[s]])); g.go('gap', g.slots[0]); } },
  gap: { t: 1.4, out: g => g.nxB() }, fin: { on: () => A.play('end'), t: 1, out: g => g.finish(g.G.pt.slice(), '') }
};
TW.defCard({ id: 'dengon', tab: 'talk', n: '伝言お絵かき', sub: '絵と ことばで まわして どこまで つたわる？', cols: ['#2f7cf6', '#c8ffd8'], cls: Dengon, bgm: 'cardA', big: 1, score: v => v + '点', ctl: (t, touch) => [[touch ? '指' : 'マウス', '絵を かく'], [touch ? 'ひらがなキー' : 'キーボード', '前の人の絵を 当てる']],
  opts: o => '<span>お題</span>' + seg(o, 'd', '1', [['1', 'どんな ＋ なに'], ['0', 'なに だけ']]) + '<span>回数</span>' + seg(o, 'n', '1', [['1', '1周'], ['2', '2周'], ['3', '3周']]) + '<span>かく時間</span>' + seg(o, 't', '90', [['60', '60秒'], ['90', '90秒'], ['150', '2分半'], ['900', 'なし']]), pack: o => ({ d: okv(o, 'd', '1', ['0', '1']), n: okv(o, 'n', '1', ['1', '2', '3']), t: okv(o, 't', '90', ['60', '90', '150', '900']) }), note: o => '4人で 1周 約5分' });
})();
