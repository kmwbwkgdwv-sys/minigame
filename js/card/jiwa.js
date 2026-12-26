/* jiwa.js — じわじわ早押し。大きなボードに 絵が 少しずつ 出てくる。なんの絵か わかったら だれよりも早く ひらがなで 答える
 *  G={qn, w, used, pt}   答えかたは みんな(d.r={当てた席:点}) か 早い者勝ち   W.d={w, seed, T:かき終わる時間, ok:{CPUが 当てる時刻}, nx:{CPUが まちがえる時刻}, bl:{おてつきで 休む終わりの時刻}} */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, TK, Table, Pen } = TW, A = TW.Audio, H = TW.HUD, { drawOf, seg, okv } = TW.tk, norm = Pen.norm, sm = U.smooth, { TY } = Table, END = 7;
/* 同じ答えとして みとめる 言いかた */
const AL = { くるま: 'じどうしゃ|かー', いえ: 'おうち', たいよう: 'おひさま', さくらんぼ: 'ちぇりー', かたつむり: 'でんでんむし', ふね: 'よっと', ちょうちょ: 'ちょう', ちゅーりっぷ: 'はな', あいすくりーむ: 'あいす|そふとくりーむ', おばけ: 'ゆうれい', ばす: 'ばすていりゅうじょ', つき: 'みかづき|おつきさま', ふじさん: 'やま', みかん: 'おれんじ', すし: 'おすし|さーもん', だんご: 'おだんご', こっぷ: 'じゅーす', しゃつ: 'てぃーしゃつ', けん: 'つるぎ', たいこ: 'どらむ', ぼーる: 'さっかーぼーる', てがみ: 'らぶれたー|ふうとう', とり: 'ことり', しろくま: 'くま', くま: 'しろくま', ひまわり: 'はな', さくら: 'はな|うめ', らーめん: 'うどん', やま: 'ふじさん', おうかん: 'かんむり', ひこうき: 'じぇっとき', でんしゃ: 'しんかんせん', さる: 'おさるさん', いぬ: 'わんちゃん', くも: 'もくもく', き: 'りんごのき' };
class Jiwa extends TK {
  setup3() { const o = this.cfg.opt; this.N = +(o.n || 8); this.TT = { 0: 24, 1: 16, 2: 10 }[o.s || '1'] || 16; this.AL = o.a !== 'f'; if (!this.G.pt) this.W.G = { qn: 0, used: [], pt: [0, 0, 0, 0], dg: 0 }; }
  begin() { this.next1(); }
  next1() { const G = this.G; if (G.qn >= this.N) { this.go('fin', this.slots[0]); return; } G.qn++; const K = Object.keys(TW.OEKA_D), i = TW.pickN(K.length, G.used, 1)[0]; G.used.push(i); this.go('rdy', this.slots[0], { w: K[i], sd: Math.floor(Math.random() * 9999) }); }
  dr(d) { return drawOf(d.w, d.sd, .35); }
  camAim() { const W = this.W; if (this.t < 0 || !['rdy', 'q', 'hit', 'miss'].includes(W.ph)) return null; const c = this.camC(); if (W.ph === 'q') { c.eye[0] = c.at[0] = .34; c.eye[2] = 2.75; } return c; }
  tagOff(s) { return Math.abs(this.seat(s).ux) < .3 && this.W.ph !== 'fin'; }
  tagAt(s) { const q = this.seat(s); return [q.ux * 1.95 + (Math.abs(q.ux) < .3 ? .9 : 0), .56, q.uz * 1.95]; }
  badge(s) { return this.G.pt[s] + '点'; }
  focus(s) { return ['rdy', 'q'].includes(this.W.ph) ? [0, 1.2, 0] : this.W.ph === 'hit' && !this.W.d.r && s !== this.W.d.by ? this.eyeOf(this.W.d.by) : null; }
  pose(s) { const W = this.W; if (W.ph === 'hit') return (W.d.r ? W.d.r[s] : W.d.by === s) ? { cheer: 1, eye: 'h' } : { eye: 'c' }; if (W.ph === 'q' && W.d.r && W.d.r[s]) return { eye: 'h' }; if (W.ph === 'miss') return { eye: 'c' }; const b = W.ph === 'q' && W.d.bl[s] > this.el; return b ? { eye: 'x', mouth: 'o' } : null; }
  cards() { const W = this.W, d = W.d, el = this.el; if (this.t < 0 || !['rdy', 'q', 'hit', 'miss'].includes(W.ph)) return; const i = this.dink(0), S = this.dr(d), f = W.ph === 'rdy' ? 0 : W.ph === 'q' ? sm(0, 1, 0) + U.clamp((el - .2) / d.T, 0, 1) : 1; i.set(S.slice(0, Math.floor(S.length * f))); this.boardC(i, { w: 1.62, k: W.ph === 'rdy' ? U.backOut(sm(0, .4, el)) : 1, y: TY + .1 + 1.62 * .332 + (W.ph === 'hit' ? Math.abs(Math.sin(el * 7)) * .06 : 0) }); }
  /* 早いほど 高い点 */
  val(d, el) { const k = el / d.T; return k < .3 ? 5 : k < .5 ? 4 : k < .75 ? 3 : k < 1.02 ? 2 : 1; }
  paint() {
    const G = this.G, W = this.W, d = W.d, el = this.el, me = this.me, o = { r: G.qn ? '<b>' + G.qn + '</b>／' + this.N + '問' : '', me: this.me1() };
    if (W.ph === 'rdy') { o.big = el > .3 ? '<div class="ttl vi">第' + G.qn + '問<small>わかったら すぐ 答えよう</small></div>' : ''; } else if (W.ph === 'q') { const v = this.val(d, el), b = d.bl[me] > el; o.top = '<small>いま 当てると</small><b>' + v + '点</b>'; o.tm = d.T + END - el; if (d.r && d.r[me]) { o.top = '<small>せいかい！</small><b>' + d.w + '</b>'; o.m = 'ほかの人を まっています　<b>' + Object.keys(d.r).length + '／' + this.n + '人</b>'; o.c = 'good'; } else if (b) o.m = 'おてつき！ <b>' + Math.ceil(d.bl[me] - el) + '</b>秒 休み'; else { o.kana = { id: 'q' + W.pn, max: 12, ok: 'こたえる', ph: 'なんの絵？', go: t => this.send('an', t, 1) }; if (this.demo) this.dmType(d.w, el, d.ok[me] - .35 - d.w.length * .24, .24); } } else if (W.ph === 'hit') { o.m = d.r ? 'こたえは <b>' + d.w + '</b>　' + (Object.keys(d.r).length >= this.n ? '<b>全員 せいかい！</b>' : Object.keys(d.r).length + '人 せいかい') : '<b>せいかい！</b> ' + this.e1(d.by) + '「' + d.w + '」　＋' + d.p + '点'; o.c = 'good'; } else if (W.ph === 'miss') o.m = '時間ぎれ！ こたえは <b>' + d.w + '</b>'; this.ui2(o);
  }
  hon_good([s, p]) { this.bub(s, 'せいかい！', 2200); if (s === this.my) { A.play('fan'); H.banner('せいかい！ ＋' + p, 'good', 1500); } else A.play('coin'); }
  hon_bad([s, t]) { this.bub(s, t + '？', 1700); if (s === this.my) A.play('ng'); else A.play('pop'); }
}
Jiwa.PH = {
  rdy: { on: () => A.play('taiko'), t: 1.7, out(g, d, s) { const T = g.TT, ok = {}, nx = {}, L2 = [[.62, 1.3], [.42, 1.05], [.26, .8]][g.lv]; g.slots.forEach(q => { ok[q] = U.q(g.demo && q === g.me ? T * .42 : T * U.lerp(L2[0], L2[1], Math.random()) + (g.demo ? T : 0)); nx[q] = U.q(Math.random() < [.4, .28, .15][g.lv] && !g.demo ? T * U.lerp(.15, .6, Math.random()) : 999); }); g.go('q', s, { w: d.w, sd: d.sd, T, ok, nx, bl: {}, r: g.AL ? {} : undefined }); } },
  q: {
    lim: 1e6, who: (g, d) => d.r ? g.slots.filter(s => !d.r[s]) : g.slots, t: (g, d) => d.T + END, on() { A.play('use'); }, think: (g, d, s) => Math.min(d.ok[s], d.nx[s]),
    cpu(g, d, s) { const el = g.simT - g.W.pt; if (el >= d.ok[s]) return ['an', d.w]; d.nx[s] = 999; const C = Object.values(TW.CATS).find(c => c.includes(d.w)) || Object.keys(TW.OEKA_D), L2 = C.filter(w => w !== d.w); return ['an', L2[Math.floor(Math.random() * L2.length)]]; },
    act(g, s, k, v, d, el) { if (k !== 'an' || typeof v !== 'string' || d.bl[s] > el) return; const q = norm(v.slice(0, 14)); if (norm(d.w) === q || (AL[d.w] || '').split('|').some(a => a && norm(a) === q)) { const p = g.val(d, el); if (d.r) { d.r[s] = p; g.hemit('good', s, p); if (g.slots.every(z => d.r[z])) g.go('hit', s, { w: d.w, sd: d.sd, r: d.r }); return; } g.go('hit', s, { w: d.w, sd: d.sd, by: s, p }); } else { d.bl[s] = U.q(el + 4); if (d.ok[s] < el + 4.5) d.ok[s] = U.q(el + 4.5); g.hemit('bad', s, v.slice(0, 14)); } }, out(g, d, s) { if (d.r && Object.keys(d.r).length) g.go('hit', s, { w: d.w, sd: d.sd, r: d.r }); else g.go('miss', s, { w: d.w, sd: d.sd }); }, demoEl: g => g.uKn.querySelector('.kg')
  },
  hit: { on(g, d) { A.play('fan'); for (const s of d.r ? Object.keys(d.r).map(Number) : [d.by]) { const p = s === g.my ? [0, 1.4, 1.4] : g.headPos(s); FX.confetti(p[0], 2, p[2], 24, 1, 5); } }, in(g, d) { g.gain(d.r ? Object.keys(d.r).map(s => [+s, d.r[s]]) : [[d.by, d.p]]); }, t: 2.9, out: g => g.next1() }, miss: { on: () => A.play('drop'), t: 2.6, out: g => g.next1() }, fin: { on: () => A.play('end'), t: 1, out: g => g.finish(g.G.pt.slice(), '') }
};
TW.defCard({ id: 'jiwa', tab: 'talk', n: 'じわじわ早押し', sub: '少しずつ 出てくる絵を 当てろ', cols: ['#6a3fc0', '#c8f4ff'], cls: Jiwa, bgm: 'cardB', big: 1, score: v => v + '点', ctl: (t, touch) => touch ? [['ひらがなキー', '答えを 打つ'], ['こたえる', '答えを 送る']] : [['キーボード', '答えを 打つ'], ['Enter', 'こたえる']],
  opts: o => '<span>答えかた</span>' + seg(o, 'a', 'a', [['a', 'みんな 当てるまで'], ['f', '早い者勝ち']]) + '<span>問題の数</span>' + seg(o, 'n', '8', [['5', '5問'], ['8', '8問'], ['12', '12問']]) + '<span>絵の速さ</span>' + seg(o, 's', '1', [['0', 'ゆっくり'], ['1', 'ふつう'], ['2', 'はやい']]), pack: o => ({ a: okv(o, 'a', 'a', ['a', 'f']), n: okv(o, 'n', '8', ['5', '8', '12']), s: okv(o, 's', '1', ['0', '1', '2']) }), note: o => '約' + Math.round(+(o.n || 8) * .4 + .5) + '分' });
})();
