/* ai.js — カードバトルの CPU。自分の番に できることを ためしに 計算して、一番よさそうな うごきを えらぶ
 *  相手の手札や、自分の山札の ならびは 見ない(山札は 計算の前に まぜる)。
 *  G.think(S, p, つよさ) → {step(ms)} を 少しずつ 呼ぶと、決まった時に うごき(['p',…] など)が 返る */
(function (root) {
'use strict';
const TW = root.TW || (root.TW = {}), G = TW.Tcg || (TW.Tcg = {}), K = G.K, atk = G.atk, has = (u, k) => u.k.includes(k);
/* ---------- 能力の 値打ち ---------- だいたい「攻撃1・体力1 = 1点ずつ」の めもり */
const n0 = v => typeof v === 'number' ? v : v[0] === '=' ? 3 : (parseInt(v, 10) || 1) + 1;
const tokV = i => { const c = G.C[i]; if (!c) return 1; if (c.k === 'f') { let v = c.a + c.h; for (const k of c.kw) v += { G: .6, S: c.a, K: 1.8, D: c.a * .4, B: 1.2, H: .8, W: c.a * .6 }[k] || 0; return v * .8; } return .9 * c.fx.reduce((s, f) => s + sum(f.o), 0); };
const opV = o => {
  const k = o[0], w = o[1], t = typeof w === 'string' ? w[0] : ''; switch (k) {
    case '?': return Math.max(sum(o[1]), sum(o[2])) + .3; case 'd': { const n = n0(o[2]), r = o[3] ? n0(o[3]) : 1; return { e: n * 1.05, x: n * 1.25, E: n * 2.1, F: n * 1.1, r: n * .95 * r, R: n * .95 * r, L: n, M: -n * .6, h: n, s: -n }[t] || n; }
    case 'h': return n0(o[2]) * ({ M: .5, A: .9 }[t] || .5); case 'k': return { e: 5.5, h: 6, E: 11, F: 6, r: 5, a: -2.5, s: 0 }[t] || 5; case 'v': return t === 'E' ? 12 : 6; case 'b': return { e: 3, E: 8, a: -.5 }[t] || 3; case 'z': return t === 'E' ? 3.2 : 1.3; case 't': return 4.5; case 'x': return 9;
    case 'p': case 'P': { const v = n0(o[2]) + (o[3] ? n0(o[3]) : 0), m = { A: 2.1, a: .95, q: .9, s: 1, E: -2.1, e: -1 }[t] || 1; return v * m * (k === 'P' ? .5 : 1); } case 'g': return o[2] === 'R' ? 0 : { A: 2.4, s: .8, a: 1.1, M: 1.5, q: 1 }[t] || 1; case 'w': return 4;
    case 'u': return n0(o[2] || 1) * (w === '@' ? 3 : tokV(G.T[w])); case 'c': return 2 * n0(w); case 'cf': case 'cs': case 'ca': return 2.1 * w; case 'i': return (o[2] || 1) * Math.min(1.2, Math.max(.7, tokV(w === '@' ? 0 : G.T[w]))); case 'm': return w; case 'M': return 2.4; case 'o': return .3 * w; case 'y': return .8 * w; case 'j': return w === 'r' ? .9 * o[2] : 2.6 * o[2]; case 'n': return -1.6 * w; case 're': return w * 1.25;
  } return 0;
};
const sum = l => l.reduce((s, o) => s + opV(o), 0), fv = f => (f.c ? .6 : 1) * sum(f.o) + (f.a ? .35 * Math.max(0, sum(f.a.o) - sum(f.o)) : 0);
G.opV = opV; G.fxV = fv;
/* 場に いる間の 値打ち: やられた時 / くりかえし はたらく物 */
const pre = () => { for (const i in G.C) { const c = G.C[i]; let l = 0, t = 0, e = 0; for (const f of c.fx) { const v = fv(f); if (f.w === 'L') l += v; else if (f.w === 'E') e += v; else if (f.w !== 'P') t += v * ({ T: 1.5, B: 1.3, S: 1.2, C: 1.1, K: 1.1, H: 1.1, Y: 1, D: .7, A: 1 }[f.w] || 1); } c.vl = l; c.vt = t; c.ve = e; } };
const unitV = G.unitV = u => {
  const c = G.C[u.c]; if (c.vl === undefined) pre(); if (c.k !== 'f') return u.n > 0 ? c.vl * (1 - .1 * u.n) + c.vt * Math.min(3, u.n) * .55 : c.vt * 1.9 + .4; const a = atk(u), h = u.h; let v = .95 * a + .85 * h + .45 + c.vl * .75 + c.vt * 1.05;
  if (u.k) { if (has(u, 'G')) v += .35 + .12 * h; if (has(u, 'K')) v += 1.7; if (has(u, 'D')) v += .45 * a; if (has(u, 'B')) v += .8 + .3 * a; if (has(u, 'H')) v += .4 + .15 * a; if (has(u, 'W')) v += .7 * a; if (has(u, 'N')) v += .5; } if (!a) v *= .75; if (u.z) v -= .55 * a + .2; return v;
};
const lead = (h, m) => { const x = h * 20 / m; return x <= 0 ? -30 : .5 * x + 6 * (1 - Math.exp(-x / 6)); };
/* いまの ようすの よさ(チーム t から見て) */
G.value = (S, t, p, W) => {
  if (S.ov) return S.ov.w === t ? 1e5 : S.ov.w < 0 ? 0 : -1e5; const L = S.L; let v = (lead(L[t].h, L[t].m) - lead(L[1 - t].h, L[1 - t].m) * W.f) * (L[t].m / 20) + (L[t].b ? 1.6 : 0) - (L[1 - t].b ? 1.6 : 0), foe = 0, guard = 0, big = 0;
  for (let k = 0; k < S.P.length; k++) {
    const P = S.P[k], my = P.t === t, s = my ? 1 : -1; for (const u of P.bd) { v += s * unitV(u); if (u.a !== undefined && G.C[u.c].k === 'f') { if (!my) { if (!u.z) { const a = atk(u) * (has(u, 'W') ? 2 : 1); foe += a; if (a > big) big = a; } } else if (has(u, 'G') && !has(u, 'H')) guard++; } }
    v += s * (P.hd.length * W.h + P.ep * W.e + (P.q - P.tt) * 1.9); if (my) { if (P.hd.length > 7) v -= (P.hd.length - 7) * .5; for (const H of P.hd) { if (G.C[H.c].tk) v -= W.h - .7; if (H.m < 0) v -= H.m * .55; if (H.b) v += Math.min(H.b, 8) * .3; } if (P.c === 4) v += Math.min(P.so, 12) * .24; for (const u of P.bd) for (const f of G.C[u.c].fx) if (f.w === 'T' && f.c && f.c[0] === 'c' && k === p && P.cb >= +f.c.slice(1)) v += sum(f.o) * .9; }
  }
  /* 次の番に やられそうか */ if (W.d) { const x = foe - (guard ? Math.min(foe, guard * Math.max(big, foe / 3)) : 0), h = L[t].h; if (x >= h) v -= 14 * W.d; else v -= .1 * x * W.d + (x > h * .6 ? 1.5 * W.d : 0); } return v;
};
/* ---------- できること ぜんぶ ---------- */
const combos = (S, p, ks, src) => { let l = [{}]; for (const k of ks) { const t = G.tgs(S, p, k, src); if (!t.length) continue; const n = []; for (const o of l) for (const id of t) n.push(Object.assign({}, o, { [k]: id })); l = n.length > 30 ? n.slice(0, 30) : n; } return l; };
G.moves = (S, p) => {
  const P = S.P[p], o = []; if (S.ov || P.t !== S.at || P.dn || S.ph !== 'go') return o; const seen = new Set();
  P.hd.forEach((H, i) => { const key = H.c + '_' + H.m + '_' + H.b; if (seen.has(key)) return; seen.add(key); if (G.why(S, p, i)) return; const c = G.C[H.c], z = G.cost(S, p, H)[1], x = { p, cb: P.cb, z, b: H.b }, q = G.choice(S, c, 'P', x); for (let ch = 0; ch < (q ? 2 : 1); ch++) { x.ch = ch; const ks = G.needs(S, c, 'P', x); if (c.k === 's' && !ks.every(k => G.tgs(S, p, k).length)) continue; for (const T of combos(S, p, ks)) o.push(['p', i, T, ch]); } });
  const ev = G.canEvo(S, p); for (const u of P.bd) { for (const r of G.reach(S, p, u)) o.push(['a', u.u, r]); if (ev && !u.e && G.C[u.c].k === 'f') { const c = G.C[u.c], x = { p, u }, q = G.choice(S, c, 'E', x); for (let ch = 0; ch < (q ? 2 : 1); ch++) { x.ch = ch; for (const T of combos(S, p, G.needs(S, c, 'E', x), u.u)) o.push(['e', u.u, T, ch]); } } } return o;
};
/* ---------- 考える ---------- */
/* つよさ: w=いっしょに 考える道の数 z=まよい d=守りを 考えるか */
const LV = G.LV = [{ w: 1, z: 4.6, d: .15, dp: 4 }, { w: 2, z: .9, d: .8, dp: 8 }, { w: 6, z: 0, d: 1, dp: 11, r: 7 }]; /* r=あいての お返しを 読む 数 */
G.think = (S, p, lv, o) => {
  const Q = Object.assign({ f: 1, h: 1.55, e: 2.2 }, LV[lv], o), t = S.P[p].t, R = { r: (Math.random() * 2 ** 31) | 0 }, rz = () => Q.z ? (G.rnd(R) - .5) * Q.z * 2 : 0; const s0 = G.clone(S), P0 = s0.P[p]; const dk = P0.dk.slice(0, P0.di); for (let i = dk.length - 1; i > 0; i--) { const j = Math.floor(G.rnd(R) * (i + 1)); [dk[i], dk[j]] = [dk[j], dk[i]]; } P0.dk = dk; if (P0.dn) return { step: () => ['x'] };
  let beam = [{ S: s0, f: null, v: G.value(s0, t, p, Q) }], best = { v: beam[0].v + (Q.z ? rz() * .5 : 0), f: null }, next = [], bi = 0, mv = null, mi = 0, dp = 0, seen = new Set(), done = null, fin = false;
  const top = []; let ri = 0, rb = null; /* さいごの ようすの よい順。あいての 番の 攻撃を 1回 読んで 決める */
  const keep = (S, f, v) => { if (!Q.r || (top.length >= Q.r && v <= top[top.length - 1].v)) return; let i = top.length; while (i > 0 && top[i - 1].v < v) i--; top.splice(i, 0, { S, f, v }); if (top.length > Q.r) top.pop(); };
  const reply = b => { const s = G.clone(b.S); s.r = (G.rnd(R) * 4294967296) | 0; s.P.forEach((P, k) => { if (P.t === t) { if (k !== p) P.dn = 1; } else P.hd = []; }); G.act(s, p, ['x']); const F = { f: 1, h: 1.55, e: 2.2, d: 0 }; for (let k = 0; k < s.P.length && !s.ov; k++) { if (s.P[k].t === t) continue; s.P[k].hd = []; for (let n = 0; n < 9 && !s.ov; n++) { let bv = G.value(s, 1 - t, k, F) + .01, bs = null; for (const A of G.moves(s, k)) { const q = G.clone(s); if (!G.act(q, k, A)) continue; const v = G.value(q, 1 - t, k, F); if (v > bv) { bv = v; bs = q; } } if (!bs) break; s.P = bs.P; s.L = bs.L; s.ov = bs.ov; s.r = bs.r; s.u = bs.u; } } return b.v * .5 + G.value(s, t, p, F) * .5; };
  const end = () => { if (Q.r && top.length > 1 && ri < top.length) { const v = reply(top[ri]); if (!rb || v > rb.v) rb = { v, f: top[ri].f }; if (++ri < top.length) return null; } return done = (rb ? rb.f : best.f) || ['x']; }; keep(s0, null, best.v);
  return { step(ms) {
    if (done) return done; const T = ms ? performance.now() + ms : 0; for (;;) {
      if (fin) { const q = end(); if (q || (T && performance.now() > T)) return q; continue; } if (!mv) { if (bi >= beam.length) { if (!next.length || ++dp >= Q.dp) { fin = true; continue; } next.sort((a, b) => b.v - a.v); beam = next.slice(0, Q.w); next = []; bi = 0; continue; } mv = G.moves(beam[bi].S, p); mi = 0; }
      if (mi >= mv.length) { mv = null; bi++; continue; } const A = mv[mi++], b = beam[bi], s = G.clone(b.S); s.r = (G.rnd(R) * 4294967296) | 0; if (!G.act(s, p, A)) continue; const v = G.value(s, t, p, Q) + rz(), f = b.f || A; if (v > 5e4) return done = f; if (v > best.v) best = { v, f }; keep(s, f, v); const key = v.toFixed(3) + '|' + s.P[p].p + '|' + s.P[p].hd.length + '|' + s.L[1 - t].h; if (!Q.z && seen.has(key)) continue; seen.add(key); next.push({ S: s, f, v }); if (T && performance.now() > T) return null;
    }
  } };
};
/* はじめの手札で かえる札 */
G.thinkMu = (S, p, lv) => { const P = S.P[p], o = []; let low = 0; P.hd.forEach((H, i) => { const c = G.C[H.c]; if (c.co > (P.t === S.ft ? 3 : 4) || (c.k !== 'f' && c.co < 2 && lv > 0)) o.push(i); else low++; }); return o; };
if (typeof module !== 'undefined') module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
