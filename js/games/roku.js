/* roku.js — 六角くずし。六角の床が 6段。のった床は くずれて 落ちる。いちばん下から 落ちたら おしまい。さいごまで のこった人の 勝ち
 *
 *  ・床の番号 = 段×91 + マス。tr[番号] = ふまれた時こく(まだなら 1e9)。ふまれてから DL秒で ぬける
 *  ・自分が ふんだ床は 自分の端末が その場で きめて、packX の tq で 知らせる。リーダーは W.g(1床=1ビット)で ぜんぶを配るので、
 *    通信が 抜けても、途中から来ても 同じ床になる
 *  ・T1 秒からは、床が ひとりでに くずれていく(どの端末でも 同じ順番)。だから かならず 決着がつく */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Layout: L, Kit: K } = TW, at = R.at, cl = U.clamp, sm = U.smooth, TAU = U.TAU, N0 = { r: 0 };
const S = 1.04, SX = S * Math.sqrt(3), SZ = S * 1.5, NR = 5, LY = 6, LH = 4.5, T1 = 100, DUR = 150, B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/* 1段の マス [q, r, x, z] と、となりの番号 */
const C = [], IX = {}; for (let r = -NR; r <= NR; r++) for (let q = -NR; q <= NR; q++) if (Math.abs(q + r) <= NR) { IX[q + ',' + r] = C.length; C.push([q, r, SX * (q + r / 2), SZ * r]); }
const NC = C.length, D6 = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]], NB = C.map(c => D6.map(d => IX[(c[0] + d[0]) + ',' + (c[1] + d[1])]).map(i => i === undefined ? -1 : i)), rad = i => Math.max(Math.abs(C[i][0]), Math.abs(C[i][1]), Math.abs(C[i][0] + C[i][1]));
/* となりの となり(ジャンプで とどく所) */ const N2 = C.map((c, i) => C.map((e, j) => j).filter(j => { const a = C[j][0] - c[0], b = C[j][1] - c[1], d = Math.max(Math.abs(a), Math.abs(b), Math.abs(a + b)); return d === 2; }));
/* 場所 → マス(まわりなら -1) */
const cell = (x, z) => { const r = z / SZ, q = x / SX - r / 2, s = -q - r; let a = Math.round(q), b = Math.round(r); const c = Math.round(s), da = Math.abs(a - q), db = Math.abs(b - r), dc = Math.abs(c - s); if (da > db && da > dc) a = -b - c; else if (db > dc) b = -a - c; const i = IX[a + ',' + b]; return i === undefined ? -1 : i; };
/* マップ。has(段, マス, 乱数)=その床が あるか  col=段の色  gr=重さ jv=ジャンプ sl=すべる met=火の玉 sp=ばねの割合 */
const MAPS = [
  { n: '空の お祭り', th: 'matsuri', col: ['#ff6a5a', '#ffb02e', '#ffe14a', '#5fd38a', '#4aa8ff', '#a97bff'], has: () => true, d: 'きほんの 6段' },
  { n: 'さくらの 輪', th: 'sakura', col: ['#ff8fbf', '#8fd06a', '#ffd25a', '#7cc6ff', '#c79bff', '#ff9a6a'], has: (k, i) => k % 2 ? rad(i) > 1 : rad(i) < 5 || (C[i][0] + C[i][1] * 2 + 20) % 3 > 0, d: 'まん中に あなが あいた段が ある' },
  { n: 'お菓子の 花', th: 'candy', col: ['#c98a52', '#ffd9a0', '#ff9ac0', '#8a5230', '#9fe0d0', '#fff1c9'], has: (k, i) => { const r = rad(i), a = Math.atan2(C[i][3], C[i][2]) + k * .5; return r < 3 || Math.cos(a * 3) > (r < 4 ? -.75 : -.2); }, d: '花の形。はしは せまい' },
  { n: '氷の 塔', th: 'snow', col: ['#eef8ff', '#8fd0ff', '#5f8fe8', '#b5ece0', '#8a84ea', '#3f7fd0'], sl: 3.2, has: () => true, d: '床が つるつる すべる' },
  { n: '火の 山', th: 'lava', col: ['#8a7f92', '#c9552c', '#5f4e66', '#ff8a2e', '#8a3f3f', '#ffc23a'], met: 1, has: () => true, d: '火の玉が ふってきて 床を こわす' },
  { n: 'ばねの 宇宙', th: 'space', col: ['#7ad9ff', '#5a8cff', '#8a6bff', '#d07bff', '#ff7bd0', '#ffd23f'], gr: 15.5, jv: 7.6, sp: .07, has: (k, i, r) => r() > .1 || rad(i) < 2, d: 'ふわふわ とべる。ばねの床で 上の段へ もどれる' }
];
/* ふまれてから ぬけるまでの秒。だんだん 短くなる */
const DL0 = t => U.lerp(.66, .36, cl((t - 60) / 60, 0, 1)), Y = k => -k * LH;

class Roku extends TW.Game {
  init() {
    const M = this.map, r = U.rng(this.cfg.seed ^ 0x3a71); this.env = K.env(M.th); this.env.fog = [30, 76]; this.env.sh = [0, 0, 0, 15]; this.snap = 7; this.xmax = .25; this.GR = M.gr || 24; this.JV = M.jv || 8.1; /* 2人だけの 勝負は 床の へりが おそいので、くずれるのを 早める */ this.q = this.slots.length < 3 ? 1.65 : 1; this.T1 = T1 / this.q; this.dur = DUR / this.q;
    this.tr = new Float64Array(NC * LY).fill(1e9); this.on = new Uint8Array(NC * LY); this.spr = new Uint8Array(NC * LY); for (let k = 0; k < LY; k++) for (let i = 0; i < NC; i++) { const n = k * NC + i; this.on[n] = M.has(k, i, r) || k === LY - 1 ? 1 : 0; /* いちばん下は いつも ぜんぶ ある */ if (M.sp && k > 0 && this.on[n] && r() < M.sp) this.spr[n] = 1; }
    /* ひとりでに くずれる順番: 上の段から、まぜて */ this.au = []; for (let k = 0; k < LY; k++) for (let i = 0; i < NC; i++) if (this.on[k * NC + i]) this.au.push([k * 26 + r() * 60, k * NC + i]); this.au.sort((a, b) => a[0] - b[0]); this.au = this.au.map(q => q[1]); this.ai = 0;
    Object.assign(this.W, { out: [0, 0, 0, 0], g: '', mt: null, mi: 0 }); this.nm0 = 5; const n = this.slots.length, a0 = r() * TAU; this.slots.forEach((s, i) => { const a = this.A[s], an = a0 + i / n * TAU, c = cell(Math.cos(an) * 6, Math.sin(an) * 6), p = C[c < 0 || !this.on[c] ? cell(0, 0) : c]; Object.assign(a, { x: p[2], z: p[3], y: 0, vy: 0, dir: Math.atan2(-p[2], -p[3]), gr: true, cj: 0, jb: 0, dv: 0, rc: 0, dc: 0, ot: 0, k: 0, tq: [], lt: 0 }); a.vdir = a.dir; }); this.gT = 0; this.cx = 0; this.cy = 0; this.cz = 0; this.st = R.makeStatic(() => this.back()); this.ui = H.ui('<div class="rkt">' + [...Array(LY)].map((_, k) => '<div><i style="--c:' + M.col[k] + '"></i><span></span></div>').join('') + '</div>'); this.uR = [...this.ui.querySelectorAll('.rkt>div')]; this.kk = {};
  }
  /* ---------- 床 ---------- */
  dl(t) { return DL0(t * this.q) + (this.map.sl ? .16 : 0); }
  up(n, t) { return !!this.on[n] && this.tr[n] + this.dl(this.tr[n]) > t; }
  hit(n, t, src) { if (n < 0 || !this.on[n] || this.tr[n] <= t) return false; this.tr[n] = t; if (src) { src.tq.push([n, t]); if (src.tq.length > 14) src.tq.shift(); } return true; }
  /* 足もとの床。はしに 少し かかっていれば のれる */
  gnd(x, z, k, t) { if (k < 0 || k >= LY) return -1; for (const [a, b] of [[0, 0], [.26, 0], [-.26, 0], [0, .26], [0, -.26]]) { const i = cell(x + a, z + b); if (i >= 0 && this.up(k * NC + i, t)) return k * NC + i; } return -1; }
  /* ---------- 動き ---------- */
  step(a, inp, h, live) {
    const t = this.simT; a.dc -= h; a.cj -= h; a.jb -= h; a.rc -= h; if (a.ot) { a.vx = a.vy = a.vz = 0; return; } if (!live) { a.vx = a.vz = a.wx = a.wz = 0; if (this.W.ov) this.fall(a, h, t); return; }
    const lie = a.dv > 0 || a.rc > 0, sl = this.map.sl; a.kd = a.gr ? 6 : 1; this.walk(a, lie ? { x: 0, y: 0 } : inp, h, 5.1, lie ? 2 : a.gr ? sl || 13 : 5); if (a.dv > 0) a.dv -= h;
    if (inp.ap && !lie) a.jb = .13; if (a.jb > 0 && (a.gr || a.cj > 0)) { a.vy = this.JV; a.gr = false; a.jb = a.cj = 0; if (this.isMe(a.s)) A.play('jump'); }
    if (inp.bp && a.dc <= 0 && !lie) { /* とびこむ: 前へ 大きく。着地すると 少し 起き上がれない */ a.dc = 1.3; a.dv = .5; const u = Math.sin(a.dir), v = Math.cos(a.dir); a.kx = u * 6.4; a.kz = v * 6.4; a.vy = Math.max(a.vy, 4.4); a.gr = false; a.cj = 0; this.emit(a.s, 'dv'); }
    this.apart(a, .46, b => !b.ot && Math.abs(b.y - a.y) < 1.2); this.rim(a); this.fall(a, h, t);
  }
  /* 外がわへは 落ちない(見えない さく)。穴からだけ 下へ 落ちる */
  rim(a) { const r = a.z / SZ, q = a.x / SX - r / 2, m = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)), L1 = NR + .3; if (m > L1) { a.x *= L1 / m; a.z *= L1 / m; } }
  fall(a, h, t) {
    const y0 = a.y; a.vy = Math.max(-20, a.vy - this.GR * h); a.y += a.vy * h; if (a.vy <= 0) { const k = Math.round(-Math.min(y0, 0) / LH), kk = [k, k + 1]; let ok = false; for (const q of kk) { const yk = Y(q); if (y0 < yk - .06 || a.y > yk + .02) continue; const n = this.gnd(a.x, a.z, q, t); if (n < 0) continue; if (!a.gr && a.vy < -6) { FX.dust(a.x, yk, a.z); if (this.isMe(a.s)) A.at('bonk', .5); } if (a.k !== q) { a.k = q; if (this.isMe(a.s) && q === LY - 1 && this.live()) H.banner('いちばん下！ もう あとがない', 'bad', 1600); } a.y = yk; a.vy = 0; if (!a.gr && a.dv > 0) { a.dv = 0; a.rc = .34; } a.gr = true; a.cj = .09; ok = true;
      if (this.live() && this.hit(n, t, a)) { if (this.isMe(a.s)) A.at('tick', .5); if (this.spr[n]) { /* ばね: 1段 上へ */ a.vy = Math.sqrt(2 * this.GR * (LH + 1.5)); a.gr = false; a.cj = 0; this.emit(a.s, 'sp', U.q(a.x), U.q(a.y), U.q(a.z)); } } break; } if (!ok) a.gr = false; } else a.gr = false;
    if (a.y < Y(LY - 1) - 7 && !a.ot && this.live()) { a.ot = 1; this.emit(a.s, 'ot'); }
  }
  on_dv(s) { const a = this.A[s]; A.at('whoosh', this.isMe(s) ? .8 : .4); FX.dust(a.x, a.y, a.z); }
  on_sp(s, [x, y, z]) { A.at('flip', this.isMe(s) ? 1 : .5); FX.ring(x, y + .05, z, 1.6, '#ffffff', .35); }
  on_ot(s) { const a = this.A[s]; a.ot = 1; if (this.host && !this.W.out[s] && this.live()) { this.W.out[s] = U.q(this.simT); this.hemit('out', s, U.q(a.x), U.q(a.z)); this.ck(); } }
  hon_out([s, x, z]) { const a = this.A[s]; a.ot = 1; A.play('drop'); FX.burst(x, Y(LY - 1) - 5, z, 22, { col: [this.col(s), '#ffffff'], sp: 7, s: .3, life: .8 }); H.log(this.nm(s) + ' が 落ちた！', this.col(s)); if (this.isMe(s)) { H.banner('落ちちゃった…', 'bad', 1500); H.vib(140); } const n = this.slots.filter(k => !this.A[k].ot).length; if (n === 2 && !this.team && !this.W.ov) H.banner('のこり 2人！', 'sub', 1500); }
  alive() { return this.slots.filter(s => !this.W.out[s]); }
  /* 決着: 1人(1チーム)だけに なったとき */
  ck() { const L2 = this.alive(); if (this.W.ov || L2.length > 1 && !(this.team && L2.every(s => this.same(s, L2[0])))) return; this.end1(); }
  end1() { const W = this.W, v = [0, 0, 0, 0]; for (const s of this.slots) v[s] = W.out[s] || U.q(this.simT + 1); let T; if (this.team) { T = [0, 0]; for (const s of this.slots) T[this.cfg.tm[s]] = Math.max(T[this.cfg.tm[s]], v[s]); } this.finish(v, '', T); }
  timeUp() { this.end1(); }
  /* ---------- リーダー ---------- */
  hostStep(h) {
    const W = this.W, t = this.simT; this.gT -= h; if (this.gT <= 0) { this.gT = .3; let s = ''; for (let i = 0; i < NC * LY; i += 6) { let b = 0; for (let j = 0; j < 6; j++) if (i + j < NC * LY && this.tr[i + j] <= t) b |= 1 << j; s += B64[b]; } W.g = s; }
    if (this.map.met && t > this.nm0 && t < this.T1 + 20) { this.nm0 = t + U.lerp(4.4, 2.6, cl(t * this.q / 80, 0, 1)) * U.rr(.8, 1.2); const L2 = this.alive(); if (L2.length) { const a = this.A[U.pick(L2)], c = cell(a.x + U.rr(-3.4, 3.4), a.z + U.rr(-3.4, 3.4)); if (c >= 0) W.mt = [c, cl(Math.round(-a.y / LH), 0, LY - 1), U.q(t + 1.35), ++W.mi]; } }
  }
  onW(o, w) { if (!this.gz) this.gz = ''; if (w.g !== this.gz) { this.gz = w.g; const t = this.simT; for (let i = 0; i < NC * LY; i += 6) { const b = B64.indexOf(w.g[i / 6]); for (let j = 0; j < 6; j++) if (b >> j & 1 && i + j < NC * LY && this.tr[i + j] > t) this.tr[i + j] = t - .2; } } for (const s of this.slots) if (w.out[s]) this.A[s].ot = 1; }
  local(h, live) {
    const t = this.simT, W = this.W; while (this.ai < this.au.length && t > this.T1 + this.ai * (this.dur - 4 - this.T1) / this.au.length) { const n = this.au[this.ai++]; this.hit(n, t); }
    if (live && !this.wn && t > this.T1 - 3) { this.wn = 1; H.banner('床が どんどん くずれるよ！', 'bad', 1800); A.play('siren'); }
    /* 火の玉が 落ちた */ const m = W.mt; if (m && m[3] !== this.mz && t >= m[2]) { this.mz = m[3]; const c = C[m[0]]; for (const j of [m[0]].concat(NB[m[0]])) if (j >= 0) this.hit(m[1] * NC + j, t - .3); FX.explode(c[2], Y(m[1]) + .4, c[3], .8); A.at('boom', .8); R.shake(.2); for (const a of this.A) if (a && a.mine && !a.ot && Math.abs(a.y - Y(m[1])) < 1.4) { const d = Math.hypot(a.x - c[2], a.z - c[3]); if (d < 2.3) { this.knock(a, a.x - c[2] || .1, a.z - c[3], 7); a.vy = 5; a.gr = false; } } }
  }
  /* ---------- 通信 ---------- */
  packX(a) { return [a.k, (a.gr ? 1 : 0) | (a.dv > 0 ? 2 : 0) | (a.rc > 0 ? 4 : 0) | (a.ot ? 8 : 0), a.tq.map(q => B64[q[0] >> 6] + B64[q[0] & 63] + B64[Math.floor(q[1] * 20) >> 6 & 63] + B64[Math.floor(q[1] * 20) & 63]).join('')]; }
  unpackX(a, r, i) { const f = r[i + 1]; a.k = r[i]; a.gr = !!(f & 1); a.dv = f & 2 ? .2 : 0; a.rc = f & 4 ? .1 : 0; if (f & 8) a.ot = 1; const q = String(r[i + 2] || ''); for (let j = 0; j + 3 < q.length; j += 4) { const n = B64.indexOf(q[j]) * 64 + B64.indexOf(q[j + 1]), t = (B64.indexOf(q[j + 2]) * 64 + B64.indexOf(q[j + 3])) / 20; if (this.tr[n] > t) this.tr[n] = t; } }
  adopt(a) { a.ot = this.W.out[a.s] ? 1 : 0; a.tq = []; a.dc = 0; a.dv = a.rc = 0; a.k = cl(Math.round(-a.y / LH), 0, LY - 1); a.gr = false; a.cj = .1; }
  /* ---------- CPU ---------- まわりの 床の のこりぐあいを 見て、くずれる直前に となりへ */
  val(k, i, t) { let v = 0; const f = n => this.on[n] && this.tr[n] > t ? 1 : 0; for (const j of NB[i]) if (j >= 0) v += f(k * NC + j) * 2; for (const j of N2[i]) v += f(k * NC + j) * .8; return v; }
  bot(a, b, h) {
    const t = this.simT, lv = this.lv, o = { x: 0, y: 0 }; if (a.ot) return o; const go = (x, z) => { const X = x - a.x, Z = z - a.z, d = Math.hypot(X, Z); if (d > .12) { const k = Math.min(1, d / .35); o.x = X / d * k; o.y = -Z / d * k; } return d; }, i = cell(a.x, a.z);
    if (!a.gr) { /* 落ちている間: 下の段の よい床へ */ b.tg = -1; const kn = a.vy > 0 && a.y > Y(a.k) - .3 ? a.k : cl(Math.ceil(-a.y / LH - .02), 0, LY - 1); b.aT = (b.aT || 0) - h; if (b.at === undefined || b.ak !== kn || b.aT < 0) { b.aT = .3; b.ak = kn; let bv = -1e9, bi = -1; for (let j = 0; j < NC; j++) { const n = kn * NC + j; if (!this.up(n, t + .5) || this.tr[n] < 1e8) continue; const d = Math.hypot(C[j][2] - a.x, C[j][3] - a.z), v = this.val(kn, j, t) * .5 - Math.max(0, d - 1) * 3; if (v > bv) { bv = v; bi = j; } } b.at = bi; } if (b.at >= 0) { const d = go(C[b.at][2], C[b.at][3]), hg = a.y - Y(kn); if (d > 2.2 && hg < 1.1 && a.vy < 0 && a.dc <= 0 && lv > 0) { a.dir = Math.atan2(C[b.at][2] - a.x, C[b.at][3] - a.z); o.bp = true; } } return o; }
    const k = a.k, n = k * NC + i, rem = i < 0 ? 0 : this.tr[n] + this.dl(this.tr[n]) - t; if (b.tg === undefined || b.tg < 0 || b.tk !== k || i === b.tg || !this.up(k * NC + b.tg, t + .15)) {
      b.tk = k; b.tg = -1; b.jp = false; let bv = -1e9; const nz = [5, 2.4, .8][lv], try1 = (L2, jp) => { for (const j of L2) { if (j < 0) continue; const m = k * NC + j; if (!this.up(m, t + .45)) continue; let v = this.val(k, j, t) + (this.map.sl && i >= 0 ? ((C[j][2] - a.x) * a.vx + (C[j][3] - a.z) * a.vz) * 1.1 : 0) + Math.random() * nz - (this.tr[m] < 1e8 ? 9 : 0) - (jp ? 3 : 0) + (this.spr[m] ? 6 : 0); for (const s of this.slots) if (s !== a.s) { const e = this.A[s]; if (!e.ot && Math.abs(e.y - a.y) < 1.5) { const d = Math.hypot(e.x - C[j][2], e.z - C[j][3]); if (d < 2.4) v -= (2.4 - d) * 2.2; } } if (this.W.mt && this.W.mt[1] === k && this.W.mt[2] > t && Math.hypot(C[this.W.mt[0]][2] - C[j][2], C[this.W.mt[0]][3] - C[j][3]) < 2.6) v -= 12; if (v > bv) { bv = v; b.tg = j; b.jp = jp; } } };
      if (i >= 0) { try1(NB[i], false); if (b.tg < 0 || bv < 1) try1(N2[i], true); } b.ld = [U.rr(.3, .6), U.rr(.24, .4), U.rr(.2, .29)][lv] + (this.map.sl ? .4 : 0); }
    if (b.tg < 0) return o; const c = C[b.tg]; if (rem < b.ld || (lv < 1 && Math.random() < .012) || rem > 1e5) { const d = go(c[2], c[3]); if (b.jp && a.gr && d < 3.8) { const m = Math.hypot(c[2] - a.x, c[3] - a.z) || 1; o.x = (c[2] - a.x) / m; o.y = -(c[3] - a.z) / m; if (rem < .3) o.ap = true; } } else if (i >= 0) go(C[i][2], C[i][3]); return o;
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
    const M = this.map, c0 = M.col[k], c1 = R.mul(c0, 1.13), y = Y(k), ow = al >= 1; for (let i = 0; i < NC; i++) { const n = k * NC + i; if (!this.on[n]) continue; const e = t - this.tr[n], d = this.dl(this.tr[n]), c = C[i]; if (e > d + .85) continue; let dy = 0, sc = 1, col = (C[i][0] + C[i][1] * 2 + 20) % 3 ? c0 : c1, ob = ow ? undefined : { a: al, ns: true }, ex = 0; if (e >= 0) { if (e < d) { col = Math.sin(e * 34) > 0 ? '#ffffff' : R.mul(c0, .5); dy = -.07 - e * .06; ex = Math.sin(t * 70 + i) * .03; ob = Object.assign({ e: .45 }, ob); } else { const f = e - d; dy = -.1 - 13 * f * f; sc = Math.max(.05, 1 - f * .9); col = R.mul(c0, .8); ob = { r: 0, ns: true }; } } at('hex', c[2] + ex, y - .4 + dy, c[3], S * .955 * sc, .4, S * .955 * sc, col, ob); if (this.spr[n] && e < 0) { at('disc', c[2], y + .02, c[3], .56, 1, .56, '#ffffff', { ns: true }); at('chev', c[2], y + .04 + Math.abs(Math.sin(t * 4)) * .05, c[3], .5, 1, .5, '#ff3f7a', { e: .6, ns: true }); } }
  }
  draw(dt) {
    const t = this.simT, W = this.W, f = this.foc(), T = R.t; R.drawStatic(this.st); K.fall(this.map.th, dt, 14, this.cy - 10, 8); const top = this.cy + 1.2; for (let k = LY - 1; k >= 0; k--) { const y = Y(k); if (this.t < -.5 ? false : y > top + .4) continue; this.tiles(k, this.t < -.5 ? 1 : cl((top + .4 - y) / .5, 0, 1), t); }
    const m = W.mt; if (m && t < m[2] && t > m[2] - 1.4 && !W.ov) { const c = C[m[0]], v = 1 - (m[2] - t) / 1.35, y = Y(m[1]); at('ring', c[2], y + .05, c[3], 2.3, 1, 2.3, '#ff3a2a', { r: 0, e: .9, ns: true }); at('disc', c[2], y + .04, c[3], 2.3 * v, 1, 2.3 * v, '#ff3a2a', { r: 0, a: .4, ns: true }); const p = (1 - v) * 13; at('sphl', c[2] + p * .4, y + .4 + p, c[3] - p * .4, .8, .8, .8, '#ff7a2a', { e: 1, r: 0 }); if (Math.random() < .7) FX.add({ x: c[2] + p * .4, y: y + .6 + p, z: c[3] - p * .4, vy: 1.6, life: .5, s0: .5, s1: .05, col: U.pick(['#ff9a3a', '#ffe14a']), k: 0, add: 1 }); }
    for (const s of this.slots) { const a = this.A[s]; if (a.ot || a.y > top + 3) continue; const ov = !!W.ov, win = ov && this.winSlots().includes(s); this.animal(a, { air: !a.gr && a.dv <= 0, pitch: a.dv > 0 ? 1.15 : a.rc > 0 ? 1.15 * cl(a.rc / .34, 0, 1) : 0, eye: win ? 'h' : a.gr ? undefined : a.vy < -9 ? 'x' : undefined, cheer: win }); const n = this.gnd(a.x, a.z, cl(Math.ceil(-a.y / LH - .05), 0, LY - 1), t); if (n >= 0) { const y = Y(Math.floor(n / NC)); Mo.shadow(a.x, y, a.z, .42, .3); if (a.gr) this.ringOf(a, y + .01, .62); } this.tag(a); }
  }
  scText(s) { return this.A[s].ot ? '✕' : this.A[s].k + 1; }
  scSub(s) { return this.W.out[s] ? Math.floor(this.W.out[s]) + '秒' : 'だんめ'; }
  hud() {
    const t = this.simT, c = this.kk; for (let k = 0; k < LY; k++) { let n = 0, m = 0; if ((this.fr0 = (this.fr0 || 0) + 1) % 5 === 0 || c['n' + k] === undefined) { for (let i = 0; i < NC; i++) if (this.on[k * NC + i]) { m++; if (this.tr[k * NC + i] > t) n++; } const v = Math.round(n / Math.max(1, m) * 100); if (c['n' + k] !== v) { c['n' + k] = v; this.uR[k].firstChild.style.setProperty('--v', v + '%'); } } const p = this.slots.filter(s => !this.A[s].ot && this.A[s].k === k).map(s => '<b style="--c:' + this.col(s) + '"' + (this.isMe(s) ? ' class="me"' : '') + '>' + Mo.SP[this.who(s).sp].e + '</b>').join(''); if (c['p' + k] !== p) { c['p' + k] = p; this.uR[k].lastChild.innerHTML = p; } }
    const me = this.A[this.me], w = me && me.ot && !this.W.ov ? 'おうえん中：' + this.nm(this.foc().s) : ''; H.mission(w);
  }
  extra() { return null; }
}
TW.def({ id: 'roku', n: '六角くずし', sub: 'くずれる床から 落ちるな！', cols: ['#5a8cff', '#ffe14a'], mapd: MAPS, dur: DUR, bgm: 'roku', cls: Roku, score: v => Math.round(v) + '秒', tscore: v => Math.round(v) + '秒', resHtml: null,
  rule: t => ['のった床は <b>すぐに くずれる</b>。止まらずに つぎの床へ', '床は ぜんぶで <b>6段</b>。落ちても 下の段で つづけられる', t ? 'いちばん下から 落ちたら アウト。さいごまで だれかが のこった チームの勝ち' : 'いちばん下から 落ちたら アウト。さいごまで のこった人の 勝ち'],
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', '動く'], [m ? 'A' : 'スペース', 'ジャンプ', 'A'], [m ? 'B' : 'K', 'とびこむ', 'B']], pad: () => ['stick', 'ジャンプ', 'とびこむ'] });
TW.RokuG = Roku; Roku.K = { NC, LY, C, cell, NB, Y, MAPS };
})();
