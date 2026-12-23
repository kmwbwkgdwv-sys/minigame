/* 重力スイッチ — だれかが押すと全員さかさま。からくり屋敷で小判集め */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A } = TW;
const HX = 12.2, HY = 10.6, GR = 27, NP = 10, PW = HX * 2 / NP, PH = 8.2, HH = .62, HWD = .36;
const P = (x0, x1, y0, y1) => ({ x0, x1, y0, y1 }), sym = L => { const o = []; for (const q of L) { o.push(q); const m = P(-q.x1, -q.x0, HY - q.y1, HY - q.y0); if (!L.concat(o).some(k => Math.abs(k.x0 - m.x0) < .01 && Math.abs(k.y0 - m.y0) < .01)) o.push(m); } return o; };
/* bl: 足場 / gr: 重力の強さ / wood・pane・flo・plt・cap: かべ・障子・床・足場・ふちの色 */
const MAPS = [
  { n: 'からくり屋敷', bl: [{ x0: -2.9, x1: 2.9, y0: 4.7, y1: 5.9 }, { x0: -9.7, x1: -5.5, y0: 2.75, y1: 3.35 }, { x0: 5.5, x1: 9.7, y0: 2.75, y1: 3.35 }, { x0: -9.7, x1: -5.5, y0: 7.25, y1: 7.85 }, { x0: 5.5, x1: 9.7, y0: 7.25, y1: 7.85 }] },
  { n: '段ちがい城', bl: sym([P(-10.4, -6.8, 2.3, 2.9), P(-10.4, -6.8, 7.7, 8.3), P(-5.6, -1.9, 4.05, 4.65), P(-1.1, 1.1, 5, 5.6)]), wood: ['#4a4a72', '#3c3c60'], pane: '#cfe0ff', flo: ['#6a78a8', '#3a4470'], plt: ['#8a90c0', '#757bac'], cap: '#ffc21a', ev: { gnd: '#8aa0ff', sky: '#a0b0f0' } },
  { n: '柱の間', bl: [P(-7, -6.2, 3, 7.6), P(6.2, 7, 3, 7.6), P(-2.3, 2.3, 2.7, 3.3), P(-2.3, 2.3, 7.3, 7.9), P(-11, -8.9, 5, 5.6), P(8.9, 11, 5, 5.6)], wood: ['#5a3a56', '#4a2e48'], pane: '#ffd6c4', flo: ['#c87a6a', '#6a2e3a'], plt: ['#b8566a', '#9c4458'], cap: '#fff0d8', ev: { gnd: '#ff9a9a' } },
  { n: '宇宙ステーション', gr: 13.5, bl: sym([P(-9.6, -7.2, 3, 3.5), P(-9.6, -7.2, 7.1, 7.6), P(-4.7, -2.3, 2.1, 2.6), P(-4.7, -2.3, 8, 8.5), P(-1.7, 1.7, 5, 5.6)]), wood: ['#4a5088', '#3c4274', 9], pane: '#1a1a4a', flo: ['#6a74b0', '#525c98', 9], plt: ['#8a96d8', '#7480c4', 9], cap: '#4be0ff', sp: 1, ev: { sunC: '#dfe6ff', gnd: '#7a8aff', sky: '#8a9aff' } },
  { n: '大黒柱の部屋', bl: [P(-1.9, 1.9, 3.1, 7.5), P(-8.9, -5.2, 5, 5.6), P(5.2, 8.9, 5, 5.6), P(-4.4, -3, 2, 2.5), P(3, 4.4, 8.1, 8.6)], wood: ['#5f7a4a', '#4f683c'], pane: '#f4ffd8', flo: ['#a8b86a', '#4a6a3a'], plt: ['#b58a4a', '#9c743a'], cap: '#35c46a', ev: { gnd: '#c8e07a' } }
];
class Grav extends TW.Game {
  init() {
    this.env = { sun: [.25, .55, .9], sunC: '#fff0d2', sunK: .95, sky: '#b9a6e8', skyK: .55, gnd: '#ffb072', gndK: .5, fog: [60, 120], fogC: '#2b2250', top: '#2b2250', mid: '#4a3a78', bot: '#2b2250', sh: [0, 5.3, 0, 13.5] }; const M = this.map; Object.assign(this.env, M.ev); this.GR = M.gr || GR;
    this.cam0 = null; this.fov = 30; this.pitch = 3; this.mt = .13; this.mb = .02; this.camPts = [[-HX - .3, -.3, 0], [HX + .3, -.3, 0], [-HX - .3, HY + .3, 0], [HX + .3, HY + .3, 0]]; this.snap = 4;
    Object.assign(this.W, { g: 1, gt: -9, gs: -1, c: [], ci: 0, ct: 0 }); this.G = 1; this.pt = -9; this.roll = 0; this.ln = Array.from({ length: 5 }, (_, i) => ({ x: -9.6 + i * 4.8, a: 0, v: 0 })); this.got = {};
    this.cp = []; for (let i = 0; i < 11; i++) for (const y of [.95, 4.05, 6.6, HY - .95]) { const x = -11 + i * 2.2; if (!this.map.bl.some(b => x > b.x0 - .7 && x < b.x1 + .7 && y > b.y0 - .75 && y < b.y1 + .75)) this.cp.push([U.q(x), y]); }
    const top = x => { let y = 0; for (const b of M.bl) if (x > b.x0 && x < b.x1 && b.y1 < 5) y = Math.max(y, b.y1); return y; }; const P = [-10.4, 10.4, -7.6, 7.6]; this.slots.forEach(s => { const a = this.A[s]; const k = this.team ? this.cfg.tm[s] + this.ix[s] * 2 : s; Object.assign(a, { x: P[k], y: top(P[k]) + HH, z: 0, vy: 0, fc: 0, inv: 0, gr: 0, rl: 0, cy: 0 }); a.dir = P[k] < 0 ? 1.2 : -1.2; a.vdir = a.dir; });
    const wd = M.wood || ['#8a5a3c', '#744a30'], fl = M.flo || ['#b8c77a', '#3f5a3a'], pt = M.plt || ['#c0703a', '#a45c2e'];
    this.st = R.makeStatic(() => {
      R.at('box', 0, HY / 2, -1.75, HX * 2 + 1.2, HY + 1.2, .3, wd[0], { p: wd[2] || 5, c2: wd[1], s: wd[2] ? .5 : 1.1 });
      for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const x = -9.76 + i * 4.88, y = 2.9 + j * 4.8; R.at('rbox', x, y, -1.56, 3.9, 3.7, .1, R.mul(wd[0], .7)); R.at('box', x, y, -1.5, 3.6, 3.4, .06, M.pane || '#ffeec9', { e: M.sp ? .1 : .55 }); if (M.sp) { const r = U.rng(i * 7 + j + 3); for (let k = 0; k < 16; k++) R.at('sphs', x + r.range(-1.7, 1.7), y + r.range(-1.6, 1.6), -1.46, .035, .035, .02, '#ffffff', { e: 1, r: 0 }); if ((i + j) % 3 === 0) R.at('sph', x + .5, y + .3, -1.5, .75, .75, .12, ['#ffb36b', '#7fd0ff', '#d59bff'][i % 3], { p: 4, c2: '#c86a5a', s: 1.4 }); continue; } for (let k = 1; k < 4; k++) R.at('box', x - 1.8 + k * .9, y, -1.45, .06, 3.4, .04, '#7a5034'); for (let k = 1; k < 4; k++) R.at('box', x, y - 1.7 + k * .85, -1.45, 3.6, .06, .04, '#7a5034'); }
      R.at('box', 0, -.45, .1, HX * 2 + 1.6, .9, 3.4, fl[0], { p: fl[2] || 17, c2: fl[1], s: .55 }); R.at('box', 0, HY + .45, .1, HX * 2 + 1.6, .9, 3.4, fl[0], { p: fl[2] || 17, c2: fl[1], s: .55 });
      for (const k of [-1, 1]) { R.at('box', k * (HX + .4), HY / 2, .1, .8, HY + 1.8, 3.4, R.mul(wd[0], .82), { p: wd[2] || 5, c2: R.mul(wd[1], .82), s: 1.4 }); for (const y of [.02, HY - .02]) R.at('box', 0, y, 1.78, HX * 2 + 1.6, .26, .12, R.mul(wd[0], .68)); }
      for (const b of this.map.bl) { const w = b.x1 - b.x0, h = b.y1 - b.y0, x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2; R.at('rbox', x, y, 0, w, h, 2.2, pt[0], { p: pt[2] || 5, c2: pt[1], s: pt[2] ? 1 : 1.7 }); for (const k of [-1, 1]) R.at('rbox', x + k * (w / 2 - .2), y, 0, .24, h + .14, 2.34, M.cap || '#e5352d', M.sp ? { e: .6 } : undefined); }
    });
  }
  panels(p) { const r = U.rng(this.cfg.seed + p * 131), k = Math.min(4, 2 + Math.floor(p / 2)), pk = () => r.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, k); return [pk(), pk()]; }
  /* 0=なし 1=予告 2=出ている */
  spike(T) { if (T < 3) return { on: 0 }; const u = T - 3, p = Math.floor(u / PH), f = u - p * PH; if (this.pp !== p) { this.pp = p; this.ps = this.panels(p); } return { on: f < 1.7 ? 1 : f < PH - .5 ? 2 : 0, f, s: this.ps }; }
  danger(x, side, T) { const s = this.spike(T); return s.on && s.s[side].includes(Math.floor((x + HX) / PW)) ? s.on : 0; }
  step(a, inp, h, live) {
    a.fc -= h; a.inv -= h; if (a.stun > 0) a.stun -= h; const G = this.G, st = a.stun > 0, ix = st || !live ? 0 : Math.abs(inp.x) > .2 ? U.clamp(inp.x * 1.25, -1, 1) : 0;
    a.vx = U.damp(a.vx, ix * 5.9, a.gr ? 15 : 8, h); a.cy = a.gr ? .09 : (a.cy || 0) - h; if (inp.bp) a.jb = .12; else a.jb = (a.jb || 0) - h; if (a.jb > 0 && a.cy > 0 && !st && live) { a.vy = 10.6 * G; a.cy = 0; a.jb = 0; a.gr = 0; this.emit(a.s, 'ju'); }
    if (inp.ap && a.fc <= 0 && !st && live) { a.fc = 2.4; if (this.simT > this.W.gt + .75) { this.G = -this.G; this.pt = this.simT + .55; } this.emit(a.s, 'fl'); }
    a.vy = U.clamp(a.vy - this.GR * this.G * h, -15, 15); a.x += a.vx * h; for (const b of this.map.bl) if (a.y + HH > b.y0 + .02 && a.y - HH < b.y1 - .02 && a.x + HWD > b.x0 && a.x - HWD < b.x1) { a.x = a.vx > 0 ? b.x0 - HWD : a.vx < 0 ? b.x1 + HWD : (a.x < (b.x0 + b.x1) / 2 ? b.x0 - HWD : b.x1 + HWD); a.vx = 0; } a.x = U.clamp(a.x, -HX + HWD, HX - HWD);
    a.gr = 0; a.y += a.vy * h; for (const b of this.map.bl) if (a.x + HWD > b.x0 + .02 && a.x - HWD < b.x1 - .02 && a.y + HH > b.y0 && a.y - HH < b.y1) { if (a.vy < 0) { a.y = b.y1 + HH; if (this.G > 0) a.gr = 1; } else { a.y = b.y0 - HH; if (this.G < 0) a.gr = 1; } a.vy = 0; }
    if (a.y < HH) { a.y = HH; if (this.G > 0) a.gr = 1; a.vy = 0; } if (a.y > HY - HH) { a.y = HY - HH; if (this.G < 0) a.gr = 1; a.vy = 0; } if (Math.abs(a.vx) > .6) a.dir = a.vx > 0 ? 1.35 : -1.35;
    for (const s of this.slots) { const o = this.A[s]; if (o === a) continue; const dx = a.x - o.x, dy = (a.y - o.y) * this.G; if (Math.abs(dx) < .72 && Math.abs(dy) < 1.15) { if (dy > .45 && a.vy * this.G < -2 && live && !this.same(s, a.s) && (a.sc || 0) < this.simT) { a.sc = this.simT + .5; a.vy = 9 * this.G; this.emit(a.s, 'st', s); } else if (dy < .8) a.x += Math.sign(dx || (a.s - s)) * Math.min(.05, (.72 - Math.abs(dx)) * .5); } }
    if (live && a.inv <= 0) for (const sd of [0, 1]) { const sy = sd ? HY : 0; if (Math.abs(a.y - sy) < HH + .42 && this.danger(a.x, sd, this.simT) === 2) { a.inv = 1.9; a.stun = .45; a.vy = (sd ? -1 : 1) * 10; this.emit(a.s, 'sk'); break; } }
  }
  on_ju(s) { A.play('jump'); const a = this.A[s]; FX.dust(a.x, a.y - HH * this.G, 0); }
  on_fl(s) { if (this.host && !this.W.ov) { const W = this.W; if (this.simT > W.gt + .65) { W.g = -W.g; W.gt = U.q(this.simT); W.gs = s; this.hemit('gf', s, W.g); } } }
  on_st(s, [v]) { const o = this.A[v], a = this.A[s]; FX.hit(o.x, o.y + .6 * this.G, .4); A.play('bonk'); if (o.mine) { o.stun = .75; o.vx = 0; } o.sq = .55; if (this.host && !this.W.ov) { if (this.W.sc[v] > 0) { this.W.sc[v]--; this.add(s, 2); } else this.add(s, 1); this.hemit('fm', s, v); } void a; }
  on_sk(s) { const a = this.A[s]; FX.burst(a.x, a.y, .4, 10, { col: '#ffcf4a', sp: 5, s: .18, k: 1 }); A.play('bad'); R.shake(.15); if (this.isMe(s)) { H.banner('いたっ！', 'bad sub', 700); H.vib(90); } if (this.host && !this.W.ov) { const n = Math.min(3, this.W.sc[s]); this.W.sc[s] -= n; for (let i = 0; i < n; i++) this.coin(0, a.x); } }
  hon_fm([s, v]) { const a = this.A[s]; FX.pop(a.x, a.y + .9, 0, 'ふんだ！', '#ffc21a', .9); void v; }
  hon_gf([s, g]) { A.play('flip'); H.banner(this.nm(s) + ' が ひっくり返した！', 'sub', 900); this.sweep = .5; this.ln.forEach(l => { l.v += U.rr(-6, 6); }); R.shake(.12); for (let i = 0; i < 26; i++) FX.add({ x: U.rr(-HX, HX), y: g > 0 ? U.rr(5, HY) : U.rr(0, 5), z: -1, vy: -g * 13, life: .45, s0: .28, s1: .28, asp: .18, k: 6, col: g > 0 ? '#9ad8ff' : '#ff9ac8', add: 1, a: .8 }); }
  hon_cg([s, id, b]) { const a = this.A[s]; if (this.isMe(s)) { FX.pop(a.x, a.y + .9, 0, b ? '+5' : '+1', '#ffc21a', b ? 1.4 : .9); A.play(b ? 'big' : 'coin'); } }
  onW(o, w) { if (this.simT > this.pt) this.G = w.g; else if (w.g === this.G) this.pt = -9; }
  coin(big, nx) { const W = this.W, f = this.cp.filter(p => !W.c.some(c => Math.hypot(c[1] - p[0], c[2] - p[1]) < 1.4) && (nx === undefined || Math.abs(p[0] - nx) > 1.5)); if (!f.length) return; const p = U.pick(f); W.c.push([++W.ci, p[0], p[1], big ? 1 : 0]); }
  hostStep(h) {
    const W = this.W; if (this.simT > this.pt) this.G = W.g; W.ct -= h; if (W.ct < 0) W.ct = 0; if (W.c.length < 7 && W.ct === 0) { this.coin(W.ci % 9 === 8); W.ct = .55; } if (W.c.length === 1 && W.ci === 1) for (let i = 0; i < 6; i++) this.coin(0);
    for (const s of this.slots) { const a = this.A[s]; if (a.stun > 0) continue; for (let i = W.c.length - 1; i >= 0; i--) { const c = W.c[i]; if (Math.hypot(c[1] - a.x, c[2] - a.y) < (c[3] ? 1.15 : 1.0)) { W.c.splice(i, 1); this.add(s, c[3] ? 5 : 1); this.hemit('cg', s, c[0], c[3]); } } } W.ct = U.q(W.ct);
  }
  local(h) { if (!this.host && this.simT > this.pt) this.G = this.W.g; }
  bot(a, b, h) {
    if (a.stun > 0) return {}; const lv = this.lv, G = this.G, T = this.simT; b.t = (b.t || 0) - h; if (b.t < 0 || !this.W.c.some(c => c[0] === b.c)) { b.t = U.rr(.5, 1.2); let bc = 1e9; b.c = 0; for (const c of this.W.c) { const u = (c[2] - a.y) * G; let v = Math.abs(c[1] - a.x) + (u > 2.2 ? (a.fc <= 0 ? 2.5 : 6) : Math.abs(u) * .5) - (c[3] ? 5 : 0) + U.rr(0, 3.4 - lv * 1.4); if (v < bc) { bc = v; b.c = c[0]; } } }
    /* 同じ場所で止まっていたら、いったん別の方へ動く */
    if (Math.hypot(a.x - (b.px || 0), a.y - (b.py || 0)) > .7) { b.px = a.x; b.py = a.y; b.id = 0; } else b.id = (b.id || 0) + h; if (b.id > .9) { b.id = 0; b.es = U.rr(.6, 1.2); b.ed = Math.random() < .5 ? -1 : 1; b.t = -1; if (a.fc <= 0 && T > this.W.gt + 1 && !this.danger(a.x, G > 0 ? 1 : 0, T + .8) && Math.random() < .5) return { x: b.ed, y: 0, ap: true }; } if (b.es > 0) { b.es -= h; return { x: b.ed, y: 0, bp: Math.random() < .05 }; }
    const c = this.W.c.find(q => q[0] === b.c), out = { x: 0, y: 0 }, sd = G > 0 ? 0 : 1, onF = a.gr && Math.abs(a.y - (sd ? HY : 0)) < HH + .3; let tx = c ? c[1] : 0; const u = c ? (c[2] - a.y) * G : 0, dx = tx - a.x;
    if (onF && this.danger(a.x, sd, T + .5)) { let bd = 99, q = a.x; for (let i = 0; i < NP; i++) { const x = -HX + (i + .5) * PW; if (!this.danger(x, sd, T + .6) && Math.abs(x - a.x) < bd) { bd = Math.abs(x - a.x); q = x; } } out.x = Math.sign(q - a.x); if (this.danger(a.x, sd, T) === 2 || bd > 2) out.bp = Math.random() < .3; if (lv > 0 && a.fc <= 0 && this.danger(a.x, sd, T + .25) === 2 && !this.danger(a.x, 1 - sd, T + .7) && Math.random() < .12) out.ap = true; return out; }
    if (Math.abs(dx) > .3) out.x = Math.sign(dx) * (lv === 0 ? .8 : 1); if (onF && this.danger(a.x + Math.sign(dx) * 1.5, sd, T + .3)) { if (this.danger(a.x + Math.sign(dx) * 3.6, sd, T + .6)) out.x = 0; else out.bp = Math.random() < .25; }
    if (a.gr && c && u > .8 && u < 2.7 && Math.abs(dx) < 1.7) out.bp = Math.random() < .2; if (a.gr && Math.abs(dx) > .5 && Math.abs(a.vx) < .4 && Math.random() < .08) out.bp = true;
    if (c && u > 2.4 && Math.abs(dx) < 1.6 && a.fc <= 0 && !this.danger(a.x, 1 - sd, T + .9) && T > this.W.gt + 1.2 && Math.random() < .05 + lv * .03) out.ap = true;
    if (lv === 2 && a.fc <= 0 && Math.random() < .01 && !this.danger(a.x, 1 - sd, T + .9)) { const v = this.foes(a.s).filter(s => this.danger(this.A[s].x, 1 - sd, T + .5) === 2).length; if (v) out.ap = true; } return out;
  }
  packX(a) { return [(a.stun > 0 ? 1 : 0) | (a.inv > 0 ? 2 : 0) | (a.gr ? 4 : 0)]; } unpackX(a, r, i) { a.stun = r[i] & 1 ? .15 : 0; a.inv = r[i] & 2 ? .15 : 0; a.gr = r[i] & 4 ? 1 : 0; }
  mkCam() { return R.fit({ c: [0, HY / 2, 0], pts: this.camPts, pitch: 3, fov: 30, mt: .125, mb: .02, ml: .01, mr: .01 }); }
  draw(dt) {
    R.drawStatic(this.st); const t = R.t, G = this.G, W = this.W; this.roll = U.damp(this.roll, G > 0 ? 0 : 1, 8, dt); R.light(-6, HY / 2 + G * 3, 3, 12, '#ffb45c', .55); R.light(6, HY / 2 + G * 3, 3, 12, '#ffb45c', .55);
    for (const l of this.ln) { const tg = G > 0 ? 0 : Math.PI; l.v += (U.wrap(tg - l.a) * 40 - l.v * 3.2) * dt; l.a += l.v * dt; const cy = HY / 2 + .2, len = 1.45, ex = l.x + Math.sin(l.a) * len, ey = cy + 1.6 * 0 - Math.cos(l.a) * len; R.limb(l.x, cy, -1.1, ex, ey, -1.1, .03, '#4b3a33', null, 'cyll'); R.at('sphl', l.x, cy, -1.1, .1, .1, .1, '#4b3a33'); R.save(); R.move(ex, ey, -1.1); R.rz(l.a); Mo.lantern(0, -.3, 0, 1.05, G > 0 ? '#ffb347' : '#ff7fa8'); R.restore(); R.glow(ex, ey, -.8, 1.3, G > 0 ? '#ff9c3a' : '#ff5a8a', .3); }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const f = ((j / 3 + t * .35) % 1), y = G > 0 ? HY * (1 - f) : HY * f; R.save(); R.move(-10.2 + i * 4.08, y, -1.36); R.rx(-Math.PI / 2 * -1); R.rx(G > 0 ? Math.PI : 0); R.at('chev', 0, 0, 0, .75, .01, .75, G > 0 ? '#4aa8ff' : '#ff5a9a', { a: .5 * Math.sin(f * Math.PI), r: 0, e: .9 }); R.restore(); }
    const s = this.spike(this.simT); if (s.on || (s.f > PH - .5)) for (const sd of [0, 1]) for (const k of s.s[sd]) { const x = -HX + (k + .5) * PW, y = sd ? HY : 0, d = sd ? -1 : 1; let e; if (s.on === 1) { e = 0; const bl = Math.sin(t * 14) > 0; R.at('box', x, y + d * .03, .1, PW * .94, .06, 2.4, bl ? '#ff5148' : '#ffb347', { e: .8, r: 0 }); e = .12 + .05 * Math.sin(t * 40); } else e = s.on === 2 ? Math.min(1, (s.f - 1.7) * 9) : Math.max(0, 1 - (s.f - PH + .5) * 6); for (let i = 0; i < 5; i++) for (const z of [-.5, .5]) { R.save(); R.move(x - PW * .38 + i * PW * .19, y, z + .1); if (sd) R.rz(Math.PI); R.at('cone', 0, -.05, 0, .16, .85 * e, .16, '#dfe6ee', { g: .9 }); R.restore(); } }
    for (const c of W.c) { const g = this.got[c[0]]; if (g) continue; const b = c[3], y = c[2] + Math.sin(t * 3 + c[1]) * .08; R.save(); R.move(c[1], y, 0); R.ry(t * 2.4 + c[1]); R.rx(Math.PI / 2); R.at('koban', 0, 0, 0, b ? .5 : .3, b ? 1.4 : 1, b ? .74 : .44, '#ffc928', { g: 1, e: .22 }); R.restore(); if (b) R.glow(c[1], y, .2, 1.2, '#ffd34d', .5); if (Math.random() < .03) FX.add({ x: c[1] + U.rr(-.3, .3), y: y + U.rr(-.4, .4), z: .4, life: .35, s0: .2, s1: 0, col: '#fffbe0', k: 3, add: 1 }); }
    for (const sl of this.slots) { const a = this.A[sl]; a.rl = U.damp(a.rl || 0, G > 0 ? 0 : Math.PI, 11, dt); a.sq = U.damp(a.sq || 1, 1, 7, dt); const bl = a.inv > 0 && a.stun <= 0 && Math.sin(t * 30) > 0; const base = a.y - .68; if (!bl) this.animal(a, { y: base, z: .1, roll: a.rl, air: a.gr ? 0 : 1, sq: a.sq, s: 1.02 }); const me = this.isMe(sl); H.tag(sl, a.x, a.y + 1.35, .1, this.nm(sl), this.col(sl), me); if (me) { const c = this.col(sl); R.save(); R.move(a.x, a.y + 2.25 + Math.sin(t * 6) * .06, .1); R.rx(Math.PI); R.at('rcone', 0, 0, 0, .15, .26, .15, c, { e: .9 }); R.restore(); } }
  }
  camera(dt) { const c = super.camera(dt); if (this.t < 0) return this.cam; return c; }
  hud() { const a = this.A[this.me]; if (!this.isMe(this.me) || !a) return; const b = document.getElementById('btnA'), r = a.fc > 0; if (this.br !== r) { this.br = r; b.style.opacity = r ? '.4' : ''; } }
  dispose() { document.getElementById('btnA').style.opacity = ''; }
}
TW.def({ id: 'grav', n: '重力スイッチ', sub: '押すと全員さかさま', cols: ['#8a5bd6', '#ffd9ea'], orient: 'land', dur: 75, bgm: 'cyber', mapd: MAPS, cls: Grav, score: v => v + '枚',
  rule: t => ['からくり屋敷で小判を集める。大きい小判は <b>5枚ぶん</b>', 'スイッチを押すと <b>全員の重力</b> がひっくり返る。使うと少し休けい', '床と天井からトゲが出ると小判を3枚落とす。相手をふみつけると1枚うばえる' + (t ? '。2人の合計で勝負' : '')],
  ctl: (t, m) => [[m ? 'スティック' : 'A D', '左右に走る'], [m ? 'A' : 'スペース', '重力をひっくり返す', 'A'], [m ? 'B' : 'K', 'ジャンプ', 'B']], pad: () => ['stick', 'さかさま', 'ジャンプ'] });
})();
