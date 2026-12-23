/* 爆弾おしつけ合い — 花火玉を持ったまま爆発すると、自分が花火になる */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Kit: K } = TW;
const BX = 9.9, BZ = 5.9, SKY = 2.3;
/* ob: 障害物 / fl: 床のしかけ / rs: 花火になったあとに降りてくる場所 / slip: すべる */
const LANES = [{ t: 'belt', x: 0, z: -4.35, w: 8.7, d: .72, vx: 2.6, vz: 0 }, { t: 'belt', x: 0, z: 4.35, w: 8.7, d: .72, vx: -2.6, vz: 0 }];
const MAPS = [
  { n: '祭り広場', fl: LANES, ob: [{ x: 0, z: 0, r: 1.35 }, { x: -4.7, z: -1.5, w: .75, d: .75 }, { x: 4.7, z: 1.5, w: .75, d: .75 }, { x: -4.7, z: 1.9, r: .62 }, { x: 4.7, z: -1.9, r: .62 }] },
  { n: '木箱の倉庫', th: 'autumn', ob: [{ k: 'crates', x: -5.4, z: -3.1, w: 1.7, d: .5 }, { k: 'crates', x: 5.4, z: 3.1, w: 1.7, d: .5 }, { k: 'crates', x: -5.2, z: 2, w: .5, d: 1.5 }, { k: 'crates', x: 5.2, z: -2, w: .5, d: 1.5 }, { k: 'crates', x: -1.6, z: 0, w: .5, d: 2 }, { k: 'crates', x: 1.6, z: 0, w: .5, d: 2 }, { k: 'barrel', x: 0, z: -4.6, r: .6 }, { k: 'barrel', x: 0, z: 4.6, r: .6 }], rs: [[-8, 0], [8, 0], [0, 0], [-2.6, 4.6], [2.6, -4.6]] },
  { n: '雪あかり', th: 'snow', slip: 1, ob: [{ k: 'snowman', x: 0, z: 0, r: .85 }, { k: 'snowpine', x: -4.6, z: -2.4, r: .6 }, { k: 'snowpine', x: 4.6, z: 2.4, r: .6 }, { k: 'rock', x: -4.2, z: 2.8, r: .8, c: '#86a9cc' }, { k: 'rock', x: 4.2, z: -2.8, r: .8, c: '#86a9cc' }], rs: [[-7.5, 0], [7.5, 0], [0, 3], [0, -3]] },
  { n: 'ぐるぐる床', th: 'candy', fl: [{ t: 'rot', x: 0, z: 0, r: 4.3, w: .95 }], ob: [{ k: 'cake', x: 0, z: 0, r: .8 }, { k: 'cane', x: -6.4, z: -3.2, r: .4 }, { k: 'cane', x: 6.4, z: 3.2, r: .4 }, { k: 'lolly', x: -6.4, z: 3.2, r: .4 }, { k: 'lolly', x: 6.4, z: -3.2, r: .4 }], rs: [[-7.8, 0], [7.8, 0], [0, 4.8], [0, -4.8]] },
  { n: 'ベルト工場', th: 'space', fl: [{ t: 'belt', x: 0, z: -4.2, w: 6.9, d: .8, vx: 3.1, vz: 0, c: ['#3a3f70', '#4a5090', 9], rim: '#4be0ff' }, { t: 'belt', x: 0, z: 4.2, w: 6.9, d: .8, vx: -3.1, vz: 0, c: ['#3a3f70', '#4a5090', 9], rim: '#4be0ff' }, { t: 'belt', x: -7.8, z: 0, w: .8, d: 3.2, vx: 0, vz: -3.1, c: ['#3a3f70', '#4a5090', 9], rim: '#4be0ff' }, { t: 'belt', x: 7.8, z: 0, w: .8, d: 3.2, vx: 0, vz: 3.1, c: ['#3a3f70', '#4a5090', 9], rim: '#4be0ff' }], ob: [{ k: 'crystal', x: 0, z: 0, r: .75 }, { k: 'wall', x: -3.6, z: 0, w: .4, d: 1.7 }, { k: 'wall', x: 3.6, z: 0, w: .4, d: 1.7 }], rs: [[-5.5, 0], [5.5, 0], [0, 2.4], [0, -2.4]] },
  { n: '夏のプール', th: 'beach', fl: [{ t: 'slow', x: -4.8, z: 0, w: 2, d: 2.9, k: .55 }, { t: 'slow', x: 4.8, z: 0, w: 2, d: 2.9, k: .55 }], ob: [{ k: 'ball', x: 0, z: 0, r: .95 }, { k: 'palm', x: 0, z: -3.9, r: .4 }, { k: 'palm', x: 0, z: 3.9, r: .4 }, { k: 'parasol', x: -8.4, z: 0, r: .15 }, { k: 'parasol', x: 8.4, z: 0, r: .15 }], rs: [[-8, 3.8], [8, -3.8], [0, 2], [0, -2]] }
];
class Bomb extends TW.Game {
  init() {
    const M = this.map; this.env = M.th ? K.env(M.th, [0, 0, 0, 12]) : { sun: [-.4, .8, .45], sunC: '#cfd6ff', sunK: .72, sky: '#7f86e0', skyK: .6, gnd: '#d0704a', gndK: .36, fog: [36, 80], fogC: '#3a2f6b', top: '#17164a', mid: '#6a4a9a', bot: '#2a2352', stars: 1, sh: [0, 0, 0, 12] };
    this.pitch = 53; this.mt = .19; this.bnd = { x: BX, z: BZ }; this.camPts = [[-BX - .3, 0, BZ + .4], [BX + .3, 0, BZ + .4], [-BX - .3, .8, -BZ], [BX + .3, .8, -BZ]];
    this.obs = K.solid(M.ob);
    Object.assign(this.W, { sc: [3, 3, 3, 3], b: [], nx: 1.2, ex: 0, ht: [0, 0, 0, 0], sk: [0, 0, 0, 0], sp: [0, 0, 0, 0], k: 0, la: -1 }); this.pv = {}; this.tk = 0; this.skS = [0, 0, 0, 0];
    const P = [[-7.6, -2.6], [7.6, 2.6], [-7.6, 2.6], [7.6, -2.6]], T = [[-7.6, -2], [-7.6, 2], [7.6, -2], [7.6, 2]], c = [0, 0];
    for (const s of this.slots) { const a = this.A[s], p = this.team ? T[this.cfg.tm[s] * 2 + c[this.cfg.tm[s]]++] : P[s]; Object.assign(a, { x: p[0], z: p[1], dir: Math.atan2(-p[0], -p[1]), dc: 0, dt: 0, st: 0, sky: 0, pc: 0 }); a.vdir = a.dir; }
    this.st = R.makeStatic(() => {
      K.floorStatic(M.fl); if (M.th) { K.ground({ th: M.th, bx: BX, bz: BZ, obs: M.ob }); return; }
      R.noShadow(1); R.at('plane', 0, -.02, 0, 110, 1, 110, '#4d4468', { p: 8, c2: '#413a5c' }); R.at('plane', 0, 0, 0, BX * 2 + .6, 1, BZ * 2 + .6, '#b7a5bd', { p: 6, c2: '#a08cab', s: .95 });
      R.noShadow(0);
      R.at('rcyl', 0, 0, 0, 1.35, .9, 1.35, '#d8433a', { p: 13, c2: '#fff5e4', s: 12 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; R.at('rbox', Math.cos(a) * .95, 1.8, Math.sin(a) * .95, .14, 2.0, .14, '#8a4a2c'); } R.at('pyr', 0, 2.7, 0, 1.9, .9, 1.9, '#2f3a78'); Mo.taiko(0, .9, 0, 1.15, .4);
      Mo.crate(-4.7, 0, -1.5, 1.45, .06, '#c98d52'); Mo.crate(-4.65, 1.45, -1.5, .85, .4, '#d9a164'); Mo.crate(4.7, 0, 1.5, 1.45, -.06, '#c98d52'); Mo.crate(4.7, 1.45, 1.55, .8, .2, '#d9a164');
      for (const k of [-1, 1]) { for (let i = 0; i < 5; i++) { const a = i / 5 * U.TAU; R.at('rcyl', k * -4.7 + Math.cos(a) * .32, 0, k * 1.9 + Math.sin(a) * .32, .24, 1.1 + (i % 2) * .25, .24, ['#e5352d', '#2f8bff', '#ffc21a', '#35c46a', '#ff7fb0'][i]); } }
      const X = BX + .55, Z = BZ + .55; for (let i = 0; i <= 14; i++) { const x = -X + i * X * 2 / 14; for (const z of [-Z, Z]) R.at('rbox', x, .32, z, .5, .7, .3, i % 2 ? '#e5352d' : '#fff5e4'); } for (let i = 1; i < 9; i++) { const z = -Z + i * Z * 2 / 9; for (const x of [-X, X]) R.at('rbox', x, .32, z, .3, .7, .5, i % 2 ? '#e5352d' : '#fff5e4'); }
      for (const k of [-1, 1]) { R.limb(k * 11.2, 0, -7, k * 11.2, 5, -7, .1, '#4b3a33', null, 'cyll'); } Mo.lanternLine([-11.2, 4.9, -7], [11.2, 4.9, -7], 11, ['#ffb347', '#ff6b52', '#ffd86b'], 1, 1.1);
      [[-13.5, -4, 1.25, '#ffc21a', '#e5352d'], [-13.8, 1.6, 1.4, '#35bdb8', '#ffffff'], [13.5, -4, -1.25, '#e5352d', '#ffffff'], [13.8, 1.6, -1.4, '#2672ff', '#ffffff']].forEach(q => Mo.stall(q[0], q[1], q[2], q[3], q[4]));
    });
    const TH = M.th && K.TH[M.th]; this.fans = TH && (TH.isle || !TH.out) ? [] : Array.from({ length: 22 }, (_, i) => ({ x: -10.5 + i, z: -7.9 - (i % 2) * .7, sp: (i * 7) % 10, c: ['#5b7bd8', '#d86a8a', '#58b0a0', '#e0a04a'][i % 4] }));
  }
  held(s) { return this.W.b.find(b => b.h === s); }
  step(a, inp, h, live) {
    const W = this.W; if (W.sk[a.s] !== this.skS[a.s]) { this.skS[a.s] = W.sk[a.s]; if (W.sk[a.s]) { a.st = 1; a.sky = 0; a.kx = a.kz = a.wx = a.wz = 0; a.sx = a.x; a.sz = a.z; } }
    if (a.st === 1) { a.sky += h; const p = W.sp[a.s] || [0, 3]; if (a.sky < .45) { a.y = a.sky / .45 * 5.6; } else if (a.sky < .9) { a.y = 5.6; a.x = p[0]; a.z = p[1]; } else { a.y = Math.max(0, 5.6 * (1 - (a.sky - .9) / 1.4)); } a.vx = a.vz = 0; if (a.sky >= SKY) { a.st = 0; a.y = 0; } return; }
    a.dc -= h; a.dt -= h; a.pc -= h; const b = this.held(a.s), m = this.walk(a, live ? inp : TW.NOIN, h, (b ? 5.7 : 4.75) * K.slow(this.map.fl, a), this.map.slip ? 2.8 : 14); if (inp.ap && a.dc <= 0 && a.stun <= 0 && live) { const u = m > .2 ? Math.atan2(inp.x, -inp.y) : a.dir; this.knock(a, Math.sin(u), Math.cos(u), 7.5); a.dc = 2.1; a.dt = .28; this.emit(a.s, 'da'); }
    K.floor(this.map.fl, a, h);
    this.apart(a, .5, o => !o.st); this.collide(a, .52);
    if (b && live && this.simT >= b.u && a.pc <= 0) for (const s of this.slots) { const o = this.A[s]; if (s === a.s || o.st || (s === b.p && this.simT < b.r) || this.held(s)) continue; if (Math.hypot(o.x - a.x, o.z - a.z) < 1.22) { a.pc = .4; this.pv[b.k] = { h: s, t: this.simT + .7 }; this.emit(a.s, 'ps', b.k, s); break; } }
  }
  on_da(s) { A.play('dash'); const a = this.A[s]; a.dt = .28; for (let i = 0; i < 4; i++) FX.dust(a.x, 0, a.z); }
  on_ps(s, [k, v]) { if (!this.host || this.W.ov) return; const W = this.W, b = W.b.find(q => q.k === k); if (!b || b.h !== s || this.simT < b.u - .25 || W.sk[v] || this.held(v)) return; b.h = v; b.p = s; b.u = U.q(this.simT + .55); b.r = U.q(this.simT + 1.5); if (this.same(s, v)) b.x = Math.max(this.simT + .7, b.x - 2.2); this.hemit('ps', s, v); }
  hon_ps([s, v]) { const o = this.A[v]; FX.hit(o.x, 1.5, o.z, '#ff8a5c'); A.play('hit'); if (this.isMe(v)) { H.banner('おしつけられた！', 'bad sub', 900); H.vib(60); } }
  hon_nb([s]) { const o = this.A[s]; H.log(this.nm(s) + ' に花火玉！', this.col(s)); FX.ring(o.x, 0, o.z, 2, '#ff5148'); A.play('taiko'); if (this.isMe(s)) { H.banner('花火玉を わたせ！', 'bad sub', 1200); H.vib(60); } }
  hon_bm([s, x, z]) {
    FX.explode(x, .8, z, 1.15); A.play('boom'); R.shake(.4); H.vib(this.isMe(s) ? 200 : 60); H.log(this.nm(s) + ' が花火になった！', this.col(s)); this.fire = { t: .55, s, x, z }; if (this.isMe(s)) H.banner('どーん！', 'bad', 1300);
    for (const a of this.A) if (a && a.mine && a.s !== s && !a.st) { const d = Math.hypot(a.x - x, a.z - z); if (d < 2.9) { this.knock(a, a.x - x, a.z - z, 9 * (1.2 - d / 2.9)); a.stun = .75; } }
  }
  hostStep(h) {
    const W = this.W, T = this.simT; for (const b of W.b) W.ht[b.h] += h;
    for (const s of this.slots) if (W.sk[s] && T > W.sk[s] + SKY + .4) W.sk[s] = 0;
    for (let i = W.b.length - 1; i >= 0; i--) { const b = W.b[i]; if (T < b.x) continue; const a = this.A[b.h]; W.b.splice(i, 1); W.sc[b.h]--; W.ex++; W.la = b.h; W.sk[b.h] = U.q(T); const c = (this.map.rs || [[-7.5, 0], [7.5, 0], [0, 3], [0, -3]]).map(p => [p, Math.min(...this.slots.map(k => Math.hypot(this.A[k].x - p[0], this.A[k].z - p[1])))]).sort((p, q) => q[1] - p[1]); W.sp[b.h] = c[0][0]; this.hemit('bm', b.h, U.q(a.x), U.q(a.z)); W.nx = U.q(T + (W.sc[b.h] <= 0 ? 99 : 2.4)); if (W.sc[b.h] <= 0) { this.endT = T + 1.4; } }
    if (this.endT && T > this.endT || (W.sc.some((v, s) => this.cfg.pl[s] && v <= 0) && !this.endT && !W.b.length)) { this.timeUp(); return; }
    const want = W.ex >= 3 && this.slots.length > 2 ? 2 : 1; if (T >= W.nx && W.b.length < want) { const c = this.slots.filter(s => !W.sk[s] && !this.held(s)); if (c.length) { const mx = Math.max(...c.map(s => W.sc[s])), p = c.filter(s => W.sc[s] === mx && s !== W.la), s = U.pick(p.length ? p : c); W.b.push({ h: s, p: -1, u: U.q(T + .8), r: 0, x: U.q(T + U.rr(8, 15.5)), k: ++W.k }); this.hemit('nb', s); W.nx = U.q(T + 2.6); } }
  }
  timeUp() { const W = this.W, o = this.slots.slice().sort((a, b) => W.ht[a] - W.ht[b]); const v = W.sc.slice(); o.forEach((s, i) => { v[s] = Math.max(0, v[s]) + (3 - i) * .1; }); this.finish(v, 'ハートが同じときは、花火玉を持っていた時間が短い人の勝ち'); }
  teamSc() { return super.teamSc().map(v => '♥' + v); }
  bot(a, b, h) {
    if (a.st) return {}; const me = this.held(a.s), lv = this.lv; b.t = (b.t || 0) - h;
    if (me) { const n = this.near(a, this.foes(a.s), o => !o.st && !(o.s === me.p && this.simT < me.r) && !this.held(o.s)) || this.near(a, this.foes(a.s), o => !o.st); if (!n) return {}; const f = n.o, l = Math.min(.55, n.d * .12) * (.4 + lv * .3), g = this.go(a, f.x + f.vx * l, f.z + f.vz * l, .1, .5); if (n.d < 3 && a.dc <= 0 && b.t < 0) { b.t = U.rr(.3, 1.6 - lv * .5); return Object.assign(g, { ap: true }); } if (lv === 0) { g.x *= .86; g.y *= .86; } return g; }
    const hs = this.W.b.filter(q => !(this.team && this.same(q.h, a.s))).map(q => this.A[q.h]), th = hs.filter(o => Math.hypot(o.x - a.x, o.z - a.z) < 5.4 + lv * .7);
    if (!th.length) { if (!b.g || b.t < 0 || Math.hypot(b.g[0] - a.x, b.g[1] - a.z) < .8) { b.t = U.rr(1, 3); b.g = [U.rr(-8, 8), U.rr(-4.6, 4.6)]; } const g = this.go(a, b.g[0], b.g[1], .5); g.x *= .7; g.y *= .7; return g; }
    let bs = -1e9, bx = 0, bz = 0; for (let i = 0; i < 14; i++) { const q = i / 14 * U.TAU, ux = Math.sin(q), uz = Math.cos(q), x = a.x + ux * 1.7, z = a.z + uz * 1.7; let v = 0; for (const o of th) v += Math.min(7, Math.hypot(o.x + o.vx * .3 - x, o.z + o.vz * .3 - z)) * 1.3; v -= Math.max(0, Math.abs(x) - BX + 1.6) * 2.4 + Math.max(0, Math.abs(z) - BZ + 1.5) * 2.4; for (const o of this.obs) if (Math.hypot(o.x - x, o.z - z) < (o.r || .95) + .75) v -= 3.5; v += (ux * Math.sin(a.dir) + uz * Math.cos(a.dir)) * .35 - Math.hypot(x, z) * .05; if (v > bs) { bs = v; bx = ux; bz = uz; } }
    const o = th[0], d = Math.hypot(o.x - a.x, o.z - a.z); return { x: bx * (lv === 0 ? .84 : 1), y: -bz * (lv === 0 ? .84 : 1), ap: d < 2.1 && a.dc <= 0 && Math.random() < .04 + lv * .05 };
  }
  packX(a) { return [a.st, U.q(a.sky || 0), a.stun > 0 ? 1 : 0]; }
  unpackX(a, r, i) { a.st = r[i]; a.sky = r[i + 1]; a.stun = r[i + 2] ? .1 : 0; }
  draw(dt) {
    R.drawStatic(this.st); const t = R.t, W = this.W; K.floorDraw(this.map.fl, t, dt); if (this.map.th) K.fall(this.map.th, dt);
    for (const f of this.fans) Mo.fan(f.x, 0, f.z, 0, f.sp, f.c, Math.abs(Math.sin(t * 4 + f.x * 1.7)) * .12);
    if (!this.map.th) R.light(0, 4, -5, 13, '#ffb45c', .5);
    if (this.fire) { const f = this.fire; f.t -= dt; const p = this.A[f.s]; if (f.t > 0) { FX.add({ x: f.x, y: 5.6 * (1 - f.t / .55), z: f.z, life: .4, s0: .5, s1: .05, col: '#ffd34d', add: 1 }); } else { this.fire = null; FX.firework(f.x, 5.6, f.z, this.col(f.s), 1.15, 40); FX.firework(f.x, 5.6, f.z, '#fff3c4', .7, 20); A.play('boom'); } void p; }
    for (const s of this.slots) { const a = this.A[s]; if (a.st === 1) { const k = a.sky; if (k < .45) this.animal(a, { roll: k * 20, air: 1, eye: 'x' }); else if (k > .9) { this.animal(a, { hold: 1, eye: 'x', hot: 1, tint: '#3a3340', tk: .45 }); R.at('dome', a.x, a.y + 2.2, a.z, 1.05, .65, 1.05, this.col(s), { p: 13, c2: '#ffffff', s: 5 }); Mo.shadow(a.x, 0, a.z, .5); this.tag(a, 3.1); } continue; } this.ringOf(a); this.animal(a, { hold: this.held(s) ? 1 : 0, eye: this.held(s) ? 'w' : undefined, mouth: this.held(s) ? 'o' : '' }); this.tag(a, this.held(s) ? 2.6 : 1.95); if (a.dt > 0) FX.dust(a.x, 0, a.z); }
    this.tk -= dt; for (const b of W.b) { const pv = this.pv[b.k]; let hs = b.h; if (pv) { if (this.simT > pv.t || b.h === pv.h) delete this.pv[b.k]; else hs = pv.h; } const a = this.A[hs]; b.vx = b.vx; const v = this.bv = this.bv || {}, q = v[b.k] = v[b.k] || { x: a.x, y: 1.9, z: a.z, a: 0 }; q.a += dt; q.x = U.damp(q.x, a.x, 22, dt); q.z = U.damp(q.z, a.z, 22, dt); q.y = U.damp(q.y, a.y + 2.05, 16, dt); const iv = Math.max(.16, .62 - q.a * .034), pu = Math.pow(Math.max(0, Math.sin(q.a / iv * Math.PI)), 3); const k = 1.45 + pu * .18; Mo.bomb(q.x, q.y, q.z, k, pu); R.light(q.x, q.y + .5, q.z, 4.5, '#ff8a3a', .8 + pu); const sx = q.x + .15, sy = q.y + .8, sz = q.z; R.glow(sx, sy, sz, .5 + Math.random() * .3, '#ffd34d', 1); if (Math.random() < .7) FX.add({ x: sx, y: sy, z: sz, vx: U.rr(-1.6, 1.6), vy: U.rr(.5, 2.6), vz: U.rr(-1.6, 1.6), life: .3, s0: .12, s1: .02, col: '#ffe27a', add: 1, g: 6 }); R.at('ring', a.x, .04, a.z, 1.0 + pu * .25, 1, 1.0 + pu * .25, '#ff3a22', { a: .9, e: 1, r: 0 }); if (this.tk < 0 && this.t > 0 && !W.ov) { this.tk = iv; A.play('fuse'); } }
  }
  scText(s) { return Math.max(0, this.W.sc[s]); } scSub(s) { return '♥'.repeat(Math.max(0, this.W.sc[s])); }
  hud() { const h = this.held(this.me); if (this.isMe(this.me) && h && !this.W.ov) H.mission('だれかにタッチして おしつけろ！', 'warn'); else H.mission(''); }
}
TW.def({ id: 'bomb', n: '爆弾おしつけ合い', sub: '花火玉をタッチでわたす', cols: ['#e5352d', '#ffc21a'], orient: 'land', dur: 115, bgm: 'action', mapd: MAPS, cls: Bomb, score: v => '♥ ' + Math.floor(v + .001), tscore: v => '♥' + Math.floor(v + .001),
  rule: t => ['花火玉を持っている人は、だれかに <b>さわる</b> とおしつけられる。持っている間だけ足が速い', t ? '味方にもわたせるけど、そのたびに <b>爆発が早まる</b>' : '爆発までの時間はだれにも見えない。チカチカの速さにだまされないで', '爆発すると自分が花火になって♥が1つへる。だれかの♥が0になったら終わり。途中から花火玉は2個！'],
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', '走る'], [m ? 'A' : 'スペース', 'ダッシュ', 'A']], pad: () => ['stick', 'ダッシュ', null] });
})();
