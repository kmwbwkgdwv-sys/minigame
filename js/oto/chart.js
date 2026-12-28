/* chart.js — 音ゲーの 譜面を 自動で 作る
 *  たたく所の 候補 [{ x:目もり, t:秒, d:のばせる長さ(秒), p:高さ, w:だいじさ, a:強さ, m:1=メロディー }] から、むずかしさに 合わせて えらんで 4つの列に ふり分ける。
 *  譜面 = [[ミリ秒, 列 0〜3, 長さミリ秒(0=ふつう)]…](時間の じゅん)。列 4 は 連打(4つの列 ぜんぶ): [ミリ秒, 4, 長さミリ秒, たたく回数] */
(function () {
'use strict';
const TW = window.TW, O = TW.Oto, Q = O.Q;
O.DF = ['かんたん', 'ふつう', 'むずかしい', 'おに'];
/* 1秒に たたく数の めやす、いちばん 近い間かく、のばす音に する長さ */
const NPS = [1.35, 2.6, 4.1, 6.4], GAP = [.4, .235, .142, .082], HOLD = [.62, .5, .58, .62], EN = [.74, .9, 1.04, 1.18];
/* 長押し: 音符の数に たいする わりあい・長さ(秒)の 下と上・つぎの長押しまで あける秒 */
const HS = [.2, .165, .13, .095], HL = [[.85, 2], [.7, 1.8], [.6, 1.6], [.52, 1.5]], HG = [1.5, 1, .8, .7];
/* 連打: 1秒に たたく回数・前と 後ろに あける秒・曲の中に いくつまで */
const RR = O.RR = [3.6, 5, 6.6, 8.2], RB = [.55, .36, .26, .2], RA = [.6, .42, .3, .24], RN = [3, 4, 4, 5]; O.rollN = (sec, df) => Math.max(4, Math.round(sec * RR[df === undefined ? 1 : df]));
/* 曲(compile の 結果)から 候補を ひろう */
O.cands = C => {
  const M = new Map(), at = x => { const k = Math.round(x); let c = M.get(k); if (!c) M.set(k, c = { x: k, t: C.T(x), d: 0, p: 0, w: 0, a: 0, m: 0 }); return c; };
  const DW = { s: 1.3, S: 1.5, c: 1.3, k: .9, K: .9, o: .9, j: .6, C: 2, D: 1.4, d: .9, t: 1.1, u: 1.1, v: 1.1, x: .8, r: .6, p: .7, b: .5 }, DA = { C: 3, s: 1, S: 1.2, c: 1, k: .6, K: .6, o: .6, D: 1.2, u: .5, v: .5, t: .5 };
  for (const [x, c, v] of C.drums) { const q = at(x); q.w += (DW[c] === undefined ? .28 : DW[c]) * v * (q.w ? .5 : 1); q.a += (DA[c] || 0) * v; }
  for (const [x, d, p, v] of C.harm) { const q = at(x); q.s = Math.max(q.s || 0, C.T(x + d) - q.t); if (q.m) continue; q.w = Math.max(q.w * .4 + 1.5 * v, q.w); q.p = q.p || p; }
  for (const [x, d, p, v] of C.arp) { const q = at(x); q.s = Math.max(q.s || 0, C.T(x + d) - q.t); if (q.m || q.p) continue; q.w = Math.max(q.w * .4 + v, q.w); q.p = p; }
  for (const [x, d, p, v] of C.mel) { const q = at(x); q.w = 3.3 + Math.min(1, d / Q * .3) + (v > 1 ? .5 : 0) + Math.min(1, q.w * .3); q.p = p; q.m = 1; q.d = C.T(x + d) - q.t; q.a += .8; }
  const L = [...M.values()].filter(c => c.x < C.end - 1).sort((a, b) => a.x - b.x); let sc = 0;
  for (const c of L) { while (sc < C.secs.length - 1 && C.secs[sc + 1].t <= c.x) sc++; const r = c.x % C.BR, b = c.x % Q; c.e = C.secs[sc].e; c.b = Math.floor(c.x / C.BR); const g = !r ? 1.3 : !b ? (r * 2 === C.BR ? 1.05 : .8) : b === Q / 2 ? 0 : b % 16 === 0 ? -.35 : b % 12 === 0 ? -.85 : -1.5; c.w += g; c.g = g; c.a += !r ? 1 : !b ? .4 : 0; }
  return L;
};
/* 連打を 入れる所(目もりの [はじめ, おわり])。もりあがる 手前と、曲の さいごの 音。
 *  sc=[[目もり, もりあがり 0〜3]…] BR=1小節 end=曲の おわり T=目もり→秒 last=さいごの音の 目もり len=曲の長さ(秒) */
O.rolls = (sc, BR, end, T, last, len, df) => {
  const o = [], bar = (T(end) - T(0)) / Math.max(1, end / BR), U0 = BR % (Q * 2) ? BR : BR / 2, u = bar * U0 / BR, k = Math.max(1, Math.round(2 / u) || 1), c = [];
  /* さいごの 「ジャーン」 */ if (last !== null && len - T(last) >= 1) { const e = Math.min(len - .08, T(last) + 1.9); let x = last; while (x < end * 1.2 && T(x + 6) <= e) x += 6; if (T(x) - T(last) > .85) o.push([last, x, 9]); }
  for (let i = 1; i < sc.length; i++) { const [x, e] = sc[i], p = sc[i - 1][1], a = x - U0 * k; if (T(x) < 7 || T(x) > len - 5 || !p || a < sc[i - 1][0] + U0) continue; c.push([a, x, (e > p ? 3 : e === p ? 1 : 0) + e * .5 + p * .2 - i * .01]); }
  c.sort((a, b) => b[2] - a[2]); for (const q of c) { if (o.length >= RN[df]) break; if (o.every(w => Math.abs(T(w[0]) - T(q[0])) > 7.5)) o.push(q); } /* つぎの拍の 音に かからないように 少し 手前で おわる */ return o.sort((a, b) => a[0] - b[0]).map(q => { let e = q[1]; if (q[2] !== 9) while (e > q[0] + Q && T(q[1]) - T(e) < .15) e -= 6; return [q[0], e]; });
};
/* 長押しに する 音を えらぶ(c.H = 長さの秒)。のびている メロディー → のびている 和音 → 小節の あたま の じゅん */
const holds = (L, df, RO, rnd) => {
  const [a, z] = HL[df], t0 = L[0].t, t1 = L[L.length - 1].t, C = [], want = Math.round(HS[df] * NPS[df] * (t1 - t0) * .96), BL = Math.max(4, (t1 - t0) / 8), lim = Math.ceil(want / BL) + 1, bl = new Map(), got = [];
  for (const c of L) { c.H = 0; if (c.g < -.4 || (df < 2 && c.g < 0)) continue; const m = c.m ? c.d : 0, p = Math.max(m, (c.s || 0) * .98); let s, len; if (m >= a * .92) { s = 3 + Math.min(m, z); len = m - .07; } else if (p >= a * .92) { s = 1.7 + Math.min(p, z) * .5; len = p - .07; } else if (c.g >= .75 && c.w >= 1.6) { /* みじかい音ばかりの 曲: 拍に 合わせて のばす */ s = .4; len = c.bt ? Math.ceil(a / c.bt) * c.bt - .1 : a; } else continue; len = Math.max(a * .85, Math.min(z, len)); if (RO.some(r => c.t < r[1] + RA[df] && c.t + len > r[0] - RB[df])) continue; s += (c.g >= 1 ? .7 : c.g >= .7 ? .35 : 0) + (c.e <= 1 ? .35 : 0) + rnd() * .6; C.push([c, len, s]); }
  C.sort((p, q) => q[2] - p[2]); for (const [c, len] of C) { if (got.length >= want) break; const k = Math.floor((c.t - t0) / BL), n = bl.get(k) || 0; if (n >= lim) continue; if (got.some(q => c.t < q.t + q.H + HG[df] && q.t < c.t + len + HG[df])) continue; c.H = len; got.push(c); bl.set(k, n + 1); }
  return got.sort((p, q) => p.t - q.t);
};
/* 候補 → 譜面。RO = 連打の所(秒の [はじめ, おわり]) */
O.make = (L, df, seed = 1, RO = []) => {
  if (!L.length) return []; const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(seed * 7919 + 13), mg = GAP[df], G0 = mg, S = [];
  if (RO.length) L = L.filter(c => !RO.some(r => c.t > r[0] - RB[df] && c.t < r[1] + (r[2] ? 9 : RA[df]) - .001)); if (!L.length) return []; const HD = holds(L, df, RO, rnd);
  /* 長押しの あいだに 出してよい音: かんたん=なし / ふつう=2回に 1回だけ、拍の あたまを はんたいの手で / その上=はんたいの手で 間を あけて */
  HD.forEach((h, i) => { h.K = df > 1 || (df === 1 && i % 2 === 1 && h.H > .8) ? 1 : 0; }); const inH = c => HD.find(h => c !== h && c.t > h.t + .005 && c.t < h.t + h.H + [.34, .2, .1, .1][df]), WG = [9, .36, .21, .15][df]; L = L.filter(c => { const h = inH(c); if (!h) return 1; if (!h.K) return 0; if (df === 1) return c.g >= .75 && c.t < h.t + h.H - .1 && c.t > h.t + .3; return 1; });
  /* ---- えらぶ: 小節ごとに だいじな物から ---- */
  const bars = new Map(); for (const c of L) { if (!bars.has(c.b)) bars.set(c.b, []); bars.get(c.b).push(c); } const ks = [...bars.keys()].sort((a, b) => a - b); let carry = 0;
  ks.forEach((k, i) => {
    const B = bars.get(k), t0 = B[0].t, t1 = i < ks.length - 1 && ks[i + 1] === k + 1 ? bars.get(ks[i + 1])[0].t : t0 + 2, sec = Math.max(.5, t1 - t0), e = B[0].e === undefined ? 2 : B[0].e; let want = NPS[df] * EN[e] * sec + carry; const mel = B.filter(c => c.m).length; want = Math.min(want, df < 2 ? Math.max(1, B.filter(c => c.w > 1.2).length) : B.filter(c => c.w > (df === 3 ? .1 : .55)).length); if (df === 3 && mel) want = Math.max(want, Math.min(mel, sec / mg * .8));
    const got = [], ok = c => { const mg = inH(c) ? WG : G0, no = g => { const d = Math.abs(g.t - c.t); return d < (inH(g) ? Math.max(mg, WG) : mg) - .002; }; for (let j = S.length - 1; j >= 0 && S[j].t > c.t - .5; j--) if (no(S[j])) return 0; for (const g of got) if (no(g)) return 0; return 1; };
    for (const c of B.slice().sort((a, b) => (b.H ? 1 : 0) - (a.H ? 1 : 0) || b.w - a.w || a.x - b.x)) { if (got.length + .5 > want && !c.H) break; if (ok(c) || c.H) got.push(c); } carry = U01(want - got.length); got.sort((a, b) => a.x - b.x); S.push(...got);
  });
  /* ---- のばす音 ---- */
  for (let i = 0; i < S.length; i++) { const c = S[i], n = S[i + 1]; c.h = 0; if (c.H) { c.h = c.H; continue; } if (!c.m || c.d < HOLD[df] || inH(c)) continue; let end = c.t + c.d - .07; if (df < 2 && n) end = Math.min(end, n.t - Math.max(.16, mg)); if (n && df >= 2) { /* のばしている間は はんたいの手だけで たたく。多すぎたら のばさない */ let k = 0; for (let j = i + 1; j < S.length && S[j].t < end + .1; j++) k++; if (k > 1 + c.d * (df === 3 ? 6 : 3.8)) end = Math.min(end, n.t - .12); } if (end - c.t >= HOLD[df] * .72) c.h = end - c.t; }
  /* ---- 列に ふり分ける: 音が 上がれば 右へ、下がれば 左へ。速い所は 左右の手を かわりばんこ ---- */
  const N = [], hand = l => l >> 1; let pl = -1, pp = 0, pt = -9, run = 0; const busy = [-9, -9, -9, -9], use = [0, 0, 0, 0];
  for (let i = 0; i < S.length; i++) {
    const c = S[i]; let lo = 1e9, hi = -1e9; for (let j = i; j >= 0 && S[j].t > c.t - 3.2; j--) if (S[j].p) { lo = Math.min(lo, S[j].p); hi = Math.max(hi, S[j].p); } for (let j = i + 1; j < S.length && S[j].t < c.t + 2.4; j++) if (S[j].p) { lo = Math.min(lo, S[j].p); hi = Math.max(hi, S[j].p); }
    const p = c.p || pp || 60, want = hi - lo < 3 ? 1.5 + (rnd() - .5) * 2.4 : U3((p - lo) / (hi - lo) * 3.3 - .15), dt = c.t - pt, up = c.p && pp ? Math.sign(c.p - pp) : 0; let best = 0, bs = 1e9; c.f = 0;
    const hh = [0, 1].map(h => busy[h * 2] > c.t - .1 || busy[h * 2 + 1] > c.t - .1); for (let l = 0; l < 4; l++) {
      if (hh[hand(l)] && !(hh[0] && hh[1])) continue; let s = Math.abs(l - want) * 1.1 + rnd() * .35 + Math.max(0, use[l] - 2.2) * .55; if (pl >= 0) { if (l === pl) s += dt < [.62, .36, .23, .17][df] ? (up || !c.p ? 7 : 3.4) : up ? 1.5 : -.7; if (hand(l) === hand(pl)) s += dt < .13 ? 6 : dt < .2 ? 2.6 : dt < .3 ? .9 : 0; if (up > 0 && l < pl) s += 1; if (up < 0 && l > pl) s += 1; if (Math.abs(l - pl) === 3 && dt < .16) s += .6; } if (s < bs) { bs = s; best = l; }
    }
    run = best === pl ? run + 1 : 0; if (run >= 3 && dt < .6) { best = best < 2 ? best + 2 : best - 2; if (hh[hand(best)]) best = pl; run = 0; } N.push([c.t, best, c.h, c]); for (let l = 0; l < 4; l++) use[l] *= .86; use[best]++; if (c.h) busy[best] = c.t + c.h; pl = best; if (c.p) pp = c.p; pt = c.t;
  }
  /* ---- 同時に たたく ---- */
  const TH = [99, 4.2, 2.35, 1.9][df], DG = [9, .4, .205, .163][df], out = []; let ld = -9; for (let i = 0; i < N.length; i++) { const [t, l, h, c] = N[i]; out.push([t, l, h]); const a = i ? t - N[i - 1][0] : 9, b = i < N.length - 1 ? N[i + 1][0] - t : 9, fin = i === N.length - 1; if ((c.a >= TH && a >= DG && b >= DG && t - ld >= [9, .9, .62, .33][df] || fin && df > 0)) { const o = l < 2 ? 1 : 0; if (N.some(q => q[2] && q[0] < t && q[0] + q[2] > t - .1)) continue; let m = o * 2 + (rnd() < .5 ? 0 : 1); const nx = N[i + 1]; if (nx && nx[1] === m && b < .3) m ^= 1; if (df === 1) m = 3 - l; out.push([t, m, h && df >= 2 && c.a > 3 ? h : h && df === 3 ? h : 0]); ld = t; } }
  /* のばす音の あいだに 同じ手の 音が 来ないように 切る */
  out.sort((a, b) => a[0] - b[0] || a[1] - b[1]); for (let i = 0; i < out.length; i++) { const q = out[i]; if (!q[2]) continue; for (let j = i + 1; j < out.length && out[j][0] < q[0] + q[2] + .14; j++) if (out[j][0] > q[0] + .001 && hand(out[j][1]) === hand(q[1])) { q[2] = out[j][0] - .14 - q[0]; break; } for (const r of RO) if (q[0] < r[0] && q[0] + q[2] > r[0] - .24) q[2] = r[0] - .24 - q[0]; if (q[2] < HOLD[df] * .6) q[2] = 0; }
  const o = out.map(q => [Math.round(q[0] * 1000), q[1], Math.round(q[2] * 1000)]); for (const r of RO) o.push([Math.round(r[0] * 1000), 4, Math.round((r[1] - r[0]) * 1000), O.rollN(r[1] - r[0], df)]); return o.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
/* 曲(compile の 結果)の 連打の所。目もり */
O.rollC = (C, df) => { let l = null; for (const m of [C.mel, C.harm]) for (const q of m) if (l === null || q[0] > l) l = q[0]; for (const q of C.drums) if (q[0] > l && 'CD'.includes(q[1])) l = q[0]; return O.rolls(C.secs.map(q => [q.t, q.e]), C.BR, C.end, C.T, l, C.len, df); };
/* 作る画面の「自動で 作る」: 目もりの 譜面にする */
O.auto = (z, G, df, on, seed, noR) => { const L = G.C ? O.cands(G.C) : O.candsF(on || [], G), T = x => G.T(x) / 1000, R = noR ? [] : G.C ? O.rollC(G.C, df) : O.rolls(G.secs.map(q => [Math.max(0, Math.round(G.X(q[0] * 1000) / (G.bt * Q)) * G.bt * Q), q[1]]), G.bt * Q, G.end, T, null, G.len, df), X = ms => { const x = G.X(ms), a = Math.round(x / 12) * 12, b = Math.round(x / 16) * 16; return Math.abs(a - x) <= Math.abs(b - x) + .8 ? a : b; }; return O.make(L, df, seed || df + 3, R.map(r => [T(r[0]), T(r[1])])).map(q => { if (q[1] === 4) { const r = R.find(r => Math.abs(T(r[0]) * 1000 - q[0]) < 2); return [r[0], 4, r[1] - r[0], q[3]]; } const x = X(q[0]); let l = q[2] ? Math.round((G.X(q[0] + q[2]) - x) / 12) * 12 : 0; if (l < 12) l = 0; return [x, q[1], l]; }); };
const U01 = x => Math.max(0, Math.min(1.5, x)), U3 = x => Math.max(0, Math.min(3, x));
/* むずかしさの 数字(1〜12)。1秒に たたく数・いちばん いそがしい 4秒・同じ列の 速い くりかえしで 決める */
O.level = nt => {
  nt = nt.filter(q => q[1] < 4); if (nt.length < 2) return 1; const n = nt.length, len = Math.max(4, (nt[n - 1][0] - nt[0][0]) / 1000); let pk = 0, j = 0, jk = 0; const last = [-9e9, -9e9, -9e9, -9e9]; for (let i = 0; i < n; i++) { while (nt[i][0] - nt[j][0] > 4000) j++; pk = Math.max(pk, (i - j + 1) / 4); const g = nt[i][0] - last[nt[i][1]]; if (g < 260) jk += (260 - g) / 260; last[nt[i][1]] = nt[i][0]; }
  const v = pk * .55 + n / len * .6 + jk / n * 3, P = [[0, 1], [1.2, 1], [2, 3], [3, 5], [4.6, 7], [6.4, 9], [8.4, 11], [10.5, 12], [99, 12]]; for (let i = 1; i < P.length; i++) if (v <= P[i][0]) return Math.max(1, Math.round(P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (v - P[i - 1][0]) / (P[i][0] - P[i - 1][0]))); return 12;
};
/* スマホの中の曲(js/oto/ana.js の 結果)から 候補を ひろう。G = OS.song の 形(目もり ⇔ 時刻) */
O.candsF = (on, G) => {
  const M = new Map(), bar = G.bt * Q, S = on.map(q => q[1]).sort((a, b) => a - b), md = S[Math.floor(S.length * .6)] || .5, lo = on.map(q => q[3]).sort((a, b) => a - b), lm = lo[Math.floor(lo.length * .75)] || 1;
  on.forEach((o, i) => { const x0 = G.X(o[0]); if (x0 < 0 || x0 > G.end) return; let b = null; for (const u of [12, 16]) { const x = Math.round(x0 / u) * u, d = Math.abs(G.T(x) - o[0]) + (u === 16 ? 9 : 0); if (!b || d < b[1]) b = [x, d]; } if (b[1] > 48) return; const x = b[0], q = M.get(x); if (q && q.n >= o[1]) return; let nx = 1e9; for (let j = i + 1; j < on.length && j < i + 12; j++) if (on[j][1] > o[1] * .62) { nx = on[j][0] - o[0]; break; } const r = x % bar, k = x % Q, g = !r ? 1.2 : !k ? (r * 2 === bar ? 1 : .8) : k === Q / 2 ? .1 : k % 16 === 0 ? -.3 : -.7, w = Math.min(2.6, o[1] / md * 1.5); M.set(x, { x, t: G.T(x) / 1000, n: o[1], d: Math.min(o[4], nx) / 1000, p: Math.round(o[2] * 14), w: w + g, m: o[4] > 420 && nx > 420 ? 1 : 0, a: Math.min(2.2, o[1] / md * .8) + (o[3] > lm ? .8 : 0) + (!r ? .8 : !k ? .3 : 0), e: 2, b: Math.floor(x / bar), g }); });
  const L = [...M.values()].sort((a, b) => a.x - b.x); let j = 0; const E = G.secs; for (const c of L) { while (j < E.length - 1 && E[j + 1][0] <= c.t + .01) j++; c.e = E[j] ? E[j][1] : 1; } return L;
};
/* もりあがり(2小節ごとに 0〜3 の 字)。rm = 0.25秒ごとの [大きさ, 変わり目の 多さ] */
O.energy = (rm, G) => { const st = G.bt * Q * 2, V = []; for (let x = 0; x < G.end; x += st) { const a = Math.max(0, G.T(x) / 250 | 0), b = Math.max(a + 1, G.T(Math.min(G.end, x + st)) / 250 | 0); let s = 0, m = 0, n = 0; for (let i = a; i < b && i < rm.length; i++) { s += rm[i][0] ** 2; m += rm[i][1]; n++; } V.push(n ? Math.sqrt(s / n) * (1 + .02 * m / n) : 0); } const o = V.slice().sort((p, q) => p - q), c = f => o[Math.floor(o.length * f)] || 0; return V.map(v => v < c(.98) * .3 ? 0 : v >= c(.62) ? 3 : v >= c(.3) ? 2 : 1).join(''); };
/* ゲームの曲の 譜面(1回 作ったら とっておく) */
const CC = {}, CH = {};
O.comp = id => CC[id] || (CC[id] = O.compile(typeof id === 'string' ? O.song(id) : id));
O.chart = (id, df) => { const k = id + '/' + df; return CH[k] || (CH[k] = O.make(O.cands(O.comp(id)), df, df + 3, O.rollC(O.comp(id), df).map(r => [O.comp(id).T(r[0]), O.comp(id).T(r[1])]))); };
/* ★の数と 長さ(秒)。一覧を すぐ 出せるように、しらべた 結果を 書いておく(曲を 直したら 作り直す) */
const LV = {dash: [2, 4, 8, 11], neon: [2, 4, 8, 9], pixel: [2, 4, 7, 11], samu: [3, 4, 7, 11], mash: [3, 4, 7, 9], samba: [3, 4, 8, 10], waltz: [3, 4, 7, 9], jazz: [2, 4, 6, 7], star: [1, 3, 6, 6], boss: [2, 5, 8, 9], disco: [3, 4, 8, 9], ondo: [3, 4, 8, 10], cancan: [2, 3, 7, 11], turk: [2, 4, 8, 10], grieg: [2, 4, 8, 10], canon: [2, 4, 7, 8], elise: [2, 4, 8, 9], tell: [2, 4, 7, 10], swan: [2, 4, 7, 11], fate: [2, 4, 7, 11], saints: [2, 5, 7, 9], alps: [3, 5, 8, 10], kira: [2, 5, 8, 9], neko: [3, 4, 8, 9], mz40: [2, 4, 8, 9]}, LEN = {dash: 55.2, neon: 61.8, pixel: 55.4, samu: 57.8, mash: 64.9, samba: 64.5, waltz: 54.2, jazz: 56.8, star: 67.8, boss: 53.1, disco: 64.8, ondo: 57.5, cancan: 52.7, turk: 59.1, grieg: 70.9, canon: 62.4, elise: 69.1, tell: 62.3, swan: 59.3, fate: 59.3, saints: 65.9, alps: 71.9, kira: 72.4, neko: 62.6, mz40: 68.6};
O.len = id => LEN[id] || O.comp(id).len; O.LV0 = LV;
O.levels = id => { const k = '_' + id; return LV[id] || CH[k] || (CH[k] = [0, 1, 2, 3].map(d => O.level(O.chart(id, d)))); };
})();
