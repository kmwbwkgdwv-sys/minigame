/* だるまさんがどついた — 見られていないうちに進む。どつくのもアリ */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Kit: K } = TW;
const BX = 8.8, Z0 = 5.4, ZG = -5.3, DZ = -7.7, SYL = [...'だるまさんがころんだ'], GRACE = .24, MAXT = 6;
/* cov: かくれられる つい立て。m を書くと左右に動く / fl: 床のしかけ / slip: すべる */
const MAPS = [
  { n: '夕ぐれの参道', cov: [{ x: -5.2, z: 2.1 }, { x: 4.3, z: 1.6 }, { x: -1.1, z: -.4 }, { x: 5.9, z: -2.0 }, { x: -5.9, z: -2.3 }] },
  { n: '竹林の寺', th: 'bamboo', cov: [{ x: -6.4, z: 2.4 }, { x: -2.2, z: 1.8 }, { x: 2.2, z: 1.8 }, { x: 6.4, z: 2.4 }, { x: -4.2, z: -1.2 }, { x: 0, z: -1.8 }, { x: 4.2, z: -1.2 }], c: ['#7fae5a', '#4a6a3a', '#5a4632'] },
  { n: '雪の神社', th: 'snow', slip: 1, cov: [{ x: -4.6, z: 2.2 }, { x: 4.6, z: 2.2 }, { x: 0, z: .4 }, { x: -5.4, z: -1.9 }, { x: 5.4, z: -1.9 }], c: ['#c9455a', '#ffffff', '#7a3a4a'] },
  { n: 'うごく夜店', th: 'matsuri', cov: [{ x: 0, z: 2.6, m: 5.2, v: .55 }, { x: 0, z: .2, m: 5.4, v: -.7 }, { x: 0, z: -2.4, m: 4.6, v: .85 }], c: ['#ffc21a', '#e5352d', '#7c4a2c'] },
  { n: 'もどる宇宙ベルト', th: 'space', cov: [{ x: -6.2, z: 1.4 }, { x: 6.2, z: 1.4 }, { x: 0, z: -.6 }], c: ['#4be0ff', '#3a4a90', '#2a3060'], fl: [{ t: 'belt', x: -3.3, z: -.2, w: 1.15, d: 3.6, vx: 0, vz: 1.15, c: ['#3a3f70', '#4a5090', 9], rim: '#4be0ff' }, { t: 'belt', x: 3.3, z: -.2, w: 1.15, d: 3.6, vx: 0, vz: 1.15, c: ['#3a3f70', '#4a5090', 9], rim: '#4be0ff' }] }
];
class Daru extends TW.Game {
  init() {
    const M = this.map, COV = M.cov, cc = M.c || ['#b87a48', '#3a4a8a', '#7c4a2c']; this.env = M.th ? K.env(M.th, [0, 0, -1, 12.5]) : { sun: [-.5, .6, .5], sunC: '#ffd0a0', sunK: 1.0, sky: '#c9a0d8', skyK: .55, gnd: '#d08a5a', gndK: .42, fog: [34, 80], fogC: '#ffb088', top: '#5a4aa8', mid: '#ffa877', bot: '#8a5a7a', clouds: .7, stars: .2, sh: [0, 0, -1, 12.5] };
    this.pitch = 38; this.fov = 36; this.mt = .25; this.bnd = { x: BX, z: 99 }; this.camPts = [[-BX, 0, Z0 + .6], [BX, 0, Z0 + .6], [-BX, 0, -6], [BX, 0, -6], [0, 3.5, DZ]]; this.obs = COV.map(c => ({ x: c.x, z: c.z, w: 1.05, d: .22 }));
    this.cov = COV.map(c => { const l = Math.hypot(c.x, c.z - DZ); return { x: c.x, z: c.z, x0: c.x, m: c.m, v: c.v, ux: c.x / l, uz: (c.z - DZ) / l }; });
    const r = U.rng(this.cfg.seed ^ 77); this.sch = []; let t = .7; while (t < this.dur + 6) { const st = r.int(5), tot = st === 4 ? r.range(1.15, 1.6) : r.range(2.1, 4.1) - Math.min(.7, t * .008), f = u => st === 1 ? Math.pow(u, .55) : st === 2 ? Math.pow(u, 1.6) : st === 3 ? (u < .6 ? u * .55 : .72 + (u - .6) * .7) : u; const c = SYL.map((_, i) => U.q3(t + tot * f(i / 10))), tl = t + tot + .12, te = tl + r.range(1.25, 2.5); this.sch.push({ t, c, tl, te }); t = te + .3; if (r() < .2 && t > 14) { const l2 = t + r.range(.45, .8); this.sch.push({ t, c: null, tl: l2, te: l2 + r.range(.7, 1.2) }); t = l2 + 1.5; } t += .15; }
    this.si = 0; this.dr = Math.PI; this.eye = 0; this.tip = 0; const q = U.rng(this.cfg.seed ^ 991), sd = q() < .5 ? 1 : -1, P = this.team ? [-4.2, 1.4, -1.4, 4.2].map(v => v * sd) : q.shuffle([-4.2, -1.4, 1.4, 4.2]); this.slots.forEach((s, i) => { const a = this.A[s], k = this.team ? this.cfg.tm[s] * 2 + this.ix[s] : i; Object.assign(a, { x: P[k], z: Z0 - .5, dir: Math.PI, st: 0, tm: 0, pc: 0, kd: 3 }); a.vdir = a.dir; a.hx = P[k]; });
    this.st = R.makeStatic(() => {
      const t = M.th && K.TH[M.th], O = t && t.out || ['#c98f62', '#b67d53', 8, 1], F = t ? t.fld : ['#ead2ac', '#dcc092', 6, .8]; K.floorStatic(M.fl);
      R.noShadow(1); R.at('plane', 0, -.02, 0, 120, 1, 120, t && !t.out ? '#1c1848' : O[0], { p: O[2], c2: t && !t.out ? '#141038' : O[1], s: O[3] }); R.at('plane', 0, 0, -.2, BX * 2 + .6, 1, 12.4, F[0], { p: F[2], c2: F[1], s: F[3] }); R.at('plane', 0, .01, Z0 - .5, BX * 2 + .6, 1, 1.7, '#5fb0ea', { p: 1, c2: '#ffffff', s: 1 }); R.at('disc', 0, .012, DZ + .9, 3.9, 1, 2.3, '#e5533d', { p: 0 }); R.noShadow(0);
      this.cov.forEach(c => { if (!c.m) this.scr(c); });
      Mo.torii(0, DZ - 3, 1.9); for (let i = 0; i < 6; i++) for (const k of [-1, 1]) { const z = 5 - i * 2.4, x = k * (BX + 1.0); R.at('frus4', x, 0, z, .42, .4, .42, '#a9a2b5'); R.at('cyll', x, .4, z, .16, .7, .16, '#a9a2b5'); R.at('rbox', x, 1.32, z, .56, .5, .56, '#ffcf7a', { e: .9 }); R.at('pyr', x, 1.55, z, .62, .4, .62, '#8d86a0'); }
      if (t) { const r = U.rng(8); for (let i = 0; i < 12; i++) { const k = i % 2 ? 1 : -1, q = t.ob[i % t.ob.length]; K.O[q[0]](k * (11.8 + r() * 2.6), 4 - i * 1.6, q[1] * 1.15, i, q[2]); } return; }
      for (let i = 0; i < 12; i++) { const k = i % 2 ? 1 : -1; if (i % 3) Mo.pine(k * (11.8 + (i * 1.7) % 3), 4 - i * 1.6, 1.9 + (i % 3) * .3, '#3f7d5a'); else Mo.tree(k * (12 + (i * 1.3) % 2), 4 - i * 1.6, 1.8, '#f59ab8', 0, i); }
    });
  }
  /* つい立て1枚 */
  scr(c) { const q = this.map.c || ['#b87a48', '#3a4a8a', '#7c4a2c']; R.save(); R.move(c.x, 0, c.z); R.at('rbox', 0, .8, 0, 2.2, 1.5, .28, q[0], { p: 5, c2: R.mul(q[0], .84), s: 2 }); R.at('rbox', 0, 1.62, 0, 2.5, .2, .55, q[1]); for (const k of [-1, 1]) R.at('rbox', k * .95, .8, 0, .2, 1.65, .36, q[2]); R.restore(); }
  slide() { this.cov.forEach((c, i) => { if (!c.m) return; c.x = c.x0 + Math.sin(Math.max(0, this.simT) * c.v) * c.m; this.obs[i].x = c.x; const l = Math.hypot(c.x, c.z - DZ); c.ux = c.x / l; c.uz = (c.z - DZ) / l; }); }
  phase(T) { while (this.si < this.sch.length - 1 && T >= this.sch[this.si].te + .3) this.si++; while (this.si > 0 && T < this.sch[this.si].t - .2) this.si--; return this.sch[this.si]; }
  watching(T) { const p = this.phase(T); return T > p.tl + GRACE && T < p.te; }
  hid(x, z) { for (const c of this.cov) { const dx = x - c.x, dz = z - c.z, al = dx * c.ux + dz * c.uz, la = Math.abs(dx * c.uz - dz * c.ux); if (al > 0 && al < 2.3 && la < 1.15) return true; } return false; }
  step(a, inp, h, live) {
    a.pc -= h; if (a.st) { a.tm += h; const d = a.st === 1 ? .75 : .5; a.vx = a.vz = a.wx = a.wz = a.kx = a.kz = 0; if (a.tm > d) { const f = Math.min(1, (a.tm - d) / .85); a.x = U.lerp(a.fx, a.hx, f); a.z = U.lerp(a.fz, Z0 - .5, f); a.y = Math.sin(f * Math.PI) * 3.2; if (f >= 1) { a.st = 0; a.y = 0; a.dir = Math.PI; } } return; }
    const m = this.walk(a, live ? inp : TW.NOIN, h, 2.75, this.map.slip ? 3.6 : 8); K.floor(this.map.fl, a, h); if (inp.ap && a.pc <= 0 && live) { a.pc = .95; const u = Math.sin(a.dir), v = Math.cos(a.dir); a.kx += u * 2.4; a.kz += v * 2.4; let b = -1, bd = 1.65; for (const s of this.slots) { const o = this.A[s]; if (o === a || o.st) continue; const dx = o.x - a.x, dz = o.z - a.z, d = Math.hypot(dx, dz); if (d < bd && (dx * u + dz * v) / (d || 1) > .3) { bd = d; b = s; } } if (b >= 0) { const o = this.A[b], dx = o.x - a.x + u * .8, dz = o.z - a.z + v * .8, l = Math.hypot(dx, dz); this.emit(a.s, 'pu', b, U.q(dx / l), U.q(dz / l)); } else this.emit(a.s, 'pu', -1, 0, 0); } void m;
    this.apart(a, .46, o => !o.st); this.collide(a, .46); if (a.z > Z0) a.z = Z0; if (a.z < ZG && Math.abs(a.x) > 3.2) a.z = ZG; if (a.z < ZG - .5) a.z = ZG - .5;
    if (!live) return; if (a.z < ZG - .1 && Math.abs(a.x) < 3.2) { this.out(a, 2); this.emit(a.s, 'tc'); return; }
    if (this.watching(this.simT) && Math.hypot(a.vx, a.vz) > .6 && !this.hid(a.x, a.z) && a.z < Z0 - 1.5) { this.out(a, 1); this.emit(a.s, 'ct'); }
  }
  out(a, k) { a.st = k; a.tm = 0; a.fx = a.x; a.fz = a.z; a.hx = U.clamp(a.x, -4.4, 4.4); } /* もどる先は、いた場所のまっすぐ後ろ(スタート位置の有利・不利をなくす) */
  on_pu(s, [v, dx, dz]) { const a = this.A[s]; a.pt = .32; if (v < 0) { A.play('whoosh'); return; } const o = this.A[v]; FX.hit((a.x + o.x) / 2, .9, (a.z + o.z) / 2, '#ffd34d'); A.play('punch'); R.shake(.08); if (o.mine && !o.st) this.knock(o, dx, dz, 7.4); if (this.isMe(v)) H.vib(50); if (Math.random() < .5) FX.pop(o.x, 1.8, o.z, 'どん！', '#ffffff', .85); }
  on_ct(s) { const a = this.A[s]; if (!a.mine) { a.st = 1; a.tm = 0; a.fx = a.x; a.fz = a.z; } FX.zap(a.x, 0, a.z); A.play('beam'); A.play('zap'); R.shake(.18); this.bm = { t: .4, x: a.x, z: a.z }; H.log(this.nm(s) + ' うごいた！', this.col(s)); if (this.isMe(s)) { H.banner('うごいた！', 'bad', 1000); H.vib(120); } }
  on_tc(s) { const a = this.A[s]; if (!a.mine) { a.st = 2; a.tm = 0; a.fx = a.x; a.fz = a.z; } this.tip = 1; FX.confetti(a.x, .5, a.z, 14, .8, 6); FX.pop(a.x, 2, a.z, 'タッチ！ +1', '#ffc21a', 1.1); A.play('big'); A.play('taiko'); if (this.host && !this.W.ov) { this.add(s, 1); if (this.W.sc[s] >= MAXT) this.finish(this.W.sc, this.nm(s) + ' が ' + MAXT + '回タッチ！'); } }
  bot(a, b, h) {
    if (a.st) return {}; const T = this.simT, p = this.phase(T), lv = this.lv; if (b.p !== p) { b.p = p; b.stop = p.tl - U.rr([-.1, 0, .1][lv], [.95, .75, .5][lv]) - (p.c ? 0 : .1); b.gx = U.rr(-1.8, 1.8); b.w = U.rr(.05, .45 - lv * .12); b.evil = Math.random() < .25 + lv * .15; } const o = { x: 0, y: 0 };
    const f = this.near(a, this.foes(a.s), q => !q.st && q.z < a.z + .4); if (f && f.d < 1.45 && a.pc <= 0 && b.evil && T > p.tl - 1 && T < p.tl - .22) { a.dir = Math.atan2(f.o.x - a.x, f.o.z - a.z); b.evil = false; return { ap: true }; }
    if (T < p.te && T > b.stop && !(this.hid(a.x, a.z) && lv === 2 && T < p.te && false)) return o; if (T < p.t + b.w) return o; const g = this.go(a, a.z < -1.6 ? U.clamp(b.gx, -2, 2) : a.x * .75 + b.gx * .25, ZG - .6, .1, .5); return g;
  }
  packX(a) { return [a.st, U.q(a.tm || 0)]; } unpackX(a, r, i) { a.st = r[i]; a.tm = r[i + 1]; }
  local(h) { this.slide(); const T = this.simT, p = this.phase(T); if (T < 0 || this.W.ov) return; if (p.c) { let n = 0; while (n < 10 && p.c[n] <= T) n++; if (n !== this.sn) { if (n > (this.sn || 0) && n) A.play('tick'); this.sn = n; } } const w = T > p.tl && T < p.te; if (w !== this.sw) { this.sw = w; if (w) { A.play('taiko'); A.play('hit'); } } }
  draw(dt) {
    R.drawStatic(this.st); const T = this.simT, p = this.phase(Math.max(0, T)), t = R.t, w = T > p.tl - .06 && T < p.te && T > 0 && !this.W.ov; this.dr = U.damp(this.dr, w ? 0 : Math.PI, 20, dt); this.eye = U.damp(this.eye, w ? 1 : 0, 14, dt); this.tip = Math.max(0, this.tip - dt * 1.6); const wob = Math.sin(this.tip * 14) * this.tip * .3;
    K.floorDraw(this.map.fl, t, dt); if (this.map.th) K.fall(this.map.th, dt); for (const c of this.cov) { if (c.m) this.scr(c); R.save(); R.move(c.x + c.ux * 1.25, .02, c.z + c.uz * 1.25); R.ry(Math.atan2(c.ux, c.uz)); R.at('plane', 0, 0, 0, 2.2, 1, 2.2, '#2b3f8a', { a: .3, r: 0 }); R.restore(); }
    Mo.daruma(0, 0, DZ, 1.95, this.dr, { eye: this.eye, sway: wob + (w ? 0 : Math.sin(t * 2.2) * .03), tip: 0 }); if (this.eye > .5) { for (const k of [-1, 1]) R.glow(k * .5, 2.15, DZ + 2.1, .95, '#ff3a22', .55 * this.eye); R.light(0, 3, DZ + 4, 13, '#ff4a2a', .9 * this.eye); }
    if (this.bm) { this.bm.t -= dt; if (this.bm.t <= 0) this.bm = null; else for (const k of [-1, 1]) R.limb(k * .48, 2.15, DZ + 1.9, this.bm.x, .7, this.bm.z, .07 + this.bm.t * .16, '#ff5a3a', { e: 1.6, r: 0 }, 'cyll'); }
    if (w && T > p.tl + GRACE) R.at('plane', 0, .02, -.8, BX * 2 + .4, 1, 9.4, '#ff3a22', { a: .1 + .05 * Math.sin(t * 18), r: 0, e: 1 });
    for (const s of this.slots) { const a = this.A[s]; if (a.st) { const z = a.st === 1 && a.tm < .75; this.animal(a, { air: 1, eye: z ? 'x' : a.st === 2 ? 'h' : 'w', x: a.x + (z ? Math.sin(t * 70) * .06 : 0), tint: z && Math.sin(t * 40) > 0 ? '#fff27a' : null, tk: .7, roll: a.tm > .8 && a.st === 1 ? a.tm * 9 : 0, mv: 0 }); this.tag(a); continue; } this.ringOf(a); const hd = this.hid(a.x, a.z); this.animal(a, { eye: hd ? 'h' : undefined }); this.tag(a); if (hd && w) R.sprite(a.x, 2.45, a.z, .2, '#7fe0ff', 1, 1); }
  }
  hud() {
    const T = this.simT; let h = ''; if (T >= 0 && !this.W.ov) { const p = this.phase(T); if (T > p.tl && T < p.te) h = '<b class="r">' + (p.c ? 'ころんだ！' : 'じろっ！') + '</b>'; else if (p.c) { let n = 0; while (n < 10 && p.c[n] <= T) n++; h = T < p.te ? '<b>' + SYL.slice(0, n).join('') + '</b>' : ''; } else h = T > p.t && T < p.tl ? '<b>と見せかけて…</b>' : ''; }
    if (this.hh !== h) { this.hh = h; H.ui(h ? '<div class="say sm">' + h + '</div>' : ''); }
  }
}
TW.def({ id: 'daru', n: 'だるまさんがどついた', sub: '止まる・隠れる・どつく', cols: ['#e5352d', '#ffffff'], orient: 'land', dur: 90, bgm: 'sneak', mapd: MAPS, cls: Daru, score: v => v + '回',
  rule: t => ['だるまが後ろを向いているうちに進んで、タッチしたら <b>+1</b>。スタートにもどって何回でも', 'こっちを見ているときに動くとビームでふり出しへ。<b>止まるのに少しすべる</b> ので早めに', 'つい立ての青いかげは安全。前の人を <b>どついて</b> 動かしちゃうのもアリ' + (t ? '。味方を押して加速させる手も' : '')],
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', '進む'], [m ? 'A' : 'スペース', 'どつく', 'A']], pad: () => ['stick', 'どつく', null] });
})();
