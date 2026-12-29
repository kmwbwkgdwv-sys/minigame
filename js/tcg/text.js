/* text.js — カードの説明文。能力のデータから 作るので、文と うごきが いつも 同じになる */
(function (root) {
'use strict';
const TW = root.TW || (root.TW = {}), G = TW.Tcg || (TW.Tcg = {}), C = i => G.C[i];
/* とくちょう [よび名, 説明] */
G.KW = {
  G: ['まもり', '相手は、この仲間を さきに 攻撃しないといけない'], R: ['とっしん', '出した番から相手の仲間を攻撃できる。今は全ての仲間に共通するルール'], S: ['はやて', '出した番から、相手の仲間も リーダーも 攻撃できる'], K: ['ひっさつ', 'たたかった 相手の仲間を かならず たおす'],
  D: ['すいとり', '攻撃で あたえたダメージだけ、自分のリーダーを 回復する'], H: ['かくれみ', '自分が 攻撃するまで、相手から えらばれない'], B: ['バリア', '次に受ける ダメージを 1回だけ 0にする'], W: ['れんげき', '1つの番に 2回 攻撃できる'],
  N: ['ねらわれない', '相手の 術や能力の 相手に えらばれない'], X: ['うごけない', '攻撃できない']
};
/* きっかけ */
const WH = { P: '出た時', L: 'やられた時', E: '進化した時', A: '攻撃する時', B: '自分の番のはじめ', T: '自分の番のおわり', S: '術を使った時', C: '味方の仲間が出た時', D: 'ダメージを受けた時', K: '味方の仲間がやられた時', H: 'リーダーが回復した時', Y: 'お守りがこわれた時' };
G.WH = WH;
/* 条件 [しるし, 説明] */
const CD = {
  c: n => ['にぎわい' + n, 'この番に、さきに カードを ' + n + '枚以上 使っていたら'], s: n => ['たましい' + n, 'たましいを ' + n + 'つ 使って はたらく。たましいは、自分の仲間が やられるたびに 1つ たまる'], m: () => ['みのり', '自分の 気力の最大が 7以上なら'], z: n => ['全力' + n, '気力が ' + n + '以上 あれば、' + n + 'つ 使って はたらく'],
  t: n => ['術' + n, 'この対戦で、術を ' + n + '回以上 使っていたら'], a: n => ['お守り' + n, '自分の場に お守りが ' + n + 'つ以上 あれば'], f: n => ['仲間' + n, 'ほかの 味方の仲間が ' + n + '体以上 いれば'], l: () => ['ピンチ', '自分のリーダーの 体力が 半分以下なら'], e: () => ['進化', 'この仲間が 進化していたら'],
  h: n => ['手札' + n, '自分の手札が ' + n + '枚以上なら'], j: n => ['手札少', '自分の手札が ' + n + '枚以下なら'], k: n => ['なかま' + n, 'この対戦で 自分の仲間が ' + n + '体以上 やられていたら'], w: n => ['相手' + n, '相手の仲間が ' + n + '体以上 いれば']
};
const cdOf = c => CD[c[0]](+c.slice(1) || 0); G.cdOf = cdOf;
const NUM = { h: '手札の枚数', f: 'ほかの味方の仲間の数', e: '相手の仲間の数', s: 'この対戦で使った術の数', c: 'この番に使ったカードの数', k: 'やられた自分の仲間の数', a: '自分のお守りの数', o: 'たましいの数' };
const FL = f => { if (!f) return ''; const n = f.slice(1); return { h: '体力' + n + '以下の', a: '攻撃' + n + '以下の', A: '攻撃' + n + '以上の', d: 'ダメージを受けている', g: '「まもり」を持つ', c: 'コスト' + n + '以下の', e: '進化している' }[f[0]] || ''; };
const nm = i => '「' + C(i).n.replace(/ /g, '') + '」', tn = k => nm(G.T[k]);
/* だれ。c=カード seen=もう 出てきた相手(2回目は「その仲間」) */
const who = (code, c, seen) => { const f = FL(code.slice(2)), k = code[0], sp = c.k !== 'f'; if ('eax'.includes(k) && seen.has(code)) return k === 'x' ? 'その相手' : 'その仲間'; if ('eax'.includes(k)) seen.add(code); switch (k) {
  case 'e': return f + '相手の仲間1体'; case 'a': return f + '味方の仲間1体'; case 'x': return f + '相手の仲間かリーダー'; case 'E': return f + '相手の仲間すべて'; case 'A': return f + (sp ? '味方の仲間すべて' : 'ほかの味方の仲間すべて'); case 'F': return f + (sp ? '場の仲間すべて' : 'ほかの仲間すべて(敵も味方も)');
  case 'r': return 'ランダムな' + f + '相手の仲間1体'; case 'R': return 'ランダムな相手(仲間かリーダー)'; case 'q': return 'ランダムな' + f + '味方の仲間1体'; case 'L': return '相手のリーダー'; case 'M': return '自分のリーダー'; case 's': return c.k === 'f' ? 'この仲間' : 'このお守り'; case 't': return '攻撃した相手'; case 'h': return '攻撃が一番高い相手の仲間'; case 'l': return '体力が一番低い相手の仲間'; } return ''; };
const amt = v => typeof v === 'number' ? String(v) : v[0] === '=' ? NUM[v[1]] : v.replace('+b', ''), dyn = v => typeof v === 'string' && v[0] === '=', bo = v => typeof v === 'string' && v.endsWith('+b');
const sg = v => (v < 0 ? '-' : '+') + Math.abs(v), KWN = s => [...s].map(k => '「' + G.KW[k][0] + '」').join('と');
function op(o, c, seen) {
  const k = o[0]; switch (k) {
    case '?': { const a = o[1].map(q => op(q, c, new Set())).join('。'), b = o[2].map(q => op(q, c, new Set())).join('。'); return 'どちらかをえらぶ: ①' + a + ' ②' + b; }
    case 'd': { const w = who(o[1], c, seen), t = o[3] ? (dyn(o[3]) ? 'ダメージを、' + amt(o[3]) + 'だけくりかえす' : 'ダメージを' + amt(o[3]) + '回') : 'ダメージ'; return w + 'に' + (dyn(o[2]) ? amt(o[2]) + 'と同じ' : amt(o[2])) + t; }
    case 'h': return who(o[1], c, seen) + 'を' + (dyn(o[2]) ? amt(o[2]) + 'だけ' : amt(o[2])) + '回復'; case 'k': return who(o[1], c, seen) + 'をたおす'; case 'v': return who(o[1], c, seen) + 'を消す'; case 'b': return who(o[1], c, seen) + 'を手札にもどす';
    case 'z': return who(o[1], c, seen) + 'をこおらせる'; case 'P': return 'この番だけ、' + who(o[1], c, seen) + 'の攻撃' + sg(o[2]);
    case 'p': { const w = who(o[1], c, seen), a = o[2], h = o[3] || 0; if (dyn(a)) return amt(a) + 'だけ、' + w + 'を+1/+1'; return !h ? w + 'の攻撃' + sg(a) : !a ? w + 'の体力' + sg(h) : w + 'を' + sg(a) + '/' + sg(h); }
    case 'g': return who(o[1], c, seen) + 'に' + KWN(o[2]) + 'をあたえる'; case 'w': return who(o[1], c, seen) + 'を進化させる'; case 't': return who(o[1], c, seen) + 'を' + tn(o[2]) + 'に変える'; case 'x': return who(o[1], c, seen) + 'を自分の場にうばう';
    case 'u': { const n = o[2] || 1; return o[1] === '@' ? '同じ仲間をもう' + n + '体出す' : tn(o[1]) + 'を' + (dyn(n) ? amt(n) + 'だけ' : n + (C(G.T[o[1]]).k === 'a' ? 'つ' : '体')) + '出す'; }
    case 'c': return 'カードを' + amt(o[1]) + '枚引く'; case 'cf': return '仲間のカードを' + o[1] + '枚引く'; case 'cs': return '術のカードを' + o[1] + '枚引く'; case 'ca': return 'お守りのカードを' + o[1] + '枚引く'; case 'i': return (o[1] === '@' ? '同じカード' : tn(o[1])) + 'を' + (o[2] || 1) + '枚手札に加える';
    case 'm': return '気力を' + o[1] + '回復'; case 'M': return '気力の最大を+' + o[1]; case 'o': return 'たましいを' + o[1] + 'つためる'; case 'y': return '自分のお守りのカウントを' + o[1] + '進める'; case 'j': return (o[1] === 'r' ? 'ランダムな手札1枚' : '手札のカードすべて') + 'のコストを-' + o[2]; case 'n': return '手札をランダムに' + o[1] + '枚すてる';
    case 're': return 'よみがえり' + o[1] + (o[2] > 1 ? 'を' + o[2] + '回' : '');
  } return '';
}
const opsT = (l, c, seen) => l.map(o => op(o, c, seen)).join('。') + '。';
/* 「どちらかを えらぶ」の 1つ分の 文 */ G.opT = (l, i) => opsT(l, C(i), new Set());
/* 説明の 行。[{w:きっかけ, c:条件, t:文}] */
G.lines = i => {
  const c = C(i), out = []; if (c.kw) out.push({ k: [...c.kw] }); if (c.bo) out.push({ b: 'しお', t: '手札にある間、術を使うたびに ' + (c.bo === 'c' ? 'コスト-1。' : /"\d+\+b"\]/.test(JSON.stringify(c.fx)) && /"d","R"/.test(JSON.stringify(c.fx)) ? '回数+1。' : 'ダメージ+1。') }); if (c.k === 'a' && c.ct) out.push({ b: 'カウント' + c.ct, t: '自分の番のはじめに 1へり、0になるとこわれる。' });
  const sn = {}; for (const f of c.fx) { const seen = sn[f.w] || (sn[f.w] = new Set()), w = c.k === 's' && f.w === 'P' ? '' : c.k === 'a' && f.w === 'L' ? 'こわれた時' : c.k === 'a' && f.w === 'P' ? '出した時' : WH[f.w]; const last = out[out.length - 1], same = last && last.w === w && last.f; out.push({ w, f: 1, same: same ? 1 : 0, c: f.c ? cdOf(f.c)[0] : '', t: opsT(f.o, c, seen) }); if (f.a) out.push({ w, f: 1, same: 1, c: cdOf(f.a.c)[0], t: 'かわりに ' + opsT(f.a.o, c, new Set()) }); }
  return out;
};
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/* HTML に。1行の 小さな文(short)にも できる */
G.html = i => { const c = C(i), l = G.lines(i); if (!l.length) return '<p class="tc-no">能力はないけれど、' + (c.a + c.h > c.co * 2 + 1 ? '体が大きくて たよりになる。' : 'すぐに出せる。') + '</p>'; return l.map(q => q.k ? '<p>' + q.k.map(k => '<b class="tc-k">' + G.KW[k][0] + '</b>').join('') + '</p>' : '<p' + (q.same ? ' class="tc-sm"' : '') + '>' + (q.b ? '<b class="tc-k">' + q.b + '</b>' : '') + (q.w && !q.same ? '<b class="tc-w">' + q.w + '</b>' : '') + (q.c ? '<b class="tc-c">' + q.c + '</b>' : '') + esc(q.t) + '</p>').join(''); };
G.plain = i => G.lines(i).map(q => q.k ? q.k.map(k => '【' + G.KW[k][0] + '】').join('') : (q.b ? '【' + q.b + '】' : '') + (q.w && !q.same ? '〈' + q.w + '〉' : '') + (q.c ? '〔' + q.c + '〕' : '') + q.t).join(' ');
/* 言葉の説明。このカードに 出てくる物だけ [[言葉,説明]…] */
G.gloss = i => {
  const c = C(i), o = new Map(), kw = k => o.set(G.KW[k][0], G.KW[k][1]), walk = l => l.forEach(q => { if (q[0] === '?') { walk(q[1]); walk(q[2]); } if (q[0] === 'g') [...q[2]].forEach(kw); if (q[0] === 'z') o.set('こおらせる', '次の その人の番が おわるまで 攻撃できない'); if (q[0] === 'v') o.set('消す', '場から なくなる。「やられた時」は はたらかない'); if (q[0] === 're') o.set('よみがえり' + q[1], 'この対戦で やられた 自分の仲間から、コスト' + q[1] + '以下で 一番コストの高い1体を 場に出す'); if (q[0] === 'o') o.set('たましい', '自分の仲間が やられるたびに 1つ たまる'); if (q[0] === 'M') o.set('気力の最大', '毎番 1ずつ ふえて、10まで ふえる。すでに 10なら かわりに カードを1枚引く'); if (q[0] === 'y') o.set('カウント', 'お守りの 数字。0になると こわれる'); if (q[0] === 'n') o.set('すてる', '手札から なくなる'); });
  [...c.kw].forEach(kw); for (const f of c.fx) { if (f.c) o.set(...cdOf(f.c)); if (f.a) { o.set(...cdOf(f.a.c)); walk(f.a.o); } walk(f.o); } return [...o];
};
/* 能力で 出てくる カード */
G.rel = i => { const o = [], w = l => l.forEach(q => { if (q[0] === '?') { w(q[1]); w(q[2]); } if ('uit'.includes(q[0]) && q[0].length === 1) { const k = G.T[q[0] === 't' ? q[2] : q[1]]; if (k && !o.includes(k)) o.push(k); } }); for (const f of C(i).fx) { w(f.o); if (f.a) w(f.a.o); } return o; };
if (typeof module !== 'undefined') module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
