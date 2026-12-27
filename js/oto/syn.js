/* syn.js — 音ゲーの曲を 1本の音の波に する(シンセサイザー)
 *
 *  音声ファイルは 使わない。楽器の音を 1つずつ 計算で作り、重ねて、ひびき(リバーブ)と 音量を ととのえる。
 *  先に 全部 作ってから 鳴らすので、画面の動きが 重い時でも 曲は とぎれず、音符と ずれない。
 *  Lib は 画面を さわらない(別の作業場=Worker の中でも、そのまま 動く)。
 *
 *  曲 = { len:秒, tr:[{ i:楽器, tg:めざす大きさ(dB), p:左右(-1〜1), r:ひびき, d:やまびこ, sc:キックで へこむ量, o:楽器への注文, ev:[[時刻, 長さ, 音の高さ(MIDI), 強さ]…] }…], bt:1拍の秒, br:1小節の秒, lv:音圧 }
 *  楽器によって 音の大きさは ばらばらなので、パートごとに 大きさを はかって、めざす大きさに そろえてから 重ねる(メロディーが うもれない) */
(function () {
'use strict';
const TW = window.TW;
/* この関数の 中身だけで 動くこと(文字にして Worker へ わたす) */
function Lib() {
  const TAU = Math.PI * 2, mtof = m => 440 * Math.pow(2, (m - 69) / 12), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  let SR = 44100, seed = 1; const rnd = () => { seed = (seed * 1664525 + 1013904223) | 0; return seed / 2147483648; }; /* -1〜1 */
  const buf = s => new Float32Array(Math.max(8, Math.ceil(s * SR)));
  /* ノコギリ波の 角の ギザギザ(耳ざわりな音)を 消す */
  const blep = (p, d) => { if (p < d) { p /= d; return p + p - p * p - 1; } if (p > 1 - d) { p = (p - 1) / d; return p * p + p + p + 1; } return 0; };
  /* 音の形: 立ち上がり a・へり d・のこり s・消える r。n=鳴っている長さ */
  const env = (o, a, d, s, len, r) => { const A = Math.max(1, a * SR | 0), D = Math.max(1, d * SR), R = Math.max(1, r * SR | 0), N = len * SR | 0; let g0 = 0; for (let i = 0; i < o.length; i++) { let g; if (i < N) { g = i < A ? i / A : s + (1 - s) * Math.exp(-(i - A) / D); g0 = g; } else { const k = (i - N) / R; g = k >= 1 ? 0 : g0 * (1 - k) * (1 - k); } o[i] *= g; } return o; };
  /* 角を けずる フィルター(毎回 高さ fc を かえられる)。k=するどさ。ty 0=低い音だけ 1=まん中だけ 2=高い音だけ */
  const svf = (o, fc, q, ty = 0) => { let a = 0, b = 0; const k = 1 / q, F = typeof fc === 'function'; let g = 0, a1 = 0, a2 = 0, a3 = 0; for (let i = 0; i < o.length; i++) { if (!i || (F && !(i & 15))) { g = Math.tan(Math.PI * clamp(F ? fc(i / SR) : fc, 20, SR * .45) / SR); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; } const x = o[i], v3 = x - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b; o[i] = ty === 0 ? v2 : ty === 1 ? v1 : x - k * v1 - v2; } return o; };
  const hp1 = (o, f) => { const k = Math.exp(-TAU * f / SR); let y = 0, x0 = 0; for (let i = 0; i < o.length; i++) { const x = o[i]; y = k * (y + x - x0); x0 = x; o[i] = y; } return o; }, lp1 = (o, f) => { const k = 1 - Math.exp(-TAU * f / SR); let y = 0; for (let i = 0; i < o.length; i++) { y += k * (o[i] - y); o[i] = y; } return o; };
  /* ノコギリ波を いくつか 少しずつ ずらして 重ねる。ds=ずれ(セント)の一覧 vb=ゆらし(セント) */
  const saws = (o, f, ds, g, vb = 0, vd = .2, sl = 0) => { const n = ds.length, ph = ds.map((_, i) => (i * .37 + .11) % 1), dt = ds.map(c => f * Math.pow(2, c / 1200) / SR); for (let i = 0; i < o.length; i++) { let m = 1; if (vb || sl) { const t = i / SR; m += sl * Math.exp(-t * 28); if (vb && t > vd) m += vb * .000578 * Math.min(1, (t - vd) * 4) * Math.sin(TAU * 5.6 * t); } let s = 0; for (let k = 0; k < n; k++) { const e = dt[k] * m; let p = ph[k] + e; if (p >= 1) p -= 1; ph[k] = p; s += 2 * p - 1 - blep(p, e); } o[i] += s * g; } return o; };
  const pulse = (o, f, w, g, vb = 0, vd = .2) => { let p = 0; const d0 = f / SR; for (let i = 0; i < o.length; i++) { const t = i / SR, d = d0 * (vb && t > vd ? 1 + vb * .000578 * Math.min(1, (t - vd) * 4) * Math.sin(TAU * 5.6 * t) : 1); p += d; if (p >= 1) p -= 1; let q = p + 1 - w; if (q >= 1) q -= 1; o[i] += ((p < w ? 1 : -1) + blep(p, d) - blep(q, d) - (2 * w - 1)) * g; } return o; };
  /* サイン波を へらしながら 足す(計算が 軽い やり方) */
  const part = (o, f, g, dc, at = .002) => { if (f > SR * .45) return o; const w = TAU * f / SR, c = 2 * Math.cos(w), k = dc ? Math.exp(-1 / (dc * SR)) : 1, A = Math.max(1, at * SR); let s1 = 0, s0 = Math.sin(w), e = g; for (let i = 0; i < o.length; i++) { o[i] += s1 * e * (i < A ? i / A : 1); const s2 = c * s0 - s1; s1 = s0; s0 = s2; e *= k; } return o; };
  const nz = (o, g, dc) => { const k = dc ? Math.exp(-1 / (dc * SR)) : 1; let e = g; for (let i = 0; i < o.length; i++) { o[i] += rnd() * e; e *= k; } return o; };
  /* げんを はじく音(カープラス・ストロング)。br=明るさ dc=のびる秒 pk=はじく所 */
  const ks = (o, f, br, dc, pk = .13, g = 1) => {
    const T = SR / f, n = Math.max(2, Math.floor(T - .5)), fr = clamp(T - .5 - n, 0, 1), L = new Float32Array(n + 2), rho = Math.pow(.001, 1 / (f * dc)); let y = 0; for (let i = 0; i < n; i++) { y += (rnd() - y) * br; L[i] = y; } const D = Math.max(1, Math.round(n * pk)), X = L.slice(); let mx = 0; for (let i = 0; i < n; i++) { L[i] = X[i] - X[(i - D + n) % n]; mx = Math.max(mx, Math.abs(L[i])); } for (let i = 0; i < n; i++) L[i] /= mx || 1;
    const N = n + 1; let w = n, p1 = 0, ap = 0, x1 = 0; const c = (1 - fr) / (1 + fr); for (let i = 0; i < o.length; i++) { const r = (w + N - n) % N, x = L[r]; o[i] += x * g; const v = rho * (.5 * x + .5 * p1); p1 = x; ap = c * v + x1 - c * ap; x1 = v; L[w] = ap; w = (w + 1) % N; } return o;
  };
  const drive = (o, k, g) => { for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * k) * g; return o; };
  const mix = (o, b, g = 1, off = 0) => { const n = Math.min(b.length, o.length - off); for (let i = 0; i < n; i++) o[i + off] += b[i] * g; return o; };

  /* ================ 楽器(m=高さ d=長さ q=注文) → 音の波 ================ */
  const I = {
    /* 主役のシンセ */
    lead(m, d, q) { const f = mtof(m), o = buf(d + .12); saws(o, f, [-7, 6], .34, 14, .22, .012); pulse(o, f, .5, .16); svf(o, t => (q.c || 3600) * (1 + .8 * Math.exp(-t * 9)) + f, .9); return env(o, .006, .5, .72, d, .09); },
    /* 太い 和音のシンセ */
    ssaw(m, d, q) { const f = mtof(m), o = buf(d + .16); saws(o, f, [-19, -11, 0, 9, 21], .2); hp1(o, 160); svf(o, t => (q.c || 6200) * (.55 + .45 * Math.exp(-t * 5)) + f, .8); return env(o, .006, .9, .75, d, .13); },
    /* ゲーム機の音 */
    chip(m, d, q) { const o = buf(d + .03); pulse(o, mtof(m), q.w || .25, .34, q.v === undefined ? 10 : q.v, .16); return env(o, .002, .14, .55, d, .02); },
    chib(m, d) { const f = mtof(m) / SR, o = buf(d + .03); let p = 0; for (let i = 0; i < o.length; i++) { p += f; if (p >= 1) p -= 1; const t = p < .5 ? p * 4 - 1 : 3 - p * 4; o[i] = Math.round(t * 7.5) / 7.5 * .62; } lp1(o, 6500); return env(o, .002, 9, 1, d, .02); },
    /* はじくシンセ */
    plk(m, d, q) { const f = mtof(m), n = Math.min(d + .3, .75), o = buf(n); saws(o, f, [-5, 6], .36); svf(o, t => 260 + f + (q.c || 5200) * Math.exp(-t * (q.k || 13)), 1.5); return env(o, .002, q.l || .16, .04, n - .06, .05); },
    /* 電子ピアノ */
    ep(m, d) { const f = mtof(m), o = buf(d + .35), w = TAU * f / SR; for (let i = 0; i < o.length; i++) { const t = i / SR, a = w * i; o[i] = (Math.sin(a + (1.5 * Math.exp(-t * 3.2) + .25) * Math.sin(a)) * .5 + Math.sin(a + .55 * Math.exp(-t * 16) * Math.sin(a * 14)) * .22) * (1 + .1 * Math.sin(TAU * 4.8 * t)); } return env(o, .003, .85, .12, d, .3); },
    /* ピアノ */
    pno(m, d) { const f = mtof(m), o = buf(Math.min(d + .4, 3.4)), B = .00035 * Math.pow(2, (m - 60) / 18), dc = 1.9 * Math.pow(2, (60 - m) / 20); let n = Math.min(12, Math.floor(9000 / f)); for (let k = 1; k <= Math.max(3, n); k++) { const a = Math.pow(k, -1.25) * Math.abs(Math.sin(Math.PI * k * .123)) * 1.35 * (k > 6 ? .7 : 1), h = f * k * Math.sqrt(1 + B * k * k); part(o, h, a * .62, dc / (1 + .42 * (k - 1)), .0012); part(o, h * 1.0009, a * .3, dc * 1.7 / (1 + .5 * (k - 1)), .0012); } const c = buf(.03); nz(c, .3, .006); lp1(c, 2600); mix(o, c, .55); return env(o, .001, 9, 1, Math.min(d, 3), .28); },
    /* げんの楽器: しゃみせん・こと・ギター・ハープ */
    sham(m, d) { const f = mtof(m), n = Math.min(d + .35, .95), o = buf(n); ks(o, f, .95, .55, .09, .72); const c = buf(.022); nz(c, .9, .004); svf(c, 2100, 1.2, 1); mix(o, c, .9); drive(o, 1.7, .62); hp1(o, 170); return env(o, .001, .3, .1, n - .06, .05); },
    koto(m, d) { const f = mtof(m), n = Math.min(d + .8, 2.2), o = buf(n); ks(o, f, .8, 1.7, .11, .8); part(o, f, .16, .5); return env(o, .001, 1.1, 0, n - .05, .05); },
    agt(m, d) { const f = mtof(m), n = Math.min(d + .3, 1.9), o = buf(n); ks(o, f, .55, 1.5, .17, .85); part(o, f, .1, .3); hp1(o, 70); return env(o, .001, .9, .05, Math.min(d, 1.6), .14); },
    harp(m, d) { const f = mtof(m), n = Math.min(d + .9, 2.4), o = buf(n); ks(o, f, .32, 2.1, .3, .9); part(o, f, .3, .6); return env(o, .002, 1, 0, n - .05, .05); },
    bjo(m, d) { const f = mtof(m), n = Math.min(d + .2, .7), o = buf(n); ks(o, f, 1, .42, .07, .8); svf(o, 5200, .8); hp1(o, 260); return env(o, .001, .2, .03, n - .05, .04); },
    /* ひずんだギター。根もとの音 1つから 5度と オクターブも 鳴らす(q.s=1 で 1音だけ) */
    dst(m, d, q) { const mu = d < .16, f = mtof(m), o = buf(d + .06), a = q.s ? [0] : [0, 7, 12]; a.forEach((k, i) => { saws(o, f * Math.pow(2, k / 12), [-4, 5], i === 2 ? .16 : .24, q.s ? 18 : 0, .15); }); if (mu) env(o, .001, .05, .1, d, .03); hp1(o, 90); drive(o, q.s ? 5 : 7, .5); svf(o, q.s ? 4600 : 3700, .75); lp1(o, 5200); hp1(o, 75); return env(o, .002, 9, 1, d, .05); },
    cgt(m, d) { const f = mtof(m), n = Math.min(d + .06, .8), o = buf(n); ks(o, f, .9, .8, .1, .8); hp1(o, 260); svf(o, 5200, .8); return env(o, .001, .25, .15, Math.min(d, .7), .05); },
    /* ベース */
    sbs(m, d, q) { const f = mtof(m), o = buf(d + .05); saws(o, f, [-4, 4], .3); part(o, f, .5, 0); svf(o, t => (q.c || 420) + (q.e === undefined ? 1500 : q.e) * Math.exp(-t * 15) + f, 1.2); return env(o, .003, .35, .7, d, .035); },
    sub(m, d) { const f = mtof(m), o = buf(d + .08); part(o, f, .85, 0); part(o, f * 2, .16, 0); part(o, f * 3, .07, 0); return env(o, .004, 1.6, .5, d, .06); },
    fbs(m, d) { const f = mtof(m), n = d + .1, o = buf(n); ks(o, f, .3, 1.8, .22, .62); part(o, f, .5, .9); part(o, f * 2, .12, .35); return env(o, .002, .8, .35, d, .07); },
    slb(m, d) { const f = mtof(m), o = buf(d + .05); ks(o, f, .95, .9, .06, .62); part(o, f, .5, .5); const c = buf(.012); nz(c, .7, .003); svf(c, 2800, 1, 1); mix(o, c, .6); return env(o, .001, .3, .22, d, .035); },
    ubs(m, d) { const f = mtof(m), o = buf(Math.min(d + .16, 1.3)); part(o, f, .75, .5, .004); part(o, f * 2, .3, .22, .003); part(o, f * 3, .14, .1); const c = buf(.03); nz(c, .5, .006); lp1(c, 900); mix(o, c, .5); return env(o, .002, .9, .1, Math.min(d, 1.1), .1); },
    /* のびる音 */
    str(m, d, q) { const f = mtof(m), o = buf(d + .28), a = q.a || .07; saws(o, f, [-9, -3, 4, 10], .16, 7, .3); svf(o, t => (q.c || 2700) + f * .8, .75); return env(o, Math.min(a, d * .5), 2, .85, d, .25); },
    brs(m, d) { const f = mtof(m), o = buf(d + .09); saws(o, f, [-6, 0, 7], .24, 9, .3, -.03); svf(o, t => 500 + f + 3600 * (1 - Math.exp(-t * 42)) * (.6 + .4 * Math.exp(-t * 5)), .95); return env(o, .018, .3, .78, d, .07); },
    vox(m, d) { const f = mtof(m), n = d + .3, s = buf(n); saws(s, f, [-12, -4, 5, 13], .22, 10, .1); const o = buf(n); for (const [c, q, g] of [[760, 7, 1], [1180, 8, .75], [2850, 9, .32], [3500, 9, .16]]) mix(o, svf(s.slice(), c, q, 1), g * .4 * (7 / q)); mix(o, lp1(s, 420), .4); return env(o, Math.min(.09, d * .5), 3, .9, d, .27); },
    org(m, d) { const f = mtof(m), o = buf(d + .05), h = [[.5, .3], [1, .34], [1.5, .14], [2, .22], [3, .12], [4, .08]], w = TAU / SR; for (let i = 0; i < o.length; i++) { const t = i / SR, v = 1 + .0022 * Math.sin(TAU * 6.4 * t); let s = 0; for (const [k, g] of h) s += Math.sin(w * f * k * i + (v - 1) * f * k * 1.1) * g; o[i] = s * (1 + .12 * Math.sin(TAU * 6.4 * t)) * .7; } part(o, f * 2, .22, .09); return env(o, .004, 9, 1, d, .035); },
    acc(m, d) { const f = mtof(m), o = buf(d + .06); pulse(o, f * .9975, .32, .2); pulse(o, f * 1.0035, .4, .2); pulse(o, f * 2.002, .5, .07); svf(o, 2600 + f, .8); return env(o, .022, 2, .85, d, .05); },
    /* ふえ */
    flu(m, d, q) { const f = mtof(m), o = buf(d + .1), w = TAU * f / SR, br = q.b || .5; let p = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; p += w * (1 - .035 * Math.exp(-t * 34) + (t > .16 ? .0062 * Math.min(1, (t - .16) * 4) * Math.sin(TAU * 5.3 * t) : 0)); o[i] = Math.sin(p) * .56 + Math.sin(p * 2) * .15 * br * 2 + Math.sin(p * 3) * .09 * br * 2; } const c = buf(d + .1); nz(c, .5, 0); svf(c, Math.min(f * 2.1, 9000), 1.6, 1); for (let i = 0; i < c.length; i++) c[i] *= .1 + .5 * Math.exp(-i / SR * 26); mix(o, c, .34 * br + .1); return env(o, .022, 2, .86, d, .07); },
    wst(m, d) { const f = mtof(m), o = buf(d + .08); part(o, f, .55, 0, .02); part(o, f * 1.004, .1, 0, .02); return env(o, .02, 2, .9, d, .06); },
    /* かね・木きん */
    bel(m, d) { const f = mtof(m), o = buf(1.5); part(o, f, .5, .6); part(o, f * 2.76, .22, .26); part(o, f * 5.4, .1, .1); part(o, f * 2, .12, .4); return env(o, .001, 9, 1, 1.4, .1); },
    mrm(m, d) { const f = mtof(m), o = buf(.55); part(o, f, .85, .16); part(o, f * 3.93, .24, .045); part(o, f * 9.2, .1, .016); const c = buf(.012); nz(c, .5, .003); lp1(c, 3500); mix(o, c, .4); return env(o, .001, 9, 1, .5, .05); },
    vib(m, d) { const f = mtof(m), o = buf(Math.min(d + .7, 2.2)); part(o, f, .62, 1); part(o, f * 4, .17, .3); part(o, f * 10, .04, .06); for (let i = 0; i < o.length; i++) o[i] *= 1 + .22 * Math.sin(TAU * 5 * i / SR); return env(o, .001, 9, 1, Math.min(d, 1.5), .6); },
    /* オーケストラの「ジャン！」 */
    hit(m) { const o = buf(.7); for (const k of [-12, 0, 7, 12, 19, 24]) saws(o, mtof(m + k), [-9, 7], .1); svf(o, t => 900 + 5200 * Math.exp(-t * 7), .8); const c = buf(.2); nz(c, .5, .04); lp1(c, 3000); mix(o, c, .5); return env(o, .003, .17, .05, .5, .2); },
    tmp(m) { const f = mtof(m), o = buf(1.1); part(o, f, .9, .4); part(o, f * 1.5, .35, .22); part(o, f * 1.99, .22, .16); part(o, f * 2.44, .12, .1); const c = buf(.05); nz(c, .7, .01); lp1(c, 1300); mix(o, c, .5); return env(o, .001, 9, 1, 1, .1); },
    /* 上がっていく ザーッという音 / 下がる音 */
    rise(m, d) { const o = buf(d); nz(o, .5, 0); svf(o, t => 400 + 7600 * Math.pow(t / d, 2), 1.6, 1); for (let i = 0; i < o.length; i++) o[i] *= Math.pow(i / o.length, 1.7); return env(o, .01, 9, 1, d - .02, .02); },
    fall(m, d) { const o = buf(d); nz(o, .6, 0); svf(o, t => 300 + 7000 * Math.exp(-t * 3.4 / d), .8); return env(o, .003, d * .35, 0, d - .05, .05); }
  };
  /* ================ たいこ(高さの かわりに 番号) ================ */
  const sweep = (o, f0, f1, k, g, dc) => { let p = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; p += TAU * (f1 + (f0 - f1) * Math.exp(-t * k)) / SR; o[i] += Math.sin(p) * g * Math.exp(-t / dc); } return o; };
  const metal = (o, g, dc, fs) => { const ph = fs.map(() => 0); let e = g; const k = Math.exp(-1 / (dc * SR)); for (let i = 0; i < o.length; i++) { let s = 0; for (let j = 0; j < fs.length; j++) { ph[j] += fs[j] / SR; if (ph[j] >= 1) ph[j] -= 1; s += ph[j] < .5 ? 1 : -1; } o[i] += s / fs.length * e; e *= k; } return o; };
  const MF = [3010, 4170, 5240, 6310, 7380, 8420], fin = (o, r) => { const n = Math.min(o.length, r * SR | 0); for (let i = 0; i < n; i++) o[o.length - 1 - i] *= i / n; return o; };
  const click = (o, g, f, dc) => { const c = buf(dc * 6); nz(c, g, dc); lp1(c, f); return mix(o, c); };
  const P = {
    k() { const o = buf(.34); sweep(o, 175, 52, 42, .95, .1); click(o, .5, 3200, .004); return drive(fin(o, .03), 1.5, .72); }, /* バンドの キック */
    K() { const o = buf(.42); sweep(o, 260, 48, 52, 1, .13); click(o, .6, 6500, .003); return drive(fin(o, .04), 2, .74); }, /* ダンスの キック */
    o() { const o = buf(1); sweep(o, 150, 44, 26, 1, .33); return drive(fin(o, .1), 1.5, .75); }, /* 長い キック */
    j() { const o = buf(.24); sweep(o, 120, 58, 40, .7, .07); return fin(o, .03); }, /* ジャズの キック */
    s() { const o = buf(.26); sweep(o, 290, 185, 60, .5, .055); part(o, 330, .22, .035); const c = buf(.26); nz(c, .75, .062); hp1(c, 1300); lp1(c, 9500); mix(o, c, .85); return drive(fin(o, .03), 1.5, .72); },
    S() { const o = buf(.4); sweep(o, 250, 175, 50, .5, .09); const c = buf(.4); nz(c, .8, .1); hp1(c, 900); lp1(c, 9000); mix(o, c, .9); return drive(fin(o, .05), 1.8, .78); }, /* 大きい スネア */
    c() { const o = buf(.3), c = buf(.3); let e = 0; for (let i = 0; i < c.length; i++) { const t = i / SR, q = t < .03 ? Math.exp(-(t % .01) * 260) : Math.exp(-(t - .03) * 24); c[i] = rnd() * q; } svf(c, 1250, 1.1, 1); void e; mix(o, c, 1.5); return fin(o, .03); }, /* 手びょうし */
    r() { const o = buf(.07); part(o, 1720, .5, .012); part(o, 480, .5, .012); click(o, .5, 5000, .003); return fin(o, .01); }, /* ふち */
    b() { const o = buf(.2); nz(o, .5, .05); hp1(o, 1800); lp1(o, 7000); return fin(o, .03); }, /* ブラシ */
    h() { const o = buf(.07); nz(o, .55, .016); metal(o, .4, .014, MF); hp1(o, 6800); return fin(o, .01); }, H() { const o = buf(.34); nz(o, .5, .1); metal(o, .4, .1, MF); hp1(o, 6000); return fin(o, .05); },
    R() { const o = buf(.6); metal(o, .32, .2, [2230, 3120, 4470, 5310, 6190]); nz(o, .12, .14); hp1(o, 3800); part(o, 3350, .12, .14); return fin(o, .08); }, /* ライド */
    C() { const o = buf(1.5); nz(o, .6, .42); metal(o, .4, .36, MF.concat([2210, 9300])); hp1(o, 3200); return fin(o, .2); }, /* クラッシュ */
    t() { const o = buf(.42); sweep(o, 260, 170, 16, .85, .13); click(o, .3, 2200, .004); return fin(o, .05); }, u() { const o = buf(.46); sweep(o, 190, 118, 15, .9, .15); click(o, .3, 2000, .004); return fin(o, .05); }, v() { const o = buf(.52); sweep(o, 140, 78, 14, .95, .18); click(o, .3, 1800, .004); return fin(o, .05); }, V() { const o = buf(.6); sweep(o, 104, 58, 12, 1, .22); click(o, .25, 1400, .005); return fin(o, .06); }, /* タム 高中低・いちばん低い太鼓 */
    d() { const o = buf(.7); sweep(o, 150, 72, 22, 1, .2); part(o, 111, .3, .12); click(o, .7, 1500, .006); return drive(fin(o, .08), 1.35, .82); }, D() { const o = buf(1.1); sweep(o, 118, 48, 15, 1.1, .32); part(o, 78, .35, .2); click(o, .9, 1200, .009); return drive(fin(o, .12), 1.5, .85); }, /* 和太鼓 ドン・大きい ドン */
    x() { const o = buf(.09); part(o, 1050, .5, .014); part(o, 1980, .3, .009); click(o, .8, 6000, .004); return fin(o, .02); }, /* カッ */
    n() { const o = buf(.3); part(o, 2890, .3, .08); part(o, 4270, .2, .05); part(o, 5480, .12, .03); click(o, .25, 9000, .002); return fin(o, .04); }, /* かね「チ」 */ N() { const o = buf(.8); part(o, 2350, .3, .25); part(o, 3530, .2, .16); part(o, 5010, .12, .08); return fin(o, .1); },
    p() { const o = buf(.36); sweep(o, 240, 430, 20, .55, .08); sweep(o, 480, 390, 20, .2, .05); return fin(o, .04); }, /* つづみ「ポン」 */
    m() { const o = buf(.16); nz(o, .5, .035); metal(o, .4, .05, [5200, 6700, 8100, 9400]); hp1(o, 5200); return fin(o, .03); }, /* タンバリン */
    q() { const o = buf(.09), n = .035 * SR; for (let i = 0; i < o.length; i++) o[i] = rnd() * .5 * (i < n ? i / n : Math.exp(-(i - n) / SR * 60)); hp1(o, 5500); return fin(o, .01); }, /* シェイカー */
    w() { const o = buf(.3); metal(o, .4, .07, [560, 845]); svf(o, 1600, .9); return fin(o, .03); }, /* カウベル */
    g() { const o = buf(.24); sweep(o, 420, 330, 40, .8, .06); click(o, .25, 3000, .003); return fin(o, .03); }, G() { const o = buf(.34); sweep(o, 260, 205, 30, .85, .09); click(o, .25, 2500, .003); return fin(o, .03); }, /* コンガ 高低 */
    a() { const o = buf(.5); for (let j = 0; j < 3; j++) metal(o, .2, .12 + j * .04, [6100 + j * 330, 7600 + j * 210, 9100]); hp1(o, 5500); for (let i = 0; i < o.length; i++) o[i] *= .6 + .4 * Math.sin(i / SR * TAU * 21); return fin(o, .06); }, /* すず */
    T() { const o = buf(.9); part(o, 4980, .3, .3); part(o, 7520, .15, .2); return fin(o, .1); } /* トライアングル */
  };

  /* ================ ひびき・音量 ================ */
  function reverb(x, L, R, k) { /* 大きな部屋の ひびき。k=長さ */
    const n = x.length, C = [[1557, 1617, 1491, 1422], [1580, 1640, 1514, 1445]], AP = [[225, 556], [248, 579]]; [L, R].forEach((out, c) => {
      const y = new Float32Array(n); for (const d0 of C[c]) { const d = d0 * SR / 44100 | 0, b = new Float32Array(d); let p = 0, z = 0; for (let i = 0; i < n; i++) { const v = b[p]; z = v * .72 + z * .28; b[p] = x[i] + z * k; if (++p >= d) p = 0; y[i] += v; } }
      for (const d0 of AP[c]) { const d = d0 * SR / 44100 | 0, b = new Float32Array(d); let p = 0; for (let i = 0; i < n; i++) { const v = b[p], q = y[i]; y[i] = v - q; b[p] = q + v * .5; if (++p >= d) p = 0; } } for (let i = 0; i < n; i++) out[i] += y[i] * .16;
    });
  }
  /* 曲を 作る。pg(0〜1) で 進みぐあいを 知らせる */
  function render(S, sr, pg) {
    SR = sr || 44100; const n = Math.ceil((S.len + 1.6) * SR), L = new Float32Array(n), R = new Float32Array(n), V = new Float32Array(n), Y = new Float32Array(n), kk = []; let all = 0, dn = 0; S.tr.forEach(t => { all += t.ev.length; if (t.k) t.ev.forEach(e => { if ('kKoj'.includes(e[2])) kk.push(e[0]); }); }); kk.sort((a, b) => a - b);
    /* キックが 鳴った瞬間に ほかの音を へこませる(ダンスの曲の「うねり」) */
    let duck = null; if (S.tr.some(t => t.sc)) { duck = new Float32Array(n).fill(1); for (const t of kk) { const a = t * SR | 0, m = Math.min(n, a + .3 * SR | 0); for (let i = a; i < m; i++) { const q = (i - a) / SR, v = 1 - Math.exp(-Math.pow(q / .13, 2) * 1.4); if (v < duck[i]) duck[i] = v; } } }
    /* 耳に 感じる 大きさ(低すぎる音・高すぎる音は 少しに 数える)。ベースは そのまま */
    const loud = (b, low) => { let e = 0, y = 0, x0 = 0, l = 0; const k = Math.exp(-TAU * (low ? 40 : 220) / SR), m = 1 - Math.exp(-TAU * 6000 / SR); for (let i = 0; i < b.length; i++) { y = k * (y + b[i] - x0); x0 = b[i]; l += m * (y - l); e += l * l; } return e / SR; };
    for (const t of S.tr) {
      const C = new Map(), p = t.p || 0, rv = t.r || 0, dl = t.d || 0, sc = t.sc || 0, bars = new Set(); let en = 0; seed = 7;
      for (const e of t.ev) { const [at, d, m, v] = e, key = t.k ? m : m + '|' + (d * 100 + .5 | 0); let q = C.get(key); if (!q) { const b = t.k ? (P[m] || P.r)() : I[t.i](m, Math.max(.03, d), t.o || {}); C.set(key, q = [b, loud(b, t.lo)]); if (pg && !(C.size & 7)) pg(dn / all * .8); } en += q[1] * v * v; for (let x = at + .01; x < at + Math.max(.02, d); x += S.br || 2) bars.add(x / (S.br || 2) | 0); }
      const g = Math.pow(10, (t.tg === undefined ? -24 : t.tg) / 20) / Math.sqrt(en / Math.max(1, bars.size) / (S.br || 2) + 1e-9), gl = Math.cos((p + 1) * Math.PI / 4) * 1.414 * g, gr = Math.sin((p + 1) * Math.PI / 4) * 1.414 * g;
      for (const e of t.ev) {
        const [at, d, m, v] = e, b = C.get(t.k ? m : m + '|' + (d * 100 + .5 | 0))[0];
        let a = Math.round(at * SR), i0 = 0; if (a < 0) { i0 = -a; a = 0; } const c = Math.min(b.length - i0, n - a), pn = t.k && t.wd ? (('hHRCmqnNaT'.includes(m) ? .3 : 'tg'.includes(m) ? -.25 : 'vG'.includes(m) ? .25 : 0) * t.wd) : 0, x = gl * v * (1 - pn * .7), y = gr * v * (1 + pn * .7), z = rv * v * g, w = dl * v * g;
        if (sc) for (let i = 0; i < c; i++) { const s = b[i + i0] * (1 - sc + sc * duck[a + i]); L[a + i] += s * x; R[a + i] += s * y; if (z) V[a + i] += s * z; if (w) Y[a + i] += s * w; }
        else { for (let i = 0; i < c; i++) { const s = b[i + i0]; L[a + i] += s * x; R[a + i] += s * y; } if (z) for (let i = 0; i < c; i++) V[a + i] += b[i + i0] * z; if (w) for (let i = 0; i < c; i++) Y[a + i] += b[i + i0] * w; }
        if (pg && !(++dn & 63)) pg(dn / all * .8);
      }
    }
    /* やまびこ(付点8分)を 左右に ふる */
    if (S.tr.some(t => t.d)) { const d = Math.round((S.bt || .5) * .75 * SR); for (let i = d; i < n; i++) Y[i] += Y[i - d] * .42; lp1(Y, 4200); for (let i = d; i < n; i++) { const v = Y[i - d], o = (i / d | 0) & 1; L[i] += v * (o ? .3 : .75); R[i] += v * (o ? .75 : .3); V[i] += v * .15; } }
    if (S.tr.some(t => t.r)) { hp1(V, 180); reverb(V, L, R, S.rv || .8); } if (pg) pg(.93);
    if (S.raw) return { L, R, sr: SR };
    /* 低すぎる音を 切り、大きさを そろえ、はみ出さないように する */
    hp1(L, 28); hp1(R, 28); let e = 0, c = 0; const W = SR * .4 | 0, bl = []; for (let i = 0; i < n; i += W) { let s = 0; const m = Math.min(n, i + W); for (let j = i; j < m; j += 2) s += L[j] * L[j] + R[j] * R[j]; bl.push(s / (m - i)); } const top = bl.slice().sort((a, b) => b - a).slice(0, Math.max(1, bl.length * .5 | 0)); for (const v of top) { e += v; c++; } const g = (S.lv || .2) / Math.sqrt(e / c + 1e-9);
    const H = 32, m = Math.ceil(n / H), pk = new Float32Array(m); for (let i = 0; i < n; i++) { const a = Math.max(Math.abs(L[i]), Math.abs(R[i])) * g, j = i / H | 0; if (a > pk[j]) pk[j] = a; } /* 少し先を 見て 音量を 下げる */
    const LA = 5, gn = new Float32Array(m); let q = 1; for (let j = 0; j < m; j++) { let x = 0; for (let k = 0; k <= LA && j + k < m; k++) if (pk[j + k] > x) x = pk[j + k]; const w = x > .86 ? .86 / x : 1; q = w < q ? w + (q - w) * .35 : q + (w - q) * .012; if (q * pk[j] > .97) q = .97 / pk[j]; gn[j] = q; }
    let g0 = gn[0]; for (let j = 0; j < m; j++) { const g1 = gn[j]; for (let i = 0; i < H; i++) { const x = j * H + i; if (x >= n) break; const k = (g0 + (g1 - g0) * (i / H)) * g; let a = L[x] * k, b = R[x] * k; L[x] = a > .98 ? .98 : a < -.98 ? -.98 : a; R[x] = b > .98 ? .98 : b < -.98 ? -.98 : b; } g0 = g1; }
    const F = .9 * SR | 0; for (let i = 0; i < F; i++) { const k = i / F; L[n - 1 - i] *= k; R[n - 1 - i] *= k; } if (pg) pg(1); return { L, R, sr: SR };
  }
  /* 音 1つだけ(たたいた音・ためし聞き用) */
  const one = (i, m, d, o, sr) => { SR = sr || 44100; seed = 7; return P[i] && !I[i] ? P[i]() : I[i](m, d, o || {}); };
  return { render, one, INS: Object.keys(I), DR: Object.keys(P) };
}
TW.OSyn = { Lib };
if (typeof module !== 'undefined') module.exports = Lib;
})();
