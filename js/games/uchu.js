/* uchu.js — 宇宙船の うらぎり者。8人の 中に 1人だけ いる うらぎり者を 話し合いで 見つける
 *
 *  ・人は 8人。0〜3=参加者(席の番号) 4〜=CPUの 乗組員(リーダーの端末が 動かして packP の np で 配る)。P[i]=その人
 *  ・うらぎり者 im・しごとの順番 tl[i] は cfg.seed から きまる(全員の端末で 同じ)
 *  ・W: ph=0 役わりを 見る 1 船の中 2 会議 3 投票の けっか  pt=その時間の はじまり  pl=船の中に いた 合計の秒
 *       sl=ねむっている人 kn=みんなが 知っている分 ej=外へ 出された人(ビットで 1人ずつ)  bd=[[だれ,x,z]…] たおれている人
 *       tk[i]=終えた しごと  dk=停電が おわる時こく  mt={by 呼んだ人,k 0たおれた人 1ボタン,b だれ,r 部屋}  st=[[だれが,しゅるい,だれを,部屋]…]  vt[i]=投票(-9まだ -1入れない)
 *  ・CPUの 話は、本当に 見たことから 作る(mem)。うらぎり者の CPUだけ うそを つく */
(function () {
'use strict';
const TW = window.TW, { U, FX, HUD: H, Audio: A, Kit: K } = TW, UC = TW.Uchu, { CS, JB } = UC, cl = U.clamp, PI = Math.PI, TAU = U.TAU, rnd = Math.random, rr = U.rr, hy = Math.hypot;
const SEE = 6.8, SEEI = 8.2, DARK = 2.5, SP = 4.1, GSP = 5.4, CD0 = 17, CD1 = 13, DCD = 34, DKT = 20, N = 8;
const LEN = UC.LEN = [{ n: 'みじかい', g: 56, t: 100, m: 24 }, { n: 'ふつう', g: 96, t: 180, m: 28 }, { n: 'ながい', g: 140, t: 250, m: 32 }];
const NCOL = ['#a86bff', '#ff8f2e', '#ff8fc0', '#4fd0d0', '#9a7250', '#e8e8f4', '#7a9a3a', '#5a5a86', '#d84a8a', '#c8b02e'], NSP = [12, 7, 16, 9, 18, 13, 3, 20, 5, 14];
const bit = (m, i) => m >> i & 1, D4 = UC.D4;
UC.K = { SEE, SEEI, DARK, DKT, CD: [31, 28, 25] };
const AB = (() => { let s = ''; for (let i = 35; i < 127; i++) if (i !== 92) s += String.fromCharCode(i); return s; })(), NB = AB.length, e2 = v => { const n = cl(Math.round(v * (NB * NB - 1)), 0, NB * NB - 1); return AB[Math.floor(n / NB)] + AB[n % NB]; }, d2 = (s, i) => (AB.indexOf(s[i]) * NB + AB.indexOf(s[i + 1])) / (NB * NB - 1);

class Uch extends TW.Game {
  init() {
    const o = this.cfg.opt || {}, S = this.slots, D = this.D = UC.map(this.mp), r = U.rng((this.cfg.seed >>> 0) + 5), W = this.W; this.L = LEN[cl(o.ul === undefined || o.ul === '' ? 1 : +o.ul, 0, 2)]; this.lvl = cl(this.lv < 0 ? 1 : this.lv, 0, 2); this.CD = UC.K.CD[this.lvl]; this.noTimer = true; this.timerTxt = ''; this.dur = 1200; this.snap = 4; this.obs = D.G.boxes();
    /* 8人 */ const nn = N - S.length, nm = r.shuffle(TW.CPUN.filter(n => !this.cfg.pl.some(p => p && p.nm === n))), used = this.cfg.pl.filter(Boolean).map(p => p.sp), sp = r.shuffle(NSP.filter(x => !used.includes(x))), co = NCOL.slice(); this.P = []; S.forEach(s => { this.P[s] = this.A[s]; }); this.nc = []; for (let k = 0; k < nn; k++) { const n = { i: 4 + k, npc: 1, nm: nm[k % nm.length] || '乗組員' + (k + 1), sp: sp[k % sp.length], c: co[k], x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, kx: 0, kz: 0, kd: 5, dir: 0, vdir: 0, mv: 0, run: k, stun: 0, b: {} }; this.P[n.i] = n; this.nc.push(n); } this.ids = S.concat(this.nc.map(n => n.i)); for (const s of S) this.A[s].i = s;
    /* うらぎり者は 1人。参加者に なりやすい */ const wt = this.ids.map(i => i < 4 ? 1 : .28), tot = wt.reduce((a, b) => a + b, 0); let q = r() * tot; this.im = this.ids[this.ids.length - 1]; for (let k = 0; k < wt.length; k++) { q -= wt[k]; if (q <= 0) { this.im = this.ids[k]; break; } } if (this.demo) this.im = S[1];
    this.tl = []; for (const i of this.ids) { const L = this.tl[i] = []; while (L.length < 70) { const s = r.int(D.S.length); if (!L.slice(-4).includes(s) && (!L.length || D.S[L[L.length - 1]].r !== D.S[s].r)) L.push(s); } }
    Object.assign(W, { ph: 0, pt: 0, pl: 0, sl: 0, kn: 0, ej: 0, bd: [], tk: new Array(12).fill(0), dk: 0, mt: null, st: [], vt: new Array(12).fill(-9), rs: null, eb: 0, nm: 0, gd: [0, 0, 0, 0], zn: 0 }); this.mem = {}; this.ids.forEach((i, k) => { const p = this.P[i]; Object.assign(p, { wk: null, wf: 0, n: 0, vt: -1, cd: this.demo ? 7 : CD0, dc: 14, sk: 0, tm: 0 }); this.tasks(p); this.seat(p, k); });
    this.ctl = ''; this.sel = -9; this.build();
  }
  dispose() { if (this.free) this.free(); }
  /* いま できる しごと 3つ */
  tasks(p) { const L = this.tl[p.i]; p.op = L.slice(p.n, p.n + 3); p.ix = p.n + 3; }
  seat(p, k) { if (k === undefined) k = this.ids.indexOf(p.i); const a = k / this.ids.length * TAU + .39, t = this.D.tb; p.x = t[0] + Math.sin(a) * 2.35; p.z = t[1] + Math.cos(a) * 2.35; p.y = 0; p.dir = a + PI; p.vx = p.vz = p.wx = p.wz = p.kx = p.kz = 0; }
  nmOf(i) { const p = this.P[i]; return p.npc ? p.nm : this.nm(i); } colOf(i) { const p = this.P[i]; return p.npc ? p.c : this.col(i); } spOf(i) { const p = this.P[i]; return p.npc ? p.sp : this.who(i).sp; }
  human(i) { return i < 4 && this.W.o[i] === 'h' && !this.demo; }
  out(i) { const W = this.W; return !!(bit(W.sl, i) || bit(W.ej, i)); }
  awake() { return this.ids.filter(i => !this.out(i)); }
  crew() { return this.awake().filter(i => i !== this.im); }
  isImp(i) { return i === this.im; }
  dark() { return this.W.dk > this.simT; }
  rad(p) { return p.i === this.im ? SEEI : this.dark() ? DARK : SEE; }
  sees(p, x, z, r) { const d = hy(x - p.x, z - p.z); return d < (r || this.rad(p)) && (d < .7 || this.D.V.see(p.x, p.z, x, z)); }
  clock() { const W = this.W; return W.pl + (W.ph === 1 && !W.ov ? Math.max(0, this.simT - W.pt) : 0); }
  doneN() { const W = this.W; return this.ids.reduce((n, i) => n + (i === this.im ? 0 : W.tk[i]), 0); }
  /* ねむっている人の チャットは、起きている人には とどかない */ noHear(k) { const m = this.me; return !this.W.ov && k !== m && this.out(k) && !!this.A[m] && !this.out(m); }
  /* 出来事。CPUの 乗組員の分は リーダーが そのまま さばく */
  ev(p, type, ...a) { if (p.npc) this['on_' + type](p.i, a, true); else this.emit(p.i, type, ...a); }

  /* ---------- 近くの もの ---------- */
  nearSt(p) { let b = null, bd = 1.35; for (const s of this.D.S) { if (p.i !== this.im && !p.op.includes(s.i)) continue; const d = hy(p.x - s.sx, p.z - s.sz); if (d < bd) { bd = d; b = s; } } return b; }
  nearSw(p) { const s = this.D.sw; return this.dark() && hy(p.x - s.sx, p.z - s.sz) < 1.35 ? s : null; }
  nearBd(p) { let b = null, bd = 2.3; for (const q of this.W.bd) { const d = hy(p.x - q[1], p.z - q[2]); if (d < bd && this.D.V.see(p.x, p.z, q[1], q[2])) { bd = d; b = q; } } return b; }
  nearVt(p) { let b = null, bd = 1.25; for (const v of this.D.vt) { const d = hy(p.x - v.x, p.z - v.z); if (d < bd) { bd = d; b = v; } } return b; }
  nearTb(p) { const t = this.D.tb; return hy(p.x - t[0], p.z - t[1]) < 2.9; }
  victim(p) { let b = null, bd = 1.85; for (const i of this.crew()) { const o = this.P[i], d = hy(p.x - o.x, p.z - o.z); if (d < bd && (d < .8 || this.D.V.see(p.x, p.z, o.x, o.z))) { bd = d; b = o; } } return b; }

  /* ---------- 1人の 動き(参加者も CPUの乗組員も 同じ) ---------- */
  step(a, inp, h, live) { this.one(a, live ? inp : TW.NOIN, h, live); }
  one(p, inp, h, live) {
    const W = this.W, me = this.isMe(p.i); if (p.wpt !== W.pt || p.wph !== W.ph) { p.wpt = W.pt; p.wph = W.ph; p.wk = null; p.wf = 0; p.vt = -1; if (W.ph !== 1) this.seat(p); else if (W.nm) { p.cd = Math.max(p.cd, CD1); this.seat(p); } if (W.ph === 2 && this.out(p.i)) p.y = 0; }
    if (!live || W.ph !== 1) { p.vx = p.vz = p.wx = p.wz = 0; return; } p.cd -= h; p.dc -= h; const gh = this.out(p.i), imp = p.i === this.im && !gh; if (gh) p.vt = -1;
    if (p.vt >= 0) { const v = this.D.vt[p.vt]; p.x = v.x; p.z = v.z; p.vx = p.vz = p.wx = p.wz = 0; p.tm -= h; if (p.tm <= 0) { if (inp.cp) { const g = this.D.vt.filter(q => q.g === v.g), n = g[(g.indexOf(v) + 1) % g.length]; p.vt = n.i; p.x = n.x; p.z = n.z; p.tm = .35; if (me) A.play('whoosh'); } else if (inp.ap || inp.bp) { p.vt = -1; p.tm = .4; this.ev(p, 'vn', v.i, 0); } } return; }
    if (p.wk && !p.wk.au && (!me || this.away)) p.wk.au = 3; /* とちゅうで CPUに かわった */ if (p.wk) { this.work(p, inp, h, me); if (p.wk) { p.vx = p.vz = p.wx = p.wz = 0; return; } }
    this.walk(p, inp, h, gh ? GSP : SP, 16); if (gh) { const G = this.D.G; p.x = cl(p.x, -G.bx + 1, G.bx - 1); p.z = cl(p.z, -G.bz + 1, G.bz - 1); } else { this.collide(p, .4); /* 人どうしは ぶつからない(細い ろうかで つまらないように)。立ち止まっている ときだけ 少し はなれる */ if (hy(inp.x || 0, inp.y || 0) < .2) for (const i of this.ids) { const o = this.P[i]; if (o === p || this.out(i) || o.vt >= 0) continue; const X = p.x - o.x, Z = p.z - o.z, d = hy(X, Z); if (d < .62 && d > .01) { const k = (.62 - d) * .35; p.x += X / d * k; p.z += Z / d * k; } } }
    if (inp.bp && !gh) { const b = this.nearBd(p); if (b) this.ev(p, 'rp', 0, b[0]); else if (this.nearTb(p) && !bit(W.eb, p.i)) this.ev(p, 'rp', 1, -1); else if (me) A.play('ng'); return; }
    if (inp.cp && imp) { const v = this.nearVt(p); if (v) { p.vt = v.i; p.tm = .4; this.ev(p, 'vn', v.i, 1); } else if (p.dc <= 0 && !this.dark()) { p.dc = DCD; this.ev(p, 'dk'); } else if (me) A.play('ng'); return; }
    if (inp.ap) {
      if (imp) { const o = this.victim(p); if (o) { if (p.cd <= 0) { p.cd = this.CD; p.dir = Math.atan2(o.x - p.x, o.z - p.z); this.ev(p, 'zz', o.i); } else if (me) A.play('ng'); return; } } const sw = !gh && this.nearSw(p); if (sw) return this.begin(p, sw, 'sw'); const s = this.nearSt(p); if (s) this.begin(p, s, JB[s.j][1]); else if (me) A.play('ng');
    }
  }
  /* ---------- しごと ---------- */
  begin(p, s, k) { const hu = this.isMe(p.i) && !this.away; p.x = s.sx; p.z = s.sz; p.dir = Math.atan2(s.x - s.sx, s.z - s.sz); p.vx = p.vz = p.wx = p.wz = 0; p.wk = { s: s.i, k, p: 0, t: 0, fk: p.i === this.im, au: hu ? 0 : k === 'sw' ? 2.4 : rr(3.6, 5.4), c: .5, n: 0, fl: 0, hd: 0, lk: 1, q: Array.from({ length: 5 }, () => Math.floor(rnd() * 4)) }; p.wk.c = rr(.25, .75); p.wf = 1; if (hu) A.play('ui'); }
  work(p, inp, h, me) {
    const w = p.wk, x = inp.x || 0, y = inp.y || 0, m = Math.max(Math.abs(x), Math.abs(y)); w.t += h; w.fl = Math.max(0, w.fl - h); if (w.au) { w.p += h / w.au; if (w.p >= 1) this.fin(p); return; }
    if (inp.bp || (w.k !== 'd' && m > .6 && w.t > .35 && !w.hd)) { p.wk = null; p.wf = 0; if (me) A.play('back'); return; }
    if (w.k === 'h' || w.k === 'sw') { if (inp.a || inp.ap) { w.hd = 1; w.p += h / (w.k === 'sw' ? 2 : 2.7); if (me && Math.floor(w.p * 9) !== w.sn) { w.sn = Math.floor(w.p * 9); A.play('tick'); } } else w.hd = 0; }
    else if (w.k === 'm') { w.p = Math.max(0, w.p - h * .07); if (inp.ap && w.t > .12) { w.p += .095; w.hit = .12; if (me) { A.play('kotsu'); H.vib(12); } } }
    else if (w.k === 't') { w.nd = .5 - .5 * Math.cos(w.t * (2.5 + w.n * .5)); if (inp.ap && w.t > .3 && w.fl <= 0) { if (Math.abs(w.nd - w.c) < .115) { w.n++; w.p = w.n / 3 + .001; w.c = w.c > .5 ? rr(.14, .42) : rr(.58, .86); if (me) { A.play('ok'); H.vib(20); } } else { w.fl = .45; if (me) A.play('ng'); } } }
    else if (w.k === 'd') { if (m < .35) w.lk = 0; else if (!w.lk && m > .6) { w.lk = 1; const d = Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 0 : 2; if (d === w.q[w.n]) { w.n++; w.p = w.n / 5 + .001; if (me) { A.play('hop'); H.vib(15); } } else { w.fl = .3; if (me) A.play('ng'); } } }
    if (w.p >= 1) this.fin(p);
  }
  fin(p) { const w = p.wk; p.wk = null; p.wf = 0; if (w.k === 'sw') { this.ev(p, 'fx'); return; } if (w.fk || p.i === this.im) { if (this.isMe(p.i)) FX.pop(p.x, 2.2, p.z, 'ふりを した', '#ffb0b0', .8); return; } const j = p.op.indexOf(w.s); if (j >= 0) p.op.splice(j, 1); p.n++; const L = this.tl[p.i]; let t; do { t = L[p.ix++ % L.length]; } while (p.op.includes(t)); p.op.push(t); this.ev(p, 'tk', p.n); }

  /* ---------- 出来事 ---------- */
  on_tk(s, [n]) { const W = this.W, p = this.P[s]; if (this.host) W.tk[s] = Math.max(W.tk[s], n); if (this.isMe(s)) { A.play('ok'); FX.pop(p.x, 2.2, p.z, 'できた！', '#8ff0a0', 1); } if (this.fxTk) this.fxTk(p); }
  on_vn(s, [i, k]) { const v = this.D.vt[i]; if (this.fxVn) this.fxVn(v, k, s); if (this.host) for (const c of this.awake()) if (c !== s && this.sees(this.P[c], v.x, v.z)) { const m = this.mm(c); m.sus[s] = (m.sus[s] || 0) + 6; m.vn = s; } }
  on_dk() { if (this.host && this.W.ph === 1 && !this.dark()) { this.W.dk = U.q(this.simT + DKT); this.hemit('dk'); } }
  on_fx() { if (this.host && this.dark()) { this.W.dk = 0; this.hemit('lt'); } }
  on_zz(s, [t]) {
    const W = this.W; if (!this.host || s !== this.im || W.ph !== 1 || this.out(t) || this.out(s)) return; const p = this.P[s], o = this.P[t]; if (!o || hy(p.x - o.x, p.z - o.z) > 3.6) return; const x = U.q(o.x), z = U.q(o.z); /* 見た人 */ for (const c of this.awake()) if (c !== s && c !== t) { const q = this.P[c]; if (this.sees(q, x, z) || this.sees(q, p.x, p.z) && hy(p.x - x, p.z - z) < 2) { const m = this.mm(c); m.sus[s] = (m.sus[s] || 0) + 7; m.wt = s; } }
    W.sl |= 1 << t; W.zn++; W.bd = W.bd.concat([[t, x, z]]); this.td = this.td || {}; this.td[t] = this.simT; o.wk = null; o.wf = 0; const b = p.npc ? p.b : this.brain[s]; if (b) { b.esc = 5; b.hunt = -1; b.stk = -1; b.g = null; } this.hemit('zz', s, t, x, z);
  }
  hon_zz([s, t, x, z]) { if (this.fxZz) this.fxZz(s, t, x, z); }
  hon_dk() { if (this.fxDk) this.fxDk(1); } hon_lt() { if (this.fxDk) this.fxDk(0); }
  on_rp(s, [k, b]) { const W = this.W; if (!this.host || W.ph !== 1 || this.out(s)) return; const p = this.P[s]; if (k === 0) { const q = W.bd.find(q => q[0] === b); if (q && hy(p.x - q[1], p.z - q[2]) < 4.4) this.meet(s, 0, q); } else if (hy(p.x - this.D.tb[0], p.z - this.D.tb[1]) < 4.4 && !bit(W.eb, s)) { W.eb |= 1 << s; this.meet(s, 1, null); } }
  /* 投票・ひとこと */
  on_vt(s, [to]) { const W = this.W; /* 自分や、もう いない人には 入れられない */ if (to === s || (to >= 0 && (!this.ids.includes(to) || this.out(to)))) return; if (this.host && W.ph === 2 && !this.out(s) && W.vt[s] === -9) { W.vt[s] = to; if (s < 4 && to === this.im) W.gd[s]++; } if (W.ph === 2) A.at('pop', .5); }
  on_sy(s, [k, to]) { const W = this.W; if (!this.host || W.ph !== 2 || this.out(s)) return; this.tell([s, k, to, -1]); }
  tell(q) { const W = this.W; W.st = W.st.concat([q]).slice(-16); this.hear(q); this.hemit('st', q[0]); }
  hon_st() { A.at('pop', .6); }

  /* ---------- 会議 ---------- */
  meet(by, k, q) {
    const W = this.W, T = this.simT; W.pl = U.q(W.pl + Math.max(0, T - W.pt)); W.ph = 2; W.pt = U.q(T); W.dk = 0; W.kn = W.sl; W.nm++; W.mt = { by, k, b: q ? q[0] : -1, r: q ? this.D.room(q[1], q[2]) : -1 }; W.st = []; W.vt = new Array(12).fill(-9); W.rs = null; this.plan(q); this.hemit('mt'); for (const n of this.nc) this.one(n, TW.NOIN, 1 / 60, true);
  }
  hon_mt() { if (this.fxMt) this.fxMt(); }
  meetStep(e) { const W = this.W; /* 人が みんな 投票したら、CPUも すぐに 投票する */ if (!this.qv) { const hv = this.awake().filter(i => this.human(i)); if (hv.length && hv.every(i => W.vt[i] !== -9)) { this.qv = 1; for (const i in this.vp) this.vp[i] = Math.min(this.vp[i], Math.max(e, 5) + rr(.4, 2.4)); } } while (this.pn && this.pn.length && e >= this.pn[0][0]) this.tell(this.pn.shift()[1]); for (const i of this.awake()) if (!this.human(i) && W.vt[i] === -9 && e >= (this.vp && this.vp[i] || 9)) this.on_vt(i, [this.vote(i)]); const A1 = this.awake(); if (e > 7 && A1.every(i => W.vt[i] !== -9) || e >= this.L.m) this.tally(); }
  tally() {
    const W = this.W, c = new Array(12).fill(0); let sk = 0; for (const i of this.awake()) { const v = W.vt[i]; if (v >= 0) c[v]++; else sk++; } const mx = Math.max(...c), L = this.ids.filter(i => c[i] === mx), to = mx > 0 && L.length === 1 && mx > sk ? L[0] : -1; W.rs = { to, ok: to === this.im ? 1 : 0, tie: mx > 0 && L.length > 1 ? 1 : 0 }; W.ph = 3; W.pt = U.q(this.simT); if (to >= 0) W.ej |= 1 << to;
    if (to >= 0 && to !== this.im) for (const i of this.awake()) if (W.vt[i] === to) for (const q of this.ids) { const m = this.mem[q]; if (m) m.sus[i] = (m.sus[i] || 0) + .6; } for (const q of this.ids) { const m = this.mem[q]; if (m) { for (const k in m.sus) m.sus[k] *= .75; m.wt = m.vn = undefined; } } this.hemit('rv');
  }
  hon_rv() { if (this.fxRv) this.fxRv(); }
  hostStep(h) {
    const W = this.W, T = this.simT, e = T - W.pt; if (W.ph === 0) { if (e > 5) this.play(); } else if (W.ph === 1) { for (const n of this.nc) this.one(n, Object.assign({}, TW.NOIN, this.ai(n, n.b, h)), h, true); this.look(h); this.check(); } else if (W.ph === 2) this.meetStep(e); else if (e > (W.rs && W.rs.to >= 0 ? 5.6 : 3) && !this.check()) this.play();
  }
  play() { const W = this.W; W.ph = 1; W.pt = U.q(this.simT); W.bd = []; W.mt = null; W.st = []; this.hemit('go'); }
  hon_go() { if (this.fxGo) this.fxGo(); }
  check() { const W = this.W; if (W.ov) return true; if (bit(W.ej, this.im)) return this.over1(0, 'うらぎり者を 見つけた！'); if (this.crew().length <= 2) return this.over1(1, 'のこりが 2人に なった'); if (this.doneN() >= this.L.g) return this.over1(0, 'しごとが ぜんぶ 終わった！'); if (this.clock() >= this.L.t) return this.over1(1, '時間ぎれ'); return false; }
  over1(w, y) { const W = this.W, v = [0, 0, 0, 0]; for (const s of this.slots) { const im = s === this.im, b = W.tk[s] * 3 + W.gd[s] * 15; v[s] = im ? (w ? 200 : 0) + W.zn * 8 : w ? Math.min(95, b) : 100 + b + (this.out(s) ? 0 : 10); } W.sc = v.slice(); W.wn = w; W.wy = y; this.finish(v, (w ? 'うらぎり者の 勝ち' : '乗組員の 勝ち') + '。うらぎり者は ' + this.nmOf(this.im)); return true; }
  timeUp() { this.over1(1, '時間ぎれ'); }

  /* ---------- CPUの おぼえていること ---------- */
  mm(i) { return this.mem[i] = this.mem[i] || { sus: {}, lg: {} }; }
  look(h) { this.lk = (this.lk || 0) - h; if (this.lk > 0) return; this.lk = .5; const T = this.simT, L = this.awake(); for (const c of L) { const p = this.P[c], m = this.mm(c); (m.me = m.me || []).push([T, p.x, p.z]); if (m.me.length > 40) m.me.shift(); for (const o of L) { if (o === c) continue; const q = this.P[o]; if (q.vt >= 0 || !this.sees(p, q.x, q.z)) continue; const g = m.lg[o] = m.lg[o] || []; g.push([T, q.x, q.z]); if (g.length > 40) g.shift(); } } }
  /* 見たことから 言うことを きめる */
  evid(c, q) {
    const m = this.mm(c), D = this.D, L = this.awake().filter(i => i !== c), miss = [.55, .36, .14][this.lvl], best = () => { let b = -1, v = -9; for (const o of L) { const s = m.sus[o] || 0; if (s > v) { v = s; b = o; } } return [b, v]; };
    if (c === this.im) { const o = L.slice().sort((a, b) => (this.pub[b] || 0) - (this.pub[a] || 0) + (rnd() - .5))[0], r = rnd(); if (o === undefined) return [c, 5, -1, -1]; if (q && r < .42) return [c, 1, o, D.room(q[1], q[2])]; if (r < .7) { /* うその 場所。つよいCPUは 本当に いた所の うち、体から 遠い所を 言う */ const g = (m.me || []).filter(e => !q || hy(e[1] - q[1], e[2] - q[2]) > 9), e = this.lvl && g.length && rnd() < .7 ? g[g.length - 1] : null; return [c, 3, -1, e ? D.room(e[1], e[2]) : Math.floor(rnd() * D.M.R.length)]; } if (r < .9) return [c, 4, o, -1]; return [c, 2, U.pick(L), Math.floor(rnd() * D.M.R.length)]; }
    if (m.wt !== undefined && !this.out(m.wt)) return [c, 0, m.wt, q ? D.room(q[1], q[2]) : -1]; if (m.vn !== undefined && !this.out(m.vn)) return [c, 7, m.vn, -1];
    let say = null; if (q) { const td = this.td && this.td[q[0]] || this.simT, near = [], far = []; for (const o of L) { const g = m.lg[o] || []; let n = 99, f = null; for (const e of g) { const dt = e[0] - td, d = hy(e[1] - q[1], e[2] - q[2]); if (dt > -5 && dt < 8 && d < 6.5) n = Math.min(n, d); if (Math.abs(dt) < 2.5 && d > 10) f = e; } if (rnd() < miss) continue; if (f) { far.push([o, f]); m.sus[o] = (m.sus[o] || 0) - 3; } else if (n < 6.5) { near.push([o, n]); m.sus[o] = (m.sus[o] || 0) + 2.6 - n * .16; } } near.sort((a, b) => a[1] - b[1]); if (near.length) say = [c, 1, near[0][0], D.room(q[1], q[2])]; else if (far.length && rnd() < .75) { const f = U.pick(far); say = [c, 2, f[0], D.room(f[1][1], f[1][2])]; } }
    if (!say) { const [b, v] = best(); if (v > 2 && rnd() < .8) say = [c, 4, b, -1]; else { const g = this.meAt(c, q); say = rnd() < .72 && g ? [c, 3, -1, D.room(g[1], g[2])] : [c, 5, -1, -1]; } } return say;
  }
  /* たおれた ころ(ボタンなら 少し前)に いた所 */ meAt(c, q) { const m = this.mm(c), t = q && this.td && this.td[q[0]] || this.simT - 5; let b = null, bd = 6; for (const e of m.me || []) { const d = Math.abs(e[0] - t); if (d < bd) { bd = d; b = e; } } return b; }
  plan(q) { this.pub = {}; this.bq = q; this.qv = 0; const L = this.awake().filter(i => !this.human(i)); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } const S = L.map(c => this.evid(c, q)); S.sort((a, b) => (b[1] === 0 || b[1] === 7 ? 1 : 0) - (a[1] === 0 || a[1] === 7 ? 1 : 0)); /* 起きている人が CPUだけなら 早めに すすめる */ const qk = !this.awake().some(i => this.human(i)); /* お手本の映像も 早めに */ let t = qk ? 2 : 3; this.pn = S.slice(0, 7).map(s => { const o = [t, s]; t += qk ? rr(.9, 1.3) : rr(1.5, 2.3); return o; }); this.vp = {}; const M1 = this.L.m; for (const c of L) this.vp[c] = qk ? t + rr(.5, 2.5) : rr(Math.min(M1 - 9, t - 2), M1 - 5); }
  /* 話を 聞いて うたがう */
  hear([i, k, to, r]) { /* 言った場所と、見た場所が ちがえば うたがう */ if (k === 3 && r >= 0 && this.lvl) { const q = this.bq, t = q && this.td && this.td[q[0]] || this.simT - 5; for (const c of this.awake()) { if (c === i || c === this.im || this.human(c)) continue; const g = (this.mm(c).lg[i] || []).filter(e => Math.abs(e[0] - t) < 3); if (g.length && !g.some(e => { const u = this.D.room(e[1], e[2]); return u === r || u < 0; })) { const m = this.mm(c); m.sus[i] = (m.sus[i] || 0) + 2.4; } } return; } const e = { 0: 5, 7: 5, 1: 1.7, 2: -1.9, 4: 1.2, 6: -1.3 }[k]; if (e === undefined || to < 0) return; this.pub = this.pub || {}; this.pub[to] = (this.pub[to] || 0) + e; for (const c of this.awake()) { if (c === i || this.human(c)) continue; const m = this.mm(c), tr = cl(1 - (m.sus[i] || 0) * .13, .1, 1); if (to === c) { if (e > 0 && c !== this.im) m.sus[i] = (m.sus[i] || 0) + (e > 3 ? 6 : 1); } else m.sus[to] = (m.sus[to] || 0) + e * tr * (i === this.im && this.lvl === 0 ? 1.1 : .85); } }
  vote(c) { const L = this.awake().filter(i => i !== c), m = this.mm(c), ns = [2.6, 1.7, .8][this.lvl]; let b = -1, v = -99; for (const o of L) { const s = (c === this.im ? this.pub[o] || 0 : m.sus[o] || 0) + (rnd() - .5) * 2 * ns; if (s > v) { v = s; b = o; } } return v >= (c === this.im ? .9 : [.5, .6, .8][this.lvl]) ? b : -1; }

  /* ---------- CPUの 動き ---------- */
  bot(a, b, h) { return this.ai(a, b, h); }
  go(p, b, x, z, st, h) { return K.go(this.D.G, p, b, x, z, st, h); }
  ai(p, b, h) {
    const W = this.W, i = p.i, imp = i === this.im, dead = this.out(i); if (W.ph !== 1) return {}; if (b.pt !== W.pt) { Object.assign(b, { pt: W.pt, g: null, bs: null, hunt: -1, stk: -1, esc: 0, hd: rr(.1, 1.2), sr: undefined, fix: undefined, wt: 0, sk: 0, sT: 0, ev: 0 }); } if (b.hd > 0) { b.hd -= h; return {}; }
    if (p.vt >= 0) { b.vw = (b.vw === undefined ? rr(.5, 1) : b.vw) - h; if (b.vw > 0) return {}; b.vw = rr(.5, .9); const v = this.D.vt[p.vt], sn = this.crew().some(c => this.sees(this.P[c], v.x, v.z)); if (b.vh > 0 || sn) { b.vh--; return { cp: true }; } b.vw = undefined; return { ap: true }; }
    if (!dead && !p.wk) { if (b.bs === null || b.bs === undefined) for (const q of W.bd) if (this.sees(p, q[1], q[2], Math.min(this.rad(p), [3.4, 4.2, 5][this.lvl]))) { if (imp) { if (b.sr === undefined) b.sr = rnd() < [.05, .12, .2][this.lvl]; if (!b.sr || b.esc > 0) break; } b.bs = q[0]; b.rt = rr(.3, .9); break; } if (b.bs !== null && b.bs !== undefined) { const q = W.bd.find(q => q[0] === b.bs); if (!q) b.bs = null; else { b.rt -= h; if (b.rt > 0) return {}; if (hy(p.x - q[1], p.z - q[2]) < 2) return { bp: true }; return this.go(p, b, q[1], q[2], 1.5, h); } } } else if (!dead && p.wk && !imp) for (const q of W.bd) if (this.sees(p, q[1], q[2], 3.2)) { p.wk = null; p.wf = 0; break; }
    /* 見た！ のに 体が 見つからない ときは ボタンへ */ if (!dead && !imp && !bit(W.eb, i)) { const m = this.mem[i]; if (m && (m.wt !== undefined || m.vn !== undefined) && !W.bd.length) { if (this.nearTb(p)) return { bp: true }; return this.go(p, b, this.D.tb[0], this.D.tb[1], 1, h); } }
    return imp && !dead ? this.aiImp(p, b, h) : this.aiWork(p, b, h, dead);
  }
  aiWork(p, b, h, dead) {
    if (p.wk) return { a: true }; const D = this.D; if (this.dark() && !dead && p.i !== this.im) { if (b.fix === undefined) { const L = this.crew().filter(i => !this.human(i)).sort((x, y) => { const f = i => D.G.steps(this.P[i].x, this.P[i].z, D.sw.sx, D.sw.sz); return f(x) - f(y); }); b.fix = L.indexOf(p.i) < 2 && rnd() < .85 ? 1 : 0; b.fw = rr(1.5, 4); } if (b.fix === 1) { b.fw -= h; if (b.fw < 0) { if (this.nearSw(p) && hy(p.x - D.sw.sx, p.z - D.sw.sz) < .6) return { ap: true }; return this.go(p, b, D.sw.sx, D.sw.sz, .3, h); } } } else b.fix = undefined;
    if (b.wt > 0) { b.wt -= h; return {}; } if (b.g === null || b.g === undefined || (p.i !== this.im && !p.op.includes(b.g))) { const L = p.i === this.im ? Array.from({ length: 4 }, () => Math.floor(rnd() * D.S.length)) : p.op; let m = 1e9; for (const s of L) { const q = D.S[s], d = (D.G.steps(p.x, p.z, q.sx, q.sz) + rr(0, 14)); if (d < m) { m = d; b.g = s; } } b.wt = rnd() < .25 ? rr(.4, 1.6) : rr(.05, .3); }
    const s = D.S[b.g]; if (hy(p.x - s.sx, p.z - s.sz) < .55) { b.g = null; b.wt = rr(.1, .5); return { ap: true }; } return this.go(p, b, s.sx, s.sz, .3, h);
  }
  aiImp(p, b, h) {
    const D = this.D, L = this.lvl; if (p.wk) { if (p.cd > .5 && !(b.hunt >= 0)) return { a: true }; p.wk = null; p.wf = 0; } b.ev -= h; const see = (c, x, z) => this.sees(this.P[c], x, z);
    if (b.esc > 0) { b.esc -= h; if (!b.ed) { b.ed = 1; b.tv = -1; let bd = 6.5; for (const v of D.vt) { const d = D.G.steps(p.x, p.z, v.x, v.z) * CS; if (d < bd && !this.crew().some(c => see(c, v.x, v.z))) { bd = d; b.tv = v.i; } } if (rnd() < .25) b.tv = -1; let m = -1; for (let k = 0; k < 6; k++) { const q = Math.floor(rnd() * D.S.length), d = D.G.steps(p.x, p.z, D.S[q].sx, D.S[q].sz); if (d > m && d < 40) { m = d; b.g = q; } } } if (b.tv >= 0) { const v = D.vt[b.tv]; if (hy(p.x - v.x, p.z - v.z) < 1) { if (!this.crew().some(c => see(c, v.x, v.z))) { b.vh = 1 + Math.floor(rnd() * 2); b.vw = undefined; b.tv = -1; return { cp: true }; } b.tv = -1; } else return this.go(p, b, v.x, v.z, .5, h); } } else b.ed = 0;
    if (b.ev <= 0) { b.ev = .22; b.hunt = -1; if (p.cd <= 0) { const C = this.crew().map(i => this.P[i]).filter(o => this.sees(p, o.x, o.z)).sort((x, y) => hy(x.x - p.x, x.z - p.z) - hy(y.x - p.x, y.z - p.z)); for (const o of C) { const w = this.crew().filter(c => c !== o.i && (see(c, o.x, o.z) || see(c, p.x, p.z))).length; if (w === 0 || rnd() < [.03, .012, .004][L] / w) { b.hunt = o.i; break; } } } }
    if (b.hunt >= 0) { const o = this.P[b.hunt], d = hy(o.x - p.x, o.z - p.z); if (d < 1.6) { /* やる直前に もう一度 まわりを 見る */ if (this.crew().some(c => c !== o.i && (see(c, o.x, o.z) || see(c, p.x, p.z))) && rnd() > [.12, .05, .02][L]) { b.hunt = -1; b.ev = .4; return {}; } return { ap: true }; } return this.go(p, b, o.x, o.z, 1, h); }
    if (p.dc <= 0 && p.cd < 4 && !this.dark() && rnd() < h * .16) return this.nearVt(p) ? this.aiWork(p, b, h, false) : { cp: true };
    if (p.cd <= 3) { if (!(b.stk >= 0) || this.out(b.stk) || b.st <= 0) { let m = 1e9; b.stk = -1; for (const i of this.crew()) { const o = this.P[i], n = this.crew().filter(c => c !== i && hy(this.P[c].x - o.x, this.P[c].z - o.z) < 7).length, v = n * 9 + D.G.steps(p.x, p.z, o.x, o.z) * .8 + (this.human(i) && this.clock() < 45 ? 12 : 0) + rr(0, 8); if (v < m) { m = v; b.stk = i; } } b.st = 7; } b.st -= h; const o = this.P[b.stk]; if (o) { const d = hy(o.x - p.x, o.z - p.z); if (d > 3.4) return this.go(p, b, o.x, o.z, 3, h); } }
    return this.aiWork(p, b, h, false);
  }

  /* ---------- 通信 ---------- */
  packX(a) { return [a.n, a.vt + 1, a.wf]; }
  unpackX(a, r, i) { a.n = r[i] | 0; a.vt = (r[i + 1] | 0) - 1; a.wf = r[i + 2] | 0; }
  adopt(a) { a.n = Math.max(a.n | 0, this.W.tk[a.s] || 0); this.tasks(a); a.wk = null; a.wf = 0; a.wpt = this.W.pt; a.wph = this.W.ph; }
  packP() { const o = super.packP(); if (this.host && this.nc.length) { const G = this.D.G; o.np = this.nc.map(n => e2((n.x + G.bx) / G.bx / 2) + e2((n.z + G.bz) / G.bz / 2) + AB[Math.round((U.wrap(n.dir) + PI) / TAU * (NB - 1))] + AB[(n.wf ? 1 : 0) | (n.vt >= 0 ? 2 : 0)]).join(''); } return o; }
  recvP(from, p) { super.recvP(from, p); if (p.np === undefined || this.host || from !== TW.Net.hostSlot()) return; const G = this.D.G, s = p.np; this.nc.forEach((n, k) => { const i = k * 6; if (s.length < i + 6) return; const x = d2(s, i) * G.bx * 2 - G.bx, z = d2(s, i + 2) * G.bz * 2 - G.bz, f = AB.indexOf(s[i + 5]); if (n.tx === undefined || hy(n.x - x, n.z - z) > 4) { n.x = x; n.z = z; } n.tx = x; n.tz = z; n.td = AB.indexOf(s[i + 4]) / (NB - 1) * TAU - PI; n.wf = f & 1; n.vt = f & 2 ? 0 : -1; }); }
  onW(o, w) { for (const n of this.nc) { n.n = w.tk[n.i]; n.wpt = w.pt; n.wph = w.ph; } if (o.ph !== w.ph && w.ph !== 1) for (const n of this.nc) this.seat(n); }
  local(h) {
    if (!this.host && this.W.ph === 1) for (const n of this.nc) { if (n.tx === undefined) continue; const x = n.x, z = n.z; n.x = U.damp(n.x, n.tx, 10, h); n.z = U.damp(n.z, n.tz, 10, h); n.dir = U.angDamp(n.dir, n.td, 12, h); n.vx = (n.x - x) / h; n.vz = (n.z - z) / h; } if (this.W.ph !== 1 && !this.host) for (const n of this.nc) { n.vx = n.vz = 0; n.tx = undefined; }
    for (const n of this.nc) { const v = hy(n.vx, n.vz); n.mv = U.damp(n.mv, cl(v / 3.2, 0, 1), 12, h); n.run += Math.min(9, v) * h * 2.5; n.vdir = U.angDamp(n.vdir, n.dir, 14, h); } if (this.W.ph !== 1) for (const s of this.slots) if (!this.A[s].mine) { const a = this.A[s]; this.seat(a); } const T = Math.max(0, this.L.t - this.clock()); this.timerTxt = Math.floor(T / 60) + ':' + String(Math.floor(T % 60)).padStart(2, '0'); if (this.loc1) this.loc1(h);
  }
  scText(s) { return this.W.ov ? this.W.sc[s] : bit(this.W.kn, s) ? '休み' : bit(this.W.ej, s) ? '追放' : '・'; }
  teamSc() { return this.W.ov ? super.teamSc() : [0, 0]; }
}
TW.UchuG = Uch;
const seg = (o, k, L, d) => '<div class="seg" data-o="' + k + '">' + L.map(([v, t]) => '<button data-v="' + v + '" class="' + ((o[k] || d) === v ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
TW.def({ id: 'uchu', n: '宇宙船の うらぎり者', sub: '8人の中に 1人だけ うらぎり者', cols: ['#3a2f86', '#ff5a5a'], orient: 'land', dur: 1200, bgm: 'uchu', mapd: UC.MAPS, mapL: '場所', cls: Uch, score: v => v + '点',
  opts: o => { if (!o.ul || !'012'.includes(o.ul)) o.ul = '1'; return '<span>長さ</span>' + seg(o, 'ul', LEN.map((l, i) => [String(i), l.n]), '1'); }, inf: o => '<em>' + LEN[o.ul === undefined || o.ul === '' ? 1 : +o.ul].n + '</em>', cupOpt: () => ({ ul: '0' }), pack: o => ({ ul: cl(o.ul === undefined || o.ul === '' ? 1 : +o.ul, 0, 2) }),
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', '歩く'], [m ? 'A' : 'スペース', 'しごと', 'A'], [m ? 'B' : 'K', 'つうほう', 'B']], pad: g => { if (!g || !g.P) return ['stick', 'しごと', 'つうほう', null]; if (g.W.ph > 1 && !g.W.ov) return ['none', null, null]; /* 会議の あいだは ボタンを かくす */ const i = g.demo ? 0 : g.me, im = i === g.im && !g.out(i); return ['stick', im ? g.lbA || 'ねむらせる' : 'しごと', g.out(i) ? null : 'つうほう', im ? g.lbC || '停電' : null]; } });
})();
