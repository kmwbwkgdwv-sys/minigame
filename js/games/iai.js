/* iai.js — 一瞬の いあい斬り。合図が 出たら だれより 早く 斬る
 *
 *  ・勝負の 順番も 中身も 時こくも cfg.seed から きまる(全員の端末で 同じ)。L=[q…]
 *      q={k 何本め,c しゅるい,t0 説明が 出る,tw かまえ,ts 斬る時こく,te しめきり,tj リーダーが きめる,tr 結果,t3 つぎへ,df むずかしさ0〜3,pt 何倍}
 *  ・早さは それぞれの端末が 自分の画面で はかって 'ct' で 知らせる(通信の おくれは 関係ない)。点は リーダーが 足す
 *  ・しゅるい: a=合図 b=落ちてくる物 c=矢印 d=3回つづけて e=自分の色 f=たいこの 拍子
 *  ・ms: 早さ または ずれ(ミリ秒)。MISS=からぶり・まにあわない  FOUL=おてつき */
(function () {
'use strict';
const TW = window.TW, { U, HUD: H, Audio: A, Input: I } = TW, cl = U.clamp, IA = TW.Iai = {}, MISS = 9998, FOUL = 9999, NQ = [5, 7, 10], rnd = Math.random;
const MAPS = IA.MAPS = [
  { n: '月夜の 竹やぶ', th: 'take', w: 'aabcdef', d: 'いろいろな 勝負が 出る' },
  { n: 'さくらの 川原', th: 'saku', w: 'bbbacd', d: '落ちてくる物を 斬る 勝負が 多い' },
  { n: '雪の お寺', th: 'yuki', w: 'aaabe', fk: 1, d: 'にせの 合図が 多い' },
  { n: '夕やけの すすき野', th: 'susu', w: 'cccadb', d: '矢印の 勝負が 多い' },
  { n: 'お城の 屋根の 上', th: 'yane', w: 'dddacb', d: '3回 つづけて 斬る 勝負が 多い' },
  { n: 'ちょうちん横丁', th: 'cho', w: 'eeeafc', d: '自分の色で 斬る 勝負が 多い' },
  { n: '月の うさぎ寺', th: 'tsuki', w: 'fffbea', d: 'たいこの 拍子に 合わせる 勝負が 多い' }
];
const CO = IA.CO = [['赤', '#ff4a4a'], ['青', '#2f8bff'], ['黄', '#ffc81e'], ['緑', '#2fbf62'], ['白', '#f4f4fa'], ['紫', '#9a5cf0']];
/* 合図の 字と、にせ物 */
const SK = [['！', ['？', '…', '♪', '〇']], ['斬', ['漸', '暫', '軒', '新']], ['cat', ['tiger', 'fox', 'lion', 'ham']], ['今だ', ['今日', 'まだ', '今田', '令だ']], ['apple', ['tomato', 'berry', 'orange', 'balloon']], ['lamp0', ['lamp0x', 'lamp1', 'lamp3', 'lamp2']], ['０', ['３', '２', '９', '８']]];
const KD = IA.KD = {
  a: { n: '合図で 斬る', r: q => '「' + (TW.Art.labels[q.m] ? TW.Art.icon(q.m) : q.m) + '」が出たら斬る', w: '早さ' },
  b: { n: '落ちてくる物を 斬る', r: () => '光る輪の まん中に 来たとき 斬る', w: 'ずれ' },
  c: { n: '矢印の 向きに 斬る', r: (q, m) => m ? '出た矢印と 同じ向きに 画面を はらう' : '出た矢印と 同じ 矢印キーを おす', w: '早さ' },
  d: { n: '3回 つづけて 斬る', r: () => 'わらが 立つたびに すぐ 斬る', w: '3回の 合計' },
  e: { n: '自分の色で 斬る', r: () => 'ちょうちんが 自分の色に なったら 斬る', w: '早さ' },
  f: { n: 'たいこに 合わせて 斬る', r: () => '★の 所で 斬る。とちゅうで 音が 消える', w: 'ずれ' }
};
const MK = {
  a(q, r, M, pv) { let i; do i = r.int(SK.length); while (pv.sk === i); pv.sk = i; const S = SK[i], n = (q.df ? 1 + r.int(q.df + 1) : r.int(2)) + (M.fk ? 1 : 0), F = r.shuffle(S[1].slice()); q.m = S[0]; let t = q.tw + r.range(.9, 2.3); for (let j = 0; j < n; j++) { q.fx.push([t, F[j % F.length], .5]); t += .5 + r.range(.45, 1.6); } q.ts = t + r.range(0, 1.1); q.te = q.ts + 1.3; },
  b(q, r) { q.ob = r.int(6); q.fd = [1.5, 1.25, 1.05, .92][q.df]; q.hd = q.df && r() < .55 ? r.range(.35, .9) : 0; q.hp = r.range(.4, .66); q.st = q.tw + r.range(.6, 2.2); q.ts = q.st + q.fd + q.hd; q.te = q.ts + .6; },
  c(q, r) { q.di = r.int(4); const n = q.df ? r.int(q.df + 1) : 0, F = r.shuffle(['〇', '△', '？', '□']); let t = q.tw + r.range(.9, 2.4); for (let j = 0; j < n; j++) { q.fx.push([t, F[j], .45]); t += .45 + r.range(.4, 1.4); } q.ts = t; q.te = q.ts + 1.5; },
  d(q, r) { const a = q.tw + r.range(.8, 2), b = a + r.range(1, 1.9) - q.df * .06, c = b + r.range(.95, 1.7) - q.df * .06; q.ss = [a, b, c]; q.ts = a; q.te = c + .95; },
  e(q, r) { const C = r.shuffle([0, 1, 2, 3].concat(q.df > 1 ? [4 + r.int(2)] : [])); let t = q.tw + r.range(.8, 2); q.lc = []; q.sx = [0, 0, 0, 0]; for (const c of C) { q.lc.push([t, c, .62]); if (c < 4) q.sx[c] = t; t += .62 + r.range(.35, 1.2); } q.ts = q.lc[0][0]; q.te = Math.max(...q.sx) + 1.15; },
  f(q, r) { q.p = [.8, .7, .6, .52][r.int(4)]; q.n1 = 4; q.nb = q.n1 + 2 + r.int(q.df + 2); q.b0 = q.tw + .5; q.ts = q.b0 + (q.nb - 1) * q.p; q.te = q.ts + .75; }
};
IA.MK = MK; IA.rounds = (seed, mp, nq, only) => {
  const r = U.rng((seed >>> 0) + 77), M = MAPS[mp] || MAPS[0], L = [], seen = {}, pv = { sk: -1 }; let T = .3, bag = [], p = '';
  for (let k = 0; k < nq; k++) {
    if (!bag.length) bag = r.shuffle([...M.w]); let i = bag.length - 1; while (i > 0 && bag[i] === p) i--; if (bag[i] === p) { const o = [...'abcdef'].filter(x => x !== p); bag.push(o[r.int(o.length)]); i = bag.length - 1; } const c = p = only ? only[k % only.length] : bag.splice(i, 1)[0];
    const q = { k, c, t0: T, df: Math.min(3, Math.floor(k * 4 / nq)), pt: k === nq - 1 ? 2 : 1, nw: !seen[c], fx: [] }; seen[c] = 1; q.tw = T + (q.nw ? 3.6 : 2.5); MK[c](q, r, M, pv); q.tj = q.te + .5; q.tr = q.te + .7; q.t3 = q.tr + 3.4; T = q.t3; L.push(q);
  } return L;
};
/* 落ちてくる物の 高さ(0=輪の まん中) */
IA.fall = (q, t) => { let u = t - q.st; if (u < 0) return null; const h = q.hp * q.fd; if (q.hd && u > h) u = Math.max(h, u - q.hd); return 8.4 * (1 - (u / q.fd) ** 2); };

class Iai extends TW.Game {
  init() {
    const o = this.cfg.opt || {}, nq = this.demo ? 5 : NQ[o.iq === undefined || o.iq === '' ? 1 : cl(+o.iq, 0, 2)] || 7; this.L = IA.rounds(this.cfg.seed, this.mp, nq); this.end = this.L[nq - 1].t3; this.dur = this.end + 5; this.noTimer = true; this.timerTxt = '1/' + nq; this.qi = -1; this.q = null; this.rv = {}; this.res = null; this.snap = 1; this.W.dn = -1;
    this.slots.forEach(s => Object.assign(this.A[s], { dn: -1, ms: 0, ct: -9, di: 0, ds: 0, sl: [-9, -9, -9], fo: false, lx: 0, ly: 0 })); this.place(); for (const s of this.slots) { const h = this.home1(s, 0), a = this.A[s]; a.x = h[0]; a.z = h[1]; a.y = 0; a.dir = h[0] < 0 ? 1.2 : -1.2; }
    this.pd = null; if (!this.demo) I.onPtr = (k, p, e) => this.ptr(k, p, e); this.build();
  }
  dispose() { if (!this.demo) I.onPtr = null; if (this.free) this.free(); }
  /* 立つ場所。左右に わかれて、1本ごとに 入れかわる */
  place() { const S = this.team ? this.slots.slice().sort((a, b) => this.cfg.tm[a] - this.cfg.tm[b] || a - b) : this.slots, L = this.team ? S.filter(s => this.cfg.tm[s] === 0) : S.slice(0, Math.ceil(S.length / 2)), Q = S.filter(s => !L.includes(s)); this.hm = {}; [[L, -1], [Q, 1]].forEach(([G, k]) => G.forEach((s, i) => { this.hm[s] = G.length < 2 ? [k * (k > 0 ? 4 : 4.4), k > 0 ? -.5 : .8] : i ? [k * (k > 0 ? 2.75 : 3.35), k > 0 ? -2.2 : -1] : [k * (k > 0 ? 4.35 : 5), k > 0 ? .5 : 1.8]; })); /* 1人ずつ 通る道を ずらす(のこった人と 重ならない) */ }
  home1(s, k) { const h = this.hm[s]; return [h[0] * (k % 2 ? -1 : 1), h[1]]; }
  now() { return (TW.Net.now() - this.cfg.t0) / 1000; }

  /* ---------- 指・マウス: どこを さわっても 斬れる。矢印の ときは はらう ---------- */
  ptr(k, p, e) {
    if (k === 'down') { if (e.pointerType === 'mouse' && e.button) return false; this.pd = [p.x, p.y, e.pointerId]; if (this.q && this.q.c !== 'c') this.press(); return true; }
    if (k === 'move') { const d = this.pd; if (!d || d[2] !== e.pointerId) return false; const x = p.x - d[0], y = p.y - d[1]; if (Math.hypot(x, y) > Math.max(14, TW.Layout.rem * 1.5)) { this.pd = null; if (this.q && this.q.c === 'c') this.press(Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0); } return true; }
    if (this.pd && this.pd[2] === e.pointerId) this.pd = null; return false;
  }
  press(d) { const a = this.A[this.me]; if (a && this.isMe(a.s) && !this.away && this.live()) this.cut(a, this.now(), d); }

  /* ---------- 斬る ---------- */
  cut(a, T, d) {
    const q = this.q; if (!q || a.dn >= q.k || T < q.tw || T > q.te) return; const c = q.c, ms = t => Math.max(1, Math.round((T - t) * 1000)); if ((c === 'c') !== (d !== undefined)) return;
    if (c === 'a') { if (T < q.ts) this.foul(a); else this.done(a, ms(q.ts)); }
    else if (c === 'c') { if (T < q.ts || d !== q.di) this.foul(a); else this.done(a, ms(q.ts)); }
    else if (c === 'e') { const t = q.sx[a.s]; if (T < t) this.foul(a); else this.done(a, ms(t)); }
    else if (c === 'b' || c === 'f') { const e = Math.round((T - q.ts) * 1000), lim = c === 'b' ? 330 : 450; if (T < (c === 'b' ? q.st : q.b0 + q.n1 * q.p - q.p * .5)) this.foul(a); else this.done(a, Math.abs(e) > lim ? MISS : Math.abs(e), Math.sign(e)); }
    else if (c === 'd') { let i = -1; q.ss.forEach((t, j) => { if (T >= t) i = j; }); if (i < 0) return this.foul(a); if (a.sl[i] > 0 || T > q.ss[i] + .9) { if (T > q.ss[i] + .25 && a.di < 3) { a.ds += 250; if (this.isMe(a.s)) { this.note(a, 'からぶり ＋0.25秒', '#ffb0b0'); A.play('dash'); } } return; } a.sl[i] = T; a.ds += Math.min(900, ms(q.ss[i])); this.emit(a.s, 'sl', q.k, i, Math.min(900, ms(q.ss[i]))); if (i === 2) this.done(a, this.sum3(a)); }
  }
  sum3(a) { let n = 0; for (let i = 0; i < 3; i++) if (!(a.sl[i] > 0)) n++; return n > 2 ? MISS : a.ds + n * 900; }
  done(a, ms, sg = 0) { if (!this.isMe(a.s) && ms < 9000) ms = this.q.c === 'b' || this.q.c === 'f' ? Math.max(1, Math.abs(ms * (sg || 1) + Math.floor(rnd() * 17) - 8)) : Math.max(1, ms - Math.floor(rnd() * 16)); a.dn = this.q.k; this.emit(a.s, 'ct', this.q.k, ms, sg); }
  foul(a) { a.dn = this.q.k; this.emit(a.s, 'ct', this.q.k, FOUL, 0); }

  adv() { const L = this.L; let i = this.qi; while (i < L.length - 1 && this.simT >= L[i + 1].t0) i++; if (i === this.qi) return; const o = this.qi; this.qi = i; this.q = L[i]; this.timerTxt = (i + 1) + '/' + L.length; for (const s of this.slots) { const a = this.A[s]; a.di = a.ds = 0; a.sl = [-9, -9, -9]; if (a.dn < i) a.fo = false; } this.begin(i, o); }
  fixed(h) { this.adv(); super.fixed(h); }
  step(a, inp, h, live) {
    const q = this.q, T = this.simT; if (!q) return; if (live) { const x = inp.x || 0, y = inp.y || 0; if (inp.ap) this.cut(a, T); if (q.c === 'c') { const m = Math.max(Math.abs(x), Math.abs(y)); if (m > .55 && a.lx <= .55) this.cut(a, T, Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 0 : 2); a.lx = m; } if (q.c === 'd' && T > q.te - .03 && a.dn < q.k) this.done(a, this.sum3(a)); }
    const p = this.at1(a); a.x = p[0]; a.z = p[1]; a.y = p[2]; a.vx = a.vy = a.vz = 0;
  }
  /* いまの 場所。k本めの 自分の側 → 斬ったら 反対側へ かけぬける */
  at1(a) {
    const q = this.q, T = this.simT; if (!q) { const h = this.home1(a.s, 0); return [h[0], h[1], 0, 0]; } const h0 = this.home1(a.s, q.k), h1 = this.home1(a.s, q.k + 1), go = a.dn === q.k && !a.fo && q.c !== 'd'; if (go) { const p = 1 - (1 - cl((T - a.ct) / .15, 0, 1)) ** 2; return [U.lerp(h0[0], h1[0], p), h0[1], 0, p]; }
    const u = (T - q.t0) / .6; if (u < 1 && a.fx !== undefined && Math.abs(a.fx - h0[0]) > .4) { const p = cl(u, 0, 1); return [U.lerp(a.fx, h0[0], p), h0[1], Math.sin(p * Math.PI) * 2.3, 0]; } return [h0[0], h0[1], 0, 0];
  }

  /* ---------- 出来事 ---------- */
  on_ct(s, [k, ms, sg]) { const a = this.A[s]; a.dn = Math.max(a.dn, k); (this.rv[k] = this.rv[k] || {})[s] = ms; if (!this.q || this.q.k !== k) return; a.ct = this.simT; a.ms = ms; a.sg = sg; a.fo = ms === FOUL; this.fxCut(a, ms); }
  on_sl(s, [k, i, ms]) { const a = this.A[s]; if (!this.q || this.q.k !== k) return; if (!(a.sl[i] > 0)) a.sl[i] = this.simT; a.di = i + 1; this.fxSl(a, i, ms); }
  hon_rs([k, od, ms, pt]) { this.res = { k, od, ms, pt, t: Math.max(this.simT, this.L[k].tr) }; }
  hostStep() {
    const W = this.W, L = this.L; while (W.dn < L.length - 1 && this.simT >= L[W.dn + 1].tj) { const q = L[W.dn + 1], v = this.rv[q.k] || {}, S = this.slots, ms = [0, 0, 0, 0], pt = [0, 0, 0, 0]; for (const s of S) ms[s] = v[s] === undefined ? MISS : v[s]; const od = S.slice().sort((a, b) => ms[a] - ms[b]); for (const s of S) { pt[s] = ms[s] === FOUL ? -Math.min(1, W.sc[s]) : ms[s] === MISS ? 0 : S.filter(o => ms[o] > ms[s]).length * q.pt; this.add(s, pt[s], 0); } W.dn++; this.hemit('rs', q.k, od, ms, pt); }
    if (W.dn >= L.length - 1 && this.simT >= this.end - .3) this.finish();
  }
  timeUp() { this.finish(); }

  /* ---------- CPU ---------- */
  bot(a, b, h) {
    const q = this.q, T = this.simT, l = cl(this.lv < 0 ? 1 : this.lv, 0, 2), g = (m, d) => m + (rnd() + rnd() + rnd() - 1.5) * d * 1.6; void h; if (!q || a.dn >= q.k) return {};
    if (b.k !== q.k) { b.k = q.k; b.ft = 0; b.i = 0; const f = [.15, .08, .04][l]; for (const x of q.fx) if (!b.ft && rnd() < f) b.ft = x[0] + g(.36, .05); if (q.c === 'e') for (const x of q.lc) if (x[1] !== a.s && x[0] < q.sx[a.s] && !b.ft && rnd() < f * .5) b.ft = x[0] + g(.4, .05); const m = q.c === 'c' ? [.74, .56, .43][l] : q.c === 'e' ? [.52, .41, .32][l] : [.45, .345, .265][l]; b.rt = Math.max(.17, g(m, [.09, .06, .035][l])); b.er = g(0, [.13, .075, .038][l]); b.wd = q.c === 'c' && rnd() < f; }
    if (b.ft && T >= b.ft && T < q.ts) { b.ft = 0; return q.c === 'c' ? { x: 1, y: 0 } : { ap: true }; }
    if (q.c === 'd') { const i = q.ss.findIndex((t, j) => j >= b.i && T >= t + b.rt); if (i >= 0) { b.i = i + 1; b.rt = Math.max(.17, g([.46, .35, .27][l], [.09, .06, .035][l])); return { ap: true }; } return {}; }
    const t = q.c === 'e' ? q.sx[a.s] + b.rt : q.c === 'b' || q.c === 'f' ? q.ts + b.er : q.ts + b.rt; if (T < t) return {}; if (q.c === 'c') { const d = b.wd ? (q.di + 1) % 4 : q.di; return { x: [0, 1, 0, -1][d], y: [1, 0, -1, 0][d] }; } return { ap: true };
  }
  packX(a) { return [a.dn]; }
  unpackX(a, r, i) { if (r[i] > a.dn) a.dn = r[i]; }
  scText(s) { return this.W.sc[s]; }
}
TW.IaiG = Iai; IA.MISS = MISS; IA.FOUL = FOUL;
const seg = (o, k, L, d) => '<div class="seg" data-o="' + k + '">' + L.map(([v, t]) => '<button data-v="' + v + '" class="' + ((o[k] || d) === v ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
TW.def({ id: 'iai', n: '一瞬の いあい斬り', sub: '合図が 出たら だれより 早く', cols: ['#2a2350', '#ffd86b'], orient: 'land', dur: 200, bgm: 'iai', mapd: MAPS, mapL: '場所', cls: Iai, score: v => v + '点',
  opts: o => { if (!o.iq || !'012'.includes(o.iq)) o.iq = '1'; return '<span>何本 勝負</span>' + seg(o, 'iq', [['0', '5本'], ['1', '7本'], ['2', '10本']], '1'); }, inf: o => '<em>' + NQ[o.iq === undefined || o.iq === '' ? 1 : +o.iq] + '本勝負</em>', cupOpt: () => ({ iq: '0' }), pack: o => ({ iq: cl(o.iq === undefined || o.iq === '' ? 1 : +o.iq, 0, 2) }),
  ctl: (t, m) => m ? [['画面を タップ', '斬る'], ['画面を はらう', '矢印の 向きに 斬る']] : [['スペース・クリック', '斬る'], ['矢印キー・WASD', '矢印の 向きに 斬る']], pad: () => ['none', null, null] });
})();
