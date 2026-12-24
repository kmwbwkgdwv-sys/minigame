/* deck.js — カードの絵
 *  絵は canvas に その場で描く。同じ絵を 机の上のカード(3D)と 手札(画面の下)の 両方に使う。
 *  CD.tex(key) … 3D用   CD.el(key) … 手札用の <canvas>
 *  key の頭文字: t=トランプ s=四季 x=十人札 a=たし算 l=うそつき z=3まい勝負 f=くだもの m=絵あわせ b=うら */
(function () {
'use strict';
const TW = window.TW, { U, R } = TW;
const CD = TW.CD = {}, W = 192, H = 268, TAU = Math.PI * 2;
CD.W = W; CD.H = H; CD.RATIO = H / W;
const INK = '#2a2033', PAPER = '#fffdf6', EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const font = (px, w = 900) => w + ' ' + px + 'px ' + R.FONT;

/* ---------- 部品 ---------- */
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const base = (g, c = PAPER, edge = '#d8cdbb') => { g.clearRect(0, 0, W, H); rr(g, 1, 1, W - 2, H - 2, 17); g.fillStyle = c; g.fill(); g.lineWidth = 3; g.strokeStyle = edge; g.stroke(); };
const txt = (g, t, x, y, px, c, o, ow) => { g.font = font(px); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (o) { g.strokeStyle = o; g.lineWidth = ow || px * .2; g.strokeText(t, x, y); } g.fillStyle = c; g.fillText(t, x, y); };
/* 幅におさまるように よこを縮める */
const fit = (g, t, x, y, px, c, mw, o) => { g.save(); g.font = font(px); const w = g.measureText(t).width; g.translate(x, y); if (w > mw) g.scale(mw / w, 1); txt(g, t, 0, 0, px, c, o); g.restore(); };
const emo = (g, e, x, y, px) => { g.font = px + 'px ' + EMO; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(e, x, y); };
const dot = (g, x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = c; g.fill(); };
const poly = (g, P, c) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } };
const at = (g, x, y, s, f, rot = 0) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(s, s); f(); g.restore(); };

/* トランプのマーク(1辺およそ1の大きさ) */
const SUIT = {
  0: g => { g.beginPath(); g.moveTo(0, -.52); g.bezierCurveTo(.1, -.3, .5, -.12, .5, .14); g.bezierCurveTo(.5, .4, .18, .42, .06, .22); g.bezierCurveTo(.07, .36, .12, .46, .2, .52); g.lineTo(-.2, .52); g.bezierCurveTo(-.12, .46, -.07, .36, -.06, .22); g.bezierCurveTo(-.18, .42, -.5, .4, -.5, .14); g.bezierCurveTo(-.5, -.12, -.1, -.3, 0, -.52); g.fill(); },
  1: g => { g.beginPath(); g.moveTo(0, .52); g.bezierCurveTo(-.12, .3, -.52, .08, -.52, -.2); g.bezierCurveTo(-.52, -.54, -.12, -.58, 0, -.24); g.bezierCurveTo(.12, -.58, .52, -.54, .52, -.2); g.bezierCurveTo(.52, .08, .12, .3, 0, .52); g.fill(); },
  2: g => { g.beginPath(); g.moveTo(0, -.54); g.quadraticCurveTo(.16, -.2, .4, 0); g.quadraticCurveTo(.16, .2, 0, .54); g.quadraticCurveTo(-.16, .2, -.4, 0); g.quadraticCurveTo(-.16, -.2, 0, -.54); g.fill(); },
  3: g => { for (const [x, y] of [[0, -.26], [-.27, .1], [.27, .1]]) { g.beginPath(); g.arc(x, y, .245, 0, TAU); g.fill(); } g.beginPath(); g.moveTo(-.04, -.1); g.lineTo(.04, -.1); g.bezierCurveTo(.05, .3, .1, .44, .2, .52); g.lineTo(-.2, .52); g.bezierCurveTo(-.1, .44, -.05, .3, -.04, -.1); g.fill(); }
};
const suit = CD.suit = (g, k, x, y, s, c) => { g.fillStyle = c; at(g, x, y, s, () => SUIT[k](g)); };
const RANK = CD.RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SC = ['#2a2440', '#d8232f', '#d8232f', '#2a2440'];
const FACE = { 10: '🦊', 11: '🐱', 12: '🐻' };

/* ---------- トランプ ---------- */
const drawT = (g, id) => {
  if (id >= 52) { /* ジョーカー */
    base(g, '#fffdf6'); g.save(); rr(g, 10, 10, W - 20, H - 20, 12); g.clip(); const c = id === 52 ? ['#7a3fc4', '#ffc21a'] : ['#2f8f8b', '#ff6f61']; for (let i = -4; i < 9; i++) poly(g, [[i * 44, 0], [i * 44 + 22, 0], [i * 44 - 90, H], [i * 44 - 112, H]], i % 2 ? c[0] + '22' : c[1] + '33'); g.restore();
    [...'JOKER'].forEach((q, i) => txt(g, q, 28, 34 + i * 29, 30, id === 52 ? '#7a3fc4' : '#e5352d')); dot(g, 112, 138, 58, id === 52 ? '#7a3fc4' : '#e5352d'); emo(g, '👹', 112, 142, 84); poly(g, [[62, 96], [86, 44], [112, 84], [138, 44], [162, 96]], '#ffc21a'); for (const [x, y] of [[86, 42], [138, 42], [112, 80]]) dot(g, x, y, 9, '#e5352d'); fit(g, 'ジョーカー', 112, 236, 26, INK, 140); return;
  }
  const s = id / 13 | 0, r = id % 13, c = SC[s]; base(g); fit(g, RANK[r], 37, 42, r === 9 ? 60 : 66, c, 60); suit(g, s, 37, 98, 44, c);
  if (FACE[r]) { rr(g, 68, 26, 108, 216, 10); g.fillStyle = s === 1 || s === 2 ? '#ffe9e2' : '#e8e6f6'; g.fill(); g.lineWidth = 3; g.strokeStyle = c; g.stroke(); g.save(); rr(g, 68, 26, 108, 216, 10); g.clip(); for (let i = 0; i < 6; i++) { g.fillStyle = c + '18'; g.fillRect(68, 26 + i * 40, 108, 20); } g.restore(); suit(g, s, 122, 196, 66, c); dot(g, 122, 112, 46, '#ffffff'); emo(g, FACE[r], 122, 116, 74); if (r > 10) { poly(g, [[92, 74], [96, 44], [110, 60], [122, 38], [134, 60], [148, 44], [152, 74]], '#ffc21a'); dot(g, 122, 38, 5, '#e5352d'); } }
  else if (!r) { g.strokeStyle = c + '55'; g.lineWidth = 4; g.beginPath(); g.arc(116, 150, 66, 0, TAU); g.stroke(); suit(g, s, 116, 152, 104, c); }
  else { suit(g, s, 122, 160, 92, c); g.globalAlpha = .16; g.fillStyle = c; g.globalAlpha = 1; }
  g.save(); g.translate(W - 26, H - 26); g.rotate(Math.PI); if (!FACE[r]) fit(g, RANK[r], 0, 0, 34, c, 34); g.restore();
};

/* ---------- 四季(いろ・すうじ合わせ) ---------- */
const SEA = CD.SEA = [{ n: '春', c: '#ff5f9e', d: '#d93c7c', l: '#ffd6e6' }, { n: '夏', c: '#18b06b', d: '#0c8650', l: '#c9f5de' }, { n: '秋', c: '#ff8f1f', d: '#d26a00', l: '#ffe2bd' }, { n: '冬', c: '#2f7cf6', d: '#1c57bd', l: '#d3e4ff' }];
const MOT = [
  g => { for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * TAU / 5); g.beginPath(); g.moveTo(0, -.08); g.bezierCurveTo(-.3, -.2, -.24, -.56, -.07, -.54); g.lineTo(0, -.45); g.lineTo(.07, -.54); g.bezierCurveTo(.24, -.56, .3, -.2, 0, -.08); g.fill(); g.restore(); } },
  g => { g.beginPath(); g.arc(0, 0, .5, 0, Math.PI); g.closePath(); g.fill(); const f = g.fillStyle; g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(0, 0, .41, 0, Math.PI); g.closePath(); g.fill(); g.fillStyle = '#ff5a5a'; g.beginPath(); g.arc(0, 0, .35, 0, Math.PI); g.closePath(); g.fill(); g.fillStyle = INK; for (const [x, y] of [[-.18, .1], [0, .2], [.18, .1]]) { g.beginPath(); g.ellipse(x, y, .025, .045, 0, 0, TAU); g.fill(); } g.fillStyle = f; },
  g => { g.beginPath(); const P = [[0, -.55], [.1, -.28], [.34, -.42], [.28, -.12], [.55, -.08], [.3, .12], [.36, .3], [.08, .24], [.04, .55], [-.04, .55], [-.08, .24], [-.36, .3], [-.3, .12], [-.55, -.08], [-.28, -.12], [-.34, -.42], [-.1, -.28]]; P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); },
  g => { g.strokeStyle = g.fillStyle; g.lineWidth = .085; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -.5); g.moveTo(-.14, -.45); g.lineTo(0, -.3); g.lineTo(.14, -.45); g.stroke(); g.restore(); } }
];
const mot = CD.mot = (g, k, x, y, s, c, rot = 0) => { g.fillStyle = c; at(g, x, y, s, () => MOT[k](g), rot); };
const wheel = (g, x, y, r) => { for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, i * TAU / 4 - Math.PI / 2, (i + 1) * TAU / 4 - Math.PI / 2); g.closePath(); g.fillStyle = SEA[i].c; g.fill(); const a = (i + .5) * TAU / 4 - Math.PI / 2; mot(g, i, x + Math.cos(a) * r * .56, y + Math.sin(a) * r * .56, r * .5, '#ffffff'); } g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
const arrows = (g, x, y, s, c) => at(g, x, y, s, () => { g.strokeStyle = c; g.lineWidth = .15; g.lineCap = 'butt'; for (const k of [0, 1]) { g.save(); g.rotate(k * Math.PI); g.beginPath(); g.arc(0, 0, .34, -2.7, -.35); g.stroke(); poly(g, [[.2, -.2], [.5, -.24], [.38, .06]], c); g.restore(); } });
const ACT = { s: ['おやすみ', '💤'], r: ['ぎゃく回り', ''], d: ['＋2', ''] };
const drawS = (g, k) => {
  if (k === 'w' || k === 'f') { base(g, '#33284f', '#191230'); g.save(); rr(g, 9, 9, W - 18, H - 18, 12); g.lineWidth = 5; g.strokeStyle = '#ffc21a'; g.stroke(); g.restore(); wheel(g, W / 2, k === 'f' ? 118 : 128, 66); if (k === 'f') { txt(g, '＋4', W / 2, 212, 62, '#ffffff', INK, 12); txt(g, '＋4', 38, 40, 32, '#ffffff', INK, 7); } else { fit(g, '季節がえ', W / 2, 224, 34, '#ffffff', 160); at(g, 36, 38, 1, () => wheel(g, 0, 0, 20)); } return; }
  const s = +k[0], v = k.slice(1), q = SEA[s]; base(g, q.c, q.d); g.save(); rr(g, 4, 4, W - 8, H - 8, 14); g.clip(); g.globalAlpha = s === 1 ? .28 : .2; mot(g, s, 160, 226, 150, '#ffffff', .3); mot(g, s, 20, 130, 80, '#ffffff', -.4); g.restore();
  rr(g, 46, 62, 122, 138, 26); g.fillStyle = '#ffffff'; g.fill(); const num = v >= '0' && v <= '9';
  if (num) { txt(g, v, 107, 134, 108, q.d); if (v === '6' || v === '9') { g.fillStyle = q.d; g.fillRect(82, 184, 50, 6); } txt(g, v, 32, 40, 54, '#ffffff', q.d, 10); }
  else if (v === 's') { emo(g, '💤', 107, 122, 84); fit(g, 'おやすみ', 107, 180, 24, q.d, 112); emo(g, '💤', 32, 38, 40); }
  else if (v === 'r') { arrows(g, 107, 118, 104, q.d); fit(g, 'ぎゃく回り', 107, 180, 24, q.d, 112); arrows(g, 32, 38, 50, '#ffffff'); }
  else { txt(g, '＋2', 104, 124, 80, q.d); fit(g, '2まい引く', 107, 180, 24, q.d, 112); txt(g, '＋2', 36, 40, 38, '#ffffff', q.d, 8); }
  mot(g, s, 160, 34, 38, '#ffffff'); txt(g, q.n, 34, 234, 44, '#ffffff', q.d, 9); mot(g, s, 150, 232, 40, '#ffffff');
};

/* ---------- 十人札(1〜10 の 役の札) ---------- */
const TEN = CD.TEN = [null,
  { n: 'いたずらざる', sh: '2枚目で 大さわぎ', c: '#c9812f', l: '#ffedd0', d: '1枚目は 何も起きない。場に <b>2枚目</b>が出ると「おとのさま」と同じ力になる' },
  { n: '見はり番', sh: '手札を 言い当てる', c: '#3f63b8', l: '#dbe6ff', d: 'だれかの手札を <b>言い当てる</b>と、その人は 脱落' },
  { n: 'うらない師', sh: '手札を のぞく', c: '#7d48c0', l: '#ecdcff', d: 'だれか1人の 手札を <b>こっそり見る</b>' },
  { n: 'おまもり巫女', sh: '次の番まで 無敵', c: '#d9445f', l: '#ffdfe4', d: '次の自分の番まで <b>だれの力も 受けない</b>' },
  { n: 'かぜの鬼', sh: '1枚 落とさせる', c: '#4d8a4a', l: '#dcf3d6', d: '相手に 1枚引かせ、2枚のうち <b>どちらか1枚を 見ないで捨てさせる</b>' },
  { n: 'すもう取り', sh: '数字で 勝負', c: '#b5532a', l: '#ffe0cf', d: '相手と 手札を見せ合い、<b>数字の小さい方が 脱落</b>。同じなら 2人とも脱落' },
  { n: 'ものしり博士', sh: '次は 3枚から選ぶ', c: '#1f827f', l: '#d2f3f0', d: '次の番は 山札から <b>3枚引いて 1枚えらべる</b>' },
  { n: 'きつねの面', sh: '手札を 取りかえる', c: '#e2701f', l: '#ffe4cc', d: 'だれかと <b>手札を 交換</b>する' },
  { n: 'おとのさま', sh: '2枚見て 1枚捨てさせる', c: '#a8841a', l: '#fff1bf', d: '相手に 1枚引かせて <b>2枚とも公開</b>。どちらを捨てるか 自分が決める' },
  { n: 'まつりの神様', sh: '出せない 最強の札', c: '#d21f4f', l: '#ffd9e6', d: '<b>自分では 出せない</b>。捨てさせられても 1回だけ復活できる（おとのさまに 見つかると 脱落）' }
];
/* 役の絵。中心 (0,0)、だいたい ±60 */
const PIC = {
  1: g => { dot(g, -44, -8, 17, '#a86a2a'); dot(g, 44, -8, 17, '#a86a2a'); dot(g, -44, -8, 9, '#f3c99a'); dot(g, 44, -8, 9, '#f3c99a'); dot(g, 0, -6, 44, '#a86a2a'); g.fillStyle = '#f6d3a8'; g.beginPath(); g.ellipse(-14, -8, 18, 20, 0, 0, TAU); g.ellipse(14, -8, 18, 20, 0, 0, TAU); g.ellipse(0, 16, 28, 19, 0, 0, TAU); g.fill(); dot(g, -13, -8, 6, INK); dot(g, 13, -8, 6, INK); dot(g, -11, -11, 2, '#fff'); dot(g, 15, -11, 2, '#fff'); g.fillStyle = '#d8232f'; g.beginPath(); g.arc(0, 16, 15, .1, Math.PI - .1); g.fill(); g.fillStyle = '#ff8fa0'; g.beginPath(); g.ellipse(5, 27, 7, 10, .2, 0, TAU); g.fill(); emo(g, '🍌', 48, 40, 36); },
  2: g => { poly(g, [[-4, 6], [66, -58], [76, 30]], 'rgba(255,214,70,.55)'); dot(g, -16, 0, 34, '#ffd9b0'); poly(g, [[-56, -14], [-46, -46], [14, -46], [24, -14]], '#3f63b8'); g.fillStyle = '#2a4488'; g.fillRect(-60, -18, 88, 10); dot(g, -16, -32, 8, '#ffc21a'); dot(g, -26, 0, 5, INK); dot(g, -4, 0, 5, INK); g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(-28, 18); g.lineTo(-4, 16); g.stroke(); poly(g, [[-52, 60], [-44, 34], [12, 34], [20, 60]], '#3f63b8'); g.save(); g.translate(20, 14); g.rotate(-.35); rr(g, -8, -10, 34, 20, 5); g.fillStyle = '#4a4458'; g.fill(); g.fillStyle = '#ffe27a'; g.fillRect(24, -13, 9, 26); g.restore(); },
  3: g => { poly(g, [[-54, 60], [-40, -6], [0, -60], [40, -6], [54, 60]], '#6b3bb0'); dot(g, 0, -10, 25, '#ffd9b0'); g.fillStyle = '#6b3bb0'; g.beginPath(); g.arc(0, -14, 28, Math.PI, TAU); g.fill(); dot(g, 0, -34, 7, '#ffc21a'); g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.arc(-10, -6, 6, .2, Math.PI - .2); g.stroke(); g.beginPath(); g.arc(10, -6, 6, .2, Math.PI - .2); g.stroke(); dot(g, 0, 36, 26, '#a9e4ff'); dot(g, -8, 28, 9, '#ffffff'); poly(g, [[-20, 64], [-14, 56], [14, 56], [20, 64]], '#ffc21a'); },
  4: g => { rr(g, -34, -36, 68, 92, 12); g.fillStyle = '#e5455f'; g.fill(); g.strokeStyle = '#ffc21a'; g.lineWidth = 5; g.stroke(); rr(g, -17, -12, 34, 56, 5); g.fillStyle = '#fff7e2'; g.fill(); txt(g, '守', 0, 16, 32, '#d8232f'); g.strokeStyle = '#ffc21a'; g.lineWidth = 6; g.beginPath(); g.arc(0, -46, 12, 0, TAU); g.stroke(); dot(g, -22, -30, 8, '#ffc21a'); dot(g, 22, -30, 8, '#ffc21a'); for (const [x, y, s] of [[-52, -20, 12], [54, 6, 14], [-50, 40, 10], [44, -48, 10]]) poly(g, [[x, y - s], [x + s * .3, y - s * .3], [x + s, y], [x + s * .3, y + s * .3], [x, y + s], [x - s * .3, y + s * .3], [x - s, y], [x - s * .3, y - s * .3]], '#ff9fb0'); },
  5: g => { poly(g, [[-34, -30], [-26, -64], [-12, -36]], '#fff0c2'); poly(g, [[34, -30], [26, -64], [12, -36]], '#fff0c2'); dot(g, 0, -2, 42, '#6fbf62'); for (const x of [-26, 0, 26]) dot(g, x, -36, 13, '#3b2a4a'); g.strokeStyle = INK; g.lineWidth = 5; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 24, -8); g.lineTo(k * 10, -2); g.lineTo(k * 24, 4); g.stroke(); } dot(g, 0, 8, 9, '#ff6a5a'); g.fillStyle = '#8a2438'; g.beginPath(); g.ellipse(0, 26, 13, 9, 0, 0, TAU); g.fill(); g.strokeStyle = '#8fd8ff'; g.lineWidth = 5; for (const [x, y] of [[-30, 46], [0, 54], [32, 46]]) { g.beginPath(); g.arc(x, y, 9, Math.PI, 0); g.arc(x + 14, y, 5, Math.PI, 0, true); g.stroke(); } },
  6: g => { g.fillStyle = '#f0b98a'; g.beginPath(); g.ellipse(0, 26, 52, 38, 0, 0, TAU); g.fill(); dot(g, -46, 16, 16, '#f0b98a'); dot(g, 46, 16, 16, '#f0b98a'); g.fillStyle = '#d8232f'; g.fillRect(-46, 38, 92, 13); poly(g, [[-13, 40], [13, 40], [8, 66], [-8, 66]], '#d8232f'); dot(g, 0, -18, 31, '#f7c79c'); g.fillStyle = INK; g.beginPath(); g.arc(0, -26, 31, Math.PI, TAU); g.fill(); g.beginPath(); g.ellipse(0, -56, 13, 8, 0, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 20, -22); g.lineTo(k * 8, -16); g.stroke(); dot(g, k * 13, -9, 4.5, INK); dot(g, k * 22, 0, 6, '#ff9a8a'); } g.beginPath(); g.moveTo(-8, 4); g.lineTo(8, 4); g.stroke(); },
  7: g => { dot(g, 0, 4, 46, '#9a6b46'); g.fillStyle = '#f3dcb8'; g.beginPath(); g.ellipse(0, 22, 28, 28, 0, 0, TAU); g.fill(); for (const k of [-1, 1]) { poly(g, [[k * 40, -20], [k * 34, -52], [k * 12, -34]], '#9a6b46'); dot(g, k * 18, -10, 18, '#ffffff'); g.strokeStyle = '#ffc21a'; g.lineWidth = 5; g.beginPath(); g.arc(k * 18, -10, 18, 0, TAU); g.stroke(); dot(g, k * 16, -9, 8, INK); dot(g, k * 14, -12, 3, '#fff'); } poly(g, [[-7, 0], [7, 0], [0, 14]], '#ff9a2e'); poly(g, [[-40, -44], [0, -62], [40, -44], [0, -28]], '#2a2440'); g.strokeStyle = '#ffc21a'; g.lineWidth = 3; g.beginPath(); g.moveTo(26, -48); g.lineTo(38, -24); g.stroke(); rr(g, -36, 42, 72, 20, 4); g.fillStyle = '#1f827f'; g.fill(); g.fillStyle = '#ffffff'; g.fillRect(-3, 42, 6, 20); },
  8: g => { poly(g, [[-46, -58], [-10, -30], [10, -30], [46, -58], [42, 0], [16, 44], [0, 56], [-16, 44], [-42, 0]], '#fffaf2'); g.lineWidth = 4; g.strokeStyle = '#e2701f'; g.stroke(); for (const k of [-1, 1]) { poly(g, [[k * 40, -46], [k * 18, -28], [k * 34, -14]], '#e5352d'); g.strokeStyle = '#e5352d'; g.lineWidth = 6; g.beginPath(); g.moveTo(k * 32, -6); g.quadraticCurveTo(k * 20, -14, k * 10, 0); g.stroke(); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(k * 12, 26); g.lineTo(k * 40, 20); g.moveTo(k * 12, 32); g.lineTo(k * 38, 34); g.stroke(); } dot(g, 0, 40, 8, INK); poly(g, [[0, -28], [7, -12], [0, 0], [-7, -12]], '#e5352d'); },
  9: g => { poly(g, [[-52, 62], [-44, 14], [44, 14], [52, 62]], '#a8841a'); poly(g, [[-18, 14], [0, 40], [18, 14]], '#fff7e2'); dot(g, 0, -12, 32, '#ffdcb8'); g.fillStyle = INK; g.beginPath(); g.arc(0, -18, 33, Math.PI, TAU); g.fill(); rr(g, -9, -68, 18, 34, 8); g.fill(); g.fillStyle = '#ffdcb8'; g.beginPath(); g.ellipse(0, -14, 26, 16, 0, Math.PI, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 20, -18); g.lineTo(k * 8, -18); g.stroke(); dot(g, k * 12, -8, 4, INK); g.beginPath(); g.moveTo(0, 5); g.quadraticCurveTo(k * 12, 2, k * 18, 10); g.stroke(); } g.save(); g.translate(48, 26); g.rotate(.35); g.beginPath(); g.moveTo(0, 26); g.arc(0, 26, 46, -2.1, -1.04); g.closePath(); g.fillStyle = '#e5352d'; g.fill(); dot(g, 0, -4, 8, '#ffc21a'); g.restore(); },
  10: g => { for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * TAU / 12); poly(g, [[-7, -44], [0, -70], [7, -44]], i % 2 ? '#ffc21a' : '#ff8a3d'); g.restore(); } dot(g, 0, 0, 46, '#ffe07a'); dot(g, 0, 0, 38, '#fff6d0'); g.strokeStyle = INK; g.lineWidth = 5; for (const k of [-1, 1]) { g.beginPath(); g.arc(k * 15, -2, 8, Math.PI + .2, TAU - .2); g.stroke(); dot(g, k * 25, 10, 7, '#ff9aa8'); } g.beginPath(); g.arc(0, 6, 12, .3, Math.PI - .3); g.stroke(); dot(g, 0, -22, 5, '#e5352d'); }
};
const drawX = (g, v) => {
  const q = TEN[v]; base(g, q.l, q.c); g.save(); rr(g, 3, 3, W - 6, H - 6, 15); g.clip(); g.fillStyle = q.c; g.fillRect(0, H - 62, W, 62); g.globalAlpha = .16; for (let i = 0; i < 16; i++) { g.save(); g.translate(108, 116); g.rotate(i * TAU / 16); poly(g, [[-10, 0], [10, 0], [24, 220], [-24, 220]], i % 2 ? q.c : 'rgba(0,0,0,0)'); g.restore(); } g.restore(); rr(g, 3, 3, W - 6, H - 6, 15); g.lineWidth = 6; g.strokeStyle = q.c; g.stroke();
  at(g, 112, 122, 1.02, () => PIC[v](g)); dot(g, 36, 38, 31, q.c); g.lineWidth = 4; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(36, 38, 27, 0, TAU); g.stroke(); fit(g, String(v), 36, 40, v > 9 ? 38 : 44, '#ffffff', 44);
  fit(g, q.n, W / 2, H - 42, 30, '#ffffff', 170); fit(g, q.sh, W / 2, H - 16, 19, '#ffffff', 172);
};

/* ---------- あたまパンパン: たし算 ---------- */
const ADD = CD.ADD = {
  p: { n: 'パス', d: '合計は そのまま', c: '#7a6cf0' }, r: { n: 'ぎゃく回り', d: '順番が 反対になる', c: '#1f9e98' }, m: { n: 'しめい', d: '次に出す人を 自分がえらぶ', c: '#e0559a' }, w: { n: '2枚出せ', d: '次の人は 2枚 出さないといけない', c: '#d8432f' }, j: { n: 'ぴったり', d: '合計が 目標の数 ぴったりになる', c: '#e09a12' }, x: { n: '2倍', d: '合計が 2倍になる', c: '#3b4a63' }, g: { n: 'めもり＋5', d: '目標の数が 5ふえる', c: '#3a8f4a' }
};
const balloon = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r * .92, r, 0, 0, TAU); g.fill(); poly(g, [[x - r * .16, y + r * 1.18], [x + r * .16, y + r * 1.18], [x, y + r * .94]], c); g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + r * 1.18); g.quadraticCurveTo(x + 12, y + r * 1.45, x - 4, y + r * 1.75); g.stroke(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(x - r * .36, y - r * .42, r * .16, r * .26, .5, 0, TAU); g.fill(); };
const drawA = (g, k) => {
  if (/^-?\d+$/.test(k)) { const v = +k, neg = v < 0, c = neg ? '#2f8bd8' : ['', '#4caf50', '#4caf50', '#8bbf2e', '#c4b11e', '#eaa11e', '#f0851e', '#ee6a24', '#e54a2d', '#d32f2f'][v] || '#d32f2f'; base(g, '#f6f1ff', '#4b3a86'); g.save(); rr(g, 3, 3, W - 6, H - 6, 15); g.clip(); g.fillStyle = '#4b3a86'; g.fillRect(0, 0, 14, H); g.fillRect(W - 14, 0, 14, H); g.restore(); balloon(g, 104, 120, neg ? 52 : 46 + Math.min(9, v) * 3, c); txt(g, String(Math.abs(v)), 104, 122, 84, '#ffffff', INK, 12); if (neg) { g.fillStyle = '#ffffff'; g.strokeStyle = INK; } txt(g, neg ? '−' + -v : '＋' + v, neg ? 46 : 46, 38, 44, neg ? '#1c62a5' : INK); if (neg) fit(g, 'へらす', W / 2 + 6, 240, 28, '#1c62a5', 120); return; }
  const q = ADD[k]; base(g, q.c, '#2a1f56'); rr(g, 24, 56, W - 48, 136, 22); g.fillStyle = '#ffffff'; g.fill(); const x = W / 2, y = 124;
  if (k === 'p') { for (const d of [-22, 22]) { g.fillStyle = q.c; g.fillRect(x + d - 11, y - 38, 22, 76); } } else if (k === 'r') arrows(g, x, y, 118, q.c); else if (k === 'm') { dot(g, x, y, 46, q.c); dot(g, x, y, 34, '#ffffff'); dot(g, x, y, 22, q.c); dot(g, x, y, 9, '#ffffff'); } else if (k === 'w') { for (const [d, r] of [[-20, -.22], [20, .16]]) { g.save(); g.translate(x + d, y); g.rotate(r); rr(g, -26, -38, 52, 76, 8); g.fillStyle = q.c; g.fill(); g.lineWidth = 5; g.strokeStyle = '#ffffff'; g.stroke(); g.restore(); } txt(g, '2', x + 20, y, 46, '#ffffff'); } else if (k === 'j') { txt(g, '＝', x, y, 104, q.c); } else if (k === 'x') txt(g, '×2', x, y, 76, q.c); else { g.strokeStyle = q.c; g.lineWidth = 9; g.beginPath(); g.arc(x, y + 22, 46, Math.PI, TAU); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(x, y + 22); g.lineTo(x + 26, y - 14); g.stroke(); txt(g, '＋5', x, y + 46, 34, q.c); }
  fit(g, q.n, W / 2, 228, 38, '#ffffff', 168); fit(g, q.n, W / 2, 32, 26, '#ffffff', 150);
};
/* ---------- あたまパンパン: うそつき ---------- */
const LIE = CD.LIE = { 0: { n: 'まる', c: '#e5452f' }, 1: { n: 'さんかく', c: '#2f7cf6' }, 2: { n: 'しかく', c: '#1fa367' }, w: { n: 'にじ', c: '#8a4fd8' }, b: { n: 'ビーム', c: '#e09a12' } };
const shape = CD.shape = (g, k, x, y, s, c) => { g.fillStyle = c; if (k === '0' || k === 0) { g.beginPath(); g.arc(x, y, s * .5, 0, TAU); g.arc(x, y, s * .27, 0, TAU, true); g.fill(); } else if (k === '1' || k === 1) { g.lineJoin = 'round'; g.lineWidth = s * .2; g.strokeStyle = c; poly(g, [[x, y - s * .38], [x + s * .42, y + s * .34], [x - s * .42, y + s * .34]]); g.stroke(); } else { g.lineJoin = 'round'; g.lineWidth = s * .2; g.strokeStyle = c; g.strokeRect(x - s * .36, y - s * .36, s * .72, s * .72); } };
const drawL = (g, k) => {
  const q = LIE[k]; base(g, '#fffdf6', '#4b3a86'); g.save(); rr(g, 3, 3, W - 6, H - 6, 15); g.clip();
  if (k === 'w') { ['#ff5148', '#ff9a2e', '#ffd23f', '#35c46a', '#2f8bff', '#8a4fd8'].forEach((c, i) => { g.beginPath(); g.arc(W / 2, 190, 118 - i * 15, Math.PI, TAU); g.lineWidth = 16; g.strokeStyle = c; g.stroke(); }); dot(g, 36, 194, 22, '#ffffff'); dot(g, 58, 200, 18, '#ffffff'); dot(g, 156, 194, 22, '#ffffff'); dot(g, 134, 200, 18, '#ffffff'); g.restore(); fit(g, 'にじ', W / 2, 236, 34, q.c, 150); txt(g, '★', 32, 36, 40, q.c); return; }
  if (k === 'b') { g.fillStyle = '#2a1f56'; g.fillRect(0, 0, W, H); for (let i = 0; i < 14; i++) dot(g, (i * 53) % W, (i * 97) % H, 1.5 + i % 3, 'rgba(255,255,255,.7)'); poly(g, [[60, 140], [188, 66], [192, 118], [70, 156]], 'rgba(255,90,120,.55)'); g.restore(); g.save(); g.translate(76, 150); g.rotate(-.42); rr(g, -34, -18, 72, 34, 14); g.fillStyle = '#35bdb8'; g.fill(); g.fillStyle = '#ffc21a'; g.fillRect(34, -9, 16, 16); rr(g, -24, 10, 22, 40, 7); g.fillStyle = '#1f827f'; g.fill(); dot(g, -14, -2, 9, '#ff5a6e'); g.restore(); fit(g, 'ビーム', W / 2, 236, 36, '#ffd23f', 150); fit(g, 'ビーム', 52, 32, 26, '#ffd23f', 84); return; }
  g.fillStyle = q.c + '1c'; g.fillRect(0, 0, W, H); g.restore(); shape(g, k, 104, 134, 112, q.c); shape(g, k, 34, 36, 40, q.c); fit(g, q.n, W / 2 + 6, 236, 32, q.c, 150);
};
/* ---------- あたまパンパン: 3まい勝負 ---------- */
const drawZ = (g, k) => {
  const pl = ['#8a6cf0', '#5f8df0', '#3fa9d8', '#28b8a0', '#4fb84a', '#a8b42a', '#e0a01e', '#ee7a24', '#e2452d'];
  if (k === 'r' || k === 'f') { const c = k === 'r' ? '#1f9e98' : '#e0559a'; base(g, c, '#2a1f56'); rr(g, 24, 56, W - 48, 136, 22); g.fillStyle = '#ffffff'; g.fill(); if (k === 'r') { txt(g, '0', W / 2, 126, 100, c); fit(g, 'リセット', W / 2, 228, 36, '#ffffff', 168); fit(g, '0にもどす', W / 2, 32, 24, '#ffffff', 150); } else { poly(g, [[W / 2 - 46, 118], [W / 2 - 24, 82], [W / 2 - 2, 118]], c); g.fillStyle = c; g.fillRect(W / 2 - 34, 116, 20, 46); poly(g, [[W / 2 + 2, 130], [W / 2 + 24, 166], [W / 2 + 46, 130]], c); g.fillRect(W / 2 + 14, 86, 20, 46); fit(g, 'あべこべ', W / 2, 228, 36, '#ffffff', 168); fit(g, '小さい順に', W / 2, 32, 24, '#ffffff', 150); } return; }
  const v = +k, c = pl[v - 1] || '#e2452d'; base(g, '#241c4c', '#120c2c'); g.save(); rr(g, 3, 3, W - 6, H - 6, 15); g.clip(); for (let i = 0; i < 26; i++) dot(g, (i * 71 + v * 13) % W, (i * 113 + v * 29) % H, 1 + i % 3 * .7, 'rgba(255,255,255,.65)'); g.restore(); dot(g, 106, 146, 62, c); g.save(); g.beginPath(); g.arc(106, 146, 62, 0, TAU); g.clip(); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(40, 108, 140, 14); g.fillRect(40, 160, 140, 20); g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.arc(136, 168, 62, 0, TAU); g.arc(106, 146, 90, 0, TAU, true); g.fill(); g.restore(); if (v % 2) { g.strokeStyle = '#ffe9b0'; g.lineWidth = 7; g.beginPath(); g.ellipse(106, 146, 84, 20, -.3, -.25, Math.PI + .25); g.stroke(); } txt(g, String(v), 106, 148, 88, '#ffffff', INK, 13); txt(g, String(v), 34, 40, 54, '#ffffff', c, 10);
};
/* ---------- うそつき茶屋 ---------- */
const TEA = CD.TEA = { 0: { n: 'だんご', e: '🍡', c: '#d9487a', l: '#ffe3ec' }, 1: { n: 'おちゃ', e: '🍵', c: '#2f8f4a', l: '#ddf3df' }, 2: { n: 'おにぎり', e: '🍙', c: '#2f5fa8', l: '#dde9fb' }, w: { n: 'なんでも', c: '#c98a12' }, o: { n: 'おに', c: '#b3202a' } };
const drawU = (g, k) => {
  const q = TEA[k[0]]; if (k[0] === 'w') { base(g, '#fff3c4', '#c98a12'); g.save(); rr(g, 3, 3, W - 6, H - 6, 15); g.clip(); for (let i = 0; i < 16; i++) { g.save(); g.translate(W / 2, 122); g.rotate(i * TAU / 16); poly(g, [[-8, 0], [8, 0], [26, 220], [-26, 220]], i % 2 ? 'rgba(255,194,26,.4)' : 'rgba(0,0,0,0)'); g.restore(); } g.restore(); dot(g, W / 2, 122, 62, '#e09a12'); dot(g, W / 2, 122, 54, '#ffd23f'); txt(g, '福', W / 2, 124, 72, '#b3202a'); fit(g, 'なんでも', W / 2, 232, 36, '#b3202a', 160); txt(g, '福', 30, 34, 36, '#b3202a'); return; }
  if (k[0] === 'o') { base(g, '#2a1830', '#120a18'); g.save(); rr(g, 3, 3, W - 6, H - 6, 15); g.clip(); for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(W / 2, 290, 60 + i * 34, 0, TAU); g.lineWidth = 12; g.strokeStyle = 'rgba(229,53,45,.28)'; g.stroke(); } g.restore(); emo(g, '👹', W / 2, 126, 118); fit(g, 'おに', W / 2, 234, 44, '#ff8a7a', 150); emo(g, '👹', 30, 34, 38); if (k[1]) emo(g, TEA[k[1]].e, 158, 34, 34); return; }
  base(g, q.l, q.c); rr(g, 12, 12, W - 24, H - 24, 10); g.lineWidth = 3; g.strokeStyle = q.c + '66'; g.stroke(); dot(g, W / 2, 124, 66, '#ffffff'); emo(g, q.e, W / 2, 130, 92); fit(g, q.n, W / 2, 230, 36, q.c, 150); emo(g, q.e, 34, 38, 40);
};
/* ---------- くだもの ---------- */
const FRU = CD.FRU = [['🍓', 'いちご'], ['🍌', 'バナナ'], ['🍇', 'ぶどう'], ['🍊', 'みかん']], FP = [null, [[96, 134]], [[96, 78], [96, 190]], [[96, 68], [96, 134], [96, 200]], [[56, 76], [136, 76], [56, 192], [136, 192]], [[54, 70], [138, 70], [96, 134], [54, 198], [138, 198]]];
const drawF = (g, k) => { const n = +k[1]; base(g, '#ffffff', '#cfe3c4'); FP[n].forEach(p => emo(g, FRU[+k[0]][0], p[0], p[1], n === 1 ? 108 : n < 4 ? 72 : 66)); };
/* ---------- 絵あわせ ---------- */
const MEM = CD.MEM = ['🎆', '🏮', '🎐', '🍧', '🍡', '🍭', '🎭', '🥁', '🎏', '🍢', '🌽', '🍎', '🐟', '🐙', '🎈', '🍉', '🍩', '🌻', '⚽', '🚀'], MC = ['#ffe0d6', '#dff1ff', '#fff0c2', '#e2f6dc', '#efe2ff'];
const drawM = (g, k) => { const i = +k; base(g); rr(g, 14, 14, W - 28, H - 28, 12); g.fillStyle = MC[i % 5]; g.fill(); emo(g, MEM[i], W / 2, H / 2 + 6, 124); };
/* ---------- うら ---------- */
const BK = [['#b5222b', '#d9484a', '#ffc21a'], ['#2b3a86', '#4457b4', '#ffc21a'], ['#4a2f86', '#6b4ab4', '#9ff05a'], ['#1c6a62', '#2f8d83', '#ffe08a'], ['#33284f', '#4d3f74', '#ff9a4a']];
const drawB = (g, k) => {
  const c = BK[+k] || BK[0]; base(g, '#fffaf0', '#cbbfa8'); g.save(); rr(g, 10, 10, W - 20, H - 20, 11); g.clip(); g.fillStyle = c[0]; g.fillRect(0, 0, W, H); g.strokeStyle = c[1]; g.lineWidth = 7; for (let i = -8; i < 14; i++) { g.beginPath(); g.moveTo(i * 30, 0); g.lineTo(i * 30 + H, H); g.moveTo(i * 30, H); g.lineTo(i * 30 + H, 0); g.stroke(); } g.restore();
  dot(g, W / 2, H / 2, 50, c[2]); dot(g, W / 2, H / 2, 43, c[0]); if (+k === 2) { dot(g, W / 2, H / 2 - 4, 27, c[2]); for (const s of [-1, 1]) { g.fillStyle = INK; g.beginPath(); g.ellipse(W / 2 + s * 11, H / 2 - 4, 7, 11, s * .35, 0, TAU); g.fill(); g.strokeStyle = c[2]; g.lineWidth = 5; g.beginPath(); g.moveTo(W / 2 + s * 10, H / 2 - 26); g.lineTo(W / 2 + s * 18, H / 2 - 38); g.stroke(); dot(g, W / 2 + s * 19, H / 2 - 38, 5, c[2]); } } else txt(g, '祭', W / 2, H / 2 + 2, 52, c[2]);
};

/* ---------- 麻雀の牌 ----------  j0〜j33=種類 jr4 jr13 jr22=赤ドラ jb=うら */
const TJ = { k: '#22283a', r: '#d5222c', g: '#12804a', b: '#1f55b8' };
const coin = (g, x, y, r, a, b) => { dot(g, x, y, r, a); dot(g, x, y, r * .74, '#fffdf4'); dot(g, x, y, r * .56, a); dot(g, x, y, r * .2, b || '#fffdf4'); };
const PINS = { 2: [[0, -62, 'b'], [0, 62, 'g']], 3: [[-46, -74, 'b'], [0, 0, 'r'], [46, 74, 'g']], 4: [[-36, -58, 'b'], [36, -58, 'g'], [-36, 58, 'g'], [36, 58, 'b']], 5: [[-42, -70, 'b'], [42, -70, 'g'], [0, 0, 'r'], [-42, 70, 'g'], [42, 70, 'b']], 6: [[-34, -78, 'g'], [34, -78, 'g'], [-34, 4, 'r'], [34, 4, 'r'], [-34, 72, 'r'], [34, 72, 'r']], 7: [[-48, -86, 'g'], [0, -66, 'g'], [48, -46, 'g'], [-32, 14, 'r'], [32, 14, 'r'], [-32, 78, 'r'], [32, 78, 'r']], 8: [[-34, -90, 'b'], [34, -90, 'b'], [-34, -30, 'b'], [34, -30, 'b'], [-34, 30, 'b'], [34, 30, 'b'], [-34, 90, 'b'], [34, 90, 'b']], 9: [[-50, -78, 'b'], [0, -78, 'b'], [50, -78, 'b'], [-50, 0, 'r'], [0, 0, 'r'], [50, 0, 'r'], [-50, 78, 'g'], [0, 78, 'g'], [50, 78, 'g']] };
const PR = { 2: 40, 3: 31, 4: 32, 5: 29, 6: 27, 7: 23, 8: 25, 9: 24 };
const stem = (g, x, y, h, c, rot = 0) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.fillStyle = c; for (const k of [-1, 1]) { rr(g, -9, k > 0 ? 2 : -h / 2, 18, h / 2 - 2, 8); g.fill(); } g.fillStyle = '#fffdf4'; g.fillRect(-2.2, -h / 2 + 7, 4.4, h / 2 - 14); g.fillRect(-2.2, 9, 4.4, h / 2 - 16); g.fillStyle = c; rr(g, -11.5, -4, 23, 8, 4); g.fill(); g.restore(); };
const SOUS = { 2: [[0, -52, 'g'], [0, 52, 'g']], 3: [[0, -52, 'g'], [-34, 52, 'g'], [34, 52, 'g']], 4: [[-34, -52, 'g'], [34, -52, 'g'], [-34, 52, 'g'], [34, 52, 'g']], 5: [[-46, -52, 'g'], [46, -52, 'g'], [0, 0, 'r'], [-46, 52, 'g'], [46, 52, 'g']], 6: [[-46, -52, 'g'], [0, -52, 'g'], [46, -52, 'g'], [-46, 52, 'g'], [0, 52, 'g'], [46, 52, 'g']], 7: [[0, -76, 'r'], [-46, 0, 'g'], [0, 0, 'g'], [46, 0, 'g'], [-46, 76, 'g'], [0, 76, 'g'], [46, 76, 'g']], 8: null, 9: [[-46, -76, 'g'], [0, -76, 'r'], [46, -76, 'g'], [-46, 0, 'g'], [0, 0, 'r'], [46, 0, 'g'], [-46, 76, 'g'], [0, 76, 'r'], [46, 76, 'g']] };
const drawJ = (g, q) => {
  if (q === 'b') { g.clearRect(0, 0, W, H); rr(g, 1, 1, W - 2, H - 2, 20); g.fillStyle = '#2aa37a'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 7; rr(g, 18, 18, W - 36, H - 36, 12); g.stroke(); dot(g, W / 2, H / 2, 34, 'rgba(255,255,255,.22)'); return; }
  const red = q[0] === 'r', k = +(red ? q.slice(1) : q), C = c => red ? TJ.r : TJ[c], X = W / 2, Y = H / 2; g.clearRect(0, 0, W, H); rr(g, 1, 1, W - 2, H - 2, 20); g.fillStyle = '#fffdf4'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#d9cfb6'; g.stroke();
  if (k < 9) { txt(g, '一二三四五六七八九'[k], X, 82, 104, red ? TJ.r : TJ.k); txt(g, '萬', X, 190, 104, TJ.r); return; }
  if (k < 18) { const n = k - 8; if (n === 1) { dot(g, X, Y, 78, TJ.g); dot(g, X, Y, 67, '#fffdf4'); for (let i = 0; i < 12; i++) dot(g, X + Math.cos(i * TAU / 12) * 52, Y + Math.sin(i * TAU / 12) * 52, 10, i % 2 ? TJ.b : TJ.g); dot(g, X, Y, 33, TJ.r); dot(g, X, Y, 23, '#fffdf4'); dot(g, X, Y, 14, TJ.r); return; } PINS[n].forEach(([x, y, c]) => coin(g, X + x, Y + y, PR[n], C(c))); return; }
  if (k < 27) { const n = k - 17; if (n === 1) { /* 一索: 竹にとまる小鳥 */ g.save(); g.translate(X, Y + 4); stem(g, 0, 78, 74, TJ.g); g.fillStyle = TJ.g; g.beginPath(); g.ellipse(-6, 8, 50, 38, -.35, 0, TAU); g.fill(); poly(g, [[-44, 22], [-84, 58], [-70, 66], [-26, 40]], TJ.r); poly(g, [[-40, 32], [-66, 80], [-50, 82], [-18, 44]], TJ.b); dot(g, 30, -44, 31, TJ.r); dot(g, 38, -50, 8, '#fffdf4'); dot(g, 40, -50, 4.5, TJ.k); poly(g, [[56, -52], [84, -40], [56, -32]], '#e0951c'); g.fillStyle = '#fffdf4'; g.beginPath(); g.ellipse(-14, 8, 26, 15, -.5, 0, TAU); g.fill(); g.fillStyle = TJ.b; g.beginPath(); g.ellipse(-16, 8, 18, 9, -.5, 0, TAU); g.fill(); for (const a of [-.5, 0, .5]) { g.strokeStyle = TJ.g; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(26, -72); g.lineTo(26 + Math.sin(a) * 24, -96 + Math.abs(a) * 8); g.stroke(); } g.restore(); return; }
    if (n === 8) { for (const y of [-1, 1]) { stem(g, X - 58, Y + y * 56, 82, TJ.g); stem(g, X + 58, Y + y * 56, 82, TJ.g); stem(g, X - 20, Y + y * 56, 84, TJ.g, y * -.5); stem(g, X + 20, Y + y * 56, 84, TJ.g, y * .5); } return; } const h = n === 7 || n === 9 ? 68 : n < 5 || n === 6 ? 92 : 86; SOUS[n].forEach(([x, y, c]) => stem(g, X + x, Y + y, h, C(c))); return; }
  if (k === 31) { g.strokeStyle = TJ.b; g.lineWidth = 9; rr(g, 34, 40, W - 68, H - 80, 10); g.stroke(); g.lineWidth = 3.5; rr(g, 48, 54, W - 96, H - 108, 6); g.stroke(); return; }
  txt(g, '東南西北白發中'[k - 27], X, Y + 2, 148, k === 32 ? TJ.g : k === 33 ? TJ.r : TJ.k);
};
const DRAW = { j: drawJ, t: (g, k) => drawT(g, +k), s: drawS, x: (g, k) => drawX(g, +k), a: drawA, l: drawL, z: drawZ, f: drawF, m: drawM, b: drawB, u: drawU };
CD.paint = (g, key, w, h) => { g.save(); g.setTransform(w / W, 0, 0, h / H, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; DRAW[key[0]](g, key.slice(1)); g.restore(); };
CD.tex = key => R.tex('C|' + key, W, H, (g, w, h) => CD.paint(g, key, w, h));
/* サイコロの面(1〜6)。3Dの板と 画面のボタンの 両方に使う */
const PIP = [0, [[.5, .5]], [[.27, .27], [.73, .73]], [[.25, .25], [.5, .5], [.75, .75]], [[.27, .27], [.73, .27], [.27, .73], [.73, .73]], [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], [[.28, .23], [.72, .23], [.28, .5], [.72, .5], [.28, .77], [.72, .77]]];
const dice = (g, n, w) => { g.clearRect(0, 0, w, w); g.save(); g.scale(w / 100, w / 100); rr(g, 3, 3, 94, 94, 20); g.fillStyle = '#fffdf6'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#d8cdbb'; g.stroke(); for (const [x, y] of PIP[n]) dot(g, x * 100, y * 100, n === 1 ? 17 : 10.5, n === 1 ? '#e5352d' : INK); g.restore(); };
CD.dtex = n => R.tex('D|' + n, 96, 96, (g, w) => dice(g, n, w));
CD.die = n => { const c = document.createElement('canvas'); c.width = c.height = 120; dice(c.getContext('2d'), n, 120); c.className = 'cdd'; return c; };
let dURL = []; CD.dsrc = n => dURL[n] || (dURL[n] = CD.die(n).toDataURL());
/* 手札用。1度描いた絵を使い回す */
const cvs = new Map();
const cv = (key, k) => { const id = key + '@' + k; let c = cvs.get(id); if (!c) { c = document.createElement('canvas'); c.width = W * k; c.height = H * k; CD.paint(c.getContext('2d'), key, c.width, c.height); cvs.set(id, c); if (cvs.size > 160) cvs.delete(cvs.keys().next().value); } return c; };
CD.el = (key, k = 1) => { const c = document.createElement('canvas'); c.width = W * k; c.height = H * k; c.getContext('2d').drawImage(cv(key, k), 0, 0); c.dataset.key = key; c.className = 'cdf'; return c; };
CD.redraw = (c, key, k = 1) => { if (c.dataset.key === key) return; c.dataset.key = key; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(cv(key, k), 0, 0); };
/* 文字の形があとから読みこまれたら 描き直す */
CD.fresh = () => cvs.clear();

/* ---------- カードの形(角の丸い うすい板) ---------- */
(() => { const P = [], r = .085, w = .5, h = .5 * CD.RATIO; for (const [cx, cy, a0] of [[w - r, h - r, 0], [-w + r, h - r, 90], [-w + r, -h + r, 180], [w - r, -h + r, 270]]) for (let i = 0; i <= 4; i++) { const a = (a0 + i * 22.5) * Math.PI / 180; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } const g = R.G.extrude(P); for (const v of [g.p, g.n]) for (let i = 0; i < v.length; i += 3) { const y = v[i + 1]; v[i + 1] = v[i + 2]; v[i + 2] = v === g.p ? y - .5 : y; } R.defMesh('card', g); })();
})();
