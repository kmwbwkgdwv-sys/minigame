/* fish.js — わいわい釣り大会。さん橋から なげて、アタリに合わせて、引き合って 釣りあげる。大きさ(cm)の合計で勝負
 *
 *  a.st: 0=あるく 1=ふりかぶり(押しているあいだ) 2=とんでいる 3=ウキが水の上 4=引き合い 5=釣れた！ 6=しょんぼり
 *  魚(W.f[i]) = [何代目, 場面, だれの, はじまり, 食いつく時刻, つつく回数]  場面: 0=およぐ 1=ウキへ よってくる 2=かかった 3=いない
 *  魚の種類・大きさ・道すじは 番号と代から計算するので、どの端末でも同じになる
 */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Kit: K } = TW, NO = TW.NOIN, PI = Math.PI, cl = U.clamp, FS = TW.Fish = {};
const NF = 13, PX = 10.2, WX = 11.2, WZ = [-14.5, -1.9], WY = -.62, R0 = 1.35;
/* 魚: [名前, 形, 小さいcm, 大きいcm, 出やすさ, 力(0〜1), 色, 色2, 点の倍] */
const M = FS.MAPS = [
  { n: 'いなかの池', th: 'meadow', wt: ['#3f8fc0', '#6fb8d8'], L: [['メダカ', 'f', 3, 6, 2, 0, '#ffb35c', '#ffe0a8'], ['フナ', 'f', 14, 30, 5, .16, '#8f9a7a', '#d8d8b8'], ['ザリガニ', 'k', 8, 16, 2, .08, '#e5482a', '#ff9a6a'], ['コイ', 'f', 40, 82, 4, .42, '#6a6a5a', '#c8b88a'], ['ナマズ', 'n', 45, 96, 3, .55, '#4a4a5a', '#9a9aa8'], ['にしきごい', 'f', 50, 88, 1.3, .5, '#ffffff', '#ff5a3a', 1.5], ['長ぐつ', 'b', 0, 0, 1.2, .1, '#5a6a4a', '#8a9a6a'], ['池のぬし', 'n', 150, 198, .5, .86, '#2f2f42', '#7a7a92']] },
  { n: '港のさん橋', th: 'beach', wt: ['#1f7fc4', '#49a8e0'], L: [['アジ', 'f', 14, 32, 5, .12, '#7fa8c8', '#f4f4e8'], ['サバ', 'f', 26, 48, 4, .26, '#3a7aa8', '#e8f0f4'], ['タイ', 'f', 36, 82, 3.4, .45, '#ff7a6a', '#ffd8cc'], ['ヒラメ', 'h', 40, 92, 2.4, .48, '#a88a5a', '#d8bc88'], ['タコ', 't', 30, 66, 2, .4, '#e5583a', '#ff9a7a'], ['空きかん', 'c', 0, 0, 1.2, .05, '#c8ccd8', '#e5352d'], ['宝箱', 'x', 100, 100, .5, .5, '#a8693e', '#ffc93a'], ['マグロ', 'f', 150, 265, .8, .9, '#2a4a7a', '#dfe8f4']] },
  { n: '氷の湖', th: 'snow', wt: ['#2a6fa8', '#5aa0d0'], L: [['ワカサギ', 'f', 7, 14, 4, .02, '#c8dce8', '#ffffff'], ['ニジマス', 'f', 24, 52, 5, .24, '#8fae9a', '#ffb0a8'], ['カニ', 'k', 30, 62, 2.4, .34, '#e5583a', '#ffc0a0'], ['サケ', 'f', 58, 96, 3, .52, '#c86a5a', '#e8d8c8'], ['きれいな氷', 'i', 0, 0, 1, .1, '#a9e2ff', '#ffffff'], ['イトウ', 'f', 100, 172, .9, .82, '#8a7a5a', '#e0c890']] },
  { n: '南の海', th: 'beach', wt: ['#18a8c0', '#5fdcd8'], L: [['クマノミ', 'f', 7, 13, 4, .02, '#ff8a2e', '#ffffff'], ['チョウチョウウオ', 'f', 14, 24, 4, .1, '#ffd23f', '#3a3a4a'], ['エイ', 'e', 70, 155, 2.6, .58, '#5a6a9a', '#e8ecf8'], ['ナポレオンフィッシュ', 'f', 80, 178, 2, .7, '#2f9a9a', '#8fe0c8'], ['ウツボ', 'n', 60, 120, 2, .56, '#c89a2e', '#5a3a1e'], ['やしの実', 'o', 0, 0, 1.2, .05, '#8a5a3c', '#b98a5a'], ['カジキ', 'j', 180, 330, .7, .94, '#2a4a9a', '#dfe8ff']] },
  { n: '縁日の夜の池', th: 'matsuri', wt: ['#2a3a80', '#4a62b8'], L: [['金魚', 'f', 5, 12, 5, .02, '#ff4a2e', '#ffc0a0'], ['出目金', 'f', 8, 18, 3, .08, '#2f2838', '#6a5a7a'], ['ウナギ', 'n', 50, 100, 3, .52, '#3a3a4a', '#d8d0b8'], ['水ふうせん', 'o', 0, 0, 1.2, .02, '#ff7ab0', '#ffffff'], ['ちょうちんアンコウ', 'a', 60, 125, 2, .6, '#5a3a5a', '#ffd23f'], ['黄金のコイ', 'f', 60, 92, 1, .56, '#ffc21a', '#fff0b0', 2], ['おばけくらげ', 't', 100, 185, .8, .76, '#b8a8ff', '#e8e0ff']] },
  { n: 'おかしの海', th: 'candy', wt: ['#ff8ab8', '#ffb8d4'], L: [['グミうお', 'f', 10, 22, 4, .06, '#6fe0b0', '#c8ffe4'], ['たいやき', 'f', 20, 36, 5, .18, '#d8944a', '#f0c080'], ['ドーナツ', 'd', 12, 24, 3, .1, '#e0a860', '#ff7ab0'], ['ソーダざめ', 'j', 80, 160, 2, .66, '#6fc7ff', '#e8f8ff'], ['あめの つつみ紙', 'c', 0, 0, 1, .02, '#ff7ab0', '#fff0b0'], ['ケーキくじら', 'w', 190, 320, .8, .9, '#fff1da', '#ff8ab8']] },
  { n: 'マグマの池', th: 'lava', wt: ['#e0521c', '#ffb02e'], hot: 1, L: [['ひのこ魚', 'f', 10, 24, 5, .1, '#ffb02e', '#fff0a0'], ['ようがんガニ', 'k', 30, 64, 3, .36, '#5a3a3a', '#ff7a2a'], ['マグマナマズ', 'n', 60, 125, 3, .6, '#4a2a2a', '#ff8a2e'], ['ほのおエイ', 'e', 80, 165, 2, .68, '#c83a1e', '#ffd23f'], ['こげた石', 'o', 0, 0, 1, .1, '#4a3c48', '#6a5a68'], ['火の竜', 'n', 220, 390, .7, .95, '#a82a1e', '#ffc21a']] },
  { n: '星の海', th: 'space', wt: ['#2a2a78', '#5a4ab8'], L: [['ほし魚', 's', 8, 20, 5, .06, '#ffd23f', '#fff6c0'], ['ながれ星', 's', 30, 70, 3, .36, '#8fe0ff', '#ffffff'], ['うちゅうウナギ', 'n', 60, 125, 2.6, .56, '#4be0c0', '#d0fff0'], ['ネジ', 'c', 0, 0, 1, .04, '#a8b0c8', '#6a7390'], ['UFO', 'u', 100, 180, 1.4, .74, '#c8d0e8', '#6affc0', 1.2], ['ぎんがクジラ', 'w', 240, 460, .6, .96, '#3a3a9a', '#b8a8ff']] }
];
const SPD = [.9, .55];

class Fish extends TW.Game {
  init() {
    const o = this.cfg.opt || {}; this.dur = [60, 100, 150][o.t === undefined ? 1 : +o.t] || 100; this.map = M[this.mp] || M[0]; this.bnd = null; this.snap = 8; this.env = K.env(this.map.th); const sd = this.sd = this.cfg.seed % 9973; this.kinds = this.map.L; this.kw = this.kinds.reduce((a, q) => a + q[4], 0);
    this.W.f = []; for (let i = 0; i < NF; i++) this.W.f.push([0, i < NF - 3 ? 0 : 3, 0, i < NF - 3 ? 0 : this.dur - 32, 0, 0]); this.fp = Array.from({ length: NF }, () => ({ x: 0, z: -8, a: 0, on: 0, g: -1 }));
    this.slots.forEach((s, k) => { const a = this.A[s]; Object.assign(a, { x: (k - (this.slots.length - 1) / 2) * 4.4, z: .55, y: 0, dir: PI, st: 0, tm: 0, pw: 0, an: 0, bx: 0, bz: 0, d: 0, T: 0, fi: -1, wl: 0, rt: 0, sl: 0, lx: 0, ct: null, n: 0, bg: 0, ax: 0 }); a.vdir = PI; }); void sd; this.big = null; this.build();
  }
  foc() { return this.A[this.me] && ((this.cfg.pl[this.me] && !this.cfg.pl[this.me].b) || !this.onl) ? this.A[this.me] : this.A[this.slots[0]]; }
  hr(i, g, k) { return U.hash(i * 13.7 + g * 3.1 + k * 7.77, this.sd + k * .37); }
  /* i番の魚(g代目)の 種類と大きさ。さいごの30秒は 大物が ふえる */
  info(i, g) { const c = this.fc || (this.fc = {}), key = i + '_' + g; if (c[key]) return c[key]; const late = i >= NF - 3; let q = this.hr(i, g, 1) * (this.kw * (late ? .45 : 1)), k = 0; const L = late ? [...this.kinds].sort((a, b) => b[3] - a[3]) : this.kinds; for (; k < L.length - 1; k++) { q -= L[k][4]; if (q < 0) break; } const d = L[k], u = this.hr(i, g, 2), cm = Math.round(d[2] + (d[3] - d[2]) * u * (late ? 1 : .55 + u * .45)); return (c[key] = { d, k: this.kinds.indexOf(d), n: d[0], sh: d[1], cm, pw: d[5] * (.82 + .36 * u), pt: Math.round(cm * (d[8] || 1)), len: cl(.42 + Math.sqrt(cm) * .125, .42, 2.9), gold: (d[8] || 1) >= 1.5, ph: this.hr(i, g, 3) * 60, ax: 3 + this.hr(i, g, 4) * 7.4, az: 2 + this.hr(i, g, 5) * 3.6, cx: (this.hr(i, g, 6) - .5) * 8, cz: -8.4 + (this.hr(i, g, 7) - .5) * 5, w: (.13 + this.hr(i, g, 8) * .16) * (cm > 120 ? .7 : 1) }); }
  /* およぐ道すじ */
  path(i, g, t) { const f = this.info(i, g), u = (t + f.ph) * f.w; return [cl(f.cx + Math.sin(u * 1.9 + f.ph) * f.ax, -WX + .8, WX - .8), cl(f.cz + Math.sin(u * 2.7 + f.ph * 1.7) * f.az, WZ[0] + .8, WZ[1] - 1.2)]; }
  win(f) { return 1.02 - f.pw * .34; }

  /* ---------- 1人の動き ---------- */
  step(a, inp, h, live) {
    const t = this.simT, W = this.W; a.tm += h; if (!live) inp = NO; a.wz = a.kz = 0;
    if (a.st === 0) { this.walk(a, Object.assign({}, inp, { y: 0 }), h, 4.4, 14); a.x = cl(a.x, -PX, PX); a.z = .55; this.apart(a, .5); a.x = cl(a.x, -PX, PX); a.z = .55; if (Math.abs(inp.x) < .2) a.dir = U.angDamp(a.dir, PI, 9, h); if (inp.ap && live) { a.st = 1; a.tm = 0; a.pw = 0; a.an = 0; } return; }
    a.wx = U.damp(a.wx, 0, 14, h); a.vx = a.wx; a.vz = 0;
    if (a.st === 1) { /* 押しているあいだ マトが 前へのびて もどる */ const u = a.tm * .72 % 2; a.pw = u < 1 ? u : 2 - u; a.an = U.damp(a.an, -inp.x * .62, 6, h); a.dir = U.angDamp(a.dir, PI + a.an, 12, h); if (!inp.a || a.tm > 6) { const p = this.aimP(a); a.bx = p[0]; a.bz = p[1]; a.st = 2; a.tm = 0; this.emit(a.s, 'ca', U.q(a.bx), U.q(a.bz)); } return; }
    if (a.st === 2) { if (a.tm > .62) { a.st = 3; a.tm = 0; a.fi = -1; this.emit(a.s, 'pl'); } return; }
    if (a.st === 3) {
      a.mvT = Math.abs(inp.x) > .5 ? (a.mvT || 0) + h : 0; if (a.mvT > .28) { a.mvT = 0; a.st = 0; a.tm = 0; a.fi = -1; this.emit(a.s, 'rl'); return; } /* 糸を出したまま 歩こうとしたら もどして歩く */
      const i = W.f.findIndex(f => f[1] === 1 && f[2] === a.s); if (i >= 0) { const f = W.f[i], F = this.info(i, f[0]), tb = f[4]; a.fi = i; if (t > tb + this.win(F)) { if (a.mi !== f[3]) { a.mi = f[3]; this.emit(a.s, 'ms', i, 0); } } else if (inp.ap) { if (t >= tb - .04) { a.st = 4; a.tm = 0; a.d = Math.max(1.6, Math.hypot(a.bx - a.x, a.bz - a.z)); a.d0 = a.d; a.T = .32; a.sl = 0; a.wl = 0; a.rt = .9 + Math.random() * 1.2; a.lx = 0; a.fi = i; a.lv = Math.random() < .5 ? 1 : -1; this.emit(a.s, 'hk', i); } else if (t > f[3] + .3 && a.mi !== f[3]) { a.mi = f[3]; this.emit(a.s, 'ms', i, 1); } } }
      else { a.fi = -1; if (inp.ap && a.tm > .4) { a.st = 0; a.tm = 0; this.emit(a.s, 'rl'); } else if (a.tm > 14 && this.isMe(a.s) !== true) { a.st = 0; this.emit(a.s, 'rl'); } } return;
    }
    if (a.st === 4) { this.fight(a, inp, h); return; }
    if (a.st === 5 && a.tm > 1.55) { a.st = 0; a.tm = 0; a.ct = null; } if (a.st === 6 && a.tm > 1.1) { a.st = 0; a.tm = 0; }
  }
  aimP(a) { const r = 1.9 + a.pw * 11.2, dx = Math.sin(PI + a.an), dz = Math.cos(PI + a.an); return [cl(a.x + dx * r, -WX + .4, WX - .4), cl(a.z + dz * r, WZ[0] + .5, WZ[1] - .3)]; }
  /* 引き合い: 押す=まく。魚があばれているときに まくと 糸がはりつめる。はりすぎると 切れる・ゆるめすぎると にげる */
  fight(a, inp, h) {
    const f = this.W.f[a.fi], F = this.info(a.fi, f ? f[0] : 0), p = F.pw * Math.max(.28, 1 - a.tm * .06) /* だんだん つかれる */, rl = !!inp.a, tr = f && f[1] === 2 && f[2] !== a.s; if (!f || tr) { a.st = 6; a.tm = 0; return; }
    a.rt -= h; if (a.rt <= 0) { a.wl = a.wl ? 0 : 1; a.rt = a.wl ? .5 + Math.random() * (.4 + p * .95) : 1.1 + Math.random() * (2 - p); if (a.wl) { a.lv = Math.random() < .5 ? 1 : -1; this.emit(a.s, 'rn'); } }
    a.lx = cl(a.lx + a.lv * (a.wl ? 1.5 + p * 1.6 : .35) * h, -2.6, 2.6); if (Math.abs(a.lx) > 2.5) a.lv *= -1; const op = inp.x * a.lv < -.35 ? 1 : 0; /* 反対がわへ さおを たおすと 楽に まける */ a.op = op;
    a.T = cl(a.T + (rl ? (.2 + p * .36 + (a.wl ? .62 + p * .55 : 0)) * (op ? .62 : 1) : -(a.wl ? .42 : .8)) * h, 0, 1.02); a.d += ((rl ? -(4 - p * 2.1) * (a.wl ? .25 : 1) * (op ? 1.25 : 1) : 0) + (a.wl ? .5 + p * 1.9 : .12)) * h; a.d = Math.min(a.d, a.d0 + 3); a.sl = a.T < .03 ? a.sl + h : 0; a.rl = rl;
    if (a.T >= 1) { this.emit(a.s, 'br', a.fi, 0); a.st = 6; a.tm = 0; return; } if (a.sl > 2.1) { this.emit(a.s, 'br', a.fi, 1); a.st = 6; a.tm = 0; return; }
    if (a.d < R0) { a.st = 5; a.tm = 0; this.emit(a.s, 'ct', a.fi, f[0]); }
  }
  /* 引き合いのときの 魚の場所 */
  fpos(a) { const dx = a.bx - a.x, dz = a.bz - a.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, k = cl(a.d / (a.d0 || l), 0, 1.3); return [cl(a.x + ux * a.d - uz * a.lx * k, -WX + .4, WX - .4), Math.min(-1.1, a.z + uz * a.d + ux * a.lx * k)]; }
  near(s) { return this.isMe(s) || (this.demo && s === 0); }

  /* ---------- 出来事 ---------- */
  on_ca(s, [x, z]) { const a = this.A[s]; a.bx = x; a.bz = z; if (!a.mine) { a.st = 2; a.tm = 0; } A.play(this.near(s) ? 'whoosh' : 'hop'); } on_pl(s) { const a = this.A[s]; FX.splash(a.bx, WY, a.bz, this.map.hot ? '#ffb02e' : '#d8f4ff'); if (this.near(s)) A.play('plop'); } on_rl(s) { if (this.near(s)) A.play('back'); }
  on_hk(s, [i]) { const a = this.A[s], f = this.W.f[i]; if (this.host && f && f[1] === 1 && f[2] === s) { f[1] = 2; f[3] = U.q(this.simT); } FX.splash(a.bx, WY, a.bz); if (!this.near(s)) FX.pop(a.x, 2.5, a.z, 'かかった！', this.col(s), .9); else { A.play('big'); H.vib(60); H.banner('かかった！ 押して まこう', 'good sub', 1100); } }
  on_ms(s, [i, e]) { const f = this.W.f[i]; if (this.host && f && f[1] === 1 && f[2] === s) { f[1] = 0; f[2] = 0; f[5] = U.q(this.simT + 2.6); } if (this.near(s)) { A.play('ng'); H.banner(e ? 'はやすぎ！ ウキが しずんでから' : 'にげられた… しずんだら すぐ押そう', 'sub bad', 1300); } }
  on_rn(s) { const a = this.A[s]; if (this.near(s)) { A.play('splash'); H.vib(30); } const p = this.fpos(a); FX.splash(p[0], WY, p[1]); }
  on_br(s, [i, e]) { const f = this.W.f[i], a = this.A[s]; if (this.host && f && f[1] === 2 && f[2] === s) this.W.f[i] = [f[0] + 1, 3, 0, U.q(this.simT + 2.2), 0, 0]; if (!a.mine) { a.st = 6; a.tm = 0; } if (!this.near(s)) FX.pop(a.x, 2.5, a.z, e ? 'にげた…' : 'プツン！', '#cfd6e8', .9); else { A.play(e ? 'drop' : 'crack'); H.vib(80); H.banner(e ? 'ゆるめすぎて にげられた' : '糸が 切れた！ 赤くなったら はなそう', 'sub bad', 1500); } }
  on_ct(s, [i, g]) {
    const a = this.A[s], f = this.W.f[i], F = this.info(i, g); a.ct = F; a.n++; if (F.cm > a.bg) { a.bg = F.cm; a.bn = F.n; } if (!a.mine) { a.st = 5; a.tm = 0; } if (this.host) { this.add(s, F.pt); if (f && f[0] === g) this.W.f[i] = [g + 1, 3, 0, U.q(this.simT + (i >= NF - 3 ? 1.2 : 2.4)), 0, 0]; }
    const big = F.cm >= 90, me = this.near(s); FX.splash(a.x, WY, -1.6); if (F.cm === 0) { if (me) { A.play('lose'); this.say(F.n, 'ハズレ…', 0); } else FX.pop(a.x, 2.6, a.z, F.n, '#cfd6e8', .9); return; }
    if (!me) FX.pop(a.x, 2.7, a.z, F.n + ' ' + F.cm + 'cm', this.col(s), big ? 1.2 : .9); FX.confetti(a.x, 2, a.z, big ? 40 : 10, 1.6, 6); if (me) { A.play(big ? 'fan' : 'win1'); H.vib(big ? [60, 40, 90] : 40); this.say(F.n, F.cm + 'cm' + (F.pt !== F.cm ? '<small>' + F.pt + '点</small>' : ''), big ? 2 : 1); } else if (big) { A.play('cheer'); H.log(this.nm(s) + ' が ' + F.n + ' ' + F.cm + 'cm！', this.col(s)); }
    if (!this.big || F.cm > this.big[1]) this.big = [s, F.cm, F.n];
  }
  /* ---------- 魚をうごかす(リーダー) ---------- */
  hostStep(h) {
    const W = this.W, t = this.simT, late = t > this.dur - 30; for (let i = 0; i < NF; i++) { const f = W.f[i]; if (f[1] === 3 && t > f[3]) { f[1] = 0; f[5] = U.q(t + 1.5); } if (f[1] === 1) { const a = this.A[f[2]]; if (a && a.st === 4 && a.fi === i) { f[1] = 2; f[3] = U.q(t); } else if (!a || a.st !== 3 || t > f[4] + 2.2) { f[1] = 0; f[2] = 0; f[5] = U.q(t + 2); } } if (f[1] === 2) { const a = this.A[f[2]]; if ((!a || a.st !== 4) && t > f[3] + 1.4) { W.f[i] = [f[0] + 1, 3, 0, U.q(t + 1), 0, 0]; } } }
    this.ht = (this.ht || 0) - h; if (this.ht > 0) return; this.ht = .25; for (const s of this.slots) { const a = this.A[s]; if (a.st !== 3 || a.tm < .5 || W.f.some(f => f[1] === 1 && f[2] === s)) continue; let b = -1, bs = 1e9; for (let i = 0; i < NF; i++) { const f = W.f[i]; if (f[1] !== 0 || t < f[5]) continue; const p = this.path(i, f[0], t), d = Math.hypot(p[0] - a.bx, p[1] - a.bz); if (d < 4.6 && d + this.hr(i, f[0], 9) < bs) { bs = d; b = i; } } if (b < 0 || Math.random() > (late ? .75 : .55)) continue;
      const f = W.f[b], F = this.info(b, f[0]), ta = .6 + bs / 3.4, nb = Math.floor(Math.random() * 3.2), tb = t + ta + .45 + nb * .62 + Math.random() * .5; f[1] = 1; f[2] = s; f[3] = U.q(t); f[4] = U.q(tb); f[5] = nb; void F; }
  }
  local(h, live) { const t = this.simT; for (let i = 0; i < NF; i++) { const f = this.W.f[i], q = this.fp[i]; if (!f) continue; if (f[1] === 3) { q.on = 0; continue; } const F = this.info(i, f[0]); let p, k = 1.5; if (f[1] === 1) { const a = this.A[f[2]], u = t - f[3], dx = q.x - a.bx, dz = q.z - a.bz, l = Math.hypot(dx, dz) || 1; let r = F.len * .5 + .12; if (t < f[4] && f[5]) { /* つんつん */ const n = (f[4] - .4 - t) / .62; if (n > 0 && n < f[5]) { r += .3 * Math.abs(Math.sin(n * PI)); if (Math.floor(n) !== q.nb) { q.nb = Math.floor(n); if (this.near(f[2])) A.play('tick'); a.nd = .22; } } } else if (t >= f[4]) { r = .06; if (q.bt !== f[4]) { q.bt = f[4]; a.nd = 1; if (this.near(f[2])) { A.play('bite'); H.vib(50); } } } p = [a.bx + dx / l * r, a.bz + dz / l * r]; k = u < .3 ? 1.5 : 4.2; } else if (f[1] === 2) { p = this.fpos(this.A[f[2]]); k = 9; } else p = this.path(i, f[0], t); if (!q.on || q.g !== f[0]) { q.g = f[0]; q.on = .01; q.x = p[0]; q.z = p[1]; } q.on = Math.min(1, q.on + h * 1.2); const x0 = q.x, z0 = q.z; q.x = U.damp(q.x, p[0], k, h); q.z = U.damp(q.z, p[1], k, h); const vx = q.x - x0, vz = q.z - z0; if (Math.hypot(vx, vz) > .002) q.a = U.angDamp(q.a, Math.atan2(vx, vz), 5, h); }
    for (const s of this.slots) { const a = this.A[s]; if (!a.mine) a.tm += h; if (a.nd > 0) a.nd = Math.max(0, a.nd - h * (a.nd > .5 ? .9 : 2)); } if (live && !this.lt && t > this.dur - 30) { this.lt = 1; if (t < this.dur - 28) { H.banner('のこり30秒！ 大物が ふえるぞ', 'good', 1900); A.play('fan'); } } }
  timeUp() { const w = this.big; this.finish(null, w ? 'いちばんの大物: ' + this.nm(w[0]) + 'の ' + w[2] + ' ' + w[1] + 'cm' : 'だれも 釣れなかった！'); }
  scText(s) { return this.W.sc[s]; }
  scSub(s) { const a = this.A[s]; return a.n ? a.n + 'ひき' : ''; }

  /* ---------- CPU ---------- */
  bot(a, b, h) {
    const t = this.simT, lv = this.demo ? 2 : this.lv; if (b.st !== a.st) { b.st = a.st; b.t0 = t; b.r = Math.random(); b.go = 0; b.hd = false; }
    if (a.st === 0) { if (b.tg === undefined || b.r2 !== b.t0) { b.r2 = b.t0; /* ねらう魚: 大きいほうが 好き(強いCPUほど) */ let bs = -1e9; b.tg = -1; for (let i = 0; i < NF; i++) { const f = this.W.f[i]; if (f[1] !== 0) continue; const F = this.info(i, f[0]), p = this.path(i, f[0], t + 2.2), v = Math.min(F.len, 2) * [.6, 1.6, 2.4][lv] - Math.abs(p[0] - a.x) * .16 + Math.random() * [3, 1.6, .8][lv] - (F.pw > [.5, .75, 1][lv] ? 3 : 0); if (v > bs) { bs = v; b.tg = i; } } b.wt = t + U.rr(.2, [1.6, .9, .4][lv]); } const f = this.W.f[b.tg]; if (!f) return {}; const p = this.path(b.tg, f[0], t + 2), dx = p[0] - a.x; if (Math.abs(dx) > 5.2) return { x: Math.sign(dx) }; if (t < b.wt) return {}; b.p = p; return { ap: true, a: true }; }
    if (a.st === 1) { const p = b.p || [a.x, -7], dx = p[0] - a.x, dz = p[1] - a.z, an = cl(-Math.atan2(dx, -dz), -.62, .62), r = Math.hypot(dx, dz), w = cl((r - 1.9) / 11.2, 0, 1) + (b.r - .5) * [.3, .16, .07][lv]; const o = { a: true, x: cl(-an / .62, -1, 1) }; if (a.tm > .3 && Math.abs(a.pw - cl(w, .05, .97)) < .04) o.a = false; return o; }
    if (a.st === 3) { const i = this.W.f.findIndex(f => f[1] === 1 && f[2] === a.s); if (i >= 0) { const f = this.W.f[i]; if (b.fk !== f[3]) { b.fk = f[3]; b.er = Math.random() < [.3, .12, .03][lv]; b.dl = U.rr(.16, [.8, .5, .34][lv]); } if (b.er && t > f[4] - .5 && t < f[4] - .1 && f[5] > 0) { b.er = false; return { ap: true }; } if (t > f[4] + b.dl) return { ap: true }; return {}; } return a.tm > U.lerp(6, 11, b.r) ? { ap: true } : {}; }
    if (a.st === 4) { if (t > (b.nx || 0)) { b.nx = t + U.rr(.08, [.34, .2, .1][lv]); const lim = [.86, .8, .82][lv]; b.hd = a.wl ? a.T < [.62, .42, .3][lv] : a.T < (b.hd ? lim : lim - .3); } return { a: b.hd, x: lv > 0 && a.wl ? -a.lv : 0 }; } return {};
  }
  /* ---------- 通信 ---------- */
  packX(a) { return [a.st, Math.round(a.pw * 100), Math.round(a.an * 100), a.bx, a.bz, U.q(a.d), U.q(a.lx), Math.round(a.T * 100) | (a.wl ? 256 : 0), a.fi, a.n, U.q(a.d0 || 1)]; }
  unpackX(a, r, i) { const s = r[i]; if (s !== a.st) { if (!(a.st === 5 && s === 0 && a.tm < 1.6)) { a.st = s; a.tm = 0; } } a.pw = r[i + 1] / 100; a.an = r[i + 2] / 100; a.bx = r[i + 3]; a.bz = r[i + 4]; a.d = r[i + 5]; a.lx = r[i + 6]; a.T = (r[i + 7] & 255) / 100; a.wl = r[i + 7] & 256 ? 1 : 0; a.fi = r[i + 8]; a.n = r[i + 9]; a.d0 = r[i + 10]; }
  adopt(a) { a.st = 0; a.tm = 0; a.wx = 0; a.lv = 1; a.rt = 1; a.sl = 0; }
}
TW.FishG = Fish; FS.K = { NF, PX, WX, WZ, WY };
const sg = (o, k, d, L2) => '<div class="seg" data-o="' + k + '">' + L2.map((t, i) => '<button data-v="' + i + '" class="' + ((o[k] === undefined ? d : o[k]) === String(i) ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
TW.def({ id: 'fish', n: 'わいわい釣り大会', sub: '引き合って 大物を釣りあげろ', cols: ['#2aa3d6', '#ffffff'], orient: 'land', dur: 100, bgm: 'matsuri', mapd: M, mapL: 'つり場', cls: Fish, score: v => v + 'cm', smooth: false,
  opts: o => { if (!o.ti || !'012'.includes(o.ti)) o.ti = '1'; return '<span>時間</span>' + sg(o, 'ti', '1', ['1分', '1分40秒', '2分半']); }, inf: o => '<em>' + ['1分', '1分40秒', '2分半'][o.ti === undefined ? 1 : +o.ti] + '</em>', cupOpt: () => ({ ti: '0' }), pack: o => ({ t: cl(o.ti === undefined ? 1 : +o.ti, 0, 2) }),
  ctl: (t, m) => [[m ? 'スティック' : 'A / D', 'あるく・なげる向き'], [m ? 'A' : 'スペース', 'なげる・あわせる・まく', 'A']], pad: () => ['stick', 'なげる', null] });
})();
