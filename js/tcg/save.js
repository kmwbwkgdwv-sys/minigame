/* save.js — カードバトルの 記録(この端末に 保存): 持っているカード・コイン・無料パック・デッキ と、パックの 引きかた
 *  コインの報酬と重複チェックは rewards.js を参照 */
(function () {
'use strict';
const TW = window.TW, U = TW.U, G = TW.Tcg, K = G.K, SV = G.SV = {};
/* ねだん・はじめに 持っているコイン・1パックの まい数 */
G.PRICE = { 1: 50, 10: 500 }; G.GIFT = 500; G.PER = 8;
/* 出る わりあい(%)。[ブロンズ, シルバー, ゴールド, レジェンド]。8枚めは シルバー以上 */
G.RATE = [[60, 28.5, 9, 2.5], [0, 76, 19, 5]]; G.RN = ['ブロンズ', 'シルバー', 'ゴールド', 'レジェンド'];
const MAXD = SV.MAX = 24, num = (v, d) => typeof v === 'number' && isFinite(v) ? v : d;
let D = null;
const okDeck = q => q && G.CL[q.c] && q.c > 0 && Array.isArray(q.l) && q.l.every(i => G.C[i] && i < G.N && (G.C[i].c === 0 || G.C[i].c === q.c));
SV.load = () => {
  if (D) return D; const o = U.store.get('tcg', null) || {}, s = typeof o.o === 'string' ? o.o : ''; D = { v: 1, o: Array.from({ length: G.N }, (_, i) => U.clamp(+s[i] || 0, 0, 9)), c: Math.max(0, Math.round(num(o.c, G.GIFT))), fr: num(o.fr, 0), dk: [], s: num(o.s, -1), n: num(o.n, 1), op: num(o.op, 0), w: num(o.w, 0), ls: num(o.ls, 0), nw: o.nw && typeof o.nw === 'object' ? o.nw : {} };
  const r = o.rewards || {}, d = r.daily;
  D.rewards = {
    daily: d && Array.isArray(d.mini) ? { day: d.day, first: !!d.first, gift: !!d.gift, plays: Math.max(0, num(d.plays, 0)), mini: d.mini.slice(0, 3) } : null,
    schools: Array.isArray(r.schools) ? r.schools.filter(i => Number.isInteger(i) && i > 0 && G.CL[i]) : [],
    recent: Array.isArray(r.recent) ? r.recent.filter(x => x && Array.isArray(x.items)).slice(0, 64) : []
  };
  for (const q of Array.isArray(o.dk) ? o.dk : []) if (okDeck(q) && D.dk.length < MAXD) D.dk.push({ i: num(q.i, D.n++), n: String(q.n || '').slice(0, 12), c: q.c, l: q.l.slice(0, K.DECK) }); D.n = Math.max(D.n, ...D.dk.map(q => q.i + 1)); if (!SV.deck(D.s)) D.s = -1; return D;
};
let tm = 0; const put = () => { clearTimeout(tm); tm = 0; if (D) U.store.set('tcg', Object.assign({}, D, { o: D.o.join('') })); };
SV.save = now => { if (now) put(); else { clearTimeout(tm); tm = setTimeout(put, 200); } };
SV.flush = () => { if (tm) put(); }; window.addEventListener('pagehide', SV.flush); document.addEventListener('visibilitychange', () => { if (document.hidden) SV.flush(); });

// 別タブでの受け取りやパック購入後に、古い残高を再利用しない。
window.addEventListener('storage', e => {
  if (e.key !== 'tw_tcg' || !e.newValue || !D || tm) return;
  D = null;
  if (TW.App.scr === 'lobby' && TW.App.tab === 'tcg') TW.App.lobby();
});

/* ---------- 持っているカード ---------- own=パックで 出た数 loan=はじめから デッキに 入れられる数(貸し出し) */
const LOAN = {}; for (const d of G.ST) for (const i of d.l) LOAN[i] = (LOAN[i] || 0) + 1;
SV.own = i => SV.load().o[i] || 0; SV.loan = i => LOAN[i] || 0; SV.have = i => Math.min(K.SAME, SV.own(i) + SV.loan(i));
SV.kinds = p => { const o = SV.load().o; let n = 0; for (let i = p ? (p - 1) * 60 : 0; i < (p ? p * 60 : G.N); i++) if (o[i]) n++; return n; };
/* そのパックに まだ 出ていない 枚数(同じカードは 3枚まで 出る) */
SV.left = p => G.inPack(p).reduce((s, i) => s + Math.max(0, K.SAME - SV.own(i)), 0);

/* ---------- コイン・無料パック ---------- */
SV.addCoins = n => { SV.load().c = Math.max(0, D.c + Math.round(n)); SV.save(1); return D.c; };
/* 0時〜12時、12時〜24時で 1つずつ 番号が すすむ。たまらない(引かなかった分は なくなる) */
const slot = SV.slot = (t = Date.now()) => { const d = new Date(t); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) * 2 + (d.getHours() >= 12 ? 1 : 0); };
SV.free = () => { const s = slot(), f = SV.load().fr; return s > f || f > s + 2; };
/* つぎの 無料まで あと何ミリ秒か */
SV.wait = () => { const d = new Date(), n = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() >= 12 ? 24 : 12); return Math.max(0, n - d); };

/* ---------- パックを 引く ---------- */
const rnd = () => { try { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; } catch (e) { return Math.random(); } };
const rar = t => { let v = rnd() * 100; for (let r = 0; r < 4; r++) { v -= t[r]; if (v < 0) return r; } return 1; };
/* got=今回 もう 引いた数。3枚 そろった物は 出ない。そのレア度が ぜんぶ そろっていたら ほかの レア度 */
const one = (p, r, got) => { const L = q => G.inPack(p).filter(i => G.C[i].r === q && SV.own(i) + (got[i] || 0) < K.SAME); let l = L(r); for (const q of [r + 1, r + 2, r + 3, r - 1, r - 2, r - 3]) { if (l.length) break; if (q >= 0 && q < 4) l = L(q); } if (!l.length) l = G.inPack(p).filter(i => G.C[i].r === r); const i = l[Math.floor(rnd() * l.length)]; got[i] = (got[i] || 0) + 1; return i; };
SV.roll = (p, n) => { const got = {}, o = []; for (let k = 0; k < n; k++) { const a = []; for (let j = 0; j < G.PER; j++) a.push(one(p, rar(G.RATE[j === G.PER - 1 ? 1 : 0]), got)); o.push(a); }
  /* 10連は レジェンドが かならず 1枚 */ if (n >= 10 && !o.some(a => a.some(i => G.C[i].r === 3))) { const a = o[Math.floor(rnd() * n)]; const old = a[G.PER - 1]; got[old]--; a[G.PER - 1] = one(p, 3, got); } return o; };
/* how: 'free' / 1 / 10。引けたら [{i, nw:はじめて}…] の パックごとの ならび。引けないときは わけ(文字) */
SV.open = (p, how) => {
  SV.load(); const n = how === 10 ? 10 : 1; if (!SV.left(p)) return 'full'; if (how === 'free') { if (!SV.free()) return 'free'; } else if (D.c < G.PRICE[n]) return 'coin'; const r = SV.roll(p, n); if (how === 'free') D.fr = slot(); else D.c -= G.PRICE[n]; D.op += n;
  const out = r.map(a => a.map(i => { const nw = !D.o[i]; D.o[i] = Math.min(9, (D.o[i] || 0) + 1); if (nw) D.nw[i] = 1; return { i, nw }; })); SV.save(1); return out;
};

/* ---------- デッキ ---------- 番号: -1〜-5=はじめのデッキ(流派ごと) 1〜=自分で 作った物 */
SV.deck = id => { if (id < 0) { const d = G.ST[-id - 1]; return d ? { i: id, n: d.n, c: d.c, l: d.l, st: 1 } : null; } return SV.load().dk.find(q => q.i === id) || null; };
SV.decks = () => SV.load().dk.concat(G.ST.map((_, k) => SV.deck(-k - 1)));
SV.cur = () => SV.deck(SV.load().s) || SV.deck(-1); SV.use = id => { if (SV.deck(id)) { SV.load().s = id; SV.save(1); } };
const cnt = SV.cnt = l => { const m = {}; for (const i of l) m[i] = (m[i] || 0) + 1; return m; };
/* つかえる デッキか。'' か わけ */
SV.bad = d => { if (d.st) return ''; if (d.l.length !== K.DECK) return 'あと ' + (K.DECK - d.l.length) + '枚'; const m = cnt(d.l); for (const i in m) if (m[i] > SV.have(+i)) return '持っていないカードが あります'; return ''; };
SV.put = d => { SV.load(); if (!d.i) { if (D.dk.length >= MAXD) return 0; d.i = D.n++; D.dk.unshift(d); } else { const k = D.dk.findIndex(q => q.i === d.i); if (k >= 0) D.dk[k] = d; else D.dk.unshift(d); } SV.save(1); return d.i; };
SV.del = id => { SV.load().dk = D.dk.filter(q => q.i !== id); if (D.s === id) D.s = -1; SV.save(1); };
/* おまかせ: たりない分を、コストの ばらけかたと つよさを 見て うめる */
const WANT = [0, 5, 9, 8, 6, 5, 4, 3]; const bk = c => Math.min(7, Math.max(1, c));
SV.auto = (c, l) => { l = l.slice(); const m = cnt(l), w = WANT.slice(); for (const i of l) w[bk(G.C[i].co)]--; const P = []; for (let i = 0; i < G.N; i++) { const C = G.C[i]; if ((C.c === c || C.c === 0) && SV.have(i) > (m[i] || 0)) P.push([i, C.r * 1.1 + (C.c ? 1.2 : 0) + (SV.own(i) ? .8 : 0) + ((m[i] || 0) ? 1 : 0) + rnd() * 1.4]); } P.sort((a, b) => b[1] - a[1]); for (const pass of [1, 0]) for (const [i] of P) while (l.length < K.DECK && (m[i] || 0) < SV.have(i) && (!pass || w[bk(G.C[i].co)] > 0)) { l.push(i); m[i] = (m[i] || 0) + 1; w[bk(G.C[i].co)]--; } return SV.sort(l); };
SV.sort = l => l.slice().sort((a, b) => G.C[a].co - G.C[b].co || a - b);
/* 送る 文字 ⇔ デッキ。流派1字 + カード2字ずつ(36しん) */
G.enc = d => d.c + d.l.map(i => i.toString(36).padStart(2, '0')).join(''); G.dec = s => { if (typeof s !== 'string' || !/^[1-9][0-9a-z]+$/.test(s) || s.length !== 1 + K.DECK * 2) return null; const c = +s[0], l = []; for (let i = 1; i < s.length; i += 2) l.push(parseInt(s.slice(i, i + 2), 36)); const m = cnt(l); return G.CL[c] && l.every(i => G.C[i] && i < G.N && (G.C[i].c === 0 || G.C[i].c === c) && m[i] <= K.SAME) ? { c, l } : null; };
})();
