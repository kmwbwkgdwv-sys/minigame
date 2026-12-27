/* store.js — みんなでクイズを作る: クイズの形・この端末への保存・画像の縮小・送るときの まとめ方
 *
 *  クイズ = { id, t:題名, by:作った人, at:さいごに さわった時刻, ok:完成したか, q:[問題…] }
 *  問題   = { t:問題文, k:0=選択肢 1=手書き, a:[答え 2〜8], c:正解の番号(-1=まだ), m:手書きの正解, s:考える時間(秒), im:null か {w,h,d:JPEGの中身} }
 *
 *  ・作ったクイズは この端末の中(IndexedDB)に おぼえておく。使えない端末では ページを閉じるまで
 *  ・パーティーで配るときは pack で 1本のバイト列にする。[JSONの長さ 4バイト][JSON][画像][画像]…
 *  ・h は 中身から計算した番号。中身が 1文字でも ちがえば 変わるので、受けとった物が 正しいか たしかめられる */
(function () {
'use strict';
const TW = window.TW, { U } = TW;
const Z = TW.QZ = { L: [], on: false, mem: false, cbs: [] };
/* 文字数などの きまり */
const TL = Z.TL = 20, QL = Z.QL = 100, AL = Z.AL = 30, MAXQ = Z.MAXQ = 100, NA = Z.NA = [2, 8];
/* えらべる「考える時間」。60秒までは 5秒ずつ */
const SEC = Z.SEC = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 75, 90, 105, 120, 150, 180, 240, 300];
Z.secN = s => s < 60 ? s + '秒' : (s / 60 | 0) + '分' + (s % 60 ? s % 60 + '秒' : '');
Z.uid = () => Array.from({ length: 10 }, () => Math.floor(Math.random() * 36).toString(36)).join('');
Z.newQ = q => ({ t: '', k: q ? q.k : 0, a: ['', '', '', ''], c: -1, m: '', s: q ? q.s : 20, im: null });
Z.newQuiz = () => ({ id: Z.uid(), t: '', by: '', at: Date.now(), ok: 0, q: [] });
const cut = (s, n) => [...String(s === undefined || s === null ? '' : s).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '')].slice(0, n).join(''), num = (v, a, b, d) => { v = Math.round(+v); return v >= a && v <= b ? v : d; };
/* 足りないところ。['どこ', '伝える文'] か null */
Z.miss = q => {
  if (!q.t.trim() && !q.im) return ['t', '問題文を 入れてね（画像だけでも いいよ）'];
  if (q.k) return q.m.trim() ? null : ['m', '正解を 入れてね'];
  const e = q.a.findIndex(v => !v.trim()); if (e >= 0) return ['a' + e, (e + 1) + 'ばんの 答えが まだだよ'];
  const s = new Set(q.a.map(v => v.trim())); if (s.size < q.a.length) { const d = q.a.findIndex((v, i) => q.a.findIndex(w => w.trim() === v.trim()) < i); return ['a' + d, 'おなじ答えが 2つ あるよ']; }
  return q.c >= 0 && q.c < q.a.length ? null : ['c', '正解に ○を つけてね'];
};
/* 形を ととのえる(ほかの人から 受けとった物・ファイルから 読んだ物も ここを通す) */
const isJpg = d => d && d.length > 100 && d[0] === 255 && d[1] === 216 && d[2] === 255;
const fixQ = q => { const a = (Array.isArray(q.a) ? q.a : []).slice(0, NA[1]).map(v => cut(v, AL)); while (a.length < NA[0]) a.push(''); const im = q.im && isJpg(q.im.d) ? { w: num(q.im.w, 1, 4000, 4), h: num(q.im.h, 1, 4000, 3), d: q.im.d } : null; return { t: cut(q.t, QL), k: q.k ? 1 : 0, a, c: num(q.c, 0, a.length - 1, -1), m: cut(q.m, AL), s: num(q.s, 3, 600, 20), im }; };
Z.fix = z => ({ id: /^[a-z0-9]{6,16}$/.test(z.id) ? z.id : Z.uid(), t: cut(z.t, TL), by: cut(z.by, 12), at: +z.at || Date.now(), ok: z.ok ? 1 : 0, q: (Array.isArray(z.q) ? z.q : []).slice(0, MAXQ).map(fixQ) });

/* ---------- まとめる・ほどく ---------- */
const te = new TextEncoder(), td = new TextDecoder();
Z.pack = z => {
  const js = te.encode(JSON.stringify({ t: z.t, by: z.by, q: z.q.map(q => [q.t, q.k, q.k ? [] : q.a, q.k ? -1 : q.c, q.k ? q.m : '', q.s, q.im ? [q.im.w, q.im.h, q.im.d.length] : 0]) }));
  let n = 4 + js.length; for (const q of z.q) if (q.im) n += q.im.d.length; const o = new Uint8Array(n); new DataView(o.buffer).setUint32(0, js.length); o.set(js, 4); let p = 4 + js.length; for (const q of z.q) if (q.im) { o.set(q.im.d, p); p += q.im.d.length; } return o;
};
Z.unpack = b => {
  const l = new DataView(b.buffer, b.byteOffset, 4).getUint32(0), o = JSON.parse(td.decode(b.subarray(4, 4 + l))); let p = 4 + l;
  return Z.fix({ t: o.t, by: o.by, ok: 1, q: o.q.map(([t, k, a, c, m, s, i]) => { let im = null; if (i) { im = { w: i[0], h: i[1], d: b.slice(p, p + i[2]) }; p += i[2]; } return { t, k, a, c, m, s, im }; }) });
};
/* 中身の番号(10文字) */
Z.hash = b => { let a = 0xdeadbeef ^ b.length, c = 0x41c6ce57 ^ b.length; for (let i = 0; i < b.length; i++) { a = Math.imul(a ^ b[i], 2654435761); c = Math.imul(c ^ b[i], 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(c ^ (c >>> 13), 3266489909); c = Math.imul(c ^ (c >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & c) + (a >>> 0)).toString(36).padStart(11, '0').slice(-10); };
/* バイト列 ⇔ 文字列。1文字に 14ビット入れる(漢字の範囲だけを使うので、どこを通っても 変わらない) */
Z.toCh = b => { const o = []; let v = 0, n = 0; for (let i = 0; i < b.length; i++) { v = v << 8 | b[i]; n += 8; if (n >= 14) { n -= 14; o.push(0x4e00 + (v >> n & 16383)); v &= (1 << n) - 1; } } if (n) o.push(0x4e00 + (v << 14 - n & 16383)); let s = ''; for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode.apply(null, o.slice(i, i + 8192)); return s; };
Z.fromCh = (s, len) => { const o = new Uint8Array(len); let v = 0, n = 0, p = 0; for (let i = 0; i < s.length && p < len; i++) { const c = s.charCodeAt(i) - 0x4e00; if (c < 0 || c > 16383) return null; v = v << 14 | c; n += 14; while (n >= 8 && p < len) { n -= 8; o[p++] = v >> n & 255; v &= (1 << n) - 1; } } return p === len ? o : null; };
/* 画像を <img> で見せるための 住所 */
Z.url = im => im.u || (im.u = URL.createObjectURL(new Blob([im.d], { type: 'image/jpeg' }))); Z.free = z => { if (z) z.q.forEach(q => { if (q.im && q.im.u) { URL.revokeObjectURL(q.im.u); q.im.u = null; } }); };

/* ---------- 画像 ----------
 * どんな写真でも 小さなJPEGに 作りなおす(場所などの情報は ここで消える)。枚数が多いほど 1枚を 小さくする */
const goal = n => n < 20 ? 64e3 : n < 40 ? 42e3 : 28e3, bytes = c => new Promise(r => c.toBlob(b => b ? b.arrayBuffer().then(a => r(new Uint8Array(a)), () => r(null)) : r(null), 'image/jpeg', c.q));
const open1 = f => new Promise((ok, ng) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => ok([i, i.naturalWidth, i.naturalHeight, () => URL.revokeObjectURL(u)]); i.onerror = () => { URL.revokeObjectURL(u); ng(new Error('img')); }; i.src = u; });
Z.shrink = async (src, w, h, n = 0) => {
  let k = Math.min(1, 960 / Math.max(w, h)), best = null; const mx = goal(n);
  for (let r = 0; r < 4; r++) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height); for (const q of [.8, .68, .55, .44]) { c.q = q; const d = await bytes(c); if (!isJpg(d)) return null; best = { w: c.width, h: c.height, d }; if (d.length <= mx) return best; } k *= .76; }
  return best;
};
Z.fromFile = async (f, n) => { if (!f || (f.type && !/^image\//.test(f.type))) throw new Error('img'); const [i, w, h, done] = await open1(f); try { if (!(w > 0 && h > 0)) throw new Error('img'); const r = await Z.shrink(i, w, h, n); if (!r) throw new Error('img'); return r; } finally { done(); } };
/* 見本や 映像のための絵。その場で 描いて すぐ JPEGにする */
Z.paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); f(g, w, h); const s = atob(c.toDataURL('image/jpeg', .82).split(',')[1]), d = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) d[i] = s.charCodeAt(i); return { w, h, d }; };

/* ---------- この端末に おぼえる ---------- */
let db = null; const M = new Map(); /* 保存できない端末のとき */
const rq = r => new Promise((ok, ng) => { r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); });
const openDb = () => new Promise((ok, ng) => { let r; try { r = indexedDB.open('tenyawanya_quiz', 1); } catch (e) { ng(e); return; } const t = setTimeout(() => ng(new Error('slow')), 6000); r.onupgradeneeded = () => { r.result.createObjectStore('m', { keyPath: 'id' }); r.result.createObjectStore('b', { keyPath: 'id' }); }; r.onsuccess = () => { clearTimeout(t); const d = r.result; d.onversionchange = () => d.close(); ok(d); }; r.onerror = () => { clearTimeout(t); ng(r.error); }; r.onblocked = () => {}; });
const meta = z => { const b = z.ok ? Z.pack(z) : null; return { id: z.id, t: z.t, by: z.by, at: z.at, ok: z.ok, n: z.q.length, im: z.q.filter(q => q.im).length, hd: z.q.filter(q => q.k).length, sec: z.q.reduce((a, q) => a + q.s, 0), h: b ? Z.hash(b) : '', z: b ? b.length : 0 }; };
const say = () => Z.cbs.forEach(f => f()), sort = () => { Z.L.sort((a, b) => b.at - a.at); };
/* 画面を しばらく 閉じていると、つながりが 切れる端末がある。1回だけ つなぎ直して やり直す */
const run = async f => { for (let i = 0; ; i++) { try { return await f(db); } catch (e) { if (i) throw e; try { db = await openDb(); } catch (x) { throw e; } } } };
let ld = null; Z.load = () => ld || (ld = (async () => { try { db = await openDb(); Z.L = await run(d => rq(d.transaction('m').objectStore('m').getAll())); } catch (e) { console.warn('quiz', e); db = null; Z.mem = true; Z.L = []; } sort(); Z.on = true; say(); })());
Z.meta = id => Z.L.find(m => m.id === id);
Z.get = async id => { await Z.load(); let z = null; if (db) { try { z = await run(d => rq(d.transaction('b').objectStore('b').get(id))); } catch (e) { console.warn('quiz', e); } } z = z || M.get(id); return z ? Z.fix(z) : null; };
/* 書く順番を まもる(前の書きこみが 終わってから つぎ) */
let que = Promise.resolve(); const wr = f => run(d => new Promise((ok, ng) => { const t = d.transaction(['m', 'b'], 'readwrite'); t.oncomplete = ok; t.onerror = t.onabort = () => ng(t.error || new Error('abort')); f(t.objectStore('m'), t.objectStore('b')); }));
Z.put = z => {
  const c = Z.fix(z), m = meta(c), i = Z.L.findIndex(q => q.id === c.id); if (i >= 0) Z.L[i] = m; else Z.L.push(m); sort(); say();
  que = que.then(async () => {
    await Z.load(); if (Z.L.every(q => q.id !== m.id)) { Z.L.push(m); sort(); } if (!db) { M.set(c.id, c); return; }
    try { await wr((a, b) => { a.put(m); b.put({ id: c.id, t: c.t, by: c.by, at: c.at, ok: c.ok, q: c.q.map(q => Object.assign({}, q, { im: q.im ? { w: q.im.w, h: q.im.h, d: q.im.d } : null })) }); }); M.delete(c.id); if (!Z.ps && navigator.storage && navigator.storage.persist) { Z.ps = 1; navigator.storage.persist().catch(() => {}); } }
    catch (e) { console.warn('quiz', e); M.set(c.id, c); if (!Z.full) { Z.full = true; say(); } }
  }); return que;
};
Z.del = id => { Z.L = Z.L.filter(m => m.id !== id); M.delete(id); say(); que = que.then(async () => { if (!db) return; try { await wr((a, b) => { a.delete(id); b.delete(id); }); } catch (e) { console.warn('quiz', e); } }); return que; };

/* ---------- ファイルに 書き出す・読みこむ ---------- */
const b64 = d => { let s = ''; for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode.apply(null, d.subarray(i, i + 8192)); return btoa(s); }, un64 = s => { const b = atob(s), d = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) d[i] = b.charCodeAt(i); return d; };
Z.toFile = z => new File([JSON.stringify({ tenyawanya: 'quiz', v: 1, t: z.t, by: z.by, ok: z.ok, q: z.q.map(q => Object.assign({}, q, { im: q.im ? { w: q.im.w, h: q.im.h, d: b64(q.im.d) } : null })) })], 'クイズ_' + (z.t.replace(/[^\p{L}\p{N}ー]/gu, '') || '題名なし') + '.txt', { type: 'text/plain' });
Z.readFile = async f => { if (!f || f.size > 24e6) throw new Error('file'); const o = JSON.parse(await f.text()); if (!o || o.tenyawanya !== 'quiz' || !Array.isArray(o.q)) throw new Error('file'); for (const q of o.q) if (q && q.im) q.im = { w: q.im.w, h: q.im.h, d: un64(String(q.im.d || '')) }; const z = Z.fix(Object.assign(o, { id: Z.uid(), at: Date.now() })); if (z.ok && (!z.t.trim() || !z.q.length || z.q.some(Z.miss))) z.ok = 0; return z; };

/* ---------- 見本 ---------- */
const Q = (t, a, c, s, im) => ({ t, k: 0, a, c, m: '', s, im: im || null }), W = (t, m, s, im) => ({ t, k: 1, a: ['', ''], c: -1, m, s, im: im || null });
/* 動物の かげ */
const kage = id => Z.paint(560, 360, (g, w, h) => { g.fillStyle = '#ffe9a8'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd36b'; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(w / 2, h / 2); const a = i / 14 * Math.PI * 2; g.arc(w / 2, h / 2, 460, a, a + Math.PI / 14); g.fill(); } const c = document.createElement('canvas'); c.width = c.height = 320; const q = c.getContext('2d'); TW.Art.draw(q, id, 160, 160, 300); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#2b2250'; q.fillRect(0, 0, 320, 320); g.drawImage(c, w / 2 - 160, h / 2 - 160); });
Z.SMP = [
  { h: 'mihon1', t: 'どうぶつクイズ', f: () => [
    Q('ペンギンは 鳥の なかま？', ['○', '×'], 0, 10), Q('このかげは だれ？', ['いぬ', 'おに', 'ぶた', 'うし'], 3, 15, kage('cow')), Q('1日に 20時間くらい 眠る 動物は？', ['キリン', 'ウマ', 'コアラ', 'ゾウ'], 2, 15),
    Q('キリンの 首の骨は いくつ？', ['3こ', '5こ', '7こ', '9こ', '12こ', '15こ', '20こ', '30こ'], 2, 20), W('「海豚」と 書いて なんと 読む？', 'いるか', 40)] },
  { h: 'mihon2', t: 'なぞなぞ', f: () => [
    W('パンは パンでも 食べられない パンは？', 'フライパン', 40), Q('入れれば 入れるほど 軽くなる物は？', ['かばん', '風船', 'おふろ', 'さいふ'], 1, 20), W('食べる前は 1本。食べるときは 2本に なる物は？', 'わりばし', 40),
    Q('朝は 4本、昼は 2本、夜は 3本の 足。これは？', ['ねこ', 'つくえ', '人間', 'たこ'], 2, 25), W('とっても 冷たい 冷蔵庫に 入っている 動物は？', 'ぞう（れいぞうこ）', 40)] }
];
/* ルール説明の 映像で使う 2問 */
Z.DEMO = { h: 'eizou', t: '映像', f: () => [Q('このかげは だれ？', ['くま', 'コアラ', 'パンダ', 'さる'], 1, 12, kage('koala')), W('日本で いちばん 高い 山は？', 'ふじ山', 20)] };
Z.smp = h => { const s = Z.SMP.concat(Z.DEMO).find(q => q.h === h); return s ? s.z || (s.z = Z.fix({ t: s.t, by: '見本', ok: 1, q: s.f() })) : null; };
})();
