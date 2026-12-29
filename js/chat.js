/* chat.js — チャット。パーティーのとき、チャット を押すと いつでも ことばを 送れる
 *  スマホ・タブレット: ゲームと 同じ ひらがなのキー   パソコン: 入力らんに 手打ち(T キーで 開く)
 *  送るのは net.js の N.chat。とどいた言葉は 名前つきで しばらく出て、キャラが 見えていれば ふきだしも 出す */
(function () {
'use strict';
const TW = window.TW, { U, Net: N, Audio: A, Layout: L, Input: I, Mo, HUD: H, Match: M } = TW, App = TW.App, esc = U.esc, MAX = 30, LIVE = 9000;
const app = document.getElementById('app'), mk = (id, tag = 'div') => { const e = document.createElement(tag); e.id = id; app.appendChild(e); return e; };
const C = TW.Chat = { on: false, hist: [], un: 0 }, log = mk('chLog'), btn = mk('chBtn', 'button'), box = mk('chat');
btn.innerHTML = TW.Art.icon('chat') + '<b>チャット</b><i></i>'; btn.setAttribute('aria-label', 'チャット'); btn.hidden = box.hidden = true;
/* 打たなくても 1回で 送れる ことば */
const QK = ['いいね！', 'ありがとう', 'すごい！', 'まって！', 'ごめんね', 'たすけて！', 'こっち！', 'がんばれ！', 'もう一回！', 'おつかれ！', 'くやしい', 'わらった'];
/* 答えや ボタンが 左に あって、みんなの顔が いつも 見えているゲームでは、ふきだしだけ 出す */
const NOL = ['quiz', 'haya', 'flag', 'taiko', 'oto'];
let kn = null, inp = null, at = '', sz = '', lines = [];
const col = k => { const g = App.g; return g && g.pl && g.pl[k] && App.scr !== 'lobby' ? TW.colOf(g, k) : TW.FFA[k]; };
/* 走ったり ねらったりする ゲームの さいちゅう。送ったら すぐ 閉じて、ゲームに もどす */
const busy = () => App.scr === 'game' && M.cur && !M.cur.def.card && M.cur.def.flow !== 1;
/* いまの画面に 合わせた 場所の名前 */
const where = () => { if (!N.online || App.scr === 'title' || !App.scr) return ''; if (App.hw && App.hw.on) return 'h'; if (App.scr === 'lobby') return 'l'; if (App.scr === 'result') return 'r'; if (App.scr !== 'game' || !M.cur) return ''; const d = M.cur.def; return d.card ? 'c' : d.flow === 1 ? 's' : 'g'; };
const send = t => { t = String(t).trim(); if (!t) { A.play('ng'); return; } if (performance.now() - (C.st || 0) < 500) return; C.st = performance.now(); A.play('ok'); N.chat(t); if (busy()) C.close(); };
function build() {
  const pc = L.kb(); sz = pc ? 'p' : L.rport ? 'v' : 'w'; kn = inp = null; box.className = 'm-' + sz; app.classList.toggle('chw', sz === 'w');
  box.innerHTML = '<header><b>チャット</b><button class="x" aria-label="閉じる">✕</button></header><div class="ch-h"></div><div class="ch-q">' + QK.map(t => '<button>' + t + '</button>').join('') + '</div>' + (pc ? '<div class="ch-i"><input type="text" lang="ja" maxlength="' + MAX + '" autocomplete="off" spellcheck="false" placeholder="打って Enter" aria-label="メッセージ"><button class="btn red">送信</button></div>' : '<div class="kn on"></div>');
  box.querySelector('.x').onclick = () => { A.play('back'); C.close(); }; box.querySelectorAll('.ch-q button').forEach(b => { b.onclick = () => send(b.textContent); });
  if (pc) { inp = box.querySelector('input'); const go = () => { const v = inp.value; if (!v.trim()) { A.play('ng'); return; } inp.value = ''; send(v); if (C.on && inp) inp.focus({ preventScroll: true }); }; box.querySelector('.ch-i button').onclick = go; for (const n of ['keydown', 'keyup', 'keypress']) inp.addEventListener(n, e => { e.stopPropagation(); if (n !== 'keydown' || e.isComposing || e.keyCode === 229) return; if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) go(); } else if (e.key === 'Escape') { e.preventDefault(); C.close(); } }); inp.addEventListener('focus', () => { I.keys = {}; }); setTimeout(() => inp && inp.focus({ preventScroll: true }), 30); }
  else kn = new TW.Pen.Kana(box.querySelector('.kn'), { max: MAX, ok: '送信', ph: 'メッセージ', sym: 1, go: send }); hist();
}
const line = m => '<i>' + (Mo.SP[m.sp] || Mo.SP[0]).e + '</i><b>' + esc(m.nm) + '</b><span>' + esc(m.t) + '</span>';
function hist() { const e = box.querySelector('.ch-h'); if (!e) return; e.innerHTML = C.hist.length ? C.hist.slice(-20).map(m => '<p style="--c:' + m.c + '"' + (m.k === N.slot ? ' class="me"' : '') + '>' + line(m) + '</p>').join('') : '<p class="no">まだ なにも ないよ</p>'; e.scrollTop = e.scrollHeight; }
C.open = () => { if (C.on || !where()) return; C.on = true; C.un = 0; A.unlock(); A.play('ui'); build(); box.hidden = false; app.classList.add('chon'); badge(); };
C.close = () => { if (!C.on) return; C.on = false; box.hidden = true; box.innerHTML = ''; kn = inp = null; app.classList.remove('chon'); };
/* チャット は ゲーム中と 結果では このボタン、ロビーと 説明では それぞれの画面の中([data-chat]) */
const tog = () => { if (C.on) { A.play('back'); C.close(); } else C.open(); }; btn.onclick = tog; app.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-chat]'); if (b) tog(); });
const badge = C.badge = () => { const t = C.un ? (C.un > 9 ? '9+' : C.un) : ''; for (const e of [btn, ...app.querySelectorAll('[data-chat]')]) { const i = e.querySelector('i'); if (i && i.textContent !== String(t)) i.textContent = t; } };
/* とどいた(自分の分も ここへ来る) */
C.add = (k, t) => {
  const m = N.mem[k]; if (!m || !t) return; if (App.scr === 'game' && M.cur && M.cur.noHear && M.cur.noHear(k)) return; /* 宇宙船の うらぎり者: ねむっている人の声 */ const q = { k, t, nm: m.nm, sp: m.sp, c: col(k), at: performance.now() }; C.hist.push(q); if (C.hist.length > 40) C.hist.shift(); if (k !== N.slot) A.play('pop'); if (!C.on && k !== N.slot) { C.un++; badge(); } hist();
  const e = document.createElement('div'); e.style.setProperty('--c', q.c); e.innerHTML = line(q); log.appendChild(e); lines.push([e, q.at]); while (lines.length > 4) lines.shift()[0].remove();
  if (App.scr === 'lobby') App.hops[k] = .9; else if (App.scr === 'game' && M.cur) { if (M.cur.def.card || M.cur.def.flow === 1) { if (M.cur.bub) M.cur.bub(k, t, 3600); } else if (!M.cur.def.nosay) H.say(k, t); }
};
/* 毎フレーム(app.step から) */
C.tick = () => {
  const w = where(), id = w === 'g' || (w === 'c' && M.cur.def.id === 'mina') ? M.cur.def.id : ''; if (w + id !== at) { at = w + id; btn.hidden = !w || 'cslh'.includes(w); btn.className = 'at-' + w + (id ? ' g-' + id : ''); log.className = 'at-' + w + (id ? ' g-' + id : '') + (NOL.includes(id) ? ' nol' : ''); if (!w) { C.close(); C.hist = []; C.un = 0; badge(); lines.forEach(q => q[0].remove()); lines = []; } }
  app.classList.toggle('chb', w === 'g'); if (C.on) { if (sz !== (L.kb() ? 'p' : L.rport ? 'v' : 'w')) build(); if (kn) kn.tick(); } if (lines.length && performance.now() - lines[0][1] > LIVE) lines.shift()[0].remove();
};
N.cb.chat = C.add;
document.addEventListener('keydown', e => { if (e.code !== 'KeyT' || C.on || !where() || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || Object.values(I.km).includes('KeyT') || !document.getElementById('modal').hidden) return; const a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return; e.preventDefault(); C.open(); });
})();
