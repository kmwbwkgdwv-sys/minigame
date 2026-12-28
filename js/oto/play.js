/* play.js — 音ゲーの なかみ(たたく・判定・点数・CPU)
 *  みんなが 同じ曲・同じ譜面を 同時に たたく。判定は それぞれの端末で 決めて、点数と コンボだけを 配る。
 *  cfg.opt = { mp:曲の番号, df:むずかしさ 0〜3, sp:ノーツの速さ 0〜3(全員 同じ), oj:1=おじゃまあり, sg:作ったステージの しるし(js/oto/store.js) }
 *  音符は 3つ: ふつう / 長押し(h=長さ) / 連打(this.rl。4つの列の どこを たたいても 1回と 数える) */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Input: I, Layout: L } = TW, N = TW.Net, O = TW.Oto;
const S0 = O.S0 = 2.6; /* はじまってから 曲が 鳴りだすまで */
O.WIN = [[.075, .125, .185], [.062, .108, .16], [.052, .092, .138], [.046, .082, .125]]; /* ぴったり・いいね・おしい(秒) */
O.JN = ['ミス', 'おしい', 'いいね', 'ぴったり']; O.JC = ['#9aa6c8', '#7fd8ff', '#8ef07a', '#ffe14a']; const JV = [0, .4, .72, 1];
O.OJ = [['けむり玉', '#d5dbe8'], ['スピードアップ', '#ff8a4a'], ['ゆらゆら', '#8fd0ff']];
/* 点数(100000点が まんてん): 正かくさ 9割 + 最大コンボ 1割 */
O.pts = (v, mx, n) => Math.round((v * 90000 + mx * 10000) / Math.max(1, n));
O.rank = p => p >= 95000 ? 'S' : p >= 88000 ? 'A' : p >= 76000 ? 'B' : p >= 60000 ? 'C' : 'D';
/* 自己ベスト(この端末だけ) */
O.best = TW.U.store.get('otobest', {}) || {}; O.bestOf = (k, df) => O.best[k + '/' + df] || null;
O.setBest = (k, df, r) => { const id = k + '/' + df, b = O.best[id]; const q = b ? { p: Math.max(b.p, r.p), f: Math.max(b.f || 0, r.f || 0), n: (b.n || 0) + 1 } : { p: r.p, f: r.f || 0, n: 1 }, nw = !b || r.p > b.p; O.best[id] = q; const ks = Object.keys(O.best); if (ks.length > 400) delete O.best[ks[0]]; TW.U.store.set('otobest', O.best); return nw ? (b ? r.p - b.p : r.p) : 0; };
const KEYS = [['KeyD', 'KeyA', 'Digit1', 'ArrowLeft'], ['KeyF', 'KeyS', 'Digit2', 'ArrowDown'], ['KeyJ', 'KeyK', 'Digit3', 'ArrowUp'], ['KeyK', 'KeyL', 'Digit4', 'ArrowRight']], KM = {}; O.KN = ['D', 'F', 'J', 'K'];
[['KeyD', 0], ['KeyF', 1], ['KeyJ', 2], ['KeyK', 3], ['KeyS', 0], ['KeyL', 3], ['Digit1', 0], ['Digit2', 1], ['Digit3', 2], ['Digit4', 3], ['ArrowLeft', 0], ['ArrowDown', 1], ['ArrowUp', 2], ['ArrowRight', 3]].forEach(q => { KM[q[0]] = q[1]; }); O.KM = KM; void KEYS;

class Oto extends TW.Game {
  init() { this.setSrc(O.source(this.cfg.opt, this.mp)); }
  setSrc(S) {
    this.src = S; this.df = S.df; this.key = S.key; this.S0 = S0;
    this.ln = S.len; const all = S.nt.map(q => ({ t: q[0] / 1000, l: q[1], h: q[2] / 1000, k: q[3] || 0, i: 0, j: -1, tj: -1, two: 0 })), nt = this.nt = all.filter(q => q.l < 4); nt.forEach((q, i) => { q.i = i; if (i && Math.abs(q.t - nt[i - 1].t) < .004) q.two = nt[i - 1]; });
    /* 連打。n:めあての 回数 c:たたいた回数 u:点の おもみ(音符 いくつ分か) s:もう もらった分 */ const rl = this.rl = all.filter(q => q.l === 4 && q.h > .2).map(q => Object.assign(q, this.rst(q))); this.rp = 0; this.kb = 0; /* 連打の すぐ後の音符は、いきおいで 早く たたいてしまっても 数えない */ for (const r of rl) for (const q of nt) if (q.t > r.t + r.h - .05 && q.t < r.t + r.h + .42) q.ar = 1;
    const nh = nt.filter(q => q.h).length; /* tot=点の 分母 / nj=判定の 数 */ this.tot = nt.length + nh + rl.reduce((s, q) => s + q.u, 0); this.nj = nt.length + nh + rl.length; const end = all.reduce((m, q) => Math.max(m, q.t + q.h), 0); this.dur = S0 + Math.max(end + 1.3, Math.min(S.len, end + 3.5)) + .3; this.end = end;
    this.win = O.WIN[U.clamp(S.wd === undefined ? S.df : S.wd, 0, 3)]; this.p = 0; this.p1 = 0; this.hd = [null, null, null, null]; this.fg = new Map(); this.kd = [0, 0, 0, 0]; this.lit = [0, 0, 0, 0]; this.oj = [null, null, null, null]; this.noTimer = true; this.sg = 0; this.jt = null;
    for (const s of this.slots) { const a = this.A[s]; if (a.c) continue; Object.assign(a, { x: 0, z: 0, dir: 0, pts: 0, v: 0, cb: 0, mx: 0, c: [0, 0, 0, 0], n: 0, ln: 0, lj: -1, ljn: 0, hL: 0, hR: 0, no: 30, sad: 0, big: 0, rt: 0 }); a.vdir = 0; }
    /* 説明の 映像は、長押しと 連打が 両方 見られる所から(なければ いちばん もりあがる所) */ if (this.demo !== undefined || this.cfg.n === -7) { let bs = null; for (const r of rl) { if (r.t < 9 || r.t + r.h > this.ln - 3) continue; const n = nt.filter(q => q.h > .5 && q.t > r.t - 8 && q.t < r.t).length; if (!bs || n > bs[1]) bs = [r.t - 7.6, n]; } if (bs) this.demoT = Math.max(1, S0 + bs[0]); else { let c = S.secs.filter(q => q[1] >= 3 && q[0] < this.ln - 16)[0] || S.secs.filter(q => q[1] >= 2 && q[0] < this.ln - 14)[0] || [0]; if (S.sgn) { /* 作ったステージ: 音符が いちばん 多い所 */ let b = -1; c = [0]; for (let i = 0; i < nt.length; i += 3) { let k = 0; for (let m = i; m < nt.length && nt[m].t < nt[i].t + 18; m++) k++; if (k > b) { b = k; c = [nt[i].t]; } } } this.demoT = Math.max(1, S0 + c[0] - 1.6); } }
    if (!this.demo && !this.trial && O.used) O.used(this.mp); this.look0(); I.onPtr = (ty, p, e) => this.ptr(ty, p, e); I.onKey = c => this.keyDn(c); /* 映像の時は、これから 遊ぶ曲の 用意を じゃましない */ if (!this.demo) S.need(); this.ui0();
  }
  /* ネットの時計で 見た 曲の 今(秒)。0=曲の あたま */
  net() { return (N.now() - this.cfg.t0) / 1000 - S0; }
  /* 耳に 聞こえている 所。音が 出ていない時は ネットの時計 */
  now(ts) { if (!this.demo) { const p = O.cur.k === this.key ? O.pos(ts) : null; if (p !== null) return p; } return this.net() - (ts ? Math.max(0, performance.now() - ts) / 1000 : 0); }
  mePlay() { return this.isMe(this.me) && !this.away && this.live(); }
  /* ---------- 指と キー ---------- */
  laneAt(x) { const e = this.lx; if (!e) return -1; for (let l = 0; l < 4; l++) if (x < e[l + 1]) return l; return 3; }
  ptr(ty, p, e) {
    if (ty === 'down') { if (this.demo || !this.isMe(this.me) || this.W.ov || this.t < -1) return false; if (e.pointerType === 'mouse' && e.button) return false; if (p.y < L.h * .2) return false; const l = this.laneAt(p.x); if (l < 0) return false; I.by = e.pointerType === 'mouse' ? 'mouse' : 'touch'; this.fg.set(e.pointerId, l); this.press(l, this.stamp(e), 'p' + e.pointerId, p.x); return true; }
    if (ty === 'up') { if (this.fg.delete(e.pointerId)) this.rel('p' + e.pointerId, this.stamp(e)); return false; }
    return this.fg.has(e.pointerId);
  }
  stamp(e) { const n = performance.now(), s = e && e.timeStamp; return s > 0 && n - s < 400 && s <= n + 1 ? s : n; }
  keyDn(c) { const l = KM[c]; if (l === undefined || this.demo || !this.isMe(this.me)) return false; I.by = 'key'; this.kc = this.kc || {}; this.kc[c] = l; this.press(l, this.stamp(window.event), 'k' + c); return true; }
  held(id) { return id[0] === 'p' ? this.fg.has(+id.slice(1)) : id[0] === 'g' ? !!this.gp && !!this.gp[+id.slice(1)] : !!I.keys[id.slice(1)]; }
  /* ---------- 連打 ---------- */
  rst(q) { return { n: q.k || O.rollN(q.h, this.df < 4 ? this.df : 1), c: 0, s: 0, u: U.clamp(Math.round(q.h * 2), 3, 6), j: -1 }; }
  /* いま たたける 連打 */
  rollAt(t) { for (let i = this.rp; i < this.rl.length; i++) { const r = this.rl[i]; if (r.t > t + .16) break; if (t <= r.t + r.h + .05) return r; } return null; }
  /* 1回 たたいた。me=自分(と 映像の 先頭)だけ 音と 絵を 出す */
  rollHit(a, r, l, me) {
    r.c++; a.rt++; if (r.c <= r.n) { const d = r.c === r.n ? r.u - r.s : r.u / r.n; r.s += d; a.v += d; a.pts = O.pts(a.v, a.mx, this.tot); } if (me) { this.kb = 1; A.pk = Math.min(1, r.c / r.n); if (!this.demo || this.snd) O.tap(r.c > r.n ? 'otp' : 'otd'); this.rfx(r, l); } if (r.c === r.n) this.rollEnd(a, r, 3, me);
  }
  rollEnd(a, r, g, me) {
    r.j = g; a.c[g]++; if (g) { a.cb += Math.max(1, Math.round(r.u * Math.min(1, r.c / r.n))); if (a.cb > a.mx) a.mx = a.cb; } else { a.cb = 0; a.sad = 1; a.no = 30; } a.pts = O.pts(a.v, a.mx, this.tot); a.lj = g; a.ljn = (a.ljn + 1) % 1000; this.ojc(a);
    if (me) this.rdone(r, g);
  }
  /* ---------- 音の おくれを 自動で 合わせる ----------
   * ワイヤレスの イヤホンなどは 音が おくれて 聞こえる。たたいた時の ずれが いつも 同じ向きなら、その分だけ ノーツを ずらす。
   * ずらした後に ずれが 小さく なれば そのまま。変わらなければ、音では なく 目で 合わせている人なので もとに もどす。
   * みんな 同じ しくみで、だれも 設定しなくてよい */
  learn(l, t) {
    if (this.demo || O.cur.k !== this.key || !O.cur.on || O.moving()) return; let b = null; for (let i = Math.max(0, this.p - 8); i < this.nt.length; i++) { const q = this.nt[i]; if (q.t > t + .3) break; if (q.l !== l || q.lr || q.ar || t - q.t > .3) continue; if (!b || Math.abs(t - q.t) < Math.abs(b[0])) b = [t - q.t, q]; } if (!b) return;
    b[1].lr = 1; const D = this.ds || (this.ds = []), T = this.dt; D.push(b[0]); if (D.length > 14) D.shift(); if (D.length < (T ? 8 : 10)) return; const md = v => v.sort((p, q) => p - q)[v.length >> 1], m = md(D.slice()), w = md(D.map(x => Math.abs(x - m)));
    if (T) { /* たしかめ */ this.dt = null; this.ds = []; if ((T.m - m) * Math.sign(T.k) < Math.abs(T.k) * .5) { O.shift(-T.k); O.eye = T.m; } return; }
    if (w > .037 || Math.abs(m) < .036 || (O.eye && Math.abs(m - O.eye) < .05)) return; const k = O.shift(U.clamp(m, -.16, .16)); this.ds = []; if (k) this.dt = { m, k };
  }
  /* ---------- たたく ---------- */
  press(l, ts, id, x) {
    const a = this.A[this.me]; if (!a) return; const t = this.now(ts); this.lit[l] = 1; this.swing(a, l); a.n++; a.ln = l; if (!this.mePlay()) { O.tap('otk'); return; }
    let q = this.find(l, t); const r = this.rollAt(t); if (r && !(q && t < r.t && Math.abs(q.t - t) <= this.win[1])) { this.rollHit(a, r, l, 1); return; } this.learn(l, t); if (q && q.ar && q.t - t > this.win[1]) q = null; if (!q && x !== undefined) { /* さかい目の 近くを たたいた時は となりの列も みる */ const e = this.lx, w = e[2] - e[1], u = x - (l ? e[l] : e[1] - w), nb = u < w * .22 && l ? l - 1 : u > w * .78 && l < 3 ? l + 1 : -1; if (nb >= 0) { q = this.find(nb, t); if (q) { this.lit[nb] = 1; } } }
    if (!q) { O.tap('otk'); return; } const d = t - q.t, ad = Math.abs(d), W = this.win, g = ad <= W[0] ? 3 : ad <= W[1] ? 2 : 1; q.j = g; q.at = t; this.judge(a, g, q.l, d); if (q.h) { this.hd[q.l] = { q, id, g }; } O.tap(g === 3 ? 'otp' : g === 2 ? 'oti' : 'ote');
  }
  /* 列 l の、いま たたける ノーツ */
  find(l, t) { const W = this.win[2]; let b = null; for (let i = this.p; i < this.nt.length; i++) { const q = this.nt[i]; if (q.t > t + W) break; if (q.l !== l || q.j >= 0 || q.t < t - W) continue; if (!b) { b = q; continue; } /* 2つとも とどく時は、前のを のがしていて つぎの方が ずっと近ければ つぎ */ if (t - b.t > this.win[1] && Math.abs(q.t - t) < t - b.t) { b.j = 0; this.judge(this.A[this.me], 0, b.l, 0); if (b.h) { b.tj = 0; this.judge(this.A[this.me], 0, b.l, 0); } b = q; } break; } return b; }
  rel(id, ts) { for (let l = 0; l < 4; l++) { const h = this.hd[l]; if (h && h.id === id) this.tail(l, this.now(ts)); } }
  /* のばす音の おわり */
  tail(l, t) { const h = this.hd[l]; if (!h) return; this.hd[l] = null; const q = h.q, r = q.t + q.h - t; if (q.tj >= 0) return; const g = r <= this.win[2] + .03 ? 3 : r < q.h * .25 ? 1 : 0; q.tj = g; if (this.mePlay()) { this.judge(this.A[this.me], g, l, 0, 1); O.tap(g ? 'otr' : 'otk'); } }
  judge(a, g, l, d, tl) {
    a.c[g]++; a.v += JV[g]; if (g) { a.cb++; if (a.cb > a.mx) a.mx = a.cb; } else { a.cb = 0; a.sad = 1; a.no = 30; } a.pts = O.pts(a.v, a.mx, this.tot); a.lj = g; a.ljn = (a.ljn + 1) % 1000; this.ojc(a);
    if (a.s === this.me && (this.isMe(a.s) || this.demo)) { this.say(g, d, tl); if (g) this.pop(l, g); if (a.cb && a.cb % 50 === 0) this.big(a.cb); }
  }
  /* つなげた人から おじゃまが とぶ */
  ojc(a) { if (this.cfg.opt.oj && a.mine && a.cb >= a.no) { a.no += 40; this.emit(a.s, 'oj', Math.floor(Math.random() * 3)); } }
  swing(a, l) { if (l < 2) a.hL = 1; else a.hR = 1; }
  on_oj(s, [k]) { const n = O.OJ[k]; for (const f of this.foes(s)) this.oj[f] = { k, t: this.simT }; this.ojs = { s, n, t: 0 }; if (this.isMe(this.me) && !this.same(s, this.me)) { H.vib(50); this.note('じゃま', this.nm(s) + ' の おじゃま「' + n[0] + '」！', n[1]); } else if (s === this.me) this.note('', 'おじゃま「' + n[0] + '」を おくった！', '#ffe14a'); }
  bad(s) { const o = this.oj[s]; return o && this.simT - o.t < 5 ? o.k : -1; }
  step(a) { a.vx = a.vz = a.vy = 0; }
  /* 立つ所は 端末ごとに ちがう(縦画面と 横画面)ので、ほかの端末の 場所は つかわない */ ghost() {}
  bot() { return {}; }
  /* CPU(この端末が 動かす分)。うまさは つよさと むずかしさで かわる */
  bots() {
    const t = this.demo ? this.net() : this.simT - S0, nt = this.nt; for (const s of this.slots) { const a = this.A[s]; if (!a.mine || (this.isMe(s) && !this.away)) continue; const b = this.brain[s]; if (b.i === undefined) { b.i = 0; while (b.i < nt.length && nt[b.i].t < t) b.i++; b.r = null; b.hs = []; b.sk = U.rr(-.05, .05); b.ri = 0; while (b.ri < this.rl.length && this.rl[b.ri].t < t) b.ri++; b.R = null; }
      const top = this.demo && s === 0; this.botR(a, b, t, top); while (b.i < nt.length) { const q = nt[b.i]; if (b.r === null || b.r === undefined) { const p = top ? 1 : U.clamp([.5, .68, .85][this.lv] + b.sk - (this.bad(s) >= 0 ? .15 : 0) - (this.df < 4 ? Math.max(0, this.df - 1) * .05 : U.clamp((this.src.lv - 6) * .025, 0, .15)) + (a.cb > 20 ? .03 : 0), .2, .96), x = Math.random(); b.r = x < p ? 3 : x < p + (1 - p) * .5 ? 2 : x < p + (1 - p) * .78 ? 1 : 0; b.d = top ? U.rr(-.004, .01) : b.r === 3 ? U.rr(-.03, .03) : b.r ? U.rr(.03, .1) : .16; } if (t < q.t + b.d) break; if (b.r) { a.n++; a.ln = q.l; this.swing(a, q.l); if (q.h) b.hs.push([q.t + q.h, q.l, top || Math.random() < .93]); if (top) { q.j = 3; this.lit[q.l] = 1; if (q.h) this.hd[q.l] = { q, id: 'd', g: 3 }; if (this.snd) O.tap('otp'); } } this.judge(a, b.r, q.l, 0); if (!b.r && q.h) this.judge(a, 0, q.l, 0); if (top && this.onHit) this.onHit(q); b.i++; b.r = null; }
      for (let i = b.hs.length - 1; i >= 0; i--) if (t >= b.hs[i][0]) { const h = b.hs.splice(i, 1)[0]; this.judge(a, h[2] ? 3 : 0, h[1], 0, 1); if (top) { const e = this.hd[h[1]]; if (e) { e.q.tj = 3; this.hd[h[1]] = null; } } } }
  }
  /* CPUの 連打。つよいほど 速い */
  botR(a, b, t, top) {
    const r = this.rl[b.ri]; if (!r || t < r.t) return; if (!b.R) { b.R = top ? r : Object.assign({}, r, this.rst(r)); b.rr = top ? r.n / (r.h * .74) : r.n / r.h * U.rr(.8, 1.12) * [.72, 1.02, 1.3][this.lv]; }
    const R2 = b.R, e = Math.min(r.h, t - r.t); while (R2.c < Math.floor(e * b.rr)) { const l = R2.c % 2 ? 2 + (R2.c >> 1) % 2 : (R2.c >> 1) % 2; a.n++; a.ln = l; this.swing(a, l); if (top) this.lit[l] = 1; this.rollHit(a, R2, l, top); }
    if (t >= r.t + r.h) { if (R2.j < 0) this.rollEnd(a, R2, this.rg(R2), top); b.R = null; b.ri++; }
  }
  /* とどかなかった 連打の 判定 */
  rg(r) { const k = r.c / r.n; return k >= .7 ? 2 : k >= .3 ? 1 : 0; }
  local(h, live) {
    if (this.src.wait) { /* 途中から 来た人: 作ったステージが とどいたら 譜面を ならべる */ const S = O.source(this.cfg.opt, this.mp); if (!S.wait) { const b = this.brain; this.setSrc(S); for (const q of b) q.i = undefined; const n = this.net(); while (this.p < this.nt.length && this.nt[this.p].t < n + .3) { const q = this.nt[this.p++]; q.j = 3; q.au = 1; if (q.h) q.tj = 3; } while (this.rp < this.rl.length && this.rl[this.rp].t < n + .1) { const r = this.rl[this.rp++]; r.j = 3; r.au = 1; } } }
    const a = this.A[this.me]; if (live) this.bots(); const t = this.now(), nt = this.nt, W = this.win[2];
    /* 指を はなした・キーを はなした のを 見のがさない */
    if (!this.demo) { O.slide(h); this.pads(); for (let l = 0; l < 4; l++) { const e = this.hd[l]; if (e) { if (t >= e.q.t + e.q.h) this.tail(l, t); else if (!this.held(e.id)) this.tail(l, t); } } }
    if (live && a && a.mine && this.mePlay()) { while (this.p < nt.length && (nt[this.p].j >= 0 || nt[this.p].t < t - W)) { const q = nt[this.p]; if (q.j < 0) { q.j = 0; this.judge(a, 0, q.l, 0); if (q.h) { q.tj = 0; this.judge(a, 0, q.l, 0); } } this.p++; } }
    else if (!this.demo) { for (let l = 0; l < 4; l++) this.hd[l] = null; while (this.p < nt.length && nt[this.p].t < t - .01) { const q = nt[this.p]; if (q.j < 0) { q.j = 3; q.au = 1; if (q.h) q.tj = 3; } this.p++; } }
    else while (this.p < nt.length && nt[this.p].t < t - .3) this.p++;
    /* 連打の おわり */ while (this.rp < this.rl.length && t > this.rl[this.rp].t + this.rl[this.rp].h + .06) { const r = this.rl[this.rp++]; if (r.j >= 0 || this.demo) continue; if (live && a && a.mine && this.mePlay()) this.rollEnd(a, r, this.rg(r), 1); else { r.j = 3; r.au = 1; } } this.kb = Math.max(0, this.kb - h * 7);
    /* さいごまで ミスなし */ if (live && a && a.mine && !this.fcd && this.mePlay() && a.c[0] + a.c[1] + a.c[2] + a.c[3] >= this.nj && this.nj > 9) { this.fcd = 1; if (!a.c[0]) { this.note('fc', a.c[1] + a.c[2] ? 'フルコンボ！' : 'ぜんぶ ぴったり！', '#ffe14a'); A.play('otfc'); FX.confetti(0, 1.2, -1, 46, 2.2, 6); } }
    this.sg -= h; if (this.sg <= 0 && !this.demo && !this.W.ov) { this.sg = .4; const n = this.net(); if (n > -1.7 && n < this.ln) O.sync(this.key, n); }
  }
  /* ゲームパッド: 十字 左・右 / L1 = 左の2列、X・A と B・R1 = 右の2列 */
  pads() { const gs = navigator.getGamepads ? navigator.getGamepads() : [], o = this.gp || (this.gp = [0, 0, 0, 0]), n = [0, 0, 0, 0]; let any = 0; for (const g of gs) { if (!g || !g.connected) continue; any = 1; const b = i => g.buttons[i] && g.buttons[i].pressed; if (b(14) || b(4)) n[0] = 1; if (b(15) || b(13) || b(12)) n[1] = 1; if (b(2) || b(0)) n[2] = 1; if (b(1) || b(5) || b(3)) n[3] = 1; } if (!any && !o.some(x => x)) return; for (let l = 0; l < 4; l++) { if (n[l] && !o[l]) { o[l] = 1; if (this.isMe(this.me)) this.press(l, performance.now(), 'g' + l); } else if (!n[l] && o[l]) { o[l] = 0; this.rel('g' + l, performance.now()); } } }
  adopt(a) { const b = this.brain[a.s]; if (b) b.i = undefined; }
  hostStep() { this.W.sc = this.A.map(a => a ? a.pts : 0); }
  timeUp() { this.W.sc = this.A.map(a => a ? a.pts : 0); this.W.x = this.A.map(a => a ? [a.c[3], a.c[2], a.c[1], a.c[0], a.mx, this.nj, this.rl.length ? a.rt : -1] : null); this.finish(); }
  extra() { return this.W.x; }
  onOver() {
    O.stop(1.6); if (this.dt) { /* たしかめる前に 終わった。大きな ずれは 音の おくれに まちがいない */ if (Math.abs(this.dt.k) < .08) O.shift(-this.dt.k); this.dt = null; } O.keepAj(); const a = this.A[this.me]; if (!a || this.demo || this.trial || !this.cfg.pl[this.me]) return; const x = this.W.x && this.W.x[this.me]; if (!x || this.W.o[this.me] !== 'h') return; const f = x[3] ? 0 : x[1] + x[2] ? 1 : 2; if (x[0] + x[1] + x[2] + x[3] < this.nj * .9) return; /* とちゅうからの時は のこさない */ O.nb = { n: this.cfg.n, v: O.setBest(this.src.bk || this.key, this.src.bdf, { p: this.W.sc[this.me], f }) };
  }
  dispose() { document.getElementById('hud').classList.remove('slim'); if (this.st) { R.freeStatic(this.st); this.st = null; } if (!this.demo || O.cur.k === this.key) O.stop(); }
  packX(a) { return [a.pts, a.cb, a.n, a.ln, a.lj, a.ljn, a.mx, Math.round(a.v * 100), a.c[0], a.c[1], a.c[2], a.c[3], a.no, a.rt]; }
  unpackX(a, r, i) { const n = r[i + 2]; a.pts = r[i]; a.cb = r[i + 1]; a.ln = r[i + 3]; if (r[i + 5] !== a.ljn) { a.lj = r[i + 4]; if (!a.lj) a.sad = 1; } a.ljn = r[i + 5]; a.mx = r[i + 6]; a.v = r[i + 7] / 100; a.c = [r[i + 8], r[i + 9], r[i + 10], r[i + 11]]; a.no = r[i + 12]; a.rt = r[i + 13] || 0; if (n !== a.n) { a.n = n; this.swing(a, a.ln); } }
  /* 点は 1秒に 4回だけ 書きかえる(文字の 書きかえは 重いので) */
  scText(s) { return this.sT ? this.sT[s][0] : '0'; }
  teamSc() { const T = [0, 0]; this.slots.forEach(s => { T[this.cfg.tm[s]] += this.A[s].pts; }); return T; }
  scSub(s) { return this.sT ? this.sT[s][1] : ''; }
}
O.Game = Oto;
/* 遊ぶ 曲と 譜面を きめる */
O.source = (op, mp) => {
  if (op.src) return op.src; const df = U.clamp(op.df === undefined ? 1 : +op.df || 0, 0, 3); if (op.sg && TW.OS) { const q = TW.OS.source(op.sg); if (q) return q; }
  const s = O.SONGS[mp] || O.SONGS[0], C = O.comp(s.id); return { key: 'b:' + s.id, bdf: df, df, n: s.n, by: s.by, g: s.g, cols: s.cols, bg: s.bg, sk: 0, co: 0, len: C.len, beats: C.beats, bars: C.bars, secs: C.secs.map(q => [C.T(q.t), q.e]), nt: O.chart(s.id, df), lv: O.level(O.chart(s.id, df)), need: () => O.needSong(s.id) };
};
})();
