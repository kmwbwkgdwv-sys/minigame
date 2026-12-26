/* shiri.js — しりとり爆弾。火のついた爆弾を まわしながら しりとり。爆発したときに 持っていた人が 負け
 *  G={rd, lw:前のことば, hs:[[席,ことば]…], fz:爆発までの長さ, us:もう使った時間, st, pt}   W.d(tn)={lf:のこり}   のこり時間は だれにも見せない(火花と音だけ 早くなる) */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, TK, Table, Pen } = TW, A = TW.Audio, H = TW.HUD, { seg, okv } = TW.tk, sm = U.smooth, { TY, EZ } = Table, at = R.at, N0 = { r: 0 };
const DIC = `あり あめ あさがお あひる あしか あざらし あいす あたま あみ いぬ いか いちご いす いるか いえ いのしし いと いし いわし いくら うし うさぎ うみ うま うなぎ うちわ うめ うきわ うぐいす えび えき えのぐ えだまめ えいが えくぼ えりまき えがお おに おにぎり おでこ おはし おかし おもちゃ おばけ おりがみ おうむ おちば
かさ かに かめ かえる からす かぎ かがみ かぼちゃ かみなり かたつむり かき がっこう がむ がらす がちょう きつね きのこ きいろ きもの きりぎりす きって きゅうり きゃべつ きく ぎたー ぎょうざ くま くつ くも くじら くり くるま くらげ くすり くちばし くじゃく くわがた ぐみ けむし けしごむ けーき けいと けむり けんだま けやき げた げーむ こま こおり こあら こたつ こうもり こいぬ こねこ ことり こめ こけし ごりら ごま ごみばこ ごぼう
さる さくら さかな さめ さいころ さんま さつまいも さざえ さとう さら ざりがに ざくろ しか しまうま しろくま しお しゃち しんぶんし しょうゆ しっぽ しいたけ したじき じしゃく じてんしゃ じゃがいも じゅーす じどうしゃ すいか すずめ すし すべりだい すな すーぷ すいとう すみれ すりっぱ ずこう せみ せんべい せなか せんぷうき せんたくき せーたー せかい ぜりー ぜんまい そら そり そば そふぁ そうじき そーせーじ ぞう ぞうり
たこ たいこ たぬき たいやき たけ たまご たいよう たんぽぽ たまねぎ たから だちょう だるま だんご だいず ちず ちくわ ちりとり ちきゅう ちーず ちから ちゅーりっぷ つき つくえ つみき つばめ つくし つの つり つらら つえ つち てぶくろ てがみ てんぷら てんとうむし てつ てにす てつぼう てれび てじな でんわ でんしゃ でんち でぐち とけい とら とり とまと とうふ とびら とかげ とうもろこし とんぼ とうだい どんぐり どあ どーなつ どじょう どうぶつ どうくつ
なす なし なべ なつ なっとう なまず なわとび なみ なのはな なぞなぞ にじ にわとり にく にもつ にんじゃ にんぎょう にぼし にっき にわ ぬいぐるみ ぬま ぬりえ ぬの ぬか ぬけがら ぬりかべ ねこ ねずみ ねぎ ねくたい ねっくれす ねじ ねつ ねんど ねぐせ ねがお のり のーと のこぎり のはら のりもの のど のみもの
はな はさみ はち はと はし はなび はっぱ はね はこ はーもにか はくちょう ばなな ばす ばった ばけつ ばら ばいく ぱんだ ぱいなっぷる ぱとかー ぱせり ぱじゃま ひつじ ひまわり ひこうき ひよこ ひと ひも ひげ ひじ ひので ひやけ ひかり びーだま びわ びすけっと ぴあの ぴえろ ぴざ ぴくにっく ふね ふくろう ふえ ふでばこ ふゆ ふくろ ふた ふくわらい ふじ ぶた ぶどう ぶらんこ ぷーる ぷれぜんと へび へちま へや へい へそ へりこぷたー へいたい へら べると べっど べんち べんとう ぺんき ぺっと ほし ほたる ほうき ほね ほっぺ ほたて ほくろ ほっとけーき ほうれんそう ぼうし ぼーる ぼーと ぽすと ぽけっと ぽっと
まくら まめ まつり まど まり まいく まつぼっくり まふらー まぐろ まゆげ みかづき みず みみ みみず みそしる みち みなと みみずく みつばち みらい むし むぎちゃ むかで むら むね むささび むしめがね むしば めがね めだか めだま めいろ めんこ めじるし もも もち もみじ もぐら もり ももんが もんしろちょう もやし もうふ
やぎ やま やさい やきにく やどかり やきゅう やね やしのき やきとり やきいも ゆき ゆびわ ゆうびんきょく ゆかた ゆず ゆうひ ゆげ ゆめ ゆきだるま よる よっと よつば よろい よこづな よなか よだれ よーよー
らくだ らっぱ らっこ らじお らっきょう らんぷ らーめんや らくがき りす りんご りか りゅう りょうり りゅっく りーす りこーだー るびー るーれっと るーぺ るりいろ るーる れいぞうこ れたす れーる れんげ れきし ろけっと ろば ろうか ろぼっと ろうそく ろくろ ろーぷ わに わし わたあめ わさび わなげ わかめ わらび わらいばなし わた`.split(/\s+/).filter(w => w && !w.endsWith('ん'));
const BS = {}; Pen.CYC.forEach(g => g.forEach(c => { BS[c] = g[0]; })); const bs = c => BS[c] || c, VW = {}; ['あかさたなはまやらわ', 'いきしちにひみり', 'うくすつぬふむゆる', 'えけせてねへめれ', 'おこそとのほもよろを'].forEach((s, i) => [...s].forEach(c => { VW[c] = 'あいうえお'[i]; }));
/* つぎの はじめの字(もとの字の形)。のばす音で終わるときは、前の字でも 母音でも いい */
const tails = w => { const a = [...w]; let i = a.length - 1; const l = a[i] === 'ー'; while (i > 0 && a[i] === 'ー') i--; const c = bs(a[i]); return l && VW[c] && VW[c] !== c ? [c, VW[c]] : [c]; };
const BY = {}; DIC.forEach(w => { const k = bs(w[0]); (BY[k] = BY[k] || []).push(w); });
class Shiri extends TK {
  setup3() { const o = this.cfg.opt; this.N = +(o.n || 5); this.up4 = .6; this.uSh = document.createElement('div'); this.uSh.className = 'sh'; this.ui.appendChild(this.uSh); if (!this.G.pt) this.W.G = { rd: 0, lw: '', hs: [], fz: 40, us: 0, pt: [0, 0, 0, 0], bm: [0, 0, 0, 0], dg: 0, st: this.slots[Math.floor(Math.random() * this.n)] }; }
  begin() { this.next1(); }
  next1() { const G = this.G; if (G.rd >= this.N) { this.go('fin', this.slots[0]); return; } G.rd++; G.lw = 'しりとり'; G.hs = []; G.us = 0; const q = { 0: [40, 70], 1: [25, 50], 2: [14, 32] }[this.cfg.opt.f || '1']; G.fz = this.demo ? 24 : U.q(U.lerp(q[0], q[1], Math.random())); if (this.demo) G.st = this.me; this.go('st', G.st); }
  sending() { return false; }
  usd(w) { return w === 'しりとり' || this.G.hs.some(q => q[1] === w); }
  cpN(s) { const G = this.G, L2 = tails(G.lw).flatMap(c => BY[c] || []).filter(w => !this.usd(w)); return L2.length ? L2[Math.floor(this.rnd01(s + 4) * L2.length)] : ''; }
  camAim() { return this.kon && this.t >= 0 ? { eye: [0, 1.5, 2.86], at: [0, .813, 0], k: 5, sh: -.2 } : null; }
  badge(s) { return this.G.pt[s] + '点' + (this.G.bm[s] ? ' <em>ミス' + this.G.bm[s] + '</em>' : ''); }
  focus(s) { const W = this.W; if (['tn', 'ps', 'bm'].includes(W.ph)) { const p = this.bp0(W.s); return s === W.s ? W.ph === 'bm' ? null : p : Math.sin(this.t * .8 + s) > -.4 ? p : this.eyeOf(W.s); } return null; }
  pose(s) { const W = this.W, el = this.el; if (W.ph === 'bm') return s === W.s ? (el > .1 ? { eye: 'x', mouth: 'o', tint: '#2a2230', tk: U.clamp(1.2 - Math.max(0, el - 1.6) * .6, 0, .85), armL: [1.3, .4], armR: [1.3, .4], htilt: Math.sin(el * 9) * .1 } : {}) : { eye: el < .8 ? 'x' : 'w' }; if (W.ph === 'tn' && W.s === s) { const r = this.heat(); return { armL: [.7, 1.2], armR: [.7, 1.2], eye: r > .7 ? 'x' : undefined, htilt: Math.sin(this.t * (6 + r * 22)) * .05 * r }; } return null; }
  /* 爆弾の いる所 */
  bp0(s) { if (s === this.my) return [0, 1.0, 1.62]; const q = this.seat(s); return [q.ux * 1.26, .98, q.uz * 1.26]; }
  /* どのくらい あぶないか 0〜1 */
  heat() { const G = this.G, W = this.W; return U.clamp((G.us + (W.ph === 'tn' ? this.el : 0)) / G.fz, 0, 1); }
  cards(dt) {
    const W = this.W, G = this.G, el = this.el; if (this.t < 0 || !['st', 'tn', 'ps'].includes(W.ph)) return; const r = this.heat(); let p = this.bp0(W.s); if (W.ph === 'ps') { const b = this.bp0(W.d.to), k = sm(0, .5, el); p = [0, 1, 2].map(i => U.lerp(p[i], b[i], k)); p[1] += Math.sin(k * Math.PI) * .5; } if (W.ph === 'st') p[1] += (1 - sm(.6, 1.1, el)) * 1.6;
    const f = 6 + r * r * 30; this.pz1 = (this.pz1 || 0) + dt * f; const pu = 1 + Math.max(0, Math.sin(this.pz1)) * (.03 + r * .12), hot = Math.max(0, Math.sin(this.pz1)) * r * .8; R.save(); R.move(p[0], p[1], p[2]); R.scl(pu * (W.s === this.my && W.ph !== 'ps' ? .92 : 1)); R.rz(Math.sin(this.t * 3) * .12); at('sph', 0, 0, 0, .22, .22, .22, R.mix ? R.mix('#2b2838', '#ff4a2a', hot) : '#2b2838', { g: 1, e: hot * .9 }); at('cyll', 0, .2, 0, .06, .07, .06, '#5a5468'); at('cyll', 0, .26, 0, .016, .12 * (1.1 - r * .7), .016, '#c9a36a', N0); const y = .3 + .12 * (1 - r * .7); R.restore(); const S = [p[0], p[1] + y * pu, p[2]]; for (let i = 0; i < 3; i++) R.sprite(S[0] + (Math.random() - .5) * .05, S[1] + Math.random() * .05, S[2], .1 + Math.random() * (.1 + r * .1), ['#fff3b0', '#ffb52e', '#ff5a2e'][i], 1, 3, this.t * 9 + i, 1); R.light(S[0], S[1] + .2, S[2] + .1, 2.2, '#ffb060', .7 + r * .8);
    if (W.ph === 'tn') { this.tk1 = (this.tk1 || 0) - dt; if (this.tk1 <= 0) { A.play('tick'); this.tk1 = U.lerp(.85, .13, r * r); } }
  }
  paint() {
    const G = this.G, W = this.W, el = this.el, me = this.me, my = W.s === me, o = { r: G.rd ? '<b>' + G.rd + '</b>／' + this.N + '回戦' : '', me: this.me1() }, tl = G.lw ? tails(G.lw) : [], gz = c => { const g = Pen.CYC.find(q => q[0] === c); return g ? g.filter(x => !'ゃゅょっぁぃぅぇぉゎ'.includes(x)).join('・') : c; }, nx = tl.map(gz).join('・'), wd = G.lw ? '<b>' + G.lw.slice(0, -1) + '<u class="tl">' + G.lw.slice(-1) + '</u></b>' : '';
    if (W.ph === 'st') { o.big = '<div class="ttl rd">第' + G.rd + '回戦<small>「しりとり」から はじめるよ</small></div>'; } else if (W.ph === 'tn') { o.top = wd; if (my && this.ip) { o.m = '「<b>' + nx + '</b>」から はじまる ことば！'; o.c = 'my'; o.kana = { id: 't' + W.pn, max: 12, ok: 'つぎへ まわす！', ph: '「' + tl[0] + '」から', go: t => this.send('wd', t, 1) }; if (this.demo) this.dmType(this.cpN(me), el, .5, .24); } else o.m = this.e1(W.s) + ' の番　「<b>' + nx + '</b>」から'; } else if (W.ph === 'ps') o.top = wd; else if (W.ph === 'bm') { if (el > .1) o.big = '<div class="ttl rd">ドッカーン！<small>' + this.e1(W.s) + ' が 爆発　−5点</small></div>'; }
    this.ui2(o); const L2 = ['tn', 'ps', 'bm'].includes(W.ph) && !this.demo ? G.hs.slice(-3).reverse().map(q => '<b style="--c:' + this.col(q[0]) + '">' + q[1] + '</b>').join('') : ''; this.set1(this.uSh, 'sh', L2, 'sh' + (L2 ? ' on' : ''));
  }
  hon_no([s, k]) { if (s !== this.my) return; A.play('ng'); H.vib(30); H.banner(['2文字 以上で', '「' + tails(this.G.lw).join('・') + '」から はじめて！', '「ん」で おわるのは ダメ！', 'もう 出たことば！'][k], 'sub', 1300); }
  hon_wd([s, w]) { A.play('pop'); this.bub(s, w + '！', 1500); }
}
Shiri.PH = {
  st: { on: () => { A.play('taiko'); }, t: 2.3, out: (g, d, s) => g.go('tn', s, { lf: g.G.fz }) },
  tn: {
    strict: 1, lim: 1e6, t: 1e6, on(g) { if (g.mine()) { A.play('turn'); H.vib(25); } }, step(g, d, el) { if (el < d.lf) return false; const G = g.G, s = g.W.s; G.bm[s]++; g.go('bm', s); return true; },
    think: (g, d, s) => (g.demo ? s === g.me ? 2.6 : 1.7 : U.lerp(...[[2.2, 6], [1.6, 4.4], [1, 3]][g.lv], g.rnd01(s))) + Math.max(0, g.G.hs.length - 14) * .12, cpu(g, d, s) { const w = g.cpN(s); return w ? ['wd', w] : null; },
    act(g, s, k, v, d, el) { if (k !== 'wd' || typeof v !== 'string') return; const w = Pen.kata(v).replace(/[^ぁ-ゖー]/g, '').slice(0, 14), G = g.G, no = [...w].length < 2 ? 0 : !tails(G.lw).includes(bs(w[0])) ? 1 : /ん[ー]*$/.test(w) ? 2 : g.usd(w) ? 3 : -1; if (no >= 0) { g.hemit('no', s, no); return; } G.us = U.q(G.us + el); G.lw = w; G.hs.push([s, w]); G.pt[s]++; g.hemit('wd', s, w); g.go('ps', s, { to: g.after(s) }); }, demoEl: g => g.uKn.querySelector('.kg')
  },
  ps: { on: () => A.play('whoosh'), t: .62, out: (g, d) => g.go('tn', d.to, { lf: Math.max(1.2, U.q(g.G.fz - g.G.us)) }) },
  bm: { on(g, d, s) { A.play('boom'); A.play('gong'); R.shake(.4); if (s === g.my) H.vib([90, 40, 180]); const p = g.bp0(s); FX.burst(p[0], p[1] + .1, p[2] - (s === g.my ? .5 : 0), 46, { col: ['#ffe14a', '#ff8a3d', '#e5352d', '#5a5468'], sp: 6, k: 1, s: .3, life: 1, g: 2 }); if (s === g.my) { g.uP.innerHTML = '<i class="k2"></i>'; g.spT = 1.6; } }, t: 3.5, out(g, d, s) { g.gain([[s, -5]]); g.G.st = g.after(s); g.go('gap', s); } },
  gap: { t: 1.2, out: g => g.next1() }, fin: { on: () => A.play('end'), t: 1, out: g => g.finish(g.G.pt.slice(), '') }
};
TW.defCard({ id: 'shiri', tab: 'talk', n: 'しりとり爆弾', sub: '火が つきるまえに つぎの人へ！', cols: ['#2b2838', '#ffb52e'], cls: Shiri, bgm: 'cardB', big: 1, score: v => v + '点', ctl: (t, touch) => [[touch ? 'ひらがなキー' : 'キーボード', 'ことばを つなぐ'], [touch ? 'つぎへ まわす' : 'Enter', '爆弾を わたす']],
  opts: o => '<span>回数</span>' + seg(o, 'n', '5', [['3', '3回'], ['5', '5回'], ['8', '8回']]) + '<span>導火線</span>' + seg(o, 'f', '1', [['0', 'ながい'], ['1', 'ふつう'], ['2', 'みじかい']]), pack: o => ({ n: okv(o, 'n', '5', ['3', '5', '8']), f: okv(o, 'f', '1', ['0', '1', '2']) }), note: o => '約' + Math.round(+(o.n || 5) * .9) + '分' });
})();
