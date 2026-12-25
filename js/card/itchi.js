/* itchi.js — 全員一致。お題を見て 指で文字を書く。全員が書けたら 3秒後に いっせいに見せる。合っているかは リーダーが決める
 *  G={qn:何問目, ok:一致した数, used, dg:ボードの番号, log:[1か0]}   W.d={q:お題の番号, dn:[書けた人], t:{席:CPUの答え}} */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, BT, Table, Pen } = TW, A = TW.Audio, H = TW.HUD, N = TW.Net, PI = Math.PI, { TY, RS, RT, EZ, SIT } = Table, esc = U.esc, sm = U.smooth;
/* お題:答えの候補(出やすい順。CPUが使う) */
const Q = `赤い くだものと いえば？:りんご,いちご,さくらんぼ
黄色い くだものと いえば？:バナナ,レモン,パイナップル
おにぎりの 具と いえば？:さけ,うめ,ツナマヨ,こんぶ
おすしの ネタと いえば？:まぐろ,サーモン,えび,いくら
ラーメンの 味と いえば？:しょうゆ,みそ,とんこつ,しお
アイスの 味と いえば？:バニラ,チョコ,いちご
カレーに 入っている 具と いえば？:じゃがいも,にんじん,肉,たまねぎ
ハンバーガーに 合う 飲み物と いえば？:コーラ,メロンソーダ,オレンジジュース
朝ごはんと いえば？:パン,ごはん,たまごやき
お弁当の おかずと いえば？:たまごやき,からあげ,ウインナー
給食で 人気の メニューと いえば？:カレー,あげパン,からあげ
なべ料理と いえば？:すきやき,おでん,キムチなべ
夏の 食べ物と いえば？:すいか,かきごおり,そうめん
冬の 食べ物と いえば？:なべ,おでん,みかん
パンの 種類と いえば？:メロンパン,食パン,あんパン
和菓子と いえば？:だんご,どらやき,ようかん
コンビニで 買う物と いえば？:おにぎり,ジュース,からあげ
回転ずしの デザートと いえば？:プリン,アイス,ケーキ
お祭りの 食べ物と いえば？:たこやき,やきそば,わたあめ
お祭りの 遊びと いえば？:金魚すくい,しゃてき,くじ
動物園の 人気者と いえば？:パンダ,ぞう,ライオン,きりん
水族館の 人気者と いえば？:イルカ,ペンギン,クラゲ
首の 長い 動物と いえば？:きりん
足の 速い 動物と いえば？:チーター,うま
ペットと いえば？:いぬ,ねこ,ハムスター
空を 飛ぶ 物と いえば？:ひこうき,とり,ヘリコプター
海の 生き物と いえば？:イルカ,さめ,くじら,たこ
虫と いえば？:カブトムシ,せみ,ちょう
こわい 物と いえば？:おばけ,かみなり,へび
強い 動物と いえば？:ライオン,とら,ぞう
白い 動物と いえば？:うさぎ,しろくま,ひつじ
白い 物と いえば？:雪,ぎゅうにゅう,ごはん
赤い 物と いえば？:りんご,ポスト,トマト
青い 物と いえば？:空,海
丸い 物と いえば？:ボール,月,たいよう
四角い 物と いえば？:とうふ,テレビ,はこ
夏と いえば？:海,花火,すいか
冬と いえば？:雪,クリスマス,こたつ
春と いえば？:さくら,入学式,花見
秋と いえば？:もみじ,おいも,月見
クリスマスと いえば？:サンタ,ケーキ,プレゼント
お正月と いえば？:おもち,お年玉,はつもうで
遠足と いえば？:お弁当,おやつ,バス
学校で 楽しい 時間と いえば？:給食,休み時間,体育
運動会と いえば？:リレー,つな引き,玉入れ
ボールを 使う スポーツと いえば？:サッカー,野球,バスケ
冬の スポーツと いえば？:スキー,スケート,スノボ
日本で いちばん 有名な 山と いえば？:ふじさん
日本の 都道府県と いえば？:東京,北海道,大阪,沖縄
行ってみたい 国と いえば？:アメリカ,ハワイ,フランス
日本の 有名な 建物と いえば？:東京タワー,スカイツリー,お城
宇宙と いえば？:月,地球,うちゅう人
むかし話の 主人公と いえば？:ももたろう,うらしまたろう,かぐやひめ
楽器と いえば？:ピアノ,ギター,たいこ
乗り物と いえば？:車,電車,ひこうき
かばんに 入っている 物と いえば？:さいふ,スマホ,本
筆箱に 入っている 物と いえば？:えんぴつ,けしゴム,ペン
おふろに ある 物と いえば？:シャンプー,せっけん,タオル
台所に ある 物と いえば？:れいぞうこ,フライパン,ほうちょう
雨の日に 使う 物と いえば？:かさ,ながぐつ
寝るときに 使う 物と いえば？:まくら,ふとん,ベッド
大人に なったら ほしい 物と いえば？:お金,家,車
むじん島に 1つだけ 持っていくなら？:水,ナイフ,ふね
生まれ変わるなら なんの 動物？:ねこ,とり,いぬ
好きな 色と いえば？:青,赤,黒
1から10で 好きな 数字と いえば？:7,1,5
ジャンケンで さいしょに 出すのは？:グー,パー,チョキ
トランプの 遊びと いえば？:ババぬき,大富豪,しんけいすいじゃく
外で する 遊びと いえば？:おにごっこ,かくれんぼ,サッカー
宝箱の 中身と いえば？:金,ほうせき,お金`.split('\n').map(l => { const i = l.indexOf(':'); return [l.slice(0, i), l.slice(i + 1).split(',')]; });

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
  wr: { strict: 1, lim: 120, over: () => ['ok'], who: (g, d) => d.nd, think: (g, d, s) => g.dn(s) ? 1e6 : d.at[s] || 3, on(g) { if (g.in) A.play('turn'); }, cpu: () => ['ok'], act(g, s, k, v, d) { const i = d.dn.indexOf(s); if (k === 'rd') { if (i >= 0) { d.dn.splice(i, 1); delete d.t[s]; } return; } if (k !== 'ok' || i >= 0) return; if (typeof v === 'string' && v.trim() && g.W.o[s] === 'h') d.t[s] = v.replace(/[<>&]/g, '').slice(0, 14); d.dn.push(s); g.hemit('dn', s); if (d.nd.every(q => d.dn.includes(q))) g.go('rdy', s, { q: d.q, t: d.t, dn: d.dn }); }, demoBtn: () => '' },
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
