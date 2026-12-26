/* net.js — パーティー(5桁コード)と通信。Firebase Realtime Database + 端末間の直接通信
 *
 * tenyawanya/rooms/{コード}/
 *   m/{0-3}  メンバー(名前・キャラ・投票など)   h  ホストの番号
 *   g        いまの画面・種目・結果              p/{0-3}  各端末のキャラの位置(中継用)
 *   w        場の状態(中継用)                    s/{組}   直接通信の準備
 */
(function () {
'use strict';
const TW = window.TW, U = TW.U;
const BASE = 'tenyawanya/rooms/', SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const N = TW.Net = { online: false, conn: false, code: '', slot: 0, sid: '', uid: '', mem: [null, null, null, null], h: '0', g: null, off: 0, cb: {}, rd: false, rdy: [0, 0, 0, 0], okl: [-1, -1, -1, -1] /* 「もう自分で動かせる」と 知らせてきた試合の番号 */ };
/* このタブの番号。ページを読みこみ直しても おなじ席に もどれるように おぼえておく(同じタブを 複製したときだけ 新しくする) */
const newSid = () => { N.sid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); U.sess.set('sid', N.sid); };
N.sid = U.sess.get('sid') || ''; if (!/^[a-z0-9]{8,20}$/.test(N.sid)) newSid();
let bc = null, wa = null; const tab = Math.random();
try { bc = new BroadcastChannel('tenyawanya'); bc.onmessage = e => { const d = e.data || {}; if (d.t === tab) return; if (d.q && d.q === N.sid) bc.postMessage({ a: N.sid, t: tab }); else if (d.a && wa && wa.s === d.a) wa.f(true); else if (d.a && d.a === N.sid && !N.online) newSid(); }; bc.postMessage({ q: N.sid, t: tab }); } catch (e) { bc = null; /* 使えない端末では 何もしない */ }
/* その番号を、この端末の ほかのタブが 使っているか */
const used = s => !bc ? Promise.resolve(false) : new Promise(r => { const w = wa = { s, f: v => { if (wa === w) wa = null; r(v); } }; bc.postMessage({ q: s, t: tab }); setTimeout(() => w.f(false), 160); });
/* まえに いたパーティー。ページを 閉じてしまっても 同じ席に もどれるように、コード・番号・席を 3時間だけ おぼえておく。自分で「ぬける」を押したら 忘れる */
const KEEP = 3 * 3600e3, past1 = q => q && /^\d{5}$/.test(q.c) && q.k >= 0 && q.k < 4 && Date.now() - q.t < KEEP ? q : null;
N.past = () => { let q = null; try { q = JSON.parse(U.sess.get('pt') || 'null'); } catch (e) { /* */ } return past1(q) || past1(U.store.get('pt', null)); };
let kpT = 0; const keep = () => { const q = { c: N.code, s: N.sid, k: N.slot, t: Date.now() }; kpT = performance.now(); U.sess.set('pt', JSON.stringify(q)); U.store.set('pt', q); };
N.forget = () => { U.sess.set('pt', ''); U.store.set('pt', null); };
const noop = () => {}, pn = () => performance.now(), call = (k, ...a) => { if (N.cb[k]) N.cb[k](...a); };
N.now = () => Date.now() + N.off;
class NetErr extends Error { constructor(code, msg) { super(msg || code); this.code = code; } }
const to = (p, ms = 12000) => Promise.race([p, new Promise((_, j) => setTimeout(() => j(new NetErr('timeout')), ms))]);
N.explain = e => {
  const c = String((e && (e.code || e.message)) || e);
  if (c === 'config') return 'Firebaseの設定がまだです。js/config.js に firebaseConfig を貼り付けてください。';
  if (c === 'nodburl') return 'js/config.js に databaseURL がありません。Realtime Database を作ってから、設定をコピーし直してください。';
  if (c === 'none') return 'そのコードのパーティーが見つかりません。番号をたしかめてください。';
  if (c === 'full') return 'パーティーが満員です(4人まで)。';
  if (c === 'sdk') return 'Firebaseを読みこめませんでした。通信状態をたしかめてください。';
  if (/operation-not-allowed|admin-restricted|configuration-not-found/.test(c)) return 'Firebaseの Authentication →「ログイン方法」で「匿名」を有効にしてください。';
  if (/api-key|invalid-api|app-not-authorized/.test(c)) return 'js/config.js の apiKey が正しくないようです。貼り付け直してください。';
  if (/permission/i.test(c)) return 'Firebaseのルールで止められました。database.rules.json の中身を「ルール」に貼り付けて「公開」してください。';
  if (/timeout|network|disconnected/i.test(c)) return 'つながりませんでした。電波と databaseURL をたしかめて、もう一度ためしてください。';
  return 'うまくいきませんでした(' + c.slice(0, 60) + ')';
};
N.configured = () => { const c = window.FIREBASE_CONFIG; return !!(c && c.apiKey); };

/* ---------- 接続 ---------- */
const script = src => new Promise((ok, ng) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); ng(new NetErr('sdk')); }; document.head.appendChild(s); });
let loading = null;
N.load = () => loading || (loading = (async () => {
  if (!N.configured()) throw new NetErr('config'); if (!window.FIREBASE_CONFIG.databaseURL) throw new NetErr('nodburl');
  if (!window.firebase) { await script(SDK + 'firebase-app-compat.js'); } if (!firebase.auth) await script(SDK + 'firebase-auth-compat.js'); if (!firebase.database) await script(SDK + 'firebase-database-compat.js');
  if (!firebase.apps.length) firebase.initializeApp(window.FIREBASE_CONFIG); N.db = firebase.database();
})().catch(e => { loading = null; throw e; }));
let was = false;
N.login = async () => {
  await to(N.load(), 20000); if (N.uid) return; const r = await to(firebase.auth().signInAnonymously()); N.uid = r.user.uid;
  N.db.ref('.info/serverTimeOffset').on('value', s => { N.off = s.val() || 0; });
  N.db.ref('.info/connected').on('value', s => { const c = !!s.val(); if (c === N.conn) return; N.conn = c; if (N.online) { call('conn', c); if (c && was) rejoin(); } if (!c) was = true; });
};
const meNode = () => ({ uid: N.uid, sid: N.sid, nm: N.prof.nm, sp: N.prof.sp, j: Math.round(N.now()), v: -1, a: false, em: 0 });
/* 席を とる。pref=すわりたい席 / last=落ちた人が もどってくるかもしれないので、できるだけ あけておく席 */
async function claim(rf, pref, last = []) {
  const v = (await to(rf.child('m').once('value'))).val() || {}, mine = k => v[k] && v[k].sid === N.sid && v[k].uid === N.uid, w = k => mine(k) ? 0 : k === pref ? 1 : last.includes(k) ? 3 : 2, ord = [0, 1, 2, 3].sort((a, b) => w(a) - w(b) || a - b);
  for (const k of ord) { if (v[k] && !mine(k)) continue; const r = await to(rf.child('m/' + k).transaction(c => (c === null || c.sid === N.sid) ? meNode() : undefined, undefined, false)); if (r.committed) { rf.child('m/' + k).onDisconnect().remove().catch(noop); rf.child('p/' + k).onDisconnect().remove().catch(noop); return k; } }
  return -1;
}
/* いま遊んでいるゲームで、その席に さいごに すわっていた人の名前(ロビーでは なし) */
const names = g => g && Array.isArray(g.hn) && (g.st !== 'lobby' || g.cup) ? g.hn : [];
async function enter(code, prof, fresh) {
  const rf = N.db.ref(BASE + code); N.prof = prof; let k = -1, h0 = null, pref, last = [];
  try {
    if (!fresh) { /* 落ちて もどってきた人は、前と 同じ席へ(コインや点も そのまま続く)。おぼえていないときは 名前で さがす */
      let g = null; try { g = JSON.parse((await to(rf.child('g').once('value'))).val()); } catch (e) { if (e instanceof NetErr) throw e; } const hn = names(g), q = N.past(); if (q && q.c === code) pref = q.k; else { const i = hn.indexOf(prof.nm); if (i >= 0) pref = i; } last = [0, 1, 2, 3].filter(i => hn[i] && i !== pref);
    }
    k = await claim(rf, pref, last); if (k < 0) throw new NetErr('full');
    if (fresh) { await to(rf.child('h').set(String(k))); await to(rf.child('g').set(JSON.stringify(TW.App.newG()))); } else h0 = (await to(rf.child('h').once('value'))).val(); /* 先にリーダーの席を知っておく */
  } catch (e) { /* とちゅうで失敗: とった席を かえす。自分の席番号は 変えない */ if (k >= 0) { rf.child('m/' + k).onDisconnect().cancel().catch(noop); rf.child('m/' + k).remove().catch(noop); } throw e; }
  N.code = code; N.rf = rf; N.slot = k; again = 0;
  N.mem = [null, null, null, null]; N.last = [0, 0, 0, 0]; N.lastP = [0, 0, 0, 0]; N.their = [0, 0, 0, 0]; N.lt = [0, 0, 0, 0]; N.jit = 60; N.g = null; N.h = h0 === null ? String(k) : h0; N.peers = [null, null, null, null]; N.hostT = pn(); N.online = true; was = false; first = true; listen(); keep();
}
N.create = async prof => {
  await N.login();
  for (let i = 0; i < 14; i++) { const code = String(10000 + Math.floor(Math.random() * 90000)), rf = N.db.ref(BASE + code); if ((await to(rf.child('m').once('value'))).exists()) continue; await to(rf.remove()); await enter(code, prof, true); return code; }
  throw new NetErr('timeout');
};
N.join = async (code, prof) => {
  await N.login(); if (!(await to(N.db.ref(BASE + code + '/m').once('value'))).exists()) throw new NetErr('none');
  /* ページを 開きなおしたときも、前と 同じ番号で もどる(サーバーに 前の席が まだ残っていても、自分の席として すわり直せる) */
  const q = N.past(); if (q && q.c === code && q.s !== N.sid && /^[a-z0-9]{8,20}$/.test(q.s) && !(await used(q.s))) { N.sid = q.s; U.sess.set('sid', q.s); }
  await enter(code, prof, false); return code;
};
/* 入らずに 中の様子だけ 見る(「さっきの パーティーに もどる」用)。もう ないときは null */
N.peek = async code => { await N.login(); const rf = N.db.ref(BASE + code), v = (await to(rf.child('m').once('value'))).val(); if (!v) return null; let g = null; try { g = JSON.parse((await to(rf.child('g').once('value'))).val()); } catch (e) { /* */ } return { m: [0, 1, 2, 3].map(k => v[k] && v[k].uid && v[k].sid !== (N.past() || {}).s ? v[k] : null), g }; };
let busy = false, again = 0, againT = 0;
async function rejoin() {
  if (!N.online || busy) return; busy = true; alone = null; const rf = N.rf;
  try { const k = await claim(rf, N.slot); if (!N.online || N.rf !== rf) { /* つなぎ直しているあいだに ぬけた: 席を かえす */ if (k >= 0) { rf.child('m/' + k).onDisconnect().cancel().catch(noop); rf.child('m/' + k).remove().catch(noop); } return; } if (k < 0) { lost('full'); return; } if (k !== N.slot) { N.slot = k; keep(); } const h = await to(N.rf.child('h').once('value')); if (!h.exists()) { await N.rf.child('h').set(String(k)); if (N.g) await N.rf.child('g').set(JSON.stringify(N.g)); } syncPeers(); }
  catch (e) { /* 次の再接続でやり直す */ } finally { busy = false; }
}
function lost(why) { N.leave(true); N.forget(); call('lost', why); }

/* ---------- 部屋の変化を受け取る ---------- */
let offs = [], first = true;
function on(path, f) { const r = N.rf.child(path), g = s => { try { f(s); } catch (e) { console.error(e); } }; r.on('value', g, () => {}); offs.push(() => r.off('value', g)); }
function listen() {
  on('m', s => {
    const v = s.val() || {}, o = N.mem, m = [0, 1, 2, 3].map(k => v[k] && v[k].uid ? v[k] : null); const mine = m[N.slot]; N.raw = m;
    /* 自分の席が 消えていた(まえの接続の 後かたづけが おくれて来たときなど): 外れたことにせず、同じ席に すわり直す */
    if (!mine || mine.sid !== N.sid) { if (N.conn && !busy && !first) { if (pn() - againT > 60000) again = 0; againT = pn(); if (again++ < 3) { N.mem = m; rejoin(); } else lost('kick'); return; } if (busy || !N.conn) return; }
    first = false; N.mem = m; m.forEach((x, k) => { const p = o[k]; if (x && (!p || p.sid !== x.sid)) { N.last[k] = pn(); N.lt[k] = 0; N.their[k] = 0; N.lastP[k] = 0; N.okl[k] = -1; if (k !== N.slot && o.some(Boolean)) call('come', k, x); } if (p && (!x || x.sid !== p.sid) && k !== N.slot) call('gone', k, p); if (x && p && x.sid === p.sid && x.em !== p.em && x.em) call('emote', k, Math.floor(x.em / 1000)); });
    syncPeers(); solo(); call('mem');
  });
  on('h', s => { const v = s.val(); if (v === null) return; if (v !== N.h) { N.h = v; N.hostT = pn(); call('host'); } });
  on('g', s => { const v = s.val(); if (!v) return; let g; try { g = JSON.parse(v); } catch (e) { return; } N.g = g; call('g', g); });
  for (let k = 0; k < 4; k++) on('p/' + k, s => { const v = s.val(); if (v && k !== N.slot) recvP(k, v, false); });
  on('w', s => { const v = s.val(); if (v && !N.isHost()) recvW(v); });
}
/* ひとりだけのときは、切断したら部屋ごと消えるようにしておく(ゴミを残さない) */
let alone = null;
function solo() {
  const a = N.mem.filter(Boolean).length === 1; if (a === alone) return; alone = a;
  if (a) N.rf.onDisconnect().remove().catch(noop);
  else N.rf.onDisconnect().cancel().then(() => { N.rf.child('m/' + N.slot).onDisconnect().remove().catch(noop); N.rf.child('p/' + N.slot).onDisconnect().remove().catch(noop); }).catch(noop);
}
N.leave = quiet => {
  if (!N.online) { N.slot = 0; return; } const only = N.mem.filter(Boolean).length === 1, rf = N.rf, sl = N.slot; offs.forEach(f => f()); offs = []; N.peers.forEach(p => p && p.close()); N.peers = [null, null, null, null]; N.online = false; alone = null;
  if (!quiet) { N.forget(); rf.onDisconnect().cancel().catch(noop); if (only) rf.remove().catch(noop); else { rf.child('m/' + sl).onDisconnect().cancel().catch(noop); rf.child('p/' + sl).onDisconnect().cancel().catch(noop); rf.child('p/' + sl).remove().catch(noop); rf.child('m/' + sl).remove().catch(noop); } }
  N.slot = 0; N.h = '0'; N.mem = [null, null, null, null]; N.g = null; N.code = '';
};
N.isHost = () => !N.online || +N.h === N.slot;
N.hostSlot = () => N.online ? +N.h : 0;
N.human = (s, early) => { const m = N.mem[s]; if (!m) return false; if (s === N.slot) return true; if (m.a) return false; return early || pn() - N.last[s] < 3600; };
N.setG = g => { N.g = g; if (N.online) N.rf.child('g').set(JSON.stringify(g)).catch(e => call('err', e)); };
N.setMine = o => { if (N.online && N.conn) N.rf.child('m/' + N.slot).update(o).catch(noop); };
N.kick = k => { if (N.online && N.isHost() && k !== N.slot) N.rf.child('m/' + k).remove().catch(noop); };
/* ---------- チャット ----------
 * p/{席} の文字列に のせて送る(ルールは そのまま)。直接通信と サーバーの 両方で送り、送った時刻を 番号にして 重なりを消す。
 * 中継で 自分の p が すぐ 上書きされるので、2.5秒のあいだは ふつうの通信にも のせておく */
let chO = null, chT = -1e9; N.chL = [0, 0, 0, 0];
N.chat = t => { t = String(t || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 40); if (!N.online || !t) return; chO = [Math.round(N.now()), t]; chT = pn(); const s = JSON.stringify({ n: -2, t: chO[0], h: mask(chT), ch: chO }); send('P' + s); if (N.conn && !busy) N.rf.child('p/' + N.slot).set(s).catch(noop); call('chat', N.slot, t); };
const gotCh = (k, c) => { if (!Array.isArray(c) || typeof c[0] !== 'number' || typeof c[1] !== 'string' || c[0] <= N.chL[k] || Math.abs(N.now() - c[0]) > 20000) return; N.chL[k] = c[0]; call('chat', k, c[1].slice(0, 40)); };
let emN = 0; N.emote = i => { emN = (emN + 1) % 999 + 1; N.setMine({ em: i * 1000 + emN }); };
let hidT = 0; document.addEventListener('visibilitychange', () => { if (!N.online) return; N.setMine({ a: document.hidden }); if (document.hidden) { hidT = Date.now(); keep(); } else { const t = pn(); N.hostT = t; N.last = N.last.map(() => t); const g = TW.Match.cur; /* 閉じている間は CPUが 動かしていたので、その続きから */ if (g && g.onl && hidT && Date.now() - hidT > 900) g._lateOn(); } });
window.addEventListener('pagehide', () => N.setMine({ a: true })); window.addEventListener('pageshow', () => { if (N.online && !document.hidden) N.setMine({ a: false }); });

/* 自分の席が 名簿から 消えたままになっていないか、ときどき確かめる */
let selfT = 0;
function selfCheck(t) { const m = (N.raw || N.mem)[N.slot]; if (busy || !N.conn || (m && m.sid === N.sid)) { selfT = 0; return; } if (!selfT) { selfT = t; return; } if (t - selfT < 1600) return; selfT = 0; if (t - againT > 60000) again = 0; againT = t; if (again++ < 4) rejoin(); else lost('kick'); }
/* ホストが抜けた/反応しないときは、いちばん古くからいる人が引き継ぐ */
let goneT = 0;
function hostCheck(t, playing) {
  const h = +N.h, m = N.mem[h]; if (h === N.slot || !N.conn || busy) { goneT = 0; return; }
  const stale = playing && t - Math.max(N.last[h], N.hostT) > 4800; const dead = !m || m.a || stale; if (!dead) { goneT = 0; return; } if (!goneT) { goneT = t; return; } if (t - goneT < 700) return;
  let c = -1; N.mem.forEach((x, k) => { if (!x || k === h || x.a) return; if (k !== N.slot && playing && t - N.last[k] > 4800) return; if (c < 0 || x.j < N.mem[c].j || (x.j === N.mem[c].j && k < c)) c = k; });
  if (c === N.slot) { goneT = 0; N.rf.child('h').set(String(N.slot)).catch(noop); N.h = String(N.slot); call('host'); }
}

/* ---------- 位置と状態のやりとり ---------- */
let tP = 0, tPr = 0, tW = 0, tWr = 0, tC = 0, lw = '', lwT = 0, wd = false, wasR = false;
const mask = t => { let h = 0; for (let k = 0; k < 4; k++) if (t - N.lastP[k] < 1300 && N.lastP[k]) h |= 1 << k; return h; };
const needRelay = t => { for (let k = 0; k < 4; k++) { const m = N.mem[k]; if (!m || k === N.slot || m.a) continue; if (!(N.their[k] && t - N.last[k] < 2500)) return true; } return false; };
function send(s) { for (const p of N.peers) if (p && p.open && p.dc.bufferedAmount < 24000) { try { p.dc.send(s); } catch (e) { /* 中継側で届く */ } } }
N.tick = g => {
  if (!N.online) return; const t = pn(); if (t - tC > 300) { tC = t; if (t - kpT > 60000) keep(); hostCheck(t, !!g); selfCheck(t); if (!N.online) return; } const rl = needRelay(t); if (rl && !wasR) wd = true; wasR = rl;
  if (!g) { if (t - tP > 450) { tP = t; const p = { n: -1, t: Math.round(N.now()), h: mask(t), r: 0 }; if (t - chT < 2500) p.ch = chO; send('P' + JSON.stringify(p)); } return; }
  if (t - tP >= 40) { tP = t; const p = g.packP(); p.n = g.cfg.n; p.t = Math.round(N.now()); p.h = mask(t); p.r = N.rd ? 1 : 0; p.l = g._late ? 0 : 1; if (t - chT < 2500) p.ch = chO; const s = JSON.stringify(p); send('P' + s); if (rl && N.conn && !busy && t - tPr >= 95) { tPr = t; N.rf.child('p/' + N.slot).set(s).catch(noop); } }
  if (N.isHost() && t - tW >= 50) { const s = JSON.stringify(g.W); if (s !== lw || t - lwT > 500) { if (s !== lw) wd = true; lw = s; tW = lwT = t; send('W' + JSON.stringify({ n: g.cfg.n, t: Math.round(N.now()), w: 0 }).replace('"w":0', () => '"w":' + s)); } if (rl && wd && N.conn && !busy && t - tWr >= 115) { wd = false; tWr = t; N.rf.child('w').set(JSON.stringify({ n: g.cfg.n, t: Math.round(N.now()), w: 0 }).replace('"w":0', () => '"w":' + s)).catch(noop); } }
};
function recvP(k, str, direct) {
  let p; try { p = JSON.parse(str); } catch (e) { return; } if (p.ch) gotCh(k, p.ch); if (p.n === -2) return; const t = pn(), age = N.now() - p.t; if (!direct && age > 6000) return; N.last[k] = t; if (direct) N.lastP[k] = t; N.their[k] = p.h >> N.slot & 1; N.rdy[k] = p.r; if (p.n !== undefined && !(p.t <= N.lt[k] && p.t > N.lt[k] - 4000)) N.okl[k] = p.l === 0 ? -1 : p.n;
  if (p.t <= N.lt[k] && p.t > N.lt[k] - 4000) return; N.lt[k] = p.t; const d = U.clamp(age, 0, 500); N.jit = Math.max(d, U.lerp(N.jit, d, .02)); const g = TW.Match.cur; if (g && g.cfg.n === p.n) g.recvP(k, p);
}
let lwt = 0;
function recvW(str) { let p; try { p = JSON.parse(str); } catch (e) { return; } const g = TW.Match.cur; if (!g || g.cfg.n !== p.n || N.isHost()) return; if (p.t < lwt && p.t > lwt - 4000) return; lwt = p.t; N.hostT = pn(); g.recvW(p.w); }
N.delay = () => U.clamp(N.jit + (wasR ? 125 : 60), 110, 480);
N.ping = () => Math.round(N.jit);
N.link = () => { let a = 0, d = 0; N.mem.forEach((m, k) => { if (m && k !== N.slot) { a++; if (N.peers[k] && N.peers[k].open) d++; } }); return { a, d }; };

/* ---------- 端末どうしの直接通信(WebRTC) ---------- */
class Peer {
  constructor(k, sid) { this.k = k; this.sid = sid; this.my = N.slot; this.lead = N.slot < k; this.gen = 0; this.seen = 0; this.open = false; this.dead = false; this.tries = 0; const a = Math.min(k, N.slot), b = Math.max(k, N.slot); this.rf = N.rf.child('s/' + a + '_' + b); this.h = s => { const v = s.val(); if (!v || this.dead) return; let d; try { d = JSON.parse(v); } catch (e) { return; } if (d.t !== N.sid || d.f !== this.sid) return; (this.lead ? this.gotAns(d) : this.gotOff(d)).catch(noop); }; this.node = this.rf.child(this.lead ? 'n' : 'o'); this.node.on('value', this.h, () => {}); if (this.lead) this.offer().catch(noop); }
  mk() { if (this.pc) { try { this.pc.close(); } catch (e) { /* */ } } this.open = false; const pc = this.pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] }); const dc = this.dc = pc.createDataChannel('g', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 }); dc.onopen = () => { if (this.dc === dc) { this.open = true; this.tries = 0; } }; dc.onclose = () => { if (this.dc === dc) { this.open = false; this.again(); } }; dc.onmessage = e => { const s = e.data; if (typeof s !== 'string') return; if (s[0] === 'P') recvP(this.k, s.slice(1), true); else if (s[0] === 'W' && this.k === +N.h) recvW(s.slice(1)); }; pc.oniceconnectionstatechange = () => { if (this.pc === pc && pc.iceConnectionState === 'failed') this.again(); }; }
  gather() { const pc = this.pc; return new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 1600); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); }); }
  async offer() { this.gen++; const g = this.gen; this.mk(); await this.pc.setLocalDescription(await this.pc.createOffer()); await this.gather(); if (this.dead || g !== this.gen) return; await this.rf.child('o').set(JSON.stringify({ g, f: N.sid, t: this.sid, d: this.pc.localDescription.sdp })); clearTimeout(this.tm); this.tm = setTimeout(() => { if (!this.open) this.again(); }, 9000); }
  async gotOff(d) { if (d.g === this.seen) return; this.seen = d.g; this.mk(); await this.pc.setRemoteDescription({ type: 'offer', sdp: d.d }); await this.pc.setLocalDescription(await this.pc.createAnswer()); await this.gather(); if (this.dead || this.seen !== d.g) return; await this.rf.child('n').set(JSON.stringify({ g: d.g, f: N.sid, t: this.sid, d: this.pc.localDescription.sdp })); }
  async gotAns(d) { if (d.g !== this.gen || this.seen === d.g) return; this.seen = d.g; await this.pc.setRemoteDescription({ type: 'answer', sdp: d.d }); }
  again() { if (this.dead || !this.lead || this.wait || this.tries >= 4) return; this.tries++; this.wait = setTimeout(() => { this.wait = null; if (!this.dead && !this.open) this.offer().catch(noop); }, [1500, 5000, 12000, 30000][this.tries - 1]); }
  close() { this.dead = true; clearTimeout(this.tm); clearTimeout(this.wait); this.node.off('value', this.h); if (this.pc) { try { this.pc.close(); } catch (e) { /* */ } } this.open = false; }
}
function syncPeers() { if (!window.USE_P2P || !window.RTCPeerConnection) return; for (let k = 0; k < 4; k++) { if (k === N.slot) { if (N.peers[k]) { N.peers[k].close(); N.peers[k] = null; } continue; } const m = N.mem[k], p = N.peers[k]; if (p && (!m || p.sid !== m.sid || p.my !== N.slot)) { p.close(); N.peers[k] = null; } if (m && !N.peers[k]) { try { N.peers[k] = new Peer(k, m.sid); } catch (e) { N.peers[k] = null; } } } }
})();
