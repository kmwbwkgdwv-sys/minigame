/* のびのび龍おどり — おもちを食べて体をのばす。相手の体に頭をぶつけたら半分になる
 * 体は「頭が通った跡」なので、送るのは頭の場所だけ。食べ物は W.fd {番号:[x,z,点]}、長さは W.sc。
 * 食べた・ぶつかった は自分の端末で決めて、ホストが W に反映する。 */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Kit: K } = TW;
const BX = 11.6, BZ = 6.3, SEG = .4, HR = .44, BRD = .38, L0 = 8, SPD = 4.3, N0 = { r: 0 };
const MAPS = [
  { n: '縁日の広場', th: 'matsuri', ob: [{ k: 'toro', x: -5.6, z: 0, r: .5 }, { k: 'toro', x: 5.6, z: 0, r: .5 }, { k: 'taiko', x: 0, z: 0, r: .9 }] },
  { n: '竹やぶの道', th: 'bamboo', ob: [{ k: 'bamboo', x: -7.6, z: -2.4, r: .55 }, { k: 'bamboo', x: -3.8, z: 2.4, r: .55 }, { k: 'bamboo', x: 0, z: -2.6, r: .55 }, { k: 'bamboo', x: 3.8, z: 2.4, r: .55 }, { k: 'bamboo', x: 7.6, z: -2.4, r: .55 }, { k: 'rock', x: -7.8, z: 3, r: .6 }, { k: 'rock', x: 7.8, z: 3, r: .6 }, { k: 'rock', x: 0, z: 2.6, r: .6 }] },
  { n: 'つるつる氷の池', th: 'snow', slip: 1, ob: [{ k: 'snowman', x: 0, z: 0, r: .8 }] },
  { n: 'つながる空の庭', th: 'sky', wrap: 1, ob: [{ k: 'pillar', x: -5, z: 0, r: .8 }, { k: 'pillar', x: 5, z: 0, r: .8 }] },
  { n: 'お菓子の食べ放題', th: 'candy', rich: 1, ob: [{ k: 'cake', x: -4.6, z: -1.8, r: .75 }, { k: 'cake', x: 4.6, z: 1.8, r: .75 }, { k: 'lolly', x: -4.6, z: 2.2, r: .4 }, { k: 'lolly', x: 4.6, z: -2.2, r: .4 }] },
  { n: 'せまくなる火山', th: 'lava', shr: 1, ob: [] }
];
class Snake extends TW.Game {
  init() {
    const M = this.map; this.env = K.env(M.th, [0, 0, 0, 13]); this.pitch = 60; this.mt = .19; this.mb = .015; this.snap = 4; this.xmax = .2; this.bnd = { x: BX, z: BZ }; this.obs = K.solid(M.ob); this.camPts = [[-BX - .3, 0, BZ + .4], [BX + .3, 0, BZ + .4], [-BX - .3, .5, -BZ], [BX + .3, .5, -BZ]];
    Object.assign(this.W, { sc: [0, 1, 2, 3].map(s => this.cfg.pl[s] ? L0 : 0), fd: {}, id: 0, ls: 0, nb: 9 }); this.gone = {}; this.fall = {}; this.born = {}; this.tr = [[], [], [], []];
    const P = [[-8, -3.6, 1.2], [8, 3.6, -1.9], [8, -3.6, -1.2], [-8, 3.6, 1.9]], T = [[-8, -3.4, 1.4], [-8, 3.4, 1.7], [8, -3.4, -1.4], [8, 3.4, -1.7]], c = [0, 0]; this.slots.forEach(s => { const a = this.A[s], p = this.team ? T[this.cfg.tm[s] * 2 + c[this.cfg.tm[s]]++] : P[s]; Object.assign(a, { x: p[0], z: p[1], dir: p[2], st: 0, iv: 2, bt: 0, dl: 0, da: 0, eat: [], et: 0, kt: 0, tp: 0 }); a.vdir = a.dir; this.lay(a); });
    const r = U.rng(this.cfg.seed ^ 0x51); for (let i = 0; i < (M.rich ? 34 : 24); i++) { const p = this.spot(r); this.W.fd[++this.W.id] = [p[0], p[1], r() < (M.rich ? .16 : .08) ? 3 : 1]; }
    this.st = R.makeStatic(() => { K.ground({ th: M.th, bx: BX, bz: BZ, mg: .3, obs: M.ob }); if (M.wrap) for (const k of [-1, 1]) { R.at('box', k * (BX + .1), .02, 0, .22, .04, BZ * 2, '#ffd34d', { e: 1, r: 0 }); R.at('box', 0, .02, k * (BZ + .1), BX * 2, .04, .22, '#ffd34d', { e: 1, r: 0 }); } });
  }
  spot(r) { const f = r || Math.random; for (let k = 0; k < 30; k++) { const q = this.lim(), x = (f() * 2 - 1) * (q[0] - .7), z = (f() * 2 - 1) * (q[1] - .7); if (this.obs.every(o => Math.hypot(o.x - x, o.z - z) > (o.r || 1) + .6)) return [U.q(x), U.q(z)]; } return [0, 2]; }
  /* いま遊べる広さ(火山はだんだんせまくなる) */
  lim() { if (!this.map.shr) return [BX, BZ]; const f = U.smooth(26, 66, this.simT); return [BX - f * 4.6, BZ - f * 2.3]; }
  len(s) { return this.W.sc[s]; }
  /* はじめの体: 頭のうしろに まっすぐ */
  lay(a) { const t = this.tr[a.s] = []; for (let i = 0; i < 14; i++) t.push([a.x - Math.sin(a.dir) * i * .3, a.z - Math.cos(a.dir) * i * .3]); }
  /* 頭が通った跡をのばす */
  trail(a) { const t = this.tr[a.s], p = t[0], dx = a.x - p[0], dz = a.z - p[1], d = Math.hypot(dx, dz); if (d < .1) return; if (d > 2.2) { if (this.map.wrap) t.unshift([a.x, a.z], null); else { this.lay(a); return; } } else t.unshift([a.x, a.z]); const n = Math.ceil(this.len(a.s) * SEG / .1) + 30; if (t.length > n) t.length = n; }
  /* 体の節の場所 */
  body(s) {
    const o = [], a = this.A[s], t = this.tr[s], n = Math.min(70, this.len(s)); let px = a.x, pz = a.z, acc = 0, nx = SEG * 1.15; for (let i = 0; i < t.length && o.length < n; i++) { const q = t[i]; if (!q) { const e = t[i + 1]; if (!e) break; px = e[0]; pz = e[1]; continue; } let dx = q[0] - px, dz = q[1] - pz, d = Math.hypot(dx, dz); while (acc + d >= nx && o.length < n) { const f = (nx - acc) / d; o.push([px + dx * f, pz + dz * f]); nx += SEG; } acc += d; px = q[0]; pz = q[1]; } return o;
  }
  step(a, inp, h, live) {
    a.iv -= h; a.bt -= h; if (a.st) { a.kt -= h; a.vx = a.vz = 0; if (a.kt <= 0) this.back(a); return; } if (!live) { a.vx = Math.sin(a.dir) * .01; a.vz = Math.cos(a.dir) * .01; return; }
    const m = Math.hypot(inp.x, inp.y), sl = this.map.slip; if (m > .25) { const w = Math.atan2(inp.x, -inp.y), d = U.wrap(w - a.dir), k = (sl ? 3.1 : 5.4) * h; a.dir = U.wrap(a.dir + U.clamp(d, -k, k)); }
    const da = inp.a && this.len(a.s) > L0 ? 1 : 0; if (da && !a.da) this.emit(a.s, 'ds'); a.da = da; if (da) { a.dl += h; if (a.dl > .42) { a.dl = 0; this.emit(a.s, 'us', U.q(a.x), U.q(a.z)); } }
    const v = SPD * (da ? 1.72 : 1), gx = Math.sin(a.dir) * v, gz = Math.cos(a.dir) * v; a.wx = U.damp(a.wx, gx, sl ? 3 : 30, h); a.wz = U.damp(a.wz, gz, sl ? 3 : 30, h); const e = Math.exp(-5 * h); a.kx *= e; a.kz *= e; a.vx = a.wx + a.kx; a.vz = a.wz + a.kz; a.x += a.vx * h; a.z += a.vz * h;
    if (this.map.wrap) { let w = 0; if (a.x > BX) { a.x -= BX * 2; w = 1; } if (a.x < -BX) { a.x += BX * 2; w = 1; } if (a.z > BZ) { a.z -= BZ * 2; w = 1; } if (a.z < -BZ) { a.z += BZ * 2; w = 1; } if (w) a.tp++; this.bnd = null; this.collide(a, HR); }
    else { const q = this.lim(); this.bnd = { x: q[0], z: q[1] }; const ox = a.x, oz = a.z; this.collide(a, HR); if (Math.hypot(a.x - ox, a.z - oz) > .001) { /* かべにそって向きを変える */ const nx = a.x - ox, nz = a.z - oz, l = Math.hypot(nx, nz), sx = Math.sin(a.dir), cz = Math.cos(a.dir), dp = sx * nx / l + cz * nz / l; if (dp < 0) { const tx = sx - nx / l * dp, tz = cz - nz / l * dp; a.dir = Math.atan2(tx + nx / l * .25, tz + nz / l * .25); } } }
    this.trail(a);
    for (const k in this.W.fd) { const f = this.W.fd[k]; if (this.gone[k] || a.eat.includes(+k)) continue; if (Math.hypot(f[0] - a.x, f[1] - a.z) < .78) { a.eat.push(+k); this.gone[k] = this.simT; if (this.isMe(a.s)) A.play(f[2] > 2 ? 'coin' : 'yum'); if (f[2] > 2) FX.pop(f[0], .9, f[1], '+' + f[2], '#ffc21a', .8); else FX.add({ x: f[0], y: .4, z: f[1], life: .25, s0: .2, s1: .7, col: '#ffffff', k: 3, add: 1 }); } } a.et -= h; if (a.eat.length && a.et <= 0) { a.et = .1; this.emit(a.s, 'et', ...a.eat.splice(0, 12)); }
    /* 頭が相手の体に当たったか */
    if (a.iv <= 0) for (const s of this.slots) { const o = this.A[s]; if (s === a.s || o.st || o.iv > 0 || this.same(s, a.s)) continue; const hd = Math.hypot(o.x - a.x, o.z - a.z) < HR * 1.75; if (hd || this.body(s).some(p => Math.hypot(p[0] - a.x, p[1] - a.z) < HR + BRD - .12)) { a.st = 1; a.kt = 1.5; a.da = 0; this.emit(a.s, 'cr', s, U.q(a.x), U.q(a.z)); break; } }
  }
  /* 半分になって、すいた所からやり直し */
  back(a) { let b = [0, 0], bv = -1; const q = this.lim(); for (let k = 0; k < 14; k++) { const x = U.rr(-q[0] + 1.6, q[0] - 1.6), z = U.rr(-q[1] + 1.4, q[1] - 1.4); let v = 9; if (this.obs.some(o => Math.hypot(o.x - x, o.z - z) < 1.8)) v = 0; for (const s of this.slots) if (s !== a.s && !this.A[s].st) for (const p of [[this.A[s].x, this.A[s].z], ...this.body(s)]) v = Math.min(v, Math.hypot(p[0] - x, p[1] - z)); if (v > bv) { bv = v; b = [x, z]; } } Object.assign(a, { x: b[0], z: b[1], st: 0, iv: 2.2, kx: 0, kz: 0, wx: 0, wz: 0, dir: Math.atan2(-b[0], -b[1]) }); a.vdir = a.dir; this.lay(a); this.emit(a.s, 'up'); }
  on_ds(s) { const a = this.A[s]; A.play('dash'); FX.smoke(a.x, .4, a.z, 3, '#ffffff', .4); }
  on_us(s, [x, z]) { if (!this.host || this.W.ov) return; const W = this.W; if (W.sc[s] <= L0) return; W.sc[s]--; const b = this.body(s), p = b[b.length - 1] || [x, z]; this.put(p[0], p[1], 1); }
  put(x, z, v) { const q = this.lim(); this.W.fd[++this.W.id] = [U.q(U.clamp(x, -q[0] + .4, q[0] - .4)), U.q(U.clamp(z, -q[1] + .4, q[1] - .4)), v]; }
  on_et(s, L) { for (const k of L) { this.gone[k] = this.gone[k] || this.simT; const f = this.W.fd[k]; if (!this.host || !f || this.W.ov) continue; delete this.W.fd[k]; this.W.sc[s] += f[2]; } }
  on_up(s) { const a = this.A[s]; if (!a.mine) this.lay(a); FX.ring(a.x, 0, a.z, 1.4, this.col(s), .5); A.play('pop'); }
  on_cr(s, [o, x, z]) {
    const a = this.A[s], b = this.body(s); FX.hit(x, .7, z, '#ffffff'); b.forEach((p, i) => { if (i % 2) FX.burst(p[0], .4, p[1], 2, { col: [this.col(s), '#ffffff'], sp: 3, up: 2, s: .2, life: .5, g: 8 }); }); A.play('bonk'); A.play('crack'); R.shake(.2); H.log(this.nm(s) + ' が ' + this.nm(o) + ' に ぶつかった！', this.col(s)); if (this.isMe(s)) { H.vib(150); H.banner('ぶつかった！ 半分に…', 'bad sub', 1400); } if (this.isMe(o)) { A.play('big'); FX.pop(this.A[o].x, 1.6, this.A[o].z, 'やった！', '#ffc21a', 1); }
    if (!this.host || this.W.ov) return; const W = this.W, n = W.sc[s], k = Math.max(L0, Math.ceil(n / 2)), dr = n - k; W.sc[s] = k; for (let i = 0, m = Math.round(dr * .7); i < m; i++) { const p = b[Math.min(b.length - 1, Math.round(i / Math.max(1, m) * b.length))] || [x, z]; this.put(p[0] + U.rr(-.45, .45), p[1] + U.rr(-.45, .45), 1); } for (let i = 0; i < 3; i++) this.put(x + U.rr(-.7, .7), z + U.rr(-.7, .7), 1);
  }
  hon_ls() { H.banner(this.map.rich ? 'おもち大まつり！' : 'おもちが ふってくる！', 'good', 1800); A.play('taiko'); }
  hon_fl(L) { L.forEach(k => { this.fall[k] = this.simT; }); }
  hostStep() {
    const W = this.W, T = this.simT, n = Object.keys(W.fd).length, mx = this.map.rich ? 34 : 24; if (n < mx && Math.random() < (this.map.rich ? .05 : .034)) { const p = this.spot(); this.put(p[0], p[1], Math.random() < (this.map.rich ? .16 : .08) ? 3 : 1); }
    if (T > W.nb) { W.nb = U.q(T + (W.ls ? 1.2 : 10)); const L = []; for (let i = 0; i < (W.ls ? 5 : 3); i++) { const p = this.spot(); this.put(p[0], p[1], W.ls && i ? 1 : 3); L.push(W.id); } this.hemit('fl', ...L); } if (!W.ls && T > this.dur - 20) { W.ls = 1; this.hemit('ls'); W.nb = T; }
    if (this.map.shr) { const q = this.lim(); for (const k in W.fd) { const f = W.fd[k]; if (Math.abs(f[0]) > q[0] || Math.abs(f[1]) > q[1]) delete W.fd[k]; } }
  }
  local(h, live) { for (const a of this.A) if (a && !a.mine && !a.st) this.trail(a); for (const k in this.gone) if (this.simT - this.gone[k] > 1.5) { delete this.gone[k]; } }
  /* ---- CPU: いくつかの向きをためして、いちばん良い向きへ ---- */
  bot(a, b, h) {
    if (a.st) return {}; const lv = this.lv; b.t = (b.t === undefined ? U.rr(0, .1) : b.t) - h; if (b.t <= 0) {
      b.t = [.2, .12, .07][lv]; const T = this.simT, q = this.lim(), wr = this.map.wrap, pts = []; for (const s of this.slots) { const o = this.A[s]; if (s === a.s || o.st || this.same(s, a.s)) continue; const n = this.len(s); pts.push([o.x + Math.sin(o.dir) * .8, o.z + Math.cos(o.dir) * .8, .75], [o.x, o.z, .8]); this.body(s).forEach(p => pts.push([p[0], p[1], .72])); void n; }
      b.gt = (b.gt || 0) - .12; let g = b.g; const ok = g && this.W.fd[g] && !this.gone[g]; if (!ok || b.gt < 0) { let bv = -1e9; g = 0; for (const k in this.W.fd) { const f = this.W.fd[k]; if (this.gone[k]) continue; const d = Math.hypot(f[0] - a.x, f[1] - a.z), t = Math.abs(U.wrap(Math.atan2(f[0] - a.x, f[1] - a.z) - a.dir)); let v = f[2] * 2 - d - t * .8; for (const e in this.W.fd) { const o = this.W.fd[e]; if (Math.abs(o[0] - f[0]) < 1.2 && Math.abs(o[1] - f[1]) < 1.2) v += .5; } if (v > bv) { bv = v; g = +k; } } b.g = g; b.gt = 1.2; } let tx = 0, tz = 0; const f = this.W.fd[g]; if (f) { tx = f[0]; tz = f[1]; }
      /* 長いときは、相手の前に回りこむ */ if (lv && this.len(a.s) > 16 && Math.sin(T * .7 + a.s * 2) > .35) { const n = this.near(a, this.foes(a.s), o => !o.st); if (n && n.d < 6) { tx = n.o.x + Math.sin(n.o.dir) * 2.6; tz = n.o.z + Math.cos(n.o.dir) * 2.6; } }
      const w = Math.atan2(tx - a.x, tz - a.z); let best = a.dir, bc = 1e9; for (let i = -6; i <= 6; i++) { const an = a.dir + i * .42, ux = Math.sin(an), uz = Math.cos(an); let c = Math.abs(U.wrap(w - an)) * 1.1 + Math.abs(i) * .05; for (const l of [.9, 1.7, 2.7, 3.7]) { const x = a.x + ux * l, z = a.z + uz * l, k = 5.2 / l * [.55, .85, 1.15][lv]; if (!wr && (Math.abs(x) > q[0] - .5 || Math.abs(z) > q[1] - .5)) c += k * .5; for (const o of this.obs) if (Math.hypot(o.x - x, o.z - z) < (o.r || 1) + .55) c += k * .4; for (const p of pts) if (Math.abs(p[0] - x) < 1.1 && Math.abs(p[1] - z) < 1.1 && Math.hypot(p[0] - x, p[1] - z) < p[2] + .16) { c += k; break; } } if (c < bc) { bc = c; best = an; } } b.d = best + U.rr(-1, 1) * [.34, .16, .05][lv]; b.da = bc < 1.2 && this.len(a.s) > 14 && Math.random() < [.03, .07, .12][lv] ? U.rr(.4, 1) : (b.da || 0) - .1;
    }
    return { x: Math.sin(b.d), y: -Math.cos(b.d), a: b.da > 0 };
  }
  packX(a) { return [a.st || 0, a.iv > 0 ? 1 : 0, a.da || 0, a.tp || 0]; }
  unpackX(a, r, i) { if (a.st && !r[i]) this.lay(a); a.st = r[i]; a.iv = r[i + 1] ? .2 : 0; a.da = r[i + 2]; if (r[i + 3] !== a.tp) { a.tp = r[i + 3]; a.buf.splice(0, a.buf.length - 1); } }
  draw(dt) {
    const T = this.simT, t = R.t, W = this.W; R.drawStatic(this.st); K.fall(this.map.th, dt);
    if (this.map.shr) { const q = this.lim(), f = T > 24; for (const k of [-1, 1]) { const w = BX + .3 - q[0], d = BZ + .3 - q[1]; if (w > .32) R.at('box', k * (q[0] + w / 2), .05, 0, w, .1, BZ * 2 + .6, '#ff6a1a', { p: 16, c2: '#ffb02e', s: .4, e: .7, r: 0 }); if (d > .32) R.at('box', 0, .052, k * (q[1] + d / 2), q[0] * 2, .1, d, '#ff6a1a', { p: 16, c2: '#ffb02e', s: .4, e: .7, r: 0 }); if (f) { R.limb(k * q[0], .12, -q[1], k * q[0], .12, q[1], .07, '#ffe14a', { e: 1, r: 0 }, 'cyll'); R.limb(-q[0], .12, k * q[1], q[0], .12, k * q[1], .07, '#ffe14a', { e: 1, r: 0 }, 'cyll'); } } }
    for (const k in W.fd) { if (this.gone[k]) continue; const f = W.fd[k], e = this.fall[k], y = e !== undefined && T - e < .55 ? Math.pow(1 - (T - e) / .55, 2) * 6 : 0; if (this.born[k] === undefined) this.born[k] = T; const s = U.backOut(U.clamp((T - this.born[k]) / .3, 0, 1)), b = Math.sin(t * 3 + f[0] * 3) * .03; if (f[2] > 2) { R.at('puff', f[0], .16 + y + b, f[1], .4 * s, .3 * s, .4 * s, '#ffc928', { g: 1, e: .3 }); R.at('star', f[0], .62 + y + b, f[1], .16 * s, .08, .16 * s, '#fff6c0', { e: 1, r: 0 }); } else { const c = [['#ffffff', '#ffd9e6'], ['#ffc4d8', '#ffffff'], ['#c9ecb0', '#ffffff']][k % 3]; R.at('puff', f[0], .12 + y + b, f[1], .33 * s, .26 * s, .33 * s, c[0]); } }
    for (const s of this.slots) {
      const a = this.A[s], c = this.col(s), me = this.isMe(s); if (a.st) continue; if (a.iv > 0 && T > 0 && Math.sin(t * 24) > .35) { this.tag(a, 1.5); continue; } const B = this.body(s), w = R.mix(c, '#ffffff', .55), dk = R.mul(c, .72), n = B.length;
      for (let i = n - 1; i >= 0; i--) { const p = B[i], q = i ? B[i - 1] : [a.x, a.z], an = Math.atan2(q[0] - p[0], q[1] - p[1]), k = i > n - 5 ? .45 + (n - 1 - i) * .13 : 1, y = .36 + Math.sin(t * 7 - i * .6) * .05; R.save(); R.move(p[0], y, p[1]); R.ry(an); R.at('sphl', 0, 0, 0, BRD * k, BRD * .92 * k, .34, i % 2 ? c : w, { g: .5 }); if (i % 2 === 0) R.at('rcone', 0, BRD * .75 * k, -.02, .1 * k, .26 * k, .16 * k, '#ffd34d', { e: .15 }); if (i === n - 1) { R.at('drop', 0, .06, -.42, .16, .3, .22, '#ffd34d', { e: .2 }); } R.restore(); }
      /* 頭: 動物が 龍のかぶり物をしている */ R.save(); R.move(a.x, .5 + Math.sin(t * 7) * .04, a.z); R.ry(a.vdir); R.at('torus', 0, .0, -.12, .4, .5, .4, dk); R.save(); R.move(0, .1, .06); R.scl(1.25); Mo.head({ sp: this.who(s).sp, band: c, seed: s, eye: a.da ? 'c' : undefined }); R.restore(); for (const k of [-1, 1]) { R.limb(k * .2, .52, -.12, k * .36, .92, -.3, .06, '#ffd34d', { g: .8 }, 'cyll'); R.limb(k * .3, .76, -.22, k * .5, .9, -.12, .04, '#ffd34d', { g: .8 }, 'cyll'); R.limb(k * .3, .05, .36, k * .62, .12 + Math.sin(t * 6 + k) * .08, .3, .025, '#fff6d0', N0, 'cyll'); } R.restore();
      if (a.da) { if (Math.random() < .5) FX.add({ x: a.x - Math.sin(a.dir) * .5, y: .4, z: a.z - Math.cos(a.dir) * .5, vx: U.rr(-1, 1), vy: 1, vz: U.rr(-1, 1), life: .35, s0: .25, s1: .05, col: '#ffe14a', k: 0, add: 1 }); } Mo.ring(a.x, .01, a.z, c, .62, me ? .95 : .5); this.tag(a, 1.65); if (me) { const b = Math.sin(t * 6) * .07; R.save(); R.move(a.x, 2.3 + b, a.z); R.rx(Math.PI); R.at('rcone', 0, 0, 0, .15, .28, .15, c, { e: .8 }); R.restore(); }
    }
  }
}
TW.def({ id: 'snake', n: 'のびのび龍おどり', sub: 'おもちを食べて長くのびる', cols: ['#35c46a', '#ffe14a'], orient: 'land', dur: 80, bgm: 'dash', smooth: true, mapd: MAPS, cls: Snake, score: v => 'ながさ' + v,
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', '進む向き'], [m ? 'A' : 'スペース', 'ダッシュ(押しているあいだ)', 'A']], pad: () => ['stick', 'ダッシュ', null] });
})();
