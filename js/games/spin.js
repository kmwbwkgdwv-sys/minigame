/* ぐるぐる丸太ジャンプ — 回ってくる丸太をよけて、最後まで残る
 * 丸太の角度は W.sg(いまの回り方)と W.sn(つぎの回り方)から時刻だけで計算する。
 * 赤いバーは低い(ジャンプでよける) / 青い太いバーは頭の上(立っていれば当たらない。ジャンプすると当たる)。
 * 赤と青の間かくは ゆっくり変わる。青が近いときほど、とぶタイミングがむずかしい。 */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Input: I, Kit: K } = TW;
const SR = 5.6, LY = .36, HY = 2.42, HR = .5, AIR = .37, ROUNDS = 3, WMAX = 3.1;
const MAPS = [
  { n: '丸太ひろば', th: 'meadow', top: ['#d9a566', '#c08a4c', 5, 1.2], sd: '#a8703c', rim: '#fff5e4', sea: ['#2f9fd8', '#5cc4ec', 7, .6] },
  { n: '夜まつりの大だいこ', th: 'matsuri', top: ['#fbeed4', '#f0dcb8', 8, .7], sd: '#b3302c', rim: '#ffc21a', sea: ['#3a2f6b', '#5a4a96', 7, .5], drum: 1 },
  { n: 'くずれるケーキ', th: 'candy', top: ['#fff4ee', '#ffdbe8', 11, .7], sd: '#e9b27c', rim: '#ff6fa5', sea: ['#8a4a28', '#b06a3a', 7, .5], shr: [17, 4.1] },
  { n: 'つるつる流氷', th: 'snow', top: ['#eefaff', '#b9e0f7', 4, .9], sd: '#7fc0ea', rim: '#ffffff', sea: ['#16619c', '#2f8ec8', 7, .6], slip: 1 },
  { n: '月のジャンプ台', th: 'space', top: ['#c9cfe6', '#aab2d2', 8, .8], sd: '#6a74a8', rim: '#4be0ff', sea: null, moon: 1 }
];
const angAt = (g, t) => { const [t0, a0, w0, w1, rp, k] = g, x = t - t0; if (x < rp) return [a0 + w0 * x + (w1 - w0) * x * x / (2 * rp), w0 + (w1 - w0) * x / rp]; const b = a0 + (w0 + w1) / 2 * rp, y = x - rp, s = Math.sign(w1) || 1, mx = g[6], m = Math.max(0, (mx - Math.abs(w1)) / k); return y < m ? [b + w1 * y + s * .5 * k * y * y, w1 + s * k * y] : [b + w1 * m + s * .5 * k * m * m + s * mx * (y - m), s * mx]; };
class Spin extends TW.Game {
  init() {
    const M = this.map, th = K.TH[M.th]; this.env = Object.assign({}, th.e, { sh: [0, 0, 0, 10] }); this.pitch = 38; this.mt = .16; this.mb = .02; this.snap = 3; this.camPts = [[-SR - 2.3, 0, 0], [SR + 2.3, 0, 0], [0, 0, SR + .5], [0, 1.6, -SR]]; this.gv = M.moon ? 10.5 : 19; this.jv = M.moon ? 5.2 : 6.8; this.wm = M.moon ? 2.3 : WMAX;
    Object.assign(this.W, { r: 0, rt: 0, al: this.slots.reduce((a, s) => (a[s] = 1, a), [0, 0, 0, 0]), or: [], ph: 0, pt: 0, sg: this.seg0(0), sn: null, nr: 11 }); this.rn = -1; this.rv = 0; this.setRound();
    this.st = R.makeStatic(() => {
      R.noShadow(1); if (M.sea) R.at('plane', 0, -1.35, 0, 150, 1, 150, M.sea[0], { p: M.sea[2], c2: M.sea[1], s: M.sea[3] }); R.noShadow(0);
      const L = th.ob, r = U.rng(4); for (let i = 0; i < 17; i++) { const a = i / 17 * U.TAU + .2, o = L[i % L.length], q = 1.15, x = Math.cos(a) * (12 + r() * 3.4), z = Math.sin(a) * (9.6 + r() * 3) - 2; if (z > 5.6) continue; R.save(); R.move(0, -1.5 - (M.sea ? 0 : r() * 1.4), 0); R.at('dome', x, 0, z, 1.7 * o[1], .7, 1.5 * o[1], R.mul(th.fld[0], .94)); R.move(0, .45, 0); K.O[o[0]](x, z, o[1] * q, i, o[2]); R.restore(); }
      if (th.lan) for (const z of [-8.2, -12]) { for (const k of [-1, 1]) R.limb(k * 11, -1.4, z, k * 11, 5.4, z, .1, '#4b3a33', null, 'cyll'); Mo.lanternLine([-11, 5.3, z], [11, 5.3, z], 11, ['#ffb347', '#ff6b52', '#ffd86b'], 1, 1.2); }
    });
  }
  /* はじめは人と人のあいだから、ゆっくり回りだす(赤も青も、だれの上にも来ない角度) */
  seg0(t) { const n = this.slots.length, r = this.W.r || 0; return [t, U.q3(Math.PI * .25 + ((this.cfg.seed + r * 3) % n) * U.TAU / n + (n === 3 ? .9 : .39)), 0, r % 2 ? -1.15 : 1.15, 2, .05, this.wm || WMAX]; }
  rot(t) { const W = this.W; return angAt(W.sn && t >= W.sn[0] ? W.sn : W.sg, t); }
  /* 赤から青までの角度。いちばん近いときでも、うまくとべば よけられるだけ あける */
  gap(t, w) { return Math.PI + (Math.PI - Math.max(.78, .36 * Math.abs(w))) * Math.sin((t - this.W.rt) * .62 + (this.cfg.seed % 7) + this.W.r * 2.1); }
  rad(t) { const q = this.map.shr; if (!q) return SR; return (t === undefined ? this.simT : t) - this.W.rt > q[0] ? q[1] : SR; }
  setRound() {
    const W = this.W; if (this.rn === W.r) return; this.rn = W.r; const n = this.slots.length; this.slots.forEach((s, i) => { const a = this.A[s]; if (!a.mine && this.gotW) { a.st = 0; return; } const an = Math.PI * .25 + (i + W.r) * U.TAU / n; Object.assign(a, { x: Math.cos(an) * 3.7, z: Math.sin(an) * 3.7, y: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, kx: 0, kz: 0, st: 0, gr: true, bc: 0, rc: 2, dir: -an - Math.PI / 2, iv: 1 }); a.vdir = a.dir; a.ex = a.ey = a.ez = 0; }); this.sk = 0;
  }
  onW(o, w) { if (w.r !== this.rn) this.setRound(); }
  rtime() { return this.simT - this.W.rt; }
  live() { return super.live() && this.W.ph === 0 && this.simT >= this.W.rt; }
  step(a, inp, h, live) {
    if (a.st === 1) { a.vy -= 17 * h; a.y += a.vy * h; a.x += a.vx * h; a.z += a.vz * h; if (a.y < -1.7) { a.st = 2; const d = Math.hypot(a.x, a.z) || 1, an = Math.atan2(a.z, a.x); a.x = Math.cos(an) * 7.5; a.z = Math.sin(an) * 6.9; a.y = -1.2; a.vx = a.vy = a.vz = 0; a.dir = Math.atan2(-a.x, -a.z); a.rc = 2.5; this.emit(a.s, 'ou'); } return; }
    a.rc -= h; if (a.st === 2) { if (inp.ap && a.rc <= 0 && live) { a.rc = 7.5; this.emit(a.s, 'rv'); } return; }
    a.bc -= h; a.iv -= h; const t = this.simT; a.kd = a.gr ? (this.map.slip ? 1.8 : 6) : 1.5; const m = this.walk(a, inp, h, 4.5, a.gr ? (this.map.slip ? 2.8 : 13) : 5);
    if (live && inp.ap && a.gr) { a.vy = this.jv; a.gr = false; if (this.isMe(a.s)) A.play('jump'); }
    if (live && inp.bp && a.bc <= 0) { a.bc = 1.5; if (m > .2) a.dir = Math.atan2(inp.x, -inp.y); this.emit(a.s, 'pu'); for (const s of this.foes(a.s)) { const o = this.A[s], dx = o.x - a.x, dz = o.z - a.z, d = Math.hypot(dx, dz); if (o.st === 0 && d < 1.5 && Math.abs(o.y - a.y) < .9 && dx * Math.sin(a.dir) + dz * Math.cos(a.dir) > d * .35) { this.emit(a.s, 'ps', s, U.q(dx / d), U.q(dz / d)); break; } } }
    a.vy -= this.gv * h; a.y += a.vy * h; const r = Math.hypot(a.x, a.z), on = r < this.rad() + .18; if (a.y <= 0 && a.vy <= 0 && on) { if (!a.gr && this.map.drum && a.vy < -3) this.emit(a.s, 'dn'); a.y = 0; a.vy = 0; a.gr = true; } else a.gr = false;
    if (r < 1.75 && a.y < 2) { a.x *= 1.75 / (r || 1); a.z *= 1.75 / (r || 1); } this.apart(a, .46, b => b.st === 0 && Math.abs(b.y - a.y) < 1);
    if (!on && a.y < -.35) { a.st = 1; a.vx *= .7; a.vz *= .7; this.emit(a.s, 'fl'); return; }
    if (live && a.iv <= 0) { const [an, w] = this.rot(t), th = Math.atan2(a.z, a.x), sp = Math.abs(w); for (const [o, k] of [[0, 0], [this.gap(t, w), 1]]) { const d = Math.abs(U.wrap(th - an - o)) * r; if (d > (k ? .56 : .42)) continue; if (k ? a.y < AIR : a.y > LY + .07) continue; const s = Math.sign(w) || 1, ux = a.x / (r || 1), uz = a.z / (r || 1), p = 4.5 + sp * 1.6; a.st = 1; a.vx = ux * 6.5 - uz * s * p; a.vz = uz * 6.5 + ux * s * p; a.vy = k ? 4.4 : 6.4; this.emit(a.s, 'hi', k); return; } }
  }
  on_hi(s, [k]) { const a = this.A[s]; FX.hit(a.x, a.y + .8, a.z, k ? '#7fd0ff' : '#ff8a7a'); A.play('bonk'); A.play('punch'); R.shake(.2); if (this.isMe(s)) { H.vib(110); H.banner(k ? 'ジャンプ中は 上のバーに 当たる！' : '赤いバーは ジャンプで よけよう！', 'bad sub', 1500); } }
  on_fl() { A.play('drop'); }
  on_dn(s) { const a = this.A[s]; A.play('taiko'); FX.ring(a.x, .02, a.z, 1.4, '#ffc21a', .35); }
  on_pu(s) { const a = this.A[s]; a.pt = .22; A.play('whoosh'); }
  on_ps(s, [v, dx, dz]) { const o = this.A[v]; FX.hit(o.x, o.y + .8, o.z, '#ffffff'); A.play('hit'); if (o.mine && o.st === 0) this.knock(o, dx, dz, this.map.slip ? 6 : 8.2); if (this.isMe(v)) H.vib(40); }
  on_ou(s) { const a = this.A[s]; if (this.map.sea) FX.splash(a.x, -1.3, a.z); else FX.smoke(a.x, -1, a.z, 5); A.play('splash'); H.log(this.nm(s) + ' が 落ちた！', this.col(s)); if (this.isMe(s) && this.slots.length > 2) H.banner('Aで 丸太を ぎゃく回転！', 'sub', 2200); if (this.host && this.W.ph === 0 && this.W.al[s]) { this.W.al[s] = 0; this.W.or.push(s); } }
  on_rv(s) { if (this.host && this.W.ph === 0 && !(this.W.sn && this.simT < this.W.sn[0] + 2.2)) this.turn(s); }
  turn(s) { const W = this.W, t = U.q(this.simT + .5); if (W.sn) W.sg = W.sn; const [a, w] = angAt(W.sg, t); W.sn = [t, U.q3(a), U.q3(w), U.q3(-Math.sign(w || 1) * Math.max(1.2, Math.abs(w) * .92)), .85, .05, this.wm]; W.nr = U.q(this.simT + U.rr(7.5, 12)); this.hemit('tn', s); }
  hon_tn([s]) { this.sk = 1.2; A.play('flip'); A.play('ng'); H.banner(s >= 0 ? this.nm(s) + ' の ぎゃく回転！' : 'ぎゃく回転！', 'bad sub', 1200); }
  hostStep(h) {
    const W = this.W; if (W.ph === 0) {
      const al = this.slots.filter(s => W.al[s]), g = new Set(al.map(s => this.team ? this.cfg.tm[s] : s)); if (this.rtime() < .6) return; for (const s of al) if (this.A[s].st === 2) { W.al[s] = 0; W.or.push(s); }
      if (this.simT > W.nr && this.rtime() > 6) this.turn(-1);
      if (g.size <= 1) { W.ph = 1; W.pt = U.q(this.simT); if (this.team) { const t = g.size ? [...g][0] : -1; if (t >= 0) this.slots.forEach(s => { if (this.cfg.tm[s] === t) W.sc[s]++; }); this.hemit('re', t); } else { const o = al.concat(W.or.slice().reverse()); o.forEach((s, i) => { W.sc[s] += Math.max(0, o.length - 1 - i); }); this.hemit('re', o.length ? o[0] : -1); } }
    } else if (this.simT > W.pt + 3) { const T = [0, 0]; if (this.team) this.slots.forEach(s => { T[this.cfg.tm[s]] += W.sc[s] / 2; }); if (W.r >= ROUNDS - 1 || T[0] >= 2 || T[1] >= 2) { this.finish(); return; } W.r++; W.rt = U.q(this.simT + 1.7); W.al = this.slots.reduce((a, s) => (a[s] = 1, a), [0, 0, 0, 0]); W.or = []; W.ph = 0; W.sg = this.seg0(W.rt); W.sn = null; W.nr = U.q(W.rt + U.rr(9, 13)); this.setRound(); this.hemit('rd', W.r); }
  }
  fixed(h) { super.fixed(h); if (this.host && !this.W.ov && this.simT >= 0 && !this.live()) this.hostStep(h); }
  hon_re([w]) { if (w < 0) H.banner('引き分け', '', 1800); else H.banner(this.team ? TW.TEAMN[w] + 'のポイント！' : this.nm(w) + ' が生きのこり！', 'good', 2000); A.play('big'); }
  hon_rd([r]) { H.banner('第' + (r + 1) + '回戦', '', 1300); A.play('taiko'); }
  bot(a, b, h) {
    const lv = this.lv, t = this.simT, [an, w] = this.rot(t), sp = Math.abs(w), s = Math.sign(w) || 1; if (a.st === 2) return { ap: Math.random() < .004 + lv * .003 }; if (a.st) return {};
    const th = Math.atan2(a.z, a.x), r = Math.hypot(a.x, a.z), to = o => { let d = U.wrap(th - an - o) * s; if (d < -.08) d += U.TAU; return (d * r - .42) / Math.max(.2, sp * r); }, tl = to(0), k = Math.floor(((an * s) + 20) / U.TAU * 1) + ':' + this.W.r; if (b.k !== k) { b.k = k; const e = [.085, .036, .013][lv] * Math.pow(Math.max(1, sp) / 1.5, 2); b.er = Math.random() < e; b.ld = (this.map.moon ? .3 : .2) + U.rr(-1, 1) * [.085, .06, .035][lv]; b.eh = Math.random() < [.5, .22, .07][lv]; /* 青を見おとす */ }
    /* とんでいる間に 青が来ないか。いつもの時機がだめなら、早めか おそめに とぶ */ const T1 = 2 * this.jv / this.gv, ta = .43 / this.jv + .02, tb2 = T1 - ta, gp = this.gap(t, w), bl = to(gp), wd = 1.0 / Math.max(.2, sp * r), hit = x => { const p = U.TAU / Math.max(.2, sp); for (const c of [bl - x, bl - x - p, bl - x + p]) if (c < tb2 && c + wd > ta - .04) return true; return false; }, clr = tl > ta && tl + .84 / Math.max(.2, sp * r) < tb2;
    let ap = false; if (a.gr && !b.er && tl > 0) { if (b.eh) ap = tl < b.ld; else if (clr && !hit(0)) ap = tl < b.ld || (tl < .5 && hit(tl - b.ld)); else ap = tl < ta + .02; }
    b.t = (b.t || 0) - h; if (b.t < 0) { b.t = U.rr(.8, 2); const q = U.rr(0, U.TAU), z = U.rr(2.8, this.rad(t + 2) - 1.3); b.g = [Math.cos(q) * z * .5 + a.x * .5, Math.sin(q) * z * .5 + a.z * .5]; } let gx = b.g[0], gz = b.g[1]; if (r > this.rad(t + 1.5) - .9) { gx = 0; gz = 0; }
    const n = this.near(a, this.foes(a.s), o => o.st === 0); let cp = false, dx = gx - a.x, dz = gz - a.z; if (n && n.d < 1.45 && a.bc <= 0 && Math.random() < .02 + lv * .02) { cp = true; dx = n.o.x - a.x; dz = n.o.z - a.z; } const l = Math.hypot(dx, dz); return l < .4 && !cp ? { x: 0, y: 0, ap } : { x: dx / l * (cp ? 1 : .5), y: -dz / l * (cp ? 1 : .5), ap, bp: cp };
  }
  packX(a) { return [a.st || 0]; }
  unpackX(a, r, i) { a.st = r[i]; }
  draw(dt) {
    const M = this.map, t = this.simT, tt = R.t, [an, w] = this.rot(Math.max(t, 0)), c1 = '#ff4a3d', c2 = '#2f8bff'; R.drawStatic(this.st); K.fall(M.th, dt); const rr = this.rad(), q = M.shr ? t - this.W.rt - M.shr[0] : -9;
    /* 台 */
    const disc = (r, y) => { R.at('cyl', 0, y - .9, 0, r, .88, r, M.sd, { p: 13, c2: R.mul(M.sd, .86), s: 16 }); R.at('disc', 0, y, 0, r - .06, 1, r - .06, M.top[0], { p: M.top[2], c2: M.top[1], s: M.top[3], ns: true }); R.at('torust', 0, y - .06, 0, r, 1.6, r, M.rim, { g: .5 }); };
    if (M.shr && q < 1.6) { const y = q > 0 ? -q * q * 3.4 : 0, sh = q > -2.2 && q < 0 ? Math.sin(tt * 50) * .05 : 0; R.save(); R.move(sh, 0, 0); const k = q > -2.2 && q < 0; R.at('cyl', 0, y - .9, 0, SR, .84, SR, M.sd, { p: 13, c2: R.mul(M.sd, .86), s: 16 }); R.at('ringt', 0, y, 0, SR, 1, SR, '#fff', { r: 0 }); R.at('disc', 0, y - .05, 0, SR - .06, 1, SR - .06, k ? R.mix(M.top[0], '#ff6a5a', .35 + Math.sin(tt * 14) * .25) : M.top[0], { p: M.top[2], c2: M.top[1], s: M.top[3], ns: true }); for (let i = 0; i < 18; i++) { const a = i / 18 * U.TAU; R.at('puff', Math.cos(a) * (SR - .3), y + .02, Math.sin(a) * (SR - .3), .36, .3, .36, i % 2 ? '#ffffff' : '#ffb3cf'); } R.restore(); if (k && !this.wr) { this.wr = 1; if (this.live()) { H.banner('ふちが くずれるぞ！', 'bad sub', 1400); A.play('crack'); } } } else this.wr = 0; if (M.shr) disc(M.shr[1], .0); else disc(SR, 0);
    if (M.drum) for (let i = 0; i < 20; i++) { const a = i / 20 * U.TAU; R.at('sphl', Math.cos(a) * (SR + .02), -.32, Math.sin(a) * (SR + .02), .12, .12, .12, '#2a2033'); } R.at('ringt', 0, .012, 0, 2.6, 1, 2.6, M.rim, { a: .7, r: 0 });
    /* 丸太 */
    if (this.sk > 0) this.sk -= dt; const f = this.sk > 0 ? .5 + Math.sin(tt * 30) * .5 : 0; R.at('rcyl', 0, 0, 0, 1.28, .3, 1.28, M.rim); R.at('rcyl', 0, .2, 0, .98, .9, .98, '#5b5264', { p: 13, c2: '#6d6478', s: 10 }); R.at('rcyl', 0, .95, 0, .62, 2.1, .62, '#ffc21a', { p: 13, c2: '#ff9a2e', s: 8 }); R.at('sph', 0, 3.2, 0, .48, .4, .48, f ? '#ff5148' : '#fff5e4', { g: 1, e: f });
    const gp = this.gap(Math.max(t, 0), w); { /* 青いバーの真下を 床に うつす */ const a = an + gp; R.save(); R.move(0, .016, 0); R.ry(-a); R.at('box', (rr + 1) / 2, 0, 0, rr - 1, .006, .92, c2, { a: .26, e: .5, r: 0, ns: true }); R.restore(); }
    for (const [o, y, c, rd] of [[0, LY, c1, .26], [gp, HY, c2, HR]]) { R.save(); R.move(0, y, 0); R.ry(-(an + o)); R.limb(.5, 0, 0, SR + .75, 0, 0, rd, c, { p: 15, c2: '#fff5e4', s: 1.1, g: .5, e: .12 }, 'cyl'); R.at('sph', SR + .75, 0, 0, rd * 1.14, rd * 1.14, rd * 1.14, c, { g: 1, e: .15 }); R.restore(); const sp = Math.abs(w); for (let i = 1; i < 5; i++) { const a = an + o - Math.sign(w) * i * .05 * sp; R.at('sphl', Math.cos(a) * (SR + .7), y, Math.sin(a) * (SR + .7), .2 - i * .03, .2 - i * .03, .2 - i * .03, c, { a: .4 - i * .08, e: .6, r: 0 }); } }
    for (let k = 0; k < 3; k++) { R.save(); R.move(0, 3.72, 0); R.ry(-an - k * 2.09); R.move(.62, 0, 0); R.ry(w > 0 ? Math.PI : 0); R.at('chev', 0, 0, 0, .5, .12, .42, '#ffffff', { e: .8, r: 0 }); R.restore(); }
    for (const s of this.slots) { const a = this.A[s]; if (a.st === 0) { const r = Math.hypot(a.x, a.z); if (r < rr + .3) this.ringOf(a, .015); this.animal(a, { air: a.y > .12 ? 1 : 0, s: 1.06 }); this.tag(a, 2.05); } else if (a.st === 1) this.animal(a, { air: 1, roll: tt * 13, eye: 'x' }); else { const y = -1.22 + Math.sin(tt * 2 + s) * .06; R.at('torus', a.x, y + .1, a.z, .52, .62, .52, '#ffffff', { p: 13, c2: this.col(s), s: 6 }); this.animal(a, { y: y - .34, mv: 0, push: a.rc > 7 ? 1 : 0 }); H.tag(s, a.x, y + 1.5, a.z, this.nm(s), this.col(s), this.isMe(s)); } }
  }
  scSub(s) { return this.A[s].st ? 'おちた' : ''; }
  hud() { this.timerTxt = '第' + (this.W.r + 1) + '回戦'; const me = this.A[this.me]; if (me && this.isMe(this.me) && (me.st > 0) !== this.ps0) { this.ps0 = me.st > 0; I.set('stick', me.st ? 'ぎゃく回転' : 'ジャンプ', me.st ? null : 'おす'); } }
}
TW.def({ id: 'spin', n: 'ぐるぐる丸太ジャンプ', sub: '回ってくる丸太をよけつづける', cols: ['#e5533d', '#ffe9c4'], orient: 'land', dur: 400, bgm: 'action', mapd: MAPS, cls: Spin, score: v => v + '点',
  rule: t => ['<b>下の赤いバーは ジャンプ</b>でよける。<b>上の青い太いバー</b>は 立っていれば当たらず、ジャンプすると当たる', '丸太はだんだん速くなり、とつぜん逆に回ることもある', t ? '敵を2人とも落とせばポイント。3回勝負で2回とれば勝ち' : '落ちたら海から <b>ぎゃく回転</b> でじゃまできる。3回勝負'],
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', '動く'], [m ? 'A' : 'スペース', 'ジャンプ', 'A'], [m ? 'B' : 'K', '相手をおす', 'B']], pad: () => ['stick', 'ジャンプ', 'おす'] });
})();
