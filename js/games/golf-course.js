/* golf-course.js — ゴルフのコース(マス目データ・玉の物理・道のり計算)
 *
 * 1マス = 2m四方。書き方: 床[高さ][向き]+しかけ[向き]   例) f  f2  r0n  f1+H  f+Be
 *  床  f芝 s砂 i氷 b橋(手すりなし) y こぶ  r坂(1段) R急坂(2段)   向き n奥 e右 s手前 w左
 *  しかけ S スタート H ホール p たいこ B ブースト m 風車 g 動くかべ o 回る棒 k つりがね
 *         j ジャンプ台 T 土管(入口。向き=何番目の出口へ出るか) t 土管(出口) n 大砲(5マス先へ) v 流し台 a 送風機 W かべ */
(function () {
'use strict';
const TW = window.TW, { U } = TW; const GO = TW.Golf = {};
const C = GO.C = 2, LV = GO.LV = .5, RAD = GO.RAD = .2, CUP = GO.CUP = .37, CURB = GO.CURB = .34, G = 14;
const DIR = GO.DIR = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }, DK = ['n', 'e', 's', 'w'];
const MU = { f: 2.5, s: 9, i: .45, b: 2.2, y: 2.5, r: 2.2, R: 2.2 }, DG = { i: .04 }; GO.mu = c => MU[c.t]; GO.dg = c => DG[c.t] === undefined ? .24 : DG[c.t]; GO.G = G;
GO.parse = t => { const m = /^([fsibyrR])(\d)?([nesw])?(?:\+([SHpBmgokjTtnvaW])([nesw])?)?$/.exec(t); return m ? { t: m[1], h: +(m[2] || 0), d: m[3] || 'n', o: m[4] || '', od: m[5] || 'n' } : null; };
GO.token = c => c.t + (c.h || '') + ('rRy'.includes(c.t) ? c.d : '') + (c.o ? '+' + c.o + ('BmgkjtnvaoT'.includes(c.o) ? c.od : '') : '');
GO.fromRows = rows => { const m = {}; rows.forEach((r, z) => r.trim().split(/\s+/).forEach((t, x) => { if (t !== '.') m[x + '_' + z] = t; })); return m; };

class Course {
  constructor(map, theme, fix) {
    this.theme = theme || 'a'; this.cs = {}; this.list = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const k in map) { const c = GO.parse(map[k]); if (!c) continue; const [x, z] = k.split('_').map(Number); c.x = x; c.z = z; this.cs[k] = c; this.list.push(c); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    this.list.sort((a, b) => a.z - b.z || a.x - b.x); if (!this.list.length) { x0 = x1 = z0 = z1 = 0; } this.ox = fix ? fix[0] : (x0 + x1) / 2; this.oz = fix ? fix[1] : (z0 + z1) / 2; this.bx = (x1 - x0 + 1) * C / 2; this.bz = (z1 - z0 + 1) * C / 2;
    for (const c of this.list) { c.X = (c.x - this.ox) * C; c.Z = (c.z - this.oz) * C; } this.start = this.list.find(c => c.o === 'S'); this.hole = this.list.find(c => c.o === 'H'); this.walls = []; this.posts = []; this.dyn = []; this.tin = this.list.filter(c => c.o === 'T'); this.tout = this.list.filter(c => c.o === 't');
    this.build(); this.route();
  }
  at(x, z) { return this.cs[x + '_' + z]; }
  /* 土管の行き先。入口の向き n/e/s/w = 1〜4番目の出口 */
  exit(c) { return this.tout[Math.min(DK.indexOf(c.od), this.tout.length - 1)]; }
  cellAt(X, Z) { return this.cs[Math.floor(X / C + this.ox + .5) + '_' + Math.floor(Z / C + this.oz + .5)]; }
  hy(c, u, v) { if (c.t === 'r' || c.t === 'R') { const d = DIR[c.d]; return (c.h + (c.t === 'R' ? 2 : 1) * U.clamp((u * d[0] + v * d[1] + 1) / 2, 0, 1)) * LV; } if (c.t === 'y') { const d = DIR[c.d], q = u * d[0] + v * d[1], k = Math.cos(U.clamp(q, -1, 1) * Math.PI / 2); return c.h * LV + .42 * k * k; } return c.h * LV; }
  nr(c, u, v) { let gx = 0, gz = 0; if (c.t === 'r' || c.t === 'R') { const d = DIR[c.d], s = (c.t === 'R' ? 2 : 1) * LV / 2; gx = d[0] * s; gz = d[1] * s; } else if (c.t === 'y') { const d = DIR[c.d], q = U.clamp(u * d[0] + v * d[1], -1, 1), s = -.42 * Math.PI / 2 * Math.sin(q * Math.PI); gx = d[0] * s; gz = d[1] * s; } else return null; const l = Math.hypot(gx, 1, gz); return [-gx / l, 1 / l, -gz / l]; }
  build() {
    const side = (c, k) => { const [dx, dz] = DIR[k]; const a = dx ? [dx, -1] : [-1, dz], b = dx ? [dx, 1] : [1, dz]; return [a, b]; };
    for (const c of this.list) {
      const open = {}; for (const k of DK) {
        const [dx, dz] = DIR[k], n = this.at(c.x + dx, c.z + dz), [a, b] = side(c, k), ya = this.hy(c, a[0], a[1]), yb = this.hy(c, b[0], b[1]), s = { x0: c.X + a[0], z0: c.Z + a[1], x1: c.X + b[0], z1: c.Z + b[1] };
        if (!n) { if (c.t !== 'b' && !('rR'.includes(c.t) && c.d === k)) { open[k] = 1; this.walls.push(Object.assign(s, { b0: ya - .4, b1: yb - .4, t0: ya + CURB, t1: yb + CURB, w: .08, cu: 1 })); } continue; }
        const na = this.hy(n, a[0] - 2 * dx, a[1] - 2 * dz), nb = this.hy(n, b[0] - 2 * dx, b[1] - 2 * dz); if (ya > na + .06 || yb > nb + .06) this.walls.push(Object.assign(s, { b0: Math.min(ya, na), b1: Math.min(yb, nb), t0: Math.max(ya, na), t1: Math.max(yb, nb), w: 0, fc: 1 }));
      }
      if ('fsi'.includes(c.t) && c.o !== 'W') for (let i = 0; i < 4; i++) { const p = DK[i], q = DK[(i + 1) % 4]; if (open[p] && open[q]) { const dp = DIR[p], dq = DIR[q], cx = dp[0] + dq[0], cz = dp[1] + dq[1], Q = .86, y = c.h * LV; this.walls.push({ x0: c.X + cx - dq[0] * Q, z0: c.Z + cz - dq[1] * Q, x1: c.X + cx - dp[0] * Q, z1: c.Z + cz - dp[1] * Q, b0: y - .4, b1: y - .4, t0: y + CURB, t1: y + CURB, w: .08, cu: 1, ch: 1 }); } }
      const y = this.hy(c, 0, 0), od = DIR[c.od], ax = [-od[1], od[0]]; c.y = y;
      if (c.o === 'W') for (const k of DK) { const [a, b] = side(c, k), m = .96; this.walls.push({ x0: c.X + a[0] * m, z0: c.Z + a[1] * m, x1: c.X + b[0] * m, z1: c.Z + b[1] * m, b0: y - .2, b1: y - .2, t0: y + .8, t1: y + .8, w: .02 }); }
      if (c.o === 'p') this.posts.push({ x: c.X, z: c.Z, r: .44, y, h: .75, bump: 1, c, hit: 0 });
      if (c.o === 'a') this.posts.push({ x: c.X, z: c.Z, r: .5, y, h: 1, c });
      if (c.o === 'm') { for (const s of [-1, 1]) this.posts.push({ x: c.X + ax[0] * .82 * s, z: c.Z + ax[1] * .82 * s, r: .24, y, h: 2, c }); const ph = U.hash(c.x, c.z) * 6; this.dyn.push({ k: 'c', c, r: .17, y, h: 1.2, f: T => { const a = (T * 1.25 + ph) % (Math.PI / 2) - Math.PI / 4, o = 1.45 * Math.tan(a); if (Math.abs(o) > .95) return null; const v = 1.45 * 1.25 / Math.pow(Math.cos(a), 2); return [c.X + ax[0] * o, c.Z + ax[1] * o, ax[0] * v, ax[1] * v]; }, ang: T => T * 1.25 + ph }); }
      if (c.o === 'k') { const ph = U.hash(c.x, c.z + 9) * 6; this.dyn.push({ k: 'c', c, r: .4, y, h: 1.2, f: T => { const w = 2.35, s = Math.sin(T * w + ph); return [c.X + ax[0] * s * .85, c.Z + ax[1] * s * .85, ax[0] * Math.cos(T * w + ph) * w * .85, ax[1] * Math.cos(T * w + ph) * w * .85]; }, ang: T => Math.sin(T * 2.35 + ph) }); }
      if (c.o === 'g') { const ph = U.hash(c.x, c.z + 5) * 6; this.dyn.push({ k: 'b', c, hw: .5, hd: .16, y, h: .55, ax, od, f: T => { const w = 1.5, s = Math.sin(T * w + ph); return [c.X + ax[0] * s * .5, c.Z + ax[1] * s * .5, ax[0] * Math.cos(T * w + ph) * w * .5, ax[1] * Math.cos(T * w + ph) * w * .5]; } }); }
      if (c.o === 'o') { const ph = U.hash(c.x, c.z + 3) * 6; this.dyn.push({ k: 's', c, L: .86, r: .11, y, h: .5, w: 1.7, ang: T => T * 1.7 + ph }); }
    }
    this.fans = this.list.filter(c => c.o === 'a').map(c => ({ c, d: DIR[c.od] }));
    /* 近くの壁だけ調べるための表 */
    this.bk = {}; for (const w of this.walls) { const a = Math.floor((Math.min(w.x0, w.x1) - .45) / C + this.ox + .5), b = Math.floor((Math.max(w.x0, w.x1) + .45) / C + this.ox + .5), p = Math.floor((Math.min(w.z0, w.z1) - .45) / C + this.oz + .5), q = Math.floor((Math.max(w.z0, w.z1) + .45) / C + this.oz + .5); for (let x = a; x <= b; x++) for (let z = p; z <= q; z++) (this.bk[x + '_' + z] = this.bk[x + '_' + z] || []).push(w); }
    this.low = Math.min(0, ...this.list.map(c => c.h * LV));
  }
  /* 玉を h 秒進める。b.e に起きたことを入れる */
  step(b, h, T) {
    if (b.wait > 0) { b.wait -= h; if (b.wait <= 0) { if (b.wk === 'T') { const o = b.wo, d = DIR[o.od], s = U.clamp(b.ws, 3.4, 9); b.x = o.X + d[0] * .55; b.z = o.Z + d[1] * .55; b.y = o.y + RAD + .05; b.vx = d[0] * s; b.vz = d[1] * s; b.vy = 0; b.e = 'pipe'; b.cd = .5; } else { const o = b.wo, d = DIR[o.od]; b.x = o.X; b.z = o.Z; b.y = o.y + .75; b.vx = d[0] * 8.05; b.vz = d[1] * 8.05; b.vy = 8.3; b.e = 'cannon'; b.cd = .6; b.fl = 1; } } return; }
    if (b.cd > 0) b.cd -= h; b.vy -= G * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.gr = 0; const c = this.cellAt(b.x, b.z);
    if (c) {
      const u = b.x - c.X, v = b.z - c.Z; let fy = this.hy(c, u, v), n = this.nr(c, u, v), nx = 0, ny = 1, nz = 0, mu = MU[c.t], dg = DG[c.t] === undefined ? .24 : DG[c.t]; if (n) { nx = n[0]; ny = n[1]; nz = n[2]; }
      if (c.o === 'H') { const d = Math.hypot(u, v) || 1e-4, f0 = fy; if (d < CUP) { fy -= .6; if (b.y < f0 + RAD * .5) { const m = CUP - RAD; if (d > m) { const p = d - m; b.x -= u / d * p; b.z -= v / d * p; const q = (b.vx * u + b.vz * v) / d; if (q > 0) { b.vx -= 1.45 * q * u / d; b.vz -= 1.45 * q * v / d; } } if (b.y < f0 - .1) { b.sunk = 1; return; } } else { b.vy -= G * .9 * h; } } else if (d < CUP + .28 && b.y < f0 + RAD + .1) { const s = Math.hypot(b.vx, b.vz); if (s < 3) { const a = 7 * h; b.vx -= u / d * a; b.vz -= v / d * a; } } }
      if (c.o === 'j' && !(b.cd > 0) && Math.hypot(u, v) < .74 && b.y - fy < RAD + .3 && b.y > fy) { const d = DIR[c.od], a = U.clamp(b.vx * d[0] + b.vz * d[1], 6, 8.6), sx = -d[1], sd = (b.vx * sx + b.vz * d[0]) * .3; b.y = fy + RAD; b.vx = d[0] * a + sx * sd; b.vz = d[1] * a + d[0] * sd; b.vy = 6.4; b.cd = .5; b.fl = 2; b.e = 'jump'; b.gr = 0; return; }
      const ds = (b.y - fy) * ny;
      if (ds < RAD && b.y > fy - .5) {
        const p = RAD - ds; b.x += nx * p; b.y += ny * p; b.z += nz * p; const vn = b.vx * nx + b.vy * ny + b.vz * nz; if (vn < 0) { let e = vn < -1.6 ? .42 : 0; if (b.fl && vn < -1.5) { const k = b.fl === 1 ? .34 : .7; b.vx *= k; b.vz *= k; b.fl = 0; e = .12; } if (vn < -2.4) b.e = 'land'; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; b.vz -= (1 + e) * vn * nz; } b.gr = 1; const flat = Math.abs(u) < .98 && Math.abs(v) < .98; let bx = 0, bz = 0;
        if (c.o === 'B' && flat) { const d = DIR[c.od], a = b.vx * d[0] + b.vz * d[1]; if (a < 13) { b.vx += d[0] * 30 * h; b.vz += d[1] * 30 * h; } b.vx -= (b.vx - (b.vx * d[0] + b.vz * d[1]) * d[0]) * 3 * h; b.vz -= (b.vz - (b.vx * d[0] + b.vz * d[1]) * d[1]) * 3 * h; if (!(b.cd > 0)) { b.e = 'boost'; b.cd = .5; } mu = 0; }
        if (c.o === 'v' && flat) { const d = DIR[c.od]; bx = d[0] * 2.7; bz = d[1] * 2.7; mu = 5; b.belt = 1; } else b.belt = 0;
        if (c.o === 'T' && !(b.cd > 0) && Math.hypot(u, v) < .48 && this.tout.length) { b.wo = this.exit(c); b.wk = 'T'; b.ws = Math.hypot(b.vx, b.vz); b.wait = .55; b.vx = b.vy = b.vz = 0; b.x = c.X; b.z = c.Z; b.e = 'in'; return; }
        if (c.o === 'n' && !(b.cd > 0) && Math.hypot(u, v) < .55) { b.wo = c; b.wk = 'n'; b.wait = .85; b.vx = b.vy = b.vz = 0; b.x = c.X; b.z = c.Z; b.y = c.y + .6; b.e = 'in'; return; }
        const rx = b.vx - bx, rz = b.vz - bz, sp = Math.hypot(rx, b.vy, rz), dc = (mu + dg * sp) * h; if (sp <= dc) { b.vx = bx; b.vz = bz; b.vy = 0; } else { const k = 1 - dc / sp; b.vx = bx + rx * k; b.vy *= k; b.vz = bz + rz * k; }
      }
    }
    for (const f of this.fans) { const dx = b.x - f.c.X, dz = b.z - f.c.Z, al = dx * f.d[0] + dz * f.d[1], la = Math.abs(dx * f.d[1] - dz * f.d[0]); if (al > .3 && al < 8.4 && la < 1 && Math.abs(b.y - f.c.y) < 1.4) { const a = 6.2 * (1 - al / 10) * h; b.vx += f.d[0] * a; b.vz += f.d[1] * a; } }
    const L = this.bk[Math.floor(b.x / C + this.ox + .5) + '_' + Math.floor(b.z / C + this.oz + .5)]; if (L) for (const w of L) { const dx = w.x1 - w.x0, dz = w.z1 - w.z0, t = U.clamp(((b.x - w.x0) * dx + (b.z - w.z0) * dz) / (dx * dx + dz * dz), 0, 1), px = b.x - w.x0 - dx * t, pz = b.z - w.z0 - dz * t, m = RAD + w.w; const d2 = px * px + pz * pz; if (d2 >= m * m) continue; if (b.y - RAD * .5 > w.t0 + (w.t1 - w.t0) * t || b.y + RAD * .5 < w.b0 + (w.b1 - w.b0) * t) continue; this.bounce(b, px, pz, Math.sqrt(d2), m, .7, 0, 0, 'wall'); }
    for (const p of this.posts) { const dx = b.x - p.x, dz = b.z - p.z, d2 = dx * dx + dz * dz, m = RAD + p.r; if (d2 >= m * m || b.y - RAD > p.y + p.h || b.y + RAD < p.y) continue; this.bounce(b, dx, dz, Math.sqrt(d2), m, p.bump ? .9 : .65, 0, 0, p.bump ? 'bump' : 'wall'); if (p.bump) { p.hit = 1; const s = Math.hypot(b.vx, b.vz) || 1; if (s < 6.2) { b.vx *= 6.2 / s; b.vz *= 6.2 / s; } } }
    for (const q of this.dyn) { if (Math.abs(b.x - q.c.X) > 1.9 || Math.abs(b.z - q.c.Z) > 1.9 || b.y - RAD > q.y + q.h || b.y + RAD < q.y) continue; if (q.k === 'c') { const f = q.f(T); if (!f) continue; const dx = b.x - f[0], dz = b.z - f[1], d = Math.hypot(dx, dz); if (d < RAD + q.r) this.bounce(b, dx, dz, d, RAD + q.r, .8, f[2], f[3], 'bonk'); } else if (q.k === 's') { const a = q.ang(T), ux = Math.cos(a), uz = Math.sin(a), dx = b.x - q.c.X, dz = b.z - q.c.Z, t = U.clamp(dx * ux + dz * uz, -q.L, q.L), px = dx - ux * t, pz = dz - uz * t, d = Math.hypot(px, pz); if (d < RAD + q.r) this.bounce(b, px, pz, d, RAD + q.r, .7, -uz * t * q.w, ux * t * q.w, 'bonk'); } else { const f = q.f(T), dx = b.x - f[0], dz = b.z - f[1], lu = dx * q.ax[0] + dz * q.ax[1], lv = dx * q.od[0] + dz * q.od[1], cu = U.clamp(lu, -q.hw, q.hw), cv = U.clamp(lv, -q.hd, q.hd); let pu = lu - cu, pv = lv - cv, d = Math.hypot(pu, pv); if (d < RAD) { if (d < 1e-4) { pv = lv >= 0 ? 1 : -1; pu = 0; d = 1e-4; } const px = pu * q.ax[0] + pv * q.od[0], pz = pu * q.ax[1] + pv * q.od[1]; this.bounce(b, px, pz, d, RAD, .7, f[2], f[3], 'bonk'); } } }
    if (b.y < this.low - 1.5) b.out = 1;
  }
  bounce(b, px, pz, d, m, e, wx, wz, ev) { if (d < 1e-5) { px = -b.vx; pz = -b.vz; d = Math.hypot(px, pz) || 1; } const nx = px / d, nz = pz / d; b.x += nx * (m - Math.min(d, m)); b.z += nz * (m - Math.min(d, m)); const v = (b.vx - wx) * nx + (b.vz - wz) * nz; if (v < 0) { b.vx -= (1 + e) * v * nx; b.vz -= (1 + e) * v * nz; if (v < -.8) { b.e = ev; b.ei = -v; } } }
  /* ホールまでの道のり(CPUとコース確認用) */
  route() {
    this.dist = {}; this.nxt = {}; if (!this.hole) return; const adj = {}, add = (a, b, w) => { (adj[b.x + '_' + b.z] = adj[b.x + '_' + b.z] || []).push([a.x + '_' + a.z, w]); };
    for (const c of this.list) { if (c.o === 'W') continue; if (c.o === 'T') { const o = this.exit(c); if (o) add(c, o, .6); continue; } if (c.o === 'n') { const d = DIR[c.od]; for (const k of [5, 4, 6]) { const q = this.at(c.x + d[0] * k, c.z + d[1] * k); if (q && q.o !== 'W') { add(c, q, 1.2); break; } } continue; } for (const k of DK) { const [dx, dz] = DIR[k], n = this.at(c.x + dx, c.z + dz); if (n) { if (n.o === 'W') continue; const a = this.hy(c, dx, dz), b = this.hy(n, -dx, -dz); if (a >= b - .08) add(c, n, 1); } else if (c.o === 'j' && c.od === k || (c.t === 'r' || c.t === 'R') && c.d === k) { for (let j = 2; j < 5; j++) { const q = this.at(c.x + dx * j, c.z + dz * j); if (q && q.o !== 'W') { add(c, q, j); break; } } } } if (c.o === 'j') { const [dx, dz] = DIR[c.od]; for (let j = 2; j < 4; j++) { const q = this.at(c.x + dx * j, c.z + dz * j); if (q && q.o !== 'W') { add(c, q, j); break; } } } }
    const H = this.hole.x + '_' + this.hole.z, Q = [[0, H]]; this.dist[H] = 0; while (Q.length) { Q.sort((a, b) => a[0] - b[0]); const [d, k] = Q.shift(); if (d > this.dist[k]) continue; for (const [n, w] of adj[k] || []) if (this.dist[n] === undefined || d + w < this.dist[n]) { this.dist[n] = d + w; this.nxt[n] = k; Q.push([d + w, n]); } }
  }
  /* その場所からホールまでの道すじ [x,y,z] の列 */
  trail(c) { const o = []; for (let i = 0; c && i < 200; i++) { o.push([c.X, c.y, c.Z]); c = this.cs[this.nxt[c.x + '_' + c.z]]; } return o; }
  ok() { return !!(this.start && this.hole && this.dist[this.start.x + '_' + this.start.z] !== undefined); }
  /* その場所がホールからどれだけ遠いか */
  far(b) { const c = this.cellAt(b.x, b.z); if (!c) return 99; const d = this.dist[c.x + '_' + c.z]; if (d === undefined) return 60; if (d < 1.5) return Math.hypot(b.x - this.hole.X, b.z - this.hole.Z) / C; let best = d; for (const k of DK) { const [dx, dz] = DIR[k], n = this.at(c.x + dx, c.z + dz); if (!n) continue; const e = this.dist[n.x + '_' + n.z]; if (e !== undefined && e < d) best = Math.min(best, d - ((b.x - c.X) * dx + (b.z - c.Z) * dz) / C); } return best; }
  sim(b, T, max = 9) { const q = { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy || 0, vz: b.vz, gr: 0, wait: 0, cd: 0 }, h = 1 / 120; let st = 0; for (let t = 0; t < max; t += h) { this.step(q, h, T + t); if (q.sunk) { q.t = t; return q; } if (q.out) return q; const s = Math.hypot(q.vx, q.vy, q.vz); if (s < .14 && q.gr && !(q.wait > 0)) { st += h; if (st > .12) break; } else st = 0; } return q; }
}
GO.Course = Course;

/* ---------- 用意したコース(7テーマ × 6ホール) ---------- */
GO.THEME = { a: 'はらっぱ縁日', b: 'ゆきまつり', c: 'よいのもり', d: 'さばくの遺跡', e: 'なつの海', f: 'おかしの国', g: '宇宙ステーション' };
GO.HOLES = [
  { th: 'a', n: 'はじめの一打', par: 3, r: [
    'f    f+H  f    .    .    .    .    .    .    .',
    'f    f    f    .    .    .    .    .    .    .',
    'f    f    f    .    .    .    .    .    .    .',
    'f    f    f    .    .    .    .    .    .    .',
    'f    f    f    .    .    .    .    .    .    .',
    'f+p  f    f+p  .    .    .    .    .    .    .',
    'f    f    f    .    .    .    .    .    .    .',
    'f    f    f    .    f    f    f    f    .    .',
    'f    f    f    f    f    f+p  f    f    f    f',
    'f    f    f    f    f    f    f+p  f    f    f+S',
    '.    .    .    f    f    f+p  f    f    f    f',
    '.    .    .    .    f    f    f    f    .    .'] },
  { th: 'a', n: '風車のかどっこ', par: 7, r: [
    '.    .    .    .    .    .    .    f    f    f+W  f    f    f    f',
    '.    .    .    .    .    .    .    f    f    f+W  f    f    f    f',
    '.    .    .    .    .    .    .    f    f    f+me f    f    f    f+H',
    '.    .    .    .    .    .    .    f    f    f+W  f    f    f    f',
    '.    .    .    .    .    .    .    f    f    f+W  f    f    f    f',
    '.    .    .    .    .    .    .    f    f+p  .    .    .    .    .',
    '.    .    .    .    .    .    .    f    f    .    .    .    .    .',
    '.    .    .    .    .    .    .    f    f    .    .    .    .    .',
    '.    .    .    f    f    f    .    yn   yn   .    .    .    .    .',
    '.    .    .    f    f    f    f    f    f    .    .    .    .    .',
    'f    f    .    f    f+W  f    f    f    f    .    .    .    .    .',
    'f+S  f    f+W  f    .    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    .    .    .    .    .    .    .    .    .    .',
    '.    f    f    f    .    .    .    .    .    .    .    .    .    .'] },
  { th: 'a', n: '坂の上の社', par: 3, r: [
    '.    .    f1   f1   f1   .    .    .    .    .    .    .',
    '.    .    f1   f1+H f1   .    .    .    .    .    .    .',
    '.    .    f1   f1   f1   .    .    .    .    .    .    .',
    '.    .    f1   f1   f1   .    .    .    .    .    .    .',
    '.    .    r0n  r0n  r0n  .    .    .    .    .    .    .',
    'f    f    f    f    f    f    .    .    .    .    .    .',
    'f    f    f+on f    f+on f    .    .    .    .    .    .',
    's    s    f    f    f    s    .    .    .    .    .    .',
    '.    .    f    f    f    f    yw   f    f+p  yw   f    .',
    '.    .    f    f    f    f    yw   f    f    yw   f    f+S',
    '.    .    .    .    .    f    yw   f    f    yw   f    f',
    '.    .    .    .    .    f    yw   f    f+p  yw   f    .'] },
  { th: 'a', n: 'たいこの小道', par: 3, r: [
    '.    .    .    .    .    .    .    f    f+H  f    .    .',
    '.    .    .    .    .    .    .    f    f    f    .    .',
    '.    .    .    .    .    .    .    f    f    f    .    .',
    '.    .    .    .    .    .    .    f    f    f    .    .',
    '.    .    .    .    .    .    f    f+p  f    f+p  f    f',
    '.    .    .    .    .    .    f    f    f+p  f    f    f',
    '.    .    .    .    .    .    f    f+p  f    f+p  f    f',
    '.    .    .    .    .    .    .    f    f    f    .    .',
    '.    f    f+ge f    f    f    .    f    f    f    .    .',
    'f    f    f    f    f+W  f    f    yn   yn   yn   .    .',
    'f+S  f    f    f    f+me f    f    f    f    f    .    .',
    'f    f    f    f    f+W  f    f    .    .    .    .    .',
    '.    f    f+ge f    f    f    .    .    .    .    .    .'] },
  { th: 'a', n: 'ふたご風車', par: 7, r: [
    'f    f+H  f    .    .    .    .    .    .    .    .    .    .',
    'f    f    f    .    .    .    .    .    .    .    .    .    .',
    'f    f    f    .    .    .    .    .    .    .    .    .    .',
    'f    f    f    .    .    .    .    .    .    .    .    .    .',
    'f+W  f+mn f+W  .    .    .    .    .    .    .    .    .    .',
    'f    f    f    f+W  f    f    f    .    .    .    .    .    .',
    'f    f    f    f+me f    f    f    .    .    .    .    .    .',
    'f    f    f    f+W  f    f    f    .    .    .    .    .    .',
    'f    f    f    f+W  f    f    f    .    .    .    .    .    .',
    '.    .    .    .    f    f    f    f    f+gw f    f    f    .',
    '.    .    .    .    f    f    f    f    f    f    f+gw f    f+S',
    '.    .    .    .    .    .    .    f    f+gw f    f    f    f',
    '.    .    .    .    .    .    .    f    f    f    f+gw f    .'] },
  { th: 'a', n: '丘のてっぺんへ', par: 5, r: [
    '.    .    .    .    .    .    .    .    .    .    f2   f2   f2',
    '.    .    .    .    .    .    .    .    .    .    f2   f2+H f2',
    '.    .    .    .    .    .    .    .    .    .    f2   f2   f2',
    '.    .    .    .    .    .    .    .    .    .    f2   f2   f2',
    '.    .    .    .    .    .    .    .    .    .    r1n  r1n  r1n',
    '.    .    .    .    .    .    .    f1   f1   f1   f1   f1   f1',
    '.    .    .    .    .    .    .    f1   f1   f1   f1+p f1   f1',
    '.    .    .    .    .    .    .    r0n  r0n  r0n  .    .    .',
    '.    .    .    .    .    .    .    f    f    f    .    .    .',
    '.    .    .    .    .    .    .    f    f    f+gn f    .    .',
    'f    f    re   f1   f1   rw   f    f    f    f    f    .    .',
    'f+S  f    re   f1   f1+p rw   f    f    f    f    f    .    .',
    'f    f    re   f1   f1   rw   f    .    .    .    .    .    .',
    '.    f    re   f1+p f1   rw   f    .    .    .    .    .    .'] },
  { th: 'b', n: 'つるつる池', par: 3, r: [
    'f+H  f    .    .    .    .    .    .    .    .    .    .    .    .',
    'f    f    i    i    i    i    i    .    .    .    .    .    .    .',
    'f    f    i    i    i    i    i    .    .    .    .    .    .    .',
    'f+W  i    i    i+p  i    i    i    .    .    .    .    .    .    .',
    '.    i    i+p  i    i    i    i    .    .    .    .    .    .    .',
    '.    i    i    i    i+p  i    i    .    .    .    .    .    .    .',
    '.    i    i    i    i    i    i    .    .    .    .    .    .    .',
    '.    i    i    i    i    i    i    .    .    .    .    .    .    .',
    '.    .    .    .    f    f    f    .    .    .    .    .    .    .',
    '.    .    .    .    f    f    f    f    i    i    i+p  i    f    f',
    '.    .    .    .    f    f    f    f    i    i    i    i    f    f+S',
    '.    .    .    .    .    .    .    f    i    i+p  i    i    f    f',
    '.    .    .    .    .    .    .    f    i    i    i    i    f    .'] },
  { th: 'b', n: '大ジャンプか遠回りか', par: 4, r: [
    'f    f    f+H  f    f    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    f    f    f    .    .    .    .    .    .    .',
    '.    .    f    .    .    .    f    .    .    .    .    .    .    .',
    '.    .    f    .    .    .    f    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    f+gn .    .    .    .    .    .    .',
    '.    .    r0n  .    .    .    f    .    .    .    .    .    .    .',
    '.    .    f    .    .    .    f+gn .    .    .    .    .    .    .',
    '.    .    f    .    .    .    f+Bn .    .    .    .    .    .    .',
    '.    .    f    f    f    f    f    .    .    .    .    .    .    .',
    '.    .    f    f    f    f    f    f    f    .    .    .    .    .',
    '.    .    f    f    f    f    f    f    f    i    i    .    .    .',
    '.    .    .    .    .    .    .    f    i    i    i    i    f    f',
    '.    .    .    .    .    .    .    .    i    i    i+p  i    f    f+S',
    '.    .    .    .    .    .    .    .    i    i    i    i    f    f'] },
  { th: 'b', n: 'すべり道ジグザグ', par: 6, r: [
    '.    .    .    .    .    f    f    .    .    .    .    .    .    .',
    '.    .    .    .    .    f    f+H  .    .    .    .    .    .    .',
    'f    f    f+ge f    s    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    s    f    f    .    .    .    .    .    .    .',
    'i    i    i    .    .    .    .    .    .    .    .    .    .    .',
    'i    i    i    .    .    .    .    .    .    .    .    .    .    .',
    'i    i    i    .    .    .    .    .    .    .    .    .    .    .',
    'i    i    i    i    f+ge f    f    .    .    .    .    .    .    .',
    'i    i    i    i    f    f    f    .    .    .    .    .    .    .',
    'i    i    i    i    f    f    f    .    .    .    .    .    .    .',
    '.    .    .    .    .    f    f    f    f    .    .    f    f    f',
    '.    .    .    .    .    f    f    f    f    .    .    f+jw f    f+S',
    '.    .    .    .    .    .    .    f    f    .    .    f    f    f',
    '.    .    .    .    .    .    .    f    f    f    f+gw f    f    .'] },
  { th: 'b', n: '雪だるまの谷', par: 4, r: [
    'f    f    f+H  f    .    .    .    .    .    .    .',
    'f    f    f    f+W  f    f    .    .    .    .    .',
    'f+W  f+W  f    f    f    f    .    .    .    .    .',
    'f    f    f    f+W  i    i    .    .    .    .    .',
    'f    f    f    f+W  i    i    .    .    .    .    .',
    'f    f    f+W  i    i    i    .    .    .    .    .',
    'i    i    i    i    i+p  i    .    .    .    .    .',
    'i    i    i+p  i    i    i    .    .    .    .    .',
    '.    .    .    f    f    f    re   f1   r1e  f2   f2',
    '.    .    .    f    f    f    re   f1   r1e  f2   f2+S',
    '.    .    .    .    .    f    re   f1   r1e  f2   f2',
    '.    .    .    .    .    f    re   f1   r1e  f2   .'] },
  { th: 'b', n: '流し台サーカス', par: 3, r: [
    'f    f    f    f    f    f+H  .',
    'f    f    f    f    f    f    .',
    'f+vw f+vw f+vw f+vw f+vw f+vw .',
    'i    i    i    i    i    i    .',
    'i    i    i    i    i    i    .',
    'f+ve f+ve f+ve f+ve f+ve f+ve .',
    'i    i    i    i    i    i    .',
    'i    i    i    i    i    i    .',
    'f+vw f+vw f+vw f+vw f+vw f+vw .',
    'f    f    f    f    f    f    .',
    '.    .    f    f    f    .    .',
    '.    .    f    f    f    f    f',
    '.    .    f+ve f+ve f+ve f+ve f',
    '.    .    f    f    f    f    f',
    '.    .    f    f+vw f+vw f+vw f+vw',
    '.    .    f    f    f    f    f',
    '.    .    .    f    f+S  f    .'] },
  { th: 'b', n: '氷のうずまき', par: 7, r: [
    'f    f    i    i    i    f    f    .    .    .    .    .    .    .',
    'f    f    i    i    i    f    f    .    .    .    .    .    .    .',
    'f    f    i    i    i    f    f    .    .    .    .    .    .    .',
    'i    i    .    .    .    i    i    .    .    .    .    .    .    .',
    'i    i    .    f+H  .    i    i    .    .    .    .    .    .    .',
    'i    i    .    f    .    i    i    .    .    .    .    .    .    .',
    'i    i    .    f    .    i    i    .    .    .    .    .    .    .',
    'f    f    f+ge f    .    f    f    f    f+W  f    f    f+W  f    .',
    'f    f    f    f    .    f    f    f    f+on f    f    f    f    f+S',
    '.    .    .    .    .    .    .    f    f    f    f    f+on f    f',
    '.    .    .    .    .    .    .    f    f+W  f    f    f+W  f    .'] },
  { th: 'c', n: 'つりがね橋', par: 6, r: [
    '.    f    f+H  f    f    .    .    .    .    .    .',
    '.    f    f    f    f    .    .    .    .    .    .',
    '.    .    b    .    .    .    .    .    .    .    .',
    '.    .    b    .    .    .    .    .    .    .    .',
    '.    .    b+kn .    .    .    .    .    .    .    .',
    '.    .    b    .    .    .    .    .    .    .    .',
    'f    f    f    f    f    f    .    .    .    .    .',
    'f+p  f    f    f    f    f+p  .    .    .    .    .',
    '.    .    b    .    .    .    .    .    .    .    .',
    '.    .    b    .    .    .    .    .    .    .    .',
    '.    .    b    .    .    f    f    f    f+W  .    .',
    '.    f    f    f    f    f    f+W  f    f    f    f',
    '.    f    f    f    f    f    f+kw f    f    f    f+S',
    '.    .    .    .    .    f    f+W  f    f    f    f',
    '.    .    .    .    .    f    f    f    f+W  .    .'] },
  { th: 'c', n: 'どの土管？', par: 4, r: [
    'f    f+H  f    .    f+ts f    .    f+te f',
    'f    f    f    .    f    f+p  .    f    f',
    'f    f+ts f    .    f    f    .    s    s',
    '.    .    .    .    f    f+Ts .    f+Ts s',
    '.    .    .    .    .    .    .    .    .',
    '.    .    f+Te f    f    f+Tn f    f    f+Ts',
    '.    .    f    f    f    f    f    f    f',
    '.    .    f    f    f    f    f    f    f',
    '.    .    f    f    f    f    f    f    f',
    '.    .    f    f+on f    f    f    f+on f',
    '.    .    .    .    f    f    f    .    .',
    '.    .    .    .    f    f    f    .    .',
    '.    .    .    .    f    f    f    .    .',
    '.    .    .    .    .    b    .    .    .',
    '.    .    .    .    .    b    .    .    .',
    '.    .    .    .    .    b+kn .    .    .',
    '.    .    .    .    .    b    .    .    .',
    '.    .    .    f    f    f    f    f    .',
    '.    .    .    f    f    f+S  f    f    .'] },
  { th: 'c', n: '大砲島めぐり', par: 6, r: [
    '.    .    .    .    .    .    .    .    .    .    .    f    f    f',
    '.    .    .    .    .    .    .    .    .    .    .    f    f+H  f',
    '.    .    .    .    .    .    .    .    .    .    .    f    f+mn f+W',
    '.    .    .    .    .    .    f+ve f+ve f+ve f    f    f    f    .',
    '.    .    .    .    .    .    f    f    f+W  .    .    .    .    .',
    '.    .    .    .    .    .    f    f    f    .    .    .    .    .',
    '.    .    .    .    .    .    .    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    .    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    .    f    f+p  .    .    .    .    .',
    '.    .    f    f    f    f    .    f+nn f    .    .    .    .    .',
    'f    f    f    f    f+on f    f    f    f    .    .    .    .    .',
    'f+S  f    f+on f    f    f    f    f    f    .    .    .    .    .',
    'f    f    f    f    f+on f    f    .    .    .    .    .    .    .',
    '.    .    f    f    f    f    .    .    .    .    .    .    .    .'] },
  { th: 'c', n: 'ちょうちん回廊', par: 7, r: [
    'f    f    f    f    f    f    .    .    .    .    .    .    .    .',
    'f    f    f    f    f    f    .    .    .    .    .    .    .    .',
    'f    f+H  f+W  f+W  f    f    .    .    .    .    .    .    .    .',
    'f    f    f+W  f+W  f    f+on .    .    .    .    .    .    .    .',
    'f+W  f+W  f+W  f+W  f    f    .    .    .    .    .    .    .    .',
    'f+W  f+W  f+W  f+W  f    f    .    .    .    .    .    .    .    .',
    'f+W  f+W  f+W  f+W  f    f    .    .    .    .    .    .    .    .',
    'f    f    f    f    f    f    .    .    .    .    .    .    .    .',
    'f    f+on f+W  f+W  f+W  f+W  .    f    f    s    s    f    .    .',
    'f    f    f    f    f    f    f    f    .    .    .    f    f    f',
    'f    f    f    f    f    f    f    f+W  .    .    .    f+W  f    f+S',
    '.    .    .    .    .    .    f    f    .    .    .    f    f    f',
    '.    .    .    .    .    .    .    f    f    f+gw f    f    .    .'] },
  { th: 'c', n: 'つりがね三連', par: 7, r: [
    '.    .    .    .    .    .    .    .    .    .    f+H  f    .',
    '.    .    .    .    .    .    .    f    f    f    f    f    f',
    '.    .    .    .    .    .    .    f+W  f+W  f+W  f+kn f+W  .',
    '.    .    .    .    .    .    .    f    f    f    f    f    .',
    '.    .    .    .    .    .    .    f    f    f    f    f    .',
    '.    .    .    .    .    .    .    .    .    .    f+W  f+kn f+W',
    '.    .    .    .    .    .    .    .    .    .    f    f    f',
    '.    .    .    .    .    .    .    f+W  f+W  f+W  f+kn f+W  .',
    '.    .    .    .    .    .    .    f    f    f    f    f    .',
    '.    f2   f2   f1   f1   f    f    f    f    f    f    f    .',
    'f2+S f2   f2   f1+p f1   f    f    f    f    f    f    f    .',
    'f2   f2   f2   f1   f1   f    f    .    .    .    .    .    .',
    '.    f2   f2   f1   f1   f    f    .    .    .    .    .    .'] },
  { th: 'c', n: '大砲と土管', par: 5, r: [
    'f+ts f    f    .    .    .    .    .    .    .    .    .    .    .',
    'f    f    f    .    .    .    .    .    .    .    .    .    .    .',
    'f    f+p  f+H  .    .    .    .    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    .    .    .    .    .    .    .    .',
    '.    .    .    f    f+Tn f    f    .    .    .    .    .    .    .',
    '.    .    .    f    f    f    f    .    .    .    .    .    .    .',
    '.    .    .    f    f    f    f    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    .    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    .    .    .    .    .    .    .    .',
    '.    .    .    f    f    f    f    .    .    .    .    .    .    .',
    '.    .    .    f    f+nn f    f    .    .    .    .    .    .    .',
    '.    .    .    f    f    f    f    f    f    f+W  f    f    f    .',
    '.    .    .    f    f    f    f    f    f    f+W  f    f    f    .',
    '.    .    .    .    .    .    .    f    f    f+W  f    f    f    f',
    '.    .    .    .    .    .    .    .    f    f    f    f+W  f    f+S',
    '.    .    .    .    .    .    .    .    f    f    f    f+W  f    f'] },
  { th: 'd', n: '砂丘ごえ', par: 3, r: [
    'f    f+H  f    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    f    .    .    .    .    .    .    .',
    'yn   yn   yn   yn   yn   .    .    .    .    .    .    .',
    's    f    s    s    s    .    .    .    .    .    .    .',
    'yn   yn   yn   yn   yn   .    .    .    .    .    .    .',
    'f    f    f    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    f    f    f    s    s    f    f    .',
    'f    f    f    f    f    f    f    s    s    f    f    f+S',
    '.    .    .    .    .    f    f    f    f    f    f    f',
    '.    .    .    .    .    .    s    f    f    s    s    .',
    '.    .    .    .    .    .    s    s    f    s    s    .'] },
  { th: 'd', n: 'サボテン谷', par: 4, r: [
    'f+H  f    s    s    s    .',
    'f    f+W  s    s    s    f',
    'f    f+W  s    s    s    f',
    'f    f    f    f+W  f+W  f',
    'f    f    f    f+W  f+W  f',
    's    s    f    f    f    f',
    '.    f+W  f    s    s    s',
    '.    f    f    f+W  f+W  f',
    '.    f    f    f+W  f+W  f',
    '.    f    f    f    f    f',
    'f    f    f    f    f    .',
    'f    s    s    s    f    .',
    'f    s    f+W  s    f    .',
    'f    s    s    s    f    .',
    'f    f    f    f    f    .',
    '.    f    f+S  f    .    .'] },
  { th: 'd', n: 'ピラミッドのぼり', par: 3, r: [
    '.    .    .    .    .    .    .    f    f    f    .',
    '.    .    .    .    .    .    .    f    f    f    .',
    '.    .    .    .    .    f    f    f    r0s  f    f',
    '.    .    .    .    .    f    f    r0e  f1+H r0w  f',
    '.    .    .    .    .    f    f    f    r0n  f    f',
    '.    .    .    .    .    .    .    f    f    f    .',
    '.    .    .    .    .    .    .    f    f    f    .',
    '.    f    ye   f+p  f    ye   f    f    f    f    .',
    'f+S  f    ye   f    f    ye   f    f    f    f    .',
    'f    f    ye   f    f    ye   f    .    .    .    .',
    '.    f    ye   f+p  f    ye   f    .    .    .    .'] },
  { th: 'd', n: '流砂の三段', par: 4, r: [
    'f    f    f    f    f    f    .    .    .    .    .    .    .',
    'f    f+H  f    f    f    f    .    .    .    .    .    .    .',
    'f+ve f+ve f+ve f+ve f+ve f    .    .    .    .    .    .    .',
    's    s    s    s    s    f    .    .    .    .    .    .    .',
    'f    f+vw f+vw f+vw f+vw f+vw .    .    .    .    .    .    .',
    'f    f+vw f+vw f+vw f+vw f+vw .    .    .    .    .    .    .',
    'f    s    s    s    s    s    .    .    .    .    .    .    .',
    'f    f+ve f+ve f+ve f+ve f    .    .    .    .    .    .    .',
    'f    f+ve f+ve f+ve f+ve f    .    f    f    .    .    .    .',
    '.    .    f    f    f    f    f    f    f    f    f    f    f',
    '.    .    f    f    f    f    f    f    f    s    s    f    f',
    '.    .    .    .    .    .    f    f    f    .    .    f    f+S',
    '.    .    .    .    .    .    .    f+an f    .    .    f    f'] },
  { th: 'd', n: '遺跡の大ジャンプ', par: 5, r: [
    '.    f    f+H  f    .    .    .    .    .    .    .',
    '.    f    f    f    .    .    .    .    .    .    .',
    '.    f    f    f    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    .    .    .    .    .',
    '.    f    f+jn f    .    .    .    .    .    .    .',
    'f    f    f    f    f    .    .    .    .    .    .',
    'f    f    f    f    f    .    .    .    .    .    .',
    'f    f+on f    f+on f    .    .    .    .    .    .',
    '.    f    f    f    .    .    .    .    .    .    .',
    '.    f    f    f    f    re   f1   f1   rw   f    f',
    '.    f    f    f    f    re   f1+p f1   rw   f    f+S',
    '.    .    .    .    f    re   f1   f1   rw   f    f',
    '.    .    .    .    f    re   f1   f1+p rw   f    .'] },
  { th: 'd', n: '風のオアシス', par: 6, r: [
    'f+H  f    f    f    f    .    .    .    .    .    .    .    .    .',
    'f    f    f    f    f    .    .    .    .    .    .    .    .    .',
    'f    f    f    .    .    .    .    .    .    .    .    .    .    .',
    'f    f    f    .    .    .    .    .    .    .    .    .    .    .',
    'f    f    f    .    .    .    .    .    .    .    .    .    .    .',
    'f    f    f    f    f    f    f+aw .    .    .    .    .    .    .',
    'f    f    f    s    s    f    f    .    .    .    .    .    .    .',
    '.    .    .    .    .    f    f    .    .    .    .    .    .    .',
    '.    .    .    .    .    f    f    .    f    f    f    .    .    .',
    '.    .    .    .    .    f    f    f    f    f    f    .    .    .',
    '.    .    .    .    .    f    f    f    f    f+W  f    .    f    f',
    '.    .    .    .    .    .    .    f    f    .    f    f+W  f    f+S',
    '.    .    .    .    .    .    .    .    .    .    f    f    f    f',
    '.    .    .    .    .    .    .    .    .    .    f    f    f    .'] },
  { th: 'e', n: 'さんばし', par: 5, r: [
    'f    f+H  f    f    f    .    .    .    .    .    .    .    .',
    'f    f    f    f    f    .    .    .    .    .    .    .    .',
    '.    b    .    .    .    .    .    .    .    .    .    .    .',
    '.    b    .    .    .    .    .    .    .    .    .    .    .',
    '.    b    .    .    .    .    .    .    .    .    .    .    .',
    '.    b    .    .    .    .    .    .    .    .    .    .    .',
    'f    f    f    f    f    .    .    .    .    .    .    .    .',
    'f    f    f    f    f    .    .    .    .    .    .    f    f',
    'f    f    f    f    f    f    f    .    .    .    .    f    f',
    'f    f    f    f    f    f    f    b    b    b+kw b    f    f+S',
    '.    .    .    .    .    f    f    .    .    .    .    f    f',
    '.    .    .    .    .    .    .    .    .    .    .    f    f'] },
  { th: 'e', n: 'うきわジャンプ', par: 6, r: [
    'f    f    f+H  f    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    f    f    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    .    .    .    .    .    .    .',
    'f    f+jn f    f    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    f    f    .    .    .    .    .    .    .',
    '.    .    b    .    .    .    .    .    .    .    .    .    .',
    '.    .    b    .    .    .    .    .    .    .    .    .    .',
    '.    .    b    .    .    .    .    .    .    .    .    .    .',
    '.    f    f    f    f    f    f    f    .    .    .    .    .',
    '.    f    f    f    f    f    f    f    .    .    .    .    .',
    '.    .    .    .    .    .    f    f    f+Bw f+Bw f    f    .',
    '.    .    .    .    .    .    f    f    f    f    f    f    f',
    '.    .    .    .    .    .    .    .    .    .    f    f    f+S',
    '.    .    .    .    .    .    .    .    .    .    f    f    f'] },
  { th: 'e', n: 'ビーチバレー', par: 4, r: [
    'f    f    f    f+H  f    f',
    's    s    f    f    f    s',
    's    s    f    f    f    s',
    's    s    f+p  s    f+p  s',
    'f    f    s    f+p  s    f',
    's    s    f+p  s    f+p  s',
    's    s    f    f    f    s',
    's    s    f    f    f    s',
    's    s    f    f    f    s',
    '.    .    f    f    f    .',
    '.    f    f    f    f    .',
    '.    f    f+gn f    f+gn .',
    '.    f    f    f    f    .',
    '.    f+gn f    f+gn f    .',
    '.    f    f    f    f    .',
    '.    .    f    f+S  .    .'] },
  { th: 'e', n: 'うずしお水路', par: 5, r: [
    'f+ve f+ve f+ve f+ve f+ve f+vs .    .    .    .    .    .',
    'f+vn f+W  f+W  f+W  f+W  f+vs .    .    .    .    .    .',
    'f+vn f+W  f+H  f    f    f+vs .    .    .    .    .    .',
    'f+vn f+W  f    f    f    f+vs .    .    .    .    .    .',
    'f+vn f+W  f+W  f+W  f+W  f+vs .    .    .    .    .    .',
    'f+vn f+W  f+W  f+W  f+W  f+vs .    .    .    .    .    .',
    'f+vn f+vw f+vw f+vw f+vw f+vw .    .    .    .    .    .',
    '.    .    f    .    .    .    f+as f    .    .    f    f',
    '.    .    f    .    .    f    f    f    .    .    f    f+S',
    '.    f    f    f    f    f    f    f    s    s    f    f',
    '.    .    .    .    .    f    f    f    f    f    f    f',
    '.    .    .    .    .    .    f    f    .    .    .    .'] },
  { th: 'e', n: '船の甲板', par: 4, r: [
    '.    .    .    f+H  .    .',
    '.    .    f    f    f    .',
    '.    .    f    f    f    .',
    '.    .    f    f    f    .',
    'f    f    f    f    f    f',
    'f+W  f+W  f+W  f+mn f+W  f+W',
    'f    f    f    f    f    f',
    'f    f    f    f    f    f',
    'f    f    f+gn f    f+gn f',
    'f    f    f    f    f    f',
    '.    .    f    f    f    .',
    '.    .    f    f    f    .',
    '.    f    f    f    f    f',
    '.    f    f+p  f    f+p  f',
    '.    f    f    f+p  f    f',
    '.    f    f    f    f    f',
    '.    .    f    f    f    .',
    '.    .    f    f+S  f    .'] },
  { th: 'e', n: '灯台への道', par: 4, r: [
    'f1   f1   f1   f1   r1e  f2   f2   .    .    .    .    .',
    'f1   f1   f1   f1   r1e  f2   f2   .    .    .    .    .',
    'f1   f1   f1   f1   r1e  f2   f2   .    .    .    .    .',
    'f1   f1   f1   f1   r1e  f2   f2+H .    .    .    .    .',
    'f1   f1   .    .    .    f2   f2   .    .    .    .    .',
    'f1   f1   .    .    .    f2   f2   .    .    .    .    .',
    'r0n  r0n  .    .    .    .    .    .    .    .    .    .',
    'f    f    .    .    .    .    .    .    .    .    .    .',
    'f    f+gn .    .    .    f    f    f1   f1   f2   f2   .',
    'f    f    f    f    f    f    f    f1   f1   f2   f2   f2',
    'f    f    f    f    f    f    f    f1   f1+p f2   f2   f2+S',
    '.    .    .    .    .    f    f    f1   f1   f2   f2   .'] },
  { th: 'f', n: 'ドーナツ', par: 3, r: [
    '.    f    f    f    f    .',
    '.    f    f    f    f    .',
    'f    f    f    f+H  f    f',
    'f    f    f    .    f    f',
    'f    f    f    .    f    f',
    'f    f    f    .    f    f',
    'f    f    f    f    f    f',
    'f    f    f    f    f    f',
    '.    f    f    f    f    .',
    '.    f    f    f    f    .',
    '.    yn   yn   yn   yn   .',
    '.    f    f    f    f    .',
    '.    f+p  f    f    f+p  .',
    '.    yn   yn   yn   yn   .',
    '.    f    f    f    f    .',
    '.    .    f    f+S  .    .'] },
  { th: 'f', n: 'マシュマロこぶ', par: 4, r: [
    '.    .    .    .    .    .    .    f    f+H  f',
    '.    .    .    .    .    .    .    yn   yn   yn',
    '.    .    .    .    .    .    .    f    f    f',
    '.    .    .    .    .    .    .    f    f    f',
    '.    .    .    .    .    .    .    f    f    f',
    '.    .    .    .    .    .    .    f    f    f',
    '.    .    .    .    .    .    .    yn   yn   yn',
    '.    .    f    f    f    f    .    f+p  f    f+p',
    'f    f    f    f    f+on f    f    yn   yn   yn',
    'f+S  f    f+on f    f    f    f    f    f    f',
    'f    f    f    f    f+on f    f    .    .    .',
    '.    .    f    f    f    f    .    .    .    .'] },
  { th: 'f', n: 'チョコの川', par: 5, r: [
    'f    f    f    f+H  f    f    .',
    'f    f    f    f    f    f    .',
    'b    .    .    .    .    b    .',
    'b    .    .    .    .    b    .',
    'b+on .    .    .    .    b    .',
    'b    .    .    .    .    b    .',
    'b    .    .    .    .    b    .',
    'f    f    f    f    f    f    .',
    'f    f+W  f+W  f    f+W  f    .',
    'f    f+W  f+W  f    f+W  f    .',
    '.    f    f    f    f    .    .',
    '.    .    f    f    f    f    f',
    '.    .    f+ve f+ve f+ve f+ve f',
    '.    .    f    f    f    f    f',
    '.    .    f    f+vw f+vw f+vw f+vw',
    '.    .    f    f    f    f    f',
    '.    .    .    f    f+S  f    .'] },
  { th: 'f', n: 'キャンディ工場', par: 6, r: [
    'f    f    f    f    f    f    f    .',
    'f    f    f    f    f    f    f    .',
    'f    f    f    f    f    f    f    .',
    'f    f+on f    f    f    f+H  f    .',
    'f+vn f+W  f+W  f+W  f+W  f+W  f+W  .',
    'f+vn f+W  f+W  f+W  f+W  f+W  f+W  .',
    'f+vn f    f    f    f    f    f    .',
    'f    f    f    f    f+ge f    f    .',
    'f+W  f+W  f+W  f+W  f+W  f    f+vn .',
    '.    .    .    .    .    f    f    .',
    '.    .    .    .    .    f    f    .',
    '.    .    .    f    f    f    f    f',
    '.    .    .    f    f+W  f+kn f+W  f',
    '.    .    .    f    f    f    f    f',
    '.    .    .    f+W  f    f    f    f+W',
    '.    .    .    .    f    f    f    .',
    '.    .    .    .    f    f+S  f    .'] },
  { th: 'f', n: 'プリンの急坂', par: 3, r: [
    '.    .    .    .    .    .    f2   f2   f2   .',
    '.    .    .    .    .    .    f2   f2+H f2   .',
    '.    .    .    .    .    .    f2   f2   f2   .',
    '.    .    .    .    .    .    f2   f2   f2   .',
    '.    .    .    .    .    .    .    R0n  .    .',
    '.    .    .    .    .    f    f    f    f    f',
    '.    .    .    .    .    f    f    f    f    f',
    '.    .    .    .    .    f    f    f    f    f',
    '.    .    .    .    .    f    f+p  f    f+p  f',
    'f2   f2   r1w  f1   rw   f    f    f    f    .',
    'f2+S f2   r1w  f1   rw   f    f    f    f    .',
    'f2   f2   r1w  f1   rw   f    .    .    .    .',
    '.    f2   r1w  f1   rw   f    .    .    .    .'] },
  { th: 'f', n: 'おかしの大砲', par: 3, r: [
    'f    f    f+H  .    .    .',
    'f    f    f    .    .    .',
    'f    f+p  f    .    .    .',
    '.    .    .    .    .    .',
    '.    .    .    .    .    .',
    'f    f    f+nn .    .    .',
    'f    f    f    .    .    .',
    'f    f    f    .    .    .',
    '.    .    .    .    .    .',
    '.    .    .    .    .    .',
    '.    .    .    .    .    .',
    'f+nn f    f    f    f    f',
    'f    f    f    f    f    f',
    '.    .    f    f    f    f',
    'f    f    f    f    f    .',
    'f    s    s    s    f    .',
    'f    s    f+W  s    f    .',
    'f    s    s    s    f    .',
    'f    f    f    f    f    .',
    '.    f    f+S  f    .    .'] },
  { th: 'g', n: '発射台', par: 5, r: [
    'f    f+H  f    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    f    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    .    .    .    .    .    .',
    'f    f+jn f    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    f    f    f    .    .    .    .    .',
    'f    f    f    f    f    f    f    .    .    .    .    .',
    '.    .    .    .    .    f    f    f+Bw f+Bw f    f    .',
    '.    .    .    .    .    f    f    f    f    f    f    f',
    '.    .    .    .    .    .    .    .    .    f    f    f+S',
    '.    .    .    .    .    .    .    .    .    f    f    f'] },
  { th: 'g', n: 'ワープ航路', par: 5, r: [
    '.    .    .    .    .    .    .    .    f    f+H  f    .    f+ts f    f',
    '.    .    .    .    .    .    .    .    f    f    f    .    f    f    f+Te',
    '.    .    .    .    .    .    .    .    f+tn f    f    .    f+p  f    f',
    '.    .    .    .    .    .    .    .    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    .    .    .    f+Tn f    f    f    f+Te .',
    '.    .    .    .    .    .    .    .    .    f    f    f    f    f    .',
    '.    .    .    .    .    .    .    .    .    f    f    f    f    f    .',
    '.    .    .    .    .    .    .    .    .    f    f    f    f    f    .',
    '.    .    .    .    .    .    .    .    .    f    f    f    f    f    .',
    'f    f    f    .    .    .    f+p  f    f    f    f+on f    f+on f    .',
    'f+S  f    f+ne .    .    .    f    f    f    f    f    f    f    f    .',
    'f    f    f    .    .    .    f    f    f    .    .    .    .    .    .',
    '.    f    f    .    .    .    f+p  f    f    .    .    .    .    .    .'] },
  { th: 'g', n: '回転ステーション', par: 6, r: [
    'f    f    f    f+H  f    f',
    'f    f    f+on f    f+on f',
    'f    f    f    f    f    f',
    'f    f    f    f    f    f',
    'f+W  f+W  f+W  f+on f+W  f+W',
    'f    f    f    f    f    f',
    'f    f    f    f    f    f',
    'f    f    f    f    f    f',
    'f    f    f+on f    f+on f',
    'f    f    f    f    f    f',
    '.    .    f    f    f    .',
    '.    .    f    f    f    f',
    '.    .    f+W  f+on f    f+W',
    '.    .    f    f    f    f',
    '.    .    f    f    f    f',
    '.    .    f+W  f    f+on f+W',
    '.    .    f    f    f    f',
    '.    .    .    f+S  f    .'] },
  { th: 'g', n: '高速レーン', par: 4, r: [
    'f    f    f+H  f    f    f    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    f    f    f    f    .    .    .    .    .    .    .',
    'f    f    f    f    f    f    f    f    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    f    f    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    f    f    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    f    f    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    f+Bn f+Bn .    .    .    .    .    .    .',
    '.    .    .    .    .    .    f+Bn f+Bn .    .    .    .    .    .    .',
    '.    .    .    .    .    .    f    f    f    f    .    .    f    f    f',
    '.    .    .    .    .    .    f    f    f    f    .    .    f+jw f    f+S',
    '.    .    .    .    .    .    .    .    f    f    .    .    f    f    f',
    '.    .    .    .    .    .    .    .    f    f    f    f+gw f    f    .'] },
  { th: 'g', n: 'ブラックホール', par: 3, r: [
    '.    f+ve f+ve f+ve f+ve f+ve f+ve f+vs',
    '.    f+vn f+W  f+W  f+W  f+W  f+W  f+vs',
    '.    f+vn f+W  f+H  f    f+W  f+W  f+vs',
    '.    f+vn f+W  f    f    f+W  f+W  f+vs',
    '.    f+vn f+W  f    f    f+W  f+W  f+vs',
    '.    f+vn f+W  f+W  f+vn f+W  f+W  f+vs',
    '.    f+vn f+W  f+W  f+vn f+W  f+W  f+vs',
    '.    f+vn f+W  .    f+vn f+vw f+vw f+vw',
    '.    f    f    .    .    .    .    .',
    '.    f    f    .    .    .    .    .',
    '.    f    f    .    .    .    .    .',
    'f    f    f    f    f    .    .    .',
    'f+vs f+vs f    f+vs f+vs .    .    .',
    'f    f    f    f    f    .    .    .',
    'f    f+W  f    f+W  f    .    .    .',
    'f    f    f    f    f    .    .    .',
    '.    f    f+S  f    .    .    .    .'] },
  { th: 'g', n: '月面大ジャンプ', par: 6, r: [
    '.    .    .    .    .    .    .    .    f1   f1   f1+H',
    '.    .    .    .    .    .    .    .    f1   f1   f1',
    '.    .    .    .    .    .    .    .    f1   f1+p f1',
    '.    .    .    .    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    .    .    .    .    .',
    '.    .    .    .    .    .    .    .    f1   f1+jn f1',
    '.    .    .    .    .    .    .    .    f1   f1   f1',
    '.    .    .    .    .    .    .    .    f1   f1   f1',
    '.    .    .    .    .    .    .    .    r0n  r0n  r0n',
    '.    .    .    .    .    .    .    .    f    f    f',
    '.    .    f    s    s    f    f    .    f    f    f',
    'f    f    f    .    .    .    f    f    f+gn f    f+gn',
    'f+S  f    f+W  .    .    .    f+W  f    f    f    f',
    'f    f    f    .    .    .    f    f    .    .    .',
    '.    .    f    f    f+ge f    f    .    .    .    .'] }
];
/* cs: a〜g=テーマ r=全部からくじ引き q=自動でつくる x=自作 / n: ホール数 */
GO.set = (cs, cd, n = 3, seed = 1) => {
  if (cs === 'x' && cd) { const c = GO.decode(cd); if (c) return [{ th: c.th, n: c.n || 'じぶんのコース', par: 0, m: c.m }]; }
  const of = h => ({ th: h.th, n: h.n, par: h.par, m: GO.fromRows(h.r) }), r = U.rng(seed ^ 0x51f3);
  if (cs === 'q') return Array.from({ length: n }, (_, i) => GO.gen(seed + i * 104729, i));
  if (cs === 'r') { const L = r.shuffle(GO.HOLES.slice()), o = []; while (o.length < n && L.length) { let k = L.findIndex(h => !o.length || h.th !== o[o.length - 1].th); if (k < 0) k = 0; o.push(L.splice(k, 1)[0]); } return o.map(of); }
  const L = GO.HOLES.filter(h => h.th === (GO.THEME[cs] ? cs : 'a')); return r.shuffle(L.map((_, i) => i)).slice(0, Math.min(n, L.length)).sort((x, y) => x - y).map(i => of(L[i]));
};
/* 自動コース。乱数の種が同じなら全員同じコースになる。道をのばしながら、しかけをはさんでいく */
GO.gen = (seed, no = 0) => {
  for (let k = 0; k < 60; k++) {
    const r = U.rng(seed + k * 7919), m = {}, W = r() < .55 ? 3 : 2, th = r.pick(Object.keys(GO.THEME)); let x = 0, z = 0, h = 0, last = ''; const hs = () => h || '', put = (i, j, t) => { m[i + '_' + j] = t; };
    /* d の向きに1歩。t(c) が横 W マスぶんの中身を返す(null=あな) */
    const row = (d, t) => { for (let c = 0; c < W; c++) { const v = t(c); const i = d === 'n' ? x + c : d === 'e' ? x + W : x - 1, j = d === 'n' ? z - 1 : z + c; if (v) put(i, j, v); } if (d === 'n') z--; else if (d === 'e') x++; else x--; };
    const f = () => 'f' + hs(); for (let c = 0; c < W; c++) for (let j = 0; j < W; j++) put(x + c, z + j, f()); put(x + r.int(W), z + W - 1, f() + '+S');
    const n = 4 + r.int(3); let d = 'n', dl = '';
    for (let i = 0; i < n; i++) {
      const len = (d === 'n' ? W + 1 : 2) + r.int(3), at = 1 + r.int(Math.max(1, len - 2)), o = d === 'n' ? 'n' : 'e', w = r.int(W), all = v => () => v, one = (v, e) => c => c === w ? v : e;
      const F = ['mill', 'bell', 'gate', 'bar', 'taiko', 'hump', 'sand', 'ice', 'boost', 'wall', 'ramp', 'jump', 'bridge', 'belt'].filter(q => q !== last && !(q === 'ramp' && h >= 3)); const g = r() < .86 ? r.pick(F) : ''; last = g;
      for (let q = 0; q < len; q++) {
        if (q !== at || !g) { row(d, f); continue; }
        if (g === 'mill') row(d, one(f() + '+m' + o, f() + '+W')); else if (g === 'bell') row(d, one(f() + '+k' + o, f() + '+W')); else if (g === 'gate') row(d, one(f() + '+g' + o, f())); else if (g === 'bar') row(d, one(f() + '+on', f())); else if (g === 'taiko') row(d, one(f() + '+p', f())); else if (g === 'wall') row(d, one(f() + '+W', f()));
        else if (g === 'hump') row(d, all('y' + hs() + o)); else if (g === 'sand') { row(d, all('s' + hs())); row(d, one('s' + hs(), f())); } else if (g === 'ice') { row(d, all('i' + hs())); row(d, all('i' + hs())); row(d, all('i' + hs())); } else if (g === 'boost') row(d, one(f() + '+B' + d, f())); else if (g === 'belt') { const s = r() < .5 ? d : d === 'n' ? r.pick(['e', 'w']) : 's'; row(d, all(f() + '+v' + s)); row(d, all(f() + '+v' + s)); }
        else if (g === 'ramp') { row(d, all('r' + hs() + d)); h++; row(d, f); } else if (g === 'jump') { row(d, f); row(d, all(f() + '+j' + d)); row(d, all(null)); row(d, all(null)); row(d, f); row(d, f); row(d, f); } else if (g === 'bridge') { const L = 2 + r.int(2); for (let e = 0; e < L; e++) row(d, one('b' + hs(), null)); row(d, f); }
      }
      for (let c = 0; c < W - 1; c++) if (d !== 'n') row(d, f); if (d === 'n') { d = dl ? (r() < .72 ? (dl === 'e' ? 'w' : 'e') : dl) : r.pick(['e', 'w']); dl = d; } else d = 'n';
    }
    if (d !== 'n') { /* 最後は奥へ */ } for (let c = 0; c < 2; c++) row('n', f); for (let j = 0; j < 3; j++) for (let c = -1; c <= W; c++) { const q = (x + c) + '_' + (z - 1 - j); if (!m[q]) put(x + c, z - 1 - j, f()); } put(x + r.int(W), z - 2, f() + '+H');
    const C = new Course(m, th); if (!C.ok() || C.bx > 20 || C.bz > 27) continue; const D = C.dist[C.start.x + '_' + C.start.z]; if (D < 18 || D > 42) continue; return { th, n: '自動コース ' + (no + 1), par: U.clamp(Math.round(D / 6.5) + 1, 4, 7), m };
  }
  return { th: 'a', n: GO.HOLES[0].n, par: 2, m: GO.fromRows(GO.HOLES[0].r) };
};

/* ---------- コースを短い文字にする ---------- */
const AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
GO.encode = (m, th, n) => { const ks = Object.keys(m); if (!ks.length) return ''; const P = ks.map(k => k.split('_').map(Number)), x0 = Math.min(...P.map(p => p[0])), z0 = Math.min(...P.map(p => p[1])), w = Math.max(...P.map(p => p[0])) - x0 + 1, h = Math.max(...P.map(p => p[1])) - z0 + 1, tk = [], sq = []; for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const t = m[(x + x0) + '_' + (z + z0)]; if (!t) { sq.push('.'); continue; } let i = tk.indexOf(t); if (i < 0) { i = tk.length; tk.push(t); } sq.push(i < 51 ? AL[i] : 'z' + AL[i - 51]); } let out = ''; for (let i = 0; i < sq.length;) { let j = i; while (j < sq.length && sq[j] === sq[i]) j++; out += (j - i > 1 ? j - i : '') + sq[i]; i = j; } return ['TWG1', th || 'a', w, h, tk.join(','), out, encodeURIComponent((n || '').slice(0, 12))].join(';'); };
GO.decode = s => { try { const p = String(s).trim().split(';'); if (p[0] !== 'TWG1' || p.length < 6) return null; const w = +p[2], h = +p[3], tk = p[4].split(','), m = {}; if (!(w > 0 && w <= 24 && h > 0 && h <= 30)) return null; let k = 0, i = 0; const q = p[5]; while (i < q.length) { let n = ''; while (q[i] >= '0' && q[i] <= '9') n += q[i++]; let c = q[i++]; if (c === 'z') c = 51 + AL.indexOf(q[i++]); else c = c === '.' ? -1 : AL.indexOf(c); for (let r = 0; r < (+n || 1); r++, k++) if (c >= 0) { if (!GO.parse(tk[c])) return null; m[(k % w) + '_' + Math.floor(k / w)] = tk[c]; } if (k > 720) return null; } return { th: GO.THEME[p[1]] ? p[1] : 'a', m, n: p[6] ? decodeURIComponent(p[6]).slice(0, 12) : '' }; } catch (e) { return null; } };
})();
