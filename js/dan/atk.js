/* atk.js — ダンジョンの 攻撃の形(当たり・あぶない所)と、敵のようすを 短い文字にする しくみ
 *  形 [種類, 中身]: c 丸[[x,z,r]…] / l まっすぐ[[x,z,向き,長さ,はば]…] / f おうぎ[x,z,向き,半分の角,長さ] / j とびかかり[x0,z0,x1,z1,r] / d とっしん[x0,z0,x1,z1,半はば]
 *                    n ボスの近くだけ あんぜん[x,z,あんぜんな半径, 部屋の x,z,半径]  (l の 6番目=かざりなし c の 4番目=地面から 出る)
 *                    r 広がる輪[x,z,はじめ,速さ,本数,間かく] / s まわる光[x,z,向き,速さ,本数,長さ]
 *  u = 始まってからの秒(マイナスは 予告中)  d = 続く秒 */
(function () {
'use strict';
const TW = window.TW, U = TW.U, DN = TW.Dan, cl = U.clamp, AT = DN.AT = {};
const inL = (l, x, z, pad) => { const dx = x - l[0], dz = z - l[1], s = Math.sin(l[2]), c = Math.cos(l[2]), f = dx * s + dz * c, o = Math.abs(dx * c - dz * s); return f > -pad && f < l[3] + pad && o < l[4] / 2 + pad; }; AT.inL = inL;
const seg = (x, z, x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, l = dx * dx + dz * dz, k = l ? cl(((x - x0) * dx + (z - z0) * dz) / l, 0, 1) : 0; return Math.hypot(x - x0 - dx * k, z - z0 - dz * k); };
/* いま 当たるか */
AT.hit = (k, p, u, d, x, z, pad = .28) => {
  if (u < 0 || u > d) return false; switch (k) {
    case 'c': return p.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + pad); case 'l': return p.some(l => inL(l, x, z, pad)); case 'f': { const D = Math.hypot(x - p[0], z - p[1]); return D < p[4] + pad && (D < .7 || Math.abs(U.wrap(Math.atan2(x - p[0], z - p[1]) - p[2])) < p[3] + pad / Math.max(1, D)); }
    case 'n': return Math.hypot(x - p[0], z - p[1]) > p[2] + .1 && Math.hypot(x - p[3], z - p[4]) < p[5] + 1;
    case 'j': return Math.hypot(x - p[2], z - p[3]) < p[4] + pad; case 'd': { const q = cl(u / d, 0, 1); return Math.hypot(x - U.lerp(p[0], p[2], q), z - U.lerp(p[1], p[3], q)) < p[4] + pad; }
    case 'r': { const D = Math.hypot(x - p[0], z - p[1]); for (let i = 0; i < p[4]; i++) if (u >= i * p[5] && Math.abs(D - p[2] - p[3] * (u - i * p[5])) < .4 + pad * .6) return true; return false; }
    case 's': { const D = Math.hypot(x - p[0], z - p[1]); if (D > p[5] || D < 1.2) return false; const h = Math.atan2(x - p[0], z - p[1]) - p[2] - p[3] * u; for (let i = 0; i < p[4]; i++) if (Math.abs(U.wrap(h - i * U.TAU / p[4])) * D < .42 + pad) return true; return false; } } return false;
};
/* 予告の中か(CPUが よけるため) 0=だいじょうぶ 1=はなれる 2=ころがって すりぬける */
AT.risk = (k, p, u, d, x, z) => {
  if (u > d) return 0; switch (k) { case 'n': return Math.hypot(x - p[0], z - p[1]) > p[2] - .5 ? 1 : 0; case 'c': return p.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + .55) ? 1 : 0; case 'l': return p.some(l => inL(l, x, z, .55)) ? 1 : 0; case 'f': { const D = Math.hypot(x - p[0], z - p[1]); return D < p[4] + .55 && Math.abs(U.wrap(Math.atan2(x - p[0], z - p[1]) - p[2])) < p[3] + .25 ? 1 : 0; } case 'j': return Math.hypot(x - p[2], z - p[3]) < p[4] + .55 ? 1 : 0; case 'd': return seg(x, z, p[0], p[1], p[2], p[3]) < p[4] + .6 ? 1 : 0;
    case 'r': { const D = Math.hypot(x - p[0], z - p[1]); for (let i = 0; i < p[4]; i++) { const r = p[2] + p[3] * (u - i * p[5]); if (u >= i * p[5] - .1 && D - r > -.1 && D - r < p[3] * .15 + .55) return 2; } return 0; }
    case 's': { if (u < -.4) return 0; const D = Math.hypot(x - p[0], z - p[1]); if (D > p[5] + .4) return 0; const h = Math.atan2(x - p[0], z - p[1]) - p[2] - p[3] * Math.max(0, u); for (let i = 0; i < p[4]; i++) { const w = U.wrap(h - i * U.TAU / p[4]) * Math.sign(p[3]); if (w > -.12 && w * D < Math.abs(p[3]) * D * .17 + .75) return 2; } return 0; } } return 0;
};
/* 敵 e の いまの攻撃の形。(x,z)=始めた場所 (tx,tz)=ねらった所 */
AT.of = e => { const q = DN.MT[e.k].A[e.ak]; if (!q) return null; const s = e.el ? 1.22 : 1, a = Math.atan2(e.tx - e.ax, e.tz - e.az); switch (q.k) { case 'j': return ['j', [e.ax, e.az, e.tx, e.tz, q.r * s]]; case 'd': return ['d', [e.ax, e.az, e.tx, e.tz, q.r * s]]; case 'f': return ['f', [e.ax, e.az, a, q.h, q.r * s]]; case 'c': return ['c', [[e.ax, e.az, q.r * s]]]; case 't': return ['c', [[e.tx, e.tz, q.r * s]]]; case 'l': return ['l', [[e.ax, e.az, a, Math.hypot(e.tx - e.ax, e.tz - e.az), q.wd * s]]]; } return null; };

/* ---------- 敵のようす → 短い文字 ---------- 番号2 種類1 ようす1 しるし1 x2 z2 向き1 体力2 (攻撃中は さらに 技1 回数1 始まり3 ねらい4) */
const AB = (() => { let s = ''; for (let i = 33; i < 127 && s.length < 90; i++) if (i !== 34 && i !== 92 && i !== 60 && i !== 38) s += String.fromCharCode(i); return s; })(), N = AB.length, RG = 60;
const e1 = v => AB[cl(Math.round(v), 0, N - 1)], e2 = v => { const n = cl(Math.round(v * (N * N - 1)), 0, N * N - 1); return AB[Math.floor(n / N)] + AB[n % N]; }, d1 = (s, i) => AB.indexOf(s[i]), d2 = (s, i) => (AB.indexOf(s[i]) * N + AB.indexOf(s[i + 1])) / (N * N - 1), pe = v => e2((v + RG) / RG / 2), pd = (s, i) => d2(s, i) * RG * 2 - RG;
AT.enc = L => L.map(e => { const id = e.i % (N * N), at = e.st === 2; let s = AB[Math.floor(id / N)] + AB[id % N] + e1(e.k) + e1(e.st) + e1((e.el ? 1 : 0) | (e.fz > 0 ? 2 : 0) | (e.sl > 0 ? 4 : 0) | (e.bu > 0 ? 8 : 0) | (e.po > 0 ? 16 : 0) | (e.gd ? 32 : 0)) + e1(e.rm) + pe(at ? e.ax : e.x) + pe(at ? e.az : e.z) + e1((U.wrap(e.dir) + Math.PI) / U.TAU * (N - 1)) + e2(cl(e.hp / e.mhp, 0, 1)); if (at) { const t = Math.max(0, Math.round(e.t0 * 25)); s += e1(e.ak) + e1(e.an % N) + AB[Math.floor(t / N / N) % N] + AB[Math.floor(t / N) % N] + AB[t % N] + pe(e.tx) + pe(e.tz); } return s; }).join('');
AT.dec = s => { const o = []; let i = 0; while (i + 13 <= s.length) { const e = { i: d1(s, i) * N + d1(s, i + 1), k: d1(s, i + 2), st: d1(s, i + 3), f: d1(s, i + 4), rm: d1(s, i + 5), x: pd(s, i + 6), z: pd(s, i + 8), dir: d1(s, i + 10) / (N - 1) * U.TAU - Math.PI, h: d2(s, i + 11) }; i += 13; if (e.st === 2) { if (i + 9 > s.length) break; e.ak = d1(s, i); e.an = d1(s, i + 1); e.t0 = (d1(s, i + 2) * N * N + d1(s, i + 3) * N + d1(s, i + 4)) / 25; e.tx = pd(s, i + 5); e.tz = pd(s, i + 7); i += 9; } o.push(e); } return o; }; AT.N = N;
})();
