/* pub.js — 自分で 作った クイズと 音ゲーの ステージを みんなに 公開する・ほかの人が 公開した物で 遊ぶ
 *
 *  パーティーとは 関係なく、同じ サイトの だれでも 見られて 遊べる。公開するのも 取り消すのも 作った人の ボタン 1つ。
 *
 *  tenyawanya/pub/   {id} = 作品番号(7けた)  {種類} = q(クイズ) か o(ステージ)
 *   l/{種類}/{id}  一覧に 出る分。u:公開した端末 t:題名 b:作った人 n:問題や 音符の 数 x:くわしい事(JSON) c:公開した時刻 h:中身の番号 z:中身の長さ p:いくつに 分けたか g:いいね y:遊ばれた数 f:通報の数
 *   b/{id}/{h}/{i} 中身。60KBずつに 分けて base64で 置く
 *   k/{id}         持ち主の しるし(だれにも 読めない)。端末の番号が 変わっても、k の ひみつの言葉を 知っていれば 取り消せる
 *   a・w/{種類}/{id}/{端末}  いいね・通報を おした しるし(1人 1回)     r/{端末}  さいごに 公開した時刻
 *
 *  ・スマホの中の曲を 使った ステージは 公開しない(曲を 作った人の 権利が あるため)。パーティーで 配るのは 今まで どおり
 *  ・遊ぶ時は、中身を 1回 もらって TW.QS.body に 入れる。あとは パーティーの 作品と 同じ しくみで 配られる */
(function () {
'use strict';
const TW = window.TW, { U, Net: N, Audio: A, Layout: L, Mo, QZ: Z, OS, QS: S, FX } = TW, App = TW.App, O = TW.Oto, ic = TW.Art.icon, esc = U.esc;
const $ = id => document.getElementById(id), X = '<button class="x" aria-label="閉じる">✕</button>', tap = (e, f) => { if (e) e.onclick = ev => { A.unlock(); f(ev); }; };
const BASE = 'tenyawanya/pub', PART = 61440, MAXP = 50, HIDE = 3 /* 通報が これだけ 集まると みんなの 一覧から かくれる */, GAP = 15500, PAGE = 30;
const KD = { o: { S: OS, n: 'ステージ', c: ['#8a3ff0', '#ff5fa2'], i: 'oto', col: 'ot' }, q: { S: Z, n: 'クイズ', c: TW.GAMES.mina.cols, i: 'quiz', col: 'mq' } };
const awn = k => '<span class="awn" style="--c1:' + KD[k].c[0] + ';--c2:' + KD[k].c[1] + '"></span>';
class PubErr extends Error { constructor(c) { super(c); this.code = c; } }
const wait = ms => new Promise(r => setTimeout(r, ms)), to = (p, ms = 15000) => Promise.race([p, wait(ms).then(() => { throw new PubErr('timeout'); })]);

/* ---------- この端末の メモ ---------- */
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, arr = v => Array.isArray(v) ? v : [];
/* 公開中の 自分の作品: { 種類+端末の中の番号: { id, k:ひみつ, u, h:公開した中身, lh:その時の 自分の作品の番号, t, b, g, y } } */
const my = obj(U.store.get('pub', {})), gone = arr(U.store.get('pubrm', [])) /* これから 消す分 [種類, id, ひみつ, 端末] */, liked = new Set(arr(U.store.get('pubgood', []))), hid = new Set(arr(U.store.get('pubhide', [])));
for (const k in my) if (!my[k] || !/^[1-9]\d{6}$/.test(my[k].id)) delete my[k];
const keep = () => { U.store.set('pub', my); P.v++; }, keepG = () => U.store.set('pubrm', gone), keepS = (k, s) => U.store.set(k, [...s].slice(-600));
const P = TW.Pub = { on: false, k: 'o', v: 0, el: null };
P.rec = (k, id) => my[k + id] || null; const isMy = (k, id) => Object.keys(my).some(q => q[0] === k && my[q].id === id);

/* ---------- つなぐ ---------- */
const ref = p => N.db.ref(p ? BASE + '/' + p : BASE), denied = e => /permission/i.test(String(e && (e.code || e.message)));
let offT = 0; const lg = N.login; N.login = async () => { clearTimeout(offT); await lg(); if (N.db.goOnline) N.db.goOnline(); }; const up = () => N.login();
/* パーティーに いない時は、使い終わったら つながりを 切っておく(同時に つなげる 数に かぎりが あるため) */
const down = () => { clearTimeout(offT); offT = setTimeout(() => { if (!N.online && !P.on && !busyN && N.db && N.db.goOffline) { try { N.db.goOffline(); } catch (e) { /* */ } } }, 20000); };
const note = (t, e) => { if (['gone', 'timeout', 'big', 'song', 'none'].includes(e.code) || (denied(e) && !P.rules)) console.info(t, e.code); else console.warn(t, e); };
P.why = e => { const c = String((e && (e.code || e.message)) || e); if (denied(e)) return P.rules ? 'いまは できませんでした。少し まってから もう一度 ためしてね' : 'まだ 使えません。Firebaseの「ルール」を、ZIPの中の 新しい database.rules.json に はりかえると 使えます'; if (c === 'timeout') return 'つながりませんでした。電波を たしかめて もう一度 ためしてね'; return N.explain(e); };

/* ---------- 中身を 文字に ---------- */
const b64 = d => { let s = ''; for (let i = 0; i < d.length; i += 8190) s += String.fromCharCode.apply(null, d.subarray(i, i + 8190)); return btoa(s); }, un64 = s => { const b = atob(s), d = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) d[i] = b.charCodeAt(i); return d; };
/* 公開する 文に、電話番号や 住所(メール・ホームページ)が 入っていないか */
const secret = s => { const t = String(s || '').normalize('NFKC'); return /https?:\/\/|www\.[a-z0-9]/i.test(t) || /[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(t) || /(^|\D)0\d{9,10}(\D|$)/.test(t.replace(/[-‐−ー()\s]/g, '')); };
const words = (k, z) => [z.t].concat(k === 'q' ? [].concat(...z.q.map(q => [q.t, q.m].concat(q.a))) : []);
const more = (k, z, m) => k === 'o' ? { l: m.lv, s: m.sec, g: z.bg, m: String(OS.name(z)).slice(0, 24) } : { s: m.sec, i: m.im, w: m.hd };

/* ---------- 公開する ---------- */
let busyN = 0, last = 0; const rnd = n => { const a = new Uint8Array(n); if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a); else for (let i = 0; i < n; i++) a[i] = Math.random() * 256; return [...a].map(v => (v % 36).toString(36)).join(''); };
/* だれも 使っていない 作品番号を もらう */
async function seat(say) {
  const free = async () => { for (;;) { const id = String(1000000 + Math.floor(Math.random() * 9000000)); if (!(await to(ref('l/o/' + id).once('value'))).exists() && !(await to(ref('l/q/' + id).once('value'))).exists()) return id; } }; let id = await free(); P.rules = 1; const w = last + GAP - Date.now(), k = rnd(24); if (w > 0) { say('じゅんびしています…', 0); await wait(w); }
  /* つづけて 公開する時は 15秒 あける(いたずらで いっぺんに たくさん 出せないように) */ for (let i = 0; ; i++) { try { await to(ref('r/' + N.uid).set(firebase.database.ServerValue.TIMESTAMP)); break; } catch (e) { if (i > 3 || !denied(e)) throw e; say('じゅんびしています…', 0); await wait(4600); } } last = Date.now();
  for (let i = 0; ; i++) { try { await to(ref('k/' + id).set({ u: N.uid, k })); return { id, k, u: N.uid }; } catch (e) { if (i > 4 || !denied(e)) throw e; id = await free(); } }
}
/* 端末の番号が 変わっていたら、ひみつの言葉で 持ち主を 引きつぐ */
const claim = async (id, k, u) => { if (u !== N.uid) await to(ref('k/' + id).set({ u: N.uid, k })); };
/* k=種類 m=自分の作品 by=作った人の名前 say(文, 0〜1) */
async function send(k, m, by, say) {
  const C = KD[k], z0 = await C.S.get(m.id); if (!z0 || !z0.ok) throw new PubErr('none'); if (k === 'o' && z0.sg[0] === 'f') throw new PubErr('song'); const z = C.S.fix(Object.assign({}, z0, { by })), b = C.S.pack(z), h = Z.hash(b), n = Math.ceil(b.length / PART); if (n > MAXP) throw new PubErr('big');
  busyN++; try {
    say('つないでいます…', 0); await up(); let r = my[k + m.id], old = null; if (r) { old = (await to(ref('l/' + k + '/' + r.id).once('value'))).val(); if (!old) { delete my[k + m.id]; r = null; } } const nw = !r; if (nw) r = await seat(say); else await claim(r.id, r.k, r.u); P.rules = 1;
    /* とちゅうで 閉じても ごみが のこらないように、さきに「消す物」に 入れておく */ if (nw) { gone.push([k, r.id, r.k, N.uid]); keepG(); } P.now = r.id;
    if (!old || old.h !== h) { let i = 0, d = 0; const one = async () => { while (i < n) { const j = i++; for (let t = 0; ; t++) { try { await to(ref('b/' + r.id + '/' + h + '/' + j).set(b64(b.subarray(j * PART, (j + 1) * PART))), 40000); break; } catch (e) { if (t > 1 || denied(e)) throw e; await wait(600); } } say('公開しています…', ++d / (n + 1)); } }; await Promise.all([one(), one()]); }
    const E = { u: N.uid, t: z.t, b: z.by, n: m.n, x: JSON.stringify(more(k, z, m)), h, z: b.length, p: n }; if (nw) await to(ref('l/' + k + '/' + r.id).set(Object.assign(E, { c: firebase.database.ServerValue.TIMESTAMP, g: 0, y: 0, f: 0 }))); else { const v = {}; for (const q in E) v['l/' + k + '/' + r.id + '/' + q] = E[q]; if (old.h !== h) v['b/' + r.id + '/' + old.h] = null; await to(ref('').update(v)); }
    my[k + m.id] = { id: r.id, k: r.k, u: N.uid, h, lh: m.h, t: z.t, b: by, g: old ? old.g | 0 : 0, y: old ? old.y | 0 : 0 }; keep(); const gi = gone.findIndex(q => q[1] === r.id); if (gi >= 0) { gone.splice(gi, 1); keepG(); } U.store.set('pubby', by); C1.o.t = C1.q.t = 0; return my[k + m.id];
  } finally { busyN--; P.now = ''; if (gone.length) setTimeout(flush, 1500); down(); }
}
/* ---------- 取り消す ---------- つながらない時は おぼえておいて、つながった時に 消す */
let fls = null; const flush = P.flush = () => fls || (fls = (async () => {
  let ok = true; for (const q of gone.slice()) { const [k, id, s, u] = q; if (id === P.now) continue; try { busyN++; await up(); await claim(id, s, u); q[3] = N.uid; const v = {}; for (const p of ['l/' + k + '/', 'b/', 'a/' + k + '/', 'w/' + k + '/', 'k/']) v[p + id] = null; await to(ref('').update(v)); gone.splice(gone.indexOf(q), 1); keepG(); }
    catch (e) { /* もう だれかが 消していた(サイトの 持ち主が 消した など) */ let ex = true; if (denied(e)) try { ex = (await to(ref('l/' + k + '/' + id).once('value'))).exists(); } catch (x) { /* */ } if (!ex && gone.includes(q)) { gone.splice(gone.indexOf(q), 1); keepG(); } else if (ex) { ok = false; note('公開の 取り消し', e); if (!denied(e)) break; } } finally { busyN--; } } down(); return ok;
})().finally(() => { fls = null; }));
const forget = (k, lid, id) => { const key = lid ? k + lid : Object.keys(my).find(q => q[0] === k && my[q].id === id), r = my[key]; if (!r) return false; delete my[key]; gone.push([k, r.id, r.k, r.u]); keep(); keepG(); for (const s of ['n', 'g', 'm']) C1[k][s] = C1[k][s].filter(e => e.id !== r.id); return true; };
/* 自分の作品を 消した時に 呼ぶ(公開も 取り消す) */ P.dropped = (k, lid) => { if (forget(k, lid)) flush(); };

/* ---------- 一覧 ---------- */
const C1 = { o: { n: [], g: [], m: [], t: 0, end: 0 }, q: { n: [], g: [], m: [], t: 0, end: 0 } }, int = (v, a, b) => { v = Math.round(+v); return v >= a && v <= b ? v : a; };
const ent = (k, id, v) => { if (!v || typeof v !== 'object' || !/^[1-9]\d{6}$/.test(id) || typeof v.t !== 'string' || !/^[a-z0-9]{6,12}$/.test(v.h)) return null; let x = {}; try { x = obj(JSON.parse(v.x)); } catch (e) { /* */ } return { k, id, u: String(v.u), t: [...v.t].slice(0, 20).join(''), b: [...String(v.b)].slice(0, 12).join(''), n: int(v.n, 1, 5000), c: +v.c || 0, h: v.h, z: int(v.z, 1, 31e5), p: int(v.p, 1, 60), g: int(v.g, 0, 1e9), y: int(v.y, 0, 1e9), f: int(v.f, 0, 1e9), s: int(x.s, 0, 99999), l: int(x.l, 1, 12), bg: O.LOOK[x.g] ? x.g : 'school', sn: String(x.m || '').slice(0, 24), im: int(x.i, 0, 100), hd: int(x.w, 0, 100) }; };
const rows = (k, s) => { const v = obj(s.val()), o = []; for (const id in v) { const e = ent(k, id, v[id]); if (e) o.push(e); } o.raw = Object.keys(v).length; return o; }, mine1 = e => isMy(e.k, e.id) || (N.uid && e.u === N.uid), shown = e => mine1(e) || (e.f < HIDE && !hid.has(e.k + e.id));
const ls = k => ref('l/' + k), qy = async q => { const s = await to(q.once('value')); P.rules = 1; return s; };
const fetchN = async (k, old) => { const c = C1[k]; let q = ls(k).orderByChild('c'); if (old && c.n.length) q = q.endAt(c.n[c.n.length - 1].c - 1); const L2 = rows(k, await qy(q.limitToLast(PAGE))).sort((a, b) => b.c - a.c); if (!old) { c.n = L2; c.t = Date.now(); } else c.n = c.n.concat(L2.filter(e => !c.n.some(p => p.id === e.id))); c.end = L2.raw < PAGE ? 1 : 0; };
const fetchG = async k => { C1[k].g = rows(k, await qy(ls(k).orderByChild('g').limitToLast(60))).sort((a, b) => b.g - a.g || b.y - a.y || b.c - a.c); };
/* 自分の分。数(いいね・遊ばれた数)も ここで 新しくする */
const fetchM = async k => { const L2 = rows(k, await qy(ls(k).orderByChild('u').equalTo(N.uid).limitToLast(100))); for (const q in my) if (q[0] === k && !L2.some(e => e.id === my[q].id)) { const e = ent(k, my[q].id, (await to(ref('l/' + k + '/' + my[q].id).once('value'))).val()); if (e) L2.push(e); else if (my[q].id !== P.now) { /* サイトの 持ち主が 消した */ gone.push([k, my[q].id, my[q].k, my[q].u]); keepG(); delete my[q]; keep(); } } for (const q in my) { const e = q[0] === k && L2.find(p => p.id === my[q].id); if (e && (my[q].g !== e.g || my[q].y !== e.y)) { my[q].g = e.g; my[q].y = e.y; keep(); } } C1[k].m = L2.sort((a, b) => b.c - a.c); };
let mt = -1e9; P.count = () => { /* ロビーの 欄を 開いた時に、公開中の 作品の 数を 新しくする(3分に 1回) */ if (!Object.keys(my).length || busyN || performance.now() - mt < 18e4 || !N.configured()) return; mt = performance.now(); (async () => { try { busyN++; await up(); for (const k of ['o', 'q']) if (Object.keys(my).some(q => q[0] === k)) await fetchM(k); } catch (e) { /* つぎの時に */ } finally { busyN--; down(); } })(); };

/* ---------- 遊ぶ ---------- */
/* 中身を もらう。もう 持っていれば すぐ */
async function body(e, say) {
  const C = KD[e.k]; if (S.body.has(e.h)) return; const m = C.S.L.find(q => q.ok && q.h === e.h); if (m) { const z = await C.S.get(m.id); if (z) { S.body.set(e.h, { z, b: C.S.pack(z), K: C.S }); return; } } await up(); const g = new Array(e.p); let i = 0, d = 0;
  const one = async () => { while (i < e.p) { const j = i++, v = (await to(ref('b/' + e.id + '/' + e.h + '/' + j).once('value'), 40000)).val(); if (typeof v !== 'string') throw new PubErr('gone'); g[j] = un64(v); say('もらっています…', ++d / e.p); } }; await Promise.all([one(), one(), one()]);
  const b = new Uint8Array(g.reduce((s, q) => s + q.length, 0)); let p = 0; for (const q of g) { b.set(q, p); p += q.length; } if (Z.hash(b) !== e.h) throw new PubErr('gone'); const z = C.S.unpack(b); if (e.k === 'o' ? !z.sg || z.sg[0] === 'f' || !z.nt.length : !z.q.length) throw new PubErr('gone'); S.body.set(e.h, { z, b, K: C.S });
}
/* ref の 1番めが 4 = 公開の 作品(どの席の 人の物でも ない) */
const refOf = e => { const key = Object.keys(my).find(q => q[0] === e.k && my[q].id === e.id), m = key && KD[e.k].S.L.find(q => q.id === key.slice(1) && q.ok && my[key].lh === q.h); if (m) return e.k === 'o' ? S.refO(m) : S.ref(m); const o = [].concat(...(e.k === 'o' ? S.othersO() : S.others()).map(q => q.L)).find(q => q.r[2] === e.h); if (o) return o.r; return e.k === 'o' ? [4, 'p' + e.id, e.h, e.t, e.b, e.l, e.s, 'o', e.bg] : [4, 'p' + e.id, e.h, e.t, e.b, e.n, e.s]; };
const isRef = r => Array.isArray(r) && r[0] === 4 && /^p[1-9]\d{6}$/.test(r[1]);
async function go(e) {
  if (!N.isHost()) { /* リーダーに つたえる。番号も いっしょに 送るので、リーダーは すぐ 見つけられる */ N.chat(KD[e.k].n + e.id + '「' + e.t + '」やりたい！'); N.emote(1); A.play('ok'); App.toast('「' + e.t + '」を やりたい、と リーダーに 伝えました', 3000); return; }
  A.play('ok'); const r = refOf(e); try { if (isRef(r)) { busy('もらっています…', 0, 1); const my2 = ++bz; await body(e, (t, p) => { if (bz === my2 && $('pbW')) busy(t, p, 1); }); if (bz !== my2) return; free(); } if (App.scr !== 'lobby' || App.hw.on || !N.isHost()) return; if (e.k === 'o') O.openStage(r); else { App.copt.mina = Object.assign(App.copt.mina || {}, { qz: [r] }); App.openRule('mina'); } }
  catch (x) { free(); note('公開の作品', x); A.play('ng'); if (x.code === 'gone') { App.toast('この作品は もう ありません（作った人が 取り消したか、直しているところです）', 4200); C1[e.k].t = 0; load(); } else App.toast(P.why(x), 4600); }
}
/* 数を 1つ 動かす。だれかと ぶつかったら 読み直して もう一度 */
const bump = async (k, id, c, d, more2) => { await up(); for (let i = 0; ; i++) { const v = (await to(ref('l/' + k + '/' + id + '/' + c).once('value'))).val(); if (typeof v !== 'number') throw new PubErr('gone'); const u = Object.assign({}, more2); u['l/' + k + '/' + id + '/' + c] = v + d; try { await to(ref('').update(u)); return v + d; } catch (e) { if (i > 2 || !denied(e)) throw e; await wait(150 + Math.random() * 400); } } };
const every = (k, id, f) => { for (const s of ['n', 'g', 'm']) C1[k][s].forEach(e => { if (e.id === id) f(e); }); if (found) found.forEach(e => { if (e.k === k && e.id === id) f(e); }); };
const lb = new Set(); async function like(k, id) {
  const key = k + id, on = !liked.has(key); if (lb.has(key)) return on; if (isMy(k, id)) { A.play('ng'); App.toast('自分の作品には できません'); return false; } lb.add(key); A.play(on ? 'coin' : 'back'); if (on) liked.add(key); else liked.delete(key); keepS('pubgood', liked); every(k, id, e => { e.g = Math.max(0, e.g + (on ? 1 : -1)); }); draw();
  const back = () => { if (on) liked.delete(key); else liked.add(key); keepS('pubgood', liked); every(k, id, e => { e.g = Math.max(0, e.g - (on ? 1 : -1)); }); draw(); };
  try { busyN++; const g = await bump(k, id, 'g', on ? 1 : -1, { ['a/' + k + '/' + id + '/' + N.uid]: on ? true : null }); every(k, id, e => { e.g = g; }); draw(); } catch (e) { if (denied(e)) { /* 前に おした しるしが サーバーに のこっていた */ let h = null; try { h = (await to(ref('a/' + k + '/' + id + '/' + N.uid).once('value'))).val(); } catch (x) { /* */ } if (!!h === on) { lb.delete(key); busyN--; down(); return on; } } back(); App.toast(e.code === 'gone' ? 'この作品は もう ありません' : P.why(e), 3800); } finally { if (lb.delete(key)) { busyN--; down(); } } return liked.has(key);
}
function report(e) {
  const m = App.modal(awn(e.k) + X + '<div class="in ot-in"><h3>通報する？</h3><p class="mq-p1">「' + esc(e.t) + '」に、人を きずつける言葉や、人の名前・写真など <b>のせては いけない物</b>が ある時に おしてね。<br>あなたの 画面からは すぐに 消えます</p></div><div class="foot"><button class="btn sm" id="pbN">やめる</button><button class="btn red" id="pbY">通報する</button></div>'); void m; $('pbN').onclick = () => { A.play('back'); App.closeModal(); };
  $('pbY').onclick = async () => { App.closeModal(); A.play('ok'); hid.add(e.k + e.id); keepS('pubhide', hid); draw(); App.toast('通報しました。ありがとう'); try { busyN++; await bump(e.k, e.id, 'f', 1, { ['w/' + e.k + '/' + e.id + '/' + N.uid]: true }); } catch (x) { /* もう 通報していた など */ } finally { busyN--; down(); } };
}

/* ================ ボタンと 画面 ================ */
let bz = 0; const busy = (t, p, stop) => { const e = $('pbW'); if (e) { e.querySelector('b').textContent = t; e.querySelector('.br i').style.width = Math.round((p || 0) * 100) + '%'; return; } App.modal(awn(P.k) + '<div class="in ot-in ob" id="pbW"><b>' + t + '</b><span class="br"><i style="width:' + Math.round((p || 0) * 100) + '%"></i></span></div>' + (stop ? '<div class="foot"><button class="btn sm" id="pbC">やめる</button></div>' : '')); App.sticky = true; if ($('pbC')) $('pbC').onclick = () => { A.play('back'); bz++; free(); }; }, free = () => { if ($('pbW')) { App.sticky = false; App.closeModal(); } };
const nameOf = () => { const s = U.store.get('pubby', ''); if (typeof s === 'string' && s) return s; const n = S.my(); return n && n !== 'あなた' ? n : ''; };
/* 「公開する」を おした */
function ask(k, m) {
  const C = KD[k]; P.k = P.on ? P.k : k; A.play('ui'); if (k === 'o' && m.k === 'f') { noSong(); return; } const md = App.modal(awn(k) + X + '<div class="in ot-in pb-as"><h3>みんなに 公開する？</h3><p class="mq-p1">「' + esc(m.t) + '」を、<b>パーティーに いない人も だれでも</b> 遊べるように します。公開は <b>いつでも 取り消せます</b></p><div class="mq-tr"><label for="mqTi">作った人の 名前<small>ニックネームに しよう</small></label><input class="mq-ti" id="mqTi" maxlength="12" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="ニックネーム" value="' + esc(nameOf()) + '"></div><p class="err" id="mqTe"></p><p class="pb-wn">' + ic('warn') + '<span>' + (m.im ? '<b>画像が ' + m.im + 'まい</b> 入っています。人の顔や 名前が うつっていないか たしかめてね。' : '') + '本名・学校・住所・電話番号や、人を きずつける言葉は 入れないでね</span></p></div><div class="foot"><button class="btn sm" id="pbN">やめる</button><button class="btn red" id="pbY">公開する</button></div>', 'mq-tm');
  void md; const i = $('mqTi'), no = t => { A.play('ng'); $('mqTe').textContent = t; }; $('pbN').onclick = () => { A.play('back'); App.closeModal(); }; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); i.blur(); } };
  $('pbY').onclick = async () => { const by = [...i.value.replace(/[\u0000-\u001f\u007f]/g, '').trim()].slice(0, 12).join('') || 'ななし'; A.unlock(); if (secret(by)) { no('電話番号や メールは 入れられません'); return; } const z = await C.S.get(m.id); if (!z) { no('この作品を 開けませんでした'); return; } if (words(k, z).some(secret)) { no('題名や 問題の中に、電話番号・メール・ホームページの 住所が 入っています。直してから 公開してね'); return; } App.closeModal(); A.play('ok'); act(k, m, by); };
}
async function act(k, m, by) {
  busy('つないでいます…', 0); try { const nw = !my[k + m.id], r = await send(k, m, by, (t, p) => { if ($('pbW')) busy(t, p); }); free(); if (App.scr !== 'game') { A.play('fan'); FX.confetti(0, 2.2, 0, 40, 2.4, 7); } App.toast(nw ? '公開しました！ 作品番号は ' + r.id + ' です' : '新しい 内容に しました', 4200); }
  catch (e) { free(); note('公開', e); A.play('ng'); App.toast(e.code === 'big' ? '画像が 多すぎて 公開できません（ぜんぶで 3MBまで）。画像を へらしてね' : e.code === 'song' ? 'スマホの中の曲を 使った ステージは 公開できません' : e.code === 'none' ? 'まだ できていないので 公開できません' : P.why(e), 5600); } redo();
}
const noSong = () => { A.play('ui'); App.modal(awn('o') + X + '<div class="in ot-in"><h3>公開できない ステージです</h3><p class="mq-p1">スマホや パソコンの中の曲は、その曲を 作った人の 物なので、<b>だれでも 聞ける 所には 出せません</b>。<br>パーティーの 友だちとは、今まで どおり 遊べます。<br><br>「ゲームの曲」か「おまかせ作曲」で 作った ステージなら 公開できます</p></div><div class="foot"><button class="btn red" id="pbN">わかった</button></div>'); $('pbN').onclick = () => { A.play('back'); App.closeModal(); }; };
/* 「取り消す」を おした */
function undo(k, lid, id, t) {
  A.play('ui'); App.modal(awn(k) + X + '<div class="in ot-in"><h3>公開を 取り消す？</h3><p class="mq-p1">「' + esc(t) + '」は、みんなの 一覧から 消えて、ほかの人は 遊べなくなります。<br>あなたの ' + KD[k].n + 'は この端末に のこるので、また いつでも 公開できます</p></div><div class="foot"><button class="btn sm" id="pbN">やめる</button><button class="btn red" id="pbY">取り消す</button></div>'); $('pbN').onclick = () => { A.play('back'); App.closeModal(); };
  $('pbY').onclick = async () => { App.closeModal(); A.play('ok'); if (!forget(k, lid, id)) return; redo(); App.toast('公開を 取り消しています…'); const ok = await flush(); App.toast(ok ? '公開を 取り消しました' : 'いま つながらないので、つぎに つながった時に 取り消します', ok ? 2600 : 4600); redo(); };
}
/* 公開中の 作品を 直した あと */
P.edited = (k, lid) => { const m = KD[k].S.meta(lid), r = my[k + lid]; if (!m || !r || !m.ok || m.h === r.lh || App.scr !== 'lobby') return; App.modal(awn(k) + X + '<div class="in ot-in"><h3>公開中の 物も 直す？</h3><p class="mq-p1">「' + esc(m.t) + '」は いま 公開中です。みんなが 遊ぶ方も、いま 直した 内容に しますか？</p></div><div class="foot"><button class="btn sm" id="pbN">前のまま</button><button class="btn red" id="pbY">新しくする</button></div>'); $('pbN').onclick = () => { A.play('back'); App.closeModal(); }; $('pbY').onclick = () => { App.closeModal(); renew(k, m); }; };
const renew = async (k, m) => { const z = await KD[k].S.get(m.id); if (z && words(k, z).some(secret)) { A.play('ng'); App.toast('題名や 問題の中に、電話番号・メール・ホームページの 住所が 入っているので 公開できません', 5200); return; } A.play('ok'); act(k, m, (my[k + m.id] || {}).b || nameOf() || 'ななし'); };
/* 番号を 友だちに 送る */
const tell = async (k, id, t) => { A.play('ui'); const s = '「' + t + '」で 遊んでね！ てんやわんやパーティーの「みんなの ' + KD[k].n + '」で、作品番号 ' + id + ' を さがすと 出てくるよ', url = /^https?:/.test(location.href) ? location.href.split(/[?#]/)[0] : ''; try { if (navigator.share && L.touch) { await navigator.share(url ? { text: s, url } : { text: s }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(s + (url ? ' ' + url : '')); App.toast('コピーしました。友だちに はりつけて 送ってね'); } catch (e) { App.toast('作品番号は ' + id + ' です', 5000); } };

/* ---- 自分の作品の 下に 出る 段 ---- */
P.bar = (k, m) => {
  const r = my[k + m.id], key = k + m.id; if (!r) return !m.ok ? '' : k === 'o' && m.k === 'f' ? '<div class="pb-b"><button class="pb-n" data-pn="' + key + '">' + ic('globe') + 'スマホの中の曲なので 公開できません</button></div>' : '<div class="pb-b"><button class="pb-g" data-pb="' + key + '">' + ic('globe') + '公開する</button><small>パーティーに いない人も 遊べるように なる</small></div>';
  return '<div class="pb-b on"><button class="pb-i" data-pi="' + key + '"><em>公開中</em><span>作品番号 <b>' + r.id + '</b></span><span class="n">' + ic('heart') + (r.g | 0) + '　' + ic('play') + (r.y | 0) + '回</span></button>' + (m.ok && r.lh !== m.h ? '<button class="pb-u" data-pu="' + key + '">新しくする</button>' : '') + '<button class="pb-x" data-px="' + key + '">取り消す</button></div>';
};
P.bind = box => { const at = (a, f) => box.querySelectorAll('[data-' + a + ']').forEach(b => tap(b, () => { const q = b.getAttribute('data-' + a), k = q[0], m = KD[k].S.meta(q.slice(1)); if (m) f(k, m); })); at('pb', ask); at('pn', noSong); at('pu', renew); at('px', (k, m) => undo(k, m.id, '', m.t)); at('pi', (k, m) => tell(k, my[k + m.id].id, m.t)); };
const redo = () => { if (App.scr === 'lobby' && !App.hw.on) App.lobby(); C1.o.t = C1.q.t = 0; if (P.on) { draw(); load(); } };

/* ---- みんなの 作品の 画面 ---- */
const el = P.el = document.createElement('section'); el.id = 'pub'; el.hidden = true; el.innerHTML = '<span class="awn"></span><header></header><nav></nav><div class="pb-q"><i></i><input id="pbQ" type="search" autocomplete="off" spellcheck="false" enterkeyhint="search" maxlength="20" aria-label="さがす"><button aria-label="消す" hidden>✕</button></div><div class="bd"></div>'; $('app').insertBefore(el, $('howto')); const hd = el.querySelector('header'), nv = el.querySelector('nav'), bd = el.querySelector('.bd'), qi = $('pbQ'), qx = el.querySelector('.pb-q button'); el.querySelector('.pb-q i').innerHTML = ic('find');
let tb = 0, st = '', found = null, fq = '', ldN = 0, sT = 0; const TB = [['clock', '新しい順'], ['star', '人気'], ['globe', '自分の公開']];
P.open = k => { P.k = k; P.on = true; tb = 0; st = ''; found = null; fq = ''; qi.value = ''; qx.hidden = true; el.hidden = false; el.dataset.k = k; el.querySelector('.awn').style.cssText = '--c1:' + KD[k].c[0] + ';--c2:' + KD[k].c[1]; qi.placeholder = '題名・作った人・作品番号'; bd.scrollTop = 0; draw(); load(); };
P.close = () => { P.on = false; el.hidden = true; ldN++; if (document.activeElement === qi) qi.blur(); if (App.scr === 'lobby') App.lobby(); down(); };
const norm = s => String(s).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/\s/g, '');
/* やりたい、と 言われた 作品(チャットの 文から) */
const asked = k => { if (!N.online || !N.isHost() || !TW.Chat) return []; const o = new Map(); for (const m of TW.Chat.hist) { if (m.k === N.slot || performance.now() - m.at > 9e5) continue; const q = /^(ステージ|クイズ)([1-9]\d{6})「/.exec(m.t); if (q && (q[1] === 'ステージ') === (k === 'o')) { o.delete(q[2]); o.set(q[2], m.nm); } } return [...o].slice(-3).reverse(); };
const wants = new Map();
async function load(old) {
  const n = ++ldN, k = P.k, c = C1[k]; st = old ? 'more' : tb === 0 && c.n.length ? '' : 'load'; draw(); try { busyN++; await up(); if (!old) for (const [id] of asked(k)) if (!wants.has(k + id)) { const e = ent(k, id, (await to(ref('l/' + k + '/' + id).once('value'))).val()); if (e) wants.set(k + id, e); } if (tb === 0 && (old || !c.t || Date.now() - c.t > 45000 || !c.n.length)) await fetchN(k, old); else if (tb === 1) await fetchG(k); else if (tb === 2) await fetchM(k); if (n === ldN) st = ''; } catch (e) { note('みんなの作品', e); if (n === ldN) st = 'x' + P.why(e); } finally { busyN--; } if (n === ldN && P.on) draw(); down();
}
/* さがす: 番号 → その作品 / ことば → 題名・作った人。前の方が 同じ物は サーバーで、とちゅうの 言葉は もらってある分から */
async function search() {
  const s = qi.value.trim(), q = norm(s), n = ++ldN, k = P.k; if (!q) { found = null; fq = ''; st = ''; draw(); return; } fq = s; st = 'load'; found = found || []; draw(); const hit = new Map(), add = L2 => L2.forEach(e => { if (!hit.has(e.k + e.id)) hit.set(e.k + e.id, e); });
  try { busyN++; await up(); if (/^[1-9]\d{6}$/.test(q)) for (const t of k === 'o' ? ['o', 'q'] : ['q', 'o']) { const e = ent(t, q, (await to(ref('l/' + t + '/' + q).once('value'))).val()); P.rules = 1; if (e) add([e]); } const loc = () => add([...C1[k].n, ...C1[k].g].filter(e => norm(e.t + ' ' + e.b + ' ' + e.sn).includes(q))); if (!hit.size) { loc(); for (const w of new Set([s, q])) for (const c of ['t', 'b']) add(rows(k, await qy(ls(k).orderByChild(c).startAt(w).endAt(w + '\uf8ff').limitToLast(40)))); if (n !== ldN) return; /* 少ない時は、前の分も もらって さがす */ if (!C1[k].t) await fetchN(k); for (let i = 0; i < 6 && hit.size < 12 && !C1[k].end && n === ldN; i++) { loc(); found = [...hit.values()]; draw(); await fetchN(k, 1); } loc(); } if (n === ldN) { found = [...hit.values()]; st = ''; } } catch (e) { note('さがす', e); if (n === ldN) { found = [...hit.values()]; st = 'x' + P.why(e); } } finally { busyN--; } if (n === ldN && P.on) draw();
}
/* スマホの キーボードが 出ている間、画面の 向きや 大きさを 計算し直さない */ qi.onfocus = () => { L.hold = true; }; qi.onblur = () => setTimeout(() => { if (document.activeElement !== qi && L.hold) { L.hold = false; L.check(); if (window.scrollY || window.scrollX) window.scrollTo(0, 0); } }, 60);
qi.oninput = () => { qx.hidden = !qi.value; clearTimeout(sT); sT = setTimeout(search, qi.value.trim() ? 550 : 0); }; qi.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); clearTimeout(sT); search(); qi.blur(); } }; qx.onclick = () => { A.play('ui'); qi.value = ''; qx.hidden = true; clearTimeout(sT); search(); };
const mins = e => '約' + Math.max(1, Math.round((e.s * .62 + e.n * 9) / 60)) + '分', big = n => n > 9999 ? (n / 10000).toFixed(1) + '万' : n;
const card = (e, w) => { const m = mine1(e), h = N.isHost(), key = e.k + e.id, o = e.k === 'o', b = o && O.bestOf('s:' + e.h, 0); return '<div class="pb-c' + (w ? ' w' : '') + '" style="--c:' + (o ? '#8a3ff0' : '#14a0b4') + '">' + (o ? '<img alt="" loading="lazy" src="' + O.pic(e.bg) + '">' : '<i class="qi">' + ic('quiz') + '</i>') + '<div class="tx">' + (w ? '<em class="wn">' + esc(w) + ' さんが やりたい！</em>' : '') + '<b>' + esc(e.t) + '</b><small><span>作：' + esc(e.b) + '</span>' + (o ? '<em class="s">★' + e.l + '</em>' + (b ? '<u class="otk r' + O.rank(b.p) + '">' + O.rank(b.p) + '</u>' : '') + '<span>' + esc(e.sn) + '</span><span>' + e.n + '音</span>' : '<span>' + e.n + '問</span><span>' + mins(e) + '</span>' + (e.im ? '<span>' + ic('photo') + e.im + '</span>' : '') + (e.hd ? '<span>' + ic('pencil') + e.hd + '</span>' : '')) + '</small><small class="st"><span>' + ic('play') + big(e.y) + '回</span><span>番号 ' + e.id + '</span>' + (m ? e.f >= HIDE ? '<em class="ng">通報が 集まって かくれています</em>' : '<em class="me">自分の</em>' : '') + '</small></div><div class="bt"><button class="hl' + (liked.has(key) ? ' on' : '') + '" data-l="' + key + '" aria-label="いいね">' + ic(liked.has(key) || m ? 'heart' : 'heart0') + '<b>' + big(e.g) + '</b></button><button class="r" data-g="' + key + '">' + (h ? '遊ぶ' : 'やりたい！') + '</button></div><button class="mo" data-o="' + key + '" aria-label="そのほか">' + ic('more') + '</button></div>'; };
let sig = ''; const pick = () => found ? found.filter(shown) : tb === 0 ? C1[P.k].n.filter(shown) : tb === 1 ? C1[P.k].g.filter(e => shown(e) && (e.g > 0 || e.y > 0)) : C1[P.k].m;
function draw() {
  if (!P.on) return; const k = P.k, C = KD[k], L2 = pick(), W = found || tb ? [] : asked(k).map(([id, nm]) => [wants.get(k + id), nm]).filter(q => q[0] && shown(q[0])), key = JSON.stringify([k, tb, st, fq, !!found, N.isHost(), N.online, L2, W, [...liked].length, P.v]); if (sig === key) return; sig = key;
  hd.innerHTML = '<button class="m-bk">‹ もどる</button><h3>みんなの ' + C.n + '</h3>' + (N.online ? '<button class="round" data-chat aria-label="チャット">' + ic('chat') + '<i></i></button>' : ''); tap(hd.querySelector('.m-bk'), () => { A.play('back'); P.close(); }); if (TW.Chat) TW.Chat.badge();
  nv.innerHTML = TB.map((t, i) => '<button data-t="' + i + '" class="' + (!found && i === tb ? 'on' : '') + '">' + ic(t[0]) + t[1] + '</button>').join(''); nv.querySelectorAll('button').forEach(b => tap(b, () => { A.play('ui'); tb = +b.dataset.t; found = null; fq = ''; qi.value = ''; qx.hidden = true; st = ''; bd.scrollTop = 0; load(); }));
  const no = t => '<p class="no">' + t + '</p>', ld = '<div class="ld"><i></i>よみこんでいます…</div>', y = bd.scrollTop;
  bd.innerHTML = '<div class="pb-ls">' + (W.length ? '<h4>やりたい、と 言われた 作品</h4>' + W.map(q => card(q[0], q[1])).join('') + '<h4>新しい順</h4>' : '') + L2.map(e => card(e)).join('') + '</div>' + (st === 'load' ? ld : st[0] === 'x' ? '<div class="no er">' + esc(st.slice(1)) + '<br><button class="btn sm" id="pbR">もう一度</button></div>' : !L2.length ? no(found ? '「' + esc(fq) + '」は 見つかりませんでした。<br>短い言葉か、7けたの 作品番号で さがしてみよう' : tb === 2 ? 'まだ 公開していません。<br>自分の ' + C.n + 'の 下に ある「公開する」を おすと、みんなが 遊べるように なります' : tb === 1 ? '「いいね」が ついた ' + C.n + 'は まだ ありません' : 'まだ ありません。<br>さいしょの 1つを 公開してみよう！') : !found && tb === 0 && !C1[k].end ? st === 'more' ? ld : '<button class="btn sm mr" id="pbM">もっと 前の 物も 見る</button>' : ''); bd.scrollTop = y;
  tap($('pbR'), () => { A.play('ui'); if (found) search(); else load(); }); tap($('pbM'), () => { A.play('ui'); load(1); }); const all = L2.concat(W.map(q => q[0])), at = (a, f) => bd.querySelectorAll('[data-' + a + ']').forEach(b => tap(b, () => { const e = all.find(q => q.k + q.id === b.getAttribute('data-' + a)); if (e) f(e); }));
  at('g', go); at('l', e => like(e.k, e.id)); at('o', menu); bd.querySelectorAll('img').forEach(i => { i.onerror = () => { i.style.visibility = 'hidden'; }; });
}
function menu(e) {
  A.play('ui'); const m = mine1(e); App.modal(awn(e.k) + X + '<div class="in ot-in"><h3>' + esc(e.t) + '</h3><p class="mq-p1">作：' + esc(e.b) + '　作品番号 <b>' + e.id + '</b><br>' + new Date(e.c).toLocaleDateString('ja-JP') + ' に 公開</p><div class="mbtn"><button class="btn" id="pmT">友だちに 番号を 送る</button>' + (m ? '<button class="btn red" id="pmX">公開を 取り消す</button>' : '<button class="btn" id="pmR">' + ic('warn') + ' 通報する</button>') + '</div></div>'); $('pmT').onclick = () => { App.closeModal(); tell(e.k, e.id, e.t); }; if ($('pmR')) $('pmR').onclick = () => report(e);
  if ($('pmX')) $('pmX').onclick = () => { if (isMy(e.k, e.id)) undo(e.k, '', e.id, e.t); else { App.closeModal(); App.toast('公開した時の ブラウザで 取り消してね', 3600); } };
}

/* ---- 結果の 画面の「いいね」 ---- */
/* 公開の 作品で 遊んだ時だけ、題名の となりに 出す */ P.askOf = (k, R) => arr(R).filter(isRef).filter(r => !isMy(k, r[1].slice(1))).slice(0, 2).map(r => { const q = k + r[1].slice(1), on = liked.has(q); return '<button class="pb-ask' + (on ? ' on' : '') + '" data-pq="' + q + '" title="' + esc(r[3]) + '">' + ic(on ? 'heart' : 'heart0') + '<b>いいね</b></button>'; }).join('');
document.addEventListener('click', async ev => { const b = ev.target.closest && ev.target.closest('[data-pq]'); if (!b) return; A.unlock(); const q = b.dataset.pq, set = on => { b.classList.toggle('on', on); b.innerHTML = ic(on ? 'heart' : 'heart0') + '<b>いいね</b>'; }; set(!liked.has(q)); set(await like(q[0], q.slice(1))); });
/* 遊ばれた数。リーダーの端末が 1試合に 1回だけ 数える */
let ply = -1; const played = () => { const g = TW.Match.cur; if (!g || g.demo !== undefined || !g.cfg || g.cfg.n === ply || !N.isHost()) return; const o = g.cfg.opt || {}, k = g.cfg.id === 'oto' ? 'o' : g.cfg.id === 'mina' ? 'q' : ''; if (!k) return; ply = g.cfg.n; for (const r of k === 'o' ? [o.sg] : arr(o.s)) if (isRef(r) && !isMy(k, r[1].slice(1))) { busyN++; bump(k, r[1].slice(1), 'y', 1).then(v => every(k, r[1].slice(1), e => { e.y = v; })).catch(() => {}).finally(() => { busyN--; down(); }); } };

document.addEventListener('keydown', e => { if (e.code === 'Escape' && P.on && !el.hidden && $('modal').hidden && !(TW.Chat && TW.Chat.on) && document.activeElement !== qi) { A.play('back'); P.close(); } }, true);
/* 毎フレーム: ゲームや 説明の 間は かくす */
let tk = 0, was = ''; const t0 = App.otoTick; App.otoTick = (dt, draw2) => {
  t0(dt, draw2); tk -= dt; if (tk > 0) return; tk = .2; played(); const lbb = App.scr === 'lobby' && !App.hw.on; if (P.on && el.hidden === lbb) { el.hidden = !lbb; if (lbb) { sig = ''; draw(); if (Date.now() - C1[P.k].t > 6e4 && !found) load(); } else if (document.activeElement === qi) qi.blur(); } if (P.on && App.scr === 'title') { P.on = false; el.hidden = true; }
  const w = lbb ? App.tab : ''; if (w !== was) { was = w; if (w === 'oto' || w === 'mina') P.count(); } if (P.on && lbb) { const a = N.isHost() + asked(P.k).map(q => q[0]).join(); if (a !== P.as) { const f = P.as !== undefined; P.as = a; if (f && !found) load(); } }
};
/* 前に 取り消しきれなかった分 */ if (gone.length && N.configured()) setTimeout(() => { if (!busyN) flush(); }, 6000); window.addEventListener('online', () => { if (gone.length && N.configured()) flush(); });
/* 「さがす」からも 開けるように */ if (TW.Festival && TW.Festival.add) { TW.Festival.add('oto', 'pub-o', null, 'みんなの ステージ', '', 'ほかの人が 公開した 音ゲーの ステージで 遊ぶ', () => P.open('o')); TW.Festival.add('mina', 'pub-q', null, 'みんなの クイズ', '', 'ほかの人が 公開した クイズで 遊ぶ', () => P.open('q')); }
void Mo;
})();
