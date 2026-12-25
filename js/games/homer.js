/* homer.js — かっとばせホームラン。4人が ならんで、同じ球を 同時に打つ
 *
 *  球の順番・速さ・コースは 全員おなじ(cfg.seed)。打ったかどうかは 打った人の端末が決めて、出来事(ht)で みんなに知らせる。
 *  単位: 1 = 2.5m。フェンスは 40(=100m)
 */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Kit: K } = TW, cl = U.clamp, PI = Math.PI, HR = TW.Homer = {};
const Z0 = 17, FN = 40, M1 = 2.5, LX = HR.LX = [[0], [-2.6, 2.6], [-4.8, 0, 4.8], [-7.2, -2.4, 2.4, 7.2]], WT = .16, WX = .55, GAP = 3.1, WU = 1.15;
/* 球の種類: T:とどくまでの秒 c:曲がり d:落ちる z:ジグザグ v:消える */
const KD = HR.KD = [{ n: 'ストレート', T: .98, col: '#ff5a4a' }, { n: 'はやい球', T: .68, col: '#ff9a2e' }, { n: 'ゆっくり球', T: 1.65, col: '#3f9ff2' }, { n: 'カーブ', T: 1.1, c: 1.5, col: '#5fc344' }, { n: 'フォーク', T: 1.0, d: 1, col: '#9a68ee' }, { n: 'ジグザグ球', T: 1.25, z: .7, col: '#ff7fae' }, { n: '消える球', T: 1.1, v: 1, col: '#6a6f8a' }];
const MAPS = HR.MAPS = [
  { n: '青空球場', th: 'meadow', k: [5, 3, 2, 1, 1, 0, 0] }, { n: 'さくら川原', th: 'sakura', k: [3, 2, 2, 4, 1, 0, 0] }, { n: '夏祭りナイター', th: 'matsuri', k: [3, 3, 1, 2, 2, 1, 0] }, { n: '雪の球場', th: 'snow', k: [2, 1, 5, 2, 1, 1, 0] }, { n: '海風スタジアム', th: 'beach', wd: 9, k: [4, 2, 2, 2, 1, 0, 0] }, { n: 'もみじ山球場', th: 'autumn', k: [2, 2, 1, 2, 4, 1, 0] }, { n: '砂漠の大球場', th: 'desert', k: [2, 5, 1, 1, 1, 0, 1] }, { n: '竹林の忍者場', th: 'bamboo', k: [2, 2, 1, 1, 1, 1, 4] }, { n: 'マグマスタジアム', th: 'lava', k: [1, 4, 1, 2, 3, 2, 1] }, { n: '月面ドーム', th: 'space', g: 1.35, k: [3, 2, 2, 2, 1, 1, 1] }, { n: 'おかし球場', th: 'candy', k: [1, 1, 2, 2, 1, 5, 1] }
];

class Homer extends TW.Game {
  init() {
    const o = this.cfg.opt || {}, M = this.map, n = this.slots.length; this.N = [8, 12, 16][o.n === undefined ? 1 : +o.n] || 12; this.hd = o.v === undefined ? 1 : +o.v; this.env = K.env(M.th); this.snap = 50; this.xmax = 0; const r = this.rnd; this.P = []; let t = 1.6, last = -1, tot = M.k.reduce((p, q) => p + q, 0);
    for (let i = 0; i < this.N; i++) { let k = 0; do { let v = r() * tot; k = 0; while (v >= M.k[k]) v -= M.k[k++]; } while (k === last && r() < .75); if (i < 2) k = i ? k === 6 || k === 5 ? 0 : k : 0; last = k; const T = KD[k].T * [1.22, 1, .84][this.hd] * (.94 + r() * .12), x = i === 0 ? 0 : Math.round((r() * 2 - 1) * 5) / 5 * .58; const p = { i, k, t0: t + WU, T, x, g: i >= 2 && r() < .16, s: r() < .5 ? -1 : 1 }; this.P.push(p); t = p.t0 + T + GAP; }
    this.dur = t + .3; const L = LX[n - 1]; this.slots.forEach((s, i) => { Object.assign(this.A[s], { lx: L[i], x: 0, y: 0, z: 0, dir: 0, ts: -9, hit: -1, kp: 0, hr: 0, st: 0, bl: null, best: 0, sc1: null, vx: 0 }); });
    /* 空の的 */ this.TG = [-29, -11, 9, 27].map((a, i) => ({ a: (a + r.range(-3, 3)) * PI / 180, r: FN + 5 + r() * 8, y: 9 + r() * 5, w: r() * 6, off: -99, i })); this.fw = []; this.build();
  }
  foc() { return this.A[this.me] && ((this.cfg.pl[this.me] && !this.cfg.pl[this.me].b) || !this.onl) ? this.A[this.me] : this.A[this.slots[0]]; }
  near(s) { return s === this.foc().s; }
  /* いまの球(とんでくる途中か、つぎに来る球) */
  cur() { const t = this.simT; for (const p of this.P) if (t < p.t0 + p.T + .34) return p; return null; }
  dbl(p) { return (p.g ? 2 : 1) * (p.i >= this.N - 3 ? 2 : 1); }
  tgA(q) { return q.a + Math.sin(this.simT * .35 + q.w) * .07; }
  /* 球の場所(打席のまん中を 0 とする) */
  pos(p, t) { const u = (t - p.t0) / p.T, q = KD[p.k], v = cl(u, 0, 1), s = Math.sin(v * PI); return { u, x: p.x * v + (q.c ? q.c * p.s * s * (1 - v * .3) : 0) + (q.z ? Math.sin(v * PI * 4) * q.z * (1 - v) * p.s : 0), y: 1.35 - v * .32 + s * (p.k === 2 ? 1.5 : .28) + (q.d ? .5 * s - (v > .7 ? (v - .7) * .7 : 0) : 0), z: -Z0 * (1 - u), a: q.v ? cl(Math.abs(v - .52) * 7 - 1.4, .06, 1) : 1 }; }

  /* ---------- 1人の動き ---------- */
  step(a, inp, h, live) {
    a.vx = U.damp(a.vx, live ? inp.x * 1.9 : 0, 18, h); a.x = cl(a.x + a.vx * h, -.66, .66); if (!live) return; const t = this.simT; if (inp.ap && t - a.ts > .42) { a.ts = t; this.emit(a.s, 'sw'); this.bat(a, t); }
    /* 見のがし */ const p = this.cur(); if (p && a.hit < p.i - 1) { for (const q of this.P) if (q.i > a.hit && q.i < p.i) { a.hit = q.i; a.st = 0; } }
  }
  bat(a, t) {
    const p = this.cur(); if (!p || a.hit >= p.i) return; const te = t - (p.t0 + p.T) + .015, xe = p.x - a.x; if (te < -.34) return; a.hit = p.i; if (Math.abs(te) > WT || Math.abs(xe) > WX) { a.st = 0; this.emit(a.s, 'ms', p.i, te < -WT ? 1 : te > WT ? 2 : 3); return; }
    const M = this.map, tq = Math.pow(Math.abs(te) / WT, 1.35), xq = Math.pow(Math.abs(xe) / WX, 1.35), pw = (1 - .8 * tq) * (1 - .72 * xq); let ph = te / WT * .84 + xe * .3; if (M.wd) ph += Math.sin(t * .3) * M.wd * .006; const m = Math.round((42 + 112 * Math.pow(pw, 1.25)) * (M.g || 1)), foul = Math.abs(ph) > .74, hr = !foul && m >= 100; let j = -1; if (hr) for (const q of this.TG) if (t - q.off > 7 && Math.abs(U.wrap(this.tgA(q) - ph)) < .085 && m / M1 > q.r - 2) j = q.i;
    a.st = hr ? a.st + 1 : 0; const pt = foul ? 0 : Math.round(((hr ? m + Math.min(5, a.st - 1) * 10 : m / 4) + (j >= 0 ? 60 : 0)) * this.dbl(p)); a.kp += pt; if (hr) a.hr++; if (!foul) a.best = Math.max(a.best, m); this.emit(a.s, 'ht', p.i, U.q(ph), m, foul ? 2 : hr ? 1 : 0, pt, j, Math.abs(te) < .04 && Math.abs(xe) < .16 ? 1 : 0);
  }

  /* ---------- 出来事 ---------- */
  on_sw(s) { const a = this.A[s]; if (!a.mine) a.ts = this.simT; if (this.near(s)) A.play('whoosh'); }
  on_ms(s, [i, w]) { const a = this.A[s]; if (!a.mine) a.st = 0; a.sc1 = ['から振り', '#c9c4e0', this.simT]; if (this.near(s)) { H.banner(w === 1 ? '早すぎた！' : w === 2 ? 'おそかった！' : '場所が ちがう！', 'bad sub', 900); } }
  on_ht(s, [i, ph, m, k, pt, j, ju]) {
    const a = this.A[s], me = this.near(s), p = this.P[i], x = a.lx + a.x, gd = p && p.g; a.bl = { x, ph, m, k, t: 0, T: k === 1 ? 2.15 : k ? 1.5 : 1.35 + m / 100, i, j, pt, h: k === 1 ? 13 + m * .05 : k ? 9 : m * .05, me, gd, dn: false }; if (!a.mine) { a.ts = this.simT - .02; a.st = k === 1 ? a.st + 1 : 0; }
    a.sc1 = [k === 1 ? m + 'm' : k ? 'ファウル' : m + 'm', k === 1 ? '#ffd23f' : '#ffffff', this.simT]; FX.hit(x, 1.05, -.1, k === 1 ? '#ffd23f' : '#ffffff'); if (ju) FX.add({ x, y: 1.05, z: -.1, life: .3, s0: 1, s1: 4.5, col: '#ffe14a', k: 3, add: 1 });
    if (me) { A.play('bat'); if (k === 1) { A.play('homer'); H.vib([30, 20, 60]); R.shake(.25); } else H.vib(25); if (ju) H.banner('ジャスト！', 'good', 700); else if (k === 2) H.banner('ファウル', 'bad sub', 800); } else A.at('bat', .25);
  }
  hostStep() { for (const s of this.slots) this.W.sc[s] = this.A[s].kp; }
  local(h, live) {
    const t = this.simT; for (const s of this.slots) { const a = this.A[s], b = a.bl; if (b) { b.t += h; if (b.j >= 0 && b.t > b.T * .82 && !b.tg) { b.tg = 1; const q = this.TG[b.j], an = this.tgA(q); q.off = t; const X = Math.sin(an) * q.r, Z = -Math.cos(an) * q.r; FX.firework(X, q.y, Z, '#ffd23f', 2.2, 30); if (b.me) { A.play('boom'); FX.pop(X, q.y + 2, Z, '的に命中！ +60', '#ffd23f', 1); } }
      if (b.t > b.T && !b.dn) { b.dn = true; const e = this.fly(b, 1); if (b.k === 1) { for (let i = 0; i < (b.me ? 3 : 1); i++) this.fw.push({ t: -i * .22, x: e[0] + U.rr(-6, 6), z: e[2] + U.rr(-3, 3), y: U.rr(7, 13), c: this.col(s) }); if (b.me) { H.banner((b.gd ? '金の球 ' : '') + (a.st > 1 ? a.st + '連続 ' : '') + 'ホームラン！ ' + b.m + 'm', 'good', 1400); { const e = this.fly(b, 1); FX.pop(e[0], e[1] + 5, e[2], '+' + b.pt, '#ffd23f', 1.5); } A.play('cheer'); } } else if (b.me && b.k === 0) { H.banner(b.m + 'm', 'sub', 900); FX.pop(e[0], e[1] + 2, e[2], '+' + b.pt, '#ffffff', 1.1); } } if (b.t > b.T + .9) a.bl = null; } }
    for (let i = this.fw.length - 1; i >= 0; i--) { const f = this.fw[i]; f.t += h; if (f.t > 0) { FX.firework(f.x, f.y, f.z, f.c, 1.8, 26); if (Math.random() < .5) A.at('cork', .5); this.fw.splice(i, 1); } }
    if (live) { const p = this.cur(); this.timerTxt = p ? (p.i + 1) + '/' + this.N : this.N + '/' + this.N; if (p) { const u = t - p.t0; if (u > -WU && this.wi !== p.i) { this.wi = p.i; if (p.g) { H.banner('金の球！ 点が2ばい', 'good', 1100); A.play('kira'); } else if (p.i === this.N - 3) { H.banner('ラスト3球！ 点が2ばい', 'good', 1300); A.play('gong'); } } if (u > 0 && this.li !== p.i) { this.li = p.i; A.play('pitch'); } } }
  }
  /* 打った球の場所 u=0〜1 */
  fly(b, u) { const r = b.m / M1 * (b.k === 0 ? Math.pow(u, .8) : Math.pow(u, .92)), y = b.k === 0 && b.m < 80 ? .3 + Math.abs(Math.sin(u * PI * 3)) * b.h * .5 * (1 - u) : 1 + 4 * b.h * u * (1 - u) * (1 + (1 - u) * .15) - u * .7; return [b.x + Math.sin(b.ph) * r, Math.max(.2, y), -Math.cos(b.ph) * r]; }
  timeUp() { let b = this.slots[0]; for (const s of this.slots) { this.W.sc[s] = this.A[s].kp; if (this.A[s].best > this.A[b].best) b = s; } this.finish(null, this.A[b].best ? 'いちばん 飛ばした人: ' + this.nm(b) + ' ' + this.A[b].best + 'm' : ''); }
  scSub(s) { const a = this.A[s]; return '⚾' + a.hr + '本'; }

  /* ---------- CPU ---------- */
  bot(a, b, h) {
    const p = this.cur(), t = this.simT; if (!p) return {}; if (b.i !== p.i) { b.i = p.i; const lv = this.demo ? 2 : this.lv, g = () => (Math.random() + Math.random() + Math.random() - 1.5) / .87, d = 1 + (KD[p.k].v || KD[p.k].z ? .5 : KD[p.k].c || KD[p.k].d ? .3 : p.k === 1 ? .35 : 0); b.te = g() * [.1, .07, .046][lv] * d; b.x = cl(p.x + g() * [.24, .16, .1][lv] * d, -.66, .66); b.s = false; }
    const o = { x: cl((b.x - a.x) * 9, -1, 1), y: 0 }; if (t < p.t0 - .1) o.x *= .25; if (!b.s && t >= p.t0 + p.T + b.te) { b.s = true; o.ap = true; } return o;
  }
  packX(a) { return [a.kp, a.hr, a.best, a.hit]; }
  unpackX(a, r, i) { a.kp = r[i]; a.hr = r[i + 1]; a.best = r[i + 2]; a.hit = r[i + 3]; }
}
TW.HomerG = Homer; HR.K = { Z0, FN, M1, WT, WX, WU, GAP };
const sg = (o, k, d, L2) => '<div class="seg" data-o="' + k + '">' + L2.map((t, i) => '<button data-v="' + i + '" class="' + ((o[k] === undefined ? d : o[k]) === String(i) ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
TW.def({ id: 'homer', n: 'かっとばせホームラン', sub: '同じ球を 4人で 打ちくらべ', cols: ['#2f7fd0', '#5fc344'], orient: 'land', dur: 70, bgm: 'action', mapd: MAPS, mapL: '球場', cls: Homer, score: v => v + '点',
  opts: o => { if (!o.hn || !'012'.includes(o.hn)) o.hn = '1'; if (!o.hv || !'012'.includes(o.hv)) o.hv = '1'; return '<span>球の数</span>' + sg(o, 'hn', '1', ['8球', '12球', '16球']) + '<span>球の速さ</span>' + sg(o, 'hv', '1', ['ゆっくり', 'ふつう', 'はやい']); }, inf: o => '<em>' + ['8球', '12球', '16球'][o.hn === undefined ? 1 : +o.hn] + '</em>' + (o.hv && o.hv !== '1' ? '<em>球 ' + ['ゆっくり', '', 'はやい'][+o.hv] + '</em>' : ''), cupOpt: () => ({ hn: '0', hv: '1' }), pack: o => ({ n: cl(o.hn === undefined ? 1 : +o.hn, 0, 2), v: cl(o.hv === undefined ? 1 : +o.hv, 0, 2) }),
  ctl: (t, m) => [[m ? 'スティック 左右' : 'A / D', '丸を 球に あわせる'], [m ? 'A' : 'スペース', 'バットを ふる', 'A']], pad: () => ['stick', 'スイング', null] });
})();
