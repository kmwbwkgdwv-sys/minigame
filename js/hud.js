/* hud.js — 試合中の表示(得点・時間・名札・お知らせ) */
(function () {
'use strict';
const TW = window.TW, U = TW.U, R = TW.R;
const H = TW.HUD = {}; const $ = id => document.getElementById(id);
const cache = {}; const set = (el, k, v) => { if (cache[k] !== v) { cache[k] = v; el.textContent = v; } };
let tags = [], lastChips = '', logN = 0, says = []; H.sayT = 0; /* ふきだしを これより 上には 出さない(px) */
H.show = on => { $('hud').style.display = on ? '' : 'none'; $('pad').style.display = on ? '' : 'none'; };
H.reset = () => { H.sayT = 0; $('chips').innerHTML = ''; lastChips = ''; $('mission').textContent = ''; $('mission').className = ''; $('log').innerHTML = ''; $('banner').className = ''; $('banner').innerHTML = ''; $('gameui').innerHTML = ''; $('gameui').className = ''; $('labels').innerHTML = ''; tags = []; says = []; TW.FX.clear(); for (const k in cache) delete cache[k]; $('timer').textContent = ''; $('timer').className = ''; $('teamsc').innerHTML = ''; $('bigcount').textContent = ''; $('bigcount').className = ''; };
H.timer = (s, warn = true) => { const v = s < 0 ? '' : String(Math.ceil(s)); if (cache.tm !== v) { cache.tm = v; const e = $('timer'); e.textContent = v; e.className = warn && s <= 10 && s > 0 ? 'hot' : ''; } };
H.team = (a, b) => { const v = a + '|' + b; if (cache.te !== v) { cache.te = v; const e = $('teamsc'); e.innerHTML = '<b style="--c:' + TW.TEAMC[0][0] + '">' + a + '</b><b style="--c:' + TW.TEAMC[1][0] + '">' + b + '</b>'; } };
H.timerText = v => { if (cache.tm !== v) { cache.tm = v; const e = $('timer'); e.textContent = v; e.className = 'txt'; } };
/* chips: [{slot,nm,e,col,sc,me,team}] */
H.chips = (list, team, cls) => {
  const key = list.map(c => c.nm + c.sc + c.col + c.e + (c.sub || '') + (c.off ? 1 : 0) + (c.me ? 'm' : '')).join('|') + team; if (key === lastChips) return; const old = $('chips').querySelectorAll('.chip b'); const prev = [...old].map(b => b.textContent); lastChips = key;
  const one = c => '<div class="chip' + (c.me ? ' me' : '') + (c.off ? ' off' : '') + '" style="--c:' + c.col + '"><i>' + c.e + '</i><span>' + U.esc(c.nm) + '</span><b' + (String(c.sc).length > 3 ? ' class="l4"' : '') + '>' + c.sc + '</b>' + (c.sub ? '<em>' + c.sub + '</em>' : '') + '</div>', hf = Math.ceil(list.length / 2);
  $('chips').className = (team ? 'team' : '') + (cls ? ' ' + cls : ''); $('chips').innerHTML = '<div class="cs">' + list.slice(0, hf).map(one).join('') + '</div><div class="cs">' + list.slice(hf).map(one).join('') + '</div>';
  $('chips').querySelectorAll('.chip b').forEach((b, i) => { if (prev[i] !== undefined && prev[i] !== b.textContent && !/位$/.test(b.textContent)) b.classList.add('bump'); });
};
H.mission = (t, cls = '') => { const e = $('mission'); if (cache.ms !== t) { cache.ms = t; e.textContent = t; } if (e.className !== cls) e.className = cls; };
let bt = 0;
H.banner = (t, cls = '', ms = 1400) => { const e = $('banner'); e.className = ''; void e.offsetWidth; e.innerHTML = '<span>' + U.esc(t) + '</span>'; e.className = 'on ' + cls; clearTimeout(bt); bt = setTimeout(() => { e.className = ''; }, ms); };
H.log = (t, col) => { const L = $('log'), d = document.createElement('div'); d.textContent = t; if (col) d.style.borderColor = col; L.appendChild(d); logN++; while (L.children.length > 3) L.firstChild.remove(); setTimeout(() => d.remove(), 3800); };
H.big = (t, cls = '') => { const e = $('bigcount'); if (cache.bg === t + cls) return; cache.bg = t + cls; e.className = ''; void e.offsetWidth; e.textContent = t; e.className = t ? 'on ' + cls : ''; };
/* チャットの ふきだし。名札の上に 出す(名札が 見えないときは 出ない) */
H.say = (i, t) => { const q = says[i]; if (q) q.el.remove(); const el = document.createElement('div'); el.className = 'chb1'; el.textContent = t; el.style.display = 'none'; $('labels').appendChild(el); says[i] = { el, t: performance.now() + 5200 }; };
/* 名札 */
H.tag = (i, x, y, z, nm, col, me, seat = null) => {
  let t = tags[i]; if (!t) { const el = document.createElement('div'); el.className = 'tag'; $('labels').appendChild(el); t = tags[i] = { el, nm: '', on: true }; }
  const key = nm + col + (me ? 'me' : '') + (seat ? '|' + seat.width + '|' + seat.points : '');
  if (t.nm !== key) {
    t.nm = key; t.el.textContent = nm; t.el.style.setProperty('--c', col); t.el.classList.toggle('me', !!me);
    t.el.classList.toggle('lobby-seat', !!seat);
    t.el.style.maxWidth = seat ? seat.width + 'px' : '';
    if (seat && seat.points != null) {
      const score = document.createElement('small'); score.textContent = seat.points + 'pt'; t.el.appendChild(score);
    }
  }
  const s = seat || R.project(x, y, z), on = s.ok && s.x > -80 && s.x < R.w + 80; if (on !== t.on) { t.on = on; t.el.style.display = on ? '' : 'none'; } if (on) t.el.style.transform = 'translate(' + s.x.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px) translate(-50%,-100%)'; t.live = true;
  const q = says[i]; if (q) { if (performance.now() > q.t) { q.el.remove(); says[i] = null; } else { q.el.style.setProperty('--c', col); q.el.style.display = on ? '' : 'none'; if (on) { /* 画面の はしで 切れないように する */ const hw = q.w || (q.w = q.el.offsetWidth / 2 + 7), hh = q.h || (q.h = q.el.offsetHeight + 7); q.el.style.transform = 'translate(' + U.clamp(s.x, Math.min(hw, R.w / 2), Math.max(R.w - hw, R.w / 2)).toFixed(1) + 'px,' + Math.max(hh + H.sayT, s.y - TW.Layout.rem * 2.6).toFixed(1) + 'px) translate(-50%,-100%)'; } } }
};
H.tagsEnd = () => { tags.forEach((t, i) => { if (!t) return; if (!t.live) { if (t.on) { t.on = false; t.el.style.display = 'none'; } if (says[i]) says[i].el.style.display = 'none'; } t.live = false; }); };
H.ui = (html, cls) => { const e = $('gameui'); e.innerHTML = html; e.className = cls || ''; return e; };
H.vib = p => { try { if (!TW.Audio.mute && navigator.vibrate) navigator.vibrate(p); } catch (e) { /* */ } };
})();
