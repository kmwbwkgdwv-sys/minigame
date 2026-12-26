/* saba.js — おばけ大発生。おばけの大群から にげながら たおす。こうげきは自動、光の玉を集めると 技がふえる
 *
 *  おばけは「だれを追いかけるか」で 持ち主がきまる。持ち主の端末が動かして、居場所を みんなに配る(a.hd[0..NE-1])。
 *  ほかの人のおばけを たたいたときは 出来事(hx)で 持ち主に知らせる。点は a.kp に ためて、ホストが そのまま W.sc に うつす。
 *  a.wp: 技の強さ(0〜5) [棒, 札, 数珠, 塩, 雷, 花火]  a.ps: からだ(0〜3) [足, じしゃく, げんき]
 */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Input: I, Layout: L, Kit: K } = TW, NO = TW.NOIN, PI = Math.PI, cl = U.clamp, SB = TW.Saba = {};
const need = SB.need = l => 6 + l * 8, HG = u => 1 + u * 2.3; void need; /* つぎの技までの玉・おばけの体力の のびかた */
const NE = 26, HB = 17, SPD = 4.7;
/* おばけ: hp 速さ 半径 いたさ 点 */
const E = SB.E = [{ n: 'ひとだま', hp: 7, sp: 3.9, r: .34, d: 7, p: 1 }, { n: 'おばけ', hp: 12, sp: 2.4, r: .45, d: 10, p: 1 }, { n: 'からかさ', hp: 20, sp: 5.8, r: .45, d: 12, p: 2 }, { n: 'ちょうちん', hp: 18, sp: 3.2, r: .42, d: 11, p: 2 }, { n: 'ぬりかべ', hp: 90, sp: 1.35, r: .85, d: 18, p: 6 }, { n: 'がしゃどくろ', hp: 330, sp: 1.7, r: 1.45, d: 22, p: 40 }, { n: 'おじゃまおばけ', hp: 16, sp: 3.4, r: .45, d: 9, p: 0 }];
/* 技 */
const WP = SB.WP = [
  { n: 'おはらい棒', e: TW.Art.icon('wand'), t: 'まわりを たたく。大きく 強くなる', mx: 5 }, { n: 'お札', e: TW.Art.icon('ticket1'), t: '近くの おばけへ とんでいく', mx: 5 }, { n: 'まわる数珠', e: TW.Art.icon('bead'), t: '自分のまわりを 回って 守る', mx: 5 }, { n: '塩まき', e: TW.Art.icon('salt'), t: '近づいた おばけを 弱らせる', mx: 5 }, { n: 'かみなり', e: TW.Art.icon('bolt'), t: 'おばけに 雷を おとす', mx: 5 }, { n: '花火', e: TW.Art.icon('fire'), t: '集まっている所へ なげる', mx: 5 },
  { n: 'はやい足', e: TW.Art.icon('shoe'), t: '足が はやくなる', mx: 3 }, { n: 'じしゃく', e: TW.Art.icon('magnet'), t: '光の玉を 遠くから 集める', mx: 3 }, { n: 'げんき', e: TW.Art.icon('rice'), t: '体力が 回復して ふえる', mx: 3 }
];
const MAPS = SB.MAPS = [
  { n: 'お墓の広場', th: 'bamboo', nt: ['#0f1a3a', '#3f6a72', '#1c3a34', '#1d3b48'], fl: ['#5f8f62', '#4d7a55', 3, 1.2], ob: [['toro', -8, -7, .55], ['toro', 8, -7, .55], ['toro', -8, 7, .55], ['toro', 8, 7, .55], ['haka', -4, -12, .62], ['haka', 0, -12, .62], ['haka', 4, -12, .62], ['haka', -4, 11.5, .62], ['haka', 0, 11.5, .62], ['haka', 4, 11.5, .62], ['haka', -13, -2, .62], ['haka', -13, 2, .62], ['haka', 13, -2, .62], ['haka', 13, 2, .62]] },
  { n: '夜祭りの神社', th: 'matsuri', ob: [['pillar', -6, 0, .8], ['pillar', 6, 0, .8], ['taiko', 0, -9, .9], ['stump', -11, 9, .85], ['stump', 11, 9, .85], ['toro', -11, -9, .55], ['toro', 11, -9, .55]] },
  { n: '雪ふる村', th: 'snow', nt: ['#141f52', '#5a78c0', '#8fa8d8', '#5a74b8'], ob: [['snowman', -7, -5, .75], ['snowman', 7, 5, .75], ['igloo', 0, -11, 1.2], ['rock', -10, 8, .9], ['rock', 10, -8, .9], ['snowpine', 0, 9, .6]] },
  { n: 'もみじの森', th: 'autumn', nt: ['#2a1f5e', '#d86a4a', '#7a4a3a', '#8a4f5a'], fl: ['#a87a58', '#936848', 3, 1.2], ob: [['tree', -7, -7, .55, '#e8692e'], ['tree', 7, -7, .55, '#f0a52e'], ['tree', -7, 7, .55, '#f0a52e'], ['tree', 7, 7, .55, '#e8692e'], ['stump', 0, -1, .85], ['rock', -12, 0, .85], ['rock', 12, 0, .85]] },
  { n: 'おばけの海岸', th: 'beach', nt: ['#101a4a', '#5a5ab0', '#2f5a9a', '#3a4a90'], ob: [['palm', -9, -4, .4], ['palm', 9, 4, .4], ['rock', -4, 9, 1], ['rock', 4, -9, 1], ['barrel', 0, 0, .7], ['parasol', -12, 10, .22], ['parasol', 12, -10, .22]] },
  { n: 'マグマの洞くつ', th: 'lava', ob: [['rock', -6, -6, 1.1], ['rock', 6, 6, 1.1], ['crystal', -8, 8, .65], ['crystal', 8, -8, .65], ['pillar', 0, 0, .8]] },
  { n: '真夜中のおかし城', th: 'candy', nt: ['#2a1660', '#b85aa8', '#8a4a8a', '#7a3f8a'], ob: [['pudding', -7, 0, .9], ['pudding', 7, 0, .9], ['cake', 0, -8, .9], ['cake', 0, 8, .9], ['lolly', -11, -10, .36], ['lolly', 11, 10, .36]] },
  { n: 'さまよう宇宙', th: 'space', ob: [['crystal', 0, -7, .65], ['crystal', 0, 7, .65], ['rock', -9, 0, 1.1], ['rock', 9, 0, 1.1], ['planet', -12, -11, .7], ['planet', 12, 11, .7]] }
];
/* 2文字で 0〜1 を あらわす(通信を短くする) */
const AB = (() => { let s = ''; for (let i = 35; i < 127; i++) if (i !== 92) s += String.fromCharCode(i); return s; })(), NB = AB.length, e2 = v => { const n = cl(Math.round(v * (NB * NB - 1)), 0, NB * NB - 1); return AB[Math.floor(n / NB)] + AB[n % NB]; }, d2 = (s, i) => (AB.indexOf(s[i]) * NB + AB.indexOf(s[i + 1])) / (NB * NB - 1);

class Saba extends TW.Game {
  init() {
    const o = this.cfg.opt || {}, M = this.map; this.dur = [60, 100, 150][o.t === undefined ? 1 : +o.t] || 100; this.hd = +o.l || 0; /* おばけの多さ 0ふつう 1多い 2とても */ this.env = K.env(M.th); if (M.nt) Object.assign(this.env, { sun: [-.4, .8, .45], sunC: '#c6d0ff', sunK: .62, sky: '#7f8ae0', skyK: .55, gndK: .3, top: M.nt[0], mid: M.nt[1], bot: M.nt[2], fogC: M.nt[3], stars: 1, clouds: 0 }); this.bnd = { x: HB, z: HB }; this.xmax = .3;
    this.dc = M.ob.map(q => ({ k: q[0], x: q[1], z: q[2], r: q[3], c: q[4] })); this.obs = K.solid(this.dc); this.snap = 6;
    this.slots.forEach((s, i) => { const a = this.A[s], n = this.slots.length, an = i / n * U.TAU + PI * .75; Object.assign(a, { x: Math.sin(an) * 2.6, z: Math.cos(an) * 2.6, dir: an, hd: new Array(NE).fill(null), hp: 100, mh: 100, inv: 1.5, dn: 0, wp: [1, 0, 0, 0, 0, 0], ps: [0, 0, 0], tw: [.4, 0, 0, 0, 0, 0], xp: 0, lx: 0, gm: [], kp: 0, nk: 0, gg: 0, ch: null, cht: 0, pend: 0, sw: -9, swa: 0, nsp: .6, bos: 0, wv: 0, gen: 0, pr: [], bo: [], zp: [], dq: {}, dqt: 0, sj: 0, ut: 0 }); a.vdir = an; }); this.zn = []; this.build();
  }
  dispose() { I.onKey = null; if (this.unb) this.unb(); }
  foc() { return this.A[this.me] || this.A[this.slots[0]]; }
  near1(s) { return s === this.foc().s; }
  spd(a) { return SPD * (1 + a.ps[0] * .12); }

  /* ---------- 1人の動き ---------- */
  step(a, inp, h, live) {
    a.inv = Math.max(0, a.inv - h); if (a.dn > 0) { a.dn -= h; a.wx = a.wz = 0; a.vx = a.vz = 0; if (a.dn <= 0 && live) { a.dn = 0; a.hp = a.mh; a.inv = 2.4; this.emit(a.s, 'rv'); } else if (live) this.horde(a, h); return; }
    this.walk(a, inp, h, this.spd(a)); this.collide(a, .42); this.apart(a, .42, b => b.dn <= 0); if (!live) return; this.horde(a, h); this.weapons(a, h, true); this.gems(a, h);
    if (inp.ap && a.gg >= 1) { a.gg = 0; this.emit(a.s, 'ul'); }
    /* 技をえらぶ */ if (!a.ch && a.pend > 0) { a.pend--; a.ch = this.offer(a); a.cht = 7; if (this.isMe(a.s)) { A.play('chest'); H.vib(30); } } if (a.ch) { const pk = this.isMe(a.s) ? this.pk : inp.pick; a.cht -= h; if (pk !== undefined || a.cht <= 0) this.take(a, pk === undefined ? Math.floor(Math.random() * a.ch.length) : pk); } if (this.isMe(a.s)) this.pk = undefined;
    if (a.gg < 1) a.gg = Math.min(1, a.gg + h * .008);
  }
  offer(a) { const L = []; WP.forEach((w, i) => { const v = i < 6 ? a.wp[i] : a.ps[i - 6]; if (v < w.mx) L.push(i); }); const o = []; while (o.length < 3 && L.length) { const k = Math.floor(Math.random() * L.length); o.push(L.splice(k, 1)[0]); } return o.length ? o : [8]; }
  take(a, i) { const k = a.ch[cl(i, 0, a.ch.length - 1)]; a.ch = null; if (k < 6) a.wp[k] = Math.min(5, a.wp[k] + 1); else { a.ps[k - 6] = Math.min(3, a.ps[k - 6] + 1); if (k === 8) { a.mh = 100 + a.ps[2] * 25; a.hp = Math.min(a.mh, a.hp + 60); } } this.emit(a.s, 'up', k); }

  /* ---------- おばけの大群(持ち主の端末だけ) ---------- */
  horde(a, h) {
    const t = this.simT, u = cl(t / this.dur, 0, 1), cap = Math.min(NE, Math.round((10 + u * 16) * [1, 1.25, 1.5][this.hd])); a.nsp -= h; let n = 0; for (const e of a.hd) if (e) n++;
    if (a.nsp <= 0 && n < cap) { a.nsp = U.lerp(.75, .2, u) * [1, .8, .62][this.hd] * (.7 + Math.random() * .6); const r = Math.random(), k = u < .12 ? (r < .75 ? 1 : 0) : u < .35 ? (r < .5 ? 1 : r < .8 ? 0 : 2) : u < .6 ? (r < .36 ? 1 : r < .58 ? 0 : r < .78 ? 2 : r < .95 ? 3 : 4) : (r < .28 ? 1 : r < .5 ? 0 : r < .72 ? 2 : r < .9 ? 3 : 4); this.spawn(a, k); if (u > .5 && Math.random() < .5) this.spawn(a, 1); }
    if ((a.bos === 0 && u > .42) || (a.bos === 1 && u > .78)) { a.bos++; this.spawn(a, 5); this.emit(a.s, 'bs'); }
    /* おばけの輪: まわりを ぐるっと かこんで せまってくる */ if (u > [.24, .58, .9, 9][a.wv]) { a.wv++; const m = 10 + a.wv * 2, o = Math.random() * 6; for (let i = 0; i < m; i++) this.spawn(a, a.wv > 1 && i % 4 === 0 ? 3 : 1, [cl(a.x + Math.sin(o + i / m * U.TAU) * 6.6, -HB, HB), cl(a.z + Math.cos(o + i / m * U.TAU) * 6.6, -HB, HB)]); this.emit(a.s, 'wv'); }
    while (a.sj > 0) { a.sj--; if (!this.spawn(a, 6)) break; }
    for (let i = 0; i < NE; i++) { const e = a.hd[i]; if (!e) continue; const T = E[e.k]; e.tm += h; e.fl = Math.max(0, e.fl - h * 5); let dx = a.x - e.x, dz = a.z - e.z, d = Math.hypot(dx, dz) || .01; let sp = T.sp * (1 + u * .3) * (e.sl > 0 ? .6 : 1); e.sl = Math.max(0, (e.sl || 0) - h); if (a.ch && a.cht > 3) sp *= .3; /* 技をえらんでいる間は ゆっくり */ if (a.dn > 0) sp *= d < 5 ? -.6 : .2; if (e.k === 2) { const q = e.tm % 1.05; sp *= q < .45 ? 1 : 0; e.y = q < .45 ? Math.sin(q / .45 * PI) * .9 : 0; } let ux = dx / d, uz = dz / d; if (e.k === 5) { e.sm = (e.sm === undefined ? 2.2 : e.sm) - h; if (e.sm < 0) { e.sm = 3.4; if (d < 8 && a.dn <= 0) { const v = Math.min(.5, .3 + u * .2); this.emit(a.s, 'sl', U.q(a.x + a.vx * v), U.q(a.z + a.vz * v)); } } if (e.sm > 2.3) sp = 0; } if (e.k === 3) { const w = Math.sin(e.tm * 2.6 + i) * .9; const c = Math.cos(w), s = Math.sin(w), x = ux * c - uz * s; uz = ux * s + uz * c; ux = x; }
      e.vx = U.damp(e.vx, ux * sp, 6, h); e.vz = U.damp(e.vz, uz * sp, 6, h); const kd = Math.exp(-7 * h); e.kx *= kd; e.kz *= kd; e.x += (e.vx + e.kx) * h; e.z += (e.vz + e.kz) * h;
      for (let j = 0; j < i; j++) { const f = a.hd[j]; if (!f) continue; const X = e.x - f.x, Z = e.z - f.z, m = (T.r + E[f.k].r) * .95, q = X * X + Z * Z; if (q < m * m && q > 1e-5) { const l = Math.sqrt(q), p = (m - l) * .5; const A1 = T.r / (T.r + E[f.k].r); e.x += X / l * p * (1 - A1) * 2; e.z += Z / l * p * (1 - A1) * 2; f.x -= X / l * p * A1 * 2; f.z -= Z / l * p * A1 * 2; } }
      if (e.k !== 0) for (const o of this.obs) { const X = e.x - o.x, Z = e.z - o.z, l = Math.hypot(X, Z), m = (o.r || .5) + T.r * .7; if (l < m && l > .01) { e.x = o.x + X / l * m; e.z = o.z + Z / l * m; } } e.x = cl(e.x, -HB - 1, HB + 1); e.z = cl(e.z, -HB - 1, HB + 1);
}
    this.touch(a);
  }
  /* さわられた: だれのおばけでも いたい。出てきたばかりの おばけは まださわれない */
  touch(a) { if (a.dn > 0 || a.inv > 0) return; let q = null; this.all(e => { if (q || e.y > .5 || this.simT - e.b < .5) return; const T = E[e.k], dx = a.x - e.x, dz = a.z - e.z, r = T.r + .36; if (dx * dx + dz * dz < r * r) q = [T, dx, dz]; }); if (q) this.hurt(a, q[0].d, q[1], q[2], 4); }
  hurt(a, d, dx, dz, p) { a.hp -= d; a.inv = .55; this.knock(a, dx, dz, p); if (a.hp <= 0) { a.hp = 0; a.dn = 4; this.emit(a.s, 'dn'); } else this.emit(a.s, 'ou', d);
  }
  spawn(a, k, at) { let i = a.hd.indexOf(null); if (i < 0) { if (!at && k !== 5) return false; /* 場所がないときは いちばん遠い おばけを 消して 入れる */ let bd = -1; a.hd.forEach((e, j) => { const d = e.k > 3 && e.k < 6 ? -1 : Math.hypot(e.x - a.x, e.z - a.z); if (d > bd) { bd = d; i = j; } }); if (i < 0) return false; } let x, z, g = 0; do { if (at) { x = at[0]; z = at[1]; break; } const an = Math.random() * U.TAU, r = U.rr(8.5, 11.5); x = a.x + Math.sin(an) * r; z = a.z + Math.cos(an) * r; } while ((Math.abs(x) > HB + .5 || Math.abs(z) > HB + .5) && g++ < 20); if (g > 19) { x = cl(x, -HB, HB); z = cl(z, -HB, HB); } const u = cl(this.simT / this.dur, 0, 1); a.gen = (a.gen + 1) % 10; a.hd[i] = { k, g: a.gen, x, z, y: 0, vx: 0, vz: 0, kx: 0, kz: 0, hp: E[k].hp * HG(u), tm: Math.random() * 3, fl: 0, sl: 0, b: this.simT }; return true; }
  /* s が owner の i番に d のダメージ */
  harm(s, o, i, d, kx, kz) { const b = this.A[o], e = b.hd[i]; if (!e) return; if (this.W.o[s] === 'b') d *= [.68, .86, 1.04][this.lv]; if (b.mine) { this.wound(b, i, d, s, kx, kz); } else { const a = this.A[s], q = a.dq[o] || (a.dq[o] = {}); q[i] = (q[i] || 0) + d; e.fl = 1; } }
  wound(b, i, d, s, kx = 0, kz = 0) {
    const e = b.hd[i]; if (!e) return; const T = E[e.k], hv = e.k === 5 ? .12 : e.k === 4 ? .3 : 1; e.hp -= d; e.fl = 1; e.kx += kx * hv; e.kz += kz * hv; if (e.hp > 0) return; b.hd[i] = null; this.boo(e, b.s, s); const a = this.A[s]; if (s === b.s) { this.gain(b, T.p); if (b.gm.length < 60) for (let k = 0; k < Math.min(6, T.p); k++) b.gm.push({ x: e.x + U.rr(-.4, .4) * (T.p > 1 ? 1.4 : .3), z: e.z + U.rr(-.4, .4) * (T.p > 1 ? 1.4 : .3), v: T.p > 6 ? 4 : 1, t: 0 }); else b.xp++; } else if (a.mine) { this.gain(a, T.p); a.xp += T.p; } else { b.kq = b.kq || {}; b.kq[s] = (b.kq[s] || 0) + T.p; }
  }
  gain(a, p) { a.kp += p; a.nk++; a.gg = Math.min(1, a.gg + p * .024); /* 40点ごとに だれか1人へ おじゃまおばけ(点が多い人に いきやすい) */ const q = Math.floor(a.kp / 40); if (q > a.sq0) { a.sq0 = q; const F = this.foes(a.s).map(f => [f, this.A[f].kp * (.5 + Math.random())]).sort((x, y) => y[1] - x[1]); if (F.length) this.emit(a.s, 'sd', F[0][0]); } else if (a.sq0 === undefined) a.sq0 = q; }
  boo(e, o, s) { const c = e.k === 0 ? '#7fd8ff' : e.k === 6 ? '#c08aff' : '#ffffff'; if (e.k > 3 && e.k < 6) { FX.smoke(e.x, .8, e.z, 8, c, e.k === 5 ? 1.4 : .8); FX.ring(e.x, 0, e.z, e.k === 5 ? 4 : 1.6, '#ffe14a'); if (e.k === 5) { FX.firework(e.x, 1.6, e.z, '#ffd23f', 1, 26); if (this.near1(s) || this.near1(o)) { A.play('boom'); R.shake(.4); } } } else FX.smoke(e.x, .5, e.z, 2, c, .5); if (this.near1(s) && (this.snT || 0) < R.t) { this.snT = R.t + .06; A.at('popb', .5); } }
  /* 点が はなれている人ほど 玉のききめが 大きい */
  help(a) { let m = 0; for (const s of this.slots) if (!this.same(s, a.s) || s === a.s) m = Math.max(m, this.A[s].kp); return m > 30 ? 1 + .7 * (1 - a.kp / m) : 1; }
  /* 光の玉 */
  gems(a, h) { const pr = 1.5 + a.ps[1] * 1.1; for (let i = a.gm.length - 1; i >= 0; i--) { const g = a.gm[i]; g.t += h; const dx = a.x - g.x, dz = a.z - g.z, d = Math.hypot(dx, dz); if (g.p || d < pr) { g.p = (g.p || 0) + h; const v = 4 + g.p * 26; if (d < .5 || v * h > d) { a.gm.splice(i, 1); a.xp += g.v * this.help(a); if (this.near1(a.s) && (this.gT || 0) < R.t) { this.gT = R.t + .05; A.at('tick', .7); } } else { g.x += dx / d * v * h; g.z += dz / d * v * h; } } } const nx = SB.need(a.lx); if (a.xp >= nx) { a.xp -= nx; a.lx++; a.pend++; } }

  /* ---------- 技。real=自分の端末(当たる) それ以外は 見た目だけ ---------- */
  all(f) { for (const o of this.slots) { const b = this.A[o]; for (let i = 0; i < NE; i++) if (b.hd[i]) f(b.hd[i], o, i); } }
  near2(a, r) { let q = null, bd = r * r; this.all((e, o, i) => { const d = (e.x - a.x) ** 2 + (e.z - a.z) ** 2; if (d < bd) { bd = d; q = { e, o, i }; } }); return q; }
  weapons(a, h, real) {
    const w = a.wp, T = a.tw, s = a.s, me = this.near1(s); for (let i = 0; i < 6; i++) T[i] -= h;
    if (w[0] && T[0] <= 0) { const q = this.near2(a, 4.2 + w[0] * .3); if (q || !real) { T[0] = .82 - w[0] * .07; const r = this.reach(a), an = q ? Math.atan2(q.e.x - a.x, q.e.z - a.z) : a.dir; a.sw = this.simT; a.swa = an; if (me) A.at('hop', .5); if (real) this.all((e, o, i) => { const dx = e.x - a.x, dz = e.z - a.z, d = Math.hypot(dx, dz); if (d < r + E[e.k].r && (d < .9 || Math.abs(U.wrap(Math.atan2(dx, dz) - an)) < 1.75)) this.harm(s, o, i, 9 + w[0] * 4, dx / (d || 1) * 7, dz / (d || 1) * 7); }); } else T[0] = .08; }
    if (w[1] && T[1] <= 0) { T[1] = 1.15 - w[1] * .08; for (let k = 0; k < w[1]; k++) { const an = a.dir + (k - (w[1] - 1) / 2) * .5; a.pr.push({ x: a.x, z: a.z, a: an, t: 0, hl: [], n: 1 + Math.floor(w[1] / 3) }); } if (me) A.at('launch', .35); }
    for (let i = a.pr.length - 1; i >= 0; i--) { const p = a.pr[i]; p.t += h; let q = null, bd = 64; this.all((e, o, j) => { if (p.hl.includes(o * 100 + j)) return; const d = (e.x - p.x) ** 2 + (e.z - p.z) ** 2; if (d < bd) { bd = d; q = { e, o, j }; } }); if (q) p.a = U.angDamp(p.a, Math.atan2(q.e.x - p.x, q.e.z - p.z), 9, h); p.x += Math.sin(p.a) * 11 * h; p.z += Math.cos(p.a) * 11 * h; if (q && Math.hypot(q.e.x - p.x, q.e.z - p.z) < E[q.e.k].r + .35) { p.hl.push(q.o * 100 + q.j); if (real) this.harm(s, q.o, q.j, 9 + w[1] * 2.4, Math.sin(p.a) * 3, Math.cos(p.a) * 3); FX.add({ x: p.x, y: .8, z: p.z, life: .2, s0: .2, s1: .8, col: '#ffe14a', k: 3, add: 1 }); if (--p.n <= 0) { a.pr.splice(i, 1); continue; } } if (p.t > 1.3) a.pr.splice(i, 1); }
    if (w[2] && real) { a.ob = (a.ob || 0); const n = w[2] + 1, r = this.orb(a); this.all((e, o, i) => { if (e.ap2 > this.simT) return; for (let k = 0; k < n; k++) { const an = this.simT * 3.3 + k / n * U.TAU, x = a.x + Math.sin(an) * r, z = a.z + Math.cos(an) * r, dx = e.x - x, dz = e.z - z; if (dx * dx + dz * dz < (E[e.k].r + .34) ** 2) { e.ap2 = this.simT + .32; this.harm(s, o, i, 7 + w[2] * 2.4, (e.x - a.x) * 1.6, (e.z - a.z) * 1.6); break; } } }); }
    if (w[3] && T[3] <= 0) { T[3] = .42; const r = this.salt(a); if (real) this.all((e, o, i) => { if (Math.hypot(e.x - a.x, e.z - a.z) < r + E[e.k].r * .6) { e.sl = .5; this.harm(s, o, i, 2.2 + w[3] * 1.9, 0, 0); } }); }
    if (w[4] && T[4] <= 0) { const C = []; this.all((e, o, i) => { if (Math.hypot(e.x - a.x, e.z - a.z) < 8.5) C.push({ e, o, i }); }); if (C.length) { T[4] = 2.4 - w[4] * .22; for (let k = 0; k <= w[4] && C.length; k++) { const q = C.splice(Math.floor(Math.random() * C.length), 1)[0]; a.zp.push({ x: q.e.x, z: q.e.z, t: 0 }); FX.zap(q.e.x, 0, q.e.z); if (real) this.harm(s, q.o, q.i, 22 + w[4] * 7, 0, 0); } if (me) A.at('zap', .5); } else T[4] = .2; }
    for (let i = a.zp.length - 1; i >= 0; i--) { a.zp[i].t += h; if (a.zp[i].t > .22) a.zp.splice(i, 1); }
    if (w[5] && T[5] <= 0) { let b = null, bn = 0; this.all(e => { const d = Math.hypot(e.x - a.x, e.z - a.z); if (d > 8 || d < 1.5) return; let n = 0; this.all(f => { if (Math.abs(f.x - e.x) < 1.9 && Math.abs(f.z - e.z) < 1.9) n++; }); if (n > bn) { bn = n; b = e; } }); if (b) { T[5] = 2.6 - w[5] * .22; a.bo.push({ x0: a.x, z0: a.z, x: b.x, z: b.z, t: 0 }); if (me) A.at('whoosh', .5); } else T[5] = .2; }
    for (let i = a.bo.length - 1; i >= 0; i--) { const b = a.bo[i]; b.t += h; if (b.t > .55) { a.bo.splice(i, 1); const r = 1.7 + w[5] * .22; FX.firework(b.x, .8, b.z, U.pick(['#ffd23f', '#ff6fa3', '#6fd0ff', '#8be08f']), .55, 14); FX.ring(b.x, 0, b.z, r, '#ffd23f', .3); if (me) A.at('cork', .7); if (real) this.all((e, o, j) => { const dx = e.x - b.x, dz = e.z - b.z, d = Math.hypot(dx, dz); if (d < r + E[e.k].r * .5) this.harm(s, o, j, 17 + w[5] * 6, dx / (d || 1) * 5, dz / (d || 1) * 5); }); } }
    /* ほかの人のおばけへの ダメージを まとめて送る */ if (real) { a.dqt -= h; if (a.dqt <= 0) { a.dqt = .18; for (const o in a.dq) { const s2 = Object.entries(a.dq[o]).slice(0, 14).map(([i, d]) => i + '_' + Math.round(d)).join(','); if (s2) this.emit(s, 'hx', +o, s2); } a.dq = {}; } if (a.kq) { for (const q in a.kq) this.emit(s, 'ks', +q, a.kq[q]); a.kq = null; } }
  }
  reach(a) { return 1.9 + a.wp[0] * .3; } orb(a) { return 1.7 + a.wp[2] * .17; } salt(a) { return 1.6 + a.wp[3] * .36; }

  /* ---------- 出来事 ---------- */
  on_hx(s, [o, L2], loc) { if (loc) return; const b = this.A[o]; if (!b || !b.mine) return; for (const q of String(L2).split(',')) { const [i, d] = q.split('_').map(Number); this.wound(b, i, d, s); } }
  on_ks(s, [q, p]) { const a = this.A[q]; if (a && a.mine && !this.A[s].mine) { this.gain(a, p); a.xp += p; } }
  on_ou(s, [d]) { const a = this.A[s]; a.hf = 1; FX.pop(a.x, 1.9, a.z, '-' + d, '#ff8d7e', .7); if (this.near1(s)) { A.at('ouch', .7); H.vib(35); R.shake(.12); } }
  on_dn(s) { const a = this.A[s]; if (!a.mine) { a.dn = 4; a.hp = 0; } FX.smoke(a.x, .6, a.z, 10, '#ffffff', .8); FX.pop(a.x, 2.2, a.z, 'やられた…', '#ff8d7e', 1); if (this.near1(s)) { A.play('lose'); H.vib(160); H.banner('4秒 うごけない…', 'bad sub', 1500); } }
  on_rv(s) { const a = this.A[s]; if (!a.mine) { a.dn = 0; a.hp = a.mh; } this.blast(a, 5, 30, '#7dffa0'); if (this.near1(s)) A.play('back'); }
  /* ひっさつ「おはらい」: まわりを ぜんぶ ふきとばす */
  on_ul(s) { const a = this.A[s]; if (!a.mine) a.gg = 0; a.ut = 1; this.blast(a, 7.5, 70 + this.simT * .5, '#ffe14a'); FX.confetti(a.x, 1, a.z, 20, 3, 6); if (this.near1(s)) FX.pop(a.x, 2.6, a.z, 'おはらい！', this.col(s), 1.3); if (this.near1(s)) { A.play('gong'); A.play('boom'); R.shake(.45); H.vib([40, 30, 90]); } else A.at('boom', .4); }
  blast(a, r, d, c) { for (let i = 0; i < 3; i++) FX.add({ x: a.x, y: .1 + i * .15, z: a.z, mesh: 'ring', s0: .5, s1: r * (1 - i * .15), sy: .01, col: i ? '#ffffff' : c, life: .45 + i * .08, fade: 1, e: .9, ease: 1 }); if (a.mine) this.all((e, o, i) => { const dx = e.x - a.x, dz = e.z - a.z, l = Math.hypot(dx, dz); if (l < r) this.harm(a.s, o, i, d, dx / (l || 1) * 12, dz / (l || 1) * 12); }); }
  on_up(s, [k]) { const a = this.A[s], w = WP[k]; FX.ring(a.x, 0, a.z, 1.8, '#ffe14a'); if (this.near1(s)) { FX.pop(a.x, 2.3, a.z, w.n, this.col(s), 1); A.at('fan', .6); } a.glow = 1; }
  on_sd(s, [f]) { const b = this.A[f]; if (!b) return; if (b.mine && b.dn <= 0) b.sj = Math.min(12, b.sj + 4); if (this.near1(f)) { H.log(this.nm(s) + 'から おじゃまおばけ！', this.col(s)); A.at('spook', .6); } else if (this.near1(s)) { H.log(this.nm(f) + 'へ おじゃまおばけを おくった', this.col(s)); } }
  on_wv(s) { if (this.near1(s)) { H.banner('おばけの輪だ！ にげろ！', 'bad', 1300); A.play('spook'); H.vib(60); } }
  /* がしゃどくろの げんこつ: 赤い丸に おちてくる */
  on_sl(s, [x, z]) { this.zn.push({ x, z, t: 0 }); if (Math.hypot(this.foc().x - x, this.foc().z - z) < 9) A.play('charge'); }
  on_bs(s) { if (this.near1(s)) { H.banner('がしゃどくろが 来た！', 'bad', 1500); A.play('oni'); H.vib(80); } }
  hostStep() { for (const s of this.slots) this.W.sc[s] = this.A[s].kp; }
  local(h, live) {
    const t = this.simT; for (let i = this.zn.length - 1; i >= 0; i--) { const q = this.zn[i]; q.t += h; if (q.t < 1) continue; this.zn.splice(i, 1); FX.smoke(q.x, .3, q.z, 12, '#d8d0e8', 1); FX.ring(q.x, 0, q.z, 3.2, '#ff8a5a'); if (Math.hypot(this.foc().x - q.x, this.foc().z - q.z) < 11) { A.at('boom', .8); R.shake(.35); } if (live) for (const s of this.slots) { const a = this.A[s]; if (!a.mine || a.dn > 0 || a.inv > .6) continue; const dx = a.x - q.x, dz = a.z - q.z; if (dx * dx + dz * dz < 2.7 * 2.7) { a.inv = 0; this.hurt(a, 26, dx, dz, 9); } } } for (const s of this.slots) { const a = this.A[s]; a.hf = Math.max(0, (a.hf || 0) - h * 4); a.ut = Math.max(0, a.ut - h * 1.5); a.glow = Math.max(0, (a.glow || 0) - h); if (!a.mine) { a.inv = Math.max(0, a.inv - h); if (a.dn > 0) a.dn -= h; for (const e of a.hd) { if (!e) continue; e.tm += h; e.fl = Math.max(0, e.fl - h * 5); if (e.tx !== undefined) { const x0 = e.x, z0 = e.z; e.x = U.damp(e.x, e.tx, 7, h); e.z = U.damp(e.z, e.tz, 7, h); e.vx = (e.x - x0) / h; e.vz = (e.z - z0) / h; } if (e.k === 2) { const q = e.tm % 1.05; e.y = q < .45 ? Math.sin(q / .45 * PI) * .9 : 0; } } if (live && a.dn <= 0) this.weapons(a, h, false); } }
    if (live && !this.lt && t > this.dur - 20) { this.lt = 1; if (t < this.dur - 18) { H.banner('のこり20秒！', 'good', 1200); A.play('gong'); } }
  }
  timeUp() { let b = this.slots[0]; for (const s of this.slots) { this.W.sc[s] = this.A[s].kp; if (this.A[s].nk > this.A[b].nk) b = s; } this.finish(null, 'いちばん たおした: ' + this.nm(b) + ' ' + this.A[b].nk + 'ひき'); }
  scSub(s) { const a = this.A[s]; return a.dn > 0 ? 'ダウン' : 'Lv' + (1 + a.lx); }

  /* ---------- CPU ---------- */
  bot(a, b, h) {
    const t = this.simT, lv = this.demo ? 2 : this.lv; if (a.dn > 0) return {}; const o = {}; if (a.ch) { if (!b.pt) b.pt = t + U.rr(.6, 1.6); if (t > b.pt) { b.pt = 0; let k = Math.floor(Math.random() * a.ch.length); if (lv > 0) { let bs = -1; a.ch.forEach((c, i) => { const v = (c < 6 ? 2 + (a.wp[c] ? 1.5 : 0) + [0, .6, 1, .4, .8, .9][c] : [.8, .6, a.hp < 50 ? 4 : .5][c - 6]) + Math.random() * (lv > 1 ? 1 : 2.5); if (v > bs) { bs = v; k = i; } }); } o.pick = k; } } else b.pt = 0;
    if (t > (b.nx || 0)) { b.nx = t + [.34, .2, .12][lv]; let fx = 0, fz = 0, n = 0; this.all(e => { const dx = a.x - e.x, dz = a.z - e.z, d = Math.hypot(dx, dz) || .1, r = E[e.k].r, D = 3.6 + r; if (d < D) { const w = (D - d) / D * (1 + r * 1.4) * 2.4 / Math.max(.4, d - r); fx += dx / d * w; fz += dz / d * w; if (d < 5) n++; } else if (d < 6) n += .5; }); let g = null, bd = 1e9; for (const q of a.gm) { const d = Math.hypot(q.x - a.x, q.z - a.z); if (d < bd) { bd = d; g = q; } } if (g && bd < 9) { const w = lv ? .95 : .6; fx += (g.x - a.x) / (bd || 1) * w; fz += (g.z - a.z) / (bd || 1) * w; } else { fx += -a.x * .03; fz += -a.z * .03; } const e = HB - 3; if (Math.abs(a.x) > e) fx -= Math.sign(a.x) * (Math.abs(a.x) - e) * 1.2; if (Math.abs(a.z) > e) fz -= Math.sign(a.z) * (Math.abs(a.z) - e) * 1.2; b.n = n; const l = Math.hypot(fx, fz); if (l > .15) { const j = (Math.random() - .5) * [1.3, .6, .25][lv]; b.d = Math.atan2(fx, fz) + j; b.m = Math.min(1, l * 1.5); } else b.m = 0; if (b.m) { const q = this.go(a, a.x + Math.sin(b.d) * 3, a.z + Math.cos(b.d) * 3, .1, .5); b.ox = q.x; b.oy = q.y; } }
    o.x = (b.ox || 0) * (b.m || 0); o.y = (b.oy || 0) * (b.m || 0); if (a.gg >= 1 && (b.n > [9, 7, 6][lv] || a.hp < 35)) o.ap = true; return o;
  }
  /* ---------- 通信 ---------- */
  packX(a) { let s = ''; for (const e of a.hd) s += e ? AB[e.k * 10 + e.g] + e2((e.x + 20) / 40) + e2((e.z + 20) / 40) : ' '; return [s.replace(/ +$/, ''), Math.round(a.hp), a.wp.join('') + a.ps.join(''), a.kp, Math.round(a.gg * 50), a.dn > 0 ? U.q(a.dn) : 0, a.lx, a.nk, Math.round(a.xp)]; }
  unpackX(a, r, i) { const s = String(r[i]); let p = 0; for (let k = 0; k < NE; k++) { const c = s[p]; if (c === undefined || c === ' ') { p++; const e = a.hd[k]; if (e) { this.boo(e, a.s, a.s); a.hd[k] = null; } continue; } const v = AB.indexOf(c), kk = Math.floor(v / 10), g = v % 10, x = d2(s, p + 1) * 40 - 20, z = d2(s, p + 3) * 40 - 20; p += 5; let e = a.hd[k]; if (!e || e.k !== kk || e.g !== g) { if (e) this.boo(e, a.s, a.s); e = a.hd[k] = { k: kk, g, x, z, y: 0, vx: 0, vz: 0, kx: 0, kz: 0, hp: E[kk].hp, tm: Math.random() * 3, fl: 0, sl: 0, b: this.simT }; } e.tx = x; e.tz = z; } a.hp = r[i + 1]; const w = String(r[i + 2]); for (let k = 0; k < 6; k++) a.wp[k] = +w[k]; for (let k = 0; k < 3; k++) a.ps[k] = +w[k + 6]; a.mh = 100 + a.ps[2] * 25; a.kp = r[i + 3]; a.gg = r[i + 4] / 50; if (!r[i + 5]) a.dn = 0; else if (a.dn <= 0) a.dn = r[i + 5]; a.lx = r[i + 6]; a.nk = r[i + 7]; a.xp = r[i + 8]; }
  adopt(a) { a.ch = null; a.sq0 = Math.floor(a.kp / 40); a.dq = {}; a.pr = []; for (const e of a.hd) if (e) { delete e.tx; e.hp = E[e.k].hp * HG(cl(this.simT / this.dur, 0, 1)); e.kx = e.kz = 0; e.sl = 0; } const u = this.simT / this.dur; if (a.bos === 0 && u > .43) a.bos = u > .79 ? 2 : 1; a.wv = Math.max(a.wv, u > .9 ? 3 : u > .58 ? 2 : u > .24 ? 1 : 0); }
}
TW.SabaG = Saba; SB.K = { NE, HB };
const sg = (o, k, d, L2) => '<div class="seg" data-o="' + k + '">' + L2.map((t, i) => '<button data-v="' + i + '" class="' + ((o[k] === undefined ? d : o[k]) === String(i) ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
TW.def({ id: 'saba', n: 'おばけ大発生', sub: '大群から にげながら 技をふやす', cols: ['#5a3fb0', '#7dffa0'], orient: 'land', dur: 100, bgm: 'spooky', mapd: MAPS, mapL: 'ばしょ', cls: Saba, score: v => v + '点',
  opts: o => { if (!o.vt || !'012'.includes(o.vt)) o.vt = '1'; if (!o.vl || !'012'.includes(o.vl)) o.vl = '0'; return '<span>時間</span>' + sg(o, 'vt', '1', ['1分', '1分40秒', '2分半']) + '<span>おばけの数</span>' + sg(o, 'vl', '0', ['ふつう', '多い', 'とても多い']); }, inf: o => '<em>' + ['1分', '1分40秒', '2分半'][o.vt === undefined ? 1 : +o.vt] + '</em>' + (+o.vl ? '<em>おばけ' + ['', '多い', 'とても多い'][+o.vl] + '</em>' : ''), cupOpt: () => ({ vt: '0', vl: '0' }), pack: o => ({ t: cl(o.vt === undefined ? 1 : +o.vt, 0, 2), l: cl(+o.vl || 0, 0, 2) }),
  ctl: (t, m) => [[m ? 'スティック' : 'W A S D', 'うごく(こうげきは 自動)'], [m ? 'A' : 'スペース', 'ひっさつ「おはらい」(たまったら)', 'A'], [m ? 'カードを タップ' : '1 / 2 / 3', '技をえらぶ']], pad: () => ['stick', 'ひっさつ', null] });
})();
