/* kyo.js — 巨人とこびと。大きな部屋で、こびとは おかしを 穴へ はこぶ。巨人は 手で つかまえる
 *  W.sw=[[x,y,z,種類(0クッキー 1アメ 2ケーキ),もどる時こく]…] おかし  W.bg[s]=持っている点の文字  W.ct[s]=つかまった時こく(0=いない)
 *  巨人: A=つかむ(前の丸に 手をおろす) B=じしん  こびと: A=ダッシュ B=しゃがむ(もふもふの中で 見えなくなる) C=ジャンプ。つくえや ソファの下は つかまらない
 *  部屋は kyo-map.js */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A } = TW, WD = TW.Wide, HD = TW.Hide, at = R.at, O = TW.Kit.O, cl = U.clamp, sm = U.smooth, PI = Math.PI, TAU = U.TAU, W1 = '#ffffff', N0 = { r: 0 };
const GS = 4.6, GR = 1.35, GSP = 6.6, REACH = 4.1, HR = 1.95, WIND = .46, CAGE = 5, NSW = 22, HOR = 1.7, MB = 3;

const MAPS = TW.KYOMAP;
const SW = [{ n: 'クッキー', p: 2 }, { n: 'アメ', p: 2 }, { n: 'ケーキ', p: 5 }];
const sweet = (k, x, y, z, s, t) => { R.save(); R.move(x, y, z); R.scl(s); R.ry(t); if (k === 0) { R.move(0, .42, 0); R.rx(1.2); at('rcyl', 0, -.1, 0, .44, .2, .44, '#e0a35a'); for (const [a, b] of [[.1, .16], [-.2, .05], [.06, -.2], [.24, -.06], [-.12, .26]]) at('sphs', a, .1, b, .07, .05, .07, '#6b3a22', N0); } else if (k === 1) { at('sphl', 0, .42, 0, .3, .3, .3, '#ff6f91', { p: 13, c2: W1, s: 5, g: 1 }); for (const q of [-1, 1]) { R.save(); R.move(q * .28, .42, 0); R.rz(q * PI / 2); at('cone', 0, .3, 0, .24, -.3, .1, '#ffb0c4'); R.restore(); } } else { at('rcyl', 0, 0, 0, .62, .08, .62, W1); at('rcyl', 0, .06, 0, .52, .5, .52, '#fff6e6', { p: 18, c2: '#ff9ac0', s: 2 }); at('sphl', 0, .66, 0, .14, .13, .14, '#e5283c', { g: 1 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; at('sphs', Math.cos(a) * .36, .58, Math.sin(a) * .36, .1, .08, .1, W1); } } R.restore(); };

/* ================= 種目 ================= */
class Kyo extends HD {
  times(o) { return { h: 8, s: +o.sec || [80, 110, 60][+o.t || 0] || 80, r: 3.8 }; }
  setup(D, W) {
    this.blind = false; this.outTxt = ''; this.canCr = true; this.env = Object.assign(this.env, { sun: [.35, .85, .5], sunK: .95, skyK: .66, gndK: .5, fog: [110, 230] }, this.map.th === 'autumn' ? { sunC: '#ffc890', sky: '#ffd8b8' } : this.map.rin ? { sunC: '#fff2dc', sky: '#ffeede', gnd: '#e8c79a', top: '#fff3e0', mid: '#ffeed6', bot: '#e8d0b0', clouds: 0 } : {}); this.far = 230; this.HO = D.holes; const X = D.X, Z = D.Z;
    /* 巨人の じゃまになる物 */ this.obs = D.S.filter(s => !s.edge && s.y0 < 6 && s.y1 > 1.25).map(s => s.rd ? { x: s.x, z: s.z, r: s.rd } : { x: s.x, z: s.z, w: s.w, d: s.d }); this.bnd = { x: X, z: Z }; /* 巨人の道さがし用の マス(1.6m)。体が 通れない所は # */ { const cs = 1.6, w = Math.floor(X * 2 / cs), n = Math.floor(Z * 2 / cs), rows = []; for (let j = 0; j < n; j++) { let r = ''; for (let i = 0; i < w; i++) { const x = (i - (w - 1) / 2) * cs, z = (j - (n - 1) / 2) * cs; r += Math.abs(x) > X - GR || Math.abs(z) > Z - GR || this.obs.some(q => q.r ? Math.hypot(x - q.x, z - q.z) < q.r + GR + .12 : Math.hypot(Math.max(0, Math.abs(x - q.x) - q.w), Math.max(0, Math.abs(z - q.z) - q.d)) < GR + .12) ? '#' : '.'; } rows.push(r); } this.gg = new TW.Kit.Grid(rows, cs); } W.bg = ['', '', '', '']; W.ct = [0, 0, 0, 0]; W.sw = []; this.fillS(true); this.slots.forEach(s => Object.assign(this.A[s], { gb: 0, gx: 0, gz: 0, qk: 0, cap: 0, sf: 0, stT: 0, big: false }));
  }
  fillS(all) { const W = this.W, D = this.wd, r = U.rng(this.cfg.seed + W.rd.n * 17 + 5), hi = D.good.filter(n => n.y > 1.6 && n.y < 9), mid = D.good.filter(n => n.y > .5 && n.y <= 1.6), lo = D.good.filter(n => n.y < .1); if (all) { W.sw = []; for (let i = 0; i < NSW; i++) W.sw.push(this.newS(r, i, hi, mid, lo)); } }
  newS(r, i, hi, mid, lo) { const W = this.W, k = i % 7 === 6 ? 2 : i % 2, L0 = k === 2 && hi.length ? hi : i % 4 === 1 && mid.length ? mid : lo; let b = null, bv = -1e9; for (let j = 0; j < 14; j++) { const n = L0[Math.floor(r() * L0.length)]; let v = r() * 8; for (const q of W.sw) if (q) v -= Math.max(0, 10 - Math.hypot(q[0] - n.x, q[2] - n.z)); for (const h of this.HO) v -= Math.max(0, 9 - Math.hypot(h[0] - n.x, h[1] - n.z)); if (v > bv) { bv = v; b = n; } } return [U.q(b.x), U.q(b.y), U.q(b.z), k, 0]; }
  reset() { const W = this.W; W.bg = ['', '', '', '']; W.ct = [0, 0, 0, 0]; this.fillS(true); }
  enter(a) { super.enter(a); Object.assign(a, { gb: 0, qk: 0, cap: 0, sf: 0, big: this.oni(a.s), y: 0 }); }
  startAt(a, o, an) { if (o) { const i = this.onis().indexOf(a.s); return [this.C[0] + (i ? 5 : -5), this.C[1] - 1, PI]; } const h = this.HO[this.hiders().indexOf(a.s) % this.HO.length]; return [h[0], h[1], h[2]]; }
  /* 上に おおいが あるか */
  under(b) { return this.wd.roof(b.x, b.z, b.y) < 6.5; }
  inHole(b) { return b.y < 1 && this.HO.some(h => Math.hypot(h[0] - b.x, h[1] - b.z) < HOR); }

  /* ---- 動き ---- */
  pre(a, inp, h) {
    const W = this.W, p = W.rd.p, t = this.simT; if (this.oni(a.s)) { a.big = true; a.cr = false; const ok = p === 1 && a.gb <= 0, Y = this.cy; let ix = inp.x || 0, iy = inp.y || 0; if (!inp.w) { const fx = Math.sin(Y), fz = Math.cos(Y), x = fx * iy - fz * ix, z = fz * iy + fx * ix; ix = x; iy = -z; } a.qk -= h; const bs = this.W.o[a.s] === 'b' ? [.82, .92, 1][Math.max(0, this.lv)] : 1; this.walk(a, ok || p === 0 ? { x: p === 0 ? 0 : ix, y: p === 0 ? 0 : iy } : TW.NOIN, h, GSP * bs, 6); a.go = Math.hypot(ix, iy) > .1 && ok; a.y = 0; a.gr = true; this.collide(a, GR); this.apart(a, GR, b => this.oni(b.s)); if (p !== 1) return true;
      if (a.gb > 0) { a.gb -= h; if (a.gb <= 0) { a.cd = .55; this.emit(a.s, 'gr', U.q(a.gx), U.q(a.gz)); } } else if (inp.ap && a.cd <= 0) { if (this.isMe(a.s) && !a.go) a.dir = this.cy; a.gb = WIND; a.gx = a.x + Math.sin(a.dir) * REACH; a.gz = a.z + Math.cos(a.dir) * REACH; this.emit(a.s, 'gw', U.q(a.gx), U.q(a.gz)); } else if (inp.bp && a.cd2 <= 0) { a.cd2 = 11; this.emit(a.s, 'qk'); } return true; }
    a.big = false; if (W.ct[a.s]) { if (!a.cap) a.cap = 1; const c = this.cageAt(a.s); this.place(a, c[0], c[1], c[2], a.dir); a.y = c[2]; a.vy = 0; return true; } if (a.cap) { a.cap = 0; const f = this.HO.map(q => [q, Math.min(...this.onis().map(s => Math.hypot(this.A[s].x - q[0], this.A[s].z - q[1])))]).sort((x, y) => y[1] - x[1])[0][0]; this.place(a, f[0], f[1], 0, f[2]); this.emit(a.s, 'rl'); }
    a.sf = this.inHole(a) ? a.sf + h : Math.max(0, a.sf - h * 2); void t; return false;
  }
  frozen(a, oni) { return this.W.rd.p === 2 || (oni && this.W.rd.p === 0); }
  speed(a) { return super.speed(a) * (1 - this.W.bg[a.s].length * .05); }
  act1(a, inp) { if (inp.ap && !this.dash(a) && this.isMe(a.s)) A.at('ng', .4); }
  bump(a) { super.bump(a); /* 巨人の足 */ for (const s of this.onis()) { const g = this.A[s], X = a.x - g.x, Z = a.z - g.z, d = Math.hypot(X, Z), m = 1.05; if (d < m && d > .01 && a.y < 2) { a.x = g.x + X / d * m; a.z = g.z + Z / d * m; } } }
  cageAt(s) { const i = this.hiders().indexOf(s); return [this.C[0] + (i - .5) * 1.3, this.C[1] + 5.4 > this.wd.Z - 2 ? this.C[1] - 3 : this.C[1] + 5, .25]; }

  /* ---- 出来事 ---- */
  on_gw(s, [x, z]) { const a = this.A[s]; if (!a.mine) { a.gb = WIND; a.gx = x; a.gz = z; } this.sfx(x, z, 'whoosh', .9, 40); }
  on_gr(s, [x, z]) {
    const a = this.A[s]; a.hit = this.simT; if (!a.mine) { a.gx = x; a.gz = z; a.gb = 0; } FX.smoke(x, .2, z, 12, '#ffffff', 1.2); FX.ring(x, 0, z, HR + .6, '#ffd38a'); this.sfx(x, z, 'stomp', 1, 45); const f = this.foc(), d = Math.hypot(f.x - x, f.z - z); if (d < 16) R.shake(.4 * (1 - d / 16)); if (!this.host || this.W.rd.p !== 1) return;
    for (const t of this.hiders()) { const b = this.A[t]; if (this.W.ct[t] || Math.hypot(b.x - x, b.z - z) > HR || b.y > 4.6 || this.under(b) || this.inHole(b)) continue; const n = this.W.bg[t].length; this.W.ct[t] = U.q(this.simT); for (const c of this.W.bg[t]) void c; this.W.bg[t] = ''; this.add(s, 3); this.hemit('ct', s, t, n); }
  }
  hon_ct([s, t]) { const b = this.A[t]; FX.burst(b.x, b.y + .8, b.z, 14, { col: ['#ffe14a', W1], sp: 5, k: 3, s: .22 }); this.sfx(b.x, b.z, 'cage', 1, 60); H.log(this.nm(s) + ' が ' + this.nm(t) + ' を つかまえた！', this.col(s)); if (this.isMe(t)) { H.banner('つかまった！ ' + CAGE + '秒 虫かごの中…', 'bad', 1700); H.vib([60, 40, 90]); } if (this.isMe(s)) FX.pop(b.x, 5, b.z, 'つかまえた！ +3', '#ffe27a', 1.3); }
  on_rl(s) { const a = this.A[s]; FX.smoke(a.x, .5, a.z, 6, W1, .5); if (this.isMe(s)) A.play('back'); }
  on_qk(s) { const a = this.A[s]; a.qT = this.simT; this.sfx(a.x, a.z, 'boom', .9, 50); for (let i = 0; i < 3; i++) FX.add({ x: a.x, y: .15 + i * .2, z: a.z, mesh: 'ring', s0: 1, s1: 13 - i * 3, sy: .01, col: '#ffd38a', life: .7 + i * .1, fade: 1, e: .8, a: .8, ease: 1 }); const f = this.foc(), d = Math.hypot(f.x - a.x, f.z - a.z); if (d < 22) R.shake(.55 * (1 - d / 22)); for (const t of this.hiders()) { const b = this.A[t]; if (!b.mine || this.W.ct[t] || this.inHole(b) || b.y > 3 || Math.hypot(b.x - a.x, b.z - a.z) > 12) continue; b.vy = 6.4; b.gr = false; b.dz = .95; if (this.isMe(t)) { H.vib(120); FX.pop(b.x, b.y + 2, b.z, 'うわっ！', '#ffd38a', 1); } } }

  /* ---- リーダー ---- */
  play(h) {
    const W = this.W, t = this.simT; for (const s of this.hiders()) { if (W.ct[s] && t - W.ct[s] > CAGE) W.ct[s] = 0; if (W.ct[s]) continue; const a = this.A[s]; W.sw.forEach((q, i) => { if (q[4] || W.bg[s].length >= MB || Math.hypot(a.x - q[0], a.z - q[2]) > .95 || Math.abs(a.y - q[1]) > 1.2) return; q[4] = U.q(t + 11); W.bg[s] += q[3]; this.hemit('sg', s, i); }); if (W.bg[s] && this.inHole(a)) { let n = 0; for (const c of W.bg[s]) n += SW[+c].p; const m = W.bg[s].length; W.bg[s] = ''; this.add(s, n); this.hemit('sd', s, n, m); } }
    W.sw.forEach((q, i) => { if (q[4] && t > q[4]) { const D = this.wd; W.sw[i] = this.newS(Math.random, i, D.good.filter(n => n.y > 1.6 && n.y < 9), D.good.filter(n => n.y > .5 && n.y <= 1.6), D.good.filter(n => n.y < .1)); } }); void h;
  }
  hon_sg([s, i]) { const q = this.W.sw[i], a = this.A[s]; this.sfx(a.x, a.z, 'coin', .7, 18); if (this.isMe(s)) FX.pop(a.x, a.y + 2, a.z, SW[q ? q[3] : 0].n + '！', '#ffe27a', .85); }
  hon_sd([s, n]) { const a = this.A[s]; this.sfx(a.x, a.z, 'fan', .9, 30); FX.confetti(a.x, 1, a.z, 12, 1, 5); H.log(this.nm(s) + ' が おかしを はこんだ +' + n, this.col(s)); if (this.isMe(s)) { FX.pop(a.x, a.y + 2.3, a.z, 'はこんだ！ +' + n, '#ffe27a', 1.1); H.vib(40); } }
  bonus() {} seekTxt() { return '巨人が 動きだした！'; } endTxt() { return 'おわり！'; }

  /* ---- CPU ---- */
  gGo(a, b, x, z, stop) { return TW.Kit.go(this.gg, a, b, x, z, stop); }
  think(a, b, h, p) {
    const o = { x: 0, y: 0 }, t = this.simT, W = this.W, lv = Math.max(0, this.lv); if (this.oni(a.s)) {
      if (p !== 1 || a.gb > 0) return o; /* 見えている こびとだけ 追う。家具の下・もふもふの中・物の かげは 見えない */ const E6 = [a.x, 6.2, a.z]; let e = null, bv = 1e9; for (const s of this.hiders()) { const q = this.A[s]; if (W.ct[s] || this.inHole(q)) continue; const d = Math.hypot(q.x - a.x, q.z - a.z), vis = d < [22, 30, 42][lv] && !q.cv && !this.under(q) && (d < 6 || this.wd.see(E6, [q.x, q.y + .9, q.z])); if (!vis && !(q === b.tg && t - (b.lt || 0) < [.4, .8, 1.2][lv])) continue; let v = d - W.bg[s].length * 1.5 - (q === b.tg ? 3 : 0); for (const k of this.onis()) if (k !== a.s && this.brain[k].tg === q) v += 7; if (v < bv) { bv = v; e = q; b.vz = vis; } }
      if (e) { if (b.vz) { b.lt = t; b.lp = [e.x, e.z]; } b.tg = e; } else { b.tg = null; /* 見うしなった: さいごに見た所を 手で さぐる。それでも いなければ 見回り */ if (b.lp && t - b.lt < [2.5, 4, 5.5][lv]) { const X = b.lp[0] - a.x, Z = b.lp[1] - a.z, d = Math.hypot(X, Z); if (d < REACH + 1.4) { if (Math.abs(U.wrap(Math.atan2(X, Z) - a.dir)) < .5 && a.cd <= 0 && Math.random() < h * [.3, .7, 1.2][lv]) o.ap = true; else if (d > 1) { o.x = X / d * .3; o.y = -Z / d * .3; } return o; } return this.mrg(o, this.gGo(a, b, b.lp[0], b.lp[1], REACH)); } b.lp = null; if (!b.go || t > b.gT || Math.hypot(b.go[0] - a.x, b.go[1] - a.z) < 5) { const L0 = W.sw.filter(q => !q[4]).map(q => [q[0], q[2]]).concat(this.HO.map(q => [q[0] * .82, q[1] * .82])); let g = null, gv = -1e9; for (let i = 0; i < 7; i++) { const q = U.pick(L0), d = Math.hypot(q[0] - a.x, q[1] - a.z); let v = Math.random() * 14 - Math.abs(d - 24) * .5; for (const k of this.onis()) if (k !== a.s) v += Math.min(24, Math.hypot(this.A[k].x - q[0], this.A[k].z - q[1])) * .5; if (v > gv) { gv = v; g = q; } } b.go = g; b.gT = t + 8; } return this.mrg(o, this.gGo(a, b, b.go[0], b.go[1], 3)); }
      const k = [.1, .32, .5][lv], X = e.x + e.vx * k - a.x, Z = e.z + e.vz * k - a.z, d = Math.hypot(X, Z), y = Math.atan2(X, Z), of = Math.abs(U.wrap(y - a.dir)); if (Math.abs(d - REACH) < HR * .75 && of < .3 && a.cd <= 0 && !this.under(e) && t > (b.gT || 0)) { o.ap = true; b.gT = t + [1.5, .8, .35][lv] * U.rr(.7, 1.3); return o; } if (a.cd2 <= 0 && d < 10 && Math.random() < h * [.15, .35, .6][lv]) { o.bp = true; return o; } if (d < REACH - .6) { /* 近すぎる: 少し さがる */ o.x = -Math.sin(y); o.y = Math.cos(y); if (of > .5) { o.x = Math.sin(y) * .2; o.y = -Math.cos(y) * .2; } return o; }
      return this.mrg(o, this.gGo(a, b, e.x, e.z, REACH - .4));
    }
    if (W.ct[a.s]) return o; const E = this.onis().map(s => this.A[s]), n = this.nearest(a, E), bag = W.bg[a.s].length; if (p === 1 && n && n.d < 7.5 && !this.under(a) && !this.inHole(a)) { const g = E.find(e => e.gb > 0 && Math.hypot(e.gx - a.x, e.gz - a.z) < HR + 1); if ((g || n.d < 5) && a.dc <= 0) o.ap = true; if (g) { const X = a.x - g.gx, Z = a.z - g.gz, l = Math.hypot(X, Z) || 1; o.x = X / l; o.y = -Z / l; return o; } if (!b.ru || t > b.ru) { b.ru = t + 1.2; const c = this.findNode(q => { const d = Math.hypot(q.x - a.x, q.z - a.z); if (d > 15 || q.y > 2) return -99; let v = -d * .5 + Math.random() * 3; for (const e of E) v += Math.min(14, Math.hypot(q.x - e.x, q.z - e.z)) * .7; if (this.wd.roof(q.x, q.z, q.y) < 6.5) v += 8; if (this.inHole(q)) v += 11; return v; }, 26); b.fl = [c.x, c.z, c.y]; } return this.mrg(o, this.route(a, b, b.fl, .5)); }
    if (this.inHole(a) && n && n.d < 8 && a.sf < 3 && !bag) return o; if (bag >= 2 || (bag && (W.bg[a.s].includes('2') || (b.bk || (b.bk = Math.random() < .4))))) { let H1 = null, hv = 1e9; for (const q of this.HO) { let v = Math.hypot(q[0] - a.x, q[1] - a.z); for (const e of E) v += Math.max(0, 9 - Math.hypot(e.x - q[0], e.z - q[1])) * 1.6; if (v < hv) { hv = v; H1 = q; } } return this.mrg(o, this.route(a, b, [H1[0], H1[1], 0], .4)); } b.bk = false;
    let q = null, qv = 1e9; for (const s of W.sw) { if (s[4]) continue; let v = Math.hypot(s[0] - a.x, s[2] - a.z) + s[1] * 1.6 - SW[s[3]].p; for (const e of E) v += Math.max(0, 10 - Math.hypot(e.x - s[0], e.z - s[2])) * 1.8; if (s === b.lq) v -= 3; if (b.no && b.no[s[0] + '_' + s[2]] > t) v += 50; if (v < qv) { qv = v; q = s; } } if (!q) return o; if (b.lq !== q) { b.lq = q; b.lT = t; } if (t - b.lT > 13) { (b.no || (b.no = {}))[q[0] + '_' + q[2]] = t + 20; b.lT = t; } const r = this.route(a, b, [q[0], q[2], q[1]], .2); if (r.no) (b.no || (b.no = {}))[q[0] + '_' + q[2]] = t + 20; return this.mrg(o, r);
  }

  /* ---- 画面 ---- */
  packH(a) { return [a.gb > 0 ? 1 : 0]; } unpackH() {}
  threat(F) { return this.onis().map(s => this.A[s]); }
  role(a) { return this.oni(a.s) ? ['🖐️ 巨人', 'on'] : this.W.ct[a.s] ? ['虫かごの中', 'ot'] : ['🍪 こびと', 'hi']; }
  scSub(s) { return this.over ? '' : this.oni(s) ? '巨人' : this.W.ct[s] ? '虫かご' : [...this.W.bg[s]].map(c => ['🍪', '🍬', '🍰'][+c]).join('') || 'こびと'; }
  acts(F, oni) { return oni ? ['つかむ', 'じしん', null, 0, F.cd2] : ['ダッシュ', F.cr ? '立つ' : 'しゃがむ', 'ジャンプ', F.dc, 0]; }
  say(F, oni, p, rm) { const W = this.W; if (p === 2) return ''; if (oni) return p === 0 ? 'あと ' + Math.ceil(rm) + '秒で 動けるよ' : 'こびとを 「つかむ」で つかまえよう。家具の下は むり！'; if (W.ct[F.s]) return 'あと ' + Math.ceil(Math.max(0, CAGE - (this.simT - W.ct[F.s]))) + '秒で 出られる'; const n = W.bg[F.s].length; if (n >= MB) return 'もう もてない！ 黄色い穴へ はこぼう'; if (n) return '黄色い穴へ はこぶと 点になる'; return 'おかしを ひろって 黄色い穴へ はこぼう'; }
  dots1(P, F) { super.dots1(P, F); const oni = this.oni(F.s); for (const h of this.HO) P.push([h[0], h[1], '#ffd23f', 3]); for (const q of this.W.sw) if (!q[4]) P.push([q[0], q[2], q[3] === 2 ? '#ff8fc0' : '#ffe9b0', 0]); for (const s of this.onis()) if (s !== F.s) P.push([this.A[s].x, this.A[s].z, '#ff4d3a', 2]); void oni; }
  camera(dt) { const F = this.watch(), g = this.oni(F.s); this.eyeH = g ? 6.6 : 1.3; this.camL = g ? 12.5 : undefined; this.fovv = g ? 60 : 62; if (this.gc !== g) { this.gc = g; this.cyy = this.bkk = this.cps = undefined; this.cp = g ? .62 : .24; } return super.camera(dt); }
  look(dt, F) { const c = this.cp; super.look(dt, F); if (this.oni(F.s) && this.cp < c && this.t - this.lkT > .7) this.cp = Math.max(this.cp, .6); }
  local1(h) { for (const s of this.onis()) { const a = this.A[s]; if (!a.mine && a.gb > 0) a.gb -= h; const v = Math.hypot(a.vx, a.vz); a.stT -= h * v; if (v > 1 && a.stT < 0) { a.stT = 3.3; this.sfx(a.x, a.z, 'stomp', .55, 26); const f = this.foc(), d = Math.hypot(f.x - a.x, f.z - a.z); if (!this.oni(f.s) && d < 12) R.shake(.13 * (1 - d / 12)); if (d < 26) FX.smoke(a.x + Math.sin(a.dir + 1.6) * .8, .1, a.z + Math.cos(a.dir + 1.6) * .8, 3, '#ffffff', .7); } } }
  drawOne(a, s, me, dt) {
    if (!this.oni(s)) { super.drawOne(a, s, me, dt); const B1 = this.W.bg[s]; if (!(me && this.near)) for (let i = 0; i < B1.length; i++) sweet(+B1[i], a.x, a.y + (a.dy || 0) + 1.62 + i * .62, a.z, .8, R.t + i); return; }
    const gb = a.gb > 0, u = gb ? 1 - a.gb / WIND : 0, af = cl(1 - (this.simT - (a.hit || -9)) / .4, 0, 1), q = cl(1 - (this.simT - (a.qT || -9)) / .5, 0, 1), rs = gb ? 2.6 - Math.pow(u, 3) * 1.4 : af > 0 ? 1.1 : 0; this.animal(a, { y: 0, s: GS, mv: a.mv * .8, onHead: HD.horns, armR: rs ? [.12, rs] : undefined, armL: rs ? [.12, rs] : undefined, pitch: gb ? .1 + u * .2 : af * .3, sq: q > 0 ? 1 - Math.sin(q * PI) * .16 : undefined, mouth: gb ? 'o' : undefined }); Mo.ring(a.x, .03, a.z, this.col(s), 2.1, .6); if (gb || af > 0) { Mo.ring(a.gx, .05, a.gz, '#ff4a3a', HR, .95); at('disc', a.gx, .04, a.gz, HR * (gb ? .3 + u * .7 : 1), 1, HR * (gb ? .3 + u * .7 : 1), '#ff4a3a', { a: .35, r: 0, ns: true }); /* 手 */ const hy = gb ? U.lerp(7, .9, Math.pow(u, 2.4)) : .7; at('sphl', a.gx, hy, a.gz, 1.35, .62, 1.35, TW.Mo.SP[this.who(s).sp].fur); for (let i = 0; i < 4; i++) { const an = a.dir + (i - 1.5) * .42; at('sphl', a.gx + Math.sin(an) * 1.35, hy - .1, a.gz + Math.cos(an) * 1.35, .42, .36, .42, TW.Mo.SP[this.who(s).sp].fur); } } else if (me && this.W.rd.p === 1) { const x = a.x + Math.sin(a.dir) * REACH, z = a.z + Math.cos(a.dir) * REACH; Mo.ring(x, .05, z, '#ffe27a', HR, .6); } if (!me) this.tag(a, 7.4);
  }
  draw0() {
    const W = this.W, T = R.t; for (const q of W.sw) { if (q[4]) continue; sweet(q[3], q[0], q[1] + .12 + Math.abs(Math.sin(T * 2.4 + q[0])) * .14, q[2], q[3] === 2 ? 1.5 : 1.25, T * 1.4 + q[0]); R.glow(q[0], q[1] + .7, q[2], q[3] === 2 ? 2 : 1.4, q[3] === 2 ? '#ff9ad0' : '#ffe27a', .28); }
    for (const h of this.HO) { at('disc', h[0], .05, h[1], HOR, 1, HOR, '#ffd23f', { a: .34, r: 0, ns: true }); at('ring', h[0], .06, h[1], HOR, 1, HOR, '#ffe98a', { a: .9, r: 0, ns: true, e: .7 }); R.glow(h[0], 1.3, h[1], 2.6, '#ffd23f', .25 + .08 * Math.sin(T * 4)); }
    /* 虫かご */ const c = this.cageAt(this.hiders()[0]), x = this.C[0], z = c[1]; at('rcyl', x, 0, z, 2.3, .24, 2.3, '#7fd0a0'); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; at('cyls', x + Math.sin(a) * 2.1, .2, z + Math.cos(a) * 2.1, .06, 2.8, .06, '#9fe6b8'); } at('rcyl', x, 3, z, 2.3, .24, 2.3, '#5ab884'); at('torush', x, 3.2, z, 1, 2, 1, '#5ab884');
  }
}
TW.def({ id: 'kyo', n: '巨人とこびと', sub: '巨人に つかまらずに おかしを はこぼう', cat: 'hide', cols: ['#7ac46a', '#fff0b8'], orient: 'land', dur: 184, bgm: 'sneak', mapd: MAPS, mapL: '部屋', cls: Kyo, score: v => v + '点',
  opts: o => '<span>時間</span>' + HD.seg(o, 'gt', ['80秒', '110秒', '60秒']) + '<span>巨人(個人戦)</span>' + HD.seg(o, 'gon', ['2人ずつ', '1人ずつ']), inf: o => '<em>' + (+o.sec ? o.sec + '秒' : ['80秒', '110秒', '60秒'][+o.gt || 0]) + '</em>', cupOpt: () => ({ gt: '0', gon: '0', sec: 55 }), pack: o => Object.assign({ t: +o.gt || 0, on: +o.gon || 0 }, +o.sec > 0 ? { sec: +o.sec } : {}),
  ctl: (t, m) => m ? [['スティック', '動く'], ['右を なぞる', '見まわす'], ['ボタン', 'つかむ・ダッシュ・しゃがむ']] : [['WASD', '動く'], ['マウス', '見まわす'], ['左クリック', 'つかむ・ダッシュ'], ['右クリック', 'じしん・しゃがむ'], ['スペース', 'ジャンプ', 'A']], pad: g => { const q = g.acts(g.foc(), g.oni(g.foc().s), 0); return ['cam', q[0], q[1], q[2]]; } });
WD.KMAPS = MAPS; void sm;
})();
