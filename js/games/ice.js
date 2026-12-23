/* つるつる氷ずもう — 割れていく氷の上で押し合う */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Kit: K } = TW;
const RX = 9.4, RZ = 6.0, HS = 1.0, WARN = 1.7, ROUNDS = 3, el = (x, z) => Math.hypot(x / RX, z / RZ);
/* p(x,z): 0=最後まで残る 1=最初に落ちるふち。1以上は氷が無い / bm: はね返るたいこ / sp: はじめの位置 / ev: 空の色 */
const MAPS = [
  { n: 'まるい氷', p: el },
  { n: 'ドーナツ氷', p: (x, z) => { const e = el(x, z); return e < .33 ? 9 : Math.abs(e - .67) / .335; }, ev: { top: '#2a1a5a', mid: '#e07a9a', bot: '#4a3f86', fogC: '#a86a9a', sunC: '#ffe0e8', aurora: 0 }, sea: ['#5a3a7c', '#a8588c'] },
  { n: 'ふたつ島', p: (x, z) => { const q = Math.min(Math.hypot(x + 5, z) / 4.4, Math.hypot(x - 5, z) / 4.4); return Math.abs(x) < 2.4 && Math.abs(z) < 1 ? Math.min(q, .55) : q; }, ev: { top: '#3f8fe0', mid: '#cfeaff', bot: '#8fc2e8', fogC: '#b9dcf2', sunC: '#fffaf0', sunK: 1, stars: 0, aurora: 0 }, sea: ['#1c8abf', '#45bfe0'] },
  { n: '十字路', p: (x, z) => Math.min(Math.max(Math.abs(x) / RX, Math.abs(z) / 2.2), Math.max(Math.abs(z) / RZ, Math.abs(x) / 3)), ev: { top: '#101a3c', mid: '#3a6a8a', bot: '#1a3a5a', aurora: 1 }, sea: ['#0c3a4c', '#1a7078'] },
  { n: 'くねくね道', p: (x, z) => Math.max(Math.abs(z - 3 * Math.sin(x * .6)) / 2.5, Math.abs(x) / 9.8), ev: { top: '#3a2a7a', mid: '#ffb48a', bot: '#7a5a9a', fogC: '#d89a9a', sunC: '#ffe6cc', stars: .2, aurora: 0 }, sea: ['#a85a6a', '#e08a78'] },
  { n: 'たいこ島', p: el, bm: [[0, 0, .85], [-4.6, -1.6, .85], [4.6, 1.6, .85], [-3.4, 3, .85], [3.4, -3, .85]], sp: [[-7, 1.4], [7, -1.4], [-.8, 4], [.8, -4]] }
];
class Ice extends TW.Game {
  init() {
    this.env = { sun: [.4, .75, .5], sunC: '#e8f4ff', sunK: .85, sky: '#9ccbff', skyK: .62, gnd: '#5f8fd6', gndK: .42, fog: [34, 80], fogC: '#4f86bd', top: '#0d1c4a', mid: '#4a8fc4', bot: '#1d4f80', stars: .9, aurora: 1, sh: [0, 0, 0, 12.5] }; Object.assign(this.env, this.map.ev); this.bq = [];
    this.pitch = 48; this.snap = 3; this.camPts = [[-RX, 0, 0], [RX, 0, 0], [0, 0, RZ + .3], [0, .8, -RZ - .4], [-RX * .75, 0, RZ * .8], [RX * .75, 0, RZ * .8]];
    this.tiles = []; for (let q = -8; q <= 8; q++) for (let r = -6; r <= 6; r++) { const x = 1.5 * HS * q, z = Math.sqrt(3) * HS * (r + (q & 1) * .5); const p = this.map.p(x, z); if (p < 1) this.tiles.push({ x, z, p, y: 0, f: 0 }); }
    Object.assign(this.W, { r: 0, rt: 0, al: this.slots.reduce((a, s) => (a[s] = 1, a), [0, 0, 0, 0]), or: [], ph: 0, pt: 0 }); this.rn = -1; this.balls = []; this.setRound();
    const sea = this.map.sea || ['#0e4a80', '#1a72ab']; this.st = R.makeStatic(() => { R.noShadow(1); R.at('plane', 0, -1.15, 0, 150, 1, 150, sea[0], { p: 7, c2: sea[1], s: .55 }); R.noShadow(0); const I = [[-13, -7, 2.6], [13.5, -6, 3], [-15, 3, 2], [15.5, 4, 2.2], [-6, -12, 3.4], [7, -13, 3], [0, -17, 4.4], [-20, -12, 5], [20, -14, 5.4]]; I.forEach(([x, z, s], i) => { R.save(); R.move(x, -1.4, z); R.ry(i * 1.3); R.at('rock', 0, 0, 0, s, s * .75, s * .8, '#eaf7ff', { p: 4, c2: '#b9e0f7', s: .5 }); R.at('rock', s * .5, s * .1, s * .2, s * .5, s * .7, s * .45, '#d3edfb'); R.restore(); }); });
    this.pg = [[-13, .75, -5.6, .5], [-12.2, .55, -6.9, .8], [13, .9, -4.4, -.6], [14.4, .8, -5.6, -.5], [-5.4, 1.2, -11, .2], [7.6, 1, -12, -.2]];
  }
  setRound() {
    const W = this.W; if (this.rn === W.r) return; this.rn = W.r; const rnd = U.rng(this.cfg.seed + W.r * 977); this.tiles.forEach(t => { t.f = 5.5 + (1 - t.p) * 33 + rnd() * 6; t.y = 0; t.s = 0; }); this.balls = [];
    const P = this.map.sp || this.team ? this.map.sp && !this.team ? this.map.sp : [[-4.6, -1.3], [-4.6, 1.3], [4.6, -1.3], [4.6, 1.3]] : [[-4.6, -2.4], [4.6, -2.4], [-4.6, 2.4], [4.6, 2.4]]; const c = [0, 0];
    for (const s of this.slots) { const a = this.A[s], k = this.team ? this.cfg.tm[s] * 2 + c[this.cfg.tm[s]]++ : (s + W.r) % 4, p = this.spot(P[k]); if (!a.mine && this.gotW) { a.st = 0; continue; } Object.assign(a, { x: p[0], z: p[1], y: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, st: 0, dc: 0, dt: 0, br: 0, bc: 0, rx: 0, rz: 0, dir: Math.atan2(-p[0], -p[1]) }); a.vdir = a.dir; a.ex = a.ey = a.ez = 0; }
  }
  onW(o, w) { if (w.r !== this.rn) this.setRound(); }
  /* いちばん近い、しばらく落ちない氷の上 */
  spot(q) { let b = this.tiles[0], bd = 1e9; for (const t of this.tiles) { if (t.p > .76 || (this.map.bm || []).some(m => Math.hypot(m[0] - t.x, m[1] - t.z) < 1.75)) continue; const d = Math.hypot(t.x - q[0], t.z - q[1]); if (d < bd) { bd = d; b = t; } } return bd < .7 ? q : [b.x, b.z]; }
  rtime() { return this.simT - this.W.rt; }
  live() { return super.live() && this.W.ph === 0 && this.simT >= this.W.rt; }
  tileAt(x, z) { let b = null, bd = 9; for (const t of this.tiles) { const d = (t.x - x) * (t.x - x) + (t.z - z) * (t.z - z); if (d < bd) { bd = d; b = t; } } return bd < HS * HS * 1.05 ? b : null; }
  safe(x, z, rt) { const t = this.tileAt(x, z); return !!t && t.f > rt; }
  step(a, inp, h, live) {
    if (a.st === 1) { a.vy -= 16 * h; a.y += a.vy * h; a.x += a.vx * h * .5; a.z += a.vz * h * .5; if (a.y < -1.3) { a.st = 2; a.y = -1.05; const k = 1.22 / Math.max(.3, Math.hypot(a.x / RX, a.z / RZ)); a.x = U.clamp(a.x * k, -RX - 1.6, RX + 1.6); a.z = U.clamp(a.z * k, -RZ - 1.3, RZ + 1.1); a.vx = a.vz = a.vy = a.wx = a.wz = 0; a.rx = 0; a.rz = 0; a.dc = 1.5; this.emit(a.s, 'ou'); } return; }
    if (a.dc > 0) a.dc -= h; if (a.dt > 0) a.dt -= h; if (a.bc > 0) a.bc -= h;
    if (a.st === 2) { a.rx = U.clamp(a.rx + inp.x * 8.5 * h, -RX, RX); a.rz = U.clamp(a.rz - inp.y * 8.5 * h, -RZ, RZ); a.dir = Math.atan2(a.rx - a.x, a.rz - a.z); if (inp.ap && a.dc <= 0 && live) { a.dc = 2.3; this.emit(a.s, 'sb', U.q(a.rx), U.q(a.rz), U.q(a.x), U.q(a.z)); } return; }
    let ix = inp.x, iz = -inp.y, m = Math.hypot(ix, iz); if (m > 1) { ix /= m; iz /= m; m = 1; }
    if (inp.bp && a.bc <= 0) { a.br = 1.1; a.bc = 2.6; this.emit(a.s, 'br'); } if (a.br > 0) a.br -= h; const brace = a.br > 0;
    if (inp.ap && a.dc <= 0 && live && !brace) { const u = m > .2 ? ix / m : Math.sin(a.dir), v = m > .2 ? iz / m : Math.cos(a.dir); a.wx = a.wx * .35 + u * 9.2; a.wz = a.wz * .35 + v * 9.2; a.dc = 1.5; a.dt = .42; this.emit(a.s, 'da'); }
    const ac = brace || !live ? 0 : 8.6, dr = brace ? 5.5 : .95; a.wx += ix * ac * h; a.wz += iz * ac * h; const k = Math.exp(-dr * h); a.wx *= k; a.wz *= k;
    const mt = this.mate(a.s), b = mt !== undefined && this.A[mt]; if (b && b.st === 0) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > 2.7) { const u = dx / d, v = dz / d, rv = (b.vx - a.wx) * u + (b.vz - a.wz) * v, f = Math.min(34, (d - 2.7) * 15) + rv * 2.2; a.wx += u * f * h; a.wz += v * f * h; } }
    a.vx = a.wx; a.vz = a.wz; a.x += a.vx * h; a.z += a.vz * h; if (m > .15) a.dir = U.angDamp(a.dir, Math.atan2(ix, iz), 13, h);
    if (this.map.bm) { const i = K.bump(this.map.bm.filter(b => this.safe(b[0], b[1], this.rtime())), a, .6, 'wx', 'wz', 4.2); if (i >= 0) { a.vx = a.wx; a.vz = a.wz; this.emit(a.s, 'bb', U.q(a.x), U.q(a.z)); } }
    if (this.rtime() > 0 && this.W.ph === 0 && !this.safe(a.x, a.z, this.rtime())) { a.st = 1; a.vy = 1.2; this.emit(a.s, 'fl'); }
  }
  local(h) {
    /* ぶつかり合い: 自分の端末で動かしているキャラだけ跳ね返す */
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      const a = this.A[i], b = this.A[j]; if (!a || !b || a.st || b.st || (!a.mine && !b.mine)) continue; let nx = a.x - b.x, nz = a.z - b.z; const d = Math.hypot(nx, nz) || .01, m = 1.26; if (d >= m) continue; nx /= d; nz /= d; const ov = m - d; if (a.mine) { a.x += nx * ov * (b.mine ? .5 : .7); a.z += nz * ov * (b.mine ? .5 : .7); } if (b.mine) { b.x -= nx * ov * (a.mine ? .5 : .7); b.z -= nz * ov * (a.mine ? .5 : .7); }
      const vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (vn < -.2) { const ad = a.dt > 0, bd = b.dt > 0, f = (me, me2, br) => (-vn * (me2 && !me ? 1.42 : me && !me2 ? .5 : .98) + (me2 ? 1.6 : 0)) * (br > 0 ? .3 : 1); const ja = f(ad, bd, a.br), jb = f(bd, ad, b.br); if (a.mine) { a.wx += nx * ja; a.wz += nz * ja; a.vx = a.wx; a.vz = a.wz; } if (b.mine) { b.wx -= nx * jb; b.wz -= nz * jb; b.vx = b.wx; b.vz = b.wz; } const p = -vn; if (p > 1.4) { FX.hit((a.x + b.x) / 2, .8, (a.z + b.z) / 2, ad || bd ? '#ffd34d' : '#ffffff'); A.play(ad || bd ? 'bonk' : 'hit'); if (ad || bd) R.shake(.12); } }
    }
    for (let i = this.balls.length - 1; i >= 0; i--) { const q = this.balls[i]; q.t += h; if (q.t >= .78) { this.balls.splice(i, 1); FX.burst(q.x, .2, q.z, 14, { col: '#ffffff', sp: 4.5, s: .22, up: 2, life: .45 }); FX.ring(q.x, 0, q.z, 1.7, '#ffffff'); A.play('punch'); for (const a of this.A) if (a && a.mine && a.st === 0) { const dx = a.x - q.x, dz = a.z - q.z, d = Math.hypot(dx, dz); if (d < 1.75) { const p = 5.2 * (1 - d / 2.4) * (a.br > 0 ? .3 : 1); a.wx += dx / (d || 1) * p; a.wz += dz / (d || 1) * p; } } } }
  }
  on_da(s, _, loc) { const a = this.A[s]; if (!loc) a.dt = .42; A.play('dash'); for (let i = 0; i < 5; i++) FX.dust(a.x, 0, a.z, '#ffffff'); }
  on_br(s, _, loc) { const a = this.A[s]; if (!loc) a.br = 1.1; FX.ring(a.x, 0, a.z, .9, '#7fd4ff', .3); }
  on_bb(s, [x, z]) { A.play('taiko'); FX.hit(x, .7, z, '#ffd34d'); const m = this.map.bm; let b = 0, bd = 9; m.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; b = i; } }); this.bq[b] = .3; }
  on_fl(s) { A.play('drop'); }
  on_sb(s, [x, z, fx, fz]) { this.balls.push({ x, z, fx, fz, t: 0, s }); A.play('whoosh'); }
  on_ou(s) { const a = this.A[s]; FX.splash(a.x, -1.05, a.z); A.play('splash'); H.log(this.nm(s) + ' がドボン！', this.col(s)); if (this.isMe(s)) H.banner('雪玉で じゃましよう！', 'sub', 2200); if (this.host && this.W.ph === 0 && this.W.al[s]) { this.W.al[s] = 0; this.W.or.push(s); } }
  hostStep(h) {
    const W = this.W; if (W.ph === 0) {
      const al = this.slots.filter(s => W.al[s]), g = new Set(al.map(s => this.team ? this.cfg.tm[s] : s)); if (this.rtime() < .6) return;
      for (const s of al) if (this.A[s].st === 2) { W.al[s] = 0; W.or.push(s); }
      if (g.size <= 1) { W.ph = 1; W.pt = U.q(this.simT); if (this.team) { const t = g.size ? [...g][0] : -1; if (t >= 0) this.slots.forEach(s => { if (this.cfg.tm[s] === t) W.sc[s]++; }); this.hemit('re', t); } else { const ord = al.concat(W.or.slice().reverse()); ord.forEach((s, i) => { W.sc[s] += Math.max(0, ord.length - 1 - i); }); this.hemit('re', ord.length ? ord[0] : -1); } }
    } else if (this.simT > W.pt + 3) { const T = [0, 0]; if (this.team) this.slots.forEach(s => { T[this.cfg.tm[s]] += W.sc[s] / 2; }); if (W.r >= ROUNDS - 1 || T[0] >= 2 || T[1] >= 2) { this.finish(); return; } W.r++; W.rt = U.q(this.simT + 1.6); W.al = this.slots.reduce((a, s) => (a[s] = 1, a), [0, 0, 0, 0]); W.or = []; W.ph = 0; this.setRound(); this.hemit('rd', W.r); }
  }
  fixed(h) { super.fixed(h); if (this.host && !this.W.ov && this.simT >= 0 && !this.live()) this.hostStep(h); }
  hon_re([w]) { if (w < 0) H.banner('引き分け', '', 1800); else H.banner(this.team ? TW.TEAMN[w] + 'のポイント！' : this.nm(w) + ' が生きのこり！', 'good', 2000); A.play('big'); }
  hon_rd([r]) { H.banner('第' + (r + 1) + '回戦', '', 1300); A.play('taiko'); }
  bot(a, b, h) {
    const rt = this.rtime(), lv = this.lv, foes = this.foes(a.s).filter(s => this.A[s].st === 0); b.t = (b.t === undefined ? 1 : b.t) - h;
    if (a.st === 2) { if (b.t < 0 && foes.length) { b.t = U.rr(2.4, 4.6 - lv); const f = this.A[U.pick(foes)]; a.rx = f.x + f.vx * .7 + U.rr(-1, 1) * (1.6 - lv * .6); a.rz = f.z + f.vz * .7 + U.rr(-1, 1) * (1.6 - lv * .6); return { ap: true }; } return {}; }
    if (a.st) return {}; const px = a.x + a.vx * .75, pz = a.z + a.vz * .75; let tx = 0, tz = 0, urgent = false;
    if (!this.safe(px, pz, rt + 1.3) || !this.safe(a.x, a.z, rt + 2)) { let bs = -1e9; for (const t of this.tiles) { const rem = t.f - rt; if (rem < 2) continue; const v = Math.min(rem, 9) - Math.hypot(t.x - a.x, t.z - a.z) * 1.6; if (v > bs) { bs = v; tx = t.x; tz = t.z; } } urgent = true; }
    else { const n = this.near(a, foes); if (n) { const f = n.o, l = Math.hypot(f.x, f.z) || 1, back = n.d > 2.2 && Math.hypot(a.x, a.z) > l ? 1.7 : 0; tx = f.x + f.vx * .25 - f.x / l * back; tz = f.z + f.vz * .25 - f.z / l * back; const u = (f.x - a.x) / n.d, v = (f.z - a.z) / n.d, al = Math.sin(a.dir) * u + Math.cos(a.dir) * v, e = Math.min(n.d + 1.6, 3.6); if (n.d < 3.4 && al > .88 && a.dc <= 0 && b.t < 0 && this.safe(a.x + u * e, a.z + v * e, rt + 1)) { b.t = U.rr(.5, 2.4 - lv * .8); return { x: u, y: -v, ap: true }; } if (f.dt > 0 && n.d < 2.6 && lv > 0 && a.bc <= 0 && Math.random() < .05 * lv) return { bp: true }; } }
    let ux = (tx - a.x) * 1.5 - a.vx * (urgent ? 1.5 : .75), uz = (tz - a.z) * 1.5 - a.vz * (urgent ? 1.5 : .75); const l = Math.hypot(ux, uz) || 1, k = Math.min(1, l) * (lv === 0 ? .72 : 1); return { x: ux / l * k, y: -uz / l * k };
  }
  packX(a) { return [a.st || 0, (a.dt > 0 ? 1 : 0) | (a.br > 0 ? 2 : 0), U.q(a.rx || 0), U.q(a.rz || 0)]; }
  unpackX(a, r, i) { a.st = r[i]; a.dt = r[i + 1] & 1 ? .1 : 0; a.br = r[i + 1] & 2 ? .1 : 0; a.rx = r[i + 2]; a.rz = r[i + 3]; }
  draw(dt) {
    R.drawStatic(this.st); const rt = this.W.ph === 0 ? this.rtime() : this.W.pt - this.W.rt, t = R.t; this.snd = (this.snd || 0) - dt;
    for (const q of this.tiles) { const rem = q.f - rt; let y = 0, x = q.x, c = '#eaf8ff', c2 = '#bde5fa', z = q.z; if (rem < WARN && rem > 0) { const k = 1 - rem / WARN; x += Math.sin(t * 60 + q.x * 9) * .035 * (.4 + k); y = -.05 * k; c = R.mix('#eaf8ff', '#ff9c92', .3 + .55 * k * (Math.sin(t * 16) * .3 + .7)); c2 = '#e87a78'; if (!q.w) { q.w = 1; if (this.snd < 0) { this.snd = .22; A.play('crack'); } } } else if (rem <= 0) { y = -Math.min(4, 3.2 * rem * rem + .25); if (q.w === 1 || !q.w) { q.w = 2; for (let i = 0; i < 3; i++) FX.dust(q.x, -.9, q.z, '#ffffff'); } if (y < -2.4) continue; c = '#a9d8f0'; } else q.w = 0; R.at('hex', x, y - .34, z, HS * .965, .34, HS * .965, c, { p: 4, c2, s: 1.2, g: .5 }); R.at('hex', x, y - .72, z, HS * .9, .4, HS * .9, '#7fc4ea'); }
    if (this.map.bm) this.map.bm.forEach((b, i) => { const q = this.tileAt(b[0], b[1]), rem = q ? q.f - rt : -9, y = rem > 0 ? 0 : -Math.min(4, 3.2 * rem * rem + .25); this.bq[i] = Math.max(0, (this.bq[i] || 0) - dt); if (y > -2.4) Mo.taiko(b[0], y - .05, b[1], 1.75 + this.bq[i] * .5, i, this.bq[i] * 3); });
    for (const [x, y, z, r] of this.pg) Mo.penguin(x, y + Math.abs(Math.sin(t * 4 + x)) * .12, z, r, 1.35, Math.sin(t * 8 + x) * .4);
    if (Math.random() < dt * 26) FX.add({ x: U.rr(-14, 14), y: 9, z: U.rr(-9, 7), vx: U.rr(-.6, .6), vy: -1.7, vz: 0, life: 5, s0: .07, s1: .07, col: '#ffffff', k: 1, a: .8 });
    if (this.team) for (const tm of [0, 1]) { const m = this.slots.filter(s => this.cfg.tm[s] === tm).map(s => this.A[s]); if (m.length === 2 && m[0].st === 0 && m[1].st === 0) { const d = Math.hypot(m[0].x - m[1].x, m[0].z - m[1].z), sag = Math.max(0, 2.7 - d) * .32, c = d > 3.4 ? '#ff8a5c' : '#ffe08a'; let p = null; for (let i = 0; i <= 8; i++) { const f = i / 8, x = U.lerp(m[0].x, m[1].x, f), z = U.lerp(m[0].z, m[1].z, f), y = .55 - Math.sin(f * Math.PI) * sag; if (p) R.limb(p[0], p[1], p[2], x, y, z, .055, c, { e: .3, r: 0 }, 'cyll'); p = [x, y, z]; } } }
    for (const s of this.slots) { const a = this.A[s]; if (a.st === 0) { this.ringOf(a, 0, .7); this.animal(a, { s: 1.14, push: a.dt > 0 ? 1 : 0, sq: a.br > 0 ? .84 : 1, eye: a.br > 0 ? 'c' : undefined }); if (a.dt > 0 && Math.random() < .6) FX.dust(a.x, 0, a.z, '#ffffff'); this.tag(a, 2.2); }
      else if (a.st === 1) { this.animal(a, { s: 1.14, air: 1, eye: 'w', mouth: 'o' }); }
      else { const y = -1.02 + Math.sin(t * 2 + s) * .06; R.at('torus', a.x, y + .1, a.z, .52, .62, .52, '#ffffff', { p: 13, c2: this.col(s), s: 6 }); this.animal(a, { y: y - .38, mv: 0, push: a.dc > 2 ? 1 : 0 }); H.tag(s, a.x, y + 1.5, a.z, this.nm(s), this.col(s), this.isMe(s)); if (this.isMe(s)) { const c = this.col(s); R.at('ring', a.rx, .05, a.rz, 1.1, 1, 1.1, c, { a: a.dc > 0 ? .4 : .95, e: 1, r: 0 }); R.at('ring', a.rx, .05, a.rz, .4, 1, .4, '#ffffff', { a: a.dc > 0 ? .4 : .95, e: 1, r: 0 }); } } }
    for (const q of this.balls) { const f = q.t / .78, x = U.lerp(q.fx, q.x, f), z = U.lerp(q.fz, q.z, f), y = -.4 + Math.sin(f * Math.PI) * 4 + f * .5; R.at('sphl', x, y, z, .3, .3, .3, '#ffffff'); R.at('disc', q.x, .04, q.z, .5 + f * .7, 1, .5 + f * .7, '#24507a', { a: .32, r: 0 }); }
  }
  scSub(s) { return this.A[s].st ? '雪玉' : ''; }
  hud() { this.timerTxt = '第' + (this.W.r + 1) + '回戦'; const me = this.A[this.me]; if (me && me.st !== this.pst && this.isMe(this.me)) { this.pst = me.st; TW.Input.set('stick', me.st === 2 ? '雪玉' : 'ダッシュ', me.st === 2 ? null : 'ふんばる'); } }
}
TW.def({ id: 'ice', n: 'つるつる氷ずもう', sub: '割れる氷の上で押し合い', cols: ['#3aa6e8', '#ffffff'], orient: 'land', dur: 400, bgm: 'action', mapd: MAPS, cls: Ice, score: v => v + '点',
  rule: t => t ? ['すべる氷の上で敵チームを海へ落とす。氷はどんどん割れていく', '味方とは <b>ゴムひも</b> でつながっている。引っぱって助けたり、振り回してぶつけたり', '敵を2人とも落とせばポイント。3回勝負'] : ['すべる氷の上で相手を海へ落とす。氷は外側からどんどん割れていく', '赤くなった氷はもうすぐ落ちる合図', '落ちても終わりじゃない。海から <b>雪玉</b> を投げてじゃまできる。3回勝負'],
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', 'すべる'], [m ? 'A' : 'スペース', '体当たりダッシュ', 'A'], [m ? 'B' : 'K', 'ふんばる(飛ばされにくい)', 'B']], pad: () => ['stick', 'ダッシュ', 'ふんばる'] });
})();
