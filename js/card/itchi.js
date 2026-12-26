/* itchi.js — 全員一致。お題を見て 指で文字を書く。全員が書けたら 3秒後に いっせいに見せる。合っているかは リーダーが決める
 *  G={qn:何問目, ok:一致した数, used, dg:ボードの番号, log:[1か0]}   W.d={q:お題の番号, dn:[書けた人], t:{席:CPUの答え}} */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, BT, Table, Pen } = TW, A = TW.Audio, H = TW.HUD, N = TW.Net, PI = Math.PI, { TY, RS, RT, EZ, SIT } = Table, esc = U.esc, sm = U.smooth;
/* お題:答えの候補(出やすい順。CPUが使う) */
const Q = `先生に 言われて うれしい ことばと いえば？:よくできました,がんばったね,すごい
友だちに 言われて うれしい ことばと いえば？:ありがとう,すごい,だいすき
お母さんが よく 言う ことばと いえば？:早くしなさい,宿題やった？,早く寝なさい
お父さんが よく 言う ことばと いえば？:つかれた,おかわり,テレビ見てる
朝 起きて さいしょに することと いえば？:トイレ,スマホを見る,顔を洗う,二度寝
寝る前に ついつい してしまうことと いえば？:スマホ,ゲーム,おやつ
授業中に ねむくなったら どうする？:つねる,寝る,落書き
テスト前に なぜか したくなることと いえば？:そうじ,ゲーム,昼寝
夏休みの 最後の日に していることと いえば？:宿題,泣く,寝る
学校に 遅刻しそう！ まず あきらめることと いえば？:朝ごはん,髪のセット,歯みがき
家に だれも いないときに したいことと いえば？:ゲーム,歌う,お菓子を食べる
雨の日の いいところと いえば？:すずしい,体育が中止,音がいい
電車の 中で していることと いえば？:スマホ,寝る,音楽
エレベーターで 知らない人と 2人きり。どこを見る？:数字,スマホ,ドア
コンビニで ついでに 買ってしまう物と いえば？:からあげ,アイス,ガム
冷蔵庫に いつも 入っている物と いえば？:たまご,牛乳,マヨネーズ
なくすと いちばん 困る物と いえば？:スマホ,さいふ,カギ
なぜか すぐ なくなる物と いえば？:消しゴム,くつ下,リモコン,お金
家で いちばん 落ち着く場所と いえば？:ふとん,トイレ,おふろ,自分の部屋
もらって ちょっと 困る プレゼントと いえば？:大きいぬいぐるみ,手作りのマフラー,生き物
100万円 もらったら まず 買う物と いえば？:ゲーム,旅行,服,貯金
1日だけ 学校や 仕事が 休みに なったら？:寝る,遊びに行く,ゲーム
タイムマシンで 行くなら いつ？:未来,恐竜の時代,江戸時代,小さいころ
とうめい人間に なったら まず することと いえば？:いたずら,ただで映画,おどろかす
空を 飛べたら 行きたい所と いえば？:雲の上,外国,学校
好きな所へ つながる ドア。どこへ 行く？:ハワイ,学校,沖縄
無人島に 1つだけ 持っていくなら？:ナイフ,水,船,スマホ
地球さいごの日に 食べたい物と いえば？:おすし,カレー,ラーメン,お母さんのごはん
動物と 話せるなら どの動物？:いぬ,ねこ,ゾウ
生まれ変わるなら なんの 動物？:ねこ,鳥,いぬ
飼えるなら 飼ってみたい 動物と いえば？:ペンギン,ライオン,パンダ
おばけより こわい物と いえば？:お母さん,先生,人間,地震
思わず 二度見 してしまう物と いえば？:そっくりさん,自分の点数,外国人,値段
テンションが 上がる 給食と いえば？:カレー,あげパン,からあげ
残すと もったいない けど 残しがちな物と いえば？:パンの耳,パセリ,ラーメンの汁
最後まで とっておく 食べ物と いえば？:いちご,えび,たまご
お弁当に 入っていると うれしい おかずと いえば？:からあげ,たまごやき,ハンバーグ
おにぎりの 具で いちばん 強そうなのは？:うめ,さけ,明太子
カレーに 入れる かくし味と いえば？:チョコ,りんご,はちみつ
ごはんの おともと いえば？:納豆,のり,ふりかけ,明太子
夜中に 食べたくなる物と いえば？:ラーメン,アイス,ポテチ
風邪を ひいたときに 食べる物と いえば？:おかゆ,ゼリー,うどん
たこやきに 入れたら おいしそうな物と いえば？:チーズ,ウインナー,もち
焼肉で さいしょに 焼くのは？:タン,カルビ,野菜
回転ずしで さいしょに 取るのは？:まぐろ,サーモン,たまご
お祭りで 必ず 買う物と いえば？:たこやき,かきごおり,りんごあめ
目玉焼きに かける物と いえば？:しょうゆ,塩,ソース
なべの シメと いえば？:ぞうすい,うどん,ラーメン
ポテトチップスの 味と いえば？:うすしお,コンソメ,のりしお
アイスの 味で 迷ったら？:バニラ,チョコ,ミント
ケーキ屋さんで 選ぶのは？:ショートケーキ,チーズケーキ,モンブラン
やせたいのに 食べてしまう物と いえば？:ラーメン,アイス,ポテチ
給食の 前に 起こる 事件と いえば？:こぼす,おかわりジャンケン,おなかが鳴る
デートで 行きたい 場所と いえば？:遊園地,映画館,水族館
好きな人の 前で やってしまう 失敗と いえば？:かむ,転ぶ,へんな声
ドキッと する しぐさと いえば？:笑顔,頭をポンポン,目が合う
もてそうな 部活と いえば？:サッカー部,バスケ部,テニス部
もてそうな 特技と いえば？:ピアノ,料理,足がはやい
「この人 できる…！」と 思う 特技と いえば？:早口,計算,料理,英語
言いにくいけど 言いたいことと いえば？:口がくさい,お金返して,チャック開いてる
うそだと すぐ ばれる 言いわけと いえば？:おなかが痛い,犬が食べた,忘れました
「やってしまった…」と 思う ときと いえば？:寝坊,送信ミス,忘れ物
ちょっと はずかしい 思い出と いえば？:転んだ,先生をお母さんと呼んだ,寝言
静かな ところで 鳴ると はずかしい 音と いえば？:おなか,おなら,スマホ
びっくりしたときに 出る ことばと いえば？:うわっ,ぎゃー,マジ？
くしゃみの あとに 言う ことばと いえば？:すいません,ちくしょう,だれかうわさしてる
電話に 出るとき さいしょに 言うのは？:もしもし,はい,なに？
あやまるときの お菓子と いえば？:ようかん,せんべい,クッキー
おみやげで もらうと うれしい物と いえば？:お菓子,キーホルダー,チョコ
修学旅行の 夜と いえば？:まくら投げ,恋バナ,こわい話
遠足の 前の夜に すること といえば？:早く寝る,持ち物チェック,寝られない
運動会で いちばん 盛り上がるのは？:リレー,つな引き,騎馬戦
文化祭の 出し物と いえば？:お化け屋敷,劇,たこやき屋
校長先生と いえば？:話が長い,メガネ,スーツ
転校生が 来たら まず 聞くことと いえば？:どこから来たの？,名前,好きな食べ物
放課後と いえば？:部活,より道,公園
教室の いい席と いえば？:窓ぎわの一番後ろ,一番後ろ,ろうか側
好きな 教科と いえば？:体育,図工,音楽
学校の 七不思議と いえば？:トイレの花子さん,動く人体模型,ピアノ
保健室と いえば？:ベッド,ばんそうこう,さぼり
図書室で 人気の 本と いえば？:図鑑,マンガ,こわい本
むかし なりたかった 職業と いえば？:サッカー選手,ケーキ屋さん,警察官
大変そうな 仕事と いえば？:医者,先生,消防士
1日だけ やってみたい 仕事と いえば？:社長,芸能人,パイロット
お金持ちの 家に ありそうな物と いえば？:プール,シャンデリア,大きい犬
おじいちゃん おばあちゃんの家に ある物と いえば？:たたみ,せんべい,こたつ
子どものころ 信じていたことと いえば？:サンタ,雲に乗れる,おばけ
大人になって よかったことと いえば？:夜ふかし,お金,自由
大人に なりたくないと 思うときと いえば？:仕事,税金,つかれてるとき
春と いえば？ 花いがいで。:入学式,花粉,お花見だんご
夏の においと いえば？:プール,花火,蚊取り線香
秋に したくなることと いえば？:読書,食べる,運動
冬の 朝に つらいことと いえば？:ふとんから出る,顔を洗う,着がえ
クリスマスに ひとりなら どうする？:ケーキを食べる,寝る,ゲーム
お正月に かならず することと いえば？:はつもうで,お年玉をもらう,おもちを食べる
お年玉の 使い道と いえば？:貯金,ゲーム,服
こたつで したいことと いえば？:寝る,みかんを食べる,ゲーム
海で したいことと いえば？:スイカわり,泳ぐ,砂のお城
山で 会ったら こわい物と いえば？:クマ,へび,おばけ
キャンプで 作る 料理と いえば？:カレー,バーベキュー,焼きマシュマロ
日本に 来た人に すすめたい 食べ物と いえば？:おすし,ラーメン,天ぷら
日本に 来た人に 見せたい 場所と いえば？:富士山,京都,東京タワー
外国の人が びっくりする 日本の物と いえば？:トイレ,自動はんばいき,忍者
世界で いちばん 強そうな 生き物と いえば？:ゾウ,ライオン,クマ,人間
足が はやそうな 名前と いえば？:はやと,つばさ,そうた
ねこの 名前と いえば？:たま,ミケ,クロ
いぬの 名前と いえば？:ポチ,ハチ,シロ,コタロウ
勇者の さいしょの 武器と いえば？:木の剣,棒,ナイフ
ゲームの ラスボスと いえば？:魔王,ドラゴン,大魔神
まほうが 1つ 使えるなら？:空を飛ぶ,瞬間移動,時間を止める
悪の組織が やりそうな 小さい 悪いことと いえば？:落書き,ピンポンダッシュ,ポイ捨て
忍者が 使っていそうな 道具と いえば？:手裏剣,けむり玉,まきびし
宇宙人の 色と いえば？:緑,銀色,灰色
ロボットに やってほしいことと いえば？:宿題,そうじ,料理
未来に ありそうな 乗り物と いえば？:空飛ぶ車,ワープ装置,ドローンタクシー
かくれんぼで かくれる 場所と いえば？:押し入れ,カーテンのうら,机の下
かくれんぼで すぐ 見つかる 場所と いえば？:カーテンのうら,机の下,木のうしろ
だれも 知らない ところに かくす物と いえば？:0点のテスト,お金,日記
おさいふに 入っていると うれしい物と いえば？:1万円,クーポン,お守り
いちばん 長く 使っている物と いえば？:まくら,つくえ,はし
思わず 集めてしまう物と いえば？:シール,カード,ふくろ,ペン
家族で けんかに なる 原因と いえば？:テレビのチャンネル,おやつ,おふろの順番
きょうだいげんかの 原因と いえば？:おやつ,ゲーム,テレビ
友だちと けんかしたら 仲直りの ことばは？:ごめん,遊ぼう,お菓子食べる？
友だちの家に 行ったら 楽しみな物と いえば？:ゲーム,おやつ,ペット
おとまり会で することと いえば？:まくら投げ,ゲーム,こわい話
ひまなときに することと いえば？:動画を見る,寝る,ゲーム
カラオケで 最初に 歌う歌は？ どんな歌？:アニソン,流行の歌,童謡
映画館で 食べる物と いえば？:ポップコーン,ホットドッグ,チュロス
おふろで 考えることと いえば？:明日のこと,歌,なにも考えない
トイレで ひらめくことと いえば？:いいアイデア,晩ごはん,忘れ物
占いで 言われたら うれしいことと いえば？:モテる,お金持ちになる,1位です
ラッキーな 数字と いえば？:7,8,3
1から10で 好きな 数字と いえば？:7,1,5
ジャンケンで さいしょに 出すのは？:グー,パー,チョキ
色で「やさしい」を 表すなら？:ピンク,緑,オレンジ
色で「さみしい」を 表すなら？:青,灰色,むらさき
四角くて 白い物と いえば？:とうふ,紙,冷蔵庫
丸くて 赤い物と いえば？:りんご,トマト,日の丸
ふわふわした物と いえば？:わたあめ,雲,ねこ
かたい物と いえば？:石,ダイヤ,せんべい
「チリンチリン」と 鳴る物と いえば？:風鈴,自転車のベル,すず
「ゴロゴロ」と いえば？:かみなり,ねこ,おなか,寝る
「ピカピカ」と いえば？:星,新しいくつ,1年生
「サクサク」と いえば？:クッキー,天ぷら,雪
「あちち！」と いえば？:お茶,たこやき,ラーメン
「もう一回！」と いえば？:ゲーム,ジャンケン,おかわり
「ありがとう」の かわりに わたす物と いえば？:お菓子,花,手紙
宝箱の 中身と いえば？:金貨,宝石,地図
むかし話の 主人公と いえば？:桃太郎,浦島太郎,かぐや姫
むかし話で かわいそうな人と いえば？:浦島太郎,マッチ売りの少女,シンデレラ
日本で いちばん 有名な人と いえば？:総理大臣,織田信長,お母さん
日本の 都道府県と いえば？:東京,北海道,大阪,沖縄
行ってみたい 国と いえば？:アメリカ,韓国,フランス,イタリア`.split('\n').map(l => { const i = l.indexOf(':'); return [l.slice(0, i), l.slice(i + 1).split(',')]; });

class Itchi extends BT {
  setup2() { this.N = +(this.cfg.opt.n || 5); if (!this.G.log) this.W.G = { qn: 0, ok: 0, used: [], dg: 0, log: [] }; }
  begin() { this.next1(); }
  next1() { const G = this.G; if (G.qn >= this.N) { this.go('fin', this.slots[0]); return; } const q = TW.pickN(Q.length, G.used, 1)[0]; G.used.push(q); G.qn++; G.dg++; this.go('q', this.slots[0], { q }); }
  cpuA(q) { const L2 = Q[q][1], w = [.62, .24, .1, .04], r = Math.random() * (L2.length > 2 ? 1 : .86); let a = 0; for (let i = 0; i < L2.length; i++) { a += w[i]; if (r < a) return L2[i]; } return L2[0]; }
  hostS() { return this.demo ? this.me : this.onl ? N.hostSlot() : this.me; }
  dn(s) { const d = this.W.d; return !!(d.dn && d.dn.includes(s)); }
  seeMe() { return ['open', 'res'].includes(this.W.ph); }
  focus(s) { const W = this.W; if (W.ph === 'wr') { const q = this.seat(s); return this.dn(s) ? null : [q.ux * 1.3, .7, q.uz * 1.3]; } if (W.ph === 'open') { const O = this.others(s), k = O[Math.floor(this.el / 1.1 + s) % O.length]; return this.eyeOf(k); } return null; }
  /* 見せ合うときは 机の上から 4人の ボードを いっぺんに見る */
  camAim() { const W = this.W; if (this.t < 0) return null; if (W.ph === 'open' || W.ph === 'res') return this.cam4(); return null; }
  bpos(s) { const op = this.seeMe(); return op ? this.b4(s) : { w: .7, r: 1.5, y: .84, to: [0, 0], back: 1, tilt: .5 }; }
  badge(s) { const W = this.W; return W.ph === 'wr' ? (this.dn(s) ? '<em>できた！</em>' : 'かいています…') : ''; }
  tagOff() { return this.W.ph === 'q'; }
  tagAt(s) { const q = this.seat(s); return this.seeMe() ? this.tag4(s) : Math.abs(q.ux) < .3 ? [.9, .8, q.uz * RS] : [q.ux * RS, .5, q.uz * RS]; }
  pose(s) { const W = this.W, d = W.d, el = this.el; if (W.ph === 'wr' || W.ph === 'rdy') return this.dn(s) || W.ph === 'rdy' ? { armL: [.5, 1.1], armR: [.5, 1.1], eye: 'h' } : { armL: [.5, 1.05], armR: [.35 + Math.sin(this.t * 9 + s) * .12, 1.2 + Math.cos(this.t * 7 + s) * .1] }; if (W.ph === 'open') return this.pose4(s); if (W.ph === 'res') return d.v ? this.pose4(s, { eye: 'h' }, Math.abs(Math.sin(el * 7 + s)) * .16) : this.pose4(s, { eye: 'c', htilt: Math.sin(el * 3 + s) * .12 }); return null; }
  person(s, dt) { if (s === this.my) return; super.person(s, dt); }
  cards() {
    const W = this.W, d = W.d, el = this.el; this.sync(); if (this.t < 0 || !W.ph || W.ph === 'q') return; const op = W.ph === 'open' || W.ph === 'res';
    for (const s of this.slots) { const t = d.t && d.t[s]; if (t !== undefined) this.ink(s).text(t, Pen.COL[0], 1); else if (s !== this.me) this.show2(s); if (s === this.my && !op) continue; const b = this.bpos(s), o = Object.assign({}, b); if (W.ph === 'open') { const k = sm(.05, .42, el); o.turn = (1 - k) * PI; o.k = s === this.my ? k : 1; o.y += Math.sin(k * PI) * .25; } if (W.ph === 'res' && d.v) o.y += Math.abs(Math.sin(el * 7 + s)) * .08; this.board3(s, o); }
  }
  paint() {
    const G = this.G, W = this.W, d = W.d, me = this.me, el = this.el, ip = this.in && this.t > -.2 && !W.ov, op = W.ph === 'open' || W.ph === 'res', hs = this.hostS(), ih = this.isMe(me) && hs === me; this.hand(null); const qt = d.q === undefined ? '' : Q[d.q][0]; let m = '', c = '', top = '', B = [];
    if (W.ph === 'wr') { const wt = d.nd.filter(s => !this.dn(s)); if (ip && !this.dn(me)) { /* かく画面に お題を出す */ } else m = 'ほかの人を まっています　<b>' + (this.n - wt.length) + '／' + this.n + '</b>'; } else if (W.ph === 'rdy') top = '<div class="q"><b>' + qt + '</b></div>'; else if (op) { if (W.ph === 'open') top = '<div class="q"><b>' + qt + '</b></div>'; if (W.ph === 'open' && el > .9) { if (ih && !this.demo) { m = '全員 おなじ答え？ <b>リーダーが 決めてね</b>'; c = 'my'; B = [{ k: 'y', h: '◯ 一致！', c: 'red' }, { k: 'n', h: '✕ ちがう', c: 'gry' }]; } else m = '合っているか、<b>' + esc(this.nm(hs)) + '</b> が 決めます'; } }
    this.tell(m, c); this.set1(this.uBg, 'bg', top, 'bt-top' + (top ? ' on' : '')); this.btns(B, k => { H.vib(30); this.send('jd', k === 'y' ? 1 : 0); });
    const wr = ip && W.ph === 'wr' && !this.dn(me) && !this.demo, kb = TW.Layout.kb(), ty = wr && kb && this.wm; if (ty) { this.set1(this.uBg, 'bg', '<div class="q"><b>' + qt + '</b></div>', 'bt-top on'); }
    /* パソコン: キーボードで打つ(マウスで書くほうにも 変えられる) */ this.kana(ty ? { id: 'i' + W.pn + (this.wr0 || 0), max: 12, kj: 1, ok: 'できた！', ph: 'こたえ', go: t => { A.play('ok'); this.wr0 = (this.wr0 || 0) + 1; this.send('ok', t); } } : null); this.ask(ty ? { id: 'im' + W.pn, c: 'bk', opts: [{ v: 0, h: '✏️ マウスで 書く' }], on: () => { this.wm = 0; } } : null);
    this.pen(wr && !ty ? { on: 1, cols: [0, 1, 5], ttl: qt, done: 'できた！', ex: kb ? 'あ 文字で打つ' : '', exGo: () => { A.play('tick'); this.wm = 1; }, go: () => { if (!this.ink(me).L.length) { A.play('ng'); H.banner('まだ 何も 書いていません', 'sub', 1200); return; } A.play('ok'); this.send('ok'); } } : null);
    if (ip && W.ph === 'wr' && this.dn(me) && !this.demo) this.btns([{ k: 'rd', h: '書きなおす' }], () => { this.snt = ''; this.send('rd', 0, 1); });
    this.round(G.qn ? '<b>' + G.qn + '</b>／' + this.N + '問<br>一致 <b>' + G.ok + '</b>' : ''); this.mePl(''); this.info('');
    /* お題と 秒読み */ const big = W.ph === 'q' && el > .15 ? '<div class="iq"><small>第' + G.qn + '問</small><b>' + qt + '</b></div>' : W.ph === 'rdy' ? '<div class="cnt" data-n="' + (3 - Math.floor(el)) + '">' + Math.max(1, 3 - Math.floor(el)) + '</div>' : W.ph === 'res' ? '<div class="rs ' + (d.v ? 'ok' : 'ng') + '">' + (d.v ? '全員一致！' : 'ざんねん…') + '</div>' : ''; if (this.kk.iq !== big) { this.kk.iq = big; if (!this.uIq) { this.uIq = document.createElement('div'); this.uIq.className = 'iqb'; this.ui.appendChild(this.uIq); } this.uIq.innerHTML = big; }
  }
}
Itchi.PH = {
  q: { on(g) { A.play('taiko'); g.wm = TW.Layout.kb() ? 1 : 0; }, t: 2.3, out(g, d, s) { const nd = g.slots.slice(), t = {}, at = {}; for (const k of g.slots) if (!g.hum(k)) { t[k] = g.cpuA(d.q); at[k] = 2 + Math.random() * 5; } g.go('wr', s, { q: d.q, nd, dn: [], t, at }); } },
  wr: { strict: 1, lim: 900, over: () => ['ok'], who: (g, d) => d.nd, think: (g, d, s) => g.dn(s) ? 1e6 : d.at[s] || 3, on(g) { if (g.in) A.play('turn'); }, cpu: () => ['ok'], act(g, s, k, v, d) { const i = d.dn.indexOf(s); if (k === 'rd') { if (i >= 0) { d.dn.splice(i, 1); delete d.t[s]; } return; } if (k !== 'ok' || i >= 0) return; if (typeof v === 'string' && v.trim() && g.W.o[s] === 'h') d.t[s] = v.replace(/[<>&]/g, '').slice(0, 14); d.dn.push(s); g.hemit('dn', s); if (d.nd.every(q => d.dn.includes(q))) g.go('rdy', s, { q: d.q, t: d.t, dn: d.dn }); }, demoBtn: () => '' },
  rdy: { on(g) { for (let i = 0; i < 3; i++) g.cue(i, () => { A.play('don'); H.vib(20); }); }, t: 3, out: (g, d, s) => g.go('open', s, { q: d.q, t: d.t }) },
  open: { lim: 90, strict: 0, who: g => [g.hostS()], on(g) { A.play('big'); g.cue(.2, () => A.play('fan')); }, think: g => g.demo ? 3 : 4.5, over: () => ['jd', 0], cpu(g, d) { const v = g.slots.map(s => Pen.norm(d.t[s] || '?' + s)); return ['jd', v.every(x => x === v[0]) ? 1 : 0]; }, act(g, s, k, v, d) { if (k !== 'jd') return; const G = g.G; if (v) G.ok++; G.log.push(v ? 1 : 0); g.go('res', s, { q: d.q, t: d.t, v: v ? 1 : 0 }); }, demoBtn: (g, a) => a[1] ? 'y' : 'n' },
  res: { on(g, d) { if (d.v) { A.play('fan'); A.play('cheer'); FX.confetti(0, 2.2, 0, 60, 3, 6); H.vib([40, 40, 80]); } else A.play('drop'); }, t: (g, d) => d.v ? 3.2 : 2.4, out: g => g.next1() },
  fin: { on: () => A.play('end'), t: 1, out(g) { const v = [0, 1, 2, 3].map(s => g.slots.includes(s) ? g.G.ok : 0); g.finish(v, g.N + '問中 ' + g.G.ok + '問 一致！'); } }
};
Itchi.prototype.hum = function (s) { return this.W.o[s] === 'h' && !this.demo; };
Itchi.prototype.hon_dn = function ([s]) { A.play('pop'); if (s !== this.my) this.bub(s, 'できた！', 1300); };
const seg = (o, k, df, L2) => '<div class="seg" data-o="' + k + '">' + L2.map(q => '<button data-v="' + q[0] + '" class="' + ((o[k] || df) === q[0] ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>';
TW.defCard({ id: 'itchi', tab: 'talk', n: '全員一致ゲーム', sub: 'お題を見て せーの！ 心は 1つになるか', cols: ['#e5352d', '#ffffff'], cls: Itchi, bgm: 'cardA', big: 1, coop: 1, score: v => v + '問', ctl: (t, touch) => touch ? [['なぞる', '答えを 書く'], ['できた！', '書きおわったら 押す']] : [['キーボード', '答えを 打つ'], ['Enter', '決める'], ['マウス', '手書きも できる']],
  opts: o => '<span>問題の数</span>' + seg(o, 'n', '5', [['5', '5問'], ['10', '10問'], ['15', '15問']]), pack: o => ({ n: ['5', '10', '15'].includes(o.n) ? o.n : '5' }), note: o => '約' + { 5: 4, 10: 8, 15: 12 }[o.n || '5'] + '分。みんなで 協力' });
TW.Itchi = Itchi;
})();
