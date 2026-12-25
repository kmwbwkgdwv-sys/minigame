/* pin.js — ピンボール対決。1人に1台。左右のレバーで 玉を はじいて 点をかせぐ
 *
 *  玉の動きは その人の端末が計算して、場所だけを みんなに配る。
 *  3つの的を ぜんぶ光らせると 玉がふえる。おばけを たおすと +100点で、相手のレバーが しばらく短くなる。
 *  動くしかけ(水車・うごく太鼓・おばけ)の場所は 時計(simT)だけで決まるので、どの端末でも同じになる。
 */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Input: I, Layout: L, Kit: K } = TW, cl = U.clamp, PI = Math.PI, O = TW.Pin = {};
/* W0:横 HH:高さ RA:上の角のまるみ BR:玉 GR:下に引く力 FL:レバーの長さ FA0/FA1:レバーの角度(下/上) FS:ふる速さ SU:1コマを 何回に分けて計算するか */
const W0 = 10, HH = 14, RA = 2.4, BR = .3, GR = 13, FL = 1.75, FR = .2, FA0 = -.5, FA1 = .56, FS = 17, SU = 8, HPM = 4, MR = .62;
const SL = [[0, 3.75, 2.95, 2.25], [10, 3.75, 7.05, 2.25]], SG = [[[1.3, 5.7], [1.3, 4.25], [2.65, 3.55]], [[8.7, 5.7], [8.7, 4.25], [7.35, 3.55]]];
const TOP3 = [[3.1, 13.74, 0, -1], [5, 13.74, 0, -1], [6.9, 13.74, 0, -1]], SIDE3 = [[.2, 9.4, 1, 0], [5, 13.74, 0, -1], [9.8, 7.9, -1, 0]];
/* bp:はじく太鼓[x,y,半径] tg:的[x,y,向き] mn:おばけの通り道[左,右,高さ] pg:くぎ wl:かべ mv:うごく太鼓[x,y,r,はば,速さ,ずれ] wh:水車[x,y,長さ,速さ,羽] vt:うずまき wp:ワープ g:重さ e:かべの はずみ fp:上のレバー */
const MAPS = O.MAPS = [
  { n: '花火まつり', th: 'matsuri', c: ['#3a2f7a', '#463a8e', 8], r: '#e5352d', bp: [[5, 11, .74], [3.25, 9.2, .74], [6.75, 9.2, .74]], tg: SIDE3.map((t, i) => i === 1 ? t : [t[0], 7.4, t[2], t[3]]), mn: [3.3, 6.7, 6.9] },
  { n: '竹のパチンコ', th: 'bamboo', c: ['#e9dfb4', '#dccf9c', 5], r: '#5aa84a', bp: [[2.6, 7.9, .6], [7.4, 7.9, .6]], pg: [[2.2, 12.1], [3.6, 12.1], [5, 12.1], [6.4, 12.1], [7.8, 12.1], [2.9, 10.95], [4.3, 10.95], [5.7, 10.95], [7.1, 10.95], [2.2, 9.8], [3.6, 9.8], [5, 9.8], [6.4, 9.8], [7.8, 9.8]], tg: [[.2, 10.2, 1, 0], [.2, 7.4, 1, 0], [9.8, 7.4, -1, 0]], mn: [3.7, 6.3, 7.2] },
  { n: '大きな雪だるま', th: 'snow', c: ['#5f9fdc', '#73aee6', 4], r: '#ffffff', sn: 1, bp: [[5, 8.7, 1.2], [5, 10.7, .86], [2, 9.3, .5], [8, 9.3, .5]], tg: [[1.95, 12.35, .7, -.7], [5, 13.74, 0, -1], [8.05, 12.35, -.7, -.7]], mn: [2.8, 7.2, 6.5] },
  { n: 'うずしお', th: 'beach', c: ['#2f9fd6', '#46b2e4', 7], r: '#ffd98a', vt: [5, 9.3, 2.05], bp: [[2.1, 11.7, .6], [7.9, 11.7, .6], [2, 7, .54], [8, 7, .54]], tg: SIDE3, mn: [3.6, 6.4, 6.4] },
  { n: 'ピラミッドの谷', th: 'desert', c: ['#f0cf92', '#e6c17e', 8], r: '#c98f4a', wl: [[3.3, 7.7, 5, 10.7], [5, 10.7, 6.7, 7.7], [6.7, 7.7, 3.3, 7.7]], bp: [[2.1, 11.2, .64], [7.9, 11.2, .64], [5, 12.25, .46]], tg: [[3.98, 9.32, -.87, .5], [6.02, 9.32, .87, .5], [5, 7.46, 0, -1]], mn: [2.8, 7.2, 6.2] },
  { n: 'うごく火山', th: 'lava', c: ['#4d2f3c', '#5c3946', 9], r: '#ff7a3a', bp: [], mv: [[5, 11.9, .62, 2.3, .95, 0], [5, 10, .62, 2.5, -.8, 1.4], [5, 8.1, .62, 2.3, .95, 2.6]], tg: TOP3, mn: [2.4, 7.6, 6.4] },
  { n: '宇宙ワープ', th: 'space', c: ['#1d1c4a', '#28275e', 9], r: '#6fe0ff', g: .62, wp: [1.5, 7.3, 8.4, 11.6], bp: [[3.3, 10.7, .84], [6.3, 9.7, .62], [5.3, 12.2, .48]], tg: [[.2, 9.9, 1, 0], [5, 13.74, 0, -1], [9.8, 7.4, -1, 0]], mn: [3.2, 7, 7] },
  { n: 'ぽよぽよゼリー', th: 'candy', c: ['#fff0f6', '#ffe0ec', 13], r: '#ff8fc4', e: 1.02, bp: [[3, 11.5, .6], [7, 11.5, .6], [5, 9.7, .72], [2.7, 7.9, .54], [7.3, 7.9, .54]], tg: SIDE3, mn: [3.6, 6.4, 6.5] },
  { n: '大きな水車', th: 'autumn', c: ['#c9743a', '#d4834a', 5], r: '#ffe0a8', wh: [[5, 9.6, 1.8, 1.5, 4]], bp: [[1.9, 11.7, .6], [8.1, 11.7, .6], [2, 7.4, .5], [8, 7.4, .5]], tg: SIDE3.map((t, i) => i === 1 ? t : [t[0], 9.5, t[2], t[3]]), mn: [3.6, 6.4, 6.3] },
  { n: '4本レバーの雲', th: 'sky', c: ['#8fc6f4', '#a4d2f8', 4], r: '#ffd34d', fp: [[.62, 7.5, 1], [9.38, 7.5, -1]], wl: [[0, 8.4, .62, 7.55], [10, 8.4, 9.38, 7.55]], bp: [[5, 11.1, .74], [3, 12, .5], [7, 12, .5]], tg: TOP3, mn: [3, 7, 8.7] }
];
const AB = (() => { let s = ''; for (let i = 35; i < 127; i++) if (i !== 92) s += String.fromCharCode(i); return s; })(), NB = AB.length, e2 = v => { const n = cl(Math.round(v * (NB * NB - 1)), 0, NB * NB - 1); return AB[Math.floor(n / NB)] + AB[n % NB]; }, d2 = (s, i) => (AB.indexOf(s[i]) * NB + AB.indexOf(s[i + 1])) / (NB * NB - 1), e1 = v => AB[cl(Math.round((v + 30) / 60 * (NB - 1)), 0, NB - 1)], d1 = c => AB.indexOf(c) / (NB - 1) * 60 - 30;
/* 玉と 太さのある線。いちばん近い点・向きを 出す。さわっていなければ 0 */
let NX = 0, NY = 0, CX = 0, CY = 0, CU = 0;
const cap = (p, x0, y0, x1, y1, r) => { const ex = x1 - x0, ey = y1 - y0, l = ex * ex + ey * ey, u = l ? cl(((p.x - x0) * ex + (p.y - y0) * ey) / l, 0, 1) : 0, cx = x0 + ex * u, cy = y0 + ey * u, dx = p.x - cx, dy = p.y - cy, D2 = dx * dx + dy * dy, m = r + BR; if (D2 >= m * m) return 0; const D = Math.sqrt(D2); if (D < 1e-5) { NX = 0; NY = 1; } else { NX = dx / D; NY = dy / D; } CX = cx; CY = cy; CU = u; return m - D; };
/* はね返す。sx,sy=さわった所の速さ kick=はじき出す速さ。もどり=ぶつかった強さ */
const hit = (p, pen, e, sx, sy, kick) => { p.x += NX * pen; p.y += NY * pen; const v = (p.vx - sx) * NX + (p.vy - sy) * NY; if (v < 0) { const j = -v * (1 + (v < -1.1 ? e : 0)); p.vx += NX * j; p.vy += NY * j; } if (kick) { const w = p.vx * NX + p.vy * NY; if (w < kick) { p.vx += NX * (kick - w); p.vy += NY * (kick - w); } } return -v; };

class Pin extends TW.Game {
  init() {
    const o = this.cfg.opt || {}, M = this.map; this.dur = [90, 120, 180][o.t === undefined ? 1 : +o.t] || 120; this.jm = o.j === undefined ? 1 : +o.j; this.env = K.env(M.th); this.snap = 1e9;
    this.FP = [[2.95, 2.25, 1, FL], [7.05, 2.25, -1, FL]].concat((M.fp || []).map(f => [f[0], f[1], f[2], 1.45]));
    for (const s of this.slots) Object.assign(this.A[s], { x: 0, y: 0, z: 0, dir: 0, b: [], id: 0, fa: [0, 0], fw: [0, 0], hl: [false, false], ln: 1, sm: 0, kp: 0, tb: 0, tt: 0, mh: HPM, mt: 5 + s * .7, mk: 0, qu: 1, qt: .35, dr: 0, sv: 0, fb: [], ft: [0, 0, 0], fs: [0, 0], fm: 0, jy: 0, cb: 0, ct: -9, mb: 1 });
    this.fly = []; this.pt = new Map(); if (!this.demo) I.onPtr = (k, p, e) => this.ptr(k, p, e); this.build();
  }
  dispose() { if (!this.demo) I.onPtr = null; if (this.unb) this.unb(); }
  foc() { return this.A[this.me] && ((this.cfg.pl[this.me] && !this.cfg.pl[this.me].b) || !this.onl) ? this.A[this.me] : this.A[this.slots[0]]; }
  near(s) { return s === this.foc().s; }
  late() { return this.simT > this.dur - 20; }
  /* ---------- 時計だけで決まる しかけ ---------- */
  mvP(m, t) { const a = m[4] * t + m[5]; return [m[0] + m[3] * Math.sin(a), m[1], m[3] * m[4] * Math.cos(a)]; }
  mnP(s, t) { const m = this.map.mn, u = (t + s * 2.3) * .62; return [(m[0] + m[1]) / 2 + (m[1] - m[0]) / 2 * Math.sin(u), m[2] + Math.sin(u * 3.1) * .16, (m[1] - m[0]) / 2 * .62 * Math.cos(u)]; }
  /* レバーの先 */
  tip(a, f, k) { const q = FA0 + (FA1 - FA0) * a.fa[k], l = f[3] * a.ln; return [f[0] + Math.cos(q) * l * f[2], f[1] + Math.sin(q) * l]; }

  /* ---------- 1人の動き ---------- */
  step(a, inp, h, live) {
    if (this.isMe(a.s)) { const k = this.keysLR(inp), o = a.hl; a.hl = live ? k : [false, false]; for (const i of [0, 1]) if (a.hl[i] && !o[i] && live) { A.at('ka', .4); H.vib(6); } } else a.hl = live && inp.fl ? inp.fl : [false, false];
    if (live) {
      if (a.sm > 0) a.sm -= h; if (a.tt > 0) { a.tt -= h; if (a.tt <= 0) a.tb = 0; } if (a.mt > 0) { a.mt -= h; if (a.mt <= 0) { a.mh = HPM; a.fm = 0; if (this.near(a.s)) A.at('spook', .5); } }
      /* 玉を 打ち出す */ if (a.dr > 0) { a.dr -= h; if (a.dr <= 0) { a.qu = Math.max(1, a.qu); a.qt = 0; } } if (a.qu > 0 && a.dr <= 0) { a.qt -= h; if (a.qt <= 0) { a.qt = .45; a.qu--; this.put(a); } }
    }
    this.sim(a, h, live);
    if (live && a.dr <= 0 && a.qu <= 0 && !a.b.length) { const sv = a.sv > 0; if (!sv) a.kp = Math.max(0, a.kp - 20); a.dr = sv ? .5 : 1.3; a.cb = 0; this.emit(a.s, 'dr', sv ? 1 : 0); } if (a.sv > 0) a.sv -= h;
  }
  put(a) { if (a.b.length > 2) return; a.id = (a.id + 1) % 80; const g = Math.sqrt(this.map.g || 1); a.b.push({ i: a.id, x: 9.6, y: 9.3, vx: 0, vy: (15.2 + Math.random() * 4) * g, t: 0, st: 0, sx: 9.6, sy: 9, wt: 0, wc: 0, vt: 0, vc: 0 }); if (a.b.length === 1) a.sv = 5; a.mb = Math.max(a.mb, a.b.length); if (this.near(a.s)) A.at('launch', .45); }
  /* 点が入る。x,y=台の中の場所 */
  gain(a, n, x, y, big, col) { if (!this.live()) return; const v = n * (this.late() ? 2 : 1); a.kp += v; if (this.near(a.s) && (n > 4 || big)) { const w = this.wp(a.s, x, y, .8); FX.pop(w[0], w[1] + .3, w[2], '+' + v, col || (this.late() ? '#ffd23f' : '#ffffff'), big ? 1.05 : .62); } }
  /* 玉の計算。1コマを SU回に分けるので、速い玉も すりぬけない */
  sim(a, h, live) {
    const M = this.map, B = a.b, d = h / SU, G = GR * (M.g || 1), we = M.e || .5, me = this.near(a.s); a.ln = U.damp(a.ln, a.sm > 0 ? .62 : 1, 9, h); for (const p of B) { p.t += h; if (p.wc > 0) p.wc -= h; if (p.vc > 0) p.vc -= h; }
    for (let q = 0; q < SU; q++) {
      const T = this.simT - h + (q + 1) * d; for (const k of [0, 1]) { const v0 = a.fa[k], v = cl(v0 + (a.hl[k] ? FS : -FS * .55) * d / (FA1 - FA0), 0, 1); a.fa[k] = v; a.fw[k] = (v - v0) / d * (FA1 - FA0); }
      for (const p of B) {
        if (p.wt > 0) { p.wt -= d; if (p.wt <= 0) { const u = Math.random() * U.TAU, v = 7 + Math.random() * 3; p.vx = Math.cos(u) * v; p.vy = Math.sin(u) * v; p.wc = .9; if (me) { A.at('warp', .5); } } continue; }
        p.vy -= G * d; const sp = Math.hypot(p.vx, p.vy); if (sp > 27) { p.vx *= 27 / sp; p.vy *= 27 / sp; } const dg = 1 - .1 * d; p.vx *= dg; p.vy *= dg; p.x += p.vx * d; p.y += p.vy * d;
        /* まわりの かべ */ let wv = 0; if (p.y > -1) {
          if (p.x < BR) { NX = 1; NY = 0; wv = hit(p, BR - p.x, we, 0, 0); } else if (p.x > W0 - BR) { NX = -1; NY = 0; wv = hit(p, p.x - W0 + BR, we, 0, 0); } if (p.y > HH - BR) { NX = 0; NY = -1; wv = hit(p, p.y - HH + BR, we * .8, 0, 0); }
          if (p.y > HH - RA) { const cx = p.x < RA ? RA : p.x > W0 - RA ? W0 - RA : null; if (cx !== null) { const dx = p.x - cx, dy = p.y - HH + RA, l = Math.hypot(dx, dy); if (l > RA - BR) { NX = -dx / l; NY = -dy / l; wv = Math.max(wv, hit(p, l - RA + BR, we * .7, 0, 0)); } } }
        }
        for (const s of SL) { const n = cap(p, s[0], s[1], s[2], s[3], .12); if (n) hit(p, n, .3, 0, 0); }
        if (M.wl) for (const s of M.wl) { const n = cap(p, s[0], s[1], s[2], s[3], .12); if (n) wv = Math.max(wv, hit(p, n, .5, 0, 0)); }
        /* 三角の はじき */ for (const k of [0, 1]) { const g = SG[k]; let n = cap(p, g[0][0], g[0][1], g[1][0], g[1][1], .12); if (n) hit(p, n, .4, 0, 0); n = cap(p, g[1][0], g[1][1], g[2][0], g[2][1], .12); if (n) hit(p, n, .3, 0, 0); n = cap(p, g[2][0], g[2][1], g[0][0], g[0][1], .12); if (n) { const v = -(p.vx * NX + p.vy * NY), on = CU > .06 && CU < .94 && v > 1.6; hit(p, n, .5, 0, 0, on ? 9.5 : 0); if (on) { a.fs[k] = 1; this.gain(a, 2, CX, CY); if (me) { A.at('kon', .6); H.vib(8); } } } }
        /* レバー */ this.FP.forEach((f, i) => { const k = i % 2, t = this.tip(a, f, k), n = cap(p, f[0], f[1], t[0], t[1], FR); if (!n) return; const w = a.fw[k] * f[2], v = hit(p, n, w ? .5 : .34, -w * (CY - f[1]), w * (CX - f[0])); a.cb = 0; p.fl = 1; if (me && v > 6) { A.at(w ? 'bat' : 'wall', cl(v / 30, .12, .6)); if (w > 0 || w < 0) H.vib(10); } });
        /* はじく太鼓 */ for (let i = 0; i < M.bp.length; i++) { const b = M.bp[i]; const n = cap(p, b[0], b[1], b[0], b[1], b[2]); if (n) { hit(p, n, .5, 0, 0, 10.5); this.bump(a, i, b[0], b[1]); } }
        if (M.mv) for (let i = 0; i < M.mv.length; i++) { const m = M.mv[i], c = this.mvP(m, T), n = cap(p, c[0], c[1], c[0], c[1], m[2]); if (n) { hit(p, n, .5, c[2], 0, 10.5); this.bump(a, i + 10, c[0], c[1]); } }
        if (M.pg) for (const g of M.pg) { const n = cap(p, g[0], g[1], g[0], g[1], .13); if (n) { const v = hit(p, n, .55, 0, 0); if (v > 1.2) { this.gain(a, 1, g[0], g[1]); if (me) A.at('tick', .9); } } }
        if (M.wh) for (const w of M.wh) for (let i = 0; i < w[4]; i++) { const u = w[3] * T + i / w[4] * U.TAU, n = cap(p, w[0], w[1], w[0] + Math.cos(u) * w[2], w[1] + Math.sin(u) * w[2], .15); if (n) { const v = hit(p, n, .5, -w[3] * (CY - w[1]), w[3] * (CX - w[0])); if (v > 1.5) { this.gain(a, 3, CX, CY); if (me) A.at('kon', .5); } } }
        /* 的 */ for (let i = 0; i < 3; i++) { const g = M.tg[i], n = cap(p, g[0] - g[3] * .5, g[1] + g[2] * .5, g[0] + g[3] * .5, g[1] - g[2] * .5, .14); if (n) { const v = hit(p, n, .5, 0, 0, 3.5); if (v > .8) this.targ(a, i, g); } }
        /* おばけ */ if (a.mt <= 0 && live) { const c = this.mnP(a.s, T), n = cap(p, c[0], c[1], c[0], c[1], MR); if (n) { hit(p, n, .5, c[2], 0, 9); this.mons(a, c); } }
        /* うずまき */ if (M.vt && p.vc <= 0) { const v = M.vt, dx = p.x - v[0], dy = p.y - v[1], l = Math.hypot(dx, dy); if (l < v[2]) { p.vt += d; const k = 1 - l / v[2] * .4; p.vx += (-dy / (l + .1) * 30 - dx * 15) * k * d; p.vy += (dx / (l + .1) * 30 - dy * 15 + G * .9) * k * d; if (p.vt > 1.5) { const u = Math.random() * U.TAU; p.vx = Math.cos(u) * 13; p.vy = Math.sin(u) * 13; p.vt = 0; p.vc = 1.2; this.gain(a, 20, v[0], v[1], true); if (me) A.at('splash', .8); } } else if (p.vt) p.vt = Math.max(0, p.vt - d); }
        /* ワープ */ if (M.wp && p.wc <= 0) { const w = M.wp; for (const k of [0, 2]) if (Math.hypot(p.x - w[k], p.y - w[k + 1]) < .5) { p.wt = .4; p.x = w[2 - k]; p.y = w[3 - k]; p.vx = p.vy = 0; this.gain(a, 10, w[k], w[k + 1]); if (me) A.at('use', .6); break; } }
        if (me && wv > 5) A.at('wall', cl(wv / 40, .06, .4));
      }
      /* 玉どうし */ for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const p = B[i], o = B[j]; if (p.wt > 0 || o.wt > 0) continue; const dx = p.x - o.x, dy = p.y - o.y, l = Math.hypot(dx, dy); if (l >= BR * 2 || l < 1e-5) continue; const nx = dx / l, ny = dy / l, c = (BR * 2 - l) / 2, v = (p.vx - o.vx) * nx + (p.vy - o.vy) * ny; p.x += nx * c; p.y += ny * c; o.x -= nx * c; o.y -= ny * c; if (v < 0) { const k = v * .9; p.vx -= nx * k; p.vy -= ny * k; o.vx += nx * k; o.vy += ny * k; } }
    }
    /* 落ちた玉 と 止まってしまった玉 */
    for (let i = B.length - 1; i >= 0; i--) { const p = B[i]; if (p.y < -.7 || !isFinite(p.x + p.y + p.vx + p.vy)) { B.splice(i, 1); if (me && B.length) A.at('drop', .7); continue; } if (Math.hypot(p.x - p.sx, p.y - p.sy) > .7) { p.sx = p.x; p.sy = p.y; p.st = 0; } else { p.st += h; const hd = (a.hl[0] || a.hl[1]) && p.y < 4.2; if (p.st > (hd ? 6 : 2.6)) { p.st = 0; p.vx = U.rr(-6, 6); p.vy = U.rr(7, 10); p.y += .1; } } }
  }
  bump(a, i, x, y) { a.fb[i] = 1; a.cb = this.simT - a.ct < 1.6 ? a.cb + 1 : 1; a.ct = this.simT; const c = Math.min(4, Math.floor((a.cb - 1) / 3)); this.gain(a, 5 + c * 2, x, y); if (this.near(a.s)) { A.chain(cl(a.cb, 1, 10)); A.at('don', .35); H.vib(12); this.fxB(a.s, x, y); } }
  targ(a, i, g) { a.ft[i] = 1; if (!this.live()) return; if (a.tt > 0 || (a.tb >> i & 1)) { if (this.near(a.s)) A.at('wall', .5); return; } a.tb |= 1 << i; this.gain(a, 10, g[0], g[1]); const n = [0, 1, 2].filter(k => a.tb >> k & 1).length; if (this.near(a.s)) { A.at('coin', .8); H.vib(15); } if (n === 3) { a.tt = 1.6; const full = a.b.length + a.qu > 2; this.gain(a, full ? 60 : 30, 5, 10.5, true, '#ffd23f'); if (!full) { a.qu++; a.qt = .5; } this.emit(a.s, 'tg', full ? 1 : 0); } }
  mons(a, c) { a.fm = 1; a.mh--; if (a.mh > 0) { this.gain(a, 10, c[0], c[1]); if (this.near(a.s)) { A.at('bonk', .9); H.vib(20); this.fxB(a.s, c[0], c[1], '#c9a0ff'); } return; } a.mt = 13; a.mk++; this.gain(a, 100, c[0], c[1], true, '#ffd23f'); let t = -1; if (this.jm) { const F = this.foes(a.s).map(f => [f, (this.A[f].kp + 60) * (.6 + Math.random()) * (this.A[f].sm > 0 ? .3 : 1)]).sort((u, v) => v[1] - u[1]); if (F.length) t = F[0][0]; } this.emit(a.s, 'mo', U.q(c[0]), U.q(c[1]), t); }

  /* ---------- 指・キー ---------- */
  ptr(k, p, e) { const id = e.pointerId; if (k === 'down') { this.pt.set(id, p.x < L.w / 2 ? 0 : 1); return true; } if (k === 'move') { if (!this.pt.has(id)) return false; if (e.pointerType !== 'mouse') this.pt.set(id, p.x < L.w / 2 ? 0 : 1); return true; } if (!this.pt.has(id)) return false; this.pt.delete(id); return true; }
  keysLR(inp) { const k = I.keys, a = [...this.pt.values()], sp = k.Space || k.ArrowDown || k.KeyS || (inp.a && !(I.codes('a') || []).some(c => k[c])); return [!!(a.includes(0) || sp || k.KeyA || k.KeyF || k.KeyZ || k.ArrowLeft || k.ShiftLeft || inp.x < -.5), !!(a.includes(1) || sp || k.KeyD || k.KeyJ || k.KeyK || k.Slash || k.ArrowRight || k.ShiftRight || inp.x > .5)]; }

  /* ---------- 出来事 ---------- */
  on_tg(s, [full]) { const a = this.A[s]; a.jy = 1; if (!a.mine) { a.tb = 7; a.tt = 1.6; } if (this.near(s)) { H.banner(full ? '的を ぜんぶ 光らせた！' : '玉が ふえた！', 'good', 1300); A.play('fan'); H.vib(40); for (let i = 0; i < 3; i++) { const g = this.map.tg[i], w = this.wp(s, g[0], g[1], .5); FX.burst(w[0], w[1], w[2], 9, { col: ['#ffd23f', '#ffffff'], sp: 5, k: 3, s: .3, life: .6, g: 6 }); } } }
  on_mo(s, [x, y, t]) {
    const a = this.A[s], me = this.near(s), w = this.wp(s, x, y, .8), z = w[3]; a.jy = 1; if (!a.mine) a.mt = 13; FX.burst(w[0], w[1], w[2], me ? 18 : 6, { col: ['#c9a0ff', '#ffffff', '#ffd23f'], sp: 7 * z, k: 3, s: .34 * z + .08, life: .7, g: 5 * z }); FX.smoke(w[0], w[1], w[2], me ? 7 : 3, '#e9dcff', .7 * z);
    if (me) { A.play('kira'); A.at('boom', .5); H.vib(60); R.shake(.18); H.banner('おばけを たおした！', 'good', 1300); }
    if (t >= 0) { const b = this.A[t]; if (b) { if (b.mine) b.sm = 6.5; this.fly.push({ a: s, b: t, x, y, t: 0 }); if (this.near(t)) { H.banner('レバーが 短くなった！', 'bad', 1500); A.play('bad'); H.vib(90); } } }
  }
  on_dr(s, [sv]) { const a = this.A[s]; if (!a.mine) a.dr = sv ? .5 : 1.3; if (this.near(s)) { if (sv) { H.banner('セーブ！ もう1回', 'good', 900); A.at('shield', .8); } else { const w = this.wp(s, 5, .6, .6); FX.pop(w[0], w[1] + .8, w[2], '−20', '#ff8a7a', 1); A.play('bad'); H.vib(70); } } }
  hostStep() { for (const s of this.slots) this.W.sc[s] = this.A[s].kp; }
  local(h, live) {
    for (let i = this.fly.length - 1; i >= 0; i--) { const f = this.fly[i]; f.t += h; if (f.t > .75) this.fly.splice(i, 1); }
    for (const s of this.slots) {
      const a = this.A[s]; a.jy = Math.max(0, a.jy - h * .8); a.fm = Math.max(0, a.fm - h * 5); for (let i = 0; i < a.fb.length; i++) if (a.fb[i] > 0) a.fb[i] = Math.max(0, a.fb[i] - h * 5); for (let i = 0; i < 3; i++) a.ft[i] = Math.max(0, a.ft[i] - h * 4); for (const k of [0, 1]) a.fs[k] = Math.max(0, a.fs[k] - h * 6);
      if (!a.mine) { if (a.sm > 0) a.sm -= h; if (a.tt > 0) a.tt -= h; if (a.mt > 0) a.mt -= h; a.ln = U.damp(a.ln, a.sm > 0 ? .62 : 1, 9, h); const G = GR * (this.map.g || 1), k = 1 - Math.exp(-h * 16); for (const f of [0, 1]) a.fa[f] = cl(a.fa[f] + (a.hl[f] ? FS : -FS * .55) * h / (FA1 - FA0), 0, 1); for (const p of a.b) { p.t += h; if (p.tx === undefined) continue; p.age += h; if (p.age < .22) { p.tvy -= G * h; p.tx = cl(p.tx + p.tvx * h, BR, W0 - BR); p.ty = Math.min(HH - BR, p.ty + p.tvy * h); } p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; } }
    }
    if (live && !this.lt && this.late()) { this.lt = 1; if (this.simT < this.dur - 18) { H.banner('ラスト20秒！ 点が2ばい', 'good', 1500); A.play('gong'); } }
  }
  timeUp() { for (const s of this.slots) this.W.sc[s] = this.A[s].kp; let b = null; for (const s of this.slots) if (this.A[s].mk && (!b || this.A[s].mk > b[1])) b = [s, this.A[s].mk]; this.finish(null, b ? 'おばけを いちばん たおした人: ' + this.nm(b[0]) + '（' + b[1] + '回）' : ''); }
  onOver() { for (const s of this.slots) if (this.winSlots().includes(s)) { const w = this.wp(s, W0 / 2, HH * .8, 1); FX.confetti(w[0], w[1], w[2] + 1, 30, 2, 6); } }

  /* ---------- CPU: 玉が レバーに さわる ちょうど前に ふる ---------- */
  bot(a, b, h) {
    const lv = this.demo ? 2 : this.lv, o = [false, false]; if (!b.h) { b.h = [0, 0]; b.pl = {}; } for (const k of [0, 1]) if (b.h[k] > 0) { b.h[k] -= h; o[k] = b.h[k] > 0; }
    for (const p of a.b) {
      if (p.wt > 0) continue; let q = b.pl[p.i]; if (p.y > 5.2 || p.y < 1.1) { if (q) delete b.pl[p.i]; if (this.FP.length < 4 || p.y < 6.4 || p.y > 9) continue; } if (!q) q = b.pl[p.i] = { u: U.rr(.5, .97), no: Math.random() < [.3, .14, .05][lv], e: (Math.random() * 2 - 1) * [.05, .03, .014][lv] }; if (q.no) continue;
      this.FP.forEach((f, i) => { const k = i % 2; if (b.h[k] > 0 || a.fa[k] > .25) return; const l = f[3] * a.ln, dx = Math.cos(FA0) * f[2], dy = Math.sin(FA0), X = p.x - f[0], Y = p.y - f[1], u = (X * dx + Y * dy) / l, nx = -dy * f[2] * 1, ny = Math.abs(dx), D = X * nx + Y * ny - BR - FR, vn = p.vx * nx + p.vy * ny; if (u < .2 || u > 1.28 || D < -.5 || D > 1.5) return; const roll = vn > -2.2 && D < .16, far = u > .97; if (roll ? (u >= q.u || far) && u > .3 : D < .1 + Math.max(0, -vn) * (.034 + q.e)) { b.h[k] = .17; o[k] = true; delete b.pl[p.i]; if (Math.abs(p.x - 5) < .5 && i < 2) { b.h[1 - k] = .17; o[1 - k] = true; } } });
    }
    return { fl: o };
  }
  /* ---------- 通信 ---------- */
  packX(a) { let s = ''; for (const p of a.b) s += AB[p.i] + e2(p.x / W0) + e2((p.y + 1) / 16) + e1(p.vx) + e1(p.vy) + (p.wt > 0 ? '1' : '0'); return [s, (a.hl[0] ? 1 : 0) | (a.hl[1] ? 2 : 0) | a.tb << 2 | a.mh << 5, a.kp, U.q(Math.max(0, a.mt)), U.q(Math.max(0, a.sm)), a.mk, a.qu, U.q(Math.max(0, a.dr))]; }
  unpackX(a, r, i) { const s = String(r[i] || ''), M = new Map(); for (const p of a.b) M.set(p.i, p); const B = []; for (let q = 0; q + 7 < s.length; q += 8) { const id = AB.indexOf(s[q]), x = d2(s, q + 1) * W0, y = d2(s, q + 3) * 16 - 1; let p = M.get(id); const w = s[q + 7] === '1'; if (!p || (p.wt > 0) !== w || Math.hypot(p.x - x, p.y - y) > 7) p = { i: id, x, y, vx: 0, vy: 0, t: p ? p.t : 0, st: 0, sx: x, sy: y, wc: 0, vt: 0, vc: 0 }; p.wt = w ? .3 : 0; p.tx = x; p.ty = y; p.tvx = d1(s[q + 5]); p.tvy = d1(s[q + 6]); p.age = 0; B.push(p); } a.b = B; const f = r[i + 1]; a.hl = [!!(f & 1), !!(f & 2)]; const mh = f >> 5 & 7; if (mh < a.mh && a.mt <= 0) a.fm = 1; a.mh = mh; if (a.tt <= 0) a.tb = f >> 2 & 7; a.kp = r[i + 2]; a.mt = r[i + 3]; a.sm = r[i + 4]; a.mk = r[i + 5]; a.qu = r[i + 6]; a.dr = r[i + 7]; }
  adopt(a) { for (const p of a.b) { if (p.tx !== undefined) { p.x = cl(p.tx, BR, W0 - BR); p.y = p.ty; p.vx = p.tvx || 0; p.vy = p.tvy || 0; } delete p.tx; p.wt = Math.min(p.wt || 0, .2); a.id = p.i; } a.qt = .4; if (a.tb === 7 && a.tt <= 0) a.tb = 0; }
}
TW.PinG = Pin; O.K = { W0, HH, RA, BR, FL, FR, FA0, FA1, SL, SG, HPM, MR };
const sg = (o, k, d, L2) => '<div class="seg" data-o="' + k + '">' + L2.map((t, i) => '<button data-v="' + i + '" class="' + ((o[k] === undefined ? d : o[k]) === String(i) ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
TW.def({ id: 'pin', n: 'ピンボール対決', sub: '左右のレバーで 玉を はじき返す', cols: ['#6a4be0', '#ffd23f'], orient: 'any', dur: 120, bgm: 'cyber', mapd: MAPS, mapL: '台', cls: Pin, score: v => v + '点',
  opts: o => { if (!o.pt || !'012'.includes(o.pt)) o.pt = '1'; if (!o.pj || !'01'.includes(o.pj)) o.pj = '1'; return '<span>時間</span>' + sg(o, 'pt', '1', ['1分半', '2分', '3分']) + '<span>相手のレバーを短くする おじゃま</span>' + sg(o, 'pj', '1', ['なし', 'あり']); }, inf: o => '<em>' + ['1分半', '2分', '3分'][o.pt === undefined ? 1 : +o.pt] + '</em>' + (o.pj === '0' ? '<em>おじゃまなし</em>' : ''), cupOpt: () => ({ pt: '0', pj: '1' }), pack: o => ({ t: cl(o.pt === undefined ? 1 : +o.pt, 0, 2), j: o.pj === '0' ? 0 : 1 }),
  ctl: (t, m) => m ? [['画面の 左がわ', '左のレバーを ふる'], ['画面の 右がわ', '右のレバーを ふる']] : [['A か ←', '左のレバーを ふる'], ['D か →', '右のレバーを ふる'], ['スペース', '両方の レバー']], pad: () => ['none', null, null] });
})();
