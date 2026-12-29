/* util.js — 計算の小道具と画面レイアウト */
(function () {
'use strict';
const TW = window.TW = window.TW || {};
TW.VERSION = '3.24.3';
const U = TW.U = {};
U.TAU = Math.PI * 2;
U.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
U.lerp = (a, b, t) => a + (b - a) * t;
U.damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
U.smooth = (a, b, x) => { x = U.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
U.wrap = a => { a = (a + Math.PI) % U.TAU; if (a < 0) a += U.TAU; return a - Math.PI; };
U.angDamp = (a, b, k, dt) => a + U.wrap(b - a) * (1 - Math.exp(-k * dt));
U.q = v => Math.round(v * 100) / 100;
U.q3 = v => Math.round(v * 1000) / 1000;
U.easeOut = t => 1 - (1 - t) * (1 - t);
U.backOut = t => { const c = 1.70158; t -= 1; return 1 + (c + 1) * t * t * t + c * t * t; };
/* シード付き乱数。全員の端末で同じ並びになる */
U.rng = seed => {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = n => Math.floor(f() * n);
  f.range = (a, b) => a + (b - a) * f();
  f.pick = a => a[f.int(a.length)];
  f.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = f.int(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  return f;
};
U.hash = (a, b) => { let h = Math.imul((a | 0) + 374761393, 668265263) ^ Math.imul((b | 0) + 1274126177, 461845907); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
U.r = Math.random;
U.rr = (a, b) => a + (b - a) * Math.random();
U.pick = a => a[Math.floor(Math.random() * a.length)];
U.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
U.store = {
  get(k, d) { try { const v = localStorage.getItem('tw_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('tw_' + k, JSON.stringify(v)); } catch (e) { /* 保存できない環境でも遊べる */ } }
};
U.sess = {
  get(k) { try { return sessionStorage.getItem('tw_' + k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem('tw_' + k, v); } catch (e) { /* なくても動く */ } }
};

/* ------------------------------------------------------------------ *
 * 画面レイアウト
 * 横画面の種目は、スマホが縦向き(回転ロック中)でも画面ごと90度回して描く。
 * 1rem をスマホ基準で約10pxにして、PCでは同じ比率のまま拡大する。
 * ------------------------------------------------------------------ */
const L = TW.Layout = { w: 844, h: 390, rot: false, want: 'any', touch: false, rem: 10, port: false, cbs: [] };
/* mob=スマホ・タブレット。さわれる画面の ノートパソコンは マウスとキーボードがあるので パソコンとして始める(画面にさわったら 指の操作にかわる) */
const mq = q => !!(window.matchMedia && matchMedia(q).matches), tp = navigator.maxTouchPoints || 0;
L.mob = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && tp > 1);
L.touch = L.mob || mq('(pointer: coarse)') || (tp > 0 && !mq('(pointer: fine)'));
/* キーボードで 文字を打てる機械か */
L.kb = () => !L.touch || (!L.mob && mq('(any-pointer: fine)'));
L.on = f => L.cbs.push(f);
L.setWant = w => { if (L.want !== w) { L.want = w; L.apply(); } };
/* 向きを変えた直後は、大きさの知らせが おくれたり 来なかったりする端末がある。ときどき 自分でも確かめる */
L.check = () => { if (window.innerWidth !== L.vw || window.innerHeight !== L.vh) L.apply(); };
let pb = null; const inset = rot => { if (!pb) { if (!document.body) return [0, 0, 0, 0]; pb = document.createElement('div'); pb.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:var(--it) var(--ir) var(--ib) var(--il)'; document.body.appendChild(pb); } const c = getComputedStyle(pb), v = ['Top', 'Right', 'Bottom', 'Left'].map(k => parseFloat(c['padding' + k]) || 0); return rot ? [v[1], v[2], v[3], v[0]] : v; };
/* hold=文字を 打っている間。スマホのキーボードで たてが ちぢんだだけなら、ならびを かえない(打っている らんが とばない) */
L.apply = () => {
  if (L.hold && L.mob && window.innerWidth === L.vw && window.innerHeight < L.vh) return; const vw = L.vw = window.innerWidth, vh = L.vh = window.innerHeight, de = document.documentElement, st = de.style;
  const rot = L.touch && L.want === 'land' && vh > vw * 1.05;
  const W = rot ? vh : vw, HH = rot ? vw : vh, P = HH > W * 1.05; L.rot = rot; L.rport = P;
  const rem = P ? Math.min(W / 39, HH / 66) : Math.min(W / 80, HH / 36);
  L.rem = U.clamp(rem, 7.4, 30);
  /* 切り欠き・角の丸みで 使えない はば(px)。[上, 右, 下, 左] は 今の向きに 合わせる */
  L.ins = inset(rot);
  /* ルール説明の映像を流しているあいだは、種目には「横長の小さな画面」に見せる */
  if (L.demo) { L.w = Math.round(L.demo.w * L.rem); L.h = Math.round(L.demo.h * L.rem); L.port = false; } else { L.w = W; L.h = HH; L.port = P; }
  st.fontSize = L.rem.toFixed(3) + 'px';
  const app = document.getElementById('app');
  if (app) {
    app.style.width = W + 'px'; app.style.height = HH + 'px'; app.style.setProperty('--aw', W + 'px'); app.style.setProperty('--nk', U.clamp((W - L.ins[1] - L.ins[3]) / L.rem / 80, .8, 1).toFixed(3));
    app.style.transform = rot ? 'translateX(' + vw + 'px) rotate(90deg)' : '';
    app.classList.toggle('port', L.port); app.classList.toggle('land', !L.port); app.classList.toggle('rport', P); app.classList.toggle('rland', !P); app.classList.toggle('rot', rot);
    app.classList.toggle('touch', L.touch); app.classList.toggle('mouse', !L.touch);
  }
  L.cbs.forEach(f => f());
};
/* 画面座標 → ゲーム内座標(回転中は変換する) */
L.pt = e => L.rot ? { x: e.clientY, y: L.vw - e.clientX } : { x: e.clientX, y: e.clientY };
/* 部品 el の中の どこをさわったか(左上 0,0 〜 右下 1,1)。まん中寄せの transform や 画面の回転があっても 正しい */
L.inn = (el, e) => { const r = el.getBoundingClientRect(); return L.rot ? [(e.clientY - r.top) / r.height, (r.right - e.clientX) / r.width] : [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
})();
