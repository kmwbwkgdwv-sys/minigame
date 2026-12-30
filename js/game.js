/* game.js — 全種目に共通する土台
 *
 * 同期のしくみ
 *  ・自分のキャラは自分の端末で動かす(押した瞬間に動く。ラグで戻されない)
 *  ・得点や爆弾などの「場の状態」W はホスト(リーダー)の端末が決めて全員に配る
 *  ・CPUと、抜けた人・画面を閉じた人のキャラはホストが代わりに動かす
 *  ・ホストが抜けたら、次の人が最後に受け取った W の続きから引き継ぐ
 */
(function () {
'use strict';
const TW = window.TW, U = TW.U, R = TW.R, I = TW.Input, H = TW.HUD, Mo = TW.Mo, FX = TW.FX, A = TW.Audio;
TW.FFA = ['#ff5148', '#2f8bff', '#ffc21a', '#35c46a'];
TW.TEAMC = [['#ff4238', '#ff9a3a'], ['#2672ff', '#22c3e6']];
TW.TEAMN = ['あかチーム', 'あおチーム'];
TW.GAMES = [];
TW.def = d => { if (d.mapd) d.maps = d.mapd.map(m => m.n); /* マップの名前 */ TW.GAMES.push(d); TW.GAMES[d.id] = d; };
TW.CPUN = ['ポチ丸', 'タマ吉', 'ハナ子', 'ゴン太', 'モチ助', 'ピヨ美', 'コロ蔵', 'マメ太'];
const NOIN = { x: 0, y: 0, ax: 0, ay: 0, fire: false, a: false, b: false, c: false, ap: false, bp: false, cp: false };
const OFF = [0, .4, -.4, .85, -.85, 1.35, -1.35, 1.9, -1.9];

class Game {
  constructor(cfg) {
    this.cfg = cfg; this.def = TW.GAMES[cfg.id]; this.team = cfg.mode === 'team'; this.dur = this.def.dur; this.lv = cfg.lv; this.mp = cfg.opt && cfg.opt.mp || 0; this.map = this.def.mapd ? this.def.mapd[this.mp] || this.def.mapd[0] : null;
    this.rnd = U.rng(cfg.seed); this.t = -99; this.simT = -99; this.h = 1 / 60; this.obs = []; this.bnd = null; this.snap = 4; this.xmax = .25;
    const ix = [0, 0]; this.ix = [0, 1, 2, 3].map(s => cfg.pl[s] ? ix[cfg.tm[s]]++ : 0);
    this.slots = [0, 1, 2, 3].filter(s => cfg.pl[s]);
    this.A = [0, 1, 2, 3].map(s => cfg.pl[s] ? { s, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, kx: 0, kz: 0, kd: 5, dir: 0, vdir: 0, mv: 0, run: s, stun: 0, fl: 0, pt: 0, ev: [], en: 0, evok: false, nt: null, ex: 0, ey: 0, ez: 0, buf: [], mine: false, inp: NOIN } : null);
    this.W = { o: [0, 1, 2, 3].map(s => !cfg.pl[s] ? '-' : cfg.pl[s].b ? 'b' : 'h').join(''), sc: [0, 0, 0, 0], en: 0, ev: [], ov: null };
    this.onl = TW.Net.online; /* この試合が オンラインかどうか(とちゅうで 通信の状態が変わっても 変わらない) */
    /* 途中から来た(入り直した)端末は、リーダーから いまの様子を 受けとるまで 自分のキャラを 動かさない。そうしないと、スタートの場所や 0点の状態に もどってしまう */
    this._late = this.onl && !TW.Net.isHost() && TW.Net.now() - cfg.t0 > 5000 ? 1 : 0; this._lateT = 0; this._lateW = false;
    this.lastWev = 0; this.gotW = false; this.over = false; this.brain = [{}, {}, {}, {}]; this.cam = null; this.camKey = ''; this.cdn = 9;
  }
  /* ---- だれが だれ ---- */
  /* 自分の席。一人で遊ぶ試合では かならず 0番(まえに入ったパーティーの席番号が 残っていても、ほかの人の席には すわらない) */
  get me() { return this.onl ? TW.Net.slot : 0; }
  get host() { return !this.onl || TW.Net.isHost(); }
  col(s) { return this.team ? TW.TEAMC[this.cfg.tm[s]][this.ix[s]] : TW.FFA[s]; }
  same(a, b) { return a === b || (this.team && this.cfg.tm[a] === this.cfg.tm[b]); }
  mate(s) { return this.team ? this.slots.find(k => k !== s && this.cfg.tm[k] === this.cfg.tm[s]) : undefined; }
  foes(s) { return this.slots.filter(k => !this.same(k, s)); }
  who(s) { const N = TW.Net, m = this.onl && N.online && N.mem[s]; return m && this.W.o[s] === 'h' ? { nm: m.nm, sp: m.sp } : this.cfg.pl[s] || { nm: '', sp: 0 }; }
  nm(s) { return this.who(s).nm; }
  isMe(s) { return s === this.me && this.W.o[s] === 'h'; }
  own(s) { const N = TW.Net; if (!this.onl) return true; return this.W.o[s] === 'h' ? s === N.slot && !this._late : N.isHost(); }
  /* 画面を 閉じていて もどってきたとき: CPUが 動かしていた所から 続ける */
  _lateOn() { const N = TW.Net, a = this.A[N.slot]; if (this._late || this.demo || !N.mem.some((m, k) => m && k !== N.slot && !m.a)) return; this._late = 1; this._lateT = 0; this._lateW = false; if (a) a.evok = false; }
  _lateCk(dt) { const a = this.A[this.me]; this._lateT += dt; if (this.host ? this._lateT > 2 : this._lateT > 9 || (this._lateW && (!a || a.evok))) this._late = 0; }
  live() { return this.simT >= 0 && !this.W.ov; }

  /* ---- 毎フレーム ---- */
  tick(dt) {
    const N = TW.Net, now = N.now(), t = (now - this.cfg.t0) / 1000;
    if (Math.abs(t - this.t) > 1.2 && this.t > -90) this.simT = t; if (this.simT < -90) this.simT = t; this.t = t;
    if (this._late) this._lateCk(dt); if (this.host) this.owners();
    for (const a of this.A) { if (!a) continue; const m = this.own(a.s); if (m !== a.mine) { a.mine = m; a.nt = null; a.buf.length = 0; if (m) { a.wx = a.vx; a.wz = a.vz; a.kx = a.kz = 0; this.adopt(a); } } }
    let n = 0; while (this.simT + this.h <= t && n < 7) { this.simT += this.h; n++; this.fixed(this.h); I.consume(); } if (n >= 7) this.simT = t;
    for (const a of this.A) if (a && !a.mine) this.ghost(a, dt);
    if (this.W.ov && !this.over) { this.over = true; this.onOver(); }
  }
  owners() { const N = TW.Net; let o = ''; for (let s = 0; s < 4; s++) { if (!this.cfg.pl[s]) o += '-'; else if (!this.onl) o += s === 0 ? 'h' : 'b'; else o += N.human(s, this.t < 5) && (this.t < 5 || s === N.slot || N.okl[s] === this.cfg.n) ? 'h' : 'b'; } this.W.o = o; }
  fixed(h) {
    const live = this.live();
    for (const a of this.A) { if (!a || !a.mine) continue; let inp = NOIN; if (live) inp = this.isMe(a.s) && !this.away ? I.read() : Object.assign({}, NOIN, this.bot(a, this.brain[a.s], h)); /* away=画面を 開いている間、CPUに まかせている */ a.inp = inp; if (this.demo && a.s === 0) TW.Demo.see(inp); this.step(a, inp, h, live); }
    if (this.host && live) { this.hostStep(h); if (!this.W.ov && this.simT >= this.dur) this.timeUp(); }
    this.local(h, live);
  }
  /* 種目ごとに上書きするところ */
  init() {} step(a, inp, h, live) { if (live) this.walk(a, inp, h, 5); } hostStep(h) {} local(h, live) {} bot(a, b, h) { return NOIN; } packX(a) { return []; } unpackX(a, r, i) {} onW(o, w) {} adopt(a) {} draw(dt) {} hud() {} onOver() {} over_() {} dispose() {}
  timeUp() { this.finish(); }
  scText(s) { return this.W.sc[s]; }
  add(s, n, min) { const v = this.W.sc[s] + n; this.W.sc[s] = min === undefined ? v : Math.max(min, v); }
  finish(v, nt, T) { if (!this.W.ov) { this.W.ov = { t: U.q(this.simT), v: (v || this.W.sc).slice(), nt: nt || '' }; if (T) this.W.ov.T = T; } }
  /* 2対2の合計点(上に出る「12 対 8」) */
  teamSc() { const T = [0, 0]; this.slots.forEach(s => { T[this.cfg.tm[s]] += this.W.sc[s]; }); return T; }

  /* ---- 出来事(取りこぼしても次の通信で届く) ---- */
  emit(s, type, ...args) { const a = this.A[s]; a.en++; a.ev.push([a.en, type, ...args]); if (a.ev.length > 6) a.ev.shift(); this.act(s, type, args, true); }
  act(s, type, args, loc) { const f = this['on_' + type]; if (f) f.call(this, s, args, loc); }
  hemit(type, ...args) { const W = this.W; W.en++; W.ev.push([W.en, type, ...args]); if (W.ev.length > 7) W.ev.shift(); this.lastWev = W.en; this.hact(type, args); }
  hact(type, args) { const f = this['hon_' + type]; if (f) f.call(this, args); }

  /* ---- 通信 ---- */
  packP() { const o = { a: {}, e: {} }; for (const a of this.A) { if (!a || !a.mine) continue; o.a[a.s] = [U.q(a.x), U.q(a.y), U.q(a.z), U.q(a.vx), U.q(a.vy), U.q(a.vz), U.q(U.wrap(a.dir)), ...this.packX(a)]; if (a.ev.length) o.e[a.s] = a.ev; } return o; }
  recvP(from, p) {
    const N = TW.Net;
    for (const k in p.a || {}) {
      const s = +k, a = this.A[s]; if (!a || a.mine) continue; if (this.W.o[s] === 'h' ? from !== s : from !== N.hostSlot()) continue;
      this.ghostIn(a, p.a[k], p.t); const ev = p.e && p.e[k]; if (ev) for (const e of ev) if (e[0] > a.en) { a.en = e[0]; if (a.evok || this.t < 3) this.act(s, e[1], e.slice(2), false); } a.ev = ev ? ev.slice() : []; a.evok = true;
    }
  }
  recvW(w) { const o = this.W; this.W = w; for (const e of w.ev || []) if (e[0] > this.lastWev) { this.lastWev = e[0]; if (this.gotW || this.t < 3) this.hact(e[1], e.slice(2)); } this.gotW = this._lateW = true; this.onW(o, w); }
  ghostIn(a, r, t) {
    const n = { t, x: r[0], y: r[1], z: r[2], vx: r[3], vy: r[4], vz: r[5], dir: r[6] };
    if (this.def.smooth) { a.buf.push(n); if (a.buf.length > 14) a.buf.shift(); }
    else { const g = U.clamp((TW.Net.now() - t) / 1000, 0, this.xmax); a.ex = a.x - (n.x + n.vx * g); a.ey = a.y - (n.y + n.vy * g); a.ez = a.z - (n.z + n.vz * g); if (!a.nt || Math.hypot(a.ex, a.ey, a.ez) > this.snap) a.ex = a.ey = a.ez = 0; }
    a.nt = n; this.unpackX(a, r, 7);
  }
  ghost(a, dt) {
    const n = a.nt; if (!n) return; const now = TW.Net.now();
    if (this.def.smooth) {
      const T = now - TW.Net.delay(), b = a.buf; let i = b.length - 1; while (i > 0 && b[i].t > T) i--; const p = b[i], q = b[i + 1];
      if (q && q.t > p.t) { const f = U.clamp((T - p.t) / (q.t - p.t), 0, 1); if (Math.hypot(q.x - p.x, q.z - p.z) > this.snap) { a.x = q.x; a.y = q.y; a.z = q.z; } else { a.x = U.lerp(p.x, q.x, f); a.y = U.lerp(p.y, q.y, f); a.z = U.lerp(p.z, q.z, f); } a.vx = (q.x - p.x) / (q.t - p.t) * 1000; a.vz = (q.z - p.z) / (q.t - p.t) * 1000; a.dir = p.dir + U.wrap(q.dir - p.dir) * f; } else if (p) { a.x = p.x; a.y = p.y; a.z = p.z; a.vx = p.vx; a.vz = p.vz; a.dir = p.dir; }
      return;
    }
    const g = U.clamp((now - n.t) / 1000, 0, this.xmax), k = Math.exp(-dt * 11); a.ex *= k; a.ey *= k; a.ez *= k;
    a.x = n.x + n.vx * g + a.ex; a.y = n.y + n.vy * g + a.ey; a.z = n.z + n.vz * g + a.ez; a.vx = n.vx; a.vy = n.vy; a.vz = n.vz; a.dir = U.angDamp(a.dir, n.dir, 18, dt);
  }

  /* ---- 動き ---- */
  walk(a, inp, h, sp, k = 14) {
    let ix = inp.x, iz = -inp.y, m = Math.hypot(ix, iz); if (m > 1) { ix /= m; iz /= m; m = 1; } if (a.stun > 0) { a.stun -= h; ix = iz = m = 0; }
    a.wx = U.damp(a.wx, ix * sp, k, h); a.wz = U.damp(a.wz, iz * sp, k, h); const d = Math.exp(-a.kd * h); a.kx *= d; a.kz *= d; a.vx = a.wx + a.kx; a.vz = a.wz + a.kz; a.x += a.vx * h; a.z += a.vz * h; if (m > .15) a.dir = U.angDamp(a.dir, Math.atan2(ix, iz), 17, h); return m;
  }
  knock(a, dx, dz, p) { const l = Math.hypot(dx, dz) || 1; a.kx += dx / l * p; a.kz += dz / l * p; }
  collide(a, r) {
    const b = this.bnd; if (b) { if (a.x < -b.x + r) { a.x = -b.x + r; if (a.kx < 0) a.kx *= -.5; } if (a.x > b.x - r) { a.x = b.x - r; if (a.kx > 0) a.kx *= -.5; } if (a.z < -b.z + r) { a.z = -b.z + r; if (a.kz < 0) a.kz *= -.5; } if (a.z > b.z - r) { a.z = b.z - r; if (a.kz > 0) a.kz *= -.5; } }
    for (const o of this.obs) {
      if (o.r) { const dx = a.x - o.x, dz = a.z - o.z, d = Math.hypot(dx, dz), m = o.r + r; if (d < m) { const u = d > .001 ? dx / d : 1, v = d > .001 ? dz / d : 0; a.x = o.x + u * m; a.z = o.z + v * m; const q = a.kx * u + a.kz * v; if (q < 0) { a.kx -= 1.5 * q * u; a.kz -= 1.5 * q * v; } } }
      else { const cx = U.clamp(a.x, o.x - o.w, o.x + o.w), cz = U.clamp(a.z, o.z - o.d, o.z + o.d); let dx = a.x - cx, dz = a.z - cz, d = Math.hypot(dx, dz); if (d < r) { if (d > .001) { a.x = cx + dx / d * r; a.z = cz + dz / d * r; } else { const px = o.w - Math.abs(a.x - o.x), pz = o.d - Math.abs(a.z - o.z); if (px < pz) { const s = a.x > o.x ? 1 : -1; a.x = o.x + s * (o.w + r); dx = s; dz = 0; } else { const s = a.z > o.z ? 1 : -1; a.z = o.z + s * (o.d + r); dx = 0; dz = s; } d = 1; } const u = dx / d, v = dz / d, q = a.kx * u + a.kz * v; if (q < 0) { a.kx -= 1.5 * q * u; a.kz -= 1.5 * q * v; } } }
    }
  }
  /* 重なったら自分の側だけ半分さがる(相手の端末でも同じことをする) */
  apart(a, r, ok) { for (const b of this.A) { if (!b || b === a || (ok && !ok(b))) continue; const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), m = r * 2; if (d < m && d > .001) { const p = (m - d) * .5; a.x += dx / d * p; a.z += dz / d * p; } } }
  /* ---- CPU ---- */
  go(a, tx, tz, stop = .3, r = .6) {
    const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz); if (d < stop) return { x: 0, y: 0 }; const base = Math.atan2(dx, dz), la = Math.min(2.3, d); let best = base, bc = 1e9;
    for (const f of OFF) { const an = base + f, ux = Math.sin(an), uz = Math.cos(an); let c = Math.abs(f); for (const o of this.obs) { const ox = o.x - a.x, oz = o.z - a.z, rr = (o.r || Math.hypot(o.w, o.d) * .92) + r; if (ox * ox + oz * oz > (la + rr) * (la + rr)) continue; const al = U.clamp(ox * ux + oz * uz, 0, la), e = Math.hypot(ox - ux * al, oz - uz * al); if (e < rr && al > 0) c += (rr - e) / rr * 5; } const b = this.bnd; if (b) { if (Math.abs(a.x + ux * la * .6) > b.x - r * .6) c += 1.2; if (Math.abs(a.z + uz * la * .6) > b.z - r * .6) c += 1.2; } if (c < bc) { bc = c; best = an; } }
    return { x: Math.sin(best), y: -Math.cos(best) };
  }
  near(a, list, f) { let b = null, bd = 1e9; for (const s of list) { const o = this.A[s]; if (!o || (f && !f(o))) continue; const d = Math.hypot(o.x - a.x, o.z - a.z); if (d < bd) { bd = d; b = o; } } return b ? { o: b, d: bd } : null; }

  /* ---- 描画の共通部分 ---- */
  mkCam() { return R.fit({ pts: this.camPts, pitch: this.pitch || 54, fov: this.fov || 34, mt: this.mt || .13, mb: this.mb || .03, ml: .02, mr: .02 }); }
  camera(dt) {
    const k = Math.round(R.w) + 'x' + Math.round(R.h); if (this.camKey !== k) { this.camKey = k; this.cam = this.mkCam(); }
    const c = this.cam, t = this.t; if (t < 0 && t > -90) { const f = 1 - U.smooth(-4.5, -.4, t), q = f * .55, dx = c.eye[0] - c.at[0], dy = c.eye[1] - c.at[1], dz = c.eye[2] - c.at[2], z = 1 + f * .25; return Object.assign({}, c, { eye: [c.at[0] + (dx * Math.cos(q) - dz * Math.sin(q)) * z, c.at[1] + dy * (1 - f * .35) * z, c.at[2] + (dx * Math.sin(q) + dz * Math.cos(q)) * z] }); }
    return c;
  }
  // レース中は進行方向を保ったまま、カーソル側のコースを少し広く見せる。
  courseView(cam, dt) {
    const a = this.A[this.me], p = a && this.isMe(this.me) && this.t >= 0 && !a.fn && I.cursor();
    const x = this.peekX = U.damp(this.peekX || 0, p ? p.x : 0, 8, dt);
    const y = this.peekY = U.damp(this.peekY || 0, p ? p.y : 0, 8, dt);
    if (Math.abs(x) + Math.abs(y) < .0001) return cam;
    const [tx, ty, tz] = cam.at, dx = tx - cam.eye[0], dz = tz - cam.eye[2];
    // 横は画面の約7%、縦は約4%まで。カーブでも画面の右が右になる。
    const h = Math.tan(cam.fov * Math.PI / 360), side = x * h * Math.min(.24, .14 * R.w / R.h);
    return { ...cam, at: [tx - dz * side, ty - Math.hypot(dx, dz) * h * .08 * y, tz + dx * side] };
  }
  view(dt) {
    for (const a of this.A) { if (!a) continue; const sp = Math.hypot(a.vx, a.vz); a.mv = U.damp(a.mv, U.clamp(sp / 3.2, 0, 1), 12, dt); a.run += U.clamp(sp, 0, 9) * dt * 2.5; a.vdir = U.angDamp(a.vdir, a.dir, 18, dt); if (a.pt > 0) a.pt -= dt; }
    R.setEnv(this.env); const cam = this.camera(dt); R.camera(I.isCourse(this.def.id) ? this.courseView(cam, dt) : cam); this.draw(dt); FX.update(dt); FX.draw();
    H.chips(this.slots.slice().sort((p, q) => this.team ? this.cfg.tm[p] - this.cfg.tm[q] : 0).map(s => ({ slot: s, nm: this.nm(s), e: Mo.SP[this.who(s).sp].e, col: this.col(s), sc: this.scText(s), me: this.isMe(s), sub: this.scSub ? this.scSub(s) : '' })), this.team, this.def && this.def.chipc);
    if (this.timerTxt !== undefined) H.timerText(this.timerTxt); else if (!this.noTimer) H.timer(this.t < 0 ? this.dur : this.W.ov ? this.dur - this.W.ov.t : Math.max(0, this.dur - this.t)); if (this.team) { const T = this.W.ov && this.W.ov.T && !this.keepT ? this.W.ov.T : this.teamSc(); H.team(T[0], T[1]); } this.hud(dt); H.tagsEnd();
  }
  animal(a, o) {
    const w = this.who(a.s); const q = Object.assign({ x: a.x, y: a.y, z: a.z, ry: a.vdir, sp: w.sp, col: this.col(a.s), seed: a.s * 1.7, run: a.run, mv: a.mv, stun: a.stun > 0, push: a.pt > 0 ? Math.min(1, a.pt * 7) : 0, eye: this.W.ov && this.winSlots().includes(a.s) ? 'h' : undefined, cheer: !!this.W.ov && this.winSlots().includes(a.s) }, o || {}); Mo.animal(q);
  }
  tag(a, dy = 1.95) { H.tag(a.s, a.x, a.y + dy, a.z, this.nm(a.s), this.col(a.s), this.isMe(a.s)); }
  ringOf(a, y = 0, r = .62) { Mo.ring(a.x, y, a.z, this.col(a.s), r, this.isMe(a.s) ? .95 : .6); if (this.isMe(a.s)) { const b = Math.sin(R.t * 6) * .07; R.save(); R.move(a.x, a.y + 2.5 + b, a.z); R.rx(Math.PI); R.at('rcone', 0, 0, 0, .15, .28, .15, this.col(a.s), { e: .8 }); R.restore(); } }
  winSlots() { if (!this._ws) { if (!this.W.ov) return []; const r = TW.rank(this.cfg, this.W.ov.v, this.W.ov.T); this._ws = this.slots.filter(s => r.rank[s] === 0); } return this._ws; }
}
TW.Game = Game; TW.NOIN = NOIN;

/* 順位とパーティーポイント */
TW.rank = (cfg, v, TT) => {
  const rank = [9, 9, 9, 9], pts = [0, 0, 0, 0], sl = [0, 1, 2, 3].filter(s => cfg.pl[s]);
  if (cfg.mode === 'team') { const T = TT ? TT.slice() : [0, 0]; if (!TT) sl.forEach(s => { T[cfg.tm[s]] += v[s]; }); const tie = Math.abs(T[0] - T[1]) < 1e-6; sl.forEach(s => { const w = tie || T[cfg.tm[s]] > T[1 - cfg.tm[s]]; rank[s] = w ? 0 : 1; pts[s] = tie ? 2 : w ? 3 : 1; }); return { rank, pts, team: T, tie }; }
  sl.forEach(s => { rank[s] = sl.filter(k => v[k] > v[s] + 1e-6).length; pts[s] = [4, 2, 1, 0][rank[s]]; }); return { rank, pts, team: null, tie: sl.filter(s => rank[s] === 0).length > 1 };
};

/* ---------- 試合の進行 ---------- */
const M = TW.Match = { cur: null };
M.start = cfg => {
  M.stop(); const d = TW.GAMES[cfg.id]; TW.Layout.setWant(d.orient || 'land'); H.reset(); H.show(true); I.block = false; document.getElementById('hud').classList.remove('spec');
  R.lod = !d.card && !/^(choux|flag|golf|quiz|taiko|sugo|oto)$/.test(cfg.id); /* 遠くから見る種目では、小さい丸を軽い形にする */ const g = new d.cls(cfg); M.cur = g; g.init(); A.music(null); return g;
};
M.stop = () => { R.lod = false; if (M.cur) { M.cur.dispose(); if (M.cur.st) R.freeStatic(M.cur.st); M.cur = null; } H.show(false); I.onKey = I.onTap = I.onPtr = null; I.set('none'); };
M.pads = g => { const see = !g.demo && !g.slots.includes(g.me); document.getElementById('hud').classList.toggle('spec', see); if (see) { I.set('none'); return; } /* 1対1を見ている人には ボタンを出さない */ const p = g.def.pad ? g.def.pad(g) : ['stick', null, null]; I.set(p[0], p[1], p[2], p[3]); };
M.tick = dt => {
  const g = M.cur; if (!g) return; const t = (TW.Net.now() - g.cfg.t0) / 1000; I.poll();
  /* すごろくは「よーい、はじめ」も「そこまで」も出さずに、ずっと続ける */
  if (g.def.flow) { if (g.cdn > 8) { g.cdn = 8; TW.App.hideCard(); if (g.def.flow === 2) { M.pads(g); if (g.start1) g.start1(); } } g.tick(dt); if (g.over && g.host && !g.sent && g.simT > g.W.ov.t + (g.def.flow === 2 ? 2.8 : .35)) { g.sent = true; TW.App.matchEnd(g); } return; }
  /* カードゲームは 数えずに、席にすわったら すぐ配りはじめる */
  if (g.def.card) {
    if (t >= -4.2 && g.cdn > 8) { g.cdn = 8; TW.App.hideCard(); A.music(g.def.bgm); if (t < 2) A.play('whoosh'); } g.tick(dt); if (g.over && !g.ended) { g.ended = true; H.big('おしまい！', 'end'); A.play('fan'); A.music(null); H.vib(80); }
    if (g.over && g.host && !g.sent && g.simT > g.W.ov.t + 3.4) { g.sent = true; TW.App.matchEnd(g); } return;
  }
  if (t >= -3.4 && g.cdn > 3) { g.cdn = 3.5; TW.App.hideCard(); M.pads(g); }
  if (t >= -3 && t < 0) { const n = Math.ceil(-t); if (n < g.cdn) { g.cdn = n; H.big(String(n), 'num'); A.play('count'); } }
  if (t >= 0 && g.cdn > 0) { g.cdn = 0; if (t < 2) { H.big('はじめ！', 'go'); A.play('go'); } else H.big(''); if (g.def.bgm !== '') A.music(g.def.bgm || 'action'); }
  if (t >= .9 && g.cdn === 0) { g.cdn = -1; H.big(''); }
  g.tick(dt);
  if (g.over && !g.ended) { g.ended = true; H.big('そこまで！', 'end'); A.play('end'); A.music(null); H.vib(80); }
  if (g.over && g.host && !g.sent && g.simT > g.W.ov.t + 2.7) { g.sent = true; TW.App.matchEnd(g); }
};
M.draw = dt => { const g = M.cur; if (g) g.view(dt); };
})();
