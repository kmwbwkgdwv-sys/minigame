/* ジャンプアスレチック — 移動とジャンプだけで、空中のコースを ゴールまで進む(三人称視点)
 *
 *  コースは「休める台(CP)」と「しかけ(SG の1つ)」を 交互につないで作る。むずかしさ D(0〜3) で、足場の大きさ・すき間・速さ・しかけの数が変わる。
 *  向きは 前(0)・右(1)・左(-1) の3つ。うしろへは曲がらないので、道は重ならない。
 *  しかけの動きは時刻だけで決まるので、全員の画面で同じ位置になる。くずれる床だけは 1人ずつ別(前の人が こわしても 自分の床は残る)。
 */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Kit: K } = TW;
const SP = 5.8, JV = 8.3, GR = 22.5, BR = .36, STEP = .36, Z3 = [0, 0, 0], NO = TW.NOIN, N0 = { r: 0 };
const mod = (a, n) => ((a % n) + n) % n, FW = h => [h, h ? 0 : -1], SD = h => [h ? 0 : 1, h], YAW = h => h * Math.PI / 2;
const DN = ['やさしい', 'ふつう', 'むずかしい', '鬼'];
/* 高さ dy の所まで とぶときの 空中の時間 */
const air = dy => { const q = JV * JV - 2 * GR * dy; return q < 0 ? 0 : (JV + Math.sqrt(q)) / GR; };

/* 空中で T秒に 進む長さ(はじめの速さ v、めざす速さ V) */
const RE = (v, T, V) => V * T + (v - V) * (1 - Math.exp(-6.5 * T)) / 6.5;

/* ---------- コースを組み立てる ---------- */
class Course {
  constructor(o) {
    const r = this.r = U.rng(o.seed), D = this.D = o.D; this.sg = []; this.nodes = []; this.cps = []; this.L = 0; this.x = 0; this.y = 0; this.z = 0; this.hd = 0;
    const HC = this.hc = [2.5, 2.2, 1.9, 1.6][D], L = this.pick(o.pool, o.n); let h = 0, same = 0; this.cp(0, true);
    L.forEach((k, i) => { const turn = i && r() < [.45, .6, .7, .75][D] || same > 1; if (i && turn) { h = h ? 0 : r() < .5 ? 1 : -1; same = 0; } else same++; this.seg(k, h, i); });
    this.goal = this.cps[this.cps.length - 1]; this.goal.goal = 1; this.goal.b.w = this.goal.b.d = 3.4; this.goal.b.k = 'goal';
  }
  /* 同じしかけが続かないように くじを引く */
  pick(pool, n) { const o = []; let bag = []; while (o.length < n) { if (!bag.length) bag = this.r.shuffle(pool.slice()); let i = bag.findIndex(k => k !== o[o.length - 1] && (k !== 'cannon' || (o.length > 1 && o.length < n - 1))); if (i < 0) { bag = []; if (pool.length < 2) o.push(pool[0]); continue; } o.push(bag.splice(i, 1)[0]); } return o; }
  /* 休める台。鬼では 1つおきに だけ やり直しの旗が立つ */
  cp(i, first) { const b = { x: this.x, y: this.y, z: this.z, w: this.hc, d: this.hc, h: .8, k: 'cp', i }, fl = first || this.D < 3 || i % 2 === 0; const c = { x: this.x, y: this.y, z: this.z, b, fl, i, p: this.L, n: this.nodes.length, h: this.hd }; b.cp = c; this.cps.push(c); this.nodes.push({ b, x: 0, z: 0 }); (this.S || (this.S = { bl: [], hz: [], p0: 0, len: 0, h: 0, x: 0, y: 0, z: 0, k: 'st', i: -1 })).bl.push(b); if (first) this.sg.push(this.S); return b; }
  seg(k, h, i) {
    const S = this.S = { k, h, i, x: this.x, y: this.y, z: this.z, p0: this.L, bl: [], hz: [], f: this.hc, u: 0, s: 0, len: 0 }; this.hd = h; this.cps[this.cps.length - 1].h = h; this.sg.push(S); SG[k].call(this, this.D, this.r, S);
    /* しかけの おわりに 台を置く */ const g = [.7, 1.0, 1.4, 1.8][this.D]; S.len = S.f + (S.eg === undefined ? g : S.eg) + this.hc; const p = this.wp(S.es || 0, S.len); this.x = p[0]; this.z = p[1]; this.y = S.y + S.u + (S.eu || 0); this.L += S.len; const b = this.cp(this.cps.length); b.S = S;
  }
  /* しかけの中の座標(横 s, 前 f) → 世界 */
  wp(s, f, S = this.S) { const w = FW(S.h), d = SD(S.h); return [S.x + d[0] * s + w[0] * f, S.z + d[1] * s + w[1] * f]; }
  /* 足場を置く。w=横の半分 d=前後の半分 u=高さ */
  box(s, f, w, d, u, o) { const S = this.S, p = this.wp(s, f), b = Object.assign({ x: p[0], z: p[1], y: S.y + u, w: S.h ? d : w, d: S.h ? w : d, lw: w, ld: d, h: .5, k: '', i: S.bl.length, S, f, s }, o || {}); if (b.ms) { const g = b.ms, sd = SD(S.h), fw = FW(S.h); b.mv = t => { const q = g(t); return [sd[0] * q[0] + fw[0] * q[2], q[1], sd[1] * q[0] + fw[1] * q[2]]; }; } S.bl.push(b); return b; }
  node(b, s = 0, f = 0, o) { const d = SD(this.S.h), w = FW(this.S.h), n = Object.assign({ b, x: d[0] * s + w[0] * f, z: d[1] * s + w[1] * f }, o || {}); this.nodes.push(n); return n; }
  haz(t, s, f, u, o) { const p = this.wp(s, f), z = Object.assign({ t, x: p[0], z: p[1], y: this.S.y + u, S: this.S, s, f }, o || {}); this.S.hz.push(z); return z; }
  /* 前の足場から とどく所に つぎの足場(すき間 g、横ずれ sm まで、高さの差 up) */
  hop(g, w, d, sm, up, o) { const S = this.S, r = this.r; g = Math.min(g, RE(0, air(up + .04), SP) - [1, .75, .5, .3][this.D]); const ns = U.clamp(S.s + r.range(-1, 1) * sm, -2.6, 2.6), lw = S.lw === undefined ? this.hc : S.lw, side = Math.max(0, Math.abs(ns - S.s) - lw - w), gg = Math.max(.35, Math.sqrt(Math.max(.1, g * g - side * side))); S.f += gg + d; S.u += up; S.s = ns; S.lw = w; const b = this.box(ns, S.f, w, d, S.u, o); S.f += d; this.node(b); return b; }
  /* いる所の まわりの足場としかけ */
  near(i, f) { for (let k = Math.max(0, i - 1); k <= Math.min(this.sg.length - 1, i + 1); k++) f(this.sg[k]); }
  off(b, t) { return b.mv ? b.mv(t) : Z3; }
  /* その足場が いま 乗れるか */
  on(b, t, a) { if (b.on && !b.on(t)) return false; if (b.k === 'crum' && a && a.cr) { const c = a.cr.get(b); if (c !== undefined && t > c + b.dl && t < c + b.dl + 2.4) return false; } return true; }
  inside(b, o, x, z, m) { const X = x - b.x - o[0], Z = z - b.z - o[2]; return b.rd ? X * X + Z * Z < (b.rd + m) * (b.rd + m) : Math.abs(X) < b.w + m && Math.abs(Z) < b.d + m; }
  floor(a, x, z, y, t, m = .12) { let g = null; this.near(a.sg, S => { for (const b of S.bl) { const o = this.off(b, t); let Y = b.y + o[1]; if (b.cv) { const s = S.h ? z - b.z : x - b.x; Y -= b.cv - Math.sqrt(Math.max(0, b.cv * b.cv - s * s)); } if (y < Y - STEP || (g && Y <= g.y)) continue; if (!this.inside(b, o, x, z, m) || !this.on(b, t, a)) continue; g = { y: Y, b }; } }); return g; }
  solid(a, t) {
    this.near(a.sg, S => { for (const b of S.bl) { if (b.h < .55 && !b.mv) continue; const o = this.off(b, t), Y = b.y + o[1]; if (a.y >= Y - STEP || a.y + 1.1 < Y - b.h || !this.on(b, t, a)) continue; const X = a.x - b.x - o[0], Z = a.z - b.z - o[2];
      if (b.rd) { const d = Math.hypot(X, Z), m = b.rd + BR * .8; if (d < m && d > .001) { a.x += X / d * (m - d); a.z += Z / d * (m - d); } continue; }
      const w = b.w + BR * .8, d = b.d + BR * .8; if (Math.abs(X) >= w || Math.abs(Z) >= d) continue; if (w - Math.abs(X) < d - Math.abs(Z)) a.x = b.x + o[0] + (X < 0 ? -w : w); else a.z = b.z + o[2] + (Z < 0 ? -d : d); } });
  }
  /* しかけの中で どれだけ進んだか */
  local(S, x, z) { const w = FW(S.h), d = SD(S.h), X = x - S.x, Z = z - S.z; return [X * d[0] + Z * d[1], X * w[0] + Z * w[1]]; }
}

/* ---------- しかけの部品 ---------- */
const P = (D, ...a) => a[D];
const ham = (z, t) => { const q = Math.sin(t * z.w + z.a); return [q * z.A, z.y + .95 + q * q * z.A * .26]; };
const press = (z, t) => { const u = mod(t + z.a, z.T) / z.T; return u < .1 ? u / .1 : u < z.on ? 1 : u < z.on + .2 ? 1 - (u - z.on) / .2 : u > .88 ? -.05 : 0; };
const jet = (z, t) => { const u = mod(t + z.a, z.T) / z.T; return u < z.on ? 1 : u > .84 ? .12 : 0; };
const logs = (z, t) => { const o = []; for (let k = Math.floor((t - z.len / z.v - .3) / z.T); k * z.T <= t; k++) { const f = z.len - z.v * (t - k * z.T); if (f > .1 && f <= z.len) o.push({ f, k, s: Math.min(1, (z.len - f) * 2, f * 2.5) }); } return o; };
const SG = {
  /* とび石 */
  step(D, r) { const n = P(D, 4, 5, 6, 7), w = P(D, 1.3, 1.02, .82, .64); for (let i = 0; i < n; i++) this.hop(P(D, .9, 1.5, 2.1, 2.65) * r.range(.85, 1.1), w, w, P(D, .5, 1.2, 1.8, 2.2), r.range(-.5, 1) * P(D, .15, .45, .7, .9)); },
  /* のぼり段 */
  stair(D, r) { const n = P(D, 4, 5, 6, 7), w = P(D, 1.5, 1.2, .95, .78); for (let i = 0; i < n; i++) this.hop(P(D, .5, .8, 1.05, 1.35), w, P(D, 1, .85, .75, .66), P(D, .3, 1, 1.5, 1.9), P(D, .62, .85, 1.02, 1.14), { h: 1.2 }); },
  /* 動く床(横・前後) */
  move(D, r, S) { const n = P(D, 2, 3, 3, 4), w = P(D, 1.5, 1.25, 1.05, .9), am = P(D, 1.2, 1.8, 2.3, 2.7), om = P(D, .85, 1.1, 1.35, 1.6); for (let i = 0; i < n; i++) { const a = r() * 6, ax = i % 2 && D > 0, A1 = ax ? am * .5 : am, g = P(D, 1, 1.3, 1.6, 1.9) + (ax ? A1 * .9 : 0); S.s = 0; S.lw = 3; this.hop(g, w, w * .9, 0, 0, { k: 'mv', ax, A1, ms: t => ax ? [0, 0, A1 * Math.sin(t * om + a)] : [A1 * Math.sin(t * om + a), 0, 0] }); if (ax) S.f += A1 * .5; } S.s = 0; S.eg = P(D, .9, 1.2, 1.5, 1.8); },
  /* 上下するエレベーター */
  lift(D, r, S) { const n = P(D, 1, 2, 2, 3), w = P(D, 1.6, 1.3, 1.1, .95); for (let i = 0; i < n; i++) { const am = P(D, 1.0, 1.3, 1.6, 1.8), om = P(D, .8, 1, 1.15, 1.35), a = r() * 6; S.lw = 3; S.s = 0; this.hop(P(D, .8, 1.1, 1.4, 1.7), w, w, 0, am - .2, { k: 'lf', am, ms: t => [0, am * Math.sin(t * om + a), 0] }); S.lw = 3; this.hop(P(D, .7, 1, 1.3, 1.6), P(D, 1.4, 1.1, .9, .75), .9, 0, am * .72); } },
  /* 消える床: 2組が かわりばんこ */
  blink(D, r, S) { const n = P(D, 4, 5, 6, 8), w = P(D, 1.35, 1.15, .95, .8), T = P(D, 4.4, 3.8, 3.2, 2.7), a = r() * 6; for (let i = 0; i < n; i++) { const c = i % 2; this.hop(P(D, .6, .95, 1.3, 1.6), w, w, P(D, .3, .8, 1.2, 1.6), 0, { k: 'bk', c, on: t => mod(t + a + c * T / 2, T) < T * .63, lf: t => T * .63 - mod(t + a + c * T / 2, T) }); } },
  /* 乗ると くずれる床 */
  crum(D, r) { const n = P(D, 4, 6, 7, 9), w = P(D, 1.2, 1, .82, .7); for (let i = 0; i < n; i++) this.hop(P(D, .55, .9, 1.35, 1.75), w, w, P(D, .6, 1.2, 1.6, 2), r.range(-.4, .5) * P(D, .1, .4, .6, .8), { k: 'crum', dl: P(D, 1.25, .9, .66, .5) }); },
  /* 回る棒の丸い台 */
  bar(D, r, S) { const n = P(D, 1, 1, 2, 2), R0 = P(D, 3.4, 3.2, 3.1, 2.9); for (let i = 0; i < n; i++) { const d = r() < .5 ? 1 : -1; S.f += P(D, .7, 1, 1.4, 1.8) + R0; S.s = 0; const b = this.box(0, S.f, R0, R0, S.u, { rd: R0, k: 'disc', h: .5 }); this.haz('bar', 0, S.f, S.u, { L: R0 - .15, n: P(D, 1, 2, 2, 3), w: P(D, 1.15, 1.35, 1.65, 1.6) * d, a: r() * 6 }); const sd = r() < .5 ? 1.75 : -1.75; this.node(b, sd * .5, -R0 + .9); this.node(b, sd, 0); this.node(b, sd * .5, R0 - .8); S.f += R0; S.lw = 1.2; } },
  /* 一本橋 + ふりこハンマー */
  beam(D, r, S) { const w = P(D, .62, .46, .36, .29), k = P(D, 2, 2, 3, 3); let s = 0; S.f += .15; for (let i = 0; i < k; i++) { const l = P(D, 2.4, 2.8, 2.7, 3.1), b = this.box(s, S.f + l, w, l + .1, S.u, { k: 'beam' }); this.node(b, 0, -l + .5); const hm = D > 0 && (i || D > 1); if (hm) this.haz('ham', s, S.f + l, S.u, { A: 2.6, w: P(D, 1.5, 1.7, 1.95, 2.2), a: r() * 6 }); this.node(b, 0, l - .4); S.f += l * 2; if (i < k - 1) { const ns = U.clamp(s + (r() < .5 ? 1 : -1) * P(D, 1.6, 2, 2.2, 2.4), -2.4, 2.4), b2 = this.box((s + ns) / 2, S.f + .45, Math.abs(ns - s) / 2 + w, .5, S.u, { k: 'beam', x2: 1 }); this.node(b2, (s - ns) / 2, 0); this.node(b2, (ns - s) / 2, 0); s = ns; S.f += .85; } } S.es = 0; S.s = s; const e = this.box(s / 2, S.f + .55, Math.abs(s) / 2 + .8, .6, S.u, { k: 'beam', x2: 1 }); this.node(e, s / 2, 0); this.node(e, -s / 2, 0); S.f += 1.15; S.eg = P(D, .5, .8, 1.2, 1.6); },
  /* トランポリン */
  tramp(D, r, S) { const n = P(D, 1, 2, 3, 4), q = P(D, 1.15, 1, .9, .8); for (let i = 0; i < n; i++) { const g = i ? P(D, 1.8, 2.3, 2.8, 3.25) : P(D, .5, .8, 1.1, 1.4), up = 0; S.f += g + q; const last = i === n - 1, h = last ? P(D, 1.9, 2.3, 2.7, 3) : P(D, 1, 1.1, 1.3, 1.5), b = this.box(0, S.f, q, q, S.u + up, { rd: q, k: 'tr', h: .4, sp: Math.sqrt(2 * GR * (h + .95)) }); this.node(b); S.f += q; if (last) S.u += h; } S.lw = 2; S.s = 0; this.hop(P(D, .7, .9, 1.2, 1.5), P(D, 1.6, 1.3, 1.1, .95), 1.1, 0, 0, { h: 1.6 }); },
  /* 逆むきのベルトと とびこえる棒 */
  belt(D, r, S) { const n = P(D, 1, 2, 2, 3), l = P(D, 3.2, 3, 3.3, 3.2), w = P(D, 1.7, 1.45, 1.2, 1.05); for (let i = 0; i < n; i++) { S.f += P(D, .6, .9, 1.3, 1.6) + l; const v = -P(D, 1.3, 2, 2.6, 3.1), b = this.box(0, S.f, w, l, S.u, { k: 'belt', vf: v }); this.node(b, 0, -l + .7); const m = D > 0 ? 1 : 0; for (let j = 0; j < m; j++) { const f = S.f + (j - (m - 1) / 2) * 2.6; this.box(0, f, w + .05, .16, S.u + P(D, .5, .52, .62, .7), { k: 'hur', h: P(D, .5, .52, .62, .7), nr: 1 }); } this.node(b, 0, l - .6); S.f += l; S.lw = w; } S.s = 0; },
  /* つるつるの氷 */
  ice(D, r, S) { const n = P(D, 3, 4, 5, 6), w = P(D, 1.75, 1.5, 1.25, 1.08); for (let i = 0; i < n; i++) this.hop(P(D, .8, 1.2, 1.65, 2.05), w, w, P(D, .4, 1, 1.4, 1.7), r.range(-1, .3) * P(D, .1, .3, .5, .6), { k: 'ice', ic: 1 }); },
  /* 細いポール */
  pole(D, r, S) { const n = P(D, 5, 6, 7, 8), q = P(D, .88, .68, .55, .46); for (let i = 0; i < n; i++) { const b = this.hop(P(D, .8, 1.2, 1.6, 2), q, q, P(D, .6, 1.2, 1.6, 2), r.range(-.6, .8) * P(D, .2, .5, .7, .9), { k: 'pole', h: .5 }); b.rd = q; } },
  /* 横から おし出してくるかべ */
  push(D, r, S) { const n = P(D, 2, 3, 3, 4), w = P(D, 1.35, 1.2, 1.05, .95), st = P(D, 3.5, 3.3, 3.1, 3), l = (n * st + .6) / 2; S.f += .1; const b = this.box(0, S.f + l, w, l, S.u, { k: '' }), T = P(D, 3.2, 2.8, 2.4, 2.1), a0 = r() * 6; this.node(b, 0, -l + .5); for (let i = 0; i < n; i++) { const f = S.f + .3 + st * (i + .5); this.haz('push', 0, f, S.u, { sd: i % 2 ? 1 : -1, w, T, a: a0 + i * T * .37, on: .3 }); this.node(b, 0, f - S.f - l + st * .42); } this.node(b, 0, l - .4); S.f += l * 2; S.lw = w; },
  /* 火ふき(テーマによって 水や湯気) */
  jet(D, r, S) { const n = P(D, 2, 3, 4, 5), w = P(D, 1.3, 1.1, .95, .85), st = P(D, 3, 2.9, 2.8, 2.7), l = (n * st + .6) / 2; S.f += .1; const b = this.box(0, S.f + l, w, l, S.u, { k: '' }), T = P(D, 3.2, 2.8, 2.5, 2.2), a0 = r() * 6; this.node(b, 0, -l + .5); for (let i = 0; i < n; i++) { const f = S.f + .3 + st * (i + .5); this.haz('jet', 0, f, S.u, { w, T, a: a0 + i * T * (D > 1 ? .4 : .5), on: P(D, .4, .44, .48, .5) }); this.node(b, 0, f - S.f - l + st * .45); } this.node(b, 0, l - .4); S.f += l * 2; S.lw = w; },
  /* 大きな輪の まわる足場 */
  arm(D, r, S) { const k = P(D, 4, 4, 3, 3), R0 = 3.5, w = P(D, 1.3, 1.1, .95, .84), g = P(D, .6, .9, 1.2, 1.5), om = P(D, .5, .62, .75, .88) * (r() < .5 ? 1 : -1), a = r() * 6; S.f += g + w + R0; const L = []; for (let i = 0; i < k; i++) { const ph = a + i * U.TAU / k; L.push(this.box(0, S.f, w, w, S.u, { k: 'arm', R0, ms: t => [R0 * Math.sin(t * om + ph), 0, -R0 * Math.cos(t * om + ph)] })); } this.haz('axis', 0, S.f, S.u, { R0, k, om, a }); const nd = this.node(L[0]); nd.alt = L; S.f += R0 + w; S.eg = g; S.lw = w; S.s = 0; },
  /* 横風 */
  wind(D, r, S) { const n = P(D, 3, 4, 5, 6), w = P(D, 1.5, 1.2, 1.02, .9), a = r() * 6; for (let i = 0; i < n; i++) this.hop(P(D, .8, 1.15, 1.5, 1.85), w, w, P(D, .3, .8, 1.2, 1.5), 0); S.wind = t => P(D, 1.5, 2.2, 2.8, 3.3) * Math.sin(t * .9 + a); },
  /* 回る丸太 */
  roll(D, r, S) { const n = P(D, 2, 2, 3, 3), l = P(D, 2.2, 2.6, 2.6, 2.9), w = P(D, .95, .8, .68, .6); for (let i = 0; i < n; i++) { S.f += P(D, .6, .9, 1.25, 1.55) + l; const v = P(D, .9, 1.35, 1.8, 2.2) * (i % 2 ? 1 : -1) * (this.hd ? 1 : 1), b = this.box(0, S.f, w, l, S.u, { k: 'roll', vs: v, cv: w * 1.35 }); this.node(b, 0, -l + .5); this.node(b, 0, l - .45); S.f += l; S.lw = w; } S.s = 0; },
  /* ころがってくる丸太を とびこえる */
  log(D, r, S) { const l = P(D, 5.5, 6.5, 7, 8), w = P(D, 1.7, 1.5, 1.3, 1.15); S.f += .1; const b = this.box(0, S.f + l, w, l, S.u, { k: '' }); this.haz('log', 0, S.f, S.u, { w, len: l * 2, v: P(D, 3, 3.8, 4.6, 5.2), T: P(D, 2.7, 2.2, 1.85, 1.55), q: .34 }); this.node(b, 0, -l + .5); this.node(b, 0, 0); this.node(b, 0, l - .4); S.f += l * 2; S.lw = w; },
  /* 大砲: 入ると つぎの台まで とばしてくれる */
  cannon(D, r, S) { S.f += .8 + 1; const b = this.box(0, S.f, 1, 1, S.u, { rd: 1, k: 'can', h: .6 }); this.node(b); S.f += 1; const L = P(D, 11, 13, 15, 17), up = P(D, 1.6, 2.4, 3.2, 4); b.to = { L: L + this.hc, up, T: 1.5 + up * .06 }; S.f += L - (S.eg = 0); S.u += up; }
};

/* ---------- コースの見た目 ---------- */
const MAPS = [
  { n: 'はらっぱの丘', th: 'meadow', pool: ['step', 'stair', 'roll', 'beam', 'tramp', 'move', 'log'], pal: { t: ['#a9df70', '#93cf5b', 3, 1.5], s: '#b98a5c', a: ['#ff7a4a', '#38b6ff'], c: ['#fff3dc', '#ffe08a'] } },
  { n: 'おかしの国', th: 'candy', pool: ['tramp', 'crum', 'pole', 'belt', 'bar', 'step', 'cannon'], pal: { t: ['#fff1da', '#ffd9b0', 1, 1], s: '#c98050', a: ['#ff6fa5', '#5fc9c0'], c: ['#ffffff', '#ffc2da'] } },
  { n: '氷の谷', th: 'snow', pool: ['ice', 'lift', 'blink', 'pole', 'log', 'wind', 'ice'], pal: { t: ['#ffffff', '#dcecfa', 8, 1], s: '#7fb2de', a: ['#ff5f5f', '#3f8fe8'], c: ['#eaf6ff', '#a8daf6'] } },
  { n: 'からくり忍者屋敷', th: 'bamboo', pool: ['push', 'beam', 'crum', 'pole', 'blink', 'bar', 'lift'], pal: { t: ['#d9b98a', '#c9a672', 5, 1.2], s: '#6a4a3a', a: ['#e5352d', '#ffc21a'], c: ['#f3e3c4', '#8a5a3c'] } },
  { n: '大火山', th: 'lava', pool: ['jet', 'move', 'crum', 'push', 'arm', 'stair', 'log'], pal: { t: ['#8a7484', '#6f5e6e', 6, .9], s: '#40343e', a: ['#ff9a2e', '#ff5a3a'], c: ['#cfc0c8', '#5e505e'] } },
  { n: 'そらの神殿', th: 'sky', pool: ['arm', 'blink', 'wind', 'move', 'cannon', 'lift', 'tramp'], pal: { t: ['#fff8e6', '#efe2c8', 6, .9], s: '#b9a6e0', a: ['#ffc93a', '#7fb8ff'], c: ['#ffffff', '#ffd34d'] } },
  { n: '夜のおまつり', th: 'matsuri', pool: ['bar', 'roll', 'push', 'tramp', 'belt', 'arm', 'pole', 'cannon'], pal: { t: ['#d9c6d6', '#bca6ba', 6, .9], s: '#5a4878', a: ['#e5352d', '#ffc21a'], c: ['#fff5e4', '#ff8a5a'] } },
  { n: '毎回ちがうコース', th: 'beach', any: 1, pool: Object.keys(SG), pal: { t: ['#fff0c8', '#f4d79a', 8, 1], s: '#3f9fd0', a: ['#ff7a5a', '#2fb8a8'], c: ['#ffffff', '#ffd98a'] } }
];
const NSEG = [7, 8, 9, 10], DUR = [180, 210, 240, 270], BASE = 5000, LAST = 30;

class Asure extends TW.Game {
  init() {
    const M = this.map, o = this.cfg.opt || {}, D = this.D = U.clamp(+o.d || 0, 0, 3), rs = U.rng(this.cfg.seed + 9); this.th = M.any ? rs.pick(['beach', 'autumn', 'desert', 'space', 'sakura', 'meadow', 'sky']) : M.th; this.pal = M.pal; this.env = K.env(this.th); this.env.fog = [40, 105]; this.noTimer = true; this.timerTxt = ''; this.snap = 5; this.xmax = .22;
    const n = Math.max(3, Math.round(NSEG[D] * [.55, 1, 1.6][o.l === undefined ? 1 : +o.l] || NSEG[D])); this.dur = Math.round(DUR[D] * [.7, 1, 1.5][o.l === undefined ? 1 : +o.l]); this.C = new Course({ seed: M.any ? this.cfg.seed : this.mp * 101 + D * 13 + 7, D, pool: M.pool.filter(k => D > 0 || k !== 'wind'), n });
    Object.assign(this.W, { fn: [0, 0, 0, 0], ft: 0 }); this.rk = [0, 1, 2, 3]; this.yw = YAW(this.C.sg[1].h); const c = this.C.cps[0]; this.vh = 0;
    this.slots.forEach(s => { const a = this.A[s], p = this.spot(c, s); Object.assign(a, { x: p[0], z: p[1], y: c.y, vy: 0, gr: true, fb: c.b, cj: 0, jb: 0, rs: 0, iv: 0, tb: 0, fn: 0, cp: 0, sg: 1, fl: 0, ro: 0, bm: 0, cr: new Map(), can: null, dir: Math.PI - YAW(c.h) }); a.vdir = a.dir; });
    this.cp3 = [c.x, c.y, c.z]; this.fk = 0; this.build(); this.bn = 0;
    this.ui = H.ui('<div class="rbar">' + this.slots.map(s => '<i data-s="' + s + '" style="--c:' + this.col(s) + '"></i>').join('') + '<b></b></div>'); this.mk = [...this.ui.querySelectorAll('.rbar i')];
  }
  spot(c, s) { const i = this.slots.indexOf(s) - (this.slots.length - 1) / 2, d = SD(c.h), k = Math.min(1.15, (c.b.lw || c.b.w) * .52); return [c.x + d[0] * i * k, c.z + d[1] * i * k]; }
  /* 0〜1: コース全体のどこまで来たか */
  prog(a) { const S = this.C.sg[a.sg], q = this.C.local(S, a.x, a.z)[1], v = (S.p0 + U.clamp(q, 0, S.len || 0)) / this.C.L; return a.fn ? 1 : U.clamp(v, 0, .999); }

  /* ---- 動き ---- */
  step(a, inp, h, live) {
    const C = this.C, t = this.simT; a.cj -= h; a.jb -= h; a.iv -= h; if (a.tb > 0) a.tb -= h; if (a.rs > 0) { a.rs -= h; if (a.rs <= 0) this.respawn(a); return; }
    if (a.can) { this.fly(a, h, t); return; }
    if (inp.ap) a.jb = .16; let I = !live || a.tb > 0 ? NO : inp; if (I !== NO && (this.isMe(a.s) || (this.demo && a.s === 0))) { const w = this.iyaw(a, inp), c = Math.cos(w), s = Math.sin(w); I = Object.assign({}, inp, { x: c * inp.x + s * inp.y, y: c * inp.y - s * inp.x }); }
    if (a.fn) { const g = C.goal, p = this.spot(g, a.s); I = { x: U.clamp((p[0] - a.x) * 1.4, -1, 1), y: U.clamp(-(p[1] - a.z) * 1.4, -1, 1) }; }
    const f = a.gr ? a.fb : null, ic = f && f.ic; a.kd = a.gr ? 4 : 1.2; this.walk(a, I, h, SP, a.gr ? (ic ? 2.3 : 13) : 6.5);
    /* 足場といっしょに動く */
    if (f) { if (f.mv) { const p = f.mv(t), q = f.mv(t - h); a.x += p[0] - q[0]; a.z += p[2] - q[2]; a.y += p[1] - q[1]; } if (f.vf) { const w = FW(f.S.h); a.x += w[0] * f.vf * h; a.z += w[1] * f.vf * h; } if (f.vs) { const w = SD(f.S.h); a.x += w[0] * f.vs * h; a.z += w[1] * f.vs * h; } }
    /* 曲がり角で 視点が回りきるまでは、台のはしから 歩いて落ちない(ジャンプは できる) */
    if (f && f.cp && live && this.isMe(a.s) && !this.demo && Math.abs(U.wrap(this.yw - YAW(C.sg[a.sg].h))) > .03) { a.x = U.clamp(a.x, f.x - f.w, f.x + f.w); a.z = U.clamp(a.z, f.z - f.d, f.z + f.d); }
    const S = C.sg[a.sg]; if (S.wind && live) { const l = C.local(S, a.x, a.z)[1]; if (l > C.hc && l < S.len - C.hc) { const w = SD(S.h), v = S.wind(t) * (a.gr ? .55 : 1); a.x += w[0] * v * h; a.z += w[1] * v * h; } }
    if (a.jb > 0 && (a.gr || a.cj > 0) && live && !a.fn && a.tb <= 0) { a.vy = JV; a.gr = false; a.cj = a.jb = 0; if (this.isMe(a.s)) A.play('jump'); }
    const y0 = a.y; a.vy = Math.max(-19, a.vy - GR * h); a.y += a.vy * h; C.solid(a, t);
    const g = C.floor(a, a.x, a.z, Math.max(a.y, y0 - .02), t);
    if (g && a.vy <= 0 && a.y <= g.y + .04) {
      const b = g.b, hard = !a.gr && a.vy < -5; if (hard && this.isMe(a.s)) { FX.dust(a.x, g.y, a.z); FX.dust(a.x, g.y, a.z); } a.y = g.y; a.vy = 0; a.gr = true; a.fb = b; a.cj = .11;
      if (b.k === 'tr' && live) { a.vy = b.sp; a.gr = false; a.cj = 0; a.trb = b; this.emit(a.s, 'sp'); }
      else if (b.k === 'crum' && live) { const q = a.cr.get(b); if (q === undefined || t > q + b.dl + 2.4) { a.cr.set(b, t); if (this.isMe(a.s)) A.play('crack'); } }
      else if (b.k === 'can' && live && !a.fn && Math.hypot(a.x - b.x, a.z - b.z) < .75) { a.can = { b, t: 0, x: a.x, z: a.z, y: b.y }; this.emit(a.s, 'cn'); }
      if (b.cp && b.cp.i > a.cp && live) { const c = b.cp; if (c.fl || c.goal) a.cp = c.i; if (c.goal) { if (!a.fn) { a.fn = U.q(t); this.emit(a.s, 'go', a.fn); } } else if (c.fl) this.emit(a.s, 'cp', c.i); }
    } else { if (a.gr) a.gr = false; a.fb = a.fb && a.cj > 0 ? a.fb : null; }
    /* いまいる しかけの番号。休める台に 乗ったら すぐ つぎの しかけになる(視点も そこで つぎの向きへ回る)。どこから乗っても・どこから出ても 変わりそこねない */
    const fb = a.gr ? a.fb : null; if (fb) a.sg = Math.min(C.sg.length - 1, fb.cp ? fb.cp.i + 1 : fb.S ? fb.S.i + 1 : a.sg);
    if (live && !a.fn) this.hazard(a, t);
    if (a.y < C.cps[a.cp].y - 9 || a.y < Math.min(S.y, S.y + S.u) - 8) { a.rs = .7; a.fl++; this.emit(a.s, 'dr'); }
  }
  /* 指の「上」が 世界の どちらか。ふだんは 視点の向き。
   * 曲がり角で 視点が回っているあいだに、もう つぎの道のほうへ 指をたおしていた人は、その道を まっすぐ進む(回る視点に ひきずられて もどったり 落ちたりしない) */
  iyaw(a, inp) {
    const H1 = YAW(this.C.sg[a.sg].h), y = this.yw; if (this.demo) return y; const m = Math.hypot(inp.x, inp.y), ph = Math.atan2(inp.x, inp.y); if (this.hy === undefined) this.hy = H1;
    if (this.hy !== H1) { const g = Math.sign(U.wrap(H1 - this.hy)) || 1, q = ph * g; this.tn = m > .3 && q > .55 && q < 2.3 ? g : 0; this.hy = H1; }
    if (!this.tn) return y; const q = ph * this.tn, PH = Math.PI / 2, up = Math.abs(U.wrap(H1 - y)) < .12;
    if (m < .25 || q < -.5 || q > 2.4 || (up && q < .6)) { this.tn = 0; return y; }
    return H1 + this.tn * (q < 0 ? q : q > PH ? q - PH : 0) - ph;
  }
  respawn(a) { const c = this.C.cps[a.cp], p = this.spot(c, a.s); Object.assign(a, { x: p[0], z: p[1], y: c.y + 1.6, vy: 0, wx: 0, wz: 0, kx: 0, kz: 0, vx: 0, vz: 0, gr: false, fb: null, rs: 0, tb: 0, iv: 1, can: null, sg: Math.min(this.C.sg.length - 1, c.i + 1), dir: Math.PI - YAW(c.h) }); a.vdir = a.dir; a.cr.clear(); }
  /* 大砲で とんでいるあいだ */
  fly(a, h, t) {
    const c = a.can, b = c.b, S = b.S, q = b.to, w = FW(S.h); c.t += h; const W0 = .55; a.gr = false; a.wx = a.wz = a.kx = a.kz = 0;
    if (c.t < W0) { const k = Math.min(1, c.t / .2); a.x = U.lerp(c.x, b.x, k); a.z = U.lerp(c.z, b.z, k); a.y = b.y - .35 * k; a.vx = a.vy = a.vz = 0; a.dir = Math.PI - YAW(S.h); return; }
    if (!c.go) { c.go = 1; this.emit(a.s, 'bm'); } const u = Math.min(1, (c.t - W0) / q.T), y = b.y + q.up * u + 4 * 4.2 * u * (1 - u), v = q.L / q.T; a.vy = (y - a.y) / h; a.x = b.x + w[0] * q.L * u; a.z = b.z + w[1] * q.L * u; a.vx = w[0] * v; a.vz = w[1] * v; a.y = y; a.dir = Math.PI - YAW(S.h);
    if (u >= 1) { a.can = null; a.vy = -2; a.wx = a.vx * .3; a.wz = a.vz * .3; a.y += .06; }
  }
  /* その場所・その時刻に しかけに当たるか。当たるなら とばされる向き [横, 前, 強さ, 上] を返す */
  hit(z, x, y, zz, t, m = 0) {
    const S = z.S, l = this.C.local(S, x, zz), ds = l[0] - z.s, df = l[1] - z.f, dy = y - z.y;
    if (z.t === 'bar') { const d = Math.hypot(ds, df); if (dy > .62 + m * .4 || dy < -.6 || d > z.L + BR || d < .25) return null; const th = t * z.w + z.a; for (let i = 0; i < z.n; i++) { const a = th + i * U.TAU / z.n, c = Math.cos(a), s = Math.sin(a), al = ds * c + df * s, e = -ds * s + df * c; if (al > .2 && al < z.L + .2 && Math.abs(e) < BR + .17 + m) { const g = Math.sign(z.w); return [-s * g + c * .5, c * g + s * .5, 6.6, 4.4]; } } return null; }
    if (z.t === 'ham') { if (Math.abs(df) > 1 + m) return null; const q = ham(z, t), X = ds - q[0], Y = y + .65 - q[1]; if (Math.hypot(X, Y, df) < .74 + BR + m) return [Math.sign(Math.cos(t * z.w + z.a) * z.w) || 1, .1, 8, 4.6]; return null; }
    if (z.t === 'push') { const e = press(z, t); if (e < .12 || Math.abs(df) > .5 + BR * .8 + m || dy > 1.35 || dy < -.6) return null; const face = z.sd * (z.w + .35 - e * (z.w * 2 + .1)); if ((ds - face) * z.sd > -BR - m) return [-z.sd, 0, 7.5, 3]; return null; }
    if (z.t === 'jet') { if (jet(z, t) < .5 || Math.abs(df) > .42 + BR * .7 + m || Math.abs(ds) > z.w + .3 || dy > 2.3 || dy < -.6) return null; return [0, df < 0 ? -1 : 1, 5, 5.4]; }
    if (z.t === 'log') { if (dy > z.q * 2 - .06 + m * .4 || dy < -.6 || Math.abs(ds) > z.w + .2) return null; for (const o of logs(z, t)) if (Math.abs(l[1] - z.f - o.f) < z.q + BR * .8 + m) return [0, -1, 5.6, 4.2]; return null; }
    return null;
  }
  hazard(a, t) {
    if (a.iv > 0) return; let r = null, S0 = null; this.C.near(a.sg, S => { for (const z of S.hz) { if (r) return; r = this.hit(z, a.x, a.y, a.z, t); if (r) S0 = S; } }); if (!r) return;
    const d = SD(S0.h), w = FW(S0.h), l = Math.hypot(r[0], r[1]) || 1, k = r[2] * [.62, .8, 1, 1][this.D]; a.kx = (d[0] * r[0] + w[0] * r[1]) / l * k; a.kz = (d[1] * r[0] + w[1] * r[1]) / l * k; a.wx *= .2; a.wz *= .2; a.vy = r[3]; a.gr = false; a.tb = .55; a.iv = 1.1; this.emit(a.s, 'hi');
  }
  /* ---- 出来事 ---- */
  close(a) { const m = this.foc(); return Math.hypot(a.x - m.x, a.z - m.z) < 15; }
  on_hi(s) { const a = this.A[s]; FX.hit(a.x, a.y + .8, a.z, '#ffe14a'); if (this.close(a)) A.play('bonk'); if (this.isMe(s)) { R.shake(.2); H.vib(50); } }
  on_sp(s) { const a = this.A[s]; if (this.close(a)) A.play('flip'); FX.ring(a.x, a.y, a.z, 1.3, '#ffffff', .35); }
  on_dr(s) { const a = this.A[s]; if (this.close(a)) A.play('splash'); FX.smoke(a.x, a.y + 1, a.z, 5); if (this.isMe(s)) H.vib(40); }
  on_cn(s) { if (this.close(this.A[s])) A.play('fuse'); } on_bm(s) { const a = this.A[s]; if (this.close(a)) A.play('launch'); FX.explode(a.x, a.y + .8, a.z, .7); }
  on_cp(s, [i]) { const c = this.C.cps[i], a = this.A[s]; a.cp = Math.max(a.cp, i); c.up = c.up || this.simT; if (this.isMe(s)) { A.play('ok'); if (!this.cb) { this.cb = 1; H.banner('ここから やり直せる！', 'good sub', 1100); } FX.pop(c.x, c.y + 2.6, c.z, '✓', '#5fe08a', 1.1); FX.confetti(c.x, c.y + 1.4, c.z, 8, 1.4, 4); } }
  on_go(s, [t]) { const a = this.A[s], n = this.W.fn.filter(v => v).length; a.fn = t; if (this.host && !this.W.fn[s]) { this.W.fn[s] = t; if (!this.W.ft) this.W.ft = t; } FX.confetti(a.x, a.y + 1, a.z, 34, 1.8); A.play(this.isMe(s) ? 'big' : 'coin'); if (this.isMe(s)) H.banner((n + (this.W.fn[s] && !this.host ? 0 : 1)) + '位で ゴール！', 'good', 2200); else H.log(this.nm(s) + ' がゴール！', this.col(s)); }
  hostStep() { const W = this.W; if (this.slots.every(s => W.fn[s])) { if (!this.eT) this.eT = this.simT + 1.8; if (this.simT > this.eT) this.done(); } else if (W.ft && this.simT > W.ft + LAST) this.done(); }
  timeUp() { this.done(); }
  done() { const W = this.W, v = [0, 0, 0, 0]; for (const s of this.slots) v[s] = W.fn[s] ? U.q(BASE - W.fn[s] * 10) : Math.floor(this.prog(this.A[s]) * 99); const ord = this.slots.slice().sort((a, b) => v[b] - v[a]); let T; if (this.team) { T = [0, 0]; ord.forEach((s, i) => { T[this.cfg.tm[s]] += [5, 3, 2, 1][i]; }); } this.finish(v, W.ft ? '1位のタイム ' + W.ft.toFixed(1) + '秒' : 'だれもゴールできなかった！', T); }
  teamSc() { const T = [0, 0]; if (this.simT < 0) return T; this.rk.forEach((s, i) => { if (this.cfg.pl[s]) T[this.cfg.tm[s]] += [5, 3, 2, 1][i]; }); return T; }

  /* ---- CPU ----
   *  道すじの点(nodes)を順にたどる。つぎの足場へは「着くころに そこに足場があるか」を計算してから とぶ。しかけは 少し先まで ためして 安全なほうをえらぶ */
  bot(a, b, h) {
    const C = this.C, t = this.simT, lv = this.lv; if (a.fn || a.rs > 0 || a.can) { b.n = undefined; return {}; }
    if (b.n === undefined || b.fl !== a.fl) { b.n = C.cps[a.cp].n; if (b.fl !== undefined && b.fl !== a.fl) { b.ms = (b.mc === a.cp ? (b.ms || 0) + 1 : 1); b.mc = a.cp; } b.fl = a.fl; b.w = t + U.rr(.1, [.9, .5, .2][lv]); b.er = 0; b.st = t; }
    if (t > (b.et || 0)) { b.et = t + U.rr(1, 2.5); b.er = !this.demo && (b.ms || 0) < 2 && Math.random() < [.2, .08, .02][lv] ? 1 : 0; b.sp = [.84, .92, .97][lv] * U.rr(.95, 1.03); }
    let n = C.nodes[b.n], x = C.nodes[b.n + 1]; if (!x) return {}; const out = (vx, vz, ap) => { const l = Math.hypot(vx, vz), k = l > 1 ? 1 / l : 1, o = { x: vx * k * b.sp, y: -vz * k * b.sp, ap: !!ap }; if (this.demo && a.s === 0) { const c = Math.cos(this.yw), s = Math.sin(this.yw), X = o.x, Y = o.y; o.x = c * X - s * Y; o.y = c * Y + s * X; } return o; };
    if (a.gr) { /* 乗っている足場から いまの番号を なおす */
      for (let k = Math.min(C.nodes.length - 1, b.n + 5); k > b.n; k--) { const q = C.nodes[k]; if ((q.b === a.fb || (q.alt && q.alt.includes(a.fb))) && C.nodes[b.n].b !== a.fb && !(C.nodes[b.n].alt && C.nodes[b.n].alt.includes(a.fb))) { while (k > 0 && C.nodes[k - 1].b === q.b && k - 1 > b.n) k--; b.n = k; b.w = t + (this.demo ? .05 : U.rr(0, [.5, .22, .06][lv])); b.st = t; break; } }
      n = C.nodes[b.n]; x = C.nodes[b.n + 1]; if (!x) return {};
    }
    const oq = (this.slots.indexOf(a.s) - (this.slots.length - 1) / 2) * .5, pos = (q, tt, pb) => { const p = pb || q.b, o = C.off(p, tt), S = p.S || C.sg[Math.min(C.sg.length - 1, a.sg)], v = p.rd || p.k === 'beam' || p.k === 'roll' ? 0 : U.clamp(oq, -Math.max(0, (p.lw || p.w) - .75), Math.max(0, (p.lw || p.w) - .75)), d = SD(S.h); return [p.x + o[0] + q.x + d[0] * v, p.z + o[2] + q.z + d[1] * v, p.y + o[1]]; };
    if (!a.gr && b.ju && t - b.hu < .8) return out(b.ju[0], b.ju[1]); /* 同じ足場の上で とびこえている */
    if (!a.gr) { /* 空中: 着く場所へ向かう */ if (a.trb) { if (x.b === a.trb && C.nodes[b.n + 2]) { b.n++; x = C.nodes[b.n + 1]; b.tb = x; b.tp = null; b.st = t; } a.trb = null; }
      const q = b.tb || x, T = pos(q, t, b.tp), dy = T[2] - a.y, D2 = a.vy * a.vy - 2 * GR * dy, tr = D2 > 0 ? Math.max(.08, (a.vy + Math.sqrt(D2)) / GR) : .3, Q = pos(q, t + tr, b.tp); return out((Q[0] - a.x) / tr / SP * 1.15, (Q[1] - a.z) / tr / SP * 1.15);
    }
    const on = a.fb; if (!on) return {}; /* まだ 足場を しらべていない(はじまった瞬間) */ const cur = pos(n, t, on), fo = C.off(on, t);
    if (x.b === on && !x.alt) { /* 同じ足場の中を歩く */
      const T = pos(x, t), dx = T[0] - a.x, dz = T[1] - a.z, d = Math.hypot(dx, dz); if (d < .4) { b.n++; b.st = t; return out(dx, dz); } return this.safe(a, b, out, dx / d, dz / d, t);
    }
    /* つぎの足場へ とぶ */
    const L = x.alt || [x.b]; let best = null; for (const p of L) { let T = pos(x, t + .45, p); const tf = air(T[2] - a.y); if (!tf) continue; T = pos(x, t + tf, p); const o = C.off(p, t + tf), X = U.clamp(a.x, p.x + o[0] - p.w * .72, p.x + o[0] + p.w * .72), Z = U.clamp(a.z, p.z + o[2] - p.d * .72, p.z + o[2] + p.d * .72), need = Math.hypot(X - a.x, Z - a.z), vp = need > .01 ? (a.wx * (X - a.x) + a.wz * (Z - a.z)) / need : 0, ok = need < RE(vp, tf, SP * b.sp) * .97 && (!p.on || (p.on(t + tf) && p.on(t + tf * .8) && p.on(t + tf + .28))) && T[2] - a.y < 1.3; if (!best || (ok && !best.ok) || (ok === best.ok && need < best.need)) best = { ok, need, p, T, tf }; }
    if (!best) { const T = pos(x, t); return out((cur[0] - a.x), (cur[1] - a.z), t - b.st > 5); }
    const Q = pos(x, t + best.tf, best.p), dx = Q[0] - a.x, dz = Q[1] - a.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, edge = !C.inside(on, fo, a.x + ux * .5, a.z + uz * .5, 0), low = best.T[2] - a.y > .3; const stuck = t - b.st > 6;
    const go = best.ok && (edge || best.need < (low ? 1.9 : 1.2)) && (t > b.w || on.k === 'crum' || on.k === 'tr'); const hz = this.dan(a, a.x, a.y, a.z, t, .1);
    if (go || stuck || (b.er && edge && Math.random() < .03)) { if (this.hop1(a, Q, best.tf, t) || stuck || b.er) { b.tb = x; b.tp = best.p; b.ju = null; if (stuck) b.st = t - 3; return out(ux, uz, true); } }
    if (!best.ok && (on.mv || on.ic || on.vf || on.vs || edge)) { /* 待つ: 足場のまん中(ベルトでは 歩いて ふみとどまる) */ const c = [on.x + fo[0], on.z + fo[2]], w = FW(on.S ? on.S.h : 0), s = SD(on.S ? on.S.h : 0), vf = -(on.vf || 0) / SP, vs = -(on.vs || 0) / SP; let gx = (c[0] - a.x) * 1.2, gz = (c[1] - a.z) * 1.2; if (!on.mv && !on.ic) { gx = (a.x + ux * -.5 - a.x) * .4; gz = -uz * .2; } return out(gx + w[0] * vf + s[0] * vs, gz + w[1] * vf + s[1] * vs); }
    if (edge) { const w = FW(on.S ? on.S.h : 0), s = SD(on.S ? on.S.h : 0); return out(w[0] * -(on.vf || 0) / SP + s[0] * -(on.vs || 0) / SP, w[1] * -(on.vf || 0) / SP + s[1] * -(on.vs || 0) / SP); }
    return this.safe(a, b, out, ux, uz, t);
  }
  dan(a, x, y, z, t, m) { let r = false; this.C.near(a.sg, S => { for (const q of S.hz) if (!r && this.hit(q, x, y, z, t, m)) r = true; }); return r; }
  /* いまの速さから めざす速さ(tx,tz) へ変わりながら u 秒後にいる所。j=とんでいる */
  tra(a, tx, tz, j, u) { const f = a.fb, K = j ? 6.5 : f && f.ic ? 2.3 : 13, e = (1 - Math.exp(-K * u)) / K, w = !j && f && f.S ? FW(f.S.h) : [0, 0], s = !j && f && f.S ? SD(f.S.h) : [0, 0], vf = (f && f.vf) || 0, vs = (f && f.vs) || 0; return [a.x + tx * u + (a.wx - tx) * e + (w[0] * vf + s[0] * vs) * u, a.z + tz * u + (a.wz - tz) * e + (w[1] * vf + s[1] * vs) * u]; }
  /* とんだら しかけに当たらないか */
  hop1(a, Q, tf, t) { const D = .05, e = 1 - Math.exp(-6.5 * D), V = SP * .97; let x = a.x, z = a.z, vx = a.wx, vz = a.wz; for (let u = D; u < tf + .24; u += D) { const tr = Math.max(.08, tf - u + D); let gx = (Q[0] - x) / tr * 1.15, gz = (Q[1] - z) / tr * 1.15; const l = Math.hypot(gx, gz); if (l > V) { gx *= V / l; gz *= V / l; } if (u < tf) { vx += (gx - vx) * e; vz += (gz - vz) * e; x += vx * D; z += vz * D; } const y = u > tf - .02 ? Q[2] : a.y + JV * u - GR * u * u / 2; if (this.dan(a, x, y, z, t + u, .12)) return false; } return true; }
  /* 火・かべ・ハンマーの とどかない所か */
  pkt(a, x, z) { let ok = true; this.C.near(a.sg, S => { const l = S.hz.length ? this.C.local(S, x, z) : null; for (const q of S.hz) { const r = { jet: .79, push: .92, ham: 1.12 }[q.t]; if (r && Math.abs(l[1] - q.f) < r && Math.abs(l[0] - q.s) < 3.2) ok = false; } }); return ok; }
  safe(a, b, out, ux, uz, t) {
    const C = this.C, on = a.fb, S = on.S, w = FW(S ? S.h : 0), s = SD(S ? S.h : 0), cx = w[0] * -(on.vf || 0) / SP + s[0] * -(on.vs || 0) / SP, cz = w[1] * -(on.vf || 0) / SP + s[1] * -(on.vs || 0) / SP, V = SP * b.sp; if (b.er) return out(ux + cx, uz + cz);
    const sim = (k, j) => { for (let u = .04; u < (j ? .86 : .8); u += .07) { const y = j ? Math.max(0, JV * u - GR * u * u / 2) : 0, q = this.tra(a, ux * k * V + (j ? 0 : cx * SP), uz * k * V + (j ? 0 : cz * SP), j, u); if (this.dan(a, q[0], a.y + y, q[1], t + u, .1)) return u; } return 9; };
    /* 前に とびこえる棒があるか */ if (S) for (const q of S.bl) if (q.k === 'hur') { const l = C.local(S, a.x, a.z)[1]; if (q.f > l && q.f - l < 1.05) { b.hu = t; b.ju = [ux, uz]; return out(ux + cx, uz + cz, true); } }
    const g = sim(1, 0); if (g > 8) return out(ux + cx, uz + cz);
    /* つぎの 安全なすき間まで 間に合うなら 進む */ for (let u = .1; u < g - .05; u += .07) { const q = this.tra(a, (ux + cx) * V, (uz + cz) * V, 0, u); if (this.pkt(a, q[0], q[1]) && this.pkt(a, q[0] + ux * .42, q[1] + uz * .42)) return out(ux + cx, uz + cz); }
    const st = sim(0, 0);
    /* 回る棒と丸太は とんでよける */ let low = false; C.near(a.sg, q => { for (const z of q.hz) if ((z.t === 'bar' || z.t === 'log') && Math.hypot(z.x - a.x, z.z - a.z) < (z.L || z.len || 0) + 1) low = true; });
    if (low) { if (g > .3 && st > .3) return g > .42 ? out(ux + cx, uz + cz) : out(ux * .3 + cx, uz * .3 + cz); for (const k of [1, .5, 0, -.5]) { const q = this.tra(a, ux * k * V, uz * k * V, 1, .738); if (sim(k, 1) > 8 && C.inside(on, C.off(on, t + .738), q[0], q[1], -.12)) { b.hu = t; b.ju = [ux * k, uz * k]; return out(ux * k, uz * k, true); } } }
    if (st > .5) return out(cx * .95, cz * .95); const bk = sim(-1, 0); if (bk > st + .1 && C.inside(on, C.off(on, t), a.x - ux * .6, a.z - uz * .6, 0)) return out(-ux + cx, -uz + cz); if (g > st) return out(ux + cx, uz + cz); if (low) { b.hu = t; b.ju = [0, 0]; return out(0, 0, true); } return out(cx, cz);
  }
  packX(a) { return [(a.gr ? 1 : 0) | (a.tb > 0 ? 2 : 0) | (a.rs > 0 ? 4 : 0) | (a.can ? 8 : 0), a.sg, a.cp, a.fn || 0]; }
  unpackX(a, r, i) { const f = r[i]; a.gr = !!(f & 1); a.tb = f & 2 ? .2 : 0; a.rs = f & 4 ? .2 : 0; a.cn2 = !!(f & 8); a.sg = U.clamp(r[i + 1] | 0, 0, this.C.sg.length - 1); a.cp = U.clamp(r[i + 2] | 0, 0, this.C.cps.length - 1); a.fn = r[i + 3]; }
  adopt(a) { a.can = null; a.cr = new Map(); a.fb = null; if (a.rs <= 0 && !a.gr) a.vy = 0; }
}
TW.Asure = Asure; Asure.SG = SG; Asure.Course = Course; Asure.K = { ham, press, jet, logs, SP, JV, GR, FW, SD, YAW, MAPS, DN, BASE, LAST };
TW.def({ id: 'asure', n: 'ジャンプ\u200bアスレチック', sub: 'ジャンプだけで ゴールへ', cols: ['#35c46a', '#fff2b0'], orient: 'land', dur: 200, bgm: 'dash', mapd: MAPS, mapL: 'コース', cls: Asure, score: v => v >= 1000 ? ((BASE - v) / 10).toFixed(1) + '秒' : v + '%まで',
  opts: o => { if (!'0123'.includes(o.ad) || !o.ad) o.ad = '1'; if (!'012'.includes(o.al) || !o.al) o.al = '1'; const sg = (k, L) => '<div class="seg" data-o="' + k + '">' + L.map((t, i) => '<button data-v="' + i + '" class="' + (o[k] === String(i) ? 'on' : '') + '">' + t + '</button>').join('') + '</div>'; return '<span>むずかしさ</span>' + sg('ad', DN) + '<span>長さ</span>' + sg('al', ['みじかい', 'ふつう', 'ながい']); },
  inf: o => '<em>むずかしさ ' + DN[+o.ad || 0] + '</em><em>長さ ' + ['みじかい', 'ふつう', 'ながい'][o.al === undefined ? 1 : +o.al] + '</em>', cupOpt: c => ({ ad: ['1', '0', '1', '2'][(c && (c.sg ? c.t : c.i) || 0) % 4], al: '0' }), /* 大会・すごろくの中では 短いコース */ pack: o => ({ d: U.clamp(o.ad === undefined ? 1 : +o.ad, 0, 3), l: U.clamp(o.al === undefined ? 1 : +o.al, 0, 2) }),
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', '走る'], [m ? 'A' : 'スペース', 'ジャンプ', 'A']], pad: () => ['stick', 'ジャンプ', null] });
})();
