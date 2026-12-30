/* input.js — タッチ(仮想スティック)・キーボード・マウス・ゲームパッド
 *  I.cfg = この端末だけの設定(感度・のぞくボタンの使い方)   I.lay = ボタンの配置(js/ctl.js の画面で変える)
 *  配置 {n:いつものゲーム, f:FPS} の中は 部品名:[右はしから数えるか, 横rem, 下からrem, 大きさ]。数字は 部品のまん中 */
(function () {
'use strict';
const TW = window.TW, U = TW.U, L = TW.Layout;
const I = TW.Input = { layout: 'none', x: 0, y: 0, ax: 0, ay: 0, fire: false, a: false, b: false, c: false, ap: false, bp: false, cp: false, mouse: { x: 0, y: 0, down: false, moved: 0 }, keys: {}, onKey: null, onTap: null, onPtr: null, block: false, lx: 0, ly: 0, mx: 0, my: 0, fr: false, zm: false, rp: false, by: 'touch', locked: false };
const $ = id => document.getElementById(id);
const st = { id: null, bx: 0, by: 0, x: 0, y: 0 }, am = { id: null, bx: 0, by: 0, x: 0, y: 0 };
let ta = false, tb = false, tc = false;
/* ---- この端末だけの設定(勝負の条件には かかわらない) ---- */
const CF0 = { s: 10, z: 10, m: 10, k: 10, zt: 1, fx: 0, op: 10, follow: 1 }; /* s:視点 z:のぞいたとき m:マウス k:スティック zt:のぞくを1回おしで切りかえ fx:スティックの場所を固定 op:ボタンのこさ */
I.cfg = Object.assign({}, CF0, U.store.get('ctl', {})); for (const k in CF0) if (typeof I.cfg[k] !== 'number' || !isFinite(I.cfg[k])) I.cfg[k] = CF0[k];
I.setCfg = o => {
  if ('follow' in o) {
    stopMouse(true); I.nolock = false;
    if (I.locked && turnable() && document.exitPointerLock) document.exitPointerLock();
  }
  Object.assign(I.cfg, o); U.store.set('ctl', I.cfg); I.place();
};
/* PCのキー。自分で決めたキー(km)があれば それだけを使う */
const KD = { a: ['Space', 'KeyJ', 'KeyZ', 'Enter'], b: ['KeyK', 'KeyX', 'ShiftLeft', 'ShiftRight'], c: ['KeyL', 'KeyC'], r: ['KeyR'], z: ['KeyQ', 'KeyE'], f: ['KeyF'] };
I.km = U.store.get('km', {}) || {}; const KC = {}; const mkKeys = () => { const u = Object.values(I.km); for (const k in KD) KC[k] = I.km[k] ? [I.km[k]] : KD[k].filter(c => !u.includes(c)); }; mkKeys(); I.codes = k => KC[k];
I.setKey = (k, c) => { if (!k) I.km = {}; else { for (const q in I.km) if (I.km[q] === c) delete I.km[q]; I.km[k] = c; } U.store.set('km', I.km); mkKeys(); hint(); };
I.keyName = c => !c ? 'なし' : ({ Space: 'スペース', Enter: 'Enter', ShiftLeft: '左Shift', ShiftRight: '右Shift', ControlLeft: '左Ctrl', ControlRight: '右Ctrl', AltLeft: '左Alt', AltRight: '右Alt', Tab: 'Tab' })[c] || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'テンキー');
/* はじめの配置 */
const LAY0 = I.LAY0 = {
  n: { stick: [0, 10, 9.4, 1], btnA: [1, 7.8, 7.8, 1], btnB: [1, 17.3, 5.7, 1], btnC: [1, 9.9, 17.5, 1] },
  f: { stick: [0, 10, 9.4, 1], fpF: [1, 12.6, 11.4, 1], fpZ: [1, 5.6, 19.2, 1], fpJ: [1, 5.2, 5.6, 1], fpR: [1, 20.6, 5.6, 1] }
};
const SIZ = I.SIZ = { stick: 10.8, btnA: 10.4, btnB: 7.8, btnC: 7.4, fpF: 9.6, fpZ: 7.4, fpJ: 7.8, fpR: 6.6 };
const okL = v => Array.isArray(v) && v.length === 4 && v.every(q => typeof q === 'number' && isFinite(q));
I.lay = U.store.get('lay', {}) || {}; I.setLay = o => { I.lay = o || {}; U.store.set('lay', I.lay); I.place(); };
I.pos = (set, k) => { const q = I.lay[set] && I.lay[set][k]; return okL(q) ? q : LAY0[set][k]; };
/* いまの画面の形で使う配置の組 */
/* cam = 後ろから見る 広いマップの種目。左でスティック、右を なぞって 見まわす、ボタンは A・B・C(C=ジャンプ) */
const setOf = () => I.layout === 'fps' ? 'f' : I.layout === 'stick' || I.layout === 'tap' || I.layout === 'cam' ? 'n' : null, turnable = () => I.layout === 'fps' || I.layout === 'cam';
/* 配置を 画面に入れる。はみ出す分は 内がわへ */
I.place = () => {
  const s = setOf(), pad = $('pad'); if (!pad) return; pad.style.setProperty('--po', (.3 + I.cfg.op * .07).toFixed(2));
  for (const set of ['n', 'f']) for (const k in LAY0[set]) { if (k === 'stick' && set !== (s || 'n')) continue; const e = $(k); if (!e) continue; const cu = s === set && I.lay[set] && okL(I.lay[set][k]) && (L.touch || k === 'stick') && !I.demo, q = LAY0[set][k];
    if (!cu) { e.style.setProperty('--k', 1); for (const p of ['left', 'right', 'bottom']) if (k !== 'stick') e.style[p] = ''; e.style.removeProperty('--hx'); e.style.removeProperty('--hy'); continue; }
    const [sd, x0, y0, kk] = I.lay[set][k], h = SIZ[k] * kk / 2, W = L.w / L.rem, H = L.h / L.rem, x = U.clamp(x0, h, Math.max(h, W - h)), y = U.clamp(y0, h, Math.max(h, H - h)); e.style.setProperty('--k', kk);
    if (k === 'stick') { e.style.setProperty('--hx', sd ? 'calc(100% - var(--sr) - ' + x.toFixed(2) + 'rem)' : 'calc(var(--sl) + ' + x.toFixed(2) + 'rem)'); e.style.setProperty('--hy', 'calc(100% - var(--sb) - ' + y.toFixed(2) + 'rem)'); }
    else { e.style[sd ? 'right' : 'left'] = 'calc(var(' + (sd ? '--sr' : '--sl') + ') + ' + (x - h).toFixed(2) + 'rem)'; e.style[sd ? 'left' : 'right'] = 'auto'; e.style.bottom = 'calc(var(--sb) + ' + (y - h).toFixed(2) + 'rem)'; } }
};
const kS = () => { const s = setOf(); return s ? I.pos(s, 'stick')[3] : 1; };
const VR = () => L.rem * 5.4 * kS(), RAD = () => VR() / Math.pow(1.075, I.cfg.k - 10); /* 見た目の大きさ と、いっぱいまで倒すのに いる長さ */
/* 指を動かした長さ(rem) → 向き(ラジアン)。感度1〜20で 3倍ずつ変わる */
const EX = v => Math.pow(1.116, v - 10);
I.sensT = z => .072 * EX(I.cfg.s) * (z ? .62 * EX(I.cfg.z) : 1); I.sensM = z => .0021 * EX(I.cfg.m) * (z ? .62 * EX(I.cfg.z) : 1);

I.set = (layout, la, lb, lc) => {
  /* 画面の大きさや向きが変わっただけなら、押している指をそのまま使いつづける(ここでリセットすると、指を置き直すまで動けなくなる) */
  const lb0 = I.lab; if (I.layout === layout && lb0 && lb0[0] === la && lb0[1] === lb && lb0[2] === lc) { relay(); return; }
  /* とちゅうで 役が変わって ボタンの名前だけ変わるときも、スティックの指は はなさない */
  const keep = I.layout === layout; I.layout = layout; I.hasC = !!lc; if (keep) { ta = tb = tc = false; I.ap = I.bp = I.cp = false; } else I.reset();
  const pad = $('pad'); if (!pad) return; pad.className = 'pad-' + layout;
  [['btnA', la], ['btnB', lb], ['btnC', lc]].forEach(([k, t]) => { const e = $(k); e.style.display = t ? '' : 'none'; if (t) e.querySelector('b').textContent = t; }); I.lab = [la, lb, lc];
  if (!keep) { I.zm = zmT = false; } $('stick').style.display = layout === 'stick' || layout === 'twin' || layout === 'fps' || layout === 'cam' ? '' : 'none'; for (const k of FB) $(k).style.display = layout === 'fps' ? '' : 'none'; I.place(); $('aim').style.display = layout === 'twin' || layout === 'aim' ? '' : 'none';
  if (keep) relay(); else { hint(); pose($('stick'), st, true); pose($('aim'), am, true); }
};
const FB = ['fpF', 'fpZ', 'fpJ', 'fpR'];
/* cam のときの キー: A=左クリック・撃つのキー B=右クリック・のぞくのキー C=ジャンプのキー */
const CK = { a: ['f'], b: ['z', 'b'], c: ['a', 'c'] }, keysOf = k => I.layout === 'cam' ? CK[k].flatMap(q => KC[q]) : KC[k];
function hint() { [['btnA', 'A', 'a'], ['btnB', 'B', 'b'], ['btnC', 'C', 'c']].forEach(([k, t, m]) => { const n = I.layout === 'cam' && m !== 'c' ? (m === 'a' ? '左クリック' : '右クリック') : I.keyName(keysOf(m)[0]); $(k).querySelector('i').textContent = L.touch ? t : n.length < 2 ? n + 'キー' : n; }); }
/* 向きや大きさが変わった: 今の傾きのまま、つぎに指が動いた所を 新しい中心にする */
function relay() { hint(); I.place(); for (const [s, k] of [[st, 'stick'], [am, 'aim']]) { s.re = s.id !== null; pose($(k), s, s.id === null); } }
I.relay = relay;
I.reset = () => { stopMouse(true); lost(); st.id = am.id = null; st.x = st.y = am.x = am.y = 0; ta = tb = tc = false; I.ap = I.bp = I.cp = false; I.keys = {}; I.mouse.down = false; fOff(); I.lx = I.ly = I.mx = I.my = 0; I.rp = false; ['btnA', 'btnB', 'btnC'].forEach(k => $(k) && $(k).classList.remove('on')); };
function pose(el, s, home) { if (!el) return; if (home || s.id === null) { el.style.left = ''; el.style.top = ''; el.classList.remove('on'); } else { el.style.left = s.bx + 'px'; el.style.top = s.by + 'px'; el.classList.add('on'); } el.firstElementChild.style.transform = 'translate(' + (s.x * VR() * .62).toFixed(1) + 'px,' + (-s.y * VR() * .62).toFixed(1) + 'px)'; }
function mv(s, p) { if (s.re) { s.re = false; s.bx = p.x - s.x * RAD(); s.by = p.y + s.y * RAD(); } let dx = (p.x - s.bx) / RAD(), dy = (p.y - s.by) / RAD(); const l = Math.hypot(dx, dy); if (l > 1 && I.cfg.fx) { dx /= l; dy /= l; } else if (l > 1) { /* 指が離れたら台座がついてくる */ s.bx += (dx - dx / l) * RAD(); s.by += (dy - dy / l) * RAD(); dx /= l; dy /= l; } s.x = l < .13 ? 0 : dx; s.y = l < .13 ? 0 : -dy; }

/* 種目が自分で受けとった指(ゴルフ・カードの机など)。見失ったら「はなした」と伝える */
const own = new Map();
function lost(but) { for (const [id, p] of [...own]) { if (id === but) continue; own.delete(id); if (I.onPtr) I.onPtr('up', p, { pointerId: id, pointerType: 'touch', type: 'pointercancel', button: 0, timeStamp: performance.now() }); } }
/* 画面にふれている指が1本もない(はず)ときに、残っている指の情報を片づける */
function clean(but) { lost(but); if (![...lk.keys()].includes(but)) lk.clear(); if (fh.f !== null && fh.f !== but) fOff(); for (const [s, k] of [[st, 'stick'], [am, 'aim']]) if (s.id !== null && s.id !== but) { s.id = null; s.x = s.y = 0; pose($(k), s); } if (ta || tb || tc) { ta = tb = tc = false; ['btnA', 'btnB', 'btnC'].forEach(k => $(k).classList.remove('on')); } }
/* この指を スティックにする */
function grab(s, k, e, p) { s.id = e.pointerId; s.bx = p.x; s.by = p.y; s.x = s.y = 0; s.re = false; if (k === 'stick' && I.cfg.fx && setOf()) { const h = home(); s.bx = h[0]; s.by = h[1]; mv(s, p); } pose($(k), s); }
/* スティックの はじめの場所(画面の中の px) */
const home = () => { const q = I.pos(setOf(), 'stick'), e = $('stick'), x = e.offsetLeft + e.offsetWidth / 2, y = e.offsetTop + e.offsetHeight / 2; return st.id === null && e.offsetWidth ? [x, y] : [q[0] ? L.w - q[1] * L.rem : q[1] * L.rem, L.h - q[2] * L.rem]; };
/* ---- FPS: 視点をまわす指 と 撃つ指 ---- */
const lk = new Map(), fh = { f: null }; let zmT = false, msF = false, msZ = false;
function fOff() { fh.f = null; lk.clear(); msF = msZ = false; zmT = false; I.zm = I.fr = false; for (const k of FB) if ($(k)) $(k).classList.remove('on'); }
const turn = (id, p) => { const o = lk.get(id); if (!o) return false; I.lx += (p.x - o[0]) / L.rem; I.ly += (p.y - o[1]) / L.rem; o[0] = p.x; o[1] = p.y; return true; };
/* のぞくのを やめさせる(リロード・やられたとき) */
I.unzoom = () => { zmT = false; if ($('fpZ')) $('fpZ').classList.remove('on'); };
const zone = p => { const z = setOf() ? zone1(p) : zone0(p); if (z === 's' && setOf() && I.cfg.fx) { const h = home(); if (Math.hypot(p.x - h[0], p.y - h[1]) > VR() * 1.5) return turnable() ? 'l' : ''; } return z; };
/* スティックを 右がわに置いた人は、左右が入れかわる */
const zone1 = p => { const q = I.pos(setOf(), 'stick'), rt = q[0] ? q[1] * L.rem < L.w / 2 : q[1] * L.rem > L.w / 2, x = rt ? L.w - p.x : p.x; return turnable() ? (x < L.w * .43 ? 's' : 'l') : I.layout === 'stick' ? (x > L.w * .62 ? '' : 's') : ''; };
const zone0 = p => I.layout === 'stick' ? (p.x > L.w * .62 ? '' : 's') : I.layout === 'twin' ? (p.x < L.w * .5 ? 's' : 'a') : I.layout === 'aim' ? 'a' : '';

/* カーソルの位置はゲーム画面を基準に -1〜1。ポインターを離したら、そのとき向いていた所で止める。 */
const pos = { live: false, x: 0, y: 0, yaw: 0, pitch: 0, edge: 0 };
// 描画の合間に押して離したときも、次の物理更新で1回だけ発射する。
let shot = false;
const courses = new Set(['race', 'kart', 'snobo', 'asure', 'river']);
I.isCourse = id => courses.has(id);
I.follow = () => !!(I.cfg.follow || I.nolock);
I.canView = () => {
  const g = TW.Match.cur;
  return !!g && !!g.W && TW.App.scr === 'game' && !I.block && !I.demo && !g.demo && !g.away && !g.W.ov &&
    !document.hidden && $('modal').hidden && $('card').hidden && !(TW.Chat && TW.Chat.on) && !(g.def.id === 'sima' && g.big);
};
let side = '';
function turnMark(next) {
  if (side === next) return;
  side = next;
  if (next) $('touch').dataset.turn = next;
  else $('touch').removeAttribute('data-turn');
}
function stopMouse(reset) {
  pos.live = false; pos.edge = 0; turnMark('');
  if (reset) pos.yaw = pos.pitch = 0;
  I.mx = I.my = 0; msF = msZ = shot = false;
}
function followAt(p) {
  const g = TW.Match.cur, id = g && g.def.id;
  if (I.locked || !I.follow() || !(turnable() || id === 'dan' || courses.has(id)) || !I.canView()) return;
  // 中央の数ピクセルは手ぶれを拾わない
  const axis = (v, size) => Math.sign(v) * U.clamp((Math.abs(v) - 4) / Math.max(1, size / 2 - 4), 0, 1);
  pos.x = axis(p.x - L.w / 2, L.w); pos.y = axis(p.y - L.h / 2, L.h);
  pos.live = true; I.by = 'mouse';
}
I.cursor = () => {
  if (pos.live && (!I.canView() || I.by !== 'mouse' || I.locked || !I.follow())) stopMouse();
  return pos.live ? pos : null;
};
/* 今見えている範囲を角度に直し、前フレームとの差だけ反映する。
   同じ位置で回り続けるのは左右の端にしばらく置いたときだけ。 */
function cursorLook(out, dt, fov, gain, pitch, min, max) {
  const p = I.cursor();
  if (!p) return;
  if (I.ax || I.ay || I.lx || I.ly) { p.live = false; p.edge = 0; turnMark(''); return; }
  const h = Math.tan(fov * Math.PI / 360), a = Math.atan(p.x * h * L.w / L.h);
  // 上下の限界を超えた分はためない。中央に戻したときに傾きがずれないようにする。
  const target = Math.atan(p.y * h) * (1 + .85 * p.y * p.y);
  const b = U.clamp(target, p.pitch + (min - pitch) / gain, p.pitch + (max - pitch) / gain);
  const k = 1 - Math.exp(-26 * dt);
  const dx = (a - p.yaw) * k, dy = (b - p.pitch) * k;
  p.yaw += dx; p.pitch += dy;
  const edge = U.smooth(.84, 1, Math.abs(p.x));
  const before = p.edge;
  p.edge = edge ? before + dt : 0;
  const pan = Math.sign(p.x) * edge * U.smooth(.12, .32, (before + p.edge) / 2) * 2.55 * dt;
  turnMark(pan > 0 ? 'right' : pan < 0 ? 'left' : '');
  out[0] += (dx + pan) * gain; out[1] += dy * gain;
}

I.init = () => {
  const T = $('touch');
  window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && e.isPrimary) { stopMouse(true); clean(e.pointerId); } }, true);
  const fin = e => { if (!e.touches.length) clean(); }; window.addEventListener('touchend', fin, { passive: true }); window.addEventListener('touchcancel', fin, { passive: true });
  T.addEventListener('pointerdown', e => {
    const p = L.pt(e); TW.Audio.unlock(); if (I.block) return;
    if (I.onPtr && I.onPtr('down', p, e)) { if (e.pointerType !== 'mouse') own.set(e.pointerId, p); try { T.setPointerCapture(e.pointerId); } catch (x) { /* */ } return; }
    if (e.pointerType === 'mouse') { I.by = 'mouse'; I.mouse.x = p.x; I.mouse.y = p.y; if (e.button === 0) { I.mouse.down = true; if (I.onTap) I.onTap(p); } return; } I.by = 'touch';
    if (!L.touch) { L.touch = true; L.apply(); I.set(I.layout, ...(I.lab || [])); }
    if (I.onTap) I.onTap(p);
    /* 新しくふれた指を いつも優先する。前の指が どこかで消えていても、かならず動かせる */
    const z = zone(p); if (!z) return; if (z === 'l') lk.set(e.pointerId, [p.x, p.y]); else if (z === 's') grab(st, 'stick', e, p); else grab(am, 'aim', e, p);
    try { T.setPointerCapture(e.pointerId); } catch (x) { /* */ }
  });
  T.addEventListener('pointermove', e => {
    const p = L.pt(e); if (own.has(e.pointerId)) own.set(e.pointerId, p); if (I.onPtr && I.onPtr('move', p, e)) return;
    if (e.pointerType === 'mouse') { I.mouse.x = p.x; I.mouse.y = p.y; I.mouse.moved = performance.now(); followAt(p); return; }
    if (turn(e.pointerId, p)) return;
    if (e.pointerId === st.id) { mv(st, p); pose($('stick'), st); } else if (e.pointerId === am.id) { mv(am, p); pose($('aim'), am); }
    else if (!I.block && !own.has(e.pointerId)) { /* はじまる前から 置いてあった指も、動かせば つかめる */ const z = zone(p); if (z === 'l') lk.set(e.pointerId, [p.x, p.y]); else if (z === 's' && st.id === null) grab(st, 'stick', e, p); else if (z === 'a' && am.id === null) grab(am, 'aim', e, p); }
  });
  const up = e => { own.delete(e.pointerId); lk.delete(e.pointerId); if (I.onPtr) I.onPtr('up', L.pt(e), e); if (e.pointerType === 'mouse') I.mouse.down = false; if (e.pointerId === st.id) { st.id = null; st.x = st.y = 0; pose($('stick'), st); } if (e.pointerId === am.id) { am.id = null; am.x = am.y = 0; pose($('aim'), am); } };
  T.addEventListener('pointerup', up); T.addEventListener('pointercancel', up);
  T.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); T.addEventListener('contextmenu', e => e.preventDefault());
  [['btnA', 'a'], ['btnB', 'b'], ['btnC', 'c']].forEach(([id, k]) => {
    const el = $(id); const dn = e => { e.preventDefault(); e.stopPropagation(); TW.Audio.unlock(); if (I.block) return; if (k === 'a') { ta = true; I.ap = true; } else if (k === 'b') { tb = true; I.bp = true; } else { tc = true; I.cp = true; } el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch (x) { /* */ } }, off = () => { if (k === 'a') ta = false; else if (k === 'b') tb = false; else tc = false; el.classList.remove('on'); };
    el.addEventListener('pointerdown', dn); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off); el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  });
  /* FPSのボタン。「撃つ」と「のぞく」は、おしたまま指を動かすと 視点もまわせる */
  FB.forEach(id => {
    const el = $(id), k = id[2]; const dn = e => { e.preventDefault(); e.stopPropagation(); TW.Audio.unlock(); if (I.block) return; I.by = 'touch'; const p = L.pt(e); if (k === 'F') { fh.f = e.pointerId; lk.set(e.pointerId, [p.x, p.y]); } else if (k === 'Z') { lk.set(e.pointerId, [p.x, p.y]); zmT = I.cfg.zt ? !zmT : true; } else if (k === 'J') { ta = true; I.ap = true; } else I.rp = true; el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch (x) { /* */ } };
    const off = e => { if (!e || e.type === 'lostpointercapture' || e.type === 'pointerup' || e.type === 'pointercancel') { if (e) lk.delete(e.pointerId); if (k === 'F') { if (!e || fh.f === e.pointerId) fh.f = null; } else if (k === 'J') ta = false; else if (k === 'Z' && !I.cfg.zt) zmT = false; if (k !== 'Z' || !zmT) el.classList.remove('on'); } };
    el.addEventListener('pointerdown', dn); el.addEventListener('pointermove', e => { turn(e.pointerId, L.pt(e)); }); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off); el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  });
  /* PC: 通常はクリックせずに見まわす。固定モードだけブラウザーにマウスの固定を頼む。 */
  const fpsOn = () => turnable() && I.canView();
  const leave = e => { if (e.pointerType === 'mouse' && !I.locked) { stopMouse(); I.mouse.down = false; } };
  T.addEventListener('pointerleave', leave); T.addEventListener('pointercancel', leave);
  document.addEventListener('mousedown', e => {
    if (!fpsOn() || (e.target !== T && !I.locked) || (e.button !== 0 && e.button !== 2)) return;
    I.by = 'mouse';
    if (!I.locked && !I.follow()) {
      try { const q = T.requestPointerLock(); if (q && q.catch) q.catch(() => { I.nolock = true; }); return; }
      catch (x) { I.nolock = true; }
    }
    if (e.button === 0) { msF = true; if (I.layout === 'cam') I.ap = true; else shot = true; }
    if (e.button === 2) { msZ = true; if (I.layout === 'cam') I.bp = true; }
  });
  document.addEventListener('mouseup', e => { if (e.button === 0) msF = false; if (e.button === 2) msZ = false; });
  document.addEventListener('mousemove', e => {
    if (!I.locked || !fpsOn()) return;
    const x = e.movementX || 0, y = e.movementY || 0;
    if (Math.abs(x) <= 400 && Math.abs(y) <= 400) { I.mx += x; I.my += y; }
  });
  document.addEventListener('pointerlockchange', () => { I.locked = document.pointerLockElement === T; stopMouse(true); });
  document.addEventListener('pointerlockerror', () => { if (turnable()) I.nolock = true; });
  const unfocus = () => { I.keys = {}; I.mouse.down = false; stopMouse(); };
  window.addEventListener('blur', unfocus);
  document.addEventListener('visibilitychange', () => { if (document.hidden) unfocus(); });
  L.on(() => stopMouse(true));
  window.addEventListener('keydown', e => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const c = e.code;
    if (I.layout !== 'none' && !I.demo && /^(Arrow|Space|Tab)/.test(c)) e.preventDefault();
    if (e.repeat) return; I.keys[c] = true; if (I.block) return;
    if (I.onKey && I.onKey(c)) return;
    if (keysOf('a').includes(c)) I.ap = true; if (keysOf('b').includes(c)) I.bp = true; if (keysOf('c').includes(c)) I.cp = true; if (KC.r.includes(c)) I.rp = true;
  });
  window.addEventListener('keyup', e => { I.keys[e.code] = false; });
};
let gpA = false, gpB = false, gpC = false, gpR = false;
/* 毎フレーム: すべての入力を1つの状態にまとめる */
I.poll = () => {
  if ((msF || msZ || shot || pos.live || I.locked) && turnable() && !I.canView()) {
    stopMouse();
    if (I.layout === 'cam') I.ap = I.bp = false;
    if (I.locked && document.exitPointerLock) document.exitPointerLock();
  }
  const k = I.keys, fps = I.layout === 'fps', cam = I.layout === 'cam', arrows = I.layout !== 'twin' && I.layout !== 'aim' && !fps && !cam; let x = st.x, y = st.y, ax = am.x, ay = am.y, a = ta, b = tb, c = tc, fire = am.id !== null && Math.hypot(ax, ay) > .25;
  let kx = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), ky = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0); const rx = (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0), ry = (k.ArrowUp ? 1 : 0) - (k.ArrowDown ? 1 : 0);
  if (arrows) { kx += rx; ky += ry; } else if (rx || ry) { ax = rx; ay = ry; fire = true; }
  if (kx || ky) { const l = Math.hypot(kx, ky); x = kx / l; y = ky / l; }
  let fr = fh.f !== null || msF || !!(fps && KC.f.some(c => k[c])), zm = zmT || msZ || !!(fps && KC.z.some(c => k[c]));
  a = a || keysOf('a').some(c => k[c]) || (cam && msF); b = b || keysOf('b').some(c => k[c]) || (cam && msZ); c = c || keysOf('c').some(q => k[q]);
  const gs = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const g of gs) { if (!g || !g.connected) continue; const gx = g.axes[0] || 0, gy = g.axes[1] || 0; if (Math.hypot(gx, gy) > .25) { x = gx; y = -gy; } const hx = g.axes[2] || 0, hy = g.axes[3] || 0; if (Math.hypot(hx, hy) > .35) { ax = hx; ay = -hy; fire = true; } const gb = i => !!(g.buttons[i] && g.buttons[i].pressed), pa = cam ? gb(2) || gb(5) || gb(7) : gb(0), pb = cam ? gb(1) || gb(4) || gb(6) : gb(1) || (!I.hasC && gb(2)), pc = cam ? gb(0) || gb(3) : I.hasC && (gb(2) || gb(3)); if (pa && !gpA) I.ap = true; if (pb && !gpB) I.bp = true; if (pc && !gpC) I.cp = true; gpA = pa; gpB = pb; gpC = pc; a = a || gpA; b = b || gpB; c = c || gpC; if (fps) { if (gb(7) || gb(5)) fr = true; if (gb(6) || gb(4)) zm = true; if (gb(2) && !gpR) I.rp = true; gpR = gb(2); if (pa || gb(7) || Math.hypot(hx, hy) > .35) I.by = 'pad'; } if (cam && (pa || pb || pc || Math.hypot(hx, hy) > .35)) I.by = 'pad'; break; }
  if (I.block) { x = y = ax = ay = 0; a = b = c = fire = fr = zm = false; I.ap = I.bp = I.cp = I.rp = false; I.lx = I.ly = I.mx = I.my = 0; }
  I.x = x; I.y = y; I.ax = ax; I.ay = ay; I.a = a; I.b = b; I.c = c; I.fire = fire; I.fr = fr; I.zm = zm;
};
I.read = () => ({ x: I.x, y: I.y, ax: I.ax, ay: I.ay, fire: I.fire, a: I.a, b: I.b, c: I.c, ap: I.ap, bp: I.bp, cp: I.cp, fr: I.fr || shot, zm: I.zm, rp: I.rp });
I.consume = () => { shot = false; I.ap = I.bp = I.cp = I.rp = false; };
/* たまっている 視点の動きを 受けとる(ラジアン [横, 縦]) */
I.look = (z, dt, fov, pitch, min, max, scale = 1) => {
  const enabled = I.canView();
  if (!(dt > 0) || !enabled) {
    stopMouse(enabled); I.lx = I.ly = 0; return [0, 0];
  }
  const t = I.sensT(z), m = I.sensM(z), o = [I.lx * t + I.mx * m, I.ly * t + I.my * m];
  o[0] *= scale; o[1] *= scale;
  cursorLook(o, Math.min(.06, dt), fov, m / .0021 * scale, pitch, min, max);
  I.lx = I.ly = I.mx = I.my = 0;
  return o;
};
})();
