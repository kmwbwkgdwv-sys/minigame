/* jin.js — かこんで陣取り。自分の陣地から出て、線でかこんで もどると、中がぜんぶ 自分の陣地になる
 *
 *  マスは NX×NZ。this.g[マス] = 0(だれのでもない) か 席番号+1。きめるのは ホストで、W.g に 短い文字で入れて配る。
 *  外を歩くと 線(a.tr = マスの並び)ができる。陣地に もどった瞬間は その人の端末がきめて、出来事 cp で 線ごと送る
 *  (だから 待たずに 色がつく)。線を 切ったかどうかは ホストがきめる(hon_ct)。
 */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Kit: K } = TW, cl = U.clamp, J = TW.Jin = {};
const NX = 46, NZ = 26, CS = .5, BX = NX * CS / 2, BZ = NZ * CS / 2, N = NX * NZ, SP = 5.1, DN = 2.1;
/* slip:すべる gold:まん中は 2倍 pond:おそい所 fl:流れる床 fire:火の玉が 陣地を もやす sp:足の速さ */
const MAPS = J.MAPS = [
  { n: 'ひろい野原', th: 'meadow', ob: [] },
  { n: '祭りの広場', th: 'matsuri', ob: [{ k: 'taiko', x: 0, z: 0, r: .9 }, { k: 'pillar', x: -5.6, z: 0, r: .6 }, { k: 'pillar', x: 5.6, z: 0, r: .6 }] },
  { n: 'つるつる雪原', th: 'snow', slip: 1, ob: [{ k: 'snowman', x: -3.4, z: -2.4, r: .6 }, { k: 'snowman', x: 3.4, z: 2.4, r: .6 }] },
  { n: '金の茶室', th: 'bamboo', gold: 1, ob: [] },
  { n: 'もみじの庭', th: 'autumn', ob: [{ k: 'hedge', x: -3.2, z: 0, w: .35, d: 1.9 }, { k: 'hedge', x: 3.2, z: 0, w: .35, d: 1.9 }, { k: 'hedge', x: 0, z: -3.4, w: 1.7, d: .35 }, { k: 'hedge', x: 0, z: 3.4, w: 1.7, d: .35 }] },
  { n: 'ながれるおかし工場', th: 'candy', fl: [{ t: 'belt', x: 0, z: -2.6, w: 6, d: .7, vx: 2, vz: 0 }, { t: 'belt', x: 0, z: 2.6, w: 6, d: .7, vx: -2, vz: 0 }], ob: [] },
  { n: '火の玉の山', th: 'lava', fire: 1, ob: [{ k: 'rock', x: -4.6, z: 1.6, r: .7 }, { k: 'rock', x: 4.6, z: -1.6, r: .7 }] },
  { n: 'はやい宇宙', th: 'space', sp: 1.28, ob: [{ k: 'crystal', x: 0, z: -3, r: .5 }, { k: 'crystal', x: 0, z: 3, r: .5 }] },
  { n: '金の無人島', th: 'beach', gold: 1, ob: [{ k: 'palm', x: -6, z: -2.2, r: .4 }, { k: 'palm', x: 6, z: 2.2, r: .4 }] }
];
const enc = g => { let o = '', i = 0; while (i < N) { let j = i; while (j < N && g[j] === g[i]) j++; o += 'abcde'[g[i]] + (j - i > 1 ? j - i : ''); i = j; } return o; };
const dec = (s, g) => { let k = 0; const re = /([a-e])(\d*)/g; let m; while ((m = re.exec(s))) { const v = m[1].charCodeAt(0) - 97; for (let n = +(m[2] || 1); n > 0 && k < N; n--) g[k++] = v; } };
/* 線 → 短い文字: はじめのマス + となりへの向き(0〜7)を 2つで1文字 */
const D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], C0 = 40;
const packT = t => { let s = '', h = -1; for (let i = 1; i < t.length; i++) { const dx = t[i] % NX - t[i - 1] % NX, dz = Math.floor(t[i] / NX) - Math.floor(t[i - 1] / NX), d = D8.findIndex(q => q[0] === dx && q[1] === dz); if (d < 0) continue; if (h < 0) h = d; else { s += String.fromCharCode(C0 + h * 8 + d); h = -1; } } return [t.length ? t[0] : -1, s.replace(/\\/g, '~'), h]; };
const unT = (k, s, h) => { if (k < 0) return []; const o = [k]; const st = d => { const q = D8[d]; if (!q) return; const x = k % NX + q[0], z = Math.floor(k / NX) + q[1]; if (x < 0 || z < 0 || x >= NX || z >= NZ) return; k = z * NX + x; o.push(k); }; for (const c of String(s)) { const v = (c === '~' ? 92 : c.charCodeAt(0)) - C0; st(v >> 3); st(v & 7); } if (h >= 0) st(h); return o; };
const IT = J.IT = [['はやい足', '👟', '#35c46a'], ['大きな はんこ', '🔴', '#ff5148']];

class Jin extends TW.Game {
  init() {
    const o = this.cfg.opt || {}, M = this.map; this.dur = [60, 90, 150][o.t === undefined ? 1 : +o.t] || 90; this.io = o.i === undefined ? 1 : +o.i; this.env = K.env(M.th); this.pitch = 56; this.mt = .15; this.bnd = { x: BX, z: BZ }; this.obs = K.solid(M.ob); this.camPts = [[-BX - .3, 0, BZ + .5], [BX + .3, 0, BZ + .5], [-BX - .3, .8, -BZ], [BX + .3, .8, -BZ]];
    this.g = new Uint8Array(N); this.ok = new Uint8Array(N); this.tq = new Uint8Array(N); this.gt = new Float32Array(N).fill(-9); this.tot = 0; for (let k = 0; k < N; k++) { const x = (k % NX + .5) * CS - BX, z = (Math.floor(k / NX) + .5) * CS - BZ; if (!this.obs.some(q => q.r ? Math.hypot(q.x - x, q.z - z) < q.r : Math.abs(q.x - x) < q.w && Math.abs(q.z - z) < q.d)) { this.ok[k] = this.gd(x, z) ? 2 : 1; this.tot += this.ok[k]; } }
    const P = this.team ? [[-9, -3.2], [-9, 3.2], [9, -3.2], [9, 3.2]] : this.slots.length === 2 ? [[-8.5, 0], [8.5, 0]] : [[-8.7, 3.8], [8.7, 3.8], [8.7, -3.8], [-8.7, -3.8]], c = [0, 0]; this.slots.forEach((s, i) => { const a = this.A[s], q = this.team ? P[this.cfg.tm[s] * 2 + c[this.cfg.tm[s]]++] : P[i]; Object.assign(a, { x: q[0], z: q[1], dir: Math.atan2(-q[0], -q[1]), tr: [], ti: 1, cn: 0, dn: 0, dc: 0, dt: 0, lx: q[0], lz: q[1], cut: 0, hx: q[0], hz: q[1], out: false }); a.vdir = a.dir; this.disc(q[0], q[1], 1.35, k => { this.g[k] = s + 1; }); });
    Object.assign(this.W, { g: enc(this.g), cv: [0, 0, 0, 0], ct: [0, 0, 0, 0], it: [], ni: 8, id: 1, ft: [0, 0, 0, 0], fb: 0 }); this.pd = []; this.fr = []; this.fire = []; this.cT = 0; this.count(); this.build();
  }
  foc() { return this.A[this.me] && ((this.cfg.pl[this.me] && !this.cfg.pl[this.me].b) || !this.onl) ? this.A[this.me] : this.A[this.slots[0]]; }
  near1(s) { return s === this.foc().s; }
  gd(x, z) { return this.map.gold && Math.abs(x) < 2.5 && Math.abs(z) < 2; }
  ci(x, z) { const i = Math.floor((x + BX) / CS), j = Math.floor((z + BZ) / CS); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; }
  cx(k) { return [(k % NX + .5) * CS - BX, (Math.floor(k / NX) + .5) * CS - BZ]; }
  own1(s, v) { return v > 0 && this.same(s, v - 1); }
  disc(x, z, r, f) { const i0 = Math.max(0, Math.floor((x - r + BX) / CS)), i1 = Math.min(NX - 1, Math.floor((x + r + BX) / CS)), j0 = Math.max(0, Math.floor((z - r + BZ) / CS)), j1 = Math.min(NZ - 1, Math.floor((z + r + BZ) / CS)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = (i + .5) * CS - BX - x, dz = (j + .5) * CS - BZ - z; if (dx * dx + dz * dz < r * r) f(j * NX + i); } }
  fast() { return this.simT > this.dur - 15; }
  /* ---------- かこんだ所を とる。新しく とったマスを返す ---------- */
  fill(s, tr) {
    const g = this.g, v = s + 1, q = this.tq, st = []; q.fill(0); for (const k of tr) if (!this.own1(s, g[k])) q[k] = 2; const wall = k => q[k] === 2 || this.own1(s, g[k]), push = k => { if (!q[k] && !wall(k)) { q[k] = 1; st.push(k); } };
    for (let i = 0; i < NX; i++) { push(i); push((NZ - 1) * NX + i); } for (let j = 0; j < NZ; j++) { push(j * NX); push(j * NX + NX - 1); } while (st.length) { const k = st.pop(), i = k % NX; if (i > 0) push(k - 1); if (i < NX - 1) push(k + 1); if (k >= NX) push(k - NX); if (k < N - NX) push(k + NX); }
    const L = []; for (let k = 0; k < N; k++) if (q[k] !== 1 && !this.own1(s, g[k])) L.push(k); for (const k of L) { g[k] = v; this.gt[k] = this.simT; } return L;
  }

  /* ---------- 1人の動き ---------- */
  step(a, inp, h, live) {
    a.dc -= h; a.dt -= h; if (a.dn > 0) { a.dn -= h; a.vx = a.vz = a.wx = a.wz = 0; a.x = a.hx; a.z = a.hz; a.lx = a.x; a.lz = a.z; return; } const M = this.map; let sp = SP * (M.sp || 1) * (this.fast() ? 1.2 : 1) * (this.W.ft[a.s] > this.simT ? 1.35 : 1); if (a.dt > 0) sp *= 1.9;
    const m = this.walk(a, inp, h, sp, M.slip ? 3.6 : 15); if (live && inp.ap && a.dc <= 0) { a.dc = 2.6; a.dt = .34; if (m < .2) { a.wx = Math.sin(a.dir) * sp; a.wz = Math.cos(a.dir) * sp; } this.emit(a.s, 'da'); } K.floor(M.fl, a, h); this.collide(a, .34);
  }
  on_da(s) { const a = this.A[s]; a.dt = .34; if (this.near1(s)) A.play('dash'); for (let i = 0; i < 4; i++) FX.dust(a.x, .1, a.z); }
  /* 歩いた所に 線をひく(どの端末でも 全員ぶん)。もどったら とる */
  trail(a) {
    if (a.dn > 0) { a.lx = a.x; a.lz = a.z; return; } const s = a.s, dx = a.x - a.lx, dz = a.z - a.lz, d = Math.hypot(dx, dz), n = d > 3 ? 1 : Math.max(1, Math.ceil(d / .2)); for (let i = 1; i <= n; i++) {
      const k = this.ci(a.lx + dx * i / n, a.lz + dz * i / n); if (k < 0) continue; if (this.own1(s, this.g[k])) { if (a.tr.length) { const T = a.tr; if (a.mine) { const [k0, p, h] = packT(T); this.emit(s, 'cp', ++a.cn, a.ti, k0, p, h); a.ti++; } a.tr = []; } a.out = false; continue; }
      if (!a.out) { a.out = true; } const L = a.tr, e = L[L.length - 1]; if (e === k) continue; if (e !== undefined) { /* とびこえたマスを うめる */ let x = e % NX, z = Math.floor(e / NX), g = 0; const X = k % NX, Z = Math.floor(k / NX); while ((Math.abs(X - x) > 1 || Math.abs(Z - z) > 1) && g++ < 60) { x += Math.sign(X - x); z += Math.sign(Z - z); L.push(z * NX + x); } } L.push(k); if (L.length > 420) L.shift(); } a.lx = a.x; a.lz = a.z;
  }
  on_cp(s, [n, ti, k0, p, h], loc) {
    const a = this.A[s]; if (!loc) { a.cn = n; a.ti = ti + 1; a.tr = []; } if (this.host && this.W.ct[s] === ti) return; const L = this.fill(s, unT(k0, p, h)); if (this.host) { this.W.cv[s] = n; this.dirty = true; } else this.pd.push({ s, n, L, t: this.simT }); this.got(s, L);
  }
  /* とったときの 見た目 */
  got(s, L) { const c = this.col(s), me = this.near1(s), a = this.A[s]; let w = 0; for (const k of L) w += this.ok[k]; const pc = w / this.tot * 100; if (!L.length) return; this.fr.push({ s, L, t: 0 }); for (let i = 0; i < Math.min(16, L.length / 5); i++) { const q = this.cx(L[Math.floor(Math.random() * L.length)]); FX.add({ x: q[0], y: .2, z: q[1], vy: U.rr(2, 4), vx: U.rr(-1, 1), vz: U.rr(-1, 1), g: 6, life: .7, s0: .2, s1: .05, col: Math.random() < .5 ? c : '#ffffff', k: 1 }); } if (me) { A.play(pc > 8 ? 'chest' : 'coin'); H.vib(pc > 8 ? 60 : 20); if (pc >= 1) FX.pop(a.x, 2.1, a.z, '+' + pc.toFixed(pc < 10 ? 1 : 0) + '%', c, 1 + Math.min(.8, pc / 14)); if (pc > 12) { H.banner('大きく とった！', 'good sub', 1000); A.play('fan'); R.shake(.15); } } }

  /* ---------- ホスト ---------- */
  hostStep(h) {
    const W = this.W, T = this.simT, M = this.map;
    /* 線を ふまれた? */ for (const p of this.slots) { const a = this.A[p]; if (a.dn > 0) continue; const k = this.ci(a.x, a.z); if (k < 0) continue; for (const v of this.foes(p)) { const b = this.A[v]; if (b.dn > 0 || !b.tr.length || !b.tr.includes(k)) continue; this.cut1(p, v, k); } }
    /* 陣地が なくなった人は 新しい場所から */ for (const v of this.slots) { const b = this.A[v]; if (b.dn > 0) continue; let c = 0; for (let k = 0; k < N && c < 3; k++) if (this.own1(v, this.g[k])) c++; if (c < 3) this.cut1(-1, v, this.ci(b.x, b.z)); }
    /* アイテム */ if (this.io && T > W.ni && W.it.length < 3 && T < this.dur - 6) { W.ni = U.q(T + 6); for (let e = 0; e < 20; e++) { const x = U.rr(-BX + 1, BX - 1), z = U.rr(-BZ + 1, BZ - 1), k = this.ci(x, z); if (!this.ok[k] || this.slots.some(s => Math.hypot(this.A[s].x - x, this.A[s].z - z) < 2.4)) continue; W.it.push([U.q(x), U.q(z), W.id % 2, W.id++]); break; } } for (let i = W.it.length - 1; i >= 0; i--) for (const s of this.slots) { const a = this.A[s], e = W.it[i]; if (a.dn <= 0 && Math.hypot(a.x - e[0], a.z - e[1]) < .85) { W.it.splice(i, 1); if (e[2] === 0) W.ft[s] = U.q(T + 6); else this.stamp(s, e[0], e[1], 1.9); this.hemit('gt', s, e[2], e[0], e[1]); break; } }
    if (M.fire && T > W.fb + 5.5) { W.fb = U.q(T); const L = []; for (let i = 0; i < 3; i++) { let b = null, n = 0; do { b = [U.rr(-BX + 1, BX - 1), U.rr(-BZ + 1, BZ - 1)]; } while (!this.g[this.ci(b[0], b[1])] && n++ < 12); L.push(U.q(b[0]), U.q(b[1])); } this.hemit('fb', ...L); } for (let i = this.fire.length - 1; i >= 0; i--) { const f = this.fire[i]; if (T > f.t && !f.d) { f.d = 1; this.disc(f.x, f.z, 1.5, k => { if (this.g[k]) { this.g[k] = 0; this.dirty = true; } }); } }
    this.cT -= h; if (this.cT <= 0) { this.cT = .09; if (this.dirty) { this.dirty = false; W.g = enc(this.g); this.count(); } }
  }
  stamp(s, x, z, r) { const L = []; this.disc(x, z, r, k => { if (!this.own1(s, this.g[k])) { this.g[k] = s + 1; this.gt[k] = this.simT; L.push(k); } }); this.dirty = true; return L; }
  cut1(p, v, k) {
    const b = this.A[v], q = this.cx(Math.max(0, k)); this.W.ct[v] = b.ti; if (p >= 0) { this.stamp(p, q[0], q[1], 1.5); this.A[p].cut++; }
    /* もどる場所: 自分の陣地で 敵から遠い所。なければ あいている所に 新しい陣地 */ let bs = -1e9, m = null; for (let n = 0; n < 140; n++) { const c = Math.floor(Math.random() * N); if (this.ok[c] !== 1 && this.ok[c] !== 2) continue; if (!this.own1(v, this.g[c])) continue; const w = this.cx(c); let d = 9; for (const f of this.foes(v)) d = Math.min(d, Math.hypot(this.A[f].x - w[0], this.A[f].z - w[1])); if (d > bs) { bs = d; m = w; } } if (!m) { bs = -1e9; for (let n = 0; n < 60; n++) { const w = [U.rr(-BX + 1.5, BX - 1.5), U.rr(-BZ + 1.5, BZ - 1.5)], c = this.ci(w[0], w[1]); if (!this.ok[c]) continue; let d = 9; for (const f of this.foes(v)) d = Math.min(d, Math.hypot(this.A[f].x - w[0], this.A[f].z - w[1])); d -= this.g[c] ? 3 : 0; if (d > bs) { bs = d; m = w; } } this.stamp(v, m[0], m[1], 1.35); }
    b.tr = []; b.out = false; b.dn = DN; this.dirty = true; this.hemit('ct', p, v, U.q(q[0]), U.q(q[1]), U.q(m[0]), U.q(m[1]), b.ti);
  }
  hon_ct([p, v, x, z, hx, hz, ti]) { const b = this.A[v], c = this.col(v); this.pd = this.pd.filter(q => q.s !== v); for (const k of b.tr.length ? b.tr : []) if (Math.random() < .4) { const q = this.cx(k); FX.smoke(q[0], .2, q[1], 1, c, .4); } b.tr = []; b.out = false; b.dn = DN; b.hx = hx; b.hz = hz; b.ti = Math.max(b.ti, ti) + 1; if (b.mine) { b.x = b.lx = hx; b.z = b.lz = hz; b.vx = b.vz = b.wx = b.wz = b.kx = b.kz = 0; } FX.burst(x, .6, z, 22, { col: [c, '#ffffff'], sp: 5, k: 3, s: .3, life: .6 }); FX.ring(x, 0, z, 2, c); if (p >= 0) { FX.pop(x, 1.6, z, 'ブツッ！', this.col(p), 1.1); H.log(this.nm(p) + 'が ' + this.nm(v) + 'の線を 切った！', this.col(p)); } if (this.near1(v)) { A.play('lose'); H.vib(140); R.shake(.25); H.banner(p >= 0 ? '線を 切られた！' : '陣地が なくなった！', 'bad', 1300); } else if (p >= 0 && this.near1(p)) { A.play('punch'); H.banner('線を 切った！', 'good sub', 1000); H.vib(50); } else A.at('hit', .4); }
  hon_gt([s, k, x, z]) { const a = this.A[s], d = IT[k]; FX.pop(a.x, 2.1, a.z, d[1] + d[0], d[2], .95); FX.ring(x, 0, z, k ? 1.9 : 1.2, this.col(s)); if (this.near1(s)) { A.play('coin'); if (k) A.play('dodon'); } if (!this.host && k) { const L = []; this.disc(x, z, 1.9, q => { if (!this.own1(s, this.g[q])) { this.g[q] = s + 1; L.push(q); } }); this.pd.push({ s, n: 1e9, L, t: this.simT - .7 }); } }
  hon_fb(L) { for (let i = 0; i < L.length; i += 2) this.fire.push({ x: L[i], z: L[i + 1], t: this.simT + 1.7 }); if (this.live()) A.play('missile'); }
  count() { const c = [0, 0, 0, 0]; for (let i = 0; i < N; i++) if (this.g[i] && this.ok[i]) c[this.g[i] - 1] += this.ok[i]; this.W.sc = c.map(v => Math.round(v / this.tot * 1000) / 10); }
  onW(o, w) { if (this.host) return; dec(w.g, this.g); this.pd = this.pd.filter(q => this.simT - q.t < 1.3 && w.cv[q.s] < q.n); for (const q of this.pd) for (const k of q.L) this.g[k] = q.s + 1; }
  local(h, live) {
    for (const s of this.slots) { const a = this.A[s]; if (!a.mine) { a.dt -= h; if (a.dn > 0) a.dn -= h; } if (live) this.trail(a); } for (let i = this.fr.length - 1; i >= 0; i--) { this.fr[i].t += h; if (this.fr[i].t > .55) this.fr.splice(i, 1); }
    for (let i = this.fire.length - 1; i >= 0; i--) { const f = this.fire[i]; if (this.simT > f.t && !f.fx) { f.fx = 1; FX.explode(f.x, .4, f.z, .8); A.at('boom', .5); if (live) for (const s of this.slots) { const a = this.A[s]; if (a.mine && a.dn <= 0) { const dx = a.x - f.x, dz = a.z - f.z; if (dx * dx + dz * dz < 2.2) this.knock(a, dx, dz, 9); } } } if (this.simT > f.t + .4) this.fire.splice(i, 1); }
    if (live && !this.lt && this.fast()) { this.lt = 1; if (this.simT < this.dur - 13) { H.banner('ラスト15秒！ 足が はやくなる', 'good', 1500); A.play('gong'); } }
  }
  teamSc() { return super.teamSc().map(v => Math.round(v)); }
  timeUp() { this.W.g = enc(this.g); this.count(); let b = this.slots[0]; for (const s of this.slots) if (this.A[s].cut > this.A[b].cut) b = s; this.finish(null, this.A[b].cut ? 'いちばん 線を切った人: ' + this.nm(b) + ' ' + this.A[b].cut + '回' : '', this.team ? super.teamSc().map(v => Math.round(v * 10) / 10) : undefined); }

  /* ---------- CPU ---------- */
  home(a, x = a.x, z = a.z) { let b = null, bd = 1e9; for (let k = 0; k < N; k++) if (this.own1(a.s, this.g[k])) { const q = this.cx(k), d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < bd) { bd = d; b = q; } } return b ? [b[0], b[1], Math.sqrt(bd)] : null; }
  bot(a, b, h) {
    const t = this.simT, lv = this.demo ? 2 : this.lv; if (a.dn > 0) { b.w = null; return {}; } b.th = (b.th || 0) - h; const out = a.tr.length > 0; let ap = false;
    if (b.th <= 0) { b.th = [.3, .2, .12][lv];
      const hm = this.home(a); if (hm) b.hm = hm; /* 敵が 自分の線に 近い → 帰る */ if (out && b.md !== 'h' && hm) { let dg = 9; for (const f of this.foes(a.s)) { const e = this.A[f]; if (e.dn > 0) continue; for (let i = 0; i < a.tr.length; i += 2) { const q = this.cx(a.tr[i]); dg = Math.min(dg, Math.hypot(q[0] - e.x, q[1] - e.z)); } } if (dg < hm[2] * [.35, .7, .95][lv] + [.6, 1.1, 1.5][lv] || a.tr.length > [40, 52, 64][lv]) { b.md = 'h'; b.w = [[hm[0], hm[1]]]; if (dg < 2.2 && a.dc <= 0) ap = Math.random() < [.2, .5, .9][lv]; } }
      /* 線を 切りに行く */ if (b.md !== 'h' && Math.random() < [.12, .3, .5][lv]) { let q = null, bd = [2.4, 3.6, 5][lv]; for (const f of this.foes(a.s)) { const e = this.A[f]; if (e.dn > 0) continue; for (let i = 0; i < e.tr.length; i += 2) { const p = this.cx(e.tr[i]), d = Math.hypot(p[0] - a.x, p[1] - a.z); if (d < bd) { bd = d; q = p; } } } if (q && (!out || bd < (hm ? hm[2] : 9) + 1)) { b.md = 'c'; b.w = [q]; b.we = t + 1.2; if (a.dc <= 0 && bd > 1.4 && bd < 3) ap = true; } }
      if (b.md === 'c' && t > b.we) b.w = null; }
    if (!b.w || !b.w.length) { if (out && b.hm) { b.md = 'h'; b.w = [[b.hm[0], b.hm[1]]]; } else { /* つぎに かこむ四角を きめる */ b.md = 'g'; let bs = -1e9; for (let i = 0; i < [5, 9, 14][lv]; i++) { const an = Math.random() * U.TAU, l1 = U.rr(1.8, [3.2, 4.2, 5][lv]) + 1.2, l2 = U.rr(2, [3.6, 5, 6.4][lv]) * (Math.random() < .5 ? -1 : 1), dx = Math.sin(an), dz = Math.cos(an), p1 = [cl(a.x + dx * l1, -BX + .5, BX - .5), cl(a.z + dz * l1, -BZ + .5, BZ - .5)], p2 = [cl(p1[0] + dz * l2, -BX + .5, BX - .5), cl(p1[1] - dx * l2, -BZ + .5, BZ - .5)], c = [(a.x + p2[0]) / 2, (a.z + p2[1]) / 2]; let v = 0; for (let u = 0; u < 9; u++) { const k = this.ci(U.lerp(a.x, p2[0], (u % 3 + .5) / 3) + (u < 3 ? 0 : (p1[0] - c[0]) * .4), U.lerp(a.z, p2[1], (Math.floor(u / 3) + .5) / 3)); if (k >= 0 && this.ok[k]) v += this.own1(a.s, this.g[k]) ? -.4 : this.g[k] ? 1.25 : this.ok[k]; } for (const f of this.foes(a.s)) v -= Math.max(0, 3.2 - Math.hypot(this.A[f].x - c[0], this.A[f].z - c[1])) * .7; const hh = this.home(a, p2[0], p2[1]); if (hh) v -= hh[2] * .35; for (const e of this.W.it) if (Math.hypot(e[0] - c[0], e[1] - c[1]) < 2) v += 2; if (v > bs) { bs = v; b.w = [p1, p2]; } } if (Math.random() < .1) b.w = [[U.rr(-BX + 1, BX - 1), U.rr(-BZ + 1, BZ - 1)]]; } b.wt = t + 3.2; }
    const w = b.w[0], d = Math.hypot(w[0] - a.x, w[1] - a.z); if (d < .45 || t > b.wt) { b.w.shift(); b.wt = t + 3.2; if (!b.w.length && b.md === 'h') { b.md = ''; } } const q = b.w && b.w[0] || w, o = this.go(a, q[0], q[1], .1, .5), k = [.84, .94, 1][lv]; return { x: o.x * k, y: o.y * k, ap };
  }
  packX(a) { return [a.ti, a.dn > 0 ? U.q(a.dn) : 0, a.cut]; }
  unpackX(a, r, i) { if (!this.host) { a.cut = r[i + 2]; } if (r[i] > a.ti) { a.ti = r[i]; } if (!r[i + 1] && a.dn > 0 && a.dn < DN - .5) a.dn = 0; if (r[i + 1] && a.dn > 0) { a.x = a.lx = a.hx; a.z = a.lz = a.hz; } }
  adopt(a) { a.lx = a.x; a.lz = a.z; }
}
TW.JinG = Jin; J.K = { NX, NZ, CS, BX, BZ, N, DN };
const sg = (o, k, d, L2) => '<div class="seg" data-o="' + k + '">' + L2.map((t, i) => '<button data-v="' + i + '" class="' + ((o[k] === undefined ? d : o[k]) === String(i) ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
TW.def({ id: 'jin', n: 'かこんで陣取り', sub: '線でかこんだ所が 自分の陣地', cols: ['#35c46a', '#2f8bff'], orient: 'land', dur: 90, bgm: 'sg4', mapd: MAPS, mapL: '広場', cls: Jin, score: v => v + '%',
  opts: o => { if (!o.jt || !'012'.includes(o.jt)) o.jt = '1'; if (!o.ji || !'01'.includes(o.ji)) o.ji = '1'; return '<span>時間</span>' + sg(o, 'jt', '1', ['1分', '1分半', '2分半']) + '<span>アイテム</span>' + sg(o, 'ji', '1', ['なし', 'あり']); }, inf: o => '<em>' + ['1分', '1分半', '2分半'][o.jt === undefined ? 1 : +o.jt] + '</em>' + (o.ji === '0' ? '<em>アイテムなし</em>' : ''), cupOpt: () => ({ jt: '0', ji: '1' }), pack: o => ({ t: cl(o.jt === undefined ? 1 : +o.jt, 0, 2), i: o.ji === '0' ? 0 : 1 }),
  ctl: (t, m) => [[m ? 'スティック' : 'W A S D', '歩いて 線をひく'], [m ? 'A' : 'スペース', 'ダッシュ', 'A']], pad: () => ['stick', 'ダッシュ', null] });
})();
