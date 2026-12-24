/* wolf.js — ワードウルフ。1人だけ ちがうことばを もらった「おおかみ」を さがす(おおかみ本人も 自分が そうだとは 知らない)
 *  G={rd, pr:[[ことばの番号, どっちが多数か]], wf:おおかみ, lg:[[席, ひとこと]], pt, used, dg}   文字で順番に話すモード(t)と 声で話すモード(v) */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, BT, Table, Pen } = TW, A = TW.Audio, H = TW.HUD, PI = Math.PI, { TY, RS, EZ, SIT } = Table, esc = U.esc, sm = U.smooth, norm = Pen.norm;
/* ことばA/ことばB:Aだけに合うこと/Bだけに合うこと/どちらにも合うこと */
const P = `海/プール:しょっぱい,なみがある,かいがら,さかながいる/しかくい,がっこうにある,そこがみえる/およげる,なつにいく,みずぎをきる,つめたい
りんご/トマト:あまい,きになる,うさぎにきる/サラダにいれる,ケチャップ,はたけにある/あかい,まるい,ジュースになる,たべもの
犬/ねこ:さんぽにいく,おてをする,わんわん/ひげがある,さかながすき,たかいところ/ペット,しっぽがある,かわいい,ふさふさ
バス/電車:みちをはしる,ボタンをおす,ていりゅうじょ/せんろ,ふみきり,かいさつ/おかねをはらう,のりもの,みんなでのる,つりかわ
うどん/ラーメン:しろい,おだしがいい,ふとい/みそやしょうゆ,チャーシュー,きいろいめん/めん,あつい,どんぶり,ずるずる
カレー/シチュー:からい,ちゃいろ,ライスとたべる/しろい,クリーム,パンとたべる/にんじんがはいる,あたたかい,なべでつくる,おいしい
サッカー/野球:あしをつかう,ゴールがある,キーパー/バットをつかう,ホームラン,ピッチャー/ボール,チームでやる,そとでやる,にんきのスポーツ
雪/雨:しろい,つもる,さむいひ/かさをさす,つゆ,みずたまり/そらからふる,てんき,ぬれる,つめたい
夏休み/冬休み:ながい,あつい,じゆうけんきゅう/おとしだま,さむい,みじかい/がっこうがない,しゅくだい,うれしい,おでかけ
クリスマス/誕生日:12がつ,サンタ,ツリー/ひとによってちがう,としをとる,ろうそく/プレゼント,ケーキ,うれしい,おいわい
えんぴつ/ボールペン:けずる,けせる,はいいろ/インク,カチカチする,けせない/かくもの,ほそながい,がっこうでつかう,てにもつ
テレビ/スマホ:おおきい,リモコン,いえにある/ポケットにはいる,でんわ,もちはこべる/がめんがある,どうがをみる,でんきをつかう,まいにちつかう
ピアノ/ギター:けんばん,おおきい,しろとくろ/げんがある,もちはこべる,じゃらん/がっき,おとがでる,れんしゅうする,うたにあわせる
飛行機/ヘリコプター:はやい,つばさ,くうこう/プロペラ,うえにあがる,うるさい/そらをとぶ,のりもの,たかい,ぱいろっと
おにぎり/サンドイッチ:のり,さんかく,ごはん/パン,しかくい,たまごとハム/てでたべる,おべんとう,なかみがある,コンビニ
こたつ/ストーブ:あしをいれる,みかん,ねてしまう/ひがみえる,とうゆ,あぶない/あたたかい,ふゆ,でんげんをいれる,でられない
遊園地/動物園:かんらんしゃ,ならぶ,さけぶ/ぞうがいる,えさをあげる,においがする/やすみのひにいく,チケット,たのしい,かぞくでいく
めがね/コンタクト:かおにかける,おしゃれ,レンズが2まい/めにいれる,みえない,いたいときがある/よくみえる,めがわるいひと,なくすとこまる,まいにちつかう
いちご/さくらんぼ:つぶつぶ,へたがみどり,ショートケーキ/2つつながる,たねがある,えだがある/あかい,ちいさい,あまい,くだもの
すいか/メロン:しましま,わってたべる,なかがあかい/あみあみ,たかい,みどりいろのみ/なつ,おおきい,あまい,まるい
アイス/かき氷:クリーム,コーン,バニラ/しゃりしゃり,シロップ,あたまがいたい/つめたい,なつ,あまい,とける
富士山/東京タワー:しぜん,ゆきがある,のぼるとたいへん/あかい,エレベーター,とうきょう/たかい,ゆうめい,にほん,しゃしんをとる
お寿司/刺身:ごはんがある,まわる,にぎる/ごはんがない,おさらにならべる,つまがある/さかな,しょうゆ,わさび,なまもの
太陽/月:まぶしい,あつい,あさにでる/よるにでる,かたちがかわる,うさぎがいる/そらにある,まるい,とおい,あかるい
自転車/バイク:ペダルをこぐ,めんきょがいらない,つかれる/エンジン,うるさい,ガソリン/タイヤが2つ,のりもの,ハンドル,ヘルメット
お風呂/温泉:いえにある,まいにちはいる,あひる/りょこう,ろてん,いわがある/あたたかい,はだか,きもちいい,タオル
ハンバーガー/ピザ:パンではさむ,ポテトといっしょ,てにもつ/まるくてうすい,きりわける,のびる/チーズ,カロリーがたかい,みせでたのむ,おいしい
図書館/本屋:しずかにする,かえす,ただ/おかねをはらう,ざっし,しんさく/ほんがたくさん,たな,えらぶ,よむ
イルカ/サメ:ジャンプする,ショーをする,かしこい/こわい,はがするどい,ひれがみえる/うみにいる,およぐ,さかなみたい,おおきい
パンダ/コアラ:しろとくろ,ささをたべる,ちゅうごく/きにつかまる,ユーカリ,オーストラリア/どうぶつえん,かわいい,にんき,よくねる
節分/ハロウィン:まめをまく,おに,2がつ/おかし,かぼちゃ,かそう/こわいものがでる,1ねんに1かい,こどもがすき,ぎょうじ
お金/宝石:つかう,さいふ,かみもある/きらきら,ゆびわ,ダイヤ/たいせつ,ほしい,たかい,ぬすまれる
歯みがき/手洗い:くちのなか,ブラシ,あさとよる/せっけん,そとからかえったら,かぜよぼう/まいにちする,みずをつかう,せいけつ,せんめんじょ
宿題/テスト:いえでやる,わすれるとおこられる,まいにち/てんすう,しずかにする,きんちょうする/がっこう,べんきょう,いやだ,えんぴつ
警察官/消防士:どろぼうをつかまえる,パトカー,こうばん/ひをけす,はしご,ホース/せいふく,たすけてくれる,しごと,かっこいい
かくれんぼ/おにごっこ:もういいかい,じっとする,みつける/はしる,タッチする,つかれる/おにがいる,そとであそぶ,ともだちとやる,こうえん
コーヒー/紅茶:くろい,にがい,まめ/はっぱ,レモンをいれる,いいかおり/のみもの,カップ,おとながのむ,あたたかい
花火/たき火:そらにあがる,なつまつり,どーん/いもをやく,キャンプ,あたたまる/ひをつかう,よる,きれい,あつい
シャンプー/せっけん:かみのけ,ボトル,ポンプ/からだをあらう,しかくい,てもあらえる/あわがでる,おふろ,いいにおい,ぬるぬる
エレベーター/エスカレーター:はこ,ボタン,ドアがしまる/かいだんみたい,ならんでたつ,うごいている/うえにいく,デパート,らくちん,きかい
ゾウ/キリン:はながながい,おもい,はいいろ/くびがながい,きいろ,せがたかい/おおきい,どうぶつえん,アフリカ,くさをたべる
ドーナツ/バームクーヘン:あげる,いろいろなあじ,チョコがけ/そうになっている,きのねんりん,おみやげ/あながある,あまい,まるい,おやつ
マスク/帽子:くちをかくす,かぜのとき,はな/あたまにかぶる,ひよけ,つばがある/かおのまわり,そとでつける,ふせぐもの,ぬの
お正月/お盆:おもち,ふゆ,ねんがじょう/なつ,おはか,おどり/しんせきがあつまる,やすみ,いなかにかえる,1ねんに1かい`.split('\n').map(l => { const i = l.indexOf(':'), [a, b] = l.slice(0, i).split('/'), [x, y, z] = l.slice(i + 1).split('/').map(s => s.split(',')); return { w: [a, b], h: [x, y], c: z }; });
/* 逆転の答えとして みとめる ひらがな */
const YO = { 海: 'うみ', 犬: 'いぬ', 電車: 'でんしゃ', 野球: 'やきゅう', 雪: 'ゆき', 雨: 'あめ', 夏休み: 'なつやすみ', 冬休み: 'ふゆやすみ', 誕生日: 'たんじょうび', 飛行機: 'ひこうき', 遊園地: 'ゆうえんち', 動物園: 'どうぶつえん', かき氷: 'かきごおり', 富士山: 'ふじさん', 東京タワー: 'とうきょうたわー', お寿司: 'おすし|すし', 刺身: 'さしみ|おさしみ', 太陽: 'たいよう|おひさま', 月: 'つき', 自転車: 'じてんしゃ', お風呂: 'おふろ|ふろ', 温泉: 'おんせん', 図書館: 'としょかん', 本屋: 'ほんや|ほんやさん', 節分: 'せつぶん', お金: 'おかね|かね', 宝石: 'ほうせき', 歯みがき: 'はみがき', 手洗い: 'てあらい', 宿題: 'しゅくだい', 警察官: 'けいさつかん|けいさつ', 消防士: 'しょうぼうし', 紅茶: 'こうちゃ', 花火: 'はなび', たき火: 'たきび', 帽子: 'ぼうし', お正月: 'おしょうがつ|しょうがつ', お盆: 'おぼん|ぼん', おにぎり: 'おにぎり|おむすび' };
const yom = w => (YO[w] || Pen.kata(w)).split('|'), yomi = w => yom(w).map(norm), VW = [0, 5.4];

class Wolf extends BT {
  setup2() { const o = this.cfg.opt; this.N = +(o.n || 3); this.V = o.m === 'v'; this.LP = 2; this.TT = +(o.t || 120); this.lt = {}; if (!this.G.pt) this.W.G = { rd: 0, q: -1, mj: 0, wf: -1, lg: [], pt: [0, 0, 0, 0], used: [], dg: 0, st: 0 }; }
  begin() { this.next1(); }
  next1() { const G = this.G; if (G.rd >= this.N) { this.go('fin', this.slots[0]); return; } G.rd++; G.dg++; G.q = TW.pickN(P.length, G.used, 1)[0]; G.used.push(G.q); G.mj = Math.random() < .5 ? 0 : 1; G.wf = this.slots[Math.floor(Math.random() * this.n)]; G.lg = []; G.st = this.slots[Math.floor(Math.random() * this.n)]; this.go('word', G.st); }
  side(s) { const G = this.G; return s === G.wf ? 1 - G.mj : G.mj; }
  myW(s) { return P[this.G.q].w[this.side(s)]; }
  says(s) { return this.G.lg.filter(q => q[0] === s).map(q => q[1]); }
  sending() { return false; }
  /* ---- CPU ---- */
  cpuSay(s) { const G = this.G, p = P[G.q], k = this.side(s), sd = new Set(G.lg.map(q => norm(q[1]))), ok = a => a.filter(t => !sd.has(norm(t))), lap = this.says(s).length, c = ok(p.c), o = ok(p.h[k]), r = Math.random(); const a = (r < [.55, .6, .72][this.lv] - lap * .25 ? c : o); const L2 = a.length ? a : c.length ? c : o.length ? o : ['むずかしいな']; return L2[Math.floor(Math.random() * L2.length)]; }
  doubt(s, k) { const p = P[this.G.q], a = this.side(s), has = (L2, t) => L2.some(x => norm(x) === norm(t)); let v = Math.random() * [3, 1.8, .9][this.lv]; for (const t of this.says(k)) v += has(p.h[a], t) ? -1.4 : has(p.c, t) ? 0 : has(p.h[1 - a], t) ? 2.6 : .5; return v; }
  cpuVote(s, L2) { const c = L2.filter(k => k !== s); let b = c[0], bv = -99; for (const k of c) { const v = this.doubt(s, k); if (v > bv) { bv = v; b = k; } } return b; }

  seeMe() { return this.t > 0 && !['fin'].includes(this.W.ph); }
  person(s, dt) { if (s === this.my) return; super.person(s, dt); }
  focus(s) { const W = this.W; if (W.ph === 'say' && s !== W.s) return this.eyeOf(W.s); if (W.ph === 'open' && this.el > 1) return this.eyeOf(W.d.c >= 0 ? W.d.c : this.others(s)[0]); if (W.ph === 'rev' && s !== W.s) return this.eyeOf(W.s); return null; }
  camAim() { const W = this.W; if (this.t < 0 || !W.ph || W.ph === 'fin') return null; /* 自分が 打つときは、右のキーに かくれないように 左へよせる */ if (this.kon) return { eye: [1.12, 2.55, 4.75], at: [1.12, .92, -.2], k: 5, f: .96 }; return { eye: [0, 2.35, 3.95], at: [0, .98, -.2], k: 5, f: .93 }; }
  bpos(s) { const q = this.seat(s); return s === this.my ? { w: 1.0, x: 0, z: 1.02, y: .98, to: [0, 9], tilt: -.3 } : { w: q.uz < -.5 ? 1.16 : 1.0, x: q.x * .93, z: q.z * .93 + .5, y: q.uz < -.5 ? 1.2 : 1.06, to: VW }; }
  tgP(s) { const q = this.seat(s); return [q.x, q.uz < -.5 ? 2.32 : 2.2, q.z]; }
  tagOff(s) { return ['word', 'vote', 'fin'].includes(this.W.ph) || this.t < .1; }
  tagAt(s) { const b = this.bpos(s); return [b.x, b.y - .44, b.z + .04]; }
  badge(s) { return this.G.pt[s] + '点'; }
  pose(s) { const W = this.W, d = W.d, el = this.el, q = this.seat(s), ry = Math.atan2(VW[0] - q.x, VW[1] - q.z), o = { ry, y: SIT + .42, armL: [.6, 1.1], armR: [.6, 1.1] }; if (W.ph === 'open' && el > 3) { if (d.c === s) Object.assign(o, d.wf ? { eye: 'x', mouth: 'o' } : { eye: 'c' }); else if (d.c >= 0) o.eye = d.wf ? 'h' : 'w'; } if (W.ph === 'res') Object.assign(o, d.win.includes(s) ? { eye: 'h', y: SIT + .42 + Math.abs(Math.sin(el * 7 + s)) * .16 } : { eye: 'c', htilt: Math.sin(el * 3) * .1 }); return o; }
  cards() {
    const W = this.W, d = W.d, el = this.el, G = this.G; this.sync(); if (this.t < 0 || !W.ph || W.ph === 'fin') return; const p = P[G.q];
    for (const s of this.slots) { const k = this.ink(s); if (W.ph === 'res') k.lines([p.w[this.side(s)]], s === G.wf ? Pen.COL[1] : Pen.COL[0]); else { const a = this.says(s); if (this.V) k.lines(a.length ? a.slice(-2) : ['？'], a.length ? Pen.COL[0] : '#c9c2dc'); else k.lines(a.length ? a : ['？'], a.length ? Pen.COL[0] : '#c9c2dc'); } const b = this.bpos(s), o = Object.assign({}, b), hot = (W.ph === 'say' || W.ph === 'rev') && W.s === s; if (hot) o.y += Math.sin(this.t * 5) * .025; if (W.ph === 'open' && el > 3 && d.c === s) o.fr = d.wf ? '#e5352d' : '#8f86a8'; if (W.ph === 'res') { const q = sm(0, .4, el); o.turn = (1 - q) * PI; } this.board3(s, o); }
    /* 投票の矢印 */ if (W.ph === 'open') { d.v.forEach(([a, b], i) => { const t = (el - .4 - i * .45) / .35; if (t <= 0) return; const A0 = this.tip(a), B0 = this.tip(b), k = sm(0, 1, t), e = [0, 1, 2].map(j => U.lerp(A0[j], B0[j], k)); const c = this.col(a), m = [(A0[0] + e[0]) / 2, Math.max(A0[1], e[1]) + .25, (A0[2] + e[2]) / 2]; let q = A0; for (let j = 1; j <= 8; j++) { const u = j / 8, z = [0, 1, 2].map(x => (1 - u) * (1 - u) * A0[x] + 2 * u * (1 - u) * m[x] + u * u * e[x]); R.limb(q[0], q[1], q[2], z[0], z[1], z[2], .035, c, { e: .5, r: 0, ns: true }); q = z; } R.at('sphl', e[0], e[1], e[2], .1, .1, .1, c, { e: .6, r: 0 }); }); }
  }
  tip(s) { const q = this.seat(s); return s === this.my ? [0, 1.4, 1.1] : [q.x * .98, q.uz < -.5 ? 2.2 : 2.1, q.z * .98 + .1]; }
  paint() {
    const G = this.G, W = this.W, d = W.d, me = this.me, el = this.el, ip = this.in && this.t > -.2 && !W.ov, nm = s => esc(this.nm(s)), my = W.s === me && ip; this.hand(null); let m = '', c = '', B = [], tm = ''; const say = W.ph === 'say', wd = ip && G.q >= 0 ? this.myW(me) : '';
    if (say) { if (my) { m = 'あなたのことばに ついて <b>ひとこと</b>'; c = 'my'; } else m = nm(W.s) + ' が 考えています…'; } else if (W.ph === 'talk') { tm = Math.max(0, Math.ceil(this.TT - el)); m = 'ことばを 言わないように <b>声で</b> 話しあおう'; if (ip && d.rd && !d.rd.includes(me)) B = [{ k: 'rd', h: 'もう 投票する' }]; else if (ip) m = 'みんなが 押すのを まっています'; } else if (W.ph === 'vote') { if (ip && !d.v.some(q => q[0] === me)) { m = 'おおかみは <b>だれだ？</b>'; c = 'my'; } else m = 'ほかの人の 投票を まっています　<b>' + d.v.length + '／' + this.n + '</b>'; } else if (W.ph === 'open' && el > 3) m = d.c < 0 ? (d.fin ? '票が 割れた…！ <b>おおかみは にげきった</b>' : '同じ票数！ <b>もう一度 投票</b>') : '<b>' + nm(d.c) + '</b> は ' + (d.wf ? '<b>おおかみ でした！</b>' : 'おおかみでは <b>ありませんでした…</b>'); else if (W.ph === 'rev') { if (my) { m = '逆転の チャンス！ <b>みんなのことば</b>は なに？'; c = 'my'; } else m = nm(W.s) + ' の 逆転チャンス！ みんなのことばを 当てられる？'; }
    this.tell(m, c); const top = wd && !['word', 'res', 'fin'].includes(W.ph) ? '<div class="q"><small>あなたのことば</small><b>' + wd + '</b></div>' + (tm !== '' ? '<div class="tm' + (tm < 11 ? ' hot' : '') + '">' + tm + '</div>' : '') : ''; this.set1(this.uBg, 'bg', top, 'bt-top' + (top ? ' on' : '') + (W.ph === 'vote' ? ' lf' : '')); this.btns(B, () => this.send('rd'));
    this.kana(ip && !this.demo && ((say && my) || (W.ph === 'rev' && my)) ? { id: W.ph + W.pn, max: 12, ok: W.ph === 'rev' ? 'これだ！' : '言う', ph: W.ph === 'rev' ? 'みんなのことば' : 'ひとこと', go: v => this.send(W.ph === 'rev' ? 'rv' : 'sy', v) } : null);
    const vt = ip && W.ph === 'vote' && !d.v.some(q => q[0] === me) && !this.demo; this.target(vt ? s => d.ok.includes(s) : null, s => this.send('vt', s), 'vote'); if (say && my && !this.demo && el > 4 && !this.hn) this.hn = 1;
    this.round(G.rd ? '<b>' + G.rd + '</b>／' + this.N + '回戦' : ''); this.mePl(ip && this.t > 0 && !(say && my) ? '<b>' + G.pt[me] + '点</b>' : ''); this.info('');
    const p = G.q >= 0 ? P[G.q] : null, big = W.ph === 'word' ? (el > .2 ? '<div class="iq"><small>' + (ip ? 'あなたの ことば' : '第' + G.rd + '回戦') + '</small><b>' + (wd || 'ワードウルフ') + '</b><p>1人だけ ちがうことばの <u>おおかみ</u>が います。自分が おおかみかも？</p></div>' : '') : W.ph === 'res' ? '<div class="wr"><b class="' + (d.w ? 'wf' : '') + '">' + (d.w ? (d.rv ? '逆転！ ' : '') + 'おおかみの 勝ち！' : 'おおかみを つかまえた！') + '</b><p>みんな <u>' + p.w[G.mj] + '</u>　おおかみ <u class="r">' + p.w[1 - G.mj] + '</u>（' + nm(G.wf) + '）</p></div>' : ''; if (this.kk.iq !== big) { this.kk.iq = big; if (!this.uIq) { this.uIq = document.createElement('div'); this.uIq.className = 'iqb'; this.ui.appendChild(this.uIq); } this.uIq.innerHTML = big; }
  }
  hon_say([s, t]) { this.bub(s, t, 2600); A.play('pop'); }
  tally(d) { const c = [0, 0, 0, 0]; d.v.forEach(q => c[q[1]]++); const mx = Math.max(...c); return this.slots.filter(s => c[s] === mx); }
  end1(win) { const G = this.G, vs = this.slots.filter(s => s !== G.wf); if (win.w) G.pt[G.wf] += win.rv ? 3 : 5; else vs.forEach(s => { G.pt[s] += 2 + (win.v.some(q => q[0] === s && q[1] === G.wf) ? 1 : 0); }); this.go('res', G.wf, { w: win.w ? 1 : 0, rv: win.rv ? 1 : 0, win: win.w ? [G.wf] : vs }); }
}
Wolf.PH = {
  word: { on() { A.play('taiko'); }, t: 5, out(g, d, s) { if (g.V) g.go('talk', s, { rd: [], nx: [0, 1, 2, 3].map(() => 4 + Math.random() * 9) }); else g.go('say', s); } },
  say: { strict: 1, lim: 45, over: (g, d, s) => ['sy', g.cpuSay(s)], on(g) { if (g.mine()) A.play('turn'); }, think: (g, d, s) => 1.5 + g.rnd01(s) * 1.9, cpu: (g, d, s) => ['sy', g.cpuSay(s)], act(g, s, k, v) { if (k !== 'sy' || typeof v !== 'string' || !v) return; const G = g.G, t = v.slice(0, 14); G.lg.push([s, t]); g.hemit('say', s, t); if (G.lg.length >= g.n * g.LP) g.seq([['wait', s, { nx: 1 }]]); else g.go('wait', s, {}); }, demoBtn: () => '' },
  wait: { t: 1.5, out(g, d, s) { if (g.G.lg.length >= g.n * g.LP) g.go('vote', s, { v: [], ok: g.slots.slice() }); else g.go('say', g.after(s)); } },
  talk: { strict: 1, lim: 1e6, who: (g, d) => g.slots, t: g => g.TT, think: (g, d, s) => d.nx[s], cpu(g, d, s) { const el = g.simT - g.W.pt; if (el > g.TT * .5 && g.slots.every(k => g.W.o[k] !== 'h' || d.rd.includes(k)) && !d.rd.includes(s)) return ['rd']; d.nx[s] = el + 9 + Math.random() * 12; return ['sy', g.cpuSay(s)]; }, act(g, s, k, v, d) { if (k === 'rd') { if (!d.rd.includes(s)) d.rd.push(s); if (g.slots.every(q => g.W.o[q] !== 'h' || d.rd.includes(q))) g.go('vote', s, { v: [], ok: g.slots.slice() }); return; } if (k === 'sy' && g.W.o[s] !== 'h') { g.G.lg.push([s, v]); g.hemit('say', s, v); } }, out(g, d, s) { g.go('vote', s, { v: [], ok: g.slots.slice() }); }, demoBtn: () => '' },
  vote: { strict: 1, lim: 40, over: (g, d, s) => ['vt', g.cpuVote(s, d.ok)], who: (g, d) => g.slots.filter(s => !d.v.some(q => q[0] === s)), on(g) { if (g.in) A.play('turn'); }, think: (g, d, s) => 1.4 + g.rnd01(s) * 2, cpu: (g, d, s) => ['vt', g.cpuVote(s, d.ok)], act(g, s, k, v, d) { if (k !== 'vt' || v === s || !d.ok.includes(v) || d.v.some(q => q[0] === s)) return; d.v.push([s, v]); if (d.v.length < g.n) return; const T = g.tally(d); if (T.length > 1 && T.length < g.n && !d.re) { g.go('open', s, { v: d.v, c: -1, re: T }); return; } const c = T.length > 1 ? -1 : T[0]; g.go('open', s, { v: d.v, c, fin: 1, wf: c === g.G.wf ? 1 : 0 }); }, demoBtn: () => '' },
  open: { on(g, d) { A.play('drum'); d.v.forEach((q, i) => g.cue(.4 + i * .45, () => A.play('pop'))); g.cue(3, () => { A.play(d.c < 0 ? 'drop' : d.wf ? 'fan' : 'spook'); if (d.c >= 0) R.shake(.08); }); }, t: (g, d) => d.c < 0 && !d.fin ? 4.4 : 5.4, out(g, d, s) { if (d.re) { g.go('vote', s, { v: [], ok: d.re, re: 1 }); return; } if (d.c >= 0 && d.wf) { g.go('rev', g.G.wf, { v: d.v }); return; } g.end1({ w: 1, v: d.v }); } },
  rev: { strict: 1, lim: 40, over: () => ['rv', ''], on(g) { A.play('big'); if (g.mine()) A.play('turn'); }, think: 3.2, cpu(g, d, s) { const p = P[g.G.q]; return ['rv', Math.random() < [.2, .4, .6][g.lv] ? yom(p.w[g.G.mj])[0] : g.cpuSay(s)]; }, act(g, s, k, v, d) { if (k !== 'rv') return; const t = String(v || '').slice(0, 14), ok = yomi(P[g.G.q].w[g.G.mj]).includes(norm(t)); g.hemit('say', s, t || '…'); g.go('rvr', s, { ok: ok ? 1 : 0, v: d.v, t }); }, demoBtn: () => '' },
  rvr: { on(g, d) { g.cue(1.1, () => { A.play(d.ok ? 'fan' : 'ng'); H.banner(d.ok ? 'せいかい！' : 'ざんねん…', d.ok ? 'good' : 'bad', 1500); }); }, t: 2.8, out(g, d) { g.end1({ w: d.ok, rv: d.ok, v: d.v }); } },
  res: { on(g, d) { A.play(d.win.includes(g.my) ? 'win' : 'big'); if (d.win.includes(g.my)) FX.confetti(0, 2.2, 0, 40, 3, 6); d.win.forEach(s => { const q = g.tip(s); FX.pop(q[0], q[1] + .2, q[2], '+' + (d.w ? (d.rv ? 3 : 5) : 2), '#ffc21a', 1.1); }); }, t: 5.4, out: g => g.next1() },
  fin: { on: () => A.play('end'), t: 1, out: g => g.finish(g.G.pt.slice(), '') }
};
const seg = (o, k, df, L2) => '<div class="seg" data-o="' + k + '">' + L2.map(q => '<button data-v="' + q[0] + '" class="' + ((o[k] || df) === q[0] ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>';
TW.defCard({ id: 'wolf', tab: 'talk', n: 'ワードウルフ', sub: '1人だけ ちがうことば。だれだ？', cols: ['#4a3f86', '#ffb35c'], cls: Wolf, bgm: 'cardC', big: 1, all4: 1, score: v => v + '点', ctl: (t, touch, o) => o && o.m === 'v' ? [['声', 'ことばを 言わずに 話す'], [touch ? '▼' : 'クリック', '投票する']] : touch ? [['ひらがなキー', 'ひとことを 打つ'], ['▼', '投票する']] : [['ローマ字', 'ひとことを 打つ'], ['Enter', '言う'], ['クリック', '投票する']],
  opts: o => '<span>話しかた</span>' + seg(o, 'm', 't', [['t', '文字で 順番に'], ['v', '声で 自由に']]) + '<span>回数</span>' + seg(o, 'n', '3', [['1', '1回'], ['3', '3回'], ['5', '5回']]) + (o.m === 'v' ? '<span>話す時間</span>' + seg(o, 't', '120', [['60', '1分'], ['120', '2分'], ['180', '3分']]) : ''), pack: o => ({ m: o.m === 'v' ? 'v' : 't', n: ['1', '3', '5'].includes(o.n) ? o.n : '3', t: ['60', '120', '180'].includes(o.t) ? o.t : '120' }), note: o => '約' + Math.round(+(o.n || 3) * (o.m === 'v' ? (+(o.t || 120)) / 60 + 1 : 2.3)) + '分' });
TW.Wolf = Wolf; TW.WOLF_P = P;
})();
