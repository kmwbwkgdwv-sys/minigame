/* ref.js — 試合中に見る 本の(役・札の力・ルール)
 *  ・左の 本の ボタンで 出したり しまったり できる。試合は 止まらない。前に開いていた種目は つぎも 開いて はじまる
 *  ・SEC[種目](g) が [{t:見出し, rows:[[名前, 説明, 絵, 番号]], c:並べ方}] を返す。種目に無いときは ルールの文だけを出す */
(function () {
'use strict';
const TW = window.TW, { U, CD, Table } = TW, A = TW.Audio, I = TW.Input, esc = U.esc;

/* ---------- 牌の見本: '234m 55z' → 1枚の絵(m萬 p筒 s索 z字牌) ---------- */
const TL = {}, TW1 = 30, TH1 = 42;
const strip = t => {
  const G = t.split(' ').map(q => { const s = q.slice(-1); return [...q.slice(0, -1)].map(d => s === 'z' ? 26 + +d : 'mps'.indexOf(s) * 9 + +d - 1); }), n = G.reduce((a, b) => a + b.length, 0), c = document.createElement('canvas'); c.width = n * (TW1 + 1) + (G.length - 1) * 9; c.height = TH1 + 5; c.className = 'st'; const g = c.getContext('2d'); let x = 0;
  for (const q of G) { for (const k of q) { g.fillStyle = '#2aa37a'; g.beginPath(); if (g.roundRect) g.roundRect(x, 6, TW1, TH1 - 2, 5); else g.rect(x, 6, TW1, TH1 - 2); g.fill(); g.drawImage(TL[k] || (TL[k] = CD.el('j' + k, .5)), x, 0, TW1, TH1); x += TW1 + 1; } x += 9; } return c;
};
/* 役ごとの 見本の牌 */
const YS = { '平和（ピンフ）': '234m 567m 345p 678s 99p', タンヤオ: '234m 567m 345p 678s 88p', 一盃口: '223344m 567p 789s 11z', 役牌: '555z 234m 567p 678s 99s', 七対子: '22m 55m 33p 88p 44s 99s 66z', 三色同順: '345m 345p 345s 789s 22p', 一気通貫: '123p 456p 789p 234s 55m', チャンタ: '123m 789p 111z 789s 99m', 対々和: '222m 555p 888s 333z 99m', 三暗刻: '333m 666p 999s 234p 55m', 三色同刻: '444m 444p 444s 678m 22p', 三槓子: '2222m 5555p 7777s 345m 11z', 小三元: '555z 666z 77z 234m 678p', 混老頭: '111m 999m 111p 222z 99s', '混一色（ホンイツ）': '123m 456m 777m 555z 22z', 純チャン: '123m 789m 123p 789s 99p', 二盃口: '223344m 667788p 55s', '清一色（チンイツ）': '123p 345p 567p 888p 99p',
  国士無双: '19m 19p 19s 1234567z 1z', 四暗刻: '111m 444p 777s 999s 22z', 大三元: '555z 666z 777z 234m 88p', 四喜和: '111z 222z 333z 44z 234m', 字一色: '111z 222z 333z 555z 77z', 清老頭: '111m 999m 111p 999s 99p', 緑一色: '234s 234s 666s 888s 66z', 九蓮宝燈: '1112345678999m 5m', 四槓子: '1111m 5555p 8888s 3333z 22p',
  '三連刻 2翻': '444m 555m 666m 234p 88s', '一色三順 3翻': '234m 234m 234m 678p 55z', '五門斉 2翻': '234m 567p 345s 111z 55z', '大車輪 役満': '22334455667788p', '四連刻 役満': '333s 444s 555s 666s 88m', '紅孔雀 役満': '111s 555s 777s 999s 77z', '大七星 役満': '11z 22z 33z 44z 55z 66z 77z' };

const HANDS = [['ロイヤルフラッシュ', '同じマークの 10〜A', [9, 10, 11, 12, 0], 9], ['ストレートフラッシュ', '同じマークで 5つ続く', [17, 18, 19, 20, 21], 8], ['フォーカード', '同じ数字 4枚', [7, 20, 33, 46], 7], ['フルハウス', '3枚 ＋ 2枚', [12, 25, 38, 3, 16], 6], ['フラッシュ', 'マークが 5枚とも同じ', [27, 30, 33, 35, 38], 5], ['ストレート', '数字が 5つ続く', [4, 18, 32, 46, 8], 4], ['スリーカード', '同じ数字 3枚', [9, 22, 35], 3], ['ツーペア', '2枚組が 2つ', [10, 23, 4, 43], 2], ['ワンペア', '同じ数字 2枚', [0, 26], 1], ['役なし', '大きい札で くらべる', [12], 0]];
const cds = (keys, k = .5) => { const s = document.createElement('span'); s.className = 'cs'; keys.forEach(q => s.appendChild(CD.el(q, k))); return s; };

/* ---------- 種目ごとの中身 ---------- */
const SEC = {
  poker: () => [{ c: 'pk', rows: HANDS.map(q => [q[0], q[1], cds(q[2].map(c => 't' + c)), q[3]]) }],
  mj: g => TW.MJYL.filter((q, i) => i < TW.MJYL.length - 1 || !g || g.O.loc).map(q => ({ t: q[0], c: 'yk', rows: q[1].map(y => [y[0], y[1], YS[y[0]] ? strip(YS[y[0]]) : null]) })),
  junin: () => [{ c: 'cr', rows: CD.TEN.slice(1).map((q, i) => [(i + 1) + ' ' + q.n, q.d, cds(['x' + (i + 1)])]) }],
  daifu: () => [{ t: '強さ（右ほど 強い）', c: 'fl', rows: [['', '', cds([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 0, 1, 52].map(c => 't' + c))]] }, { t: 'とくべつな 出し方', c: 'cr', rows: [['8切り', '8を出すと 場が流れて、もう1回 自分の番', cds(['t7'])], ['革命', '同じ数字を 4枚 出すと、強さが <b>ぎゃく</b>になる', cds(['t2', 't15', 't28', 't41'], .5)], ['ジョーカー', 'なんの数字の かわりにも なる', cds(['t52'])], ['スペ3返し', '1枚だけの ジョーカーには ♠3が 勝つ', cds(['t2'])]] }],
  shiki: () => [{ t: '力のある札', c: 'cr', rows: [['おやすみ', 'つぎの人は 1回 休み', cds(['s0s'])], ['ぎゃく回り', '順番が 反対になる', cds(['s1r'])], ['＋2', 'つぎの人は 2枚引く。＋2か ＋4を 重ねられる', cds(['s2d'])], ['季節がえ', 'いつでも出せる。つぎの季節を えらぶ', cds(['sw'])], ['季節がえ＋4', 'いつでも出せる。季節をえらび、つぎの人は 4枚引く', cds(['sf'])]] }],
  atama: g => { const m = g && g.G.m || 'a'; return m === 'a' ? [{ t: 'たし算の 力のある札', c: 'cr', rows: Object.entries(CD.ADD).map(([k, q]) => [q.n, q.d, cds(['a' + k])]).concat([['−3・−5', '合計が へる', cds(['a-3'])]]) }] : m === 'l' ? [{ t: 'うそつき', c: 'cr', rows: [['お題のマーク', 'お題と 同じマークの札を 伏せて出す。ちがう札でも「ぜんぶ同じ」と 言いはる', cds(['l0', 'l1', 'l2'])], ['にじ', 'どのマークの かわりにも なる', cds(['lw'])], ['ビーム', '見やぶられたとき、ほかの人に 負けを おしつけられる', cds(['lb'])]] }] : [{ t: '3まい勝負', c: 'cr', rows: [['数字の札', '場の数字と 同じか、それより 大きい札を 出す', cds(['z3', 'z5'])], ['リセット', '場が 0に もどる', cds(['zr'])], ['しめい', 'つぎに出す人を えらぶ', cds(['zf'])]] }]; },
  uso: g => { const m = g ? g.cfg.opt.m : '0'; return m === '2' ? [] : [{ t: '札の種類', c: 'cr', rows: [['お題の札', '3種類。毎回 どれか1つが「お題」に なる', cds(['u0', 'u1', 'u2'])], ['福の札', 'どの お題の かわりにも なる', cds(['uw'])]].concat(m === '1' ? [['おに札', '1枚だけで出す。見やぶられると、<b>ほかの全員</b>が ひもを引く', cds(['uo'])]] : []) }]; },
  odeko: () => [{ t: '強さ（右ほど 強い）', c: 'fl', rows: [['', '', cds([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 0, 52].map(c => 't' + c))]] }, { t: 'おぼえておこう', c: 'cr', rows: [['2は ジョーカーに 勝つ', 'ジョーカーがいる 勝負では、2が いちばん強い', cds(['t1', 't52'])]] }]
};
const LAB = { poker: ['役', '役の一覧（上ほど 強い）'], mj: ['役', '役の一覧'], junin: ['札', '札の力'], shiki: ['札', '札の力'], daifu: ['強さ', '強さと 出し方'], atama: ['札', '札の力'], uso: ['札', '札と ルール'], odeko: ['強さ', '札の強さ'] };
/* いまの自分の役(光らせる番号) */
const CUR = { poker: g => { const G = g.G, h = g.in ? G.h[g.me] : [], W = g.W; if (!h.length || G.fold[g.me] || W.ph === 'deal' || W.ph === 'loan') return -1; return Math.floor(TW.pokerEval(h.concat(G.bd)) / 371293); } };

/* e の中に 一覧を作る */
const fill = (e, id, g, rules = true) => {
  const S = SEC[id] ? SEC[id](g) : [], hw = TW.HOW[id], nv = S.length > 3; e.innerHTML = ''; if (nv) { const n = document.createElement('nav'); S.forEach((q, i) => { const b = document.createElement('button'); b.textContent = q.t.replace(/（.*/, ''); b.onclick = () => { const h = e.querySelectorAll('h5')[i]; if (h) { A.play('tick'); e.scrollTop = h.offsetTop - n.offsetHeight - 4; } }; n.appendChild(b); }); e.appendChild(n); }
  for (const q of S) { if (q.t) { const h = document.createElement('h5'); h.textContent = q.t; e.appendChild(h); } const w = document.createElement('div'); w.className = 'rfs ' + (q.c || ''); for (const [n, d, pic, i] of q.rows) { const r = document.createElement('div'); r.className = 'rr'; if (i !== undefined) r.dataset.i = i; if (n) { const t = document.createElement('div'); t.innerHTML = '<b>' + n + '</b><p>' + d + '</p>'; r.appendChild(t); } if (pic) r.appendChild(pic); w.appendChild(r); } e.appendChild(w); }
  if (rules && hw) { const w = document.createElement('div'); w.className = 'rfs ru'; w.innerHTML = (S.length ? '<h5>ルール</h5>' : '') + '<p class="wn">勝利条件　' + hw.w[0] + '</p>' + hw.s.map((q,i) => '<p><i>' + (i+1) + '</i><span>' + q[1] + '</span></p>').join('') + (hw.tip && hw.tip[0] ? '<p><i>!</i><span>' + hw.tip[0] + '</span></p>' : ''); e.appendChild(w); }
};
TW.Ref = { fill, LAB };

/* ---------- 机の画面に つける ---------- */
const mem = (id, v) => { try { if (v === undefined) return localStorage.getItem('tw_ref_' + id) === '1'; localStorage.setItem('tw_ref_' + id, v ? '1' : '0'); } catch (e) { /* */ } return false; };
Object.assign(Table.prototype, {
  refInit() {
    const id = this.def.id, l = LAB[id] || ['ルール', 'ルール'], b = document.createElement('button'), e = document.createElement('div'); b.className = 'c-bk'; b.innerHTML = TW.Art.icon('book') + '<small>' + l[0] + '</small>'; b.setAttribute('aria-label', l[1]); this.ui.querySelector('.c-soc').appendChild(b); e.className = 'c-ref rf-' + id; e.innerHTML = '<header><b>' + l[1] + '</b><button aria-label="しまう">✕</button></header><div class="bd"></div>'; this.ui.appendChild(e); this.uF = e; this.uFb = b; this.rfO = false; this.rfK = null; this.rfI = -2;
    b.onclick = () => { if (this.demo) return; A.unlock(); A.play('ui'); this.refT(!this.rfO); }; e.querySelector('header button').onclick = () => { A.play('ui'); this.refT(false); }; if (mem(id)) this.refT(true, 1); else b.classList.add('hey');
  },
  refT(on, first) { this.rfO = on; this.uF.classList.toggle('on', on); this.ui.classList.toggle('rfo', on); this.ui.classList.toggle('rfo-' + this.def.id, on); this.hd.wk = ''; this.uFb.classList.toggle('on', on); this.uFb.classList.remove('hey'); if (!first) mem(this.def.id, on); },
  refTick() { if (!this.uF || !this.rfO) return; const id = this.def.id, k = id === 'atama' ? this.G.m || 'a' : id; if (this.rfK !== k) { this.rfK = k; this.rfI = -2; fill(this.uF.querySelector('.bd'), id, this); } const c = CUR[id] ? CUR[id](this) : -1; if (c !== this.rfI) { this.rfI = c; this.uF.querySelectorAll('.rr[data-i]').forEach(r => r.classList.toggle('now', +r.dataset.i === c)); } }
});
})();
