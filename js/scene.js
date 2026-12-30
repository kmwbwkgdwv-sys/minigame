/* scene.js — タイトル・ロビー・結果で見える縁日の夜 */
(function () {
'use strict';
const TW = window.TW, U = TW.U, R = TW.R, Mo = TW.Mo, FX = TW.FX, L = TW.Layout, H = TW.HUD;
const S = TW.Scene = {}; let st = null, fw = 1.5; const LC = ['#ffb347', '#ff6b52', '#ffd86b', '#ff8a5c'];
const ENV = { sun: [.35, .8, .62], sunC: '#dfe0ff', sunK: .62, sky: '#8f86dd', skyK: .62, gnd: '#ff9a63', gndK: .42, fog: [20, 62], fogC: '#7b4a86', top: '#1b1a4e', mid: '#c5648c', bot: '#51306a', stars: .9, clouds: .16, aurora: 0, disc: 0, sh: [0, 0, 0, 7.5] };
const goods = [w => { for (let i = 0; i < 6; i++) { R.limb(-w / 2 + .5 + i * .42, 1.05, .5, -w / 2 + .5 + i * .42, 1.35, .5, .02, '#f6e3c0', null, 'cyll'); R.at('sph', -w / 2 + .5 + i * .42, 1.42, .5, .13, .13, .13, '#e5283c', { g: 1 }); } }, w => { for (let i = 0; i < 5; i++) { R.limb(-w / 2 + .6 + i * .5, 1.05, .5, -w / 2 + .6 + i * .5, 1.4, .5, .02, '#f6e3c0', null, 'cyll'); for (let k = 0; k < 4; k++) R.at('sphl', -w / 2 + .6 + i * .5 + Math.cos(k * 1.6) * .08, 1.52 + (k % 2) * .08, .5 + Math.sin(k * 1.6) * .08, .15, .14, .15, i % 2 ? '#ffc4dc' : '#ffffff', { r: .3 }); } }, w => { for (let i = 0; i < 3; i++) { R.at('sph', -w / 2 + .7 + i * .85, 1.7 + (i % 2) * .12, .2, .24, .26, .24, ['#3aa3ff', '#ffc21a', '#ff6fa5'][i], { g: .7 }); } }];
function build() {
  st = R.makeStatic(() => {
    R.noShadow(1); R.at('plane', 0, 0, -14, 90, 1, 70, '#6a5877', { p: 8, c2: '#574766' }); R.at('plane', 0, .012, -12, 5.6, 1, 50, '#a996a8', { p: 6, c2: '#8d7b95', s: 1.1 }); R.noShadow(0);
    R.at('rcyl', 0, .0, 0, 3.0, .16, 2.35, '#c98a55', { p: 5, c2: '#a96e42', s: 2.4 }); R.at('torust', 0, .1, 0, 3.02, .9, 2.37, '#e23c2e');
    const cs = [['#e5352d', '#ffffff'], ['#2672ff', '#ffffff'], ['#ffc21a', '#e5352d'], ['#35bdb8', '#ffffff'], ['#ff7fb0', '#ffffff'], ['#57b85a', '#fff3c4']];
    for (let i = 0; i < 6; i++) { const z = -2.6 - i * 3.9; Mo.stall(-5.6 - (i % 2) * .3, z, 1.05, cs[i % 6][0], cs[i % 6][1], { goods: goods[i % 3] }); Mo.stall(5.6 + (i % 2) * .3, z - .8, -1.05, cs[(i + 3) % 6][0], cs[(i + 3) % 6][1], { goods: goods[(i + 1) % 3] }); }
    Mo.torii(0, -27, 2.3); for (let i = 0; i < 9; i++) { const k = i % 2 ? 1 : -1; Mo.pine(k * (11 + (i * 3.7) % 7), -4 - i * 3.4, 2.6 + (i % 3) * .5, '#3a5a6b', '#5b4152'); }
    for (let i = 0; i < 4; i++) Mo.lanternLine([-5.2, 4.6, -1.8 - i * 5.4], [5.2, 4.6, -1.8 - i * 5.4], 7, LC, .8, 1.05);
    for (const k of [-1, 1]) { R.limb(k * 5.2, 0, -1.8, k * 5.2, 4.7, -1.8, .08, '#4b3a33', null, 'cyll'); }
    R.at('cone', -26, -1, -58, 22, 15, 14, '#41305f', { r: 0 }); R.at('cone', 20, -1, -62, 30, 19, 14, '#3a2b58', { r: 0 });
  });
}
const crowd = Array.from({ length: 14 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (1.5 + (i * .73) % 2.1), z: -6 - i * 1.55, sp: i % 10, d: i % 3 ? 1 : -1, c: ['#5b7bd8', '#d86a8a', '#58b0a0', '#e0a04a', '#9a78d0'][i % 5], v: .5 + (i % 4) * .16 }));
function back(dt) {
  if (!st) build(); R.drawStatic(st); R.light(-3.6, 2.6, 1.5, 9, '#ff9c4a', .85); R.light(3.6, 2.6, 1.5, 9, '#ffb45c', .85); R.light(0, 4, -8, 13, '#ff8a4a', .7);
  for (let i = 0; i < 4; i++) for (const k of [-3.4, 0, 3.4]) R.glow(k, 3.3 - (k ? 0 : .3), -1.8 - i * 5.4, 1.7, '#ff9c3a', .22);
  for (const c of crowd) { c.z += c.d * c.v * dt; if (c.z > -4.6) c.d = -1; if (c.z < -27) c.d = 1; Mo.fan(c.x, 0, c.z, c.d > 0 ? 0 : Math.PI, c.sp, c.c, Math.abs(Math.sin(R.t * 5 + c.x)) * .06); }
  fw -= dt; if (fw < 0) { fw = 1.5 + Math.random() * 2.2; FX.firework(U.rr(-15, 15), U.rr(11, 17), -34, U.pick(['#ff6b8a', '#ffd34d', '#6be0ff', '#9dff8a', '#ff9a4d', '#c59bff']), 1.7 + Math.random() * .7, 30); }
}
/* 横画面のタイトル: キャラは 名前の欄の 真上に立つ(画面の大きさや 切り欠きで 欄が動いても ずれない) */
let wx = .5, wk = '', wn = 0; const whoX = () => { const k = L.w + 'x' + L.h + L.rot; if (k !== wk || ++wn > 40) { wk = k; wn = 0; const e = document.querySelector('#title .who'), f = e && e.offsetParent; if (e && e.offsetWidth) wx = 2 * (e.offsetLeft + (f && f.classList.contains('tft') ? f.offsetLeft : 0) + e.offsetWidth / 2) / L.w - 1; } return wx; };
S.dispose = () => {};
/* kind: title / lobby / result */
S.draw = (kind, dt, o) => {
  R.setEnv(ENV); const P = L.port, bob = Math.sin(R.t * .4) * .06; let cam;
  /* 横画面では、メニューに隠れない「空いている側」の幅に4人が収まるまでカメラを引く */
  const wr = L.w / L.rem, asp = R.w / R.h, fit = (half, free, min) => Math.max(min, half / (.3443 * asp * free));
  if (kind === 'title') { cam = P ? { eye: [0, 1.75, 7.2], at: [0, 1.55, 0], fov: 46 } : { eye: [bob, 1.75, 6.4], at: [0, 1.5, 0], fov: 38 }; R.shift = [whoX(), .1 + 2 * L.ins[2] / L.h];
    if (P) {
      const top = L.ins[0] + 19*L.rem, bottom = L.h - L.ins[2] - 31.1*L.rem;
      const scale = TW.U.clamp((bottom-top)/(.36*L.h),.55,1);
      cam.eye[2] /= scale;
      R.shift = [0,1+.105*scale-(top+bottom)/L.h];
    } }
  else if (kind === 'lobby') { const hr = L.h / L.rem, D = P ? Math.max(fit(2.75, 1, 9), .235 * hr) : fit(1.66, 28.6 / wr, 9.3), y = P ? 1.12 : 1.95; cam = P ? { eye: [0, 1.2 + D * .1, D], at: [0, y, 0], fov: 38 } : { eye: [0, y + D * .114, D + .6], at: [0, y, 0], fov: 38 }; R.shift = P ? [0, 1 - ((TW.Net.online ? 30.0 : 27.1) + 2*L.ins[0]/L.rem) / hr] : [(26.6+1.12*L.ins[3]/L.rem) / wr - 1, .05]; }
  else { const pf = 38.4 / wr, D = P ? fit(3.2, 1, 9) : fit(3.15, 1 - pf, 8.6); cam = P ? { eye: [0, 1.6 + D * .1, D], at: [0, 1.25, 0], fov: 38 } : { eye: [0, 1.45 + D * .122, D], at: [0, 1.45, 0], fov: 38 }; R.shift = P ? [0, .42] : [-pf, -.04]; }
  R.camera(cam); R.shift = [0, 0]; back(dt);
  if (kind === 'title') { const j = o.hop > 0 ? Math.sin(o.hop * Math.PI) * .5 : 0; Mo.animal({ x: 0, y: .16 + j, z: 0, ry: Math.sin(R.t * .7) * .22 + (o.hop > 0 ? o.hop * 6.28 : 0), sp: o.sp, col: TW.FFA[0], s: 1.18, eye: Math.sin(R.t * .5) > .8 ? 'h' : 'n', armR: [1.9 + Math.sin(R.t * 6) * .35, .3] }); }
  if (kind === 'lobby') {
    const pos = P ? [[-1.98, 0, .3], [-.66, 0, .6], [.66, 0, .6], [1.98, 0, .3]] : [[-.84, 0, 1.2], [.84, 0, 1.2], [-.92, 1.62, -.6], [.92, 1.62, -.6]];
    if (!P) { R.at('rbox', 0, .85, -.7, 3.9, 1.5, 1.2, '#a96e42', { p: 5, c2: '#8a5634', s: 2.4 }); R.at('rbox', 0, 1.69, -.68, 4.2, .18, 1.5, '#d9a066', { p: 5, c2: '#c08a52', s: 2.4 }); for (let i = 0; i < 9; i++) R.at('rbox', -1.76 + i * .44, 1.0, -.06, .45, 1.16, .05, i % 2 ? '#ffffff' : '#e5352d', { r: 0 }); R.at('rbox', 0, 1.6, -.03, 4.04, .1, .09, '#3a2a6b'); }
    // 名札は席ごとの幅に収める。縦画面では参加コードの下、横画面では前列・後列に分ける。
    const unit = L.rem, left = L.ins[3], top = L.ins[0];
    const cell = P ? Math.min(L.w / 4, 12.3 * unit) : (25.4 * unit - .7 * left) / 2;
    const label = (k, x, y, z, m, text, col) => {
      const points = m && o.tot ? o.tot[k] : null;
      const pos = R.project(x, y, z);
      if (P) {
        pos.x = L.w / 2 + cell * (k - 1.5);
        if (m) pos.y = top + (points == null ? 7.55 : 8.65) * unit;
      } else {
        pos.x = left + .6 * unit + cell * ((k % 2) + .5);
        pos.y = Math.max(pos.y, top + (points == null ? 7.35 : 8.5) * unit);
      }
      pos.width = cell - .36 * unit; pos.points = points;
      H.tag(k, x, y, z, text, col, m && m.me, pos);
    };
    o.slots.forEach((m, k) => { const [x, y, z] = pos[k], yy = y + .16; if (m) { const c = TW.FFA[k]; Mo.animal({ x, y: yy, z, ry: -x * .1, sp: m.sp, col: c, seed: k * 1.9, crown: o.crown === k, cheer: m.hop > 0, eye: m.hop > 0 ? 'h' : 'n', stun: m.away }); Mo.ring(x, yy, z, c, .55); label(k, x, yy + (m.sp === 1 ? 2.05 : 1.78) + (o.crown === k ? .2 : 0), z, m, (m.host ? '★' : '') + m.nm, c); if (m.bub) { const s = R.project(x, yy + 2.35, z), b = m.bub, hw = b._w || (b._w = b.offsetWidth / 2 + 6); b.style.transform = 'translate(' + TW.U.clamp(s.x, hw, Math.max(hw, R.w - hw)).toFixed(0) + 'px,' + Math.max(b.offsetHeight + 6, s.y).toFixed(0) + 'px) translate(-50%,-100%)'; } } else { Mo.ring(x, yy, z, '#ffffff', .5, .4); label(k, x, yy + (!P && k >= 2 ? 1.45 : .55), z, null, TW.Net.online ? 'あいてる' : 'CPU', '#8b7fa6'); } }); H.tagsEnd();
  }
  if (kind === 'result') {
    const g = o.g, r = g.res, sl = [0, 1, 2, 3].filter(k => g.pl[k]); const ord = sl.slice().sort((a, b) => r.rank[a] - r.rank[b] || a - b), xs = ord.length === 4 ? [-.75, .75, -2.15, 2.15] : [0, -1.6, 1.6]; const xo = g.mode === 'team' ? [-.72, .72, -2.15, 2.15] : ord.length === 4 ? [0, -1.45, 1.45, 2.8] : xs;
    ord.forEach((k, i) => { const rk = r.rank[k], h = [1.05, .7, .42, .16][Math.min(3, rk)], x = xo[i] - (g.mode !== 'team' && ord.length === 4 ? .65 : 0), z = -.1 - rk * .12, c = TW.colOf(g, k), win = rk === 0; R.at('rcyl', x, 0, z, .68, h + .16, .6, win ? '#ffcc3d' : rk === 1 ? '#d9dde8' : rk === 2 ? '#d99a62' : '#a897b8', { g: .5 }); R.save(); R.move(x, h * .55 + .12, z + .605); R.decal(R.label(String(rk + 1), { c: '#fff', o: '#2a2033', w: 128, h: 128, fs: 92 }), .5, .5); R.restore(); const j = win ? Math.abs(Math.sin(R.t * 5 + k)) * .22 : 0; Mo.animal({ x, y: h + .16 + j, z, ry: -x * .08, sp: g.pl[k].sp, col: c, seed: k * 1.9, cheer: win, eye: win ? 'h' : rk === 3 ? 'c' : 'n', nod: win ? 0 : rk * .1, mouth: win ? 'o' : '' }); H.tag(k, x, h + 2.05 + j, z, g.pl[k].nm, c, k === TW.Net.slot); }); H.tagsEnd();
    o.conf = (o.conf || 0) - dt; if (o.conf < 0) { o.conf = .22; FX.rain(4, 5.4, 1.5, 5); }
  }
  FX.update(dt); FX.draw();
};
})();
