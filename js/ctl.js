/* ctl.js — 設定(音・画面・操作)と、ボタンの配置を指で動かす画面
 *  どれも「この端末だけ」の設定。勝負の条件(速さ・飛びやすさ など)は ここでは変えられない */
(function () {
'use strict';
const TW = window.TW, { U, R, Audio: A, Input: I, Layout: L } = TW, App = TW.App, N = TW.Net;
const $ = id => document.getElementById(id), X = '<button class="x" aria-label="閉じる">✕</button>';
const seg = (id, a, v) => '<div class="seg" id="' + id + '">' + a.map(q => '<button data-v="' + q[0] + '" class="' + (String(v) === String(q[0]) ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>';
const bar = (k, t, v) => '<div class="cbar"><label for="c_' + k + '">' + t + '</label><button data-s="' + k + '" data-d="-1" aria-label="下げる">−</button><input type="range" id="c_' + k + '" min="1" max="20" step="1" value="' + v + '"><button data-s="' + k + '" data-d="1" aria-label="上げる">＋</button><b id="n_' + k + '">' + v + '</b></div>';
const KN = [['a', 'ジャンプ・Aボタン'], ['b', 'Bボタン'], ['c', 'Cボタン'], ['f', '撃つ(FPS)'], ['z', 'のぞく(FPS)'], ['r', 'リロード(FPS)']], MOUSE = { f: '左クリック', z: '右クリック' };
let tab = 's';

App.settings = t => {
  if (t) tab = t; const fp = !L.touch, c = I.cfg;
  const s1 = '<div class="sl2"><div class="fld"><label for="sB">音楽</label><input type="range" id="sB" min="0" max="1" step=".05" value="' + A.bgm + '"></div><div class="fld"><label for="sS">効果音</label><input type="range" id="sS" min="0" max="1" step=".05" value="' + A.se + '"></div></div><div class="opt"><span>よみあげ</span>' + seg('sV', [[1, 'あり'], ['', 'なし']], A.voice ? 1 : '') + '<span>画質</span>' + seg('sQ', [['auto', 'じどう'], ['hi', 'きれい'], ['lo', 'かるい']], R.quality) + '</div><p class="same">飛びやすさや速さなど、勝負の条件は 全員同じです</p>' + (N.online ? '<p class="same">通信: ' + (N.link().a ? '直接 ' + N.link().d + '人 / 中継 ' + (N.link().a - N.link().d) + '人' : 'ひとりです') + '</p>' : '');
  const view = L.kb() ? '<div class="opt"><span>マウス視点</span>' + seg('cView', [[1, 'カーソル追従'], [0, 'クリック固定']], c.follow) + '</div><p class="same">'
    + (c.follow ? 'FPSとかくれんぼでは、左右の端に置くと回り続けます。' : 'FPSとかくれんぼでマウスを固定します。Escで解除できます。') + '</p>' : '';
  const s2 = view + '<div class="cbars">' + (fp ? bar('m', 'マウスの感度', c.m) : bar('s', '視点の感度', c.s)) + bar('z', 'のぞいたときの感度', c.z) + (fp ? '' : bar('k', 'スティックの感度', c.k)) + '</div>'
    + (fp ? '<div class="keys"><p class="same">キーを変えるときは、右のボタンを押してから 使いたいキーを押してください</p>' + KN.map(q => '<span>' + q[1] + '</span><button data-k="' + q[0] + '">' + (MOUSE[q[0]] ? MOUSE[q[0]] + '・' : '') + I.codes(q[0]).slice(0, 1).map(I.keyName).join('') + '</button>').join('') + '</div>'
      : '<div class="opt"><span>のぞくボタン</span>' + seg('cZ', [[1, '1回おす'], [0, 'おしている間']], c.zt) + '<span>スティック</span>' + seg('cF', [[0, 'さわった所に出る'], [1, '場所を固定']], c.fx) + '</div>')
    + '<p class="same">感度と ' + (fp ? 'キー' : '配置') + 'は この端末だけの設定です。ほかの人には 影響しません</p>';
  const m = App.modal('<span class="awn" style="--c1:#35bdb8;--c2:#ffffff"></span>' + X + '<div class="in"><h3>設定</h3>' + seg('sT', [['s', '音と画面'], ['c', '操作']], tab) + (tab === 'c' ? s2 : s1) + '</div><div class="foot">' + (tab === 'c' ? (fp ? '' : '<button class="btn sm yel" id="cE">ボタンの配置を かえる</button><i class="gr"></i>') + '<button class="btn sm" id="cR">もとにもどす</button>' : '') + '<button class="btn sm red" id="sOk">閉じる</button></div>', 'stm');
  const back = App.setBack || App.closeModal; $('sOk').onclick = () => { A.play('back'); back(); }; m.querySelectorAll('#sT button').forEach(b => { b.onclick = () => { A.play('ui'); App.settings(b.dataset.v); }; });
  if (tab !== 'c') {
    $('sB').oninput = e => { A.bgm = +e.target.value; A.apply(); }; $('sS').onchange = e => { A.se = +e.target.value; A.apply(); A.play('coin'); };
    m.querySelectorAll('#sV button').forEach(b => { b.onclick = () => { A.voice = !!b.dataset.v; A.apply(); App.settings(); }; }); m.querySelectorAll('#sQ button').forEach(b => { b.onclick = () => { App.quality(b.dataset.v); App.settings(); }; }); return;
  }
  const put = (k, v) => { v = U.clamp(Math.round(v), 1, 20); I.setCfg({ [k]: v }); $('c_' + k).value = v; $('n_' + k).textContent = v; };
  m.querySelectorAll('.cbar input').forEach(e => { e.oninput = () => put(e.id.slice(2), +e.value); }); m.querySelectorAll('.cbar button').forEach(b => { b.onclick = () => { A.play('tick'); put(b.dataset.s, I.cfg[b.dataset.s] + (+b.dataset.d)); }; });
  for (const [id, k] of [['cZ', 'zt'], ['cF', 'fx'], ['cView', 'follow']]) m.querySelectorAll('#' + id + ' button').forEach(b => { b.onclick = () => { A.play('ui'); I.setCfg({ [k]: +b.dataset.v }); App.settings(); }; });
  $('cR').onclick = () => { A.play('ui'); I.setCfg({ s: 10, z: 10, m: 10, k: 10, zt: 1, fx: 0, follow: 1 }); I.setKey(null); App.settings(); App.toast('感度と操作を もとにもどしました'); };
  if ($('cE')) $('cE').onclick = () => { A.play('ok'); Ed.open(); };
  m.querySelectorAll('.keys button').forEach(b => { b.onclick = () => { A.play('ui'); m.querySelectorAll('.keys button').forEach(q => q.classList.remove('on')); b.classList.add('on'); b.textContent = 'キーを押してください'; const f = e => { e.preventDefault(); e.stopPropagation(); window.removeEventListener('keydown', f, true); if (e.code !== 'Escape') { if (/^(Key[WASD]|Arrow)/.test(e.code)) { A.play('ng'); App.toast('移動のキーは 変えられません'); } else { I.setKey(b.dataset.k, e.code); A.play('coin'); } } if ($('sT')) App.settings(); }; window.addEventListener('keydown', f, true); }; });
};

/* ---------- ボタンの配置を かえる画面 ---------- */
const NM = { stick: '移動', btnA: 'A', btnB: 'B', btnC: 'C', fpF: '撃つ', fpZ: 'のぞく', fpJ: 'ジャンプ', fpR: 'リロード' }, SN = { f: 'FPS', n: 'ほかのゲーム' };
const Ed = TW.Ctl = { on: false, set: 'f', cur: 'fpF' };
let D = null, el = null, want = 'any';
const clone = o => JSON.parse(JSON.stringify(o)), full = () => { const o = {}; for (const s of ['n', 'f']) { o[s] = {}; for (const k in I.LAY0[s]) o[s][k] = I.pos(s, k).slice(); } return o; };
/* 切り欠きの幅(px) */
const safe = () => { const p = document.createElement('div'); p.style.cssText = 'position:absolute;visibility:hidden;padding:var(--st) var(--sr) var(--sb) var(--sl)'; $('app').appendChild(p); const c = getComputedStyle(p), o = { l: parseFloat(c.paddingLeft) || 0, r: parseFloat(c.paddingRight) || 0, b: parseFloat(c.paddingBottom) || 0 }; p.remove(); return o; };
Ed.open = () => {
  Ed.on = true; D = full(); want = L.want; App.closeKeep = true; $('modal').hidden = true; L.setWant('land'); if (!el) { el = document.createElement('div'); el.id = 'ctlEd'; $('app').appendChild(el); } el.hidden = false; if (App.scr === 'game' && TW.Match.cur && TW.Match.cur.def.id !== 'fps') Ed.set = 'n'; if (!D[Ed.set][Ed.cur]) Ed.cur = Ed.set === 'f' ? 'fpF' : 'btnA'; draw();
};
Ed.close = sv => { if (!Ed.on) return; Ed.on = false; el.hidden = true; el.innerHTML = ''; if (sv) { const o = {}; for (const s of ['n', 'f']) for (const k in D[s]) if (JSON.stringify(D[s][k]) !== JSON.stringify(I.LAY0[s][k])) (o[s] = o[s] || {})[k] = D[s][k]; I.setLay(o); A.play('ok'); App.toast('ボタンの配置を 保存しました'); } else A.play('back'); L.setWant(App.scr === 'game' ? want : 'any'); $('modal').hidden = false; App.settings('c'); };
const at = (k, e) => { const [sd, x, y, z] = D[Ed.set][k], s = safe(), px = sd ? L.w - s.r - x * L.rem : s.l + x * L.rem, py = L.h - s.b - y * L.rem, w = I.SIZ[k] * z * L.rem; e.style.width = e.style.height = w + 'px'; e.style.left = (px - w / 2) + 'px'; e.style.top = (py - w / 2) + 'px'; e.style.fontSize = (k === 'stick' ? 1.3 : k === 'fpF' ? 1.9 : k === 'btnA' ? 1.75 : 1.25) * z + 'rem'; };
const fit = k => { const q = D[Ed.set][k], h = I.SIZ[k] * q[3] / 2, s = safe(), W = (L.w - s.l - s.r) / L.rem, H = (L.h - s.b) / L.rem; q[1] = U.clamp(q[1], h, W - h); q[2] = U.clamp(q[2], h, H - h); if (q[1] > W / 2) { q[0] = q[0] ? 0 : 1; q[1] = W - q[1]; } q[1] = Math.round(q[1] * 10) / 10; q[2] = Math.round(q[2] * 10) / 10; };
function draw() {
  const st = D[Ed.set]; el.innerHTML = '<div class="bg" style="background-image:url(img/' + (Ed.set === 'f' ? 'fps' : 'race') + '.jpg)"></div><div class="top"><div class="seg" id="eT">' + Object.keys(SN).reverse().map(k => '<button data-v="' + k + '" class="' + (Ed.set === k ? 'on' : '') + '">' + SN[k] + '</button>').join('') + '</div><button class="btn sm" id="eR">もとにもどす</button><button class="btn sm" id="eM">左右いれかえ</button><button class="btn sm" id="eN">やめる</button><button class="btn sm red" id="eY">保存</button></div><div class="mid"><p>ボタンを 指で動かして、好きな場所に置いてください</p><div class="cbar"><label for="eS"><u></u>の大きさ</label><input type="range" id="eS" min="60" max="170" step="5"><b></b></div><div class="cbar"><label for="eO">ボタンのこさ</label><input type="range" id="eO" min="1" max="10" step="1" value="' + I.cfg.op + '"><b>' + I.cfg.op + '</b></div></div>' + Object.keys(st).map(k => '<div class="it k_' + k + '" data-k="' + k + '"><b>' + NM[k] + '</b></div>').join('');
  el.style.setProperty('--po', (.3 + I.cfg.op * .07).toFixed(2)); const its = [...el.querySelectorAll('.it')], S = $('eS'), sel = k => { Ed.cur = k; its.forEach(e => e.classList.toggle('sel', e.dataset.k === k)); el.querySelector('.mid u').textContent = '「' + (k === 'stick' ? 'スティック' : NM[k]) + '」'; S.value = Math.round(D[Ed.set][k][3] * 100); S.nextElementSibling.textContent = S.value + '%'; };
  its.forEach(e => {
    const k = e.dataset.k; at(k, e); let g = null;
    e.addEventListener('pointerdown', v => { v.preventDefault(); sel(k); const p = L.pt(v), q = D[Ed.set][k], s = safe(); g = { x: p.x, y: p.y, ox: q[0] ? L.w - s.r - q[1] * L.rem : s.l + q[1] * L.rem, oy: L.h - s.b - q[2] * L.rem, s }; try { e.setPointerCapture(v.pointerId); } catch (x) { /* */ } });
    e.addEventListener('pointermove', v => { if (!g) return; const p = L.pt(v), q = D[Ed.set][k], x = g.ox + p.x - g.x, y = g.oy + p.y - g.y; q[0] = x > L.w / 2 ? 1 : 0; q[1] = (q[0] ? L.w - g.s.r - x : x - g.s.l) / L.rem; q[2] = (L.h - g.s.b - y) / L.rem; fit(k); at(k, e); });
    const up = () => { if (g) { g = null; A.play('tick'); } }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); e.addEventListener('touchstart', v => v.preventDefault(), { passive: false });
  }); sel(Ed.cur);
  S.oninput = () => { const k = Ed.cur; D[Ed.set][k][3] = +S.value / 100; S.nextElementSibling.textContent = S.value + '%'; fit(k); at(k, its.find(e => e.dataset.k === k)); }; $('eO').oninput = e => { I.setCfg({ op: +e.target.value }); e.target.nextElementSibling.textContent = e.target.value; el.style.setProperty('--po', (.3 + I.cfg.op * .07).toFixed(2)); };
  el.querySelectorAll('#eT button').forEach(b => { b.onclick = () => { A.play('ui'); Ed.set = b.dataset.v; Ed.cur = Ed.set === 'f' ? 'fpF' : 'btnA'; draw(); }; });
  $('eR').onclick = () => { A.play('ui'); D[Ed.set] = clone(I.LAY0[Ed.set]); I.setCfg({ op: 10 }); draw(); }; $('eM').onclick = () => { A.play('ui'); for (const k in D[Ed.set]) D[Ed.set][k][0] = D[Ed.set][k][0] ? 0 : 1; draw(); }; $('eN').onclick = () => Ed.close(false); $('eY').onclick = () => Ed.close(true);
}
L.on(() => { if (Ed.on) requestAnimationFrame(() => { if (Ed.on) draw(); }); });
})();
