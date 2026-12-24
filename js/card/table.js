/* table.js — カードゲームの土台(丸い机・一人称視点・目線・カードの動き・手札)
 *
 *  ・自分は机の手前(θ=0)に座る。つぎの番の人は左どなり(時計回り)。どの端末でも 並び方は同じ
 *  ・W.ph/s/d/pn/pt … いまの場面・だれの番か・中身・場面番号・始まった時刻。進めるのは リーダーの端末だけ
 *  ・絵は W と時刻だけから作る。だから リーダーが抜けても 途中から来ても 続きが見える
 *  ・見ている方向は p の a[席] に入れて送り、ほかの人の画面では そのキャラの顔が 同じ方を向く */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, CD } = TW, H = TW.HUD, A = TW.Audio, I = TW.Input, L = TW.Layout, N = TW.Net;
const $ = id => document.getElementById(id), esc = U.esc, TAU = Math.PI * 2, PI = Math.PI, sm = U.smooth, cl = U.clamp, at = R.at, N0 = { r: 0 };
/* 机の半径・席の半径・机の高さ・頭の高さ・目の高さと位置・カードの幅 */
const RT = 1.5, RS = 1.95, TY = .62, HY = 1.2, EY = 2.0, EZ = 2.78, CW = .32, CH = CW * CD.RATIO, TH = .012, SIT = .12;
const DEG = PI / 180, BP = -23.5 * DEG;
TW.CARDS = [];
TW.defCard = d => {
  d.card = 1; d.orient = 'land'; d.mapL = 'へや'; d.maps = TW.ROOMS.map(r => r.n); d.dur = 1e9; d.pad = () => ['none']; if (!d.bgm) d.bgm = 'cardA';
  d.ctl = d.ctl || ((t, touch) => touch ? [['タップ', 'カードを えらぶ'], ['なぞる', 'まわりを 見る']] : [['クリック', 'カードを えらぶ'], ['ドラッグ', 'まわりを 見る'], ['← →', 'カードを うごかす'], ['Enter', '決める']]);
  TW.GAMES[d.id] = d; TW.CARDS.push(d);
};

class Table extends TW.Game {
  constructor(cfg) {
    super(cfg); this.PH = this.constructor.PH; this.room = TW.ROOMS[this.mp] || TW.ROOMS[0]; this.n = this.slots.length; this.noTimer = true;
    Object.assign(this.W, { ph: '', pn: 0, pt: 0, s: 0, d: {}, q: [], G: {} }); this.vpn = -1; this.E = new Map(); this.fr = 0; this.cues = []; this.th = []; this.bubs = []; this.spl = [0, 0, 0, 0]; this.jolt = [0, 0, 0, 0]; this.hits = [];
    this.vw = { yaw: 0, pit: 0, ty: 0, tp: 0, id: null, idle: 9, par: [0, 0] }; this.c = null; this.sel = new Set(); this.sent = ''; this.kk = {}; this.cpuK = 1;
    this.A.forEach(a => { if (a) { a.gy = 0; a.gp = .2; a.rl = [0, .2]; a.px = null; a.sw = Math.random() * 9; } });
  }
  get G() { return this.W.G; }
  get el() { return Math.max(0, this.t - this.W.pt); }
  get in() { return this.slots.includes(this.me); }
  /* 画面に出さない(自分がすわっている)席。見ているだけの人は -1 */
  get my() { return this.in ? this.me : -1; }
  mine() { return this.isMe(this.W.s); }
  others(s) { return this.slots.filter(k => k !== s); }
  /* 席。j=自分から数えて何番目か */
  seat(s) { const m = this.slots.includes(this.me) ? this.me : this.slots[0]; if (this.seatK !== m) { this.seatK = m; this.seats = []; } let q = this.seats[s]; if (!q) { const n = this.n, j = (this.slots.indexOf(s) - this.slots.indexOf(m) + n) % n, th = -j * TAU / n; q = this.seats[s] = { th, x: Math.sin(th) * RS, z: Math.cos(th) * RS, ux: Math.sin(th), uz: Math.cos(th), ry: th + PI, j }; } return q; }
  /* 席 s の人の前の机の上。r=真ん中からの距離、o=その人から見た右へのずれ */
  front(s, r, o = 0) { const q = this.seat(s); return [q.ux * r + q.uz * o, q.uz * r - q.ux * o]; }
  /* つぎの人(ok を満たす人だけ)。dir=1 時計回り / -1 反対 */
  after(s, ok, dir = 1) { const S = this.slots, n = S.length; let i = S.indexOf(s); for (let k = 0; k < n; k++) { i = (i + dir + n) % n; if (!ok || ok(S[i])) return S[i]; } return s; }
  rnd01(k) { return U.hash(this.W.pn * 13 + k, this.cfg.seed % 9973); }

  /* ---------- 進行(リーダーの端末だけ) ---------- */
  fixed(h) { if (this.host && this.live()) this.hostStep(h); this.local(h); }
  ghost() {} adopt() {} timeUp() {} local() {}
  go(ph, s, d) { const W = this.W; W.ph = ph; if (s !== undefined && s !== null) W.s = s; W.d = d || {}; W.pn++; W.pt = U.q(this.simT); const p = this.PH[ph]; if (p.in) p.in(this, W.d, W.s); }
  /* いくつかの場面を順番に見せる。終わったら flow() */
  seq(q) { this.W.q = q.concat(this.W.q || []); this.next(); }
  next() { const q = this.W.q; if (q && q.length) { const [ph, s, d] = q.shift(); this.go(ph, s, d); } else this.flow(); }
  flow() {} begin() {}
  hostStep() {
    const W = this.W; if (!W.ph) { this.begin(); return; } const p = this.PH[W.ph], d = W.d, el = Math.max(0, this.simT - W.pt); if (p.step && p.step(this, d, el)) return;
    if (p.act) {
      const pn = W.pn; for (const s of p.who ? p.who(this, d) : [W.s]) {
        const hu = W.o[s] === 'h' && !this.demo; if (hu && p.opt && s !== W.s) continue; const w = (typeof p.think === 'function' ? p.think(this, d, s) : p.think || (.9 + this.rnd01(s) * 1.1)) * this.cpuK; if (hu ? (N.online || p.strict) && el > (typeof p.lim === 'function' ? p.lim(this, d, s) : p.lim || 25) + (d.wt || 0) : el - (d.wt || 0) > w) { const a = hu && p.over ? p.over(this, d, s) : p.cpu(this, d, s); if (!a) continue; if (this.demo && s === this.me) this.showMe(a, p); p.act(this, s, a[0], a[1], d, el); if (W.pn !== pn || W.ov) return; }
      }
      const mt = typeof p.t === 'function' ? p.t(this, d) : p.t; if (mt && el >= mt) { if (p.out) p.out(this, d, W.s); else this.next(); } return;
    }
    if (el >= (typeof p.t === 'function' ? p.t(this, d) : p.t)) { if (p.out) p.out(this, d, W.s); else this.next(); }
  }
  on_in(s, [pn, k, v]) { const W = this.W; if (!this.host || pn !== W.pn || W.ov || !this.live()) return; const p = this.PH[W.ph]; if (!p || !p.act || !(p.who ? p.who(this, W.d) : [W.s]).includes(s)) return; p.act(this, s, k, v, W.d, Math.max(0, this.simT - W.pt)); }
  /* 光らせて見せる「いまの番の人」 */
  acts() { const p = this.PH[this.W.ph]; return !p || !p.act || this.W.ov ? [] : p.opt ? [this.W.s] : p.who ? p.who(this, this.W.d) : [this.W.s]; }
  /* いま だれの入力を待っているか */
  need(s) { const p = this.PH[this.W.ph]; return !!(p && p.act && !this.W.ov && (p.who ? p.who(this, this.W.d) : [this.W.s]).includes(s)); }
  send(k, v, many) { const q = this.W.pn + k; if (!many && this.sent === q) return; this.sent = q; this.emit(this.me, 'in', this.W.pn, k, v); }

  /* ---------- 通信: 目線を送る ---------- */
  packP() { const o = { a: {}, e: {} }; for (const a of this.A) { if (!a || !a.mine) continue; o.a[a.s] = a.s === this.me ? [U.q(a.gy), U.q(a.gp)].concat(this.px ? this.px() : []) : [0, 0]; if (a.ev.length) o.e[a.s] = a.ev; } return o; }
  ghostIn(a, r) { a.rl = [r[0], r[1]]; a.px = r.slice(2); a.nt = 1; }

  /* ---------- はじまり ---------- */
  init() {
    const r = this.room; this.env = r.env(); this.env.sh = [0, .6, 0, 4.6]; this.st = R.makeStatic(() => { r.st(); this.tableSt(); }); CD.fresh();
    this.ui = H.ui('<div class="c-round"></div><div class="c-msg"></div><div class="c-info"></div><div class="c-hand"></div><div class="c-me"></div><div class="c-act"></div><div class="c-ask"></div><div class="c-lim"></div><div class="c-soc"><button class="c-thr" aria-label="ものを投げる">🍅</button><button class="c-emo" aria-label="ひとこと">💬</button></div><div class="c-stp"></div><div class="c-spl"></div>', 'cdu' + (this.def.big ? ' big' : ''));
    const q = c => this.ui.querySelector(c); this.uR = q('.c-round'); this.uM = q('.c-msg'); this.uI = q('.c-info'); this.uH = q('.c-hand'); this.uA = q('.c-act'); this.uQ = q('.c-ask'); this.uL = q('.c-lim'); this.uS = q('.c-stp'); this.uP = q('.c-spl'); this.uMe = q('.c-me'); this.tg = [];
    this.hd = { ids: [], el: new Map(), hov: -1, id: null, cur: -1 }; this.I0 = I.block; I.onKey = c => this.key(c); I.onPtr = (k, p, e) => this.ptr(k, p, e); this.handEv();
    q('.c-emo').onclick = () => { A.play('ui'); this.stamps(); }; q('.c-thr').onclick = () => this.throwIt();
    this.mmv = e => { if (e.pointerType !== 'mouse') return; const p = L.pt(e); this.vw.par = [cl(p.x / L.w * 2 - 1, -1, 1), cl(p.y / L.h * 2 - 1, -1, 1)]; }; window.addEventListener('pointermove', this.mmv); const soc = this.ui.querySelector('.c-soc'); if (this.demo) soc.remove(); this.setup();
  }
  setup() {}
  dispose() { window.removeEventListener('pointermove', this.mmv); }
  onOver() { this.btns([]); this.ask(null); this.info(''); this.sel.clear(); }

  /* ---------- 毎フレームの絵 ---------- */
  cue(t, f) { this.cues.push({ t, f }); }
  view(dt) {
    const W = this.W, el = this.el; this.fr++; if (this.vpn !== W.pn && W.ph) { this.vpn = W.pn; this.cues = []; const p = this.PH[W.ph]; if (p.on) p.on(this, W.d, W.s, el); }
    for (let i = 0; i < this.cues.length; i++) { const c = this.cues[i]; if (c && el >= c.t) { this.cues[i] = null; if (el < c.t + .8) c.f(); } } if (this.cues.length && this.cues.every(c => !c)) this.cues = [];
    R.setEnv(this.env); this.look(dt); this.camera(dt); R.drawStatic(this.st); (this.room.lt || []).forEach(l => R.light(...l)); if (this.room.dy) this.room.dy(this, dt); this.tableDy(dt);
    this.seat(this.slots[0]); for (const s of this.slots) if (s !== this.my || (this.seeMe && this.seeMe())) this.person(s, dt); this.cards(dt); this.drawE(dt); this.thrown(dt); if (this.deco) this.deco(dt); FX.update(dt); FX.draw();
    this.paint(dt); this.tags(); this.bubbles(); this.limit(); this.splat(dt); this.pads(dt); H.tagsEnd();
  }
  cards() {}
  /* 画面の文字とボタン。変わったときだけ書きかえるので、毎フレーム呼んでよい */
  paint() {}

  /* ---------- 目線 ---------- */
  headPos(s) { const q = this.seat(s); return [q.x, HY, q.z]; }
  /* 席 s の人が 点 p を見るときの [横, 縦(下が+)] */
  aim(s, p) { const q = this.seat(s), dx = p[0] - q.x, dz = p[2] - q.z, d = Math.hypot(dx, dz) || .01; return [cl(U.wrap(Math.atan2(dx, dz) - q.ry), -1.5, 1.5), cl(Math.atan2(HY - p[1], d), -.55, .95)]; }
  look(dt) {
    const me = this.A[this.me], v = this.vw; if (I.ax || I.ay) { v.ty += I.ax * dt * 1.7; v.tp += I.ay * dt * 1.1; v.idle = 0; } const k = this.kon ? {} : I.keys; if (!this.demo && (k.KeyA || k.KeyD || k.KeyW || k.KeyS)) { v.ty += ((k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0)) * dt * 1.7; v.tp += ((k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0)) * dt * 1.1; v.idle = 0; }
    /* 手をはなして しばらくたつと、ゆっくり正面にもどる */
    if (v.id === null) { v.idle += dt; if (v.idle > (v.lock || 2.4)) { v.lock = 0; const e = Math.exp(-dt * 2.6); v.ty *= e; v.tp *= e; } } v.ty = cl(v.ty, -1.45, 1.45); v.tp = cl(v.tp, -.55, .62); v.yaw = U.damp(v.yaw, v.ty, 13, dt); v.pit = U.damp(v.pit, v.tp, 13, dt);
    if (me && this.in) { const g = this.myGaze(); me.gy = U.damp(me.gy, g[0], 14, dt); me.gp = U.damp(me.gp, g[1], 14, dt); }
    for (const s of this.slots) {
      if (s === this.my) continue; const a = this.A[s]; let g; if (this.W.o[s] === 'h' && a.nt && !this.demo) { g = a.rl.slice(); /* こちらの席を見ているときは、カメラと目が合うように 少し上を向く */ const m = this.aim(s, this.headPos(this.seatK)), k2 = 1 - sm(.1, .32, Math.hypot(U.wrap(g[0] - m[0]), g[1] - m[1])); g[1] -= .16 * k2; } else { const p = this.gazeAt(s); g = this.aim(s, p); }
      a.gy = U.damp(a.gy, g[0], this.W.o[s] === 'h' ? 14 : 6, dt); a.gp = U.damp(a.gp, g[1], this.W.o[s] === 'h' ? 14 : 6, dt);
    }
  }
  /* 自分のカメラが見ている所 → 自分のキャラの頭の向き */
  myGaze() {
    const s = this.me, h = this.hd; if (h.hov >= 0 && h.ids.length) { const x = h.ids.length > 1 ? h.hov / (h.ids.length - 1) * 2 - 1 : 0; return [-x * .3, .36]; }
    const c = this.c; if (!c) return [0, .2]; const y = c.yw + this.vw.yaw + c.px, p = c.pt + this.vw.pit + c.py, D = [Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)]; let t = D[1] < -.02 ? (TY - c.ey) / D[1] : 1e9; let P = [c.ex + D[0] * t, TY, c.ez + D[2] * t];
    if (t > 60 || Math.hypot(P[0], P[2]) > RT) { /* 机の外 → まわりの人がいる円の上 */ const b = c.ex * D[0] + c.ez * D[2], a = D[0] * D[0] + D[2] * D[2] || 1e-4, q = c.ex * c.ex + c.ez * c.ez - RS * RS, z = b * b - a * q; t = z > 0 ? (-b + Math.sqrt(z)) / a : 4; P = [c.ex + D[0] * t, cl(c.ey + D[1] * t, .5, 2.6), c.ez + D[2] * t]; } return this.aim(s, P);
  }
  /* CPUが見ている所。種目ごとに focus(s) で「いま大事な所」を返せる */
  gazeAt(s) {
    const f = this.focus ? this.focus(s) : null; if (f) return typeof f === 'number' ? this.eyeOf(f) : f; const T = this.t + this.A[s].sw, k = Math.floor(T / 1.9), r = U.hash(k, s * 31 + 7), W = this.W;
    if (W.s === s && this.need(s)) return r < .62 ? this.handPos(s) : [0, TY, 0]; if (r < .5 && W.s !== s && this.slots.includes(W.s)) return this.eyeOf(W.s); if (r < .72) return [0, TY, 0]; if (r < .84) return this.handPos(s); const O = this.others(s); return O.length ? this.eyeOf(O[Math.floor(U.hash(k, s + 3) * O.length)]) : [0, TY, 0];
  }
  eyeOf(s) { const p = this.headPos(s); return s === this.my ? [0, 1.62, EZ - .3] : p; }
  handPos(s) { const q = this.seat(s); return [q.ux * (RS - .8), .93, q.uz * (RS - .8)]; }
  /* s のほうを向く(自分) */
  face(s, hold = 4) { const b = this.base(), q = this.seat(s), p = [q.x, HY + .06, q.z], dx = p[0] - b.ex, dz = p[2] - b.ez; this.vw.ty = U.wrap(Math.atan2(dx, -dz) - b.yw); this.vw.tp = Math.atan2(p[1] - b.ey, Math.hypot(dx, dz)) - b.pt - this.lift(this.vw.ty); this.vw.idle = 0; this.vw.lock = hold; }
  /* 横を向くほど 視線を上げて、となりの人の顔が 真ん中に来るようにする */
  lift(y) { return (this.camT ? .5 : 1) * .19 * sm(.2, .72, Math.abs(y)); }

  /* ---------- カメラ ---------- */
  /* 種目ごとに camAim() が {eye,at,k,sh} を返すと、そこへ寄る(sh=画面の中で 左右にずらす量 -1〜1。板のとなりに 顔を正面から見せるときに使う) */
  base() {
    const m = this.W.ov ? null : this.camAim ? this.camAim(this.el) : null; this.camT = !!m; if (!m) return { ex: 0, ey: EY, ez: EZ, yw: 0, pt: BP, k: 5, sh: 0 }; const e = m.eye, a = m.at, dx = a[0] - e[0], dy = a[1] - e[1], dz = a[2] - e[2]; return { ex: e[0], ey: e[1], ez: e[2], yw: Math.atan2(dx, -dz), pt: Math.atan2(dy, Math.hypot(dx, dz)), k: m.k || 5, f: m.f, sh: m.sh || 0 };
  }
  camera(dt) {
    const asp = R.w / R.h, b = this.base(), v = this.vw, c = this.c || (this.c = Object.assign({ px: 0, py: 0, f: 1 }, b)), k = this.t < .1 ? 60 : b.k; for (const q of ['ex', 'ey', 'ez', 'pt', 'sh']) c[q] = U.damp(c[q], b[q], k, dt); c.yw = U.angDamp(c.yw, b.yw, k, dt); c.f = U.damp(c.f, b.f || 1, k, dt);
    const mo = !L.touch && !this.demo; c.px = U.damp(c.px, mo ? v.par[0] * .2 : 0, 6, dt); c.py = U.damp(c.py, mo ? -v.par[1] * .09 : 0, 6, dt);
    const hf = 46 * DEG, fov = cl(2 * Math.atan(Math.tan(hf) / asp) / DEG, 44, 70) * c.f * (this.fovK || 1); let y = c.yw + v.yaw + c.px, p = cl(c.pt + v.pit + c.py + this.lift(v.yaw), -1.45, .6), e = [c.ex, c.ey, c.ez];
    if (this.shk > 0) { this.shk -= dt; p += Math.sin(this.t * 60) * .02 * Math.min(1, this.shk * 3); }
    if (this.t < 0 && this.t > -90) { /* はじまり: 部屋を見ながら 自分の席にすわる */ const f = 1 - sm(-4.6, -.5, this.t), an = f * 1.9, r = EZ + f * 3.2; e = [Math.sin(an) * r, EY + f * 1.5, Math.cos(an) * r]; y = -an; p = BP * (1 - f) - f * .42; }
    if (!this.in) { const an = Math.sin(this.t * .1) * .5; e = [Math.sin(an) * 4.4, 3.1, Math.cos(an) * 4.4]; y = -an + v.yaw; p = -.52 + v.pit; }
    const X = this.camX && this.t > 0 ? this.camX(e, y, p) : null; if (X) { e = X.e; y = X.y; p = X.p; }
    const D = [Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)]; this.eye = e; this.dir = D; R.shift = [this.in ? c.sh : 0, 0]; R.camera({ eye: e, at: [e[0] + D[0], e[1] + D[1], e[2] + D[2]], fov, near: .12, far: 130 }); R.shift = [0, 0];
  }

  /* ---------- 机と人 ---------- */
  tableSt() {
    const t = this.room.tb, c = t.c; at('rcyl', 0, TY - .07, 0, RT + .05, .07, RT + .05, t.w, { g: .5, p: t.wp || 0, c2: t.w2 || t.w, s: t.ws || 4 }); at('cyl', 0, TY - .005, 0, RT - .1, .006, RT - .1, c, { p: t.p || 0, c2: t.c2, s: t.s || 1, r: 0 }); at('ringt', 0, TY + .003, 0, RT - .1, 1, RT - .1, t.l, N0); at('ringt', 0, TY + .003, 0, .78, 1, .78, t.l, N0);
    at('frus', 0, .04, 0, RT - .02, TY - .12, RT - .02, t.k || R.mul(c, .8), { p: 13, c2: t.k2 || R.mul(c, .68), s: 26 }); at('disc', 0, .02, 0, RT + .5, 1, RT + .5, '#000000', { a: .22, r: 0 });
    for (const s of this.slots) { const q = this.seat(s); if (s === this.my) continue; this.stool(q.x * 1.02, q.z * 1.02, TW.FFA[s]); }
  }
  stool(x, z, c) { at('rcyl', x, SIT + .02, z, .34, .13, .34, c, { r: .6 }); at('cyll', x, 0, z, .07, SIT + .05, .07, '#5a4238'); at('rcyl', x, 0, z, .22, .05, .22, '#5a4238'); }
  tableDy() {
    /* だれの番かを、机のふちの光る弧で見せる */
    const W = this.W, p = this.PH[W.ph]; if (!p || W.ov || this.t < 0) return; const S = this.acts(); for (const s of S) { const q = this.seat(s), k = .6 + .4 * Math.sin(this.t * 5); R.save(); R.ry(q.th); R.move(0, TY + .012, RT - .16); at('rbox', 0, 0, 0, .86, .012, .05, this.col(s), { e: .7 + k * .5, r: 0, ns: true }); R.restore(); R.light(q.x * 1.05, 2.4, q.z * 1.05, 2.6, this.col(s), .55 * k); }
    const dr = this.dirN ? this.dirN() : 0; if (dr) for (let i = 0; i < 6; i++) { const a = i * TAU / 6 - dr * this.t * .55; R.save(); R.move(Math.sin(a) * (RT - .34), TY + .008, Math.cos(a) * (RT - .34)); R.ry(a - dr * PI / 2 + PI); at('chev', 0, 0, 0, .15, .008, .15, this.room.tb.l, { e: .3, a: .55, r: 0, ns: true }); R.restore(); }
  }
  /* 種目ごとに pose(s) で 表情や腕を変えられる */
  person(s, dt) {
    const a = this.A[s], q = this.seat(s), w = this.who(s), po = this.pose ? this.pose(s) || {} : {}, win = this.W.ov && this.winSlots().includes(s); let j = 0; if (this.jolt[s] > 0) { this.jolt[s] -= dt; j = Math.sin(this.jolt[s] * 30) * this.jolt[s] * .35; } if (this.spl[s] && this.spl[s].t > 0) this.spl[s].t -= dt; if (po.gone) return;
    const tw = a.gy * .22, nh = this.fanN ? this.fanN(s) : 0, sp = this.spl[s], o = Object.assign({ x: q.x, y: SIT + (win ? Math.abs(Math.sin(this.t * 8 + s)) * .16 : 0), z: q.z, ry: q.ry + tw, sp: w.sp, col: this.col(s), seed: s * 1.7, gaze: [a.gy - tw, a.gp + j], htilt: j * .7, cheer: win, eye: win ? 'h' : this.W.ov ? 'c' : undefined }, nh && !win ? { armL: [.16, 1.28], armR: [.16, 1.28] } : win ? {} : { armL: [.3, .75], armR: [.3, .75] }, po);
    const f0 = o.onHead; o.onHead = () => { if (f0) f0(); if (sp && sp.t > 0) { const k = Math.min(1, sp.t / .5), c = ['#e5352d', '#fff6e2', '#8a5a34'][sp.k]; at('sphl', 0, -.02, .42, .2 * k, .17 * k, .07, c, { g: .8 }); for (const [x, y, r] of [[-.2, .1, .08], [.19, .07, .09], [-.13, -.2, .07], [.16, -.19, .06], [.02, .2, .07]]) at('sphl', x, y, .4, r * k, r * k, .05, c, { g: .8 }); if (!sp.k) at('sphl', .05, .04 - (1 - k) * .2, .47, .04, .05, .02, '#ffd36a', N0); } }; Mo.animal(o);
  }

  /* ---------- カードの動き ----------
   * 毎フレーム put で「どこにあるか」を言うと、場所(zone)が変わったときに そこまで飛んでいく
   * o: {k:絵(null=うらだけ), b:うらの絵, s:大きさ, flip, dl:おくれ, d:時間, from:[x,y,z], tap:値, a, hi} */
  put(id, zone, x, y, z, yaw, tilt, roll, o = {}) {
    let e = this.E.get(id); const flip = o.flip || 0, s = o.s || 1; if (!e) { const f = o.from || this.src(id), nw = this.fr < 3 || o.now; e = { id, zone: nw ? zone : '', x: f[0], y: f[1], z: f[2], yaw: f[3] || 0, tilt: f[4] === undefined ? PI / 2 : f[4], roll: 0, flip: f[5] || 0, s, t: 0, D: 0, dl: 0 }; if (nw) Object.assign(e, { x, y, z, yaw, tilt, roll, flip }); this.E.set(id, e); }
    if (e.zone !== zone) { e.zone = zone; const dist = Math.hypot(e.x - x, e.y - y, e.z - z); e.f = [e.x, e.y, e.z, e.yaw, e.tilt, e.roll, e.flip, e.s]; e.t = 0; e.D = o.d || cl(.24 + dist * .1, .3, .62); e.dl = o.dl || 0; e.h = o.h === undefined ? .1 + dist * .13 : o.h; e.snd = o.snd; }
    e.to = [x, y, z, yaw, tilt, roll, flip, s]; e.o = o; e.seen = this.fr;
  }
  src() { return [0, TY + .1, 0, 0, PI / 2]; }
  drawE(dt) {
    for (const [id, e] of this.E) {
      if (e.seen !== this.fr) { this.E.delete(id); continue; } const T = e.to; if (e.f && e.t < e.D + e.dl) {
        const o0 = e.t; e.t += dt; const q = cl((e.t - e.dl) / e.D, 0, 1), k = q * q * (3 - 2 * q), f = e.f; if (o0 < e.dl + .001 && e.t >= e.dl && e.snd) A.play(e.snd); e.x = U.lerp(f[0], T[0], k); e.y = U.lerp(f[1], T[1], k) + Math.sin(q * PI) * e.h; e.z = U.lerp(f[2], T[2], k); e.yaw = f[3] + U.wrap(T[3] - f[3]) * k; e.tilt = f[4] + U.wrap(T[4] - f[4]) * k; e.roll = f[5] + U.wrap(T[5] - f[5]) * k; e.flip = f[6] + (T[6] - f[6]) * k; e.s = U.lerp(f[7], T[7], k);
        if (e.o.hideEnd && q >= 1) continue; if (e.o.wait && e.t < e.dl) continue;
      } else { if (e.o.hideEnd) continue; const k = 1 - Math.exp(-dt * 15); e.x += (T[0] - e.x) * k; e.y += (T[1] - e.y) * k; e.z += (T[2] - e.z) * k; e.yaw += U.wrap(T[3] - e.yaw) * k; e.tilt += U.wrap(T[4] - e.tilt) * k; e.roll += U.wrap(T[5] - e.roll) * k; e.flip += (T[6] - e.flip) * k; e.s += (T[7] - e.s) * k; }
      this.card3(e, e.o);
    }
  }
  /* 行列は R に積んだまま、カードを1枚描く */
  card3(e, o) {
    R.save(); R.move(e.x, e.y, e.z); R.ry(e.yaw); R.rx(e.tilt); if (e.roll) R.rz(e.roll); if (e.flip) R.ry(e.flip); const s = e.s, w = CW * s, h = CH * s, p = R.pos(), n = R.tp(0, 0, 1), E = this.eye, fr = (n[0] - p[0]) * (E[0] - p[0]) + (n[1] - p[1]) * (E[1] - p[1]) + (n[2] - p[2]) * (E[2] - p[2]) > 0;
    if (o.hi) at('card', 0, 0, 0, w * 1.12, w * 1.12, TH * .5, o.hi, { e: 1.1, r: 0, ns: true }); at('card', 0, 0, 0, w, w, TH * s, '#f3ebdc', N0); const t = CD.tex(fr && o.k ? o.k : o.b || this.back || 'b0'); if (fr) R.move(0, 0, TH * s * .5 + .0015); else { R.ry(PI); R.move(0, 0, TH * s * .5 + .0015); } R.decal(t, w, h, 1, o.dim ? [.55, .55, .6] : null); R.restore();
  }
  /* 山札(厚みのある1つの かたまり) */
  stack(x, z, n, o = {}) { if (n <= 0) return; const h = Math.max(.012, n * .0034), s = o.s || 1; R.save(); R.move(x, TY + h / 2, z); R.ry(o.ry || 0); R.rx(-PI / 2); at('card', 0, 0, 0, CW * s, CW * s, h, '#efe6d4', { p: 18, c2: '#d6cbb4', s: Math.max(2, n), r: 0 }); R.move(0, 0, h / 2 + .002); R.decal(CD.tex(o.k || o.b || this.back || 'b0'), CW * s, CH * s); R.restore(); }
  /* 席 s の人が持つ手札の扇。i 枚目 / n 枚。up=持ち上げ */
  fan(s, i, n, up = 0, to = -1) {
    let q = this.seat(s), bx = q.ux * (RS - .5), bz = q.uz * (RS - .5), by = .85; if (to >= 0) { const e = to === this.my ? [0, 0, EZ] : this.headPos(to), d = Math.hypot(e[0] - bx, e[2] - bz) || 1, vx = (bx - e[0]) / d, vz = (bz - e[2]) / d; bx = U.lerp(bx, e[0], .13); bz = U.lerp(bz, e[2], .13); by = 1.04; q = { ux: vx, uz: vz, th: Math.atan2(vx, vz) }; }
    const st = Math.min(.19, 1.15 / Math.max(1, n)), a = (i - (n - 1) / 2) * st, rr = .62, ox = Math.sin(a) * rr, oy = (Math.cos(a) - 1) * rr; /* 持ち主から見て 左から順に */
    return [bx + q.uz * ox + q.ux * i * .0045, by + oy + up * .1, bz - q.ux * ox + q.uz * i * .0045, q.th, to >= 0 ? -.08 : -.2, -a];
  }
  putFan(s, ids, o = {}) { const n = ids.length; ids.forEach((id, i) => { const f = this.fan(s, i, n, o.up !== undefined && o.up === id ? 1 : 0, o.to); this.put(id, 'h' + s + (o.z || ''), ...f, Object.assign({ k: o.show ? o.show(id) : null, s: .84, tap: o.tap ? id : undefined, dl: o.dl ? o.dl(id, i) : 0 }, o.c ? o.c(id, i) : null)); }); }
  /* 自分の手札は 画面の下に出すので、3Dでは 手前に消える */
  putMine(ids, o = {}) { ids.forEach((id, i) => { const x = ((i - (ids.length - 1) / 2) * .09); this.put(id, 'me', x, 1.0, RS - .12, 0, -.35, 0, Object.assign({ k: o.face ? o.face(id) : null, hideEnd: 1, dl: o.dl ? o.dl(id, i) : 0 }, o.x)); }); }
  /* 画面の点 p にあるカード(tap つき) */
  pick(p) { let b = null, bw = 1e9; for (const [, e] of this.E) { if (!e.o || e.o.tap === undefined) continue; const s = e.s, w = CW * s / 2, h = CH * s / 2; const P = this.corners(e, w * 1.12, h * 1.08).map(q => R.project(...q)); if (P.some(q => !q.ok)) continue; let c = 0; for (let i = 0; i < 4; i++) { const a = P[i], d = P[(i + 1) % 4], z = (d.x - a.x) * (p.y - a.y) - (d.y - a.y) * (p.x - a.x); c += z > 0 ? 1 : -1; } if (Math.abs(c) === 4) { const z = P[0].w + P[2].w; if (z < bw) { bw = z; b = e; } } } return b; }
  corners(e, w, h) { const cy = Math.cos(e.yaw), sy = Math.sin(e.yaw), ct = Math.cos(e.tilt), st = Math.sin(e.tilt), cr = Math.cos(e.roll), sr = Math.sin(e.roll); return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([a, b]) => { const x = a * cr - b * sr, y0 = a * sr + b * cr, y = y0 * ct, z = y0 * st; return [e.x + x * cy + z * sy, e.y + y, e.z - x * sy + z * cy]; }); }

  /* ---------- さわる所 ---------- */
  ptr(k, p, e) {
    if (this.demo) return false; const v = this.vw; if (k === 'down') { if (v.id !== null) return true; v.id = e.pointerId; v.x0 = v.px = p.x; v.y0 = v.py = p.y; v.t0 = performance.now(); v.mv = 0; v.idle = 0; v.lock = 0; return true; }
    if (k === 'move') { if (v.id !== e.pointerId) { this.hover(p, e); return true; } const dx = p.x - v.px, dy = p.y - v.py; v.px = p.x; v.py = p.y; v.mv += Math.abs(dx) + Math.abs(dy); if (v.mv > L.rem * .8) { const q = 1.9 / L.w; /* 指でつかんで回す(景色が指についてくる) */ v.ty -= dx * q * 1.25; v.tp += dy * q * 1.1; } v.idle = 0; return true; }
    if (k === 'up' && v.id === e.pointerId) { v.id = null; v.idle = 0; if (v.mv <= L.rem * .8 && performance.now() - v.t0 < 700 && e.type !== 'pointercancel') this.tapAt(p); } return true;
  }
  hover(p, e) { if (e.pointerType !== 'mouse' || !this.onHover) return; const c = this.pick(p); this.onHover(c ? c.o.tap : null); }
  tapAt(p) {
    if (this.t < 0 || this.W.ov) return; const c = this.pick(p); if (c && this.onPick) { this.onPick(c.o.tap, c); return; }
    /* 人をタップ → その人のほうを向く */ let b = -1, bd = L.rem * 9; for (const s of this.slots) { if (s === this.my) continue; const h = this.headPos(s), q = R.project(h[0], h[1] - .1, h[2]); if (!q.ok) continue; const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; b = s; } } if (b >= 0) { this.face(b); A.play('tick'); } else { this.vw.ty = this.vw.tp = 0; this.vw.idle = 0; }
  }

  /* ---------- 手札(画面の下) ----------
   * hand({ids, face, on, up, big}) を毎フレーム呼ぶ。onCard(id)=タップ  onFlick(id)=上へはじく */
  hand(o) {
    const h = this.hd, ids = o ? o.ids : []; h.o = o; const wk = L.w + 'x' + L.h + 'x' + L.rem; if (h.wk !== wk) { h.wk = wk; h.W = this.uH.clientWidth; } const W = h.W, key = ids.join() + '|' + W + '|' + (o && o.big || 0) + '|' + ids.map(i => (this.sel.has(i) ? 's' : '') + (o.on && !o.on(i) ? 'x' : '') + (o.up === i ? 'u' : '')).join() + '|' + h.hov + '|' + h.cur + '|' + (o && o.dim ? 1 : 0) + '|' + (o && o.k ? ids.map(o.face).join() : ''); if (h.key === key) return; h.key = key;
    const cw = (o && o.big ? o.big : 7.6) * L.rem, n = ids.length, sp = n > 1 ? Math.min(cw * 1.04, (W - cw) / (n - 1)) : 0, x0 = (W - (cw + sp * (n - 1))) / 2, rot = n > 1 ? Math.min(3.4, 22 / n) : 0; h.cw = cw; h.sp = sp; h.x0 = x0; const live = new Set(ids);
    for (const [id, e] of h.el) if (!live.has(id)) { h.el.delete(id); e.classList.add('out'); setTimeout(() => e.remove(), 160); }
    ids.forEach((id, i) => {
      let e = h.el.get(id); if (!e) { e = document.createElement('div'); e.className = 'cd new'; e.appendChild(CD.el(o.face(id), o.big ? 1.5 : 1)); this.uH.appendChild(e); h.el.set(id, e); setTimeout(() => e.classList.remove('new'), 30); } else CD.redraw(e.firstChild, o.face(id), o.big ? 1.5 : 1);
      const m = i - (n - 1) / 2, hov = i === h.hov || i === h.cur, up = this.sel.has(id) ? 2.3 : o.up === id ? 1.5 : hov ? 1.1 : 0, y = Math.abs(m) * Math.abs(m) * rot * .035 * Math.min(1, 7 / n) - up; e.style.width = cw + 'px'; e.style.zIndex = i + 1; e.style.transform = 'translate(' + (x0 + sp * i).toFixed(1) + 'px,' + (y * L.rem).toFixed(1) + 'px) rotate(' + (m * rot * (this.sel.has(id) ? .5 : 1)).toFixed(2) + 'deg)' + (hov && !this.sel.has(id) ? ' scale(1.05)' : '');
      e.classList.toggle('no', !!(o.on && !o.on(id))); e.classList.toggle('sel', this.sel.has(id)); e.classList.toggle('up', o.up === id); e.classList.toggle('cur', i === h.cur);
    });
  }
  handAt(p) { const h = this.hd, n = h.ids.length; if (!n) return -1; let x = 0, y = 0, e = this.uH; while (e && e.id !== 'app') { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } const q = p.x - x - h.x0; if (q < -h.cw * .2 || q > h.cw * 1.2 + h.sp * (n - 1)) return -1; return n > 1 ? cl(Math.floor(q / h.sp), 0, n - 1) : 0; }
  handEv() {
    const h = this.hd, e = this.uH; e.addEventListener('pointerdown', ev => { if (I.block || this.demo) return; ev.preventDefault(); A.unlock(); const p = L.pt(ev); h.id = ev.pointerId; h.y0 = p.y; h.fl = 0; h.hov = this.handAt(p); if (h.hov >= 0) A.play('tick'); try { e.setPointerCapture(ev.pointerId); } catch (x) { /* */ } });
    e.addEventListener('pointermove', ev => { const p = L.pt(ev); if (h.id === ev.pointerId) { h.fl = h.y0 - p.y; const i = this.handAt(p); if (i !== h.hov && i >= 0 && h.fl < L.rem * 5) { h.hov = i; A.play('tick'); } } else if (ev.pointerType === 'mouse' && h.id === null) h.hov = this.handAt(p); });
    const up = ev => { if (h.id !== ev.pointerId) return; h.id = null; const i = h.hov; if (ev.pointerType !== 'mouse') h.hov = -1; if (ev.type === 'pointercancel' || i < 0 || i >= h.ids.length) return; const id = h.ids[i]; if (h.fl > L.rem * 6 && this.onFlick) this.onFlick(id); else if (this.onCard) this.onCard(id); }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); e.addEventListener('pointerleave', () => { if (h.id === null) h.hov = -1; }); e.addEventListener('touchstart', ev => ev.preventDefault(), { passive: false }); e.addEventListener('contextmenu', ev => ev.preventDefault());
  }

  /* ---------- ボタン・文字・えらぶ窓 ---------- */
  set1(e, k, html, cls) { if (this.kk[k] === html + cls) return false; this.kk[k] = html + cls; e.innerHTML = html; if (cls !== undefined) e.className = cls; return true; }
  tell(t, c = '') { this.set1(this.uM, 'm', t, 'c-msg ' + c + (t ? ' on' : '')); }
  info(t, c = '') { this.set1(this.uI, 'i', t, 'c-info ' + c + (t ? ' on' : '')); }
  round(t) { this.set1(this.uR, 'r', t, 'c-round' + (t ? ' on' : '')); }
  mePl(t) { this.set1(this.uMe, 'me', t, 'c-me' + (t ? ' on' : '')); }
  /* [{k,h,c,no}] → on(k) */
  btns(B, on) { this.onBtn = on; const html = B.map(b => '<button data-k="' + b.k + '" class="cbt ' + (b.c || '') + '"' + (b.no ? ' disabled' : '') + '>' + b.h + '</button>').join(''); if (!this.set1(this.uA, 'a', html, 'c-act n' + B.length)) return; this.uA.querySelectorAll('button').forEach(b => { b.onclick = () => { if (I.block || this.demo) return; A.unlock(); if (this.onBtn) this.onBtn(b.dataset.k); }; }); }
  /* えらぶ窓。null で閉じる。q={id,ttl,opts:[{v,h,no,c}],c,on} */
  ask(q) {
    if (!q) { if (this.kk.q) { this.kk.q = ''; this.uQ.innerHTML = ''; this.uQ.className = 'c-ask'; } this.qn = null; return; } this.qon = q.on; const html = (q.ttl ? '<h4>' + q.ttl + '</h4>' : '') + '<div class="cqs">' + q.opts.map((o, i) => '<button data-i="' + i + '" class="' + (o.c || '') + '"' + (o.no ? ' disabled' : '') + (o.s ? ' style="' + o.s + '"' : '') + '>' + o.h + '</button>').join('') + '</div>', key = (q.id || '') + html; this.qo = q.opts; if (this.kk.q === key) return; this.kk.q = key; this.uQ.innerHTML = html; this.uQ.className = 'c-ask on ' + (q.c || '');
    const b = [...this.uQ.querySelectorAll('.cqs button')]; b.forEach(x => { x.onclick = () => { if (I.block || this.demo) return; A.unlock(); A.play('ok'); this.qon(this.qo[+x.dataset.i].v); }; }); this.qn = b.filter(x => !x.disabled); this.qi = 0; this.qOn();
  }
  qOn() { if (this.qn) this.qn.forEach((b, i) => b.classList.toggle('sel', !L.touch && i === this.qi)); }
  /* 相手をえらぶ: 顔の下に大きなボタン。ok(s)=えらべる人 */
  target(ok, on, lab = 'えらぶ') { const T = ok ? this.others(this.me).filter(ok) : []; this.tgO = T; const key = T.join() + lab; if (this.kk.t !== key) { this.kk.t = key; this.tgE = this.tgE || []; this.tgE.forEach(e => e.remove()); this.tgE = T.map((s, i) => { const b = document.createElement('button'); b.className = 'c-tg'; b.style.setProperty('--c', this.col(s)); b.innerHTML = '<i>▼</i>' + esc(this.nm(s)); b.onclick = () => { if (I.block || this.demo) return; A.unlock(); A.play('ok'); this.tgOn(s); }; b.dataset.s = s; this.ui.appendChild(b); return b; }); this.tgi = 0; } this.tgOn = on; T.forEach((s, i) => { const h = this.headPos(s), q = R.project(...(this.tgP ? this.tgP(s) : [h[0], h[1] - .3, h[2]])), b = this.tgE[i]; b.style.transform = 'translate(' + cl(q.x, L.rem * 7, L.w - L.rem * 7).toFixed(0) + 'px,' + Math.max(L.rem * 3, q.y).toFixed(0) + 'px) translate(-50%,-50%)'; b.classList.toggle('sel', !L.touch && i === this.tgi); }); }
  /* 回の結果。rows=[{s,h(右に出す文字),d(点の増え方)}] を順位の順に */
  panel(ttl, rows, sub) { const h = !ttl ? '' : '<h4>' + ttl + '</h4>' + rows.map(q => '<div class="c-rw' + (q.s === this.me ? ' me' : '') + '" style="--c:' + this.col(q.s) + '"><em>' + (q.r + 1) + '</em><i>' + Mo.SP[this.who(q.s).sp].e + '</i><span>' + esc(this.nm(q.s)) + '</span><u>' + (q.h || '') + '</u><b>' + (q.d || '') + '</b></div>').join('') + (sub ? '<p>' + sub + '</p>' : ''); if (this.kk.p === h) return; this.kk.p = h; let e = this.uB; if (!e) { e = this.uB = document.createElement('div'); this.ui.appendChild(e); } e.innerHTML = h; e.className = 'c-brd' + (h ? ' on' : ''); }
  /* 真ん中に立てて見せるカード: n枚中 i枚目 */
  show(i, n, o = {}) { const s = o.s || 1.3, w = CW * s * (o.g || 1.04), x = (i - (n - 1) / 2) * Math.min(w, (o.w || 1.7) / Math.max(1, n)); return [x + (o.x || 0), TY + .02 + CH * s * .33 + (o.y || 0) + i * .004, (o.z || .05) + i * .006, 0, -.86, o.roll ? (i - (n - 1) / 2) * -o.roll : 0]; }
  /* 名札: 名前と ひとこと(枚数など) */
  tags() {
    for (const s of this.slots) {
      if (s === this.my) continue; let t = this.tg[s]; if (!t) { const e = document.createElement('div'); e.className = 'c-tag'; $('labels').appendChild(e); t = this.tg[s] = { e, k: '' }; } if (!t.e.isConnected) $('labels').appendChild(t.e); const on = this.acts().includes(s), b = this.badge ? this.badge(s) : '', off = this.out && this.out(s), k = this.nm(s) + b + on + off; if (t.k !== k) { t.k = k; t.e.innerHTML = '<b>' + esc(this.nm(s)) + '</b>' + (b ? '<i>' + b + '</i>' : ''); t.e.className = 'c-tag' + (on ? ' on' : '') + (off ? ' off' : ''); t.e.style.setProperty('--c', this.col(s)); }
      const q = this.seat(s), op = Math.abs(q.ux) < .3, r = op ? RT : RT - .27, z = R.project(...(this.tagAt ? this.tagAt(s) : [q.ux * r + (op ? .82 : 0), op ? .74 : TY, q.uz * r])); /* 正面の人の名札は 横にずらす(真ん中の札を かくさない) */ const vis = z.ok && z.x > -60 && z.x < L.w + 60 && this.t > -.6 && !(this.tagOff && this.tagOff(s)); t.e.style.display = vis ? '' : 'none'; const wk = t.k + L.w + L.rem; if (vis && t.wk !== wk) { t.wk = wk; t.w = t.e.offsetWidth; } if (vis) { const hw = t.w / 2; t.e.style.transform = 'translate(' + cl(z.x, hw + 6, L.w - hw - 6).toFixed(1) + 'px,' + z.y.toFixed(1) + 'px) translate(-50%,-50%)'; }
    }
  }
  limit() { const p = this.PH[this.W.ph]; let t = ''; if (N.online && p && !p.strict && p.act && this.acts().includes(this.me) && this.isMe(this.me)) { const l = (p.lim || 25) + (this.W.d.wt || 0) - this.el; if (l < 10 && l > 0) t = String(Math.ceil(l)); } if (this.kk.l !== t) { this.kk.l = t; this.uL.textContent = t; this.uL.className = 'c-lim' + (t ? ' on' : ''); if (t) A.play('tick'); } }

  /* ---------- キーボードとゲームパッド ---------- */
  key(c) {
    if (this.demo) return false; if (c === 'Escape') { TW.App.menu(); return true; } if (/^Digit[1-9]$/.test(c) && !this.qn && this.stampN) { this.stampN(+c[5] - 1); return true; } const l = c === 'ArrowLeft' ? -1 : c === 'ArrowRight' ? 1 : 0, u = c === 'ArrowUp' ? 1 : c === 'ArrowDown' ? -1 : 0, ok = c === 'Enter' || c === 'Space' || c === 'KeyJ' || c === 'KeyZ'; if (l || u || ok) return this.nav(l, u, ok, c === 'Enter'); if (c === 'KeyX' || c === 'KeyK' || c === 'Backspace') return this.press(1); return false;
  }
  press(k) { const B = [...this.uA.querySelectorAll('button:not([disabled])')], b = k ? B.find(x => !x.classList.contains('red')) : B.find(x => x.classList.contains('red')) || B[0]; if (!b) return false; b.click(); return true; }
  nav(l, u, ok, ent) {
    if (this.qn && this.qn.length) { const n = this.qn.length; if (l || u) { this.qi = (this.qi + (l || -u) + n) % n; this.qOn(); A.play('tick'); } else this.qn[this.qi].click(); return true; }
    if (this.tgO && this.tgO.length) { const n = this.tgO.length; if (l || u) { this.tgi = (this.tgi - (l || -u) + n) % n; A.play('tick'); } else this.tgE[this.tgi].click(); return true; }
    if (this.navX && this.navX(l, u, ok)) return true; const h = this.hd, n = h.ids.length; if (l && n) { h.cur = h.cur < 0 ? (l > 0 ? 0 : n - 1) : (h.cur + l + n) % n; A.play('tick'); return true; } if (u > 0 || (ok && !ent)) { if (h.cur >= 0 && h.cur < n && this.onCard) { this.onCard(h.ids[h.cur]); return true; } return this.press(0); } if (ent) return this.press(0); if (u < 0) { this.sel.clear(); return true; } return false;
  }
  pads() { const x = Math.abs(I.x) > .6 ? Math.sign(I.x) : 0, y = Math.abs(I.y) > .6 ? Math.sign(I.y) : 0, kb = Object.values(I.keys).some(Boolean); if (!kb && !this.demo) { if ((x || y) && !this.npd) this.nav(x, y, false); if (I.ap) this.nav(0, 0, true); if (I.bp) this.press(1); } this.npd = !!(x || y); I.consume(); const h = this.hd; h.ids = h.o ? h.o.ids : []; if (h.cur >= h.ids.length) h.cur = h.ids.length - 1; }

  /* ---------- ひとこと・ものを投げる ---------- */
  stamps() { const e = this.uS; if (e.innerHTML) { e.innerHTML = ''; return; } e.innerHTML = TW.App.STAMPS.slice(1).map((t, i) => '<button data-i="' + (i + 2) + '">' + t + '</button>').join(''); e.querySelectorAll('button').forEach(b => { b.onclick = () => { e.innerHTML = ''; const i = +b.dataset.i; if (N.online) N.emote(i); else { A.play('pop'); this.bub(this.me, TW.App.STAMPS[i - 1]); } }; }); }
  bub(s, t, ms = 2200) { if (!this.slots.includes(s)) return; if (this.bubs[s]) this.bubs[s].e.remove(); const e = document.createElement('div'); e.className = 'bub c-bub' + (s === this.my ? ' my' : ''); e.style.animationDuration = ms + 'ms'; e.textContent = t; $('labels').appendChild(e); const b = this.bubs[s] = { e }; setTimeout(() => { e.remove(); if (this.bubs[s] === b) this.bubs[s] = null; }, ms); }
  bubbles() { this.bubs.forEach((b, s) => { if (!b) return; if (s === this.my) { b.e.style.transform = 'translate(' + (L.w / 2).toFixed(0) + 'px,' + (L.h * .6).toFixed(0) + 'px) translate(-50%,-100%)'; return; } const h = this.headPos(s), q = R.project(h[0], h[1] - .3, h[2]), w = (b.w || (b.w = b.e.offsetWidth)) / 2 + 8; b.e.style.transform = 'translate(' + cl(q.x, w, L.w - w).toFixed(0) + 'px,' + Math.max(q.y, L.rem * 7).toFixed(0) + 'px) translate(-50%,0)'; }); }
  /* いま見ている人に やわらかい物を投げる */
  throwIt() {
    if (this.t < 0 || this.W.ov || performance.now() - (this.thT || 0) < 2600) return; let b = -1, bd = 1e9; for (const s of this.others(this.me)) { const h = this.headPos(s), dx = h[0] - this.eye[0], dz = h[2] - this.eye[2], a = Math.abs(U.wrap(Math.atan2(dx, -dz) - Math.atan2(this.dir[0], -this.dir[2]))); if (a < bd) { bd = a; b = s; } } if (b < 0 || !this.in) return; this.thT = performance.now(); this.emit(this.me, 'thr', b, Math.floor(Math.random() * 3)); const e = this.ui.querySelector('.c-thr'); e.classList.add('cool'); setTimeout(() => e.classList.remove('cool'), 2600);
  }
  on_thr(s, [t, k]) { if (this.th.length < 6 && this.slots.includes(t)) { this.th.push({ s, to: t, k, t: 0 }); A.play('whoosh'); } }
  thrown(dt) {
    for (let i = this.th.length - 1; i >= 0; i--) {
      const q = this.th[i], a = q.s === this.my ? [.35, 1.35, EZ - .7] : this.handPos(q.s), b = q.to === this.my ? [0, 1.75, EZ - .15] : this.headPos(q.to); q.t += dt / .62; const k = Math.min(1, q.t), x = U.lerp(a[0], b[0], k), y = U.lerp(a[1], b[1], k) + Math.sin(k * PI) * .55, z = U.lerp(a[2], b[2], k); R.save(); R.move(x, y, z); R.rx(q.t * 9); if (!q.k) { at('sphl', 0, 0, 0, .12, .105, .12, '#e5352d', { g: 1 }); at('star', 0, .09, 0, .07, .03, .07, '#3f9e4a', N0); } else if (q.k === 1) { at('rcyl', 0, -.03, 0, .15, .06, .15, '#e0a860'); at('dome', 0, .02, 0, .13, .09, .13, '#fff6e2'); } else { at('rbox', 0, 0, 0, .16, .13, .14, '#8a5a34'); at('rbox', 0, .03, 0, .165, .04, .145, '#f0dcb8'); } R.restore();
      if (k >= 1) { this.th.splice(i, 1); const c = ['#e5352d', '#fff6e2', '#8a5a34'][q.k]; A.play('splat'); if (q.to === this.my) { this.uP.innerHTML = '<i class="k' + q.k + '"></i>'; this.spT = 1.7; H.vib(40); R.shake(.03); } else { this.spl[q.to] = { t: 2.6, k: q.k }; this.jolt[q.to] = .5; FX.burst(b[0], b[1], b[2], 12, { col: [c, '#ffffff'], sp: 2.4, s: .12, g: 6, k: 1 }); } }
    }
  }
  splat(dt) { if (this.spT > 0) { this.spT -= dt; const e = this.uP.firstChild; if (e) e.style.opacity = cl(this.spT / .7, 0, 1); if (this.spT <= 0) this.uP.innerHTML = ''; } }
  /* 机の真ん中へ のびる手(ベルやボタンを たたくとき)。k=のび具合 */
  reach(s, x, y, z, k, right = 1) { if (k <= 0) return; const q = this.seat(s), me = s === this.my, S = Mo.SP[this.who(s).sp], a = me ? [right * .42, 1.15, EZ - .75] : [q.x - q.ux * .1 + q.uz * right * -.27, .8, q.z - q.uz * .1 - q.ux * right * -.27], X = U.lerp(a[0], x, k), Y = U.lerp(a[1], y, k), Z = U.lerp(a[2], z, k); R.limb(a[0], a[1], a[2], X, Y, Z, me ? .085 : .075, this.col(s)); at('sphl', X, Y, Z, .13, .1, .13, S.fur); }
  /* 自分がやることを、映像の中で指で見せる */
  showMe(a, p) { const D = TW.Demo; if (!D.press) return; const q = p.demoAt && p.demoAt(this, a); if (p.demoAt) { if (q) { const z = R.project(...q); if (z.ok) D.tap(z.x, z.y); } return; } const id = p.demoCard ? p.demoCard(this, a) : undefined, e = id !== undefined && this.hd.el.get(id); if (e) { this.sel.add(id); D.press(e, .5); setTimeout(() => this.sel.delete(id), 380); } else D.press(this.uA.querySelector(p.demoBtn ? '[data-k="' + p.demoBtn(this, a) + '"]' : 'button') || this.uQ.querySelector('button'), .4); }
}
Object.assign(Table, { RT, RS, TY, HY, EY, EZ, CW, CH, TH, SIT, PH: {} });
TW.Table = Table;
/* 山をまぜる */
TW.shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
})();
