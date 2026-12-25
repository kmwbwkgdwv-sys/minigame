/* mono.js — ものさしトーク(協力)。1〜100の ひみつの数を「もの」に たとえる。ならべ役が 小さい順に ならべる
 *  G={rd, q:お題, nu:[席ごとの数], tx:{席:ことば}, ar:ならべ役, ok:点, used}   W.d.o=[えらんだ順の席] */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, TK, Table, Pen } = TW, A = TW.Audio, H = TW.HUD, { all, seg, okv } = TW.tk, norm = Pen.norm, sm = U.smooth;
/* お題|1のとき|100のとき|CPUが 知っている もの:だいたいの数 */
const Q = `つよい 生きもの|よわい|つよい|みじんこ:1,あり:6,ひよこ:12,ハムスター:20,うさぎ:27,ねこ:34,いぬ:45,さる:55,いのしし:66,わに:78,ゴリラ:85,ライオン:92,きょうりゅう:99
値段が 高い 食べもの|やすい|たかい|もやし:3,だがし:8,バナナ:15,おにぎり:22,パン:26,ハンバーガー:32,ラーメン:43,ピザ:55,おすし:64,やきにく:70,うなぎ:79,かに:86,まつたけ:95
こわい もの|こわくない|こわい|ひよこ:2,ねこ:7,かえる:20,くらやみ:38,くも:46,ちゅうしゃ:53,はち:60,かみなり:67,おばけ:76,さめ:84,じしん:93,ばくだん:98
大きい もの|ちいさい|おおきい|すな:1,こめつぶ:5,びーだま:12,りんご:22,ねこ:32,じてんしゃ:42,くるま:52,バス:62,いえ:70,がっこう:80,ふじさん:91,ちきゅう:99
はやい もの|おそい|はやい|なめくじ:1,かめ:8,あるくひと:20,じてんしゃ:38,うま:52,くるま:60,チーター:70,しんかんせん:82,ひこうき:91,ロケット:98
あつい日に 食べたい もの|いらない|ぜったい 食べたい|なべ:3,おでん:9,やきいも:15,ラーメン:28,カレー:42,サラダ:50,トマト:58,そうめん:73,すいか:85,アイス:92,かきごおり:98
学校で たのしい こと|つまらない|たのしい|テスト:3,しゅくだい:9,ちょうれい:15,そうじ:23,さんすう:34,こくご:40,ずこう:64,たいいく:73,きゅうしょく:82,やすみじかん:90,えんそく:98
あまい 食べもの|あまくない|あまい|ピーマン:2,おちゃ:8,しょくぱん:20,トマト:29,さつまいも:44,みかん:53,バナナ:61,いちご:68,プリン:80,ケーキ:88,チョコ:93,さとう:99
かたい もの|やわらかい|かたい|わたあめ:1,とうふ:7,プリン:12,まくら:20,パン:28,りんご:46,せんべい:57,つくえ:66,こおり:74,いし:85,てつ:93,ダイヤモンド:100
うるさい 音|しずか|うるさい|ありのあしおと:1,といき:7,ひそひそばなし:15,えんぴつのおと:22,はなしごえ:38,そうじき:55,あかちゃんのなきごえ:66,たいこ:74,かみなり:87,ひこうき:93,ばくはつ:99
かわいい もの|かわいくない|かわいい|どろ:3,いし:10,むかで:16,だいこん:28,かえる:42,ペンギン:68,ひよこ:77,パンダ:84,こいぬ:91,こねこ:95,あかちゃん:99
つかれる こと|らくちん|つかれる|ねる:1,てれびをみる:8,ごはん:14,おふろ:20,さんぽ:35,かいもの:44,そうじ:55,べんきょう:63,やまのぼり:83,マラソン:95,ひっこし:88
長い もの|みじかい|ながい|まつげ:4,つめ:7,えんぴつ:18,はし:25,かさ:38,ほうき:47,へび:56,はしご:65,でんしゃ:78,かわ:91,ちゅうごくのかべ:97
重い もの|かるい|おもい|はね:1,かみ:5,えんぴつ:11,りんご:22,ほん:30,すいか:42,れいぞうこ:63,ピアノ:74,くるま:83,ぞう:91,やま:99
もらって うれしい もの|いらない|うれしい|ごみ:1,いし:6,ティッシュ:16,けしごむ:27,くつした:38,おかし:55,ほん:60,ゲーム:80,じてんしゃ:86,おとしだま:93,おうち:99
ないと 困る もの|こまらない|こまる|しゃぼんだま:3,ふうせん:7,ぼうし:20,かさ:42,とけい:50,めがね:62,くつ:74,でんき:86,おかね:91,みず:99
ドキドキする こと|しない|する|はみがき:2,せんたく:7,かいもの:20,せきがえ:46,テスト:58,おばけやしき:73,はっぴょうかい:81,ジェットコースター:90,こくはく:98
むかしから ある もの|さいきん|むかしから|スマホ:6,ドローン:3,ゲームき:18,テレビ:30,でんしゃ:42,おしろ:66,おてら:74,ピラミッド:86,きょうりゅう:93,うみ:97,うちゅう:100
早起きが 必要な こと|おそくていい|早起き|よるごはん:3,ねる:6,おひるね:18,えいが:34,バイト:45,がっこう:62,ラジオたいそう:74,つり:85,にゅうよくのかわりにぱんやさん:92,ひので:97
なつかしい 味|あたらしい|なつかしい|タピオカ:16,ピザ:26,ハンバーガー:33,オムライス:52,カレー:60,だがし:76,ラムネ:80,きゅうしょく:87,おばあちゃんのごはん:97`.split('\n').map(l => { const [t, a, b, w] = l.split('|'); return { t, a, b, w: w.split(',').map(q => { const i = q.indexOf(':'); return [q.slice(0, i), +q.slice(i + 1)]; }) }; });
Q.forEach(q => { q.w = q.w.filter(w => !/にゅうよくのかわりに|ちゅうごくのかべ/.test(w[0])); });
class Mono extends TK {
  setup3() { const o = this.cfg.opt; this.N = +(o.n || 4); if (!this.G.nu) this.W.G = { rd: 0, q: 0, nu: [0, 0, 0, 0], tx: {}, ar: this.slots[Math.floor(Math.random() * this.n)], ok: 0, used: [], dg: 0 }; }
  begin() { this.next1(); }
  next1() { const G = this.G; if (G.rd >= this.N) { this.go('fin', this.slots[0]); return; } G.rd++; G.dg++; G.q = TW.pickN(Q.length, G.used, 1)[0]; G.used.push(G.q); G.ar = this.demo ? this.slots[(G.rd - 1) % this.n] : this.after(G.ar); const V = []; while (V.length < this.n) { const v = 1 + Math.floor(Math.random() * 100); if (V.every(x => Math.abs(x - v) > 2)) V.push(v); } G.nu = [0, 0, 0, 0]; this.slots.forEach((s, i) => { G.nu[s] = V[i]; }); G.tx = {}; this.go('q', G.ar); }
  sending() { return false; }
  /* 数に いちばん 近い ことば */
  cpW(s) { const G = this.G, v = G.nu[s], us = new Set(Object.values(G.tx).map(norm)), L2 = Q[G.q].w.filter(w => !us.has(norm(w[0]))).map(w => [Math.abs(w[1] - v) + U.hash(s + G.rd, w[1]) * 4, w[0]]).sort((a, b) => a[0] - b[0]); return L2[0][1]; }
  /* ことばから 数を 見つもる */
  gu(s, k) { const G = this.G; if (k === s) return G.nu[s]; const q = Q[G.q].w.find(w => norm(w[0]) === norm(G.tx[k] || '')); return (q ? q[1] : 50) + (U.hash(G.rd * 3 + k, s + 5) - .5) * [44, 24, 10][this.lv]; }
  camAim() { const W = this.W; if (this.t < 0 || !W.ph || W.ph === 'fin') return null; return this.cam4(this.kon ? 1.12 : 0); }
  tagOff() { return ['q', 'fin'].includes(this.W.ph) || this.t < .1; }
  tagAt(s) { return this.tag4(s); }
  tgP(s) { const b = this.b4(s); return [b.x, b.y + b.w * .36 + .42, b.z]; }
  badge(s) { const W = this.W; return W.ph === 'wr' ? (this.dn(s) ? 'できた！' : 'かんがえ中…') : s === this.G.ar ? '<em>ならべ役</em>' : ''; }
  focus(s) { const W = this.W; if (W.ph === 'so' && s !== W.s) return this.eyeOf(W.s); return null; }
  pose(s) { const W = this.W, d = W.d, el = this.el; if (!W.ph || W.ph === 'fin') return null; const o = this.pose4(s); if (W.ph === 'op' && el > this.oT(this.n)) { o.eye = d.p === this.n - 1 ? 'h' : d.p ? undefined : 'c'; if (d.p === this.n - 1) o.y += Math.abs(Math.sin(el * 7 + s)) * .14; } return o; }
  oT(k) { return .7 + k * 1.05; }
  cards() {
    const W = this.W, G = this.G, d = W.d, el = this.el; this.sync(); if (this.t < 0 || !W.ph || W.ph === 'fin' || W.ph === 'q') return; const O = d.o || [];
    for (const s of this.slots) { const i = this.dink(s), b = Object.assign(this.b4(s), { ink: i }), my = s === this.me && this.in; if (W.ph === 'wr') { if (my && !this.dn(s)) i.lines([String(G.nu[s])], '#e5352d'); else i.lines([this.dn(s) ? '✓' : '…'], '#b9aed2'); } else i.lines([G.tx[s] || '……'], Pen.COL[0]); if (W.ph === 'so') { const k = sm(.05, .4, el); if (!O.length) b.turn = (1 - k) * Math.PI * (el < .5 ? 1 : 0); } const n = O.indexOf(s); if (n >= 0) b.fr = '#ffc21a'; this.board3(s, b); const p = this.b4(s); if (n >= 0) this.pin('o' + s, '<b>' + (n + 1) + '</b><small>番め</small>', [p.x - p.w * .38, p.y + p.w * .34, p.z + .06], 'no1'); if (W.ph === 'op' && n >= 0 && el > this.oT(n)) { const pv = n ? G.nu[O[n - 1]] : 0; this.pin('n' + s, '<b>' + G.nu[s] + '</b>', [p.x + p.w * .34, p.y + p.w * .34, p.z + .06], n && G.nu[s] < pv ? 'ng' : 'ok'); } }
  }
  paint() {
    const G = this.G, W = this.W, d = W.d, el = this.el, me = this.me, q = Q[G.q], ar = G.ar === me && this.in, o = { r: G.rd ? '<b>' + G.rd + '</b>／' + this.N + '回<br><b>' + G.ok + '</b>点' : '' }, th = '<b class="sm">' + q.t + '</b><small>1＝' + q.a + '　100＝' + q.b + '</small>';
    if (W.ph === 'q') { if (el > .2) o.big = '<div class="iq gq"><small>お題</small><b>' + q.t + '</b><p>1＝<b>' + q.a + '</b>　⇔　100＝<b>' + q.b + '</b></p></div>'; } else if (W.ph === 'wr') { o.top = th; o.tm = d.T - el; if (this.dn(me)) o.m = this.wt1(d); else { o.m = 'あなたの数は <b>' + G.nu[me] + '</b>。ぴったりの ものは？'; o.c = 'my'; o.kana = { id: 'w' + W.pn, max: 12, ok: 'これ！', ph: '数字は 言わない', go: t => this.send('ok', t, 1) }; if (this.demo) this.dmType(this.cpW(me), el, .8, .24); } }
    else if (W.ph === 'so') { o.top = th; o.tm = d.T - el; if (ar) { o.m = '小さい順に <b>タップ</b>　（あなたは ' + G.nu[me] + '）'; o.c = 'my'; o.tg = s => !d.o.includes(s); o.ton = s => this.send('pk', s, 1); o.tl = d.o.length + 1 + '番め'; const B = []; if (!d.o.includes(me)) B.push({ k: 'me', h: '自分は<br>ここ', c: 'yel' }); if (d.o.length) B.push({ k: 'bk', h: 'もどす' }); o.B = B; o.on = k => this.send(k === 'me' ? 'pk' : 'bk', k === 'me' ? me : 0, 1); } else o.m = this.e1(W.s) + ' が 小さい順に ならべています'; }
    else if (W.ph === 'op') { o.top = th; if (el > this.oT(this.n)) { o.top = ''; o.big = '<div class="wr"><b class="' + (d.p === this.n - 1 ? '' : d.p ? 'md' : 'wf') + '">' + (d.p === this.n - 1 ? 'かんぺき！' : d.p ? 'おしい！' : 'バラバラ…') + '<i>＋' + d.pt + '点</i></b></div>'; } else o.m = '数字を 開けていきます…'; } this.ui2(o); this.mePl(this.ip && this.t > 0 ? 'みんなで<b>' + G.ok + '点</b>' : '');
  }
}
Mono.PH = {
  q: { on: () => A.play('taiko'), t: 3.4, out(g, d, s) { const at = g.ats(5, 13); if (g.demo) at[g.me] = 5; g.go('wr', s, { nd: g.slots.slice(), dn: [], at, T: 60 }); } },
  wr: all({ cpu: (g, d, s) => g.cpW(s), over: () => 'ひみつ', take(g, s, v) { if (typeof v !== 'string' || !v.trim()) return false; g.G.tx[s] = v.replace(/[<>&0-9０-９]/g, '').slice(0, 13) || 'ひみつ'; return true; }, next: g => g.go('so', g.G.ar, { o: [], T: 60 }) }),
  so: { strict: 1, lim: (g, d) => d.T, on(g) { A.play('whoosh'); if (g.mine()) A.play('turn'); }, think: (g, d) => 1.6 + g.rnd01(3) * .8 + d.o.length * 1.1, over: (g, d, s) => ['pk', g.slots.find(k => !d.o.includes(k))], cpu(g, d, s) { const L2 = g.slots.filter(k => !d.o.includes(k)).sort((a, b) => g.gu(s, a) - g.gu(s, b)); return ['pk', L2[0]]; }, act(g, s, k, v, d) { if (k === 'bk') { d.o.pop(); return; } if (k !== 'pk' || !g.slots.includes(v) || d.o.includes(v)) return; d.o.push(v); g.hemit('pk', d.o.length); if (d.o.length === g.n - 1) d.o.push(g.slots.find(q => !d.o.includes(q))); if (d.o.length >= g.n) { const V = d.o.map(q => g.G.nu[q]); let p = 0; for (let i = 1; i < V.length; i++) if (V[i] > V[i - 1]) p++; const pt = p + (p === g.n - 1 ? 2 : 0); g.go('op', s, { o: d.o, p, pt }); } }, demoEl: (g, a) => a[1] === g.me ? g.uA.querySelector('button') : (g.tgE || []).find(b => +b.dataset.s === a[1]) },
  op: { on(g, d) { d.o.forEach((s, i) => g.cue(g.oT(i), () => A.play(i && g.G.nu[s] < g.G.nu[d.o[i - 1]] ? 'ng' : 'up'))); g.cue(g.oT(g.n), () => { A.play(d.p === g.n - 1 ? 'fan' : d.p ? 'coin' : 'drop'); if (d.p === g.n - 1) FX.confetti(0, 2.2, 0, 44, 3, 6); }); }, t: g => g.oT(g.n) + 3.2, out(g, d) { g.G.ok += d.pt; g.next1(); } },
  fin: { on: () => A.play('end'), t: 1, out(g) { const mx = g.N * (g.n + 1), k = g.G.ok / mx, v = [0, 1, 2, 3].map(s => g.slots.includes(s) ? g.G.ok : 0); g.finish(v, mx + '点中 ' + g.G.ok + '点！ ' + (k >= .9 ? '心が 通じあってる！' : k >= .65 ? 'いい感じ！' : k >= .4 ? 'まずまず' : 'ものさしが バラバラ')); } }
};
Mono.prototype.hon_pk = function () { A.play('pop'); };
TW.defCard({ id: 'mono', tab: 'talk', n: 'ものさしトーク', sub: '1〜100を ものに たとえて ならべる', cols: ['#2b6fc0', '#ffe9a8'], cls: Mono, bgm: 'cardA', big: 1, coop: 1, score: v => v + '点', ctl: (t, touch) => [[touch ? 'ひらがなキー' : 'キーボード', '数を ものに たとえる'], ['▼名前', '小さい順に えらぶ']],
  opts: o => '<span>回数</span>' + seg(o, 'n', '4', [['3', '3回'], ['4', '4回'], ['8', '8回']]), pack: o => ({ n: okv(o, 'n', '4', ['3', '4', '8']) }), note: o => '約' + Math.round(+(o.n || 4) * 1.2) + '分' });
})();
