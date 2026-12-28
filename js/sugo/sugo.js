/* sugo.js — すごろくの進行
 *
 *  1ターン(全員が1回ずつ動く)が 1つの「試合」。終わるとミニゲームへ行き、またここへ もどってくる。
 *  W.B … すごろくの状態(コイン・場所・アイテム・宝箱など)。ミニゲームの間は g.sg に入れて持っておく
 *  W.ph/pt/s/d … いまの場面・始まった時刻・だれの番か・中身。進めるのは リーダーの端末だけ。
 *  絵と文字は、どの端末も W と時刻だけから作る。だから リーダーが抜けても 途中から来ても 続きが見える */
(function () {
'use strict';
const TW = window.TW, { U } = TW, SG = TW.SG, limits = SG.itemLimits, N = TW.Net;
const clone = o => JSON.parse(JSON.stringify(o)), rnd = Math.random, ri = n => Math.floor(rnd() * n), pick = a => a[ri(a.length)];
const wpick = (L, w) => { let T = 0; L.forEach(q => { T += w(q); }); let r = rnd() * T; for (let i = 0; i < L.length; i++) { r -= w(L[i]); if (r < 0) return i; } return L.length - 1; };
const BET = [5, 10, 15, 20], PAY = [10, 5, 3, 1], ST = { mw: 0, mv: 1, hp: 2, bad: 3, sh: 4, it: 5, tr: 6, mx: 7 };
SG.PAY = PAY; SG.PAIRS = [[0, 0, 1, 1], [0, 1, 0, 1], [0, 1, 1, 0]];
/* 決闘に使うミニゲーム(2人でも すぐ勝負がつくもの)と、2対2に向いているもの */
SG.DUEL = ['oto', 'iai', 'snobo', 'hiko', 'mogu', 'keshi', 'roku', 'sima', 'gobyo', 'soccar', 'toride', 'taka', 'fue', 'kyo', 'hen', 'kan', 'kei', 'pin', 'haya', 'isu', 'shiro', 'jin', 'hane', 'homer', 'mochi', 'crane', 'saba', 'smash', 'kart', 'dango', 'bowl', 'fish', 'fps', 'asure', 'spin', 'ice', 'boom', 'snake', 'shot', 'gold', 'taiko', 'flag', 'tower', 'sky', 'paint', 'grav', 'ball', 'quiz', 'egg', 'race'];
/* 個人戦で 出やすさを 別に決めるもの(ないものは TEAMW から計算) */
SG.FFAW = { uchu: 1.1, iai: 1.3, snobo: 1.2, hiko: 1.2, mogu: 1.2, keshi: 1.2, roku: 1.3, sima: 1.1, gobyo: 1.2, soccar: 1, toride: 1.1, hen: 1.1, kan: 1, fue: 1.2, taka: 1.1, kyo: 1.1, kei: 1, jin: 1.1, shiro: 1.1, pin: 1.1, isu: 1.2, haya: 1, saba: 1.1, mochi: 1, homer: 1.1, hane: 1, crane: 1.1, fps: 1.1, asure: 1.2, kart: 1.2, smash: 1.1, dango: 1, boss: .9, bowl: 1, fish: 1.1 };
/* 新しめのゲームは 早めに出る(何倍 出やすいか) */
SG.HOT = { uchu: 4, iai: 4, snobo: 4, hiko: 4, mogu: 4, keshi: 4, roku: 3, sima: 3, gobyo: 3, soccar: 3, toride: 3, hen: 2.8, kan: 2.8, fue: 2.8, taka: 2.8, kyo: 2.8, kei: 2.8, jin: 2.3, shiro: 2.3, pin: 2.3, isu: 2.3, haya: 2.3, saba: 2, mochi: 2, homer: 2, hane: 2, crane: 2, asure: 1.8, fps: 1.8, kart: 1.7, smash: 1.7, dango: 1.7, boss: 1.7, bowl: 1.7, fish: 1.7 };
SG.TEAMW = { oto: .9, uchu: .6, iai: .9, snobo: .8, hiko: 1.3, mogu: .9, keshi: 1.1, roku: .8, sima: 1.2, gobyo: .7, soccar: 1.6, toride: .9, hen: 1, kan: 1.2, fue: .8, taka: .9, kyo: 1.2, kei: 1.4, jin: 1.1, shiro: 1.1, pin: .7, isu: .8, haya: .8, saba: .8, mochi: .7, homer: .8, hane: 1.3, crane: .9, boss: 1.5, smash: 1.2, kart: .8, bowl: .8, fish: .7, dango: .7, fps: 1.5, asure: .6, robo: 1.6, ball: 1.5, river: 1.5, cook: 1.3, tower: 1.2, flag: 1.2, pillow: 1, egg: 1, paint: 1, taiko: .9, snake: .9, gold: .8, shot: .8, boom: .9, ice: .8, spin: .8, bomb: .8, race: .7, grav: .8, sky: .6, quiz: .7, nise: .5, ghost: .7, daru: .7, choux: .6, golf: .7 };

/* はじめの状態。pl=4人の顔ぶれ */
SG.fresh = o => {
  const bd = SG.board(o.b), P = o.pl.map(p => p ? { n: bd.S, c: 0, it: [], bf: {}, st: [0, 0, 0, 0, 0, 0, 0, 0] } : null);
  return { b: o.b, tn: o.tn || 20, t: 0, i: 0, od: [], P, tr: [], tp: [], bk: 0, bs: { umi: { hi: 0, n: 4 }, okashi: { r: 1 }, uchu: { cd: 6 } }[bd.d.id] || {}, hs: '', ls: 0, ev: '', rc: 0, lv: o.lv === undefined ? 1 : o.lv, bn: o.bn === undefined ? 1 : o.bn, v: o.v || 1, cn: o.cn || TW.CPUN.slice(0, 4), cs: o.cs || [2, 5, 6, 8], mg: [], lt: '', re: 'open' };
};
/* 順位(同じ枚数は 同じ順位) */
SG.rankOf = B => B.P.map(p => p ? B.P.filter(q => q && q.c > p.c).length : 9);

class Sugo extends TW.Game {
  constructor(cfg) {
    super(cfg); const sg = cfg.sg ? clone(cfg.sg) : SG.fresh({ b: this.mp, pl: cfg.pl, tn: 20, lv: cfg.lv });
    this.bd = SG.board(sg.b); Object.assign(this.W, { B: sg, ph: '', pn: 0, pt: 0, s: 0, d: {}, q: [], T: { k: 'op' }, nx: null }); this.vpn = -1;
  }
  get B() { return this.W.B; }
  P(s) { return this.W.B.P[s]; }
  nd(s) { return this.bd.N[this.W.B.P[s].n]; }
  /* いまの場面が始まってからの時間(はやさの設定こみ) */
  get el() { return Math.max(0, this.t - this.W.pt) * (this.W.B.v || 1); }
  others(s) { return this.slots.filter(k => k !== s); }
  /* 土台の「走り回る」動きは使わない。位置は W から計算する */
  fixed(h) { if (this.host && this.live()) this.hostStep(h); this.local(h); }
  ghost() {} ghostIn() {} adopt() {} timeUp() {}
  packP() { const o = { a: {}, e: {} }; for (const a of this.A) if (a && a.mine) { o.a[a.s] = [0, 0, 0, 0, 0, 0, 0]; if (a.ev.length) o.e[a.s] = a.ev; } return o; }
  /* ---------- 場面を変える(リーダーの端末だけ) ---------- */
  go(ph, s, d) { const W = this.W; W.ph = ph; W.s = s; W.d = d || {}; W.pn++; W.pt = U.q(this.simT); if (PH[ph].in) PH[ph].in(this, W.d, s); }
  /* いくつかの場面を順番に見せる。終わったら flow */
  seq(L) { this.W.q = L.concat(this.W.q || []); this.next(); }
  next() { const q = this.W.q; if (q && q.length) { const [ph, s, d] = q.shift(); this.go(ph, s, d); } else this.flow(); }
  flow() { const T = this.W.T; if (T.k === 'op') this.newRound(); else if (T.k === 'rd') this.startTurn(0); else if (T.k === 'tn') { if (T.mv) this.walk(); else this.endTurn(); } else if (T.k === 'fn') this.leave({ k: 'fin' }); }
  leave(nx) { const W = this.W; W.nx = nx; W.B.re = nx.k === 'mini' ? 'round' : nx.k === 'fin' ? 'fin' : nx.rt ? 'roll' : 'turn'; this.finish(W.B.P.map(p => p ? p.c : 0)); }

  hostStep() {
    const W = this.W; if (!W.ph) { this.begin(); return; }
    const p = PH[W.ph], d = W.d, el = Math.max(0, this.simT - W.pt) * (W.B.v || 1); if (p.step && p.step(this, d, el)) return;
    if (p.act) { /* 入力まち */
      for (const s of p.who ? p.who(this, d) : [W.s]) { const hu = W.o[s] === 'h' && !this.demo, w = p.think ? p.think(this, d, s) : 1.1; if (hu ? this.onl && this.simT - W.pt - (d.wt || 0) > (p.lim || 20) : el - (d.wt || 0) > w) { const a = p.cpu(this, d, s); if (this.demo && !s) this.show1(a); p.act(this, s, a[0], a[1], d, el); if (W.ph !== p.id) return; } }
      return;
    }
    if (el >= (typeof p.t === 'function' ? p.t(this, d) : p.t)) { if (p.out) p.out(this, d, W.s); else this.next(); }
  }
  /* 説明の映像: 「あなた」が どこを押したかを見せる */
  show1(a) { const D = TW.Demo, u = this.uP; if (!D || !D.see) return; const c = this.uC && this.uC.querySelector('.d'); if (a[0] === 'roll' && c && D.press) D.press(c); else if (a[0] === 'roll' || a[0] === 'stop' && !(u && u.querySelector('.sg-stp'))) D.see({ ap: 1 }); else if (D.press) D.press(u && (u.querySelector('.sg-stp') || u.querySelector('.sg-q button:not([disabled])'))); }
  on_in(s, [pn, k, v]) { const W = this.W; if (!this.host || pn !== W.pn || W.ov) return; const p = PH[W.ph]; if (!p.act || !(p.who ? p.who(this, W.d) : [W.s]).includes(s)) return; p.act(this, s, k, v, W.d, Math.max(0, this.simT - W.pt) * (W.B.v || 1)); }
  /* このターンの はじまり。ミニゲームから もどってきたときも ここ */
  begin() {
    const B = this.B, r = B.re; B.re = ''; if (this.demo) { this.mock(); return; }
    if (r === 'open') { this.W.T = { k: 'op' }; this.seq([['hello', 0], ['ord', 0, { v: [0, 0, 0, 0] }]]); } else if (r === 'turn') { this.W.T = { k: 'tn', mv: 0 }; this.W.s = B.od[B.i]; this.go('back', this.W.s); } else if (r === 'roll') { this.W.T = { k: 'tn', mv: 0, left: 0, u: 1, ag: 0 }; this.go('turn', B.od[B.i], { u: 1 }); } else if (r === 'fin') { this.W.T = { k: 'fn' }; this.flow(); } else this.newRound();
  }
  /* ルール説明の映像用: とちゅうの場面から始める */
  mock() {
    const B = this.B, bd = this.bd, ok = bd.N.filter(n => !n.spot && !n.low); B.t = 6; B.tn = 20; B.od = [0, 2, 1, 3]; this.slots.forEach((s, i) => { const p = B.P[s]; p.c = 14 + ri(26); p.n = pick(ok).i; p.it = i % 2 ? ['dash'] : ['w2']; }); const t = this.newBox(); B.tr = [t]; const D = bd.dist(t, B.bs), c = ok.filter(n => D[n.i] > 4 && D[n.i] < 8); if (c.length) B.P[0].n = pick(c).i; this.W.T = { k: 'rd' }; this.startTurn(0);
  }

  /* ---------- コインとアイテム ---------- */
  coin(s, n) { const p = this.P(s), o = p.c; p.c = Math.max(0, o + n); if (p.c > p.st[ST.mx]) p.st[ST.mx] = p.c; return p.c - o; }
  /* アイテムを 持てる数(大きなカバンで ふえる) */
  cap(s) { return SG.MAXI + (this.P(s).bg || 0); }
  stat(s, k, n = 1) { this.P(s).st[ST[k]] += n; }
  drumAmount(s) { return Math.min(SG.drumTake(this.slots.length), this.P(s).c); }
  /* おまもりを持っていたら 1つ使って防ぐ */
  guard(s) { const p = this.P(s), i = p.it.indexOf('omr'); if (i < 0) return false; p.it.splice(i, 1); this.stat(s, 'it'); return true; }
  rich(a) { return a.slice().sort((x, y) => this.P(y).c - this.P(x).c || rnd() - .5)[0]; }
  low() { const m = Math.min(...this.slots.map(s => this.P(s).c)); return pick(this.slots.filter(s => this.P(s).c === m)); }
  /* 宝箱の新しい場所。みんなから少し離れた所 */
  newBox(not = []) { const { bd, B } = this, L = bd.T.filter(t => !not.includes(t) && !B.tr.includes(t) && !(bd.N[t].low && B.bs.hi)), at = this.slots.map(s => B.P[s].n), sc = L.map(t => { const D = bd.dist(t, B.bs), m = Math.min(...at.map(n => n === t ? 0 : D[n])); return [t, (m < 5 ? -20 : 0) + rnd() * 10]; }).sort((a, b) => b[1] - a[1]); return sc.length ? sc[0][0] : bd.T[0]; }
  /* n から いちばん近い宝箱 */
  nearBox(n) { const { bd, B } = this; return B.tr.slice().sort((a, b) => bd.dist(a, B.bs)[n] - bd.dist(b, B.bs)[n])[0]; }
  /* n から k マス先(宝箱に近づく道。宝箱の 1つ手前で 止まる) */
  ahead(n, k) { const { bd, B } = this, t = this.nearBox(n), D = t === undefined ? null : bd.dist(t, B.bs); let c = 0, g = 0; while (c < k && g++ < 60) { const L = bd.next(n, B.bs).map(l => l.b), q = D ? L.sort((a, b) => D[a] - D[b])[0] : pick(L); if (B.tr.includes(q)) break; n = q; if (!bd.N[n].spot) c++; } while (bd.N[n].spot) n = bd.next(n, B.bs)[0].b; return n; }
  /* n の 3〜9マス先の 宝箱を置ける場所(なければ くじで) */
  nearT(n, a) { const { bd, B } = this, L = bd.T.filter(t => t !== a && t !== n && !B.tr.includes(t) && !(bd.N[t].low && B.bs.hi)).map(t => [bd.dist(t, B.bs)[n], t]), c = L.filter(q => q[0] >= 3 && q[0] <= 9); return c.length ? pick(c)[1] : L.length ? L.sort((x, y) => x[0] - y[0])[0][1] : this.newBox([a]); }
  toBox(n) { const { bd, B } = this; return B.tr.length ? Math.min(...B.tr.map(t => t === n ? 99 : bd.dist(t, B.bs)[n])) : 99; }
  newItem() { return SG.IDS[wpick(SG.IDS, k => SG.ITEM[k].w)]; }
  price(id) { const p = SG.ware(id).p; return this.B.ev === 'sale' ? Math.ceil(p / 2) : p; }
  /* その品を いま買えるか */
  buyOk(s, id) { const p = this.P(s); return this.price(id) <= p.c && (SG.ITEM[id] ? p.it.length < this.cap(s) : id !== 'big' || (p.bg || 0) < 2); }

  /* ---------- 1ターンの流れ ---------- */
  newRound() {
    const B = this.B, W = this.W, Q = []; B.t++; B.i = 0; B.ev = ''; W.q = []; const L = B.tn <= 10 ? 3 : 5, left = B.tn - B.t + 1;
    if (left <= 0) { W.T = { k: 'fn' }; Q.push(['end', 0]); if (B.bn) { const A = SG.AWARD.map((a, i) => i), c = []; while (c.length < 3) c.push(A.splice(ri(A.length), 1)[0]); c.forEach((i, k) => Q.push(['awd', 0, { i, k }])); } this.seq(Q); return; }
    W.T = { k: 'rd' }; Q.push(['rnd', 0, { l: left }]);
    if (left === L) { B.ls = 1; Q.push(['last', 0, { n: L }], ['rank', 0], ['rol', this.low(), { k: 'hs', i: ri(SG.ROL.hs.length) }]); }
    else if (B.t % 4 === 0 && left > 1) Q.push(['news', 0, { i: this.newsPick() }]);
    const id = this.bd.d.id, bs = B.bs;
    if (id === 'umi' && --bs.n <= 0) { bs.n = 3; Q.push(['tide', 0, { hi: bs.hi ? 0 : 1 }]); } if (id === 'okashi') { const m = this.beltMv(); if (m.length) Q.push(['mov', 0, { m, st: 'belt', x: 'belt' }]); } if (id === 'uchu') Q.push(['beam', 0, {}]);
    this.seq(Q);
  }
  newsPick() { const B = this.B, no = B.nw, L = SG.NEWS.map((q, i) => i).filter(i => i !== no); const i = pick(L); B.nw = i; return i; }
  startTurn(i) { const B = this.B, W = this.W; B.i = i; while (B.i < B.od.length && !B.P[B.od[B.i]]) B.i++; if (B.i >= B.od.length) { this.mini(); return; } W.T = { k: 'tn', mv: 0, left: 0, u: 0, ag: 0 }; this.go('turn', B.od[B.i], {}); }
  /* ag=もう1回(1:はじめから 2:おかわり札なので サイコロだけ) */
  endTurn() { const T = this.W.T; if (T.ag) { const a = T.ag; T.ag = 0; T.u = a === 2 ? 1 : 0; this.go('turn', this.cur, { ag: 1, u: T.u }); return; } this.startTurn(this.B.i + 1); }
  /* 今の人(場面の主役が変わっても) */
  get cur() { return this.B.od[this.B.i]; }

  /* ---------- 進む ---------- */
  /* 「サイコロをふる」を えらんだ → 頭の上で 回りはじめる。止めるのは 自分(spin) */
  roll() { const s = this.cur, f = this.P(s).bf; let n = f.n || 1; if (this.B.ev === 'dice') n = Math.max(n, 2); if (f.aim) { this.rolled([f.aim]); return; } this.go('spin', s, { n, v: [], ts: [], L: f.nor ? 1 : f.hi ? 2 : 0, add: f.add || 0, gd: f.gold ? 1 : 0 }); }
  /* ぜんぶ止まった */
  rolled(v) {
    const s = this.cur, p = this.P(s), f = p.bf, W = this.W, add = f.add || 0, sum = v.reduce((a, b) => a + b, 0), tot = sum + add, z = v.length > 1 && v.every(q => q === v[0]) ? (v.length > 2 ? 20 : 10) : 0;
    W.T.mv = 1; W.T.left = tot; const nor = f.nor ? 1 : 0, gd = f.gold ? sum : 0; p.bf = {}; this.go('dice', s, { v: v.slice(), add, tot, z, nor, gd });
  }
  walk() {
    const W = this.W, T = W.T, B = this.B, bd = this.bd, s = this.cur, p = this.P(s), l0 = T.left; let n = p.n, why = 'land'; const path = [n];
    for (let i = 0; i < 60; i++) {
      if (T.left <= 0 && !bd.N[n].spot && !B.tr.includes(n)) break; const L = bd.next(n, B.bs), w = bd.N[n].warp; let l = L[0];
      if (T.go === undefined && (L.length > 1 || w)) { why = 'way'; break; } if (T.go !== undefined) { l = L.find(q => q.b === T.go) || L[0]; T.go = undefined; }
      n = l.b; path.push(n); const q = bd.N[n], tr = B.tr.includes(n); if (!q.spot && !tr) T.left--;
      if (tr) { why = 'box'; break; } if (q.k === 'S') { why = 'start'; break; } if (q.k === '^') { why = 'top'; break; } if (q.k === '$') { why = 'shop'; break; } if (q.k === 'K') { why = 'crow'; break; }
      if (B.tp.some(t => t[0] === n && t[1] !== s)) { why = 'toll'; break; } if (q.k === 'k' && T.left > 0) { why = 'bank'; break; }
    }
    if (path.length < 2) this.stop(why); else this.go('walk', s, { p: path, l0, l: T.left, why });
  }
  /* 歩いて着いた所で起きること */
  stop(why) {
    const W = this.W, T = W.T, B = this.B, s = this.cur, p = this.P(s), n = p.n;
    if (why === 'way') { this.go('way', s, { op: this.bd.next(n, B.bs).map(l => l.b), w: this.bd.N[n].warp ? 1 : 0 }); return; }
    if (why === 'start' || why === 'top') { this.coin(s, 10); this.go('pass', s, { k: why, c: 10 }); return; }
    if (why === 'bank') { const c = -this.coin(s, -3); B.bk += c; this.go('pass', s, { k: 'bank', c: -c }); return; }
    if (why === 'box') { const c = B.rc ? 40 : 20; this.go('box', s, { n, c }); return; }
    if (why === 'toll') {
      const t = B.tp.find(q => q[0] === n && q[1] !== s), o = t[1], web = !!t[3];
      // 以前の中断データにある、残り3回の札にも新しい上限を適用。
      t[2] = Math.min(t[2], web ? 1 : limits.passes) - 1;
      if (t[2] <= 0) B.tp = B.tp.filter(q => q !== t);
      if ((p.c > 0 || (web && T.left > 0)) && this.guard(s)) { this.go('omr', s, {}); return; }
      const c = -this.coin(s, -(web ? limits.web : limits.toll));
      this.coin(o, c);
      if (web) { const l = T.left; T.left = 0; this.go('web', s, { o, l, c }); }
      else this.go('toll', s, { o, c });
      return;
    }
    if (why === 'shop') { const c = this.goods(s); if (c.some(id => this.buyOk(s, id))) { this.go('shop', s, { it: c, n: 0 }); return; } this.walk(); return; }
    if (why === 'crow') { if (p.c >= 5 && this.others(s).some(k => this.P(k).c > 0)) { this.go('crow', s, {}); return; } this.walk(); return; }
    T.mv = 0; T.left = 0; this.land(s);
  }
  goods(s) { const L = SG.IDS.filter(k => SG.ITEM[k].p), o = []; while (o.length < 5) { const i = wpick(L, k => SG.ITEM[k].w); o.push(L.splice(i, 1)[0]); } o.sort((a, b) => SG.ITEM[a].p - SG.ITEM[b].p); o.push('kuji'); if (s === undefined || (this.P(s).bg || 0) < 2) o.push('big'); return o; }
  /* いまの特別ルールで、マスの種類がどうなるか */
  kind(n) { const k = this.bd.N[n].k, B = this.B; return k === 'r' && B.hs === 'oni' ? 'o' : k === 'r' && B.hs === 'luck' ? 'l' : k; }
  land(s) {
    const B = this.B, n = this.P(s).n, k = this.kind(n), m = B.hs === 'x3' ? 3 : B.ls ? 2 : 1;
    if (B.ls) { const e = this.others(s).filter(q => this.P(q).n === n && this.P(q).c > 0); if (e.length && this.P(s).c > 0) { this.duel(s, pick(e), 1); return; } }
    if (k === 'b') { const c = 3 * m * (B.ev === 'blue' ? 2 : 1); this.coin(s, c); if (B.ev === 'shopd') this.W.q = [['shop', s, { it: this.goods(s), n: 0 }]].concat(this.W.q || []); this.go('gain', s, { k, c }); }
    else if (k === 's') this.go('shop', s, { it: this.goods(s), n: 0, k: 1 });
    else if (k === 'r') { this.stat(s, 'bad'); if (B.ev === 'safe') { this.go('gain', s, { k, c: 0 }); return; } const c = this.coin(s, -3 * m); this.go('gain', s, { k, c }); }
    else if (k === 'l') this.go('rol', s, { k: 'lucky', i: wpick(SG.ROL.lucky, q => q[2]) });
    else if (k === 'u') { this.stat(s, 'bad'); if (this.guard(s)) this.go('omr', s, {}); else this.go('rol', s, { k: 'unlucky', i: wpick(SG.ROL.unlucky, q => q[2]) }); }
    else if (k === 'o') { this.stat(s, 'bad'); if (this.guard(s)) this.go('omr', s, { o: 1 }); else this.go('rol', s, { k: 'oni', i: wpick(SG.ROL.oni, q => q[2]) }); }
    else if (k === 'i') this.give(s); else if (k === 'c') this.chance(s); else if (k === 'v') { const m = this.slots.length > 3 && rnd() < .5 ? 't' : 'f'; this.go('vs', s, { b: pick(BET), id: this.draw(m, 1), m, q: ri(3) }); }
    else if (k === 'd') this.go('kake', s, {});
    else if (k === 'k') { const c = B.bk; B.bk = 0; this.coin(s, c || 3); this.go('gain', s, { k, c: c || 3, z: c ? 0 : 1 }); }
    else if (k === 'h') { this.stat(s, 'hp'); this.hap(s, this.bd.N[n].h); } else this.endTurn();
  }
  give(s, id) { const p = this.P(s); if (p.it.length >= this.cap(s)) { this.coin(s, 5); this.go('gain', s, { k: 'i', c: 5, z: 1 }); return; } id = id || this.newItem(); p.it.push(id); this.go('gift', s, { id }); }
  /* 運だめし: だれが・何を・だれに */
  chance(s) { const S = this.slots.slice(), a = rnd() < .55 && S.length > 1 ? pick(S.filter(k => k !== this.low())) : pick(S), b = pick(S.filter(k => k !== a)), hasI = this.P(a).it.length > 0; let m = wpick(SG.CHN, q => ({ c10: 3, c20: 2.4, c30: 1, half: .8, swap: .6, item: hasI ? .8 : 0 })[q[1]]); this.go('chn', s, { a, b, m, k: 0, ts: [] }); }
  after() { this.next(); }
  duel(s, o, meet) { this.go('due', s, { o, b: pick(BET), m: meet ? 1 : 0 }); }

  /* ---------- ルーレットの結果 ---------- */
  /* たくさんの人の コインの出入り。D=[だれ, 枚数]の並び */
  many(s, D, t, e) { const d = [0, 0, 0, 0]; D.forEach(([k, c]) => { d[k] += this.coin(k, c); }); this.go('co', s, { d, t, e }); }
  effect(s, k, a, n) {
    const B = this.B, p = this.P(s), O = this.others(s), T = this.W.T;
    if (k === 'coin') this.many(s, [[s, n]]);
    else if (k === 'from') { let c = 0; const D = O.map(q => { const v = Math.min(n, this.P(q).c); c += v; return [q, -v]; }); this.many(s, D.concat([[s, c]])); }
    else if (k === 'to') { const D = []; let c = p.c; O.forEach(q => { const v = Math.min(n, c); c -= v; D.push([q, v]); }); this.many(s, D.concat([[s, c - p.c]])); }
    else if (k === 'last') { const l = this.low(); if (l === s) { this.many(s, [], 'ビリは 自分だった… たすかった！'); return; } const v = Math.min(n, p.c); this.many(s, [[s, -v], [l, v]]); }
    else if (k === 'half') this.many(s, [[s, -Math.ceil(p.c / 2)]]);
    else if (k === 'even') { const S = this.slots, t = S.reduce((q, z) => q + this.P(z).c, 0), v = Math.floor(t / S.length); this.many(s, S.map(z => [z, v - this.P(z).c]), '全員 ' + v + '枚に なった'); }
    else if (k === 'all') this.many(s, this.slots.map(z => [z, n]));
    else if (k === 'item') this.give(s); else if (k === 'tis') this.go('co', s, { d: [0, 0, 0, 0], t: 'ポケットティッシュを もらった！' });
    else if (k === 'drop') { if (!p.it.length) this.many(s, [], 'アイテムを 持っていなかった！'); else { const id = p.it.splice(ri(p.it.length), 1)[0]; this.go('co', s, { d: [0, 0, 0, 0], t: SG.ITEM[id].n + 'を おとした' }); } }
    else if (k === 'dropall') { const c = p.it.length; p.it = []; this.go('co', s, { d: [0, 0, 0, 0], t: c ? 'アイテムを ぜんぶ とられた' : 'アイテムを 持っていなかった！' }); }
    else if (k === 'again') { T.ag = 1; this.go('co', s, { d: [0, 0, 0, 0], t: 'もう1回 サイコロを ふれる！' }); }
    else if (k === 'home') this.go('mov', s, { m: [[s, p.n, this.bd.S]], st: 'warp' });
    else if (k === 'near') { const to = this.front(); this.go('mov', s, { m: [[s, p.n, to]], st: 'warp' }); }
    else { /* ラスト5ターンの特別ルール */ B.hs = k; if (k === 'two') { const t = this.newBox(); B.tr.push(t); this.go('trs', s, { b: t, f: 1 }); } else this.next(); }
  }
  /* 宝箱の1つ手前のマス */
  front(t) { const { bd, B } = this; if (t === undefined) t = this.nearBox(this.P(this.W.s).n); let n = t; for (let i = 0; i < 4; i++) { const l = bd.N[n].pv.find(q => q.kind !== 'slide' && !(B.bs.hi && bd.N[q.a].low)) || bd.N[n].pv[0]; n = l.a; if (!bd.N[n].spot) break; } return n; }

  /* ---------- アイテムを使う ---------- */
  use(s, id, v) {
    const B = this.B, p = this.P(s), i = p.it.indexOf(id), T = this.W.T, it = SG.ITEM[id]; if (i < 0 || T.u || it.ps) return false; const o = +v; if (it.tg && !(this.P(o) && o !== s)) return false; if (id === 'aim' && !(o >= 1 && o <= 10)) return false; if (this.cant(s, id, o)) return false;
    p.it.splice(i, 1); T.u = 1; this.stat(s, 'it'); const d = { id };
    /* 相手に かけるアイテム: 鏡なら はねかえり、おまもりなら 消える。h=受ける人 w=とくする人 */
    let h = o, w = s; if (it.tg) { d.o = o; const m = this.P(o).it.indexOf('mir'); if (m >= 0) { this.P(o).it.splice(m, 1); this.stat(o, 'it'); d.mr = 1; h = s; w = o; } else if (this.guard(o)) d.g = 1; if (id === 'swp' && d.mr) { d.mr = 0; d.g = 1; } }
    if (id === 'dash') p.bf.add = (p.bf.add || 0) + 5; if (id === 'w2') p.bf.n = 2; if (id === 'w3') p.bf.n = 3; if (id === 'hi') p.bf.hi = 1; if (id === 'gold') p.bf.gold = 1; if (id === 'aim') { p.bf.aim = o; d.n = o; }
    if (id === 'nor') { d.h = this.others(s).filter(k => !this.guard(k)); d.h.forEach(k => { this.P(k).bf.nor = 1; }); } if (id === 'trp' || id === 'web') { B.tp = B.tp.filter(t => t[0] !== p.n); B.tp.push(id === 'web' ? [p.n, s, 1, 1] : [p.n, s, limits.passes]); }
    if (id === 'crw' && !d.g) d.c = Math.min(this.P(h).c, limits.crowMin + ri(limits.crowMax - limits.crowMin + 1)); if (id === 'net' && !d.g) { const L = this.P(h).it, Z = this.P(w).it; d.i3 = []; while (L.length && Z.length < this.cap(w) && d.i3.length < limits.magnet) { const q = L.splice(ri(L.length), 1)[0]; d.i3.push(q); Z.push(q); } }
    if (id === 'ham') { d.c = Math.min(B.bk, limits.hammer); B.bk -= d.c; } if (id === 'pch') d.c = 10 + ri(11); if (id === 'agn') T.ag = 2;
    this.go('use', s, d); return true;
  }
  /* いま使えない わけ('' なら 使える) */
  cant(s, id, o) { const B = this.B; return id === 'net' && o >= 0 && !this.P(o).it.length ? '相手が アイテムを 持っていない' : id === 'net' && !this.others(s).some(k => this.P(k).it.length) ? 'だれも アイテムを 持っていない' : id === 'ham' && !B.bk ? 'ブタの ちょきんが からっぽ' : id === 'hrn' && this.others(s).every(k => this.P(k).n === this.P(s).n) ? 'もう みんな ここにいる' : ''; }
  /* 使ったあとに起きること。サイコロのアイテムは そのまま サイコロへ、ほかのアイテムは これで 番が おわる(next → flow → endTurn) */
  used(s, d) {
    const id = d.id, p = this.P(s), T = this.W.T, B = this.B, W = this.W, O = this.others(s), h = d.mr ? s : d.o, w = d.mr ? d.o : s; if (SG.ITEM[id].dc) { this.roll(); return; } T.mv = 0; T.left = 0;
    if (id === 'bal' && !d.g) { if (this.P(h).n === this.bd.S) { this.next(); return; } this.go('mov', s, { m: [[h, this.P(h).n, this.bd.S]], st: 'float' }); return; }
    if (id === 'hrn') { this.go('mov', s, { m: O.filter(k => this.P(k).n !== p.n).map(k => [k, this.P(k).n, p.n]), st: 'warp' }); return; }
    if (id === 'rkt') { const to = this.ahead(p.n, 5 + ri(6)); if (to === p.n) { this.next(); return; } this.go('mov', s, { m: [[s, p.n, to]], st: 'fly', ld: 1 }); return; }
    if (id === 'thn') {
      const D = [];
      let total = 0, blocked = false;
      for (const k of O) {
        const amount = this.drumAmount(k);
        if (!amount) continue;
        if (this.guard(k)) { blocked = true; continue; }
        total += amount;
        D.push([k, -amount]);
      }
      D.push([s, total]);
      this.many(s, D, '太鼓で 合計' + total + '枚 ひろった！' + (blocked ? ' おまもりで 防いだ人もいるよ' : ''));
      return;
    }
    if (id === 'ham' || id === 'pch') {
      this.many(s, [[s, d.c]], id === 'ham' ? 'ちょきんから ' + d.c + '枚 もらった！ 残り' + B.bk + '枚' : '');
      return;
    }
    if (id === 'bag') { const L = []; for (let i = 0; i < limits.bag; i++) { let k; do { k = this.newItem(); } while (k === 'bag' || L.includes(k)); L.push(k); } const G = []; L.forEach(k => { if (p.it.length < this.cap(s)) { p.it.push(k); G.push(['gift', s, { id: k }]); } else { this.coin(s, 5); G.push(['gain', s, { k: 'i', c: 5, z: 1 }]); } }); this.seq(G); return; }
    if (id === 'cmp') { const a = B.tr.slice().sort((x, y) => Math.min(...O.map(k => this.bd.dist(x, B.bs)[this.P(k).n])) - Math.min(...O.map(k => this.bd.dist(y, B.bs)[this.P(k).n])))[0], b = this.nearT(p.n, a); B.tr = B.tr.map(t => t === a ? b : t); this.go('trs', s, { a, b, mv: 1 }); return; } if (id === 'swp' && !d.g) { this.go('mov', s, { m: [[s, p.n, this.P(d.o).n], [d.o, this.P(d.o).n, p.n]], st: 'warp' }); return; } if (id === 'box') { this.go('mov', s, { m: [[s, p.n, this.front()]], st: 'warp', bx: this.nearBox(p.n) }); return; }
    if (id === 'crw' && !d.g) { this.go('ste', w, { o: h, c: d.c }); return; } if (id === 'dul') { this.go('kake', s, {}); return; } this.next();
  }

  /* ---------- ハプニング(マップごと) ---------- */
  near(s, r) { const a = this.nd(s); return this.others(s).filter(k => { const b = this.nd(k); return Math.hypot(a.x - b.x, a.z - b.z) < r; }); }
  hap(s, h) {
    const k = this.bd.d.hap[h][2], bd = this.bd, B = this.B, p = this.P(s), free = bd.N.filter(n => !n.spot && n.i !== p.n && !(n.low && B.bs.hi) && !B.tr.includes(n.i)), far = r => pick(free.filter(n => Math.hypot(n.x - bd.N[p.n].x, n.z - bd.N[p.n].z) > r)).i, hd = { h, k };
    const run = f => { this.go('hap', s, hd); this.W.q = f.concat(this.W.q || []); };
    if (k === 'fly') run([['mov', s, { m: [[s, p.n, far(12)]], st: 'fly' }]]);
    else if (k === 'cannon') run([['mov', s, { m: [[s, p.n, far(14)]], st: 'fly', x: 'cannon' }]]);
    else if (k === 'kuji' || k === 'cake') run([['rol', s, { k, i: wpick(SG.ROL[k], q => q[2]) }]]);
    else if (k === 'mikoshi') { const to = bd.at('shrine'); run([['mov', s, { m: [s].concat(this.near(s, 9)).filter(q => this.P(q).n !== to).map(q => [q, this.P(q).n, to]), st: 'carry' }]]); }
    else if (k === 'pirate') { const D = this.hurt([s].concat(this.near(s, 9)), -5); run([['evt', s, Object.assign({ k }, D)]]); }
    else if (k === 'whale') run([['evt', s, { k, c: this.slots.map(q => [q, q === s ? 10 : 3]) }]]);
    else if (k === 'nadare') { const L = this.slots.filter(q => bd.N[this.P(q).n].hill), to = bd.at('foot'); if (L.length) run([['mov', s, { m: L.map(q => [q, this.P(q).n, to]), st: 'roll' }]]); else run([['evt', s, { k: 'yuki', c: [[s, 5]] }]]); }
    else if (k === 'onsen') { p.bf.add = (p.bf.add || 0) + 3; run([['evt', s, { k, c: [[s, 5]] }]]); }
    else if (k === 'yukidama') { const path = [p.n]; let n = p.n; for (let i = 0; i < 13; i++) { n = pick(bd.next(n, B.bs)).b; path.push(n); } const D = this.hurt(this.others(s).filter(q => path.includes(this.P(q).n)), -6); const c = -D.c.reduce((a, q) => a + Math.max(q[1], -this.P(q[0]).c), 0); D.c.push([s, c]); run([['evt', s, Object.assign({ k, p: path }, D)]]); }
    else if (k === 'choco') { const L = this.slots.filter(q => bd.N[this.P(q).n].ln === 'C'); run([['evt', s, Object.assign({ k }, L.length ? this.hurt(L, -8) : { c: [[s, 5]], z: 1 })]]); }
    else if (k === 'belt') { B.bs.r *= -1; const m = this.beltMv(); run([['evt', s, { k, c: [] }]].concat(m.length ? [['mov', s, { m, st: 'belt', x: 'belt' }]] : [])); }
    else if (k === 'ufo') { const S = this.slots, at = S.map(q => this.P(q).n), sh = at.slice(1).concat(at[0]); if (rnd() < .5) sh.reverse(); if (sh.every((n, i) => n === at[i])) sh.push(sh.shift()); run([['mov', s, { m: S.map((q, i) => [q, at[i], sh[i]]).filter(q => q[1] !== q[2]), st: 'ufo' }]]); }
    else if (k === 'beam') run([['beam', s, { s: 1 }]]);
    else if (k === 'float') { let n = p.n, c = 0, g = 0; while (c < 10 && g++ < 30) { n = pick(bd.next(n, B.bs)).b; if (!bd.N[n].spot) c++; } run([['mov', s, { m: [[s, p.n, n]], st: 'float' }]]); }
    else run([]);
  }
  /* 悪いことを受ける人たち。おまもりの人は g に入れて 守る */
  hurt(L, n) { const g = [], c = []; L.forEach(q => { if (this.guard(q)) g.push(q); else c.push([q, n]); }); return { c, g }; }
  /* ベルトの上の人を2マス流す */
  beltMv() { const { bd, B } = this, o = []; this.slots.forEach(s => { let n = this.P(s).n; if (!bd.N[n].belt) return; const a = n; for (let i = 0; i < 2; i++) { const q = bd.N[n], l = B.bs.r > 0 ? q.nx[0] : q.pv.find(z => bd.N[z.a].ln === q.ln) || q.pv[0]; const to = B.bs.r > 0 ? l.b : l.a; if (bd.N[to].spot && i === 1) break; n = to; } if (bd.N[n].spot) n = bd.N[n].nx[0].b; if (n !== a) o.push([s, a, n]); }); return o; }

  /* ---------- ミニゲームを えらぶ ---------- */
  /* t='f'個人戦 't'2対2。全部 遊びおわるまで 同じものは出ない */
  /* 前のすごろくで 出たものは あとまわし。この端末に おぼえておくので、何回か遊ぶと 全部のゲームが まわってくる */
  hist(id) { if (this.demo) return 1; const L = this.hs0 || (this.hs0 = U.store.get('sgmg', []).filter(q => typeof q === 'string')); const k = L.lastIndexOf(id), n = (L.length - k) / TW.GAMES.length; return k < 0 ? (L.length ? 1.8 : 1) : n <= .4 ? .08 : n <= .75 ? .3 : n <= 1.1 ? .7 : 1; }
  draw(t, quick) {
    const B = this.B, all = TW.GAMES.map((q, i) => i), nm = i => TW.GAMES[i].id; let L = all.filter(i => !B.mg.includes(i)); if (L.length < 5) { B.mg = B.mg.slice(-6); L = all.filter(i => !B.mg.includes(i)); }
    if (quick) L = L.filter(i => !/^(golf|choux|ghost|quiz)$/.test(nm(i))); if (!L.length) L = all.filter(i => nm(i) !== 'golf'); const i = L[wpick(L, q => (t === 't' ? SG.TEAMW[nm(q)] || .5 : SG.FFAW[nm(q)] || 1.7 - (SG.TEAMW[nm(q)] || .5)) * (SG.HOT[nm(q)] || 1) * this.hist(nm(q)))]; B.mg.push(i); if (!this.demo) U.store.set('sgmg', U.store.get('sgmg', []).concat(nm(i)).slice(-90)); return i;
  }
  mini() {
    const B = this.B, lt = B.lt || '', two = lt.slice(-1) === 't', dry = /fff$/.test(lt), t = this.slots.length < 4 ? 'f' : two ? (rnd() < .12 ? 't' : 'f') : rnd() < (dry ? .75 : .42) ? 't' : 'f'; B.lt = (lt + t).slice(-6);
    const id = this.draw(t), r = [id]; while (r.length < 6) { const k = ri(TW.GAMES.length); if (!r.includes(k)) r.push(k); } const c = r.slice(1), at = ri(6); c.splice(at, 0, id); let q = ri(3); if (q === B.tq) q = (q + 1) % 3; if (t === 't') B.tq = q;
    this.go('mini', 0, { c, i: at, m: t, q, x: 1 + (B.t % 5 === 0 ? 1 : 0) + (B.hs === 'mg' ? 1 : 0) });
  }
}

/* ================= 場面のきまり =================
 *  t=長さ(秒)  in=はじめに1回  out=終わったとき  act=人の操作(k=種類, v=値)  cpu=CPUの答え  think=CPUが考える時間  lim=人の持ち時間(オンライン) */
const PH = SG.PH = {
  hello: { t: 7.2 },
  /* 順番ぎめ: 全員いっせいに サイコロ */
  ord: { lim: 9, who: (g, d) => g.slots.filter(s => !d.v[s]), think: (g, d, s) => 1.6 + s * .45, cpu: () => ['roll', 0],
    act(g, s, k, v, d) { if (d.v[s]) return; const used = d.v.filter(Boolean); let n = +v >= 1 && +v <= 10 ? Math.round(+v) : 1 + ri(10); while (used.includes(n)) n = n % 10 + 1; d.v[s] = n; if (g.slots.every(q => d.v[q])) { g.B.od = g.slots.slice().sort((a, b) => d.v[b] - d.v[a]); g.go('ordr', 0, { v: d.v }); } } },
  ordr: { t: 3.4, out(g) { g.slots.forEach(s => g.coin(s, 10)); g.B.tr = []; for (let i = 0; i < SG.NBOX; i++) g.B.tr.push(g.newBox()); g.seq([['cash', 0]].concat(g.B.tr.map((b, i) => ['trs', 0, { b, f: i ? 2 : 1 }]))); } },
  cash: { t: 3 },
  trs: { t: (g, d) => d.f === 2 ? 2.6 : d.f ? 3.6 : 2.8 },
  back: { t: .7, out: g => g.endTurn() },
  rnd: { t: 2.3 }, last: { t: 3.4 }, rank: { t: 3.6 },
  news: { t: 4.4, in(g, d) { const k = SG.NEWS[d.i][0], B = g.B; if (k === 'rich') B.rc = 1; else if (k === 'last') { d.s = g.low(); } else B.ev = k; }, out(g, d) { if (SG.NEWS[d.i][0] === 'last') { g.many(d.s, [[d.s, 10]]); return; } g.next(); } },
  /* 自分の番 */
  turn: { lim: 75, think: (g, d, s) => (d.u ? .7 : 1.35) + rnd() * .1, cpu: (g, d, s) => AI.turn(g, s, d),
    act(g, s, k, v) { if (k === 'roll') g.roll(); else if (k === 'use' && v && !g.use(s, v[0], v[1]) && (g.W.o[s] !== 'h' || g.demo)) g.roll(); } },
  /* サイコロが 回っている。押した時に 見えていた目で 止まる。v=[何個め, 目] */
  spin: { lim: 15, think: (g, d) => (d.v.length ? .45 : .7) + U.hash(g.W.pn * 3 + d.v.length, 7) * .7, cpu: (g, d) => ['stop', [d.v.length, SG.spinV(SG.NUM[d.L], g.W.pn, d.v.length, Math.max(0, g.simT - g.W.pt) * (g.B.v || 1))]],
    act(g, s, k, v, d, el) { if (k !== 'stop' || !Array.isArray(v) || v[0] !== d.v.length || !SG.NUM[d.L].includes(v[1])) return; d.v.push(v[1]); d.ts.push(U.q(el)); d.wt = U.q(el); if (d.v.length >= d.n) g.rolled(d.v); } },
  use: { t: (g, d) => (({ swp: 1.7, box: 1.6, crw: 1.4, dul: 1.4, nor: 2, trp: 1.6, web: 1.6, bal: 1.8, hrn: 1.7, thn: 1.7, agn: 1.7, ham: 1.5, bag: 1.3, cmp: 1.5 })[d.id] || 1.35) + (d.mr ? .9 : 0), out(g, d, s) { g.used(s, d); } },
  dice: { t: (g, d) => (d.v.length > 1 || d.add ? 1.25 : .62) + (d.add ? .45 : 0) + (d.z ? 1.1 : 0) + (d.gd ? .8 : 0), in(g, d, s) { if (d.z + d.gd) g.coin(s, d.z + d.gd); }, out: g => g.walk() },
  walk: { t: (g, d) => SG.walkT(g.bd, d.p), out(g, d, s) { const p = g.P(s); p.n = d.p[d.p.length - 1]; p.st[ST.mv] += Math.max(0, d.l0 - d.l); g.stop(d.why); } },
  way: { lim: 60, think: () => .9, cpu: (g, d, s) => AI.way(g, s, d), act(g, s, k, v, d) { if (k !== 'go') return; const T = g.W.T; if (v === -1 && d.w) { const e = pick(g.bd.N[g.P(s).n].warp); T.left--; g.go('mov', s, { m: [[s, g.P(s).n, e]], st: 'gate' }); return; } if (!d.op.includes(v)) return; T.go = v; g.walk(); } },
  pass: { t: 1.25 }, toll: { t: 1.9 }, web: { t: 2 }, omr: { t: 2.1 },
  box: { t: 3.5, out(g, d, s) { const B = g.B; g.coin(s, d.c); B.rc = 0; g.stat(s, 'tr'); B.tr = B.tr.filter(t => t !== d.n); const t = g.newBox([d.n]); B.tr.push(t); g.go('trs', s, { a: d.n, b: t }); } },
  shop: { lim: 60, think: (g, d) => d.n ? .9 : 1.5, cpu: (g, d, s) => AI.shop(g, s, d), act(g, s, k, v, d) { if (k === 'no') { g.next(); return; } if (k !== 'buy' || !d.it.includes(v) || !g.buyOk(s, v)) return; const p = g.P(s), c = g.price(v), it = d.it.filter(q => q !== v), back = ['shop', s, { it, n: (d.n || 0) + 1, k: d.k }]; g.coin(s, -c); g.stat(s, 'sh'); if (v === 'kuji') { if (it.length) g.W.q = [back].concat(g.W.q || []); g.go('rol', s, { k: 'fuku', i: wpick(SG.ROL.fuku, q => q[2]) }); return; } if (v === 'big') p.bg = (p.bg || 0) + 1; else p.it.push(v); g.go('buy', s, { id: v, c, bk: back[2] }); } },
  /* 買ったあと、まだ 買えるものがあれば お店に もどる */
  buy: { t: 1.15, out(g, d, s) { const b = d.bk; if (b && b.it.some(id => g.buyOk(s, id))) { g.go('shop', s, b); return; } g.next(); } },
  crow: { lim: 20, think: () => 1.3, cpu: (g, d, s) => AI.crow(g, s), act(g, s, k, v) { if (k === 'no') { g.next(); return; } if (k !== 'tg' || !g.P(v) || v === s || g.P(s).c < 5) return; g.coin(s, -5); if (g.guard(v)) { g.go('ste', s, { o: v, c: 0, g: 1 }); return; } g.go('ste', s, { o: v, c: Math.min(g.P(v).c, 8 + ri(13)) }); } },
  /* カラスが 取りに行って もどってくる */
  ste: { t: 3.3, out(g, d, s) { if (d.c) { g.coin(d.o, -d.c); g.coin(s, d.c); } g.next(); } },
  gain: { t: 1.35 }, gift: { t: 2.1 }, co: { t: (g, d) => d.t ? 2.1 : 1.7 },
  /* ルーレット: ボタンで止める。結果は 始めから決まっている */
  rol: { lim: 5, think: (g, d) => (d.k === 'oni' ? 2.6 : 1.5), who: (g, d) => d.st ? [] : [g.W.s], cpu: () => ['stop'], act(g, s, k, v, d, el) { if (k === 'stop' && !d.st && el > (d.k === 'oni' ? 1.4 : .5)) d.st = U.q(el); }, step(g, d, el) { if (d.st && el > d.st + 2.9) { const q = SG.ROL[d.k][d.i]; g.effect(g.W.s, q[3], 0, q[4]); return true; } return false; } },
  chn: { lim: 4, think: (g, d) => d.k ? 1.0 : 1.7, who: (g, d) => d.k > 2 ? [] : [g.W.s], cpu: () => ['stop'], act(g, s, k, v, d, el) { if (k !== 'stop' || d.k > 2 || el < .7 || (d.k && el < d.ts[d.k - 1] + .5)) return; d.ts.push(U.q(el)); d.k++; d.wt = U.q(el); },
    step(g, d, el) { if (d.k < 3 || el < d.ts[2] + 2.6) return false; const m = SG.CHN[d.m][1], A = g.P(d.a), Z = g.P(d.b), s = g.W.s, mv = c => g.many(s, [[d.a, -Math.min(c, A.c)], [d.b, Math.min(c, A.c)]]); if (m === 'c10') mv(10); else if (m === 'c20') mv(20); else if (m === 'c30') mv(30); else if (m === 'half') mv(Math.ceil(A.c / 2)); else if (m === 'swap') { const x = Z.c - A.c; g.many(s, [[d.a, x], [d.b, -x]]); } else { const L = A.it.splice(0, g.cap(d.b) - Z.it.length); Z.it.push(...L); g.go('co', s, { d: [0, 0, 0, 0], t: L.length ? 'アイテムが わたった！' : '持ちきれなかった！' }); } return true; } },
  /* 全員で勝負 */
  vs: { t: 7, in(g, d) { d.p = [0, 1, 2, 3].map(s => g.P(s) ? Math.min(d.b, g.P(s).c) : 0); }, out(g, d, s) { let pot = 0; g.slots.forEach(q => { g.coin(q, -d.p[q]); pot += d.p[q]; }); g.leave({ k: 'vs', id: d.id, m: d.m, q: d.q, pot: Math.max(pot, 10), pd: d.p.slice() }); } },
  /* 決闘 */
  /* かけ勝負: 1=1対1(o=相手) 2=2対2(o=組む人) b=賭ける枚数。1回の返事で ぜんぶ決まる */
  kake: { lim: 40, think: () => 1.6, cpu: (g, d, s) => AI.kake(g, s), act(g, s, k, v) { if (k === 'no') { g.after(s); return; } if (k !== 'go' || !Array.isArray(v)) return; const [t, o] = v, b = U.clamp(Math.round(+v[2]) || 0, 0, g.P(s).c); if (!g.P(o) || o === s) return; if (t === 2 && g.slots.length > 3) g.go('tag', s, { o, b }); else g.go('due', s, { o, b, fx: 1 }); } },
  tag: { t: 5.4, in(g, d, s) { d.p = [0, 1, 2, 3].map(q => g.P(q) ? Math.min(d.b, g.P(q).c) : 0); d.q = SG.PAIRS.findIndex(a => a[s] === a[d.o]); d.id = g.draw('t', 1); }, out(g, d, s) { let pot = 0; g.slots.forEach(q => { g.coin(q, -d.p[q]); pot += d.p[q]; }); g.leave({ k: 'tag', id: d.id, m: 't', q: d.q, pot: Math.max(pot, 10), pd: d.p.slice(), rt: 0 }); } },
  due: { t: (g, d) => d.fx ? 4 : 5.2, in(g, d, s) { const c = Math.min(d.b, g.P(s).c, g.P(d.o).c); d.p = [c, c]; const hu = [s, d.o].some(q => g.W.o[q] === 'h') && !g.demo; d.c = hu ? 0 : 1; if (hu) { const L = SG.DUEL.map(q => TW.GAMES.findIndex(x => x.id === q)).filter(i => i >= 0), f = L.filter(i => i !== g.B.ld); d.id = g.B.ld = pick(f); } },
    out(g, d, s) { if (d.c) { let a, b; do { a = 1 + ri(10); b = 1 + ri(10); } while (a === b); g.go('dd', s, { o: d.o, p: d.p, a, b }); } else { g.coin(s, -d.p[0]); g.coin(d.o, -d.p[1]); g.leave({ k: 'duel', id: d.id, a: s, b: d.o, pot: Math.max(d.p[0] + d.p[1], 10), rt: 0, pd: [0, 1, 2, 3].map(q => q === s ? d.p[0] : q === d.o ? d.p[1] : 0) }); } } },
  dd: { t: 3.4, out(g, d, s) { const w = d.a > d.b, a = w ? d.p[1] : -d.p[0]; if (w) g.stat(s, 'mw'); else g.stat(d.o, 'mw'); g.many(s, a ? [[s, a], [d.o, -a]] : [[w ? s : d.o, 10]]); } },
  /* マップの できごと */
  hap: { t: 2.3 },
  evt: { t: (g, d) => ({ pirate: 4.2, whale: 3.6, yukidama: 4.4, choco: 4, belt: 2.4, onsen: 3, yuki: 2 })[d.k] || 3, out(g, d, s) { const L = d.c || []; if (L.length || (d.g && d.g.length)) g.many(s, L, d.g && d.g.length && !L.length ? 'おまもりが まもってくれた！' : ''); else g.next(); } },
  mov: { t: (g, d) => ({ fly: 3.1, carry: 4.2, roll: 3.2, warp: 1.9, gate: 1.7, belt: 1.8, ufo: 3.8, float: 3.4, wash: 2.4 })[d.st] || 2, out(g, d, s) { d.m.forEach(([q, a, b]) => { g.P(q).n = b; }); const T = g.W.T; if (d.ld) { T.mv = 0; T.left = 0; g.land(s); return; } if (d.bx !== undefined) { /* 宝の地図: 1つ手前に着いて そのまま あけに行く */ const D = g.bd.dist(d.bx, g.B.bs), L = g.bd.next(g.P(s).n, g.B.bs).sort((a, b) => D[a.b] - D[b.b]); T.mv = 1; T.left = 1; if (L.length > 1) T.go = L[0].b; g.walk(); return; } if (d.st === 'gate' && g.W.T.left <= 0) { g.W.T.mv = 0; g.land(s); return; } g.next(); } },
  tide: { t: 3.2, in(g, d) { g.B.bs.hi = d.hi; }, out(g, d) { const L = d.hi ? g.slots.filter(s => g.bd.N[g.P(s).n].low) : []; if (L.length) g.go('mov', L[0], { m: L.map(s => [s, g.P(s).n, g.bd.at(g.nd(s).x < 0 ? 'west' : 'east')]), st: 'wash' }); else g.next(); } },
  /* ビームのカウント。0で発射 */
  beam: { t: (g, d) => d.f ? 5 : 1.9, in(g, d) { const b = g.B.bs; b.cd = Math.max(0, b.cd - 1); d.n = b.cd; if (!b.cd) { d.f = 1; Object.assign(d, g.hurt(g.slots.filter(s => g.nd(s).ln === 'M'), -20)); } }, out(g, d, s) { if (d.f) { g.B.bs.cd = 6; if (d.c.length || d.g.length) { g.many(s, d.c, d.c.length ? '' : 'おまもりが まもってくれた！'); return; } } g.next(); } },
  /* ミニゲーム えらび */
  mini: { t: (g, d) => d.m === 't' ? 8.2 : 5.6, out(g, d) { g.leave({ k: 'mini', id: d.c[d.i], m: d.m, q: d.q, x: d.x }); } },
  /* おしまい */
  end: { t: 3.4 },
  awd: { t: 6, in(g, d) { const i = ST[SG.AWARD[d.i][0]], S = g.slots, m = Math.max(...S.map(s => g.P(s).st[i])); d.w = m > 0 ? S.filter(s => g.P(s).st[i] === m) : []; d.v = m; }, out(g, d) { if (d.w.length) g.many(d.w[0], d.w.map(s => [s, SG.AWC])); else g.next(); } }
};
for (const k in PH) PH[k].id = k;
SG.AWC = 15; SG.NBOX = 3; /* いちどに 出ている 宝箱の数 */
/* 歩く時間 */
SG.hopT = (bd, p) => { const n = p.length - 1, h = U.clamp(.34 - n * .006, .24, .34); return p.slice(1).map((b, i) => { const l = bd.linkOf(p[i], b); return l && l.kind === 'slide' ? 2.2 : h; }); };
SG.walkT = (bd, p) => SG.hopT(bd, p).reduce((a, b) => a + b, 0) + .12;

/* ================= CPUの考え ================= */
const AI = SG.AI = {
  smart: g => [.35, .7, .95][g.B.lv] || .7,
  drumValue(g, s) {
    const hits = g.others(s).map(k => g.P(k).it.includes('omr') ? 0 : g.drumAmount(k));
    // 自分の増加分に、相手との点差の変化も少し加味する。
    return hits.reduce((a, b) => a + b, 0) + Math.max(0, ...hits) * .5;
  },
  crowValue(g, o) {
    const p = g.P(o);
    if (p.it.includes('omr') || p.it.includes('mir')) return 0;
    return Math.min((limits.crowMin + limits.crowMax) / 2, p.c);
  },
  /* アイテムは 1ターンに 1つ。サイコロのアイテム(dc)は そのまま ふれるので 得。ほかのアイテムは サイコロを あきらめる分より 得なときだけ つかう */
  turn(g, s, d) {
    const p = g.P(s), T = g.W.T; if (T.u || d.u || !p.it.length || rnd() > AI.smart(g)) return ['roll']; const D = g.toBox(p.n), O = g.others(s), top = g.rich(O), has = k => p.it.includes(k), use = (k, v) => ['use', [k, v]], left = g.B.tn - g.B.t, B = g.B, sm = AI.smart(g);
    const near = O.slice().sort((a, b) => g.toBox(g.P(a).n) - g.toBox(g.P(b).n))[0], nD = g.toBox(g.P(near).n), full = p.it.length >= g.cap(s), C = [], add = (k, v, o) => { if (has(k) && !g.cant(s, k, o === undefined ? -1 : o)) C.push([v + rnd() * 3 * (1.2 - sm), use(k, o)]); };
    /* サイコロのアイテム */
    if (D <= 10) add('aim', 24, D); else if (left < 3) add('aim', 7, 10); if (D > 6) { add('hi', 8 + (D < 11 ? 3 : 0)); add('w2', 8); add('agn', 11); } if (D > 9) add('w3', 12); if (D > 6 && D <= 15) add('dash', 8); add('gold', 9);
    /* 番を つかうアイテム(ふつうに ふるのは 6点くらい) */
    add('box', D <= 5 ? 9 : 22); add('pch', D <= 6 ? 6 : 13); if (B.bk > 6) add('ham', Math.min(B.bk, limits.hammer)); if (D > 6) add('rkt', D < 14 ? 13 : 9); add('thn', AI.drumValue(g, s));
    if (has('crw')) {
      const candidates = O.filter(k => AI.crowValue(g, k) >= limits.crowMin);
      if (candidates.length) { const target = g.rich(candidates); add('crw', AI.crowValue(g, target), target); }
    }
    if (nD < 5 && D > nD) add('bal', 10, near); else if (left < 6 && g.P(top).c > p.c) add('bal', 7, top); if (nD < 6 && D > nD + 5) { add('hrn', 11); add('swp', 12, near); }
    if (D > 12) add('cmp', 11); if (p.it.length < g.cap(s)) add('bag', 8);
    const rob = O.filter(k => g.P(k).it.length && !g.P(k).it.some(i => i === 'mir' || i === 'omr'));
    if (rob.length) add('net', 7, pick(rob)); if (nD < 8) add('nor', 8); if (p.c >= 15 && rnd() < .4) add('dul', 9); if (!g.bd.N[p.n].spot && D > 10) { add('trp', full ? 9 : 5 + rnd() * 3); add('web', full ? 9 : 5 + rnd() * 3); }
    if (left < 3) p.it.forEach(k => { const q = SG.ITEM[k]; if (!q.ps && !q.tg && k !== 'aim') add(k, 6); }); C.sort((a, b) => b[0] - a[0]); return C.length && C[0][0] > (SG.ITEM[C[0][1][1][0]].dc ? 4 : 7) ? C[0][1] : ['roll'];
  },
  /* 分かれ道: 宝箱への近さと、ちょうど止まるマスの よしあしで きめる */
  val: { b: 3, r: -3, l: 4, u: -6, o: -9, i: 5, v: 1, d: 1, c: 0, k: 4, h: .5, s: 4 },
  look(g, s, i, left) { const { bd, B } = g; let n = i, c = 0, v = 0, t = 0; const D = B.tr.map(q => bd.dist(q, B.bs)); while (t++ < 60) { if (B.tr.includes(n)) { v += 20; break; } if (bd.N[n].k === '$' && g.P(s).c > 4) v += 2; if (!bd.N[n].spot) c++; if (c >= left && !bd.N[n].spot) break; const L = bd.next(n, B.bs).map(l => l.b); n = L.sort((a, b) => Math.min(...D.map(q => q[a])) - Math.min(...D.map(q => q[b])))[0]; } return v + (AI.val[g.kind(n)] || 0) * (B.tr.includes(n) ? 0 : 1); },
  way(g, s, d) { const { bd, B } = g; if (rnd() > AI.smart(g)) return ['go', d.w && rnd() < .4 ? -1 : pick(d.op)]; const c = n => Math.min(...B.tr.map(t => (n === t ? 0 : bd.dist(t, B.bs)[n]) + (bd.N[n].spot ? 0 : 1))) - (bd.N[n].hill ? 3 : 0), z = n => -c(n) + AI.look(g, s, n, Math.max(1, g.W.T.left)) * .7, b = d.op.slice().sort((x, y) => z(y) - z(x))[0]; if (d.w && c(b) > 20) return ['go', -1]; return ['go', b]; },
  shop(g, s, d) {
    if ((d.n || 0) >= 2) return ['no']; const p = g.P(s), D = g.toBox(p.n), left = g.B.tn - g.B.t, sc = { hi: 6 + (D > 6 ? 2 : 0), gold: 7, rkt: D > 7 ? 9 : 4, agn: 10, bal: 5, hrn: 4, thn: AI.drumValue(g, s) * .75, web: 3.5, mir: 4, ham: Math.min(limits.hammer, g.B.bk) * .7, bag: 6, cmp: D > 12 ? 7 : 2, dash: 5 + (D > 4 && D < 14 ? 2 : 0), w2: 6 + (D > 6 ? 2 : 0), w3: 7 + (D > 10 ? 4 : 0), aim: 6 + (D < 14 ? 4 : 0), box: D > 8 ? 13 : 5, omr: 4, trp: 3.5, crw: Math.max(0, ...g.others(s).map(k => AI.crowValue(g, k))), nor: 3.5, net: 3.5, swp: 4, dul: 3, kuji: 5.2, big: left > 8 && p.it.length >= g.cap(s) ? 6 : 1.5 };
    let b = null, bv = 0; for (const id of d.it) { const c = g.price(id); if (!g.buyOk(s, id) || (c > p.c * .7 && p.c < 40 && left > 3)) continue; const v = (sc[id] || 2) - c * .72 + rnd() * (4 - AI.smart(g) * 2) - (d.n ? 1.5 : 0); if (v > bv && left > 0) { bv = v; b = id; } } return b ? ['buy', b] : ['no'];
  },
  kake(g, s) { const c = g.P(s).c, O = g.others(s), t = g.slots.length > 3 && rnd() < .45 ? 2 : 1, L = [5, 10, 20, Math.floor(c / 2)].filter(v => v > 0 && v <= c), b = L.length ? (rnd() < .3 ? L[L.length - 1] : L[Math.min(L.length - 1, ri(3))]) : c; if (g.B.ls && g.rich(g.slots) !== s && rnd() < .35) return ['go', [t, t === 1 ? g.rich(O) : pick(O), t === 1 ? c : Math.min(30, c)]]; return ['go', [t, t === 1 ? (rnd() < .7 ? g.rich(O) : pick(O)) : pick(O), b]]; },
  crow(g, s) { const t = g.rich(g.others(s)); return g.P(s).c >= 5 && g.P(t).c >= 6 && rnd() < .9 ? ['tg', t] : ['no']; }
};
SG.Sugo = Sugo;
TW.GAMES.sugo = { id: 'sugo', n: 'てんやわんやすごろく', sub: 'サイコロをふって コインを集めよう', cols: ['#7a4fd0', '#ffc21a'], orient: 'any', dur: 1e9, bgm: '', flow: 1, mapd: SG.BOARDS, maps: SG.BOARDS.map(b => b.n), mapL: 'マップ', cls: Sugo };
})();
