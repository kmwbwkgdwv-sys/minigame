/* mochi.js — もちもち合体。箱に もちを落とす。同じもちが くっつくと 1つ大きな もちになる
 *
 *  1人に1つの箱。もちの動き(円の物理)は その人の端末が計算して、場所だけを みんなに配る。
 *  落ちてくる もちの順番は 全員おなじ(cfg.seed)。大きな合体・れんさで 相手の箱に「石もち」が ふる。
 */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Input: I, Layout: L, Kit: K } = TW, cl = U.clamp, O = TW.Mochi = {};
const RD = O.RD = [.25, .35, .47, .6, .75, .92, 1.1, 1.3, 1.52, 1.78, .42], STN = 10, PT = [0, 1, 3, 6, 10, 15, 21, 28, 40, 60, 0], ATK = [0, 0, 0, 0, 0, 1, 1, 2, 4, 7], GR = 26, TOP = 1.15;
O.NM = ['こんぺいとう', 'きなこ玉', 'さくらもち', 'よもぎもち', 'みたらし', 'いちご大福', 'ずんだもち', 'あんころもち', '大福', 'かがみもち'];
/* w:横 l:赤い線の高さ c:底のまるみ s:底のかたむき pg:くぎ tl:ゆれ wd:風 e:はずみ */
const MAPS = O.MAPS = [
  { n: '木の枡', th: 'sakura', w: 6, l: 8.2 }, { n: '大きな お茶わん', th: 'matsuri', w: 6.6, l: 7.8, c: .13 }, { n: 'くぎの箱', th: 'autumn', w: 6.4, l: 8.4, pg: [[3.2, 3.6, .42]] }, { n: 'ゆらゆら舟', th: 'beach', w: 6, l: 8.2, tl: .2 }, { n: 'こがらしの山', th: 'snow', w: 6.2, l: 8.2, wd: 5 }, { n: 'ななめの坂', th: 'bamboo', w: 6.2, l: 8.4, s: .24 }, { n: 'ぽよぽよゼリー', th: 'candy', w: 6.2, l: 8.2, e: .62 }, { n: '2つのくぎ', th: 'lava', w: 7, l: 8, pg: [[2.1, 3.1, .34], [4.9, 3.1, .34]] }, { n: 'ふんわり月面', th: 'space', w: 6.4, l: 8.4, g: .4, e: .35 }, { n: '広くて ひくい箱', th: 'meadow', w: 7.8, l: 7 }
];
const AB = (() => { let s = ''; for (let i = 35; i < 127; i++) if (i !== 92) s += String.fromCharCode(i); return s; })(), NB = AB.length, e2 = v => { const n = cl(Math.round(v * (NB * NB - 1)), 0, NB * NB - 1); return AB[Math.floor(n / NB)] + AB[n % NB]; }, d2 = (s, i) => (AB.indexOf(s[i]) * NB + AB.indexOf(s[i + 1])) / (NB * NB - 1);
/* いまの半径(くっついた直後は ふくらむ途中) */
const rad = O.rad = p => p.t < .14 && p.r0 ? U.lerp(p.r0, RD[p.k], p.t / .14) : RD[p.k];

class Mochi extends TW.Game {
  init() {
    const o = this.cfg.opt || {}, M = this.map; this.dur = [90, 120, 180][o.t === undefined ? 1 : +o.t] || 120; this.jm = o.j === undefined ? 1 : +o.j; this.env = K.env(M.th); this.snap = 1e9; this.sd = this.cfg.seed % 99991; this.W0 = M.w; this.LH = M.l; this.sq = {};
    for (const s of this.slots) Object.assign(this.A[s], { x: 0, y: 0, z: 0, dir: 0, b: [], id: 0, n: 0, hx: M.w / 2, tx: M.w / 2, cd: 1, dq: false, kp: 0, gb: 0, gt: 0, ov: 0, fz: 0, ch: 0, lm: -9, jy: 0, mx: 0, dg: false });
    this.fly = []; this.dgp = null; if (!this.demo) I.onPtr = (k, p, e) => this.ptr(k, p, e); this.build();
  }
  dispose() { if (!this.demo) I.onPtr = null; if (this.unb) this.unb(); }
  foc() { return this.A[this.me] && ((this.cfg.pl[this.me] && !this.cfg.pl[this.me].b) || !this.onl) ? this.A[this.me] : this.A[this.slots[0]]; }
  me0() { const a = this.A[this.me]; return a && this.isMe(a.s) ? a : null; }
  near(s) { return s === this.foc().s; }
  late() { return this.simT > this.dur - 20; }
  /* i番目に落ちてくる もち(全員おなじ) */
  pc(i) { if (this.sq[i] !== undefined) return this.sq[i]; const v = U.hash(i * 5.17, this.sd + 3.1); let k = 0, t = 0; for (const w of [.26, .26, .22, .16, .1]) { t += w; if (v < t) break; k++; } if (i < 3) k = Math.min(1, k); return (this.sq[i] = Math.min(4, k)); }
  /* 底の高さ と 向き */
  fl(x) { const M = this.map, u = x - M.w / 2; return M.c ? M.c * u * u : M.s ? M.s * (x < M.w / 2 ? M.w / 2 - x : 0) * 2 * .5 + 0 : 0; }
  fn(x) { const d = (this.fl(x + .01) - this.fl(x - .01)) / .02, l = Math.hypot(d, 1); return [-d / l, 1 / l]; }
  tilt() { return this.map.tl && this.simT > 0 ? Math.sin(this.simT * .62) * this.map.tl * Math.min(1, this.simT / 4) : 0; }
  wind() { const t = this.simT; if (!this.map.wd || t < 6) return 0; const u = (t - 6) % 11; return u < 5 ? (Math.floor((t - 6) / 11) % 2 ? -1 : 1) * this.map.wd * Math.sin(u / 5 * Math.PI) : 0; }

  /* ---------- 1人の動き ---------- */
  step(a, inp, h, live) {
    if (!live) { if (this.W.ov) this.sim(a, h); return; } if (a.fz > 0) { a.fz -= h; a.dq = false; this.sim(a, h); return; } const k = this.pc(a.n), r = RD[k], W = this.W0; a.cd -= h;
    if (inp.x && !(this.isMe(a.s) && this.dgp)) a.tx = cl(a.tx + inp.x * h * (this.isMe(a.s) ? 6.4 : 1) * (inp.tx === undefined ? 1 : 0), 0, W); if (inp.tx !== undefined) a.tx = inp.tx; a.hx = cl(this.isMe(a.s) ? a.tx : a.hx + cl(a.tx - a.hx, -(inp.sp || 9) * h, (inp.sp || 9) * h), r + .02, W - r - .02);
    if (inp.ap || a.dq) { if (a.cd <= 0) { a.dq = false; this.put(a, k, a.hx, this.LH + TOP, -2.5); a.n++; a.cd = .42; a.mx++; if (this.near(a.s)) { A.at('hop', .7); H.vib(8); } } else a.dq = a.cd < .3; }
    /* 石もち */ if (a.gb > 0) { a.gt += h; if (a.gt > 1.5) { a.gt = .75; const m = Math.min(3, a.gb); a.gb -= m; for (let i = 0; i < m; i++) this.put(a, STN, U.lerp(.6, W - .6, (i + .2 + Math.random() * .6) / m), this.LH + TOP + 1.2 + i * .3, -1); if (this.near(a.s)) A.play('drop'); } } else a.gt = 0;
    this.sim(a, h); this.join(a); this.full(a, h);
  }
  put(a, k, x, y, vy) { a.id = (a.id + 1) % 88; if (a.b.length > 74) return; const p = { i: a.id, k, x, y, vx: 0, vy, px: x, py: y, an: 0, t: 0, sq: 0 }; a.b.push(p); return p; }
  /* 円の物理。めりこみを 直してから 速さを決める(積んでも ふるえない) */
  sim(a, h) {
    const M = this.map, B = a.b, n = B.length, W = this.W0, S = 3, d = h / S, G = GR * (M.g || 1), tl = this.tilt(), gx = Math.sin(tl) * G + this.wind(), gy = -Math.cos(tl) * G, e = M.e || 0; for (const p of B) { p.t += h; p.rr = rad(p); p.m = p.rr * p.rr * (p.k === STN ? 1.5 : 1); p.sq = Math.max(0, p.sq - h * 4); }
    for (let q = 0; q < S; q++) {
      for (const p of B) { p.vx += gx * d; p.vy += gy * d; const v = Math.hypot(p.vx, p.vy); if (v > 12) { p.vx *= 12 / v; p.vy *= 12 / v; } p.v0 = p.vy; p.px = p.x; p.py = p.y; p.x += p.vx * d; p.y += p.vy * d; p.hf = 0; }
      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < n; i++) { const p = B[i]; for (let j = i + 1; j < n; j++) { const o = B[j], X = p.x - o.x, m = p.rr + o.rr; if (X > m || X < -m) continue; const Y = p.y - o.y, dd = X * X + Y * Y; if (dd >= m * m || dd < 1e-9) continue; const l = Math.sqrt(dd), nx = X / l, ny = Y / l, pe = m - l, wi = o.m / (p.m + o.m), wj = 1 - wi; p.x += nx * pe * wi; p.y += ny * pe * wi; o.x -= nx * pe * wj; o.y -= ny * pe * wj; /* まさつ */ const tx = -ny, ty = nx, sl = ((p.x - p.px) - (o.x - o.px)) * tx + ((p.y - p.py) - (o.y - o.py)) * ty, c = cl(sl, -pe * .32, pe * .32); p.x -= tx * c * wi; p.y -= ty * c * wi; o.x += tx * c * wj; o.y += ty * c * wj; } }
        for (const p of B) { const r = p.rr; if (p.x < r) p.x = r; else if (p.x > W - r) p.x = W - r; const f = this.fl(p.x), N = M.c || M.s ? this.fn(p.x) : [0, 1], pe = r - (p.y - f) * N[1]; if (pe > 0) { p.x += N[0] * pe; p.y += N[1] * pe; const sl = (p.x - p.px) * N[1] - (p.y - p.py) * N[0], c = cl(sl, -pe * .3, pe * .3); p.x -= N[1] * c; p.y += N[0] * c; p.hf = Math.max(p.hf, pe); } if (M.pg) for (const g of M.pg) { const X = p.x - g[0], Y = p.y - g[1], l = Math.hypot(X, Y) || .01, m = r + g[2]; if (l < m) { p.x += X / l * (m - l); p.y += Y / l * (m - l); } } }
      }
      for (const p of B) { p.vx = (p.x - p.px) / d; p.vy = (p.y - p.py) / d; const hit = p.v0 < -3.2 && p.vy > p.v0 + 2.2; if (hit) { p.sq = Math.min(1, Math.max(p.sq, -p.v0 * .09)); if (e) p.vy = Math.max(p.vy, -p.v0 * e); } p.vx *= 1 - .35 * d; p.an -= p.vx * d / p.rr * .75; }
    }
  }
  /* 同じもちが さわったら くっつく */
  join(a) {
    const B = a.b; for (let i = 0; i < B.length; i++) { const p = B[i]; if (p.k === STN || p.t < .1) continue; for (let j = i + 1; j < B.length; j++) { const o = B[j]; if (o.k !== p.k || o.t < .1) continue; const m = (p.rr || rad(p)) + (o.rr || rad(o)) + .03, X = p.x - o.x, Y = p.y - o.y; if (X * X + Y * Y > m * m) continue; const k = p.k, x = (p.x + o.x) / 2, y = (p.y + o.y) / 2; B.splice(j, 1); B.splice(i, 1); a.ch = this.simT - a.lm < 1.15 ? a.ch + 1 : 1; a.lm = this.simT; const R1 = k < 9 ? RD[k + 1] : 2.2; if (k < 9) { const q = this.put(a, k + 1, x, y, (p.vy + o.vy) * .3); if (q) { q.vx = (p.vx + o.vx) * .3; q.r0 = RD[k] * 1.05; q.an = p.an; q.sq = 1; } }
      let br = 0; for (let u = B.length - 1; u >= 0; u--) { const g = B[u]; if (g.k === STN && Math.hypot(g.x - x, g.y - y) < R1 + RD[STN] + .32) { B.splice(u, 1); br++; } } const pt = Math.round((PT[Math.min(10, k + 1)] || 120) * (1 + (a.ch - 1) * .25) * (this.late() ? 2 : 1)) + br * 2; a.kp += pt; this.emit(a.s, 'mg', k + 1, U.q(x), U.q(y), a.ch, pt, br); const n = (ATK[Math.min(9, k + 1)] || 0) + (a.ch >= 6 ? 2 : a.ch >= 4 ? 1 : 0); if (n && this.jm) { /* まず 自分に ふる分を へらす */ const c = Math.min(a.gb, n); a.gb -= c; const F = this.foes(a.s).map(f => [f, (this.A[f].kp + 20) * (.5 + Math.random())]).sort((u, v) => v[1] - u[1]); if (n - c > 0 && F.length) this.emit(a.s, 'at', F[0][0], n - c); } return; } }
  }
  /* あふれた */
  full(a, h) { let o = false; for (const p of a.b) if (p.t > 1.1 && p.y + rad(p) > this.LH && Math.abs(p.vy) < 2) { o = true; break; } a.ov = o ? a.ov + h : Math.max(0, a.ov - h * 1.6); if (a.ov > 2.4) { a.ov = 0; const y = this.LH * .42; this.emit(a.s, 'ko', a.b.filter(p => p.y > y).length); a.b = a.b.filter(p => p.y <= y); a.kp = Math.max(0, a.kp - 80); a.fz = 2.6; a.gb = 0; a.ch = 0; } }

  /* ---------- 指 ---------- */
  ptr(k, p, e) {
    const a = this.me0(); if (!a || !this.live()) { if (k === 'up') this.dgp = null; return k === 'down' && !!a; } const id = e.pointerId;
    if (e.pointerType === 'mouse') { if (k === 'move' || k === 'down') a.tx = this.bx(p); if (k === 'down' && e.button === 0) a.dq = true; return k !== 'up'; }
    if (k === 'down') { this.dgp = id; a.tx = this.bx(p); return true; } if (this.dgp !== id) return false; if (k === 'move') { a.tx = this.bx(p); return true; } this.dgp = null; if (e.type !== 'pointercancel') { a.tx = this.bx(p); a.dq = true; } return true;
  }

  /* ---------- 出来事 ---------- */
  on_mg(s, [k, x, y, ch, pt, br]) {
    const a = this.A[s], me = this.near(s), w = this.wp(s, x, y); a.jy = Math.min(1, .45 + k * .07); if (!a.mine) a.ch = ch; this.fxM(s, k, w, br); if (me) { A.chain(Math.max(1, Math.min(10, k + ch - 1))); if (k > 4) { A.play('plop'); H.vib(k * 5); } if (k > 6) { A.at('fan', .7); R.shake(.1 + k * .02); } FX.pop(w[0], w[1] + .5, 1.4, '+' + pt, ch > 1 ? '#ffd23f' : '#ffffff', .62 + k * .07); if (ch > 1) { this.chT = this.simT; this.chN = ch; } if (k > 6 && k > (a.bs || 0)) { a.bs = k; H.banner(k > 9 ? 'かがみもちが はじけた！' : O.NM[k] + ' できた！', 'good', 1400); } }
  }
  on_at(s, [f, n]) { const b = this.A[f]; if (!b) return; if (b.mine && b.fz <= 0) b.gb = Math.min(12, b.gb + n); this.fly.push({ a: s, b: f, n, t: 0 }); if (this.near(s)) A.at('launch', .6); }
  on_ko(s, [n]) { const a = this.A[s], me = this.near(s); if (!a.mine) { a.fz = 2.6; } const y0 = this.LH * .42; for (let i = 0; i < Math.min(14, n + 4); i++) { const w = this.wp(s, Math.random() * this.W0, U.rr(y0, this.LH)); FX.add({ x: w[0], y: w[1], z: 1, vx: U.rr(-7, 7) * w[3], vy: U.rr(5, 12) * w[3], vz: U.rr(0, 3), g: 16 * w[3], life: 1.1, mesh: 'sphl', s0: .5 * w[3], s1: .4 * w[3], col: U.pick(['#ffffff', '#ff9ab8', '#8fd07a', '#e8b84a']), vr: 4 }); } if (me) { A.play('boom'); H.vib(160); R.shake(.4); H.banner('あふれた！ −80点', 'bad', 1700); } }
  hostStep() { for (const s of this.slots) this.W.sc[s] = this.A[s].kp; }
  local(h, live) {
    for (let i = this.fly.length - 1; i >= 0; i--) { const f = this.fly[i]; f.t += h; if (f.t > .7) { this.fly.splice(i, 1); if (this.near(f.b)) { A.at('bonk', .7); } } }
    for (const s of this.slots) { const a = this.A[s]; a.jy = Math.max(0, a.jy - h * 1.6); if (!a.mine) { if (a.fz > 0) a.fz -= h; const k = 1 - Math.exp(-h * 14); for (const p of a.b) { p.t += h; p.sq = Math.max(0, p.sq - h * 4); if (p.tx !== undefined) { const dx = (p.tx - p.x) * k; p.x += dx; p.y += (p.ty - p.y) * k; p.an -= dx / RD[p.k] * .75; } } if (a.h2 !== undefined) a.hx = U.damp(a.hx, a.h2, 18, h); } }
    if (live && !this.lt && this.late()) { this.lt = 1; if (this.simT < this.dur - 18) { H.banner('ラスト20秒！ 点が2ばい', 'good', 1500); A.play('gong'); } }
  }
  timeUp() { for (const s of this.slots) this.W.sc[s] = this.A[s].kp; let b = null; for (const s of this.slots) for (const p of this.A[s].b) if (p.k < STN && (!b || p.k > b[1])) b = [s, p.k]; this.finish(null, b ? 'いちばん大きい もち: ' + this.nm(b[0]) + 'の ' + O.NM[b[1]] : ''); }
  onOver() { for (const s of this.slots) if (this.winSlots().includes(s)) { const w = this.wp(s, this.W0 / 2, this.LH); FX.confetti(w[0], w[1], 2, 30, 2, 6); } }
  scSub(s) { let m = -1; for (const p of this.A[s].b) if (p.k < STN && p.k > m) m = p.k; return m < 0 ? '' : O.NM[m]; }

  /* ---------- CPU: 14か所に 落としてみて、いちばん良い所 ---------- */
  land(a, k, x) { const r = RD[k]; let y = r + this.fl(x), c = null; for (const p of a.b) { const m = r + RD[p.k], d = Math.abs(p.x - x); if (d >= m) continue; const q = p.y + Math.sqrt(m * m - d * d); if (q > y) { y = q; c = p; } } if (this.map.pg) for (const g of this.map.pg) { const m = r + g[2], d = Math.abs(g[0] - x); if (d < m) { const q = g[1] + Math.sqrt(m * m - d * d); if (q > y) { y = q; c = null; } } } return [y, c]; }
  bot(a, b, h) {
    const lv = this.demo ? 2 : this.lv, W = this.W0; if (a.fz > 0) return {}; if (b.n !== a.n) { b.n = a.n; b.t = [1.25, .85, .6][lv] * U.rr(.75, 1.3); const k = this.pc(a.n), r = RD[k]; let bs = -1e9; for (let i = 0; i < 16; i++) { const x = U.lerp(r + .03, W - r - .03, i / 15), [y, c] = this.land(a, k, x); let v = -y * 1.35; if (c) { if (c.k === k) v += 15 + k * 2; else if (c.k === k + 1) v += 1.6; else if (c.k < k) v -= 3.2; else if (c.k === STN) v -= .5; } for (const p of a.b) if (p.k === k && p !== c && Math.hypot(p.x - x, p.y - y) < (r + RD[p.k]) * 1.35) v += 5; v += Math.random() * [7, 3, 1][lv]; v -= Math.abs(x - W * .5) < 1 && k < 2 ? .4 : 0; if (v > bs) { bs = v; b.x = x; } } }
    b.t -= h; const o = { tx: b.x, sp: [6, 9, 13][lv] }; if (b.t <= 0 && Math.abs(a.hx - b.x) < .06 && a.cd <= 0) o.ap = true; return o;
  }
  /* ---------- 通信 ---------- */
  packX(a) { let s = ''; for (const p of a.b) s += AB[p.i] + AB[p.k] + e2(p.x / 10) + e2(p.y / 13); return [s, U.q(a.hx), a.n, a.kp, a.gb, a.fz > 0 ? U.q(a.fz) : 0, a.ch, U.q(a.ov)]; }
  unpackX(a, r, i) { const s = String(r[i]), M = new Map(); for (const p of a.b) M.set(p.i, p); const B = []; for (let q = 0; q + 5 < s.length; q += 6) { const id = AB.indexOf(s[q]), k = AB.indexOf(s[q + 1]), x = d2(s, q + 2) * 10, y = d2(s, q + 4) * 13; let p = M.get(id); if (!p || p.k !== k) p = { i: id, k, x, y, vx: 0, vy: 0, px: x, py: y, an: 0, t: .01, sq: k ? 1 : 0, r0: k > 0 && k < STN ? RD[k - 1] : 0 }; p.tx = x; p.ty = y; B.push(p); } a.b = B; a.h2 = r[i + 1]; a.n = r[i + 2]; a.kp = r[i + 3]; a.gb = r[i + 4]; if (!r[i + 5]) a.fz = 0; else if (a.fz <= 0) a.fz = r[i + 5]; a.ch = r[i + 6]; a.ov = r[i + 7]; }
  adopt(a) { for (const p of a.b) { if (p.tx !== undefined) { p.x = p.tx; p.y = p.ty; } delete p.tx; p.vx = p.vy = 0; p.id = p.i; a.id = Math.max(a.id, p.i); } a.id = a.b.length ? a.b[a.b.length - 1].i : a.id; a.cd = .5; a.tx = a.hx; a.lm = this.simT; }
}
TW.MochiG = Mochi; O.K = { STN, TOP };
const sg = (o, k, d, L2) => '<div class="seg" data-o="' + k + '">' + L2.map((t, i) => '<button data-v="' + i + '" class="' + ((o[k] === undefined ? d : o[k]) === String(i) ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
TW.def({ id: 'mochi', n: 'もちもち合体', sub: '同じもちを くっつけて 大きくする', cols: ['#ff9ab8', '#8fd07a'], orient: 'any', dur: 120, bgm: 'sg3', mapd: MAPS, mapL: '箱', cls: Mochi, score: v => v + '点',
  opts: o => { if (!o.mt || !'012'.includes(o.mt)) o.mt = '1'; if (!o.mj || !'01'.includes(o.mj)) o.mj = '1'; return '<span>時間</span>' + sg(o, 'mt', '1', ['1分半', '2分', '3分']) + '<span>石もちの おじゃま</span>' + sg(o, 'mj', '1', ['なし', 'あり']); }, inf: o => '<em>' + ['1分半', '2分', '3分'][o.mt === undefined ? 1 : +o.mt] + '</em>' + (o.mj === '0' ? '<em>おじゃまなし</em>' : ''), cupOpt: () => ({ mt: '0', mj: '1' }), pack: o => ({ t: cl(o.mt === undefined ? 1 : +o.mt, 0, 2), j: o.mj === '0' ? 0 : 1 }),
  ctl: (t, m) => m ? [['画面を なぞる', '落とす所を ねらう'], ['指を はなす', 'もちを 落とす', 'A']] : [['マウス か A / D', '落とす所を ねらう'], ['クリック か スペース', 'もちを 落とす', 'A']], pad: () => ['none', null, null] });
})();
