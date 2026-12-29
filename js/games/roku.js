/* roku.js — 六角くずし。六角の床が 6段。のった床は くずれて 落ちる。いちばん下から 落ちたら おしまい。さいごまで のこった人の 勝ち
 *
 *  ・床の番号 = 段×91 + マス。cr[番号] = ヒビの数(0〜3)、tr[番号] = ぬける時こく(まだなら 1e9)
 *  ・ふむたびに ヒビが 1つ ふえる。のったままでも IV秒ごとに ふえる。3つめが 入ると、DL秒で こなごなに なって 落ちる
 *  ・自分が つけた ヒビは 自分の端末が その場で きめて、packX の tq(さいごの 14こ)と 通し番号 tn で 知らせる。リーダーは W.g(1床=2ビット)と
 *    W.q(だれの 何番までを 数えたか)を 配る。ほかの端末は「W.g ＋ まだ 数えられていない ぶん」で 数えるので、2重に 数えたり ずれたりしない
 *  ・T1 秒からは、床が ひとりでに くずれていく(どの端末でも 同じ順番)。だから かならず 決着がつく
 *  ・外がわに 見えない壁は ない。はしから とびだすと 落ちながら 下の段の はしへ よっていく。いちばん下の段だけは そのまま アウト */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Layout: L, Kit: K } = TW, at = R.at, cl = U.clamp, sm = U.smooth, TAU = U.TAU, N0 = { r: 0 };
const S = 1.04, SX = S * Math.sqrt(3), SZ = S * 1.5, NR = 5, LY = 6, LH = 4.5, T1 = 90, DUR = 150, B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/* 1段の マス [q, r, x, z] と、となりの番号 */
const C = [], IX = {}; for (let r = -NR; r <= NR; r++) for (let q = -NR; q <= NR; q++) if (Math.abs(q + r) <= NR) { IX[q + ',' + r] = C.length; C.push([q, r, SX * (q + r / 2), SZ * r]); }
const NC = C.length, D6 = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]], NB = C.map(c => D6.map(d => IX[(c[0] + d[0]) + ',' + (c[1] + d[1])]).map(i => i === undefined ? -1 : i)), rad = i => Math.max(Math.abs(C[i][0]), Math.abs(C[i][1]), Math.abs(C[i][0] + C[i][1]));
/* となりの となり(ジャンプで とどく所) */ const N2 = C.map((c, i) => C.map((e, j) => j).filter(j => { const a = C[j][0] - c[0], b = C[j][1] - c[1], d = Math.max(Math.abs(a), Math.abs(b), Math.abs(a + b)); return d === 2; }));
/* 場所 → マス(まわりなら -1) */
const cell = (x, z) => { const r = z / SZ, q = x / SX - r / 2, s = -q - r; let a = Math.round(q), b = Math.round(r); const c = Math.round(s), da = Math.abs(a - q), db = Math.abs(b - r), dc = Math.abs(c - s); if (da > db && da > dc) a = -b - c; else if (db > dc) b = -a - c; const i = IX[a + ',' + b]; return i === undefined ? -1 : i; };
/* マップ。has(段, マス, 乱数)=その床が あるか  col=段の色  gr=重さ jv=ジャンプ sl=すべる met=火の玉 ck=ヒビの色(光る) */
const MAPS = [
  { n: '空の お祭り', th: 'matsuri', col: ['#ff6a5a', '#ffb02e', '#ffe14a', '#5fd38a', '#4aa8ff', '#a97bff'], has: () => true, d: 'きほんの 6段' },
  { n: 'さくらの 輪', th: 'sakura', col: ['#ff8fbf', '#8fd06a', '#ffd25a', '#7cc6ff', '#c79bff', '#ff9a6a'], has: (k, i) => k % 2 ? rad(i) > 1 : rad(i) < 5 || (C[i][0] + C[i][1] * 2 + 20) % 3 > 0, d: 'まん中に あなが あいた段が ある' },
  { n: 'お菓子の 花', th: 'candy', col: ['#c98a52', '#ffd9a0', '#ff9ac0', '#8a5230', '#9fe0d0', '#fff1c9'], has: (k, i) => { const r = rad(i), a = Math.atan2(C[i][3], C[i][2]) + k * .5; return r < 3 || Math.cos(a * 3) > (r < 4 ? -.75 : -.2); }, d: '花の形。はしは せまい' },
  { n: '氷の 塔', th: 'snow', col: ['#eef8ff', '#8fd0ff', '#5f8fe8', '#b5ece0', '#8a84ea', '#3f7fd0'], sl: 3.2, has: () => true, d: '床が つるつる すべる' },
  { n: '火の 山', th: 'lava', col: ['#8a7f92', '#c9552c', '#5f4e66', '#ff8a2e', '#8a3f3f', '#ffc23a'], met: 1, ck: '#ffb23e', has: () => true, d: '火の玉が ふってきて 床を こわす' },
  { n: 'ふわふわ 宇宙', th: 'space', col: ['#7ad9ff', '#5a8cff', '#8a6bff', '#d07bff', '#ff7bd0', '#ffd23f'], gr: 15.5, jv: 7.6, has: (k, i, r) => r() > .1 || rad(i) < 2, d: 'ふわっと 遠くまで とべる。ところどころ あなが ある' }
];
/* CN=こわれるまでの ヒビの数  DL=3つめの ヒビから ぬけるまで  IV0=のったままの ときに つぎの ヒビが 入るまで(だんだん 短くなる) */
const CN = 3, DL = .38, IV0 = t => U.lerp(.44, .18, cl((t - 15) / 60, 0, 1)), Y = k => -k * LH;

/* ---------- 床の形 ---------- すきまなく ならぶ向きの 六角の板・かけら・ヒビ */
const G = R.G, HP = (r, o = .5) => [...Array(6)].map((_, k) => { const a = (k + o) / 6 * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; });
const join = (...L2) => { const g = { p: [], n: [], i: [] }; for (const [q, y0, h] of L2) { const b = g.p.length / 3; for (let i = 0; i < q.p.length; i += 3) g.p.push(q.p[i], y0 + q.p[i + 1] * h, q.p[i + 2]); g.n.push(...q.n); g.i.push(...q.i.map(v => v + b)); } return g; };
R.defMesh('rkh', join([G.loft(HP(1), HP(1)), 0, .8], [G.loft(HP(1), HP(.92)), .8, .2]));
/* 6つに われた かけらの 1つ(まん中の かどが 原点) */ R.defMesh('rkw', G.extrude([[0, 0], HP(1)[0], HP(1)[1]]));
/* ヒビ: まん中から 外へ のびる ぎざぎざの線と 枝。n=本数 l=長さ w=太さ */
const crk = (seed, n, l0, l1, w, sub) => {
  const r = U.rng(seed), g = { p: [], n: [], i: [] }, inside = p => { let m = 0; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; m = Math.max(m, p[0] * Math.cos(a) + p[1] * Math.sin(a)); } const L1 = .92 * Math.cos(Math.PI / 6); return m > L1 ? [p[0] * L1 / m, p[1] * L1 / m] : p; };
  const line = (x, z, a, len, w0) => { const P2 = [[x, z]], st = 5, sg = r() < .5 ? 1 : -1; let b = a; for (let i = 0; i < st; i++) { b = a + (i % 2 ? sg : -sg) * (.25 + r() * .5); x += Math.cos(b) * len / st; z += Math.sin(b) * len / st; P2.push(inside([x, z])); } P2.forEach((p, i) => { const q = P2[Math.max(0, i - 1)], e = P2[Math.min(st, i + 1)], dx = e[0] - q[0], dz = e[1] - q[1], d = Math.hypot(dx, dz) || 1, v = w0 * (1 - i / st * .78) * .5; g.p.push(p[0] - dz / d * v, 0, p[1] + dx / d * v, p[0] + dz / d * v, 0, p[1] - dx / d * v); g.n.push(0, 1, 0, 0, 1, 0); const k = g.p.length / 3; if (i) g.i.push(k - 4, k - 3, k - 2, k - 2, k - 3, k - 1); }); return P2; };
  const a0 = r() * TAU, cx = (r() - .5) * .24, cz = (r() - .5) * .24; for (let k = 0; k < n; k++) { const a = a0 + (k + (r() - .5) * .5) / n * TAU, P2 = line(cx, cz, a, U.lerp(l0, l1, r()), w); if (r() < sub) { const p = P2[1 + (r() < .5 ? 1 : 0)]; line(p[0], p[1], a + (r() < .5 ? 1 : -1) * (.7 + r() * .5), U.lerp(.28, .5, r()), w * .7); } } return g;
};
/* ヒビと ヒビを つなぐ 線(クモの巣のように) */ const web = (seed, n, rr, w) => { const r = U.rng(seed), g = { p: [], n: [], i: [] }, P2 = []; for (let k = 0; k < n; k++) { const a = k / n * TAU + (r() - .5) * .4, d = rr * (.8 + r() * .45); P2.push([Math.cos(a) * d, Math.sin(a) * d]); } for (let k = 0; k < n; k++) { if (r() < .22) continue; const p = P2[k], q = P2[(k + 1) % n], dx = q[0] - p[0], dz = q[1] - p[1], d = Math.hypot(dx, dz), u = -dz / d * w / 2, v = dx / d * w / 2, b = g.p.length / 3; g.p.push(p[0] + u, 0, p[1] + v, p[0] - u, 0, p[1] - v, q[0] + u * .4, 0, q[1] + v * .4, q[0] - u * .4, 0, q[1] - v * .4); for (let i = 0; i < 4; i++) g.n.push(0, 1, 0); g.i.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } return g; };
for (let v = 0; v < 3; v++) { R.defMesh('rk1' + v, crk(11 + v * 7, 5, .45, .95, .085, .3)); R.defMesh('rk2' + v, join([crk(11 + v * 7, 7, .95, 1.3, .12, .5), 0, 1], [web(5 + v * 9, 7, .5, .07), 0, 1])); }

class Roku extends TW.Game {
  init() {
    const M = this.map, r = U.rng(this.cfg.seed ^ 0x3a71); this.env = K.env(M.th); this.env.fog = [30, 76]; this.env.sh = [0, 0, 0, 15]; this.snap = 7; this.xmax = .25; this.GR = M.gr || 24; this.JV = M.jv || 8.1; /* 2人だけの 勝負は 床の へりが おそいので、くずれるのを 早める */ this.q = this.slots.length < 3 ? 1.65 : 1; this.T1 = T1 / this.q; this.dur = DUR / this.q;
    this.tr = new Float64Array(NC * LY).fill(1e9); this.cr = new Uint8Array(NC * LY); this.ct = new Float64Array(NC * LY).fill(-9); this.on = new Uint8Array(NC * LY); this.lk = new Uint8Array(NC * LY); this.lg = [[], [], [], []]; for (let k = 0; k < LY; k++) for (let i = 0; i < NC; i++) { const n = k * NC + i; this.on[n] = M.has(k, i, r) || k === LY - 1 ? 1 : 0; /* いちばん下は いつも ぜんぶ ある */ }
    /* ひとりでに くずれる順番: 上の段から、まぜて */ this.au = []; for (let k = 0; k < LY; k++) for (let i = 0; i < NC; i++) if (this.on[k * NC + i]) this.au.push([k * 26 + r() * 60, k * NC + i]); this.au.sort((a, b) => a[0] - b[0]); this.au = this.au.map(q => q[1]); this.ai = 0;
    Object.assign(this.W, { out: [0, 0, 0, 0], g: '', q: [0, 0, 0, 0], mt: null, mi: 0 }); this.nm0 = 5; const n = this.slots.length, a0 = r() * TAU; this.slots.forEach((s, i) => { const a = this.A[s], an = a0 + i / n * TAU, c = cell(Math.cos(an) * 6, Math.sin(an) * 6), p = C[c < 0 || !this.on[c] ? cell(0, 0) : c]; Object.assign(a, { x: p[2], z: p[3], y: 0, vy: 0, dir: Math.atan2(-p[2], -p[3]), gr: true, cj: 0, jb: 0, dv: 0, rc: 0, dc: 0, ot: 0, k: 0, tq: [], tn: 0, fn: -1, ft: 0, ln: -1, lt: 0 }); a.vdir = a.dir; }); this.gT = 0; this.cx = 0; this.cy = 0; this.cz = 0; this.st = R.makeStatic(() => this.back()); this.ui = H.ui('<div class="rkt">' + [...Array(LY)].map((_, k) => '<div><i style="--c:' + M.col[k] + '"></i><span></span></div>').join('') + '</div>'); this.uR = [...this.ui.querySelectorAll('.rkt>div')]; this.kk = {};
  }
  /* ---------- 床 ---------- */
  iv(t) { return IV0(t * this.q) + (this.map.sl ? .1 : 0); }
  up(n, t) { return !!this.on[n] && this.tr[n] > t; }
  /* のこりの じょうぶさ 0〜1 */
  hp(n, t) { return !this.on[n] || this.tr[n] <= t ? 0 : (CN - this.cr[n]) / CN; }
  /* ヒビを 1つ ふやす */
  crk(n, t) { if (n < 0 || !this.on[n] || this.cr[n] >= CN) return; const c = ++this.cr[n]; this.ct[n] = Math.max(this.ct[n], t); if (c >= CN) this.tr[n] = this.ct[n] + DL + (this.map.sl ? .12 : 0); this.chip(n, c); }
  /* a が ふんだ(自分の端末で うごかしている人だけ)。記録に のこして みんなに 知らせる */
  hit(n, t, a) { if (n < 0 || !this.on[n] || this.cr[n] >= CN) return; a.tq.push([n, t]); if (a.tq.length > 14) a.tq.shift(); this.note(a.s, ++a.tn, n, t); this.crk(n, t); if (this.isMe(a.s)) A.at('crack', [0, .32, .55, .9][this.cr[n]]); }
  note(s, i, n, t) { if (this.host) return; const q = this.lg[s]; q.push([i, n, t]); if (q.length > 60) q.shift(); }
  /* いっぺんに こわす。w秒後に ぬける */
  brk(n, t, w) { if (n < 0 || !this.on[n] || this.tr[n] <= t + w) return; if (this.cr[n] < CN) { this.cr[n] = CN; this.ct[n] = t; } this.lk[n] = 1; this.tr[n] = t + w; }
  /* ヒビが 入った ときの かけら */
  chip(n, c) { const k = Math.floor(n / NC), q = C[n - k * NC], f = this.W.ov || this.t < 0 ? null : this.foc(); if (!f || k < f.k - (f.gr ? 0 : 1) || k > f.k + 1) return; FX.burst(q[2], Y(k) + .1, q[3], [0, 3, 5, 9][c], { col: [this.map.col[k], this.map.ck || '#ffffff'], sp: 1.6 + c * .5, s: .1 + c * .03, life: .45 }); }
  /* 足もとの床。はしに 少し かかっていれば のれる */
  gnd(x, z, k, t) { if (k < 0 || k >= LY) return -1; for (const [a, b] of [[0, 0], [.26, 0], [-.26, 0], [0, .26], [0, -.26]]) { const i = cell(x + a, z + b); if (i >= 0 && this.up(k * NC + i, t)) return k * NC + i; } return -1; }
  /* ---------- 動き ---------- */
  step(a, inp, h, live) {
    const t = this.simT; a.dc -= h; a.cj -= h; a.jb -= h; a.rc -= h; if (a.ot) { a.vx = a.vy = a.vz = 0; return; } if (!live) { a.vx = a.vz = a.wx = a.wz = 0; if (this.W.ov) this.fall(a, h, t); return; }
    const lie = a.dv > 0 || a.rc > 0, sl = this.map.sl; a.kd = a.gr ? 6 : 1; this.walk(a, lie ? { x: 0, y: 0 } : inp, h, 5.1, lie ? 2 : a.gr ? sl || 13 : 5); if (a.dv > 0) a.dv -= h;
    if (inp.ap && !lie) a.jb = .13; if (a.jb > 0 && (a.gr || a.cj > 0)) { a.vy = this.JV; a.gr = false; a.jb = a.cj = 0; if (this.isMe(a.s)) A.play('jump'); }
    if (inp.bp && a.dc <= 0 && !lie) { /* とびこむ: 前へ 大きく。着地すると 少し 起き上がれない */ a.dc = 1.3; a.dv = .5; const u = Math.sin(a.dir), v = Math.cos(a.dir); a.kx = u * 6.4; a.kz = v * 6.4; a.vy = Math.max(a.vy, 4.4); a.gr = false; a.cj = 0; this.emit(a.s, 'dv'); }
    this.apart(a, .46, b => !b.ot && Math.abs(b.y - a.y) < 1.2); if (!a.gr) this.side(a, h, t); this.fall(a, h, t);
  }
  /* 外がわへ とびだした とき: 風が 弱く おしかえす(遠くへは 行かない)。自分の段より 下まで 落ちたら、つぎの段の いちばん近い床へ、着く時に ちょうど のるように よっていく。
     いちばん下の段から とびだしたら よる所が ないので そのまま 落ちる */
  side(a, h, t) {
    const r = a.z / SZ, q = a.x / SX - r / 2, m = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); if (m < NR + .42) return; const d = Math.hypot(a.x, a.z) || 1, u = a.x / d, v = a.z / d, f = Math.exp(-h * 14); for (const [i, j] of [['wx', 'wz'], ['kx', 'kz']]) { const o = a[i] * u + a[j] * v; if (o > 0) { a[i] -= u * o * (1 - f); a[j] -= v * o * (1 - f); } }
    const kn = Math.max(0, Math.ceil(-a.y / LH - .02)); if (a.y > Y(a.k) - .15 || kn >= LY) return; let bi = -1, bd = 4.2; for (let i = 0; i < NC; i++) { if (!this.up(kn * NC + i, t + .4)) continue; const e = Math.hypot(C[i][2] - a.x, C[i][3] - a.z); if (e < bd) { bd = e; bi = i; } } if (bi < 0) return;
    const e = Math.max(.001, bd), k = Math.max(0, e - .8) / e, T = (a.vy + Math.sqrt(Math.max(0, a.vy * a.vy + 2 * this.GR * (a.y - Y(kn))))) / this.GR, w = Math.min(1, h / Math.max(h, T - .06), k ? 7 * h / (e * k) : 0); a.x += (C[bi][2] - a.x) * k * w; a.z += (C[bi][3] - a.z) * k * w;
  }
  fall(a, h, t) {
    const y0 = a.y; a.vy = Math.max(-20, a.vy - this.GR * h); a.y += a.vy * h; if (a.vy <= 0) { const k = Math.round(-Math.min(y0, 0) / LH), kk = [k, k + 1]; let ok = false; for (const q of kk) { const yk = Y(q); if (y0 < yk - .06 || a.y > yk + .02) continue; const n = this.gnd(a.x, a.z, q, t); if (n < 0) continue; if (!a.gr && a.vy < -6) { FX.dust(a.x, yk, a.z); if (this.isMe(a.s)) A.at('bonk', .5); } if (a.k !== q) { a.k = q; if (this.isMe(a.s) && q === LY - 1 && this.live()) H.banner('いちばん下！ もう あとがない', 'bad', 1600); } a.y = yk; a.vy = 0; if (!a.gr && a.dv > 0) { a.dv = 0; a.rc = .34; } a.gr = true; a.cj = .09; ok = true; if (this.live()) this.foot(a, n, t); break; } if (!ok) a.gr = false; } else a.gr = false; if (!a.gr && a.fn >= 0) { a.ln = a.fn; a.lt = t; a.fn = -1; }
    if (a.y < Y(LY - 1) - 7 && !a.ot && this.live()) { a.ot = 1; this.emit(a.s, 'ot'); }
  }
  /* 足もとの 床が かわったら ヒビ 1つ。のったままなら iv秒ごとに 1つ。さかい目を 行ったり来たり しただけでは ふえない */
  foot(a, n, t) { if (n !== a.fn) { const back = n === a.ln && t - a.lt < .3; if (a.fn >= 0) { a.ln = a.fn; a.lt = t; } a.fn = n; if (back) return; a.ft = t; this.hit(n, t, a); } else if (t - a.ft >= this.iv(t)) { a.ft = t; this.hit(n, t, a); } }
  on_dv(s) { const a = this.A[s]; A.at('whoosh', this.isMe(s) ? .8 : .4); FX.dust(a.x, a.y, a.z); }
  on_ot(s) { const a = this.A[s]; a.ot = 1; if (this.host && !this.W.out[s] && this.live()) { this.W.out[s] = U.q(this.simT); this.hemit('out', s, U.q(a.x), U.q(a.z)); this.ck(); } }
  hon_out([s, x, z]) { const a = this.A[s]; a.ot = 1; A.play('drop'); FX.burst(x, Y(LY - 1) - 5, z, 22, { col: [this.col(s), '#ffffff'], sp: 7, s: .3, life: .8 }); H.log(this.nm(s) + ' が 落ちた！', this.col(s)); if (this.isMe(s)) { H.banner('落ちちゃった…', 'bad', 1500); H.vib(140); } const n = this.slots.filter(k => !this.A[k].ot).length; if (n === 2 && !this.team && !this.W.ov) H.banner('のこり 2人！', 'sub', 1500); }
  alive() { return this.slots.filter(s => !this.W.out[s]); }
  /* 決着: 1人(1チーム)だけに なったとき */
  ck() { const L2 = this.alive(); if (this.W.ov || L2.length > 1 && !(this.team && L2.every(s => this.same(s, L2[0])))) return; this.end1(); }
  end1() { const W = this.W, v = [0, 0, 0, 0]; for (const s of this.slots) v[s] = W.out[s] || U.q(this.simT + 1); let T; if (this.team) { T = [0, 0]; for (const s of this.slots) T[this.cfg.tm[s]] = Math.max(T[this.cfg.tm[s]], v[s]); } this.finish(v, '', T); }
  timeUp() { this.end1(); }
  /* ---------- リーダー ---------- */
  hostStep(h) {
    const W = this.W, t = this.simT; this.gT -= h; if (this.gT <= 0) { this.gT = .3; let s = ''; for (let i = 0; i < NC * LY; i += 3) { let b = 0; for (let j = 0; j < 3; j++) if (i + j < NC * LY) b |= this.cr[i + j] << j * 2; s += B64[b]; } W.g = s; W.q = this.A.map(a => a ? a.tn : 0); }
    if (this.map.met && t > this.nm0 && t < this.T1 + 20) { this.nm0 = t + U.lerp(4.4, 2.6, cl(t * this.q / 80, 0, 1)) * U.rr(.8, 1.2); const L2 = this.alive(); if (L2.length) { const a = this.A[U.pick(L2)], c = cell(a.x + U.rr(-3.4, 3.4), a.z + U.rr(-3.4, 3.4)); if (c >= 0) W.mt = [c, cl(Math.round(-a.y / LH), 0, LY - 1), U.q(t + 1.35), ++W.mi]; } }
  }
  onW(o, w) {
    if (w.g && (w.g !== this.gz || String(w.q) !== this.qz)) { const t = this.simT, one = !this.gz; this.gz = w.g; this.qz = String(w.q); const b = this.bs || (this.bs = new Uint8Array(NC * LY + 3)); for (let i = 0; i < NC * LY; i += 3) { const v = B64.indexOf(w.g[i / 3]); b[i] = v & 3; b[i + 1] = v >> 2 & 3; b[i + 2] = v >> 4 & 3; }
      /* まだ 数えられていない ぶんを 足す */ this.slots.forEach(s => { const a = this.A[s]; if (a.tn < w.q[s]) { a.tn = w.q[s]; if (a.mine) a.tq = []; } this.lg[s] = this.lg[s].filter(e => e[0] > w.q[s]); for (const e of this.lg[s]) if (b[e[1]] < CN) b[e[1]]++; });
      for (let n = 0; n < NC * LY; n++) { const c = b[n]; if (!this.on[n] || c === this.cr[n] || this.lk[n]) continue; if (c >= CN) { this.tr[n] = one ? t - 9 : Math.min(this.tr[n], t + .12); this.ct[n] = t; } else if (this.cr[n] >= CN) this.tr[n] = 1e9; else if (c > this.cr[n]) this.ct[n] = t; this.cr[n] = c; } }
    for (const s of this.slots) if (w.out[s]) this.A[s].ot = 1;
  }
  local(h, live) {
    const t = this.simT, W = this.W; while (this.ai < this.au.length && t > this.T1 + this.ai * (this.dur - 4 - this.T1) / this.au.length) { this.brk(this.au[this.ai++], t, .75); }
    if (live && !this.wn && t > this.T1 - 3) { this.wn = 1; H.banner('床が どんどん くずれるよ！', 'bad', 1800); A.play('siren'); }
    /* 火の玉が 落ちた */ const m = W.mt; if (m && m[3] !== this.mz && t >= m[2]) { this.mz = m[3]; const c = C[m[0]]; for (const j of [m[0]].concat(NB[m[0]])) if (j >= 0) this.brk(m[1] * NC + j, t, j === m[0] ? .02 : .3); FX.explode(c[2], Y(m[1]) + .4, c[3], .8); A.at('boom', .8); R.shake(.2); for (const a of this.A) if (a && a.mine && !a.ot && Math.abs(a.y - Y(m[1])) < 1.4) { const d = Math.hypot(a.x - c[2], a.z - c[3]); if (d < 2.3) { this.knock(a, a.x - c[2] || .1, a.z - c[3], 7); a.vy = 5; a.gr = false; } } }
  }
  /* ---------- 通信 ---------- */
  packX(a) { return [a.k, (a.gr ? 1 : 0) | (a.dv > 0 ? 2 : 0) | (a.rc > 0 ? 4 : 0) | (a.ot ? 8 : 0), a.tq.map(q => B64[q[0] >> 6] + B64[q[0] & 63] + B64[Math.floor(q[1] * 20) >> 6 & 63] + B64[Math.floor(q[1] * 20) & 63]).join(''), a.tn]; }
  unpackX(a, r, i) { const f = r[i + 1]; a.k = r[i]; a.gr = !!(f & 1); a.dv = f & 2 ? .2 : 0; a.rc = f & 4 ? .1 : 0; if (f & 8) a.ot = 1; const q = String(r[i + 2] || ''), tn = r[i + 3] || 0, m = q.length / 4; for (let e = Math.max(a.tn, tn - m); e < tn; e++) { const j = (m - tn + e) * 4, n = B64.indexOf(q[j]) * 64 + B64.indexOf(q[j + 1]), t = (B64.indexOf(q[j + 2]) * 64 + B64.indexOf(q[j + 3])) / 20; this.note(a.s, e + 1, n, t); this.crk(n, t); } if (tn > a.tn) a.tn = tn; }
  adopt(a) { a.ot = this.W.out[a.s] ? 1 : 0; a.tq = []; a.fn = a.ln = -1; a.ft = this.simT; a.dc = 0; a.dv = a.rc = 0; a.k = cl(Math.round(-a.y / LH), 0, LY - 1); a.gr = false; a.cj = .1; }
  /* ---------- CPU ---------- まわりの 床の のこりぐあいを 見て、くずれる直前に となりへ */
  val(k, i, t) { let v = 0; const f = n => this.hp(n, t); for (const j of NB[i]) if (j >= 0) v += f(k * NC + j) * 2; for (const j of N2[i]) v += f(k * NC + j) * .8; return v; }
  /* 今の床に あと何秒 のっていられるか */
  left(a, n, t) { return !this.on[n] ? 0 : this.tr[n] < 1e8 ? this.tr[n] - t : (CN - this.cr[n] - 1) * this.iv(t) + Math.max(0, this.iv(t) - (t - a.ft)) + DL; }
  bot(a, b, h) {
    const t = this.simT, lv = this.lv, o = { x: 0, y: 0 }; if (a.ot) return o; const go = (x, z) => { const X = x - a.x, Z = z - a.z, d = Math.hypot(X, Z); if (d > .12) { const k = Math.min(1, d / .35); o.x = X / d * k; o.y = -Z / d * k; } return d; }, i = cell(a.x, a.z);
    if (!a.gr) { /* 落ちている間: 下の段の よい床へ */ b.tg = -1; const kn = a.vy > 0 && a.y > Y(a.k) - .3 ? a.k : cl(Math.ceil(-a.y / LH - .02), 0, LY - 1); b.aT = (b.aT || 0) - h; if (b.at === undefined || b.ak !== kn || b.aT < 0) { b.aT = .3; b.ak = kn; let bv = -1e9, bi = -1; for (let j = 0; j < NC; j++) { const n = kn * NC + j; if (!this.up(n, t + .5) || this.cr[n] >= CN) continue; const d = Math.hypot(C[j][2] - a.x, C[j][3] - a.z), v = this.val(kn, j, t) * .5 + this.hp(n, t) * 3 - Math.max(0, d - 1) * 3; if (v > bv) { bv = v; bi = j; } } b.at = bi; } if (b.at >= 0) { const d = go(C[b.at][2], C[b.at][3]), hg = a.y - Y(kn); if (d > 2.2 && hg < 1.1 && a.vy < 0 && a.dc <= 0 && lv > 0) { a.dir = Math.atan2(C[b.at][2] - a.x, C[b.at][3] - a.z); o.bp = true; } } return o; }
    const k = a.k, n = k * NC + i, rem = i < 0 ? 0 : this.left(a, n, t); if (b.tg === undefined || b.tg < 0 || b.tk !== k || i === b.tg || !this.up(k * NC + b.tg, t + .15)) {
      b.tk = k; b.tg = -1; b.jp = false; let bv = -1e9; const nz = [5, 2.4, .8][lv], try1 = (L2, jp) => { for (const j of L2) { if (j < 0) continue; const m = k * NC + j; if (!this.up(m, t + .45) || this.cr[m] >= CN) continue; let v = this.val(k, j, t) + (this.map.sl && i >= 0 ? ((C[j][2] - a.x) * a.vx + (C[j][3] - a.z) * a.vz) * 1.1 : 0) + Math.random() * nz - [0, 2.4, 7][this.cr[m]] - (jp ? 3 : 0); for (const s of this.slots) if (s !== a.s) { const e = this.A[s]; if (!e.ot && Math.abs(e.y - a.y) < 1.5) { const d = Math.hypot(e.x - C[j][2], e.z - C[j][3]); if (d < 2.4) v -= (2.4 - d) * 2.2; } } if (this.W.mt && this.W.mt[1] === k && this.W.mt[2] > t && Math.hypot(C[this.W.mt[0]][2] - C[j][2], C[this.W.mt[0]][3] - C[j][3]) < 2.6) v -= 12; if (v > bv) { bv = v; b.tg = j; b.jp = jp; } } };
      if (i >= 0) { try1(NB[i], false); if (b.tg < 0 || bv < 1) try1(N2[i], true); } b.ld = [U.rr(.3, 1.2), U.rr(.28, .85), U.rr(.24, .4)][lv] + (this.map.sl ? .4 : 0); }
    if (b.tg < 0) return o; const c = C[b.tg]; if (rem < b.ld || (lv < 1 && Math.random() < .012)) { const d = go(c[2], c[3]); if (b.jp && a.gr && d < 3.8) { const m = Math.hypot(c[2] - a.x, c[3] - a.z) || 1; o.x = (c[2] - a.x) / m; o.y = -(c[3] - a.z) / m; if (rem < .3) o.ap = true; } } else if (i >= 0) go(C[i][2], C[i][3]); return o;
  }
  /* ---------- 絵 ---------- */
  /* 自分が 落ちたあとは、のこっている人を うつす */
  foc() { const me = this.A[this.me]; if (me && !me.ot && this.slots.includes(this.me)) return me; if (this.fo === undefined || !this.A[this.fo] || this.A[this.fo].ot) { const L2 = this.slots.filter(s => !this.A[s].ot); if (L2.length) this.fo = (this.team && L2.find(s => this.same(s, this.me))) || L2[0]; } return this.A[this.fo === undefined ? this.slots[0] : this.fo] || this.A[this.slots[0]]; }
  camera(dt) {
    const a = this.foc(), f = 1 - Math.exp(-dt * 6), t = this.t; let ty = a.ot ? Y(LY - 1) : a.gr ? Y(a.k) : Math.min(a.y, Math.max(a.y - .6, Y(a.k))); if (!this.ci) { this.ci = 1; this.cx = a.x; this.cy = ty; this.cz = a.z; } this.cx += (a.x - this.cx) * f; this.cz += (a.z - this.cz) * f; this.cy += (ty - this.cy) * (1 - Math.exp(-dt * (ty < this.cy ? 9 : 5)));
    const p = L.port, i = t < 0 && t > -90 ? 1 - sm(-3.6, -.5, t) : 0, d = (p ? 1.42 : 1) * (1 + i * .55), x = this.cx * .82, z = this.cz * .86; return { eye: [x, this.cy + 12.6 * d, z + 9.2 * d], at: [x, this.cy - .1 - i * 5, z - (p ? .2 : .7)], fov: p ? 44 : 41 };
  }
  back() {
    const t = K.TH[this.map.th], r = U.rng(5); R.noShadow(1); if (t.out) at('plane', 0, Y(LY - 1) - 9, 0, 240, 1, 220, t.out[0], { p: t.out[2], c2: t.out[1], s: t.out[3] }); else { R.save(); R.move(0, Y(LY - 1) - 11, 0); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 6 + r() * 30; K.O.cloud(Math.cos(a) * d, Math.sin(a) * d, 2.4 + r() * 2, i); } R.restore(); } R.noShadow(0);
    for (let i = 0; i < 22; i++) { const o = t.ob[i % t.ob.length], a = i / 22 * TAU + r() * .2, d = 21 + r() * 9; R.save(); R.move(0, Y(LY - 1) - 8 + r() * 14 * (t.out ? 0 : 1), 0); if (K.O[o[0]]) K.O[o[0]](Math.cos(a) * d, Math.sin(a) * d, o[1] * (1.6 + r()), i, o[2]); R.restore(); }
    /* おくの 柱と ちょうちん(手前には 立てない。じゃまに ならないように) */ const c = this.map.th === 'space' ? '#5a68b0' : '#a8482e', LC = ['#ffb347', '#ff6b52', '#ffd86b']; for (const x of [-8.6, 8.6]) { R.limb(x, Y(LY - 1) - 8, -12, x, 2.6, -12, .22, c, null, 'cyll'); at('sphl', x, 2.8, -12, .36, .36, .36, '#ffc21a', { g: 1 }); } for (const y of [2.4, Y(2) + 2.4, Y(4) + 2.4]) for (let i = 0; i <= 10; i++) { const u = i / 10 * 2 - 1, q = y - .9 * (1 - u * u); if (i) { const v = (i - 1) / 10 * 2 - 1; R.limb(v * 8.6, y - .9 * (1 - v * v), -12, u * 8.6, q, -12, .025, '#3a2f55', N0, 'cyls'); } if (i % 10) at('sphl', u * 8.6, q - .34, -12, .24, .3, .24, LC[i % 3], { e: .8, r: 0 }); }
  }
  tiles(k, al, t) {
    const M = this.map, y = Y(k), ow = al >= 1, ob = ow ? undefined : { a: al, ns: true }, W1 = S * .965, K0 = this.pal || (this.pal = M.col.map(c => [1, 1.13].map(q => [1, .93, .8, .9].map(v => R.mul(c, q * v))))), CK = this.ckc || (this.ckc = M.col.map(c => M.ck || R.mul(c, .26))), co = this.cko || (this.cko = { r: 0, ns: true, e: M.ck ? 1 : 0 }), ca = ow ? co : Object.assign({}, co, { a: al });
    for (let i = 0; i < NC; i++) {
      const n = k * NC + i; if (!this.on[n]) continue; const g = t - this.tr[n]; if (g > .95) continue; const c = C[i], q = this.cr[n], e = t - this.ct[n], P2 = K0[k][(c[0] + c[1] * 2 + 20) % 3 ? 0 : 1];
      if (q >= CN) { /* 6つに われて、ふるえてから ばらばらに 落ちる */
        const sh = g < 0 ? Math.sin(t * 70 + i) * .035 : 0, wt = cl(1 + Math.min(0, g) / .75, 0, 1), o6 = Object.assign({ e: .16 + .2 * wt }, ob); if (g > 0) { o6.r = 0; o6.ns = true; }
        for (let j = 0; j < 6; j++) { const hs = (i * 13 + j * 29 + k * 7) % 17 / 17, f = Math.max(0, g - hs * .16), an = j / 6 * TAU, r0 = .035 + wt * .05 + f * 1.1, z = Math.max(.05, 1 - f * .85); R.save(); R.move(c[2] + sh + Math.cos(an + TAU / 6) * r0, y - .12 - wt * .06 * hs - 13 * f * f, c[3] + Math.sin(an + TAU / 6) * r0); R.ry(-an); if (f) R.rx((hs - .4) * f * 9); at('rkw', 0, -.36, 0, W1 * z, .36, W1 * z, P2[3], o6); R.restore(); } continue; }
      let dy = -[0, .03, .1][q]; if (q && e < .24) dy -= Math.sin(e / .24 * Math.PI) * .09; at('rkh', c[2], y - .4 + dy, c[3], W1, .4, W1, P2[q], ob); if (!q) continue;
      R.save(); R.move(c[2], y + dy + .016, c[3]); R.ry((i * 7 + k * 3) % 6 / 6 * TAU); at('rk' + q + (i * 5 + k) % 3, 0, 0, 0, W1, 1, W1, CK[k], ca); R.restore();
    }
  }
  draw(dt) {
    const t = this.simT, W = this.W, f = this.foc(), T = R.t; R.drawStatic(this.st); K.fall(this.map.th, dt, 14, this.cy - 10, 8); const top = this.cy + 1.2; for (let k = LY - 1; k >= 0; k--) { const y = Y(k); if (this.t < -.5 ? false : y > top + .4) continue; this.tiles(k, this.t < -.5 ? 1 : cl((top + .4 - y) / .5, 0, 1), t); }
    const m = W.mt; if (m && t < m[2] && t > m[2] - 1.4 && !W.ov) { const c = C[m[0]], v = 1 - (m[2] - t) / 1.35, y = Y(m[1]); at('ring', c[2], y + .05, c[3], 2.3, 1, 2.3, '#ff3a2a', { r: 0, e: .9, ns: true }); at('disc', c[2], y + .04, c[3], 2.3 * v, 1, 2.3 * v, '#ff3a2a', { r: 0, a: .4, ns: true }); const p = (1 - v) * 13; at('sphl', c[2] + p * .4, y + .4 + p, c[3] - p * .4, .8, .8, .8, '#ff7a2a', { e: 1, r: 0 }); if (Math.random() < .7) FX.add({ x: c[2] + p * .4, y: y + .6 + p, z: c[3] - p * .4, vy: 1.6, life: .5, s0: .5, s1: .05, col: U.pick(['#ff9a3a', '#ffe14a']), k: 0, add: 1 }); }
    for (const s of this.slots) { const a = this.A[s]; if (a.ot || a.y > top + 3) continue; const ov = !!W.ov, win = ov && this.winSlots().includes(s); this.animal(a, { air: !a.gr && a.dv <= 0, pitch: a.dv > 0 ? 1.15 : a.rc > 0 ? 1.15 * cl(a.rc / .34, 0, 1) : 0, eye: win ? 'h' : a.gr ? undefined : a.vy < -9 ? 'x' : undefined, cheer: win }); const n = this.gnd(a.x, a.z, cl(Math.ceil(-a.y / LH - .05), 0, LY - 1), t); if (n >= 0) { const y = Y(Math.floor(n / NC)); Mo.shadow(a.x, y, a.z, .42, .3); if (a.gr) this.ringOf(a, y + .01, .62); } this.tag(a); }
  }
  scText(s) { return this.A[s].ot ? '✕' : this.A[s].k + 1; }
  scSub(s) { return this.W.out[s] ? Math.floor(this.W.out[s]) + '秒' : 'だんめ'; }
  hud() {
    const t = this.simT, c = this.kk; for (let k = 0; k < LY; k++) { let n = 0, m = 0; if ((this.fr0 = (this.fr0 || 0) + 1) % 5 === 0 || c['n' + k] === undefined) { for (let i = 0; i < NC; i++) if (this.on[k * NC + i]) { m++; n += this.hp(k * NC + i, t); } const v = Math.round(n / Math.max(1, m) * 100); if (c['n' + k] !== v) { c['n' + k] = v; this.uR[k].firstChild.style.setProperty('--v', v + '%'); } } const p = this.slots.filter(s => !this.A[s].ot && this.A[s].k === k).map(s => '<b style="--c:' + this.col(s) + '"' + (this.isMe(s) ? ' class="me"' : '') + '>' + Mo.SP[this.who(s).sp].e + '</b>').join(''); if (c['p' + k] !== p) { c['p' + k] = p; this.uR[k].lastChild.innerHTML = p; } }
    const me = this.A[this.me], w = me && me.ot && !this.W.ov ? 'おうえん中：' + this.nm(this.foc().s) : ''; H.mission(w);
  }
  extra() { return null; }
}
TW.def({ id: 'roku', n: '六角くずし', sub: 'くずれる床から 落ちるな！', cols: ['#5a8cff', '#ffe14a'], mapd: MAPS, dur: DUR, bgm: 'roku', cls: Roku, score: v => Math.round(v) + '秒', tscore: v => Math.round(v) + '秒', resHtml: null,
  rule: t => ['床は ふむたびに <b>ヒビ</b>が 入る。<b>3つめで くずれる</b>', '床は ぜんぶで <b>6段</b>。落ちても 下の段で つづけられる', t ? 'いちばん下から 落ちたら アウト。さいごまで だれかが のこった チームの勝ち' : 'いちばん下から 落ちたら アウト。さいごまで のこった人の 勝ち'],
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', '動く'], [m ? 'A' : 'スペース', 'ジャンプ', 'A'], [m ? 'B' : 'K', 'とびこむ', 'B']], pad: () => ['stick', 'ジャンプ', 'とびこむ'] });
TW.RokuG = Roku; Roku.K = { NC, LY, C, cell, NB, Y, MAPS };
})();
