/* main.js — 画面の切りかえ、ロビー、結果、設定 */
(function () {
'use strict';
const TW = window.TW, U = TW.U, R = TW.R, L = TW.Layout, N = TW.Net, H = TW.HUD, A = TW.Audio, M = TW.Match, Mo = TW.Mo, FX = TW.FX, I = TW.Input;
const $ = id => document.getElementById(id), clone = o => JSON.parse(JSON.stringify(o));
const App = TW.App = { scr: '', g: null, hop: 0, bubs: [null, null, null, null], hops: [0, 0, 0, 0], manual: false, paused: 0 };
App.prof = { nm: U.store.get('nm', ''), sp: U.store.get('sp', Math.floor(Math.random() * 10)) };
App.sel = Object.assign({ mode: 'ffa', lv: 1 }, U.store.get('sel', {}));
App.mps = U.store.get('mps', {}); const lastMp = {}; /* 種目ごとにえらんだマップ(-1 か無し = おまかせ) */
const MODES = { ffa: '個人戦', team: '2対2' }, LV = ['よわい', 'ふつう', 'つよい'];
/* ロビーのしぼりこみ */
const NEW9 = ['race', 'paint', 'pillow', 'spin', 'river', 'cook', 'ghost', 'quiz', 'taiko'], CATS = [['ぜんぶ', []], ['NEW', NEW9], ['すすむ', ['race', 'river', 'spin', 'golf']], ['たたかう', ['ice', 'bomb', 'robo', 'ball', 'pillow', 'daru']], ['あつめる', ['egg', 'paint', 'cook', 'grav']], ['あたま・音', ['nise', 'ghost', 'choux', 'flag', 'quiz', 'taiko']]];
const STAMPS = ['やりたい！', 'いいね', 'まって', 'もう一回！', 'わらった', 'くやしい'];
TW.colOf = (g, s) => { if (g.mode !== 'team') return TW.FFA[s]; let i = 0; for (let k = 0; k < s; k++) if (g.pl[k] && g.tm[k] === g.tm[s]) i++; return TW.TEAMC[g.tm[s]][i]; };
let tt = 0;
App.toast = (t, ms = 2600) => { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), ms); };
App.newG = () => ({ st: 'lobby', n: 0, ver: TW.VERSION, mode: 'ffa', lv: 1, tm: [0, 0, 1, 1], tot: [0, 0, 0, 0], ts: ['', '', '', ''], pl: [null, null, null, null], cup: null });
App.setG = g => { if (N.online) N.setG(g); else App.onG(g); };
const prof = () => ({ nm: (App.prof.nm || '').trim() || Mo.SP[App.prof.sp].n, sp: App.prof.sp });
const awn = (d, c = '') => '<span class="awn ' + c + '" style="--c1:' + d.cols[0] + ';--c2:' + d.cols[1] + '"></span>';
const isHost = () => N.isHost();

/* ---------- 画面 ---------- */
App.show = s => {
  if (App.scr === s) { if (s === 'lobby') App.lobby(); return; } App.scr = s; FX.clear(); $('labels').innerHTML = ''; H.reset(); $('gl').style.visibility = '';
  for (const k of ['title', 'lobby', 'result']) $(k).hidden = k !== s; if (s !== 'game') { $('card').hidden = true; if (s !== 'edit') L.setWant('any'); }
  if (s === 'title') { A.music('matsuri'); syncTitle(); } if (s === 'lobby') { A.music('matsuri'); App.lobby(); } if (s === 'result') { A.music('result'); }
};
function syncTitle() { $('spN').textContent = Mo.SP[App.prof.sp].n; $('nm').value = App.prof.nm; }
const pick = d => { App.prof.sp = (App.prof.sp + d + Mo.SP.length) % Mo.SP.length; App.hop = 1; U.store.set('sp', App.prof.sp); A.unlock(); A.play('pop'); syncTitle(); };

/* ---------- ロビー ---------- */
App.slots = () => [0, 1, 2, 3].map(k => {
  const m = N.online ? N.mem[k] : (k === 0 ? prof() : null); if (!m) return null;
  return { nm: m.nm, sp: m.sp, me: k === N.slot, host: N.online && k === N.hostSlot(), away: !!m.a, v: m.v === undefined ? -1 : m.v, hop: App.hops[k], bub: App.bubs[k] };
});
App.lobby = () => {
  if (App.scr !== 'lobby') return; const h = isHost(), sl = App.slots(), alone = sl.filter(Boolean).length < 2;
  $('codeBox').innerHTML = N.online ? '<div class="cd"><small>パーティーコード</small><b>' + N.code + '</b></div><button class="btn sm yel" id="bInv">さそう</button>' : ''; if (N.online) $('bInv').onclick = invite;
  $('lobbyMsg').textContent = !N.online ? 'あそぶ屋台をえらぼう' : h ? (alone ? 'コードを伝えて友だちをさそおう' : 'あそぶ屋台をえらぼう') : 'やりたい屋台をタップ！ 決めるのはリーダー';
  $('bLeave').textContent = N.online ? 'ぬける' : 'タイトルへ';
  $('stamps').innerHTML = N.online ? STAMPS.map((s, i) => '<button data-s="' + i + '">' + s + '</button>').join('') : ''; $('stamps').querySelectorAll('button').forEach(b => b.onclick = () => { A.play('ui'); N.emote(+b.dataset.s + 1); });
  const box = $('stalls');
  if (!box.children.length) {
    box.innerHTML = '<div class="cats">' + CATS.map((c, k) => '<button data-c="' + k + '">' + c[0] + '</button>').join('') + '</div>' + TW.GAMES.map((d, i) => '<button class="stall" data-i="' + i + '" style="--c1:' + d.cols[0] + ';--c2:' + d.cols[1] + '"><span class="awn"></span><img class="pic" alt="" loading="lazy" src="img/' + d.id + '.jpg">' + (NEW9.includes(d.id) ? '<em class="nw">NEW</em>' : '') + '<span class="nmx">' + d.n + '<small>' + d.sub + '</small></span><span class="vt"></span></button>').join('')
      + '<button class="stall wide" id="bCup"><span class="em">🏆</span><span>おまかせ大会<small>くじ引きで決まった屋台を続けて遊んで、総合優勝を決める</small></span></button><button class="stall wide ed" id="bEdit"><span class="em">🔨</span><span>ゴルフのコースを作る<small>マス目に置くだけ。パーティー中はみんなで同時に作れる</small></span></button>';
    box.querySelectorAll('.stall[data-i]').forEach(b => { b.onclick = () => { A.unlock(); A.play('ui'); App.stall(+b.dataset.i); }; const im = b.querySelector('img'); im.onerror = () => { im.style.visibility = 'hidden'; }; });
    const cat = k => { App.cat = k; box.querySelectorAll('.cats button').forEach((b, i) => b.classList.toggle('on', i === k)); box.querySelectorAll('.stall[data-i]').forEach(b => { b.hidden = !!k && !CATS[k][1].includes(TW.GAMES[+b.dataset.i].id); }); }; box.querySelectorAll('.cats button').forEach((b, k) => { b.onclick = () => { A.unlock(); A.play('ui'); cat(k); box.scrollTop = 0; }; }); cat(App.cat || 0);
    $('bCup').onclick = () => { A.play('ui'); isHost() ? App.cupModal() : App.toast('大会を始められるのはリーダーだけです'); }; $('bEdit').onclick = () => { A.play('ui'); App.openEdit(); };
  }
  box.querySelectorAll('.stall[data-i] .vt').forEach((v, i) => { const s = sl.map((m, k) => m && m.v === i ? '<i style="--vc:' + TW.FFA[k] + '">' + Mo.SP[m.sp].e + '</i>' : '').join(''); if (v.innerHTML !== s) v.innerHTML = s; });
};
App.crown = () => { const g = App.g; if (!g) return -1; const mx = Math.max(...g.tot); if (mx <= 0) return -1; const w = g.tot.filter(v => v === mx).length; return w > 1 ? -1 : g.tot.indexOf(mx); };
function invite() {
  const url = /^http/.test(location.protocol) ? location.origin + location.pathname + '?r=' + N.code : '', text = 'てんやわんやパーティーで遊ぼう！ コードは ' + N.code; A.play('ui');
  if (navigator.share && url) { navigator.share({ title: 'てんやわんやパーティー', text, url }).catch(() => {}); return; }
  const s = text + (url ? '\n' + url : ''); (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(() => App.toast('さそう文をコピーしました。はりつけて送ってね')).catch(() => App.toast('コード ' + N.code + ' を友だちに伝えてね', 4000));
}

/* ---------- ふきだし窓 ---------- */
App.modal = (html, cls = '') => { const m = $('modal'); m.innerHTML = '<div class="sheet ' + cls + '">' + html + '</div>'; m.hidden = false; m.onclick = e => { if (e.target === m && !App.sticky) App.closeModal(); }; const x = m.querySelector('.x'); if (x) x.onclick = () => { A.play('back'); App.closeModal(); };
  /* 下に続きがあるときだけ「つづき」の印を出す */ const sh = m.firstChild, y = m.querySelector('.in'); if (y) { const f = () => sh.classList.toggle('more', y.scrollHeight - y.clientHeight - y.scrollTop > 6); y.addEventListener('scroll', f, { passive: true }); requestAnimationFrame(f); setTimeout(f, 300); } return sh; };
App.closeModal = () => { $('modal').hidden = true; $('modal').innerHTML = ''; App.sticky = false; App.open = null; if (App.paused) { const d = N.now() - App.paused; App.paused = 0; if (M.cur && !N.online) { M.cur.cfg.t0 += d; } I.block = false; } };
const X = '<button class="x" aria-label="閉じる">✕</button>';

App.mpOf = d => { const v = App.mps[d.id]; return d.maps && v >= 0 && v < d.maps.length ? v : -1; };
/* 屋台をのぞく(種目の設定) */
App.stall = i => {
  const d = TW.GAMES[i], h = isHost(); App.open = i; App.opt = App.opt || {}; const S = App.sel, team = S.mode === 'team', sl = App.slots(), g = App.g || App.newG();
  const need = team ? 4 : 2, humans = sl.filter(Boolean).length, lv = team && S.lv < 0 ? 1 : S.lv, tm = g.tm;
  const face = k => { const m = sl[k]; return '<span class="pl"><i>' + (m ? Mo.SP[m.sp].e : '🤖') + '</i><u>' + (m ? U.esc(m.nm) : 'CPU') + '</u></span>'; };
  const html = awn(d) + X + '<div class="in' + (h ? ' two' : '') + '" style="--c1:' + d.cols[0] + '"><div class="det"><div><img class="pic" alt="" src="img/' + d.id + '.jpg" onerror="this.style.visibility=\'hidden\'"></div><div><h3>' + d.n + '</h3><ul class="rules">' + d.rule(team).map(t => '<li>' + t + '</li>').join('') + '</ul></div></div>'
    + (h ? '<div class="opt"><span>あそび方</span><div class="seg" data-k="mode">' + ['ffa', 'team'].map(k => '<button data-v="' + k + '" class="' + (S.mode === k ? 'on' : '') + '">' + MODES[k] + '</button>').join('') + '</div><span>CPU</span><div class="seg" data-k="lv">' + (team ? '' : '<button data-v="-1" class="' + (lv === -1 ? 'on' : '') + '">なし</button>') + LV.map((t, k) => '<button data-v="' + k + '" class="' + (lv === k ? 'on' : '') + '">' + t + '</button>').join('') + '</div>' + (d.maps ? '<span>' + (d.mapL || 'マップ') + '</span><div class="seg wrap" data-k="mp">' + ['おまかせ'].concat(d.maps).map((n, k) => '<button data-v="' + (k - 1) + '" class="' + (App.mpOf(d) === k - 1 ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' : '') + (d.opts ? d.opts(App.opt) : '') + '</div>' : '') + '</div>'
    + '<div class="foot">' + (h && team ? '<div class="vs vsm"><span class="tm" style="--tc:' + TW.TEAMC[0][0] + '">' + [0, 1, 2, 3].filter(k => tm[k] === 0).map(face).join('') + '</span><b class="x2">対</b><span class="tm" style="--tc:' + TW.TEAMC[1][0] + '">' + [0, 1, 2, 3].filter(k => tm[k] === 1).map(face).join('') + '</span></div><button class="btn sm" id="bTm">チーム替え</button>' : '<p>' + (d.orient === 'land' ? 'スマホは横向きで遊びます' : '縦でも横でも遊べます') + '</p>') + (h ? '<button class="btn red" id="bGo">この屋台であそぶ</button>' : '<button class="btn red" id="bVote">やりたい！</button>') + '</div>';
  const m = App.modal(html, h ? 'wide' : ''); const y = m.querySelector('.in');
  if (App.scrl) { y.scrollTop = App.scrl; App.scrl = 0; } const re = () => { App.scrl = y.scrollTop; U.store.set('sel', S); A.play('ui'); App.stall(i); };
  m.querySelectorAll('.seg[data-k="mode"] button').forEach(b => b.onclick = () => { S.mode = b.dataset.v; re(); }); m.querySelectorAll('.seg[data-k="lv"] button').forEach(b => b.onclick = () => { S.lv = +b.dataset.v; re(); });
  m.querySelectorAll('.seg[data-o] button').forEach(b => b.onclick = () => { App.opt[b.parentNode.dataset.o] = b.dataset.v; re(); }); m.querySelectorAll('.seg[data-k="mp"] button').forEach(b => b.onclick = () => { App.mps[d.id] = +b.dataset.v; U.store.set('mps', App.mps); re(); });
  if ($('bTm')) $('bTm').onclick = () => { const c = [[0, 0, 1, 1], [0, 1, 0, 1], [0, 1, 1, 0]], q = c.findIndex(a => a.join() === tm.join()), ng = clone(g); ng.tm = c[(q + 1) % 3]; App.g = ng; if (N.online) N.setG(ng); re(); };
  if ($('bGo')) $('bGo').onclick = () => { if (S.mode === 'ffa' && S.lv < 0 && humans < need) { A.play('ng'); App.toast('CPUなしは2人からです。CPUを入れるか、友だちをさそってね'); return; } A.play('ok'); App.closeModal(); App.start(d.id, S.mode, lv, App.opt); };
  if ($('bVote')) $('bVote').onclick = () => { A.play('ok'); N.setMine({ v: i }); N.emote(1); App.closeModal(); App.toast('「' + d.n + '」をやりたい、と伝えました'); };
};
App.cupModal = () => {
  const S = App.sel; App.cupN = App.cupN || 3; const team = S.mode === 'team', lv = Math.max(0, S.lv), d = { cols: ['#ffc21a', '#e5352d'] };
  const m = App.modal(awn(d) + X + '<div class="in" style="--c1:#ffc21a"><h3>おまかせ大会</h3><ul class="rules"><li>くじ引きで屋台が決まり、続けて遊びます</li><li>1位4点・2位2点・3位1点。2対2は勝ち3点・負け1点</li><li>合計がいちばん多い人が総合優勝</li></ul><div class="opt"><span>あそび方</span><div class="seg" data-k="mode">' + ['ffa', 'team'].map(k => '<button data-v="' + k + '" class="' + (S.mode === k ? 'on' : '') + '">' + MODES[k] + '</button>').join('') + '</div><span>種目の数</span><div class="seg" data-k="n">' + [3, 5, 10].map(k => '<button data-v="' + k + '" class="' + (App.cupN === k ? 'on' : '') + '">' + k + '</button>').join('') + '</div><span>CPU</span><div class="seg" data-k="lv">' + LV.map((t, k) => '<button data-v="' + k + '" class="' + (lv === k ? 'on' : '') + '">' + t + '</button>').join('') + '</div></div></div><div class="foot"><p>ゴルフは長いので大会には出ません</p><button class="btn red" id="bGo">大会をはじめる</button></div>');
  m.querySelectorAll('.seg button').forEach(b => b.onclick = () => { const k = b.parentNode.dataset.k; if (k === 'n') App.cupN = +b.dataset.v; else if (k === 'mode') S.mode = b.dataset.v; else S.lv = +b.dataset.v; A.play('ui'); U.store.set('sel', S); App.cupModal(); });
  $('bGo').onclick = () => { A.play('ok'); App.closeModal(); const ids = U.rng(Math.random() * 1e9).shuffle(TW.GAMES.filter(x => !x.long).map(x => x.id)).slice(0, App.cupN); App.start(ids[0], S.mode, lv, {}, { l: ids, i: 0, sc: [0, 0, 0, 0] }); };
};

/* ---------- 種目をはじめる(リーダーの端末だけが呼ぶ) ---------- */
App.start = (id, mode, lv, opt, cup) => {
  const g = clone(App.g || App.newG()), d = TW.GAMES[id], sl = App.slots(), cn = U.rng(Math.random() * 1e9).shuffle(TW.CPUN.slice()), used = sl.filter(Boolean).map(m => m.sp), sps = U.rng(Math.random() * 1e9).shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(k => !used.includes(k)));
  g.n = (g.n || 0) + 1; g.st = 'play'; g.id = id; g.mode = mode; g.lv = Math.max(0, lv); g.seed = Math.floor(Math.random() * 1e9); g.opt = d.pack ? d.pack(opt || {}) : {}; g.cup = cup || null;
  if (d.maps) { let v = opt && opt.mp !== undefined ? +opt.mp : cup ? -1 : App.mpOf(d); if (!(v >= 0 && v < d.maps.length)) { const n = d.maps.length, o = lastMp[id]; v = Math.floor(Math.random() * n); if (n > 1 && v === o) v = (v + 1 + Math.floor(Math.random() * (n - 1))) % n; } lastMp[id] = v; g.opt.mp = v; }
  g.res = null;
  g.pl = sl.map((m, k) => m ? { nm: m.nm, sp: m.sp, b: 0 } : (lv >= 0 || mode === 'team') ? { nm: cn[k], sp: sps.pop(), b: 1 } : null); g.t0 = Math.round(N.now() + 11500); App.setG(g);
};
App.again = () => { const g = App.g; App.start(g.id, g.mode, g.pl.some(p => p && p.b) || g.pl.every(Boolean) ? g.lv : -1, g.optRaw || App.opt, null); };
App.onG = g => {
  const o = App.g; App.g = g; if (g.ver && g.ver !== TW.VERSION && !App.warned) { App.warned = 1; App.toast('アプリの版が友だちとちがいます。ページを読みこみ直してください', 6000); }
  if (g.st === 'lobby') { M.stop(); if (TW.Edit && TW.Edit.on) TW.Edit.close(); App.show('lobby'); if (App.open !== null && App.open !== undefined && !$('modal').hidden && isHost() && o && o.tm.join() !== g.tm.join()) { /* 自分で変えた */ } }
  else if (g.st === 'play') { if (!M.cur || M.cur.cfg.n !== g.n) { if (TW.Edit && TW.Edit.on) TW.Edit.close(); App.closeModal(); begin(g); } else M.cur.cfg.t0 = g.t0; }
  else if (g.st === 'result') { M.stop(); App.show('result'); result(g); }
  else if (g.st === 'edit') { M.stop(); if (TW.Edit && !TW.Edit.on) { App.closeModal(); App.show('edit'); TW.Edit.open(); } }
};
let wl = null; const wake = async () => { try { if (navigator.wakeLock && !document.hidden) wl = await navigator.wakeLock.request('screen'); } catch (e) { /* 使えなくても遊べる */ } };
function begin(g) {
  App.show('game'); N.rd = false; N.rdy = [0, 0, 0, 0]; FX.clear(); try { M.start(clone(g)); } catch (e) { console.error(e); App.toast('種目を始められませんでした'); if (isHost()) App.toLobby(); return; } wake();
  if (g.t0 - N.now() > 3900) card(g); else M.pads(M.cur);
}
function card(g) {
  const d = TW.GAMES[g.id], team = g.mode === 'team', c = $('card'), P = k => '<span class="pl"><i>' + Mo.SP[g.pl[k].sp].e + '</i>' + U.esc(g.pl[k].nm) + '</span>', sl = [0, 1, 2, 3].filter(k => g.pl[k]);
  const vs = team ? '<div class="vs"><span class="tm" style="--tc:' + TW.TEAMC[0][0] + '">' + sl.filter(k => g.tm[k] === 0).map(P).join('') + '</span><b class="x2">対</b><span class="tm" style="--tc:' + TW.TEAMC[1][0] + '">' + sl.filter(k => g.tm[k] === 1).map(P).join('') + '</span></div>' : '<div class="vs">' + sl.map(k => '<span class="tm" style="--tc:' + TW.FFA[k] + '">' + P(k) + '</span>').join('') + '</div>';
  c.innerHTML = '<div class="sheet">' + awn(d) + '<div class="in" style="--c1:' + d.cols[0] + '"><h3>' + d.n + '<small>' + MODES[g.mode] + (g.cup ? '　大会 ' + (g.cup.i + 1) + '/' + g.cup.l.length : '') + (d.maps && g.opt ? '<em>' + (d.mapL || 'マップ') + '：' + d.maps[g.opt.mp || 0] + '</em>' : '') + '</small></h3>' + (L.rot ? '<div class="turn"><i></i>スマホを横向きに持ってね</div>' : '') + '<ul class="rules">' + d.rule(team).map(t => '<li>' + t + '</li>').join('') + '</ul><div class="ctl">' + d.ctl(team, L.touch).map(k => '<span><kbd class="' + (k[2] || '') + '">' + k[0] + '</kbd>' + k[1] + '</span>').join('') + '</div>' + vs + '</div><div class="foot"><p id="rdy"></p><button class="btn red" id="bOk">じゅんびOK</button></div></div>';
  c.hidden = false; $('bOk').onclick = () => { A.unlock(); A.play('ok'); N.rd = true; $('bOk').disabled = true; $('bOk').textContent = 'まっています'; $('btnA').blur && document.activeElement && document.activeElement.blur && document.activeElement.blur(); };
}
App.hideCard = () => { $('card').hidden = true; $('card').innerHTML = ''; };
function ready() {
  const g = M.cur; if (!g || $('card').hidden) return; const lf = Math.ceil((g.cfg.t0 - N.now()) / 1000) - 3; const e = $('rdy'); if (e) { const t = 'あと' + Math.max(0, lf) + '秒ではじまります'; if (e.textContent !== t) e.textContent = t; }
  if (!g.host || g.cfg.t0 - N.now() < 3900) return; let ok = N.rd; if (N.online) N.mem.forEach((m, k) => { if (m && !m.a && k !== N.slot && g.cfg.pl[k] && !N.rdy[k]) ok = false; });
  if (ok) { const t0 = Math.round(N.now() + 3350); if (N.online) { const q = clone(App.g); q.t0 = t0; g.cfg.t0 = t0; N.setG(q); } else g.cfg.t0 = t0; }
}

/* ---------- 結果 ---------- */
App.matchEnd = m => {
  const g = clone(App.g), r = TW.rank(m.cfg, m.W.ov.v, m.W.ov.T); if (g.st !== 'play' || g.n !== m.cfg.n) return;
  for (let s = 0; s < 4; s++) { if (!m.cfg.pl[s]) continue; const id = N.online ? (N.mem[s] ? N.mem[s].sid : 'cpu') : s ? 'cpu' : 'me'; if (g.ts[s] !== id) { g.ts[s] = id; g.tot[s] = 0; } g.tot[s] += r.pts[s]; if (g.cup) g.cup.sc[s] += r.pts[s]; const w = m.who(s); g.pl[s].nm = w.nm; g.pl[s].sp = w.sp; }
  g.st = 'result'; g.res = { rank: r.rank, pts: r.pts, v: m.W.ov.v, tie: r.tie, team: r.team, nt: m.W.ov.nt, ex: m.extra ? m.extra() : null }; App.setG(g);
};
App.toLobby = () => { const g = clone(App.g); g.st = 'lobby'; g.cup = null; g.res = null; App.setG(g); if (N.online) N.setMine({ v: -1 }); };
function result(g) {
  const r = g.res, d = TW.GAMES[g.id], sl = [0, 1, 2, 3].filter(k => g.pl[k]).sort((a, b) => r.rank[a] - r.rank[b]), w = sl.filter(k => r.rank[k] === 0), h = isHost(), cup = g.cup, lastCup = cup && cup.i >= cup.l.length - 1;
  const ttl = r.fin ? (r.tie ? '総合優勝は引き分け！' : g.mode === 'team' ? TW.TEAMN[g.tm[w[0]]] + 'が総合優勝！' : g.pl[w[0]].nm + ' が総合優勝！') : r.tie ? '引き分け！' : g.mode === 'team' ? TW.TEAMN[g.tm[w[0]]] + 'の勝ち！' : g.pl[w[0]].nm + ' の勝ち！';
  const unit = v => r.fin ? v + 'pt' : d.score ? d.score(v, g.mode === 'team') : v + '点';
  $('result').innerHTML = '<div class="rs">' + awn(r.fin ? { cols: ['#ffc21a', '#e5352d'] } : d) + '<div class="in"><h3>' + U.esc(ttl) + '</h3>' + (r.team && !r.fin && d.team !== 0 ? '<p class="tsc"><b style="--c:' + TW.TEAMC[0][0] + '">' + (d.tscore ? d.tscore(r.team[0]) : r.team[0]) + '</b>対<b style="--c:' + TW.TEAMC[1][0] + '">' + (d.tscore ? d.tscore(r.team[1]) : r.team[1]) + '</b></p>' : '') + (r.nt ? '<p style="margin-bottom:.6rem;font-size:1.3rem">' + U.esc(r.nt) + '</p>' : '')
    + sl.map(k => '<div class="row' + (k === N.slot ? ' me' : '') + '" style="--c:' + TW.colOf(g, k) + '"><span class="rk">' + (r.rank[k] + 1) + '</span><span class="ic">' + Mo.SP[g.pl[k].sp].e + '</span><span class="nn">' + U.esc(g.pl[k].nm) + '</span><span class="sc">' + unit(r.v[k]) + '</span><span class="pt">' + (r.fin ? '' : '+' + r.pts[k] + '<small>計' + (cup ? cup.sc[k] : g.tot[k]) + 'pt</small>') + '</span></div>').join('') + (d.resHtml && r.ex && !r.fin ? d.resHtml(g) : '') + '</div><div class="foot">'
    + (h ? (cup && !r.fin ? '<button class="btn sm" id="rL">大会をやめる</button><button class="btn sm red" id="rN">' + (lastCup ? '総合結果を見る' : 'つぎの屋台へ') + '</button>' : r.fin ? '<button class="btn sm red" id="rL">ロビーへ</button>' : (d.long && g.opt && g.opt.ed ? '<button class="btn sm" id="rE">コースを直す</button>' : '') + '<button class="btn sm" id="rA">もう一回</button><button class="btn sm red" id="rL">屋台をえらぶ</button>') : '<p>リーダーがつぎを選んでいます</p><button class="btn sm" id="rS">もう一回！</button>') + '</div></div>';
  const cl = (id, f) => { const b = $(id); if (b) b.onclick = () => { A.play('ok'); f(); }; };
  cl('rL', App.toLobby); cl('rA', App.again); cl('rS', () => { N.emote(4); App.toast('「もう一回！」と伝えました'); }); cl('rE', () => { const q = clone(App.g); q.st = 'edit'; App.setG(q); });
  cl('rN', () => { if (lastCup) { const q = clone(App.g), f = TW.rank(q, q.cup.sc); q.res = { rank: f.rank, pts: [0, 0, 0, 0], v: q.cup.sc, tie: f.tie, team: f.team, nt: '', fin: 1 }; App.setG(q); } else { const c = clone(cup); c.i++; App.start(c.l[c.i], g.mode, g.lv, {}, c); } });
  if (App.resN !== g.n + (r.fin ? 'f' : '')) { App.resN = g.n + (r.fin ? 'f' : ''); A.play(r.rank[N.slot] === 0 || r.fin ? 'win' : 'lose'); setTimeout(() => A.play('cheer'), 500); FX.confetti(-1, 1.5, 0, 36, 2.5, 8); }
}

/* ---------- 設定・メニュー ---------- */
const lagT = () => A.lag === 0 ? 'ふつう' : A.lag > 0 ? '「おそい」が多いとき +' + A.lag : '「はやい」が多いとき ' + A.lag;
App.settings = () => {
  const m = App.modal(awn({ cols: ['#35bdb8', '#ffffff'] }) + X + '<div class="in"><h3>設定</h3><div class="fld"><label for="sB">音楽</label><input type="range" id="sB" min="0" max="1" step=".05" value="' + A.bgm + '"></div><div class="fld"><label for="sS">効果音</label><input type="range" id="sS" min="0" max="1" step=".05" value="' + A.se + '"></div><div class="opt"><span>よみあげ</span><div class="seg" id="sV"><button data-v="1" class="' + (A.voice ? 'on' : '') + '">あり</button><button data-v="" class="' + (A.voice ? '' : 'on') + '">なし</button></div><span>画質</span><div class="seg" id="sQ">' + [['auto', 'じどう'], ['hi', 'きれい'], ['lo', 'かるい']].map(q => '<button data-v="' + q[0] + '" class="' + (R.quality === q[0] ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div></div>' + '<div class="fld"><label for="sG">ゴルフの飛びやすさ</label><input type="range" id="sG" min=".5" max="1.6" step=".05" value="' + TW.GS + '"></div><div class="fld"><label for="sL">太鼓のタイミング <b id="sLv">' + lagT() + '</b></label><input type="range" id="sL" min="-160" max="160" step="10" value="' + A.lag + '"></div>' + (N.online ? '<p style="font-size:1.2rem;color:#7a6c86">通信: ' + (N.link().a ? '直接 ' + N.link().d + '人 / 中継 ' + (N.link().a - N.link().d) + '人' : 'ひとりです') + '</p>' : '') + '</div><div class="foot"><button class="btn sm red" id="sOk">閉じる</button></div>');
  $('sB').oninput = e => { A.bgm = +e.target.value; A.apply(); }; $('sS').onchange = e => { A.se = +e.target.value; A.apply(); A.play('coin'); }; $('sOk').onclick = App.closeModal; $('sL').oninput = e => { A.setLag(+e.target.value); $('sLv').textContent = lagT(); }; $('sG').oninput = e => { TW.GS = +e.target.value; U.store.set('gs', TW.GS); };
  m.querySelectorAll('#sV button').forEach(b => b.onclick = () => { A.voice = !!b.dataset.v; A.apply(); App.settings(); }); m.querySelectorAll('#sQ button').forEach(b => b.onclick = () => { App.quality(b.dataset.v); App.settings(); });
};
App.quality = q => { R.quality = q; U.store.set('q', q); R.scale = q === 'lo' ? .9 : Math.min(window.devicePixelRatio || 1, q === 'hi' ? 2.5 : 2); R.maxScale = Math.min(window.devicePixelRatio || 1, 2); R.setShadowSize(q === 'lo' ? 512 : q === 'hi' ? 2048 : L.touch ? 1024 : 2048); R.resize(); };
App.menu = () => {
  const g = M.cur; if (!g) return; if (!N.online) { App.paused = App.paused || N.now(); I.block = true; } const d = g.def, h = isHost();
  App.modal(awn(d) + '<div class="in" style="--c1:' + d.cols[0] + '"><h3>' + d.n + '</h3><ul class="rules">' + d.rule(g.team).map(t => '<li>' + t + '</li>').join('') + '</ul><div style="display:grid;gap:1.3rem;padding-bottom:1rem"><button class="btn red" id="mC">つづける</button><button class="btn" id="mS">設定</button>' + (h ? '<button class="btn" id="mL">この種目をやめて屋台へ</button>' : '') + (N.online ? '<button class="btn" id="mQ">パーティーをぬける</button>' : '') + '</div></div>');
  $('mC').onclick = App.closeModal; $('mS').onclick = () => { App.settings(); $('sOk').onclick = App.menu; }; if ($('mL')) $('mL').onclick = () => { App.closeModal(); App.toLobby(); }; if ($('mQ')) $('mQ').onclick = () => { App.closeModal(); quit(); };
};
function quit() { if (TW.Edit && TW.Edit.on) TW.Edit.close(); M.stop(); N.leave(); App.g = null; App.show('title'); }

/* ---------- 参加・作成 ---------- */
function hello() { App.prof.nm = $('nm').value.trim().slice(0, 8); U.store.set('nm', App.prof.nm); App.hops = [0, 0, 0, 0]; }
async function make() { hello(); A.unlock(); A.play('ok'); wait('パーティーを作っています…'); try { await N.create(prof()); App.closeModal(); App.show('lobby'); } catch (e) { N.leave(true); fail(e); } }
function wait(t) { App.modal(awn({ cols: ['#ffc21a', '#ffffff'] }) + '<div class="in"><h3>' + t + '</h3><p style="padding:.6rem 0 1.4rem">少しだけまってね</p></div>'); App.sticky = true; }
function fail(e) { console.warn('net', e); A.play('ng'); App.sticky = false; App.modal(awn({ cols: ['#e5352d', '#ffffff'] }) + X + '<div class="in"><h3>つながりませんでした</h3><p style="margin:.8rem 0">' + U.esc(N.explain(e)) + '</p></div><div class="foot"><button class="btn sm" id="fO">ひとりで遊ぶ</button><button class="btn sm red" id="fC">もどる</button></div>'); $('fC').onclick = App.closeModal; $('fO').onclick = () => { App.closeModal(); solo(); }; }
App.joinModal = (code = '') => {
  hello(); A.unlock(); const m = App.modal(awn({ cols: ['#2672ff', '#ffffff'] }) + X + '<div class="in"><h3>コードで参加</h3><p style="margin:.4rem 0 .8rem">友だちの画面に出ている5けたの数字を入れてね</p><input class="codein" id="cd" inputmode="numeric" pattern="[0-9]*" maxlength="5" autocomplete="off" aria-label="パーティーコード" value="' + U.esc(code) + '"><p class="err" id="cE"></p></div><div class="foot"><button class="btn red" id="cG">参加する</button></div>');
  const go = async () => { const c = $('cd').value.replace(/[０-９]/g, x => String.fromCharCode(x.charCodeAt(0) - 65248)).replace(/\D/g, ''); if (c.length !== 5) { $('cE').textContent = '5けたの数字を入れてください'; A.play('ng'); return; } $('cG').disabled = true; $('cE').textContent = 'つないでいます…'; $('cd').blur(); try { await N.join(c, prof()); App.closeModal(); if (App.scr !== 'game' && App.scr !== 'result' && App.scr !== 'edit') App.show('lobby'); } catch (e) { N.leave(true); console.warn('net', e); if ($('cG')) { $('cG').disabled = false; $('cE').textContent = N.explain(e); } A.play('ng'); } };
  $('cG').onclick = go; $('cd').onkeydown = e => { if (e.key === 'Enter') go(); }; if (!code) setTimeout(() => $('cd') && $('cd').focus(), 60); return m;
};
function solo() { hello(); A.unlock(); A.play('ok'); App.g = App.newG(); App.show('lobby'); }
App.openEdit = () => { if (!isHost()) { App.toast('コース作りを始められるのはリーダーだけです'); return; } const g = clone(App.g); g.st = 'edit'; App.setG(g); };

N.cb = {
  mem: () => { if (App.scr === 'lobby') App.lobby(); }, host: () => { if (App.scr === 'lobby') App.lobby(); if (App.scr === 'result' && App.g && App.g.st === 'result') result(App.g); if (N.isHost() && N.mem.filter(Boolean).length) App.toast('あなたがリーダーになりました'); }, g: g => App.onG(g),
  come: (k, m) => { App.toast(m.nm + ' が来ました'); A.play('coin'); App.hops[k] = 1.2; }, gone: (k, m) => { App.toast(m.nm + ' がぬけました'); A.play('drop'); },
  emote: (k, i) => { const t = STAMPS[i - 1]; if (!t) return; A.play('pop'); if (App.scr === 'lobby') { if (App.bubs[k]) App.bubs[k].remove(); const b = document.createElement('div'); b.className = 'bub'; b.textContent = t; $('labels').appendChild(b); App.bubs[k] = b; App.hops[k] = .9; setTimeout(() => { b.remove(); if (App.bubs[k] === b) App.bubs[k] = null; }, 2200); } else if (N.mem[k]) App.toast(N.mem[k].nm + '「' + t + '」', 1600); },
  conn: c => { App.toast(c ? 'つながりました' : '通信が切れました。つなぎ直しています…', c ? 1500 : 5000); }, lost: w => { M.stop(); if (TW.Edit && TW.Edit.on) TW.Edit.close(); App.closeModal(); App.g = null; App.show('title'); App.toast(w === 'full' ? 'パーティーが満員になっていました' : 'パーティーから外れました', 4000); }, err: e => { App.toast(N.explain(e), 5000); }
};

/* ---------- 毎フレーム ---------- */
let last = 0, errs = 0;
App.step = (dt, draw = true) => {
  if (App.hop > 0) App.hop = Math.max(0, App.hop - dt * 1.9); App.hops = App.hops.map(v => Math.max(0, v - dt));
  N.tick(M.cur); if (App.scr === 'game' && M.cur) { if (!App.paused) { M.tick(dt); ready(); } if (!M.cur) return; if (draw) { R.begin(App.paused ? 0 : dt); M.draw(App.paused ? 0 : dt); R.end(); } }
  else if (App.scr === 'edit' && TW.Edit.on) { if (draw) { R.begin(dt); TW.Edit.draw(dt); R.end(); } }
  else if (draw && App.scr) { const g = App.g; if (App.scr === 'result' && !(g && g.res)) return; R.begin(dt); TW.Scene.draw(App.scr, dt, App.scr === 'title' ? { sp: App.prof.sp, hop: App.hop } : App.scr === 'lobby' ? { slots: App.slots(), crown: App.crown(), tot: g && g.tot.some(Boolean) ? g.tot : null } : (App.resO = App.resO && App.resO.g === g ? App.resO : { g })); R.end(); }
};
function frame(ts) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (ts - last) / 1000 || .016); last = ts; if (App.manual) return;
  R.autoQuality(dt * 1000); /* 解像度を変えると画面が一度消えるので、必ず描く前に */
  try { App.step(dt); errs = Math.max(0, errs - .02); } catch (e) { console.error(e); App.lastErr = e; if (++errs > 40) { errs = 0; App.toast('うまく動かなかったので、ロビーにもどります'); if (App.scr === 'game') { M.stop(); if (isHost()) App.toLobby(); } } }
}
function boot() {
  L.on(() => { if (R.gl) R.resize(); if (M.cur && App.scr === 'game' && $('card').hidden) M.pads(M.cur); }); L.apply(); window.addEventListener('resize', L.apply); window.addEventListener('orientationchange', () => { setTimeout(L.apply, 80); setTimeout(L.apply, 400); });
  if (!R.init($('gl'))) { $('boot').innerHTML = '<p>この端末(ブラウザ)では3D表示が使えないため遊べません。<br>新しい Safari か Chrome でひらいてください。</p>'; return; }
  App.quality(U.store.get('q', 'auto')); I.init(); if (document.fonts && document.fonts.ready) { document.fonts.ready.then(() => R.refreshText()); try { document.fonts.load('20px "Potta One"', 'てんやわ').then(() => R.refreshText()).catch(() => {}); } catch (e) { /* */ } }
  $('spL').onclick = () => pick(-1); $('spR').onclick = () => pick(1); $('nm').onchange = hello; $('bMake').onclick = make; $('bJoin').onclick = () => { A.play('ui'); App.joinModal(); }; $('bSolo').onclick = solo; $('bSetT').onclick = $('bSetL').onclick = () => { A.unlock(); A.play('ui'); App.settings(); }; $('bLeave').onclick = () => { A.play('back'); quit(); }; $('menuBtn').onclick = () => { A.play('ui'); App.menu(); };
  document.addEventListener('pointerdown', A.unlock, { passive: true }); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault()); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!N.online && App.scr === 'game' && M.cur && !App.paused && !App.manual) App.menu(); } else if (App.scr === 'game') wake(); });
  document.addEventListener('keydown', e => { if (e.code === 'Escape') { if (!$('modal').hidden) { if (!App.sticky) App.closeModal(); } else if (App.scr === 'game') App.menu(); } if (e.code === 'Enter' && !$('card').hidden && $('bOk') && !$('bOk').disabled) $('bOk').click(); });
  App.show('title'); requestAnimationFrame(frame); setTimeout(() => $('boot').classList.add('off'), 250);
  const q = /[?&]r=(\d{5})/.exec(location.search), back = U.sess.get('last'); if (q) { App.joinModal(q[1]); try { history.replaceState(null, '', location.pathname); } catch (e) { /* */ } } else if (back && /^\d{5}$/.test(back) && N.configured()) App.joinModal(back);
  if (N.configured()) setTimeout(() => N.load().catch(() => {}), 1200);
}
boot();
})();
