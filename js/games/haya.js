/* haya.js — 早押しクイズ王。文章の問題を読んで、わかった人から 早押し。答えは 4つから えらぶ
 *
 *  問題文は 1文字ずつ出る。押した時こくは 自分の画面の時計ではかって送るので、通信がおそい人も 損をしない。
 *  早押し: いちばん早く押した人だけが 答えられる。まちがえたら、その問題は おやすみで、ほかの人に つづきが出る。
 *  みんなで4択: 全員が 答えをえらぶ。正解した順に 点が高い。
 *  問題の番号は、はじめる人(リーダー)の端末が「さいきん出していない問題」から えらんで 全員に配る。
 */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Input: I, Layout: L, Kit: K } = TW, HQ = TW.HayaQ, cl = U.clamp, PI = Math.PI;
/* CPS:1秒に出る文字の数 INTRO:「第1問」を見せる時間 AT:えらぶ時間 WT:全部出てから 待つ時間 */
const CPS = 11, INTRO = 1.25, AT = 7, WT = 11, NN = { 0: 10, 1: 15, 2: 20, c: 7 }, SC = ['#e5352d', '#2f7bff', '#2aa85a', '#e08a1a', '#8a4be0'], CC = ['#ff4a3d', '#2f8bff', '#f0a800', '#2aa85a'], OP = [10, 8, 6, 5];
const MAPS = [
  { n: 'テレビスタジオ', th: ['#2a2468', '#7a6af0', '#ffd23f'], k: 'tv' }, { n: '夜の教室', th: ['#1f4a44', '#6ac0a0', '#ffe08a'], k: 'cls' }, { n: '夏祭りの やぐら', th: ['#5a1f3a', '#ff8a6a', '#ffd23f'], k: 'fes' }, { n: '海の中の広場', th: ['#0f4a7a', '#5ad0f0', '#fff0a0'], k: 'sea' }, { n: '宇宙ステーション', th: ['#15153a', '#5f7ae0', '#6fe0ff'], k: 'spc' }, { n: 'お菓子の図書館', th: ['#8a3a6a', '#ffb0d8', '#fff0c0'], k: 'swe' }
];
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* さいきん出した問題を おぼえておいて、同じ問題が つづかないようにする */
const hist = () => { const h = U.store.get('hq', []); return Array.isArray(h) ? h.filter(v => typeof v === 'number') : []; }, e36 = v => ('0' + v.toString(36)).slice(-2);
const pick = o => {
  const n = NN[o.hn === undefined ? 0 : o.hn] || 10, s = o.hs === undefined ? 'a' : o.hs, l = o.hl === undefined ? '2' : o.hl, h = hist(), ok = i => { const q = HQ.L[i]; return (s === 'a' || q.s === +s) && (l === '2' || q.l === +l); }, all = HQ.L.map((_, i) => i).filter(ok), used = new Set(h.slice(-Math.floor(all.length * .75))), S = s === 'a' ? shuf([0, 1, 2, 3, 4]) : [+s], P = {}, out = [];
  for (const k of S) { const A1 = all.filter(i => HQ.L[i].s === k), f = shuf(A1.filter(i => !used.has(i))), r = shuf(A1.filter(i => used.has(i))); P[k] = f.concat(r); } for (let i = 0; out.length < n && i < 400; i++) { const k = S[i % S.length], v = P[k].shift(); if (v !== undefined) out.push(v); } return out.map(e36).join('');
};

/* 英語の問題は「日本語 / 英文 / 問い」を 行で わけて 読みやすくする。( ) の中では 改行しない */
const fmt = Q => (Q.s === 4 ? Q.q.replace('」＝', '」\n').replace(/\? − /, '?\n− ').replace(/ に入るのは？$/, '\n( ) に入るのは？') : Q.q).replace(/\( \)/g, '(\u00A0\u00A0\u00A0)');
class Haya extends TW.Game {
  init() {
    const o = this.cfg.opt || {}, T = this.map.th; this.all = +o.m === 1; let q = String(o.q || ''); if (q.length < 2) q = pick({}); this.QL = []; for (let i = 0; i + 1 < q.length; i += 2) { const v = parseInt(q.substr(i, 2), 36); if (HQ.L[v]) this.QL.push(v); } if (!this.QL.length) this.QL = [0]; this.NQ = this.QL.length;
    if (!this.demo && this.host) U.store.set('hq', hist().concat(this.QL).slice(-460));
    this.env = K.night({ sun: [.2, .75, .6], sunC: '#fff2e0', sunK: .88, sky: '#c8b8ff', skyK: .62, gnd: T[1], gndK: .45, top: T[0], mid: R.mix(T[0], T[1], .45), bot: T[0], stars: .5, fog: [50, 110], fogC: T[0], sh: [0, 0, 0, 7] }); this.noTimer = true; this.timerTxt = '';
    Object.assign(this.W, { q: 0, ph: 0, t: .3, rb: 0, who: -1, ta: 0, out: 0, ng: 0, ks: -1, an: [null, null, null, null], gt: [0, 0, 0, 0], ok: [0, 0, 0, 0] }); this.cl = []; this.pd = false; this.my = -1; this.qn = -1; this.jp = [0, 0, 0, 0]; this.hp = [0, 0, 0, 0]; this.sd = [0, 0, 0, 0];
    this.slots.forEach((s, i) => { const a = this.A[s], n = this.slots.length; Object.assign(a, { x: (i - (n - 1) / 2) * 1.8, z: 0, dir: 0 }); a.vdir = 0; }); this.build();
  }
  dispose() { I.onKey = null; }
  /* いまの問題。4つの答えの ならびは 問題ごとに まぜる(全員おなじ) */
  q() { const n = Math.min(this.W.q, this.NQ - 1); if (this.qn !== n) { this.qn = n; const Q = HQ.L[this.QL[n]], r = U.rng((this.cfg.seed % 99991) + n * 101 + 7), p = r.shuffle([0, 1, 2, 3]); const tx = fmt(Q); this.cur = { s: Q.s, l: Q.l, q: tx, c: p.map(i => Q.c[i]), a: p.indexOf(0), e: Q.e, L: [...tx].length }; this.pd = false; this.my = -1; } return this.cur; }
  last() { return this.W.q >= this.NQ - 1; }
  /* 問題が 出はじめてからの時間(だれかが答えている間は 止まる) */
  rd(T = this.simT) { const W = this.W; return W.ph === 1 ? W.rb + Math.max(0, T - W.t) : W.rb; }
  full() { return this.q().L / CPS; }
  mine() { return this.slots.includes(this.me) && this.isMe(this.me); }

  /* ---------- 押す ---------- */
  buzz() { const W = this.W; if (this.demo || !this.live() || !this.mine() || this.all) return; if (W.ph !== 1 || W.out >> this.me & 1 || this.pd || this.rd() < .15) { if (W.ph === 1 && W.out >> this.me & 1) this.note('この問題は おやすみ'); return; } this.pd = true; this.pt0 = this.simT; this.emit(this.me, 'bz', W.q, U.q(this.simT)); }
  press(k) { const W = this.W; if (this.demo || !this.live() || !this.mine() || this.my >= 0) return; if (this.all ? W.ph !== 1 : W.ph !== 2 || W.who !== this.me) return; if (W.ng >> k & 1) return; /* 早押しの ボタンを 2回つづけて おしたとき、そのまま 答えを おしてしまわないように */ if (!this.all && this.simT - W.ta < .45) return; this.my = k; this.emit(this.me, 'an', W.q, k, U.q(this.rd())); }
  note(t) { this.nt = this.simT + 1.3; this.nx = t; }
  step(a) { a.vx = a.vz = 0; }

  /* ---------- 出来事 ---------- */
  on_bz(s, [q, t], loc) { if (q !== this.W.q) return; if (this.host) this.cl.push({ s, t }); if (loc && this.isMe(s)) { A.at('ui', .8); H.vib(25); } }
  on_an(s, [q, k, e], loc) { if (q !== this.W.q) return; this.sd[s] = this.simT; const W = this.W; if (this.host) { if (this.all) { if (W.ph === 1 && !W.an[s]) W.an[s] = [k, e]; } else if (W.ph === 2 && W.who === s) this.judge(s, k); } if (loc && this.isMe(s)) { A.at('ok', .7); H.vib(15); } else if (this.all) A.at('ui', .6); }
  hon_bz([s]) { this.jp[s] = 0; this.hp[s] = 1; this.pd = false; A.play('bell'); if (this.isMe(s)) { H.vib(50); this.my = -1; } const a = this.A[s]; FX.burst(a.x, 2.5, .2, 10, { col: ['#ffd23f', '#ffffff'], sp: 4, k: 3, s: .25, life: .5, g: 4 }); }
  hon_ng([s, k]) { const a = this.A[s]; this.hp[s] = 0; this.sd[s] = -9; FX.pop(a.x, 2.0, .4, k < 0 ? '時間ぎれ' : 'ブブー −5', '#ff8d7e', 1); A.play('bad'); if (this.isMe(s)) { H.vib(90); this.my = -1; } }
  hon_ok([s, k, p]) { const a = this.A[s]; this.jp[s] = 1; FX.pop(a.x, 2.0, .4, '+' + p, '#ffd23f', 1.35); FX.confetti(a.x, 1.6, .5, 20, .6, 5); A.play(this.isMe(s) ? 'big' : 'cup'); if (this.isMe(s)) H.vib([30, 40, 30]); void k; }
  hon_no() { A.play('drop'); }
  hon_rv(g) { this.slots.forEach(s => { const a = this.A[s]; if (g[s] > 0) { this.jp[s] = 1; FX.pop(a.x, 2.0, .4, '+' + g[s], '#ffd23f', 1.15); } else if (g[s] < 0) FX.pop(a.x, 2.0, .4, 'ブブー −3', '#ff8d7e', .9); }); const m = g[this.me]; A.play(m > 0 ? 'big' : m < 0 ? 'bad' : 'cup'); if (m === (this.last() ? 20 : 10)) FX.confetti(this.A[this.me].x, 1.6, .5, 22, .6, 5); }

  /* ---------- ホスト ---------- */
  judge(s, k) {
    const W = this.W, q = this.q(), T = this.simT, x = this.last() ? 2 : 1; if (k === q.a) { const p = (10 + Math.round(10 * (1 - Math.min(1, W.rb / this.full())))) * x; this.add(s, p); W.gt[s] = p; W.ok[s]++; W.ks = k; W.ph = 3; W.t = U.q(T); this.hemit('ok', s, k, p); return; }
    W.out |= 1 << s; if (k >= 0) W.ng |= 1 << k; this.add(s, -5, 0); W.gt[s] = -5; W.ks = k; this.hemit('ng', s, k); const on = this.slots.filter(v => !(W.out >> v & 1)); if (!on.length || [0, 1, 2, 3].filter(i => !(W.ng >> i & 1)).length < 2) { W.ph = 3; W.who = -1; W.t = U.q(T); } else { W.ph = 1; W.who = -1; W.t = U.q(T + .7); this.cl = []; }
  }
  hostStep() {
    const W = this.W, T = this.simT, q = this.q(), lag = this.onl ? .24 : 0;
    if (W.ph === 0) { if (T > W.t + INTRO) { W.ph = 1; W.t = U.q(T); W.rb = 0; } return; }
    if (W.ph === 1) {
      const e = this.rd(); if (this.all) { if (this.slots.every(s => W.an[s]) || e > this.full() + WT + (this.onl ? .5 : 0)) { const g = [0, 0, 0, 0], x = this.last() ? 2 : 1, ok = this.slots.filter(s => W.an[s] && W.an[s][0] === q.a).sort((a, b) => W.an[a][1] - W.an[b][1]); ok.forEach((s, i) => { g[s] = OP[i] * x; W.ok[s]++; }); this.slots.forEach(s => { if (W.an[s] && W.an[s][0] !== q.a) g[s] = -3; this.add(s, g[s], 0); }); W.gt = g; W.rb = e; W.ph = 3; W.t = U.q(T); this.hemit('rv', ...g); } return; }
      if (this.cl.length) { this.cl.sort((a, b) => a.t - b.t); const c = this.cl.find(c => !(W.out >> c.s & 1)); if (c && T - c.t >= lag) { W.rb = U.q(Math.max(0, W.rb + Math.max(0, c.t - W.t))); W.ph = 2; W.who = c.s; W.ta = U.q(T); this.cl = []; this.hemit('bz', c.s); return; } }
      if (e > this.full() + WT) { W.rb = e; W.ph = 3; W.who = -1; W.t = U.q(T); this.hemit('no'); } return;
    }
    if (W.ph === 2) { if (T > W.ta + AT + lag * 2 || this.W.o[W.who] === '-') this.judge(W.who, -1); return; }
    if (T > W.t + 2.9 + Math.min(2.2, [...q.e].length * .075)) { if (this.last()) { let b = null; for (const s of this.slots) if (W.ok[s] && (!b || W.ok[s] > b[1])) b = [s, W.ok[s]]; this.finish(null, b ? 'いちばん 正解した人: ' + this.nm(b[0]) + '（' + b[1] + '問）' : ''); return; } W.q++; W.ph = 0; W.t = U.q(T); W.rb = 0; W.who = -1; W.out = 0; W.ng = 0; W.ks = -1; W.an = [null, null, null, null]; W.gt = [0, 0, 0, 0]; this.cl = []; }
  }
  timeUp() { this.finish(); }
  local(h) { for (const s of this.slots) this.jp[s] = Math.max(0, this.jp[s] - h * .45); /* 押したのに ほかの人が早かったとき */ if (this.pd && this.W.ph !== 1) this.pd = false; if (this.pd && this.simT - this.pt0 > 1.5) this.pd = false; }

  /* ---------- CPU ---------- */
  bot(a, b) {
    const W = this.W, s = a.s, lv = this.demo ? 2 : this.lv, q = this.q(); if (b.q !== W.q) { b.q = W.q; const m = q.s === 1 ? 1.5 : q.s === 4 ? 1.1 : 1; b.kn = Math.random() < [.5, .68, .88][lv] - (q.l ? [.12, .08, .03][lv] : 0); b.at = lv === 2 ? this.full() * U.rr(.78, 1.05) + U.rr(0, 2.2) * m : this.full() + (lv ? U.rr(.9, 5.2) : U.rr(2.6, 8)) * m; if (!b.kn) b.at = this.full() + U.rr(3.5, 9) + (Math.random() < .45 ? 99 : 0); b.w = U.rr(.9, 2.1); b.sent = 0; b.o = 0; /* ルール説明の映像: 1問めは「あなた」が正解。2問めは ほかの人が まちがえてから「あなた」が正解 */ if (this.demo) { const f = this.full(), od = W.q % 2; b.kn = !(od && s === 1); b.at = s === 0 ? f * (od ? .9 : .72) : od && s === 1 ? f * .55 : f + U.rr(2, 5); b.w = 1.5; } }
    if (b.o !== W.out) { b.o = W.out; b.at += U.rr(.5, 1.6); }
    if (this.all) { if (W.ph === 1 && !W.an[s] && !b.sent && this.rd() > Math.min(b.at, this.full() + 9.4)) { b.sent = 1; this.emit(s, 'an', W.q, b.kn ? q.a : (q.a + 1 + Math.floor(Math.random() * 3)) % 4, U.q(this.rd())); } return {}; }
    if (W.ph === 1 && !(W.out >> s & 1) && this.rd() > b.at && this.simT > W.t && this.simT - (b.bt || -9) > .6) { b.bt = this.simT; b.sent = 0; this.emit(s, 'bz', W.q, U.q(this.simT)); }
    if (W.ph === 2 && W.who === s && !b.sent && this.simT > W.ta + b.w) { b.sent = 1; const L0 = [0, 1, 2, 3].filter(i => !(W.ng >> i & 1) && i !== q.a); this.emit(s, 'an', W.q, b.kn || !L0.length ? q.a : U.pick(L0), 0); } return {};
  }
  packX() { return []; }
  scSub(s) { const W = this.W; return W.ph === 2 && W.who === s ? '回答中' : W.ph !== 3 && W.out >> s & 1 ? 'おやすみ' : this.all && W.ph === 1 && W.an[s] ? '回答ずみ' : W.ok[s] ? '正解 ' + W.ok[s] : ''; }

  /* ---------- 見た目 ---------- */
  build() {
    const T = this.map.th, k = this.map.k, N = { r: 0 }, at = R.at; this.st = R.makeStatic(() => {
      at('rcyl', 0, -.4, -.6, 6.2, .4, 3.6, T[0], { g: .6 }); at('disc', 0, .01, -.6, 5.9, 1, 3.3, R.mix(T[0], T[1], .25), { p: 13, c2: R.mix(T[0], T[1], .4), s: 12 }); for (let i = 0; i < 30; i++) { const a = i / 30 * U.TAU; at('sphl', Math.cos(a) * 6.05, .06, -.6 + Math.sin(a) * 3.45, .1, .1, .1, i % 2 ? T[2] : '#ffffff', { e: 1 }); }
      this.slots.forEach(s => { const a = this.A[s], c = this.col(s); at('rbox', a.x, .42, .72, 1.4, .84, .5, c); at('rbox', a.x, .9, .72, 1.56, .14, .62, '#fff5e4'); at('rbox', a.x, .45, .99, .94, .5, .06, R.mul(c, .7), N); });
      if (k === 'cls') { at('rbox', 0, 2.3, -3.6, 9.4, 3.5, .2, '#a9713f'); at('rbox', 0, 2.3, -3.48, 8.9, 3.0, .12, '#2f6b55'); for (const i of [-1, 1]) { at('rbox', i * 6.4, 1.6, -3.6, 2.4, 4.4, .3, '#8a5a3c', { p: 5, c2: '#744a30', s: 1.4 }); for (let j = 0; j < 9; j++) at('rbox', i * 6.4 + (j % 3 - 1) * .62, .7 + Math.floor(j / 3) * 1.05, -3.36, .5, .75, .3, ['#e5533d', '#2f8bff', '#ffc21a', '#35c46a'][j % 4]); } }
      else for (let i = 0; i < 11; i++) { const x = (i - 5) * 1.5; at('rbox', x, 1.6, -3.6, 1.3, 4.4, .3, i % 2 ? T[1] : R.mix(T[0], T[1], .35)); if (k !== 'sea') at('star', x, 2.9 + (i % 2) * .5, -3.4, .3, .1, .3, T[2], { e: .7 }); }
      const O = K.O; if (k === 'fes') { for (const i of [-1, 1]) { O.toro(i * 4.6, -2.2, 1.3); O.taiko(i * 6, -2.4, .8); } TW.Mo.lanternLine([-6.4, 5.7, -3.2], [6.4, 5.7, -3.2], 11, ['#ffb347', '#ff6b52', '#ffd86b'], .9, .9); } if (k === 'sea') for (let i = 0; i < 9; i++) { const x = (i - 4) * 1.6; for (let j = 0; j < 5; j++) at('sphl', x + Math.sin(j + i) * .14, .1 + j * .42, -2.9, .13, .3, .1, i % 2 ? '#ff7a9a' : '#4fc08a'); } if (k === 'spc') { O.planet(-5.4, -3, 1); O.crystal(4.9, -2.5, 1.5, 1, '#7ad9ff'); O.crystal(5.9, -2.8, 1.1, 2, '#d58bff'); } if (k === 'swe') { O.lolly(-4.9, -2.4, 1.4, 0); O.lolly(5.4, -2.4, 1.3, 2); O.cake(-6.1, -2.6, 1.1, 1); O.cane(4.5, -2.5, 1.3); }
    });
    this.el = H.ui('<div class="hy' + (this.all ? ' al' : '') + '"><div class="hyb"><div class="hyh"><i></i><span></span><em>ラスト！ 点が2ばい</em></div><div class="hyt"></div><div class="hye"></div><div class="hyn"></div><div class="hym"></div></div><div class="hya"><button class="hyz"><b>早押し！</b><small></small></button><div class="hyc">' + [0, 1, 2, 3].map(i => '<button data-i="' + i + '" style="--c:' + CC[i] + '"><i>' + (i + 1) + '</i><span></span></button>').join('') + '</div></div></div>').firstChild; const $ = s => this.el.querySelector(s); this.eS = $('.hyh i'); this.eN = $('.hyh span'); this.eT = $('.hyt'); this.eE = $('.hye'); this.eO = $('.hyn'); this.eM = $('.hym'); this.eZ = $('.hyz'); this.eC = $('.hyc'); this.eB = [...this.el.querySelectorAll('.hyc button')]; this.vk = {};
    const un = () => { try { A.unlock(); } catch (q) { /* 音なしで つづける */ } }; this.eZ.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); un(); this.buzz(); }); this.eB.forEach((b, i) => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); un(); this.press(i); }));
    if (!this.demo) I.onKey = c => { const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(c), n = ['Numpad1', 'Numpad2', 'Numpad3', 'Numpad4'].indexOf(c), j = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'].indexOf(c), k = i >= 0 ? i : n >= 0 ? n : j; if (['Space', 'Enter'].includes(c)) { this.buzz(); return true; } if (k < 0) return false; this.press(k); return true; };
  }
  mkCam() { const P = L.port, n = this.slots.length, x = (n - 1) / 2 * 1.8 + 1.05; return R.fit({ pts: [[-x, 0, .9], [x, 0, .9], [-x, 2.5, 0], [x, 2.5, 0]], pitch: 8, fov: 30, ml: P ? .03 : .575, mr: .03, mt: P ? .455 : .36, mb: P ? .35 : .1 }); }
  draw(dt) {
    const t = R.t, W = this.W, T = this.map.th, at = R.at; R.drawStatic(this.st); for (const k of [-1, 1]) R.light(k * 3.4, 3.4, 2.6, 8, k > 0 ? T[1] : T[2], .5);
    /* うしろの かんばん: いまの教科 */ if (this.simT > 0) { const q = this.q(), y = this.map.k === 'cls' ? 3.2 : 3.75; if (this.map.k !== 'cls') { at('rbox', 0, y, -3.25, 3.7, 1.3, .16, '#fff5e4'); at('rbox', 0, y, -3.2, 3.44, 1.06, .16, SC[q.s]); } R.save(); R.move(0, y, -3.06); R.decal(R.label(HQ.SUB[q.s], { c: '#ffffff', o: this.map.k === 'cls' ? '#1f4a3a' : 'rgba(0,0,0,.35)', w: 384, h: 128, fs: 104 }), 3.0, 1.0); R.restore(); }
    this.slots.forEach(s => {
      const a = this.A[s], on = !this.all && W.ph === 2 && W.who === s, an = this.all && W.ph === 1 && !!W.an[s], bad = W.out >> s & 1 || W.ph === 3 && W.gt[s] < 0, j = this.jp[s] > 0 ? Math.abs(Math.sin(t * 9)) * .32 : 0, pr = this.simT - this.sd[s] < .25 && this.simT >= this.sd[s]; this.hp[s] = U.damp(this.hp[s], on || this.jp[s] > .2 || an ? 1 : 0, 16, dt); const hp = this.hp[s], c = this.col(s);
      this.animal(a, { y: j, cheer: this.jp[s] > 0, eye: bad ? 'x' : this.jp[s] > 0 ? 'h' : on ? 'w' : undefined, armR: pr || on && Math.sin(t * 8) > .6 ? [.3, 1.3] : undefined, look: on ? 0 : W.ph === 2 && W.who >= 0 ? cl((this.A[W.who].x - a.x) * .35, -.7, .7) : Math.sin(t * 1.3 + s * 2) * .22, nod: bad ? .25 : 0,
        /* 頭の上の「？」。押すと ぴょこんと 立つ */ onHead: () => { at('rcyl', 0, .36, 0, .2, .12, .2, '#ffffff'); at('rcyl', 0, .4, 0, .14, .12, .14, c); R.save(); R.move(0, .5, 0); R.rx((1 - hp) * -1.35); at('cyls', 0, 0, 0, .025, .26 + hp * .14, .025, '#c9ccd8'); R.move(0, .52 + hp * .16, 0); at('rbox', 0, 0, 0, .44, .44, .08, on || this.jp[s] > .2 ? '#ffd23f' : '#fff4d0', { e: on || this.jp[s] > .2 ? .8 : .1 }); if (hp > .3) { R.move(0, 0, .05); R.decal(R.label(this.jp[s] > .2 ? '○' : '？', { c: '#e5352d', w: 128, h: 128, fs: 104 }), .42, .42); } R.restore(); } });
      at('rcyl', a.x, .97, .72, .27, .1, .27, on ? '#ffe14a' : '#ff4a3d', { g: 1, e: on ? 1 : .12 }); if (on) { R.light(a.x, 3, 1.6, 5, '#fff0b0', .9); R.glow(a.x, 1.02, .95, 1.7, '#ffd23f', .35); } this.tag(a, 2.5 + hp * .3);
    });
  }
  hud() {
    const W = this.W, V = this.vk, set = (n, v, f) => { if (V[n] !== v) { V[n] = v; f(v); } }, me = this.mine() && !this.demo, dm = this.demo, vs = this.me; this.timerTxt = Math.min(this.NQ, W.q + 1) + '/' + this.NQ;
    if (this.t < 0) { set('q', 'x', () => { this.eS.textContent = 'クイズ'; this.eS.style.setProperty('--c', '#8a4be0'); this.eN.textContent = 'まもなく 第1問！'; this.eT.innerHTML = ''; this.eE.textContent = ''; }); set('m', 'wait', v => { this.el.className = 'hy ' + v + (this.all ? ' al' : ''); }); return; }
    const q = this.q(), T = this.simT, e = this.rd(), n = W.ph === 0 ? 0 : W.ph === 3 ? q.L : Math.min(q.L, Math.floor(e * CPS) + (e > 0 ? 1 : 0)), out = !!(W.out >> vs & 1), my = W.ph === 2 && W.who === vs, who = W.who >= 0 && this.A[W.who];
    set('q', W.q + ':' + (W.ph === 0), () => { this.eS.textContent = HQ.SUB[q.s]; this.eS.style.setProperty('--c', SC[q.s]); this.eN.textContent = '第' + (W.q + 1) + '問　' + (q.l ? '高校' : '中学'); if (W.ph === 0) A.play('taiko'); this.eB.forEach((b, i) => { b.lastChild.textContent = q.c[i]; }); V.n = -1; });
    set('la', this.last(), v => { this.el.firstChild.classList.toggle('la', v); }); set('n', n, v => { const Q = [...q.q]; this.eT.innerHTML = W.ph === 0 ? '' : U.esc(Q.slice(0, v).join('')) + '<u>' + U.esc(Q.slice(v).join('')) + '</u>'; if (v && v < q.L && v % 2 && !dm) A.at('tick', .12); });
    /* 画面の状態: wait=まつ rd=早押しできる ch=自分が えらぶ ot=ほかの人が 回答中 sl=答え */
    const sp = !dm && !this.slots.includes(vs), m = W.ph === 0 ? 'wait' : W.ph === 3 ? 'sl' : this.all ? (sp ? 'ot' : 'ch') : W.ph === 2 ? (my ? 'ch' : 'ot') : out || sp ? 'wait' : 'rd'; set('m', m, v => { this.el.className = 'hy ' + v + (this.all ? ' al' : ''); });
    set('z', (this.pd ? 1 : 0) + (out ? 2 : 0) + (L.touch ? 4 : 0) + (W.ph === 0 ? 8 : 0) + (sp ? 16 : 0), v => { this.eZ.className = 'hyz' + (v & 1 ? ' pd' : ''); this.eZ.firstChild.textContent = v & 16 ? 'おうえん中' : v & 2 ? 'おやすみ' : v & 8 ? 'まもなく…' : v & 1 ? 'おした！' : '早押し！'; this.eZ.lastChild.textContent = v & 16 ? '1対1の 勝負を 見ています' : v & 2 ? 'この問題は もう答えられない' : v & 4 ? 'わかったら おす' : 'スペースキー'; });
    this.eB.forEach((b, i) => { const c = W.ph === 3 ? (i === q.a ? 'ok' : W.ng >> i & 1 || this.all && W.an[vs] && W.an[vs][0] === i ? 'ng' : 'dim') : W.ng >> i & 1 ? 'ng' : this.my === i || this.all && dm && W.an[vs] && W.an[vs][0] === i ? 'sel' : (this.my >= 0 || !my && !this.all) ? 'dim' : ''; if (b._c !== c) { b._c = c; b.className = c; } });
    /* 1行の おしらせ */ let t = ''; if (this.simT < (this.nt || -1)) t = this.nx; else if (W.ph === 2) t = my ? '4つから えらぼう！' : (who ? this.nm(W.who) : '') + ' が 回答中…'; else if (W.ph === 1 && e > this.full() + WT - 4) t = 'あと ' + Math.max(0, Math.ceil(this.full() + WT - e)) + '秒'; else if (W.ph === 1 && this.all && this.my >= 0) t = 'ほかの人を まっています'; else if (W.ph === 3 && W.who < 0 && !this.all) t = '正解は…'; set('o', t, v => { this.eO.textContent = v; this.eO.className = 'hyn' + (v ? ' on' : ''); });
    set('e', W.ph === 3 ? q.e || '' : '', v => { this.eE.textContent = v; this.eE.className = 'hye' + (v ? ' on' : ''); });
    const f = W.ph === 2 ? cl(1 - (T - W.ta) / AT, 0, 1) : W.ph === 1 ? cl(1 - (e - this.full()) / WT, 0, 1) : 0, w = Math.round(f * 100); set('b', w, v => { this.eM.style.width = v + '%'; this.eM.classList.toggle('hot', v < 35); }); void me; void PI;
  }
}
TW.HayaG = Haya;
const sg = (o, k, d, V) => '<div class="seg" data-o="' + k + '">' + V.map(q => '<button data-v="' + q[0] + '" class="' + ((o[k] === undefined ? d : o[k]) === q[0] ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>', SB = [['a', 'ぜんぶ'], ['0', '国語'], ['1', '数学'], ['2', '理科'], ['3', '社会'], ['4', '英語']], LV = [['2', 'まぜる'], ['0', '中学'], ['1', '高校']], fix = o => { if (!SB.some(q => q[0] === o.hs)) o.hs = 'a'; if (!LV.some(q => q[0] === o.hl)) o.hl = '2'; if (!['0', '1', '2', 'c'].includes(o.hn)) o.hn = '0'; if (!['0', '1'].includes(o.hm)) o.hm = '0'; return o; };
TW.def({ id: 'haya', n: '早押しクイズ王', sub: '国語・数学・理科・社会・英語', cols: ['#2f6b55', '#ffd23f'], orient: 'any', dur: 3000, bgm: 'quiz', mapd: MAPS, mapL: '会場', cls: Haya, score: v => v + '点',
  opts: o => { fix(o); return '<span>教科</span>' + sg(o, 'hs', 'a', SB) + '<span>むずかしさ</span>' + sg(o, 'hl', '2', LV) + '<span>問題の数</span>' + sg(o, 'hn', '0', [['0', '10問'], ['1', '15問'], ['2', '20問']]) + '<span>答えかた</span>' + sg(o, 'hm', '0', [['0', '早押し'], ['1', 'みんなで4択']]); },
  inf: o => { const p = fix(Object.assign({}, o)); return '<em>' + SB.find(q => q[0] === p.hs)[1] + '</em><em>' + LV.find(q => q[0] === p.hl)[1] + '</em><em>' + (NN[p.hn] || 10) + '問</em>' + (p.hm === '1' ? '<em>みんなで4択</em>' : ''); }, cupOpt: () => ({ hs: 'a', hl: '2', hn: 'c', hm: '0' }), pack: o => { const p = fix(Object.assign({}, o)); return { q: pick(p), m: +p.hm }; },
  ctl: (t, m) => m ? [['早押し！', '答えが わかったら おす', 'A'], ['4つの答え', '正しいものを タップ']] : [['スペース', '早押し'], ['1〜4', '答えを えらぶ']], pad: () => ['none', null, null] });
})();
