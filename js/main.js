/* main.js — 画面の切りかえ、ロビー、結果、設定 */
(function () {
'use strict';
const TW = window.TW, U = TW.U, R = TW.R, L = TW.Layout, N = TW.Net, H = TW.HUD, A = TW.Audio, M = TW.Match, Mo = TW.Mo, FX = TW.FX, I = TW.Input;
const $ = id => document.getElementById(id), clone = o => JSON.parse(JSON.stringify(o));
const App = TW.App = { scr: '', g: null, hop: 0, bubs: [null, null, null, null], hops: [0, 0, 0, 0], manual: false, paused: 0 };
/* カードバトルの公開切替は index.html のボタンの hidden だけで行う。
   検索・履歴を組み立てる前に非表示タブを外す。セーブやゲーム本体には触れない。 */
const battleTab = $('tabs').querySelector('[data-t="tcg"]');
App.tcgVisible = !!battleTab && !battleTab.hidden;
if (!App.tcgVisible) battleTab?.remove();
$('tabs').classList.toggle('has-tcg', App.tcgVisible);
const hiddenGame = id => id === 'tcg' && !App.tcgVisible;
const validTabs = new Set(Array.from($('tabs').children, b => b.dataset.t));
App.prof = { nm: U.store.get('nm', ''), sp: U.store.get('sp', U.pick(Mo.all())) }; if (!Mo.SP[App.prof.sp]) App.prof.sp = 0;
App.sel = Object.assign({ mode: 'ffa', lv: 1 }, U.store.get('sel', {}));
App.mps = U.store.get('mps', {}); const lastMp = {}; /* 種目ごとにえらんだマップ(-1 か無し = おまかせ) */
const MODES = { ffa: '個人戦', team: '2対2' }, LV = ['よわい', 'ふつう', 'つよい'];
/* ロビーのしぼりこみ */
const NEWT = ['mane', 'kake', 'jiwa', 'nisee', 'usot', 'monst', 'dengon', 'giri', 'kabu', 'mono', 'hira', 'shiri'], HIDE = TW.HIDE_MODES = ['hen', 'kan', 'fue', 'kyo', 'taka', 'kei'], NEWG = TW.NEWG = ['uchu', 'iai', 'snobo', 'hiko', 'mogu', 'keshi', 'roku', 'toride', 'soccar', 'gobyo', 'sima', 'haya', 'isu'], CATS = [['ぜんぶ', []], ['NEW', NEWG], ['すすむ', ['snobo', 'kart', 'asure', 'race', 'river', 'sky', 'spin']], ['たたかう', ['iai', 'hiko', 'keshi', 'roku', 'sima', 'toride', 'shiro', 'jin', 'isu', 'saba', 'smash', 'boss', 'fps', 'boom', 'snake', 'ice', 'bomb', 'robo', 'pillow', 'daru']], ['スポーツ', ['soccar', 'homer', 'hane', 'bowl', 'ball', 'golf']], ['あつめる', ['mogu', 'crane', 'fish', 'gold', 'shot', 'egg', 'paint', 'cook', 'grav']], ['あたま・わざ', ['uchu', 'gobyo', 'haya', 'pin', 'mochi', 'dango', 'tower', 'nise', 'ghost', 'choux', 'flag', 'quiz', 'taiko']]];
const STAMPS = App.STAMPS = ['やりたい！', 'いいね', 'まって', 'もう一回！', 'わらった', 'くやしい', 'すごい！', 'がんばれ！', 'やめて〜', 'ありがとう']; /* ロビーに出すのは はじめの4つ */
TW.colOf = (g, s) => { if (g.mode !== 'team') return TW.FFA[s]; let i = 0; for (let k = 0; k < s; k++) if (g.pl[k] && g.tm[k] === g.tm[s]) i++; return TW.TEAMC[g.tm[s]][i]; };
let tt = 0;
App.toast = (t, ms = 2600) => { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), ms); };
/* ゲームの とちゅうで 落ちた人が 同じ席に もどれるように、席に さいごに すわっていた人の名前を いっしょに 配る。on=大会や すごろくの つづき */
App.hnOf = (g, on) => { g.hn = App.slots().map((m, k) => N.online && m ? m.nm : (on && g.hn && g.hn[k]) || ''); };
App.newG = () => ({ st: 'lobby', n: 0, ver: TW.VERSION, mode: 'ffa', lv: 1, tm: [0, 0, 1, 1], tot: [0, 0, 0, 0], ts: ['', '', '', ''], pl: [null, null, null, null], cup: null });
App.setG = g => { if (N.online) N.setG(g); else App.onG(g); };
const prof = () => ({ nm: (App.prof.nm || '').trim() || Mo.SP[App.prof.sp].n, sp: App.prof.sp });
const awn = (d, c = '') => '<span class="awn ' + c + '" style="--c1:' + d.cols[0] + ';--c2:' + d.cols[1] + '"></span>';
const isHost = () => N.isHost();

/* ---------- 画面 ---------- */
App.show = s => {
  if (s !== 'lobby') App.closeRule(true); if (App.scr === s) { if (s === 'lobby') App.lobby(); return; } App.scr = s; $('app').dataset.screen = s; FX.clear(); $('labels').innerHTML = ''; H.reset(); $('gl').style.visibility = '';
  for (const k of ['title', 'lobby', 'result']) $(k).hidden = k !== s; if (s !== 'game') { $('card').hidden = true; L.setWant('any'); }
  if (s === 'title') { A.music('matsuri'); syncTitle(); } if (s === 'lobby') { A.music('matsuri'); App.lobby(); } if (s === 'result') { A.music('result'); }
};
function syncTitle() { $('myFace').innerHTML = Mo.SP[App.prof.sp].e;  $('spN').textContent = Mo.SP[App.prof.sp].n; $('nm').value = App.prof.nm; }
/* キャラを一覧から えらぶ(タイトルとロビー) */
App.setSp = k => { App.prof.sp = k; App.hop = 1; U.store.set('sp', k); if (N.online) { N.setMine({ sp: k }); if (N.mem[N.slot]) N.mem[N.slot].sp = k; App.hops[N.slot] = 1; } else App.hops[0] = 1; syncTitle(); if (App.scr === 'lobby') App.lobby(); };
App.spModal = () => { const m = App.modal(awn({ cols: ['#ffc21a', '#ffffff'] }) + X + '<div class="in"><h3>キャラを えらぶ</h3><div class="spg">' + Mo.SP.map((s, i) => '<button data-k="' + i + '" class="' + (i === App.prof.sp ? 'on' : '') + '"><i>' + s.e + '</i>' + s.n + '</button>').join('') + '</div></div>', 'spm'); m.querySelectorAll('.spg button').forEach(b => { b.onclick = () => { A.unlock(); A.play('pop'); App.setSp(+b.dataset.k); App.closeModal(); }; }); };
const pick = d => { A.unlock(); A.play('pop'); App.setSp((App.prof.sp + d + Mo.SP.length) % Mo.SP.length); };

/* ---------- ロビー ---------- */
App.slots = () => [0, 1, 2, 3].map(k => {
  const m = N.online ? N.mem[k] : (k === 0 ? Object.assign(prof(), (App.prof.nm || '').trim() ? null : { nm: 'あなた' }) : null); if (!m) return null; /* 一人のとき、名前がなければ「あなた」 */
  return { nm: m.nm, sp: m.sp, me: k === N.slot, host: N.online && k === N.hostSlot(), away: !!m.a, v: m.v === undefined ? -1 : m.v, hop: App.hops[k], bub: App.bubs[k] };
});
App.lobby = () => {
  if (App.scr !== 'lobby') return;
  if (!validTabs.has(App.tab)) App.tab = 'mini';
  const h = isHost(), sl = App.slots(), alone = sl.filter(Boolean).length < 2;
  $('codeBox').innerHTML = N.online ? '<div class="cd"><small>参加コード</small><b>' + N.code + '</b></div><button class="btn sm yel" id="bInv">さそう</button>' : ''; if (N.online) $('bInv').onclick = invite;
  const sgT = App.tab === 'sugo', dnT = App.tab === 'dan', mnT = App.tab === 'mina', tcT = App.tab === 'tcg', otT = App.tab === 'oto', cdT = App.tab === 'card' || App.tab === 'talk', what = sgT ? 'マップ' : dnT ? 'ダンジョン' : tcT ? 'パックや デッキ' : mnT ? 'クイズ' : otT ? '曲' : cdT ? 'ゲーム' : '屋台'; $('lobbyMsg').textContent = !N.online ? $('tabs').querySelector('[data-t="'+ App.tab +'"]').textContent.trim() : h ? (alone ? '友だちを招待' : what + 'を選択') : '遊びたい種目は？'; $('bCupL').hidden = sgT || cdT || dnT || mnT || otT || tcT; $('lobby').classList.toggle('sgt1', sgT || cdT || dnT || mnT || otT || tcT); $('tabs').querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.t === App.tab); b.setAttribute('aria-pressed', String(b.dataset.t === App.tab)); b.onclick = () => { A.unlock(); A.play('ui'); App.tabGo(b.dataset.t); }; });
  $('bCupL').onclick = () => { A.unlock(); A.play('ui'); isHost() ? App.cupModal() : App.toast('大会を始められるのはリーダーだけです'); };
  $('bLeave').textContent = N.online ? 'ぬける' : 'タイトルへ'; $('bSpL').innerHTML = Mo.SP[App.prof.sp].e;
  $('stamps').innerHTML = N.online ? '<button data-chat class="cht">' + TW.Art.icon('chat') + ' チャット<i></i></button>' + STAMPS.slice(0, 4).map((s, i) => '<button data-s="' + i + '">' + s + '</button>').join('') : ''; if (TW.Chat) TW.Chat.badge(); $('stamps').querySelectorAll('[data-s]').forEach(b => b.onclick = () => { A.play('ui'); N.emote(+b.dataset.s + 1); });
  $('lobby').dataset.mode = App.tab; $('lobby').classList.toggle('is-party', N.online);
  const box = $('stalls');
  if (dnT) { App.danTab(box, sl); return; }
  if (mnT) { App.minaTab(box, sl); return; }
  if (tcT) { App.tcgTab(box, sl); return; }
  if (otT) { App.otoTab(box, sl); return; }
  if (sgT) {
    const key = 'sg'; if (box.dataset.k !== key) {
      box.dataset.k = key; const B = TW.SG.BOARDS; box.innerHTML = B.map((d, i) => '<button class="stall bd" data-b="' + i + '" style="--c1:' + d.cols[0] + ';--c2:' + d.cols[1] + '"><span class="awn"></span><img class="pic" alt="" src="img/sg_' + d.id + '.jpg"><span class="nmx">' + d.n + '<em>' + '★'.repeat(d.lv) + '☆'.repeat(3 - d.lv) + '</em><small>' + d.sub + '</small></span><span class="vt"></span></button>').join('') + '<button class="stall wide hp" id="bSH"><span class="em">' + TW.Art.icon('book') + '</span><span>マスとアイテムの 説明<small>コインの もらい方や ハプニングも わかる</small></span></button>';
      box.querySelectorAll('.bd').forEach(b => { b.onclick = () => { A.unlock(); A.play('ui'); App.mps.sugo = +b.dataset.b; U.store.set('mps', App.mps); App.openRule('sugo'); }; const im = b.querySelector('img'); im.onerror = () => { im.style.visibility = 'hidden'; }; }); $('bSH').onclick = () => { A.play('ui'); App.sugoHelp(); };
    }
    box.querySelectorAll('.bd .vt').forEach((v, i) => { const s = sl.map((m, k) => m && m.v === 100 + i ? '<i style="--vc:' + TW.FFA[k] + '">' + Mo.SP[m.sp].e + '</i>' : '').join(''); if (v.innerHTML !== s) v.innerHTML = s; }); return;
  }
  if (cdT) {
    const L2 = TW.CARDS.map((d, i) => [d, i]).filter(q => (q[0].tab || 'card') === App.tab);
    if (box.dataset.k !== App.tab) {
      box.dataset.k = App.tab; box.innerHTML = L2.map(([d, i]) => '<button class="stall cg" data-i="' + i + '" style="--c1:' + d.cols[0] + ';--c2:' + d.cols[1] + '"><span class="awn"></span><img class="pic" alt="" src="img/cd_' + d.id + '.jpg">' + (NEWT.includes(d.id) ? '<em class="nw">NEW</em>' : '') + '<span class="nmx">' + d.n + '<small>' + d.sub + '</small></span><span class="vt"></span></button>').join('');
      box.querySelectorAll('.cg').forEach(b => { b.onclick = () => { A.unlock(); A.play('ui'); App.openRule(TW.CARDS[+b.dataset.i].id); }; const im = b.querySelector('img'); im.onerror = () => { im.style.visibility = 'hidden'; }; });
    }
    box.querySelectorAll('.cg .vt').forEach((v, j) => { const s = sl.map((m, k) => m && m.v === VCD + L2[j][1] ? '<i style="--vc:' + TW.FFA[k] + '">' + Mo.SP[m.sp].e + '</i>' : '').join(''); if (v.innerHTML !== s) v.innerHTML = s; }); return;
  }
  if (App.tab === 'hide') {
    if (box.dataset.k !== 'hide') {
      box.dataset.k = 'hide'; box.innerHTML = HIDE.map(id => { const i = TW.GAMES.findIndex(x => x.id === id), d = TW.GAMES[i]; return '<button class="stall cg" data-i="' + i + '" style="--c1:' + d.cols[0] + ';--c2:' + d.cols[1] + '"><span class="awn"></span><img class="pic" alt="" src="img/' + d.id + '.jpg"><em class="nw">NEW</em><span class="nmx">' + d.n + '<small>' + d.sub + '</small></span><span class="vt"></span></button>'; }).join('');
      box.querySelectorAll('.stall[data-i]').forEach(b => { b.onclick = () => { A.unlock(); A.play('ui'); App.stall(+b.dataset.i); }; const im = b.querySelector('img'); im.onerror = () => { im.style.visibility = 'hidden'; }; });
    }
    box.querySelectorAll('.stall[data-i]').forEach(b => { const i = +b.dataset.i, v = b.querySelector('.vt'), s = sl.map((m, k) => m && m.v === i ? '<i style="--vc:' + TW.FFA[k] + '">' + Mo.SP[m.sp].e + '</i>' : '').join(''); if (v.innerHTML !== s) v.innerHTML = s; }); return;
  }
  if (box.dataset.k !== 'mini') {
    box.dataset.k = 'mini';
    box.innerHTML = '<div class="cats">' + CATS.map((c, k) => '<button data-c="' + k + '">' + c[0] + '</button>').join('') + '</div>' + TW.GAMES.map((d, i) => d.cat ? '' : '<button class="stall" data-i="' + i + '" style="--c1:' + d.cols[0] + ';--c2:' + d.cols[1] + '"><span class="awn"></span><img class="pic" alt="" loading="lazy" src="img/' + d.id + '.jpg">' + (NEWG.includes(d.id) ? '<em class="nw">NEW</em>' : '') + '<span class="nmx">' + d.n + '<small>' + d.sub + '</small></span><span class="vt"></span></button>').join('')
      + '<button class="stall wide" id="bCup"><span class="em">' + TW.Art.icon('cup') + '</span><span>おまかせ大会<small>3種目から ぜんぶまで。個人戦と2対2を まぜても遊べる</small></span></button>';
    box.querySelectorAll('.stall[data-i]').forEach(b => { b.onclick = () => { A.unlock(); A.play('ui'); App.stall(+b.dataset.i); }; const im = b.querySelector('img'); im.onerror = () => { im.style.visibility = 'hidden'; }; });
    const cat = k => { App.cat = k; box.querySelectorAll('.cats button').forEach((b, i) => b.classList.toggle('on', i === k)); box.querySelectorAll('.stall[data-i]').forEach(b => { b.hidden = !!k && !CATS[k][1].includes(TW.GAMES[+b.dataset.i].id); }); /* NEW は 新しい順 */ [...box.children].forEach(b => { if (!b.classList.contains('cats')) b.style.order = k !== 1 ? '' : b.dataset.i === undefined ? 99 : NEWG.indexOf(TW.GAMES[+b.dataset.i].id) + 1; }); }; box.querySelectorAll('.cats button').forEach((b, k) => { b.onclick = () => { A.unlock(); A.play('ui'); cat(k); box.scrollTop = 0; }; }); cat(App.cat || 0);
    $('bCup').onclick = $('bCupL').onclick;
  }
  box.querySelectorAll('.stall[data-i] .vt').forEach(v => { const i = +v.parentNode.dataset.i, s = sl.map((m, k) => m && m.v === i ? '<i style="--vc:' + TW.FFA[k] + '">' + Mo.SP[m.sp].e + '</i>' : '').join(''); if (v.innerHTML !== s) v.innerHTML = s; });
};
App.tab = U.store.get('tab', 'mini'); if (!validTabs.has(App.tab)) App.tab = 'mini'; const tabScroll = Object.create(null);
App.tabGo = t => {
  if (!validTabs.has(t)) return;
  const b = $('stalls');
  if (t === App.tab && b.dataset.k) { b.scrollTop=0; return; }
  tabScroll[App.tab]=b.scrollTop; App.tab=t; U.store.set('tab', t);
  b.dataset.k=''; b.scrollTop=0; App.lobby(); b.scrollTop=tabScroll[t] || 0;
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
/* ゲームの とちゅうで 画面を 開くとき。ひとりなら 止める。パーティーなら CPUに まかせる(ダンジョン) */
App.awayOn = g => { if (!g || g.demo) return; I.block = true; if (!N.online) App.paused = App.paused || N.now(); else { g.away = true; App.awayG = g; } };
App.closeModal = () => { if (App.awayG) { App.awayG.away = false; App.awayG = null; I.block = false; } joinT++; App.setBack = null; $('modal').hidden = true; $('modal').innerHTML = ''; App.sticky = false; App.open = null; if (App.paused) { const d = N.now() - App.paused; App.paused = 0; if (M.cur && !N.online) { M.cur.cfg.t0 += d; } I.block = false; } };
const X = '<button class="x" aria-label="閉じる">✕</button>';

App.mpOf = d => { const v = App.mps[d.id]; return d.maps && v >= 0 && v < d.maps.length ? v : -1; };
/* ---------- ルール説明 ----------
 * ロビーで屋台を押すと開く。「開始」を押すまで、プレイ映像とルールがくり返し流れる。パーティーのときは 全員が 押すと 始まる。
 * リーダーが開いているあいだは g.look を配って、全員の画面に同じ説明を出す。 */
const HW = App.hw = { on: false, i: -1, fo: false, cup: null, t: 0, hide: '' }, OKV = 200, D = TW.Demo;
const VCD = 120, solo1 = d => !!(d.flow || d.card), okv = i => { const k = typeof i === 'string' ? TW.GAMES.findIndex(d => d.id === i) : i; return k >= 0 ? OKV + k : i === 'sugo' ? 399 : i === 'dan' ? 398 : i === 'tcg' ? 397 : 400 + TW.CARDS.findIndex(d => d.id === i); }; /* 「開始」を押した しるしの番号。カードゲームの「やりたい」は 120から */
/* パーティーで遊ぶときは、いる人 ぜんいんが 説明の画面で「開始」を押すまで 始まらない。画面を閉じている人は CPUが かわりに動くので 待たない */
const party = () => N.online && N.mem.filter(Boolean).length > 1, isOk = k => !!N.mem[k] && N.mem[k].v === okv(HW.i), waits = () => [0, 1, 2, 3].filter(k => N.mem[k] && !(N.mem[k].a && k !== N.slot) && !isOk(k)), mark = v => { N.setMine({ v }); if (N.mem[N.slot]) N.mem[N.slot].v = v; }, unready = () => { if (N.online && N.mem[N.slot] && N.mem[N.slot].v >= OKV) mark(-1); };
App.copt = U.store.get('copt', {}); /* カードゲームの設定は 種目ごとに おぼえておく */
const optOf = App.optOf = d => { App.opt = App.opt || {}; return d.getOpt ? d.getOpt() : d.card ? App.copt[d.id] || (App.copt[d.id] = {}) : d.opts ? App.opt : {}; };
/* 設定で ルールが変わる種目は、その設定の説明にする */
const howOf = App.howOf = (d, o) => { const t = TW.HOW[d.id], q = t.by && t.by(o || {}); return q ? Object.assign({}, t, q) : t; };
/* いま画面に出ている設定(リーダーは自分の、ほかの人はリーダーの) */
const lookNow = () => { const g = App.g || App.newG(), l = g.look, S = App.sel; if (HW.fo && l) return { mode: l.m, lv: l.lv, mp: l.mp, opt: l.o || {} }; if (HW.cup) return { mode: cupMode(HW.cup), lv: HW.cup.lv, mp: -1, opt: TW.GAMES[HW.i].cupOpt ? TW.GAMES[HW.i].cupOpt(HW.cup) : {} }; const d = TW.GAMES[HW.i], team = S.mode === 'team' && !solo1(d); return { mode: solo1(d) ? 'ffa' : S.mode, lv: d.fixLv ? d.fixLv() : (team || d.flow === 1 || d.all4) && S.lv < 0 ? 1 : S.lv, mp: App.mpOf(d), opt: optOf(d) }; };
App.stall = i => App.openRule(i);
App.openRule = (i, o = {}) => {
  if (hiddenGame(i)) return;
  HW.on = true; HW.i = i; HW.fo = !!o.fo; HW.cup = o.cup || null; HW.t = 0; HW.key = ''; App.open = i; App.closeModal(); App.open = i; ruleDraw(); share(); };
App.closeRule = keep => { if (!HW.on) return; HW.on = false; HW.more = null; HW.fo = false; HW.cup = null; App.open = null; D.close(); $('howto').hidden = true; $('howto').innerHTML = ''; if (A.cur !== 'matsuri' && App.scr === 'lobby') A.music('matsuri'); if (!keep) { unready(); share(); } };
function share() { if (!N.online || !isHost() || !App.g || App.g.st !== 'lobby') return; let l = null; if (HW.on) { const q = lookNow(); l = { i: HW.i, m: q.mode, lv: q.lv, mp: q.mp, o: q.opt }; if (HW.cup) l.cup = [HW.cup.i, HW.cup.l.length]; } if (JSON.stringify(App.g.look || null) === JSON.stringify(l)) return; const g = clone(App.g); g.look = l; App.g = g; N.setG(g); }
/* リーダーの画面についていく */
function follow(g) { if (isHost()) { if (HW.on && HW.fo) { /* まえの リーダーが えらんでいた 物を ひきつぐ(クイズ) */ const d0 = TW.GAMES[HW.i]; if (d0 && d0.take && g.look && g.look.o) d0.take(g.look.o); App.openRule(HW.i, { cup: g.cup || null }); } return; } const l = g.look; if (!l) { HW.hide = ''; if (HW.on && HW.fo) App.closeRule(true); unready(); return; } if (HW.hide === l.i + ':' + g.n) return; if (!HW.on || !HW.fo || HW.i !== l.i) App.openRule(l.i, { fo: true }); else ruleDraw(); }
const seg = (k, a, v) => '<div class="seg" data-k="' + k + '">' + a.map(q => '<button data-v="' + q[0] + '" class="' + (String(v) === String(q[0]) ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>';
const keyChip = k => '<span><kbd class="' + (k[2] || '') + '">' + (!L.touch && k[2] && I.km[k[2].toLowerCase()] ? I.keyName(I.km[k[2].toLowerCase()]) : k[0]) + '</kbd>' + k[1] + '</span>';
/* すごろくの とちゅうの ミニゲームに出す札 */
const sgInf = c => '<em>すごろく　ターン ' + c.t + '／' + c.tn + '</em>' + (c.k === 'vs' ? '<em class="hot">みんなで勝負！ 賞金 ' + c.pot + '枚</em>' : c.k === 'tag' ? '<em class="hot">かけ勝負！ 勝てば 1人 ' + Math.floor(c.pot / 2) + '枚</em>' : c.k === 'duel' ? '<em class="hot">かけ勝負！ 勝てば ' + c.pot + '枚</em>' : c.x > 1 ? '<em class="hot">コイン ' + c.x + '倍</em>' : '');
function demoPl() { const sl = App.slots().filter(Boolean), me = sl.find(m => m.me) || prof(), used = [me.sp], sp = Mo.all().filter(k => !used.includes(k)); return [{ nm: 'あなた', sp: me.sp, b: 0 }].concat([0, 1, 2].map(k => ({ nm: TW.CPUN[(k * 3 + 5) % 8], sp: sp[(k * 4 + 3) % sp.length], b: 1 }))); }
function ruleDraw() {
  const d = TW.GAMES[HW.i], h = isHost(), q = lookNow(); if (d.look) { const w = d.look(q.opt); if (HW.lk !== w) { HW.lk = w; unready(); } } const team = q.mode === 'team', tx = howOf(d, q.opt), k = team ? 1 : 0, g = App.g || App.newG(), e = $('howto'), key = [HW.i, h, q.mode, q.lv, q.mp, JSON.stringify(q.opt), g.tm.join(), HW.fo, HW.cup ? HW.cup.i : '', L.touch].join('|');
  if (HW.key !== key) {
    const nv = !e.firstChild || HW.g !== HW.i; HW.key = key; HW.kf = HW.kt = null; HW.g = HW.i; e.hidden = false; e.style.setProperty('--c1', d.cols[0]); e.style.setProperty('--c2', d.cols[1]); const sc = e.querySelector('.sc'), ro = e.querySelector('.hwo'), t0 = sc ? sc.scrollTop : 0, t1 = ro ? ro.scrollTop : 0;
    const rules = '<div class="win"><b>かちかた</b><span>' + tx.w[k] + '</span></div><ol class="stp">' + tx.s.map((r,i) => '<li><i>' + (i+1) + '</i><span>' + (team && r[2] ? r[2] : r[1]) + '</span></li>').join('') + '</ol><div class="ctl">' + d.ctl(team, L.touch, q.opt || {}).map(keyChip).join('') + '</div>'; HW.tip = (d.tipM && d.tipM(q.mp)) || tx.tip[k];
    const mpN = d.maps ? (q.mp < 0 ? 'おまかせ' : d.maps[q.mp]) : '', lvN = q.lv < 0 ? 'なし' : LV[q.lv];
    let op = ''; const cq = HW.cup || (g.look && g.look.cup ? g.cup : null); if (h && !HW.cup) op = (d.fixLv ? '' : '<div class="op1">' + (solo1(d) ? '' : seg('mode', [['ffa', '個人戦'], ['team', '2対2']], q.mode)) + '<span>CPU</span>' + seg('lv', (team || d.flow === 1 || d.all4 ? [] : [['-1', 'なし']]).concat(LV.map((t, n) => [n, t])), q.lv) + '</div>') + (d.maps && !d.flow && !(d.noMap && d.noMap(q.opt)) ? '<div class="stpr"><button data-d="-1" aria-label="前へ">‹</button><b>' + (d.mapL || 'マップ') + '：' + mpN + '<small>' + (q.mp + 2) + '/' + (d.maps.length + 1) + '</small></b><button data-d="1" aria-label="次へ">›</button></div>' : '') + (d.opts ? '<div class="opt' + (d.flow === 1 ? ' sgo' : '') + (d.optc || '') + '">' + d.opts(optOf(d), q.mp) + '</div>' : '');
    else op = '<div class="inf">' + (cq && cq.sg ? sgInf(cq) : HW.cup || (g.look && g.look.cup) ? '<em>大会 ' + (HW.cup ? HW.cup.i + 1 : g.look.cup[0] + 1) + ' / ' + (HW.cup ? HW.cup.l.length : g.look.cup[1]) + '</em>' : '') + (h || HW.fo ? (solo1(d) ? '' : '<em class="md ' + q.mode + '">' + (cq && cq.k === 'duel' ? '1対1' : MODES[q.mode]) + '</em>') + (d.fixLv ? '' : '<em>CPU ' + lvN + '</em>') + (d.maps && !(d.noMap && d.noMap(q.opt)) ? '<em>' + (d.mapL || 'マップ') + '：' + mpN + '</em>' : '') + (d.inf ? d.inf(q.opt) : '') + (d.cupNote && (HW.cup || (g.look && g.look.cup)) ? '<em>' + d.cupNote(cq) + '</em>' : '') : '') + '</div>';
    e.innerHTML = awn(d) + '<header><h3' + (d.flow || d.hd ? ' class="tw2"' : '') + '>' + (d.flow ? (d.flow === 2 ? d.n : 'すごろく') + '<small>' + mpN + '</small>' : d.hd ? d.n + '<small>' + U.esc(d.hd(q.opt)) + '</small>' : d.n) + '</h3>' + (d.help ? '<button class="btn sm" data-help>' + (d.helpL || TW.Art.icon('book') + ' マスとアイテム') + '</button>' : '') + (N.online ? '<button class="round" data-chat aria-label="チャット">' + TW.Art.icon('chat') + '<i></i></button>' : '') + (HW.cup || HW.fo ? '' : '<button class="x" aria-label="閉じる">✕</button>') + '</header><div class="vid" id="vid"></div><div class="sc"><div class="rl">' + rules + '</div><div class="hwo">' + op + '<div class="tmr" id="hwT"></div></div></div><footer id="hwF"></footer>';
    e.classList.toggle('opf', !!d.optf); const n0 = e.querySelector('.sc'), n1 = e.querySelector('.hwo'); if (!nv) { n0.scrollTop = t0; n1.scrollTop = t1; }
    /* 横長のときは説明と設定を個別にスクロールできる。向きが変わったら両方を確認する。 */
    const rl = e.querySelector('.rl'), more = y => y.scrollHeight - y.clientHeight - y.scrollTop > 5;
    const mo = HW.more = () => {
      if (!n0.isConnected) return;
      e.classList.toggle('more', more(L.rport ? n0 : n1));
      e.classList.toggle('moreRules', !L.rport && more(rl));
    };
    [n0, n1, rl].forEach(y => y.addEventListener('scroll', mo, { passive: true }));
    requestAnimationFrame(mo);
    const re = () => { U.store.set('sel', App.sel); A.unlock(); A.play('ui'); ruleDraw(); share(); }; const x = e.querySelector('.x'); if (x) x.onclick = () => { A.play('back'); if (HW.fo && App.g && App.g.look) HW.hide = App.g.look.i + ':' + App.g.n; App.closeRule(); };
    e.querySelectorAll('.seg[data-k="mode"] button').forEach(b => { b.onclick = () => { App.sel.mode = b.dataset.v; re(); }; }); e.querySelectorAll('.seg[data-k="lv"] button').forEach(b => { b.onclick = () => { App.sel.lv = +b.dataset.v; re(); }; }); e.querySelectorAll('.seg[data-o] button').forEach(b => { b.onclick = () => { if (d.setOpt) d.setOpt(b.parentNode.dataset.o, b.dataset.v); else { optOf(d)[b.parentNode.dataset.o] = b.dataset.v; if (d.card) U.store.set('copt', App.copt); } re(); }; }); const hb = e.querySelector('[data-help]'); if (hb) hb.onclick = () => { A.play('ui'); d.help(); };
    e.querySelectorAll('.stpr button').forEach(b => { b.onclick = () => { const n = d.maps.length + 1, v = (App.mpOf(d) + 1 + (+b.dataset.d) + n) % n - 1; App.mps[d.id] = v; U.store.set('mps', App.mps); re(); }; });
    if (TW.Festival) TW.Festival.rule(e, d, q, re);
    const dk = [d.id, q.mode, q.mp, JSON.stringify(q.opt)].join('|'); if (HW.dk !== dk || !D.on) { HW.dk = dk; clearTimeout(HW.tm); const go = () => { if (HW.on && $('vid')) D.open($('vid'), { id: d.id, mode: q.mode, mp: q.mp, opt: q.opt, pl: demoPl(), tm: [0, 0, 1, 1] }); }; if (nv || !D.on) go(); else { D.slot = $('vid'); D.place(); $('veil').classList.add('on'); HW.tm = setTimeout(go, 220); } } else { D.slot = $('vid'); D.place(); }
    HW.li = [...e.querySelectorAll('.stp li')]; HW.on1 = -1;
  }
  ruleFoot(); fitV(e); if (TW.Chat) TW.Chat.badge();
}
/* 横長の画面: 設定が 下に かくれないように、映像を 少しだけ 小さくする */
function fitV(e) { const q = e.querySelector('.hwo'), v = e.querySelector('.vid'); if (!q || !v) return; e.style.setProperty('--vk', 1); const o = L.rport ? 0 : q.scrollHeight - q.clientHeight; if (o > 1) e.style.setProperty('--vk', Math.max(.6, 1 - (o + 2) / v.clientHeight).toFixed(3)); D.place(); if (HW.more) HW.more(); }
/* 下の段: だれが遊ぶか・準備・開始 */
function ruleFoot() {
  if (!HW.on) return; const d = TW.GAMES[HW.i], h = isHost(), q = lookNow(), team = q.mode === 'team', sl = App.slots(), g = App.g || App.newG(), T = $('hwT'), F = $('hwF'); if (!F) return; const ok = k => sl[k] && sl[k].v === okv(HW.i);
  const cp = HW.cup || (HW.fo && g.look && g.look.cup ? g.cup : null), duel = cp && cp.k === 'duel', face = k => { const m = sl[k]; return '<span class="pl' + (m && party() ? (ok(k) ? ' ok' : ' wt') : '') + (cp ? ' cp' : '') + '"><i>' + (m ? Mo.SP[m.sp].e : cp ? Mo.SP[cp.cs[k]].e : TW.Art.icon('robot')) + '</i><u>' + (m ? U.esc(m.nm) : cp ? U.esc(cp.cn[k]) : 'CPU') + '</u>' + (cp && cp.dn ? '<b class="cpt">' + cp.sc[k] + '</b>' : '') + '</span>'; }, show = h || HW.fo;
  let t = ''; if (show) { if (team) t = '<div class="vs vsm">' + [0, 1].map(w => '<span class="tm" style="--tc:' + TW.TEAMC[w][0] + '">' + [0, 1, 2, 3].filter(k => g.tm[k] === w).map(face).join('') + '</span>').join('<b class="x2">対</b>') + (h && (!cp || (cp.m === 'team' && !cp.dn && !cp.i && !cp.sg)) ? '<button class="btn sm" id="bTm">入れかえ</button>' : '') + '</div>'; else if (N.online || cp) t = '<div class="vs vsm">' + [0, 1, 2, 3].filter(k => (sl[k] || q.lv >= 0) && (!duel || k === cp.a || k === cp.b)).map(k => '<span class="tm" style="--tc:' + TW.FFA[k] + '">' + face(k) + '</span>').join('') + '</div>'; }
  if (HW.kt !== t) { HW.kt = t; T.innerHTML = t; if ($('bTm')) $('bTm').onclick = () => { const n = PAIRS.findIndex(a => a.join() === g.tm.join()), ng = clone(g); ng.tm = PAIRS[(n + 1) % 3].slice(); App.g = ng; if (N.online) N.setG(ng); A.play('ui'); ruleFoot(); }; }
  const pt = party() && show, w = pt ? waits() : [], me = pt && isOk(N.slot), turn = d.orient === 'land' && L.touch && L.rport, nm = w.filter(k => k !== N.slot).map(k => U.esc(N.mem[k].nm)).join('・');
  /* だれかが 押すたびに ボタンを 作りなおすと、ちょうど押している指が 外れてしまう。まっている人の文だけ 書きかえる */ const say = pt ? '<p class="wt" id="hwW"></p>' : '', sw = !pt ? '' : (!w.length ? 'みんな 押したよ！' : me ? '<b>あと ' + w.length + '人</b>' + (L.rport ? 'まっています' : nm) : '<b>全員が 押すと 始まる</b>' + (!nm ? 'あとは あなただけ' : L.rport ? 'あと ' + w.length + '人' : 'まだ：' + nm)), rd = show && d.ready ? d.ready(q.opt) : 1 /* 1=始められる 文字=まだ(問題を 受けとっている) */, go = rd !== 1 ? '<button class="btn big ld" id="bGo" disabled>' + rd + '</button>' : '<button class="btn ' + (me ? '' : 'red ') + 'big" id="bGo"' + (me ? ' disabled' : '') + '>' + (me ? 'OK！' : '開始') + '</button>';
  const bad = rd !== 1 && d.bad ? d.bad(q.opt) : ''; /* このままでは 始められない わけ */
  const f = (turn ? '<div class="turn' + (HW.cup || pt ? ' tmini"><i></i>横向き' : '"><i></i>横向きで遊ぶよ') + '</div>' : '') + (h ? (HW.cup ? '<button class="btn sm" id="hQ">' + (L.rport || HW.cup.sg || pt ? 'メニュー' : '大会メニュー') + '</button>' : '') + (bad ? '<p class="tip">' + bad + '</p>' : say || (HW.cup || turn ? '' : d.note ? '<p class="tip">' + d.note(q.opt) + '</p>' : '<p class="tip"><b>コツ</b>' + HW.tip + '</p>')) + go : HW.fo ? (bad ? '<p class="tip">' + bad + '</p>' : say) + go : '<p>決めるのは リーダーです</p><button class="btn red" id="bVote">やりたい！</button>');
  if (HW.kf !== f + HW.key) {
    HW.kf = f + HW.key; F.innerHTML = f; const on = (id, fn) => { const b = $(id); if (b) b.onclick = fn; }; on('hQ', () => { A.play('ui'); if (HW.cup && HW.cup.sg) App.sugoMenu(); else App.cupMenu(); });
    on('bGo', () => { if (h && d.flow !== 2 && q.mode === 'ffa' && q.lv < 0 && sl.filter(Boolean).length < 2) { A.play('ng'); App.toast('CPUなしは2人からです。CPUを入れるか、友だちをさそってね'); return; } A.unlock(); A.play('ok'); if (pt) { mark(okv(HW.i)); ruleFoot(); } else ruleGo(); });
    on('bVote', () => { A.play('ok'); N.setMine({ v: d.wish ? d.wish(q.opt) : d.flow ? (d.flow === 2 ? 150 : 100) + Math.max(0, App.mpOf(d)) : d.card ? VCD + TW.CARDS.indexOf(d) : HW.i }); N.emote(1); App.closeRule(); App.toast('「' + (d.wishN ? d.wishN(q.opt) : d.flow ? d.maps[Math.max(0, App.mpOf(d))] : d.n) + '」をやりたい、と伝えました'); });
  }
  if (pt) { const e = $('hwW'); if (e && e.innerHTML !== sw && HW.sw !== sw + HW.kf) { HW.sw = sw + HW.kf; e.innerHTML = sw; } }
  /* 全員が 押した: リーダーの端末が 始める */ if (h && pt && !w.length && !HW.gt) HW.gt = setTimeout(() => { HW.gt = 0; if (HW.on && isHost() && party() && !waits().length) ruleGo(); }, 500);
}
App.ruleDraw = () => { if (HW.on) ruleDraw(); }; App.ruleFoot = () => ruleFoot();
function ruleGo() { const d = TW.GAMES[HW.i], q = lookNow(), c = HW.cup; App.closeRule(true); App.start(d.id, q.mode, q.lv, q.opt, c); }
/* ルールの文を、映像に合わせて順番に光らせる */
function ruleTick(dt) { HW.t += dt; const n = HW.li ? HW.li.length : 0; if (!n) return; const k = Math.floor(HW.t / 3.4) % n; if (k !== HW.on1) { HW.on1 = k; HW.li.forEach((e, i) => e.classList.toggle('on', i === k)); } }
D.onLoop = () => { HW.t = 0; };
/* ---------- おまかせ大会 ----------
 * cup = { l: 種目の順, ms: 種目ごとの遊び方('f'=個人戦 't'=2対2), tq: 2対2の組みかた, i: いま何番目, dn: 終わった数,
 *         sc: 1人ずつの合計点, w: 1位の回数, m: ぜんぶ個人'ffa' / ぜんぶ2対2'team' / ごちゃまぜ'mix', lv, cn・cs: CPUの名前と動物 } */
const PAIRS = [[0, 0, 1, 1], [0, 1, 0, 1], [0, 1, 1, 0]], CUPC = { cols: ['#ffc21a', '#e5352d'] }, CUPM = { ffa: 'ぜんぶ個人戦', team: 'ぜんぶ2対2', mix: 'ごちゃまぜ' };
const CUPR = { ffa: ['1位4点・2位2点・3位1点', '合計が いちばん多い人が 総合優勝'], team: ['勝ったチームに3点、負けても1点', '合計が 多いチームが 総合優勝'], mix: ['個人戦と2対2が <b>ゲームごとに変わる</b>。組む相手も変わる', '点は1人ずつ。合計が いちばん多い人が 総合優勝'] };
const CUPT = { oto: .8, uchu: .5, iai: .75, snobo: .6, hiko: 1.1, mogu: .75, keshi: .85, roku: .55, sima: 1, gobyo: .6, soccar: 1.3, toride: .8, hen: .7, kan: .9, fue: .5, taka: .7, kyo: .9, kei: 1, jin: .8, shiro: .8, pin: .45, isu: .55, haya: .6, saba: .6, mochi: .45, homer: .5, hane: 1, crane: .6, boss: 1, smash: .8, kart: .5, bowl: .5, fish: .5, dango: .5, fps: 1.1, asure: .35, robo: 1, ball: 1, river: 1, cook: .8, pillow: .65, egg: .65, nise: .35, race: .35, quiz: .4, daru: .4, choux: .4, flag: .4, golf: .4 }; /* 2対2に向いているほど大きい */
const cupMode = c => c.ms && c.ms[c.i] === 't' ? 'team' : 'ffa', cupMin = n => Math.max(5, Math.round(n * 1.72));
App.cupS = Object.assign({ n: 5, m: 'ffa', lv: 1 }, U.store.get('cup', {}));
App.cupModal = () => {
  const S = App.cupS, all = TW.GAMES.length, NS = [3, 5, 10, 15], n = S.n >= all ? all : S.n; for (let k = 20; k < all; k += 10) NS.push(k); /* 20から先は 10ごと。種目がふえれば 50、60…も かってに出る */ NS.push(99);
  const m = App.modal(awn(CUPC) + X + '<div class="in" style="--c1:#ffc21a"><h3>おまかせ大会</h3><ul class="rules"><li>くじ引きで屋台が決まり、続けて遊びます</li>' + CUPR[S.m].map(t => '<li>' + t + '</li>').join('') + '</ul><div class="opt cupo"><span>あそび方</span>' + seg('m', Object.entries(CUPM), S.m) + '<span>種目の数</span>' + seg('n', NS.map(k => [k, k > 90 ? 'ぜんぶ' : k]), S.n) + '<span>CPU</span>' + seg('lv', LV.map((t, k) => [k, t]), S.lv) + '</div></div><div class="foot"><p><b>' + n + '種目</b>で 約' + cupMin(n) + '分' + (n > 9 ? '<br>とちゅうで終わりにもできます' : '') + '</p><button class="btn red" id="bGo">大会をはじめる</button></div>');
  m.querySelectorAll('.seg button').forEach(b => { b.onclick = () => { const k = b.parentNode.dataset.k; S[k] = k === 'm' ? b.dataset.v : +b.dataset.v; U.store.set('cup', S); A.play('ui'); App.cupModal(); }; });
  $('bGo').onclick = () => { A.unlock(); A.play('ok'); App.closeModal(); App.cupNext(App.cupDraw(S.m, S.n, S.lv)); };
};
/* くじ引き */
App.cupDraw = (m, num, lv) => {
  const r = U.rng(Math.random() * 1e9), n = Math.min(num, TW.GAMES.length), ids = r.shuffle(TW.GAMES.filter(x => !x.long || n > 9).map(x => x.id)).slice(0, n); let l = ids, ms = (m === 'team' ? 't' : 'f').repeat(n);
  if (m === 'mix') { /* 半分ずつに分けて、同じ遊び方が3つ続かないように並べる */
    const k = n >> 1, o = ids.map(id => [id, (CUPT[id] || .5) + r() * .9]).sort((a, b) => b[1] - a[1]).map(q => q[0]), h = k + (n % 2 && r() < .5 ? 1 : 0), P = { t: r.shuffle(o.slice(0, h)), f: r.shuffle(o.slice(h)) }; l = []; ms = '';
    while (l.length < n) { let c = r() < P.t.length / (P.t.length + P.f.length) ? 't' : 'f'; const e = ms.slice(-2); if (e === 'tt' || (e.length > 1 && P.f.length > P.t.length + 1)) c = 'f'; if (e === 'ff' || (e.length > 1 && P.t.length > P.f.length + 1 && e !== 'tt')) c = 't'; if (!P[c].length) c = c === 't' ? 'f' : 't'; l.push(P[c].pop()); ms += c; }
  }
  const o3 = r.shuffle([0, 1, 2]); let j = 0; const tq = m === 'mix' ? [...ms].map(c => c === 't' ? o3[j++ % 3] : 0).join('') : '', used = App.slots().filter(Boolean).map(q => q.sp), cs = r.shuffle(Mo.all().filter(k => !used.includes(k))).slice(0, 4);
  return { l, ms, tq, i: 0, dn: 0, sc: [0, 0, 0, 0], w: [0, 0, 0, 0], m, lv, cn: r.shuffle(TW.CPUN.slice()).slice(0, 4), cs };
};
/* 次の種目のルール説明へ */
App.cupNext = c => { M.stop(); const g = clone(App.g || App.newG()); g.st = 'lobby'; g.cup = c; g.res = null; g.look = null; if (c.m === 'mix' && c.ms[c.i] === 't') g.tm = PAIRS[+c.tq[c.i]].slice(); App.g = g; App.show('lobby'); App.openRule(TW.GAMES.findIndex(x => x.id === c.l[c.i]), { cup: c }); if (!N.online) return; const q = clone(App.g); N.setG(q); };
/* 表彰式。ごちゃまぜ と 個人戦は1人ずつ、2対2はチームの合計で決める */
App.cupEnd = () => { const q = clone(App.g), c = q.cup; if (!c) return; App.closeRule(true); if (!c.dn) { App.toLobby(); return; } q.mode = c.m === 'team' ? 'team' : 'ffa'; const f = TW.rank(q, c.sc); q.look = null; q.st = 'result'; q.res = { rank: f.rank, pts: [0, 0, 0, 0], v: c.sc, tie: f.tie, team: f.team, nt: '', fin: 1 }; App.setG(q); };
App.cupGo = () => { const c = clone(App.g.cup); if (c.i >= c.l.length - 1) { App.cupEnd(); return; } c.i++; App.cupNext(c); };
App.cupMenu = () => {
  const g = App.g, c = g && g.cup; if (!c) return; const res = g.st === 'result', sl = [0, 1, 2, 3].filter(k => g.pl[k]).sort((a, b) => c.sc[b] - c.sc[a]), on = (id, f) => { const b = $(id); if (b) b.onclick = () => { A.play('ok'); App.closeModal(); f(); }; };
  App.modal(awn(CUPC) + X + '<div class="in" style="--c1:#ffc21a"><h3>大会 ' + (c.i + 1) + ' / ' + c.l.length + '</h3>' + (c.dn ? '<p class="cst">' + sl.map(k => '<span><i>' + Mo.SP[g.pl[k].sp].e + '</i>' + U.esc(g.pl[k].nm) + '<b>' + c.sc[k] + '点</b></span>').join('') + '</p>' : '') + '<div class="mbtn"><button class="btn red" id="mC">つづける</button>' + (res ? '' : '<button class="btn" id="cS">この種目を とばす</button>') + (c.dn ? '<button class="btn" id="cF">ここまでの点で 表彰式</button>' : '') + '<button class="btn" id="cL">大会をやめて ロビーへ</button></div></div>');
  on('mC', () => {}); on('cS', App.cupGo); on('cF', App.cupEnd); on('cL', () => { App.closeRule(true); App.toLobby(); });
};

/* ---------- 種目をはじめる(リーダーの端末だけが呼ぶ) ---------- */
App.start = (id, mode, lv, opt, cup) => {
  if (hiddenGame(id)) return;
  if (id === 'dan') { App.danStart({ f: opt && opt.f, mp: opt && opt.mp !== undefined ? +opt.mp : Math.max(0, App.mpOf(TW.GAMES.dan)) }, lv); return; }
  if (id === 'sugo') { App.sugoStart(opt || {}, lv, opt && opt.mp !== undefined ? +opt.mp : App.mpOf(TW.GAMES.sugo)); return; }
  const g = clone(App.g || App.newG()), d = TW.GAMES[id], sl = App.slots(), cn = U.rng(Math.random() * 1e9).shuffle(TW.CPUN.slice()), used = sl.filter(Boolean).map(m => m.sp), cs = cup && cup.cs, sps = U.rng(Math.random() * 1e9).shuffle(Mo.all().filter(k => !used.includes(k) && !(cs && cs.includes(k))));
  App.hnOf(g, !!cup || g.st === 'result'); g.n = (g.n || 0) + 1; g.st = 'play'; g.id = id; g.mode = mode; g.lv = Math.max(0, lv); g.seed = Math.floor(Math.random() * 1e9); g.opt = d.pack ? d.pack(opt || {}) : {}; g.cup = cup || null;
  if (d.maps) { let v = opt && opt.mp !== undefined ? +opt.mp : cup ? -1 : App.mpOf(d); if (!(v >= 0 && v < d.maps.length)) { const n = d.maps.length, o = lastMp[id]; v = Math.floor(Math.random() * n); if (n > 1 && v === o) v = (v + 1 + Math.floor(Math.random() * (n - 1))) % n; } lastMp[id] = v; g.opt.mp = v; }
  g.res = null;
  g.pl = sl.map((m, k) => m ? { nm: m.nm, sp: m.sp, b: 0 } : (lv >= 0 || mode === 'team') ? { nm: cs ? cup.cn[k] : cn[k], sp: cs && !used.includes(cs[k]) ? cs[k] : sps.pop(), b: 1 } : null); if (cup && cup.k === 'duel') g.pl = g.pl.map((p, k) => k === cup.a || k === cup.b ? p : null); if (!(cup && cup.sg)) g.sg = null; if (d.seat) d.seat(g);
  g.t0 = Math.round(N.now() + (d.lead || 5800)); g.look = null; App.setG(g);
};
App.again = () => { const g = App.g; App.start(g.id, g.mode, g.pl.some(p => p && p.b) || g.pl.every(Boolean) ? g.lv : -1, TW.GAMES[g.id].again ? TW.GAMES[g.id].again(g) : TW.GAMES[g.id].card ? Object.assign({}, g.opt, { mp: undefined }) : g.optRaw || App.opt, null); };
App.onG = g => {
  // 旧版のパーティーから届いた非表示の対戦・説明は、この端末だけロビーで待つ。
  if (hiddenGame(g.id) && (g.st === 'play' || g.st === 'result')) {
    g = { ...g, st: 'lobby', id: null, res: null, look: null };
  } else if (hiddenGame(g.look?.i)) {
    g = { ...g, look: null };
  }
  const o = App.g; App.g = g; if (g.ver && g.ver !== TW.VERSION && !App.warned) { App.warned = 1; App.toast('アプリの版が友だちとちがいます。ページを読みこみ直してください', 6000); }
  if (g.st === 'lobby') { M.stop(); if (!HW.on && !(g.cup && g.cup.sg)) TW.SG.free(); /* すごろくの盤を かたづける */ App.show('lobby'); follow(g); if (HW.on) ruleDraw(); }
  else if (g.st === 'play') { if (!M.cur || M.cur.cfg.n !== g.n) { App.closeModal(); begin(g); if (M.cur && TW.Festival) TW.Festival.played(g); } else M.cur.cfg.t0 = g.t0; }
  else if (g.st === 'result') {
    M.stop();
    // ロビーで非表示の間も、ミニゲームで獲得したパック用コインは記録する。
    const reward = TW.Tcg?.Rewards?.finish(g);
    App.roundReward = App.tcgVisible ? reward : null;
    App.show('result'); result(g);
  }
};
let wl = null; const wake = async () => { try { if (navigator.wakeLock && !document.hidden) wl = await navigator.wakeLock.request('screen'); } catch (e) { /* 使えなくても遊べる */ } };
function begin(g) {
  if (TW.Chat) TW.Chat.close(); App.show('game'); if (N.online) N.setMine({ v: -1 }); N.rd = false; N.rdy = [0, 0, 0, 0]; FX.clear(); try { M.start(clone(g)); } catch (e) { console.error(e); App.toast('種目を始められませんでした'); if (isHost()) App.toLobby(); return; } wake();
  if (N.online && N.now() - g.t0 > 5000) App.toast(g.pl[N.slot] ? 'とちゅうから 参加しました' : '見学中です。つぎの ゲームから 参加できます', 3200);
  if (g.t0 - N.now() > 3900) card(g); else if (!M.cur.def.flow) M.pads(M.cur);
}
/* 始まるまでの2秒ほど: 種目とマップと顔ぶれ */
function card(g) {
  const d = TW.GAMES[g.id], team = g.mode === 'team', c = $('card'), P = k => '<span class="pl"><i>' + Mo.SP[g.pl[k].sp].e + '</i>' + U.esc(g.pl[k].nm) + '</span>', sl = [0, 1, 2, 3].filter(k => g.pl[k]);
  const vs = team ? '<div class="vs"><span class="tm" style="--tc:' + TW.TEAMC[0][0] + '">' + sl.filter(k => g.tm[k] === 0).map(P).join('') + '</span><b class="x2">対</b><span class="tm" style="--tc:' + TW.TEAMC[1][0] + '">' + sl.filter(k => g.tm[k] === 1).map(P).join('') + '</span></div>' : '<div class="vs">' + sl.map(k => '<span class="tm" style="--tc:' + TW.FFA[k] + '">' + P(k) + '</span>').join('') + '</div>';
  c.innerHTML = '<div class="sheet spl">' + awn(d) + '<div class="in" style="--c1:' + d.cols[0] + '"><h3>' + d.n + '</h3><p>' + (d.card ? '' : MODES[g.mode]) + (g.cup ? g.cup.sg ? '　すごろく ターン' + g.cup.t : '　大会 ' + (g.cup.i + 1) + '/' + g.cup.l.length : '') + (d.cardT && g.opt ? '　' + U.esc(d.cardT(g.opt)) : d.maps && g.opt ? '　' + (d.mapL || 'マップ') + '：' + d.maps[g.opt.mp || 0] : '') + '</p>' + (L.rot ? '<div class="turn"><i></i>スマホを横向きに持ってね</div>' : '') + vs + '</div></div>'; c.hidden = false;
}
App.hideCard = () => { $('card').hidden = true; $('card').innerHTML = ''; };

/* ---------- 結果 ---------- */
App.matchEnd = m => {
  if (m.def.out) { m.def.out(m); return; }
  if (m.def.flow) { if (m.def.flow === 2) App.danOut(m); else App.sugoOut(m); return; }
  const g = clone(App.g), r = TW.rank(m.cfg, m.W.ov.v, m.W.ov.T); if (g.st !== 'play' || g.n !== m.cfg.n) return; if (m.ptsFix) m.ptsFix(r); if (g.cup && g.cup.sg && g.sg) { App.sugoPay(g, m, r); return; }
  for (let s = 0; s < 4; s++) { if (!m.cfg.pl[s]) continue; const id = N.online ? (N.mem[s] ? N.mem[s].sid : 'cpu') : s ? 'cpu' : 'me'; if (g.ts[s] !== id) { g.ts[s] = id; g.tot[s] = 0; } g.tot[s] += r.pts[s]; if (g.cup) { g.cup.sc[s] += r.pts[s]; if (r.rank[s] === 0) g.cup.w[s]++; } const w = m.who(s); g.pl[s].nm = w.nm; g.pl[s].sp = w.sp; }
  if (g.cup) g.cup.dn++; g.st = 'result'; g.res = { rank: r.rank, pts: r.pts, v: m.W.ov.v, tie: r.tie, team: r.team, nt: m.W.ov.nt, ex: m.extra ? m.extra() : null }; App.setG(g);
};
App.toLobby = () => { const g = clone(App.g); if (g.cup && g.cup.m === 'mix') g.tm = PAIRS[0].slice(); g.st = 'lobby'; g.cup = null; g.res = null; g.look = null; g.hn = null; if (g.sg) { g.sg = null; g.tm = PAIRS[0].slice(); } App.setG(g); if (N.online) N.setMine({ v: -1 }); };
function result(g) {
  if (TW.GAMES[g.id].res) { TW.GAMES[g.id].res(g); return; }
  const r = g.res, d = TW.GAMES[g.id], sl = [0, 1, 2, 3].filter(k => g.pl[k]).sort((a, b) => r.rank[a] - r.rank[b]), w = sl.filter(k => r.rank[k] === 0), h = isHost(), sg = r.sg && g.cup, sf = r.fin === 2, cup = sg ? null : g.cup, lastCup = cup && cup.i >= cup.l.length - 1;
  const ttl = d.coop ? r.nt : sf ? (r.tie ? '優勝は引き分け！' : g.pl[w[0]].nm + ' の 優勝！') : r.fin ? (r.tie ? '総合優勝は引き分け！' : g.mode === 'team' ? TW.TEAMN[g.tm[w[0]]] + 'が総合優勝！' : g.pl[w[0]].nm + ' が総合優勝！') : r.tie ? '引き分け！' : g.mode === 'team' ? TW.TEAMN[g.tm[w[0]]] + 'の勝ち！' : g.pl[w[0]].nm + ' の勝ち！';
  const unit = v => sf ? v + '枚' : r.fin ? v + 'pt' : d.score ? d.score(v, g.mode === 'team') : v + '点';
  $('result').innerHTML = '<div class="rs">' + awn(r.fin ? CUPC : d) + '<div class="in">' + (sg ? '<p class="cno">すごろく　ターン ' + sg.t + '／' + sg.tn + (sg.x > 1 ? '　コイン ' + sg.x + '倍' : '') + '</p>' : sf ? '<p class="cno">' + TW.SG.BOARDS[g.sg.b].n + '　' + g.sg.tn + 'ターン</p>' : '') + (cup ? '<p class="cno">' + (r.fin ? '大会 ' + cup.dn + '種目の合計' : '大会 ' + (cup.i + 1) + ' / ' + cup.l.length) + '</p>' : '') + '<h3>' + U.esc(ttl) + '</h3>' + (r.team && !r.fin && d.team !== 0 ? '<p class="tsc"><b style="--c:' + TW.TEAMC[0][0] + '">' + (d.tscore ? d.tscore(r.team[0]) : r.team[0]) + '</b>対<b style="--c:' + TW.TEAMC[1][0] + '">' + (d.tscore ? d.tscore(r.team[1]) : r.team[1]) + '</b></p>' : '') + (r.nt && !d.coop ? '<p style="margin-bottom:.6rem;font-size:1.3rem">' + U.esc(r.nt) + '</p>' : '')
    + sl.map(k => '<div data-rank="' + (r.rank[k]+1) + '" class="row' + (k === N.slot ? ' me' : '') + '" style="--c:' + TW.colOf(g, k) + '"><span class="rk">' + (r.rank[k] + 1) + '</span><span class="ic">' + Mo.SP[g.pl[k].sp].e + '</span><span class="nn">' + U.esc(g.pl[k].nm) + '</span><span class="sc">' + ((d.unitK && !r.fin && d.unitK(r.ex, k)) || unit(r.v[k])) + '</span><span class="pt">' + (sg ? '<b class="cn">＋' + r.pts[k] + '</b><small>計' + sg.sc[k] + '枚</small>' : sf ? '<small class="sfw">宝' + g.sg.P[k].st[6] + '　勝負' + g.sg.P[k].st[0] + '勝</small>' : r.fin ? (cup && cup.w ? '<small>1位 ' + cup.w[k] + '回</small>' : '') : '+' + r.pts[k] + '<small>計' + (cup ? cup.sc[k] : g.tot[k]) + 'pt</small>') + '</span></div>').join('') + (d.resHtml && r.ex && !r.fin ? d.resHtml(g) : '') + (App.roundReward ? TW.Tcg.Rewards.result$(App.roundReward, true) : '') + '</div><div class="foot">'
    + (sg ? (h ? '<button class="btn sm" id="rK">メニュー</button><button class="btn sm red" id="rB">すごろくへ もどる</button>' : '<p>リーダーが すごろくへ もどります</p>') : h ? (cup && !r.fin ? '<button class="btn sm" id="rM">大会メニュー</button><button class="btn sm red" id="rN">' + (lastCup ? '総合結果を見る' : 'つぎの屋台へ') + '</button>' : r.fin ? (sf ? '<button class="btn sm" id="rR">もう一回</button>' : '') + '<button class="btn sm red" id="rL">ロビーへ</button>' : '<button class="btn sm" id="rA">もう一回</button><button class="btn sm red" id="rL">' + (d.card ? 'ほかのゲームへ' : '屋台をえらぶ') + '</button>') : (cup && !r.fin ? '<p>リーダーが つぎの屋台へ すすめます</p>' : '<p>リーダーがつぎを選んでいます</p><button class="btn sm" id="rS">もう一回！</button>')) + '</div></div>';
  const cl = (id, f) => { const b = $(id); if (b) b.onclick = () => { A.play('ok'); f(); }; };
  cl('rL', App.toLobby); cl('rA', App.again); cl('rS', () => { N.emote(4); App.toast('「もう一回！」と伝えました'); });
  cl('rR', () => { const q = g.sg; App.sugoStart({ tn: q.tn, bn: q.bn, v: q.v }, q.lv, q.b); }); cl('rN', App.cupGo); cl('rM', App.cupMenu); cl('rB', App.sugoBack); cl('rK', App.sugoMenu);
  if (App.resN !== g.n + (r.fin ? 'f' : '')) { App.resN = g.n + (r.fin ? 'f' : ''); A.play(r.rank[N.slot] === 0 || r.fin ? 'win' : 'lose'); setTimeout(() => A.play('cheer'), 500); FX.confetti(-1, 1.5, 0, 36, 2.5, 8); }
}

/* ---------- 設定・メニュー ---------- */
/* 設定の画面は js/ctl.js */
App.quality = q => { R.quality = q; U.store.set('q', q); R.scale = q === 'lo' ? .9 : Math.min(window.devicePixelRatio || 1, q === 'hi' ? 2.5 : 2); R.maxScale = Math.min(window.devicePixelRatio || 1, 2); R.setShadowSize(q === 'lo' ? 512 : q === 'hi' ? 2048 : L.touch ? 1024 : 2048); R.resize(); };
App.menu = () => {
  const g = M.cur; if (!g) return; if (!N.online) { App.paused = App.paused || N.now(); I.block = true; } if (g.def.flow) { if (g.def.menu) g.def.menu(); else App.sugoMenu(); return; } const d = g.def, h = isHost();
  App.modal(awn(d) + '<div class="in" style="--c1:' + d.cols[0] + '"><h3>' + d.n + '</h3><ul class="rules">' + [howOf(d, g.cfg.opt).w[g.team ? 1 : 0]].concat(howOf(d, g.cfg.opt).s.map(r => g.team && r[2] ? r[2] : r[1])).map(t => '<li>' + t + '</li>').join('') + '</ul><div class="mbtn"><button class="btn red" id="mC">つづける</button><button class="btn" id="mS">設定</button>' + (h ? g.cfg.cup ? '<button class="btn" id="mU">' + (g.cfg.cup.sg ? 'すごろくの メニュー' : '大会メニュー') + '</button>' : '<button class="btn" id="mL">' + (d.card ? 'やめて ロビーへ' : 'この種目をやめて屋台へ') + '</button>' : '') + (N.online ? '<button class="btn" id="mQ">パーティーをぬける</button>' : '') + '</div></div>');
  $('mC').onclick = App.closeModal; $('mS').onclick = () => { App.setBack = App.menu; App.settings(); }; if ($('mL')) $('mL').onclick = () => { App.closeModal(); App.toLobby(); }; if ($('mU')) $('mU').onclick = () => { A.play('ui'); if (g.cfg.cup.sg) App.sugoMenu(); else App.cupMenu(); }; if ($('mQ')) $('mQ').onclick = () => { App.closeModal(); quit(); };
};
App.quit = () => quit();
function quit() { M.stop(); N.leave(); App.g = null; App.show('title'); }

/* ---------- 参加・作成 ---------- */
function hello() { App.prof.nm = $('nm').value.trim().slice(0, 8); U.store.set('nm', App.prof.nm); U.store.set('sp', App.prof.sp); App.hops = [0, 0, 0, 0]; }
async function make() { hello(); A.unlock(); A.play('ok'); wait('パーティーを作っています…'); try { await N.create(prof()); App.closeModal(); App.show('lobby'); } catch (e) { N.leave(true); fail(e); } }
function wait(t) { App.modal(awn({ cols: ['#ffc21a', '#ffffff'] }) + '<div class="in"><h3>' + t + '</h3><p style="padding:.6rem 0 1.4rem">少しだけまってね</p></div>'); App.sticky = true; }
function fail(e) { console.warn('net', e); A.play('ng'); App.sticky = false; App.modal(awn({ cols: ['#e5352d', '#ffffff'] }) + X + '<div class="in"><h3>つながりませんでした</h3><p style="margin:.8rem 0">' + U.esc(N.explain(e)) + '</p></div><div class="foot"><button class="btn sm" id="fO">ひとりで遊ぶ</button><button class="btn sm red" id="fC">もどる</button></div>'); $('fC').onclick = App.closeModal; $('fO').onclick = () => { App.closeModal(); solo(); }; }
let joinT = 0; /* 参加の途中で やめたかどうか */
async function joinGo(c, ng) { const my = ++joinT; try { await N.join(c, prof()); if (my !== joinT) { /* 待っているあいだに 閉じた・一人で始めた */ N.leave(); return; } App.closeModal(); if (App.scr !== 'game' && App.scr !== 'result') App.show('lobby'); } catch (e) { if (my !== joinT) return; N.leave(true); console.warn('net', e); ng(N.explain(e)); A.play('ng'); } }
/* さっきまで いたパーティーが まだ あれば、1回 押すだけで もどれる(ページが 閉じてしまった・電池が切れた など) */
App.backAsk = async q => {
  let r = null; try { r = await N.peek(q.c); } catch (e) { return; } const on = r ? r.m.filter(Boolean) : []; if (!on.length) { N.forget(); return; } if (App.scr !== 'title' || N.online || !$('modal').hidden) return;
  if (hiddenGame(r.g?.id) && r.g.st !== 'lobby') return;
  const g = r.g || {}, sg = g.id === 'sugo' || (g.cup && g.cup.sg), d = g.st !== 'lobby' && TW.GAMES[g.id], now = sg ? 'いま <b>すごろく</b>で 遊んでいます。コインも アイテムも そのままで、つづきに 入れます' : g.cup ? 'いま <b>大会</b>の とちゅうです。点も そのままで、つづきに 入れます' : g.st === 'play' && d ? 'いま <b>' + d.n + '</b>で 遊んでいます。とちゅうから 参加できます' : 'いま みんな ロビーに います';
  App.modal(awn({ cols: ['#2672ff', '#ffffff'] }) + '<div class="in"><h3 class="ka">さっきの パーティーに もどる？</h3><p class="rjn"><b>' + q.c + '</b><span>' + on.map(m => '<i>' + (Mo.SP[m.sp] || Mo.SP[0]).e + '</i>' + U.esc(m.nm)).join('　') + '</span></p><p style="margin:.6rem 0 1rem">' + now + '</p><p class="err" id="cE"></p></div><div class="foot"><button class="btn sm" id="cN">もどらない</button><button class="btn red" id="cG">もどる</button></div>');
  $('cN').onclick = () => { A.play('back'); joinT++; N.forget(); App.closeModal(); }; $('cG').onclick = () => { hello(); A.unlock(); A.play('ok'); $('cG').disabled = true; $('cE').textContent = 'つないでいます…'; joinGo(q.c, t => { if ($('cG')) { $('cG').disabled = false; $('cE').textContent = t; } }); };
};
App.joinModal = (code = '') => {
  hello(); A.unlock(); const m = App.modal(awn({ cols: ['#2672ff', '#ffffff'] }) + X + '<div class="in"><h3>コードで参加</h3><p style="margin:.4rem 0 .8rem">友だちの画面に出ている5けたの数字を入れてね</p><input class="codein" id="cd" inputmode="numeric" pattern="[0-9]*" maxlength="5" autocomplete="off" aria-label="パーティーコード" value="' + U.esc(code) + '"><p class="err" id="cE"></p></div><div class="foot"><button class="btn red" id="cG">参加する</button></div>');
  const go = () => { const c = $('cd').value.replace(/[０-９]/g, x => String.fromCharCode(x.charCodeAt(0) - 65248)).replace(/\D/g, ''); if (c.length !== 5) { $('cE').textContent = '5けたの数字を入れてください'; A.play('ng'); return; } $('cG').disabled = true; $('cE').textContent = 'つないでいます…'; $('cd').blur(); joinGo(c, t => { if ($('cG')) { $('cG').disabled = false; $('cE').textContent = t; } }); };
  $('cd').oninput = () => { $('cd').value = $('cd').value.replace(/[０-９]/g, x => String.fromCharCode(x.charCodeAt(0)-65248)).replace(/[^0-9]/g,'').slice(0,5); $('cE').textContent=''; }; $('cG').onclick = go; $('cd').onkeydown = e => { if (e.key === 'Enter') go(); }; if (!code) setTimeout(() => $('cd') && $('cd').focus(), 60); return m;
};
function solo() { joinT++; hello(); if (N.online) N.leave(); A.unlock(); A.play('ok'); App.g = App.newG(); App.show('lobby'); }

/* ロビーの キャラの ふきだし */
App.bubL = (k, t, ms) => { if (App.bubs[k]) App.bubs[k].remove(); const b = document.createElement('div'); b.className = 'bub'; b.textContent = t; b.style.animationDuration = ms + 'ms'; $('labels').appendChild(b); App.bubs[k] = b; App.hops[k] = .9; setTimeout(() => { b.remove(); if (App.bubs[k] === b) App.bubs[k] = null; }, ms); };
N.cb = {
  mem: () => { if (App.scr === 'lobby') { App.lobby(); if (HW.on) ruleDraw(); } }, host: () => { if (App.scr === 'lobby') { App.lobby(); if (App.g) { follow(App.g); if (HW.on) { HW.key = ''; ruleDraw(); } } } if (App.scr === 'result' && App.g && App.g.st === 'result') result(App.g); if (N.isHost() && N.mem.filter(Boolean).length) App.toast('あなたがリーダーになりました'); }, g: g => App.onG(g),
  come: (k, m) => { const g = App.g; App.toast(m.nm + (g && g.hn && g.hn[k] === m.nm && (g.st !== 'lobby' || g.cup) ? ' が もどってきた！' : ' が来ました')); A.play('coin'); App.hops[k] = 1.2; }, gone: (k, m) => { App.toast(m.nm + ' がぬけました' + (App.g && App.g.st === 'play' && App.g.pl[k] ? '（CPUが つづけます）' : '')); A.play('drop'); },
  emote: (k, i) => { const t = STAMPS[i - 1]; if (!t) return; A.play('pop'); if (App.scr === 'lobby') App.bubL(k, t, 2200); else if (App.scr === 'game' && M.cur && M.cur.bub) M.cur.bub(k, t); else if (N.mem[k]) App.toast(N.mem[k].nm + '「' + t + '」', 1600); },
  conn: c => { App.toast(c ? 'つながりました' : '通信が切れました。つなぎ直しています…', c ? 1500 : 5000); }, lost: w => { M.stop(); App.closeModal(); App.g = null; App.show('title'); App.toast(w === 'full' ? 'パーティーが満員になっていました' : 'パーティーから外れました', 4000); }, err: e => { App.toast(N.explain(e), 5000); }
};

/* ---------- 毎フレーム ---------- */
let last = 0, errs = 0, chk = 0;
App.step = (dt, draw = true) => {
  if (TW.Chat) TW.Chat.tick(); if (TW.QS) TW.QS.tick(); if (App.minaTick) App.minaTick(); if (App.otoTick) App.otoTick(dt, draw); if (TW.Oto.Try && TW.Oto.Try.on) { N.tick(null); TW.Oto.Try.step(dt, draw); return; } if (App.hop > 0) App.hop = Math.max(0, App.hop - dt * 1.9); App.hops = App.hops.map(v => Math.max(0, v - dt));
  N.tick(M.cur && M.cur.onl ? M.cur : null); if (App.scr === 'game' && M.cur) { if (!App.paused) M.tick(dt); if (!M.cur) return; if (draw) { R.begin(App.paused ? 0 : dt); M.draw(App.paused ? 0 : dt); R.end(); } }
  else if (HW.on && App.scr === 'lobby') { ruleTick(dt); D.step(dt, draw); }
  else if (draw && App.scr) { const g = App.g; if (App.scr === 'result' && !(g && g.res)) return; R.begin(dt); TW.Scene.draw(App.scr, dt, App.scr === 'title' ? { sp: App.prof.sp, hop: App.hop } : App.scr === 'lobby' ? { slots: App.slots(), crown: App.crown(), tot: g && g.tot.some(Boolean) ? g.tot : null } : (App.resO = App.resO && App.resO.g === g ? App.resO : { g })); R.end(); }
};
function frame(ts) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (ts - last) / 1000 || .016); last = ts; if (ts > chk) { chk = ts + 400; L.check(); } if (App.manual) return;
  R.autoQuality(dt * 1000); /* 解像度を変えると画面が一度消えるので、必ず描く前に */
  try { App.step(dt); errs = Math.max(0, errs - .02); } catch (e) { console.error(e); App.lastErr = e; if (++errs > 40) { errs = 0; App.toast('うまく動かなかったので、ロビーにもどります'); if (App.scr === 'game') { M.stop(); if (isHost()) App.toLobby(); } } }
}
function boot() {
  L.on(() => { if (R.gl) R.resize(); if (HW.on) { ruleFoot(); fitV($('howto')); requestAnimationFrame(() => { if (HW.on) fitV($('howto')); }); } if (M.cur && App.scr === 'game' && $('card').hidden) I.relay(); }); L.apply(); window.addEventListener('resize', L.apply); window.addEventListener('orientationchange', () => { setTimeout(L.apply, 80); setTimeout(L.apply, 400); });
  if (!R.init($('gl'))) { $('boot').innerHTML = '<p>この端末(ブラウザ)では3D表示が使えないため遊べません。<br>新しい Safari か Chrome でひらいてください。</p>'; return; }
  App.quality(U.store.get('q', 'auto')); I.init(); if (document.fonts && document.fonts.ready) { document.fonts.ready.then(() => R.refreshText()); try { document.fonts.load('20px "Potta One"', 'てんやわ').then(() => R.refreshText()).catch(() => {}); } catch (e) { /* */ } }
  $('spL').onclick = () => pick(-1); $('spR').onclick = () => pick(1); $('spB').onclick = $('bSpL').onclick = () => { A.unlock(); A.play('ui'); App.spModal(); }; $('nm').onchange = hello; $('bMake').onclick = make; $('bJoin').onclick = () => { A.play('ui'); App.joinModal(); }; $('bSolo').onclick = solo; $('bSetT').onclick = $('bSetL').onclick = () => { A.unlock(); A.play('ui'); App.setBack = null; App.settings(); }; $('bLeave').onclick = () => { A.play('back'); quit(); }; $('menuBtn').onclick = () => { A.play('ui'); App.menu(); };
  document.addEventListener('pointerdown', A.unlock, { passive: true }); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault()); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!N.online && App.scr === 'game' && M.cur && !App.paused && !App.manual) App.menu(); } else if (App.scr === 'game') wake(); });
  document.addEventListener('keydown', e => { if (e.code === 'Escape' && TW.Chat && TW.Chat.on) { TW.Chat.close(); return; } if (e.code === 'Escape') { if (!$('modal').hidden) { if (!App.sticky) App.closeModal(); } else if (HW.on) { const x = $('howto').querySelector('.x'); if (x) x.click(); } else if (App.scr === 'game') { const g = TW.Match.cur; if (!(g && g.esc && g.esc())) App.menu(); } } if (e.code === 'Enter' && HW.on && $('modal').hidden && !(document.activeElement && document.activeElement.tagName === 'BUTTON' && document.activeElement.id !== 'bGo')) { const b = $('bGo') || $('hO'); if (b && !b.disabled) b.click(); } });
  App.show('title'); requestAnimationFrame(frame); setTimeout(() => $('boot').classList.add('off'), 250);
  const q = /[?&]r=(\d{5})/.exec(location.search), past = N.past(); if (q) { App.joinModal(q[1]); try { history.replaceState(null, '', location.pathname); } catch (e) { /* */ } } else if (past && N.configured()) App.backAsk(past);
  try { localStorage.removeItem('tw_sgs'); } catch (e) { /* むかしの「つづきから」の記録は もう 使わない */ }
  if (N.configured()) setTimeout(() => N.load().catch(() => {}), 1200);
}
boot();
})();
