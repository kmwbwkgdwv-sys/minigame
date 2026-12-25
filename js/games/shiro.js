/* shiro.js — お城ドッカン。玉を飛ばして 相手のお城の石を くずす
 *
 *  お城は 6×4×6 のマスに 石を積んだもの(this.C[席][番号] = 1か0)。玉が当たると まわりの石が消え、ささえのない石は くずれ落ちる。
 *  玉は「うった時刻・向き・力」だけで きまるので(sh)、どの端末でも 同じ所に飛ぶ。当たったあとの石は それぞれの端末がすぐ消して、
 *  ホストの W.c(石を文字にしたもの)で そろえる。
 */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Kit: K } = TW, cl = U.clamp, PI = Math.PI, S = TW.Shiro = {};
const RD = 10.4, WX = 6, WZ = 4, WY = 6, BS = .8, NC = WX * WZ * WY, GR = 16, TH = .74, V0 = 8.6, V1 = 21.5, SH = 1.5, RB = 5.5, DR = 3.7, DH = 7.4;
/* 石のならび: 段ごとに x0,x1,z0,z1 */
const LAY = [[0, 6, 0, 4], [0, 6, 0, 4], [1, 5, 0, 4], [1, 5, 0, 4], [2, 4, 1, 3], [2, 4, 1, 3]], id = (x, y, z) => y * WX * WZ + z * WX + x, FULL = new Uint8Array(NC); LAY.forEach((l, y) => { for (let x = l[0]; x < l[1]; x++) for (let z = l[2]; z < l[3]; z++) FULL[id(x, y, z)] = 1; }); const NF = FULL.reduce((a, v) => a + v, 0);
const MAPS = S.MAPS = [
  { n: '青空の合戦場', th: 'meadow' }, { n: 'さくらの城下町', th: 'sakura' }, { n: '夏祭りの花火合戦', th: 'matsuri', sp: 1.6 }, { n: '雪の国', th: 'snow' }, { n: '海べの海賊砦', th: 'beach', wd: 2.6 }, { n: 'もみじ山', th: 'autumn' }, { n: '砂漠の強い風', th: 'desert', wd: 4.4 }, { n: '竹林のしのび城', th: 'bamboo' }, { n: 'マグマの鬼ヶ島', th: 'lava', sp: 1.6 }, { n: '月の城', th: 'space', g: .62 }, { n: 'おかしのお城', th: 'candy' }
];
const enc = c => { let s = ''; for (let i = 0; i < NC; i += 6) { let v = 0; for (let k = 0; k < 6; k++) v |= (c[i + k] || 0) << k; s += String.fromCharCode(48 + v); } return s.replace(/\\/g, '~'); }, dec = (s, c) => { for (let i = 0; i < s.length; i++) { const v = (s[i] === '~' ? 92 : s.charCodeAt(i)) - 48; for (let k = 0; k < 6 && i * 6 + k < NC; k++) c[i * 6 + k] = v >> k & 1; } };
const AM = S.AM = ['', '大玉', '3つ玉'];

class Shiro extends TW.Game {
  init() {
    const o = this.cfg.opt || {}, M = this.map, n = this.slots.length; this.dur = [60, 90, 150][o.t === undefined ? 1 : +o.t] || 90; this.sp = [.7, 1, 1.35][o.v === undefined ? 1 : +o.v] || 1; this.env = K.env(M.th); this.snap = 99; this.g0 = GR * (M.g || 1); const Q = this.team ? null : n === 2 ? [0, PI] : n === 3 ? [0, PI * 2 / 3, -PI * 2 / 3] : [0, PI / 2, PI, -PI / 2]; this.C = {}; this.PH = {}; this.hn = {}; this.ht = {};
    this.slots.forEach((s, i) => { const f = this.team ? (n === 2 ? [0, PI][i] : this.cfg.tm[s] ? [PI, -PI / 2][this.ix[s]] : [0, PI / 2][this.ix[s]]) : Q[i]; this.PH[s] = f; this.C[s] = FULL.slice(); this.hn[s] = 0; this.ht[s] = -9; Object.assign(this.A[s], { x: Math.sin(f) * RD, y: WY * BS, z: Math.cos(f) * RD, dir: f + PI, aim: 0, av: 0, cg: 0, cd: .6, hold: false, sg: -9, sc0: 0, n: 0, lk: -9, jy: 0, bk: 0, hits: 0, gd: 0, rs: -9, fy: WY * BS }); });
    Object.assign(this.W, { c: this.slots.reduce((q, s) => { q[s] = enc(FULL); return q; }, {}), hn: { ...this.hn }, dn: [0, 0, 0, 0], up: [-9, -9, -9, -9], am: [0, 0, 0, 0], bl: -9, bk: 1 }); this.B = []; this.db = []; this.build();
  }
  foc() { return this.A[this.me] && ((this.cfg.pl[this.me] && !this.cfg.pl[this.me].b) || !this.onl) ? this.A[this.me] : this.A[this.slots[0]]; }
  near1(s) { return s === this.foc().s; }
  /* お城の中の場所 ←→ 世界 */
  wd(s, x, z) { const f = this.PH[s], c = Math.cos(f), n = Math.sin(f); return [n * RD + x * c + z * n, c * RD - x * n + z * c]; }
  lc(s, X, Z) { const f = this.PH[s], c = Math.cos(f), n = Math.sin(f), x = X - n * RD, z = Z - c * RD; return [x * c - z * n, x * n + z * c]; }
  cc(k) { const x = k % WX, z = Math.floor(k / WX) % WZ, y = Math.floor(k / (WX * WZ)); return [(x + .5 - WX / 2) * BS, (y + .5) * BS, (z + .5 - WZ / 2) * BS]; }
  left(s) { let n = 0; const c = this.C[s]; for (let i = 0; i < NC; i++) n += c[i]; return n; }
  /* 立っている高さ(まん中の いちばん上の石) */
  top(s) { const c = this.C[s]; let h = 0; for (let y = 0; y < WY; y++) for (const x of [2, 3]) for (const z of [1, 2]) if (c[id(x, y, z)]) h = (y + 1) * BS; return Math.max(h, .1); }
  wind() { const w = this.map.wd; return w ? [Math.sin(this.simT * .21) * w, Math.cos(this.simT * .16 + 1) * w * .5] : [0, 0]; }
  bal() { const t = Math.max(0, this.simT), u = t - this.W.bl; if (u < 9 || t < 7) return null; const a = t * .5; return [Math.sin(a) * 3.6, 5.4 + Math.sin(t * 1.1) * .5, Math.cos(a) * 3.6]; }
  dirv(s, aim) { const f = this.PH[s]; return [-Math.sin(f) * Math.cos(aim) + Math.cos(f) * Math.sin(aim), -Math.cos(f) * Math.cos(aim) - Math.sin(f) * Math.sin(aim)]; }
  /* うつ玉の はじめの速さ */
  vel(s, aim, p) { const v = U.lerp(V0, V1, p) * Math.sqrt(this.map.g || 1), d = this.dirv(s, aim), h = Math.cos(TH) * v; return [d[0] * h, Math.sin(TH) * v, d[1] * h]; }
  /* 着地する所(お城は かんがえない) */
  land(s, aim, p, y0) { const v = this.vel(s, aim, p), g = this.g0, T = (v[1] + Math.sqrt(v[1] * v[1] + 2 * g * y0)) / g, a = this.A[s]; return [a.x + v[0] * T, a.z + v[2] * T, T]; }

  /* ---------- 1人の動き ---------- */
  step(a, inp, h, live) {
    a.cd -= h; a.gd -= h; a.jy = Math.max(0, a.jy - h * 2); a.bk = Math.max(0, a.bk - h * 4); a.x = Math.sin(this.PH[a.s]) * RD; a.z = Math.cos(this.PH[a.s]) * RD; a.y = 0; a.vx = a.vz = a.vy = 0; a.fy = a.fy > this.top(a.s) ? Math.max(this.top(a.s), a.fy - h * 9) : this.top(a.s); if (!live) { a.cg = 0; a.hold = false; return; }
    /* 向き。相手のお城の近くでは ゆっくりになる */ let sp = 1.25; for (const f of this.foes(a.s)) if (Math.abs(U.wrap(this.ang(a.s, f) - a.aim)) < .1) sp = .7; a.av = U.damp(a.av, inp.x * sp, 12, h); a.aim = cl(a.aim + a.av * h, -1.2, 1.2); a.dir = Math.atan2(...this.dirv(a.s, a.aim));
    if (inp.bp && a.gd <= 0) { a.gd = 5.5; a.sg = this.simT; a.hold = false; a.cg = 0; this.emit(a.s, 'gd'); }
    if (inp.a && a.cd <= 0) { if (!a.hold) { a.hold = true; a.ct = 0; if (this.near1(a.s)) A.play('fuse'); } a.ct += h * this.sp / 1.05; const u = a.ct % 2; a.cg = u < 1 ? u : 2 - u; } else if (a.hold) { a.hold = false; const k = this.simT - a.lk < .7 ? 0 : this.W.am[a.s]; if (k) a.lk = this.simT; a.cd = .85; this.emit(a.s, 'sh', ++a.n, U.q3(a.aim), U.q3(a.cg), k, U.q3(this.simT), U.q(a.fy + 1.1)); a.cg = 0; }
  }
  /* a から見た f の向き */
  ang(s, f) { const a = [Math.sin(this.PH[s]) * RD, Math.cos(this.PH[s]) * RD], b = [Math.sin(this.PH[f]) * RD, Math.cos(this.PH[f]) * RD], d = Math.atan2(b[0] - a[0], b[1] - a[1]), c = Math.atan2(-a[0], -a[1]); return -U.wrap(d - c); }

  /* ---------- 出来事 ---------- */
  on_sh(s, [n, aim, p, k, t0, y0]) { const a = this.A[s]; a.bk = 1; if (!a.mine) a.n = n; if (this.host && k) this.W.am[s] = 0; const w = this.wind(); for (const o of k === 2 ? [-.13, 0, .13] : [0]) { const v = this.vel(s, aim + o, p), b = { s, x: a.x, y: y0, z: a.z, vx: v[0], vy: v[1], vz: v[2], k, t: 0, wx: w[0], wz: w[1], hs: -1 }; const m = Math.min(1.2, this.simT - t0); for (let q = 0; q < m; q += 1 / 60) if (!this.fly(b, 1 / 60)) break; if (!b.dead) this.B.push(b); } FX.smoke(a.x, y0, a.z, 5, '#ffffff', .6); if (this.near1(s)) { A.play('cannon'); H.vib(30); R.shake(.1); } else A.at('cannon', .25); }
  on_gd(s) { const a = this.A[s]; if (!a.mine) a.sg = this.simT; if (this.near1(s)) A.play('shield'); else A.at('shield', .4); }
  guard(s) { return this.simT - this.A[s].sg < SH; }
  /* 玉を すすめる。false=おわり */
  fly(b, h) {
    b.t += h; b.vy -= this.g0 * h; b.vx += b.wx * h; b.vz += b.wz * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; const r = b.k === 1 ? .55 : .32;
    /* 風船 */ if (this.host && b.s >= 0) { const q = this.bal(); if (q && Math.hypot(q[0] - b.x, q[1] - b.y, q[2] - b.z) < 1.35 + r) { this.W.bl = U.q(this.simT); this.W.bk = 3 - this.W.bk; this.W.am[b.s] = this.W.bk; this.hemit('pb', b.s, this.W.bk, U.q(q[0]), U.q(q[1]), U.q(q[2])); b.dead = 1; return false; } }
    for (const v of this.slots) { if (v === b.s || (this.same(v, b.s) && !b.rf)) continue; const [x, z] = this.lc(v, b.x, b.z); if (Math.abs(x) > 4.2 || Math.abs(z) > 4.2) continue;
      /* まもりの かべ */ if (this.guard(v) && Math.hypot(x / DR, b.y / DH, z / DR) < 1) { const f = b.s, T = 1.35, t = this.wd(f, 0, 0); b.vx = (t[0] - b.x) / T; b.vz = (t[1] - b.z) / T; b.vy = (1.9 - b.y + .5 * this.g0 * T * T) / T; b.wx = b.wz = 0; b.s = v; b.rf = 1; b.t = 0; FX.hit(b.x, b.y, b.z, '#8fe0ff'); if (this.near1(v)) { A.play('parry'); H.vib(40); H.banner('はね返した！', 'good sub', 900); } else if (this.near1(f)) H.banner('はね返された！', 'bad sub', 900); return true; }
      const i = Math.floor(x / BS + WX / 2), j = Math.floor(b.y / BS), k = Math.floor(z / BS + WZ / 2); if (i >= 0 && i < WX && k >= 0 && k < WZ && j >= 0 && j < WY && this.C[v][id(i, j, k)]) { this.boom(b, v, x, b.y, z); b.dead = 1; return false; } }
    if (b.y < .1) { FX.smoke(b.x, .1, b.z, 6, '#d8c8a8', .7); FX.ring(b.x, 0, b.z, 1.5, '#ffffff', .3); if (Math.hypot(b.x - this.foc().x, b.z - this.foc().z) < 12) A.at('drop', .5); b.dead = 1; return false; } if (b.t > 7) { b.dead = 1; return false; } return true;
  }
  /* 当たった: まわりの石を 消して、ささえのない石を 落とす */
  boom(b, v, x, y, z) {
    const c = this.C[v], r = b.k === 1 ? 2.15 : 1.38, L = []; for (let i = 0; i < NC; i++) if (c[i]) { const q = this.cc(i); if ((q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2 < r * r) { c[i] = 0; L.push(i); } } const F = this.unsup(c); for (const i of F) c[i] = 0; const n = L.length + F.length; if (!n) return; this.hn[v]++; this.ht[v] = this.simT;
    const w = this.wd(v, x, z); FX.explode(w[0], y, w[1], b.k === 1 ? 1.2 : .7); const m = Math.hypot(b.vx, b.vz) || 1; for (const i of L) this.bit(v, i, b.vx / m * 5, U.rr(3, 7), b.vz / m * 5, 0); for (const i of F) this.bit(v, i, U.rr(-1, 1), U.rr(-1, 1), U.rr(-1, 1), U.rr(0, .12)); if (this.near1(v)) { A.play('boom'); A.play('crack'); H.vib(90); R.shake(.35); } else if (this.near1(b.s)) { A.play('boom'); H.vib(40); } else A.at('boom', .3);
    if (this.near1(b.s)) FX.pop(w[0], y + 1.4, w[1], '+' + n, n > 14 ? '#ffd23f' : '#ffffff', .9 + Math.min(.9, n / 24)); this.A[b.s].jy = 1; if (this.host) { this.W.c[v] = enc(c); this.W.hn[v] = this.hn[v]; this.add(b.s, n); this.A[b.s].hits++; if (n > 15) this.hemit('bg', b.s, v, n); if (this.left(v) < NF * .16 && !this.W.dn[v]) this.fall(v, b.s); }
  }
  /* 地面まで つながっていない石 */
  unsup(c) { const D = new Int8Array(NC).fill(9), Q = []; for (let x = 0; x < WX; x++) for (let z = 0; z < WZ; z++) { const i = id(x, 0, z); if (c[i]) { D[i] = 0; Q.push(i); } } while (Q.length) { const i = Q.shift(), x = i % WX, z = Math.floor(i / WX) % WZ, y = Math.floor(i / (WX * WZ)), d = D[i]; const go = (X, Y, Z, w) => { if (X < 0 || Z < 0 || Y < 0 || X >= WX || Z >= WZ || Y >= WY) return; const j = id(X, Y, Z); if (!c[j] || D[j] <= d + w) return; D[j] = d + w; if (w) Q.push(j); else Q.unshift(j); }; if (d > 2) continue; go(x, y + 1, z, 0); go(x + 1, y, z, 1); go(x - 1, y, z, 1); go(x, y, z + 1, 1); go(x, y, z - 1, 1); go(x, y - 1, z, 1); } const L = []; for (let i = 0; i < NC; i++) if (c[i] && D[i] > 2) L.push(i); return L; }
  bit(v, i, vx, vy, vz, dl) { const q = this.cc(i), w = this.wd(v, q[0], q[2]); if (this.db.length > 150) this.db.shift(); this.db.push({ x: w[0], y: q[1], z: w[1], vx, vy, vz, t: -dl, r: Math.random() * 6, w: U.rr(-7, 7), c: this.bcol(v, i) }); }
  /* 落城 */
  fall(v, s) { const W = this.W, n = this.left(v); W.dn[v] = U.q(this.simT); this.C[v].fill(0); this.hn[v]++; W.hn[v] = this.hn[v]; W.c[v] = enc(this.C[v]); this.add(s, n + 10); this.hemit('fa', v, s, n); }
  hon_fa([v, s, n]) { const c = this.C[v]; for (let i = 0; i < NC; i++) if (FULL[i] && Math.random() < .35) this.bit(v, i, U.rr(-3, 3), U.rr(1, 6), U.rr(-3, 3), U.rr(0, .3)); c.fill(0); this.hn[v] = Math.max(this.hn[v], this.W.hn[v]); const w = this.wd(v, 0, 0); FX.explode(w[0], 1.6, w[1], 2); FX.firework(w[0], 6, w[1], this.col(s), 1.4, 26); H.log(this.nm(s) + 'が ' + this.nm(v) + 'の お城を 落とした！', this.col(s)); if (this.near1(v)) { A.play('lose'); H.banner('お城が くずれた！', 'bad', 1500); H.vib(200); R.shake(.6); } else if (this.near1(s)) { A.play('fan'); H.banner('落城！ +10', 'good', 1300); } A.play('boom'); void n; }
  hon_bg([s, v, n]) { if (this.near1(s)) H.banner('大くずれ！ +' + n, 'good sub', 1000); void v; }
  hon_up([v]) { this.C[v] = FULL.slice(); this.W.up[v] = this.simT; const w = this.wd(v, 0, 0); FX.smoke(w[0], .3, w[1], 16, '#e8dcc0', 1.3); if (this.near1(v)) { A.play('dodon'); H.banner('新しい お城が 建った！', 'good sub', 1100); } }
  hon_pb([s, k, x, y, z]) { FX.confetti(x, y, z, 26, 1.5, 6); FX.pop(x, y + 1, z, AM[k] + ' ゲット！', '#ffd23f', 1); if (this.near1(s)) { A.play('chest'); H.banner('つぎの玉が「' + AM[k] + '」に！', 'good sub', 1200); } else A.at('pop', .6); }
  hostStep() {
    const W = this.W, t = this.simT; for (const v of this.slots) if (W.dn[v] && t > W.dn[v] + RB && t < this.dur - 2) { W.dn[v] = 0; this.C[v] = FULL.slice(); this.hn[v]++; W.hn[v] = this.hn[v]; W.c[v] = enc(FULL); W.up[v] = U.q(t); this.hemit('up', v); }
  }
  onW(o, w) { if (this.host) return; for (const s of this.slots) { if (!w.c || w.c[s] === undefined) continue; const n = w.hn[s]; if (n < this.hn[s] && this.simT - this.ht[s] < 1) continue; if (n === this.hn[s] && o.c && o.c[s] === w.c[s] && this.ok1) continue; const c = this.C[s], q = c.slice(); dec(w.c[s], c); if (this.simT > 1) for (let i = 0; i < NC; i++) if (q[i] && !c[i] && Math.random() < .6) this.bit(s, i, U.rr(-2, 2), U.rr(0, 4), U.rr(-2, 2), 0); this.hn[s] = n; } this.ok1 = 1; }
  local(h, live) {
    for (let i = this.B.length - 1; i >= 0; i--) if (!live || !this.fly(this.B[i], h)) this.B.splice(i, 1); for (let i = this.db.length - 1; i >= 0; i--) { const d = this.db[i]; d.t += h; if (d.t < 0) continue; d.vy -= 20 * h; d.x += d.vx * h; d.y += d.vy * h; d.z += d.vz * h; if (d.y < .25 && d.vy < 0) { d.y = .25; d.vy *= -.3; d.vx *= .6; d.vz *= .6; d.w *= .5; } if (d.t > 1.5) this.db.splice(i, 1); }
    for (const s of this.slots) { const a = this.A[s]; if (!a.mine) { a.bk = Math.max(0, a.bk - h * 4); a.jy = Math.max(0, a.jy - h * 2); const q = this.top(s); a.fy = a.fy > q ? Math.max(q, a.fy - h * 9) : q; } }
    if (live && !this.lt && this.simT > this.dur - 15) { this.lt = 1; if (this.simT < this.dur - 13) { H.banner('のこり15秒！', 'good', 1100); A.play('gong'); } }
  }
  timeUp() { /* のこった石の ボーナス */ let b = this.slots[0]; for (const s of this.slots) { this.add(s, Math.round(this.left(s) / 4)); if (this.left(s) > this.left(b)) b = s; } this.finish(null, 'お城が いちばん のこった人: ' + this.nm(b) + '（石4つで +1点）'); }
  scSub(s) { const n = Math.round(this.left(s) / NF * 100); return this.W.dn[s] ? 'くずれた' : '🏯' + n + '%'; }

  /* ---------- CPU ---------- */
  bot(a, b, h) {
    const t = this.simT, lv = this.demo ? 2 : this.lv, o = { x: 0, y: 0 }; /* まもる */ if (a.gd <= 0 && !this.W.dn[a.s]) for (const q of this.B) { if (q.s === a.s || (this.same(q.s, a.s) && !q.rf)) continue; const [x, z] = this.lc(a.s, q.x, q.z), d = Math.hypot(x, z), v = Math.hypot(q.vx, q.vz); if (d < v * .55 && d > 3 && (q.vx * (a.x - q.x) + q.vz * (a.z - q.z)) / (d * v) > .97 && b.gq !== q) { b.gq = q; if (Math.random() < [.12, .3, .55][lv]) { o.bp = true; return o; } } }
    if (b.tg === undefined || b.n !== a.n) { b.n = a.n; const F = this.foes(a.s).filter(f => !this.W.dn[f] || t > this.W.dn[f] + 3.4), G = F.length ? F : this.foes(a.s); let bs = -1e9; b.tg = G[0]; for (const f of G) { const v = Math.random() * 2 + (this.W.sc[f] || 0) * [.002, .006, .01][lv] + this.left(f) * .008; if (v > bs) { bs = v; b.tg = f; } } b.bl = this.bal() && Math.random() < [.12, .25, .4][lv] && !this.W.am[a.s]; b.ea = U.rr(-1, 1) * [.22, .12, .05][lv]; b.ep = U.rr(-1, 1) * [.17, .09, .035][lv]; b.wt = t + [1.7, .85, .25][lv] * U.rr(.6, 1.5); b.p = null; }
    if (b.tg === undefined) return o; let aim, d; if (b.bl && this.bal()) { const T = 1.0, sv = this.simT; this.simT = sv + T; const q = this.bal() || [0, 5, 0]; this.simT = sv; aim = -U.wrap(Math.atan2(q[0] - a.x, q[2] - a.z) - Math.atan2(-a.x, -a.z)); d = Math.hypot(q[0] - a.x, q[2] - a.z) + 3.4; } else { aim = this.ang(a.s, b.tg); const p = this.wd(b.tg, 0, 0); d = Math.hypot(p[0] - a.x, p[1] - a.z) - .7; } const w = this.wind(); void w; const e = aim + b.ea - a.aim; o.x = Math.abs(e) < .012 ? 0 : cl(e * 7, -1, 1); if (t < b.wt || Math.abs(e) > .05 || a.cd > 0) return o;
    if (b.p === null) { /* とどく力を さがす */ let lo = 0, hi = 1; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2, q = this.land(a.s, aim, m, a.fy + 1.1), r = Math.hypot(q[0] - a.x, q[1] - a.z); if (r < d) lo = m; else hi = m; } b.p = cl(lo + b.ep, .03, .99); } o.a = !(a.hold && a.cg >= b.p - .012 && (a.ct % 2) < 1); return o;
  }
  packX(a) { return [U.q3(a.aim), a.hold ? U.q(a.cg) : -1, this.guard(a.s) ? 1 : 0]; }
  unpackX(a, r, i) { a.aim = r[i]; a.hold = r[i + 1] >= 0; a.cg = Math.max(0, r[i + 1]); }
}
TW.ShiroG = Shiro; S.K = { RD, WX, WZ, WY, BS, NC, NF, FULL, SH, DR, DH, RB, id };
const sg = (o, k, d, L2) => '<div class="seg" data-o="' + k + '">' + L2.map((t, i) => '<button data-v="' + i + '" class="' + ((o[k] === undefined ? d : o[k]) === String(i) ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
TW.def({ id: 'shiro', n: 'お城ドッカン', sub: '玉を飛ばして 相手の城をくずす', cols: ['#e8692e', '#5a4a7a'], orient: 'land', dur: 90, bgm: 'action', mapd: MAPS, mapL: '合戦場', cls: Shiro, score: v => v + '点',
  opts: o => { if (!o.st || !'012'.includes(o.st)) o.st = '1'; if (!o.sv || !'012'.includes(o.sv)) o.sv = '1'; return '<span>時間</span>' + sg(o, 'st', '1', ['1分', '1分半', '2分半']) + '<span>ゲージの速さ</span>' + sg(o, 'sv', '1', ['ゆっくり', 'ふつう', 'はやい']); }, inf: o => '<em>' + ['1分', '1分半', '2分半'][o.st === undefined ? 1 : +o.st] + '</em>' + (o.sv && o.sv !== '1' ? '<em>ゲージ ' + ['ゆっくり', '', 'はやい'][+o.sv] + '</em>' : ''), cupOpt: () => ({ st: '0', sv: '1' }), pack: o => ({ t: cl(o.st === undefined ? 1 : +o.st, 0, 2), v: cl(o.sv === undefined ? 1 : +o.sv, 0, 2) }),
  ctl: (t, m) => [[m ? 'スティック' : 'A / D', 'ねらう'], [m ? 'うつ' : 'スペース', '発射', 'A'], [m ? 'まもる' : 'K', 'はね返す', 'B']], pad: () => ['stick', 'うつ', 'まもる'] });
})();
