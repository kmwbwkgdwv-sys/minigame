/* bowl-view.js — ボウリングの見た目: レーン・ピン・カメラ・スコア表 */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Kit: K, Input: I, Layout: L } = TW, BW = TW.Bowl, at = R.at, PI = Math.PI, N0 = { r: 0 }, cl = U.clamp, sm = U.smooth, { W, HZ, RB, END } = BW, { LG, RUN } = BW.K;
R.defMesh('bpin', R.G.lathe([[0, 0], [.088, 0], [.102, .03], [.135, .15], [.152, .28], [.142, .4], [.1, .53], [.066, .63], [.07, .71], [.088, .82], [.08, .9], [.048, .945], [0, .955]], 14, 80));
/* こけしの顔の ついたピン */
const pin = (c, wob) => { at('bpin', 0, 0, 0, 1, 1, 1, '#fffaf0', { g: .8 }); at('cyll', 0, .55, 0, .097, .05, .097, c, N0); at('cyll', 0, .2, 0, .152, .16, .152, c, { p: 13, c2: '#fffaf0', s: 7 }); for (const k of [-1, 1]) at('sphs', k * .034, .83, .083, .013, .02, .008, '#2a2033', N0); at('sphs', 0, .785, .084, .012, .007, .006, '#e5352d', N0); at('sphs', 0, .93, 0, .062, .04, .062, '#2f2438', N0); };
const mat = q => { const [x, y, z, w] = q; return [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y), 2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x), 2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]; };
Object.assign(TW.BowlG.prototype, {
  build() {
    const M = this.map, th = this.th = M.th, t = K.TH[th], n = this.slots.length, HW = n * LG / 2;
    this.st = R.makeStatic(() => {
      R.save(); R.move(0, -.42, -9); K.ground({ th, bx: HW + 3.4, bz: 15.5, fen: false, seed: 5 }); R.restore();
      at('rbox', 0, -.24, 3.4, HW * 2 + 1.6, .42, 6.8, M.ln[1], { p: 5, c2: R.mul(M.ln[1], .88), s: 1.5 }); at('box', 0, -.02, 3.4, HW * 2 + 1.2, .04, 6.6, M.ln[1], { p: 2, c2: M.ln[0], s: .9 });
      this.slots.forEach((s, k) => {
        const x = this.lx[s], c = this.col(s); at('box', x, -.17, -9.9, W * 2, .34, 23.6, M.ln[0], { p: 2, c2: M.ln[1], s: 1.9, g: M.ice ? 1 : .5 }); at('box', x, -.17, HZ - .9, W * 2 - .02, .345, 4.4, R.mix(M.ln[0], '#ffffff', .4), { p: 2, c2: M.ln[1], s: 1.9 });
        for (const q of [-1, 1]) { at('box', x + q * (W + .2), -.33, -10.2, .42, .06, 24, '#4d4560'); at('rbox', x + q * (W + .5), -.13, -10.2, .22, .5, 24, c, { g: .5 }); if (this.bmp) R.limb(x + q * (W + .1), .22, -.6, x + q * (W + .1), .22, -19.4, .09, '#ffffff', { p: 0, g: .8 }, 'cyll'); }
        at('box', x, .012, 0, W * 2, .02, .1, '#e5352d', N0); for (let j = -2; j <= 2; j++) { R.save(); R.move(x + j * .44, .012, -4.6 - (2 - Math.abs(j)) * .5); R.ry(PI); at('chev', 0, 0, 0, .2, .01, .34, '#a8552e', N0); R.restore(); } for (const j of [-1, -.5, .5, 1]) at('disc', x + j, .012, -1.8, .05, 1, .05, '#a8552e', N0);
        /* 奥の 機械と 看板 */ at('box', x, -.9, END - 1.6, W * 2 + 1.2, .1, 3, '#1c1730'); for (const q of [-1, 1]) at('rbox', x + q * (W + .62), .8, END - .4, .36, 2.9, 3.8, R.mul(c, .8)); at('box', x, .9, END - 2.9, W * 2 + 1.6, 3.4, .2, '#241c3a'); at('rboxs', x, 2.75, END + .9, W * 2 + 2, 1.7, .5, c, { g: .5 }); at('rbox', x, 2.75, END + 1.14, W * 2 + 1.5, 1.24, .1, '#fff8ea'); for (const q of [-1.15, 1.15]) at('star', x + q, 2.5, END + 1.2, .3, .04, .3, '#ffc21a', N0); for (let j = 0; j < 7; j++) at('sphl', x - W - .7 + j * (W * 2 + 1.4) / 6, 3.66, END + .95, .13, .13, .13, ['#ffd23f', '#ff7ab0', '#6fd0ff'][j % 3], { e: 1 });
        /* 玉おき */ at('rboxs', x + W + 1.55, .3, 2.6, .8, .6, 2.2, '#5a4f7a', { g: .4 }); for (let j = 0; j < 4; j++) at('sph', x + W + 1.55, .82, 1.8 + j * .56, RB, RB, RB, ['#e5352d', '#2672ff', '#ffc21a', '#35c46a'][j], { g: 1 });
      });
      if (t.lan || th === 'matsuri') for (let j = 0; j < 3; j++) Mo.lanternLine([-HW - 1, 4.8, -2 - j * 7], [HW + 1, 4.8, -2 - j * 7], 13, ['#ffb347', '#ff6b52', '#ffd86b'], .7, 1.05);
    });
    this.ce = null; this.ui = H.ui('<div class="bw"><div class="bs"></div><div class="bh"></div><div class="bf"></div><div class="bp"><i></i></div></div>'); const q = s => this.ui.querySelector(s); this.uS = q('.bs'); this.uH = q('.bh'); this.uF = q('.bf'); this.uP = q('.bp'); if (!this.demo) I.onPtr = (k, p, e) => this.ptr(k, p, e); this.kk = {};
  },
  dispose() { if (!this.demo) I.onPtr = null; },
  camera(dt) {
    const a = this.foc(), P = L.port, x = this.lx[a.s], t = this.t, s = a.sim, dsp = this.dsp || 0; let e, q, f = P ? 50 : 31; const b = s && s.b;
    if (a.st === 0 || a.rn > 0 || !s) { e = [x + a.bx * .35, P ? 3.1 : 2.55, P ? 6.4 : 7.4]; q = [x + a.bx * .1, P ? .1 : .3, -12]; } else { const z = Math.max(b.on ? b.z : END, HZ + 6.3); e = [x + b.x * .25, 2.25, z + (P ? 6 : 5.2)]; q = [x + b.x * .15, .35, z - 8]; if (s.hit) { q = [x, .55, HZ - .8]; e = [x + .9, 2.5, HZ + (P ? 7.4 : 6)]; } f = P ? 50 : 36; }
    if (a.st === 2 && s) { e = [x + .9, 2.5, HZ + (P ? 7.4 : 6)]; q = [x, .55, HZ - .8]; f = P ? 50 : 36; if (a.tm > 1.5 || (a.nx === a.m && a.tm > .8)) { e = [x, P ? 3.1 : 2.55, P ? 6.4 : 7.4]; q = [x, .2, -12]; f = P ? 50 : 31; } }
    if (this.W.ov) { const w = this.winSlots()[0], wx = this.lx[w === undefined ? a.s : w], r = this.simT * .3; e = [wx + Math.sin(r) * 4, 2.2, 5.6 + Math.cos(r) * 1.4]; q = [wx, 1.1, 1.6]; f = P ? 54 : 40; } if (t < 0 && t > -90) { const k = 1 - sm(-3.6, -.6, t); e = [U.lerp(e[0], x + 7, k), e[1] + k * 4, e[2] + k * 6]; }
    if (!this.ce) this.ce = [e.slice(), q.slice(), f]; const C = this.ce, k = a.st === 1 && s && !s.hit && a.rn <= 0 ? 9 : 4.2; for (let i = 0; i < 3; i++) { C[0][i] = U.damp(C[0][i], e[i], k, dt); C[1][i] = U.damp(C[1][i], q[i], k, dt); } C[2] = U.damp(C[2], f, 3, dt); const zz = C[0][2]; this.env.sh = zz > 0 ? [x, 0, -2, 9] : [x, 0, HZ + 1, 9]; if (R.env) R.env.sh = this.env.sh; return { eye: C[0], at: C[1], fov: C[2], near: .3, far: 160 };
  },
  draw(dt) {
    R.drawStatic(this.st, true); const F = this.foc(), t = this.simT, M = this.map, cz = this.ce ? this.ce[0][2] : 7; if (M.g) K.fall(this.th, dt); else K.fall(this.th, dt, 13, -18, 2);
    for (const s of this.slots) {
      const a = this.A[s], x = this.lx[s], c = this.col(s), me = s === F.s, q = a.sim; R.save(); R.move(x, 0, 0);
      if (cz > HZ + 4) { R.save(); R.move(0, 2.75, END + 1.2); R.decal(R.label(['壱', '弐', '参', '四'][this.slots.indexOf(s)], { c: '#2a2033', o: '#ffffff', w: 128, h: 128, fs: 104 }), 1.15, 1.15); R.restore(); }
      /* しかけ */ if (this.gm) this.gm.forEach((g, i) => { const gt = q && !q.done && a.rn <= 0 ? q.t + q.o.ph : ((t % 60) + 60) % 60, gx = g[3] ? g[0] + g[3] * BW.tri(gt / g[4]) : g[0]; if (g.ht > 0 && me) g.ht -= dt; this.gimm(gx, g[1], g[2], i, g, gt); });
      /* ピン */ if (q) { const go = a.st === 2, rk = go && a.nx === 1023, sw = go ? sm(.35, .85, a.tm) : 0; for (const o of q.p) { if (!o.on) continue; const up = q.up(o); if (go && !up && sw > .98) continue; if (rk && a.tm > .9) continue; R.save(); R.move(o.p[0], o.p[1], o.p[2] - (go && !up ? sw * 3.4 : 0)); const m = mat(o.q); R.basis(...m); R.move(0, -.37, 0); pin(c); R.restore(); } if (go && a.tm < 1) { const z = HZ + 1.3 - sw * 4; at('rbox', 0, .32 + (a.tm < .35 ? (1 - a.tm / .35) * 1.6 : 0) + (a.tm > .85 ? (a.tm - .85) * 9 : 0), z, W * 2 + .3, .34, .16, '#2f3650', { p: 10, c2: '#ffd23f', s: 1.4 }); } if (rk && a.tm > .95) this.rack(1023, c, Math.max(0, 1 - sm(.95, 1.7, a.tm)) * 2.6); }
      else this.rack(a.m, c, 0);
      /* 玉 */ const bc = c, ball = (X, Y, Z, rx, rz) => { R.save(); R.move(X, Y, Z); R.rz(rz || 0); R.rx(rx); at('sph', 0, 0, 0, RB, RB, RB, bc, { g: 1 }); at('torust', 0, 0, 0, RB * .99, RB * .9, RB * .99, '#ffffff', { g: .6 }); for (const [i, j] of [[0, .1], [-.07, -.04], [.07, -.04]]) at('sphs', i, RB * .93, j, .035, .03, .035, '#2a2033', N0); R.restore(); };
      const bx = a.bx, u = a.rn > 0 ? 1 - a.rn / RUN : 0; /* ねらうあいだは 線の手前に おいてある。投げる人は 助走して おし出す */ if (a.st === 0) { ball(bx, RB, .34, 0); Mo.shadow(bx, .012, .34, RB, .35); } else if (a.rn > 0) { const bz = .34 + (u < .55 ? sm(0, .55, u) * .5 : .5 - sm(.55, 1, u) * .84); ball(bx, RB, bz, (bz - .34) / RB); Mo.shadow(bx, .012, bz, RB, .35); } else if (q && q.b.on) { ball(q.b.x, q.b.y, q.b.z, q.b.rx, q.o.sp * -q.b.rx * .1); Mo.shadow(q.b.x, q.b.gut ? -.29 : .012, q.b.z, RB, .35); if (M.ice && Math.random() < dt * 20) FX.dust(x + q.b.x, .1, q.b.z, '#ffffff'); }
      R.restore();
      /* 投げる人 */ const run = a.rn > 0; if (run) { a.z = 2 - sm(.35, 1, u) * 1.35; a.run += dt * 16; a.mv = 1; } else if (a.st === 1) a.z = U.damp(a.z, .65, 8, dt); else a.z = U.damp(a.z, 2, 5, dt); a.x = U.damp(a.x, x + a.bx - (run ? .62 - sm(.4, 1, u) * .3 : .62), 9, dt); const w = this.who(s), last = a.th.length ? a.th[a.th.length - 1] : -1, joy = a.st === 2 && q && q.mask() === 0, sad = a.st === 2 && q && (q.gt || BW.K.bits(q.mask() ^ q.o.m) < 3) && !joy, win = this.W.ov && this.winSlots().includes(s);
      if (cz > -6 || !me) Mo.animal({ x: a.x, y: joy || win ? Math.abs(Math.sin(R.t * 8 + s)) * .3 : 0, z: a.z, ry: win ? 0 : PI, sp: w.sp, col: c, seed: s * 1.7, run: a.run, mv: run ? 1 : 0, armR: run ? [.25, u < .55 ? -1.2 * u / .55 : -1.2 + (u - .55) / .45 * 3.2] : a.st === 1 && a.tm < 2.4 ? [.3, 2.1] : undefined, armL: run ? [1.1, .2] : undefined, cheer: joy || win, eye: joy || win ? 'h' : sad ? 'c' : 'n', nod: a.st === 1 && !run && !(q && q.hit) ? .05 : 0 }); if (cz > -6) this.tag(a, 1.95);
      if (!me || cz > -4) Mo.ring(a.x, 0, a.z, c, .5, me ? .9 : .5);
    }
    /* ねらいの しるし */ const m = this.me0(); if ((m || this.demo) && F.st === 0 && this.live()) { const x = this.lx[F.s], an = this.kb === 1 ? Math.sin(this.kt * 2.6) * .075 : this.kb === 2 ? this.ka * .075 : 0; for (let i = 0; i < 6; i++) { const z = -.7 - i * .75, k = ((R.t * 1.8 - i * .22) % 1 + 1) % 1; R.save(); R.move(x + F.bx - an * z, .02, z); R.ry(PI + an); at('chev', 0, 0, 0, .3, .01, .32, '#ffe14a', { e: .8, r: 0, a: .25 + (1 - k) * .6 }); R.restore(); } }
  },
  rack(m, c, y) { for (let i = 0; i < 10; i++) if (m >> i & 1) { const p = BW.spot(i); R.save(); R.move(p[0], y, p[1]); pin(c); R.restore(); } },
  gimm(x, z, r, i, g, gt) {
    const k = g.ht > 0 ? 1 + Math.sin(g.ht * 36) * .18 : 1; if (this.map.jl) { at('frus', x, .01, z, r * 1.15 * k, .72 / k, r * 1.15 * k, '#ff8ab8', { a: .85, g: 1, e: .2 }); at('sphl', x, .8 / k, z, .13, .13, .13, '#e5283c', { g: 1 }); return; }
    if (this.th === 'bamboo') { const v = BW.tri((gt + .02) / g[4]) - BW.tri(gt / g[4]); Mo.daruma(x, .02, z, r * .95, Math.sin(R.t * 9) * .12 + (v > 0 ? .5 : -.5)); return; } if (this.th === 'lava') { at('rock', x, r * .9, z, r * 1.25, r * 1.2, r * 1.25, '#5a4854', {}); at('sphs', x, r * 1.1, z + r * .8, r * .3, r * .2, .06, '#ff8a2e', { e: 1 }); return; }
    at('rcyl', x, 0, z, r * k, .66 / k, r * k, ['#e5352d', '#2672ff', '#ffc21a'][i % 3], { p: 18, c2: '#ffffff', s: 4, g: .7 }); at('sphl', x, .7 / k, z, r * .7, r * .5, r * .7, '#ffffff', { g: 1 });
  },
  hud() {
    const F = this.foc(), k = this.kk, set = (e, n, v, f) => { if (k[n] !== v) { k[n] = v; if (f) f(v); else e.innerHTML = v; } }, N = this.N, me = !!this.me0() || this.demo;
    if (me) { const sh = BW.sheet(F.th, N); set(this.uS, 's', sh.F.map((r, i) => { const a = r.t, m = v => v === 10 ? 'X' : v === 0 ? '−' : v, l = i === N - 1, x = a.map((v, j) => j === 1 && a[0] < 10 && a[0] + v === 10 ? '/' : j === 2 && a[1] < 10 && a[0] === 10 && a[1] + v === 10 ? '/' : m(v)); return '<div class="' + (i === sh.f && !sh.done ? 'on' : '') + (l ? ' l' : '') + '"><u>' + (!l && a[0] === 10 ? '<i></i><i class="xx">X</i>' : [0, 1].concat(l ? [2] : []).map(j => '<i class="' + (x[j] === 'X' || x[j] === '/' ? 'xx' : '') + '">' + (x[j] === undefined ? '' : x[j]) + '</i>').join('')) + '</u><b>' + (r.c === null ? '' : r.c) + '</b></div>'; }).join('')); }
    set(this.uH, 'h', me && !F.th.length && F.st === 0 && this.t > .5 ? (L.touch ? '👆 左右で 場所を きめて、<b>上へ はじく</b>' : this.kb ? this.kb === 1 ? '<b>スペース</b>で 向きを とめる' : '<b>スペース</b>で 強さを とめる' : 'マウスで <b>上へ はじく</b>（スペースでも 投げられる）') : me && F.st === 0 && this.kb ? this.kb === 1 ? '<b>スペース</b>で 向きを とめる' : '<b>スペース</b>で 強さを とめる' : me && F.dn && !this.W.ov ? 'ほかの人を まっています…' : F.st === 0 && F.idle > 17 && me ? 'あと <b>' + Math.ceil(25 - F.idle) + '</b>秒で まっすぐ 投げるよ' : '', v => { this.uH.innerHTML = v; this.uH.className = 'bh' + (v ? ' on' : ''); });
    const w = F.wd; set(this.uF, 'w', this.map.wind && this.t > 0 ? '風 ' + (w === 0 ? 'なし' : (w < 0 ? '←' : '→').repeat(Math.abs(w))) : '', v => { this.uF.textContent = v; this.uF.className = 'bf' + (v ? ' on' : ''); }); set(this.uP, 'p', this.kb === 2, v => { this.uP.className = 'bp' + (v ? ' on' : ''); }); if (this.kb === 2) this.uP.firstChild.style.height = Math.abs(Math.sin(this.kt * 2.4)) * 100 + '%';
  }
});
})();
