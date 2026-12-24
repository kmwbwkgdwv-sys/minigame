/* input.js — タッチ(仮想スティック)・キーボード・マウス・ゲームパッド */
(function () {
'use strict';
const TW = window.TW, U = TW.U, L = TW.Layout;
const I = TW.Input = { layout: 'none', x: 0, y: 0, ax: 0, ay: 0, fire: false, a: false, b: false, c: false, ap: false, bp: false, cp: false, mouse: { x: 0, y: 0, down: false, moved: 0 }, keys: {}, onKey: null, onTap: null, onPtr: null, block: false };
const $ = id => document.getElementById(id);
const st = { id: null, bx: 0, by: 0, x: 0, y: 0 }, am = { id: null, bx: 0, by: 0, x: 0, y: 0 };
let ta = false, tb = false, tc = false;
const RAD = () => L.rem * 5.4;

I.set = (layout, la, lb, lc) => {
  /* 画面の大きさや向きが変わっただけなら、押している指をそのまま使いつづける(ここでリセットすると、指を置き直すまで動けなくなる) */
  const lb0 = I.lab; if (I.layout === layout && lb0 && lb0[0] === la && lb0[1] === lb && lb0[2] === lc) { relay(); return; }
  /* とちゅうで 役が変わって ボタンの名前だけ変わるときも、スティックの指は はなさない */
  const keep = I.layout === layout; I.layout = layout; I.hasC = !!lc; if (keep) { ta = tb = tc = false; I.ap = I.bp = I.cp = false; } else I.reset();
  const pad = $('pad'); if (!pad) return; pad.className = 'pad-' + layout;
  [['btnA', la], ['btnB', lb], ['btnC', lc]].forEach(([k, t]) => { const e = $(k); e.style.display = t ? '' : 'none'; if (t) e.querySelector('b').textContent = t; }); I.lab = [la, lb, lc];
  $('stick').style.display = layout === 'stick' || layout === 'twin' ? '' : 'none'; $('aim').style.display = layout === 'twin' || layout === 'aim' ? '' : 'none';
  if (keep) relay(); else { hint(); pose($('stick'), st, true); pose($('aim'), am, true); }
};
function hint() { [['btnA', 'A', 'スペース'], ['btnB', 'B', 'Kキー'], ['btnC', 'C', 'Lキー']].forEach(([k, t, m]) => { $(k).querySelector('i').textContent = L.touch ? t : m; }); }
/* 向きや大きさが変わった: 今の傾きのまま、つぎに指が動いた所を 新しい中心にする */
function relay() { hint(); for (const [s, k] of [[st, 'stick'], [am, 'aim']]) { s.re = s.id !== null; pose($(k), s, s.id === null); } }
I.relay = relay;
I.reset = () => { lost(); st.id = am.id = null; st.x = st.y = am.x = am.y = 0; ta = tb = tc = false; I.ap = I.bp = I.cp = false; I.keys = {}; I.mouse.down = false; ['btnA', 'btnB', 'btnC'].forEach(k => $(k) && $(k).classList.remove('on')); };
function pose(el, s, home) { if (!el) return; if (home || s.id === null) { el.style.left = ''; el.style.top = ''; el.classList.remove('on'); } else { el.style.left = s.bx + 'px'; el.style.top = s.by + 'px'; el.classList.add('on'); } el.firstElementChild.style.transform = 'translate(' + (s.x * RAD() * .62).toFixed(1) + 'px,' + (-s.y * RAD() * .62).toFixed(1) + 'px)'; }
function mv(s, p) { if (s.re) { s.re = false; s.bx = p.x - s.x * RAD(); s.by = p.y + s.y * RAD(); } let dx = (p.x - s.bx) / RAD(), dy = (p.y - s.by) / RAD(); const l = Math.hypot(dx, dy); if (l > 1) { /* 指が離れたら台座がついてくる */ s.bx += (dx - dx / l) * RAD(); s.by += (dy - dy / l) * RAD(); dx /= l; dy /= l; } s.x = l < .13 ? 0 : dx; s.y = l < .13 ? 0 : -dy; }

/* 種目が自分で受けとった指(ゴルフ・カードの机など)。見失ったら「はなした」と伝える */
const own = new Map();
function lost(but) { for (const [id, p] of [...own]) { if (id === but) continue; own.delete(id); if (I.onPtr) I.onPtr('up', p, { pointerId: id, pointerType: 'touch', type: 'pointercancel', button: 0, timeStamp: performance.now() }); } }
/* 画面にふれている指が1本もない(はず)ときに、残っている指の情報を片づける */
function clean(but) { lost(but); for (const [s, k] of [[st, 'stick'], [am, 'aim']]) if (s.id !== null && s.id !== but) { s.id = null; s.x = s.y = 0; pose($(k), s); } if (ta || tb || tc) { ta = tb = tc = false; ['btnA', 'btnB', 'btnC'].forEach(k => $(k).classList.remove('on')); } }
/* この指を スティックにする */
function grab(s, k, e, p) { s.id = e.pointerId; s.bx = p.x; s.by = p.y; s.x = s.y = 0; s.re = false; pose($(k), s); }
const zone = p => I.layout === 'stick' ? (p.x > L.w * .62 ? '' : 's') : I.layout === 'twin' ? (p.x < L.w * .5 ? 's' : 'a') : I.layout === 'aim' ? 'a' : '';

I.init = () => {
  const T = $('touch');
  window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && e.isPrimary) clean(e.pointerId); }, true);
  const fin = e => { if (!e.touches.length) clean(); }; window.addEventListener('touchend', fin, { passive: true }); window.addEventListener('touchcancel', fin, { passive: true });
  T.addEventListener('pointerdown', e => {
    const p = L.pt(e); TW.Audio.unlock(); if (I.block) return;
    if (I.onPtr && I.onPtr('down', p, e)) { if (e.pointerType !== 'mouse') own.set(e.pointerId, p); try { T.setPointerCapture(e.pointerId); } catch (x) { /* */ } return; }
    if (e.pointerType === 'mouse') { I.mouse.x = p.x; I.mouse.y = p.y; if (e.button === 0) { I.mouse.down = true; if (I.onTap) I.onTap(p); } return; }
    if (!L.touch) { L.touch = true; L.apply(); I.set(I.layout, ...(I.lab || [])); }
    if (I.onTap) I.onTap(p);
    /* 新しくふれた指を いつも優先する。前の指が どこかで消えていても、かならず動かせる */
    const z = zone(p); if (!z) return; if (z === 's') grab(st, 'stick', e, p); else grab(am, 'aim', e, p);
    try { T.setPointerCapture(e.pointerId); } catch (x) { /* */ }
  });
  T.addEventListener('pointermove', e => {
    const p = L.pt(e); if (own.has(e.pointerId)) own.set(e.pointerId, p); if (I.onPtr && I.onPtr('move', p, e)) return;
    if (e.pointerType === 'mouse') { I.mouse.x = p.x; I.mouse.y = p.y; I.mouse.moved = performance.now(); return; }
    if (e.pointerId === st.id) { mv(st, p); pose($('stick'), st); } else if (e.pointerId === am.id) { mv(am, p); pose($('aim'), am); }
    else if (!I.block && !own.has(e.pointerId)) { /* はじまる前から 置いてあった指も、動かせば つかめる */ const z = zone(p); if (z === 's' && st.id === null) grab(st, 'stick', e, p); else if (z === 'a' && am.id === null) grab(am, 'aim', e, p); }
  });
  const up = e => { own.delete(e.pointerId); if (I.onPtr) I.onPtr('up', L.pt(e), e); if (e.pointerType === 'mouse') I.mouse.down = false; if (e.pointerId === st.id) { st.id = null; st.x = st.y = 0; pose($('stick'), st); } if (e.pointerId === am.id) { am.id = null; am.x = am.y = 0; pose($('aim'), am); } };
  T.addEventListener('pointerup', up); T.addEventListener('pointercancel', up);
  T.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); T.addEventListener('contextmenu', e => e.preventDefault());
  [['btnA', 'a'], ['btnB', 'b'], ['btnC', 'c']].forEach(([id, k]) => {
    const el = $(id); const dn = e => { e.preventDefault(); e.stopPropagation(); TW.Audio.unlock(); if (I.block) return; if (k === 'a') { ta = true; I.ap = true; } else if (k === 'b') { tb = true; I.bp = true; } else { tc = true; I.cp = true; } el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch (x) { /* */ } }, off = () => { if (k === 'a') ta = false; else if (k === 'b') tb = false; else tc = false; el.classList.remove('on'); };
    el.addEventListener('pointerdown', dn); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off); el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  });
  window.addEventListener('keydown', e => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const c = e.code;
    if (I.layout !== 'none' && !I.demo && /^(Arrow|Space|Tab)/.test(c)) e.preventDefault();
    if (e.repeat) return; I.keys[c] = true; if (I.block) return;
    if (I.onKey && I.onKey(c)) return;
    if (c === 'Space' || c === 'KeyJ' || c === 'KeyZ' || c === 'Enter') I.ap = true; if (c === 'KeyK' || c === 'KeyX' || c === 'ShiftLeft' || c === 'ShiftRight') I.bp = true; if (c === 'KeyL' || c === 'KeyC') I.cp = true;
  });
  window.addEventListener('keyup', e => { I.keys[e.code] = false; }); window.addEventListener('blur', () => { I.keys = {}; });
};
let gpA = false, gpB = false, gpC = false;
/* 毎フレーム: すべての入力を1つの状態にまとめる */
I.poll = () => {
  const k = I.keys, arrows = I.layout !== 'twin' && I.layout !== 'aim'; let x = st.x, y = st.y, ax = am.x, ay = am.y, a = ta, b = tb, c = tc, fire = am.id !== null && Math.hypot(ax, ay) > .25;
  let kx = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), ky = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0); const rx = (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0), ry = (k.ArrowUp ? 1 : 0) - (k.ArrowDown ? 1 : 0);
  if (arrows) { kx += rx; ky += ry; } else if (rx || ry) { ax = rx; ay = ry; fire = true; }
  if (kx || ky) { const l = Math.hypot(kx, ky); x = kx / l; y = ky / l; }
  a = a || !!(k.Space || k.KeyJ || k.KeyZ); b = b || !!(k.KeyK || k.KeyX || k.ShiftLeft || k.ShiftRight); c = c || !!(k.KeyL || k.KeyC);
  const gs = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const g of gs) { if (!g || !g.connected) continue; const gx = g.axes[0] || 0, gy = g.axes[1] || 0; if (Math.hypot(gx, gy) > .25) { x = gx; y = -gy; } const hx = g.axes[2] || 0, hy = g.axes[3] || 0; if (Math.hypot(hx, hy) > .35) { ax = hx; ay = -hy; fire = true; } const gb = i => !!(g.buttons[i] && g.buttons[i].pressed), pa = gb(0), pb = gb(1) || (!I.hasC && gb(2)), pc = I.hasC && (gb(2) || gb(3)); if (pa && !gpA) I.ap = true; if (pb && !gpB) I.bp = true; if (pc && !gpC) I.cp = true; gpA = pa; gpB = pb; gpC = pc; a = a || gpA; b = b || gpB; c = c || gpC; break; }
  if (I.block) { x = y = ax = ay = 0; a = b = c = fire = false; I.ap = I.bp = I.cp = false; }
  I.x = x; I.y = y; I.ax = ax; I.ay = ay; I.a = a; I.b = b; I.c = c; I.fire = fire;
};
I.read = () => ({ x: I.x, y: I.y, ax: I.ax, ay: I.ay, fire: I.fire, a: I.a, b: I.b, c: I.c, ap: I.ap, bp: I.bp, cp: I.cp });
I.consume = () => { I.ap = I.bp = I.cp = false; };
})();
