/* bowl-phys.js — ボウリングの物理。ピンは「かたい物体」として、たおれる・ぶつかる・はねるを計算する。
 *  足し算・かけ算・わり算・平方根だけで計算するので、同じ投げ方なら どの端末でも まったく同じ結果になる(sin などは 端末で ちがうことがある)
 *  レーンの中の座標: x=左右(まん中0) z=奥が - (投げる線が0、先頭のピンが HZ) y=高さ */
(function () {
'use strict';
const TW = window.TW, B = TW.Bowl = { W: 1.32, G: .4, HZ: -18, SP: .78, RB: .29, END: -21.2 };
const H = 1 / 240, HC = .37, { W, HZ, SP, RB, END } = B, RW = SP * .866;
/* ピンの形: 軸の上に ならべた球 [高さ, 半径]。底は 6つの点 */
const SPH = [[.12, .115], [.3, .15], [.5, .11], [.67, .07], [.85, .088]].map(q => [q[0] - HC, q[1]]), BR = .095, HX = [[1, 0], [.5, .8660254], [-.5, .8660254], [-1, 0], [-.5, -.8660254], [.5, -.8660254]].map(q => [q[0] * BR, -HC, q[1] * BR]);
const IP = 1 / ((3 * .13 * .13 + .95 * .95) / 12), IA = 1 / (.13 * .13 / 2), MB = 4.6;
/* i番のピン(0〜9)の 立つ場所 */
B.spot = i => { let r = 0, k = i; while (k > r) { k -= r + 1; r++; } return [(k - r / 2) * SP, HZ - r * RW]; };
const rot = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };

class Sim {
  /* o={x:投げる場所, vx, vz, sp:まがり(-1〜1), m:立っているピン(10ビット), g:重さ, ice, bmp:ガターなし, gm:しかけ, ph:しかけの時刻} */
  constructor(o) { this.o = o; this.t = 0; this.g = 13 * (o.g || 1); this.b = { x: o.x, y: RB, z: 0, vx: o.vx, vy: 0, vz: o.vz, gut: 0, rx: 0, on: 1 }; this.p = []; for (let i = 0; i < 10; i++) if (o.m >> i & 1) { const s = B.spot(i); this.p.push({ i, p: [s[0], HC, s[1]], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0], u: [0, 1, 0], sl: 1, qt: 0, on: 1 }); } this.hit = 0; this.done = 0; this.ev = []; this.nh = 0; }
  up(o) { return o.on && o.u[1] > .93 && o.p[1] > HC - .1 && o.p[1] < HC + .12; }
  mask() { let m = 0; for (const o of this.p) if (this.up(o)) m |= 1 << o.i; return m; }
  adv(dt) { this.acc = (this.acc || 0) + dt; let n = 0; while (this.acc >= H && n++ < 24) { this.acc -= H; this.step(); } }
  /* 画面が カクつかないように 少しずつ計算する。まだ終わらなければ null */
  runFor(ms) { const t = performance.now(); let n = 0; while (!this.done && (this.cnt = (this.cnt || 0) + 1) < 2400) { this.step(); if (++n % 6 === 0 && performance.now() - t > ms) return null; } return this.mask(); }
  run() { let n = 0; while (!this.done && n++ < 2400) this.step(); return this.mask(); }
  step() {
    if (this.done) return; const b = this.b, o = this.o, t = this.t += H; b.rx += b.vz * H / RB;
    if (b.on) {
      /* まがり: 手前では すべって、奥で 床をかんで まがる */ if (!b.gut) { const k = -b.z / 18; b.vx += o.sp * (o.ice ? .5 : 1) * (k < .3 ? .4 : k < .55 ? 1.5 : 3.1) * H; b.vz *= 1 - .03 * H; } b.x += b.vx * H; b.z += b.vz * H; b.vy -= this.g * H; b.y += b.vy * H; const fl = b.gut ? RB - .24 : b.z < END ? -3 : RB; if (b.y < fl) { b.y = fl; b.vy = b.vy < -1 ? -b.vy * .25 : 0; }
      if (o.gm && b.z > HZ + 1.4 && !b.gut) for (const g of o.gm) { /* 丸い はねる柱 / 動く だるま */ const gx = g[3] ? g[0] + g[3] * tri((t + o.ph) / g[4]) : g[0], dx = b.x - gx, dz = b.z - g[1], d2 = dx * dx + dz * dz, m = g[2] + RB; if (d2 < m * m && d2 > 1e-6) { const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, vn = b.vx * nx + b.vz * nz; b.x = gx + nx * m; b.z = g[1] + nz * m; if (vn < 0) { b.vx -= 1.75 * vn * nx; b.vz -= 1.75 * vn * nz; if (b.vz > -7) b.vz = -7; this.ev.push(['g', o.gm.indexOf(g)]); } } }
      const e = W - (o.bmp ? RB : 0); if (!b.gut && b.z > END && (b.x > e || b.x < -e)) { const s = b.x > 0 ? 1 : -1; if (o.bmp) { b.x = s * e; if (b.vx * s > 0) { b.vx *= -.8; this.ev.push(['w']); } } else if (b.z > HZ + 1.2 || b.x * s > W + .1) { b.gut = s; b.vx = 0; b.vz *= .92; b.x = s * (W + .2); this.ev.push(['g0']); } } if (b.gut) b.x += (b.gut * (W + .2) - b.x) * .05; if (b.z < END - 1.3) { b.on = 0; this.tb = t; }
    }
    const P = this.p, C = []; let aw = 0;
    for (const a of P) if (a.on && !a.sl) { a.v[1] -= this.g * H; aw++; }
    /* ぶつかっている所を さがす */
    if (b.on && !b.gut && b.z < HZ + 1.2) for (const a of P) { if (!a.on) continue; const X = a.p[0] - b.x, Z = a.p[2] - b.z, Y = a.p[1] - b.y; if (X * X + Y * Y + Z * Z > .8) continue; let best = null; for (const s of SPH) { const c = [a.p[0] + a.u[0] * s[0], a.p[1] + a.u[1] * s[0], a.p[2] + a.u[2] * s[0]], dx = c[0] - b.x, dy = c[1] - b.y, dz = c[2] - b.z, d2 = dx * dx + dy * dy + dz * dz, m = s[1] + RB; if (d2 < m * m) { const d = Math.sqrt(d2) || 1e-6, pen = m - d; if (!best || pen > best.pen) best = { pen, n: [dx / d, dy / d, dz / d], c, r: s[1] }; } } if (best) { if (a.sl) this.wake(a); C.push(mk(a, 0, best.n, best.c, best.r, best.pen, .55, .18)); if (!this.hit) this.hit = t; } }
    for (let i = 0; i < P.length; i++) { const a = P[i]; if (!a.on) continue; for (let j = i + 1; j < P.length; j++) { const c = P[j]; if (!c.on || (a.sl && c.sl)) continue; const X = a.p[0] - c.p[0], Y = a.p[1] - c.p[1], Z = a.p[2] - c.p[2]; if (X * X + Y * Y + Z * Z > 1) continue; let b1 = null, b2 = null; for (const s of SPH) { const ax = a.p[0] + a.u[0] * s[0], ay = a.p[1] + a.u[1] * s[0], az = a.p[2] + a.u[2] * s[0]; for (const q of SPH) { const dx = ax - c.p[0] - c.u[0] * q[0], dy = ay - c.p[1] - c.u[1] * q[0], dz = az - c.p[2] - c.u[2] * q[0], d2 = dx * dx + dy * dy + dz * dz, m = s[1] + q[1]; if (d2 < m * m) { const d = Math.sqrt(d2) || 1e-6, pen = m - d, k = { pen, n: [dx / d, dy / d, dz / d], c: [ax, ay, az], r: s[1] }; if (!b1 || pen > b1.pen) { b2 = b1; b1 = k; } else if (!b2 || pen > b2.pen) b2 = k; } } } if (b1) { if (a.sl) this.wake(a); if (c.sl) this.wake(c); C.push(mk(a, c, b1.n, b1.c, b1.r, b1.pen, .5, .2)); if (b2 && b2.pen > .01) C.push(mk(a, c, b2.n, b2.c, b2.r, b2.pen, .5, .2)); } } }
    for (const a of P) { if (!a.on || a.sl) continue; const x = a.p[0], z = a.p[2]; const fy = z < END + .1 ? -2.6 : (x > W || x < -W) ? -.26 : 0;
      if (a.p[1] < fy + .95) { if (a.u[1] > .8 && a.u[1] < 1.01) for (const h of HX) { const r = rot(a.q, h), y = a.p[1] + r[1]; if (y < fy) C.push(ct(a, 0, [0, 1, 0], r, null, fy - y, .1, .42)); } for (const s of SPH) { const y = a.p[1] + a.u[1] * s[0] - s[1]; if (y < fy) C.push(ct(a, 0, [0, 1, 0], [a.u[0] * s[0], a.u[1] * s[0] - s[1], a.u[2] * s[0]], null, fy - y, .32, .34)); } }
      const wx = W + .42; for (const s of SPH) { const X = x + a.u[0] * s[0]; if (X > wx - s[1]) C.push(ct(a, 0, [-1, 0, 0], [a.u[0] * s[0] + s[1], a.u[1] * s[0], a.u[2] * s[0]], null, X - wx + s[1], .45, .2)); else if (X < -wx + s[1]) C.push(ct(a, 0, [1, 0, 0], [a.u[0] * s[0] - s[1], a.u[1] * s[0], a.u[2] * s[0]], null, -wx + s[1] - X, .45, .2)); }
    }
    /* はね返りの計算を 何回か くり返して つりあわせる */
    for (const c of C) { const v = rv(c), n = c.n, vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; c.tg = (vn < -.5 ? -c.e * vn : 0) + Math.max(0, c.pen - .003) * 38; if (vn < -2.2) this.nh++; const ka = cross(c.ra, n); let k = c.a ? 1 + iw(c.a, ka) : 0; if (c.b) { const kb = cross(c.rb, n); k += 1 + iw(c.b, kb); } else if (c.ball) k += 1 / MB; c.k = 1 / k; c.j = 0; }
    for (let it = 0; it < 6; it++) for (const c of C) { let v = rv(c); const n = c.n; let vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2], j = (c.tg - vn) * c.k, j0 = c.j; c.j = Math.max(0, j0 + j); j = c.j - j0; if (j !== 0) imp(c, n[0] * j, n[1] * j, n[2] * j, b); if (c.mu && c.j > 0) { v = rv(c, b); vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; const tx = v[0] - vn * n[0], ty = v[1] - vn * n[1], tz = v[2] - vn * n[2], l = Math.sqrt(tx * tx + ty * ty + tz * tz); if (l > 1e-5) { const jt = Math.min(c.mu * c.j / 3, l * c.k * .8), s = -jt / l; imp(c, tx * s, ty * s, tz * s, b); } } }
    /* うごかす */
    let mv = 0; for (const a of P) { if (!a.on || a.sl) continue; const v = a.v, w = a.w, q = a.q; a.p[0] += v[0] * H; a.p[1] += v[1] * H; a.p[2] += v[2] * H; const x = w[0] * H * .5, y = w[1] * H * .5, z = w[2] * H * .5, [a0, a1, a2, a3] = q; q[0] = a0 + x * a3 + y * a2 - z * a1; q[1] = a1 + y * a3 + z * a0 - x * a2; q[2] = a2 + z * a3 + x * a1 - y * a0; q[3] = a3 - x * a0 - y * a1 - z * a2; const l = 1 / Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]); q[0] *= l; q[1] *= l; q[2] *= l; q[3] *= l; a.u = rot(q, [0, 1, 0]); const low = a.p[1] < .5 ? .9985 : 1; for (let k = 0; k < 3; k++) { w[k] *= .9988; v[k] *= k === 1 ? 1 : low; }
      const e = v[0] * v[0] + v[1] * v[1] + v[2] * v[2] + .06 * (w[0] * w[0] + w[1] * w[1] + w[2] * w[2]); if (e > .03) mv++; a.qt = e < .02 ? a.qt + H : 0; if (a.qt > .25) { a.sl = 1; v[0] = v[1] = v[2] = w[0] = w[1] = w[2] = 0; if (this.up(a)) { a.q = [0, a.q[1], 0, a.q[3]]; const m = 1 / Math.sqrt(a.q[1] * a.q[1] + a.q[3] * a.q[3]); a.q[1] *= m; a.q[3] *= m; a.u = [0, 1, 0]; a.p[1] = HC; } } if (a.p[1] < -2) a.on = 0; }
    /* おわり: 玉が奥へ消えて、ピンが しずかになった */ if (!b.on && (t > this.tb + .5) && (!mv || t > this.tb + 2.6)) this.done = 1; if (t > 9) this.done = 1;
  }
  wake(a) { a.sl = 0; a.qt = 0; }
}
/* -1〜1 を 行ったり来たり(なめらか) */
const tri = u => { let k = u - Math.floor(u); k = k < .5 ? k * 4 - 1 : 3 - k * 4; return k * (1.5 - .5 * k * k); }; B.tri = tri;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* 回りにくさ: 軸のまわりと たおれる向きで ちがう */
const iw = (a, r) => { const d = r[0] * a.u[0] + r[1] * a.u[1] + r[2] * a.u[2], l = r[0] * r[0] + r[1] * r[1] + r[2] * r[2]; return IP * (l - d * d) + IA * d * d; };
const ct = (a, b, n, ra, rb, pen, e, mu) => ({ a, b, n, ra, rb, pen, e, mu, j: 0 });
const mk = (a, b, n, c, r, pen, e, mu) => { const p = [c[0] - n[0] * r, c[1] - n[1] * r, c[2] - n[2] * r], k = ct(a, b, n, [p[0] - a.p[0], p[1] - a.p[1], p[2] - a.p[2]], b ? [p[0] - b.p[0], p[1] - b.p[1], p[2] - b.p[2]] : null, pen, e, mu); if (!b) k.ball = 1; return k; };
let BL = null; const rv = (c, b) => { if (b) BL = b; const a = c.a, r = c.ra, w = a.w, v = [a.v[0] + w[1] * r[2] - w[2] * r[1], a.v[1] + w[2] * r[0] - w[0] * r[2], a.v[2] + w[0] * r[1] - w[1] * r[0]]; if (c.b) { const q = c.b, s = c.rb, z = q.w; v[0] -= q.v[0] + z[1] * s[2] - z[2] * s[1]; v[1] -= q.v[1] + z[2] * s[0] - z[0] * s[2]; v[2] -= q.v[2] + z[0] * s[1] - z[1] * s[0]; } else if (c.ball && BL) { v[0] -= BL.vx; v[1] -= BL.vy; v[2] -= BL.vz; } return v; };
const ang = (a, r, x, y, z, s) => { const c = [r[1] * z - r[2] * y, r[2] * x - r[0] * z, r[0] * y - r[1] * x], u = a.u, d = c[0] * u[0] + c[1] * u[1] + c[2] * u[2]; for (let k = 0; k < 3; k++) a.w[k] += s * (IP * (c[k] - d * u[k]) + IA * d * u[k]); };
const imp = (c, x, y, z, b) => { const a = c.a; a.v[0] += x; a.v[1] += y; a.v[2] += z; ang(a, c.ra, x, y, z, 1); if (c.b) { const q = c.b; q.v[0] -= x; q.v[1] -= y; q.v[2] -= z; ang(q, c.rb, x, y, z, -1); } else if (c.ball) { b.vx -= x / MB; b.vy -= y / MB; b.vz -= z / MB; } };
const st0 = Sim.prototype.step; Sim.prototype.step = function () { BL = this.b; st0.call(this); };
B.Sim = Sim;

/* ---------- 点の数え方 ----------
 *  th=投げた本数の列 N=フレーム数。さいごのフレームは ストライクか スペアで 3投めまで */
B.sheet = (th, N) => {
  const F = []; let i = 0, cum = 0, ok = true; for (let f = 0; f < N; f++) { const last = f === N - 1, r = { t: [], c: null, k: '' }; if (i < th.length) { r.t.push(th[i]); if (last) { if (i + 1 < th.length) r.t.push(th[i + 1]); if ((th[i] === 10 || th[i] + (th[i + 1] || 0) === 10) && i + 2 < th.length) r.t.push(th[i + 2]); const n = th[i] === 10 || (r.t.length > 1 && th[i] + th[i + 1] === 10) ? 3 : 2; r.d = r.t.length >= n; if (r.d && ok) { cum += r.t.reduce((a, b) => a + b, 0); r.c = cum; } r.k = th[i] === 10 ? 'X' : r.t.length > 1 && th[i] + th[i + 1] === 10 ? '/' : ''; i += r.t.length; } else if (th[i] === 10) { r.k = 'X'; r.d = true; if (ok && i + 2 < th.length) { cum += 10 + th[i + 1] + th[i + 2]; r.c = cum; } else ok = false; i++; } else { if (i + 1 < th.length) { r.t.push(th[i + 1]); r.d = true; if (th[i] + th[i + 1] === 10) { r.k = '/'; if (ok && i + 2 < th.length) { cum += 10 + th[i + 2]; r.c = cum; } else ok = false; } else if (ok) { cum += th[i] + th[i + 1]; r.c = cum; } } i += r.t.length; } } F.push(r); }
  let f = F.findIndex(r => !r.d); if (f < 0) f = N; const c = F[Math.min(f, N - 1)]; /* つぎに 立っている本数 */ let left = 10; if (f < N && c.t.length) { if (f < N - 1) left = 10 - c.t[0]; else { const a = c.t; left = a.length === 1 ? (a[0] === 10 ? 10 : 10 - a[0]) : a[0] === 10 && a[1] < 10 ? 10 - a[1] : 10; } }
  const tot = th.reduce((a, b) => a + b, 0); let shown = 0; for (const r of F) if (r.c !== null) shown = r.c; return { F, f, done: f >= N, left, shown, tot: shown, raw: tot, n: f < N ? c.t.length : 0 };
};
/* 途中の点(まだ決まらない分は たおした本数で数える) */
B.now = (th, N) => { let s = 0, i = 0; for (let f = 0; f < N && i < th.length; f++) { if (f === N - 1) { while (i < th.length) s += th[i++]; break; } if (th[i] === 10) { s += 10 + (th[i + 1] || 0) + (th[i + 2] || 0); i++; } else { const a = th[i] + (th[i + 1] || 0); s += a + (a === 10 && i + 1 < th.length ? th[i + 2] || 0 : 0); i += 2; } } return s; };
})();
