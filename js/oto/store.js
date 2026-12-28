/* store.js — 音ゲー: 自分で 作る ステージの 形・この端末への 保存・送るときの まとめ方
 *
 *  ステージ = { id, t:題名, by:作った人, at:さいごに さわった時刻, ok:完成したか,
 *    sg: ['b', ゲームの曲の id] | ['g', おまかせ作曲の 注文] | ['f', ファイルの 名前],
 *    bpm・off・bt・len: 自分の曲の 速さ・1拍めの 時刻(ミリ秒)・1小節の拍・長さ(ミリ秒)、en: もりあがり(2小節ごとに 0〜3)、
 *    bg:背景 sk:ノーツの形 co:ノーツの色 wd:判定の あまさ 0〜3、nt:[[目もり, 列0〜3, 長さ] か 連打 [目もり, 4, 長さ, 回数(0=おまかせ)]…](1拍 = 48目もり)、au:自分の曲の 音(js/oto/cod.js で 小さくした物) }
 *  ・目もりで おぼえるので、あとから 曲の速さを 直しても ノーツは ずれない
 *  ・送るときは [JSONの長さ][JSON][ノーツの長さ][ノーツ][音] の 1本の バイト列にする(連打は JSON の rl)。h は 中身から 計算した 番号 */
(function () {
'use strict';
const TW = window.TW, { U, QZ: Z } = TW, O = TW.Oto, Q = O.Q;
const S = TW.OS = { L: [], on: false, mem: false, cbs: [], TL: 20, MAXN: 3000, MAXA: 3.2e6 };
S.uid = Z.uid; const cut = (s, n) => [...String(s === undefined || s === null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, '')].slice(0, n).join(''), num = (v, a, b, d) => { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; }, int = (v, a, b, d) => Math.round(num(v, a, b, d));
S.newS = () => ({ id: S.uid(), t: '', by: '', at: Date.now(), ok: 0, sg: null, bpm: 120, off: 0, bt: 4, len: 0, en: '', bg: 'school', sk: 0, co: 0, wd: 1, nt: [], au: null });
/* 形を ととのえる(ほかの人から 受けとった物・ファイルから 読んだ物も ここを 通す) */
S.RMIN = Q; S.RMAX = Q * 32; const fixR = L => { const o = []; for (const r of L.sort((a, b) => a[0] - b[0])) { const p = o[o.length - 1]; if ((!p || r[0] >= p[0] + p[2]) && o.length < 80) o.push(r); } return o; };
const fixN = L => { const m = new Map(); let rl = []; for (const q of Array.isArray(L) ? L : []) { if (!Array.isArray(q)) continue; const x = int(q[0], 0, 4e5, -1), l = q[1] | 0; if (x < 0 || l < 0 || l > 4) continue; if (l === 4) { const d = int(q[2], 0, S.RMAX, 0); if (d >= S.RMIN) rl.push([x, 4, d, q[3] ? int(q[3], 2, 99, 0) : 0]); continue; } m.set(x * 4 + l, [x, l, int(q[2], 0, 9600, 0)]); } rl = fixR(rl); /* 連打の 間は、ほかの音符を おけない。長押しは その前で おわる */ const o = [...m.values()].filter(q => !rl.some(r => q[0] >= r[0] - 5 && q[0] < r[0] + r[2] + 6)).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, S.MAXN); for (const q of o) if (q[2]) for (const r of rl) if (q[0] < r[0] && q[0] + q[2] > r[0] - 12) q[2] = Math.max(0, r[0] - 12 - q[0]); /* 長い音符の あいだに ある 同じ列の 音は 重ならないように */ const last = [null, null, null, null]; for (const q of o) { const p = last[q[1]]; if (p && p[2] && p[0] + p[2] > q[0] - 6) p[2] = Math.max(0, q[0] - 12 - p[0]); if (p && p[2] < 12) p[2] = 0; last[q[1]] = q; } for (const q of last) if (q && q[2] < 12) q[2] = 0; return rl.length ? o.concat(rl).sort((a, b) => a[0] - b[0] || a[1] - b[1]) : o; };
S.fixN = fixN;
const fixG = g => { g = g && typeof g === 'object' ? g : {}; return { s: int(g.s, 0, 2147483646, 1), st: O.STY[g.st] ? g.st : 'rock', bpm: int(g.bpm, 70, 220, 140), m: g.m ? 1 : 0, n: int(g.n, 0, 2, 1), k: int(g.k, -6, 6, 0) }; };
S.fix = z => {
  const sg = Array.isArray(z.sg) ? z.sg[0] === 'b' && O.song(z.sg[1]) ? ['b', z.sg[1]] : z.sg[0] === 'g' ? ['g', fixG(z.sg[1])] : z.sg[0] === 'f' && z.au ? ['f', cut(z.sg[1], 40)] : null : null;
  return { id: /^[a-z0-9]{6,16}$/.test(z.id) ? z.id : S.uid(), t: cut(z.t, S.TL), by: cut(z.by, 12), at: +z.at || Date.now(), ok: z.ok ? 1 : 0, sg, bpm: Math.round(num(z.bpm, 40, 300, 120) * 1000) / 1000, off: Math.round(num(z.off, -4000, 120000, 0) * 10) / 10, bt: z.bt === 3 ? 3 : 4, len: int(z.len, 0, 200000, 0), en: String(z.en || '').replace(/[^0-3]/g, '').slice(0, 200), bg: O.LOOK[z.bg] ? z.bg : 'school', sk: int(z.sk, 0, 5, 0), co: int(z.co, 0, 5, 0), wd: int(z.wd, 0, 3, 1), nt: fixN(z.nt), au: sg && sg[0] === 'f' && z.au instanceof Uint8Array && z.au.length < S.MAXA ? z.au : null };
};
/* ---------- まとめる・ほどく ---------- */
const te = new TextEncoder(), td = new TextDecoder();
const vi = (o, v) => { while (v > 127) { o.push(v & 127 | 128); v >>>= 7; } o.push(v); };
S.pack = z => { const rl = z.nt.filter(q => q[1] === 4).map(q => [q[0], q[2], q[3] || 0]), J = { t: z.t, by: z.by, sg: z.sg, bpm: z.bpm, off: z.off, bt: z.bt, len: z.len, en: z.en, bg: z.bg, sk: z.sk, co: z.co, wd: z.wd }; if (rl.length) J.rl = rl; const js = te.encode(JSON.stringify(J)), n = []; let p = 0; for (const q of z.nt) { if (q[1] > 3) continue; vi(n, (q[0] - p) * 8 + q[1] * 2 + (q[2] ? 1 : 0)); if (q[2]) vi(n, q[2]); p = q[0]; } const au = z.au || new Uint8Array(0), b = new Uint8Array(8 + js.length + n.length + au.length), d = new DataView(b.buffer); d.setUint32(0, js.length); b.set(js, 4); d.setUint32(4 + js.length, n.length); b.set(n, 8 + js.length); b.set(au, 8 + js.length + n.length); return b; };
S.unpack = b => { const d = new DataView(b.buffer, b.byteOffset, b.byteLength), a = d.getUint32(0), o = JSON.parse(td.decode(b.subarray(4, 4 + a))), m = d.getUint32(4 + a), nt = []; let i = 8 + a, p = 0; const e = i + m, rd = () => { let v = 0, s = 0, c; do { c = b[i++]; v |= (c & 127) << s; s += 7; } while (c & 128 && i < e); return v >>> 0; }; while (i < e && nt.length < S.MAXN) { const v = rd(); p += v >>> 3; nt.push([p, v >> 1 & 3, v & 1 ? rd() : 0]); } for (const r of Array.isArray(o.rl) ? o.rl.slice(0, 80) : []) if (Array.isArray(r)) nt.push([r[0], 4, r[1], r[2]]); return S.fix(Object.assign({}, o, { ok: 1, nt, au: b.length > e ? b.slice(e) : null })); };
S.hash = Z.hash; S.smp = () => null; S.free = () => {};
/* ---------- 曲の 時間 ---------- { key, T(目もり)→ミリ秒, X(ミリ秒)→目もり, len, end:さいごの目もり, beats, bars, secs, need } */
const GC = new Map(); S.song = z => {
  const k = z.sg[0], mk = (C, key) => { const N = Math.floor(C.end / Q), bt = C.BR / Q; let ts = null; const T = x => C.T(Math.max(0, x)) * 1000 + Math.min(0, x) * 10; const X = ms => { if (!ts) { ts = []; for (let i = 0; i <= N; i++) ts.push(T(i * Q)); } let a = 0, b = N; while (a < b) { const m = a + b + 1 >> 1; if (ts[m] <= ms) a = m; else b = m - 1; } let lo = a * Q, hi = Math.min(C.end, lo + Q); for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (T(m) <= ms) lo = m; else hi = m; } return lo; }; return { key, C, T, X, bt, len: C.len, end: C.end, beats: C.beats, bars: C.bars, secs: C.secs.map(q => [C.T(q.t), q.e]), need: () => O.need(key, () => C) }; };
  if (k === 'b') return mk(O.comp(z.sg[1]), 'b:' + z.sg[1]);
  if (k === 'g') { const id = 'g:' + JSON.stringify(z.sg[1]); let q = GC.get(id); if (!q) { if (GC.size > 6) GC.delete(GC.keys().next().value); GC.set(id, q = mk(O.compile(O.gen(z.sg[1])), id)); } return q; }
  const b = 60000 / z.bpm, T = x => z.off + x / Q * b, X = ms => (ms - z.off) / b * Q, beats = [], bars = [], n0 = -Math.floor(z.off / b), secs = []; for (let i = n0; T(i * Q) < z.len; i++) { beats.push(T(i * Q) / 1000); if (((i % z.bt) + z.bt) % z.bt === 0) bars.push(T(i * Q) / 1000); } const e = z.en || '1'; for (let i = 0; i < e.length; i++) secs.push([i ? T(i * 2 * z.bt * Q) / 1000 : 0, +e[i]]);
  if (!z.ah && z.au) z.ah = Z.hash(z.au); const key = 'f:' + z.ah; return { key, C: null, T, X, bt: z.bt, len: z.len / 1000, end: Math.floor(X(z.len)), beats, bars, secs, need: () => O.need(key, () => ({ z: z.au })) };
};
S.name = z => !z.sg ? '' : z.sg[0] === 'b' ? O.song(z.sg[1]).n : z.sg[0] === 'g' ? 'おまかせ作曲' : z.sg[1]; S.by = z => z.sg && z.sg[0] === 'b' ? O.song(z.sg[1]).by : '';
S.ms = (z, G) => { G = G || S.song(z); return z.nt.map(q => { const a = G.T(q[0]), h = q[2] ? Math.round(G.T(q[0] + q[2]) - a) : 0; return q[1] === 4 ? [Math.round(a), 4, h, S.rn(z, h / 1000, q[3])] : [Math.round(a), q[1], h]; }); };
/* 連打の めあての 回数。n=0 は 長さと 判定の あまさから きめる。1秒に 14回までに する */ S.rn = (z, sec, n) => Math.min(n || O.rollN(sec, z.wd), Math.max(2, Math.round(sec * 14)));
S.lv = z => z.sg && z.nt.length ? O.level(S.ms(z)) : 0;
/* ---------- 遊ぶとき ---------- ref = [席, その人の番号, h, 題名, 作った人, ★, 秒, 'o', 背景] */
const SC = new Map(); S.source = r => {
  let q = SC.get(r[2]); if (q) return q; const b = TW.QS.body.get(r[2]), z = b && b.z; const base = { bdf: 0, df: 4, dn: '自作', n: r[3], by: '作：' + r[4], sk: 0, co: 0, sgn: 1 };
  if (!z || !z.sg) return Object.assign(base, { key: 'w:' + r[2], wait: 1, cols: ['#8a3ff0', '#ff5fa2'], bg: O.LOOK[r[8]] ? r[8] : 'school', len: +r[6] || 60, beats: [0], bars: [], secs: [[0, 1]], nt: [], lv: r[5] || 1, wd: 1, need() {} });
  const G = S.song(z), nt = S.ms(z, G), s = z.sg[0] === 'b' ? O.song(z.sg[1]) : null; q = Object.assign(base, { key: G.key, cols: S.cols(z), bg: z.bg, sk: z.sk, co: z.co, wd: z.wd, len: G.len, beats: G.beats, bars: G.bars, secs: G.secs, nt, lv: O.level(nt), need: G.need, bk: 's:' + r[2] }); void s; if (SC.size > 8) SC.delete(SC.keys().next().value); SC.set(r[2], q); return q;
};
S.cols = z => { const c = O.COLS[z.co]; return [c[1], c[2]]; };
/* ---------- この端末に おぼえる ---------- */
let db = null; const M = new Map(), rq = r => new Promise((ok, ng) => { r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); });
const openDb = () => new Promise((ok, ng) => { let r; try { r = indexedDB.open('tenyawanya_oto', 1); } catch (e) { ng(e); return; } const t = setTimeout(() => ng(new Error('slow')), 6000); r.onupgradeneeded = () => { r.result.createObjectStore('m', { keyPath: 'id' }); r.result.createObjectStore('b', { keyPath: 'id' }); }; r.onsuccess = () => { clearTimeout(t); const d = r.result; d.onversionchange = () => d.close(); ok(d); }; r.onerror = () => { clearTimeout(t); ng(r.error); }; r.onblocked = () => {}; });
const meta = z => { const b = z.ok ? S.pack(z) : null, G = z.sg ? S.song(z) : null; return { id: z.id, t: z.t, by: z.by, at: z.at, ok: z.ok, n: z.nt.length, lv: S.lv(z), sec: G ? Math.round(G.len) : 0, h: b ? S.hash(b) : '', z: b ? b.length : 0, k: z.sg ? z.sg[0] : '', sn: S.name(z), bg: z.bg }; };
const say = () => S.cbs.forEach(f => f()), sort = () => { S.L.sort((a, b) => b.at - a.at); };
const run = async f => { for (let i = 0; ; i++) { try { return await f(db); } catch (e) { if (i) throw e; try { db = await openDb(); } catch (x) { throw e; } } } };
let ld = null; S.load = () => ld || (ld = (async () => { try { db = await openDb(); S.L = await run(d => rq(d.transaction('m').objectStore('m').getAll())); } catch (e) { console.warn('stage', e); db = null; S.mem = true; S.L = []; } sort(); S.on = true; say(); })());
S.meta = id => S.L.find(m => m.id === id);
/* 音は 大きいので、べつの名前で 1回だけ しまう */ const AS = new Map();
S.get = async id => { await S.load(); let z = null; if (db) { try { z = await run(d => rq(d.transaction('b').objectStore('b').get(id))); if (z && z.sg && z.sg[0] === 'f') { const a = await run(d => rq(d.transaction('b').objectStore('b').get(id + '/a'))); z.au = a && a.d ? new Uint8Array(a.d) : null; if (z.au) AS.set(id, Z.hash(z.au)); } } catch (e) { console.warn('stage', e); } } z = z || M.get(id); return z ? S.fix(z) : null; };
let que = Promise.resolve(); const wr = f => run(d => new Promise((ok, ng) => { const t = d.transaction(['m', 'b'], 'readwrite'); t.oncomplete = ok; t.onerror = t.onabort = () => ng(t.error || new Error('abort')); f(t.objectStore('m'), t.objectStore('b')); }));
S.put = z => {
  const c = S.fix(z), m = meta(c), i = S.L.findIndex(q => q.id === c.id); if (i >= 0) S.L[i] = m; else S.L.push(m); sort(); say();
  que = que.then(async () => { await S.load(); if (S.L.every(q => q.id !== m.id)) { S.L.push(m); sort(); } if (!db) { M.set(c.id, c); return; } try { await wr((a, b) => { a.put(m); b.put(Object.assign({}, c, { au: null, ah: undefined })); if (c.au) { const h = c.ah || (c.ah = Z.hash(c.au)); if (AS.get(c.id) !== h) { b.put({ id: c.id + '/a', d: c.au }); AS.set(c.id, h); } } else if (AS.has(c.id)) { b.delete(c.id + '/a'); AS.delete(c.id); } }); M.delete(c.id); if (!S.ps && navigator.storage && navigator.storage.persist) { S.ps = 1; navigator.storage.persist().catch(() => {}); } } catch (e) { console.warn('stage', e); M.set(c.id, c); if (!S.full) { S.full = true; say(); } } }); return que;
};
S.del = id => { S.L = S.L.filter(m => m.id !== id); M.delete(id); say(); que = que.then(async () => { if (!db) return; try { await wr((a, b) => { a.delete(id); b.delete(id); b.delete(id + '/a'); AS.delete(id); }); } catch (e) { console.warn('stage', e); } }); return que; };
/* ---------- ファイルに 書き出す・読みこむ ---------- */
const HEAD = 'TENYAWANYA-OTO-1'; S.file = z => { const b = S.pack(Object.assign({}, z, { ok: 1 })); let s = ''; for (let i = 0; i < b.length; i += 8190) s += btoa(String.fromCharCode.apply(null, b.subarray(i, i + 8190))); return HEAD + ':' + S.hash(b) + ':' + s; };
S.isFile = s => typeof s === 'string' && s.trimStart().startsWith(HEAD); S.fromFile = s => { const p = s.trim().split(':'); if (p[0] !== HEAD || p.length < 3) throw new Error('file'); const x = atob(p[2].replace(/\s/g, '')), b = new Uint8Array(x.length); for (let i = 0; i < x.length; i++) b[i] = x.charCodeAt(i); if (S.hash(b) !== p[1]) throw new Error('hash'); return S.unpack(b); };
})();
