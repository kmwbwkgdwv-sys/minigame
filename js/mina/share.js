/* share.js — パーティーで クイズと 音ゲーの ステージを 見せ合う・配る。Firebaseのルールは 変えない
 *
 *  直接通信の じゅんび(s/{組}/{o|n})のうち、だれも 使っていない 20か所を 借りる。1か所に 16000文字まで
 *   ・s/{席}_{席}/o … お知らせ板(その席の人だけが 書く)。自分のクイズの題名一覧・受けとった所・持っている物
 *   ・のこりの 16か所 … 荷物おき場。クイズの中身を 小さく分けて 置く
 *
 *  配りかた: ほしい人は お知らせ板に「どこまで 受けとったか」を 書く。持っている人のうち 1人(作った人 → リーダー → 若い席)が、
 *   まだ だれかが 受けとっていない 荷物だけを 空いた所へ 置いていく。だから 画像が 何枚あっても 送れて、
 *   とちゅうで 作った人が ぬけても、あとから 来た人にも、持っている人が 続きを 配れる */
(function () {
'use strict';
const TW = window.TW, { U, Net: N, QZ: Z } = TW, M = TW.Match, pn = () => performance.now();
const BOX = ['0_0/n', '1_1/n', '2_2/n', '3_3/n', '1_0/o', '1_0/n', '2_0/o', '2_0/n', '3_0/o', '3_0/n', '2_1/o', '2_1/n', '3_1/o', '3_1/n', '3_2/o', '3_2/n'], CB = 27000, STUCK = 6000;
/* しまい場所は 2つ: クイズ(js/mina/store.js) と 音ゲーのステージ(js/oto/store.js)。ref の 8番めが 'o' なら ステージ */ const kOf = r => r[7] === 'o' ? TW.OS : Z, ALL = () => TW.OS ? Z.L.concat(TW.OS.L) : Z.L;
const S = TW.QS = { info: [null, null, null, null], body: new Map(), get: new Map(), ed: -1, ver: 0, BOX, CB };
let rf = null, offs = [], box = [], last = '', lastT = -1e9, at = 0, sd = new Map(), fly = 0, mine = -1, idle = 0;
const here = k => { const m = N.mem[k]; return m && !(m.a && k !== N.slot) ? m : null; };
/* その席の お知らせ(前に いた人の 古い物は 見ない) */
const inf = S.inf = k => { const q = S.info[k], m = N.mem[k]; return q && m && q.u === m.sid ? q : null; };

/* ---------- いま 使うクイズ ----------
 * ref = [席(-1=見本), その人の番号, h, 題名, 作った人, 問題の数, 秒の合計] */
S.refs = () => { const g = M.cur; if (g && g.cfg.id === 'mina' && !g.demo) return g.cfg.opt.s || []; if (g && g.cfg.id === 'oto' && !g.demo) return g.cfg.opt.sg ? [g.cfg.opt.sg] : []; const A = TW.App, G = A.g; if (!A.hw) return []; const OT = TW.GAMES.oto; if (A.hw.on && OT && TW.GAMES[A.hw.i] === OT) { const l = A.hw.fo ? G && G.look && G.look.o : A.hw.cup || !N.isHost() ? null : OT.getOpt(); return l && Array.isArray(l.sg) ? [l.sg] : []; } if (G && G.st === 'result' && G.id === 'oto') return G.opt && G.opt.sg ? [G.opt.sg] : []; if (A.hw.on && A.hw.i === 'mina') { const l = A.hw.fo ? G && G.look && G.look.i === 'mina' && G.look.o : N.isHost() ? A.copt.mina : null; return (l && l.qz) || []; } return G && G.st === 'result' && G.id === 'mina' && G.opt ? G.opt.s || [] : []; };
S.ref = m => [N.online ? N.slot : 0, N.online ? N.sid : 'me', m.h, m.t, myName(), m.n, m.sec]; S.smp = s => { const z = Z.smp(s.h); return [-1, '', s.h, z.t, '見本', z.q.length, z.q.reduce((a, q) => a + q.s, 0)]; };
const myName = () => { const m = TW.App.slots()[N.online ? N.slot : 0]; return m ? m.nm : 'あなた'; };
/* 問題の中身。まだ なければ null */
S.z = h => { const b = S.body.get(h); if (b) return b.z; if (/^(mihon|eizou)/.test(h)) { const z = Z.smp(h); if (z) S.body.set(h, { z, b: null }); return z; } return null; };
const bytes = q => q.b || (q.b = Z.pack(q.z));

/* ---------- お知らせ板 ---------- */
const hex = (a, n) => { let s = ''; for (let i = 0; i < n; i += 4) { let v = 0; for (let k = 0; k < 4; k++) if (a[i + k]) v |= 1 << k; s += v.toString(16); } return s; }, bit = (s, i) => parseInt(s[i >> 2] || '0', 16) >> (i & 3) & 1;
function board() {
  const w = {}; for (const [h, g] of S.get) w[h] = [g.n, hex(g.p, g.n)];
  return JSON.stringify({ u: N.sid, e: S.ed, L: Z.L.filter(m => m.ok).slice(0, 40).map(m => [m.h, m.t, m.n, m.sec, m.im, m.hd]), w, f: S.refs().map(r => r[2]).filter(h => S.body.has(h)), o: TW.OS ? TW.OS.L.filter(m => m.ok).slice(0, 40).map(m => [m.h, m.t, m.lv, m.sec, m.bg, m.sn, m.n]) : [], oe: S.oed === undefined ? -1 : S.oed });
}
function post(t) { const s = board(), q = S.info[N.slot], gone = t - lastT > 2500 && !(q && q.u === N.sid) /* 部屋を 作り直したときなど、板が 消えていたら 書き直す */; if ((s === last && mine === N.slot && !gone) || t - lastT < 220 || !N.conn) return; last = s; lastT = t; mine = N.slot; const r = rf; r.child('s/' + mine + '_' + mine + '/o').set(s).catch(() => { if (rf === r) { last = ''; lastT = pn() + 1500; } }); }

/* ---------- つながる・はなれる ---------- */
const on = (list, path, f) => { const r = rf.child('s/' + path), g = s => { try { f(s.val()); } catch (e) { console.warn('quiz', e); } }; r.on('value', g, () => {}); list.push(() => r.off('value', g)); }, offAll = a => { a.forEach(f => f()); a.length = 0; };
function attach() { rf = N.rf; last = ''; lastT = -1e9; sd.clear(); fly = 0; S.info = [null, null, null, null]; for (let k = 0; k < 4; k++) on(offs, k + '_' + k + '/o', v => { let q = null; try { q = v ? JSON.parse(v) : null; } catch (e) { /* */ } if (q && (!Array.isArray(q.L) || typeof q.u !== 'string')) q = null; if (q) { q.L = q.L.filter(a => Array.isArray(a) && /^[a-z0-9]{6,12}$/.test(a[0])).slice(0, 40).map(a => [a[0], String(a[1]).slice(0, 40), a[2] | 0, a[3] | 0, a[4] | 0, a[5] | 0]); q.w = q.w || {}; q.f = Array.isArray(q.f) ? q.f : []; q.o = (Array.isArray(q.o) ? q.o : []).filter(a => Array.isArray(a) && /^[a-z0-9]{6,12}$/.test(a[0])).slice(0, 40).map(a => [a[0], String(a[1]).slice(0, 40), a[2] | 0, a[3] | 0, String(a[4]).slice(0, 12), String(a[5]).slice(0, 40), a[6] | 0]); } S.info[k] = q; S.ver++; }); }
function detach() { offAll(offs); offAll(box); rf = null; S.info = [null, null, null, null]; S.get.clear(); sd.clear(); last = ''; mine = -1; S.ver++; }

/* ---------- 受けとる ---------- */
function want(t) {
  const R = S.refs(); let need = 0;
  for (const r of R) { const h = r[2]; if (S.z(h) || S.get.has(h)) { if (!S.body.has(h)) need = 1; continue; } const K = kOf(r), m = K.L.find(q => q.ok && q.h === h); if (m) { load(m, K); continue; } if (!K.on) { need = 1; continue; } if (rf) { S.get.set(h, { n: 0, p: [], c: 0, t0: t, t, K }); need = 1; } }
  for (const h of [...S.get.keys()]) if (!R.some(r => r[2] === h) || S.body.has(h)) S.get.delete(h);
  if (need && rf && !box.length) BOX.forEach(b => on(box, b, got)); else if (!need && box.length) offAll(box);
  if (S.body.size > 14) for (const h of S.body.keys()) if (S.body.size > 10 && !R.some(r => r[2] === h)) { const q = S.body.get(h); (q.K || Z).free(q.z); S.body.delete(h); }
}
const lding = new Set(); async function load(m, K) { if (lding.has(m.h)) return; lding.add(m.h); try { const z = await K.get(m.id); if (z) { const b = K.pack(z); S.body.set(Z.hash(b), { z, b, K }); S.ver++; } } finally { lding.delete(m.h); } }
/* 荷物: h|何番め|ぜんぶで|回数|中身の長さ|中身 */
function got(v) {
  if (typeof v !== 'string') return; const a = v.split('|', 5), g = S.get.get(a[0]); if (!g) return; const i = +a[1], n = +a[2], l = +a[4]; if (!(n > 0 && n < 500 && i >= 0 && i < n && l > 0 && l <= CB)) return; if (g.n !== n) { g.n = n; g.p = []; g.c = 0; } if (g.p[i]) return; const d = Z.fromCh(v.slice(a.join('|').length + 1), l); if (!d) return; g.p[i] = d; g.c++; g.t = pn(); S.ver++; if (g.c < n) return;
  const b = new Uint8Array(g.p.reduce((s, q) => s + q.length, 0)); let p = 0; for (const q of g.p) { b.set(q, p); p += q.length; } if (Z.hash(b) !== a[0]) { g.p = []; g.c = 0; return; } S.get.delete(a[0]); S.body.set(a[0], { z: (g.K || Z).unpack(b), b, K: g.K });
}
/* どこまで 来たか: 1=ぜんぶ ある / 0〜0.99=とちゅう / -1=だれも 持っていない */
S.prog = R => { let a = 0, lost = 0; for (const r of R) { if (S.z(r[2])) { a++; continue; } const g = S.get.get(r[2]); if (g && g.n) a += g.c / g.n; if (g ? pn() - Math.max(g.t0, g.t) > 5000 && holders(r).length === 0 : !rf && kOf(r).on && !lding.size && !kOf(r).L.some(m => m.ok && m.h === r[2])) lost = 1; } return R.length && a >= R.length ? 1 : lost ? -1 : R.length ? Math.min(.99, a / R.length) : 0; };

/* ---------- 配る ---------- */
/* 持っている人を、配る順に。作った人 → リーダー → 若い席 */
function holders(r) { const h = r[2], has = k => { if (!here(k)) return false; if (k === N.slot) return S.body.has(h) || ALL().some(m => m.ok && m.h === h); const q = inf(k); return !!q && (q.f.includes(h) || q.L.some(a => a[0] === h) || q.o.some(a => a[0] === h)); }, o = r[0] >= 0 && N.mem[r[0]] && N.mem[r[0]].sid === r[1] ? r[0] : -1; return [...new Set([o, N.hostSlot(), 0, 1, 2, 3])].filter(k => k >= 0 && has(k)); }
function seed(t) {
  const R = S.refs(); let any = 0;
  R.forEach((r, ri) => {
    const h = r[2], q = S.body.get(h); if (!q || r[0] < 0) return; const H = holders(r); if (!H.includes(N.slot)) return; let W = null, n = 0;
    for (let k = 0; k < 4; k++) { if (k === N.slot || !here(k)) continue; const f = inf(k), w = f && f.w[h]; if (!w) continue; if (!W) { W = new Set(); n = Math.ceil(bytes(q).length / CB); } for (let i = 0; i < n; i++) if (!(w[0] === n && bit(w[1], i))) W.add(i); }
    let st = sd.get(h); if (!st) sd.set(h, st = { m: {}, n: 0, k: '', t, x: 0 }); if (!W || !W.size) { st.t = t; return; } any = 1; const key = [...W].join(); if (key !== st.k) { st.k = key; st.t = t; }
    /* いつもは 1番めの人だけが 配る。しばらく 進まないときは つぎの人も 手つだう */ if (H[0] !== N.slot && t - st.t < 3500 + H.indexOf(N.slot) * 1500) return;
    const my = BOX.filter((_, j) => j % R.length === ri), held = new Set(); for (const b of my) { const c = st.m[b]; if (c && W.has(c.i)) { if (t - c.t > STUCK) delete st.m[b]; else held.add(c.i); } } const free = my.filter(b => !(st.m[b] && W.has(st.m[b].i)));
    for (const i of [...W].sort((a, b) => a - b)) { if (!free.length || fly >= 4) break; if (held.has(i)) continue; const b = free.shift(), d = bytes(q).subarray(i * CB, (i + 1) * CB); st.m[b] = { i, t }; fly++; const f = rf; f.child('s/' + b).set([h, i, n, (++st.x).toString(36), d.length].join('|') + '|' + Z.toCh(d)).then(() => { if (rf === f) { fly--; S.sent = (S.sent || 0) + 1; } }, () => { if (rf === f) { fly--; delete st.m[b]; } }); }
  });
  /* だれも ほしがらなくなったら かたづける(部屋に 大きな荷物を 残さない) */
  if (any) idle = t; else if (idle && t - idle > 15000 && fly === 0) { idle = 0; for (const [, st] of sd) for (const b in st.m) rf.child('s/' + b).set(null).catch(() => {}); sd.clear(); }
}

/* 毎フレーム 呼ばれる。中身は 0.1秒ごと */
S.tick = () => {
  const t = pn(); if (t - at < 100) return; at = t; if (!Z.on) { Z.load(); return; } if (TW.OS && !TW.OS.on) TW.OS.load();
  if (!N.online) { if (rf) detach(); want(t); return; } if (rf !== N.rf) { if (rf) detach(); attach(); } want(t); if (N.conn) { seed(t); post(t); }
};
/* ほかの人の クイズの一覧: [{k:席, nm, sp, e:作っている数(-1=作っていない), L:[ref…]}] */
S.others = () => { const o = []; if (N.online) for (let k = 0; k < 4; k++) { const m = N.mem[k], q = k !== N.slot && inf(k); if (m && k !== N.slot) o.push({ k, nm: m.nm, sp: m.sp, e: q ? q.e | 0 : -1, on: !!q, L: q ? q.L.map(a => ({ r: [k, m.sid, a[0], a[1], m.nm, a[2], a[3]], im: a[4], hd: a[5] })) : [] }); } return o; };
/* ほかの人の 音ゲーの ステージ */
S.othersO = () => { const o = []; if (N.online) for (let k = 0; k < 4; k++) { const m = N.mem[k], q = k !== N.slot && inf(k); if (m && k !== N.slot) o.push({ k, nm: m.nm, sp: m.sp, e: q ? q.oe === undefined ? -1 : q.oe | 0 : -1, on: !!q, L: q ? q.o.map(a => ({ r: [k, m.sid, a[0], a[1], m.nm, a[2], a[3], 'o', a[4]], sn: a[5], n: a[6] })) : [] }); } return o; };
S.refO = m => [N.online ? N.slot : 0, N.online ? N.sid : 'me', m.h, m.t, myName(), m.lv, m.sec, 'o', m.bg]; S.my = myName;
})();
