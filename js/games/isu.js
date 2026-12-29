/* isu.js — いす取りゲーム。大きなレコードの上で おどって、音楽が止まったら いすに すわる
 *
 *  1回ごとの 予定(おどる長さ・フェイント・いすの場所・おんぷ)は cfg.seed から 全員の端末で 同じものを作る。
 *  「止まった」時こくも はじめから決まっているので、通信がおそい人も 同じ瞬間に 止まって見える。
 *  いすを だれが取ったかは ホストが「おした時こく」を くらべて決める。
 */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Kit: K } = TW, cl = U.clamp, PI = Math.PI, O = TW.Isu = {};
/* RI:内がわの さく RO:レコードのはし PR:キャラの半径 RE:いすに とびつける きょり HB:はじめに とんで もどる時間 WD:フェイントの言葉 */
const RI = 4.1, RO = 7.1, PR = .42, RE = 1.75, HB = .8, LEAD = .62, WD = ['ロベリー！', 'ーブ！', 'ライク！', 'ロー！', 'レッチ！', 'ーリー！'], PTS = [5, 3, 2], SONG = ['matsuri', 'sg2', 'kitchen', 'dash', 'sg4', 'action', 'quiz', 'sg1', 'golf', 'result'];
const MAPS = O.MAPS = [
  { n: 'お祭りレコード', th: 'matsuri' }, { n: 'つるつる 氷のリンク', th: 'snow', ice: 1 }, { n: 'まわる いす', th: 'candy', rot: .5 }, { n: 'ぷかぷか うきわ', th: 'beach', bob: 1 }, { n: '竹の とおせんぼ', th: 'bamboo', ob: [0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * PI / 3 + .3) * 3.35, Math.sin(i * PI / 3 + .3) * 3.35, .4]) },
  { n: '砂に かくれた いす', th: 'desert', hide: 1 }, { n: '火の玉ステージ', th: 'lava', fire: 1 }, { n: 'ワープする いす', th: 'space', warp: 1 }, { n: '空から いす', th: 'sky', drop: 1 }, { n: 'こがらし広場', th: 'autumn', wind: 1 }, { n: '外がわの いす', th: 'meadow', out: 1 }
];
class Isu extends TW.Game {
  init() {
    const o = this.cfg.opt || {}, M = this.map; this.RN = [5, 8, 10][o.r === undefined ? 1 : +o.r] || 8; this.fk = o.f === undefined ? 1 : +o.f; this.dur = 900; this.noTimer = true; this.xmax = .45; this.env = K.env(M.th); this.env.sh = [0, 0, 0, 11.5]; this.snap = 5; this.pl = {}; this.bnd = null; this.obs = (M.ob || []).map(p => ({ x: p[0], z: p[1], r: p[2] })); this.sd = this.cfg.seed % 99991; this.camPts = []; const rr = M.out ? 9.9 : 7.6; for (let i = 0; i < 16; i++) { const a = i / 16 * U.TAU; this.camPts.push([Math.cos(a) * rr, i > 8 ? 1.6 : 0, Math.sin(a) * rr]); } this.pitch = 55; this.fov = 32; this.mt = .14; this.mb = .015;
    Object.assign(this.W, { r: 0, t0: 0, te: 0, oc: [-1, -1, -1], kd: [0, 0, 0], od: [], ng: 0, gp: [0, 0, 0, 0], fin: 0 }); this.cl = []; this.bt = {}; this.lp = ''; this.wd = null; this.kd0(0);
    for (const s of this.slots) { const q = this.home(s, 0); Object.assign(this.A[s], { x: q[0], z: q[1], dir: Math.atan2(-q[0], -q[1]), rr: 0, se: -1, st: 0, jt: 0, jx: 0, jz: 0, hx: 0, hz: 0, hy: 0, hp: 0, pc: 0, ot: 0, sw: 0, fly: 0, fh: 0, sq: 0, nn: 0, bx: 0, bz: 0 }); }
    this.build();
  }
  /* ---------- r回目の 予定(全員おなじ) ---------- */
  P(r) {
    if (this.pl[r]) return this.pl[r]; const g = U.rng(this.sd + r * 1013 + 7), n = this.slots.length, last = r === this.RN - 1, M = this.map, nc = last || n < 3 ? 1 : n < 4 ? (r % 3 === 2 ? 1 : 2) : r >= 2 && r % 2 ? 2 : 3, p = { nc, last, w: (g() < .5 ? 1 : -1) * (.5 + Math.min(.32, r * .045)), len: r === 0 ? 6 : g.range(4.2, 9.2), fe: [], ch: [], nt: [], fb: [], so: SONG[(Math.floor(this.sd / 7) + r) % SONG.length], wa: g() * U.TAU };
    /* フェイント「スト…」 */ if (this.fk && r > 0) { const k = g() < .3 ? 0 : g() < .72 ? 1 : 2; let t = g.range(1.7, 3.4); for (let i = 0; i < k; i++) { if (t > p.len - 2.1) break; p.fe.push([U.q(t), g.int(WD.length)]); t += g.range(2, 3.4); } }
    /* いす */ const a0 = g() * U.TAU, b0 = g() * U.TAU, R0 = M.out ? 8.7 : nc === 1 ? (M.rot ? 1.5 : .1) : 2.05; for (let i = 0; i < nc; i++) { const a = a0 + i / nc * U.TAU + g.range(-.16, .16), b = b0 + i / nc * U.TAU + g.range(-.2, .2); p.ch.push({ a, r: R0 + (nc > 1 ? g.range(-.25, .3) : 0), a2: b, r2: nc === 1 ? g.range(1, 2.5) : 2.2, k: 0 }); }
    if (!last && r > 0) { if (g() < .42) p.ch[g.int(nc)].k = 1; else if (nc > 1 && r > 1 && g() < .55) p.ch[g.int(nc)].k = 2; }
    /* 砂のやま: いすの出ない はずれも まぜる */ if (M.hide) { const L = [0, 1, 2, 3, 4, 5].map(i => [a0 + i / 6 * U.TAU, 2.35]).sort(() => g() - .5); p.mo = L; for (let i = 0; i < nc; i++) { p.ch[i].a = L[i][0]; p.ch[i].r = L[i][1]; } }
    /* おんぷ */ const kn = Math.floor(p.len * 1.25); for (let i = 0; i < kn; i++) p.nt.push([U.q(.7 + i * .78 + g() * .3), g() * U.TAU, g.range(RI + .75, RO - .75)]);
    /* 火の玉 */ if (M.fire) for (let t = 2; t < p.len - .4; t += g.range(.55, .95)) p.fb.push([U.q(t), g() * U.TAU, g.range(RI + .7, RO - .7)]);
    return (this.pl[r] = p);
  }
  kd0(r) { this.W.kd = this.P(r).ch.map(c => c.k); this.W.oc = this.P(r).ch.map(() => -1); }
  ts() { return this.W.t0 + this.P(this.W.r).len; }
  /* レコードの 回る速さ と、t0から 回った角度 */
  spin(T) { const p = this.P(this.W.r), d = T - this.W.t0, e = T - this.ts(); return d < 0 ? 0 : e > .3 ? 0 : p.w * Math.min(1, d / .6) * (e > 0 ? 1 - e / .3 : 1); }
  ang(T) { const p = this.P(this.W.r), d = Math.max(0, T - this.W.t0), e = Math.max(0, T - this.ts()), D = Math.min(d, p.len); return p.w * ((D < .6 ? D * D / 1.2 : D - .3) + (e < .3 ? e - e * e / .6 : .15)); }
  home(s, r) { const n = this.slots.length, i = this.slots.indexOf(s), a = (i + (r % n)) / n * U.TAU + PI / 4 + r * .4; return [Math.cos(a) * 5.5, Math.sin(a) * 5.5]; }
  /* いすの いまの場所。ok=すわれる */
  chP(i, T) {
    const p = this.P(this.W.r), M = this.map, c = p.ch[i], ts = this.ts(); let a = c.a, r = c.r, y = 0, ok = T >= ts, v = 1; if (M.rot) a += M.rot * (T - this.W.t0) * -Math.sign(p.w) * (T < ts ? 1 : .8) + (T >= ts ? M.rot * p.len * -Math.sign(p.w) * .2 : 0); if (M.bob) r += Math.sin(T * 1.25 + i * 2.1) * .7 + .15;
    if (M.warp) { const q = T - ts; if (q > .3) { a = c.a2; r = c.r2; } v = q < 0 || q > .6 ? 1 : q < .3 ? 1 - q / .3 : (q - .3) / .3; ok = q > .5; } if (M.hide) { const q = cl((T - ts) / .3, 0, 1); y = -1.5 + 1.5 * U.easeOut(q); ok = T > ts + .15; } if (M.drop) { const l = ts + .55 + i * .5; y = T < ts ? 40 : Math.max(0, (l - T) * 17); ok = T >= l; v = T < ts ? 0 : 1; }
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, y, ok, v, a, r };
  }
  ntP(k, T) { const n = this.P(this.W.r).nt[k], t = this.W.t0 + n[0], a = n[1] + this.ang(T) - this.ang(t); return T < t || T > t + 4.2 || T > this.ts() + .2 ? null : [Math.cos(a) * n[2], Math.sin(a) * n[2], T - t]; }
  windV(T) { if (!this.map.wind || T < 1) return [0, 0]; const p = this.P(this.W.r), k = Math.floor((T - this.W.t0) / 2.6), u = ((T - this.W.t0) / 2.6) % 1, a = p.wa + k * 2.2, s = 3.1 * Math.sin(cl(u, 0, 1) * PI); return [Math.cos(a) * s, Math.sin(a) * s]; }

  /* ---------- 1人の動き ---------- */
  step(a, inp, h, live) {
    const W = this.W, T = this.simT, ts = this.ts(), p = this.P(W.r), M = this.map; if (a.pc > 0) a.pc -= h; if (a.sq > 0) a.sq = Math.max(0, a.sq - h * 4);
    /* つぎの回: もとの場所へ とんでもどる */ if (a.rr !== W.r) { a.rr = W.r; a.se = -1; a.stun = 0; a.fly = 0; a.jt = HB - .1; a.jx = a.x; a.jz = a.z; const q = this.home(a.s, W.r); a.hx = q[0]; a.hz = q[1]; a.wx = a.wz = a.kx = a.kz = 0; a.hp = 0; a.nn = 0; }
    if (a.jt > 0) { a.jt -= h; const u = cl(1 - a.jt / (HB - .1), 0, 1); a.x = U.lerp(a.jx, a.hx, u); a.z = U.lerp(a.jz, a.hz, u); a.y = Math.sin(u * PI) * 1.7; a.vx = a.vz = 0; if (a.jt <= 0) a.y = 0; return; }
    if (a.fly > 0) { /* びっくりいすに とばされた */ a.fly -= h; const u = cl(1 - a.fly / .9, 0, 1); a.x += a.bx * h; a.z += a.bz * h; a.y = Math.sin(u * PI) * 3.2; const l = Math.hypot(a.x, a.z), m = (M.out ? 10.2 : RO) - PR; if (l > m) { a.x *= m / l; a.z *= m / l; } if (a.fly <= 0) { a.y = 0; a.stun = .5; } a.vx = a.bx; a.vz = a.bz; return; }
    if (a.se >= 0) { const c = this.chP(Math.min(a.se, p.nc - 1), T); a.st += h; const u = cl(a.st / .16, 0, 1); a.x = U.lerp(a.jx, c.x, u); a.z = U.lerp(a.jz, c.z, u); a.y = c.y + .55 * u + Math.sin(u * PI) * .7; a.dir = U.angDamp(a.dir, 0, 12, h); a.vx = a.vz = 0; if (a.st > 1.4 && W.oc[a.se] !== a.s && !W.te) this.off(a); return; }
    a.y = 0; if (a.hp > 0) { a.hp -= h; a.y = Math.sin(cl(1 - a.hp / .32, 0, 1) * PI) * .7; } const dan = T < ts; this.walk(a, live && !W.te ? inp : TW.NOIN, h, 5.7, M.ice ? 2.6 : 15);
    { const r0 = Math.hypot(a.x, a.z); if (r0 > RI && r0 < RO + .2 && T >= 0) { const q = this.spin(T) * h, c = Math.cos(q), s = Math.sin(q), x = a.x; a.x = x * c - a.z * s; a.z = x * s + a.z * c; } const w = this.windV(T); if (live && !W.te) { a.x += w[0] * h; a.z += w[1] * h; } }
    if (this.obs.length) this.collide(a, PR); this.apart(a, PR, b => b.se < 0 && b.jt <= 0 && b.y < .9);
    /* さく */ { const l = Math.hypot(a.x, a.z) || .01, lo = dan || M.out ? RI + PR : 0, hi = (M.out && !dan ? 10.4 : RO) - PR; if (l < lo) { a.x *= lo / l; a.z *= lo / l; } else if (l > hi) { a.x *= hi / l; a.z *= hi / l; } }
    if (!live || W.te) return;
    /* おんぷを ひろう */ if (dan) { for (let k = 0; k < p.nt.length; k++) { if (W.ng >> k & 1 || a.nn >> k & 1) continue; const q = this.ntP(k, T); if (q && Math.hypot(q[0] - a.x, q[1] - a.z) < .85) { a.nn |= 1 << k; this.emit(a.s, 'nt', W.r, k); } } }
    /* 火の玉 */ if (M.fire && a.stun <= 0) for (const f of p.fb) { const t = W.t0 + f[0]; if (T >= t && T - h < t) { const q = this.fbP(f); if (Math.hypot(q[0] - a.x, q[1] - a.z) < 1.35) { a.stun = 1; this.knock(a, a.x - q[0], a.z - q[1], 6); this.emit(a.s, 'fi'); } } }
    /* 空から おちてきた いすに あたる */ if (M.drop && !dan && a.stun <= 0) for (let i = 0; i < p.nc; i++) { const l = ts + .55 + i * .5; if (T >= l && T - h < l) { const c = this.chP(i, T); if (Math.hypot(c.x - a.x, c.z - a.z) < .75) { a.stun = .6; this.knock(a, a.x - c.x || .1, a.z - c.z, 7); this.emit(a.s, 'go'); } } }
    if (a.stun > 0) return; const near = this.free(a, T);
    if (dan) { if (inp.ap) { a.stun = .95; a.wx = a.wz = 0; this.emit(a.s, 'ot'); } }
    else if (near && near.ok && (near.d < .72 || (inp.ap && near.d < RE))) { a.se = near.i; a.st = 0; a.jx = a.x; a.jz = a.z; a.hp = 0; a.kx = a.kz = a.wx = a.wz = 0; this.emit(a.s, 'tr', W.r, near.i, U.q(T)); return; } else if (inp.ap && a.hp <= 0) { a.hp = .32; if (this.isMe(a.s)) A.at('hop', .6); }
    /* おす */ if (inp.bp && a.pc <= 0) { a.pc = 1.1; const L = this.slots.filter(s => { const b = this.A[s]; if (s === a.s || this.same(s, a.s) || b.se >= 0 || b.jt > 0 || b.fly > 0) return false; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); return d < 1.75 && (d < .6 || Math.abs(U.wrap(Math.atan2(dx, dz) - a.dir)) < 1.25); }); this.emit(a.s, 'ps', L.join('')); }
  }
  fbP(f) { const a = f[1]; return [Math.cos(a) * f[2], Math.sin(a) * f[2]]; }
  /* いちばん近い あいている いす */
  free(a, T) { const p = this.P(this.W.r); let b = null; for (let i = 0; i < p.nc; i++) { if (this.W.oc[i] >= 0) continue; const c = this.chP(i, T), d = Math.hypot(c.x - a.x, c.z - a.z); if (!b || d < b.d) b = { i, d, ok: c.ok, x: c.x, z: c.z }; } return b; }
  off(a) { a.se = -1; a.stun = .4; const l = Math.hypot(a.x, a.z) || 1; this.knock(a, a.x / l + (l < .5 ? U.rr(-1, 1) : 0), a.z / l + (l < .5 ? U.rr(-1, 1) : 0), 7); a.y = 0; }

  /* ---------- 出来事 ---------- */
  on_ps(s, [L]) { const a = this.A[s]; a.pt = .26; if (this.isMe(s)) A.at('whoosh', .7); for (const c of String(L)) { const b = this.A[+c]; if (!b) continue; FX.hit((a.x + b.x) / 2, .9, (a.z + b.z) / 2, '#ffd23f'); if (this.isMe(+c) || this.isMe(s)) { A.at('punch', .8); H.vib(30); } if (b.mine && b.se < 0 && b.jt <= 0 && b.fly <= 0) { this.knock(b, b.x - a.x || .1, b.z - a.z, 13); b.stun = .42; } } }
  on_ot(s) { const a = this.A[s]; a.ot = 1; FX.pop(a.x, a.y + 2.1, a.z, 'おてつき！', '#ff8a7a', .9); if (this.isMe(s)) { A.play('ng'); H.vib(60); } }
  on_fi(s) { const a = this.A[s]; FX.pop(a.x, a.y + 2.1, a.z, 'あちち！', '#ff9a4a', .85); if (this.isMe(s)) { A.play('hit'); H.vib(60); } }
  on_go(s) { const a = this.A[s]; FX.pop(a.x, a.y + 2.1, a.z, 'ゴツン！', '#ffd23f', .85); if (this.isMe(s)) { A.play('bonk'); H.vib(60); } }
  on_nt(s, [r, k]) { const a = this.A[s]; if (r !== this.W.r) return; this.nk = this.nk || {}; if (this.nk[r + '_' + k]) return; this.nk[r + '_' + k] = 1; if (this.host) { if (!(this.W.ng >> k & 1)) { this.W.ng |= 1 << k; this.add(s, 1); } } FX.pop(a.x, a.y + 2, a.z, '+1', '#ffd23f', .75); FX.burst(a.x, 1, a.z, 6, { col: ['#ffd23f', '#ffffff', '#ff8fc4'], sp: 3, k: 3, s: .2, life: .4, g: 3 }); if (this.isMe(s)) { A.at('coin', .8); H.vib(10); } }
  on_tr(s, [r, i, t]) { const a = this.A[s]; if (this.host && r === this.W.r) this.cl.push({ s, i, t }); if (this.isMe(s)) A.at('hop', .8); void a; }
  hon_ok([s, i, k]) { const a = this.A[s], c = this.chP(Math.min(i, this.P(this.W.r).nc - 1), this.simT); if (a) a.sq = 1; FX.dust(c.x, .1, c.z); FX.burst(c.x, 1.1, c.z, 8, { col: ['#ffffff', this.col(s)], sp: 3.4, k: 1, s: .2, life: .4, g: 5 }); const me = this.isMe(s); FX.pop(c.x, 2.7, c.z, k === 0 ? '1番のり！' : 'すわれた！', me ? '#ffd23f' : '#ffffff', me ? 1.05 : .7); if (me) { A.play('ok'); H.vib(40); } else A.at('pop', .6); }
  hon_rj([s]) { const a = this.A[s]; if (!a) return; if (a.mine && a.se >= 0) this.off(a); FX.pop(a.x, 2.4, a.z, 'とられた！', '#ff8a7a', this.isMe(s) ? 1 : .7); if (this.isMe(s)) { A.play('bonk'); H.vib(80); } }
  hon_bo([s, i]) { const a = this.A[s], c = this.chP(Math.min(i, this.P(this.W.r).nc - 1), this.simT); FX.pop(c.x, 2.8, c.z, 'びよーん！', '#c9a0ff', 1); FX.ring(c.x, .1, c.z, 2.4, '#c9a0ff'); A.at('launch', this.isMe(s) ? .9 : .5); if (this.isMe(s)) H.vib(100); if (a && a.mine) { a.se = -1; a.fly = .9; const q = U.rr(0, U.TAU), v = this.map.out ? 1.4 : 4.6; a.bx = Math.cos(q) * v; a.bz = Math.sin(q) * v; } }
  hon_en(g) { for (const s of this.slots) { const a = this.A[s]; if (g[s] > 0) FX.pop(a.x, a.y + 2.3, a.z, '+' + g[s], '#ffd23f', 1.2); else FX.pop(a.x, a.y + 2.1, a.z, 'ざんねん…', '#c9d2ff', .75); if (this.isMe(s)) { if (g[s] > 0) { A.play('coins'); H.banner('すわれた！ +' + g[s] + '点', 'good', 1500); } else { A.play('lose'); H.banner('すわれなかった…', 'bad', 1500); } } } }

  /* ---------- ホスト ---------- */
  hostStep() {
    const W = this.W, T = this.simT, p = this.P(W.r), ts = this.ts(); if (W.te) { if (T < W.te + 2.5) return; if (W.r >= this.RN - 1) { this.finish(); return; } W.r++; W.t0 = U.q(T); W.te = 0; W.od = []; W.ng = 0; W.gp = [0, 0, 0, 0]; this.kd0(W.r); this.cl = []; this.bt = {}; return; }
    if (T < ts) return; const lag = this.onl ? .22 : 0;
    if (this.cl.length) { this.cl.sort((u, v) => u.t - v.t); for (let i = 0; i < this.cl.length; i++) { const c = this.cl[i]; if (T - c.t < lag) continue; this.cl.splice(i--, 1); if (c.i < p.nc && W.oc[c.i] < 0 && !W.oc.includes(c.s) && c.t >= ts - .03) { W.oc[c.i] = c.s; W.od.push(c.s); if (W.kd[c.i] === 2) this.bt[c.i] = T + .6; this.hemit('ok', c.s, c.i, W.od.length - 1); } else if (W.oc[c.i] !== c.s) this.hemit('rj', c.s, c.i); } }
    /* びっくりいす: 1人めを とばしたら ふつうの いすになる */ for (const k in this.bt) if (T >= this.bt[k]) { const s = W.oc[k]; delete this.bt[k]; W.kd[k] = 0; if (s >= 0) { W.oc[k] = -1; W.od = W.od.filter(v => v !== s); this.hemit('bo', s, +k); } }
    const full = W.oc.every(v => v >= 0) && !Object.keys(this.bt).length; if (full || T > ts + 9) { W.te = U.q(T); W.od.forEach((s, i) => { const c = W.oc.indexOf(s), v = (p.last ? 10 : PTS[Math.min(2, i)]) + (W.kd[c] === 1 ? 3 : 0); W.gp[s] = v; this.add(s, v); }); this.hemit('en', ...W.gp); }
  }
  onW(o, w) { for (const s of this.slots) { const a = this.A[s]; if (a.mine && a.se >= 0 && w.r === a.rr && w.oc[a.se] >= 0 && w.oc[a.se] !== s) this.off(a); } }
  /* 音楽 と 大きな文字「スト…」 */
  local(h, live) {
    const W = this.W, T = this.simT, p = this.P(W.r), ts = this.ts(), d = T - W.t0; this.timerTxt = Math.min(this.RN, W.r + 1) + '/' + this.RN; for (const s of this.slots) { const a = this.A[s]; if (a.ot > 0) a.ot = Math.max(0, a.ot - h); if (!a.mine) { a.st += h; if (a.pc > 0) a.pc -= h; if (a.stun > 0) a.stun -= h; if (a.sq > 0) a.sq = Math.max(0, a.sq - h * 4); } }
    if (T < 0) return; const ph = !live ? 'x' : W.te ? 'e' : T < ts ? (d < .25 ? 'h' : 'd') : 's', key = W.r + ph; if (this.lp !== key) { const o = this.lp; this.lp = key; if (ph === 'd') { this.mus(p.so); if (W.r > 0 && p.last) H.banner('さいごの いす！ 1つだけ +10点', 'good', 1900); else if (W.r > 0) H.banner((W.r + 1) + '回め　いすは ' + p.nc + 'つ', '', 1300); } else if (ph === 's' && o) { this.mus(null); if (!this.demo) { A.cut(); A.at('scratch', .9); A.at('whistle', .7); H.vib(70); } R.shake(.12); } else if (ph === 'x') this.mus(null); }
    /* 文字 */ let w = null; for (const f of p.fe) { const e = d - f[0]; if (e > 0 && e < 1.4) w = e < LEAD ? ['スト', 0] : ['スト' + WD[f[1]], 1]; } const e = T - ts; if (e > -LEAD && e < .8) w = e < 0 ? ['スト', 0] : ['ストップ！', 2]; if (W.te || !live) w = null; const k = w ? w[0] : ''; if (k !== (this.wk || '')) { this.wk = k; this.wd = w; if (w && w[1] === 0) A.at('taiko', .8); else if (w && w[1] === 1) { A.at('hap', .4); } }
  }
  mus(n) { if (this.demo) return; if (n) { A.music(null); A.music(n); } else A.music(null); }
  dispose() { if (this.unb) this.unb(); }
  timeUp() { this.finish(); }
  onOver() { for (const s of this.slots) if (this.winSlots().includes(s)) { const a = this.A[s]; FX.confetti(a.x, 2, a.z, 30, 1.5, 6); } }
  scSub(s) { const W = this.W; return this.simT > this.ts() && W.oc.includes(s) ? 'すわった！' : ''; }

  /* ---------- CPU ---------- */
  bot(a, b, h) {
    const W = this.W, T = this.simT, p = this.P(W.r), ts = this.ts(), lv = this.demo ? 2 : this.lv; if (W.te || a.se >= 0 || a.jt > 0 || a.fly > 0 || a.stun > 0) return {}; if (b.r !== W.r) { b.r = W.r; b.fo = p.fe.map(() => Math.random() < [.42, .2, .05][lv]); b.fd = {}; b.rt = [.6, .4, .24][lv] * U.rr(.7, 1.35); b.k = -1; b.ct = 0; b.an = U.rr(-.5, .5); b.ch = -1; }
    if (T < ts) {
      const d = T - W.t0; for (let i = 0; i < p.fe.length; i++) if (!b.fd[i] && d > p.fe[i][0] + .2 + b.rt * .6) { b.fd[i] = 1; if (b.fo[i]) return { ap: true }; }
      /* 火の玉を よける */ if (this.map.fire) for (const f of p.fb) { const u = W.t0 + f[0] - T; if (u > 0 && u < .95) { const q = this.fbP(f), D = Math.hypot(q[0] - a.x, q[1] - a.z); if (D < 1.9 && lv > 0) { const e = this.spin(T) > 0 ? -1 : 1; return { x: (a.x - q[0]) / (D || 1), y: -(a.z - q[1]) / (D || 1) - e * 0 }; } } }
      /* おんぷ。なければ いすに近いところを うろうろ */ b.ct -= h; if (b.ct <= 0) { b.ct = .35; let bs = 5.5; b.k = -1; for (let k = 0; k < p.nt.length; k++) { if (W.ng >> k & 1) continue; const q = this.ntP(k, T); if (!q || q[2] < .2) continue; const D = Math.hypot(q[0] - a.x, q[1] - a.z) * (lv === 0 ? 1.5 : 1); if (D < bs) { bs = D; b.k = k; } } }
      let tx, tz; const q = b.k >= 0 && !(W.ng >> b.k & 1) ? this.ntP(b.k, T) : null; if (q && d < p.len - .9 + b.an) { tx = q[0]; tz = q[1]; } else { const an = Math.atan2(a.z, a.x) - Math.sign(p.w) * [.05, .3, .45][lv]; tx = Math.cos(an) * (this.map.out ? RO - .8 : RI + .8); tz = Math.sin(an) * (this.map.out ? RO - .8 : RI + .8); } return this.go(a, tx, tz, .2, .5);
    }
    if (T < ts + b.rt) return {}; /* すわる いすを えらぶ */ b.ct -= h; if (b.ct <= 0 || b.ch < 0 || W.oc[b.ch] >= 0) { b.ct = .3; let bs = 1e9; b.ch = -1; for (let i = 0; i < p.nc; i++) { if (W.oc[i] >= 0) continue; const c = this.chP(i, T), D = Math.hypot(c.x - a.x, c.z - a.z); let v = D + Math.random() * [2.4, 1, .3][lv]; for (const s of this.slots) { const o = this.A[s]; if (s === a.s || o.se >= 0) continue; if (Math.hypot(o.x - c.x, o.z - c.z) < D - .4) v += [.3, 1.3, 2][lv]; } if (W.kd[i] === 1) v -= 1.2; if (W.kd[i] === 2) v += [0, 1.6, 3.2][lv]; if (v < bs) { bs = v; b.ch = i; } } }
    if (b.ch < 0) return {}; const c = this.chP(b.ch, T), D = Math.hypot(c.x - a.x, c.z - a.z), o = this.go(a, c.x, c.z, .1, .35); if (c.ok && W.kd[b.ch] === 2 && lv === 2 && D < RE && T < ts + 2.4) return { x: 0, y: 0 }; if (c.ok && D < RE - [.75, .35, .12][lv]) o.ap = true; const nr = this.near(a, this.foes(a.s), q => q.se < 0 && q.jt <= 0 && q.stun <= 0); if (nr && nr.d < 1.4 && a.pc <= 0 && Math.random() < h * [.7, 2.2, 4][lv]) o.bp = true; return o;
  }
  /* ---------- 通信 ---------- */
  /* ほかの人の いまの場所。レコードに はこばれる分も たして 予想する(おくれて 見えないように) */
  gx(n) { const g = cl((TW.Net.now() - n.t) / 1000, 0, this.xmax), x = n.x + n.vx * g, z = n.z + n.vz * g, r = Math.hypot(x, z), T = this.simT; if (r < RI || r > RO + .2 || T < 0) return [x, z]; const d = this.ang(T) - this.ang(T - g), c = Math.cos(d), s = Math.sin(d); return [x * c - z * s, x * s + z * c]; }
  ghostIn(a, r, t) { const px = a.x, pz = a.z, had = !!a.nt; super.ghostIn(a, r, t); const q = this.gx(a.nt); a.ex = px - q[0]; a.ez = pz - q[1]; if (!had || Math.hypot(a.ex, a.ez) > this.snap) a.ex = a.ey = a.ez = 0; }
  ghost(a, dt) { super.ghost(a, dt); const n = a.nt; if (!n) return; const q = this.gx(n); a.x = q[0] + a.ex; a.z = q[1] + a.ez; if (a.se >= 0 && a.rr === this.W.r) { const c = this.chP(Math.min(a.se, this.P(this.W.r).nc - 1), this.simT), u = cl(a.st / .18, 0, 1); a.x = U.lerp(a.x, c.x, u); a.z = U.lerp(a.z, c.z, u); a.y = c.y + .55; } }
  packX(a) { return [a.se, a.rr, U.q(Math.max(0, a.stun)), U.q(Math.max(0, a.fly))]; }
  unpackX(a, r, i) { if (a.se !== r[i]) a.st = 0; a.se = r[i]; a.rr = r[i + 1]; a.stun = r[i + 2]; a.fly = r[i + 3]; }
  adopt(a) { a.jt = 0; if (a.se >= 0) { a.st = .3; a.jx = a.x; a.jz = a.z; } a.nn = 0; }
}
TW.IsuG = Isu; O.K = { RI, RO, PR, RE, WD };
const sg = (o, k, d, L2) => '<div class="seg" data-o="' + k + '">' + L2.map((t, i) => '<button data-v="' + i + '" class="' + ((o[k] === undefined ? d : o[k]) === String(i) ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
TW.def({ id: 'isu', n: 'いす取りゲーム', sub: '音楽が 止まったら すわる', cols: ['#ff5a8a', '#ffd23f'], orient: 'land', dur: 900, bgm: '', mapd: MAPS, mapL: '会場', cls: Isu, score: v => v + '点',
  opts: o => { if (!o.ir || !'012'.includes(o.ir)) o.ir = '1'; if (!o.if || !'01'.includes(o.if)) o.if = '1'; return '<span>回数</span>' + sg(o, 'ir', '1', ['5回', '8回', '10回']) + '<span>「スト…」の ひっかけ</span>' + sg(o, 'if', '1', ['なし', 'あり']); }, inf: o => '<em>' + ['5回', '8回', '10回'][o.ir === undefined ? 1 : +o.ir] + '</em>' + (o.if === '0' ? '<em>ひっかけなし</em>' : ''), cupOpt: () => ({ ir: '0', if: '1' }), pack: o => ({ r: cl(o.ir === undefined ? 1 : +o.ir, 0, 2), f: o.if === '0' ? 0 : 1 }),
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', '動く'], [m ? 'すわる' : 'スペース', m ? 'いすへ' : 'すわる', 'A'], [m ? 'おす' : 'K', m ? 'つきとばす' : 'おす', 'B']], pad: () => ['stick', 'すわる', 'おす'] });
})();
