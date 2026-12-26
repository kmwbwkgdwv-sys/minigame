/* bowl.js — ころころボウリング。4人が となりどうしのレーンで いっせいに投げる(待ち時間なし)
 *  指を左右にうごかして 玉の場所をきめて、上へ はじくと 投げる。はじく道を曲げると 玉も曲がる
 *  a.st: 0=ねらう 1=投げた(物理の計算中) 2=ピンを ならべなおす   a.th=投げた本数の列  a.m=立っているピン  a.sim=いまの1投 */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Kit: K, Input: I, Layout: L } = TW, BW = TW.Bowl, at = R.at, PI = Math.PI, N0 = { r: 0 }, cl = U.clamp, { W, HZ, RB } = BW, LG = 6.4, RUN = .5;
const bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };
const MAPS = BW.MAPS = [
  { n: 'ちょうちん横丁', th: 'matsuri', ln: ['#d9a05c', '#c98d4a'], sub: 'ふつうのレーン' },
  { n: 'おかしの国', th: 'candy', ln: ['#fff1d8', '#ffd9b8'], gm: [[0, -9, .32]], jl: 1, bmp: 1, sub: 'まん中に はねるゼリー。カベで はね返る' },
  { n: '氷のレーン', th: 'snow', ln: ['#d8f0ff', '#bfe2f8'], ice: 1, sub: 'つるつるで 曲がりにくい' },
  { n: 'だるまの竹林', th: 'bamboo', ln: ['#cfae7a', '#bf9c66'], gm: [[0, -10, .34, .95, 3.4]], sub: 'だるまが 横ぎる' },
  { n: '宇宙ステーション', th: 'space', ln: ['#5a66b0', '#4c579c'], g: .42, sub: 'ふわっと軽くて ピンがとぶ' },
  { n: 'ビーチ', th: 'beach', ln: ['#f2d8a0', '#e6c888'], gm: [[-.72, -8, .26], [.72, -8, .26], [0, -12.2, .26]], bmp: 1, sub: 'はねる柱が 3本。カベで はね返る' },
  { n: '大火山', th: 'lava', ln: ['#7a6a78', '#6a5a68'], gm: [[0, -7, .3, .98, 3], [0, -12.5, .3, -.98, 3.8]], bmp: 1, sub: '岩が 2つ 行き来する。カベで はね返る' },
  { n: '雲の上', th: 'sky', ln: ['#fff4dc', '#efe0bc'], wind: 1, sub: '風で 玉が流される' }
];

class Bowl extends TW.Game {
  init() {
    const o = this.cfg.opt || {}, M = this.map; this.N = [3, 5, 10][o.f === undefined ? 1 : +o.f] || 5; this.bmp = +o.g === 1 || !!M.bmp; /* じゃま者のいるレーンは みぞのかわりに カベ */ this.dur = this.N * 32 + 20; this.noTimer = true; this.timerTxt = ''; this.gm = M.gm || null; this.env = K.env(M.th); this.env.fog = [48, 120]; this.lx = [0, 0, 0, 0]; this.slots.forEach((s, k) => { this.lx[s] = (k - (this.slots.length - 1) / 2) * LG; });
    this.slots.forEach(s => { const a = this.A[s]; Object.assign(a, { x: this.lx[s] - .62, y: 0, z: 2, st: 0, tm: 0, th: [], m: 1023, m0: 1023, sim: null, bx: 0, rn: 0, pk: 0, tx: 0, dir: PI, wd: 0, tot: 0, fi: 0, dn: 0, ak: 0 }); a.vdir = PI; this.wind(a); }); this.build(); this.fr = -1;
  }
  me0() { const m = this.A[this.me]; return m && this.isMe(this.me) ? m : null; }
  foc() { return this.A[this.me] || this.A[this.slots[0]]; }
  /* 雲の上: 1投ごとに 風が変わる(だれのレーンも 同じ番号なら 同じ風) */
  wind(a) { a.wd = this.map.wind ? Math.round((U.hash(a.th.length * 3.7 + 1, this.cfg.seed % 997) * 2 - 1) * 3) : 0; }
  mkSim(x, vx, vz, sp, m, ph, wd) { const M = this.map, s = new BW.Sim({ x, vx, vz, sp: sp + wd * .16, m, g: M.g, ice: M.ice, bmp: this.bmp, gm: this.gm, ph }); return s; }

  /* ---------- 1人の進みぐあい ---------- */
  step(a, inp, h, live) {
    const t = this.simT; a.vx = a.vz = 0; if (a.dn) return; a.tm += h;
    if (a.st === 0) {
      if (!live) return; a.idle = (a.idle || 0) + h; if (this.isMe(a.s) && !this.demo) this.keys(a, inp, h); else if (inp.go) this.throw1(a, ...inp.go); else if (inp.bx !== undefined) a.bx = U.damp(a.bx, inp.bx, 5, h);
      if (this.isMe(a.s) && !this.demo && a.idle > 25) this.throw1(a, a.bx, 0, 11, 0); return;
    }
    if (a.st === 1) { const s = a.sim; if (s && s.done) { const m = s.mask(), n = bits(a.m0) - bits(m & a.m0); a.th.push(n); const sh = BW.sheet(a.th, this.N), pv = BW.sheet(a.th.slice(0, -1), this.N), c = pv.F[Math.min(pv.f, this.N - 1)], k = sh.F[Math.min(pv.f, this.N - 1)], full = m === 0 ? (bits(a.m0) === 10 && (pv.n === 0 || pv.left === 10) ? 2 : 1) : 0; a.m = m & a.m0; a.nx = sh.done ? 0 : sh.f !== pv.f || sh.left === 10 ? 1023 : a.m; a.tot = BW.now(a.th, this.N); a.fi = sh.f; a.st = 2; a.tm = 0; let sk = 0; for (let i = a.th.length - 1; i >= 0 && a.th[i] === 10 && full === 2; i--) sk++; this.emit(a.s, 'rs', n, full, sk, s.b.gut || s.gt ? 1 : 0, a.tot); if (sh.done) a.fin = 1; } return; }
    if (a.st === 2 && a.tm > (a.nx === a.m && !a.fin ? 1.1 : 1.9)) { if (a.fin) { a.dn = 1; this.emit(a.s, 'fn', a.tot); return; } a.m = a.nx; a.sim = null; a.st = 0; a.tm = 0; a.idle = 0; a.bx = 0; this.wind(a); }
  }
  throw1(a, x, vx, v, sp) { if (a.st || a.dn) return; a.st = 1; a.tm = 0; this.emit(a.s, 'th', U.q(cl(x, -W + RB, W - RB)), Math.round(vx * 1000) / 1000, U.q(-v), Math.round(sp * 100) / 100, a.m, U.q(((this.simT % 60) + 60) % 60), a.wd); }
  on_th(s, [x, vx, vz, sp, m, ph, wd]) { const a = this.A[s]; a.st = 1; a.tm = 0; a.m0 = a.m = m; a.bx = x; a.sim = this.mkSim(x, vx, vz, sp, m, ph + RUN, wd); a.rn = RUN; a.ph = ph; if (this.near(s)) A.play('whoosh'); if (this.isMe(s)) H.vib(20); }
  near(s) { const f = this.foc(); return s === f.s; }
  local(h, live) {
    for (const s of this.slots) { const a = this.A[s]; if (a.rn > 0) { a.rn -= h; if (a.rn <= 0 && this.near(s)) A.play('bowl'); continue; } const q = a.sim; if (!q || q.done) continue; const e0 = q.ev.length, h0 = q.hit, n0 = q.nh; q.adv(h); if (q.b.gut) q.gt = 1; const vol = this.near(s) ? 1 : .35; if (!h0 && q.hit) { A.play('pins', vol); if (this.near(s)) { R.shake(.12); H.vib(40); } } else if (q.nh > n0 + 3 && Math.random() < .3) A.play('pin1', vol); for (let i = e0; i < q.ev.length; i++) { const k = q.ev[i][0]; if (k === 'g') { A.play('flip'); if (this.gm[q.ev[i][1]]) { const g = this.gm[q.ev[i][1]]; g.ht = .3; } } else if (k === 'w') A.play('wall'); else if (k === 'g0') A.play('drop'); } }
  }
  on_rs(s, [n, full, sk, gt, tot]) {
    const a = this.A[s], me = this.near(s), x = this.lx[s]; a.tot = tot; if (full === 2) { const nm = sk >= 3 ? ['', '', '', 'ターキー', 'フォース', 'フィフス', 'シックスス'][Math.min(6, sk)] + '！' : sk === 2 ? 'ダブル！' : 'ストライク！'; if (me) { H.banner(nm, 'good', 1500); A.play('fan'); H.vib([40, 30, 80]); } else FX.pop(x, 3.4, HZ + 2, 'ストライク', this.col(s), 1.1); FX.confetti(x, 2, HZ + 1.5, me ? 46 : 14, 2.6, 7); for (let i = 0; i < (me ? 3 : 1); i++) FX.firework(x + U.rr(-2, 2), 4 + i, HZ - 3, U.pick(['#ffd23f', '#ff7ab0', '#6fd0ff']), .8, 20); } else if (full === 1) { if (me) { H.banner('スペア！', 'good', 1300); A.play('big'); } else FX.pop(x, 3.2, HZ + 2, 'スペア', this.col(s), 1); FX.confetti(x, 2, HZ + 1.5, 16, 2, 6); } else if (me) { if (gt && !n) { H.banner('ガター…', 'bad', 1100); A.play('lose'); } else H.banner(n + '本！', n > 7 ? 'good' : 'sub', 1000); }
  }
  on_fn(s, [t]) { const a = this.A[s]; a.dn = 1; a.tot = t; if (!this.isMe(s)) H.log(this.nm(s) + ' おわり ' + t + '点', this.col(s)); }
  hostStep() { if (this.slots.every(s => this.A[s].dn)) { if (!this.eT) this.eT = this.simT + 1.6; if (this.simT > this.eT) this.done(); } }
  timeUp() { this.done(); }
  done() { const v = [0, 0, 0, 0]; for (const s of this.slots) v[s] = this.A[s].tot; const m = Math.max(...v); this.finish(v, 'いちばん 高い点 ' + m); }
  scText(s) { return this.A[s].tot; }
  scSub(s) { const a = this.A[s]; return this.simT < 0 ? '' : a.dn ? 'おわり' : Math.min(this.N, a.fi + 1) + '／' + this.N; }
  teamSc() { const T = [0, 0]; this.slots.forEach(s => { T[this.cfg.tm[s]] += this.A[s].tot; }); return T; }

  /* ---------- 指・マウス・キー ---------- */
  ptr(k, p, e) {
    const a = this.me0(); if (!a || this.demo || I.block) return false; const D = this.dg, now = e.timeStamp || performance.now(); if (k === 'down') { if (e.button > 0) return true; this.dg = { id: e.pointerId, L: [[p.x, p.y, now]], b0: a.bx, x0: p.x, y0: p.y, ok: a.st === 0 && this.live() }; this.kb = 0; return true; }
    if (!D || D.id !== e.pointerId) return k === 'move' ? false : true; if (k === 'move') { D.L.push([p.x, p.y, now]); while (D.L.length > 40) D.L.shift(); if (a.st === 0 && !D.ok && this.live()) { D.ok = true; D.L = [[p.x, p.y, now]]; D.b0 = a.bx; D.x0 = p.x; } if (D.ok && a.st === 0) { const v = this.vel(D.L, now, 70); /* ゆっくり動かしているあいだは 玉の場所を きめている */ if (v[1] > -16) { const w = L.port ? L.w * .62 : L.h * .72; a.bx = cl(D.b0 + (p.x - D.x0) / w * 2.6, -W + RB, W - RB); a.idle = 0; D.hx = p.x; } } return true; }
    this.dg = null; if (!D.ok || a.st || e.type === 'pointercancel') return true; D.L.push([p.x, p.y, now]); const v = this.vel(D.L, now, 95), up = -v[1]; if (up < 24) return true; /* はやさ・向き・曲げ */ const sp = 9.6 + cl((up - 24) / 120, 0, 1) * 5.6, an = cl(v[0] / up, -1, 1), e1 = this.vel(D.L.filter(q => q[2] < now - 55), now - 55, 90), e2 = this.vel(D.L, now, 55), c1 = e1[1] < -6 ? e1[0] / -e1[1] : an, c2 = e2[1] < -6 ? e2[0] / -e2[1] : an; this.throw1(a, a.bx, an * .13 * sp, sp, cl((c2 - c1) * .9, -1, 1)); return true;
  }
  /* さいごの ms ミリ秒の 指の速さ(rem/秒) */
  vel(P, now, ms) { if (P.length < 2) return [0, 0]; const b = P[P.length - 1]; let a = P[0]; for (let i = P.length - 1; i >= 0; i--) if (b[2] - P[i][2] >= ms) { a = P[i]; break; } const d = Math.max(8, b[2] - a[2]) / 1000; return [(b[0] - a[0]) / L.rem / d, (b[1] - a[1]) / L.rem / d]; }
  /* キーボード: ←→で場所、スペースで 向き→強さ を とめる */
  keys(a, inp, h) { if (Math.abs(inp.x) > .2 && !this.kb) { a.bx = cl(a.bx + inp.x * h * 1.5, -W + RB, W - RB); a.idle = 0; } if (this.kb) this.kt += h; if (inp.ap) { a.idle = 0; if (!this.kb) { this.kb = 1; this.kt = 0; } else if (this.kb === 1) { this.ka = Math.sin(this.kt * 2.6); this.kb = 2; this.kt = 0; } else { const p = Math.abs(Math.sin(this.kt * 2.4)), v = 9.6 + p * 5.6; this.kb = 0; this.throw1(a, a.bx, this.ka * .075 * v, v, cl(inp.x * .7, -1, 1)); } A.play('tick'); } }

  /* ---------- CPU: 頭の中で 何回か投げてみて、よさそうな投げ方をえらぶ ---------- */
  bot(a, b, h) {
    if (a.st || a.dn) { b.pl = null; return {}; } if (!b.pl) { b.pl = { c: [], n: 0, t: this.simT + (this.demo ? 1.5 : U.rr(1.6, 3.4)) }; } const P = b.pl, tr = [3, 6, 12][this.lv];
    if (P.s) { const m = P.s.runFor(1.8); if (m === null) return P.c[0] ? { bx: P.c[0].x } : {}; P.c.push(Object.assign(P.q, { n: bits(a.m) - bits(m) })); P.c.sort((p, q) => q.n - p.n); P.s = null; return { bx: P.c[0].x }; }
    if (P.n < tr) { P.n++; let x = U.rr(-.85, .85), v = U.rr(11, 14.5), sp = U.rr(-.8, .8), vx = 0; const L2 = []; for (let i = 0; i < 10; i++) if (a.m >> i & 1) L2.push(BW.spot(i)); const f = bits(a.m) === 10 || !L2.length ? [Math.random() < .5 ? .16 : -.16, HZ] : L2[Math.floor(Math.random() * Math.min(3, L2.length))]; if (Math.random() < .5) sp *= .25; vx = (f[0] - x) * v / 17.5 - sp * .85; P.s = this.mkSim(x, vx, -v, sp, a.m, ((this.simT + 1.6) % 60) + RUN, a.wd); P.q = { x, vx, v, sp }; return P.c[0] ? { bx: P.c[0].x } : {}; }
    const c = P.c[0]; if (this.simT < P.t) return { bx: c.x }; const e = [.34, .17, .055][this.lv], g = () => (Math.random() + Math.random() - 1) * e; b.pl = null; a.bx = c.x; if (this.demo) this.dt = [c.vx, c.v]; return { go: [c.x + g() * .2, c.vx + g(), c.v + g(), c.sp + g() * .3] };
  }
  packX(a) { return [a.st | (a.dn ? 4 : 0), a.tot, a.fi, a.m, Math.round(a.bx * 100), a.nx || 0, '=' + a.th.map(n => n > 9 ? 'A' : n).join('')]; } /* さいごは いままでの1投ごとの本数。入れかわっても 点の計算が つづく */
  unpackX(a, r, i) { const f = r[i] | 0; a.dn = f & 4 ? 1 : 0; a.tot = r[i + 1]; a.fi = r[i + 2]; const st = f & 3; if (st !== 1 && a.st === 1 && a.sim && !a.sim.done && a.sim.t < 7) { /* まだ こちらの計算が 終わっていない */ } else { if (st === 0 && a.st !== 0) a.sim = null; if (st === 2 && a.st !== 2) a.tm = 0; a.st = st; } if (a.st !== 1 || !a.sim) a.m = r[i + 3]; a.bx = (r[i + 4] || 0) / 100; a.nx = r[i + 5] || 0; const q = r[i + 6]; if (typeof q === 'string' && q[0] === '=' && !(a.sim && !a.sim.done)) a.th = [...q.slice(1)].map(c => c === 'A' ? 10 : +c); }
  /* だれかが ぬけて CPUに かわった: いまの続きから */
  adopt(a) { a.tm = 0; a.idle = 0; if (a.st === 1 && !a.sim) { a.st = 0; } if (a.dn) return; if (BW.sheet(a.th, this.N).done) { a.fin = 1; a.st = 2; } else if (a.st === 0 && !a.m) a.m = 1023; if (a.st === 2 && !a.fin && !a.nx) a.nx = 1023; }
}
TW.BowlG = Bowl; BW.K = { LG, RUN, bits };
const sg = (o, k, d, L2) => '<div class="seg" data-o="' + k + '">' + L2.map((t, i) => '<button data-v="' + i + '" class="' + ((o[k] === undefined ? d : o[k]) === String(i) ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
TW.def({ id: 'bowl', n: 'ころころ\u200bボウリング', sub: 'はじいて投げて めざせストライク', cols: ['#e5352d', '#fff6e2'], orient: 'any', dur: 180, bgm: 'joy', mapd: MAPS, mapL: 'レーン', cls: Bowl, score: v => v + '点',
  opts: o => { if (!o.bf || !'012'.includes(o.bf)) o.bf = '1'; if (!o.bg || !'01'.includes(o.bg)) o.bg = '0'; return '<span>フレーム数</span>' + sg(o, 'bf', '1', ['3', '5', '10']) + '<span>ガター(みぞ)</span>' + sg(o, 'bg', '0', ['あり', 'なし']); },
  inf: o => '<em>' + [3, 5, 10][o.bf === undefined ? 1 : +o.bf] + 'フレーム</em><em>ガター' + (o.bg === '1' ? 'なし' : 'あり') + '</em>', cupOpt: () => ({ bf: '0', bg: '0' }), pack: o => ({ f: cl(o.bf === undefined ? 1 : +o.bf, 0, 2), g: +o.bg || 0 }),
  ctl: (t, m) => m ? [['左右に うごかす', '玉の場所を きめる'], ['上へ はじく', '投げる'], ['はじく道を まげる', 'カーブ']] : [['マウス', '左右で場所、上へはじいて 投げる'], ['スペース', '向き→強さを とめて 投げる', 'A'], ['A / D', '場所を うごかす']], pad: () => ['none', null, null] });
})();
