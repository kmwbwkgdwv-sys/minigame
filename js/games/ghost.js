/* まっくらおばけ屋敷 — 見えないおばけ 対 懐中電灯
 * おばけの居場所は全員に届いているが、光が当たったときだけ描く。
 * 体力(W.hp)・おどかした・退治した はホストが決める。部屋は文字の地図(#=かべ)。 */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Input: I, Kit: K } = TW;
const CS = 1.28, RG = 4.9, AN = .43, RT = 20, SEG = 14, FR = 3.2;
const MAPS = [
  { n: '古い洋館', g: ['###############', '#....#....#...#', '#....#....#...#', '#.............#', '###..##.##..###', '#.............#', '#...#....#....#', '#...#....#....#', '###############'], fl: ['#8a5a42', '#744a36', 5, 1.2], wl: ['#6a4a7a', '#553a64'], cap: '#c9a24a', dc: 'shelf' },
  { n: '夜の学校', g: ['###############', '#.............#', '#.##.##.##.##.#', '#.............#', '#..##..#..##..#', '#.............#', '#.##.##.##.##.#', '#.............#', '###############'], fl: ['#9a8a6a', '#85775a', 5, .9], wl: ['#8aa0a8', '#74898f'], cap: '#dfe6d8', dc: 'desk' },
  { n: 'お墓の肝だめし', g: ['###############', '#.............#', '#..#..#.#..#..#', '#.............#', '#.#...###...#.#', '#.............#', '#..#..#.#..#..#', '#.............#', '###############'], fl: ['#4a6a4a', '#3d5a40', 3, 1.4], wl: ['#5a6a5a', '#4a584a'], cap: '#7a8a7a', dc: 'tomb', out: 1 },
  { n: 'からくり屋敷', g: ['###############', '#...#.....#...#', '#.#.#.###.#.#.#', '#.#.........#.#', '#...##...##...#', '#.#.........#.#', '#.#.#.###.#.#.#', '#...#.....#...#', '###############'], fl: ['#a59a62', '#90864f', 17, 1], wl: ['#d9cfb8', '#bfb49a'], cap: '#6a4a34', dc: 'shoji' },
  { n: 'ゆうれい船', g: ['###############', '##...........##', '#..##..#..##..#', '#..##.....##..#', '#......#......#', '#..##.....##..#', '#..##..#..##..#', '##...........##', '###############'], fl: ['#7a6248', '#66513b', 5, 1.3], wl: ['#5a4636', '#4a392c'], cap: '#8a6a48', dc: 'crate' }
];
if (!R.MESH.sect) { const h = Math.tan(AN / SEG) * 1.02; R.defMesh('sect', { p: [0, 0, 0, -h, 0, 1, h, 0, 1], n: [0, 1, 0, 0, 1, 0, 0, 1, 0], i: [0, 1, 2] }); }
class Ghost extends TW.Game {
  init() {
    const M = this.map, G = this.gd = new K.Grid(M.g, CS); this.pitch = 57; this.mt = .15; this.obs = G.boxes(); this.camPts = [[-G.bx, 0, G.bz], [G.bx, 0, G.bz], [-G.bx, 1.4, -G.bz], [G.bx, 1.4, -G.bz]]; const sh = [0, 0, 0, 12];
    this.eH = K.night({ sun: [.3, .85, .4], sunC: '#8f9cff', sunK: .27, sky: '#5a62c0', skyK: .42, gnd: '#3a2a50', gndK: .25, fog: [60, 120], fogC: '#0a0820', top: '#070618', mid: '#1a1440', bot: '#0a0820', stars: .7, sh }); this.eG = K.night({ sun: [.3, .85, .4], sunC: '#c0a8ff', sunK: .55, sky: '#9a8ae8', skyK: .6, gnd: '#6a4a8a', gndK: .3, fog: [60, 120], fogC: '#1a1040', top: '#120a30', mid: '#3a2468', bot: '#1a1040', stars: .8, sh });
    this.NR = this.team ? 4 : this.slots.length === 2 ? 4 : this.slots.length; Object.assign(this.W, { r: 0, rt: 0, ph: 0, pt: 0, hp: [100, 100, 100, 100], ko: [0, 0, 0, 0], im: [0, 0, 0, 0] }); this.rn = -1; this.li = [0, 0, 0, 0]; this.dm = [0, 0, 0, 0]; this.hs = 9; this.setRound(); this.st = R.makeStatic(() => this.build());
  }
  gh(r) { const n = this.slots.length; return this.team ? this.slots.filter(s => this.cfg.tm[s] === (r + this.cfg.seed) % 2) : [this.slots[(r + this.cfg.seed) % n]]; }
  isG(s) { return this.gs.includes(s); }
  hunters() { return this.slots.filter(s => !this.isG(s)); }
  setRound() {
    const W = this.W, G = this.gd; if (this.rn === W.r) return; this.rn = W.r; this.gs = this.gh(W.r); this.env = this.isG(this.me) ? this.eG : this.eH; const C = [[1, 1], [G.w - 2, G.h - 2], [1, G.h - 2], [G.w - 2, 1]], c = [Math.floor(G.w / 2), Math.floor(G.h / 2)]; let k = 0, q = 0;
    for (const s of this.slots) { const a = this.A[s]; let p; if (this.isG(s)) { p = C[(q++ * 1 + W.r) % 4]; } else p = [c[0] + [-1, 1, 0][k % 3], c[1] + [1, 1, -1][k++ % 3]]; const e = G.near(...G.pos(p[0], p[1])), z = G.pos(e[0], e[1]); if (!a.mine && this.gotW) continue; Object.assign(a, { x: z[0], z: z[1], y: 0, vx: 0, vz: 0, wx: 0, wz: 0, kx: 0, kz: 0, stun: 0, ac: 0, bc: 0, wp: 0, dt: 0, dir: this.isG(s) ? 0 : k * 2.1 }); a.vdir = a.dir; a.ex = a.ez = 0; } this.li.fill(0); this.dm.fill(0); this.ro = -1;
  }
  onW(o, w) { if (w.r !== this.rn) this.setRound(); }
  rtime() { return this.simT - this.W.rt; }
  live() { return super.live() && this.W.ph === 0 && this.rtime() >= 0; }
  dead(s) { return this.W.ko[s] > this.simT; }
  cone(h, x, z) { if (h.stun > 0) return false; const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz); if (d > RG) return false; if (d > .55 && Math.abs(U.wrap(Math.atan2(dx, dz) - h.dir)) > AN) return false; return this.gd.see(h.x, h.z, x, z); }
  step(a, inp, h, live) {
    a.ac -= h; a.bc -= h; a.dt -= h; a.wp -= h; const g = this.isG(a.s); if (g && this.dead(a.s)) { a.vx = a.vz = a.wx = a.wz = 0; return; } const m = this.walk(a, inp, h, g ? 4.35 * (this.li[a.s] > .4 ? .66 : 1) * (a.wp > 0 ? 1.15 : 1) : 4.2, 12);
    if (live && inp.ap && a.ac <= 0 && a.stun <= 0) { if (g) { a.ac = 5; a.wp = 1.15; this.emit(a.s, 'wp'); } else { a.ac = 6; this.emit(a.s, 'fl'); } }
    if (live && inp.bp && a.bc <= 0 && a.stun <= 0) { a.bc = g ? 2.4 : 2.2; a.dt = .3; const u = m > .2 ? Math.atan2(inp.x, -inp.y) : a.dir; a.dir = u; this.knock(a, Math.sin(u), Math.cos(u), g ? 9.5 : 8); this.emit(a.s, 'da'); }
    if (g && a.wp > 0) { const X = this.gd.bx - CS - .45, Z = this.gd.bz - CS - .45; a.x = U.clamp(a.x, -X, X); a.z = U.clamp(a.z, -Z, Z); } else { if (!g) this.apart(a, .42, b => !this.isG(b.s)); this.collide(a, .42); }
  }
  on_fl(s) { const a = this.A[s]; a.fx = .45; A.play('beam'); FX.add({ x: a.x, y: .9, z: a.z, life: .3, s0: 2, s1: FR * 2.2, col: '#fff6d0', k: 0, add: 1, a: 1 }); FX.ring(a.x, .05, a.z, FR, '#fff2a0', .4); if (this.host && this.live()) for (const g of this.gs) { const b = this.A[g]; if (!this.dead(g) && Math.hypot(b.x - a.x, b.z - a.z) < FR && this.gd.see(a.x, a.z, b.x, b.z)) { this.hit(s, g, 40); this.hemit('fs', g); } } }
  hon_fs([g]) { const a = this.A[g]; if (a.mine) { a.stun = .9; a.wp = 0; } this.li[g] = 1.6; FX.pop(a.x, 1.9, a.z, 'まぶしい〜！', '#ffe14a', .9); }
  on_wp(s, _, loc) { const a = this.A[s]; if (!loc) a.wp = 1.15; if (this.isMe(s) || this.isG(this.me)) A.play('whoosh'); }
  on_da(s) { const a = this.A[s]; if (!this.isG(s) || this.isG(this.me)) { A.play('dash'); FX.dust(a.x, 0, a.z); } }
  /* 光を当てたダメージ。25ごとに1点 */
  hit(s, g, d) { const W = this.W; W.hp[g] -= d; this.dm[s] += d; while (this.dm[s] >= 25) { this.dm[s] -= 25; this.add(s, 1); this.hemit('pt', s, 1); } if (W.hp[g] <= 0) { W.hp[g] = 100; W.ko[g] = U.q(this.simT + 4); this.add(s, 2); this.hemit('ko', g, s, U.q(this.A[g].x), U.q(this.A[g].z)); } }
  hon_pt([s, n]) { if (this.isMe(s)) { const a = this.A[s]; FX.pop(a.x, 2, a.z, '+' + n, '#ffc21a', .85); A.play('coin'); } }
  hon_ko([g, s, x, z]) { const a = this.A[g]; FX.burst(x, 1, z, 26, { col: ['#ffffff', '#cfc4ff', this.col(g)], sp: 4.5, s: .3, k: 0, g: -2, life: .9 }); FX.pop(x, 1.8, z, 'たいじ！ +2', this.col(s), 1.1); A.play('splash'); A.play('big'); H.log(this.nm(s) + ' が おばけを たいじ！', this.col(s)); if (a.mine) { const F = this.gd.free(); let b = F[0], bd = -1; for (let i = 0; i < 14; i++) { const f = U.pick(F), d = Math.min(...this.hunters().map(k => Math.hypot(this.A[k].x - f.x, this.A[k].z - f.z))); if (d > bd) { bd = d; b = f; } } a.x = b.x; a.z = b.z; a.kx = a.kz = a.wx = a.wz = 0; a.wp = 0; } if (this.isMe(g)) { H.vib(120); H.banner('やられた〜！ 4秒 おやすみ', 'bad sub', 1600); } }
  hon_bu([g, v]) { const a = this.A[v], b = this.A[g]; a.pp = .9; this.li[g] = 1.3; if (a.mine) { a.stun = 2.5; this.knock(a, a.x - b.x, a.z - b.z, 7); } FX.hit(a.x, 1.1, a.z, '#cfc4ff'); FX.pop(a.x, 2, a.z, U.pick(['ギャーッ！', 'ひぃぃ〜！', 'でたーっ！']), '#cfc4ff', 1.1); A.play('bad'); A.play('baa'); if (this.isMe(v)) { H.vib(150); R.shake(.3); } if (this.isMe(g)) { A.play('coin'); FX.pop(b.x, 1.8, b.z, '+2', '#ffc21a', 1); } }
  hostStep(h) {
    const W = this.W, T = this.simT, hu = this.hunters(); if (W.ph === 0) {
      if (this.rtime() < .8) return;
      for (const g of this.gs) { if (this.dead(g)) continue; const a = this.A[g]; let n = 0; for (const s of hu) if (this.cone(this.A[s], a.x, a.z)) { n++; this.hit(s, g, 46 * h); } if (!n) W.hp[g] = Math.min(100, W.hp[g] + 12 * h); if (this.dead(g)) continue; for (const s of hu) { const b = this.A[s]; if (W.im[s] > T || Math.abs(b.y) > 1) continue; if (Math.hypot(a.x - b.x, a.z - b.z) < (a.dt > 0 ? 1.12 : .92) && this.gd.see(a.x, a.z, b.x, b.z)) { W.im[s] = U.q(T + 4.2); this.add(g, 2); this.hemit('bu', g, s); break; } } }
      W.hp = W.hp.map(v => U.q(v)); if (this.rtime() >= RT) { W.ph = 1; W.pt = U.q(T); this.hemit('en'); }
    } else if (T > W.pt + 1.6) { if (W.r >= this.NR - 1) { this.finish(); return; } W.r++; W.rt = U.q(T + 2.6); W.ph = 0; W.hp = [100, 100, 100, 100]; W.ko = [0, 0, 0, 0]; W.im = [0, 0, 0, 0]; this.setRound(); this.hemit('rd'); }
  }
  fixed(h) { super.fixed(h); if (this.host && !this.W.ov && this.simT >= 0 && !this.live()) this.hostStep(h); }
  hon_en() { H.banner(this.W.r >= this.NR - 1 ? '夜が 明けた！' : 'こうたい！', 'good', 1300); A.play('whistle'); }
  hon_rd() { A.play('taiko'); }
  local(h) {
    for (const g of this.gs) { const a = this.A[g]; let on = false; if (!this.dead(g)) for (const s of this.hunters()) if (this.cone(this.A[s], a.x, a.z)) { on = true; break; } this.li[g] = on ? Math.min(1.25, this.li[g] + h * 7) : Math.max(0, this.li[g] - h * 2.6); }
    for (const s of this.slots) { const a = this.A[s]; if (a.fx > 0) a.fx -= h; if (a.pp > 0) a.pp -= h; if (!a.mine && this.isG(s)) { a.wp = Math.max(0, (a.wp || 0) - h); } }
  }
  timeUp() { this.finish(); }
  /* ---- CPU(光が当たるか、すぐ近くに来るまで、おばけの場所は使わない) ---- */
  bot(a, b, h) {
    const lv = this.lv, t = this.simT, G = this.gd; b.t = (b.t || 0) - h; if (a.stun > 0) return {}; const go = (x, z, st) => K.go(G, a, b, x, z, st, h), rnd = () => { const f = U.pick(G.free()); return [f.x, f.z]; };
    if (this.isG(a.s)) {
      if (this.dead(a.s)) return {}; const hu = this.hunters().map(s => this.A[s]).filter(o => this.W.im[o.s] < t + .8), hot = this.li[a.s] > .3; let ap = false; if (hot) { b.fl = .8 + (2 - lv) * .2; if (a.ac <= 0 && Math.random() < .03 + lv * .04) ap = true; } if (b.fl > 0) { b.fl -= h; if (b.t < 0 || !b.g) { b.t = .7; let bs = -1; for (let i = 0; i < 10; i++) { const f = rnd(); let d = Math.hypot(f[0] - a.x, f[1] - a.z) * -.2; for (const s of this.hunters()) { const o = this.A[s]; d += Math.min(6, Math.hypot(f[0] - o.x, f[1] - o.z)) + (G.see(o.x, o.z, f[0], f[1]) ? 0 : 3); } if (d > bs) { bs = d; b.g = f; } } } const o = go(b.g[0], b.g[1], .4); return { x: o.x, y: o.y, ap }; }
      let best = null, bc = 1e9; for (const o of hu) { const d = G.steps(a.x, a.z, o.x, o.z) * CS, an = Math.abs(U.wrap(Math.atan2(a.x - o.x, a.z - o.z) - o.dir)), c = d + (an < .9 ? [.5, 3, 6][lv] : 0); if (c < bc) { bc = c; best = o; } } if (!best) { if (b.t < 0 || !b.g) { b.t = 1.5; b.g = rnd(); } const o = go(b.g[0], b.g[1], .5); return { x: o.x * .7, y: o.y * .7 }; }
      const d = Math.hypot(best.x - a.x, best.z - a.z), an = U.wrap(Math.atan2(a.x - best.x, a.z - best.z) - best.dir), bk = d > 1.9 && Math.abs(an) < 1.5 && lv > 0 ? 1.5 : 0; const o = go(best.x - Math.sin(best.dir) * bk, best.z - Math.cos(best.dir) * bk, .1); if (d < 1.9 && a.bc <= 0 && Math.random() < .04 + lv * .05) return { x: (best.x - a.x) / d, y: -(best.z - a.z) / d, bp: true }; const k = [.8, .92, 1][lv]; return { x: o.x * k, y: o.y * k, ap: a.ac <= 0 && d < 3.4 && !G.see(a.x, a.z, best.x, best.z) && Math.random() < .01 * (lv + 1) };
    }
    let vis = null, vd = 9; for (const g of this.gs) { const o = this.A[g]; if (this.dead(g)) continue; const d = Math.hypot(o.x - a.x, o.z - a.z); if ((this.li[g] > .35 && d < 9) && d < vd) { vd = d; vis = o; } } let near = null; if (!vis) for (const g of this.gs) { const o = this.A[g]; if (!this.dead(g) && Math.hypot(o.x - a.x, o.z - a.z) < 3.4) near = o; }
    if (vis) { b.m = .7; b.mg = [vis.x, vis.z]; } if (b.m > 0) { b.m -= h; const dx = b.mg[0] - a.x, dz = b.mg[1] - a.z, d = Math.hypot(dx, dz) || 1, ap = d < 2.8 && a.ac <= 0 && vis && Math.random() < .03 + lv * .04; if (d < 1.7) return { x: dx / d * .35, y: -dz / d * .35, ap }; const o = go(b.mg[0], b.mg[1], 1.2), k = [.7, .85, 1][lv]; return { x: o.x * k, y: o.y * k, ap }; }
    if (near && lv > 0) { b.nt = (b.nt || 0) + h; if (b.nt > [9, .75, .4][lv]) { b.nt = 0; const e = U.rr(-1, 1) * [2, 1.3, .8][lv]; b.lk = Math.atan2(near.x - a.x, near.z - a.z) + e; b.lt = .55; } } else b.nt = 0; if (b.lt > 0) { b.lt -= h; return { x: Math.sin(b.lk) * .4, y: -Math.cos(b.lk) * .4, ap: near && a.ac <= 0 && Math.random() < .004 * (lv + 1) }; }
    if (b.t < 0 || !b.g || Math.hypot(b.g[0] - a.x, b.g[1] - a.z) < .7) { b.t = U.rr(2, 4); b.g = rnd(); } const o = go(b.g[0], b.g[1], .4), sw = Math.sin(t * 2.4 + a.s * 2) * .7, u = Math.atan2(o.x, -o.y) + sw; return { x: Math.sin(u) * .72, y: -Math.cos(u) * .72 };
  }
  packX(a) { return [(a.stun > 0 ? 1 : 0) | (a.wp > 0 ? 2 : 0) | (a.dt > 0 ? 4 : 0)]; }
  unpackX(a, r, i) { a.stun = r[i] & 1 ? .15 : 0; if (r[i] & 2) a.wp = Math.max(a.wp, .1); a.dt = r[i] & 4 ? .1 : 0; }
  /* ---- 絵 ---- */
  build() {
    const M = this.map, G = this.gd, N = { r: 0 }, X = G.bx, Z = G.bz; R.noShadow(1); R.at('plane', 0, -.05, 0, 150, 1, 150, M.out ? '#26382c' : '#120e26', { p: M.out ? 3 : 0, c2: '#1e2e24' }); R.at('plane', 0, 0, 0, X * 2 - CS, 1, Z * 2 - CS, M.fl[0], { p: M.fl[2], c2: M.fl[1], s: M.fl[3] }); R.noShadow(0);
    for (const b of G.boxes()) { const edge = Math.abs(b.x) + b.w > X - .1 || Math.abs(b.z) + b.d > Z - .1; if (edge) { const h = b.z > Z - CS && b.w > b.d ? .42 : 1.35; /* 手前の壁は低くして、足もとを見せる */ R.at('rbox', b.x, h / 2, b.z, b.w * 2, h, b.d * 2, M.wl[0], { p: M.out ? 6 : 5, c2: M.wl[1], s: 1.2 }); R.at('rbox', b.x, h, b.z, b.w * 2 + .08, .14, b.d * 2 + .08, M.cap); } }
    for (let j = 1; j < G.h - 1; j++) for (let i = 1; i < G.w - 1; i++) { if (!G.sol(i, j)) continue; const [x, z] = G.pos(i, j), q = (i * 7 + j * 3) % 5; const bx = G.boxes().find(b => Math.abs(b.x - x) < b.w && Math.abs(b.z - z) < b.d); if (bx && (Math.abs(bx.x) + bx.w > X - .1 || Math.abs(bx.z) + bx.d > Z - .1)) continue;
      if (M.dc === 'tomb') { R.at('rbox', x, .12, z, 1.1, .24, 1.0, '#7d8494'); R.at('rbox', x, .32, z, .8, .2, .75, '#8d94a4'); R.at('rbox', x, .92, z, .5, 1.05, .5, '#9aa2b4', { p: 8, c2: '#868ea0', s: 2 }); R.at('rbox', x, .95, z + .26, .12, .7, .03, '#5a6274', N); for (const k of [-1, 1]) R.at('cyll', x + k * .36, .3, z + .4, .06, .3, .06, '#5a6274'); if (q < 2) K.O.bush(x + .55, z + .45, .32, i, '#3f6a4a'); }
      else if (M.dc === 'desk') { for (const k of [-.31, .31]) { R.at('rbox', x + k, .72, z + .1, .56, .08, .5, '#d9ab72', { p: 5, c2: '#c79a62', s: 2 }); for (const e of [-1, 1]) R.at('box', x + k + e * .22, .35, z + .1, .05, .7, .4, '#8f97a8'); R.at('rbox', x + k, .42, z - .35, .42, .06, .3, '#c79a62'); R.at('rbox', x + k, .7, z - .48, .42, .3, .05, '#c79a62'); } R.at('box', x, .4, z, CS, .02, CS, '#6a5a48', { a: .99 }); }
      else if (M.dc === 'crate') { Mo.crate(x, 0, z, CS * .96, (q - 2) * .03, '#a8744a'); if (q === 1) Mo.crate(x, CS * .96, z, CS * .6, .4, '#8f6240'); }
      else if (M.dc === 'shoji') { R.at('rbox', x, .7, z, CS, 1.4, CS, '#efe6cf', { p: 1, c2: '#ddd0b4', s: 1.6 }); R.at('rbox', x, 1.42, z, CS + .06, .12, CS + .06, '#6a4a34'); for (const k of [-1, 0, 1]) R.at('box', x + k * .42, .7, z + CS / 2 + .01, .05, 1.3, .04, '#6a4a34', N); R.at('box', x, .7, z + CS / 2 + .01, CS, .05, .04, '#6a4a34', N); }
      else { R.at('rbox', x, .7, z, CS, 1.4, CS, M.wl[0], { p: 5, c2: M.wl[1], s: 1.3 }); R.at('rbox', x, 1.42, z, CS + .08, .12, CS + .08, M.cap); if (G.at(i, j + 1) === '.') { for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) R.at('box', x - .42 + k * .28, .42 + r * .5, z + CS / 2 + .02, .2, .36, .08, ['#8a3f3f', '#3f5a8a', '#8a7a3f', '#4a7a5a'][(k + r + i) % 4], N); } } }
    for (const k of [-1, 1]) for (const z of [-Z * .5, Z * .45]) { R.limb(k * (X - CS), 1.1, z, k * (X - CS - .25), 1.15, z, .04, '#c9a24a', N, 'cyll'); R.at('cyll', k * (X - CS - .28), 1.1, z, .05, .24, .05, '#fff5e4'); } if (M.out) for (let i = 0; i < 9; i++) K.O.pine((i - 4) * 4.2, -Z - 2.6 - (i % 2) * 1.6, 1.7, i, '#2a4a44');
  }
  gho(a, al, c) {
    const t = R.t, s = a.s, sp = this.who(s).sp, u = Math.sin(t * 3 + s) * .09, full = al > .97, o = { a: full ? 1 : al, e: full ? .35 : .8, r: 1 }; R.save(); R.move(a.x, .25 + u, a.z); R.ry(a.vdir); const pop = a.dt > 0 ? 1.25 : 1; R.scl(pop); const w = '#efeaff'; R.at('frus', 0, .08, 0, .5, .78, .44, w, o); if (full) { for (let i = 0; i < 6; i++) { const q = i / 6 * U.TAU; R.at('sphl', Math.cos(q) * .4, .08 + Math.sin(t * 6 + i * 1.7) * .05, Math.sin(q) * .36, .15, .15, .15, w, o); } R.save(); R.move(0, 1.08, .02); Mo.head({ sp, eye: a.stun > 0 ? 'x' : 'w', seed: s, band: c, mouth: 'o', tint: '#e4dcff', tk: .62 }); R.restore(); } else { R.at('sph', 0, 1.02, 0, .46, .44, .42, w, o); for (const k of [-1, 1]) { R.at('sphl', k * .16, 1.06, .38, .08, .11, .05, '#2a2033', { a: Math.min(1, al * 1.6), r: 0 }); } R.at('sphl', 0, .9, .4, .07, .09, .04, '#2a2033', { a: Math.min(1, al * 1.6), r: 0 }); R.at('torust', 0, 1.24, 0, .4, .5, .38, c, { a: Math.min(1, al * 1.4), r: 0, e: .5 }); }
    for (const k of [-1, 1]) R.at('sphl', k * .46, .78 + Math.sin(t * 5 + k) * .06, .26, .13, .12, .15, w, o); R.restore();
  }
  draw(dt) {
    const T = this.simT, t = R.t, G = this.gd, iG = this.isG(this.me) && this.isMe(this.me); R.drawStatic(this.st); const hu = this.hunters();
    hu.forEach((s, i) => { const a = this.A[s]; if (a.stun > 0) { if (i < 3) R.light(a.x, 1.2, a.z, 2.2, '#8f9cff', .4); return; } const sx = Math.sin(a.vdir), cz = Math.cos(a.vdir), c = this.col(s); const L0 = G.ray(a.x, a.z, sx, cz, RG); if (i < 3) R.light(a.x + sx * Math.min(1.7, L0), .9, a.z + cz * Math.min(1.7, L0), 4.1, '#ffe9a8', 1.35);
      for (let k = 0; k < SEG; k++) { const an = a.vdir + ((k + .5) / SEG * 2 - 1) * AN, l = G.ray(a.x, a.z, Math.sin(an), Math.cos(an), RG); R.save(); R.move(a.x, .035, a.z); R.ry(an); R.at('sect', 0, 0, 0, l, 1, l, '#ffe9a0', { a: .2, e: 1, r: 0 }); R.at('sect', 0, .01, 0, Math.min(l, RG * .62), 1, Math.min(l, RG * .62), '#fff6d8', { a: .2, e: 1, r: 0 }); R.restore(); } R.glow(a.x + sx * .55, .75, a.z + cz * .55, .55, '#fff2b8', .8); });
    for (const s of this.slots) if (this.A[s].fx > 0) R.light(this.A[s].x, 1.2, this.A[s].z, 6, '#ffffff', this.A[s].fx * 6);
    for (const s of hu) { const a = this.A[s], im = this.W.im[s] > T && a.stun <= 0; this.ringOf(a); this.animal(a, { armR: a.stun > 0 ? undefined : [.3, 1.45], armL: a.stun > 0 ? [2.4, .3] : undefined, eye: a.stun > 0 ? 'x' : im ? 'w' : undefined, s: im && Math.sin(t * 22) > 0 ? .97 : 1, tool: a.stun > 0 ? undefined : (k, x, y, z) => { if (k === 1) R.limb(x, y, z - .05, x, y, z + .24, .07, '#4d5568', null, 'cyll'); } }); this.tag(a); }
    for (const g of this.gs) { const a = this.A[g], l = this.li[g]; if (this.dead(g)) { if (iG) { const c = Math.ceil(this.W.ko[g] - T); H.tag(g, a.x, 1.6, a.z, this.nm(g) + ' ' + c, this.col(g), this.isMe(g)); Mo.ring(a.x, .03, a.z, this.col(g), .6, .5); } continue; } const al = Math.min(1, l * 1.1), own = iG && (this.isMe(g) || this.team); if (al > .04 || own) this.gho(a, own && al < .5 ? (a.wp > 0 ? .3 : .6) : al, this.col(g)); if (own || al > .5) { H.tag(g, a.x, 2.05, a.z, this.nm(g), this.col(g), this.isMe(g)); if (own) Mo.ring(a.x, .03, a.z, this.col(g), .62, this.isMe(g) ? .95 : .5); const hp = this.W.hp[g] / 100; if (hp < .99) { R.save(); R.move(a.x, 1.9, a.z); R.rx(-.95); R.at('box', 0, 0, 0, 1.0, .15, .02, '#2a2033', { r: 0, ns: true }); R.at('box', -.47 + hp * .47, 0, .02, .94 * hp, .09, .02, hp < .35 ? '#ff5148' : '#a88bff', { e: .9, r: 0, ns: true }); R.restore(); } }
      a.wt = (a.wt || 0) - dt; if (a.wt < 0 && this.live()) { a.wt = 1.5; FX.add({ x: a.x, y: .5, z: a.z, vy: .5, life: 1.3, s0: .15, s1: .7, col: '#a8b4ff', k: 4, a: iG ? .15 : .28 }); } if (al > .3 && Math.random() < dt * 14) FX.add({ x: a.x + U.rr(-.4, .4), y: U.rr(.3, 1.2), z: a.z, vy: 1, life: .5, s0: .16, s1: 0, col: '#fff2a0', k: 6, add: 1 }); }
    for (const k of [-1, 1]) for (const z of [-G.bz * .5, G.bz * .45]) R.glow(k * (G.bx - CS - .28), 1.42, z, .5 + Math.sin(t * 11 + z) * .05, '#ffb04a', .8); if (this.map.out) for (let i = 0; i < 4; i++) { const q = t * .5 + i * 1.7; R.glow(Math.cos(q) * (6 + i), 1.2 + Math.sin(q * 2.3) * .4, Math.sin(q * 1.3) * 4, .5, i % 2 ? '#7ab8ff' : '#b08aff', .55); }
  }
  scSub(s) { return this.isG(s) ? 'おばけ' : ''; }
  hud(dt) {
    const W = this.W, me = this.me, iG = this.isG(me), rt = this.rtime(); this.timerTxt = W.ph || rt < 0 ? (W.r + 1) + '/' + this.NR : String(Math.max(0, Math.ceil(RT - rt)));
    if (this.isMe(me) && this.t > -3.3 && this.pd !== iG) { this.pd = iG; I.set('stick', iG ? '壁ぬけ' : 'フラッシュ', iG ? 'とびつく' : 'ダッシュ'); this.bk = -1; } if (!this.isMe(me)) this.pd = -1; if (this.ro !== W.r && this.t > -3.3) { this.ro = W.r; if (this.isMe(me)) { H.banner(iG ? 'あなたは おばけ！ おどかせ！' : 'おばけは ' + this.gs.map(s => this.nm(s)).join('と') + '！ 光で てらせ！', iG ? 'bad' : 'good', 2400); } this.bk = -1; }
    let msg = '', cls = ''; if (!iG && this.live() && this.isMe(me)) { const a = this.A[me]; let d = 99; for (const g of this.gs) if (!this.dead(g)) d = Math.min(d, Math.hypot(this.A[g].x - a.x, this.A[g].z - a.z)); if (d < 3.6 && a.stun <= 0) { msg = 'ゾクッ…！ すぐ近くに いる'; cls = 'warn'; this.hb = (this.hb || 0) - dt; if (this.hb < 0) { this.hb = U.lerp(.32, .8, d / 3.6); A.play('count'); } } } H.mission(this.W.ov ? '' : msg, cls);
    const a = this.A[me]; if (a && this.isMe(me)) { const k = (a.ac > 0 ? 0 : 1) + (a.bc > 0 ? 0 : 2); if (k !== this.bk) { this.bk = k; document.getElementById('btnA').classList.toggle('cool', !(k & 1)); document.getElementById('btnB').classList.toggle('cool', !(k & 2)); } }
  }
  dispose() { ['btnA', 'btnB'].forEach(i => document.getElementById(i).classList.remove('cool')); }
}
TW.def({ id: 'ghost', n: 'まっくらおばけ屋敷', sub: '見えないおばけ 対 懐中電灯', cols: ['#4a3a8a', '#cfc4ff'], orient: 'land', dur: 400, bgm: 'spooky', mapd: MAPS, mapL: '屋敷', cls: Ghost, score: v => v + '点',
  rule: t => [t ? 'チームで <b>おばけ役</b> と <b>さがす役</b> を交代しながら4回戦' : 'みんなが1回ずつ <b>おばけ役</b> になる', 'おばけは見えない。うしろから <b>さわっておどかすと +2</b>', 'さがす役は懐中電灯で <b>てらしつづけると点が入る</b>。たいじすると <b>+2</b>'],
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', '歩く(向いた方を照らす)'], [m ? 'A' : 'スペース', 'フラッシュ / おばけは壁ぬけ', 'A'], [m ? 'B' : 'K', 'ダッシュ / おばけは とびつく', 'B']], pad: () => ['stick', 'フラッシュ', 'ダッシュ'] });
})();
