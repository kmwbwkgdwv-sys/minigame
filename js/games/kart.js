/* kart.js — ぶっとびカート。アクセルは自動。まがる・ドリフト(はなすと加速)・アイテムだけの かんたんカート
 *
 *  a.dir=車の向き a.vd=すすむ向き(ドリフトや氷では 向きに おくれてついてくる) a.sp=速さ a.q=コースの中の場所 {i,f,u} a.lap=まわった数 a.pr=進んだ長さ
 *  投げた物(this.ob)は、投げた人の「出来事」から みんなの端末で 同じように動かす。当たったかどうかは 当たった人の端末が決める
 */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A } = TW, KT = TW.KT, NO = TW.NOIN, PI = Math.PI, cl = U.clamp, mod = (a, n) => ((a % n) + n) % n;
const GR = 21, BASE = 9000, LAST = 25, CHG = [.85, 1.75, 2.9], BT = [.65, 1.15, 1.8];
/* アイテム。w=1位〜4位の 出やすさ */
const IT = KT.IT = {
  dash: { e: TW.Art.icon('dango'), n: 'ダッシュだんご', w: [1.2, 3, 3, 2] }, dash3: { e: TW.Art.icon('dango'), n: 'だんご3本', c: 3, w: [0, .6, 2, 3] }, suika: { e: TW.Art.icon('melon'), n: 'すいかの皮', w: [4, 2.6, 1.2, .4] }, temari: { e: TW.Art.icon('temari0'), n: 'はずむ手まり', w: [2, 2.6, 2, 1] },
  roket: { e: TW.Art.icon('fire'), n: 'おいかけ花火', w: [0, 2.2, 2.6, 2.2] }, bomb: { e: TW.Art.icon('blast'), n: 'どっかん玉', w: [1.6, 1.4, 1.2, .8] }, tate: { e: TW.Art.icon('umbrella'), n: 'まもりがさ', w: [2.6, 1.4, .8, .3] }, jisha: { e: TW.Art.icon('magnet'), n: 'じしゃく', w: [0, 1, 1.6, 1.6] }, happi: { e: TW.Art.icon('star'), n: 'むてきはっぴ', w: [0, .15, .9, 2.2] }, kami: { e: TW.Art.icon('bolt'), n: 'かみなりだいこ', w: [0, 0, .5, 1.6] }
};
const IK = Object.keys(IT);

class Kart extends TW.Game {
  init() {
    const o = this.cfg.opt || {}, M = this.map; this.T = new KT.Track(M, +o.mi); const T = this.T; this.L = Math.max(1, Math.round([2, 3, 5][o.l === undefined ? 1 : +o.l] * (M.lg ? .6 : 1))); this.V0 = [17.8, 21, 24.5][o.v === undefined ? 1 : +o.v]; this.itm = o.i === undefined ? true : +o.i > 0; this.noTimer = true; this.timerTxt = ''; this.snap = 10; this.xmax = .25; this.dur = 300; this.gv = GR * (M.lg || 1);
    Object.assign(this.W, { fn: [0, 0, 0, 0], ft: 0 }); this.ob = []; this.oid = 0; this.rk = this.slots.slice(); this.zp = 0; this.env = TW.Kit.env(M.th);
    this.slots.forEach((s, k) => { const a = this.A[s], i = T.n - 4 - k * 3, u = (k % 2 ? 1 : -1) * 2.1, p = T.at(i, u); Object.assign(a, { x: p[0], y: p[1], z: p[2], q: { i, f: 0, u }, dir: Math.atan2(T.fx[i], T.fz[i]), sp: 0, vd: 0, sw: 0, lap: -1, pr: 0, dr: 0, ch: 0, hop: 0, bo: 0, spn: 0, tum: 0, sh: 0, star: 0, tate: 0, mg: 0, it: null, rl: 0, rs: 0, iv: 0, fn: 0, air: 0, vy: 0, si: i, slp: 0, ds: 0, wv: 0, wh: 0, vk: 1, off: 0, dy: 0, tr: 0 }); a.vd = a.vdir = a.dir; T.loc(a.x, a.z, i, a.q); a.pr = this.prg(a); });
    this.st0 = 0; this.build();
  }
  prg(a) { return a.lap * this.T.L + this.T.s(a.q); }
  rank(s) { return this.rk.indexOf(s); }

  /* ---------- 動き ---------- */
  step(a, inp, h, live) {
    const T = this.T, q = a.q, me = this.isMe(a.s), t = this.simT; for (const k of ['bo', 'spn', 'tum', 'sh', 'star', 'tate', 'mg', 'iv', 'hop', 'slp']) if (a[k] > 0) a[k] = Math.max(0, a[k] - h);
    if (a.rs > 0) { a.rs -= h; a.vx = a.vz = a.sp = 0; if (a.rs <= 0) this.back(a); return; }
    if (a.fn && !(this.demo && a.s)) inp = Object.assign({}, NO, this.auto(a, this.brain[a.s], h)); const go = live || (this.W.ov && a.fn) ? 1 : 0, ko = a.spn > 0 || a.tum > 0; if (!go) inp = NO;
    /* ロケットスタート: 「1」のあいだに ドリフトを おしはじめる */
    if (live && !a.go) { a.go = 1; if (a.pre) { a.bo = 1.1; a.sp = 9; this.emit(a.s, 'rk'); } }
    const st = ko ? 0 : cl(inp.x, -1, 1), hold = inp.a && !ko, br = inp.y < -.6 && Math.abs(inp.x) < .6; a.sw = U.damp(a.sw, st, 10, h);
    /* ドリフト */
    if (inp.ap && !a.air && !ko && a.sp > 5 && !a.dr) { a.hop = .2; a.wt = .35; if (me) A.play('jump'); } if (a.wt > 0) a.wt -= h;
    if (hold && !a.dr && !a.air && a.sp > 9 && a.hop < .12 && a.wt > -9 && Math.abs(st) > .3 && a.dh) { a.dr = Math.sign(st); a.ch = 0; } a.dh = hold;
    if (a.dr) { if (!hold || a.sp < 7 || ko) { const v = this.lvl(a); if (!hold && v && !ko) { a.bo = Math.max(a.bo, BT[v - 1]); this.emit(a.s, 'mt', v); } a.dr = 0; a.ch = 0; } else if (!a.air) a.ch += h * (1 + .45 * Math.max(0, st * a.dr)); }
    /* 空中で ドリフトを おすと きめポーズ → 着地で加速 */
    if (a.air && a.at > .12 && inp.ap && !a.tr) { a.tr = 1; if (me) A.play('whoosh'); }
    /* 速さ */
    const fast = a.bo > 0 || a.star > 0, off = a.off && !fast && !a.air; let V = this.V0 * a.vk * (off ? .5 : 1) * (a.bo > 0 ? 1.42 : 1) * (a.star > 0 ? 1.14 : 1) * (a.sh > 0 ? .7 : 1) * (a.mg > 0 ? 1.22 : 1) * (a.dr ? .975 : 1); if (!go) V = 0; if (br) V = -5; if (ko) V = this.V0 * .12;
    a.sp = U.damp(a.sp, V, a.sp < V ? (a.bo > 0 ? 5 : a.sp < 4 ? 2 : 1.15) : ko ? 3.4 : br ? 2.6 : off ? 2.8 : 1.5, h);
    /* まがる */
    const sk = cl(Math.abs(a.sp) / 7, 0, 1) * (a.sp < 0 ? -1 : 1), ice = T.ic[q.i] && !a.air; let w = a.dr ? a.dr * (1.42 + .98 * cl(a.sw * a.dr, -1, 1)) : a.sw * 1.72; if (a.air) w *= .35; if (a.sh > 0) w *= 1.1; a.dir = U.wrap(a.dir - w * sk * h);
    const gp = a.air ? 1.2 : ko ? 1.5 : a.slp > 0 ? 1 : ice ? (a.dr ? 1.7 : 2.6) : a.dr ? 4.4 : 13; a.vd = U.angDamp(a.vd, a.dir, gp, h);
    const kd = Math.exp(-3.2 * h); a.kx *= kd; a.kz *= kd; const x0 = a.x, z0 = a.z; a.vx = Math.sin(a.vd) * a.sp + a.kx; a.vz = Math.cos(a.vd) * a.sp + a.kz; a.x += a.vx * h; a.z += a.vz * h;
    if (go) this.bump(a, h);
    /* コースの どこにいるか */
    const i0 = q.i; T.loc(a.x, a.z, i0, q); if (i0 > T.n * .8 && q.i < T.n * .2) a.lap++; else if (i0 < T.n * .2 && q.i > T.n * .8) a.lap--; a.pr = this.prg(a); a.off = Math.abs(q.u) > q.w + .25 && !T.nw[q.i] ? 1 : 0;
    if (go) this.wall(a, h);
    /* 高さ */
    const g = T.h(q); if (!a.air) { if (g === null || g < a.y - .32) { a.air = 1; a.at = 0; a.vy = Math.max(0, a.cl || 0); a.tr = 0; } else { a.cl = U.lerp(a.cl || 0, (g - a.y) / h, .35); a.y = g; if (!T.gap[q.i] && !T.nw[q.i] && Math.abs(q.u) < q.w) a.si = q.i; } }
    if (a.air) { a.at += h; a.vy -= this.gv * h; a.y += a.vy * h; if (g !== null && a.y <= g && a.vy <= 0) { if (a.y > g - 2.2) { a.air = 0; const hd = a.at > .3; a.y = g; a.cl = 0; if (hd) { for (let k = 0; k < 4; k++) FX.dust(a.x, a.y, a.z); if (me) { A.play('hit'); R.shake(.08); } } if (a.tr && !ko) { a.bo = Math.max(a.bo, .75); this.emit(a.s, 'tr'); } a.tr = 0; } } if (a.y < T.y[q.i] - 7) { a.rs = .75; a.fl++; this.emit(a.s, 'fa'); } }
    if (go) { this.things(a, inp, h); /* ぎゃくそう: しばらく続いたら 正しい向きに もどす */ const c = Math.sin(a.dir) * q.fx + Math.cos(a.dir) * q.fz; a.wv = c < -.35 && a.sp > 2 && !ko ? a.wv + h : 0; if (a.wv > 1.5 || (c < .2 && Math.abs(a.sp) < 3.5 && !br && !ko)) a.dir = U.angDamp(a.dir, Math.atan2(q.fx, q.fz), 3.2, h); }
    if (!a.fn && a.lap >= this.L && live) { a.fn = U.q(t); this.emit(a.s, 'go', a.fn); }
  }
  lvl(a) { return a.ch > CHG[2] ? 3 : a.ch > CHG[1] ? 2 : a.ch > CHG[0] ? 1 : 0; }
  /* 落ちた人を 道に もどす。道の切れ目で落ちたら 切れ目の先から */
  back(a) { const T = this.T; let i = a.si; for (let k = 0; k < 40; k++) if (T.gap[(i + k) % T.n]) { let j = i + k; while (T.gap[j % T.n]) j++; i = j + 3; break; } if (i >= T.n && a.q.i > T.n * .5) a.lap++; i = mod(i, T.n); const p = T.at(i, 0); Object.assign(a, { x: p[0], y: p[1] + 2.2, z: p[2], vy: 0, air: 1, at: .2, sp: 11, dir: Math.atan2(T.fx[i], T.fz[i]), kx: 0, kz: 0, dr: 0, ch: 0, iv: 1.8, spn: 0, tum: 0, rs: 0, cl: 0, tr: 0 }); a.vd = a.vdir = a.dir; T.loc(a.x, a.z, i, a.q); a.pr = this.prg(a); }
  /* カベ: すべるように 向きを そろえる。引っかかって 止まることはない */
  wall(a, h) {
    const T = this.T, q = a.q, m = q.w + T.gw - .85; if (T.nw[q.i] || (T.gap[q.i] && a.air) || Math.abs(q.u) <= m || a.y > T.y[q.i] + 2.4 && !a.off) return; const s = Math.sign(q.u), d = Math.abs(q.u) - m, rx = -q.fz, rz = q.fx; a.x -= rx * s * d; a.z -= rz * s * d; q.u = s * m; const out = (Math.sin(a.vd) * rx + Math.cos(a.vd) * rz) * s, k = (a.kx * rx + a.kz * rz) * s; if (k > 0) { a.kx -= rx * s * k * 1.6; a.kz -= rz * s * k * 1.6; }
    if (out > .02) { const tg = Math.atan2(q.fx, q.fz), bw = Math.cos(U.wrap(a.vd - tg)) < 0 ? PI : 0; if (out > .25 && a.sp > 9 && t9(this, a)) { this.emit(a.s, 'wl'); a.kx -= rx * s * 3.2; a.kz -= rz * s * 3.2; a.sp *= 1 - out * .55; } a.sp *= 1 - out * .035; a.vd = U.angDamp(a.vd, tg + bw, 16, h); a.dir = U.angDamp(a.dir, tg + bw, 9, h); if (out > .5) { a.dr = 0; a.ch = 0; } }
  }
  /* 車どうし */
  bump(a, h) {
    for (const b of this.A) { if (!b || b === a || b.rs > 0 || a.rs > 0) continue; const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), m = 1.95 * (a.sh > 0 || b.sh > 0 ? .8 : 1); if (d >= m || d < .001 || Math.abs(a.y - b.y) > 1.6) continue; const nx = dx / d, nz = dz / d, p = (m - d) * .5; a.x += nx * p; a.z += nz * p; const rv = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (b.star > 0 && !(a.star > 0)) { this.hurt(a, 'star', -1); continue; } if (rv < -1 && !a.star) { const f = Math.min(5, -rv * .55 + 1); a.kx += nx * f; a.kz += nz * f; if (this.simT > (a.bt || 0)) { a.bt = this.simT + .4; this.emit(a.s, 'bp'); } } }
  }
  /* しかけ・板・アイテム */
  hzAt(z, t) { const T = this.T; if (z.t === 'fire' || z.t === 'jelly' || z.t === 'drum' || z.t === 'pudl') return [z.x, z.y, z.z]; const p = T.at(z.i, Math.sin(t * z.v + z.ph) * z.A * T.mir); return p; }
  fire(z, t) { const u = mod(t + z.ph, z.v) / z.v; return u < .42 ? 1 : u > .84 ? .15 : 0; }
  things(a, inp, h) {
    const T = this.T, t = this.simT, me = this.isMe(a.s), q = a.q, nr = (i, d) => { const k = mod(i - q.i + T.n / 2, T.n) - T.n / 2; return Math.abs(k) < d; }; if (a.air && a.y > T.y[q.i] + 1.6) { /* とんでいる間は 当たらない */ } else {
      for (const b of T.bst) if (nr(b.i, 5)) { const X = a.x - b.x, Z = a.z - b.z, f = X * Math.sin(b.ry) + Z * Math.cos(b.ry), u = X * Math.cos(b.ry) - Z * Math.sin(b.ry); if (Math.abs(f) < b.d && Math.abs(u) < b.w + .5) { if (a.bo < .7) this.emit(a.s, 'pd'); a.bo = Math.max(a.bo, .95); } }
      for (const z of T.hz) if (nr(z.i, 7)) { const p = this.hzAt(z, t), d = Math.hypot(a.x - p[0], a.z - p[2]); if (z.t === 'pudl') { if (d < 2.3 && a.slp <= 0 && !a.star) { a.slp = .8; a.kx += (Math.random() - .5) * 6; a.sp *= .86; if (me) A.play('splash'); FX.splash(a.x, a.y, a.z); } continue; } if (z.t === 'fire') { if (d < 1.9 && this.fire(z, t) === 1) this.hurt(a, 'fire', -1); continue; } const r = z.t === 'drum' || z.t === 'jelly' ? 2.1 : 1.95; if (d > r) continue; if (z.t === 'drum' || z.t === 'jelly') { const nx = (a.x - p[0]) / (d || 1), nz = (a.z - p[2]) / (d || 1); a.x = p[0] + nx * r; a.z = p[2] + nz * r; if (t > (a.bt || 0)) { a.bt = t + .3; a.kx = nx * 11; a.kz = nz * 11; a.sp *= .72; a.dr = 0; this.emit(a.s, 'bn', T.hz.indexOf(z)); } } else this.hurt(a, z.t, -1); }
      if (this.itm) for (let k = 0; k < T.box.length; k++) { const b = T.box[k]; if (t < b.t + 3 || !nr(b.i, 4)) continue; if (Math.hypot(a.x - b.x, a.z - b.z) < 1.45) { b.t = t; this.emit(a.s, 'bx', k); if (!a.it && a.rl <= 0) a.rl = 1.35; } }
    }
    if (a.rl > 0) { a.rl -= h; if (a.rl <= 0) { a.rl = 0; const k = this.draw1(a); a.it = { k, n: IT[k].c || 1 }; if (me) A.play('ok'); } } if (inp.bp && a.it && a.spn <= 0 && a.tum <= 0 && !a.fn) this.use(a, inp);
    /* 前の車の うしろに つくと 風よけで 速くなる */ let sl = 0; if (!a.air) for (const b of this.A) if (b && b !== a && b.rs <= 0) { const X = b.x - a.x, Z = b.z - a.z, f = X * Math.sin(a.vd) + Z * Math.cos(a.vd), u = Math.abs(X * Math.cos(a.vd) - Z * Math.sin(a.vd)); if (f > 2.5 && f < 13 && u < 1.5) sl = 1; } a.ds = sl && a.sp > this.V0 * .8 ? a.ds + h : 0; if (a.ds > 1.6) { a.ds = 0; a.bo = Math.max(a.bo, .7); this.emit(a.s, 'sl'); }
    /* 投げられた物 */ if (a.iv <= 0) for (const o of this.ob) { if (o.dead || (o.own === a.s && o.t < (o.k === 'temari' ? .8 : .6)) || a.fn) continue; const d = Math.hypot(a.x - o.x, a.z - o.z); if (o.k === 'bomb') { if (o.bz && d < 4.2 && Math.abs(a.y - o.y) < 3) this.hurt(a, 'bomb', o.id); continue; } if (d < (o.k === 'suika' ? 1.5 : 1.75) && Math.abs(a.y - o.y) < 1.8 && (o.k !== 'suika' || !a.air)) this.hurt(a, o.k, o.id); }
  }
  draw1(a) { const r = this.slots.length === 4 ? this.rank(a.s) : Math.round(this.rank(a.s) * 3 / Math.max(1, this.slots.length - 1)), gap = this.lead - a.pr, w = IK.map(k => { let v = IT[k].w[r]; if (gap > 120 && (k === 'happi' || k === 'dash3' || k === 'roket')) v *= 1.8; if (gap < 45 && (k === 'happi' || k === 'kami')) v *= .3; return v; }); let q = Math.random() * w.reduce((x, y) => x + y, 0); for (let i = 0; i < IK.length; i++) { q -= w[i]; if (q < 0) return IK[i]; } return 'dash'; }
  hurt(a, k, id) {
    if (a.iv > 0 || a.rs > 0 || a.spn > 0 || a.tum > 0) return; if (a.star > 0) { if (id >= 0) this.emit(a.s, 'hi', IK.indexOf(k), id, 2); return; } if (a.tate > 0) { a.tate = 0; a.iv = .8; this.emit(a.s, 'hi', IK.indexOf(k), id, 1); return; }
    const big = k === 'roket' || k === 'bomb' || k === 'snow' || k === 'fire'; if (big) { a.tum = 1.25; a.vy = 6.5; a.air = 1; a.at = 0; a.tr = 0; } else a.spn = 1.05; a.sp *= big ? .25 : .4; a.bo = 0; a.dr = 0; a.ch = 0; a.iv = (big ? 1.25 : 1.05) + 1.1; this.emit(a.s, 'hi', IK.indexOf(k), id, 0);
  }
  /* ---------- アイテムを使う ---------- */
  use(a, inp) {
    const k = a.it.k; if (--a.it.n <= 0) a.it = null; const fd = inp.y > .45, F = [Math.sin(a.dir), Math.cos(a.dir)];
    if (k === 'dash' || k === 'dash3') { a.bo = Math.max(a.bo, 1.35); this.emit(a.s, 'ds'); return; } if (k === 'tate') { a.tate = 12; this.emit(a.s, 'us', 0); return; } if (k === 'jisha') { a.mg = 3.6; this.emit(a.s, 'us', 1); return; } if (k === 'happi') { a.star = 6.5; a.spn = a.tum = 0; this.emit(a.s, 'us', 2); return; } if (k === 'kami') { this.emit(a.s, 'zp'); return; }
    const id = a.s * 100 + (this.oid = (this.oid + 1) % 100); let x = a.x, z = a.z, dir = a.dir, e = 0; if (k === 'suika') { const d = fd ? 9 : -2.4; x += F[0] * d; z += F[1] * d; e = fd ? 1 : 0; } else if (k === 'temari') { if (inp.y < -.45) dir += PI; x += Math.sin(dir) * 2.2; z += Math.cos(dir) * 2.2; } else if (k === 'bomb') { e = fd || inp.y > -.3 ? 1 : 0; const d = e ? 2 : -2; x += F[0] * d; z += F[1] * d; } else if (k === 'roket') { const r = this.rank(a.s); e = -1; for (let j = r - 1; j >= 0; j--) { const s = this.rk[j]; if (!this.same(s, a.s) && !this.A[s].fn) { e = s; break; } } x += F[0] * 2; z += F[1] * 2; }
    this.emit(a.s, 'it', IK.indexOf(k), id, U.q(x), U.q(z), U.q(U.wrap(dir)), a.q.i, e);
  }
  on_it(s, [ki, id, x, z, dir, i, e]) {
    const k = IK[ki], T = this.T, o = { k, id, own: s, x, z, dir, e, t: 0, q: { i, f: 0, u: 0 }, y: 0, dead: 0, sp: 0 }; T.loc(x, z, i, o.q, 14); o.y = T.y[o.q.i]; if (k === 'temari') { o.sp = this.V0 * 1.55; } else if (k === 'roket') o.sp = this.V0 * 1.75; else if (k === 'bomb') { o.sp = e ? this.V0 * 1.5 : 0; o.vy = e ? 6 : 2; o.up = .8; }
    const mine = this.ob.filter(q => q.own === s && q.k === 'suika'); if (k === 'suika' && mine.length > 2) mine[0].dead = 1; this.ob.push(o); const a = this.A[s]; if (this.nearMe(a)) A.play(k === 'roket' ? 'launch' : k === 'suika' ? 'drop' : 'whoosh'); a.pt = .25;
    if (k === 'roket' && this.isMe(e)) { this.wrn = this.simT + 6; A.play('siren'); }
  }
  /* 投げた物の動き(どの端末でも同じ) */
  objs(h) {
    const T = this.T; for (const o of this.ob) {
      o.t += h; if (o.dead) continue; if (o.k === 'suika') { if (o.t > 45) o.dead = 1; continue; }
      if (o.k === 'temari') { o.x += Math.sin(o.dir) * o.sp * h; o.z += Math.cos(o.dir) * o.sp * h; T.loc(o.x, o.z, o.q.i, o.q); const m = o.q.w + T.gw - .7, s = Math.sign(o.q.u); if (Math.abs(o.q.u) > m && !T.nw[o.q.i]) { const rx = -o.q.fz * s, rz = o.q.fx * s, vx = Math.sin(o.dir), vz = Math.cos(o.dir), d = vx * rx + vz * rz; if (d > 0) { o.dir = Math.atan2(vx - 2 * d * rx, vz - 2 * d * rz); o.bn = (o.bn || 0) + 1; if (this.nearMe(o)) A.play('pop'); } o.x -= rx * (Math.abs(o.q.u) - m); o.z -= rz * (Math.abs(o.q.u) - m); } o.y = T.y[o.q.i]; if (o.t > 5 || o.bn > 5 || T.gap[o.q.i]) { o.dead = 1; FX.smoke(o.x, o.y + .4, o.z, 4); } continue; }
      if (o.k === 'roket') { const b = o.e >= 0 ? this.A[o.e] : null; let tu = 0, d = 1e9; if (b) { d = mod(b.q.i - o.q.i + T.n / 2, T.n) - T.n / 2; tu = b.q.u; } if (b && Math.abs(d) < 9 && b.rs <= 0) { const X = b.x - o.x, Z = b.z - o.z; o.dir = U.angDamp(o.dir, Math.atan2(X, Z), 9, h); } else { const j = (o.q.i + 7) % T.n, p = T.at(j, b && d > 0 && d < 40 ? tu : 0); o.dir = U.angDamp(o.dir, Math.atan2(p[0] - o.x, p[2] - o.z), 8, h); } o.x += Math.sin(o.dir) * o.sp * h; o.z += Math.cos(o.dir) * o.sp * h; T.loc(o.x, o.z, o.q.i, o.q); o.y = U.damp(o.y, T.y[o.q.i] + .2, 8, h); if (o.t > 9 || (b && b.fn)) { o.dead = 1; FX.firework(o.x, o.y + 2, o.z, '#ffd23f', .6, 16); } continue; }
      if (o.k === 'bomb') { o.x += Math.sin(o.dir) * o.sp * h; o.z += Math.cos(o.dir) * o.sp * h; o.sp *= Math.exp(-1.7 * h); T.loc(o.x, o.z, o.q.i, o.q); const g = T.gap[o.q.i] ? -20 : T.y[o.q.i]; if (o.up !== undefined) { o.vy -= 18 * h; o.y += o.vy * h; if (o.y < g) { o.y = g; o.vy = -o.vy * .3; o.sp *= .5; } } if (o.bz) { o.bz -= h; if (o.bz <= 0) o.dead = 1; } else if (o.t > 1.5 || (o.t > .5 && this.A.some(b => b && b.rs <= 0 && (b.s !== o.own || o.t > 1) && Math.hypot(b.x - o.x, b.z - o.z) < 1.9))) { o.bz = .14; FX.explode(o.x, o.y + .6, o.z, 1.5); if (this.nearMe(o, 40)) { A.play('boom'); R.shake(this.nearMe(o, 14) ? .3 : .1); } } }
    } if (this.ob.some(o => o.dead && o.t > .2)) this.ob = this.ob.filter(o => !o.dead);
  }
  nearMe(o, r = 26) { const m = this.foc(); return Math.hypot(o.x - m.x, o.z - m.z) < r; }
  local(h, live) {
    const t = this.simT; this.objs(h); const p = [...this.slots]; p.sort((x, y) => { const a = this.A[x], b = this.A[y], fa = a.fn || this.W.fn[x], fb = b.fn || this.W.fn[y]; return fa && fb ? fa - fb : fa ? -1 : fb ? 1 : b.pr - a.pr; }); if (!this.W.ov) this.rk = p; this.lead = this.A[p[0]].pr;
    for (const a of this.A) if (a && !a.mine) { if (a.tate > 0) a.tate = Math.max(.01, a.tate); }
    if (t < 0) { const m = this.A[this.me]; if (m && this.isMe(m.s) && !this.demo) { const d = TW.Input.a; if (d && !this.pa) m.pre = t > -1.05 && t < -.12; if (!d) m.pre = 0; this.pa = d; } if (this.host) for (const a of this.A) if (a && a.mine && !this.isMe(a.s) && t > -.2) a.pre = a.pre === undefined ? Math.random() < [.1, .35, .6][this.lv] : a.pre; }
    if (live && this.host) for (const a of this.A) if (a && a.mine && this.W.o[a.s] !== 'h' && !a.fn) { const hu = this.slots.filter(s => this.W.o[s] === 'h' && !this.A[s].fn).map(s => this.A[s].pr), b = hu.length ? Math.max(...hu) : a.pr, d = b - a.pr; a.vk = U.damp(a.vk, [.9, .955, .995][this.lv] + cl(d / 900, -.055, .06), 1, h); }
  }
  /* ---------- 出来事 ---------- */
  on_bx(s, [k]) { const b = this.T.box[k]; if (!b) return; b.t = this.simT; if (this.nearMe(b)) A.play(this.isMe(s) ? 'coin' : 'pop'); FX.burst(b.x, b.y + 1, b.z, 9, { col: ['#ffd23f', '#6fc7ff', '#ff7fb0', '#8de08a'], sp: 4, s: .2, life: .45, k: 5 }); }
  on_mt(s, [v]) { const a = this.A[s]; if (this.isMe(s)) { A.play(v > 2 ? 'big' : 'ok'); H.vib(20 * v); } a.fl0 = .3; } on_rk(s) { const a = this.A[s]; if (this.isMe(s)) { H.banner('ロケットスタート！', 'good sub', 1100); A.play('launch'); } FX.smoke(a.x, a.y + .3, a.z, 6); }
  on_pd(s) { if (this.isMe(s)) { A.play('dash'); H.vib(20); } } on_sl(s) { if (this.isMe(s)) { A.play('whoosh'); H.banner('風よけダッシュ！', 'sub', 800); } } on_tr(s) { const a = this.A[s]; if (this.isMe(s)) A.play('ok'); FX.ring(a.x, a.y, a.z, 1.8, '#ffe14a', .35); }
  on_ds(s) { const a = this.A[s]; if (this.nearMe(a)) { A.play('dash'); FX.pop(a.x, a.y + 2.4, a.z, 'ダッシュ', '#fff', 1); } } on_us(s, [k]) { const a = this.A[s]; if (this.nearMe(a, 26)) { A.play(['ok', 'warp', 'fan'][k]); FX.pop(a.x, a.y + 2.4, a.z, ['かさ', 'じしゃく', '無敵'][k], '#fff', 1); } if (!a.mine) { if (k === 0) a.tate = 12; if (k === 2) a.star = 6.5; if (k === 1) a.mg = 3.6; } }
  on_wl(s) { const a = this.A[s]; if (this.isMe(s)) { A.play('bonk'); H.vib(20); } FX.burst(a.x, a.y + .4, a.z, 6, { col: '#ffe14a', sp: 4, s: .12, k: 3, life: .25 }); } on_bp(s) { const a = this.A[s]; if (this.nearMe(a, 12)) A.play('bonk'); FX.hit(a.x, a.y + .6, a.z, '#ffffff'); }
  on_bn(s, [k]) { const z = this.T.hz[k], a = this.A[s]; if (z) z.ht = .3; if (this.nearMe(a)) A.play(z && z.t === 'drum' ? 'don' : 'flip'); } on_fa(s) { const a = this.A[s]; if (this.nearMe(a, 40)) A.play('drop'); }
  on_zp(s) { A.play('buzz'); this.zp = .5; const r = this.rank(s); for (const b of this.A) { if (!b || this.same(b.s, s) || b.fn) continue; if (this.rank(b.s) < r) { FX.zap(b.x, b.y, b.z); if (b.mine && !(b.star > 0) && b.iv <= 0) { if (b.tate > 0) { b.tate = 0; continue; } b.sh = 4.2; b.sp *= .45; b.it = null; b.rl = 0; b.bo = 0; b.dr = 0; if (this.isMe(b.s)) { H.vib(80); H.banner('かみなりで ちぢんだ！', 'bad sub', 1200); R.shake(.3); } } } } if (this.isMe(s)) H.banner('前の全員に かみなり！', 'good sub', 1100); }
  on_hi(s, [ki, id, g]) {
    const a = this.A[s], o = this.ob.find(q => q.id === id), k = IK[ki]; if (o && o.k !== 'bomb') o.dead = 1; if (g === 2) { FX.hit(a.x, a.y + .8, a.z); return; } if (g === 1) { a.tate = 0; FX.ring(a.x, a.y + .4, a.z, 2.2, '#8fe0ff', .4); if (this.nearMe(a)) A.play('flip'); if (this.isMe(s)) H.banner('かさが まもってくれた！', 'good sub', 900); return; }
    FX.hit(a.x, a.y + .8, a.z, '#ffe14a'); if (k === 'roket') FX.firework(a.x, a.y + 1.6, a.z, '#ff7ab0', .8, 22); if (this.nearMe(a, 40)) A.play(k === 'roket' ? 'boom' : 'bonk'); if (this.isMe(s)) { R.shake(.28); H.vib([60, 30, 60]); } if (o && this.isMe(o.own) && s !== o.own) { H.banner(this.nm(s) + 'に 命中！', 'good sub', 900); A.play('win'); } if (!a.mine) { if (k === 'roket' || k === 'bomb') a.tum = 1.25; else a.spn = 1.05; }
  }
  on_go(s, [t]) { const a = this.A[s]; a.fn = t; if (this.host && !this.W.fn[s]) { this.W.fn[s] = t; if (!this.W.ft) this.W.ft = this.simT; } const n = this.rank(s) + 1; FX.confetti(a.x, a.y + 1.5, a.z, 40, 2.5, 8); A.play(this.isMe(s) ? 'fan' : 'coin'); if (this.isMe(s)) H.banner(n + '位で ゴール！', 'good', 2600); else H.log(this.nm(s) + ' がゴール！', this.col(s)); }
  hostStep() { const W = this.W; if (this.slots.every(s => W.fn[s])) { if (!this.eT) this.eT = this.simT + 2.2; if (this.simT > this.eT) this.done(); } else if (W.ft && this.simT > W.ft + LAST) this.done(); }
  timeUp() { this.done(); }
  done() { const W = this.W, v = [0, 0, 0, 0], tot = this.L * this.T.L; for (const s of this.slots) v[s] = W.fn[s] ? U.q(BASE - W.fn[s] * 10) : Math.floor(cl(this.A[s].pr / tot, 0, .999) * 99); const o = this.slots.slice().sort((a, b) => v[b] - v[a]); let T; if (this.team) { T = [0, 0]; o.forEach((s, i) => { T[this.cfg.tm[s]] += [5, 3, 2, 1][i]; }); } const f = W.fn.filter(Boolean); this.finish(v, f.length ? '1位のタイム ' + KT.tm(Math.min(...f)) : '', T); }
  teamSc() { const T = [0, 0]; if (this.simT < 0) return T; this.rk.forEach((s, i) => { T[this.cfg.tm[s]] += [5, 3, 2, 1][i]; }); return T; }
  /* ---------- CPU(ゴールした後の 自動運転も) ---------- */
  bot(a, b, h) { const o = this.auto(a, b, h), t = this.simT; /* アイテム */
    if (a.it) { if (b.it !== a.it) { b.it = a.it; b.iu = t + U.rr(.4, [3.5, 2.2, 1.2][this.lv]); } if (t > b.iu) { const r = this.rank(a.s), k = a.it.k, fr = r > 0 ? this.A[this.rk[r - 1]].pr - a.pr : 999, bk = r < this.rk.length - 1 ? a.pr - this.A[this.rk[r + 1]].pr : 999, cv = Math.abs(b.cv || 0); let ok = false; if (k === 'dash' || k === 'dash3') ok = cv < .025 && !this.T.nw[a.q.i]; else if (k === 'suika') ok = bk < 16 || t > b.iu + 7; else if (k === 'temari') ok = (fr < 26 && cv < .03) || t > b.iu + 6; else if (k === 'roket') ok = fr < 110; else if (k === 'bomb') { ok = fr < 26 || bk < 10; if (bk < 10 && fr > 20) o.y = -1; } else if (k === 'tate') ok = true; else if (k === 'jisha') ok = fr < 90 && fr > 6; else ok = true; if (ok) { o.bp = true; b.iu = t + U.rr(.7, 2); } } } else b.it = null; return o; }
  auto(a, b, h) {
    const T = this.T, q = a.q, t = this.simT, n = T.n; if (b.ln === undefined) { b.ln = U.rr(-1.6, 1.6); b.lt = 0; } if (t > b.lt) { b.lt = t + U.rr(2, 5); b.ln = U.rr(-2.2, 2.2) * (this.lv > 1 ? .7 : 1); }
    /* 先の曲がりぐあい */ const lk = Math.round((5 + Math.max(4, a.sp) * .42) / T.ds), far = Math.round(lk * 1.9); let cv = 0, cf = 0; for (let k = 2; k < lk + 4; k++) cv += T.k[(q.i + k) % n]; cv /= lk + 2; for (let k = lk; k < far + 6; k++) cf += T.k[(q.i + k) % n]; cf /= far + 6 - lk; b.cv = cv;
    /* 目標の横の位置: 曲がり角は 内がわ、アイテムや 板があれば そこへ、すいかや しかけは よける */
    let u = b.ln + cl(cv * 62, -3.4, 3.4); const rel = i => mod(i - q.i, n); const w = q.w - 1.2; let bd = 1e9; if (!a.it && a.rl <= 0 && this.itm) for (const x of T.box) { const d = rel(x.i); if (d > 1 && d < 26 && t > x.t + 2.6 - d * T.ds / 20) { const e = Math.abs(x.u - q.u) + d * .02; if (e < bd) { bd = e; u = x.u; } } } for (const x of T.bst) { const d = rel(x.i); if (d > 1 && d < 24 && Math.abs(x.u - q.u) < 4.5) u = x.u; } for (const r of T.rp) { const d = rel(r.a); if (d < 12 || d > n - 6) u = cl(u, -2, 2); }
    const av = (x, z, i, r) => { const d = rel(i); if (d < 1 || d > 17) return; const ou = (x - T.x[i]) * -T.fz[i] + (z - T.z[i]) * T.fx[i]; if (Math.abs(ou - u) < r) u = ou + (u > ou ? 1 : -1) * r * (Math.abs(ou) > w - r ? Math.sign(-ou * (u - ou)) || 1 : 1); }; if (!(a.star > 0) && this.lv > 0) { for (const o of this.ob) if (o.k === 'suika' && !o.dead) av(o.x, o.z, o.q.i, 2.2); for (const z of T.hz) { const d = rel(z.i); if (d > 1 && d < 20) { const tt = d * T.ds / Math.max(8, a.sp), p = this.hzAt(z, t + tt); if (z.t !== 'fire' || this.fire(z, t + tt)) av(p[0], p[2], z.i, 3.1); } } } if (T.nw[q.i] || T.nw[(q.i + lk) % n]) u = cl(u, -(q.w - 3), q.w - 3); u = cl(u, -w, w);
    const p = T.at(q.i + lk, u), an = Math.atan2(p[0] - a.x, p[2] - a.z), e = U.wrap(a.dir - an); let x = cl(e * 2.6, -1, 1); const o = { x, y: 0, a: false, ap: false, bp: false };
    /* ドリフト: 長い曲がり角で おして、たまったら はなす */ const need = Math.max(Math.abs(cv), Math.abs(cf)); if (a.dr) { const v = this.lvl(a), sg = Math.sign(cv || cf); o.a = !(need < .02 || sg !== a.dr || (v >= [1, 2, 3][this.lv] && need < .05) || a.ch > 4.4); if (o.a) o.x = cl(e * 2.2 - a.dr * .25, -1, 1); } else if (this.lv > 0 && need > .036 && a.sp > 13 && !a.off && !a.air && Math.sign(cv) === Math.sign(x) && Math.abs(x) > .3 && t > (b.dt || 0) && !T.ic[q.i]) { b.dn = (b.dn || 0) + 1; o.a = true; o.ap = b.dn === 1; if (b.dn > 26) { b.dn = 0; b.dt = t + .6; } } else b.dn = 0;
    if (a.air && a.at > .14 && a.at < .3 && !a.tr && Math.random() < [.0, .05, .12][this.lv]) o.ap = true; return o;
  }
  /* ---------- 通信 ---------- */
  packX(a) { return [a.q.i, a.lap, (a.dr + 1) | this.lvl(a) << 2 | (a.bo > 0 ? 16 : 0) | (a.spn > 0 ? 32 : 0) | (a.tum > 0 ? 64 : 0) | (a.star > 0 ? 128 : 0) | (a.sh > 0 ? 256 : 0) | (a.tate > 0 ? 512 : 0) | (a.rs > 0 ? 1024 : 0) | (a.air ? 2048 : 0) | (a.mg > 0 ? 4096 : 0) | (a.tr ? 8192 : 0), Math.round(a.sw * 50), a.fn || 0]; }
  unpackX(a, r, i) { const T = this.T, f = r[i + 2] | 0; a.lap = r[i + 1]; T.loc(a.x, a.z, mod(r[i] | 0, T.n), a.q); a.pr = this.prg(a); a.dr = (f & 3) - 1; a.ch = [0, 1, 2, 3][f >> 2 & 3]; a.bo = f & 16 ? .2 : 0; a.spn = f & 32 ? Math.max(.05, a.spn) : 0; a.tum = f & 64 ? Math.max(.05, a.tum) : 0; a.star = f & 128 ? .3 : 0; a.sh = f & 256 ? .3 : 0; a.tate = f & 512 ? .3 : 0; a.rs = f & 1024 ? .2 : 0; a.air = f & 2048 ? 1 : 0; a.mg = f & 4096 ? .3 : 0; a.tr = f & 8192 ? 1 : 0; a.sw = (r[i + 3] || 0) / 50; a.fn = r[i + 4] || 0; a.sp = Math.hypot(a.vx, a.vz); a.vd = a.sp > 1 ? Math.atan2(a.vx, a.vz) : a.dir; if (!a.air) a.y = Math.max(a.y, (T.h(a.q) || a.y) - .1); }
  adopt(a) { a.rs = 0; a.it = null; a.rl = 0; a.go = 1; a.vk = 1; a.cl = 0; a.at = 0; if (!a.air) a.vy = 0; a.sp = Math.hypot(a.vx, a.vz); a.kx = a.kz = 0; a.si = a.q.i; }
}
const t9 = (g, a) => { if (g.simT < (a.wt9 || 0)) return false; a.wt9 = g.simT + .45; return true; };
KT.tm = t => { const m = Math.floor(t / 60), s = t - m * 60; return (m ? m + '分' : '') + s.toFixed(1) + '秒'; };
KT.K = { IK, BASE, LAST, CHG }; TW.Kart = Kart;
const sg = (o, k, d, L) => '<div class="seg" data-o="' + k + '">' + L.map((t, i) => '<button data-v="' + i + '" class="' + ((o[k] === undefined ? d : o[k]) === String(i) ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
TW.def({ id: 'kart', n: 'ぶっとびカート', sub: 'ドリフトとアイテムで 1位へ', cols: ['#2672ff', '#ffd23f'], orient: 'land', dur: 300, bgm: 'dash', mapd: KT.MAPS, mapL: 'コース', cls: Kart, score: v => v >= 1000 ? KT.tm((BASE - v) / 10) : v + '%まで',
  opts: o => { for (const [k, d, L] of [['kl', '1', '012'], ['kv', '1', '012'], ['ki', '1', '01'], ['km', '0', '01']]) if (!o[k] || !L.includes(o[k])) o[k] = d; return '<span>長さ</span>' + sg(o, 'kl', '1', ['みじかい', 'ふつう', 'ながい']) + '<span>速さ</span>' + sg(o, 'kv', '1', ['ゆっくり', 'ふつう', 'はやい']) + '<span>アイテム</span>' + sg(o, 'ki', '1', ['なし', 'あり']) + '<span>コースの向き</span>' + sg(o, 'km', '0', ['ふつう', '左右はんたい']); },
  inf: o => '<em>' + ['みじかい', 'ふつうの長さ', 'ながい'][o.kl === undefined ? 1 : +o.kl] + '</em><em>速さ: ' + ['ゆっくり', 'ふつう', 'はやい'][o.kv === undefined ? 1 : +o.kv] + '</em><em>アイテム' + (o.ki === '0' ? 'なし' : 'あり') + '</em>', cupOpt: () => ({ kl: '0', kv: '1', ki: '1', km: '0' }), pack: o => ({ l: cl(o.kl === undefined ? 1 : +o.kl, 0, 2), v: cl(o.kv === undefined ? 1 : +o.kv, 0, 2), i: o.ki === undefined ? 1 : +o.ki, mi: +o.km || 0 }),
  ctl: (t, m) => [[m ? 'スティック' : 'A / D', '左右に まがる（アクセルは自動）'], [m ? 'A' : 'スペース', 'ドリフト。はなすと 加速', 'A'], [m ? 'B' : 'K', 'アイテムを 使う', 'B']], pad: () => ['stick', 'ドリフト', 'アイテム'] });
})();
