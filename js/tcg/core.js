/* core.js — カードバトルの ルール(画面なし。計算だけ)
 *
 *  S = 1つの対戦の ようす。JSON に できる物だけで できている(リーダーの端末が 決めて 全員に 配る)
 *   md 1=1対1 2=2対2   P[人] = {t:チーム c:流派 dk:山札 di:山札の のこり hd:手札 bd:場 p:気力 q:気力の最大 ep:進化できる回数 …}
 *   L[チーム] = リーダー {h:体力 m:最大 b:バリア}   at:いま どちらの番か   tn:何番目の番か   ov:おわり {w:勝ったチーム}
 *  カードの能力は fx=[{w:きっかけ, c:条件, o:[やること], a:{c,o} かわりに}] という データ。書きかたは cards.js の はじめ
 *  だれを: 仲間は 通し番号(uid)、リーダーは -1(チーム0) -2(チーム1) */
(function (root) {
'use strict';
const TW = root.TW || (root.TW = {}), G = TW.Tcg || (TW.Tcg = {});
const K = G.K = { HAND: 9, BD: [0, 5, 4], PP: 10, HP: [0, 20, 26], DECK: 40, SAME: 3, EP: [2, 3], ET: 4, MIN: 3, MAXT: 60 };
const rnd = S => { let t = S.r = (S.r + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
G.rnd = rnd;
const pickR = (S, a) => a[Math.floor(rnd(S) * a.length)], ev = (S, ...a) => { if (S.ev) S.ev.push(a); };
const card = G.card = i => G.C[i], has = (u, k) => u.k.includes(k);

/* ---------- はじめ ---------- decks=[{c:流派, l:[40枚の番号]}] 人の順。first=先攻のチーム */
G.create = (md, decks, seed, first) => {
  const S = { md, r: seed | 0, tn: 0, at: 0, ft: 0, u: 1, ov: null, ph: 'mu', L: [0, 1].map(() => ({ h: K.HP[md], m: K.HP[md], b: 0 })), P: [], ev: null };
  S.ft = S.at = first === undefined ? (rnd(S) < .5 ? 0 : 1) : first;
  decks.forEach((d, k) => {
    const t = md === 2 ? k >> 1 : k, dk = d.l.slice(); for (let i = dk.length - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1)); [dk[i], dk[j]] = [dk[j], dk[i]]; }
    S.P.push({ t, c: d.c, dk, di: dk.length, hd: [], bd: [], p: 0, q: 0, ep: K.EP[t === S.ft ? 0 : 1], eu: 0, so: 0, cb: 0, sp: 0, kd: [], dn: 0, tt: 0, mu: 0, ft: 0 });
  });
  for (const P of S.P) for (let i = 0; i < K.MIN; i++) P.hd.push({ c: P.dk[--P.di], m: 0, b: 0 }); return S;
};
/* はじめの手札の 引き直し。ix=かえる札の 番号 */
G.redraw = (S, p, ix) => {
  const P = S.P[p]; if (P.mu || S.ph !== 'mu') return false; P.mu = 1; const n = ix.filter(i => i >= 0 && i < P.hd.length), back = n.map(i => P.hd[i].c); P.dk = P.dk.slice(0, P.di);
  for (const i of n) P.hd[i] = { c: P.dk[--P.di], m: 0, b: 0 }; P.dk = P.dk.slice(0, P.di); for (const c of back) P.dk.splice(Math.floor(rnd(S) * (P.dk.length + 1)), 0, c); P.di = P.dk.length;
  if (S.P.every(q => q.mu)) { S.ph = 'go'; begin(S); } return true;
};

/* ---------- さがす ---------- */
const mates = (S, t) => S.P.filter(P => P.t === t), isF = u => G.C[u.c].k === 'f';
const find = G.find = (S, id) => { for (let p = 0; p < S.P.length; p++) { const b = S.P[p].bd; for (let i = 0; i < b.length; i++) if (b[i].u === id) return { p, i, u: b[i], t: S.P[p].t }; } return null; };
const fols = (S, t, not) => { const o = []; for (const P of S.P) if (P.t === t) for (const u of P.bd) if (u.u !== not && isF(u)) o.push(u); return o; };
G.fols = fols;
const okF = (u, f) => { if (!f) return true; const n = +f.slice(1) || 0; switch (f[0]) { case 'h': return u.h <= n; case 'a': return atk(u) <= n; case 'A': return atk(u) >= n; case 'd': return u.h < u.m; case 'g': return has(u, 'G'); case 'c': return G.C[u.c].co <= n; case 'e': return !!u.e; } return true; };
const atk = G.atk = u => Math.max(0, u.a + (u.ta || 0));
/* えらべる相手。code: e=相手の仲間 a=味方の仲間(自分いがい) x=相手の仲間か リーダー */
const tgs = G.tgs = (S, p, code, src) => {
  const t = S.P[p].t, c = code[0], f = code.slice(2); if (c === 'a') return fols(S, t, src).filter(u => okF(u, f)).map(u => u.u);
  const o = fols(S, 1 - t).filter(u => !has(u, 'H') && !has(u, 'N') && okF(u, f)).map(u => u.u); if (c === 'x') o.push(-(2 - t)); return o;
};

/* ---------- 条件 ---------- x={p:だれの u:どの仲間 cb:この前に使った枚数 z:全力の気力} */
const cnt = (S, p, k, x) => { const P = S.P[p]; switch (k) { case 'h': return P.hd.length; case 'f': return fols(S, P.t, x && x.u ? x.u.u : 0).length; case 'e': return fols(S, 1 - P.t).length; case 's': return P.sp; case 'c': return x && x.cb !== undefined ? x.cb : P.cb; case 'k': return P.kd.length; case 'a': return P.bd.filter(u => !isF(u)).length; case 'o': return P.so; case 'p': return P.p; } return 0; };
const cond = G.cond = (S, c, x) => {
  if (!c) return true; const n = +c.slice(1) || 0, P = S.P[x.p]; switch (c[0]) {
    case 'c': return cnt(S, x.p, 'c', x) >= n; case 's': return P.so >= n; case 'm': return P.q >= 7; case 'z': return x.z >= n; case 't': return P.sp >= n; case 'a': return cnt(S, x.p, 'a') >= n;
    case 'f': return cnt(S, x.p, 'f', x) >= n; case 'l': return S.L[P.t].h <= S.L[P.t].m / 2; case 'e': return !!(x.u && x.u.e); case 'h': return P.hd.length >= n; case 'j': return P.hd.length <= n; case 'k': return P.kd.length >= n; case 'w': return cnt(S, x.p, 'e') >= n;
  } return false;
};
/* いま はたらく「やること」。条件が 合わなければ 空 */
const live = (S, f, x) => { if (f.a && cond(S, f.a.c, x)) return f.a.o; return cond(S, f.c, x) ? f.o : null; };
const codesOf = (o, ch, out) => { for (const q of o) { if (q[0] === '?') codesOf(q[1 + (ch || 0)], 0, out); else if (typeof q[1] === 'string' && 'eax'.includes(q[1][0]) && (q[1].length === 1 || q[1][1] === ':') && !out.includes(q[1]) && 'dhkvbzpPgwtx'.includes(q[0][0]) && !/^(cs|re)/.test(q[0])) out.push(q[1]); } return out; };
/* えらぶ必要がある物。[code…]。w=きっかけ */
G.needs = (S, c, w, x) => { const out = []; for (const f of c.fx) { if (f.w !== w) continue; const o = live(S, f, x); if (o) codesOf(o, x.ch, out); } return out; };
/* 「どちらかを えらぶ」が あるか */
G.choice = (S, c, w, x) => { for (const f of c.fx) { if (f.w !== w) continue; const o = live(S, f, x); if (o) for (const q of o) if (q[0] === '?') return q; } return null; };

/* ---------- コスト ---------- [はらう気力, 全力の気力(0=ふつう)] */
G.cost = (S, p, H) => {
  const P = S.P[p], c = G.C[H.c]; let v = c.co + H.m; if (c.bo === 'c') v -= H.b; if (c.dc) v -= cnt(S, p, c.dc); v = Math.max(0, v); let z = 0; for (const f of c.fx) { for (const q of [f.c, f.a && f.a.c]) if (q && q[0] === 'z') { const n = +q.slice(1); if (P.p >= n && n > z) z = n; } } return z ? [Math.max(z, v), z] : [v, 0];
};
/* 手札の i番目を 使えるか。使えないときは わけ(文字) */
G.why = (S, p, i) => {
  const P = S.P[p], H = P.hd[i]; if (!H || S.ov || S.ph !== 'go') return 'no'; if (P.t !== S.at || P.dn) return 'turn'; const c = G.C[H.c], [v, z] = G.cost(S, p, H); if (v > P.p) return 'pp'; if (c.k !== 's') return P.bd.length >= K.BD[S.md] ? 'full' : '';
  const x = { p, cb: P.cb, z, b: H.b }, q = G.choice(S, c, 'P', x), one = ch => { x.ch = ch; const n = G.needs(S, c, 'P', x); return n.every(k => tgs(S, p, k).length); }; return (q ? one(0) || one(1) : one(0)) ? '' : 'tgt';
};

/* ---------- ダメージ・回復 ---------- */
const over = (S, w, r) => { if (!S.ov) { S.ov = { w, r }; ev(S, 'wn', w, r); } };
function hurt(S, ref, n, src, how) {
  if (S.ov) return 0; if (ref < 0) { const t = -ref - 1, L = S.L[t]; if (n <= 0) return 0; if (L.b) { L.b = 0; ev(S, 'bl', ref); return 0; } L.h -= n; ev(S, 'dm', ref, n, L.h, src || 0, how || ''); if (L.h <= 0) over(S, 1 - t, 'hp'); return n; }
  const q = find(S, ref); if (!q || !isF(q.u) || q.u.x) return 0; const u = q.u; if (n <= 0) return 0; if (has(u, 'B')) { u.k = u.k.replace('B', ''); ev(S, 'bl', ref); return 0; }
  u.h -= n; ev(S, 'dm', ref, n, u.h, src || 0, how || ''); if (u.h <= 0) u.x = 1; else fxOf(S, q.p, u, 'D', {}); return n;
}
function heal(S, ref, n, p) {
  if (S.ov || n <= 0) return 0; if (ref < 0) { const t = -ref - 1, L = S.L[t], v = Math.min(n, L.m - L.h); if (v <= 0) { ev(S, 'he', ref, 0, L.h); return 0; } L.h += v; ev(S, 'he', ref, v, L.h); fire(S, 'H', t); return v; }
  const q = find(S, ref); if (!q) return 0; const u = q.u, v = Math.min(n, u.m - u.h); if (v > 0) { u.h += v; ev(S, 'he', ref, v, u.h); } return v;
}
const buff = (S, u, a, h, tmp) => { if (tmp) u.ta = (u.ta || 0) + a; else u.a = Math.max(0, u.a + a); u.h += h; u.m = Math.max(1, u.m + h); if (u.h <= 0) u.x = 1; ev(S, 'bf', u.u, a, h, atk(u), u.h, u.m, tmp ? 1 : 0); };
const give = (S, u, ks) => { let n = ''; for (const k of ks) if (!has(u, k)) n += k; if (n) { u.k += n; ev(S, 'kw', u.u, n, u.k); } };

/* ---------- きっかけ ---------- */
let depth = 0;
function fxOf(S, p, u, w, x) { const c = G.C[u.c]; if (!c.on.includes(w) || S.ov || depth > 24) return; for (const f of c.fx) if (f.w === w) go(S, f, Object.assign({ p, u }, x), w); }
/* チーム(own=その人だけ)の 場の物が いっせいに 反応する */
function fire(S, w, t, own = -1, not = 0) { if (S.ov) return; const l = []; S.P.forEach((P, p) => { if (P.t === t && (own < 0 || own === p)) for (const u of P.bd) if (u.u !== not && !u.x && G.C[u.c].on.includes(w)) l.push([p, u]); }); for (const [p, u] of l) if (!u.x) fxOf(S, p, u, w, {}); }
function go(S, f, x, w) {
  const alt = f.a && cond(S, f.a.c, x), c = alt ? f.a.c : f.c; if (!alt && !cond(S, f.c, x)) return; if (c && c[0] === 's') { const P = S.P[x.p]; P.so -= +c.slice(1); ev(S, 'so', x.p, P.so); }
  if (x.u && 'LTBSCDKHYA'.includes(w)) ev(S, 'tr', x.u.u, w); depth++; try { run(S, alt ? f.a.o : f.o, x); } finally { depth--; }
}
/* 数。3 / 3+b(しおの回数) / =h(手札の数)… */
const num = (S, v, x) => { if (typeof v === 'number') return v; if (v[0] === '=') return cnt(S, x.p, v[1], x) + (+v.slice(2) || 0); const q = v.split('+'); return +q[0] + (q[1] === 'b' ? x.b || 0 : 0); };
/* だれに → 番号の ならび */
function whom(S, code, x) {
  const P = S.P[x.p], t = P.t, me = x.u ? x.u.u : 0, f = code.slice(2), c = code[0], al = l => l.filter(u => !u.x && okF(u, f)).map(u => u.u); switch (c) {
    case 'e': case 'a': case 'x': { const v = x.T && x.T[code]; return v === undefined || v === null || (v > 0 && !find(S, v)) ? [] : [v]; }
    case 'E': return al(fols(S, 1 - t)); case 'A': return al(fols(S, t, me)); case 'F': return al(fols(S, t, me)).concat(al(fols(S, 1 - t)));
    case 'r': { const l = al(fols(S, 1 - t)); return l.length ? [pickR(S, l)] : []; } case 'R': { const l = al(fols(S, 1 - t)); l.push(-(2 - t)); return [pickR(S, l)]; }
    case 'q': { const l = al(fols(S, t, me)); return l.length ? [pickR(S, l)] : []; } case 'L': return [-(2 - t)]; case 'M': return [-(1 + t)]; case 's': return x.u && !x.u.x && find(S, me) ? [me] : []; case 't': return x.at > 0 && find(S, x.at) ? [x.at] : [];
    case 'h': { const l = fols(S, 1 - t).filter(u => !u.x); if (!l.length) return []; const m = Math.max(...l.map(atk)); return [pickR(S, l.filter(u => atk(u) === m)).u]; } case 'l': { const l = fols(S, 1 - t).filter(u => !u.x); if (!l.length) return []; const m = Math.min(...l.map(u => u.h)); return [pickR(S, l.filter(u => u.h === m)).u]; }
  } return [];
}
const REP = 'rRq';
/* やることを 1つずつ */
function run(S, ops, x) {
  for (const o of ops) {
    if (S.ov) return; const P = S.P[x.p], k = o[0], src = x.u ? x.u.u : 0, U = id => { const q = find(S, id); return q && q.u; }; switch (k) {
      case '?': run(S, o[1 + (x.ch || 0)], x); break;
      case 'd': case 'h': case 'k': case 'v': case 'b': case 'z': case 'p': case 'P': case 'g': case 'w': case 't': case 'x': {
        const rep = REP.includes(o[1][0]) ? num(S, (k === 'd' || k === 'h' ? o[3] : k === 'p' || k === 'P' ? o[4] : k === 'z' || k === 'k' ? o[2] : o[3]) || 1, x) : 1; for (let i = 0; i < rep; i++) {
          const l = whom(S, o[1], x), n = k === 'd' || k === 'h' ? num(S, o[2], x) : 0; for (const id of l) {
            if (S.ov) return; const u = id > 0 ? U(id) : null; if (id > 0 && !u) continue; switch (k) {
              case 'd': hurt(S, id, n, src, x.sp ? 's' : 'f'); break; case 'h': heal(S, id, n); break; case 'k': if (u && !u.x) { u.x = 1; ev(S, 'kl', id, src); } break; case 'v': if (u) vanish(S, id); break; case 'b': if (u) bounce(S, id); break;
              case 'z': if (u) { const q = find(S, id); u.z = q.t === S.at ? 2 : 1; ev(S, 'fz', id); } break; case 'p': case 'P': if (u) buff(S, u, num(S, o[2], x), num(S, o[3] || 0, x), k === 'P'); break;
              case 'g': if (u) give(S, u, o[2]); else if (id < 0) { S.L[-id - 1].b = 1; ev(S, 'kw', id, 'B'); } break; case 'w': if (u && isF(u) && !u.e) evolve(S, id, true); break; case 't': if (u) morph(S, id, o[2]); break; case 'x': if (u) steal(S, x.p, id); break;
            }
          } sweep(S);
        } break;
      }
      case 'u': { const c = o[1] === '@' ? x.u ? x.u.c : x.c : G.T[o[1]], n = num(S, o[2] || 1, x); for (let i = 0; i < n; i++) if (!put(S, x.p, c)) break; break; }
      case 'c': case 'cf': case 'cs': case 'ca': for (let i = 0, n = num(S, o[1], x); i < n; i++) draw(S, x.p, k[1]); break;
      case 'i': { const c = o[1] === '@' ? (x.u ? x.u.c : x.c) : G.T[o[1]]; for (let i = 0; i < (o[2] || 1); i++) gain(S, x.p, c); break; }
      case 'm': P.p = Math.min(K.PP, P.p + o[1]); ev(S, 'pp', x.p, P.p, P.q); break;
      case 'M': if (P.q < K.PP) { P.q = Math.min(K.PP, P.q + o[1]); ev(S, 'pp', x.p, P.p, P.q); } else draw(S, x.p); break;
      case 'o': P.so += o[1]; ev(S, 'so', x.p, P.so); break;
      case 'y': tickA(S, x.p, o[1], src); break;
      case 'j': { const l = o[1] === 'r' ? P.hd.filter(H => G.cost(S, x.p, H)[0] > 0) : P.hd; if (!l.length) break; for (const H of o[1] === 'r' ? [pickR(S, l)] : l) H.m -= o[2]; ev(S, 'cs', x.p); break; }
      case 'n': for (let i = 0; i < o[1] && P.hd.length; i++) { const j = Math.floor(rnd(S) * P.hd.length), H = P.hd.splice(j, 1)[0]; ev(S, 'dc', x.p, H.c, j); } break;
      case 're': { for (let i = 0; i < (o[2] || 1); i++) { let b = -1, bc = -1; for (const c of P.kd) { const q = G.C[c].co; if (q <= o[1] && q > bc) { bc = q; b = c; } } if (b < 0 || !put(S, x.p, b, 1)) break; const j = P.kd.indexOf(b); P.kd = P.kd.slice(0, j).concat(P.kd.slice(j + 1)); } break; }
    }
    sweep(S);
  }
}
/* 場に 出す */
function put(S, p, c, back) { const P = S.P[p], C = G.C[c]; if (P.bd.length >= K.BD[S.md] || S.ov) return null; const u = { u: S.u++, c, a: C.a || 0, h: C.h || 0, m: C.h || 0, k: C.kw, s: 1, w: 0 }; if (C.k === 'a') u.n = C.ct || 0; P.bd.push(u); ev(S, 'in', p, Object.assign({}, u), back ? 1 : 0); if (C.k === 'f') fire(S, 'C', P.t, -1, u.u); return u; }
const gain = (S, p, c) => { const P = S.P[p]; if (P.hd.length >= K.HAND) { ev(S, 'bn', p, c); return; } P.hd.push({ c, m: 0, b: 0 }); ev(S, 'gt', p, c); };
/* 山札から 引く。kind: f=仲間 s=術 a=お守り。空なら 1・2・3…と ダメージ */
function draw(S, p, kind) {
  const P = S.P[p]; if (S.ov) return; if (!P.di) { P.ft++; ev(S, 'ft', p, P.ft); hurt(S, -(1 + P.t), P.ft, 0, 'f'); return; } let j = P.di - 1; if (kind) { while (j >= 0 && G.C[P.dk[j]].k !== kind) j--; if (j < 0) return; } const c = P.dk[j]; if (j < P.di - 1) P.dk = P.dk.slice(0, j).concat(P.dk.slice(j + 1, P.di)); P.di--;
  if (P.hd.length >= K.HAND) { ev(S, 'bn', p, c); return; } P.hd.push({ c, m: 0, b: 0 }); ev(S, 'dr', p, c);
}
function off(S, id) { const q = find(S, id); if (!q) return null; S.P[q.p].bd.splice(q.i, 1); return q; }
const vanish = (S, id) => { if (off(S, id)) ev(S, 'va', id); };
function bounce(S, id) { const q = off(S, id); if (!q) return; const P = S.P[q.p], C = G.C[q.u.c]; if (C.tk && !C.tkh) { ev(S, 'va', id); return; } if (P.hd.length >= K.HAND) { ev(S, 'bo', id, q.p, q.u.c, 1); return; } P.hd.push({ c: q.u.c, m: 0, b: 0 }); ev(S, 'bo', id, q.p, q.u.c, 0); }
function morph(S, id, tk) { const q = find(S, id); if (!q) return; const C = G.C[G.T[tk]], u = q.u; Object.assign(u, { c: C.i, a: C.a, h: C.h, m: C.h, k: C.kw, e: 0, ta: 0, z: 0, x: 0 }); ev(S, 'tf', id, Object.assign({}, u)); }
function steal(S, p, id) { const P = S.P[p]; if (P.bd.length >= K.BD[S.md]) return; const q = off(S, id); if (!q) return; q.u.s = 1; q.u.w = 0; P.bd.push(q.u); ev(S, 'st', id, p); }
/* お守りの カウントを 進める */
function tickA(S, p, n, not) { const P = S.P[p]; for (const u of P.bd.slice()) if (u.n > 0 && u.u !== not && !u.x) { u.n = Math.max(0, u.n - n); ev(S, 'ct', u.u, u.n); if (!u.n) u.x = 1; } sweep(S); }
/* やられた仲間・こわれた お守りを かたづけて「やられた時」 */
function sweep(S) {
  for (let g = 0; g < 30; g++) { const l = []; for (const t of [S.at, 1 - S.at]) S.P.forEach((P, p) => { if (P.t === t) for (const u of P.bd) if (u.x) l.push([p, u]); }); if (!l.length) return;
    for (const [p, u] of l) { const P = S.P[p]; P.bd.splice(P.bd.indexOf(u), 1); ev(S, 'di', u.u, p); if (isF(u)) { P.so++; P.kd = P.kd.concat(u.c); } }
    for (const [p, u] of l) { if (S.ov) return; const f = isF(u); u.x = 0; fxOf(S, p, u, 'L', {}); if (f) fire(S, 'K', S.P[p].t, -1, u.u); else fire(S, 'Y', S.P[p].t, p, u.u); } }
}

/* ---------- 番 ---------- */
function begin(S) {
  S.tn++; const t = S.at; ev(S, 'tn', t, S.tn); if (S.tn > K.MAXT * 2) { const d = S.L[0].h - S.L[1].h; over(S, d > 0 ? 0 : d < 0 ? 1 : -1, 'time'); return; }
  S.P.forEach((P, p) => { if (P.t !== t) return; P.tt++; P.q = Math.min(K.PP, P.q + 1); P.p = P.q; P.cb = 0; P.eu = 0; P.dn = 0; for (const u of P.bd) { u.s = 0; u.w = 0; } ev(S, 'pp', p, P.p, P.q); });
  S.P.forEach((P, p) => { if (P.t === t && !S.ov) tickA(S, p, 1, 0); }); fire(S, 'B', t); sweep(S); S.P.forEach((P, p) => { if (P.t !== t || S.ov) return; draw(S, p); if (P.tt === 1 && t !== S.ft) draw(S, p); }); sweep(S);
}
function endTeam(S) {
  const t = S.at; fire(S, 'T', t); sweep(S); if (S.ov) return; for (const P of S.P) for (const u of P.bd) if (u.ta) { u.ta = 0; ev(S, 'bf', u.u, 0, 0, atk(u), u.h, u.m, 2); }
  for (const P of S.P) if (P.t === t) for (const u of P.bd) if (u.z) { u.z--; if (!u.z) ev(S, 'uf', u.u); } S.at = 1 - t; begin(S);
}
/* ---------- 進化 ---------- */
G.canEvo = (S, p) => { const P = S.P[p]; return !S.ov && S.ph === 'go' && P.t === S.at && !P.dn && P.ep > 0 && !P.eu && P.tt >= K.ET; };
function evolve(S, id, auto, x) { const q = find(S, id); if (!q || q.u.e) return; const u = q.u, C = G.C[u.c], [a, h] = C.ev; u.e = 1; u.a += a; u.h += h; u.m += h; ev(S, 'ev', id, atk(u), u.h, u.m, auto ? 1 : 0); if (!auto) fxOf(S, q.p, u, 'E', x || {}); }
/* ---------- 攻撃 ---------- できる相手の ならび(仲間の番号と リーダー) */
// u.s は場に出た時に立ち、次の自分の番の開始時に消える。
// すべての仲間が出た番から戦える。待つ必要があるのはリーダーへの通常攻撃だけ。
G.waitLeader = u => !!u.s && !has(u, 'S');
G.attackBlock = u => {
  if (!isF(u)) return 'amulet';
  if (u.z) return 'frozen';
  if (has(u, 'X')) return 'locked';
  if (atk(u) < 1) return 'zero';
  if (u.w >= (has(u, 'W') ? 2 : 1)) return 'spent';
  return '';
};
G.reach = (S, p, u) => {
  const P = S.P[p];
  if (S.ov || S.ph !== 'go' || P.t !== S.at || P.dn || G.attackBlock(u)) return [];
  const enemies = fols(S, 1 - P.t).filter(q => !has(q, 'H'));
  const guards = enemies.filter(q => has(q, 'G'));
  if (guards.length) return guards.map(q => q.u);
  const refs = enemies.map(q => q.u);
  if (!G.waitLeader(u)) refs.push(-(2 - P.t));
  return refs;
};
function attack(S, p, id, ref) {
  const P = S.P[p], u = P.bd.find(q => q.u === id); if (!u || !G.reach(S, p, u).includes(ref)) return false; u.w++; if (has(u, 'H')) { u.k = u.k.replace('H', ''); ev(S, 'kw', id, '-H', u.k); } ev(S, 'at', id, ref); fxOf(S, p, u, 'A', { at: ref }); sweep(S); if (S.ov || !find(S, id)) return true;
  if (ref < 0) { const n = hurt(S, ref, atk(u), id, 'a'); if (n && has(u, 'D')) heal(S, -(1 + P.t), n); sweep(S); return true; }
  const q = find(S, ref); if (!q) return true; const d = q.u, a1 = atk(u), a2 = atk(d), kb = has(u, 'K'), kb2 = has(d, 'K'), dr = has(u, 'D'), n1 = hurt(S, ref, a1, id, 'a'); hurt(S, id, a2, ref, 'a'); if (kb && !d.x) { d.x = 1; ev(S, 'kl', ref, id); } if (kb2 && !u.x && !S.ov) { u.x = 1; ev(S, 'kl', id, ref); } if (dr && n1) heal(S, -(1 + P.t), n1); sweep(S); return true;
}
/* ---------- カードを 使う ---------- T={code:番号} ch=どちらを えらんだか */
function play(S, p, i, T, ch) {
  if (G.why(S, p, i)) return false; const P = S.P[p], H = P.hd[i], c = G.C[H.c], [v, z] = G.cost(S, p, H), x = { p, cb: P.cb, z, b: H.b, T: T || {}, ch: ch || 0, c: H.c }; const nd = G.needs(S, c, 'P', x); for (const k of nd) { const l = tgs(S, p, k); if (l.length ? !l.includes(x.T[k]) : c.k === 's') { if (c.k === 's' || l.length) return false; } }
  P.p -= v; P.hd.splice(i, 1); P.cb++; ev(S, 'pl', p, H.c, i, v, z, x.T, x.ch); ev(S, 'pp', p, P.p, P.q);
  if (c.k === 's') { P.sp++; let b = 0; for (const q of P.hd) if (G.C[q.c].bo) { q.b++; b = 1; } if (b) ev(S, 'cs', p); x.sp = 1; for (const f of c.fx) if (f.w === 'P') go(S, f, x, 'P'); sweep(S); fire(S, 'S', P.t, p); sweep(S); return true; }
  const u = put(S, p, H.c); x.u = u; if (c.on.includes('P')) for (const f of c.fx) if (f.w === 'P') go(S, f, x, 'P'); sweep(S); return true;
}
/* ---------- 1つの うごき ----------
 *  ['p',手札の番号,{相手},どちら] カードを使う  ['a',仲間,相手] 攻撃  ['e',仲間,{相手},どちら] 進化  ['x'] 番を おわる  ['q'] こうさん */
G.act = (S, p, A) => {
  const P = S.P[p]; if (!P || S.ov || S.ph !== 'go' || !Array.isArray(A)) return false; depth = 0; if (A[0] === 'q') { over(S, 1 - P.t, 'quit'); return true; } if (P.t !== S.at || P.dn) return false;
  switch (A[0]) {
    case 'p': return play(S, p, A[1], A[2], A[3]); case 'a': return attack(S, p, A[1], A[2]);
    case 'e': { const u = P.bd.find(q => q.u === A[1]); if (!u || u.e || !isF(u) || !G.canEvo(S, p)) return false; const x = { p, u, T: A[2] || {}, ch: A[3] || 0 }, C = G.C[u.c]; for (const k of G.needs(S, C, 'E', x)) { const l = tgs(S, p, k, u.u); if (l.length && !l.includes(x.T[k])) return false; } P.ep--; P.eu = 1; ev(S, 'ep', p, P.ep); evolve(S, u.u, false, x); sweep(S); return true; }
    case 'x': P.dn = 1; ev(S, 'dn', p); if (mates(S, P.t).every(q => q.dn)) endTeam(S); return true;
  } return false;
};
/* ためしに 計算するための うつし(山札と やられた仲間は 書きかえずに 作りなおすので 同じ物を 使ってよい) */
G.clone = S => ({ md: S.md, r: S.r, tn: S.tn, at: S.at, ft: S.ft, u: S.u, ov: S.ov, ph: S.ph, ev: null, L: [{ h: S.L[0].h, m: S.L[0].m, b: S.L[0].b }, { h: S.L[1].h, m: S.L[1].m, b: S.L[1].b }], P: S.P.map(P => { const q = Object.assign({}, P); q.hd = P.hd.map(H => ({ c: H.c, m: H.m, b: H.b })); q.bd = P.bd.map(u => Object.assign({}, u)); return q; }) });
if (typeof module !== 'undefined') module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
