/* talk.js — お絵かき・トークの ゲームで いっしょに使う部品
 *  ・かいた線は「世代:席」を名前にして とっておく(arc)。あとの場面で 見せるときは、かいた人が もう一度 送りなおすので、
 *    通信が抜けても、途中から来ても 同じ絵が見える
 *  ・CPUの絵は ことば+番号から どの端末でも 同じ形に作れるので、線は送らない(G.cp['世代:席']=[ことば, 番号, へたさ, 足す物]) */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, BT, Table, Pen } = TW, A = TW.Audio, H = TW.HUD, N = TW.Net, L = TW.Layout, PI = Math.PI, { TY, RS, EZ, SIT } = Table, esc = U.esc, sm = U.smooth, cl = U.clamp, W5 = Pen.W, H5 = Pen.H;

/* ---------- 絵の計算 ---------- */
const QM = [[0, 1, 'L', 206, 120, 214, 70, 256, 50, 300, 70, 306, 118, 262, 160, 256, 208], [0, 2, 'C', 256, 262, 6]];
const CA = new Map();
/* CPUごとの かきぐせ: 色のえらび方 と かざり */
const CM = [null, { 1: 7, 7: 1, 5: 6, 6: 5, 3: 2, 2: 3 }, { 1: 5, 5: 4, 4: 2, 2: 1, 6: 7, 7: 6, 3: 8, 8: 3 }, { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0 }, { 1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 6: 7, 7: 1 }];
const hrt = (x, y, r, c) => [c, 1, 'L', x, y + r, x - r, y, x - r * .6, y - r * .8, x, y - r * .2, x + r * .6, y - r * .8, x + r, y, x, y + r], flw = (x, y, c) => [[4, 1, 'P', x, y, x, y + 44], ...[0, 1, 2, 3, 4].map(i => { const a = i * 1.2566; return [c, 2, 'P', x + Math.cos(a) * 9, y + Math.sin(a) * 9, x + Math.cos(a) * 14, y + Math.sin(a) * 14]; }), [3, 2, 'C', x, y, 2]];
const DECO = [[], [[2, 1, 'C', 56, 52, 24], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * .785; return [2, 1, 'P', 56 + Math.cos(a) * 34, 52 + Math.sin(a) * 34, 56 + Math.cos(a) * 48, 52 + Math.sin(a) * 48]; }), [4, 1, 'L', 6, 322, 60, 306, 120, 322, 190, 308, 260, 322, 330, 308, 400, 322, 460, 306, 506, 322]], [hrt(60, 70, 20, 7), hrt(452, 60, 24, 1), hrt(440, 270, 16, 7), hrt(70, 260, 18, 1)], [...flw(50, 270, 7), ...flw(110, 282, 1), ...flw(410, 276, 6), ...flw(466, 268, 2)], [[0, 0, 'P', 12, 12, 500, 12, 500, 328, 12, 328, 12, 12], [0, 0, 'P', 22, 22, 490, 22, 490, 318, 22, 318, 22, 22]], [[5, 1, 'L', 40, 60, 34, 40, 60, 28, 84, 40, 104, 30, 120, 58, 40, 60], [5, 1, 'L', 400, 80, 394, 60, 420, 48, 446, 60, 464, 52, 480, 78, 400, 80]]];
/* CPUの絵。seed=番号(形が少し変わる) j=へたさ0〜 x=足す線[…] sc=大きさ cm=色のくせ */
const drawOf = (w, seed = 0, j = 0, x = null, sc = 1, cm = 0) => {
  const key = w + '|' + seed + '|' + j + '|' + sc + '|' + cm + '|' + (x ? x.length + ':' + x[0] + x[x.length - 1] : ''); let r = CA.get(key); if (r) return r; const P = Pen.dec(Pen.enc(TW.OEKA_D[w] || QM)), h = k => U.hash(seed + 11, k * 7 + 3), k = sc * (1 - j * .14 * h(1)), ro = (h(2) - .5) * j * .26, dx = (h(3) - .5) * 44 * j, dy = (h(4) - .5) * 26 * j, fl = j > .2 && h(5) < .35 ? -1 : 1, am = 8 * j, cs = Math.cos(ro), sn = Math.sin(ro);
  P.forEach((l, i) => { const ox = (h(20 + i) - .5) * 15 * j, oy = (h(60 + i) - .5) * 15 * j; l.p = l.p.map(([a, b]) => { const X = (a - 256) * k * fl, Y = (b - 170) * k, u = X * cs - Y * sn, v = X * sn + Y * cs; return [256 + u + dx + ox + Math.sin(b * .035 + seed) * am + Math.sin(a * .06 + seed * 2) * am * .5, 170 + v + dy + oy + Math.sin(a * .03 + seed * 3) * am]; }); });
  if (x && x.length) P.push(...Pen.dec(Pen.enc(x))); const M = CM[cm]; if (M) P.forEach(l => { if (M[l.c] !== undefined) l.c = M[l.c]; }); r = Pen.encL(P); if (CA.size > 90) CA.clear(); CA.set(key, r); return r;
};
/* 点の集まり [x, y, 色](7px ごと) */
const pts = s => { const o = []; for (const l of Pen.dec(s)) { if (l.c === 9) continue; let q = l.p[0]; o.push([q[0], q[1], l.c]); for (const p of l.p.slice(1)) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); for (let k = 7; k <= d; k += 7) o.push([U.lerp(q[0], p[0], k / d), U.lerp(q[1], p[1], k / d), l.c]); if (d >= 7) q = p; } } if (o.length > 420) { const st = o.length / 420, z = []; for (let i = 0; i < o.length; i += st) z.push(o[Math.floor(i)]); return z; } return o; };
/* どのくらい にているか 0〜100(形7割・色3割。位置と大きさのずれは 少し 大目に見る) */
const like = (ref, me) => {
  const a = pts(ref), b = pts(me); if (!a.length || b.length < 4) return 0; const box = P => { const x = P.map(p => p[0]), y = P.map(p => p[1]), x0 = Math.min(...x), y0 = Math.min(...y); return [x0, y0, Math.max(30, Math.max(...x) - x0), Math.max(30, Math.max(...y) - y0)]; }, A1 = box(a), B1 = box(b), k = cl(Math.sqrt(A1[2] * A1[3] / (B1[2] * B1[3])), .55, 1.8), fit = b.map(p => [A1[0] + A1[2] / 2 + (p[0] - B1[0] - B1[2] / 2) * k, A1[1] + A1[3] / 2 + (p[1] - B1[1] - B1[3] / 2) * k, p[2]]);
  const near = (P, Q) => { let s = 0, c = 0; for (const p of P) { let m = 1e9, q0 = 0; for (const q of Q) { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d < m) { m = d; q0 = q[2]; } } s += Math.min(60, Math.sqrt(m)); if (q0 === p[2] && m < 3600) c++; } return [s / P.length, c / P.length]; };
  const one = Q => { const x = near(a, Q), y = near(Q, a); return [1 - cl(((x[0] * 1.15 + y[0]) / 2.15 - 3) / 27, 0, 1), (x[1] + y[1]) / 2]; }, r0 = one(b), r1 = one(fit), s = r0[0] * .4 + r1[0] * .6, c = r1[1]; return Math.round(cl(s * 74 + c * 28 * Math.min(1, s * 1.5), 0, 100));
};
/* 絵の「がんばり」0〜1(CPUの投票に使う) */
const qual = s => { const Z = Pen.dec(s), P = pts(s); if (!P.length) return 0; const c = new Set(Z.map(l => l.c)).size, x = P.map(p => p[0]), y = P.map(p => p[1]), a = (Math.max(...x) - Math.min(...x)) * (Math.max(...y) - Math.min(...y)) / (W5 * H5); return cl(Math.min(1, P.length / 260) * .5 + Math.min(1, (c - 1) / 3) * .25 + Math.min(1, a / .4) * .25, 0, 1); };

/* ---------- 場面の ひな形 ---------- */
/* みんな同時にする場面。d={nd:する人, dn:できた人, at:{CPUが できる時刻}, T:制限時間}  o={cpu(g,d,s)→値, take(g,s,v,d)→falseで受けつけない, next(g,d), over} */
const all = o => ({
  strict: 1, lim: (g, d) => d.T, over: (g, d, s) => { d.to = 1; return ['ok', o.over ? o.over(g, d, s) : o.cpu ? o.cpu(g, d, s) : 0]; }, who: (g, d) => d.nd.filter(s => !d.dn.includes(s)), think: (g, d, s) => d.at && d.at[s] !== undefined ? d.at[s] : 3, cpu: (g, d, s) => ['ok', o.cpu ? o.cpu(g, d, s) : 0],
  on(g, d, s) { if (g.in && d.nd.includes(g.me)) A.play('turn'); if (o.on) o.on(g, d, s); }, step: o.step,
  act(g, s, k, v, d) { if (k === 'rd' && o.redo) { const i = d.dn.indexOf(s); if (i >= 0) d.dn.splice(i, 1); return; } if (k !== 'ok' || d.dn.includes(s) || !d.nd.includes(s)) return; if (o.take && o.take(g, s, v, d) === false) return; d.dn.push(s); g.hemit('dn', s); if (d.nd.every(q => d.dn.includes(q))) o.next(g, d); }, demoEl: g => g.uPn.querySelector('[data-ok]') || g.uKn.querySelector('.kg')
});
/* 投票。d={v:[[入れた人(-1=お客さん),相手(-1=時間ぎれで 入れなかった)]], ok:えらべる相手, T}
 *  ・自分(自分が かいた物)には だれも 入れられない。o.own(g,s,v)=「v は s の物か」(ふつうは v が 席の番号)
 *  ・時間ぎれの人の票を 勝手に 入れない
 *  ・2人だけのときは 相手に 入れるしかないので、かわりに お客さんが 3票 入れる(o.aud=0 なら しない) */
const vote = o => {
  const own = o.own || ((g, s, v) => v === s), aud = g => g.n < 3 && o.aud !== 0, end = (g, d) => { d.v = d.v.filter(q => q[1] >= 0); o.next(g, d); };
  return {
    strict: 1, lim: (g, d) => d.T || 30, over: () => ['vt', -1], who: (g, d) => aud(g) ? [] : (d.nd || g.slots).filter(s => !d.v.some(q => q[0] === s)), think: (g, d, s) => 1.4 + g.rnd01(s + 5) * 2.6, cpu: (g, d, s) => ['vt', o.cpu(g, s, d)], on(g, d) { if (!aud(g) && g.in && (d.nd || g.slots).includes(g.me)) A.play('turn'); else A.play('taiko'); },
    act(g, s, k, v, d) { if (k !== 'vt' || d.v.some(q => q[0] === s) || (v !== -1 && (!d.ok.includes(v) || own(g, s, v)))) return; d.v.push([s, v]); g.hemit(v < 0 ? 'vtx' : 'vtd', s); if (d.v.length >= (d.nd || g.slots).length) end(g, d); }, demoEl: (g, a) => (g.tgE || []).find(b => +b.dataset.s === a[1]),
    t: g => aud(g) ? 3 : 0, out(g, d) { d.v = [0, 1, 2].map(() => [-1, o.cpu(g, -1, d)]); end(g, d); }
  };
};

class TK extends BT {
  setup2() { this.arc = {}; this.rk = {}; this.dis = []; this.shw = null; this.txK = 0; this.pn2 = new Map(); this.myB = [.36, .84]; this.setup3(); }
  setup3() {}
  dispose() { super.dispose(); this.dis.forEach(k => k && k.free()); this.pn2.forEach(e => e.el.remove()); }
  hum(s) { return this.W.o[s] === 'h' && !this.demo; }
  /* つぎの場面へ。時間ぎれで 終わったときは しるし(to)を のこす */
  go(ph, s, d) { const to = this.W.d && this.W.d.to; super.go(ph, s, d); if (ph === 'wait' && to) this.W.d.to = 1; }
  endT(t) { return '<div class="ttl rd">' + (this.W.d.to ? '時間ぎれ！ そこまで' : t) + '</div>'; }
  /* のこり時間の文。「なし」(900秒)のときは 出さない。のこり10秒から 赤くして 音も 出す */
  lfT(d) { if (d.T >= 900) return ''; const n = Math.max(0, Math.ceil(d.T - this.el)); if (n < 11 && n > 0 && this.lt !== n && this.ip && !this.dn(this.me)) { this.lt = n; A.play('tick'); } return '　<em class="lf' + (n < 11 ? ' hot' : '') + '">のこり ' + n + '秒</em>'; }
  dn(s) { const d = this.W.d; return !!(d.dn && d.dn.includes(s)); }
  view(dt) { this.edL = this.demo ? 6 : L.rem * 6.4; super.view(dt); }
  /* 画面に出してよいとき(ルール映像でも出す)/ 自分が さわれるとき */
  get ip() { return this.in && this.t > -.2 && !this.W.ov; }
  get can1() { return this.ip && !this.demo; }
  e1(s) { return esc(this.nm(s)); }
  at1(s, lo = 5, hi = 14) { return lo + this.rnd01(s * 3 + 1) * (hi - lo); }
  /* CPUの できあがり時刻をまとめて */
  ats(lo, hi) { const o = {}; for (const s of this.slots) o[s] = U.q(this.demo ? s === this.me ? lo : lo * U.lerp(.55, .96, Math.random()) : U.lerp(lo, hi, Math.random())); return o; }
  person(s, dt) { if (s === this.my) return; super.person(s, dt); }

  /* ---------- かいた線を とっておく ---------- */
  dink(i) { return this.dis[i] || (this.dis[i] = new Pen.Ink()); }
  cur1(s) { const b = this.rx[s]; return s === this.me && this.in ? (this.inks[s] ? this.inks[s].str : '') : b && b.g === this.gen ? b.s : ''; }
  sync() { const g = this.boardGen(); if (this.gen !== g && this.gen >= 0) for (const s of this.slots) { const q = this.cur1(s), k = this.gen + ':' + s; if (q && !(this.arc[k] && this.arc[k].length > q.length)) this.arc[k] = q; } super.sync(); }
  /* 世代 gn に 席 s が かいた絵 */
  str(gn, s) { const k = gn + ':' + s, c = this.W.G.cp && this.W.G.cp[k]; if (c) return this.cpD(c); const a = this.arc[k] || '', q = gn === this.gen ? this.cur1(s) : ''; return q.length > a.length ? q : a; }
  /* [ことば, 番号, へたさ, ようす, 大きさ, かざり, 色のくせ] */
  cpD(c) { const x = (c[3] !== undefined && c[3] !== null && this.addOf ? this.addOf(c[3]) : []).concat(DECO[c[5] || 0]); return drawOf(c[0], c[1], c[2], x.length ? x : null, c[4] || 1, c[6] || 0); }
  /* 入り直した人・とちゅうから来た人へ: それまでに かいた絵を、リーダーが まとめて 送りなおす */
  helpP(o) {
    const w0 = this.ho0, w1 = this.W.o; if (w0 !== w1) { this.ho0 = w1; if (w0 && this.simT > 4 && this.slots.some(s => s !== this.me && w0[s] !== 'h' && w1[s] === 'h')) { const cp = this.W.G.cp || {}, K = Object.keys(this.arc), g = this.gen; for (const s of this.slots) if (this.cur1(s) && !K.includes(g + ':' + s)) K.push(g + ':' + s); this.hq = { L: K.filter(k => !cp[k]).sort((a, b) => parseInt(b, 10) - parseInt(a, 10)).slice(0, 40), i: 0, f: 0, n: 0 }; } }
    const q = this.hq; if (!q || o.c) return o; for (let z = 0; z < 50 && this.hq; z++) { const k = q.L[q.i], [g, s] = (k || '0:0').split(':').map(Number), t = k ? this.str(g, s) : ''; if (q.f < t.length) { o.c = [k, t.length, q.f, t.slice(q.f, q.f + 420)]; q.f += 420; break; } q.f = 0; if (++q.i >= q.L.length) { q.i = 0; if (++q.n > 7 || !q.L.length) this.hq = null; } } return o;
  }
  packP() { const o = this.packP1(); return this.onl && this.host ? this.helpP(o) : o; }
  packP1() { const o = super.packP(), k = this.shw; if (!this.onl || !k || !this.in) return o; const [gn, s] = k.split(':').map(Number); /* かいた人が 抜けていたら、ホストが かわりに 送る */ if (s !== this.me && !(this.host && this.W.o[s] !== 'h')) return o; const t = this.str(gn, s); if (!t) return o; if (this.sh0 !== k) { this.sh0 = k; this.txK = 0; } if (this.txK >= t.length + 2100) this.txK = 0; if (this.txK < t.length) o.c = [k, t.length, this.txK, t.slice(this.txK, this.txK + 420)]; this.txK += 420; return o; }
  recvP(from, p) { super.recvP(from, p); if (p.c && from !== this.me) this.inC(p.c); }
  inC([k, n, f, d]) { if (typeof d !== 'string' || (this.arc[k] && this.arc[k].length >= n)) return; let b = this.rk[k]; if (!b || b.n !== n) b = this.rk[k] = { n, a: [], h: 0 }; for (let i = 0; i < d.length; i++) if (b.a[f + i] === undefined) { b.a[f + i] = d[i]; b.h++; } if (b.h >= n) { this.arc[k] = b.a.join(''); delete this.rk[k]; } }

  /* ---------- 画面 ---------- */
  /* o={m,c:お知らせ, top,tm,topc:上の題と時間, B,on:ボタン, pen, kana, ask, tg,ton,tl:人をえらぶ, r:右上, me:左下, i:下の説明, big:真ん中の大きな字} */
  ui2(o) {
    const ip = this.ip, tm = o.tm === undefined ? '' : Math.max(0, Math.ceil(o.tm)), top = o.top ? '<div class="q">' + o.top + '</div>' + (tm === '' ? '' : '<div class="tm' + (tm < 11 ? ' hot' : '') + '">' + tm + '</div>') : ''; this.hand(null); this.tell(o.m || '', o.c || ''); this.set1(this.uBg, 'bg', top, 'bt-top' + (top ? ' on' : '') + (o.topc ? ' ' + o.topc : '')); if (tm !== '' && tm < 6 && tm > 0 && this.lt !== tm) { this.lt = tm; A.play('tick'); }
    this.btns(ip ? o.B || [] : [], o.on); this.pen(ip && o.pen ? o.pen : null); this.kana(ip && o.kana ? o.kana : null); this.ask(ip && o.ask ? o.ask : null); this.target(ip && o.tg ? o.tg : null, o.ton, o.tl); this.round(o.r || ''); this.mePl(ip && this.t > 0 ? o.me || '' : ''); this.info(o.i || ''); const big = o.big || ''; if (this.kk.iq !== big) { this.kk.iq = big; if (!this.uIq) { this.uIq = document.createElement('div'); this.uIq.className = 'iqb'; this.ui.appendChild(this.uIq); } this.uIq.innerHTML = big; }
  }
  /* かく画面の ひな形。done を押したら go() */
  penO(ttl, o = {}) { return Object.assign({ on: 1, k: 'p' + this.W.pn, cols: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], wid: 1, ttl, done: 'できた！', go: () => { if (!this.ink(this.me).L.length) { A.play('ng'); H.banner('まだ 何も かいていません', 'sub', 1200); return; } A.play('ok'); this.send('ok'); } }, o); }
  /* 3Dの場所 p に くっつく文字。毎フレーム呼ぶ。呼ばなくなったら 消える */
  pin(k, html, p, c = '', col) { let e = this.pn2.get(k); if (!e) { e = { el: document.createElement('div'), h: '' }; this.pn2.set(k, e); } if (!e.el.isConnected) document.getElementById('labels').appendChild(e.el); if (e.h !== html) { e.h = html; e.el.innerHTML = html; } const q = R.project(...p); e.f = this.fr; e.el.className = 'c-pin ' + c; if (col) e.el.style.setProperty('--c', col); e.el.style.display = q.ok ? '' : 'none'; e.el.style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px) translate(-50%,-50%)'; }
  tags() { super.tags(); for (const [k, e] of this.pn2) if (e.f !== this.fr) { e.el.remove(); this.pn2.delete(k); } }
  /* 右上の 小さな絵 */
  smp(ink, t = 'お手本') { let e = this.uSm; if (!ink) { if (e) e.className = 'smp'; return; } if (!e) { e = this.uSm = document.createElement('div'); this.ui.appendChild(e); } if (e.cv0 !== ink.cv || e.t0 !== t) { e.innerHTML = '<i>' + t + '</i>'; e.insertBefore(ink.cv, e.firstChild); e.cv0 = ink.cv; e.t0 = t; } e.className = 'smp on'; }
  me1() { return '<b>' + (this.G.pt ? this.G.pt[this.me] : 0) + '点</b>'; }
  wt1(d) { return 'ほかの人を まっています　<b>' + d.dn.length + '／' + d.nd.length + '</b>'; }
  /* 点が ふえた ひとたちの 頭の上に「＋2」 */
  gain(L2) { const Q = L2.filter(q => q[1]); if (!Q.length) return; Q.forEach(q => { this.G.pt[q[0]] += q[1]; }); this.hemit('gain', Q); }
  hon_gain([L2]) { for (const [s, n] of L2) { if (!this.slots.includes(s)) continue; const e = document.createElement('div'), my = s === this.my, h = my ? null : this.headPos(s), q = my ? { x: L.w / 2, y: L.h * .7 } : R.project(h[0], h[1] + (this.up4 || .5), h[2]); e.className = 'c-gn' + (n < 0 ? ' mn' : ''); e.textContent = (n > 0 ? '＋' : '−') + Math.abs(n); e.style.setProperty('--c', this.col(s)); e.style.left = cl(q.x, L.rem * 9, L.w - L.rem * 5) + 'px'; e.style.top = Math.max(q.y, L.rem * 13) + 'px'; document.getElementById('labels').appendChild(e); setTimeout(() => e.remove(), 1900); if (my) A.play('coin'); } }
  hon_dn([s]) { A.play('pop'); if (s !== this.my) this.bub(s, 'できた！', 1200); }
  hon_vtd([s]) { A.play('pop'); if (s !== this.my) this.bub(s, 'きめた！', 1100); }
  hon_vtx([s]) { if (s !== this.my) return; A.play('ng'); H.banner('時間ぎれ！ ' + this.vxT, 'sub', 1700); }
  get vxT() { return '投票できませんでした'; }

  /* ---------- 見せ方: 1人が 絵を持つ ---------- */
  /* s の前へ。dd=右へ ずらす量(右に えらぶ物が出るとき) */
  camS(s, dd = 0, up = 0) { if (s === this.my) return null; const q = this.seat(s), e = -.42; return { eye: [q.ux * e, 1.5, q.uz * e], at: [q.ux * 1.6 - q.uz * dd, 1.33 + up, q.uz * 1.6 + q.ux * dd], k: 5, f: .92 }; }
  boardS(s, o = {}) { if (s === this.my) this.board3(s, Object.assign({ w: .98, x: 0, z: 1.0, y: .95, to: [0, 9], tilt: -.24 }, o, { y: .95 + (o.y || 0) })); else this.board3(s, Object.assign({ w: 1.2, r: 1.6 }, o, { y: 1.0 + (o.y || 0) })); }
  poseS(s, o, up = 0) { return Object.assign({ ry: this.seat(s).ry, y: SIT + .52 + up, armL: [.62, 1.1], armR: [.62, 1.1], gaze: [Math.sin(this.t * .7) * .16, .02] }, o); }
  /* 机の真ん中に 大きく立てる(持つ人なし) */
  camC(dx = 0) { return { eye: [dx, 1.5, 2.6], at: [dx, 1.1, -.4], k: 5, f: .92 }; }
  boardC(ink, o = {}) { const w = o.w || 1.72; this.board3(this.slots[0], Object.assign({ w, x: 0, z: 0, y: TY + .1 + w * H5 / W5 / 2, to: [0, 9], tilt: -.08, nh: 1, fr: '#6a5a8a', ink }, o)); }

  /* ---------- 投票 ---------- */
  /* 票の数(席ごと)と、いちばん多い人たち(だれも 入れなかったら なし) */
  cnt(V) { const c = [0, 0, 0, 0]; V.forEach(q => c[q[1]]++); return c; }
  tops(c) { const m = Math.max(...c); return m ? this.slots.filter(s => c[s] === m) : []; }
  /* 自分が いま えらぶところか / えらんだ相手 */
  get vq() { const d = this.W.d; return this.ip && this.W.ph === 'vt' && this.n > 2 && !!d.v && !d.v.some(q => q[0] === this.me); }
  /* 名前のボタンが 上の お題に かからない高さ(rem) */
  get tgY() { return this.W.ph === 'vt' ? 6.4 : 3; }
  /* 板の上の しるし: 自分の板に「じぶん」(えらべない)、入れた板に「あなたの1票」。もう 入れた人の 板の下に「きめた！」 */
  vMark(d) { if (!this.ip || this.n < 3) return; const q = d.v.find(v => v[0] === this.me), at0 = s => { const b = this.b4(s); return [b.x, b.y + b.w * .35, b.z + (s === this.my ? .2 : .06)]; }; if (!q) this.pin('v0', 'じぶん', at0(this.me), 'slf'); else if (q[1] >= 0) this.pin('v1', 'あなたの 1票', at0(q[1]), 'mv'); for (const [s, v] of d.v) if (s !== this.me && v >= 0) { const b = this.b4(s); this.pin('w' + s, 'きめた！', [b.x, b.y - b.w * .36, b.z + .06], 'vd', this.col(s)); } }
  /* 投票の場面の 文字。q=えらぶときの文 */
  vTxt(o, d, q) { o.topc = 'lf'; if (this.n > 2 && d.T - this.el < 11) o.tm = d.T - this.el; if (this.n < 3) o.m = 'お客さんが 投票しています…'; else if (this.vq) { o.m = q; o.c = 'my'; } else o.m = 'ほかの人の 投票を まっています　<b>' + d.v.length + '／' + this.n + '</b>'; }
  tgP(s) { const q = this.seat(s); return [q.x, this.op4(s) ? 2.62 : 2.2, q.z]; }

  /* ---------- ルール映像の「あなた」 ---------- */
  /* 線を かいていく(k=0〜1) */
  dmDraw(str, k) { if (!this.demo || !str || k < 0) return; const i = this.ink(this.me); i.set(str.slice(0, Math.floor(str.length * Math.min(1, k)))); const l = i.L[i.L.length - 1], c = this.uPn.querySelector('.pc'); if (l && c && k < 1 && TW.Demo.on2) { const p = l.p[l.p.length - 1]; TW.Demo.on2(c, p[0] / W5, p[1] / H5); } }
  /* ひらがなを 1文字ずつ 打つ */
  dmType(t, el, t0 = .7, st = .3) { if (!this.demo || !this.kn || !t) return; const n = cl(Math.floor((el - t0) / st), 0, t.length); if (this.kn.v.length !== n) { this.kn.v = t.slice(0, n); this.kn.draw(); const b = n ? this.uKn.querySelector('.kk [data-i="' + Pen.keyOf(t[n - 1]) + '"]') : null; if (b && TW.Demo.press) TW.Demo.press(b, .26); } }
}
/* 設定の ボタンの列 */
const seg = (o, k, df, L2) => '<div class="seg" data-o="' + k + '">' + L2.map(q => '<button data-v="' + q[0] + '" class="' + ((o[k] || df) === q[0] ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>';
const okv = (o, k, df, V) => V.includes(o[k]) ? o[k] : df;
Object.assign(TW, { TK }); TW.tk = { drawOf, CM, DECO, pts, like, qual, all, vote, seg, okv, QM };
})();
