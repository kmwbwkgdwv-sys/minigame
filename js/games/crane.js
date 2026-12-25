/* crane.js — クレーンゲーム大会。1つの大きな台で、4つのクレーンが 景品を取り合う
 *
 *  景品 this.I = [{i:番号, k:種類, x, z, h:つかんでいる人(-1)}] は ホストが持ち主。W.p に 短い文字で 入れて配る。
 *  まわる台・ながれる台では、x,z は「台といっしょに動く座標」。wd() で 見た目の場所に なおす。
 *  つかんだ(gb)・はなした(rl)・穴に入れた(in) は つかんだ人の端末が決めて、ホストが たしかめる。
 */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Kit: K } = TW, cl = U.clamp, PI = Math.PI, CR = TW.Crane = {};
const X0 = 7.6, Z0 = 4.5, PX = 5.5, PZ = 3.3, HL = 1.15, SP = 4.7, T1 = .48, T2 = .22, T3 = .5, TB = PX + 1.2;
/* r:大きさ p:点 g:つかみやすさ d:すべりやすさ w:おもさ */
const TY = CR.TY = [{ n: 'カプセル', r: .42, p: 10, g: 1.4, d: .6 }, { n: 'くまのぬいぐるみ', r: .6, p: 20, g: 1.1, d: .9 }, { n: 'うさぎのぬいぐるみ', r: .55, p: 20, g: 1.1, d: .9 }, { n: 'おかしの箱', r: .62, p: 30, g: .98, d: 1 }, { n: '大きなアヒル', r: .86, p: 50, g: .9, d: 1.15, w: .74 }, { n: '金のだるま', r: .66, p: 100, g: .8, d: 1.9, w: .86 }, { n: '爆弾', r: .5, p: 0, g: 2, d: 0 }, { n: 'にげるネズミ', r: .42, p: 60, g: 1.1, d: 1.2 }];
const MAPS = CR.MAPS = [
  { n: 'ゲームセンター', th: 'space', fl: ['#6a5ad0', '#5a4abc', 11, .8] }, { n: '夏祭りの屋台', th: 'matsuri' }, { n: 'まわる回転ずし台', th: 'candy', rot: .16 }, { n: '氷の景品台', th: 'snow' }, { n: 'ながれる海べ', th: 'beach', bt: .5 }, { n: 'もみじの広場', th: 'autumn' }, { n: 'ばくだんだらけの火山', th: 'lava', bm: 3.4 }, { n: 'はやい回転台', th: 'desert', rot: -.3 }, { n: 'ネズミの竹やぶ', th: 'bamboo', ms: 5 }
];
const AB = (() => { let s = ''; for (let i = 35; i < 127; i++) if (i !== 92) s += String.fromCharCode(i); return s; })(), NB = AB.length, e2 = v => { const n = cl(Math.round(v * (NB * NB - 1)), 0, NB * NB - 1); return AB[Math.floor(n / NB)] + AB[n % NB]; }, d2 = (s, i) => (AB.indexOf(s[i]) * NB + AB.indexOf(s[i + 1])) / (NB * NB - 1);

class Crane extends TW.Game {
  init() {
    const o = this.cfg.opt || {}, M = this.map; this.dur = [60, 90, 150][o.t === undefined ? 1 : +o.t] || 90; this.env = K.env(M.th); this.snap = 5; this.I = []; this.idn = 0; const Q = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; this.HO = {};
    this.slots.forEach((s, i) => { const q = this.team ? [this.cfg.tm[s] ? 1 : -1, this.ix[s] ? -1 : 1] : this.slots.length === 2 ? [i ? 1 : -1, 1] : Q[i]; this.HO[s] = [q[0] * (X0 - .75), q[1] * (Z0 - .75)]; Object.assign(this.A[s], { x: q[0] * 4.6, z: q[1] * 2.2, dir: 0, st: 0, tm: 0, hd: -1, gr: 0, gt: -9, dc: 0, dt: 0, sx: 0, sz: 0, wx1: 0, wz1: 0, ds: 0, got: 0, jy: 0 }); });
    if (this.host || !this.onl) { const r = U.rng(this.cfg.seed); for (let i = 0; i < 22; i++) this.spawn(i === 7 ? 5 : undefined, r); for (let k = 0; k < 40; k++) this.relax(); this.dirty = true; } this.W.p = this.enc(); this.gdT = 9; this.bn = []; this.build();
  }
  foc() { return this.A[this.me] && ((this.cfg.pl[this.me] && !this.cfg.pl[this.me].b) || !this.onl) ? this.A[this.me] : this.A[this.slots[0]]; }
  near(s) { return s === this.foc().s; }
  late() { return this.simT > this.dur - 20; }
  /* ---------- 景品の場所 ---------- */
  wd(p) { const M = this.map, t = Math.max(0, this.simT); let x = p.x, z = p.z; if (p.k === 7) { x += Math.sin(t * 1.5 + p.i * 2.1) * 1.3; z += Math.cos(t * 1.9 + p.i * 1.3) * .8; } if (M.rot) { const a = M.rot * t, c = Math.cos(a), s = Math.sin(a); return [x * c - z * s, x * s + z * c]; } if (M.bt) { const w = TB * 2; return [((x + M.bt * t + TB) % w + w) % w - TB, z]; } return [x, z]; }
  lc(X, Z) { const M = this.map, t = Math.max(0, this.simT); if (M.rot) { const a = -M.rot * t, c = Math.cos(a), s = Math.sin(a); return [X * c - Z * s, X * s + Z * c]; } if (M.bt) { const w = TB * 2; return [((X - M.bt * t + TB) % w + w) % w - TB, Z]; } return [X, Z]; }
  spawn(k, r = Math.random) { const M = this.map; if (k === undefined) { let v = r() * (1 + (M.bm ? .1 : 0) + (M.ms ? .14 : 0)); const w = [.3, .2, .17, .15, .085, .025, .045 + (M.bm ? .1 : 0), .025 + (M.ms ? .14 : 0)]; k = 0; while (k < 7 && v >= w[k]) v -= w[k++]; } let b = null, bd = -1; for (let n = 0; n < 8; n++) { const a = r() * U.TAU, q = Math.sqrt(r()) * 3.9, x = M.rot ? Math.sin(a) * q : (r() * 2 - 1) * PX, z = M.rot ? Math.cos(a) * q : (r() * 2 - 1) * PZ; let d = 9; for (const o of this.I) if (o.h < 0) d = Math.min(d, Math.hypot(o.x - x, o.z - z) - TY[o.k].r); if (d > bd) { bd = d; b = [x, z]; } } this.idn = (this.idn + 1) % 88; while (this.I.some(o => o.i === this.idn)) this.idn = (this.idn + 1) % 88; this.I.push({ i: this.idn, k, x: b[0], z: b[1], h: -1, y: 5, vy: 0 }); }
  /* 重なりを ほぐす(ホストだけ) */
  relax() { const L = this.I.filter(p => p.h < 0), M = this.map; for (let i = 0; i < L.length; i++) { const p = L[i]; for (let j = 0; j < i; j++) { const o = L[j], dx = p.x - o.x, dz = p.z - o.z, m = (TY[p.k].r + TY[o.k].r) * .94, d = Math.hypot(dx, dz) || .01; if (d < m) { const q = (m - d) * .5; p.x += dx / d * q; p.z += dz / d * q; o.x -= dx / d * q; o.z -= dz / d * q; this.dirty = true; } } if (M.rot) { const d = Math.hypot(p.x, p.z); if (d > 4.1) { p.x *= 4.1 / d; p.z *= 4.1 / d; } } else { if (!M.bt) p.x = cl(p.x, -PX, PX); p.z = cl(p.z, -PZ, PZ); /* 穴の上には 置かない */ if (Math.abs(p.x) > PX - .5 && Math.abs(p.z) > PZ - .9 && !M.bt) p.x -= Math.sign(p.x) * .05; } } }
  enc() { let s = ''; for (const p of this.I) s += AB[p.i] + AB[(p.h + 1) * 8 + p.k] + e2((p.x + 8) / 16) + e2((p.z + 8) / 16); return s; }
  get(i) { return this.I.find(p => p.i === i); }

  /* ---------- 1人の動き ---------- */
  step(a, inp, h, live) {
    a.tm += h; a.dc -= h; a.dt -= h; a.ds = Math.max(0, a.ds - h); a.jy = Math.max(0, a.jy - h * 1.5); const it = a.hd >= 0 ? this.get(a.hd) : null, mv = live && a.st === 0 && a.ds <= 0; this.walk(a, mv ? inp : TW.NOIN, h, SP * (it ? TY[it.k].w || .92 : 1), a.st ? 16 : 7); a.x = cl(a.x, -X0 + .35, X0 - .35); a.z = cl(a.z, -Z0 + .35, Z0 - .35); this.sway(a, h); if (!live) return;
    /* ほかのクレーンに ぶつかる */ for (const s of this.slots) { const b = this.A[s]; if (b === a) continue; const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz) || .01; if (d < 1.15) { const p = (1.15 - d) * .5; a.x += dx / d * p; a.z += dz / d * p; const v = (a.vx - b.vx) * dx / d + (a.vz - b.vz) * dz / d; if (v < -2.4 && this.simT - (a.bt || -9) > .35) { a.bt = this.simT; const da = a.dt > 0; this.knock(a, dx, dz, da ? 2 : 3.4); if (!this.same(s, a.s) || !da) this.emit(a.s, 'hi', s, da ? 1 : 0, U.q(-dx / d), U.q(-dz / d)); if (!da && a.hd >= 0) a.gr -= .22; } } }
    if (inp.bp && a.dc <= 0 && a.st === 0 && a.ds <= 0) { const m = Math.hypot(inp.x, inp.y), an = m > .3 ? Math.atan2(inp.x, -inp.y) : a.dir; this.knock(a, Math.sin(an), Math.cos(an), 9.5); a.dir = an; a.dc = 1.5; a.dt = .32; this.emit(a.s, 'da'); }
    if (a.st === 0 && a.ds <= 0) {
      if (a.hd >= 0) { /* はこぶ */ if (it && (it.h === a.s || this.simT - a.gt < .8)) { const v = Math.hypot(a.vx, a.vz); a.gr -= h * (.05 + v * .022) * TY[it.k].d; if (inp.ap && this.simT - a.gt > .3) a.gr = 0; } else if (this.simT - a.gt > .8) { a.hd = -1; if (this.near(a.s)) H.banner('先に 取られた！', 'bad sub', 800); return; }
        const q = this.HO[a.s], mt = this.team ? this.mate(a.s) : undefined, ok = k => k !== undefined && Math.hypot(a.x - this.HO[k][0], a.z - this.HO[k][1]) < HL * .92; if (ok(a.s) || ok(mt)) { this.emit(a.s, 'in', a.hd); a.hd = -1; a.gr = 0; void q; } else if (a.gr <= 0) { this.emit(a.s, 'rl', a.hd, U.q(a.x), U.q(a.z)); a.hd = -1; } }
      else if (inp.ap) { a.st = 1; a.tm = 0; if (this.near(a.s)) A.play('reel'); }
    } else if (a.st === 1 && a.tm > T1) { a.st = 2; a.tm = 0; const g = this.pick(a); if (g) { const p = g[0]; if (p.k === 6) { this.emit(a.s, 'bm', p.i); a.ds = 1.7; a.st = 3; a.tm = 0; return; } a.hd = p.i; a.gt = this.simT; a.gr = cl((.34 + g[1] * .95) * TY[p.k].g, .12, 1.4); this.emit(a.s, 'gb', p.i, U.q(a.gr)); } else this.emit(a.s, 'ms'); }
    else if (a.st === 2 && a.tm > T2) { a.st = 3; a.tm = 0; } else if (a.st === 3 && a.tm > T3) { a.st = 0; a.tm = 0; }
  }
  /* 真下の景品 → [景品, ぴったり度0〜1] */
  pick(a) { let b = null, bd = 1e9; for (const p of this.I) { if (p.h >= 0 || p.y > .6) continue; const [x, z] = this.wd(p), r = TY[p.k].r * .55 + .4, d = Math.hypot(x - a.x, z - a.z); if (d < r && d - TY[p.k].p * .001 < bd) { bd = d - TY[p.k].p * .001; b = [p, 1 - d / r]; } } return b; }
  /* つめの高さ 0=上 1=下 */
  low(a) { return a.st === 1 ? U.smooth(0, T1, a.tm) : a.st === 2 ? 1 : a.st === 3 ? 1 - U.smooth(0, T3, a.tm) : 0; }
  sway(a, h) { a.sx = U.damp(a.sx, cl(-a.vx * .09, -.6, .6), 7, h); a.sz = U.damp(a.sz, cl(-a.vz * .09, -.6, .6), 7, h); }

  /* ---------- 出来事 ---------- */
  on_da(s) { const a = this.A[s]; a.dt = .32; if (this.near(s)) A.play('dash'); FX.smoke(a.x, 3.2, a.z, 4, '#ffffff', .5); }
  on_hi(s, [v, da, dx, dz]) { const a = this.A[s], b = this.A[v]; FX.hit((a.x + b.x) / 2, 3.2, (a.z + b.z) / 2, '#ffd23f'); if (this.near(s) || this.near(v)) { A.play('bonk'); H.vib(da ? 60 : 25); } if (b.mine) { this.knock(b, dx, dz, da ? 8 : 3); if (b.hd >= 0) b.gr -= da ? 1.0 : .25; else if (da && b.st) { b.st = 3; b.tm = 0; } } }
  on_ms(s) { if (this.near(s)) { A.at('ng', .7); const a = this.A[s]; FX.pop(a.x, 1.4, a.z, 'スカッ', '#c9c4e0', .7); } }
  on_gb(s, [i, g]) { const a = this.A[s], p = this.get(i); if (!a.mine) { a.hd = i; a.gt = this.simT; } if (p && this.host) { if (p.h < 0) { p.h = s; this.dirty = true; } } else if (p && p.h < 0) { p.h = s; p.pr = this.simT; } if (this.near(s)) { A.play(g > .9 ? 'ok' : 'tick'); H.vib(18); if (p) FX.pop(a.x, 1.6, a.z, g > 1 ? 'がっちり！' : g > .55 ? 'つかんだ' : 'すべりそう…', g > 1 ? '#7dffa0' : g > .55 ? '#ffffff' : '#ffb070', .8); } }
  on_rl(s, [i, x, z]) { const a = this.A[s], p = this.get(i); if (!a.mine && a.hd === i) a.hd = -1; if (!p) return; if (this.host ? p.h === s : true) { const q = this.lc(x, z); p.h = -1; p.x = q[0]; p.z = q[1]; p.y = 2.1; p.vy = 0; p.pr = this.simT; if (this.host) { for (let k = 0; k < 6; k++) this.relax(); this.dirty = true; } } if (this.near(s)) { A.play('drop'); H.vib(40); FX.pop(x, 1.8, z, '落ちた…', '#ff8d7e', .85); } }
  on_in(s, [i]) { const a = this.A[s], p = this.get(i); if (!a.mine && a.hd === i) a.hd = -1; a.jy = 1; if (this.host) { if (!p || p.h !== s) return; const v = TY[p.k].p * (this.late() ? 2 : 1); this.add(s, v); a.got++; this.I.splice(this.I.indexOf(p), 1); this.dirty = true; this.hemit('gt', s, p.k, v, U.q(a.x), U.q(a.z)); } else if (p) { this.I.splice(this.I.indexOf(p), 1); this.gone = this.gone || {}; this.gone[i] = this.simT; } }
  hon_gt([s, k, v, x, z]) { const c = this.col(s); this.bn.push({ k, x, z, t: 0 }); FX.ring(x, .1, z, 2, c); FX.confetti(x, .8, z, k >= 4 ? 30 : 12, 1, k >= 4 ? 7 : 5); FX.pop(x, 2.2, z, '+' + v, k === 5 ? '#ffd23f' : '#ffffff', k >= 4 ? 1.4 : 1); if (this.near(s)) { A.play('chest'); H.vib([20, 20, 40]); if (k >= 4) H.banner(TY[k].n + ' ゲット！ +' + v, 'good', 1100); if (k === 5) { A.play('fan'); R.shake(.2); } } else { A.at('coin', .5); if (k === 5) H.log(this.nm(s) + 'が 金のだるまを 取った！', c); } }
  on_bm(s, [i]) { const a = this.A[s], p = this.get(i); if (!a.mine) a.ds = 1.7; const x = a.x, z = a.z; FX.explode(x, .7, z, 1.1); if (p) { if (this.host) { this.I.splice(this.I.indexOf(p), 1); /* まわりの景品が ふきとぶ */ for (const o of this.I) if (o.h < 0) { const q = this.wd(o), dx = q[0] - x, dz = q[1] - z, d = Math.hypot(dx, dz) || .1; if (d < 2.6) { const n = this.lc(q[0] + dx / d * (2.8 - d), q[1] + dz / d * (2.8 - d)); o.x = n[0]; o.z = n[1]; } } for (let k = 0; k < 8; k++) this.relax(); this.dirty = true; } else this.I.splice(this.I.indexOf(p), 1); } if (this.near(s)) { A.play('boom'); H.vib(150); H.banner('爆弾だった！', 'bad', 1200); } else A.at('boom', .4); }
  hon_gd() { A.play('kira'); H.log('金のだるまが 出てきた！', '#ffd23f'); }
  hostStep(h) {
    const t = this.simT, late = t > this.dur * .35 ? 24 : 21; this.sT = (this.sT || 0) - h; if (this.I.length < late && this.sT <= 0) { this.sT = .5; this.spawn(); this.dirty = true; } this.gdT -= h; if (this.gdT < 0) { this.gdT = 13; if (!this.I.some(p => p.k === 5) && t < this.dur - 5) { this.spawn(5); this.dirty = true; this.hemit('gd'); } } this.rT = (this.rT || 0) - h; if (this.rT < 0) { this.rT = .1; this.relax(); }
    for (const p of this.I) if (p.h >= 0) { const a = this.A[p.h]; if (a.hd !== p.i) { p.or = (p.or || 0) + h; if (p.or > 1.3) { p.or = 0; const q = this.lc(a.x, a.z); p.h = -1; p.x = q[0]; p.z = q[1]; this.dirty = true; } } else p.or = 0; } if (this.dirty) { this.dirty = false; this.W.p = this.enc(); }
  }
  onW(o, w) { if (!w.p || o.p === w.p) return; const M = new Map(); for (const p of this.I) M.set(p.i, p); const L = []; const s = w.p; for (let q = 0; q + 5 < s.length; q += 6) { const i = AB.indexOf(s[q]), v = AB.indexOf(s[q + 1]), k = v % 8, hh = Math.floor(v / 8) - 1, x = d2(s, q + 2) * 16 - 8, z = d2(s, q + 4) * 16 - 8; if (this.gone && this.gone[i] && this.simT - this.gone[i] < 1) continue; let p = M.get(i); if (!p || p.k !== k) p = { i, k, x, z, h: hh, y: this.simT < .5 ? 0 : 5, vy: 0 }; if (!(p.pr && this.simT - p.pr < .6)) { p.h = hh; p.x = x; p.z = z; } L.push(p); } this.I = L; }
  local(h, live) {
    for (const p of this.I) { if (p.y > 0 && p.h < 0) { p.vy -= 26 * h; p.y += p.vy * h; if (p.y <= 0) { p.y = 0; if (p.vy < -5) { const q = this.wd(p); FX.smoke(q[0], .1, q[1], 2, '#ffffff', .4); } p.vy = 0; } } }
    for (const s of this.slots) { const a = this.A[s]; if (!a.mine) { a.tm += h; a.ds = Math.max(0, a.ds - h); a.dt -= h; a.jy = Math.max(0, a.jy - h * 1.5); this.sway(a, h); } } for (let i = this.bn.length - 1; i >= 0; i--) { const b = this.bn[i]; b.t += h; if (b.t > .6) this.bn.splice(i, 1); } if (live && !this.lt && this.late()) { this.lt = 1; if (this.simT < this.dur - 18) { H.banner('ラスト20秒！ 点が2ばい', 'good', 1500); A.play('gong'); } }
  }
  timeUp() { let b = this.slots[0]; for (const s of this.slots) if (this.A[s].got > this.A[b].got) b = s; this.finish(null, this.A[b].got ? 'いちばん 数を取った人: ' + this.nm(b) + ' ' + this.A[b].got + 'こ' : ''); }

  /* ---------- CPU ---------- */
  bot(a, b, h) {
    const t = this.simT, lv = this.demo ? 2 : this.lv, o = {}; if (a.ds > 0 || a.st) return o; b.w = (b.w || 0) - h;
    if (a.hd >= 0) { b.id = -1; let q = this.HO[a.s]; const m = this.team ? this.mate(a.s) : undefined; if (m !== undefined && Math.hypot(a.x - this.HO[m][0], a.z - this.HO[m][1]) < Math.hypot(a.x - q[0], a.z - q[1])) q = this.HO[m]; const dx = q[0] - a.x, dz = q[1] - a.z, d = Math.hypot(dx, dz) || 1; o.x = dx / d; o.y = -dz / d; if (lv && a.dc <= 0 && d > 3 && Math.random() < h * .5) { const it = this.get(a.hd); if (it && a.gr < .4) o.bp = true; } return o; }
    /* じゃまをする */ if (a.dc <= 0 && b.w <= 0) { for (const s of this.foes(a.s)) { const v = this.A[s]; if (v.hd < 0) continue; const dx = v.x - a.x, dz = v.z - a.z, d = Math.hypot(dx, dz); if (d < 2.4 && Math.random() < h * [.5, 1.4, 3][lv]) { b.w = 2; return { x: dx / d, y: -dz / d, bp: true }; } } }
    let p = b.id >= 0 ? this.get(b.id) : null; /* ほかの人と おしあいになったら べつの景品へ */ let cr = false; for (const s of this.slots) if (s !== a.s && Math.hypot(this.A[s].x - a.x, this.A[s].z - a.z) < 1.5) cr = true; b.sk = cr ? (b.sk || 0) + h : Math.max(0, (b.sk || 0) - h); if (b.sk > .55 + a.s * .13) { b.sk = 0; b.av = b.id; b.avt = t + 3.5; b.rt = 0; } if (!p || p.h >= 0 || t > (b.rt || 0)) { b.rt = t + 4; let bs = -1e9; p = null; for (const q of this.I) { if (q.h >= 0 || q.y > 1 || (q.k === 6 && Math.random() > [.12, .04, 0][lv])) continue; const w = this.wd(q), d = Math.hypot(w[0] - a.x, w[1] - a.z), hd = this.HO[a.s], e = Math.hypot(w[0] - hd[0], w[1] - hd[1]); let v = TY[q.k].p * [.5, .8, 1.1][lv] / (1.6 + d / SP + e / SP) + Math.random() * [14, 8, 3][lv]; for (const s of this.slots) if (s !== a.s) { if (this.brain[s].id === q.i && this.A[s].mine) v -= 60; const o2 = this.A[s], d2_ = Math.hypot(w[0] - o2.x, w[1] - o2.z); if (d2_ < 1.5 && d2_ < d) v -= 12; } if (q.i === b.av && t < b.avt) v -= 80; if (v > bs) { bs = v; p = q; } } b.id = p ? p.i : -1; b.ex = U.rr(-1, 1) * [.42, .26, .12][lv]; b.ez = U.rr(-1, 1) * [.42, .26, .12][lv]; } if (!p) return o;
    const w = this.wd(p), w2 = this.map.rot || this.map.bt || p.k === 7 ? (() => { const s = this.simT; this.simT = s + T1; const r = this.wd(p); this.simT = s; return r; })() : w, dx = w2[0] + b.ex - a.x, dz = w2[1] + b.ez - a.z, d = Math.hypot(dx, dz), m = Math.min(1, d * 1.6); o.x = dx / (d || 1) * m; o.y = -dz / (d || 1) * m; if (d < .13 && Math.hypot(a.vx, a.vz) < .9) o.ap = true; return o;
  }
  packX(a) { return [a.st, a.hd, a.st === 0 && a.hd >= 0 ? U.q(a.gr) : 0, a.got]; }
  unpackX(a, r, i) { if (r[i] !== a.st) { a.st = r[i]; a.tm = 0; } a.hd = r[i + 1]; a.gr = r[i + 2]; if (!this.host) a.got = r[i + 3]; else a.got = Math.max(a.got, r[i + 3]); }
  adopt(a) { a.gt = this.simT - 1; if (a.st) a.tm = Math.min(a.tm, .2); }
}
TW.CraneG = Crane; CR.K = { X0, Z0, PX, PZ, HL, T1, T2, T3, TB };
const sg = (o, k, d, L2) => '<div class="seg" data-o="' + k + '">' + L2.map((t, i) => '<button data-v="' + i + '" class="' + ((o[k] === undefined ? d : o[k]) === String(i) ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
TW.def({ id: 'crane', n: 'クレーンゲーム大会', sub: '1つの台で 景品を取り合う', cols: ['#ff5aa0', '#5a4abc'], orient: 'land', dur: 90, bgm: 'cyber', mapd: MAPS, mapL: '台', cls: Crane, score: v => v + '点',
  opts: o => { if (!o.ct || !'012'.includes(o.ct)) o.ct = '1'; return '<span>時間</span>' + sg(o, 'ct', '1', ['1分', '1分半', '2分半']); }, inf: o => '<em>' + ['1分', '1分半', '2分半'][o.ct === undefined ? 1 : +o.ct] + '</em>', cupOpt: () => ({ ct: '0' }), pack: o => ({ t: cl(o.ct === undefined ? 1 : +o.ct, 0, 2) }),
  ctl: (t, m) => [[m ? 'スティック' : 'W A S D', '動かす'], [m ? 'A' : 'スペース', 'つかむ・はなす', 'A'], [m ? 'B' : 'K', 'ダッシュ', 'B']], pad: () => ['stick', 'つかむ', 'ダッシュ'] });
})();
