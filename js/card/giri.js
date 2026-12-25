/* giri.js — 大喜利ボード。お題に おもしろい答えを 書いて、1人ずつ めくる。ウケるほど 座布団が 積みあがる
 *  G={rd, q:お題の番号, tx:{席:打った文字}, od:めくる順, i, used, pt(=座布団の数), dg, cp}   絵で書いた人の答えは 線で残る */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, TK, Table, Pen } = TW, A = TW.Audio, H = TW.HUD, { all, seg, okv } = TW.tk, sm = U.smooth, { TY, SIT } = Table, at = R.at, esc = U.esc;
/* お題:CPUの答え(/で区切る) */
const Q = `こんな コンビニは いやだ。どんな店？:店員が ずっと 後ろ歩き/レジが くじ引き/おにぎりの具が おにぎり/いらっしゃいませが 小声/入口が すべり台
桃太郎が 鬼ヶ島に 行かなかった。なぜ？:船よいが ひどい/きびだんごを 自分で 食べた/鬼と 友だちに なった/犬が 寝坊した/終電を のがした
宇宙人が 地球に来て さいしょに 言った一言は？:トイレ どこですか/あっ、まちがえました/ここ、駐車できます？/思ったより せまい/おみやげ屋は どこ？
こんな 校長先生は いやだ。どんな先生？:話が 3日 終わらない/かくれんぼが 本気/朝礼で ずっと 歌う/校長室が テント/質問すると 走って にげる
冷蔵庫を開けたら 入っていて おどろいた物は？:寒そうな ペンギン/去年の サンタ/自分の メガネ/もう1つ 冷蔵庫/「食べたよ」の手紙
犬が しゃべった！ さいしょの一言は？:お手は もう あきた/おやつ、少なくない？/名前、ほかに なかった？/散歩は 2時間で/きのうの、見てたよ
100年後の スマホは どうなっている？:食べられる/「もう寝ろ」と 怒る/ぎゃくに 黒電話/ゆで卵が できる/本人より先に 返事する
サンタさんが いちばん 困っていることは？:26日から ひま/えんとつが ない/トナカイの 食費/赤い服しか ない/ひげが あつい
こんな ラーメン屋は いやだ。どんな店？:スープが ぬるい お茶/麺が 1本だけ/店長が うどん派/はしが 1本/おかわりと言うと 泣く
ゾウが ダイエットを はじめた 理由は？:体重計が こわれた/シーソーで 負けたい/ネズミに 笑われた/鼻だけ 太った/細い ズボンを はきたい
「え、それ 今 言う？」という 一言は？:逆の電車だよ、これ/くつ、左右逆だよ/マイク 入ってるよ/カレーに 砂糖 入れた/ぼく、およげないんだ
忍者を クビに なった 理由は？:くつが キュッと 鳴る/自己紹介が ていねい/手裏剣を 集めるだけ/くしゃみが 大きい/ドロンと 言いたいだけ
こんな 遊園地は いやだ。どんな所？:観覧車が 手動/ぜんぶ 徒歩/おばけが 残業中/木馬が 本物で 自由/出口が ない
神様が うっかり 作ってしまった 動物は？:足が 3本半の 犬/前後が わからない ブタ/鳴き声が「はい」/寝るときだけ 速い カメ/首だけ 長い ネズミ
未来の自分が 会いに来た。なんて 言った？:それ、買わなくて いい/歯、みがいて/髪、大事にして/そのカレー、落とすよ/意外と そのまま
お母さんは スーパーヒーロー。必殺技は？:早くしなさいビーム/3秒で かたづけ/値引きシール キャッチ/無言の 圧/リモコンを 見つける目
こんな 目覚まし時計は いやだ。どんな時計？:「あと5分」と 言う/鳴る前に あやまる/止めると 泣く/近所の人が 起きる/生たまごが 落ちてくる
恐竜が いなくなった 本当の理由は？:寝坊/全員 方向オンチ/まだ かくれんぼ中/歯みがきを さぼった/はずかしく なった
100円で買った 魔法の杖。なにが できる？:くつひもが ほどける/少しだけ あたたかい/カラスが こっちを見る/レシートが 長くなる/あくびが うつる
無人島に 持っていって 後悔した物は？:電子レンジ/宿題/スケート靴/雪だるま/会員カード
世界一 いらない 発明は？:こぐと止まる 自転車/水に とける かさ/暗い 懐中電灯/自動 しわつけ機/音が出る 消しゴム
ロボットが はじめて 書いた 日記。なんて書いた？:充電が おいしかった/雨。さびた/掃除機と 目が合った/エラー。楽しかった/人間が また 転んだ
ぜんぜん こわくない おばけ屋敷。なぜ？:おばけが 敬語/ぜんぶ 明るい/「出ます」と 言って出る/名刺を くれる/出口で お茶が 出る
雪だるまの 夢は？:夏休みを とる/こたつに 入る/海水浴/3段に なる/鼻を キュウリに したい
動物園の ライオンが 飼育員さんに 一言。:今日も 肉か/たてがみ、切りすぎ/ガオー待ちが つらい/となりの シマウマ、元気？/休みを ください
宿題を忘れた。先生が 思わず 許した 言いわけは？:宿題が 家出しました/犬が 解いて まちがえた/未来に 置いてきました/いま 心で 解いてます/先生が すてきすぎて
ぜったいに 売れない おにぎりの具は？:氷/おにぎり/「あたり」の紙/店長の 思い出/ぬるい プリン
こんな 天気予報は いやだ。どんなの？:「たぶん 空です」/あしたは ひみつ/私の 心は くもり/傘の 宣伝ばかり/窓を 見てください
カブトムシが 言われたくない 一言は？:コガネムシ？/角、曲がってるよ/ゼリー 食べすぎ/クワガタの方が いい/夏だけの 人
こんな 動物園は いやだ。どんな所？:全員 着ぐるみ/人が 見られている/パンダが 週休6日/名前が ぜんぶ ポチ/おりが 開いている
透明人間の 悩みは？:点呼で とばされる/自分でも 見失う/写真が いつも 空席/美容室で 困られる/席に すわられる
いちばん 弱そうな 必殺技の 名前は？:そよかぜ パンチ/ぬるま湯 アタック/ごめんね キック/ふとん バリア/あとで 本気出す
魔王が お城で こっそり やっていることは？:パンを 焼く/「フハハ」の 練習/花に 水やり/勇者の ファンクラブ/ひざに ねこを のせる
ぜったいに 売れない カレーの 名前は？:きのうの カレー/ぬるくち/カレー？/社長の 気まぐれ/具は 心の中に
こんな タクシーは いやだ。どんなの？:運転手が 後ろの席/2人で こぐ/道を 聞いてくる/メーターが 体重/目的地が おまかせ
月に うさぎが いる 本当の理由は？:帰りの船に 乗りおくれた/家賃が 安い/もちの 研究所/写真うつりが いい/だれも 迎えに来ない
3秒で できる すごい 特技は？:3秒 じっとする/やる気を なくす/「3秒」と 言う/目を つぶる/くつを 逆に はく
こんな 歯医者さんは いやだ。どんな人？:「あっ」と 言う/ペンチを さがしている/歯が 全部 金色/あめを くれる/こわがって 目を つぶる
うちの ねこが かくしている ひみつは？:夜は 店長/ほんとうは 話せる/ネズミと 親友/ひげは つけひげ/時給を もらっている
世界で いちばん 短い こわい話。:くつが 3つ ある/冷凍庫が 開いてた/体重計が「え？」/母「ちょっと 来なさい」/宿題、あしたまで`.split('\n').map(l => { const i = l.indexOf(':'); return [l.slice(0, i), l.slice(i + 1).split('/')]; });
const RE = [['う〜ん', 0, '🤔'], ['いいね！', 1, '👏'], ['ばくしょう！', 3, '😂']], ZC = ['#8a4fd0', '#e5352d', '#ffc21a', '#2fa85a', '#2f7cf6'];
class Giri extends TK {
  setup3() { const o = this.cfg.opt; this.N = +(o.n || 3); this.T = +(o.t || 90); this.wm = 0; if (!this.G.pt) this.W.G = { rd: 0, q: 0, tx: {}, od: [], i: -1, used: [], pt: [0, 0, 0, 0], dg: 0, cp: {} }; }
  begin() { this.next1(); }
  next1() { const G = this.G; if (G.rd >= this.N) { this.go('fin', this.slots[0]); return; } G.rd++; G.dg++; G.q = TW.pickN(Q.length, G.used, 1)[0]; G.used.push(G.q); G.tx = {}; G.i = -1; G.od = TW.shuf(this.slots.slice()); this.go('q', this.slots[0]); }
  plan(s) { const L2 = Q[this.G.q][1]; return L2[(Math.floor(U.hash(this.G.rd, this.cfg.seed % 9973) * 5) + this.slots.indexOf(s)) % L2.length]; }
  nx1() { const G = this.G; G.i++; if (G.i >= G.od.length) { this.next1(); return; } this.go('one', G.od[G.i], { v: {}, T: 12 }); }
  sending() { return ['wr', 'wait'].includes(this.W.ph); }
  /* 座布団の 高さ */
  hz(s) { const n = Math.min(60, this.pz[s]); return n * Math.min(.055, .75 / Math.max(1, n)); }
  get pz() { return this.pz0 || (this.pz0 = [0, 0, 0, 0]); }
  local(h) { for (const s of this.slots) { const d = this.G.pt[s] - this.pz[s]; if (Math.abs(d) > .01) this.pz[s] += Math.sign(d) * Math.min(Math.abs(d), h * 7); } }
  headPos(s) { const p = super.headPos(s); if (s !== this.my) p[1] += this.hz(s); return p; }
  camAim() { const W = this.W; if (this.t < 0) return null; if ((W.ph === 'one' || W.ph === 'got') && W.s !== this.my) { const c = this.camS(W.s), z = this.hz(W.s); c.eye[1] += z * .9; c.at[1] += z - .04; return c; } return null; }
  tagOff(s) { const W = this.W; return ['one', 'got'].includes(W.ph) && (s === W.s || Math.abs(this.seat(s).ux) < .3); }
  tagAt(s) { const q = this.seat(s); return [q.ux * 1.95 + (Math.abs(q.ux) < .3 ? .9 : 0), .56, q.uz * 1.95]; }
  badge(s) { return this.W.ph === 'wr' ? (this.dn(s) ? '<em>できた！</em>' : 'かんがえ中…') : '座布団 ' + this.G.pt[s] + '枚'; }
  focus(s) { const W = this.W; if (W.ph === 'wr') { const q = this.seat(s); return this.dn(s) ? null : [q.ux * 1.3, .7, q.uz * 1.3]; } if (W.ph === 'one') return s === W.s ? null : [this.seat(W.s).ux * 1.5, 1.05, this.seat(W.s).uz * 1.5]; return null; }
  pose(s) { const W = this.W, d = W.d, z = this.hz(s), el = this.el; let o = {}; if (W.ph === 'wr' || W.ph === 'wait') o = this.dn(s) ? { armL: [.5, 1.1], armR: [.5, 1.1], eye: 'h' } : { armL: [.5, 1.05], armR: [.35 + Math.sin(this.t * 9 + s) * .12, 1.2 + Math.cos(this.t * 7 + s) * .1] }; else if (['one', 'got'].includes(W.ph) && s === W.s) return this.poseS(s, W.ph === 'got' ? { eye: d.p > 4 ? 'h' : d.p < 2 ? 'c' : undefined } : {}, z + (W.ph === 'got' && d.p > 2 ? Math.abs(Math.sin(el * 8)) * .1 : 0)); else if (W.ph === 'one' && d.v[s] === 2) o = { eye: 'h', cheer: 1 }; o.y = SIT + z; return o; }
  cards() {
    const W = this.W, G = this.G, el = this.el; this.sync(); if (this.t < 0) return; for (const s of this.slots) if (s !== this.my) { const q = this.seat(s), n = Math.min(60, Math.round(this.pz[s])), h = Math.min(.055, .75 / Math.max(1, n)); for (let i = 0; i < n; i++) { R.save(); R.move(q.x * 1.02, SIT + .1 + i * h, q.z * 1.02); R.ry(q.th + (U.hash(i, s) - .5) * .4); at('rbox', 0, 0, 0, .74, h * .92, .74, ZC[(i + s) % 5], { r: .4 }); R.restore(); } }
    if (W.ph === 'wr' || W.ph === 'wait') { for (const s of this.slots) if (s !== this.my) this.board3(s, { w: .7, r: 1.5, y: .84 + this.hz(s), back: 1, tilt: .5 }); return; }
    if (W.ph === 'one' || W.ph === 'got') { const i = this.dink(0), t = G.tx[W.s], k = W.ph === 'got' ? 1 : sm(.95, 1.25, el), z = W.s === this.my ? 0 : this.hz(W.s); if (t !== undefined) this.fit3(i, t); else { if (i.txt) i.reset(); i.set(this.str(G.dg, W.s)); } this.boardS(W.s, { ink: i, turn: (1 - k) * Math.PI, y: z + (W.ph === 'got' && W.d.p > 2 && W.s !== this.my ? Math.abs(Math.sin(el * 8)) * .1 : 0) }); }
  }
  /* 文字の答えを 2〜3行に分けて 大きく書く */
  fit3(i, t) { const w = t.split(' '), L2 = []; for (const q of w) { const l = L2[L2.length - 1]; if (l !== undefined && (l + q).length <= 8) L2[L2.length - 1] = l + q; else L2.push(q); } i.lines(L2.slice(0, 4), Pen.COL[0]); }
  paint() {
    const G = this.G, W = this.W, d = W.d, el = this.el, me = this.me, o = { r: G.rd ? '<b>' + G.rd + '</b>／' + this.N + '問' : '', me: '座布団<b>' + (this.G.pt[me] || 0) + '枚</b>' }, qt = Q[G.q][0]; this.shw = W.ph === 'one' && W.s === me && G.tx[me] === undefined ? G.dg + ':' + me : null;
    if (W.ph === 'q') { if (el > .2) o.big = '<div class="iq gq"><small>お題</small><b>' + qt + '</b></div>'; } else if (W.ph === 'wr') { const lf = Math.max(0, Math.ceil(d.T - el)); if (this.dn(me)) o.m = this.wt1(d); else if (this.wm && !this.demo) { o.top = '<b class="sm">' + qt + '</b>'; o.tm = d.T - el; o.kana = { id: 'w' + W.pn, max: 20, kj: 1, ok: 'できた！', ph: 'おもしろい答え', go: t => this.send('ok', t) }; o.B = []; o.ask = { id: 'wm' + W.pn, c: 'bk', opts: [{ v: 0, h: TW.Layout.kb() ? '✏️ マウスで 書く' : '✏️ 指で 書く' }], on: () => { this.wm = 0; } }; } else { o.pen = this.penO('<span class="gqt">' + qt + '</span>　' + lf, { ex: 'あ 文字で打つ', exGo: () => { A.play('tick'); this.wm = 1; } }); if (this.demo) { this.fit3(this.ink(me), [...this.plan(me)].slice(0, Math.max(0, Math.floor((el - .8) * 3.4))).join('')); } } }
    else if (W.ph === 'wait') o.big = '<div class="ttl rd">そこまで！</div>';
    else if (W.ph === 'one') { o.top = '<b class="sm">' + qt + '</b>'; const op = el > 1.3; if (op && W.s !== me && d.v[me] === undefined) { o.B = RE.map((q, i) => ({ k: i, h: q[2] + '<br>' + q[0], c: ['gry', 'tea', 'red'][i] })); o.on = k => this.send('re', +k); } else if (!op) o.m = this.e1(W.s) + ' の 答えは…'; else o.m = W.s === me ? 'みんなの 反応は…' : 'みんなの 反応を まっています'; }
    else if (W.ph === 'got') { o.top = '<b class="sm">' + qt + '</b>'; o.big = '<div class="gz1"><b>' + (d.p ? '座布団 ' + d.p + '枚！' : 'しーん…') + '</b></div>'; }
    else if (W.ph === 'fin') o.m = 'さて、いちばん 高いのは だれ？'; this.ui2(o); this.uA.classList.toggle('gr', W.ph === 'one');
  }
  hon_re([s, k]) { A.play(k === 2 ? 'cheer' : k ? 'pop' : 'tick'); this.bub(s, RE[k][2] + RE[k][0], 1600); }
}
Giri.PH = {
  q: { on(g) { A.play('taiko'); /* パソコンは キーボードで打つ画面から はじまる(マウスで書くほうにも 変えられる) */ g.wm = TW.Layout.kb() && !g.demo ? 1 : 0; }, t: 3.1, out(g, d, s) { g.go('wr', s, { nd: g.slots.slice(), dn: [], at: g.ats(9, Math.min(30, g.T * .5)), T: g.T }); } },
  wr: all({ cpu: (g, d, s) => g.plan(s), over: (g, d, s) => g.hum(s) ? 0 : g.plan(s), take(g, s, v) { if (typeof v === 'string' && v.trim()) g.G.tx[s] = v.replace(/[<>&]/g, '').slice(0, 24); }, next: g => g.go('wait', g.slots[0]) }), wait: { on: () => A.play('end'), t: 1.4, out: g => g.nx1() },
  one: { strict: 1, lim: (g, d) => d.T, who: (g, d) => g.others(g.W.s).filter(s => d.v[s] === undefined), on(g) { A.play('taiko'); g.cue(.95, () => { A.play('dodon'); A.play('whoosh'); }); }, think: (g, d, s) => 2.5 + g.rnd01(s + 2) * 2.6, over: () => ['re', 1], cpu(g, d, s) { const r = g.rnd01(s * 5 + 8); return ['re', r < .26 ? 0 : r < .66 ? 1 : 2]; }, act(g, s, k, v, d) { if (k !== 're' || ![0, 1, 2].includes(v) || d.v[s] !== undefined || s === g.W.s) return; d.v[s] = v; g.hemit('re', s, v); if (g.others(g.W.s).every(q => d.v[q] !== undefined)) { const p = Object.values(d.v).reduce((a, q) => a + RE[q][1], 0); g.go('got', g.W.s, { p }); } }, demoEl: (g, a) => g.uA.querySelectorAll('button')[a[1]] },
  got: { in(g, d, s) { g.gain([[s, d.p]]); }, on(g, d) { A.play(d.p > 5 ? 'fan' : d.p ? 'coin' : 'drop'); if (d.p > 5) { const h = g.W.s === g.my ? [0, 1.4, 1.4] : g.headPos(g.W.s); FX.confetti(h[0], h[1] + .8, h[2], 30, 1, 5); } }, t: 2.7, out: g => g.nx1() }, fin: { on: () => A.play('end'), t: 2, out: g => g.finish(g.G.pt.slice(), '') }
};
TW.defCard({ id: 'giri', tab: 'talk', n: '大喜利ボード', sub: 'ウケたら 座布団が つみあがる', cols: ['#a8322a', '#ffd95a'], cls: Giri, bgm: 'cardB', big: 1, score: v => v + '枚', ctl: (t, touch) => [[touch ? '指' : 'マウス', '答えを 書く（文字でも 打てる）'], ['ばくしょう！', '人の答えに 反応する']],
  opts: o => '<span>お題の数</span>' + seg(o, 'n', '3', [['2', '2問'], ['3', '3問'], ['5', '5問']]) + '<span>考える時間</span>' + seg(o, 't', '90', [['60', '60秒'], ['90', '90秒'], ['150', '2分半']]), pack: o => ({ n: okv(o, 'n', '3', ['2', '3', '5']), t: okv(o, 't', '90', ['60', '90', '150']) }), note: o => '4人で 約' + Math.round(+(o.n || 3) * 2) + '分' });
})();
