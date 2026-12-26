/* uso.js — うそつき茶屋。うそを見やぶるゲーム(カード・おに札入り・サイコロ)
 *  カード  : 毎回「だんご」「おちゃ」「おにぎり」のどれか1つが お題。1〜3枚を伏せて「ぜんぶお題の札です」と言う
 *            つぎの人は 自分も出すか「うそだ！」と言う。負けた人は 頭の上のひもを1本引く(6本のうち1本は 金だらい)
 *  サイコロ: 全員のサイコロを合わせて「〇の目が n こ以上」と言いあう。1 は なんでも。負けた人は げきからジュース(2杯でアウト)
 *  G={md:'c'|'o'|'s', out, od, rd, h, kd, la, pl, bad:[はずれのひも], pul:[引いたひも], dc, life, bid} */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, Mo, CD, Table, shuf } = TW, A = TW.Audio, H = TW.HUD, L = TW.Layout, PI = Math.PI, TAU = PI * 2, { TY, EZ, HY, RS, SIT } = Table, esc = U.esc, at = R.at, N0 = { r: 0 }, GL = { g: .9 }, sm = U.smooth, TEA = CD.TEA, HC = ['#ff5148', '#ffc21a', '#35c46a', '#2f8bff', '#b48cff', '#ff8fc0'];
const kind = id => id > 17 ? 'w' : String(id / 6 | 0), RY = 2.5;
const tail = (n, k, p) => { if (k <= 0) return 1; if (k > n) return 0; let s = 0, c = Math.pow(1 - p, n); for (let i = 0; i <= n; i++) { if (i >= k) s += c; c = c * (n - i) / (i + 1) * p / (1 - p); } return Math.min(1, s); };

class Uso extends Table {
  setup() { this.back = 'b0'; const md = { 0: 'c', 1: 'o', 2: 's' }[this.cfg.opt.m || '0'] || 'c'; if (!this.G.md) this.W.G = { md, out: [0, 0, 0, 0], od: [], rd: 0, h: [[], [], [], []], kd: 0, la: null, pl: [], bad: [0, 1, 2, 3].map(() => Math.floor(Math.random() * 6)), pul: [[], [], [], []], dc: [[], [], [], []], life: [2, 2, 2, 2], bid: null }; this.nb = 1; this.fb = 2;
    this.uD = document.createElement('div'); this.uD.className = 'c-dice'; this.ui.appendChild(this.uD); this.uN = document.createElement('div'); this.uN.className = 'c-big'; this.ui.insertBefore(this.uN, this.ui.firstChild); this.uB2 = document.createElement('div'); this.uB2.className = 'c-bid'; this.ui.appendChild(this.uB2); this.uT = document.createElement('div'); this.uT.className = 'c-tarai'; this.uT.style.display = 'none'; this.ui.insertBefore(this.uT, this.ui.firstChild); }
  hs(s) { return this.G.h[s]; }
  get dic() { return this.G.md === 's'; }
  key(id) { return typeof id === 'string' ? super.key(id) : this.oni(id) ? 'uo' + this.G.kd : 'u' + kind(id); }
  oni(id) { return this.G.md === 'o' && id === this.G.kd * 6; }
  truth(id) { const k = kind(id); return k === 'w' || k === String(this.G.kd); }
  out(s) { return !!this.G.out[s]; }
  alive() { return this.slots.filter(s => !this.G.out[s]); }
  nx(s, ok) { return this.after(s, k => !this.G.out[k] && (!ok || ok(k))); }
  dirN() { return 1; }
  begin() { this.round1(this.slots[Math.floor(Math.random() * this.n)]); }
  round1(s) { const G = this.G; G.rd++; s = G.out[s] ? this.nx(s) : s; if (this.dic) { G.bid = null; this.alive().forEach(k => { G.dc[k] = Array.from({ length: 5 }, () => 1 + Math.floor(Math.random() * 6)).sort(); }); this.go('roll', s); return; } G.kd = Math.floor(Math.random() * 3); G.la = null; G.pl = []; G.h = [[], [], [], []]; const D = shuf([...Array(20).keys()]); for (let i = 0; i < 5; i++) this.alive().forEach(k => G.h[k].push(D.pop())); this.alive().forEach(k => G.h[k].sort((a, b) => a - b)); this.go('open', s); }
  drop(s) { const G = this.G; G.out[s] = 1; G.od.push(s); G.h[s] = []; G.dc[s] = []; }
  over1() { const G = this.G; if (this.alive().length > 1) return false; const v = [0, 0, 0, 0]; G.od.forEach((k, i) => { v[k] = i; }); this.alive().forEach(k => { v[k] = this.n - 1; }); if (!this.alive().length) { const l = this.lastL || []; l.forEach(k => { v[k] = this.n - 1; }); } this.finish(v, ''); return true; }
  /* ひもを引かせる人たち(1人ずつ) */
  himo(Q, nx) { this.go('himo', Q[0], { r: Q.slice(1), nx }); }
  caught(s) { const G = this.G, la = G.la; this.go('call', s, { o: la.s, c: la.c, lie: la.c.every(c => this.truth(c)) ? 0 : 1, oni: la.c.some(c => this.oni(c)) ? 1 : 0 }); }
  /* その目の数(1 は なんでも) */
  count(f) { return this.alive().reduce((n, s) => n + this.G.dc[s].filter(x => x === f || x === 1).length, 0); }
  total() { return this.alive().length * 5; }
  okb(n, f) { const b = this.G.bid; return n >= 1 && n <= this.total() && f >= 2 && f <= 6 && (!b || n > b.n || (n === b.n && f > b.f)); }

  /* ---- 目線・人・カメラ ---- */
  focus(s) { const W = this.W, d = W.d; if (W.ph === 'himo' || W.ph === 'pull') { if (s === W.s) return [this.seat(s).x, 2.6, this.seat(s).z - .01]; return this.eyeOf(W.s); } if (W.ph === 'juice') return d.L.includes(s) ? null : this.eyeOf(d.L[0]); if (W.ph === 'call' || W.ph === 'jcall') return s === W.s ? this.eyeOf(d.o) : s === d.o ? this.eyeOf(W.s) : [0, TY, 0]; return null; }
  fanN(s) { return this.hs(s).length; }
  tagOff(s) { return ['himo', 'pull', 'jcall'].includes(this.W.ph) || (Math.abs(this.seat(s).ux) < .3 && ['call', 'open'].includes(this.W.ph)); }
  badge(s) { const G = this.G; if (G.out[s]) return 'アウト'; return this.dic ? TW.Art.icon('cupdrink').repeat(Math.max(0, G.life[s])) : this.hs(s).length + '枚' + (G.pul[s].length ? ' <em>はずれ1／' + (6 - G.pul[s].length) + '</em>' : ''); }
  camAim() {
    const W = this.W, d = W.d; if (W.ph === 'himo' || (W.ph === 'pull' && this.el < 1.9)) { if (W.s === this.my) return { eye: [0, 1.72, EZ - .1], at: [0, RY - .12, EZ - 1.5], k: 5 }; const q = this.seat(W.s), dx = q.x, dz = q.z - EZ, l = Math.hypot(dx, dz), r = Math.max(2.3, l - 1.5); return { eye: [q.x - dx / l * r, 1.75, q.z - dz / l * r], at: [q.x, 1.72, q.z], k: 4.5 }; } return null;
  }
  pose(s) {
    const W = this.W, G = this.G, d = W.d, el = this.el; if (G.out[s] && !(W.s === s && W.ph === 'pull')) return this.dic ? { eye: 'x', armL: [.4, .1], armR: [.4, .1], tint: '#ff6a4a', tk: .35, gaze: [this.A[s].gy, .45] } : { eye: 'x', armL: [.4, .1], armR: [.4, .1], gaze: [0, .25], onHead: () => tarai(0, .42, 0, 1, .1) };
    if (W.ph === 'himo' && W.s === s) return { eye: 'w', armR: [2.7, .1], armL: [.4, .6] }; if (W.ph === 'pull' && W.s === s) { if (el < .75) return { eye: 'c', armR: [2.6 - sm(.3, .6, el) * .7, .2], armL: [.4, .6] }; if (d.b) { const k = el - 1.05; return { eye: k > 0 ? 'x' : 'w', mouth: 'o', sq: k > 0 ? 1 - .42 * Math.exp(-k * 5) * Math.abs(Math.cos(k * 14)) : 1, stun: k > .1, onHead: k > 0 ? () => tarai(0, .42, 0, 1, .1 + Math.sin(k * 16) * .3 * Math.exp(-k * 3)) : undefined }; } return { eye: el > 1 ? 'h' : 'c', cheer: el > 1.1 }; }
    if (W.ph === 'juice' && d.L.includes(s)) { const k = el; return k < 1.2 ? { armR: [.35, 2.0], armL: [.35, .8], gaze: [this.A[s].gy, -.35 * sm(.3, .7, k)], tool: (h, x, y, z) => { if (h > 0) glass(x, y + .1, z, 1 - sm(.5, 1.1, k)); } } : { tint: '#ff3a22', tk: U.clamp((k - 1.2) * 1.6, 0, .75), mouth: 'o', eye: 'x', hot: 1, htilt: Math.sin(k * 26) * .1, armL: [1.7, .6], armR: [1.7, .6] }; }
    if (W.ph === 'roll' && !G.out[s]) return { armL: [.12, 1.35 + Math.sin(el * 26) * .16], armR: [.12, 1.35 + Math.sin(el * 26) * .16] }; return null;
  }
  camX(e, y, p) { /* 金だらいが 自分に当たる */ const W = this.W, el = this.el; if (W.ph !== 'pull' || W.s !== this.my || !W.d.b || el < 1.02) return null; const k = el - 1.02, q = Math.exp(-k * 3); return { e: [e[0] + Math.sin(k * 23) * .1 * q, e[1] - .3 * q, e[2]], y: y + Math.sin(k * 17) * .1 * q, p: p - .25 * q * Math.abs(Math.cos(k * 9)) }; }

  /* ---- 絵 ---- */
  cards() {
    const G = this.G, W = this.W, me = this.my, d = W.d, el = this.el; if (this.t < 0 || !W.ph) return; if (this.dic) { this.diceDraw(); return; }
    /* お題の札を 真ん中に立てる */ const op = W.ph === 'open' ? sm(.1, .5, el) : 1, k = 'u' + G.kd; R.save(); R.move(-.66, 0, -.3); R.ry(.22); at('rbox', 0, TY + .03, 0, .46, .07, .18, '#7a4a2e', { g: .4 }); R.move(0, TY + .05 + .27 * op, 0); R.rx(-.42); R.ry((1 - op) * PI); at('card', 0, 0, 0, .4, .4, .016, '#fffaf0', N0); R.move(0, 0, .011); R.decal(CD.tex(k), .4, .4 * CD.RATIO); R.restore();
    const dl = W.ph === 'open'; for (const s of this.slots) { const o = { z: G.rd, dl: dl ? (id, i) => .55 + i * .1 + this.slots.indexOf(s) * .025 : null }; if (s === me) this.putMine(this.hs(s), Object.assign(o, { face: id => this.key(id), x: { snd: 'cdeal' } })); else this.putFan(s, this.hs(s), Object.assign(o, { c: () => ({ snd: 'cdeal' }) })); }
    const sh = W.ph === 'call' && el > .7 && G.la ? G.la.c : [], end = .7 + sh.length * .42 + .3; G.pl.forEach((id, i) => { const j = sh.indexOf(id); if (j >= 0) { this.put(id, 'cl', ...this.show(j, sh.length, { s: 1.75, g: 1.12, w: 2.6, z: .2, y: .1 }), { k: this.key(id), s: 1.75, dl: j * .42, snd: 'cflip', d: .34, hi: el > end ? (this.oni(id) ? '#ffd23f' : this.truth(id) ? '#5ee08a' : '#ff5148') : null }); return; } const n = G.la ? G.la.c.indexOf(id) : -1; if (n >= 0) { const f = this.front(G.la.s, .36, (n - (G.la.c.length - 1) / 2) * .26); this.put(id, 'pl', f[0], TY + .05 + n * .01, f[1] + .1, this.seat(G.la.s).th + (U.hash(id, 6) - .5) * .3, PI / 2, 0, { k: null, s: 1.05, snd: 'cput' }); } else { const a = U.hash(id, 6) * 6.28, r = U.hash(id, 7) * .2; this.put(id, 'pl', Math.sin(a) * r, TY + .012 + i * .006, .12 + Math.cos(a) * r, a, PI / 2, 0, { k: null, s: 1, dim: 1 }); } });
  }
  diceDraw() {
    const G = this.G, W = this.W, d = W.d, el = this.el, rev = W.ph === 'jcall', t0 = .9; let c = 0; const M = rev ? d.m : []; for (const s of this.slots) {
      if (G.out[s]) continue; const me = s === this.my, r = me ? .98 : 1.02, f = this.front(s, r), up = W.ph === 'roll' ? .06 + Math.abs(Math.sin(el * 13)) * .16 * (1 - sm(1.2, 1.5, el)) : rev ? sm(.35, t0, el) * .75 : 0, sh = W.ph === 'roll' ? Math.sin(el * 26) * .05 * (1 - sm(1.2, 1.5, el)) : 0, q = this.seat(s); R.save(); if (me) R.move(f[0] + sh - (rev ? up * 1.5 : 0), TY + (rev ? up * .1 : up), f[1] + (rev ? up * .3 : 0)); else R.move(f[0] + sh + (rev ? q.ux * up * .35 : 0), TY + up, f[1] + (rev ? q.uz * up * .35 : 0)); if (rev && !me) { R.ry(q.th); R.rx(up * 1.2); } at('frus', 0, 0, 0, .27, .38, .27, '#8a4a2a', { p: 13, c2: '#7a3f22', s: 12, r: .5 }); at('torust', 0, .02, 0, .265, .22, .265, '#ffc21a', GL); at('torust', 0, .36, 0, .19, .2, .19, '#ffc21a', GL); R.restore();
      if (rev) G.dc[s].forEach((n, i) => { const g0 = this.front(s, me ? .8 : .92), g = [g0[0] + (i < 3 ? i - 1 : i - 3.5) * .25, g0[1] + (i < 3 ? -.1 : .16)], hit = M.findIndex(m => m[0] === s && m[1] === i), on = hit >= 0 && el > t0 + .35 + hit * .2, pp = on ? Math.max(0, 1 - (el - t0 - .35 - hit * .2) * 4) : 0; this.die3(g[0], TY + .12 + pp * .12, g[1], n, .21 + pp * .05, on ? '#ffd23f' : null, !on && el > t0 + .4 + M.length * .2); });
    }
  }
  die3(x, y, z, n, s, hi, dim) { R.save(); R.move(x, y, z); R.rx(-.95); if (hi) at('rbox', 0, 0, -.02, s * 1.22, s * 1.22, s * .5, hi, { e: 1, r: 0, ns: true }); at('rbox', 0, 0, 0, s, s, s * .72, '#f7f1e2', N0); R.move(0, 0, s * .36 + .004); R.decal(CD.dtex(n), s * .96, s * .96, 1, dim ? [.62, .62, .68] : null); R.restore(); }
  deco() {
    const W = this.W, G = this.G, d = W.d, el = this.el, s = W.s; if (W.ph === 'himo' || W.ph === 'pull') {
      const me = s === this.my, q = this.seat(s), x0 = me ? 0 : q.x, z0 = me ? EZ - 1.45 : q.z, ry = me ? 0 : Math.atan2(-q.x, EZ - q.z), y0 = me ? RY : 2.12, k = me ? 1 : 1.0, P = G.pul[s], done = W.ph === 'pull', fall = done && d.b ? Math.max(0, el - .78) : 0; R.save(); R.move(x0, y0, z0); R.ry(ry); at('rbox', 0, .02, 0, 1.5 * k, .07, .16, '#7a4a2e', { g: .4 }); for (const j of [-1, 1]) { R.limb(j * .7 * k, .02, 0, j * .7 * k, 1.6, 0, .02, '#e9dcc6', N0, 'cyll'); }
      for (let i = 0; i < 6; i++) { const hx = (i - 2.5) * .235 * k, pd = P.includes(i), now = done && d.i === i, ln = pd && !now ? .16 : .42 + (now ? sm(.3, .55, el) * .2 : 0) + (W.ph === 'himo' && this.hvS === i && me ? .06 : 0), sw = Math.sin(this.t * 2 + i) * .02; R.limb(hx, 0, 0, hx + sw, -ln, 0, .012, pd && !now ? '#8a8496' : '#fff6e2', N0, 'cyll'); at('sphl', hx + sw, -ln - .04, 0, .065, .065, .065, pd && !now ? '#6d6880' : HC[i], GL); } R.restore();
      const fy = fall ? Math.max(me ? 1.9 : 1.62, y0 + .32 - fall * fall * 22) : y0 + .32; if (!(done && d.b && el > 1.02)) tarai(x0, fy, me ? z0 + (fall ? .8 : 0) : z0, 1.05, 0);
    }
    if (W.ph === 'juice') for (const k of d.L) { if (el > 1.3 && el < 2.7) { const me = k === this.my, h = me ? [0, 1.45, EZ - .7] : this.headPos(k), last = G.life[k] <= 0, a = this.A[k], q = this.seat(k), yw = me ? PI : q.ry + a.gy, dx = Math.sin(yw), dz = Math.cos(yw); if (last) { for (let i = 0; i < 2; i++) FX.add({ x: h[0] + dx * .42, y: h[1] - .1, z: h[2] + dz * .42, vx: dx * 3 + U.rr(-.5, .5), vy: U.rr(-.2, .7), vz: dz * 3 + U.rr(-.5, .5), life: .5, s0: .16, s1: .55, col: U.pick(['#ffb02e', '#ff6a2a', '#ffe14a']), k: 7, drag: 1.5 }); R.light(h[0] + dx, h[1], h[2] + dz, 2.6, '#ff8a3a', 1.3); } else if (Math.random() < .5) for (const j of [-1, 1]) FX.add({ x: h[0] + dz * j * .4, y: h[1] + .1, z: h[2] - dx * j * .4, vx: dz * j * 1.4, vy: .6, vz: -dx * j * 1.4, life: .5, s0: .1, s1: .36, col: '#ffffff', k: 4, a: .8, drag: 2 }); } }
  }

  /* ---- 操作 ---- */
  picked() { const h = this.in ? this.hs(this.me) : []; [...this.sel].forEach(c => { if (!h.includes(c)) this.sel.delete(c); }); return h.filter(c => this.sel.has(c)); }
  onCard(id) { A.play('tick'); if (this.sel.has(id)) { this.sel.delete(id); return; } if (this.oni(id) || [...this.sel].some(c => this.oni(c))) this.sel.clear(); if (this.sel.size >= 3) this.sel.delete([...this.sel][0]); this.sel.add(id); }
  onFlick(id) { if (this.W.ph === 'play' && this.mine()) { if (!this.sel.has(id)) this.onCard(id); this.doPut(); } else this.onCard(id); }
  doPut() { const c = this.picked(); if (!c.length) { A.play('ng'); return; } this.sel.clear(); this.send('put', c); }
  /* ひもをタップ */
  strP(i) { return [(i - 2.5) * .235, RY - .36, EZ - 1.45]; }
  strAt(p) { let b = -1, bd = L.rem * 5; for (let i = 0; i < 6; i++) { if (this.G.pul[this.me].includes(i)) continue; const q = R.project(...this.strP(i)), dd = Math.hypot(q.x - p.x, (q.y - p.y) * .5); if (dd < bd) { bd = dd; b = i; } } return b; }
  tapAt(p) { if (this.W.ph === 'himo' && this.mine()) { const i = this.strAt(p); if (i >= 0) { A.play('ok'); this.send('pl', i); } return; } super.tapAt(p); }
  hover(p, e) { if (this.W.ph === 'himo' && this.mine() && e.pointerType === 'mouse') this.hvS = this.strAt(p); else super.hover(p, e); }
  navX(l, u, ok) {
    const W = this.W, G = this.G; if (W.ph === 'himo' && this.mine()) { const F = [0, 1, 2, 3, 4, 5].filter(i => !G.pul[this.me].includes(i)); let i = F.indexOf(this.hvS); if (l) { this.hvS = F[(i + l + F.length) % F.length]; A.play('tick'); } else if (ok || u < 0) { if (i >= 0) { A.play('ok'); this.send('pl', this.hvS); } } return true; }
    if (W.ph === 'bid' && this.mine()) { if (l) { this.chF(this.fb + l); return true; } if (u) { this.chN(this.nb + u); return true; } } return false;
  }
  chN(n) { this.nb = U.clamp(n, 1, this.total()); A.play('tick'); }
  chF(f) { this.fb = f < 2 ? 6 : f > 6 ? 2 : f; A.play('tick'); }
  paint() {
    const G = this.G, W = this.W, d = W.d, me = this.me, ip = this.in && this.t > 0 && !W.ov, my = this.mine(), nm = s => esc(this.nm(s)), el = this.el; let m = '', c = ''; const B = []; const up = W.ph === 'himo' || W.ph === 'pull';
    if (!this.dic) {
      const h = this.in ? this.hs(me) : [], pl = W.ph === 'play' && my, p = this.picked(), id = p[0], q = TEA[G.kd]; this.hand(ip && !(up && W.s === me) ? { ids: W.ph === 'open' ? h.filter((x, i) => el > .95 + i * .1) : h, face: x => this.key(x), big: 7.9, k: 1 } : null); this.info(ip && id !== undefined && this.oni(id) ? '<p><b>おに札</b>は 1枚だけで出す。見やぶられると <b>ほかの全員</b>が ひもを引く</p>' : ip && id !== undefined && kind(id) === 'w' ? '<p><b>福</b>は どのお題にも なれる 本物の札</p>' : '');
      if (pl) { m = h.length ? '<b>' + TW.Art.icon(q.e) + q.n + '</b>の札のふりをして 1〜3枚 出そう' : ''; c = 'my'; if (G.la) B.push({ k: 'ca', h: 'うそだ！', c: 'red' }); if (h.length) B.push({ k: 'put', h: p.length ? p.length + '枚 出す' : '出す', c: G.la ? 'tea' : 'red', no: !p.length }); } else if (W.ph === 'play') m = (G.la ? nm(G.la.s) + '「' + q.n + ' <b>' + G.la.c.length + '枚</b>！」　' : '') + nm(W.s) + ' の番'; else if (W.ph === 'open') m = el > .5 ? 'この回のお題は <b>' + TW.Art.icon(q.e) + q.n + '</b>！' : ''; else if (W.ph === 'put') m = d.f ? 'もう ほかに札がない！ かならず 見やぶりに行く' : ''; else if (W.ph === 'call') m = el < 1.1 + d.c.length * .42 ? nm(W.s) + '「うそだ！」' : d.oni ? '<b>おに札だ！</b> ほかの みんなが ひもを引く' : d.lie ? '<b>うそでした！</b> ' + nm(d.o) + ' の負け' : '<b>本当でした！</b> ' + nm(W.s) + ' の負け';
      else if (W.ph === 'himo') { m = my ? 'ひもを 1本 えらんで 引こう！' : nm(W.s) + ' が ひもを えらんでいる…'; c = my ? 'my' : ''; } else if (W.ph === 'pull') m = el < 1.05 ? nm(W.s) + ' が ひもを 引いた…' : d.b ? '<b>ゴーン！！</b> ' + nm(W.s) + ' アウト！' : 'セーフ！ なにも 落ちてこない';
      this.round('お題<br><b>' + TW.Art.icon(q.e) + q.n + '</b>'); this.mePl(ip ? (G.out[me] ? 'アウト' : 'はずれは<b>1／' + (6 - G.pul[me].length) + '</b>') : '');
    } else {
      const b = G.bid, bd = W.ph === 'bid' && my; if (bd && this.bpn !== W.pn) { this.bpn = W.pn; if (b) { if (b.f < 6) { this.nb = b.n; this.fb = b.f + 1; } else { this.nb = b.n + 1; this.fb = 6; } } else { this.nb = Math.max(1, Math.round(this.total() / 5)); this.fb = 4; } this.nb = Math.min(this.nb, this.total()); }
      const own = ip && !G.out[me] ? G.dc[me] : [], dk = own.join() + (W.ph === 'roll' && el < 1.5 ? 'r' : '') + (W.ph === 'jcall' ? 'j' : '') + (bd ? this.fb : ''); if (this.kk.dk !== dk) { this.kk.dk = dk; this.uD.innerHTML = W.ph === 'jcall' || (W.ph === 'roll' && el < 1.5) ? '' : own.map(n => '<img alt="' + n + '" src="' + CD.dsrc(n) + '"' + (bd && n !== 1 && n !== this.fb ? ' class="dm"' : '') + '>').join(''); }
      const ok = this.okb(this.nb, this.fb), html = bd ? '<button data-n="-1">−</button><b>' + this.nb + '<small>こ</small></b><button data-n="1">＋</button><i></i>' + [2, 3, 4, 5, 6].map(f => '<button class="f' + (f === this.fb ? ' on' : '') + '" data-f="' + f + '"><img alt="' + f + '" src="' + CD.dsrc(f) + '"></button>').join('') : ''; if (this.kk.bd !== html) { this.kk.bd = html; this.uB2.innerHTML = html; this.uB2.className = 'c-bid' + (html ? ' on' : ''); this.uB2.querySelectorAll('button').forEach(x => { x.onclick = () => { if (this.demo) return; if (x.dataset.n) this.chN(this.nb + +x.dataset.n); else this.chF(+x.dataset.f); }; }); }
      if (bd) { m = b ? 'もっと <b>多い数</b>か、同じ数で <b>大きい目</b>を 言おう' : '全員のサイコロに ' + 'ありそうな数を 言おう'; c = 'my'; B.push({ k: 'bi', h: '言う！', c: b ? 'tea' : 'red', no: !ok }); if (b) { B.unshift({ k: 'ca', h: 'うそだ！', c: 'red' }); B.push({ k: 'jt', h: 'ぴったり！', c: 'yel' }); } } else if (W.ph === 'bid') m = nm(W.s) + ' が 考えている…'; else if (W.ph === 'roll') m = 'カップを ふって…'; else if (W.ph === 'jcall') m = el < 1.1 ? nm(W.s) + (d.j ? '「ぴったり！」' : '「うそだ！」') : el < 1.45 + d.m.length * .2 ? '数えてみると…' : d.j ? (d.L.includes(W.s) ? '<b>はずれ！</b> ' + nm(W.s) + ' が飲む' : '<b>ぴったり！</b> ほかの みんなが飲む！') : d.L[0] === W.s ? '<b>あった！</b> ' + nm(W.s) + ' の負け' : '<b>うそでした！</b> ' + nm(d.o) + ' の負け'; else if (W.ph === 'juice') m = el < 1.2 ? d.L.map(nm).join('・') + ' が げきからジュースを 飲む…' : d.L.some(s => G.life[s] <= 0) ? '<b>火をふいた！！</b>' : '<b>からい〜！！</b>';
      this.round('全部で <b>' + this.total() + '</b>こ<br>1は なんでも'); this.mePl(ip ? (G.out[me] ? 'アウト' : 'のこり<b>' + TW.Art.icon('cupdrink').repeat(Math.max(0, G.life[me])) + '</b>') : '');
      let t = ''; if (!W.ov && this.t > 0 && b && (W.ph === 'bid' || W.ph === 'bput')) t = '<img alt="" src="' + CD.dsrc(b.f) + '">が <em>' + b.n + '</em>こ'; else if (W.ph === 'jcall' && el > 1.2) t = '<img alt="" src="' + CD.dsrc(b.f) + '"> <em>' + d.m.filter((x, i) => el > 1.25 + i * .2).length + '</em>／' + b.n; if (this.kk.nu !== t) { this.kk.nu = t; this.uN.innerHTML = t; this.uN.className = 'c-big bid'; this.uN.style.display = t ? '' : 'none'; } if (t) { const z = R.project(0, TY + .16, W.ph === 'jcall' ? -.06 : -.1); this.uN.style.transform = 'translate(' + z.x.toFixed(0) + 'px,' + z.y.toFixed(0) + 'px) translate(-50%,-50%)'; }
    }
    this.tell(m, c); this.btns(B, k => { if (k === 'put') this.doPut(); else if (k === 'bi') { A.play('ok'); this.send('bi', [this.nb, this.fb]); } else { H.vib(30); this.sel.clear(); this.send(k); } }); if (W.ph !== 'himo') this.hvS = -1; const tr = ip && !this.dic && (G.out[me] || (W.ph === 'pull' && W.s === me && d.b && el > 1.05)); if (this.kk.tr !== tr) { this.kk.tr = tr; this.uT.style.display = tr ? '' : 'none'; }
  }
  hon_ev([k, s, x, y]) { if (k === 'say') this.bub(s, TEA[this.G.kd].n + ' ' + x + '枚！', 1700); else if (k === 'bid') this.bub(s, y + 'が ' + x + 'こ以上！', 1800); }
}
/* 金だらい */
function tarai(x, y, z, k, rz) { R.save(); R.move(x, y, z); if (rz) R.rz(rz); at('frus', 0, .02 * k, 0, .42 * k, .22 * k, .42 * k, '#e3b04a', { g: 1 }); at('disc', 0, .03 * k, 0, .4 * k, -1, .4 * k, '#a8741f', N0); at('torust', 0, .02 * k, 0, .42 * k, .5 * k, .42 * k, '#ffd86b', { g: 1 }); at('torust', 0, .22 * k, 0, .28 * k, .3 * k, .28 * k, '#c98f2e', { g: 1 }); R.restore(); }
function glass(x, y, z, f) { R.save(); R.move(x, y, z); at('frus', 0, .2, 0, .085, -.2, .085, '#dff4ff', { a: .45, g: 1 }); if (f > 0) at('frus', 0, .02 + .16 * f, 0, .078, -.16 * f, .078, '#ff3a22', { e: .5 }); R.restore(); }
const seqEnd = (g, d) => { if (d.r && d.r.length) { const r = d.r.filter(k => !g.G.out[k]); if (r.length && g.alive().length > 1) { g.himo(r, d.nx); return; } } if (g.over1()) return; g.round1(d.nx); };
Uso.PH = {
  open: { on(g) { g.sel.clear(); A.play('taiko'); g.cue(.5, () => A.play('cmix')); }, t: 1.75, out: (g, d, s) => g.go('play', s) },
  play: {
    lim: 30, on(g) { if (g.mine()) A.play('turn'); }, think: (g, d, s) => 1.1 + g.rnd01(s) * 1.2, demoCard: (g, a) => a[0] === 'put' ? a[1][0] : undefined, demoBtn: (g, a) => a[0],
    cpu(g, d, s) {
      const G = g.G, h = g.hs(s), la = G.la, nz = [1, .45, .15][g.lv]; if (la) { const mine = h.filter(c => g.truth(c)).length, un = 20 - h.length, p = U.clamp((8 - mine) / un, .02, .9), q = 1 - Math.min(1, Math.pow(p * 1.6, la.c.length)), last = !g.hs(la.s).length; if (!h.length || q > .84 - (last ? .22 : 0) + (g.rnd01(s + 20) - .5) * .55 * (nz + .3)) return ['ca']; }
      const T = h.filter(c => g.truth(c) && !g.oni(c)), F = h.filter(c => !g.truth(c)), o = h.find(c => g.oni(c)), r = g.rnd01(9); if (o !== undefined && r < .4) return ['put', [o]]; if (T.length && (r < .6 || !F.length)) return ['put', T.slice(0, Math.min(3, 1 + Math.floor(g.rnd01(8) * T.length)))]; if (!F.length) return ['put', [h[0]]]; const n = Math.min(F.length, r > .92 ? 2 : 1), q = F.slice(0, n); if (T.length && g.rnd01(6) < .3) q.push(T[0]); return ['put', q];
    },
    act(g, s, k, a) { const G = g.G, h = g.hs(s); if (k === 'ca') { if (G.la) g.caught(s); return; } if (k !== 'put' || !Array.isArray(a) || !a.length || a.length > 3 || new Set(a).size !== a.length || !a.every(c => h.includes(c)) || (a.length > 1 && a.some(c => g.oni(c)))) return; a.forEach(c => h.splice(h.indexOf(c), 1)); G.la = { s, c: a.slice() }; G.pl.push(...a); g.hemit('ev', 'say', s, a.length); const L2 = g.alive().filter(k2 => k2 !== s && g.hs(k2).length); /* ほかに札のある人が いない → つぎの人が かならず見やぶりに行く */ g.go('put', s, L2.length ? { n: g.nx(s, k2 => g.hs(k2).length > 0) } : { n: g.nx(s), f: 1 }); }
  },
  put: { on: () => A.play('cput'), t: (g, d) => d.f ? 1.4 : .65, out(g, d) { if (d.f) g.caught(d.n); else g.go('play', d.n); } },
  call: { on(g, d, s) { A.play('buzz'); g.bub(s, 'うそだ！', 1600); g.cue(.1, () => R.shake(.07)); g.cue(1.05 + d.c.length * .42, () => A.play(d.oni ? 'oni' : d.lie ? 'ng' : 'big')); }, t: (g, d) => 2.6 + d.c.length * .42, out(g, d, s) { if (d.oni) { const Q = g.alive().filter(k => k !== d.o && (k === s || g.hs(k).length)); g.himo(Q, d.o); } else if (d.lie) g.himo([d.o], d.o); else g.himo([s], g.nx(s)); } },
  /* 罰: ひもを1本えらんで引く */
  himo: { lim: 20, on(g) { A.play('drum'); g.hvS = -1; if (g.mine()) A.play('turn'); }, think: 1.5, cpu(g, d, s) { const F = [0, 1, 2, 3, 4, 5].filter(i => !g.G.pul[s].includes(i)); return ['pl', F[Math.floor(g.rnd01(4) * F.length)]]; }, act(g, s, k, v, d) { const P = g.G.pul[s]; if (k !== 'pl' || !(v >= 0 && v < 6) || P.includes(v)) return; P.push(v); g.go('pull', s, { i: v, b: v === g.G.bad[s] ? 1 : 0, r: d.r, nx: d.nx }); }, demoAt: (g, a) => g.strP(a[1]) },
  pull: { on(g, d, s) { const me = s === g.my; g.cue(.35, () => A.play('squeak')); if (d.b) { g.cue(.8, () => A.play('drop')); g.cue(1.04, () => { A.play('gong'); R.shake(.3); if (me) H.vib([80, 40, 160]); const p = me ? [0, 1.7, EZ - .9] : g.headPos(s); FX.burst(p[0], p[1] + .4, p[2], 14, { col: ['#ffe14a', '#ffffff'], sp: 4, k: 3, s: .2, life: .6, g: 3 }); }); g.cue(1.7, () => { if (!me) g.bub(s, 'きゅう…', 1600); }); } else g.cue(1.05, () => { A.play('phew'); g.bub(s, 'たすかった〜', 1500); }); }, t: (g, d) => d.b ? 3.2 : 2.05, out(g, d, s) { if (d.b) g.drop(s); seqEnd(g, d); } },
  /* ---- サイコロ ---- */
  roll: { on(g) { A.play('drum'); g.cue(1.45, () => A.play('dstop')); }, t: 1.9, out: (g, d, s) => g.go('bid', s) },
  bid: {
    lim: 35, on(g) { if (g.mine()) A.play('turn'); }, think: (g, d, s) => 1.4 + g.rnd01(s) * 1.6, demoBtn: (g, a) => a[0],
    cpu(g, d, s) {
      const G = g.G, b = G.bid, my = G.dc[s], un = g.total() - 5, hv = f => my.filter(x => x === f || x === 1).length, nz = [.3, .14, .05][g.lv], pr = (n, f) => tail(un, n - hv(f), 1 / 3); if (b) { const p = pr(b.n, b.f), ex = p - pr(b.n + 1, b.f); if (ex > .27 && g.rnd01(5) < [.1, .16, .24][g.lv]) return ['jt']; let best = 0, bb = null; for (let f = 2; f < 7; f++) for (let n = b.n; n <= b.n + 2; n++) { if (!g.okb(n, f)) continue; const q = pr(n, f) - (n - b.n) * .06 + (g.rnd01(f * 9 + n) - .5) * nz; if (q > best) { best = q; bb = [n, f]; } } const call = 1 - p + (g.rnd01(6) - .5) * nz; if (!bb || call > best * 1.05) return ['ca']; return ['bi', bb]; }
      let bf = 2; for (let f = 3; f < 7; f++) if (hv(f) >= hv(bf)) bf = f; if (g.rnd01(3) < .25) bf = 2 + Math.floor(g.rnd01(4) * 5); return ['bi', [Math.max(1, Math.round(hv(bf) + un / 3 - 1 - g.rnd01(2) * 2)), bf]];
    },
    act(g, s, k, v) { const G = g.G, b = G.bid; if (k === 'bi') { if (!Array.isArray(v) || !g.okb(v[0], v[1])) return; G.bid = { n: v[0], f: v[1], s }; g.hemit('ev', 'bid', s, v[0], v[1]); g.go('bput', s); return; } if (!b || (k !== 'ca' && k !== 'jt')) return; const c = g.count(b.f), m = []; g.alive().forEach(q => G.dc[q].forEach((x, i) => { if (x === b.f || x === 1) m.push([q, i]); })); const j = k === 'jt' ? 1 : 0, Q = j ? (c === b.n ? g.alive().filter(q => q !== s) : [s]) : c >= b.n ? [s] : [b.s]; g.go('jcall', s, { o: b.s, j, m, L: Q }); }
  },
  bput: { on: () => A.play('cput'), t: .95, out: (g, d, s) => g.go('bid', g.nx(s)) },
  jcall: { on(g, d, s) { A.play('buzz'); g.bub(s, d.j ? 'ぴったり！' : 'うそだ！', 1600); g.cue(.35, () => A.play('whoosh')); d.m.forEach((q, i) => g.cue(1.25 + i * .2, () => A.play('coin'))); g.cue(1.5 + d.m.length * .2, () => A.play(d.L.length > 1 ? 'fan' : 'ng')); }, t: (g, d) => 3.1 + d.m.length * .2, out(g, d, s) { d.L.forEach(k => { g.G.life[k]--; }); g.go('juice', d.L[0], { L: d.L, nx: d.L.length > 1 ? s : d.L[0] }); } },
  juice: { on(g, d) { g.cue(.4, () => A.play('chew')); g.cue(1.25, () => { const x = d.L.some(k => g.G.life[k] <= 0); A.play(x ? 'fire' : 'bad'); if (d.L.includes(g.my)) { R.shake(.15); H.vib(100); } d.L.forEach(k => g.bub(k, g.G.life[k] <= 0 ? 'ぶおーーっ！' : 'からっ！！', 1500)); }); }, t: 3, out(g, d) { g.lastL = d.L; d.L.forEach(k => { if (g.G.life[k] <= 0) g.drop(k); }); if (g.over1()) return; g.round1(d.nx); } }
};
TW.defCard({ id: 'uso', n: 'うそつき茶屋', sub: 'うそを見やぶれ！ 負けたら 金だらい', cols: ['#8a3f22', '#ffd86b'], cls: Uso, big: 1, bgm: 'cardC', score: v => v === undefined ? '' : v === 3 ? 'のこった！' : 4 - v + '位',
  opts: o => '<span>あそび方</span><div class="seg" data-o="m">' + [['0', 'カード'], ['1', 'おに札入り'], ['2', 'サイコロ']].map(q => '<button data-v="' + q[0] + '" class="' + ((o.m || '0') === q[0] ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>', pack: o => ({ m: ['0', '1', '2'].includes(o.m) ? o.m : '0' }), note: o => o.m === '2' ? '4人で 約5分' : '4人で 約7分' });
})();
