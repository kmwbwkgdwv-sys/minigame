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

/* 場所ごとの 置く物 [種類, 半径] */
const OBS = [[['rock', .95], ['stal', .7], ['cryst', .75], ['rock', 1.2]], [['shroom', .7], ['shroom', 1], ['stump', .85], ['rock', .9]], [['icep', .8], ['iceb', 1.1], ['snowp', .8], ['icep', .65]], [['col', .85], ['colb', .85], ['haniwa', .65], ['blk', 1.1]], [['iron', .9], ['anvil', .95], ['forge', 1.1], ['chain', .7]], [['pilr', .75], ['toro', .6], ['byobu', .9], ['orb', .7]],
  [['bamb', .75], ['tkn', .7], ['jizo', .62], ['rock', 1]], [['coral', .85], ['shel', 1], ['seaw', .75], ['anch', .95]], [['cupc', .8], ['dona', .9], ['lolp', .7], ['cndy', .85]], [['hak', .8], ['ytree', .65], ['andn', .6], ['ido', .95]], [['gearp', .85], ['pipe', .8], ['ohdk', .75], ['mcrt', .95]], [['pilg', .75], ['cldp', 1], ['taik', .85], ['tama', .7]],
  [['chot', .62], ['yatai', 1.05], ['kinb', .95], ['tarus', .8]], [['tobi', .95], ['tsuk', .8], ['bask', .8], ['tama2', .75]], [['tumi', .95], ['koma', .75], ['kuma', .85], ['roke', .75]], [['sida', .7], ['hone', 1], ['suto', .85], ['rock', 1.1]], [['yiwa', 1], ['okes', .75], ['kama', .9], ['toro', .6]], [['mpil', .75], ['gargp', .75], ['yoro', .7], ['hono', .7]]];
const KIND = { /* 1階ごとの 部屋のならび。F=たたかい E=できごと X=下への階段 */
  0: ['S', 'F', 'F', 'X'], 1: ['S', 'F', 'E', 'F', 'X'], 2: ['S', 'F', 'F', 'E', 'F', 'X'], 3: ['S', 'F', 'E', 'F', 'L', 'X'] };

/* 入ると とじる(たたかう・できごと)部屋 */ DN.FT = 'FMGPQBCZ';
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
  const EV = r.shuffle(f < 3 ? ['P', 'G', 'P', 'Q'] : ['P', 'G', 'C', 'Z', 'Q', 'C']); let ei = 0; for (const m of D.rm) { if (m.k === 'E') m.k = EV[ei++ % EV.length]; if (m.k === 'L') m.k = 'M'; } /* P=板 G=まもる Q=こがねダヌキ C=のろいの石を こわす Z=おちてくる物を よけきる M=つよい敵 F=たたかい */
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
  D.need = D.rm.filter(m => DN.FT.includes(m.k)).map(m => m.i); return D;
}
/* 場所ごとの わな。dp=0(〜10階) 1(〜20階) 2(〜30階)
 *  fa 落ちてくる物 / po 池(p どく l ようがん s ねばねば・b=黒い ぬかるみ) / sp とげの床(e:t たけのこ) / be 回る光 / el びりびりの水たまり(e:g ふき出す お湯) / fl はこばれる床(w 水の流れ b ベルト) / or 回る火の玉(e:h ねずみ花火) / sa 行き来する のこぎり(e:t おもちゃの電車) / wx ワックスの床(すべる) / m.ice 部屋ぜんぶが すべる */
const pool = (o, e, b) => o.put(1 + o.r.int(2), 1.7, .5, (x, z) => o.tr({ k: 'po', e, x, z, r: o.r.range(1.4, 1.9), b }), 3.4), beam = (o, n) => o.put(1, .7, 3.4, (x, z) => { o.tr({ k: 'be', x, z, len: 5.2, n, sp: (o.r() < .5 ? 1 : -1) * .7, ph: o.r() * 6 }); o.D.ob.push([x, z, .55, 'orb', 0, o.m.i]); }, 4);
/* 道の上には 物を 置かない */ const rail = (m, hz, c, L) => { for (let u = -L; u <= L; u += 1.4) m.no.push(hz ? [m.x + u, c, 1.5] : [c, m.z + u, 1.5]); };
const orb = (o, e, R, n) => o.put(1, 1, R - .2, (x, z) => { o.tr({ k: 'or', e, x, z, R, n, sp: (o.r() < .5 ? 1 : -1) * (1.25 - R * .12), ph: o.r() * 6 }); }, 4), flow = (o, e, v) => { const { m, r } = o, hz = r() < .6, s = r() < .5 ? 1 : -1, d = hz ? r.range(-m.d * .4, m.d * .4) : r.range(-m.w * .4, m.w * .4); o.tr({ k: 'fl', e, x: hz ? m.x : m.x + d, z: hz ? m.z + d : m.z, w: hz ? m.w * .62 : 1.15, d: hz ? 1.15 : m.d * .62, dx: hz ? s * v : 0, dz: hz ? 0 : s * v }); rail(m, hz, hz ? m.z + d : m.x + d, hz ? m.w * .62 : m.d * .62); };
const saw = (o, e) => { const { m, r } = o, hz = r() < .6, c = hz ? r.range(-m.d * .35, m.d * .35) : r.range(-m.w * .35, m.w * .35), L = (hz ? m.w : m.d) * .56; o.tr({ k: 'sa', e, x: hz ? m.x : m.x + c, z: hz ? m.z + c : m.z, x0: hz ? m.x - L : m.x + c, z0: hz ? m.z + c : m.z - L, x1: hz ? m.x + L : m.x + c, z1: hz ? m.z + c : m.z + L, per: L * 2 / (e === 't' ? 3.3 : 2.5), ph: r() }); rail(m, hz, hz ? m.z + c : m.x + c, L + .4); };
const TRAP = [
  o => { if (o.r() < o.h) o.fall(2 + Math.min(1, o.dp), 2.2, 1.25); }, o => { if (o.r() < o.h + .15) pool(o, 'p'); }, o => { o.m.ice = o.r() < .8; if (o.r() < o.h) o.fall(2, 2.4, 1.2); },
  o => { const { m, r } = o; if (r() < o.h + .1) { const v = r() < .5; o.tr({ k: 'sp', x: m.x + (v ? r.range(-2, 2) : 0), z: m.z + (v ? 0 : r.range(-1, 1)), w: v ? 1.5 : m.w * .55, d: v ? m.d * .62 : 1.3, per: 3.4, on: 1.1, ph: r() * 3 }); } },
  o => { if (o.r() < o.h + .2) pool(o, 'l'); if (o.r() < o.h) o.fall(2, 2.3, 1.25); }, o => { if (o.r() < o.h) beam(o, o.dp ? 2 : 1); },
  /* 6 竹 */ o => { if (o.r() < o.h + .15) o.put(2 + o.r.int(2) + Math.min(1, o.dp), 1.3, .5, (x, z) => o.tr({ k: 'sp', e: 't', x, z, w: 1.15, d: 1.15, per: 3.3, on: .9, ph: o.r() * 3 }), 3); if (o.dp && o.r() < .5) o.fall(2, 2.4, 1.2); },
  /* 7 海 */ o => { if (o.r() < o.h + .15) o.put(1 + o.r.int(2) + (o.dp > 1 ? 1 : 0), 1.7, .5, (x, z) => o.tr({ k: 'el', x, z, r: o.r.range(1.5, 2), per: 3.8, on: 1.2, ph: o.r() * 3.8 }), 3.2); if (o.r() < o.h) flow(o, 'w', 1.7); },
  /* 8 おかし */ o => { if (o.r() < o.h + .2) pool(o, 's'); if (o.r() < o.h) o.fall(2 + Math.min(1, o.dp), 2.3, 1.25); },
  /* 9 おばけ */ o => { if (o.r() < o.h) o.fall(3 + (o.dp > 1 ? 1 : 0), 2.1, 1.15); if (o.r() < o.h * .75) orb(o, 'w', 2.6, o.dp ? 3 : 2); },
  /* 10 からくり */ o => { if (o.r() < o.h + .1) { flow(o, 'b', 2.1); if (o.r() < .4) flow(o, 'b', 2.1); } if (o.r() < o.h) saw(o); },
  /* 11 竜宮 */ o => { if (o.r() < o.h + .15) o.fall(3 + (o.dp > 1 ? 1 : 0), 2, 1.3); if (o.r() < o.h * .7) orb(o, 'f', 2.8, o.dp ? 3 : 2); },
  /* 12 夏まつり */ o => { if (o.r() < o.h + .1) o.fall(2 + Math.min(1, o.dp), 2.3, 1.25); if (o.r() < o.h * .7) orb(o, 'h', 2.4, o.dp ? 3 : 2); },
  /* 13 学校 */ o => { if (o.r() < o.h + .3) o.put(1 + o.r.int(2), 2.4, .3, (x, z) => o.tr({ k: 'wx', x, z, w: o.r.range(2.1, 2.8), d: o.r.range(1.6, 2.1) }), 2.6); if (o.r() < o.h) o.fall(2 + Math.min(1, o.dp), 2.3, 1.2); },
  /* 14 おもちゃ */ o => { if (o.r() < o.h + .2) saw(o, 't'); if (o.r() < o.h * .8) o.fall(2 + Math.min(1, o.dp), 2.3, 1.2); },
  /* 15 恐竜 */ o => { if (o.r() < o.h + .2) pool(o, 's', 1); if (o.r() < o.h) o.fall(2 + Math.min(1, o.dp), 2.2, 1.3); },
  /* 16 温泉 */ o => { if (o.r() < o.h + .2) o.put(1 + o.r.int(2) + (o.dp > 1 ? 1 : 0), 1.7, .5, (x, z) => o.tr({ k: 'el', e: 'g', x, z, r: o.r.range(1.4, 1.8), per: 3.7, on: 1.1, ph: o.r() * 3.7 }), 3.2); if (o.r() < o.h * .8) o.fall(2 + Math.min(1, o.dp), 2.3, 1.25); },
  /* 17 まおうの城 */ o => { if (o.r() < o.h * .8) beam(o, o.dp ? 2 : 1); if (o.r() < o.h) o.fall(2 + (o.dp > 1 ? 1 : 0), 2.1, 1.3); if (o.r() < o.h * .7) o.put(1 + o.r.int(2), 1.4, .5, (x, z) => o.tr({ k: 'sp', x, z, w: 1.2, d: 1.2, per: 3.3, on: 1, ph: o.r() * 3 }), 3); }
];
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
  if (k === 'C' || k === 'Z') { m.no.push([m.x, m.z, 2]); D.ch.push({ x: m.x, z: m.z - .4, ri: m.i, k: 'e', hid: 1 }); if (k === 'Z') for (let i = 0; i < 2; i++) tr({ k: 'fa', n: 3 + (D.f > 10 ? 1 : 0) + (D.f > 20 ? 1 : 0), per: 1.7, r: 1.3, ph: i * .85 }); }
  if (k === 'M') { m.no.push([m.x, m.z, 2.6]); D.ch.push({ x: m.x, z: m.z - .4, ri: m.i, k: 'e', hid: 1 }); }
  if (k === 'B') { for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + .785; if (D.a !== 4) /* 鍛冶場は 広いまま */ ob(m.x + Math.sin(an) * 8.2, m.z + Math.cos(an) * 8.2, 0); } D.ch.push({ x: m.x, z: m.z - 3, ri: m.i, k: 'b', hid: 1 }); return; }
  /* わな */
  if ('FMQC'.includes(k)) TRAP[D.a]({ D, m, r, tr, put, ob, h: D.f > 5 ? .75 : .5, dp: Math.floor((D.f - 1) / 10), fall: (n, per, rad) => tr({ k: 'fa', n, per, r: rad, ph: r() }) });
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
/* のこぎりの いまの場所 [x, z, 向き] */
DN.sawP = (q, t) => { const u = ((t / q.per + q.ph) % 2 + 2) % 2, k = u < 1 ? u : 2 - u, e = k * k * (3 - 2 * k); return [q.x0 + (q.x1 - q.x0) * e, q.z0 + (q.z1 - q.z0) * e, u < 1 ? 1 : -1]; };
/* 回る火の玉に いちばん近い きょり */
DN.orbD = (q, x, z, t) => { let m = 1e9; for (let i = 0; i < q.n; i++) { const a = q.ph + t * q.sp + i * U.TAU / q.n; m = Math.min(m, Math.hypot(x - q.x - Math.sin(a) * q.R, z - q.z - Math.cos(a) * q.R)); } return m; };
/* はこばれる床に のっているか */
DN.onFl = (q, x, z) => Math.abs(x - q.x) < q.w && Math.abs(z - q.z) < q.d;
/* ワックスの床の 上か */
DN.onWx = (D, ri, x, z) => D.tr.some(q => q.k === 'wx' && q.ri === ri && Math.abs(x - q.x) < q.w && Math.abs(z - q.z) < q.d);
DN.trap = (D, q, x, z, t) => {
  if (q.k === 'fl' || q.k === 'wx') return 0; if (q.k === 'el') return DN.spk(q, t) === 2 && Math.hypot(x - q.x, z - q.z) < q.r ? .7 : 0; if (q.k === 'or') return DN.orbD(q, x, z, t) < .72 ? .65 : 0; if (q.k === 'sa') { const p = DN.sawP(q, t); return Math.hypot(x - p[0], z - p[1]) < .95 ? .8 : 0; }
  if (q.k === 'po') return Math.hypot(x - q.x, z - q.z) < q.r - .1 ? (q.e === 'l' ? .5 : q.e === 's' ? .01 : .22) : 0; if (q.k === 'sp') return DN.spk(q, t) === 2 && Math.abs(x - q.x) < q.w + .15 && Math.abs(z - q.z) < q.d + .15 ? .8 : 0;
  if (q.k === 'be') { const d = Math.hypot(x - q.x, z - q.z); if (d > q.len || d < .5) return 0; const a = q.ph + t * q.sp, h = Math.atan2(x - q.x, z - q.z); for (let i = 0; i < q.n; i++) if (Math.abs(U.wrap(h - a - i * U.TAU / q.n)) * d < .5) return .7; return 0; }
  if (q.k === 'fa') { let v = 0; DN.fall(D, q, t, (a, b, u) => { if (u > FL && u < FL + .16 && Math.hypot(x - a, z - b) < q.r + .25) v = .85; }); return v; } return 0;
};
DN.trapRisk = (D, q, x, z, t) => { if (q.k === 'fl' || q.k === 'wx' || q.e === 's') return false; if (q.k === 'el') return DN.spk(q, t) > 0 && Math.hypot(x - q.x, z - q.z) < q.r + .4; if (q.k === 'or') return Math.min(DN.orbD(q, x, z, t), DN.orbD(q, x, z, t + .35), DN.orbD(q, x, z, t + .7)) < 1.15; if (q.k === 'sa') { for (const u of [0, .35, .7]) { const p = DN.sawP(q, t + u); if (Math.hypot(x - p[0], z - p[1]) < 1.35) return true; } return false; } if (q.k === 'po') return Math.hypot(x - q.x, z - q.z) < q.r + .35; if (q.k === 'sp') return DN.spk(q, t) > 0 && Math.abs(x - q.x) < q.w + .6 && Math.abs(z - q.z) < q.d + .6; if (q.k === 'be') { const d = Math.hypot(x - q.x, z - q.z); if (d > q.len + .4) return false; const a = q.ph + t * q.sp, h = Math.atan2(x - q.x, z - q.z); for (let i = 0; i < q.n; i++) { const w = U.wrap(h - a - i * U.TAU / q.n) * Math.sign(q.sp); if (w > -.15 && w < .75) return true; } return false; } if (q.k === 'fa') { let v = false; DN.fall(D, q, t, (a, b, u) => { if (u > .1 && u < FL + .1 && Math.hypot(x - a, z - b) < q.r + .5) v = true; }); return v; } return false; };
})();
