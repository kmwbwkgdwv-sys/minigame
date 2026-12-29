/* keshi-view.js — 消しゴム落としの見た目: 机・けしゴム・やじるし・カメラ */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Kit: K, Input: I, Layout: L } = TW, KE = TW.Keshi, at = R.at, cl = U.clamp, PI = Math.PI, N0 = { r: 0 }, sm = U.smooth, { BX, BZ, KD, FR, V } = KE;
/* 机の色 [上, もよう, 種類, こまかさ, よこの色]  ev=まわりの光  fl=ゆか */
const TH = {
  school: { t: ['#e6b878', '#d9a765', 5, .7, '#a87442'], e: K.day({ top: '#bfe0f7', mid: '#fff2da', bot: '#d9c3a0', sky: '#fff2da', fogC: '#f3e6cf', clouds: 0 }), fl: ['#c99f6e', '#b98d5c', 5, .5] },
  note: { t: ['#fffdf4', '#fffdf4', 0, 1, '#3f7fd0'], e: K.day({ top: '#d8ecff', mid: '#f4f8ff', bot: '#c9d6e8', sky: '#eef4ff', fogC: '#e6eefa', clouds: 0 }), fl: ['#d0a878', '#bf9664', 5, .5] },
  tray: { t: ['#ffb36a', '#ffa552', 4, .5, '#d9763a'], e: K.day({ top: '#ffe9c4', mid: '#fff6e4', bot: '#e8d0a8', sky: '#fff0d8', fogC: '#fbeed6', clouds: 0 }), fl: ['#dfe6ea', '#cdd7de', 6, .5] },
  lab: { t: ['#566070', '#4c5666', 6, .35, '#8f97a8'], e: K.day({ top: '#a8c8d8', mid: '#dcecf0', bot: '#90a8b0', sky: '#d8ecf4', fogC: '#d0e2e8', clouds: 0 }), fl: ['#b8c6c0', '#a8b6b0', 6, .5] },
  kotatsu: { t: ['#a8623a', '#985530', 5, .7, '#c8372e'], e: K.day({ sunC: '#ffe2b8', top: '#f0c890', mid: '#ffe9c8', bot: '#c89058', sky: '#ffe4c0', fogC: '#f5dcb8', clouds: 0 }), fl: ['#c8c078', '#b8b068', 5, .8] },
  ice: { t: ['#cfeeff', '#eaf8ff', 4, .7, '#7fc4ec'], e: K.env('snow'), fl: ['#e8f4ff', '#d4e8f8', 8, 1] },
  sushi: { t: ['#d9b184', '#cca172', 5, .7, '#7a3f2c'], e: K.day({ top: '#ffd8b0', mid: '#fff0dc', bot: '#d0a070', sky: '#ffeeda', fogC: '#f6e2c8', clouds: 0 }), fl: ['#4a4458', '#40394c', 6, .5] },
  wind: { t: ['#8fc98a', '#82bd7c', 0, 1, '#4f8a58'], e: K.day({ top: '#a8dcff', mid: '#e6f6ff', bot: '#a8cfe0', sky: '#e0f2ff', fogC: '#d8ecf8', clouds: 0 }), fl: ['#d8c49a', '#cab488', 5, .6] },
  neon: { t: ['#2c2a5c', '#353270', 9, .5, '#6f5cff'], e: K.night({ top: '#0d0a2c', mid: '#3a2a80', bot: '#1a1444', sky: '#8a80f0', fogC: '#1c1648', stars: 1, sunK: .7 }), fl: ['#17133a', '#1f1a4c', 9, .5] }
};
/* けしゴム: 白いゴムに 自分の色の ふくろ。上に 顔が のる */
const BOD = ['#ffffff', '#fbfbff', '#ffffff'];
KE.eraser = (g, k, s, o) => {
  const q = KD[k], w = q.r * 2, l = q.R * 2, h = q.h, c = o.c, e = o.g ? { e: .35 } : null; at('rboxs', 0, h / 2, 0, w, h, l, BOD[k], e); at('rbox', 0, h / 2, -l * .1, w + .05, h + .05, l * .56, c, Object.assign({ g: .5 }, e)); at('rbox', 0, h / 2, -l * .1, w + .07, h + .07, l * .16, '#ffffff', e);
  R.save(); R.move(0, h - .02, l * .02); R.scl([.62, .5, .38][k]); R.ry(o.hd || 0); Mo.head({ sp: g.who(s).sp, seed: s, band: c, eye: o.eye || 'n' }); R.restore();
};
Object.assign(TW.KeshiG.prototype, {
  build() {
    const M = this.map, T = this.T = TH[M.th]; this.env = Object.assign({}, T.e, { sh: [0, 0, 0, 12.5], fog: [40, 110] });
    this.st = R.makeStatic(() => {
      R.noShadow(1); at('plane', 0, -9, 0, 120, 1, 120, T.fl[0], { p: T.fl[2], c2: T.fl[1], s: T.fl[3] }); R.noShadow(0); /* 机の あし */ for (const x of [-1, 1]) for (const z of [-1, 1]) R.limb(x * (BX - 3), -.4, z * (BZ - 1.9), x * (BX - 2.4), -9, z * (BZ - 1.5), .22, '#6a7080', null, 'cyll');
      /* ゆかの 小物 */ const r = U.rng(this.cfg.seed % 97); for (let i = 0; i < 12; i++) { const a = i / 12 * U.TAU + r() * .4, d = 11 + r() * 7; const x = Math.cos(a) * d * 1.15, z = Math.sin(a) * d * .8; if (Math.abs(x) < 5) continue; R.save(); R.move(x, -9, z); R.ry(r() * 6); const k = i % 4; if (k === 0) { at('rbox', 0, .3, 0, 2, .5, 1.5, U.pick(['#e5533d', '#3f7fd0', '#4fae5c', '#ffc21a']), N0); at('rbox', 0, .3, .04, 1.9, .4, 1.5, '#ffffff', N0); } else if (k === 1) at('sph', 0, .8, 0, .8, .8, .8, '#ff8a5a', { p: 13, c2: '#ffffff', s: 3 }); else if (k === 2) { R.rz(1.57); at('hex', -.3, -1.4, 0, .22, 2.4, .22, '#ffc21a'); at('rcone', -.3, 1, 0, .22, .5, .22, '#f2d6b0'); } else at('rboxs', 0, .45, 0, 1.3, .9, .8, '#8f7fd0'); R.restore(); }
    });
    this.wh = -1; this.kk = {}; if (!this.demo) I.onPtr = (k, p, e) => this.ptr(k, p, e); this.cf = 0; this.dsh = [0, 0, 0];
  },
  dispose() { if (!this.demo) I.onPtr = null; },
  camera(dt) {
    const P = L.w / Math.max(1, L.h), k = Math.round(R.w) + 'x' + Math.round(R.h); if (this.ck1 !== k) { this.ck1 = k; const m = P > 1.9 ? 1.9 : .5; this.c0 = R.fit({ pts: [[-BX - m, 0, BZ + .5], [BX + m, 0, BZ + .5], [-BX - m, .9, -BZ - .2], [BX + m, .9, -BZ - .2]], pitch: 57, fov: 32, mt: .15, mb: .035, ml: .015, mr: .015 }); }
    const c = this.c0, t = this.t; if (t < 0 && t > -90) { const f = 1 - sm(-4, -.4, t), z = 1 + f * .35, q = f * .5, dx = c.eye[0] - c.at[0], dy = c.eye[1] - c.at[1], dz = c.eye[2] - c.at[2]; return Object.assign({}, c, { eye: [c.at[0] + (dx * Math.cos(q) - dz * Math.sin(q)) * z, c.at[1] + dy * (1 - f * .3) * z, c.at[2] + (dx * Math.sin(q) + dz * Math.cos(q)) * z] }); } return c;
  },
  /* 机。外がわの わくは せまくなると おちていく */
  desk(dt) {
    const T = this.T, W = this.W, o = { p: T.t[2], c2: T.t[1], s: T.t[3], g: this.map.th === 'ice' ? 1 : .35 }, M = this.map; const lv = z => [BX - z * 1.15, BZ - z * .82], c2 = lv(2); at('box', 0, -.27, 0, c2[0] * 2, .54, c2[1] * 2, T.t[0], o); const warn = W.ph < 2 && (W.tn === 6 && W.sz === 0 || W.tn === 9 && W.sz === 1), bl = .5 + .5 * Math.sin(R.t * 7);
    for (const z of [0, 1]) { const a = lv(z), b = lv(z + 1); if (W.sz > z) this.dsh[z] += dt; else this.dsh[z] = 0; const f = this.dsh[z]; if (f > 1.3) continue; const dy = -11 * f * f, tl = f * 1.1, w = warn && W.sz === z, col = w ? R.mix(T.t[0], '#ff4a3a', .25 + .45 * bl) : T.t[0], oo = w ? Object.assign({}, o, { c2: R.mix(T.t[1], '#ff4a3a', .25 + .45 * bl), e: .15 * bl }) : o;
      for (const k of [-1, 1]) { R.save(); R.move(k * (a[0] + b[0]) / 2, dy, 0); R.rz(-k * tl); at('box', 0, -.27, 0, a[0] - b[0], .54, a[1] * 2, col, oo); R.restore(); R.save(); R.move(0, dy, k * (a[1] + b[1]) / 2); R.rx(k * tl); at('box', 0, -.27, 0, b[0] * 2, .54, a[1] - b[1], col, oo); R.restore(); } }
    if (!W.sz) for (const k of [-1, 1]) { at('rbox', 0, -.3, k * (BZ + .06), BX * 2 + .2, .42, .12, T.t[4]); at('rbox', k * (BX + .06), -.3, 0, .12, .42, BZ * 2 + .2, T.t[4]); }
    if (M.th === 'note') { const X = BX - W.sz * 1.15, Z = BZ - W.sz * .82; for (let z = -4; z <= 4; z++) if (Math.abs(z * .98) < Z) at('box', 0, .006, z * .98, X * 2 - .1, .008, .03, '#a9cdf2', N0); for (const x of [-1, 1]) at('box', x * .85, .008, 0, .035, .008, Z * 2, '#ff9a9a', N0); }
    if (M.ho) for (const q of M.ho) { at('disc', q[0], .012, q[1], q[2], 1, q[2], '#12161e', N0); at('ringt', q[0], .03, q[1], q[2] * 1.06, 1, q[2] * 1.06, '#c8d2de', { g: 1 }); at('disc', q[0], .016, q[1], q[2] * .3, 1, q[2] * .3, '#39424f', N0); }
    if (M.rot) { const an = this.rotA(); R.save(); R.ry(an); at('cyl', 0, 0, 0, M.rot, .05, M.rot, '#c8372e', { p: 13, c2: '#b02c26', s: 8, g: .6 }); at('ringt', 0, .07, 0, M.rot * .98, 1, M.rot * .98, '#ffd34d', { g: 1 }); for (let i = 0; i < 6; i++) { R.save(); R.ry(i / 6 * U.TAU); R.move(0, .056, M.rot * .72); at('chev', 0, 0, 0, .45, .01, .4, '#ffd34d', N0); R.restore(); } R.restore(); }
  },
  rotA() { const W = this.W; if (!this.map.rot) return 0; const b = (W.tn - 1) * 1.05; return W.ph === 2 ? b + 1.05 * sm(.1, .9, this.simT - W.pt) : b; },
  props(dt) {
    const M = this.map, W = this.W, T = R.t; (M.wl || []).forEach((w, i) => {
      if (w[5] && W.sz) return; const [x, z, a, b, k] = w; if (k === 'pcase') { at('rboxs', x, .42, z, a * 2, .84, b * 2, '#4a6ab8', { g: .4 }); at('box', x, .85, z, a * 1.8, .03, .06, '#ffd34d', N0); at('rboxs', x + a - .15, .86, z, .22, .12, .16, '#ffd34d'); for (let j = 0; j < 3; j++) at('sphl', x - a * .5 + j * a * .5, .62, z + b - .02, .1, .1, .04, ['#ff7ab0', '#ffe14a', '#7fe0a0'][j], N0); }
      else if (k === 'ruler') { at('rbox', x, .1, z, a * 2, .2, b * 2, '#ffe98a', { g: .8 }); for (let j = 0; j < 25; j++) at('box', x - a + (j + .5) * a * 2 / 25, .205, z + b * .45 * (z < 0 ? 1 : -1), .025, .01, j % 5 ? b * .6 : b * 1.1, '#7a5a2a', N0); }
      else if (k === 'rim') at('rboxs', x, .24, z, a * 2 + .1, .48, b * 2 + .1, '#ff8a3a', { g: .7 }); else if (k === 'milk') { at('rbox', x, .7, z, a * 2, 1.4, b * 2, '#ffffff', { p: 13, c2: '#6fc0ff', s: 2 }); at('wedge', x, 1.4, z, a * 2, .5, b * 2, '#ffffff'); at('box', x, 1.55, z + b * .5, .5, .3, .03, '#3f7fd0', N0); }
      else { const h = k === 'book' ? .7 : .6; for (let j = 0; j < 3; j++) at('rbox', x + (j - 1) * .04, .12 + j * h / 3, z, a * 2, h / 3 - .02, b * 2, ['#e5533d', '#3f7fd0', '#ffc21a'][j]); }
    });
    (M.po || []).forEach((p, i) => { const [x, z, r, , k] = p, hb = this.bp && this.bp[i] !== undefined ? Math.max(0, 1 - (this.simT - this.bp[i]) * 5) : 0;
      if (k === 'ring') { R.save(); R.move(x, .05, z); R.rx(PI / 2); R.ry(0); R.restore(); R.save(); R.move(x, .1, z); R.rz(PI / 2); at('torust', 0, 0, 0, r * 1.7, .6, r * 1.7, '#c8d0dc', { g: 1 }); R.restore(); at('cyll', x, 0, z, r * .8, .06, r * .8, '#39424f'); }
      else if (k === 'bowl') { at('frus', x, .62, z, r, -.62, r, '#fff8ee', { g: .7 }); at('ringt', x, .62, z, r, 1, r, '#e5533d'); at('disc', x, .56, z, r * .9, 1, r * .9, '#c98a4a', { p: 4, c2: '#e0a860', s: 1.4 }); for (let j = 0; j < 3; j++) at('sphl', x + Math.cos(j * 2.1) * r * .4, .6, z + Math.sin(j * 2.1) * r * .4, .16, .1, .16, ['#ff8a3a', '#7fc46a', '#fff1c9'][j]); }
      else if (k === 'pudding') { at('rcyl', x, 0, z, r, .1, r, '#ffffff'); at('frus', x, .08, z, r * .86, .8, r * .86, '#ffd86b', { g: .6 }); at('frus', x, .86, z, r * .62, .1, r * .62, '#8a4a1c', { g: 1 }); at('sphl', x, 1.04, z, .13, .13, .13, '#e5283c', { g: 1 }); }
      else if (k === 'beaker') { at('cyl', x, .02, z, r, 1.1, r, '#dff6ff', { a: .42, g: 1 }); at('cyl', x, .04, z, r * .9, .6, r * .9, i ? '#ff7ab0' : '#5ad0ff', { a: .8, e: .3 }); at('ringt', x, 1.12, z, r, 1, r, '#ffffff'); }
      else if (k === 'ice') { at('hex', x, 0, z, r * 1.08, .55, r * 1.08, '#9fdcff', { g: 1 }); at('hex', x, .5, z, r * .86, .16, r * .86, '#ffffff', { g: 1 }); }
      else if (k === 'teapot') { at('sph', x, .52, z, r, .5, r * .95, '#4a8a7a', { g: .8 }); at('sphl', x, 1.04, z, .12, .12, .12, '#ffd34d'); R.limb(x + r * .7, .5, z, x + r * 1.25, .85, z, .11, '#4a8a7a', null, 'cyll'); }
      else if (k === 'bump') { at('rcyl', x, 0, z, r * (1 + hb * .1), .5, r * (1 + hb * .1), ['#ff5aa8', '#5ad0ff', '#ffe14a', '#7fe08a', '#b07bff'][i], { e: .35 + hb * .8 }); at('ringt', x, .52, z, r * (.8 + hb * .3), 1, r * (.8 + hb * .3), '#ffffff', { e: .8 }); }
    });
    /* せんぷうき */ const w = W.ph === 1 ? this.wn : this.wind(); if (w) { const x = -Math.sin(w[2]) * (BX + 2.1), z = -Math.cos(w[2]) * (BZ + 1.7), sp = W.ph === 1 ? 16 : 4; R.save(); R.move(x, -.6, z); R.ry(w[2]); at('cyll', 0, -.8, 0, .12, 1.7, .12, '#e8f0f8'); at('rcyl', 0, -.9, 0, .7, .16, .7, '#8fd0ff'); R.move(0, 1.4, 0); R.rx(PI / 2); at('torust', 0, .1, 0, 1.15, .4, 1.15, '#ffffff'); R.ry(R.t * sp); for (let j = 0; j < 4; j++) { R.save(); R.ry(j * PI / 2); at('rboxs', 0, .1, .55, .5, .05, .95, '#5ab0ff', { a: .9 }); R.restore(); } R.restore();
      if (W.ph < 2) for (let j = 0; j < 5; j++) { const f = (R.t * (W.ph ? 1.4 : .5) + j / 5) % 1, q = (f - .5) * 9; R.save(); R.move(Math.sin(w[2]) * q + Math.cos(w[2]) * (j % 3 - 1) * 2.4, .03, Math.cos(w[2]) * q - Math.sin(w[2]) * (j % 3 - 1) * 2.4); R.ry(w[2]); at('chev', 0, 0, 0, .7, .01, .7, '#ffffff', { a: .55 * Math.sin(f * PI), r: 0 }); R.restore(); } }
  },
  draw(dt) {
    const W = this.W, B = this.B, t = this.simT, me = this.A[this.me], ov = W.ov; R.drawStatic(this.st); this.desk(dt); this.props(dt); const my = !this.demo && me && this.isMe(me.s) ? me : this.demo ? this.A[0] : null, an = this.map.rot && W.ph === 2 ? this.rotA() - (W.tn - 1) * 1.05 : 0;
    B.forEach((b, i) => {
      if (b.on !== 1 && b.on !== 2) return; if (b.on === 2 && (b.y === undefined || b.y < -8.9)) return; let x = b.x + (b.ox || 0), z = b.z + (b.oz || 0), a = b.a, y = 0, sc = 1; if (b.on === 1 && an && Math.hypot(x, z) < this.map.rot) { const c = Math.cos(an), n = Math.sin(an); [x, z] = [x * c + z * n, -x * n + z * c]; a += an; }
      R.save(); if (b.on === 2) { y = b.y; if (b.hl) { sc = cl(1 + y * .5, 0, 1); y = 0; if (sc < .02) { R.restore(); return; } } } R.move(x, y, z); if (b.on === 2 && !b.hl) { R.ry(a); R.rx(Math.min(2.6, (b.tu || 0) * .45)); } else R.ry(a); if (sc !== 1) R.scl(sc); const mv = Math.hypot(b.vx, b.vz);
      if (b.s >= 0) { const sel = my && W.ph === 0 && this.live() && my.pc === i, mine = my && b.s === my.s && W.ph === 0; const w1 = ov && this.winSlots().includes(b.s); if (w1) R.move(0, Math.abs(Math.sin(R.t * 6 + i)) * .5, 0); else if (sel && !my.ok) R.move(0, Math.abs(Math.sin(R.t * 5)) * .07, 0); KE.eraser(this, b.k, b.s, { c: this.col(b.s), eye: b.on === 2 ? 'x' : w1 ? 'h' : mv > 3 ? 'x' : 'n', g: mine && sel, hd: b.on === 1 && !w1 && mv < .3 ? cl(U.wrap(-a), -2.2, 2.2) : 0 }); }
      else if (b.k === 4) { at('sph', 0, .44, 0, .5, .44, .5, '#ff9a2e', { p: 4, c2: '#ff8a1a', s: 2, g: .5 }); at('sphs', 0, .86, 0, .09, .05, .09, '#4f9e48'); } else if (b.k === 5) { R.move(0, .17, 0); R.rx(PI / 2); at('hex', 0, -1.2, 0, .18, 2.05, .18, '#ffc21a'); at('cone', 0, .85, 0, .18, .38, .18, '#f2d6b0'); at('cone', 0, 1.08, 0, .07, .15, .07, '#3a3048'); at('cyll', 0, -1.32, 0, .18, .16, .18, '#ff7ab0'); }
      else if (b.k === 3 && b.on === 1) at('sphl', 0, .18, 0, .24, .18, .24, b.cs !== undefined ? this.col(b.cs) : '#ffffff', { p: 8, c2: '#ffffff', s: 3 }); R.restore();
    });
    /* 自分の けしゴムの しるし */ if (my && W.ph === 0 && this.live()) for (let j = 0; j < 3; j++) { const b = B[my.s * 3 + j]; if (b && b.on === 1) Mo.ring(b.x, .02, b.z, this.col(my.s), KD[b.k].R + .22, my.pc === my.s * 3 + j ? .95 : .4); }
    if (my && W.ph === 0 && this.live() && !ov) this.arrow(my); this.kids(dt);
  },
  /* 飛ぶ向きと、何も なければ 止まる所 */
  arrow(a) {
    const W = this.W, b = a.pc >= 0 ? this.B[a.pc] : null, c0 = b ? null : this.crumb(a.s); if (a.pc < 0 && !W.ot[a.s]) return; const x = b ? b.x : c0[0], z = b ? b.z : c0[1], k = b ? b.k : 3; if (!b) at('sphl', x, .2, z, .24, .2, .24, this.col(a.s), { p: 8, c2: '#ffffff', s: 3 }); if (a.pw <= .02) { if (!b) Mo.ring(x, .02, z, this.col(a.s), .55, .9); return; }
    const u = Math.sin(a.an), v = Math.cos(a.an), sp = V(k, a.pw), D = sp * sp / (2 * FR * (this.map.fr || 1)), col = a.pw > .75 ? '#ff4a3a' : a.pw > .4 ? '#ffb02e' : '#5fd86a', n = Math.min(26, Math.floor(D / .55)), X = BX - W.sz * 1.15, Z = BZ - W.sz * .82; let out = false, ex = x, ez = z; const r0 = KD[k].R + .15;
    for (let i = 1; i <= n; i++) { const d = i * .55, px = x + u * d, pz = z + v * d; if (Math.abs(px) > X || Math.abs(pz) > Z) { out = true; break; } ex = px; ez = pz; if (d < r0) continue; at('disc', px, .03, pz, .1, 1, .1, '#ffffff', { a: .95 - i / n * .4, r: 0, e: .8 }); }
    if (!out && !this.map.wd) { ex = x + u * D; ez = z + v * D; at('ring', ex, .035, ez, .5, 1, .5, '#ffffff', { a: .9, e: .8, r: 0 }); } else if (out) { at('ring', ex, .035, ez, .55, 1, .55, '#ff3a2a', { a: .7 + .3 * Math.sin(R.t * 9), e: 1, r: 0 }); }
    const m = 1 + Math.round(a.pw * 3); for (let i = 0; i < m; i++) { const d = r0 + .35 + i * .5; R.save(); R.move(x + u * d, .32, z + v * d); R.ry(a.an); at('chev', 0, 0, 0, .62, .12, .6, col, { e: .55 }); R.restore(); }
    /* ゴムひも */ const l = .5 + a.pw * 1.9, q = r0 - .1; R.limb(x - u * q, .22, z - v * q, x - u * (q + l), .22, z - v * (q + l), .07, a.ok ? '#ffffff' : col, { e: .5 }, 'cyll'); at('sphl', x - u * (q + l), .22, z - v * (q + l), .17, .17, .17, a.ok ? '#ffffff' : col, { e: .5 });
  },
  /* 机の よこで 見ている みんな */
  kids(dt) { this.slots.forEach((s, i) => { const c = KE.K.COR[this.cs[s]], a = this.A[s], wn = !!this.W.ov && this.winSlots().includes(s), x = c[0] * (BX + 1.75), z = c[1] * 1.9 - .2; R.save(); R.move(x, -2.15, z); R.scl(1.75); Mo.animal({ x: 0, y: wn ? Math.abs(Math.sin(R.t * 6)) * .25 : 0, z: 0, ry: Math.atan2(-x, -z * .4), sp: this.who(s).sp, col: this.col(s), seed: s * 1.7, run: 0, mv: 0, cheer: wn || (this.W.ph === 0 && a.ok && this.live()), eye: wn ? 'h' : this.W.ot[s] ? 'x' : undefined }); R.restore(); if (this.W.ov || this.t < 0 || L.w / L.h > 1.6) H.tag(s, x, 1.6, z, this.nm(s), this.col(s), this.isMe(s)); }); },
  hud() {
    const W = this.W, me = this.A[this.me], t = this.simT, live = this.live(); this.timerTxt = !live || W.ph ? (W.ov ? '' : W.ph ? 'ポン！' : '') : String(Math.max(0, Math.ceil(this.aimT() - (t - W.pt)))); const e = document.getElementById('timer'); if (live && !W.ph && this.aimT() - (t - W.pt) < 4) e.classList.add('hot');
    let m = ''; if (live && !this.demo && me && this.isMe(me.s) && W.ph === 0) m = me.ok ? 'みんなが きめるのを まっているよ' : W.ot[me.s] ? 'けしカスを 引いて はなそう' : I.by === 'touch' || L.touch ? 'けしゴムを さわって うしろへ 引いて はなそう' : 'けしゴムを うしろへ 引いて はなそう'; else if (live && W.ph === 0) m = W.tn + '回め'; H.mission(m);
  }
});
})();
