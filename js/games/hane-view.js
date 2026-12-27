/* hane-view.js — 墨ぬり羽根つきの見た目: コート・羽根・羽子板・顔の墨 */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Kit: K, Layout: L } = TW, HN = TW.Hane, at = R.at, PI = Math.PI, N0 = { r: 0 }, cl = U.clamp, INK = '#17122a';
/* ---------- 顔の墨(頭の中の座標で かく) ---------- */
const P = (x, y) => [x, y, .455 * Math.sqrt(Math.max(.06, 1 - (x / .5) ** 2 - (y / .45) ** 2))], line = (L2, r = .02) => { for (let i = 1; i < L2.length; i++) R.limb(...P(...L2[i - 1]), ...P(...L2[i]), r, INK, N0, 'cyls'); }, circ = (x, y, r) => { const q = []; for (let i = 0; i <= 10; i++) q.push([x + Math.cos(i / 10 * U.TAU) * r, y + Math.sin(i / 10 * U.TAU) * r]); line(q, .022); };
const MK = [() => circ(.18, .03, .14), () => { line([[-.33, -.05], [-.19, -.19]], .024); line([[-.19, -.05], [-.33, -.19]], .024); }, () => { for (const y of [.19, .25, .31]) line([[-.1, y], [.1, y]], .02); }, () => { for (const k of [-1, 1]) for (const j of [0, 1]) line([[k * .17, -.17 - j * .07], [k * .36, -.13 - j * .11]], .018); }, () => { const p = P(0, -.05); at('sphs', p[0], p[1], p[2] + .04, .085, .07, .06, INK, N0); }, () => circ(-.18, .03, .14), () => { for (let i = -2; i <= 2; i++) at('sphs', ...P(i * .07, -.27 + Math.abs(i) * .02), .05, .05, .05, INK, N0); }, () => { line([[.3, .24], [.36, .1], [.28, .12]], .02); at('sphs', ...P(-.3, .2), .06, .07, .03, INK, N0); }];
const inkF = HN.inkF = n => { for (let i = 0; i < Math.min(n, MK.length); i++) MK[i](); };
/* ---------- 羽根・羽子板 ---------- */
const FC = ['#ff5a6e', '#ffd23f', '#5fc344', '#3f9ff2', '#ffffff'];
const shut = (x, y, z, dx, dy, dz, s, sp) => { const l = Math.hypot(dx, dy, dz) || 1, yw = Math.atan2(dx, dz), pt = Math.asin(cl(dy / l, -1, 1)); R.save(); R.move(x, y, z); R.ry(yw); R.rx(-pt); R.rz(sp); R.scl(s); at('sphl', 0, 0, .16, .11, .11, .11, '#2a2033', { g: .9 }); at('cyls', 0, 0, 0, .001, .001, .001, INK); for (let i = 0; i < 5; i++) { const a = i / 5 * U.TAU; R.limb(0, 0, .08, Math.cos(a) * .2, Math.sin(a) * .2, -.34, .035, FC[i], N0, 'cyls'); at('sphs', Math.cos(a) * .22, Math.sin(a) * .22, -.36, .08, .08, .13, FC[i], N0); } R.restore(); };
const ita = (c) => { R.limb(0, -.02, 0, 0, .2, 0, .032, '#8a5a34', N0, 'cyls'); R.save(); R.move(0, .48, 0); at('frus4', 0, -.26, 0, .13, .6, .035, '#e8c088'); at('rbox', 0, .12, 0, .38, .46, .06, '#e8c088'); at('rbox', 0, .1, .034, .28, .34, .02, c, N0); at('sphs', 0, .12, .05, .07, .07, .02, '#fff6dc', N0); R.restore(); };
Object.assign(TW.HaneG.prototype, {
  build() {
    const M = this.map, th = M.th, C = this.C, f = K.TH[th].fld, W = this.CX, D = this.CZ; this.env.fog = [30, 90]; this.env.sh = [0, 0, 0, W + 2.6];
    this.st = R.makeStatic(() => {
      R.save(); if (this.yaw) R.ry(this.yaw); K.ground({ th, bx: W + 1.7, bz: D + .8, seed: 4, mg: .4 }); R.restore();
      for (const s of this.slots) { const z = this.Z[s], c = this.col(s); if (this.team && this.ix[s]) continue; const w = z[1] - z[0], d = z[3] - z[2], x = (z[0] + z[1]) / 2, y = (z[2] + z[3]) / 2; at('box', x, .012, y, w - .12, .02, d - .12, R.mix(f[0], c, .34), { p: 1, c2: R.mix(f[1], c, .4), s: .5 }); }
      const ln = (x0, z0, x1, z1, w = .11) => { const l = Math.hypot(x1 - x0, z1 - z0); R.save(); R.move((x0 + x1) / 2, .035, (z0 + z1) / 2); R.ry(Math.atan2(x1 - x0, z1 - z0)); at('box', 0, 0, 0, w, .02, l + w, '#ffffff', { r: 0, e: .25 }); R.restore(); }; for (const k of [-1, 1]) { ln(-W, k * D, W, k * D); ln(k * W, -D, k * W, D); }
      /* まん中の 低い ひも */ const rope = (x0, z0, x1, z1) => { const n = 6; for (let i = 0; i <= n; i++) { const x = U.lerp(x0, x1, i / n), z = U.lerp(z0, z1, i / n); at('cyll', x, 0, z, .07, .52, .07, i % 2 ? '#e5352d' : '#fff6e2'); at('sphs', x, .56, z, .1, .1, .1, '#ffd23f'); } R.limb(x0, .46, z0, x1, .46, z1, .035, '#fff6e2', N0, 'cyll'); }; if (this.half === 1) rope(0, -D, 0, D); else if (this.half === 2) rope(-W, 0, W, 0); else { rope(-W, 0, W, 0); rope(0, -D, 0, D); }
    });
    const q = 1; this.camPts = [[-W - .7 * q, 0, D + .35], [W + .7, 0, D + .35], [-W - .2, 1.7, -D], [W + .2, 1.7, -D]]; this.pitch = 42; this.fov = 32; this.mt = .16; this.mb = .02;
    this.ui = H.ui('<div class="hn"><div class="hnb"></div><div class="hnh"></div></div>'); this.uB = this.ui.querySelector('.hnb'); this.uH = this.ui.querySelector('.hnh'); this.kk = {};
  },
  mkCam() { return R.fit({ pts: this.camPts, pitch: this.pitch, fov: this.fov, mt: this.mt, mb: this.mb, ml: .01, mr: L.touch && !this.demo ? .1 : .02 }); },
  camera(dt) { const c = TW.Game.prototype.camera.call(this, dt), ov = this.W.ov; let e = c.eye, a = c.at, f = c.fov; const y = this.yaw ? -1 : 1; if (y < 0) { e = [-e[0], e[1], -e[2]]; a = [-a[0], a[1], -a[2]]; } if (ov) { /* さいごは 4人ならんで 墨だらけの顔を見せる */ const u = this.t - ov.t, k = U.smooth(.1, 1, u), m = U.smooth(2.4, 3.2, u) * 1.75 * y, w = R.w / R.h > 1.5 ? 0 : 3; e = [U.lerp(e[0], m, k), U.lerp(e[1], 1.75, k), U.lerp(e[2], (8.6 + w) * y, k)]; a = [U.lerp(a[0], m, k), U.lerp(a[1], .85, k), U.lerp(a[2], 0, k)]; } return Object.assign({}, c, { eye: e, at: a, fov: f }); },
  draw(dt) {
    const t = R.t, st = this.simT, th = this.map.th, F = this.foc(); R.drawStatic(this.st, true); K.fall(th, dt, 9, -8, 7); const zs = this.map.z || 1;
    if (!this.W.ov || this.t - this.W.ov.t < .1) this.F.forEach((f, i) => { const q = f.q, p = this.at(q), c = this.half === 1 ? TW.TEAMC[this.cfg.tm[q[2]]][0] : this.col(q[2]), me = this.mine(F, q); if (st < q[7] - .55) return; const e = this.at(q, st + .03), k = q[9]; let dx = e.x - p.x, dy = e.y - p.y, dz = e.z - p.z; if (p.u < 0) { dx = .01; dy = -1; dz = 0; } const s = 1.55 * zs * (p.u < 0 ? cl(1 + p.u * q[8] / .5, .1, 1) : 1);
      if (p.u < 1.02) { shut(p.x, p.y + .1, p.z, dx, dy, dz, s, t * 9); if (k === 1) { R.sprite(p.x, p.y + .1, p.z, 1.5, '#ff9a2e', .7, 0); if (Math.random() < dt * 60) FX.add({ x: p.x, y: p.y + .1, z: p.z, life: .35, s0: .5, s1: 0, col: '#ffb02e', k: 0, add: 1 }); } else if (Math.random() < dt * 30) FX.add({ x: p.x, y: p.y + .1, z: p.z, life: .4, s0: .2, s1: .02, col: '#ffffff', k: 1, a: .5 }); } else shut(p.x, .14, p.z, 1, .1, .3, s, 0);
      at('disc', p.x, .05, p.z, .26 * zs, 1, .26 * zs, '#1a1430', { a: .35, r: 0 }); if (p.u < 1.02) { const r = .62, g = cl((.93 - p.u) / .93, 0, 1); at('disc', q[5], .045, q[6], r * zs, 1, r * zs, c, { a: me ? .5 + Math.sin(t * 12) * .15 : .25, r: 0, e: .5 }); at('ringt', q[5], .05, q[6], r * zs * 1.13, 1, r * zs * 1.13, '#2b2250', { a: me ? .8 : .4, r: 0 }); at('ringt', q[5], .055, q[6], r * zs, 1, r * zs, '#ffffff', { a: me ? 1 : .5, r: 0, e: 1 }); if (me) { const o = r + g * 1.9; at('ring', q[5], .057, q[6], o * 1.05, 1, o * 1.05, '#2b2250', { a: .5, r: 0 }); at('ring', q[5], .06, q[6], o, 1, o, '#ffffff', { a: .95, r: 0, e: 1 }); } } void i; });
    for (const s of this.slots) this.man(this.A[s], dt, t, st);
  },
  man(a, dt, t, st) {
    const s = a.s, u = (st - a.sw) / .24, sw = u >= 0 && u < 1, win = this.W.ov && this.winSlots().includes(s), n = a.ink, c = this.col(s), o = { y: Math.abs(Math.sin(t * 10)) * .3 * a.jy, onHead: n ? () => inkF(n) : undefined }; if (win) { o.ry = this.yaw; o.y = Math.abs(Math.sin(t * 8 + s)) * .3; } else { o.armR = sw ? [.7, -1.5 + U.easeOut(u) * 3.6] : [.75, .55]; if (a.sad > 0) { o.eye = 'c'; o.mouth = 'o'; o.nod = .18; } o.tool = (k, x, y, z, dx, dy, dz) => { if (k < 0) return; R.save(); R.move(x, y, z); const yw = Math.atan2(dx, dz), pt = Math.acos(cl(dy, -1, 1)); R.ry(yw); R.rx(pt * (sw ? 1 : .45)); R.scl(1.15); ita(c); R.restore(); }; }
    if (this.W.ov && this.t - this.W.ov.t > .1) { const y = this.yaw ? -1 : 1, i = this.slots.indexOf(s); o.x = (i - (this.slots.length - 1) / 2) * 1.32 * y; o.z = 0; o.ry = this.yaw; o.mv = 0; o.armR = win ? undefined : [.5, .2]; if (!win) delete o.tool; if (o.armR === undefined) delete o.armR; this.animal(a, o); this.tag(Object.assign({}, a, { x: o.x, z: 0, y: 0 }), 2.05); return; }
    this.ringOf(a, .04); this.animal(a, o); this.tag(a, 1.95);
  },
  hud() {
    const F = this.foc(), k = this.kk, set = (n, v, f) => { if (k[n] !== v) { k[n] = v; f(v); } }, t = this.simT; set('b', Math.round(this.blot * 20), v => { this.uB.style.opacity = Math.min(.92, v / 12); }); const h = !this.isMe(F.s) || !this.live() || t > 11 ? '' : t < 5 ? '羽根が 落ちてくる <b>まる</b>へ 走ろう' : (L.touch ? '近くに来たら <b>打つ</b>！ スティックで ねらう' : '近くに来たら <b>スペース</b>！ 動くキーで ねらう'); set('h', h, v => { if (v) this.uH.innerHTML = v; this.uH.className = 'hnh' + (v ? ' on' : ''); });
  }
});
})();
