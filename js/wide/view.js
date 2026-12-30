/* wide/view.js — 広いマップの 絵と、後ろから見るカメラ・歩き方・CPUの道
 *  WD.view(world) … 14mごとに まとめて組み立て、カメラに映る所だけ かく。遠くは 28mごとの 軽い形
 *  WD.Game        … かくれんぼ などの土台(TW.Game を ひろげたもの) */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Input: I, Layout: L, Kit: K } = TW, WD = TW.Wide, at = R.at, O = K.O, mul = R.mul, cl = U.clamp, sm = U.smooth, PI = Math.PI, TAU = U.TAU, CS = 14, { STEP } = TW.FpsWorld.K;
const DC = TW.FpsDraw.DECO;
/* 広い絵を 場所ごとの まとまりにする */
WD.view = D => {
  const df = D.def, th = df.th, t = K.TH[th], M = new Map(), X = D.X, Z = D.Z, put = (x, z, f) => { const i = Math.floor(x / CS), j = Math.floor(z / CS), k = i + ',' + j; let c = M.get(k); if (!c) M.set(k, c = { x: (i + .5) * CS, z: (j + .5) * CS, h: CS, L: [], g: Math.floor(i / 2) + ',' + Math.floor(j / 2), gx: (Math.floor(i / 2) * 2 + 1) * CS, gz: (Math.floor(j / 2) * 2 + 1) * CS }); c.L.push(f); };
  const base = df.g || t.fld, out = df.out || t.out;
  /* 地面と道。細い物は 重ならないように 少しずつ高く */
  const gnd = R.makeStatic(() => { R.noShadow(1); if (out) at('plane', 0, -.09, 0, 340, 1, 340, out[0], { p: out[2], c2: out[1], s: out[3] }); at('plane', 0, 0, 0, X * 2 + 1.6, 1, Z * 2 + 1.6, base[0], { p: base[2], c2: base[1], s: base[3] }); if (!out) at('box', 0, -1.6, 0, X * 2 + 2.4, 3, Z * 2 + 2.4, R.mul(base[1], .7), { p: 9, c2: R.mul(base[1], .6), s: .6 });
    for (const g of D.gs) at(g.rd ? 'disc' : 'plane', g.x, .011 + (g.i % 5) * .0006, g.z, g.rd ? g.w + .3 : g.w * 2 + .5, 1, g.rd ? g.d + .3 : g.d * 2 + .5, WD.GR[g.k].g, { p: 8, c2: mul(WD.GR[g.k].g, .9), s: 1.6 });
    for (const g of D.gd) { const o = g.p ? { p: g.p, c2: g.c2, s: g.s, e: g.e || 0 } : { e: g.e || 0 }; if (g.rd) at('disc', g.x, g.y, g.z, g.w, 1, g.d, g.c, o); else at('plane', g.x, g.y, g.z, g.w * 2, 1, g.d * 2, g.c, o); if (g.rim) { if (g.rd) at('torul', g.x, .05, g.z, g.w * 1.02, 2.4, g.d * 1.02, g.rim, { r: 0 }); else for (const k of [-1, 1]) { at('box', g.x, .08, g.z + k * g.d, g.w * 2 + .5, .26, .42, g.rim, { p: 6, c2: R.mul(g.rim, .88), s: 1.6 }); at('box', g.x + k * g.w, .08, g.z, .42, .26, g.d * 2 + .5, g.rim, { p: 6, c2: R.mul(g.rim, .88), s: 1.6 }); } } } R.noShadow(0); });
  /* カメラが 通れない物(かべ・大きな物)は、カメラの前でも すかさない */ const hard = (s, f) => s.nc ? f : () => { R.solid(1); f(); R.solid(0); };
  D.S.forEach((s, i) => { if (s.edge) return; if (s.t === 'pr') put(s.x, s.z, () => WD.put(WD.PR, s.p.k, s.x, s.y0, s.z, s.p.ry)); else if (s.t === 'sp') put(s.x, s.z, hard(s, () => WD.put(WD.SK, s.p.k, s.x, 0, s.z, s.p.f))); else { const f = WD.DRW[s.t]; if (!f) throw new Error('絵がない: ' + s.t); if (s.t !== 'none' && s.t !== 'dk') put(s.x, s.z, hard(s, () => f(s, t, i))); } });
  D.fr.forEach(f => put(f.x, f.z, hard(f, () => WD.frame(f)))); /* 草むら。大きい物は 分けて おく */ for (const g of D.gs) { const a = Math.ceil(g.w * 2 / 10), b = Math.ceil(g.d * 2 / 10); if (g.rd || a * b < 2) put(g.x, g.z, () => WD.grass(g)); else for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const w = g.w / a, d = g.d / b, q = { k: g.k, w, d, x: g.x - g.w + (i * 2 + 1) * w, z: g.z - g.d + (j * 2 + 1) * d }; put(q.x, q.z, () => WD.grass(q)); } } const BG = []; D.fx.forEach(f => { if (f.all) BG.push(f); else put(f.x, f.z, f.d); });
  D.deco.forEach(q => put(q.x, q.z, () => { if (DC[q.t] && !O[q.t]) DC[q.t](q); else O[q.t](q.x, q.z, q.s, q.i, q.c); }));
  /* まわりの かこい と 外の景色 */
  const ed = df.edge === 'none' ? null : df.edge || 'brick', eh = df.eh || 1.3, sg = (x, z, w, d) => { if (!ed) return; const s = { x, z, w, d, y0: 0, y1: eh, t: ed, c: df.ec }; put(x, z, () => WD.DRW[ed](s, t, 0)); }; for (const [len, f] of [[X, (q, l) => { sg(q, -Z - .3, l, .22); sg(q, Z + .3, l, .22); }], [Z, (q, l) => { sg(-X - .3, q, .22, l); sg(X + .3, q, .22, l); }]]) { const n = Math.ceil(len * 2 / 10), l = len / n; for (let i = 0; i < n; i++) f(-len + (i * 2 + 1) * l, l); }
  const r = U.rng(77), OB = df.ob || t.ob, P = (X + Z) * 4, NO = df.rin ? 0 : Math.round(P / (df.os || 4.4)); for (let i = 0; i < NO; i++) { let u = i / NO * P; const o = OB[i % OB.length], off = r.range(3, 13); let x, z; if (u < X * 2) { x = -X + u; z = -Z - off; } else if ((u -= X * 2) < Z * 2) { x = X + off; z = -Z + u; } else if ((u -= Z * 2) < X * 2) { x = X - u; z = Z + off; } else { u -= X * 2; x = -X - off; z = Z - u; } const s = o[1] * r.range(1.2, 2.2); put(x, z, () => { if (o[0] === 'bld') { const h = r.range(5, 13), w = 2.4; at('box', x, h / 2 - .4, z, w * 2, h, w * 2, o[2][i % o[2].length], { p: o[3] || 21, c2: o[4] || '#8fc8e8', s: .7 }); at('box', x, h - .3, z, w * 2 + .3, .3, w * 2 + .3, R.mul(o[2][i % o[2].length], .8)); } else O[o[0]](x, z, s, i, o[2]); }); }
  /* 組み立て。大きい物から ならべて、遠くでは はじめの nl 個だけ かく */
  const sort = st => { for (const p of st.parts) { if (p.pass > 1) continue; const v = p.a, S = []; for (let i = 0; i < p.n; i++) { const o = i * 24; S.push([Math.max(Math.hypot(v[o], v[o + 4], v[o + 8]), Math.hypot(v[o + 1], v[o + 5], v[o + 9]), Math.hypot(v[o + 2], v[o + 6], v[o + 10])), i]); } S.sort((a, b) => b[0] - a[0]); const a = new Float32Array(p.n * 24); S.forEach((q, j) => a.set(v.subarray(q[1] * 24, q[1] * 24 + 24), j * 24)); p.a = a; p.nl = S.filter(q => q[0] >= .52).length; } return st; };
  R.lite = 3; const C = [...M.values()].map(c => ({ x: c.x, z: c.z, h: c.h, st: sort(R.makeStatic(() => c.L.forEach(f => f()))) })), RF = D.hs.map(h => ({ i: h.i, x: h.x, z: h.z, h: Math.max(h.w, h.d) * 2 + 2, st: sort(R.makeStatic(hard(h, () => WD.roof(h)))) })); /* 遠くで使う 軽い形 */ R.lite = 4; [...M.values()].forEach((c, i) => { C[i].s2 = sort(R.makeStatic(() => c.L.forEach(f => f()))); });
  const GM = new Map(); [...M.values()].forEach((c, i) => { let g = GM.get(c.g); if (!g) GM.set(c.g, g = { x: c.gx, z: c.gz, h: CS * 2, C: [], F: [] }); g.C.push(C[i]); g.F.push(...c.L); }); const G = [...GM.values()].map(g => ({ x: g.x, z: g.z, h: g.h, C: g.C, st: sort(R.makeStatic(() => g.F.forEach(f => f()))) })); R.lite = 0;
  return { gnd, C, G, RF, D, /* いつも かく物。side=[nx,nz,はし] のかべは、カメラが 外がわに出たら かかない */ big: BG.map(f => ({ s: f.side, st: R.makeStatic(() => { R.noShadow(1); f.d(); R.noShadow(0); }) })) };
};
WD.free = V => { if (!V) return; R.freeStatic(V.gnd); V.big.forEach(b => R.freeStatic(b.st)); V.C.forEach(c => { R.freeStatic(c.st); R.freeStatic(c.s2); }); V.G.forEach(c => R.freeStatic(c.st)); V.RF.forEach(c => R.freeStatic(c.st)); };
/* カメラに映る まとまりだけ かく。far=霧で見えなくなる遠さ */
WD.draw = (V, cam, sh, far) => {
  const e = cam.eye, a = cam.at, l = Math.hypot(a[0] - e[0], a[1] - e[1], a[2] - e[2]) || 1, f = [(a[0] - e[0]) / l, (a[1] - e[1]) / l, (a[2] - e[2]) / l], q = Math.hypot(f[0], f[2]) || 1, r = [-f[2] / q, f[0] / q], H1 = Math.tan(cam.fov * PI / 360) * R.w / R.h; let n = 0;
  /* 自分の前にある物は すかす */ const ct = R.cut, mx = ct && (ct[0] + e[0]) / 2, mz = ct && (ct[2] + e[2]) / 2, mr = ct && Math.hypot(ct[0] - e[0], ct[2] - e[2]) / 2 + 2.5; const see = (c, st) => { const x = c.x - e[0], y = 1.5 - e[1], z = c.z - e[2], d = x * f[0] + y * f[1] + z * f[2], s = Math.abs(x * r[0] + z * r[1]), k = c.h * .8, D2 = Math.hypot(x, z); if (d < -k * .75 || s > (Math.max(0, d) + k * .5) * H1 + k || D2 > far + k) return; n++; const fr = D2 > 27; R.drawStatic(fr && c.s2 ? c.s2 : st, sh && Math.max(Math.abs(c.x - sh[0]), Math.abs(c.z - sh[2])) > sh[3] + c.h * .5 + 3, D2 > 40 ? 1 : 0, !!ct && Math.max(Math.abs(c.x - mx), Math.abs(c.z - mz)) < c.h * .5 + mr); };
  R.drawStatic(V.gnd, true); for (const b of V.big) if (!b.s || e[0] * b.s[0] + e[2] * b.s[1] < b.s[2]) R.drawStatic(b.st, true); for (const g of V.G) { if (Math.max(Math.abs(g.x - e[0]), Math.abs(g.z - e[2])) > CS + 27 && (!sh || Math.max(Math.abs(g.x - sh[0]), Math.abs(g.z - sh[2])) > sh[3] + CS + 3)) see(g, g.st); else for (const c of g.C) see(c, c.st); } for (const c of V.RF) see(c, c.st); return n;
};

/* ================= 土台 ================= */
const fovA = TW.FpsDraw.fovA;
class Game extends TW.Game {
  /* 世界を用意する */
  world(def, seed) {
    const D = this.wd = WD.world(def, seed), t = K.TH[def.th]; this.env = Object.assign(K.env(def.th), def.env || {}); this.env.fog = def.fog || [48, 116]; this.far = this.env.fog[1]; this.vw = WD.view(D); void t; this.cy = 0; this.cp = .3; this.dkk = 4.8; this.lkT = -99; this.xmax = .22; this.snap = 5; this.eyeH = 1.3; this.bnd = { x: D.X, z: D.Z };
    this.slots.forEach(s => { const a = this.A[s]; this.body(a); });
  }
  /* 動く体(参加者も CPUの住人も 同じ) */
  body(a) { return Object.assign(a, { gr: true, cj: 0, jb: 0, dy: 0, cr: false, ck: 0, ho: 0, pcp: false }); }
  dispose() { document.getElementById('log').classList.remove('rlog'); WD.free(this.vw); this.vw = null; if (document.exitPointerLock && document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* もう はなれている */ } }
  foc() { const m = this.A[this.me]; return m && !this.demo ? m : this.A[this.demo ? 0 : this.slots[0]]; }
  /* いま画面で見ている人 */
  watch() { return this.foc(); }
  mineView(a) { return this.isMe(a.s) || (this.demo && a.s === 0); }
  place(a, x, z, y = 0, dir) { Object.assign(a, { x, z, y, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, kx: 0, kz: 0, dy: 0, gr: true }); if (dir !== undefined) a.dir = a.vdir = dir; if (this.brain[a.s] && a.s !== undefined) this.brain[a.s].nv = null; }

  /* ---------- 歩く・ジャンプ・しゃがむ ---------- o.sp=速さ o.nj=とべない */
  move(a, inp, h, live, o = {}) {
    const D = this.wd; let ix = inp.x || 0, iy = inp.y || 0; if (!inp.w) { const Y = this.cy, fx = Math.sin(Y), fz = Math.cos(Y), x = fx * iy - fz * ix, z = fz * iy + fx * ix; ix = x; iy = -z; }
    a.cj -= h; a.jb -= h; const sp = (o.sp || 5.4) * (a.cr ? .5 : 1) * K.slow(D.sl, a), m = Math.hypot(ix, iy); a.kd = a.gr ? 7 : .8; this.walk(a, { x: live ? ix : 0, y: live ? iy : 0 }, h, sp, a.gr ? 13 : 5); a.go = m > .1;
    if (inp.cp && !o.nj) a.jb = .13; if (a.jb > 0 && (a.gr || a.cj > 0) && live && !o.nj && !(a.stun > 0)) { a.vy = D.jv; a.gr = false; a.jb = a.cj = 0; a.cr = false; if (a.s !== undefined && this.mineView(a) && !this.demo) A.play('jump'); }
    D.push(a); a.vy = Math.max(-22, a.vy - D.gr * h); const y0 = a.y; a.y += a.vy * h; if (a.vy > 0) { const r = D.roof(a.x, a.z, a.y); if (a.y + 1.55 > r) { a.y = r - 1.55; a.vy = 0; } }
    const g = D.ground(a.x, a.z, Math.max(a.y, y0)); if (a.vy <= 0 && a.y <= g + (a.gr ? .2 : .03)) { if (!a.gr && a.vy < -7) FX.dust(a.x, g, a.z); if (g - a.y > .05) a.dy -= g - y0; a.y = g; a.vy = 0; a.gr = true; a.cj = .1; for (const p of D.pads) if (live && Math.abs(p.y - a.y) < .3 && Math.hypot(a.x - p.x, a.z - p.z) < p.r) { a.vy = p.v; a.gr = false; a.cj = 0; a.kx = p.dx; a.kz = p.dz; FX.ring(a.x, a.y, a.z, 1.2, '#ffffff', .3); if (this.mineView(a)) A.at('flip', .8); } } else a.gr = false; a.dy = U.damp(a.dy, 0, 14, h);
    if (a.y < -6) { const n = D.at(a.x, a.z, 0) || D.good[0]; this.place(a, n.x, n.z, n.y); } a.ck = U.damp(a.ck, a.cr ? 1 : 0, 14, h);
  }
  /* 見えるか。a の目から b の 頭と体。r=とどく遠さ f=見える はばの半分(ラジアン) */
  sees(a, b, r = 30, f = 9) { const X = b.x - a.x, Z = b.z - a.z, d = Math.hypot(X, Z); if (d > r || b.in >= 0 || (b.cv && d > 2.7)) return false; if (d > 1.6 && f < 3 && Math.abs(U.wrap(Math.atan2(X, Z) - a.dir)) > f) return false; const e = [a.x, a.y + (a.cr ? .85 : 1.35), a.z], q = b.cr ? .75 : 1.3; return this.wd.see(e, [b.x, b.y + q, b.z]) || this.wd.see(e, [b.x, b.y + .45, b.z]); }

  /* ---------- CPUの歩き方 ---------- to=[x,z,y] へ 道をたどる */
  route(a, b, to, stop = .35) {
    const D = this.wd, t = this.simT, o = { x: 0, y: 0, w: 1 }, q = b.nv || (b.nv = { t: -99 }); if (Math.hypot(to[0] - a.x, to[1] - a.z) < stop && Math.abs((to[2] || 0) - a.y) < 1) { o.there = 1; return o; }
    if (!q.f || t > q.t || Math.hypot(q.to[0] - to[0], q.to[1] - to[1]) > .9) { const n = D.at(to[0], to[1], to[2] || 0); if (!n) { o.no = 1; return o; } if (!q.f || q.g !== n.i) { q.g = n.i; q.f = D.flow(n.i, (D.at(a.x, a.z, a.y) || n).i); } q.to = [to[0], to[1], to[2] || 0]; q.t = t + 4; }
    const n0 = D.at(a.x, a.z, a.y); if (!n0) return o; const i = n0.i; if (q.f.nx[i] < 0 && i !== q.g && !q.f.end) D.grow(q.f, i); let jp = 0, tx = to[0], tz = to[1], ny = a.y; if (q.f.nx[i] < 0 && i !== q.g) { o.no = 1; q.f = null; return o; }
    if (i !== q.g) { let c = i, N1 = null; for (let k = 0; k < 6 && c !== q.g; k++) { const m = q.f.nx[c]; if (m < 0) break; const N = D.N[m]; if (k === 0) { jp = q.f.jp[c]; N1 = N; } else if (jp || q.f.jp[c] || !D.clear(a.x, a.z, a.y, N.x, N.z) || Math.abs(N.y - D.N[c].y) > STEP) break; else N1 = N; c = m; if (jp) break; } if (N1) { tx = N1.x; tz = N1.z; ny = N1.y; } if (jp === 2) { let P = null, bd = 9; for (const p of D.pads) { const d = Math.hypot(p.x - a.x, p.z - a.z); if (d < bd) { bd = d; P = p; } } if (P && a.gr) { tx = P.x; tz = P.z; } } }
    const X = tx - a.x, Z = tz - a.z, l = Math.hypot(X, Z) || 1, k = Math.min(1, l / .3); o.x = X / l * k; o.y = -Z / l * k; if ((jp === 1 && a.gr && l < 1.5 && ny > a.y + STEP) || (jp === 3 && a.gr && l < 1.35)) o.cp = true; o.d = q.f.D[i];
    if (Math.hypot(a.x - (b.px || 0), a.z - (b.pz || 0)) > .5) { b.px = a.x; b.pz = a.z; b.pT = t; b.jam = 0; } else if (t - (b.pT || t) > .8) { if (a.gr) o.cp = true; b.jam = (b.jam || 0) + 1; const s = b.jam % 90 < 45 ? 1 : -1, x = o.x; o.x = o.x * .4 + o.y * s; o.y = o.y * .4 - x * s; if (t - b.pT > 2.6) { q.f = null; b.pT = t; o.no = 1; } } return o;
  }
  /* 道のりの長さ(歩いて行く長さ) */
  way(a, to) { const D = this.wd, n = D.at(to[0], to[1], to[2] || 0), m = D.at(a.x, a.z, a.y); return n && m ? D.flow(n.i, m.i).D[m.i] : 999; }

  /* ---------- 見まわす ---------- 右を なぞる・マウス・矢印キー でだけ 回る。歩く向きに つられて 勝手に回ることは ない */
  look(dt, F) {
    if (this.demo) { this.lookD(dt, F); return; }
    if (this.t < -.6 || this.W.ov) { I.look(false, 0); return; }
    let [dx, dy] = I.look(false, dt, fovA(this.fovv || 58), this.cp, -.3, 1.25); if (I.ax || I.ay) { dx += I.ax * 2.7 * dt; dy -= I.ay * 1.6 * dt; }
    if (dx || dy) { this.lkT = this.t; this.lkN = (this.lkN || 0) + Math.abs(dx) + Math.abs(dy); this.cy = U.wrap(this.cy - dx); this.cp = cl(this.cp + dy, -.3, 1.25); }
    /* まだ 見まわしていない人に 1回だけ 教える(3試合まで) */ if (!this.lkH && this.isMe(F.s)) { if ((this.lkN || 0) > .3) this.lkH = 1; else if (this.simT > 5) { this.lkH = 1; const n = U.store.get('lkh', 0); if (n < 3) { U.store.set('lkh', n + 1); TW.HUD.banner(L.touch ? '右がわを なぞると 見まわせるよ' : I.follow() ? 'マウスで 見まわす　左右の端で 方向転換' : 'クリックで マウスを固定（Escで 解除）', 'sub', 2800); } } }
  }
  /* 説明の映像: さわる人が いないので、かべで 見えなくなったときだけ あいている向きへ ゆっくり 回す */
  lookD(dt, F) {
    this.lkB = (this.bkk === undefined ? 9 : this.bkk) < 2.3 ? (this.lkB || 0) + dt : 0; if (this.lkB > .7 && this.lkG === undefined) { let b = 0, bv = -1; const P = [F.x, F.y + 1.3, F.z]; for (let i = 0; i < 12; i++) { const a = this.cy + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * .52, v = Math.min(4.6, this.wd.ray(P[0], P[1], P[2], -Math.sin(a), .1, -Math.cos(a), 5, true).t) - Math.abs(U.wrap(a - this.cy)) * .35; if (v > bv) { bv = v; b = a; } } this.lkG = b; }
    if (this.lkG !== undefined) { this.cy = U.angDamp(this.cy, this.lkG, 3.2, dt); if (Math.abs(U.wrap(this.lkG - this.cy)) < .04) { this.lkG = undefined; this.lkB = 0; } }
  }
  /* 後ろに どこまで 引けるか。まん中・左右・上の 4本の線で しらべて、かべや 天井に めりこまないように する */
  backTo(P, v, l) {
    const D = this.wd, W = this.camL ? .34 : .22, k = Math.hypot(v[0], v[2]) || 1, rx = v[2] / k * W, rz = -v[0] / k * W; let t = l; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1]]) { const q = D.ray(P[0] + rx * a, P[1] + b * W, P[2] + rz * a, v[0], v[1], v[2], l + .3, true); if (q.t < l + .3) t = Math.min(t, q.t - .2); }
    const ex = D.def.rin ? 12 : 2.5; for (const [i, m] of [[0, D.X + ex], [2, D.Z + ex]]) if (Math.abs(v[i]) > 1e-6) { const u = ((v[i] > 0 ? m : -m) - P[i]) / v[i]; if (u < t) t = u; } return Math.max(.12, t);
  }
  camera(dt) {
    const F = this.watch(), D = this.wd, t = this.t; this.look(dt, F); if (this.wsl !== F.s) { this.wsl = F.s; this.cyy = this.bkk = this.cdp = this.cll = undefined; if (!this.isMe(F.s) || this.simT < .5) this.cy = F.dir; } const cy = F.y + (F.dy || 0); this.cyy = this.cyy === undefined || Math.abs(this.cyy - cy) > 3 ? cy : U.damp(this.cyy, cy, 16, dt); const ck = F.ck || 0; if (!F.mine) F.ck = U.damp(ck, F.cr ? 1 : 0, 12, dt);
    /* いつも 同じ向き・同じ遠さ。天井が 低い所だけ、天井の下に おさまるように する */
    const y = this.cy, l0 = this.camL || this.dkk, bx = -Math.sin(y), bz = -Math.cos(y), hs = F.in >= 0 && D.spots[F.in], P = [F.x, hs ? Math.max(this.eyeH, WD.SK[hs.k].h + .3) : this.cyy + U.lerp(this.eyeH, .95, ck), F.z]; P[1] = Math.min(P[1], D.ceil(P[0], P[2], 0, 0, 0, hs ? .5 : this.cyy + .5) - .34);
    const p0 = this.cp, hl = Math.min(l0 * Math.cos(p0), D.ray(P[0], P[1], P[2], bx, 0, bz, l0 + .3, true).t), up = D.ceil(P[0], P[2], bx, bz, hl, P[1] - .05) - .3 - P[1]; let l = l0, p = p0;
    if (p0 > 0 && l0 * Math.sin(p0) > up) { l = cl(up / Math.sin(p0), l0 * U.lerp(.56, .3, cl((p0 - .35) / .9, 0, 1)), l0); p = Math.min(p0, Math.asin(cl(up / l, -.9, 1))); }
    this.cdp = this.cdp === undefined ? p - p0 : U.damp(this.cdp, p - p0, 9, dt); this.cll = this.cll === undefined ? l : U.damp(this.cll, l, 9, dt); this.cps = p0 + this.cdp;
    const v = [bx * Math.cos(this.cps), Math.sin(this.cps), bz * Math.cos(this.cps)], bk = this.backTo(P, v, this.cll); this.bkk = this.bkk === undefined ? bk : bk < this.bkk ? bk : U.damp(this.bkk, bk, 5, dt); const b = this.bkk; let eye = [P[0] + v[0] * b, Math.max(.15, P[1] + v[1] * b), P[2] + v[2] * b];
    /* 近づいたときは 頭ごしに 見えるように 少し 上げる */ const nr = this.camL ? 0 : 1 - cl((b - .7) / 1.9, 0, 1); if (nr > 0) eye[1] = Math.max(eye[1], Math.min(eye[1] + nr * .75, D.ceil(eye[0], eye[2], 0, 0, 0, eye[1] - .1) - .24));
    const p2 = this.cps - Math.atan(.42 / l0); let to = [eye[0] + Math.sin(y) * Math.cos(p2) * 9, eye[1] - Math.sin(p2) * 9, eye[2] + Math.cos(y) * Math.cos(p2) * 9], fov = this.fovv || 58; this.near = b < .75; /* 近いときは 自分の体を うすくする */ this.ownA = this.camL ? 1 : cl((b - .6) / 1.3, .28, 1);
    if (t < 0 && t > -90) { const k = 1 - sm(-3, -.5, t), a1 = y + k * 1.3, e2 = [F.x - Math.sin(a1) * 19, 15, F.z - Math.cos(a1) * 19]; eye = eye.map((q, i) => U.lerp(q, e2[i], k)); to = to.map((q, i) => U.lerp(q, P[i], k)); fov = U.lerp(fov, 52, k); }
    const fx = Math.sin(y), fz = Math.cos(y); this.env.sh = [F.x + fx * 5, 0, F.z + fz * 5, 15]; if (R.env) R.env.sh = this.env.sh; return this.vc = { eye, at: to, fov: fovA(fov), near: .12, far: this.far + 90 };
  }
  /* ---------- 世界を かく ---------- */
  scene(dt) {
    const D = this.wd, F = this.watch(), e = this.vc.eye; R.env.sh = this.env.sh; if (this.t > -.4 && !this.near) R.cut = [F.x, this.cyy + (this.camL ? this.eyeH * .75 : U.lerp(1.2, .8, F.ck || 0)), F.z, this.camL ? 3.4 : 1.15]; this.drawn = WD.draw(this.vw, this.vc, this.env.sh, this.far); K.fall(D.def.th, dt, 11, F.z - 11, F.z + 11, F.x);
    for (const q of D.sg) { const d = Math.hypot(q.x - e[0], q.z - e[2]); if (d > 40) continue; R.save(); R.move(q.x, q.y, q.z); R.ry(q.ry); R.decal(R.label(q.tx, { c: q.c, bg: q.bg, w: Math.round(128 * Math.max(1, q.w / q.h)), h: 128, fs: 88 }), q.w, q.h); R.restore(); }
    const c = D.def.night; if (c) { const L2 = (D.lt || []).map(q => [q, (q[0] - F.x) ** 2 + (q[2] - F.z) ** 2]).sort((p, q) => p[1] - q[1]).slice(0, 4); for (const [q] of L2) R.light(q[0], q[1], q[2], q[3] || 7, q[4] || '#ffb45c', q[5] || .8); }
  }
  /* 体を かく。o は animal() に わたす */
  person(a, o) { const y = a.y + (a.dy || 0), ck = a.ck || 0; this.animal(a, Object.assign({ y, air: !a.gr && Math.abs(a.vy) > 1.5, mv: a.gr ? a.mv : .1, sq: ck > .02 ? 1 - ck * .34 : undefined }, o || {})); }
  footRing(a, r = .56, al) { const g = this.wd.ground(a.x, a.z, a.y + .1); if (g > -9) Mo.ring(a.x, g + .02, a.z, this.col(a.s), r, al === undefined ? (this.isMe(a.s) ? .85 : .5) : al); }

  /* ---------- 小さな地図 ---------- */
  miniInit(c) { document.getElementById('log').classList.add('rlog');
    const D = this.wd, k = 4, w = Math.round(D.X * 2 * k), h = Math.round(D.Z * 2 * k), b = document.createElement('canvas'); b.width = w; b.height = h; c.width = 260; c.height = 196; const g = b.getContext('2d'), rc = (x, z, W2, D2) => g.fillRect((x - W2 + D.X) * k, (z - D2 + D.Z) * k, W2 * 2 * k, D2 * 2 * k); g.fillStyle = 'rgba(28,20,60,.66)'; g.fillRect(0, 0, w, h);
    D.gs.forEach(q => { g.fillStyle = 'rgba(120,210,110,.6)'; if (q.rd) { g.beginPath(); g.ellipse((q.x + D.X) * k, (q.z + D.Z) * k, q.w * k, q.d * k, 0, 0, TAU); g.fill(); } else rc(q.x, q.z, q.w, q.d); }); D.gd.forEach(q => { g.fillStyle = q.p === 7 ? 'rgba(90,180,240,.75)' : q.fl ? 'rgba(255,226,170,.5)' : 'rgba(255,255,255,.13)'; if (q.rd) { g.beginPath(); g.ellipse((q.x + D.X) * k, (q.z + D.Z) * k, q.w * k, q.d * k, 0, 0, TAU); g.fill(); } else rc(q.x, q.z, q.w, q.d); }); for (const s of D.S) { if (s.edge || s.y0 > 1 || s.t === 'none' || s.t === 'pr' || s.t === 'sp') continue; g.fillStyle = s.hi !== undefined ? 'rgba(255,240,210,.95)' : s.t === 'dk' ? 'rgba(150,220,140,.8)' : 'rgba(255,255,255,.6)'; if (s.rd) { g.beginPath(); g.arc((s.x + D.X) * k, (s.z + D.Z) * k, Math.max(1, s.rd * k), 0, TAU); g.fill(); } else rc(s.x, s.z, Math.max(s.w, .3), Math.max(s.d, .3)); } /* 画面には まわりの 60m だけ 出す(広いので 全体だと 小さくて 見えない) */ this.mm = { c, g: c.getContext('2d'), b, k: 260 / 60, bk: k, w: 260, h: 196, x: 0, z: 0, t: 0 };
  }
  /* P=[[x,z,色,形,向き]…] 形 0=丸 1=矢じるし 2=四角 3=大きい輪。はみ出した物は 地図の ふちに 出す */
  miniDraw(P, over) {
    const m = this.mm; if (!m) return; if (++m.t % 4) return; const g = m.g, D = this.wd, w = this.watch(), hw = m.w / m.k / 2, hh = m.h / m.k / 2; m.x = cl(w.x, -D.X + hw - 2, D.X - hw + 2) - hw; m.z = cl(w.z, -D.Z + hh - 2, D.Z - hh + 2) - hh; const q = m.bk; g.fillStyle = 'rgba(28,20,60,.75)'; g.fillRect(0, 0, m.w, m.h); { const x0 = Math.max(m.x, -D.X), z0 = Math.max(m.z, -D.Z), x1 = Math.min(m.x + hw * 2, D.X), z1 = Math.min(m.z + hh * 2, D.Z); g.drawImage(m.b, (x0 + D.X) * q, (z0 + D.Z) * q, (x1 - x0) * q, (z1 - z0) * q, (x0 - m.x) * m.k, (z0 - m.z) * m.k, (x1 - x0) * m.k, (z1 - z0) * m.k); } if (over) over(g, m); for (const [x, z, c, f, d] of P) { const X0 = (x - m.x) * m.k, Y0 = (z - m.z) * m.k, X = cl(X0, 9, m.w - 9), Y = cl(Y0, 9, m.h - 9), out = Math.abs(X - X0) + Math.abs(Y - Y0) > 14; if (out && f === 0) { g.fillStyle = c; g.beginPath(); g.arc(X, Y, 4.5, 0, TAU); g.fill(); continue; } g.fillStyle = c; g.strokeStyle = '#1c143c'; g.lineWidth = 1.6; g.beginPath(); if (f === 1) { g.save(); g.translate(X, Y); g.rotate(-d); g.moveTo(0, 12); g.lineTo(8.4, -8); g.lineTo(0, -3.6); g.lineTo(-8.4, -8); g.closePath(); g.restore(); } else if (f === 2) g.rect(X - 4.5, Y - 4.5, 9, 9); else if (f === 3) { g.arc(X, Y, 8, 0, TAU); g.lineWidth = 3; g.strokeStyle = c; g.stroke(); continue; } else g.arc(X, Y, 5, 0, TAU); g.fill(); g.stroke(); }
  }
  /* 遠さと 左右を つけた音 */
  sfx(x, z, n, v = 1, r = 26) { const f = this.watch(), X = x - f.x, Z = z - f.z, d = Math.hypot(X, Z); if (d < .5) { A.at(n, v); return; } const k = v * cl(1.1 - d / r, 0, 1); if (k > .03) A.at(n, k, cl((-Math.cos(this.cy) * X + Math.sin(this.cy) * Z) / Math.max(4, d), -1, 1) * .85); }
}
WD.Game = Game;
})();
