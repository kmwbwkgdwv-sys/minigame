/* まくら投げ大作戦 — 先生が来たら、ふとんで寝たふり
 * まくらの持ち主と場所(W.p)、点数はホストが決める。当たったかどうかは「当てられた人」の端末が決める。
 * 先生が来る時刻は、はじめに配った種(seed)から全員が同じように計算する。 */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Input: I, Kit: K } = TW;
const LIE = 7, OPEN = 2.7, RG = 10;
/* fu: ふとんの場所(人数より1つ少なく使う) ps: まくらの速さ  bo: かべではねる回数 */
const MAPS = [
  { n: '旅館の大広間', bx: 8.8, bz: 4.9, fl: ['#d6c98a', '#c4b672', 17, 1], wl: '#f3ead6', w2: '#8a5a3c', jp: 1, ob: [{ k: 'table', x: -4.6, z: -1.6, w: 1.2, d: .7, lo: 1 }, { k: 'table', x: 4.6, z: -1.6, w: 1.2, d: .7, lo: 1 }], fu: [[0, .9], [-3.6, 2.7], [3.6, 2.7]] },
  { n: 'せまい六畳間', bx: 6.2, bz: 4.2, fl: ['#cfd08a', '#bcbd74', 17, 1], wl: '#efe2c8', w2: '#7a5038', jp: 1, ob: [{ k: 'table', x: 0, z: -.7, w: .8, d: .8, lo: 1, kt: 1 }], fu: [[-4.1, 1.1], [4.1, 1.1], [0, 2.4]] },
  { n: '雪山ロッジ', bx: 8.8, bz: 4.9, fl: ['#c98f5a', '#b47c49', 5, 1.4], wl: '#b98255', w2: '#6d4527', ob: [{ k: 'sofa', x: -4.4, z: -.6, w: 1.3, d: .5, lo: 1 }, { k: 'sofa', x: 4.4, z: -.6, w: 1.3, d: .5, c: '#3a6a8a', lo: 1 }, { k: 'crate', x: 0, z: -.4, r: .6 }], fu: [[-4.8, 1.9], [4.8, 1.9], [0, 2.7]], sn: 1 },
  { n: 'お城の寝室', bx: 9.2, bz: 5.1, fl: ['#8f3a4c', '#7c2f40', 11, .8], wl: '#d8cfe0', w2: '#c9a24a', ob: [{ k: 'pillar', x: -4, z: -1.4, r: .62 }, { k: 'pillar', x: 4, z: -1.4, r: .62 }, { k: 'pillar', x: -4, z: 2.4, r: .62 }, { k: 'pillar', x: 4, z: 2.4, r: .62 }], fu: [[0, .1], [-6.3, .5], [6.3, .5]] },
  { n: '宇宙船のベッドルーム', bx: 8.8, bz: 4.9, fl: ['#7280bc', '#6472ae', 9, .7], wl: '#9aa6d8', w2: '#4be0ff', ob: [{ k: 'crystal', x: 0, z: -.4, r: .5 }], fu: [[-5, 2], [5, 2], [0, 2.6]], ps: 8.5, bo: 2, sp: 1, slip: 1 }
];
class Pillow extends TW.Game {
  init() {
    const M = this.map, X = M.bx, Z = M.bz; this.env = K.night({ sunK: .72, sunC: '#ffe9c8', sky: '#b8a8d8', skyK: .62, gnd: '#c98a5a', gndK: .42, fog: [40, 90], sh: [0, 0, 0, 12.5] }); this.e0 = Object.assign({}, this.env); this.pitch = 47; this.mt = .155; this.bnd = { x: X, z: Z }; this.camPts = [[-X - .4, 0, Z + .5], [X + .4, 0, Z + .5], [-X - .4, 2.3, -Z], [X + .4, 2.3, -Z], [0, 3.2, -Z]];
    this.obs = K.solid(M.ob); this.lo = M.ob.map(o => !!o.lo); const nf = Math.max(1, this.slots.length - 1); this.fu = M.fu.slice(0, nf); const np = this.slots.length + 3, r = U.rng(this.cfg.seed + 5);
    const p = []; for (let i = 0; i < np; i++) { const a = i / np * U.TAU; p.push([-1, U.q(Math.cos(a) * X * .42), U.q(Math.sin(a) * Z * .42 - .4)]); } this.W.p = p; p.forEach((q, i) => this.land(i, q[1], q[2])); /* 家具の中には置かない */ this.tw = p.map(() => -9); this.fly = p.map(() => null);
    this.ev = []; let t = 8.5 + r() * 2; while (t < this.dur - 6) { const f = r() < .27 && this.ev.length > 0, w = r.range(1.9, 3.1); this.ev.push({ t, w, o: t + w, f, c: t + w + (f ? 1.1 : OPEN), i: this.ev.length }); t += w + OPEN + r.range(6.2, 10); }
    const P = this.team ? [[-X * .72, -2], [-X * .72, 1.4], [X * .72, -2], [X * .72, 1.4]] : [[-X * .72, -2.4], [X * .72, 1.6], [-X * .72, 1.6], [X * .72, -2.4]], c = [0, 0];
    for (const s of this.slots) { const a = this.A[s], q = P[this.team ? this.cfg.tm[s] * 2 + c[this.cfg.tm[s]]++ : s]; Object.assign(a, { x: q[0], z: q[1], dir: Math.atan2(-q[0], -q[1]), fu: -1, ft: 0, sz: 0, cc: -1, ct: 0, cd: 0, dg: 0, dc: 0, iv: 0 }); a.vdir = a.dir; }
    this.dk = 0; this.st = R.makeStatic(() => this.build());
  }
  /* いまの先生のようす */
  ph(t) { for (const e of this.ev) if (t >= e.t && t < e.c) return { e, warn: t < e.o, open: t >= e.o && !e.f, u: t < e.o ? (t - e.t) / e.w : (t - e.o) / (e.c - e.o) }; return null; }
  hold(s) { const p = this.W.p; for (let i = 0; i < p.length; i++) if (p[i][0] === s && this.tw[i] < this.simT && !this.fly[i]) return i; return -1; }
  freeFu(s, r) { const a = this.A[s]; let b = -1, bd = r; this.fu.forEach((f, i) => { const d = Math.hypot(f[0] - a.x, f[1] - a.z); if (d < bd && !this.slots.some(k => k !== s && this.A[k].fu === i)) { bd = d; b = i; } }); return b; }
  step(a, inp, h, live) {
    a.cd -= h; a.dc -= h; a.ct -= h; a.dg -= h; a.iv -= h; const t = this.simT; if (a.sz > 0) { a.sz -= h; a.vx = a.vz = a.wx = a.wz = a.kx = a.kz = 0; return; }
    if (a.fu >= 0) { const f = this.fu[a.fu]; a.x = f[0]; a.z = f[1]; a.vx = a.vz = a.wx = a.wz = a.kx = a.kz = 0; a.dir = 0; if (!live) return; if ((t - a.ft > .3 && (inp.bp || inp.ap)) || t - a.ft > LIE) { const hot = t - a.ft > LIE; a.fu = -1; a.z = f[1] + 1.25; a.iv = .4; this.emit(a.s, 'up', hot ? 1 : 0); } return; }
    const m = this.walk(a, inp, h, 5.3 * (this.hold(a.s) >= 0 ? .94 : 1), this.map.slip ? 4 : 14);
    if (live && a.stun <= 0) {
      if (inp.ap && a.cd <= 0) { const i = this.hold(a.s); if (i >= 0) { let u = m > .2 ? Math.atan2(inp.x, -inp.y) : a.dir, best = .3; const sp = this.map.ps || 14.5; for (const s of this.foes(a.s)) { const o = this.A[s], d = Math.hypot(o.x - a.x, o.z - a.z), q = Math.atan2(o.x + o.vx * d / sp - a.x, o.z + o.vz * d / sp - a.z), e = Math.abs(U.wrap(q - u)); if (d < 9 && e < best && o.sz <= 0) { best = e; a.am = q; } } if (best < .3) u = a.am; a.dir = u; a.cd = .4; this.emit(a.s, 'th', i, U.q(a.x), U.q(a.z), U.q3(Math.sin(u)), U.q3(Math.cos(u))); } else { a.cd = .75; a.ct = .36; this.emit(a.s, 'gd'); } }
      if (inp.bp) { const f = this.freeFu(a.s, 1.75); if (f >= 0) { a.fu = f; a.ft = t; this.emit(a.s, 'ne', f); return; } if (a.dc <= 0) { const u = m > .2 ? Math.atan2(inp.x, -inp.y) : a.dir; a.dir = u; a.dc = 1.5; a.dg = .32; a.iv = .3; this.knock(a, Math.sin(u), Math.cos(u), 9.5); this.emit(a.s, 'dg'); } }
    }
    this.apart(a, .5, b => b.fu < 0); this.collide(a, .5); const p = this.ph(t); if (live && p && p.open && t > p.e.o + .45 && a.cc !== p.e.i) { a.cc = p.e.i; a.sz = 2.7; this.emit(a.s, 'cg'); }
  }
  /* ---- 出来事 ---- */
  on_th(s, [i, x, z, dx, dz], loc) { const a = this.A[s]; a.pt = .22; this.fly[i] = { s, x: x + dx * .5, z: z + dz * .5, dx, dz, t: 0, d: 0, bo: this.map.bo || 0, r: Math.random() * 6 }; this.tw[i] = this.simT + .7; if (this.host) this.W.p[i][0] = 10 + s; A.play('whoosh'); }
  on_gd(s, _, loc) { const a = this.A[s]; if (!loc) a.ct = .36; }
  on_dg(s, _, loc) { const a = this.A[s]; if (!loc) a.dg = .32; A.play('dash'); for (let i = 0; i < 3; i++) FX.dust(a.x, 0, a.z); }
  on_ne(s, [f]) { const a = this.A[s]; a.fu = f; FX.smoke(this.fu[f][0], .3, this.fu[f][1], 3, '#ffffff', .4); A.play('drop'); if (this.host) this.drop(s); }
  on_up(s, [hot]) { const a = this.A[s]; if (hot) { FX.pop(a.x, 1.8, a.z, 'あつい〜！', '#ff9a7a', .9); A.play('ng'); } }
  on_cg(s) { const a = this.A[s]; a.sz = 2.7; FX.pop(a.x, 1.9, a.z, 'つかまった −2', '#ff8d7e', 1); FX.hit(a.x, 1.2, a.z, '#ff6a5a'); A.play('bad'); H.log(this.nm(s) + ' が 先生に つかまった！', this.col(s)); if (this.isMe(s)) { H.vib(120); R.shake(.15); H.banner('こらーっ！ せいざ！', 'bad', 1700); } if (this.host) { this.add(s, -2, 0); this.drop(s); } }
  on_ht(s, [i, f, x, z, far, wk]) { const a = this.A[s], n = far ? 2 : 1; this.fly[i] = null; FX.hit(a.x, .9, a.z, '#ffffff'); FX.burst(a.x, 1, a.z, 12, { col: '#ffffff', sp: 3, s: .16, k: 9, g: 2, life: .9, drag: 2 }); A.play('punch'); if (far) A.play('coin'); FX.pop(a.x, 1.9, a.z, wk ? '起こされた！' : far ? 'ロングヒット +2' : 'ヒット +1', this.col(f), far ? 1.1 : .95); if (this.isMe(s)) { H.vib(70); R.shake(.12); } if (this.host) { this.add(f, n); this.land(i, x, z); this.drop(s); } }
  on_ca(s, [i, f]) { const a = this.A[s]; this.fly[i] = null; this.tw[i] = -9; FX.ring(a.x, .8, a.z, 1.1, this.col(s), .3); FX.pop(a.x, 1.9, a.z, 'キャッチ！', '#ffe14a', 1); A.play('big'); if (this.host) this.W.p[i][0] = s; }
  land(i, x, z) { const o = { x: U.clamp(x, -this.map.bx + .5, this.map.bx - .5), z: U.clamp(z, -this.map.bz + .5, this.map.bz - .5), kx: 0, kz: 0 }; this.collide(o, .4); const p = this.W.p[i]; p[0] = -1; p[1] = U.q(o.x); p[2] = U.q(o.z); }
  drop(s) { this.W.p.forEach((p, i) => { if (p[0] === s) { const a = this.A[s]; this.land(i, a.x + U.rr(-.8, .8), a.z + 1 + U.rr(-.3, .6)); } }); }
  local(h, live) {
    const t = this.simT, X = this.map.bx, Z = this.map.bz, sp = this.map.ps || 14.5;
    this.fly.forEach((q, i) => {
      if (!q) return; q.t += h; q.x += q.dx * sp * h; q.z += q.dz * sp * h; q.d += sp * h; let end = q.d > RG * (this.map.ps ? 1.8 : 1);
      for (const s of this.slots) { const a = this.A[s]; if (this.same(s, q.s) || !a.mine || a.iv > 0 || a.sz > 0) continue; const lie = a.fu >= 0, d = Math.hypot(a.x - q.x, a.z - q.z); if (d > (lie ? .85 : .74)) continue; const fr = a.ct > 0 && Math.sin(a.dir) * q.dx + Math.cos(a.dir) * q.dz < .35; if (fr) { a.ct = 0; a.cd = .1; this.emit(s, 'ca', i, q.s); return; } a.stun = .75; a.iv = 1.1; this.knock(a, q.dx, q.dz, 5); if (lie) { a.fu = -1; a.z += 1.1; } this.emit(s, 'ht', i, q.s, U.q(a.x - q.dx * .9), U.q(a.z - q.dz * .9), q.d > 5.4 ? 1 : 0, lie ? 1 : 0); return; }
      if (Math.abs(q.x) > X - .3) { q.x = Math.sign(q.x) * (X - .3); if (q.bo > 0) { q.bo--; q.dx *= -1; A.play('wall'); } else end = true; } if (Math.abs(q.z) > Z - .3) { q.z = Math.sign(q.z) * (Z - .3); if (q.bo > 0) { q.bo--; q.dz *= -1; A.play('wall'); } else end = true; }
      this.obs.forEach((o, k) => { if (this.lo[k]) return; if (o.r ? Math.hypot(q.x - o.x, q.z - o.z) < o.r + .25 : Math.abs(q.x - o.x) < o.w + .25 && Math.abs(q.z - o.z) < o.d + .25) { end = true; q.x -= q.dx * .4; q.z -= q.dz * .4; } });
      if (end) { this.fly[i] = null; this.tw[i] = t + .35; FX.dust(q.x, .1, q.z); if (this.host) this.land(i, q.x, q.z); else this.gl = { i, x: q.x, z: q.z }; }
    });
    const p = this.ph(t), k = p ? p.e.i + (p.warn ? '' : p.open ? 'o' : 'f') : ''; if (k !== this.pk) { this.pk = k; if (p && !p.warn) { if (p.open) { A.play('flip'); A.play('bonk'); H.banner('先生が 来た！', 'bad', 1300); A.say('こら、はやく寝なさい'); R.shake(.12); } else { H.banner('…ただの ねこだった', 'sub', 1300); A.play('pop'); } } else if (!p && this.wasO) A.play('drop'); this.wasO = p && p.open; }
    if (p && p.warn) { this.fs = (this.fs || 0) - h; if (this.fs <= 0) { this.fs = U.lerp(.62, .34, p.u); A.play('taiko'); if (p.u > .5) H.vib(20); } } else this.fs = 0;
  }
  hostStep(h) {
    const W = this.W; W.p.forEach((p, i) => { if (p[0] >= 10 && !this.fly[i]) { p[3] = (p[3] || 0) + h; if (p[3] > 1.6) { p[3] = 0; this.land(i, p[1], p[2]); } } else p[3] = 0; });
    for (const s of this.slots) { const a = this.A[s]; if (a.fu >= 0 || a.sz > 0 || a.stun > 0 || a.dg > 0 || W.p.some(p => p[0] === s)) continue; for (let i = 0; i < W.p.length; i++) { const p = W.p[i]; if (p[0] === -1 && !this.fly[i] && this.tw[i] < this.simT && Math.hypot(p[1] - a.x, p[2] - a.z) < .9) { p[0] = s; this.hemit('pk', s); break; } } }
    /* 同じふとんに2人入ったら、あとから入った人を出す */
    this.fu.forEach((f, i) => { const L = this.slots.filter(s => this.A[s].fu === i); if (L.length > 1) { const o = this.fo && this.fo[i]; const k = L.find(s => s !== o); this.hemit('ko', k); this.A[k].fu = -1; } else { this.fo = this.fo || []; this.fo[i] = L.length ? L[0] : -1; } });
  }
  hon_pk([s]) { if (this.isMe(s)) A.play('pop'); }
  hon_ko([s]) { const a = this.A[s]; if (a.mine && a.fu >= 0) { a.fu = -1; a.z += 1.3; } if (this.isMe(s)) FX.pop(a.x, 1.6, a.z, '先に とられた！', '#ffb0a0', .9); }
  timeUp() { this.finish(); }
  /* ---- CPU ---- */
  /* 相手までの間に、まくらを止める物がないか */
  clear(a, o) { const n = 8; for (let i = 1; i < n; i++) { const x = U.lerp(a.x, o.x, i / n), z = U.lerp(a.z, o.z, i / n); if (this.obs.some((q, k) => !this.lo[k] && (q.r ? Math.hypot(q.x - x, q.z - z) < q.r + .3 : Math.abs(q.x - x) < q.w + .3 && Math.abs(q.z - z) < q.d + .3))) return false; } return true; }
  bot(a, b, h) {
    const lv = this.lv, t = this.simT, p = this.ph(t); b.t = (b.t || 0) - h; if (a.sz > 0) return {};
    if (a.fu >= 0) { if (p) { b.w = t + U.rr(.15, .5); return {}; } if (b.w && t < b.w) return {}; return { bp: t - a.ft > .5 }; }
    if (p && (p.warn ? t - p.e.t > [1.0, .6, .3][lv] + a.s * .06 : p.open)) { const f = this.freeFu(a.s, 99); if (f >= 0) { const q = this.fu[f], o = this.go(a, q[0], q[1], .15, .55); return { x: o.x, y: o.y, bp: Math.hypot(q[0] - a.x, q[1] - a.z) < 1.5 }; } const i = this.hold(a.s), L = this.foes(a.s).filter(s => this.A[s].fu >= 0), n = this.near(a, L); if (i >= 0 && n) { const u = Math.atan2(n.o.x - a.x, n.o.z - a.z), o = this.go(a, n.o.x, n.o.z + 1, 1.8, .55); if (n.d < 6 && b.t < 0) { b.t = .4; return { x: Math.sin(u), y: -Math.cos(u), ap: true }; } return { x: o.x, y: o.y }; } const q = this.fu[a.s % this.fu.length], o = this.go(a, q[0], q[1] + 1, 1, .55); return { x: o.x, y: o.y }; }
    for (const q of this.fly) if (q && !this.same(q.s, a.s)) { const dx = a.x - q.x, dz = a.z - q.z, al = dx * q.dx + dz * q.dz, e = Math.abs(-dx * q.dz + dz * q.dx); if (al > 0 && al < 3.2 && e < .9 && !b.rc) { b.rc = 1; if (Math.random() < [.1, .3, .55][lv]) { if (this.hold(a.s) < 0 && Math.random() < .6) { a.dir = Math.atan2(-q.dx, -q.dz); return { ap: true }; } if (a.dc <= 0) return { x: q.dz, y: q.dx, bp: this.freeFu(a.s, 1.75) < 0 }; } } } if (!this.fly.some(q => q)) b.rc = 0;
    const i = this.hold(a.s); if (i >= 0) { const n = this.near(a, this.foes(a.s), o => o.sz <= 0 && o.fu < 0) || this.near(a, this.foes(a.s)); if (!n) return {}; const u = Math.atan2(n.o.x + n.o.vx * .3 - a.x, n.o.z + n.o.vz * .3 - a.z); const cl = this.clear(a, n.o); if (b.t < 0 && n.d < [4.5, 6, 7.5][lv] && cl) { b.t = U.rr(.5, 1.6 - lv * .4); const e = U.rr(-1, 1) * [.4, .2, .08][lv]; return { x: Math.sin(u + e), y: -Math.cos(u + e), ap: true }; } const o = this.go(a, n.o.x, n.o.z, cl ? 3 : .8, .55); return n.d < 3.2 && cl ? { x: Math.cos(t + a.s) * .7, y: Math.sin(t * 1.2 + a.s) * .7 } : { x: o.x, y: o.y }; }
    let best = null, bd = 1e9; this.W.p.forEach((q, k) => { if (q[0] !== -1 || this.fly[k] || (b.sk === k && t < b.su)) return; const d = Math.hypot(q[1] - a.x, q[2] - a.z) + (k * 7 + a.s * 3) % 4 * .4; if (d < bd) { bd = d; best = q; b.tk = k; } }); if (b.lk !== b.tk) { b.lk = b.tk; b.l0 = t; } else if (t - b.l0 > 3) { b.sk = b.tk; b.su = t + 4; b.l0 = t; } if (!best) return { x: Math.cos(t * .8 + a.s * 2) * .6, y: Math.sin(t + a.s) * .6 }; const o = this.go(a, best[1], best[2], .1, .55), k = [.85, .95, 1][lv]; return { x: o.x * k, y: o.y * k };
  }
  packX(a) { return [a.fu, a.sz > 0 ? 1 : 0, (a.ct > 0 ? 1 : 0) | (a.dg > 0 ? 2 : 0) | (a.stun > 0 ? 4 : 0)]; }
  unpackX(a, r, i) { a.fu = r[i]; a.sz = r[i + 1] ? Math.max(a.sz, .2) : 0; a.ct = r[i + 2] & 1 ? .1 : 0; a.dg = r[i + 2] & 2 ? .1 : 0; a.stun = r[i + 2] & 4 ? .1 : 0; }
  ghost(a, dt) { super.ghost(a, dt); if (a.sz > 0) a.sz -= dt; if (a.fu >= 0 && this.fu[a.fu]) { a.x = this.fu[a.fu][0]; a.z = this.fu[a.fu][1]; a.vx = a.vz = 0; } }
  /* ---- 絵 ---- */
  build() {
    const M = this.map, X = M.bx + .3, Z = M.bz + .3, W = M.wl, w2 = M.w2, N = { r: 0 }; R.noShadow(1); R.at('plane', 0, -.03, 0, 140, 1, 140, '#231c42', N); R.at('plane', 0, 0, 0, X * 2, 1, Z * 2, M.fl[0], { p: M.fl[2], c2: M.fl[1], s: M.fl[3] }); R.noShadow(0);
    const pan = (x, w) => { if (M.jp) { R.at('rbox', x, 1.45, -Z - .1, w, 2.9, .16, '#fdf8ea', { e: .12 }); for (let i = 0; i <= Math.round(w / .55); i++) R.at('box', x - w / 2 + i * w / Math.round(w / .55), 1.6, -Z, .05, 2.3, .06, w2, N); for (let j = 0; j < 4; j++) R.at('box', x, .55 + j * .7, -Z, w, .05, .06, w2, N); R.at('box', x, .25, -Z, w, .5, .08, '#caa06a', { p: 5, c2: '#b98d58' }); } else R.at('rbox', x, 1.45, -Z - .1, w, 2.9, .2, W, { p: M.sp ? 9 : 5, c2: R.mul(W, .88), s: M.sp ? .8 : 1.6 }); };
    const dw = 1.35, sw = X - dw; pan(-dw - sw / 2, sw); pan(dw + sw / 2, sw); for (const k of [-1, 1]) { R.at('rbox', k * (dw + .08), 1.5, -Z, .2, 3, .3, w2); R.at('rbox', k * (X + .12), 1.1, 0, .24, 2.2, Z * 2 + .3, W, { p: M.jp ? 8 : M.sp ? 9 : 5, c2: R.mul(W, .9), s: 1.4 }); R.at('rbox', k * (X + .12), 2.24, 0, .34, .14, Z * 2 + .4, w2); } R.at('rbox', 0, 3.0, -Z - .02, X * 2 + .5, .22, .34, w2); R.at('box', 0, .1, Z + .1, X * 2 + .5, .2, .2, w2);
    R.at('box', 0, 1.4, -Z - 2.2, 3.4, 2.8, .1, '#5a4070'); for (const k of [-1, 1]) R.at('box', k * 1.6, 1.4, -Z - 1.2, .1, 2.8, 2, '#4a3460'); R.at('plane', 0, .01, -Z - 1.2, 3.2, 1, 2.2, '#8a6a4a', { p: 5, c2: '#7a5a3c' });
    K.paint(M.ob.filter(o => !o.kt), K.TH.meadow); for (const o of M.ob) if (o.kt) { R.at('rboxs', o.x, .3, o.z, 2.5, .5, 2.5, '#d8483c', { p: 1, c2: '#f0e0c8', s: 2 }); R.at('rbox', o.x, .62, o.z, 1.7, .12, 1.7, '#a4532c', { p: 5, c2: '#8a4422' }); for (let i = 0; i < 4; i++) R.at('sphl', o.x + (i % 2) * .22 - .1, .76 + (i > 2 ? .15 : 0), o.z + (i >> 1) * .2 - .1, .13, .12, .13, '#ff9a2e'); }
    this.fu.forEach((f, i) => { R.at('rboxs', f[0], .1, f[1], 1.5, .22, 2.4, '#ffffff'); R.at('rboxs', f[0], .2, f[1] - .92, .95, .24, .5, '#dfe9ff'); });
    if (M.jp) { R.at('box', -X + .9, 1.5, -Z + .02, .9, 1.7, .04, '#f6ecd0'); R.at('box', -X + .9, 1.5, -Z + .05, .6, 1.3, .03, '#e9dcc0', N); R.at('disc', 0, 0, 0, .001, .001, .001, '#fff'); R.at('rcyl', -X + .9, 0, -Z + .5, .26, .55, .26, '#3f6ab0', { p: 13, c2: '#ffffff', s: 5 }); for (let i = 0; i < 5; i++) R.at('sphl', -X + .9 + Math.cos(i * 1.3) * .2, .8 + (i % 3) * .14, -Z + .5, .12, .12, .12, '#ff8fb0'); for (const k of [-4.6, 4.6]) if (X > 8) { R.at('box', k, 1.7, -Z + .03, 1.6, 1.1, .04, '#1c2a5a', { e: .3 }); R.at('sphl', k + .4, 2, -Z + .06, .16, .16, .02, '#fff3c4', { e: 1 }); } }
    if (M.sn) { R.at('rbox', -6, 1.1, -Z + .3, 2.2, 2.2, .7, '#8a8494', { p: 6, c2: '#75707f', s: 1.6 }); R.at('box', -6, .7, -Z + .67, 1.2, .9, .05, '#2a1a20'); K.O.fire(-6, -Z + .6, .5); for (const k of [3.4, 6.6]) { R.at('box', k, 1.7, -Z + .02, 1.7, 1.2, .04, '#9fd0f0', { e: .4 }); R.at('box', k, 1.7, -Z + .06, 1.8, .09, .06, '#fff'); R.at('box', k, 1.7, -Z + .06, .09, 1.3, .06, '#fff'); } }
    if (w2 === '#c9a24a') { for (const k of [-6.6, 6.6]) { R.at('box', k, 1.7, -Z + .02, 1.5, 1.9, .05, '#c94a5a'); for (let i = 0; i < 5; i++) R.at('cyll', k - .6 + i * .3, .75, -Z + .08, .1, 1.9, .08, i % 2 ? '#d85a6a' : '#b83a4a'); } for (const k of [-3, 3]) { R.limb(k, 2, -Z, k, 2, -Z + .3, .05, '#c9a24a'); R.at('sphl', k, 2.2, -Z + .34, .16, .22, .16, '#ffe08a', { e: 1 }); } }
    if (M.sp) for (const k of [-5.5, 5.5]) { R.save(); R.move(k, 1.6, -Z + .06); R.rx(1.5708); R.at('disc', 0, 0, 0, .85, 1, .85, '#0a0826', { e: .2 }); R.at('torust', 0, 0, 0, .9, .9, .9, '#dfe6ff'); R.restore(); R.at('sphl', k + .2, 1.7, -Z + .1, .3, .3, .04, '#ffb36b', { e: .6 }); R.limb(-X, 2.05, 0, -X, 2.05, .01, .01, '#fff'); }
  }
  draw(dt) {
    const M = this.map, t = this.simT, p = this.ph(t), op = p && p.open, Z = M.bz + .3, tt = R.t; this.dk = U.damp(this.dk, op ? 1 : p && p.warn ? .55 : 0, 6, dt); const e = this.env, d = this.dk, e0 = this.e0; e.sunK = e0.sunK * (1 - d * .55); e.skyK = e0.skyK * (1 - d * .35); e.gndK = e0.gndK * (1 - d * .4); R.setEnv(e);
    R.drawStatic(this.st); if (d > .02) R.light(0, 1.6, -Z + this.dr * 1.4 - .6, 8 + d * 4, '#ffdf9a', d * 1.5); else R.light(0, 3.4, 0, 12, '#ffe6b8', .5);
    /* とびら */
    this.dr = U.damp(this.dr || 0, op ? 1 : 0, op ? 16 : 9, dt); const sh = p && p.warn ? Math.sin(tt * 40) * .03 * p.u : 0; for (const k of [-1, 1]) { const x = k * (.68 + this.dr * 1.25) + sh; R.at('rbox', x, 1.35, -Z - .02 - (k > 0 ? .08 : 0), 1.38, 2.7, .1, M.jp ? '#efe0be' : M.sp ? '#c4cdf0' : '#8a5a3c', { p: M.jp ? 0 : 5, c2: '#744a30' }); if (M.jp) { for (let i = 0; i < 3; i++) R.at('sphl', x + (i - 1) * .32, 1.0 + (i % 2) * .5, -Z + .06, .2, .12, .03, '#d99a4a'); } R.at('sphl', x - k * .52, 1.25, -Z + .07, .08, .08, .05, '#3a2a30'); }
    if (p) { const u = p.warn ? p.u : 1; R.glow(0, .3, -Z + .2, 3.4, '#ffb04a', .25 + .35 * u); if (p.warn) { const sx = U.lerp(-3.4, 0, U.smooth(0, 1, p.u)); if (M.jp) R.at('sph', sx, 1.6, -Z - .02, .5, .8, .02, '#4a3a5a', { a: .45, r: 0 }); } }
    if (op || this.dr > .2) { const q = p ? p.u : 1; Mo.animal({ x: 0, y: 0, z: -Z - .7 + this.dr * 2.05, ry: Math.sin(tt * 2.6) * .8 * this.dr, sp: 9, col: '#2f7fd0', s: 1.7, mv: op ? 0 : .6, run: tt * 9, armR: [.3, 1.35], armL: [1.4, .1], eye: 'n', band: '#ffffff', seed: 4, tool: (k, x, y, z) => { if (k === 1) R.limb(x, y, z, x, y + .02, z + .3, .06, '#ffd23f', null, 'cyll'); } }); const a = Math.sin(tt * 2.6) * .8, z0 = -Z - .7 + this.dr * 2.05; for (let i = 0; i < 6; i++) { const r = 1.5 + i * 1.3; R.at('disc', Math.sin(a) * r, .03 + i * .002, z0 + Math.cos(a) * r, .55 + i * .2, 1, .55 + i * .2, '#fff3b8', { a: .16 * this.dr, r: 0, e: 1 }); } }
    /* ふとん */
    this.fu.forEach((f, i) => { const s = this.slots.find(k => this.A[k].fu === i), c = s === undefined ? '#8fb4e8' : this.col(s), up = s === undefined ? 0 : .16; R.at('rboxs', f[0], .24 + up * .5, f[1] + .3, 1.56, .22 + up, 1.72, c, { p: 11, c2: R.mix(c, '#ffffff', .4), s: 1.4 }); if (s !== undefined) { const br = Math.sin(tt * 2.4) * .03; R.at('sph', f[0], .4, f[1] + .3, .5, .3 + br, .75, c, { p: 11, c2: R.mix(c, '#ffffff', .4), s: 1.4 }); } else if (p && (p.warn || op)) R.at('ring', f[0], .06, f[1], 1.5, 1, 1.7, '#ffe14a', { e: 1, a: .6 + Math.sin(tt * 10) * .35, r: 0 }); });
    this.W.p.forEach((q, i) => { const f = this.fly[i]; if (f) { this.pil(f.x, .95 - Math.max(0, f.d - 7) * .15, f.z, Math.atan2(f.dx, f.dz), f.t * 14, this.col(f.s)); if (Math.random() < .5) FX.add({ x: f.x, y: .95, z: f.z, life: .3, s0: .2, s1: .05, col: '#ffffff', k: 4, a: .5 }); } else if (q[0] === -1) this.pil(q[1], .16, q[2], i * 1.3, 0); });
    for (const s of this.slots) { const a = this.A[s]; if (a.fu >= 0) { const f = this.fu[a.fu]; R.save(); R.move(f[0], .5, f[1] - .82); R.rx(-.85); Mo.head({ sp: this.who(s).sp, eye: 'c', seed: s, band: this.col(s) }); R.restore(); if (Math.random() < dt * 1.6) FX.add({ x: f[0] + .3, y: .9, z: f[1] - .8, vx: .3, vy: .7, life: 1.2, s0: .12, s1: .3, col: '#ffffff', k: 0, a: .7 }); H.tag(s, f[0], 1.35, f[1] - .8, this.nm(s), this.col(s), this.isMe(s)); if (this.isMe(s)) Mo.ring(f[0], .05, f[1], this.col(s), 1.3, .9); continue; }
      const i = this.hold(s), sz = a.sz > 0; this.ringOf(a); this.animal(a, sz ? { sq: .74, armL: [.2, .5], armR: [.2, .5], eye: 'c', mv: 0, htilt: Math.sin(tt * 3) * .1 } : { armR: i >= 0 ? [2.5, .5] : a.ct > 0 ? [.3, 1.5] : undefined, armL: i >= 0 ? [2.5, .5] : a.ct > 0 ? [.3, 1.5] : undefined, roll: a.dg > 0 ? tt * 22 : 0 }); if (i >= 0 && !sz) this.pil(a.x + Math.sin(a.vdir) * .1, 1.72, a.z + Math.cos(a.vdir) * .1, a.vdir, .1); if (sz) R.sprite(a.x + .3, 1.5, a.z, .3, '#8fd0ff', .9, 0); this.tag(a, i >= 0 ? 2.25 : 1.95); }
    if (this.map.sp) for (let i = 0; i < 6; i++) R.sprite(Math.sin(i * 9 + tt * .1) * 8, 1.6 + Math.sin(tt * .5 + i) * .5, Math.cos(i * 5) * 4, .1, '#9fe8ff', .6, 0);
  }
  pil(x, y, z, ry, spin, c) { R.save(); R.move(x, y, z); R.ry(ry); if (spin) R.rx(spin); R.at('rboxs', 0, 0, 0, .92, .27, .6, '#ffffff', { e: .06 }); R.at('rboxs', 0, 0, 0, .93, .1, .61, c || '#a8c8ff'); R.restore(); }
  hud() {
    const t = this.simT, p = this.ph(t), a = this.A[this.me]; H.mission(this.W.ov ? '' : p ? p.warn ? '足音が 聞こえる…！ ふとんへ いそげ！' : p.open ? '先生が 見ている！ 寝たふり！' : 'ほっ…' : '', p && !(p.e.f && !p.warn) ? 'warn' : ''); if (!a || !this.isMe(this.me)) return; const i = this.hold(this.me), near = a.fu < 0 && this.freeFu(this.me, 1.75) >= 0, k = a.fu >= 0 ? 'おきる|おきる' : (i >= 0 ? '投げる' : 'キャッチ') + '|' + (near ? 'ねる' : 'よける'); if (k !== this.bk) { this.bk = k; const q = k.split('|'); document.querySelector('#btnA b').textContent = q[0]; document.querySelector('#btnB b').textContent = q[1]; }
  }
}
TW.def({ id: 'pillow', n: 'まくら投げ大作戦', sub: '先生が来たら、ふとんで寝たふり', cols: ['#5a6fd0', '#ffd23f'], orient: 'land', dur: 78, bgm: 'sneak', mapd: MAPS, mapL: '部屋', cls: Pillow, score: v => v + '点',
  rule: t => [t ? 'まくらを拾って敵チームに投げる。当てたら <b>+1</b>、遠くから当てたら <b>+2</b>' : 'まくらを拾って投げる。当てたら <b>+1</b>、遠くから当てたら <b>+2</b>', '足音が聞こえたら <b>ふとんに入って寝たふり</b>。見つかると <b>−2</b>', 'ふとんは人数より <b>1つ少ない</b>。寝ている人にまくらを当てると、たたき起こせる'],
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', '走る'], [m ? 'A' : 'スペース', '投げる / 手ぶらならキャッチ', 'A'], [m ? 'B' : 'K', 'ふとんの近くで寝る / よける', 'B']], pad: () => ['stick', 'キャッチ', 'よける'] });
})();
