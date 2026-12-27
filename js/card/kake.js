/* kake.js — お絵かき対決。全員が 同じお題を かいて、いっせいに 見せる。いちばん いい絵に 投票
 *  G={rd, m:ようすの番号, w:ことば, used, pt, dg, cp} */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, TK, Table } = TW, A = TW.Audio, H = TW.HUD, { all, vote, seg, okv, qual } = TW.tk, sm = U.smooth;
/* 考えて かく お題|CPUが かく絵(ようすの番号:ことば) */
const KT = `10年後の じぶん|43:ねこ,31:いぬ,25:うさぎ,38:くま,29:ぶた
さいきょうの ラスボス|9:らいおん,6:へび,24:どくろ,14:かに,25:くま
ぜったいに のりたくない 乗り物|1:ばす,6:ひこうき,34:くるま,14:でんしゃ,27:ふね
あったら いいなと 思う 道具|3:いす,28:はさみ,34:かさ,3:べっど,28:めがね
こんな 妖怪が いたら こわい|14:てれび,34:めがね,27:とけい,14:さんどいっち,34:いす
うちゅう人の おひるごはん|15:おにぎり,6:らーめん,28:ぴざ,15:かれー,34:はんばーがー
世界で いちばん つよい どうぶつ|25:うさぎ,9:らいおん,25:ぞう,21:くま,25:ひよこ
夢で 見た へんな 動物|34:さかな,3:ぶた,24:きりん,28:いぬ,3:くじら
むじん島で 見つけた もの|42:さる,14:どくろ,33:かめ,42:かに,28:ばなな
みらいの 学校|3:いえ,28:ろぼっと,15:ろけっと,28:ほん,3:おしろ
もらって こまる プレゼント|14:だるま,1:へび,33:はち,34:たこ,14:おに
あたらしい ゆるキャラ|26:かぼちゃ,12:おにぎり,26:くり,12:たけのこ
お母さんが おこったとき|0:おに,6:かみなり,0:きょうりゅう,0:らいおん,6:ふじさん
きのう 見た こわい 夢|14:ぴえろ,27:くま,14:どくろ,14:おばけ,27:うさぎ
おばけやしきの しんじん|14:おばけ,1:おばけ,12:どくろ,1:まじょ,40:おばけ
せかいで いちばん はやい もの|7:かめ,6:ろけっと,7:きりん,3:しんごう
さんたの なつやすみ|18:さんた,17:さんた,19:さんた,16:さんた,40:さんた
おなかの 中の ようす|14:かに,0:たこ,10:だんご,1:おにぎり,0:おに
てんさい はかせの しっぱいさく|28:ねこ,6:ろぼっと,34:てれび,14:すなどけい,6:でんきゅう
さいごの ばんごはん|9:かれー,31:すし,6:らーめん,12:けーき,31:はんばーがー
まほうの じゅもんで 出てきた もの|3:ぶた,8:かえる,42:りぼん,8:ほん,3:けーき
りゅうぐうじょうの 人気者|10:たこ,29:かめ,13:さかな,29:いか,12:くらげ
雲の 上に ある お店|3:いえ,3:あいすくりーむ,3:てんと,3:ぽすと,3:おしろ
100万円で 買いたい もの|31:くるま,31:ゆびわ,9:ねこ,31:おうかん,31:ふね
どろぼうが ぬすんだ いがいな もの|24:とりい,24:べっど,24:ぽすと,24:ぶらんこ,24:しんごう
じぶんが とうめいに なったら|4:おばけ,17:ねこ,35:いぬ,30:くま,10:おばけ
すごく うるさい もの|6:たいこ,13:めざましどけい,10:ぎたー,13:かえる
テストの 点が わるかった かお|1:ねこ,36:うさぎ,11:いぬ,36:くま,1:ぶた
たからくじに 当たった かお|37:ねこ,31:ぶた,10:くま,22:いぬ,37:うさぎ
ねぼうした 朝|7:うさぎ,22:めざましどけい,1:めざましどけい,2:いぬ,7:ぱんだ
へんな かたちの くだもの|34:ばなな,0:りんご,28:いちご,14:すいか,34:もも
えいがの しゅじんこう|21:いぬ,24:ねこ,21:ぱんだ,8:うさぎ,39:くま
つかまえたら 100おくえん|14:くじら,31:かぶとむし,15:うちゅうじん,3:きょうりゅう
さいごに のこった 1ぴき|1:さめ,30:ぺんぎん,41:きょうりゅう,32:ねこ,1:ぞう
だれも しらない オリンピック|18:ぶた,16:くま,25:たこ,7:かたつむり,10:ぞう
はじめて 作った りょうり|6:けーき,14:かれー,6:おにぎり,1:さんどいっち,14:ほっとけーき
ペットに したい きけんな どうぶつ|26:らいおん,26:さめ,26:きょうりゅう,26:へび,26:はち
月に うさぎと すんでいる もの|15:かめ,15:うさぎ,15:かに,15:おに,15:だんご
おじいちゃんの わかいころ|29:くま,21:ぱんだ,25:かめ,13:さる,12:いぬ
いま いちばん たべたい もの|23:ねこ,26:ぷりん,31:すし,6:らーめん,33:どーなつ
雨の日に 会った ふしぎな ひと|19:かえる,19:おばけ,19:うちゅうじん,19:てるてるぼうず,19:まじょ
ヒーローの お休みの日|17:ろぼっと,16:にんじゃ,2:かいぞく,35:ろぼっと,40:にんじゃ
しゃべりだした ぶんぼうぐ|0:はさみ,13:えんぴつ,1:ほん,34:えんぴつ,22:はさみ
さむすぎる 日の できごと|41:ねこ,11:しろくま,41:ぺんぎん,11:ゆきだるま,41:さかな
いちばん 人気の ない お店|1:てんと,32:いえ,30:たこやき,1:じどうはんばいき,32:おしろ
ぼうけんの さいしょの なかま|24:いぬ,8:ねこ,25:ひよこ,42:さる,21:かえる
きょうりゅうが いまも いたら|35:きょうりゅう,38:きょうりゅう,4:きょうりゅう,16:きょうりゅう,39:きょうりゅう
なぜか もてる どうぶつ|12:くま,29:かえる,12:ぶた,12:たこ`.split('\n').map(l => { const [t, c] = l.split('|'); return { t, c: c.split(',').map(q => { const [m, w] = q.split(':'); return [w, +m]; }) }; });
class Kake extends TK {
  /* 板を ふきだしで かくさない(かわりに 板の下に「きめた！」) */ hon_vtd() { A.play('pop'); }
  setup3() { const o = this.cfg.opt; this.N = +(o.n || 3); this.TM = o.k || 'm'; this.T = +(o.t || 90); if (!this.G.pt) this.W.G = { rd: 0, m: 0, w: '', used: [], um: [], uk: [], k: -1, pt: [0, 0, 0, 0], dg: 0, cp: {} }; }
  begin() { this.next1(); }
  next1() { const G = this.G; if (G.rd >= this.N) { this.go('fin', this.slots[0]); return; } G.rd++; G.dg++; G.cp = {}; const K = Object.keys(TW.OEKA_D), i = TW.pickN(K.length, G.used, 1)[0], j = TW.pickN(TW.MODS.length, G.um, 1)[0]; G.used.push(i); G.um.push(j); G.w = K[i]; G.m = j; /* まぜる: 考えるお題と へんな組みあわせを かわるがわる */ G.k = -1; if (this.TM === 'k' || (this.TM === 'm' && G.rd % 2)) { G.k = TW.pickN(KT.length, G.uk, 1)[0]; G.uk.push(G.k); } this.go('q', this.slots[0]); }
  thm() { const G = this.G; return G.k >= 0 ? '<b>' + KT[G.k].t + '</b>' : TW.MODS[G.m].t + ' <b>' + G.w + '</b>'; }
  addOf(i) { return TW.MODS[i].x; }
  plan(s) { const r = U.hash(this.G.dg * 7 + s, this.cfg.seed % 9973); const G = this.G, C = G.k >= 0 ? KT[G.k].c : null, c = C ? C[(this.slots.indexOf(s) + G.rd) % C.length] : [G.w, G.m]; return [c[0], Math.floor(r * 9999) + s, U.q(U.lerp(.3, [2.2, 1.7, 1.2][this.lv], r)), c[1], U.q(U.lerp(.6, .8, U.hash(s, this.G.dg))), Math.floor(r * 97) % 6, [0, 0, 1, 2, 3, 4, 0][Math.floor(r * 331) % 7]]; }
  sending() { return ['wr', 'wait', 'open', 'vt'].includes(this.W.ph); }
  camAim() { const W = this.W; return this.t < 0 || !['open', 'vt', 'res'].includes(W.ph) ? null : this.cam4(); }
  tagAt(s) { return ['open', 'vt', 'res'].includes(this.W.ph) ? this.tag4(s) : [this.seat(s).ux * 1.95 + (Math.abs(this.seat(s).ux) < .3 ? .9 : 0), .6, this.seat(s).uz * 1.95]; }
  tagOff() { return ['q', 'fin'].includes(this.W.ph) || this.vq; }
  badge(s) { return this.W.ph === 'wr' ? (this.dn(s) ? '<em>できた！</em>' : 'かいています…') : this.G.pt[s] + '点'; }
  focus(s) { const W = this.W; if (W.ph === 'wr') { const q = this.seat(s); return this.dn(s) ? null : [q.ux * 1.3, .7, q.uz * 1.3]; } if (W.ph === 'vt' || W.ph === 'open') { const O = this.others(s); return this.eyeOf(O[Math.floor(this.el / 1.3 + s) % O.length]); } return null; }
  pose(s) { const W = this.W, d = W.d; if (W.ph === 'wr' || W.ph === 'wait') return this.dn(s) ? { armL: [.5, 1.1], armR: [.5, 1.1], eye: 'h' } : { armL: [.5, 1.05], armR: [.35 + Math.sin(this.t * 9 + s) * .12, 1.2 + Math.cos(this.t * 7 + s) * .1] }; if (W.ph === 'res') { const w = d.win.includes(s) && this.el > this.rT(d); return this.pose4(s, w ? { eye: 'h' } : {}, w ? Math.abs(Math.sin(this.el * 7)) * .16 : 0); } if (W.ph === 'open' || W.ph === 'vt') return this.pose4(s); return null; }
  rT(d) { return .6 + d.v.length * .45; }
  cards() {
    const W = this.W, d = W.d, el = this.el, G = this.G; this.sync(); if (this.t < 0 || !W.ph || W.ph === 'fin' || W.ph === 'q') return;
    for (const s of this.slots) { if (W.ph === 'wr' || W.ph === 'wait') { if (s !== this.my) this.board3(s, { w: .7, r: 1.5, y: .84, back: 1, tilt: .5 }); continue; } if (!['open', 'vt', 'res'].includes(W.ph)) continue; const i = this.dink(s); i.set(this.str(G.dg, s)); const b = Object.assign(this.b4(s), { ink: i }); if (W.ph === 'open') { const k = sm(.05, .42, el); b.turn = (1 - k) * Math.PI; if (s === this.my) b.k = k; b.y += Math.sin(k * Math.PI) * .25; } if (W.ph === 'res' && el > this.rT(d) && d.win.includes(s)) b.fr = '#ffc21a'; this.board3(s, b); if (W.ph === 'res') { const n = d.v.filter((q, i2) => q[1] === s && el > .8 + i2 * .45).length, p = this.b4(s); if (n) this.pin('v' + s, '<b>' + n + '</b>票', [p.x + p.w * .36, p.y + p.w * .3, p.z + .06], el > this.rT(d) && d.win.includes(s) ? 'no1' : ''); } }
    if (W.ph === 'vt') this.vMark(d); if (W.ph === 'res') this.arrows(d.v, el);
  }
  paint() {
    const G = this.G, W = this.W, d = W.d, el = this.el, me = this.me, o = { r: G.rd ? '<b>' + G.rd + '</b>／' + this.N + '回戦' : '', me: this.me1() }, on = ['open', 'vt', 'res'].includes(W.ph); this.shw = on ? G.dg + ':' + me : null;
    if (W.ph === 'q') { if (el > .2) o.big = '<div class="iq"><small>おなじ お題で 対決！</small><b>' + this.thm().replace(/<\/?b>/g, '') + '</b></div>'; } else if (W.ph === 'wr') { if (!this.dn(me)) o.pen = this.penO(this.thm() + '' + this.lfT(d)); else o.m = this.wt1(d); if (this.demo) this.dmDraw(this.cpD(this.plan(me)), (el - .5) / 9); } else if (W.ph === 'wait') o.big = this.endT('みんな できた！'); else if (W.ph === 'open') { o.top = this.thm(); o.m = 'みんなの絵は こちら！'; } else if (W.ph === 'vt') { o.top = this.thm(); this.vTxt(o, d, '自分いがいで いちばん いい絵は <b>どれ？</b>'); if (this.vq) { o.tg = s => s !== me; o.ton = s => this.send('vt', s); o.tl = 'vote'; } } else if (W.ph === 'res' && el > this.rT(d)) { o.big = '<div class="ttl yl">' + (d.win.length === 1 ? this.e1(d.win[0]) + ' の 勝ち！' : d.win.length ? '引き分け！' : 'だれも 投票しなかった…') + '</div>'; }
    this.ui2(o); this.tap4(o.tg, o.ton);
  }
  tgP(s) { const b = this.b4(s); return [b.x, b.y + b.w * .36 + .5, b.z]; }
  cpuV(s) { const O = this.others(s); let b = O[0], bv = -1; for (const k of O) { const v = qual(this.str(this.G.dg, k)) * .75 + Math.random() * .6; if (v > bv) { bv = v; b = k; } } return b; }
}
Kake.PH = {
  q: { on: () => A.play('taiko'), t: 2.6, out(g, d, s) { g.go('wr', s, { nd: g.slots.slice(), dn: [], at: g.ats(9.5, Math.min(26, g.T * .6)), T: g.T }); } },
  wr: all({ take(g, s) { if (!g.hum(s)) g.G.cp[g.G.dg + ':' + s] = g.plan(s); }, next: g => g.go('wait', g.slots[0]) }),
  wait: { on: () => A.play('end'), t: 1.4, out: g => g.go('open', g.slots[0]) }, open: { on: () => A.play('fan'), t: 2.8, out: g => g.go('vt', g.slots[0], { v: [], ok: g.slots.slice(), T: 40 }) },
  vt: vote({ cpu: (g, s) => g.cpuV(s), next(g, d) { const c = g.cnt(d.v), win = g.tops(c); g.go('res', win.length ? win[0] : g.slots[0], { v: d.v, win, c }); } }),
  res: { on(g, d) { A.play('big'); d.v.forEach((q, i) => g.cue(.55 + i * .45, () => A.play('pop'))); g.cue(g.rT(d), () => { A.play('fan'); d.win.forEach(s => { const p = s === g.my ? [0, 1.4, 1.4] : g.headPos(s); FX.confetti(p[0], 2, p[2], 34, 1, 5); }); }); }, t: (g, d) => g.rT(d) + 3.2, out(g, d) { g.gain(g.slots.map(s => [s, d.c[s] * 2 + (d.win.includes(s) && d.win.length < g.n ? 1 : 0)])); g.go('gap', g.slots[0]); } },
  gap: { t: 1.2, out: g => g.next1() }, fin: { on: () => A.play('end'), t: 1, out: g => g.finish(g.G.pt.slice(), '') }
};
TW.defCard({ id: 'kake', tab: 'talk', n: 'お絵かき対決', sub: 'おなじ お題で だれが いちばん？', cols: ['#e0559a', '#fff0c2'], cls: Kake, bgm: 'cardA', big: 1, all4: 1, score: v => v + '点', ctl: (t, touch) => [[touch ? '指' : 'マウス', '絵を かく'], ['▼名前', 'いい絵に 投票']],
  opts: o => '<span>お題</span>' + seg(o, 'k', 'm', [['m', 'まぜる'], ['k', '考えるお題'], ['h', 'へんな 組みあわせ']]) + '<span>回数</span>' + seg(o, 'n', '3', [['2', '2回'], ['3', '3回'], ['5', '5回']]) + '<span>かく時間</span>' + seg(o, 't', '90', [['60', '60秒'], ['90', '90秒'], ['150', '2分半'], ['900', 'なし']]), pack: o => ({ k: okv(o, 'k', 'm', ['m', 'k', 'h']), n: okv(o, 'n', '3', ['2', '3', '5']), t: okv(o, 't', '90', ['60', '90', '150', '900']) }), note: o => '約' + Math.round(+(o.n || 3) * 2) + '分' });
})();
