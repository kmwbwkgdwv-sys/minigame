/* mjlogic.js — 麻雀の計算だけを集めたもの(画面は mj.js)
 *  牌の番号 id = 0〜135。kind = id>>2 → 0〜8 萬子 / 9〜17 筒子 / 18〜26 索子 / 27〜30 東南西北 / 31〜33 白發中
 *  赤ドラは 16(五萬) 52(五筒) 88(五索)
 *  鳴きの形 { t:'c'チー 'p'ポン 'k'大明槓・加槓 'a'暗槓, i:[牌の番号], f:だれから, c:鳴いた牌 } */
(function () {
'use strict';
const TW = typeof window !== 'undefined' ? window.TW : {};
const MJ = TW.MJ = {};
const RED = MJ.RED = [16, 52, 88], isRed = MJ.isRed = id => id === 16 || id === 52 || id === 88;
const K = MJ.kind = id => id >> 2, isT = k => k > 26 || k % 9 === 0 || k % 9 === 8;
MJ.isT = isT;
const cnt = MJ.cnt = ids => { const c = new Array(34).fill(0); for (const i of ids) c[i >> 2]++; return c; };
/* 表示牌 → ドラ */
MJ.next = k => k < 27 ? (k % 9 === 8 ? k - 8 : k + 1) : k < 31 ? (k === 30 ? 27 : k + 1) : k === 33 ? 31 : k + 1;
const WN = ['東', '南', '西', '北'];
MJ.name = k => k < 27 ? '一二三四五六七八九'[k % 9] + '萬筒索'[k / 9 | 0] : ['東', '南', '西', '北', '白', '發', '中'][k - 27];

/* ---------- あと何枚で そろうか ----------
 * 1つの色について「面子を m 個・頭を p 個 作るのに 足りない枚数」を数え、4つの色を合わせる */
const memo = new Map(), INF = 99;
const suitCost = (c, o, n, seq) => {
  let key = seq ? 1 : 2; for (let i = 0; i < n; i++) key = key * 5 + c[o + i]; let r = memo.get(key); if (r) return r;
  let S = new Map([[0, 0]]); /* 状態 = ((x*3+y)*5+m)*2+p */
  for (let i = 0; i < n; i++) {
    const N = new Map(), h = c[o + i]; for (const [st, v] of S) {
      const p = st & 1, q = st >> 1, m = q % 5, xy = (q - m) / 5, x = xy / 3 | 0, y = xy % 3;
      for (let s = 0; s <= (seq && i < n - 2 ? 2 : 0); s++) for (let t = 0; t < 2; t++) { const m2 = m + s + t; if (m2 > 4) continue; for (let e = 0; e < (p ? 1 : 2); e++) { const nd = x + y + s + 3 * t + 2 * e; if (nd > 4) continue; const w = v + (nd > h ? nd - h : 0), k = ((s * 3 + x) * 5 + m2) * 2 + (p | e), b = N.get(k); if (b === undefined || w < b) N.set(k, w); } }
    } S = N;
  }
  r = new Array(10).fill(INF); for (const [st, v] of S) if (st < 10 && v < r[st]) r[st] = v; if (memo.size > 60000) memo.clear(); memo.set(key, r); return r;
};
const conv = (a, b) => { const r = new Array(10).fill(INF); for (let i = 0; i < 10; i++) if (a[i] < INF) for (let j = 0; j < 10; j++) { if (b[j] >= INF || (i & j & 1)) continue; const m = (i >> 1) + (j >> 1); if (m > 4) continue; const k = m * 2 + ((i | j) & 1), v = a[i] + b[j]; if (v < r[k]) r[k] = v; } return r; };
const S4 = c => conv(conv(suitCost(c, 0, 9, 1), suitCost(c, 9, 9, 1)), conv(suitCost(c, 18, 9, 1), suitCost(c, 27, 7, 0)));
/* 向聴数(0=テンパイ -1=上がり)。c=手の中の牌 k=鳴いた数 */
MJ.shN = (c, k) => S4(c)[(4 - k) * 2 + 1] - 1;
MJ.sh7 = c => { let p = 0, n = 0; for (let i = 0; i < 34; i++) if (c[i]) { n++; if (c[i] > 1) p++; } return 6 - p + Math.max(0, 7 - n); };
MJ.sh13 = c => { let n = 0, p = 0; for (let i = 0; i < 34; i++) if (isT(i) && c[i]) { n++; if (c[i] > 1) p = 1; } return 13 - n - p; };
const sh = MJ.sh = (c, k) => { let v = MJ.shN(c, k); if (!k) v = Math.min(v, MJ.sh7(c), MJ.sh13(c)); return v; };
/* 13枚(+鳴き)の待ち */
MJ.waits = (c, k) => { const o = []; if (sh(c, k) !== 0) return o; for (let i = 0; i < 34; i++) { if (c[i] > 3) continue; c[i]++; if (sh(c, k) < 0) o.push(i); c[i]--; } return o; };
/* 14枚から1枚切ってテンパイになる牌(種類) */
MJ.cuts = (c, k) => { const o = []; for (let i = 0; i < 34; i++) { if (!c[i]) continue; c[i]--; if (sh(c, k) === 0) o.push(i); c[i]++; } return o; };

/* ---------- 形の分け方を ぜんぶ出す ---------- */
const split = (c, i, out, cur) => {
  while (i < 34 && !c[i]) i++; if (i >= 34) { out.push(cur.slice()); return; }
  if (c[i] > 2) { c[i] -= 3; cur.push({ t: 't', k: i }); split(c, i, out, cur); cur.pop(); c[i] += 3; }
  if (i < 27 && i % 9 < 7 && c[i + 1] && c[i + 2]) { c[i]--; c[i + 1]--; c[i + 2]--; cur.push({ t: 's', k: i }); split(c, i, out, cur); cur.pop(); c[i]++; c[i + 1]++; c[i + 2]++; }
};
const forms = c => { const o = []; for (let p = 0; p < 34; p++) { if (c[p] < 2) continue; c[p] -= 2; const q = []; split(c, 0, q, []); c[p] += 2; q.forEach(g => o.push({ p, g })); } return o; };

/* ---------- 点数 ---------- */
const up = (v, u) => Math.ceil(v / u - 1e-9) * u;
MJ.points = (han, fu, ym, dealer, tsumo, hb = 0) => {
  let b, nm = ''; if (ym) { b = 8000 * ym; nm = ym > 1 ? ['', '', 'ダブル', 'トリプル', '4倍', '5倍', '6倍'][Math.min(6, ym)] + '役満' : '役満'; } else if (han >= 13) { b = 8000; nm = '数え役満'; } else if (han >= 11) { b = 6000; nm = '三倍満'; } else if (han >= 8) { b = 4000; nm = '倍満'; } else if (han >= 6) { b = 3000; nm = '跳満'; } else { b = fu * Math.pow(2, han + 2); if (han >= 5 || b >= 2000) { b = 2000; nm = '満貫'; } }
  if (!tsumo) { const v = up(b * (dealer ? 6 : 4), 100); return { base: b, nm, tot: v, ron: v + 300 * hb }; }
  if (dealer) { const e = up(b * 2, 100); return { base: b, nm, tot: e * 3, all: e + 100 * hb }; }
  const d = up(b * 2, 100), n = up(b, 100); return { base: b, nm, tot: d + n * 2, od: d + 100 * hb, on: n + 100 * hb };
};

/* ---------- 役 ----------
 * x = { h:手の中(上がり牌をのぞく), m:鳴き, c:上がり牌, tsumo, rw:場風(27〜) , sw:自風, ri:0/1/2, ip, rin, chan, last, first:1(配牌のまま), dealer,
 *       dora:[種類], ura:[種類], o:{aka, kui, loc}, kf:槓振り, tg:燕返し, fr:人和 } */
MJ.judge = x => {
  const all = x.h.concat(x.c), c = cnt(all), M = x.m || [], kc = K(x.c), o = x.o || {}, men = M.every(q => q.t === 'a'), nk = M.length, ids = all.concat(...M.map(q => q.i)), ct = cnt(ids);
  if (nk ? MJ.shN(c, nk) >= 0 : sh(c, 0) >= 0) { if (!(o.loc && x.first && x.tsumo && !nk && MJ.shisan(c))) return null; }
  const suits = [0, 1, 2].filter(s => { for (let i = 0; i < 9; i++) if (ct[s * 9 + i]) return true; return false; }), hon = ct.slice(27).some(Boolean), kinds = ct.map((v, i) => v ? i : -1).filter(i => i >= 0);
  /* どんな形でも つく役 */
  const com = [], YM = []; if (x.ri === 2) com.push(['ダブル立直', 2]); else if (x.ri) com.push(['立直', 1]); if (x.ip && x.ri) com.push(['一発', 1]); if (x.tsumo && men) com.push(['門前清自摸和', 1]);
  if (x.rin) com.push(['嶺上開花', 1]); if (x.chan) com.push(['搶槓', 1]); if (x.last && !x.rin) com.push(x.tsumo ? ['海底摸月', 1] : ['河底撈魚', 1]);
  if (kinds.every(k => !isT(k)) && (men || o.kui)) com.push(['断幺九', 1]);
  if (suits.length === 1) com.push(hon ? ['混一色', men ? 3 : 2] : ['清一色', men ? 6 : 5]);
  if (o.loc) { if (x.tg) com.push(['燕返し', 1]); if (x.kf) com.push(['槓振り', 1]); if (x.fr) com.push(['人和', 5]); }
  if (x.first && x.tsumo) YM.push([x.dealer ? '天和' : '地和', 1]); if (suits.length === 0) YM.push(['字一色', 1]); if (!hon && kinds.every(isT)) YM.push(['清老頭', 1]); const G = new Set([19, 20, 21, 23, 25, 32]); if (kinds.every(k => G.has(k))) YM.push(['緑一色', 1]);
  if (o.loc && x.ri === 2 && x.last && !x.rin) YM.push(['石の上にも三年', 1]);
  let dn = 0, un = 0, rn = 0; (x.dora || []).forEach(k => { dn += ct[k]; }); if (x.ri) (x.ura || []).forEach(k => { un += ct[k]; }); if (o.aka) ids.forEach(i => { if (isRed(i)) rn++; });
  const R = []; const add = (y, fu, ym) => { if (ym.length) { R.push({ y: ym.map(q => [q[0], 13 * q[1]]), ym: ym.reduce((a, q) => a + q[1], 0), han: 13, fu: 0 }); return; } if (!y.length) return; const z = y.slice(); let han = y.reduce((a, q) => a + q[1], 0); if (dn) z.push(['ドラ', dn]); if (rn) z.push(['赤ドラ', rn]); if (un) z.push(['裏ドラ', un]); han += dn + un + rn; R.push({ y: z, ym: 0, han, fu }); };
  /* 国士・七対子・十三不塔 */
  if (!nk) {
    if (MJ.sh13(c) < 0) { const w = cnt(x.h), t13 = kinds.length === 13 && [...w.keys()].filter(isT).every(k => w[k] === 1); add([], 0, YM.concat([t13 ? ['国士無双十三面待ち', 2] : ['国士無双', 1]])); }
    if (MJ.sh7(c) < 0) { const y = com.concat([['七対子', 2]]), ym = YM.slice(); if (kinds.every(isT) && hon && suits.length) y.push(['混老頭', 2]); if (o.loc) { if (suits.length === 0) { ym.push(['大七星', 1]); } if (kinds.length === 7 && kinds.every(k => k > 9 && k < 17)) ym.push(['大車輪', 1]); if (suits.length === 3 && kinds.some(k => k > 26 && k < 31) && kinds.some(k => k > 30)) y.push(['五門斉', 2]); } add(y, 25, ym); }
    if (o.loc && x.first && x.tsumo && MJ.shisan(c)) add([], 0, [['十三不塔', 1]]);
  }
  /* ふつうの形 */
  if (MJ.shN(c, nk) < 0) for (const f of forms(c)) {
    if (f.g.length !== 4 - nk) continue; const op = M.map(q => ({ t: q.t === 'c' ? 's' : 't', k: Math.min(...q.i.map(K)), q: q.t === 'k' || q.t === 'a', o: q.t !== 'a', cl: 1 }));
    /* 上がり牌が どこに入ったか */ const W = []; if (f.p === kc) W.push(-1); f.g.forEach((g, i) => { if (g.t === 't' ? g.k === kc : kc >= g.k && kc <= g.k + 2) { if (!f.g.slice(0, i).some(h => h.t === g.t && h.k === g.k)) W.push(i); } });
    for (const w of W) {
      const g = f.g.map((q, i) => ({ t: q.t, k: q.k, o: i === w && q.t === 't' && !x.tsumo, w: i === w })).concat(op), sq = g.filter(q => q.t === 's'), tr = g.filter(q => q.t === 't'), y = com.slice(), ym = YM.slice();
      let wt = 'r'; if (w < 0) wt = 't'; else if (f.g[w].t === 't') wt = 's'; else { const d = kc - f.g[w].k; wt = d === 1 ? 'k' : (d === 2 && f.g[w].k % 9 === 0) || (d === 0 && f.g[w].k % 9 === 6) ? 'p' : 'r'; }
      const yk = k => (k > 30 ? 1 : 0) + (k === x.rw ? 1 : 0) + (k === x.sw ? 1 : 0), pin = men && sq.length === 4 && !yk(f.p) && wt === 'r'; if (pin) y.push(['平和', 1]);
      /* 役牌 */ for (const q of tr) { if (q.k > 30) y.push(['役牌 ' + MJ.name(q.k), 1]); else if (q.k > 26) { if (q.k === x.rw) y.push(['場風 ' + MJ.name(q.k), 1]); if (q.k === x.sw) y.push(['自風 ' + MJ.name(q.k), 1]); } }
      /* 順子の役 */ const n = {}; sq.forEach(q => { n[q.k] = (n[q.k] || 0) + 1; }); const tri = o.loc && Object.values(n).some(v => v > 2); if (tri) y.push(['一色三順', men ? 3 : 2]); else if (men) { const pr = Object.values(n).reduce((a, v) => a + (v >> 1), 0); if (pr > 1) y.push(['二盃口', 3]); else if (pr) y.push(['一盃口', 1]); }
      for (let i = 0; i < 7; i++) if (n[i] && n[i + 9] && n[i + 18]) { y.push(['三色同順', men ? 2 : 1]); break; } for (const s of [0, 9, 18]) if (n[s] && n[s + 3] && n[s + 6]) y.push(['一気通貫', men ? 2 : 1]);
      /* 端の役 */ const ends = g.every(q => q.t === 't' ? isT(q.k) : q.k % 9 === 0 || q.k % 9 === 6) && isT(f.p); if (ends) { if (!sq.length) { if (hon && suits.length) y.push(['混老頭', 2]); } else y.push(hon ? ['混全帯幺九', men ? 2 : 1] : ['純全帯幺九', men ? 3 : 2]); }
      /* 刻子の役 */ const an = tr.filter(q => !q.o).length, kn = g.filter(q => q.q).length, tk = tr.map(q => q.k); if (tr.length === 4) y.push(['対々和', 2]); if (an === 3) y.push(['三暗刻', 2]); if (an === 4) ym.push(wt === 't' ? ['四暗刻単騎', 2] : ['四暗刻', 1]); if (kn === 3) y.push(['三槓子', 2]); if (kn === 4) ym.push(['四槓子', 1]);
      for (let i = 0; i < 9; i++) if (tk.includes(i) && tk.includes(i + 9) && tk.includes(i + 18)) y.push(['三色同刻', 2]);
      const dg = tk.filter(k => k > 30).length, wd = tk.filter(k => k > 26 && k < 31).length; if (dg === 3) ym.push(['大三元', 1]); else if (dg === 2 && f.p > 30) y.push(['小三元', 2]); if (wd === 4) ym.push(['大四喜', 2]); else if (wd === 3 && f.p > 26 && f.p < 31) ym.push(['小四喜', 1]);
      if (o.loc) {
        const s2 = tk.filter(k => k < 27).sort((a, b) => a - b); let r = 1, b = 1; for (let i = 1; i < s2.length; i++) { r = s2[i] === s2[i - 1] + 1 && (s2[i] / 9 | 0) === (s2[i - 1] / 9 | 0) ? r + 1 : 1; b = Math.max(b, r); } if (b === 4) ym.push(['四連刻', 1]); else if (b === 3) y.push(['三連刻', 2]);
        if (suits.length === 3 && kinds.some(k => k > 26 && k < 31) && kinds.some(k => k > 30)) y.push(['五門斉', 2]); if (kinds.every(k => [18, 22, 24, 26, 33].includes(k)) && kinds.includes(33)) ym.push(['紅孔雀', 1]);
      }
      /* 九蓮宝燈 */ if (men && !nk && suits.length === 1 && !hon) { const s = suits[0] * 9, a = c.slice(s, s + 9), b9 = [3, 1, 1, 1, 1, 1, 1, 1, 3]; if (a.every((v, i) => v >= b9[i])) { a[kc - s]--; ym.push(a.every((v, i) => v === b9[i]) ? ['純正九蓮宝燈', 2] : ['九蓮宝燈', 1]); } }
      /* 符 */ let fu = 20; if (men && !x.tsumo) fu += 10; for (const q of tr) { let v = isT(q.k) ? 4 : 2; if (!q.o) v *= 2; if (q.q) v *= 4; fu += v; } fu += Math.min(4, 2 * yk(f.p)); if ('tkp'.includes(wt)) fu += 2; if (x.tsumo && !pin) fu += 2; if (pin && x.tsumo) fu = 20; else { if (fu === 20) fu = 30; fu = up(fu, 10); }
      add(y, fu, ym);
    }
  }
  if (!R.length) return null; let best = null; for (const r of R) { r.pt = MJ.points(r.han, r.fu, r.ym, x.dealer, x.tsumo, x.hb || 0); if (!best || r.pt.base > best.pt.base || (r.pt.base === best.pt.base && (r.han > best.han || (r.han === best.han && r.fu > best.fu)))) best = r; } return best;
};
/* 十三不塔(ローカル役): 配牌14枚が 1組の対子のほか ぜんぶ バラバラ */
MJ.shisan = c => { let p = 0; for (let i = 0; i < 34; i++) { if (c[i] > 2) return false; if (c[i] === 2) p++; if (c[i] && i < 27) { const q = i % 9; if ((q < 8 && c[i + 1]) || (q < 7 && c[i + 2])) return false; } } return p === 1; };

/* ---------- CPU の考え方 ---------- */
/* 進む牌の枚数。vis=見えている枚数 */
const ukeire = MJ.ukeire = (c, k, vis, s0) => { const s = s0 === undefined ? sh(c, k) : s0; let n = 0; for (let i = 0; i < 34; i++) { if (vis[i] > 3) continue; /* となりに何もない牌は 進まない */ if (!c[i] && s > 0 && !(i < 27 && ((i % 9 > 0 && c[i - 1]) || (i % 9 > 1 && c[i - 2]) || (i % 9 < 8 && c[i + 1]) || (i % 9 < 7 && c[i + 2]))) && !(k === 0 && isT(i) && MJ.sh13(c) === s)) continue; c[i]++; if (sh(c, k) < s) n += 4 - vis[i]; c[i]--; } return n; };
/* 危なさ 0〜100。R=リーチなど怖い人たち [{safe:Set(その人の捨て牌と通った牌)}] */
MJ.danger = (k, T, vis) => { let mx = 0; for (const t of T) { let d; if (t.safe.has(k)) d = 0; else if (k > 26) d = vis[k] > 2 ? 2 : vis[k] > 1 ? 12 : 30; else { const n = k % 9, b = k - n, sf = q => q >= 0 && q < 9 && t.safe.has(b + q); if (n === 0 || n === 8) d = sf(n ? 5 : 3) ? 10 : 34; else if (n < 3) d = sf(n + 3) ? 16 : 52 + n * 4; else if (n > 5) d = sf(n - 3) ? 16 : 52 + (8 - n) * 4; else d = sf(n - 3) && sf(n + 3) ? 18 : sf(n - 3) || sf(n + 3) ? 48 : 72; if (vis[k] > 2) d *= .6; } mx = Math.max(mx, d); } return mx; };
/* 捨てる牌をえらぶ。a={h, k, m, vis, dora, rw, sw, T:怖い人, lv, wall, no:切れない種類, plan} → 牌の番号 */
MJ.pickCut = a => {
  const c = cnt(a.h), kinds = [...new Set(a.h.map(K))].filter(k => !(a.no || []).includes(k)), L = kinds.length ? kinds : [...new Set(a.h.map(K))], base = []; let best = 99;
  for (const k of L) { c[k]--; const s = sh(c, a.k); c[k]++; base.push([k, s]); best = Math.min(best, s); }
  const val = k => { let v = 0; if (a.dora.includes(k)) v += 9; if (k < 27) { if (a.dora.some(d => d < 27 && (d / 9 | 0) === (k / 9 | 0) && Math.abs(d - k) < 3)) v += 2; const n = k % 9; v += [0, 1.2, 2.2, 3, 3.2, 3, 2.2, 1.2, 0][n]; } else { const y = (k > 30 ? 1 : 0) + (k === a.rw ? 1 : 0) + (k === a.sw ? 1 : 0); v += y ? (4 - a.vis[k] > 0 ? 2.4 * y : 0) + (c[k] > 1 ? 9 : 0) : c[k] > 1 ? 2 : -.6; }
    if (a.plan === 't' && isT(k)) v -= 12; if (a.plan && a.plan[0] === 'h' && k < 27 && (k / 9 | 0) !== +a.plan[1]) v -= 11; if (a.plan === 'p' && c[k] > 1) v += 8; return v; };
  const fold = a.T.length && a.lv > 0 && best > (a.lv > 1 ? 0 : 0) && (best > 1 || a.lv > 1 || Math.random() < .5) && !(best === 1 && a.dora.reduce((q, d) => q + c[d], 0) > 2);
  let bk = L[0], bv = -1e9; for (const [k, s] of base) {
    let v; if (fold) v = -MJ.danger(k, a.T, a.vis) * 3 - s * 6 - val(k) * .2; else { v = -(s - best) * 100; if (s === best) { c[k]--; const u = ukeire(c, a.k, a.vis, s); c[k]++; v += u * (s === 0 ? 1.4 : s === 1 ? 1 : .55); } v -= val(k) * (best > 1 ? 1.5 : .8); if (a.T.length && a.lv > 0) v -= MJ.danger(k, a.T, a.vis) * (best === 0 ? .12 : .32); if (a.lv === 0) v += Math.random() * 16; else if (a.lv === 1) v += Math.random() * 3; }
    if (v > bv) { bv = v; bk = k; }
  }
  const q = a.h.filter(i => K(i) === bk); return q.find(i => !isRed(i)) !== undefined ? q.find(i => !isRed(i)) : q[0];
};
/* 鳴いても 役が作れそうか。't'=タンヤオ 'y'=役牌 'h0〜2'=染め 'p'=対々 '' = 無理 */
MJ.plan = a => {
  const c = cnt(a.h), M = a.m, ks = M.map(q => ({ t: q.t, k: Math.min(...q.i.map(K)) })), yh = k => k > 30 || k === a.rw || k === a.sw; if (ks.some(q => q.t !== 'c' && yh(q.k))) return 'y'; for (let k = 27; k < 34; k++) if (yh(k) && (c[k] > 2 || (c[k] === 2 && a.vis[k] < 4 && a.hot === k))) return 'y';
  const n = [0, 0, 0]; let z = 0, t = 0, tt = 0; a.h.forEach(i => { const k = K(i); if (k > 26) z++; else n[k / 9 | 0]++; if (isT(k)) t++; }); for (let s = 0; s < 3; s++) if (n[s] + z + M.length * 3 >= (a.lv > 1 ? 10 : 11) && ks.every(q => q.k > 26 || (q.k / 9 | 0) === s)) return 'h' + s;
  if (a.o.kui && t <= (a.lv > 1 ? 2 : 1) && ks.every(q => q.t === 'c' ? q.k % 9 > 0 && q.k % 9 < 6 : !isT(q.k))) return 't'; for (let i = 0; i < 34; i++) if (c[i] > 1) tt++; if (tt + M.length >= 5 && ks.every(q => q.t !== 'c')) return 'p'; return '';
};
if (typeof module !== 'undefined') module.exports = MJ;
})();
