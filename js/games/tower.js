/* ぐらぐら つみあげタワー — ゆれる荷物を落として、高く積む。重心がはみ出すと くずれる
 * 塔: W.tw[台] = [[ずれx100, 種類], …]。荷物のゆれ: W.cr[台] = [始まる時刻, 1往復の秒, 向き]。
 * 落ちた場所は落とした人の端末で決め、くずれるかどうかはホストが重心を計算して決める。 */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Input: I, Layout: L, Kit: K } = TW;
const HOOK = 2.4, AMP = 1.62, N0 = { r: 0 };
/* 半分の幅 / 高さ */
const KD = [{ n: 'crate', w: .82, h: .8 }, { n: 'wide', w: 1.1, h: .58 }, { n: 'small', w: .6, h: .7 }, { n: 'dar', w: .66, h: 1.0 }, { n: 'taiko', w: .78, h: .78 }, { n: 'pud', w: .8, h: .72 }, { n: 'cake', w: .7, h: .86 }, { n: 'pres', w: .72, h: .84 }];
const MAPS = [
  { n: '港のにもつ', th: 'beach', k: [0, 1, 0, 2, 0, 4, 1, 0, 3] },
  { n: 'つるつる雪国', th: 'snow', k: [0, 7, 1, 0, 7, 2, 0, 3], slip: 1 },
  { n: '風のおか', th: 'meadow', k: [0, 1, 0, 4, 2, 0, 1, 7], wind: 1 },
  { n: 'お菓子タワー', th: 'candy', k: [5, 6, 7, 5, 6, 1, 7, 6] },
  { n: '月の工事現場', th: 'space', k: [0, 1, 4, 0, 2, 1, 0, 3], g: 7.5 }
];
class Tower extends TW.Game {
  init() {
    const M = this.map; this.env = K.env(M.th, [0, 0, 0, 12]); this.snap = 99; this.g = M.g || 22; this.tf = Math.sqrt(2 * HOOK / this.g); const n = this.team ? 2 : this.slots.length, gap = this.team ? 5.6 : 3.7; this.ln = Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * gap, m: this.team ? this.slots.filter(s => this.cfg.tm[s] === i) : [this.slots[i]] }));
    Object.assign(this.W, { tw: this.ln.map(() => []), nd: this.ln.map(() => 0), cr: this.ln.map((_, i) => [0, 2.6, i % 2 ? 1 : -1]), cb: this.ln.map(() => 0), oj: this.ln.map(() => 0), pf: [0, 0, 0, 0] }); this.fb = this.ln.map(() => null); this.pd = this.ln.map(() => null); this.deb = []; this.tw0 = this.ln.map(() => []); this.cy = 0; this.lx = this.ln.map(() => 0); const r = U.rng(this.cfg.seed ^ 0x2f); this.sq = Array.from({ length: 160 }, (_, i) => i < 2 ? (M.k[0]) : r.pick(M.k));
    this.slots.forEach(s => { const a = this.A[s]; Object.assign(a, { x: 0, z: 0, dir: 0, jy: 0 }); }); this.tp = false; I.onTap = () => { this.tp = true; };
    this.st = R.makeStatic(() => {
      const t = K.TH[M.th]; R.noShadow(1); if (t.out) R.at('plane', 0, -.62, 0, 150, 1, 150, t.out[0], { p: t.out[2], c2: t.out[1], s: t.out[3] }); R.noShadow(0); R.at('rbox', 0, -.62, -.4, 19, .6, 5.4, t.fld[0], { p: t.fld[2], c2: t.fld[1], s: t.fld[3] }); this.ln.forEach((l, i) => { const c = this.team ? TW.TEAMC[i][0] : this.col(l.m[0]); R.at('rbox', l.x, -.17, 0, 2.7, .34, 2, c, { g: .3 }); for (let k = 0; k < 6; k++) R.at('rbox', l.x - 1.1 + k * .44, -.17, 1.02, .42, .26, .04, k % 2 ? '#2a2033' : '#ffd23f', N0); });
      const r2 = U.rng(6), o = t.ob; for (let i = 0; i < 12; i++) { const q = o[i % o.length]; R.save(); R.move(0, -.5, 0); K.O[q[0]]((i - 5.5) * 2.6 + r2.range(-.6, .6), -5.6 - r2() * 4, q[1] * 1.15, i, q[2]); R.restore(); } R.noShadow(1); for (let i = 0; i < 26; i++) { const x = r2.range(-17, 17), y = 9 + i * 1.25, z = -9 - r2() * 9, s = r2.range(.8, 1.8); if (M.th === 'space') R.at('rock', x, y, z, s * .5, s * .4, s * .5, '#6a6f9a'); else for (let k = 0; k < 3; k++) R.at('sphl', x + (k - 1) * 1.1 * s, y + (k % 2) * .3 * s, z, 1.1 * s, .62 * s, .7 * s, '#ffffff', { e: .2, r: 0, a: .92 }); } R.noShadow(0);
    });
  }
  dispose() { I.onTap = null; }
  lane(s) { return this.team ? this.cfg.tm[s] : this.slots.indexOf(s); }
  turn(l) { const m = this.ln[l].m; return m[this.W.nd[l] % m.length]; }
  kind(l) { return this.sq[(this.W.nd[l] + (this.team ? 0 : 0)) % this.sq.length]; }
  /* いちばん上の場所 [ずれ, 高さ] */
  top(l, t = this.W.tw[l]) { let x = 0, y = 0; for (const b of t) { x += b[0] / 100; y += KD[b[1]].h; } return [x, y]; }
  /* 重心: どこまで危ないか(1でくずれる)と、くずれる段。高い塔ほど きびしくなる */
  lean(t) { const X = [], lim = 1 - Math.min(.38, t.length * .013); let x = 0; for (const b of t) { x += b[0] / 100; X.push(x); } let sw = 0, sx = 0, mx = 0, dir = 0, at = -1; for (let k = t.length - 1; k > 0; k--) { const q = KD[t[k][1]], w = q.w * q.h; sw += w; sx += X[k] * w; const c = sx / sw - X[k - 1], r = Math.abs(c) / KD[t[k - 1][1]].w / lim; if (r > mx) { mx = r; dir = Math.sign(c); } if (r > 1) at = k; } return { r: mx, d: dir, at }; }
  sway(l, T) { const t = this.W.tw[l], n = t.length; if (n < 3) return 0; if (this.lnk !== T) { this.lnk = T; this.lnc = {}; } const q = this.lnc[l] || (this.lnc[l] = this.lean(t)), o = this.W.oj[l] > T ? 2.1 : 1, a = Math.min(.075, (.0045 + n * .0014 + Math.max(0, q.r - .45) * .05) * o); return Math.sin(T * 2.35 + l * 1.7) * a + q.d * Math.max(0, q.r - .3) * .02; }
  wind(T) { return this.map.wind ? Math.sin(T * .55 + this.cfg.seed % 6) * .95 : 0; }
  /* つるした荷物の場所(台のまん中から) */
  crane(l, T) { const c = this.W.cr[l], t = Math.max(0, T - c[0]); return this.top(l)[0] * .8 + Math.sin(t / c[1] * U.TAU + c[2] * 1.2) * AMP * (this.team ? 1.12 : 1) * U.smooth(0, .3, t); }
  ready(l) { return this.simT >= this.W.cr[l][0] && !this.fb[l] && !this.pd[l]; }
  step(a, inp, h, live) {
    a.vx = a.vz = 0; if (!live) return; const l = this.lane(a.s), T = this.simT, me = this.isMe(a.s), go = inp.ap || (me && this.tp); if (me) this.tp = false; if (go && this.turn(l) === a.s && this.ready(l)) { const x = this.crane(l, T); this.emit(a.s, 'rl', l, U.q3(x), this.kind(l)); }
    const f = this.fb[l]; if (f && f.s === a.s && f.own && T - f.t >= this.tf) { this.fb[l] = null; const tp = this.top(l), q = KD[f.k], pv = this.W.tw[l].length ? KD[this.W.tw[l][this.W.tw[l].length - 1][1]].w : 1.3, d = f.x + this.wind(f.t) * .55 - tp[0] - this.sway(l, T) * tp[1], pf = this.map.slip ? .085 : .115; let r = 1, o = d; if (Math.abs(d) < pf) { r = 2; o = 0; } else if (Math.abs(d) > (pv + q.w) * .62) r = 0; else if (this.map.slip) o = d * 1.12; if (!this.W.tw[l].length && r === 1) o = U.clamp(d, -.7, .7); this.emit(a.s, 'dp', l, U.q3(o), f.k, r); }
  }
  on_rl(s, [l, x, k]) { this.fb[l] = { s, x, k, t: this.simT, own: this.A[s].mine }; if (this.isMe(s)) A.play('whoosh'); this.A[s].jy = .5; }
  on_dp(s, [l, o, k, r]) {
    const T = this.simT, L0 = this.ln[l], tp = this.top(l), a = this.A[s], y = tp[1], q = KD[k], me = this.isMe(s) || (this.team && this.lane(this.me) === l); this.fb[l] = null;
    if (!r) { this.junk(l, tp[0] + o, y + q.h / 2, k, Math.sign(o)); FX.pop(L0.x + tp[0] + o, y + 1.6, .8, 'おっとっと！', '#ff8d7e', 1); A.play('drop'); if (this.isMe(s)) { A.play('bad'); H.vib(80); } }
    else { this.pd[l] = { o, k, t: T, n: this.W.tw[l].length }; this.sqz = this.sqz || {}; this.sqz[l] = T; FX.smoke(L0.x + tp[0] + o - q.w, y, .3, 2, '#ffffff', .35); FX.smoke(L0.x + tp[0] + o + q.w, y, .3, 2, '#ffffff', .35); if (r === 2) { FX.ring(L0.x + tp[0], y + .05, 0, 2.2, '#ffe14a', .5); FX.pop(L0.x + tp[0], y + 1.5, .8, 'ぴったり！', '#ffc21a', me ? 1.15 : .8); FX.burst(L0.x + tp[0], y + .2, .4, 10, { col: ['#ffe14a', '#ffffff'], sp: 4, k: 3, s: .22, life: .5, g: 3, add: 1 }); if (me) A.play('coin'); } A.play(me ? 'bonk' : 'drop'); if (this.isMe(s)) H.vib(r === 2 ? 30 : 15); if (me) R.shake(.05); a.jy = 1; }
    if (!this.host || this.W.ov || this.turn(l) !== s) return; const W = this.W, t = W.tw[l]; if (r) { t.push([Math.round(o * 100), k]); if (this.team) W.sc[s]++; if (r === 2) { W.cb[l]++; W.pf[s]++; if (W.cb[l] % 3 === 0) { this.ln.forEach((_, i) => { if (i !== l) W.oj[i] = U.q(T + 7); }); this.hemit('oj', s, l); } } else W.cb[l] = 0; const q2 = this.lean(t); if (q2.at > 0) { this.hemit('cl', l, q2.at, q2.d); t.length = q2.at; W.cb[l] = 0; } } else W.cb[l] = 0;
    W.nd[l]++; const oj = W.oj[l] > T; W.cr[l] = [U.q(T + (r ? .42 : .85)), U.q3(U.clamp(2.55 - t.length * .032, 1.45, 2.6) * (oj ? .66 : 1)), Math.random() < .5 ? 1 : -1]; if (!this.team) W.sc[this.ln[l].m[0]] = t.length;
  }
  /* 落ちていく荷物(絵だけ) */
  junk(l, x, y, k, d) { this.deb.push({ x: this.ln[l].x + x, y, z: 0, k, vx: d * U.rr(1.5, 2.6), vy: U.rr(0, 2), vz: U.rr(-.5, 1.6), r: 0, w: -d * U.rr(2, 5), t: 0 }); }
  hon_cl([l, at, d]) { const t = this.tw0[l].length > at ? this.tw0[l] : this.W.tw[l]; let x = 0, y = 0; t.forEach((b, i) => { x += b[0] / 100; const q = KD[b[1]]; if (i >= at) this.junk(l, x, y + q.h / 2, b[1], d || 1); y += q.h; }); const p = this.pd[l]; if (p) { this.junk(l, x + p.o, y + .4, p.k, d || 1); this.pd[l] = null; } const me = this.lane(this.me) === l; A.play('crack'); A.play('boom'); if (me && this.isMe(this.me)) { R.shake(.35); H.vib(180); H.banner('くずれたー！', 'bad', 1500); } H.log((this.team ? TW.TEAMN[l] : this.nm(this.ln[l].m[0])) + ' の塔が くずれた！', this.col(this.ln[l].m[0])); }
  hon_oj([s, l]) { FX.pop(this.ln[l].x, this.top(l)[1] + 2.6, .8, 'おじゃま風！', this.col(s), 1.1); A.play('flip'); const m = this.lane(this.me); if (m !== l && this.isMe(this.me)) { H.banner('おじゃま風が 来た！', 'bad sub', 1300); H.vib(60); } else A.play('big'); }
  onW(o, w) { this.chkP(); }
  chkP() { this.pd.forEach((p, l) => { if (p && (this.W.tw[l].length > p.n || this.simT - p.t > .9)) this.pd[l] = null; }); }
  local(h) { const l0 = Math.max(0, this.lane(this.me)), y0 = this.W.ov ? this.top(this.best())[1] : this.top(l0)[1]; this.cy = U.damp(this.cy, Math.max(0, y0 - (L.port ? 3.4 : 2.4)), 2.8, h); this.chkP(); for (let l = 0; l < this.fb.length; l++) { const f = this.fb[l]; if (f && !f.own && this.simT - f.t > this.tf + .7) this.fb[l] = null; } for (let i = this.deb.length - 1; i >= 0; i--) { const d = this.deb[i]; d.t += h; d.vy -= (this.g < 10 ? 9 : 17) * h; d.x += d.vx * h; d.y += d.vy * h; d.z += d.vz * h; d.r += d.w * h; if (d.y < .2 && d.vy < 0) { d.y = .2; d.vy *= -.3; d.vx *= .6; d.w *= .5; } if (d.t > 2.6) this.deb.splice(i, 1); } }
  teamSc() { return this.team ? [this.W.tw[0].length, this.W.tw[1].length] : super.teamSc(); }
  timeUp() { if (this.team) this.finish(this.W.sc, '', this.teamSc()); else this.finish(); }
  bot(a, b, h) {
    const l = this.lane(a.s), T = this.simT; if (this.turn(l) !== a.s || !this.ready(l)) { b.e = undefined; return {}; } const lv = this.lv, n = this.W.nd[l]; if (b.e === undefined || b.n !== n) { b.n = n; const g = (Math.random() + Math.random() - 1), q = [.72, .54, .3][lv] * (this.map.wind ? 1.15 : 1); b.e = g * q; if (Math.random() < [.16, .26, .46][lv]) b.e *= .16; b.sk = Math.random() < [.45, .3, .12][lv] ? 1 : 0; const t = this.W.tw[l], q2 = this.lean(t); if (lv && q2.r > .55) b.e = -q2.d * U.rr(.05, .3) + g * q * .5; b.w = [.6, .4, .18][lv] * U.rr(.4, 1.8); b.pv = undefined; }
    b.w -= h; if (b.w > 0) return {}; const tp = this.top(l), x = this.crane(l, T) + this.wind(T) * .55 - tp[0] - this.sway(l, T + this.tf) * tp[1] - b.e, p = b.pv; b.pv = x; if (p === undefined || p * x > 0) return {}; if (b.sk > 0) { b.sk--; return {}; } return { ap: true };
  }
  packX() { return []; }
  mkCam() { const P = L.port, n = this.ln.length, x = Math.abs(this.ln[0].x) + 2.3, c = R.fit({ pts: [[-x, 0, .6], [x, 0, .6], [-x, P ? 9.4 : 8.35, 0], [x, P ? 9.4 : 8.35, 0]], pitch: 7, fov: 32, mt: P ? .13 : .15, mb: P ? .2 : .02, ml: .02, mr: .02, n }), d = Math.hypot(c.eye[0] - c.at[0], c.eye[1] - c.at[1], c.eye[2] - c.at[2]); this.env.fog = [d + 16, d + 80]; return c; }
  camera(dt) { const c = super.camera(dt); this.env.sh = [0, this.cy + 1, 0, 11]; return Object.assign({}, c, { eye: [c.eye[0], c.eye[1] + this.cy, c.eye[2]], at: [c.at[0], c.at[1] + this.cy, c.at[2]] }); }
  best() { let b = 0; this.W.tw.forEach((t, i) => { if (t.length > this.W.tw[b].length) b = i; }); return b; }
  box(k, x, y, z, rz, i, sq = 1) {
    const q = KD[k], w = q.w * 2, h = q.h; R.save(); R.move(x, y, z); if (rz) R.rz(rz); if (sq !== 1) { R.move(0, -h / 2, 0); R.scl(1 / Math.sqrt(sq), sq, 1); R.move(0, h / 2, 0); } const c = ['#e5533d', '#2f8bff', '#35c46a', '#ffc21a', '#b38bff', '#ff8fc0'][i % 6];
    if (q.n === 'crate') { R.at('rbox', 0, 0, 0, w, h, 1.3, i % 2 ? '#c98d52' : '#d9a164', { p: 5, c2: '#a97040', s: 2 }); for (const e of [-1, 1]) R.at('rbox', e * (w / 2 - .09), 0, .62, .16, h * .98, .1, '#a56a38', N0); R.at('rbox', 0, h / 2 - .08, .62, w * .98, .14, .1, '#a56a38', N0); R.at('rbox', 0, -h / 2 + .08, .62, w * .98, .14, .1, '#a56a38', N0); } else if (q.n === 'wide') { R.at('rbox', 0, 0, 0, w, h, 1.35, c, { p: 13, c2: R.mul(c, .84), s: 9, g: .3 }); R.at('rbox', 0, 0, .68, w * .5, h * .5, .04, '#fff5e4', N0); }
    else if (q.n === 'small') { R.at('rbox', 0, 0, 0, w, h, 1.0, '#fff5e4'); R.move(0, 0, .5); R.rx(Math.PI / 2); R.at('star', 0, 0, 0, .24, .06, .24, c, N0); } else if (q.n === 'dar') Mo.daruma(0, -h / 2, 0, h * .73, 0); else if (q.n === 'taiko') Mo.taiko(0, -h / 2 + .02, 0, 1.5, 0); else if (q.n === 'pud') { R.move(0, -h / 2, 0); R.at('frus', 0, 0, 0, .8, h * .84, .8, '#ffd86b', { g: .6 }); R.at('frus', 0, h * .8, 0, .62, h * .2, .62, '#8a4a1c', { g: 1 }); } else if (q.n === 'cake') { R.move(0, -h / 2, 0); R.at('rcyl', 0, 0, 0, .7, h * .8, .7, '#fff1da'); R.at('rcyl', 0, h * .3, 0, .715, h * .16, .715, '#ff8fb8'); R.at('rcyl', 0, h * .72, 0, .73, h * .28, .73, '#ffffff'); } else { R.at('rbox', 0, 0, 0, w, h, 1.2, c, { g: .3 }); R.at('rbox', 0, 0, .02, .2, h * 1.01, 1.22, '#ffffff', N0); R.at('rbox', 0, h * .42, .02, w * 1.02, .16, 1.24, '#ffffff', N0); }
    R.restore();
  }
  draw(dt) {
    const T = Math.max(0, this.simT), t = R.t, W = this.W; R.drawStatic(this.st); K.fall(this.map.th, dt, 10, -6, 2); const y0 = this.cy - (L.port ? 10 : 3.5), y1 = this.cy + (L.port ? 15 : 12);
    this.ln.forEach((l, i) => {
      const tw = W.tw[i], th = this.sway(i, T), q = this.lean(tw), oj = W.oj[i] > T; let x = 0, y = 0; tw.forEach((b, n) => { x += b[0] / 100; const d = KD[b[1]], cy = y + d.h / 2, top = n === tw.length - 1; if (y > y0 && y < y1) this.box(b[1], l.x + x + th * cy, cy, 0, -th * 1.1, n + i, top && this.sqz && T - (this.sqz[i] || -9) < .26 ? 1 - Math.sin((T - this.sqz[i]) / .26 * Math.PI) * .2 : 1); y += d.h; });
      const p = this.pd[i]; if (p) { const d = KD[p.k], e = T - p.t; this.box(p.k, l.x + x + p.o + th * y, y + d.h / 2, 0, 0, tw.length + i, e < .26 ? 1 - Math.sin(e / .26 * Math.PI) * .2 : 1); }
      if (q.r > .72 && tw.length > 2 && !W.ov) { const b = Math.sin(t * 14) > 0; if (b && y < y1) { H.tag(8 + i, l.x + x + q.d * 1.5, y + .55, .6, 'ぐらぐら！', '#ff5148', true); } }
      const tn = this.turn(i), f = this.fb[i], k = this.kind(i), hb = KD[k].h, cx = W.ov ? x : this.crane(i, T), hy = y + HOOK, ry = this.simT >= W.cr[i][0]; if (f) { const e = T - f.t, d = KD[f.k], fy = Math.max(y + d.h / 2, hy + d.h / 2 - .5 * this.g * e * e); this.box(f.k, l.x + f.x + this.wind(f.t) * .55 * Math.min(1, e / this.tf), fy, 0, 0, tw.length + i); }
      /* 荷物をつるす乗り物と、乗っている動物 */ const s = tn, c = this.col(s), X = l.x + (f ? f.x : cx), vx = (X - this.lx[i]) / Math.max(dt, .004); this.lx[i] = X; const tl = U.clamp(-vx * .05, -.3, .3), Y = hy + hb + .8; for (const v of l.m) { const a = this.A[v]; a.jy = Math.max(0, a.jy - dt * 1.8); } if (Y < y1 + 3) {
        if (!f && !p && !W.ov) { const g = ry ? 1 : U.clamp(1 - (W.cr[i][0] - this.simT) / .4, 0, 1); if (g > 0) { this.box(k, X, hy + hb / 2 + (1 - g) * .7, 0, tl * .5, tw.length + i); for (const e of [-1, 1]) R.limb(X + e * KD[k].w * .7, hy + hb, 0, X + e * .2, Y, 0, .025, '#5b5264', N0, 'cyll'); if (this.isMe(s) && ry) { const dx = X + this.wind(T) * .55; R.at('box', dx, (hy + y) / 2, 0, .05, hy - y, .05, '#ffffff', { a: .4, r: 0, e: 1 }); R.at('ringt', dx, y + .04, 0, .4, 1, .4, '#ffffff', { e: 1, r: 0, a: .9 }); } } }
        R.save(); R.move(X, Y, 0); R.rz(tl); R.at('rcyl', 0, 0, 0, .72, .3, .62, c, { g: .5 }); R.at('torust', 0, .3, 0, .72, .9, .62, '#ffffff'); for (const e of [-1, 1]) { R.limb(e * .7, .12, 0, e * 1.1, .3, 0, .05, '#5b5264', N0, 'cyll'); R.save(); R.move(e * 1.1, .42, 0); R.ry(t * 26 * e); R.at('rbox', 0, 0, 0, .9, .03, .1, '#ffffff', { a: .8, r: 0 }); R.restore(); } R.restore(); const m = l.m; m.forEach((v, n) => { const o = m.length > 1 ? (v === s ? 0 : .95) : 0, a = this.A[v]; Mo.animal({ x: X + (o ? -.95 : 0), y: Y + (o ? .1 : .16) + Math.abs(Math.sin(a.jy * 8)) * .2 * a.jy, z: o ? -.35 : 0, ry: 0, sp: this.who(v).sp, col: this.col(v), seed: v, s: o ? .62 : .8, cheer: a.jy > .5 || (!!W.ov && this.winSlots().includes(v)), eye: oj ? 'w' : a.jy > .5 ? 'h' : undefined }); void n; }); H.tag(s, X, Y + 1.5, 0, this.nm(s), c, this.isMe(s)); if (oj && Math.random() < dt * 16) FX.add({ x: X + U.rr(-3, -2), y: Y + U.rr(-3, 1), z: .6, vx: 9, life: .5, s0: .1, s1: .1, asp: 8, k: 0, col: '#ffffff', a: .7 }); }
      this.tw0[i] = tw.slice(); if (p) this.tw0[i].push([Math.round(p.o * 100), p.k]);
    });
    for (const d of this.deb) if (d.y > y0 - 3) this.box(d.k, d.x, d.y, d.z, d.r, d.k); if (this.map.wind) { const w = this.wind(T); if (Math.abs(w) > .25 && Math.random() < dt * 18 * Math.abs(w)) FX.add({ x: -Math.sign(w) * 10 + U.rr(-3, 3), y: this.cy + U.rr(0, 8), z: U.rr(-2, 1), vx: w * 13, life: 1.4, s0: .1, s1: .1, asp: 9, k: 0, col: '#ffffff', a: .55 }); }
  }
  scText(s) { return this.team ? this.W.sc[s] : this.W.tw[this.lane(s)].length; }
  hud() { const l = this.lane(this.me); if (l < 0 || !this.isMe(this.me) || this.W.ov || this.t < 0) { H.mission(''); return; } const m = this.team ? this.turn(l) === this.me : null; H.mission(this.team ? (m ? 'あなたの番！' : 'なかまの番') : '', m ? 'good' : ''); if (this.team && this.pm !== m) { this.pm = m; document.getElementById('btnA').classList.toggle('cool', !m); } }
}
TW.def({ id: 'tower', n: 'ぐらぐらタワー', sub: '荷物を落として 高く積む', cols: ['#ffb02e', '#4a5fb0'], orient: 'any', dur: 65, bgm: 'quiz', mapd: MAPS, cls: Tower, score: (v, t) => v + (t ? '個' : '段'), tscore: v => v + '段',
  ctl: (t, m) => [[m ? 'A' : 'スペース', m ? '荷物を落とす(画面のどこでもOK)' : '荷物を落とす', 'A']], pad: () => ['tap', 'おとす', null] });
})();
