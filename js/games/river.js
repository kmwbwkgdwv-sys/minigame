/* えっさほい川くだり — 左右のかいをこいで川を下る
 * 個人戦は1人1そう(左右両方をこぐ)。2対2は2人で1そうに乗り、1人が左、1人が右をこぐ。
 * 舟はチームの1人めの端末が動かし、もう1人の「こいだ」は出来事(sk)で届く。
 * 川は p=スタートからの距離で作る(画面の奥行きは z=-p)。 */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Input: I, Layout: L, Kit: K } = TW;
const CD = .4, BR = .74, END = 15;
/* c: 川の曲がり[大きさ,細かさ,ずれ] w: 川はば fa: 滝[場所,高さ] rp: 急流 k: 岩r 流木l うずw 門g の多さ */
const MAPS = [
  { n: 'さくら川', th: 'sakura', L: 175, c: [[4.6, .05, 0], [2, .11, 1]], w: 4.9, fa: [[96, 1.5]], rp: [[50, 64], [128, 142]], k: { r: 5, l: 1, g: 3 }, wt: ['#3fa9dc', '#6fcdf0'], bk: ['#a8d876', '#93c862', 3, .9], rock: '#8d93a3' },
  { n: 'ジャングル川', th: 'bamboo', L: 190, c: [[7.5, .052, .6], [3, .1, 2]], w: 4.7, fa: [[66, 1.4], [138, 1.8]], rp: [[92, 108]], k: { r: 4, l: 5, g: 3 }, wt: ['#3f9a86', '#62bba2'], bk: ['#7fb35a', '#6a9e49', 3, .9], rock: '#7a8a6a' },
  { n: '雪どけ川', th: 'snow', L: 180, c: [[5.5, .06, 1.4], [2.4, .13, 0]], w: 4.6, fa: [[44, 1.2], [84, 1.2], [124, 1.6]], rp: [[92, 110]], k: { r: 6, l: 3, g: 3 }, wt: ['#3b8ed0', '#7cc4f0'], bk: ['#f6fbff', '#dcebfa', 8, 1], rock: '#dff0ff' },
  { n: 'ようがん川', th: 'lava', L: 185, c: [[6, .057, 2.2], [2.6, .12, .5]], w: 4.8, fa: [[58, 1.8], [112, 1.8], [150, 1.4]], rp: [[72, 86], [126, 138]], k: { r: 6, w: 2, g: 3 }, wt: ['#e8481a', '#ffc23a'], wp: 16, bk: ['#6a5a66', '#584a56', 8, .9], rock: '#3f343e' },
  { n: 'チョコレート川', th: 'candy', L: 185, c: [[6.5, .05, 3.2], [2.2, .14, 1]], w: 4.9, fa: [[76, 1.5], [134, 1.7]], rp: [[88, 104]], k: { r: 4, l: 2, w: 3, g: 4 }, wt: ['#8a4a28', '#a8623a'], bk: ['#ffc2da', '#ffafcd', 11, .5], rock: '#fff0c8' },
  { n: '毎回ちがう川', th: '*', L: 185 }
];
class River {
  constructor(M, seed, id) {
    const r = U.rng(seed); this.id = id; if (M.th === '*') { const b = r.pick(MAPS.slice(0, 5)); M = Object.assign({}, b, { L: 175 + r.int(20), c: [[4 + r() * 4, .045 + r() * .02, r() * 6], [1.6 + r() * 2, .1 + r() * .04, r() * 6]], fa: [[50 + r() * 20, 1.2 + r() * .7], [100 + r() * 14, 1.2 + r() * .7], [140 + r() * 10, 1.3]].slice(0, 2 + r.int(2)), rp: [[76 + r() * 8, 94], [120, 132 + r() * 4]].slice(0, 1 + r.int(2)), k: { r: 3 + r.int(4), l: r.int(5), w: r.int(3), g: 3 } }); }
    this.M = M; this.L = M.L; this.rk = []; this.lg = []; this.wp = []; this.gt = []; const bag = []; for (const t in M.k) for (let i = 0; i < M.k[t]; i++) bag.push(t); r.shuffle(bag); const n = bag.length, st = (M.L - 40) / n; let sd = 1;
    bag.forEach((t, i) => { const p = 24 + (i + .5) * st + r.range(-1.2, 1.2), w = this.hw(p), cx = this.cx(p); if (M.fa.some(f => Math.abs(f[0] - p) < 4) && t !== 'g') { bag.skip = 1; } if (t === 'r') { /* 岸と岩のあいだに舟がはさまらないよう、まん中の岩は岸から2m以上あけ、岸の岩は岸にくっつける */ const m = r.int(3), q = 1.15 + r() * .3, mid = (pp, sg, rr) => this.rk.push({ x: this.cx(pp) + sg * Math.max(0, this.hw(pp) - rr - 2.05), p: pp, r: rr }), side = (pp, sg) => this.rk.push({ x: this.cx(pp) + sg * (this.hw(pp) + .15), p: pp, r: 1.75 }); if (m === 0) mid(p, r.range(-1, 1), q); else if (m === 1) { side(p - 1.6, 1); side(p + 1.6, -1); } else { sd = -sd; mid(p, sd, q); side(p + 5.4, -sd); } } else if (t === 'l') this.lg.push({ p, A: w * .52, w: .75 + r() * .4, a: r() * 6 }); else if (t === 'w') this.wp.push({ x: cx + r.pick([-1, 1]) * w * .4, p, r: 2.3 }); else this.gt.push({ x: cx + r.pick([-1, 0, 1]) * w * .5, p }); });
  }
  bend(p) { return U.smooth(5, 26, p) * (1 - U.smooth(this.L + 2, this.L + 18, p)); }
  cx(p) { let x = 0; for (const c of this.M.c) x += c[0] * Math.sin(c[1] * p + c[2]) - c[0] * Math.sin(c[1] * 5 + c[2]); return x * this.bend(p); }
  hw(p) { return this.M.w + .5 * Math.sin(p * .07 + 1) + (p < 14 ? (14 - p) * .05 : 0); }
  wy(p) { let y = 0; for (const f of this.M.fa) y -= f[1] * U.smooth(f[0], f[0] + 1.5, p); return y; }
  /* 流れの向き(ワールドの x,z) */
  tan(p) { const d = (this.cx(p + .8) - this.cx(p - .8)) / 1.6, l = Math.hypot(d, 1); return [d / l, -1 / l]; }
  flow(p) { let f = 1.6; for (const q of this.M.rp) f += 2.7 * U.smooth(q[0] - 2, q[0] + 1, p) * (1 - U.smooth(q[1] - 1, q[1] + 2, p)); for (const q of this.M.fa) f += 1.8 * U.smooth(q[0] - 4, q[0], p) * (1 - U.smooth(q[0] + 1, q[0] + 5, p)); return f; }
  lx(l, t) { return this.cx(l.p) + l.A * Math.sin(t * l.w + l.a); }
  /* 川と岸の形を1回だけ作る */
  mesh() {
    const k = 'rv' + this.id; if (R.MESH[k + 'w'] !== undefined && this.id !== 'x') return k; const W = { p: [], n: [], i: [] }, B = { p: [], n: [], i: [] }, OF = [-.5, .12, .5, 1.5, 7, 24], HG = [-.55, .1, .42, .6, 1.1, 2.6], st = 1.2, n = Math.ceil((this.L + 60) / st) + 12, r = (a, b) => U.hash(a, b) - .5;
    for (let j = 0; j <= n; j++) { const p = -14 + j * st, c = this.cx(p), w = this.hw(p), y = this.wy(p), sl = (this.wy(p + .3) - this.wy(p - .3)) / .6, q = Math.hypot(sl, 1); for (let u = 0; u <= 4; u++) { W.p.push(c + (u / 2 - 1) * (w + .6), y, -p); W.n.push(0, 1 / q, -sl / q * -1 * -1); } for (const s of [-1, 1]) for (let e = 0; e < 6; e++) { B.p.push(c + s * (w + OF[e] + (e > 0 && e < 4 ? r(j, e * s) * .4 : 0)), y + HG[e] + (e > 2 ? r(j >> 1, e * s + 9) * .5 : 0), -p); B.n.push(e < 3 ? -s * .5 : -s * .12, e < 3 ? .86 : .99, 0); } }
    for (let j = 0; j < n; j++) { for (let u = 0; u < 4; u++) { const a = j * 5 + u, b = a + 5; W.i.push(a, a + 1, b, a + 1, b + 1, b); } for (let s = 0; s < 2; s++) for (let e = 0; e < 5; e++) { const a = j * 12 + s * 6 + e, b = a + 12; B.i.push(a, a + 1, b, a + 1, b + 1, b); } }
    R.defMesh(k + 'w', W); R.defMesh(k + 'b', B); return k;
  }
}
class Boat extends TW.Game {
  init() {
    const M0 = this.map, rnd = M0.th === '*'; const V = this.rv = new River(M0, rnd ? this.cfg.seed : this.mp * 41 + 11, rnd ? 'x' : this.mp), M = V.M, th = this.th = K.TH[M.th]; this.env = Object.assign({}, th.e, { fog: [36, 96] }); this.noTimer = true; this.keepT = true; this.timerTxt = ''; this.snap = 5; this.xmax = .3; Object.assign(this.W, { fn: [0, 0, 0, 0], ft: 0 });
    this.caps = this.team ? [0, 1].map(t => this.slots.find(s => this.cfg.tm[s] === t)) : this.slots; const n = this.caps.length;
    this.slots.forEach(s => { const a = this.A[s], c = this.cap(s), i = this.caps.indexOf(c); Object.assign(a, { x: (i - (n - 1) / 2) * (this.team ? 3.4 : 2.35), z: -3, y: 0, dir: Math.PI, om: 0, pl: 0, pr: 0, cl: 0, cr: 0, tl: -9, tr: -9, fn: 0, st: 0, gi: -1, pit: 0, wk: 0 }); a.vdir = a.dir; });
    this.cy = 0; this.key = V.mesh(); this.build(M, V, th); this.rk = this.slots.slice(); this.ci = 0;
    this.ui = H.ui('<div class="rbar">' + this.caps.map(s => '<i data-s="' + s + '" style="--c:' + this.col(s) + '"></i>').join('') + '<b></b></div><div class="oar l"><b>' + (this.team ? '' : '左を<br>こぐ') + '</b><em></em></div><div class="oar r"><b>' + (this.team ? '' : '右を<br>こぐ') + '</b><em></em></div>'); this.mk = [...this.ui.querySelectorAll('.rbar i')]; this.oa = [...this.ui.querySelectorAll('.oar')];
    if (this.team) { const m = this.side(this.me); this.oa.forEach((e, i) => { const on = i === m; e.querySelector('b').innerHTML = on ? 'こぐ！' : '相棒の<br>かい'; e.classList.toggle('off', !on); }); }
    I.onTap = p => { if (!this.live() || !this.isMe(this.me)) return; if (this.team) this.stroke(this.me, this.side(this.me)); else this.stroke(this.me, p.x < L.w / 2 ? 0 : 1); };
    I.onKey = c => { if (!this.live() || !this.isMe(this.me)) return false; const l = /^(KeyF|KeyD|KeyA|KeyS|ArrowLeft)$/.test(c), r = /^(KeyJ|KeyK|KeyL|ArrowRight)$/.test(c), b = /^(Space|ArrowUp|KeyW|Enter)$/.test(c); if (!l && !r && !b) return false; if (this.team) this.stroke(this.me, this.side(this.me)); else { if (l || b) this.stroke(this.me, 0); if (r || b) this.stroke(this.me, 1); } return true; };
  }
  dispose() { (this.gs || []).forEach(g => R.freeStatic(g.s)); }
  cap(s) { return this.team ? this.slots.find(k => this.cfg.tm[k] === this.cfg.tm[s]) : s; }
  side(s) { return this.team ? this.ix[s] : -1; }
  prog(s) { return U.clamp((-this.A[this.cap(s)].z - 3) / (this.rv.L - 3), 0, 1); }
  /* こぐ(s=こぐ人, d=0左 1右) */
  stroke(s, d) { const a = this.A[s]; if (!a || !this.cfg.pl[s]) return; const B = this.A[this.cap(s)]; if (B.fn || B.st > .25) return; const k = d ? 'cr' : 'cl'; if (this.simT < (a[k] || 0)) return; a[k] = this.simT + CD; this.emit(s, 'sk', d); }
  on_sk(s, [d], loc) {
    const c = this.cap(s), b = this.A[c], a = this.A[s]; if (d) b.pr = 1; else b.pl = 1; if (!loc) a[d ? 'cr' : 'cl'] = this.simT + CD * .7; const k = d ? 1 : -1, sx = Math.sin(b.dir), cz = Math.cos(b.dir), rx = -cz * k, rz = sx * k, wx = b.x + rx * 1.0, wz = b.z + rz * 1.0; for (let i = 0; i < 4; i++) FX.add({ x: wx, y: b.y + .1, z: wz, vx: -sx * 2 + U.rr(-1, 1), vy: U.rr(1.4, 2.8), vz: -cz * 2 + U.rr(-1, 1), g: 9, life: .45, s0: .16, s1: .05, col: this.spl, k: 0 }); if (c === this.cap(this.me)) A.play('whoosh');
    if (!b.mine) return; b.vx += sx * 1.12; b.vz += cz * 1.12; b.om += k * 1.0; const o = d ? 'tl' : 'tr', me = d ? 'tr' : 'tl'; b[me] = this.simT; if (this.simT - b[o] < (this.team ? .22 : .15)) { b[o] = b[me] = -9; b.vx += sx * .85; b.vz += cz * .85; b.om *= .3; this.emit(c, 'es'); }
  }
  on_es(s) { const a = this.A[s]; if (this.cap(this.me) === s) { FX.pop(a.x, a.y + 2.1, a.z, U.pick(['えっさ！', 'ほいさ！']), '#ffe14a', .9); A.play('taiko'); } for (let i = 0; i < 6; i++) FX.add({ x: a.x + U.rr(-.6, .6), y: a.y + .15, z: a.z, vx: U.rr(-1.6, 1.6), vy: U.rr(1, 2.4), vz: U.rr(1, 2.6), g: 8, life: .5, s0: .2, s1: .05, col: '#ffffff', k: 0 }); }
  step(a, inp, h, live) {
    const c = this.cap(a.s); if (c !== a.s) { const b = this.A[c]; a.x = b.x; a.y = b.y; a.z = b.z; a.vx = b.vx; a.vy = b.vy; a.vz = b.vz; a.dir = b.dir; a.fn = b.fn; if (live) this.pad(a, inp); return; }
    if (!live) { if (!this.W.ov) { a.vx = a.vz = 0; return; } } else this.pad(a, inp); const V = this.rv, t = this.simT; let p = -a.z; const T = V.tan(p), F = V.flow(p) * (a.fn ? .5 : 1), fx = T[0] * F, fz = T[1] * F, sx = Math.sin(a.dir), cz = Math.cos(a.dir); let rx = a.vx - fx, rz = a.vz - fz, f = rx * sx + rz * cz, l = rx * cz - rz * sx; f *= Math.exp(-(a.fn ? 1.6 : .86) * h); l *= Math.exp(-3.2 * h); a.vx = sx * f + cz * l + fx; a.vz = cz * f - sx * l + fz; if (a.st > 0) a.st -= h;
    a.om *= Math.exp(-2.5 * h); a.dir += a.om * h; a.dir += U.wrap(Math.atan2(T[0], T[1]) - a.dir) * .42 * h; a.x += a.vx * h; a.z += a.vz * h; p = -a.z; if (p < 1) { a.z = -1; p = 1; }
    if (p > V.L + 13) { a.z = -(V.L + 13); a.vz = 0; a.vx *= .9; }
    /* 岸 */
    const d = a.x - V.cx(p), m = V.hw(p) - BR; if (Math.abs(d) > m) { const s = Math.sign(d); a.x = V.cx(p) + s * m; if ((a.vx - fx) * s > .6) { if (Math.abs(a.vx - fx) > 2.4 && a.st <= 0) { a.st = .22; this.emit(a.s, 'bk', 0); } a.vx = fx - (a.vx - fx) * .35; a.vz = fz + (a.vz - fz) * .86; } }
    const hit = (x, q, r) => { const dx = a.x - x, dz = a.z + q, D = Math.hypot(dx, dz) || .01; if (D >= r + BR) return false; const nx = dx / D, nz = dz / D, v = a.vx * nx + a.vz * nz; a.x = x + nx * (r + BR); a.z = -q + nz * (r + BR); if (v < 0) { a.vx -= 1.55 * v * nx; a.vz -= 1.55 * v * nz; if (v < -1.6 && a.st <= 0) { a.st = .4; a.om += (nx * cz - nz * sx) * 1.6; this.emit(a.s, 'bk', 1); } } return true; };
    for (const k of V.rk) if (Math.abs(k.p - p) < 4) hit(k.x, k.p, k.r); for (const k of V.lg) if (Math.abs(k.p - p) < 3) { const x = V.lx(k, t); hit(U.clamp(a.x, x - 1.1, x + 1.1), k.p, .34); }
    for (const k of V.wp) { const dx = k.x - a.x, dz = -k.p - a.z, D = Math.hypot(dx, dz); if (D < k.r + .3) { const q = 1 - D / (k.r + .3); a.vx += (dx * 3.4 - dz * 2.4) * q * h * 2; a.vz += (dz * 3.4 + dx * 2.4) * q * h * 2; a.om += 9 * q * h; if (!a.wo && D < k.r * .75) { a.wo = 1; this.emit(a.s, 'wp'); } } else if (D < k.r + 2) a.wo = 0; }
    V.gt.forEach((k, i) => { if (a.gi !== i && Math.abs(k.p - p) < .7 && Math.abs(k.x - a.x) < 1.5) { a.gi = i; const s = Math.sin(a.dir), c2 = Math.cos(a.dir); a.vx += s * 3.6; a.vz += c2 * 3.6; this.emit(a.s, 'bo', i); } });
    for (const s of this.caps) { const b = this.A[s]; if (b === a) continue; const dx = a.x - b.x, dz = a.z - b.z, D = Math.hypot(dx, dz) || .01; if (D < BR * 2.1) { const nx = dx / D, nz = dz / D, o = BR * 2.1 - D; a.x += nx * o * .5; a.z += nz * o * .5; const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (v < 0) { a.vx -= v * nx * .8; a.vz -= v * nz * .8; if (v < -2 && a.st <= 0) { a.st = .15; this.emit(a.s, 'bk', 2); } } } }
    /* 2秒以上すすめないときは、川がまん中へ押し戻してくれる */
    if (live && !a.fn) { if (p > (a.mxp || 0) + .5) { a.mxp = p; a.mt = t; } else if (t - (a.mt || t) > 2) { a.vx += (V.cx(p) - a.x > 0 ? 1 : -1) * 9 * h; if (t - a.mt > 4) { a.mt = t - 2; a.mxp = p - 3; } } }
    const y = V.wy(-a.z); if (a.y > y + .02) { a.vy -= 13 * h; a.y += a.vy * h; if (a.y <= y) { if (a.vy < -2.4) this.emit(a.s, 'sp'); a.y = y; a.vy = 0; } } else { a.vy = 0; a.y = y; }
    if (live && !a.fn && -a.z >= V.L) { a.fn = U.q(t); this.emit(a.s, 'go', a.fn); }
  }
  on_bk(s, [k]) { const a = this.A[s]; if (this.far(a)) return; FX.hit(a.x + Math.sin(a.dir), a.y + .6, a.z + Math.cos(a.dir), k ? '#ffd34d' : '#ffffff'); A.play(k ? 'bonk' : 'hit'); if (this.cap(this.me) === s) { R.shake(k === 1 ? .22 : .1); H.vib(50); } }
  on_wp(s) { const a = this.A[s]; if (this.far(a)) return; FX.pop(a.x, a.y + 2, a.z, 'ぐるぐる〜', '#9fe8ff', .9); A.play('flip'); }
  on_bo(s) { const a = this.A[s]; if (this.far(a)) return; FX.pop(a.x, a.y + 2, a.z, 'スピードアップ！', '#ffc21a', .9); A.play('coin'); FX.ring(a.x, a.y + .1, a.z, 2, '#ffc21a'); }
  on_sp(s) { const a = this.A[s]; if (this.far(a)) return; FX.splash(a.x, a.y, a.z, this.spl); A.play('splash'); if (this.cap(this.me) === s) { R.shake(.2); H.vib(40); } }
  on_go(s, [t]) { const a = this.A[s], W = this.W; a.fn = t; if (this.host && !W.fn[s]) { this.slots.forEach(k => { if (this.cap(k) === s) W.fn[k] = t; }); if (!W.ft) W.ft = t; } FX.confetti(a.x, a.y + 1.5, a.z, 34, 2); const me = this.cap(this.me) === s, n = this.caps.filter(k => this.A[k].fn && this.A[k].fn < t).length + 1; A.play(me ? 'big' : 'coin'); if (me) H.banner(n + '位で ゴール！', 'good', 2200); else H.log((this.team ? TW.TEAMN[this.cfg.tm[s]] : this.nm(s)) + ' がゴール！', this.col(s)); }
  far(a) { const m = this.A[this.cap(this.me)] || this.A[this.caps[0]]; return Math.hypot(a.x - m.x, a.z - m.z) > 18; }
  hostStep() { const W = this.W; if (this.slots.every(s => W.fn[s])) { if (!this.eT) this.eT = this.simT + 1.8; if (this.simT > this.eT) this.done(); } else if (W.ft && this.simT > W.ft + END) this.done(); }
  timeUp() { this.done(); }
  done() { const W = this.W, v = [0, 0, 0, 0]; for (const s of this.slots) v[s] = W.fn[s] ? U.q(2000 - W.fn[s] * 10) : Math.floor(this.prog(s) * 99); this.finish(v, W.ft ? '1位のタイム ' + W.ft.toFixed(1) + '秒' : 'だれもゴールできなかった！', this.team ? this.caps.map(s => v[s]) : null); }
  teamSc() { return this.caps.map(s => { const f = this.W.fn[s] || this.A[s].fn; return f ? f.toFixed(1) : Math.floor(this.prog(s) * 100) + '%'; }); }
  /* CPU とゲームパッドのこぎ */
  pad(a, inp) {
    if (this.isMe(a.s)) { /* ゲームパッドの B=左 A=右 */ if (inp.bp) this.stroke(a.s, this.team ? this.side(a.s) : 0); if (inp.ap) this.stroke(a.s, this.team ? this.side(a.s) : 1); return; } const b = this.brain[a.s], B = this.A[this.cap(a.s)], V = this.rv, lv = this.lv, t = this.simT, p = -B.z; if (b.n === undefined) { b.n = t + U.rr(.05, .4); b.u = 0; b.ut = 0; } if (B.fn || B.st > .25) return;
    if (t > b.ut) { b.ut = t + .3; const w = V.hw(p + 6); let bc = 1e9; const cu = (B.x - V.cx(p)) / V.hw(p); for (const u of [-.62, -.32, 0, .32, .62]) { let c = Math.abs(u - cu) * 2.4 + Math.abs(u) * .4 + Math.random() * [2.4, 1, .3][lv]; const ob = (x, q, r) => { const dp = q - p; if (dp < -1 || dp > 15) return; const g = Math.abs(x - V.cx(q) - u * V.hw(q)); if (g < r + 1.05) c += (17 - dp) * .9 * (1 - g / (r + 1.3)) + 2; }; for (const k of V.rk) ob(k.x, k.p, k.r); for (const k of V.lg) ob(V.lx(k, t + Math.max(0, k.p - p) / 6), k.p, 1.2); for (const k of V.wp) ob(k.x, k.p, k.r * .8); for (const k of V.gt) { const dp = k.p - p; if (dp > 1 && dp < 14 && Math.abs(k.x - V.cx(k.p) - u * V.hw(k.p)) < 1.3) c -= 2.5; } if (c < bc) { bc = c; b.u = u; } } }
    if (t - (B.mt || t) > 1.6) b.u = B.x > V.cx(p) ? -.3 : .3; if (t < b.n) return; const q = p + 5.5, gx = V.cx(q) + b.u * V.hw(q), want = Math.atan2(gx - B.x, -5.5), er = U.wrap(want - B.dir) - B.om * .22, dd = .13; b.n = t + [.6, .5, .425][lv] * U.rr(.94, 1.12); if (this.team) { const s = this.side(a.s), help = s === 1 ? er : -er; if (help > -dd) { this.stroke(a.s, s); if (Math.abs(er) < dd) { const m = this.slots.find(k => k !== a.s && this.cap(k) === this.cap(a.s)); if (m !== undefined && !this.isMe(m) && this.W.o[m] !== 'h') this.brain[m].n = Math.min(this.brain[m].n === undefined ? t : this.brain[m].n, t + .02); } } else b.n = t + .12; } else { if (er > -dd) this.stroke(a.s, 1); if (er < dd) this.stroke(a.s, 0); }
  }
  bot() { return {}; }
  packX(a) { return [a.fn || 0, U.q(a.om || 0)]; }
  unpackX(a, r, i) { a.fn = r[i]; a.om = r[i + 1]; }
  /* ---- 絵 ---- */
  build(M, V, th) {
    const G = [], r = U.rng(this.cfg.seed % 89 + 2), add = (p, f) => { const k = Math.max(0, Math.floor(p / 26)); (G[k] = G[k] || []).push(f); }; this.spl = M.th === 'lava' ? '#ffb04a' : M.th === 'candy' ? '#c98a5a' : '#dff5ff';
    this.st = R.makeStatic(() => { R.noShadow(1); R.at(this.key + 'w', 0, 0, 0, 1, 1, 1, M.wt[0], { p: M.wp || 7, c2: M.wt[1], s: M.wp ? .55 : .75 }); R.at(this.key + 'b', 0, 0, 0, 1, 1, 1, M.bk[0], { p: M.bk[2], c2: M.bk[1], s: M.bk[3] }); R.noShadow(0); });
    const ob = th.ob; for (let i = 0, p = -8; p < V.L + 42; p += 4.2, i++) for (const s of [-1, 1]) { const o = ob[(i * 2 + (s > 0 ? 1 : 0)) % ob.length], u = r(), q = o[1] * (.75 + u * .75), x = V.cx(p) + s * (V.hw(p) + 2 + q * .9 + u * 5), i0 = i, y = V.wy(p) + .5; add(p, () => { R.save(); R.move(0, y, 0); K.O[o[0]](x, -p, q, i0, o[2]); R.restore(); }); if (i % 2) { const x2 = V.cx(p + 2) + s * (V.hw(p + 2) + 10 + r() * 7), o2 = ob[(i + 1) % ob.length]; add(p, () => { R.save(); R.move(0, y + .8, 0); K.O[o2[0]](x2, -p - 2, o2[1] * 1.8, i0, o2[2]); R.restore(); }); } }
    for (let p = 0; p < V.L + 14; p += 2.3) for (const s of [-1, 1]) { const x = V.cx(p) + s * (V.hw(p) + .25), q = .3 + r() * .35, i0 = p * 3 | 0, y = V.wy(p); add(p, () => { R.save(); R.move(0, y, 0); K.O.rock(x, -p, q, i0, M.rock); R.restore(); }); }
    for (const k of V.rk) add(k.p, () => { R.save(); R.move(0, V.wy(k.p) - .35, 0); K.O.rock(k.x, -k.p, k.r * 1.5, k.p | 0, M.rock); K.O.rock(k.x + k.r * .5, -k.p + .3, k.r * .8, 3, R.mul(M.rock, .88)); R.restore(); });
    for (const f of M.fa) add(f[0], () => { const y = V.wy(f[0] + 3), w = V.hw(f[0] + 1.6), c = V.cx(f[0] + 1.6); for (let i = 0; i < 9; i++) R.at('puff', c + (i / 4 - 1) * w * .95, y + .05, -f[0] - 1.9, .8, .42 + (i % 3) * .1, .6, M.th === 'lava' ? '#ffd27a' : '#ffffff', { r: 0, e: .2 }); });
    for (const k of V.gt) add(k.p, () => { const y = V.wy(k.p); for (const s of [-1, 1]) R.limb(k.x + s * 1.55, y - .3, -k.p, k.x + s * 1.45, y + 2.7, -k.p, .13, '#e5352d', null, 'cyll'); R.at('rbox', k.x, y + 2.75, -k.p, 3.9, .24, .34, '#e5352d'); R.at('rbox', k.x, y + 2.98, -k.p, 4.3, .16, .44, '#2a2033'); R.at('rbox', k.x, y + 2.2, -k.p, 3.1, .16, .2, '#e5352d'); });
    for (const [p, c, nm] of [[8, '#2f8bff'], [V.L, '#e5352d']]) add(p, () => { const y = V.wy(p), w = V.hw(p) + .5, cx = V.cx(p); for (const s of [-1, 1]) { R.limb(cx + s * w, y - .3, -p, cx + s * w, y + 6.2, -p, .26, c, { p: 18, c2: '#fffaf0', s: 1.1 }, 'cyl'); R.at('sph', cx + s * w, y + 6.9, -p, .45, .45, .45, '#ffc21a', { g: 1 }); } R.at('rbox', cx, y + 6.4, -p, w * 2 + .6, 1.15, .36, c); });
    this.gs = []; G.forEach((Q, k) => { if (Q) this.gs.push({ k, s: R.makeStatic(() => Q.forEach(f => f())) }); });
  }
  foc() { return this.A[this.cap(this.isMe(this.me) || !TW.Net.online ? this.me : this.slots[0])] || this.A[this.caps[0]]; }
  camera(dt) {
    const a = this.foc(), t = this.t, V = this.rv, p = -a.z, T = V.tan(p + 2.5), d = Math.atan2(T[0], T[1]); if (!this.ci || Math.abs(this.cz - a.z) > 14) { this.ci = 1; this.cx = a.x; this.cz = a.z; this.cy = a.y; this.cd = d; } this.cx = U.damp(this.cx, a.x, 7, dt); this.cz = U.damp(this.cz, a.z, 12, dt); this.cy = U.damp(this.cy, a.y, 4, dt); this.cd = U.angDamp(this.cd, d, 2.6, dt);
    this.fk = U.damp(this.fk || 0, a.fn && t > a.fn + .8 ? 1 : 0, 2, dt); let q = this.cd + this.fk * 3.1, D = U.lerp(8.6, 7.4, this.fk), hy = U.lerp(5.1, 3.4, this.fk) + Math.sin(this.fk * Math.PI) * 4.5; if (t < 0 && t > -90) { const f = 1 - U.smooth(-3.6, -.4, t); q += f * 1.5; hy -= f * 1.4; } const sx = Math.sin(q), cz = Math.cos(q), la = U.lerp(4.6, .6, this.fk); this.env.sh = [this.cx + sx * 3, this.cy, this.cz + cz * 3, 12]; return { eye: [this.cx - sx * D, this.cy + hy, this.cz - cz * D], at: [this.cx + sx * la, this.cy + .5, this.cz + cz * la], fov: 52, near: .3, far: 170 };
  }
  draw(dt) {
    const V = this.rv, M = V.M, t = this.simT, tt = R.t, cp = -this.cz; R.env.sh = this.env.sh; R.drawStatic(this.st); for (const g of this.gs) if (g.k * 26 < cp + 88 && g.k * 26 + 30 > cp - 12) R.drawStatic(g.s); K.fall(M.th, dt, 11, this.cz - 18, this.cz + 2);
    for (const k of V.lg) if (k.p > cp - 8 && k.p < cp + 62) { const x = V.lx(k, t), y = V.wy(k.p) + .08 + Math.sin(tt * 2 + k.a) * .05; R.save(); R.move(x, y, -k.p); R.rx(t * k.w * 2.4); R.limb(-1.35, 0, 0, 1.35, 0, 0, .36, '#9a6a42', { p: 15, c2: '#7f5434', s: 1.6 }, 'cyl'); for (const s of [-1, 1]) { R.save(); R.move(s * 1.36, 0, 0); R.rz(1.5708); R.at('disc', 0, .005, 0, .33, 1, .33, '#e9c79a'); R.at('disc', 0, -.005, 0, .33, -1, .33, '#e9c79a'); R.restore(); } R.restore(); }
    for (const k of V.wp) if (k.p > cp - 8 && k.p < cp + 62) { const y = V.wy(k.p) + .03; R.at('disc', k.x, y, -k.p, k.r, 1, k.r, R.mul(M.wt[0], .7), { a: .6, r: 0 }); for (let i = 0; i < 4; i++) { const f = ((tt * .5 + i / 4) % 1); R.save(); R.move(k.x, y + .01 + i * .004, -k.p); R.ry(tt * 2.6 + i * 1.3); for (let j = 0; j < 3; j++) { R.ry(2.094); R.at('box', k.r * (1 - f) * .7, 0, 0, k.r * .5 * (1 - f) + .1, .015, .12, '#ffffff', { a: .75 * Math.min(1, f * 4), r: 0, e: .4 }); } R.restore(); } }
    for (const q of M.rp) for (let i = 0; i < 12; i++) { const u = ((i / 12 + tt * .35) % 1), p = U.lerp(q[0] - 1, q[1] + 1, u); if (p < cp - 6 || p > cp + 55) continue; const x = V.cx(p) + ((i * 7) % 5 - 2) * V.hw(p) * .36, T = V.tan(p); R.save(); R.move(x, V.wy(p) + .04, -p); R.ry(Math.atan2(T[0], T[1])); R.at('chev', 0, 0, 0, 1.0, .01, .8, '#ffffff', { a: .75 * Math.sin(u * Math.PI), r: 0, e: .5 }); R.restore(); }
    if (Math.random() < dt * 30) for (const f of M.fa) if (Math.abs(f[0] - cp) < 40) FX.add({ x: V.cx(f[0] + 1.8) + U.rr(-1, 1) * V.hw(f[0]), y: V.wy(f[0] + 3), z: -f[0] - 2, vx: U.rr(-1, 1), vy: U.rr(1.5, 3.4), vz: U.rr(-1.4, 0), g: 7, life: .7, s0: .4, s1: .1, col: this.spl, k: 4, a: .7 });
    this.caps.forEach(s => this.boat(this.A[s], dt)); for (const [p, tx] of [[8, 'スタート'], [V.L, 'ゴール']]) if (Math.abs(p - cp) < 70) { R.save(); R.move(V.cx(p), V.wy(p) + 6.4, -p + .2); R.decal(R.label(tx, { c: '#ffffff', o: '#2a2033', fs: 100 }), 4.6, 1.15); R.restore(); }
    for (const s of this.slots) { const a = this.A[s], b = this.A[this.cap(s)], k = this.team ? (this.side(s) ? -.55 : .5) : 0; H.tag(s, b.x + Math.sin(b.vdir) * k, b.y + 2.25, b.z + Math.cos(b.vdir) * k, this.nm(s), this.col(s), this.isMe(s)); }
  }
  boat(a, dt) {
    const tt = R.t, V = this.rv, p = -a.z, c = this.col(a.s), sp = Math.hypot(a.vx, a.vz); a.pl = Math.max(0, a.pl - dt * 2.9); a.pr = Math.max(0, a.pr - dt * 2.9); const sl = (V.wy(p + 1) - V.wy(p - 1)) / 2; a.pit = U.damp(a.pit, a.y > V.wy(p) + .1 ? -.12 - a.vy * .05 : -Math.atan(sl) * .9, 9, dt); const T = this.team, len = T ? 1.35 : 1.12;
    a.wk -= dt * sp; if (a.wk < 0 && a.y < V.wy(p) + .1) { a.wk = .5; for (const k of [-1, 1]) FX.add({ x: a.x - Math.sin(a.dir) * len * .7 + Math.cos(a.dir) * k * .4, y: a.y + .05, z: a.z - Math.cos(a.dir) * len * .7 - Math.sin(a.dir) * k * .4, vx: Math.cos(a.dir) * k * .7, vz: -Math.sin(a.dir) * k * .7, life: .9, s0: .22, s1: .6, col: this.spl, k: 4, a: .5 }); }
    if (this.isMe(this.me) && this.cap(this.me) === a.s) Mo.ring(a.x, a.y + .06, a.z, this.col(this.me), len * 1.15, .55);
    R.save(); R.move(a.x, a.y + .02 + Math.sin(tt * 2.4 + a.s) * .05, a.z); R.ry(a.vdir); R.rx(a.pit); R.rz(Math.sin(tt * 1.9 + a.s) * .04 + (a.pl - a.pr) * .07); R.scl(1, 1, len / 1.12);
    R.at('rboxs', 0, .18, -.05, 1.3, .62, 2.3, c); R.at('rboxs', 0, .3, .82, .95, .5, .9, c); R.at('rbox', 0, .46, -.05, 1.02, .16, 1.9, '#7a5038', { p: 5, c2: '#6a4430' }); for (const k of [-1, 1]) R.limb(k * .62, .5, -1.05, k * .55, .54, .75, .075, '#fff5e4', null, 'cap'); R.limb(-.55, .54, .75, 0, .58, 1.2, .075, '#fff5e4', null, 'cap'); R.limb(.55, .54, .75, 0, .58, 1.2, .075, '#fff5e4', null, 'cap'); R.limb(-.62, .5, -1.05, .62, .5, -1.05, .075, '#fff5e4', null, 'cap'); R.at('drop', 0, .8, 1.14, .16, .26, .16, '#ffc21a', { g: 1 }); R.restore();
    const seat = (s, off, L1, R1) => { const w = this.who(s), pl = a.pl, pr = a.pr, sx = Math.sin(a.vdir), cz = Math.cos(a.vdir), q = this.team ? this.A[s] : a; const sw = k => { const u = k ? pr : pl; return u > 0 ? Math.sin((1 - u) * Math.PI) * 1.5 - .3 : .2; }; Mo.animal({ x: a.x + sx * off, y: a.y + .22, z: a.z + cz * off, ry: a.vdir, sp: w.sp, col: this.col(s), seed: s * 1.7, s: .96, armL: [.7, .5 + (R1 ? sw(1) : 0) * -.6], armR: [.7, .5 + (L1 ? sw(0) : 0) * -.6], eye: a.st > .2 ? 'x' : a.fn ? 'h' : undefined, cheer: a.fn ? 1 : 0, pitch: Math.max(L1 ? pl : 0, R1 ? pr : 0) * .16 }); if (a.fn) return;
      for (const [on, k, u] of [[L1, 1, pl], [R1, -1, pr]]) { if (!on) continue; const f = u > 0 ? (1 - u) : 0, an = Math.cos(f * Math.PI) * (u > 0 ? .9 : .35), dy = u > 0 ? -Math.sin(f * Math.PI) * .22 : .22, bx = a.x + sx * off, bz = a.z + cz * off, hx = k * .5, ex = k * 1.24, P = (x, z) => [bx + cz * x + sx * z, bz - sx * x + cz * z], h0 = P(hx * .75, .28 + an * .2), e0 = P(ex, an * .85); R.limb(h0[0], a.y + .92, h0[1], e0[0], a.y + .2 + dy, e0[1], .045, '#e9c79a', null, 'cyll'); R.save(); R.move(e0[0], a.y + .1 + dy, e0[1]); R.ry(a.vdir); R.at('rboxs', 0, 0, 0, .34, .46, .1, this.col(s)); R.restore(); } };
    if (T) { const M2 = this.slots.filter(s => this.cap(s) === a.s); M2.forEach(s => { const r = this.side(s); seat(s, r ? -.55 : .5, !r, r); }); } else seat(a.s, -.05, true, true);
  }
  scText(s) { if (this.team) return ''; const f = this.W.fn[s] || this.A[this.cap(s)].fn; return f ? f.toFixed(1) : Math.floor(this.prog(s) * 100) + '%'; }
  hud() {
    const W = this.W, me = this.A[this.me]; this.mk.forEach(e => { const s = +e.dataset.s, k = (this.prog(s) * 100).toFixed(1); if (e._v !== k) { e._v = k; e.style.left = k + '%'; } const t = this.team ? (this.cfg.tm[s] ? 'あお' : 'あか') : Mo.SP[this.who(s).sp].e; if (e._t !== t) { e._t = t; e.textContent = t; if (this.team) e.style.fontSize = '.9rem'; } const m = this.cap(this.me) === s; if (e._m !== m) { e._m = m; e.className = m ? 'me' : ''; } });
    if (me && this.isMe(this.me)) this.oa.forEach((e, i) => { const c = this.team ? (this.side(this.me) === i ? (i ? me.cr : me.cl) : 0) : i ? me.cr : me.cl, on = this.simT >= (c || 0); if (e._o !== on) { e._o = on; e.classList.toggle('rdy', on); } }); const hd = !this.isMe(this.me) || !!W.ov || (me && this.A[this.cap(this.me)].fn > 0); if (this.hd !== hd) { this.hd = hd; this.oa.forEach(e => { e.style.display = hd ? 'none' : ''; }); }
    this.timerTxt = W.ov ? '' : W.ft ? 'あと' + Math.max(0, Math.ceil(W.ft + END - this.t)) : this.t < 0 ? '' : this.t.toFixed(0) + '秒'; if (W.ft && !this.bn) { this.bn = 1; if (!this.slots.every(s => W.fn[s]) && !W.fn[this.me]) H.banner('あと' + END + '秒で しめきり！', 'bad sub', 1800); }
  }
}
TW.def({ id: 'river', n: 'えっさほい川くだり', sub: '左右のかいで川を下る', cols: ['#2aa3d6', '#ffffff'], orient: 'land', dur: 110, bgm: 'matsuri', mapd: MAPS, mapL: '川', cls: Boat, score: v => v >= 800 ? ((2000 - v) / 10).toFixed(1) + '秒' : v + '%まで', tscore: v => v >= 800 ? ((2000 - v) / 10).toFixed(1) + '秒' : v + '%',
  rule: t => [t ? '2人で1そうの舟に乗る。<b>1人が左、1人が右</b> をこぐ' : '左のかいをこぐと右へ、右のかいをこぐと左へ曲がる', '左右を <b>同時に</b> こぐと「えっさ！」でぐんと進む', '岩や流木をよけて、赤い鳥居をくぐると <b>スピードアップ</b>。先にゴールした' + (t ? 'チーム' : '人') + 'の勝ち'],
  ctl: (t, m) => t ? [[m ? '画面' : 'スペース', m ? 'どこでもタップでこぐ' : 'こぐ']] : [[m ? '左半分' : 'F', '左をこぐ'], [m ? '右半分' : 'J', '右をこぐ']].concat(m ? [] : [['スペース', '両方をこぐ']]), pad: () => ['tap', null, null] });
})();
