/* gen.js — ダンジョンの 階の形を つくる。たねの数字が 同じなら 全員の端末で 同じ形になる
 *  歩ける所 = 丸と 角の丸い四角の 合わせ(P)。はみ出したら いちばん近い形の内がわへ もどすだけなので、角に ひっかからない
 *  部屋 rm {i, k:種類, x, z, P:[形], w,d, dr:[戸口], sp…}  通路 co {a, b, ax}  物 ob [x, z, r, 種類, 向き]  つぼ po  たからばこ ch  わな tr */
(function () {
'use strict';
const TW = window.TW, U = TW.U, DN = TW.Dan, cl = U.clamp, SX = 27, SZ = 21.5, CW = 2.1;
/* 形の外がわまでの距離(中は マイナス) */
const sd = (p, x, z) => { if (p.r) return Math.hypot(x - p.x, z - p.z) - p.r; const a = Math.abs(x - p.x) - p.w + p.c, b = Math.abs(z - p.z) - p.d + p.c; return Math.hypot(a > 0 ? a : 0, b > 0 ? b : 0) + Math.min(Math.max(a, b), 0) - p.c; };
/* 形の中(はしから m だけ 内がわ)で いちばん近い点 */
const inn = (p, x, z, m) => { if (p.r) { const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz), q = Math.max(.1, p.r - m); return l <= q ? null : [p.x + dx / l * q, p.z + dz / l * q]; } const c = Math.max(p.c, m), w = Math.max(0, p.w - c), d = Math.max(0, p.d - c), ax = cl(x - p.x, -w, w), az = cl(z - p.z, -d, d), dx = x - p.x - ax, dz = z - p.z - az, l = Math.hypot(dx, dz), q = c - m; return l <= q + 1e-9 ? null : [p.x + ax + dx / l * q, p.z + az + dz / l * q]; };
DN.sd = sd; DN.sdL = (L, x, z) => { let m = 1e9; for (const p of L) { const v = sd(p, x, z); if (v < m) m = v; } return m; };
/* 体の半径 m の物を L の中に おさめる */
DN.keep = (L, o, m) => { let bx = 0, bz = 0, bd = 1e9; for (const p of L) { const q = inn(p, o.x, o.z, m); if (!q) return false; const d = (q[0] - o.x) * (q[0] - o.x) + (q[1] - o.z) * (q[1] - o.z); if (d < bd) { bd = d; bx = q[0]; bz = q[1]; } } o.x = bx; o.z = bz; return true; };

/* 場所ごとの 置く物 [種類, 半径] と わな */
const OBS = [[['rock', .95], ['stal', .7], ['cryst', .75], ['rock', 1.2]], [['shroom', .7], ['shroom', 1], ['stump', .85], ['rock', .9]], [['icep', .8], ['iceb', 1.1], ['snowp', .8], ['icep', .65]], [['col', .85], ['colb', .85], ['haniwa', .65], ['blk', 1.1]], [['iron', .9], ['anvil', .95], ['forge', 1.1], ['chain', .7]], [['pilr', .75], ['toro', .6], ['byobu', .9], ['orb', .7]]];
const KIND = { /* 1階ごとの 部屋のならび。F=たたかい E=できごと X=下への階段 */
  0: ['S', 'F', 'F', 'X'], 1: ['S', 'F', 'E', 'F', 'X'], 2: ['S', 'F', 'F', 'E', 'F', 'X'], 3: ['S', 'F', 'E', 'F', 'L', 'X'] };

DN.gen = (seed, a, f) => {
  for (let k = 0; k < 40; k++) { const D = make(U.rng((seed + f * 7919 + a * 104729 + k * 31337) >>> 0), a, f); if (D) { D.key = seed + '/' + a + '/' + f; return D; } }
  throw new Error('dan gen');
};
function make(r, a, f) {
  const lf = (f - 1) % 5, boss = lf === 4, D = { a, f, R: DN.rk(a, f), rm: [], co: [], P: [], ob: [], po: [], ch: [], tr: [], boss }, G = new Map(), key = (c, w) => c + ',' + w, NC = 4, NR = 4;
  const room = (c, w, k, o = {}) => { const m = { i: D.rm.length, c, w0: w, k, x: (c - (NC - 1) / 2) * SX + r.range(-1, 1), z: (w - (NR - 1) / 2) * SZ + r.range(-.8, .8), dr: [], P: [] }; Object.assign(m, o); G.set(key(c, w), m); D.rm.push(m); shape(m); return m; };
  const box = (x, z, w, d, c) => ({ x, z, w, d, c: Math.min(c, w, d) });
  const shape = m => {
    const k = m.k; let L; if (k === 'B') { L = [{ x: m.x, z: m.z, r: 12.2 }]; m.w = m.d = 12.2; } else if (k === 'S') { L = [box(m.x, m.z, 6.2, 4.8, 2.6)]; m.w = 6.2; m.d = 4.8; } else if (k === 'X' || k === 'P') { L = [box(m.x, m.z, 7, 5.4, 3)]; m.w = 7; m.d = 5.4; } else if (k === 'T' || k === 'H' || k === '$') { L = [box(m.x, m.z, 5.4, 4.6, 2.4)]; m.w = 5.4; m.d = 4.6; }
    else { const t = r.int(5), w = r.range(8.8, 10.2), d = r.range(6.2, 7.2); m.w = w; m.d = d; L = t === 0 ? [box(m.x, m.z, w, d, 2.6)] : t === 1 ? [box(m.x, m.z, w, d, d)] : t === 2 ? [box(m.x, m.z, w, d * .62, 2), box(m.x, m.z, w * .6, d + .4, 2)] : t === 3 ? [{ x: m.x - w * .42, z: m.z, r: d - .3 }, { x: m.x + w * .42, z: m.z, r: d - .3 }, box(m.x, m.z, w * .5, d * .8, 1.5)] : [box(m.x - w * .3, m.z - .6, w * .7, d - .8, 2.2), box(m.x + w * .35, m.z + .7, w * .62, d - .8, 2.2)]; }
    m.P = L; D.P.push(...L);
  };
  const DR = [[0, -1, 3.2], [-1, 0, 2], [1, 0, 2], [0, 1, .5]], free = (c, w) => c >= 0 && w >= 0 && c < NC && w < NR && !G.has(key(c, w)), join = (p, q) => { D.co.push({ a: p.i, b: q.i }); };
  /* ならび */
  let L = boss ? ['S', 'B'] : KIND[lf].slice(); if (!boss && lf > 0 && r() < .3) { const i = L.indexOf('E'); if (i > 0 && i + 1 < L.length - 1) { L[i] = 'F'; L[i + 1] = 'E'; } } if (!boss && f > 5 && L.length < 6 && r() < .5) L.splice(L.length - 1, 0, 'F');
  let c = boss ? 1 + r.int(2) : r.int(NC), w = boss ? 3 : NR - 1, p = room(c, w, L[0]); D.main = [p.i];
  for (let i = 1; i < L.length; i++) { if (boss) { p = room(c, w - 1.32, 'B'); D.main.push(p.i); join(D.rm[0], p); break; } const O = DR.filter(q => free(c + q[0], w + q[1])); if (!O.length) return null; let x = r() * O.reduce((m, q) => m + q[2], 0), q = O[0]; for (const o of O) { x -= o[2]; if (x <= 0) { q = o; break; } } c += q[0]; w += q[1]; const n = room(c, w, L[i]); join(p, n); p = n; D.main.push(p.i); }
  /* わき道: たからばこ・いずみ・お店・強い敵 */
  if (!boss) { const S = r.shuffle([lf === 0 ? 'T' : 'T', lf % 2 ? '$' : 'H', lf > 1 ? 'H' : 'N']).filter(k => k !== 'N').slice(0, lf === 0 ? 1 + r.int(2) : 2); for (const k of S) { const M = r.shuffle(D.main.slice(1, -1)); let ok = false; for (const i of M) { const m = D.rm[i], O = r.shuffle(DR.filter(q => free(m.c + q[0], m.w0 + q[1]))); if (O.length) { const n = room(m.c + O[0][0], m.w0 + O[0][1], k); join(m, n); ok = true; break; } } if (!ok && k === 'T') return null; } }
  /* できごとの 中身 */
  const EV = r.shuffle(['P', 'G', 'P', 'Q']); let ei = 0; for (const m of D.rm) { if (m.k === 'E') { m.ev = EV[ei++ % EV.length]; if (m.ev === 'P') m.k = 'P'; else if (m.ev === 'G') m.k = 'G'; else m.k = 'Q'; } if (m.k === 'L') m.k = 'M'; } /* P=板 G=まもる Q=こがねダヌキ M=つよい敵 F=たたかい */
  /* 通路 */
  for (const q of D.co) {
    const A = D.rm[q.a], B = D.rm[q.b], hz = Math.abs(A.x - B.x) > Math.abs(A.z - B.z); q.hz = hz; let s;
    if (hz) { const z = cl((A.z + B.z) / 2, Math.max(A.z, B.z) - 2.2, Math.min(A.z, B.z) + 2.2); q.v = z; s = box((A.x + B.x) / 2, z, Math.abs(A.x - B.x) / 2, CW, .9); } else { const x = cl((A.x + B.x) / 2, Math.max(A.x, B.x) - 3, Math.min(A.x, B.x) + 3); q.v = x; s = box(x, (A.z + B.z) / 2, CW, Math.abs(A.z - B.z) / 2, .9); }
    q.P = s; D.P.push(s); const door = (m, o) => { const e = hz ? Math.sign(o.x - m.x) : Math.sign(o.z - m.z); let t = 0; const px = u => hz ? m.x + e * u : q.v, pz = u => hz ? q.v : m.z + e * u; while (t < 20 && DN.sdL(m.P, px(t), pz(t)) < 0) t += .1; m.dr.push({ x: px(t), z: pz(t), dx: hz ? e : 0, dz: hz ? 0 : e, to: o.i, c: D.co.indexOf(q) }); return [px(t), pz(t)]; };
    q.p0 = door(A, B); q.p1 = door(B, A); q.len = Math.hypot(q.p0[0] - q.p1[0], q.p0[1] - q.p1[1]); if (q.len < 2.4) return null;
    /* 通路の ふくらみ */ if (q.len > 5.5 && r() < .4 && !boss) { const s2 = { x: s.x, z: s.z, r: 3.1 }; q.bl = s2; D.P.push(s2); }
  }
  /* 部屋どうしが 近すぎないか(通路でない所で つながらない) */
  for (let i = 0; i < D.rm.length; i++) for (let j = i + 1; j < D.rm.length; j++) { const A = D.rm[i], B = D.rm[j]; if (Math.abs(A.x - B.x) < A.w + B.w + 2 && Math.abs(A.z - B.z) < A.d + B.d + 2) return null; }
  /* 出てくる所 */
  D.start = [D.rm[0].x, D.rm[0].z + 1.4]; const X = D.rm[D.main[D.main.length - 1]]; D.exit = X.i; D.stair = boss ? null : [X.x, X.z - 1.2];
  for (const m of D.rm) deco(D, m, r);
  /* いっしょに 数える */ let mx = 0, mz = 0; for (const p2 of D.P) { mx = Math.max(mx, Math.abs(p2.x) + (p2.r || p2.w)); mz = Math.max(mz, Math.abs(p2.z) + (p2.r || p2.d)); } D.X = mx; D.Z = mz;
  D.need = D.rm.filter(m => 'FMGPQB'.includes(m.k)).map(m => m.i); return D;
}
/* 部屋の 中身 */
function deco(D, m, r) {
  const far = (x, z, q) => m.dr.every(d => Math.hypot(d.x - x, d.z - z) > q), put = (n, rad, gap, f, q = 3) => { let k = 0; for (let t = 0; t < 60 && k < n; t++) { const x = m.x + r.range(-m.w, m.w), z = m.z + r.range(-m.d, m.d), s = DN.sdL(m.P, x, z); if (s > -(rad + gap) || !far(x, z, q) || (m.no || []).some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + rad)) continue; (m.no = m.no || []).push([x, z, rad + 1.5]); f(x, z); k++; } return k; };
  const T = OBS[D.a], ob = (x, z, i) => { const o = T[i === undefined ? r.int(T.length) : i]; D.ob.push([x, z, o[1], o[0], r() * 6.28, m.i]); }, tr = o => { o.ri = m.i; o.i = D.tr.length; D.tr.push(o); };
  m.no = []; const k = m.k; const lf = (D.f - 1) % 5;
  if (k === 'S') { m.no.push([m.x, m.z + 1.4, 2.6]); if (D.boss) { m.hl = [m.x - 3.6, m.z - 1.4]; D.ob.push([m.hl[0], m.hl[1], .95, 'spring', 0, m.i]); m.no.push([...m.hl, 2.4]); } }
  if (k === 'X') { m.no.push([m.x, m.z - 1.2, 3.4]); }
  if (k === 'T') { m.no.push([m.x, m.z - .6, 2.6]); const n = D.f > 10 && r() < .4 ? 2 : 1; for (let i = 0; i < n; i++) D.ch.push({ x: m.x + (n > 1 ? (i ? 1.7 : -1.7) : 0), z: m.z - .9, ri: m.i, k: 't', mim: lf > 0 && r() < .22 ? 1 : 0 }); }
  if (k === 'H') { m.hl = [m.x, m.z - .8]; D.ob.push([m.x, m.z - .8, 1.1, 'spring', 0, m.i]); m.no.push([m.x, m.z - .8, 3]); }
  if (k === '$') { m.sh = [m.x, m.z - 1.6]; D.ob.push([m.x, m.z - 1.9, 1.15, 'shop', 0, m.i]); m.no.push([m.x, m.z - 1.2, 3.4]); }
  if (k === 'P') { m.pl = [[-3.6, -2.2], [3.6, -2.2], [-3.6, 2.2], [3.6, 2.2]].map(q => [m.x + q[0], m.z + q[1]]); for (const q of m.pl) m.no.push([...q, 1.8]); m.no.push([m.x, m.z, 2.2]); D.ch.push({ x: m.x, z: m.z - .3, ri: m.i, k: 'e', hid: 1 }); }
  if (k === 'G') { m.gd = [m.x, m.z]; m.no.push([m.x, m.z, 3.4]); D.ch.push({ x: m.x, z: m.z + 2, ri: m.i, k: 'e', hid: 1 }); }
  if (k === 'M') { m.no.push([m.x, m.z, 2.6]); D.ch.push({ x: m.x, z: m.z - .4, ri: m.i, k: 'e', hid: 1 }); }
  if (k === 'B') { for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + .785; if (D.a !== 4) ob(m.x + Math.sin(an) * 8.2, m.z + Math.cos(an) * 8.2, 0); } D.ch.push({ x: m.x, z: m.z - 3, ri: m.i, k: 'b', hid: 1 }); return; }
  /* わな */
  if ('FMQ'.includes(k)) {
    const h = D.f > 5 ? .75 : .5; if (D.a === 0 && r() < h) tr({ k: 'fa', n: 2 + (D.f > 10 ? 1 : 0), per: 2.2, r: 1.25, ph: r() }); if (D.a === 1 && r() < h + .15) put(1 + r.int(2), 1.7, .5, (x, z) => tr({ k: 'po', e: 'p', x, z, r: r.range(1.4, 1.9) }), 3.4);
    if (D.a === 2) { m.ice = r() < .8; if (r() < h) tr({ k: 'fa', n: 2, per: 2.4, r: 1.2, ph: r() }); } if (D.a === 3 && r() < h + .1) { const v = r() < .5; tr({ k: 'sp', x: m.x + (v ? r.range(-2, 2) : 0), z: m.z + (v ? 0 : r.range(-1, 1)), w: v ? 1.5 : m.w * .55, d: v ? m.d * .62 : 1.3, per: 3.4, on: 1.1, ph: r() * 3 }); }
    if (D.a === 4) { if (r() < h + .2) put(1 + r.int(2), 1.7, .5, (x, z) => tr({ k: 'po', e: 'l', x, z, r: r.range(1.4, 1.9) }), 3.4); if (r() < h) tr({ k: 'fa', n: 2, per: 2.3, r: 1.25, ph: r() }); } if (D.a === 5 && r() < h) put(1, .7, 3.4, (x, z) => { tr({ k: 'be', x, z, len: 5.2, n: D.f > 10 ? 2 : 1, sp: (r() < .5 ? 1 : -1) * .7, ph: r() * 6 }); D.ob.push([x, z, .55, 'orb', 0, m.i]); }, 4);
  }
  if (k !== 'P' && k !== 'G') put('SXTH$'.includes(k) ? 1 + r.int(2) : 2 + r.int(3), 1.05, 1.5, (x, z) => ob(x, z)); else put(2, .9, 1.4, (x, z) => ob(x, z));
  /* つぼ: かべぎわに かたまって */
  const nb = 'SX'.includes(k) ? 1 : 2 + r.int(2); for (let b = 0, t = 0; b < nb && t < 40; t++) { const an = r() * 6.28, ux = Math.sin(an), uz = Math.cos(an); let d = 0; while (d < 16 && DN.sdL(m.P, m.x + ux * d, m.z + uz * d) < -.85) d += .2; const x = m.x + ux * d, z = m.z + uz * d; if (!far(x, z, 3.2) || m.no.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2])) continue; const n = 1 + r.int(3); for (let i = 0; i < n; i++) { const q = [x + (i % 2 ? .85 : 0) * (ux > 0 ? -1 : 1), z + (i > 1 ? .8 : 0) * (uz > 0 ? -1 : 1)]; if (DN.sdL(m.P, q[0], q[1]) < -.5) D.po.push([q[0], q[1], r() * 6.28, m.i]); } b++; }
}
/* どの部屋に いるか(-1=通路) */
DN.inRoom = (D, x, z, m = 0) => { for (const q of D.rm) if (Math.abs(x - q.x) < q.w + 6 && Math.abs(z - q.z) < q.d + 6 && DN.sdL(q.P, x, z) < -m) return q.i; return -1; };
/* 部屋 i から j へ 行くときの つぎの部屋 */
DN.next = (D, i, j) => { if (i === j) return j; if (!D.nx) { D.nx = D.rm.map(s => { const o = {}, q = [s.i], from = { [s.i]: -1 }; while (q.length) { const c = q.shift(); for (const d of D.rm[c].dr) if (from[d.to] === undefined) { from[d.to] = c; o[d.to] = c === s.i ? d.to : o[c]; q.push(d.to); } } return o; }); } return D.nx[i][j]; };
/* 部屋の中の てきとうな場所(敵が 出る所) */
DN.spot = (D, m, rad, ok) => { let b = null, bs = -1e9; for (let t = 0; t < 26; t++) { const x = m.x + (Math.random() * 2 - 1) * m.w, z = m.z + (Math.random() * 2 - 1) * m.d; if (DN.sdL(m.P, x, z) > -(rad + .5) || D.ob.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + rad + .2)) continue; const s = ok(x, z); if (s > bs) { bs = s; b = [x, z]; } } return b || [m.x, m.z]; };
/* ---------- わな ---------- 当たったら 強さ(敵の攻撃の 何倍か)。lead=予告の秒 */
const FL = 1.05; DN.fall = (D, q, t, f) => { const n0 = Math.floor((t + q.ph) / q.per), u = (t + q.ph) - n0 * q.per, m = D.rm[q.ri]; for (let i = 0; i < q.n; i++) { const h = U.rng((n0 * 97 + i * 13 + q.i * 7 + D.f * 31) >>> 0), x = m.x + h.range(-m.w, m.w) * .85, z = m.z + h.range(-m.d, m.d) * .85; if (DN.sdL(m.P, x, z) > -.8) continue; f(x, z, u - i * .12); } }; DN.FL = FL;
DN.spk = (q, t) => { const u = (t + q.ph) % q.per; return u < q.per - q.on ? (u > q.per - q.on - .7 ? 1 : 0) : 2; }; /* 0=ひっこむ 1=よこく 2=出る */
DN.trap = (D, q, x, z, t) => {
  if (q.k === 'po') return Math.hypot(x - q.x, z - q.z) < q.r - .1 ? (q.e === 'l' ? .5 : .22) : 0; if (q.k === 'sp') return DN.spk(q, t) === 2 && Math.abs(x - q.x) < q.w + .15 && Math.abs(z - q.z) < q.d + .15 ? .8 : 0;
  if (q.k === 'be') { const d = Math.hypot(x - q.x, z - q.z); if (d > q.len || d < .5) return 0; const a = q.ph + t * q.sp, h = Math.atan2(x - q.x, z - q.z); for (let i = 0; i < q.n; i++) if (Math.abs(U.wrap(h - a - i * U.TAU / q.n)) * d < .5) return .7; return 0; }
  if (q.k === 'fa') { let v = 0; DN.fall(D, q, t, (a, b, u) => { if (u > FL && u < FL + .16 && Math.hypot(x - a, z - b) < q.r + .25) v = .85; }); return v; } return 0;
};
DN.trapRisk = (D, q, x, z, t) => { if (q.k === 'po') return Math.hypot(x - q.x, z - q.z) < q.r + .35; if (q.k === 'sp') return DN.spk(q, t) > 0 && Math.abs(x - q.x) < q.w + .6 && Math.abs(z - q.z) < q.d + .6; if (q.k === 'be') { const d = Math.hypot(x - q.x, z - q.z); if (d > q.len + .4) return false; const a = q.ph + t * q.sp, h = Math.atan2(x - q.x, z - q.z); for (let i = 0; i < q.n; i++) { const w = U.wrap(h - a - i * U.TAU / q.n) * Math.sign(q.sp); if (w > -.15 && w < .75) return true; } return false; } if (q.k === 'fa') { let v = false; DN.fall(D, q, t, (a, b, u) => { if (u > .1 && u < FL + .1 && Math.hypot(x - a, z - b) < q.r + .5) v = true; }); return v; } return false; };
})();
