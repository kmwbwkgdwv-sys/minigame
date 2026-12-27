/* play.js — みんなのクイズ: 作ったクイズで 遊ぶ(進行・点・手書きの送り・CPU)
 *
 *  場面 W.ph:  0 第○問  1 考える(えらぶ・書く)  2 しめきり(シャッターが 下りる)  3 いっせいに 開く  4 ○×をつける(手書きだけ)  5 正解と 点
 *  W.an[席] = null か [えらんだ番号(手書きは 1、時間ぎれは -1), かかった秒, 打った文字, 線の長さ]
 *  W.ok[席] = 正解した数   W.nn[席] = 答えた問題の数(出題者だった問題は 入らない)
 *  W.jg[席] = 0 まだ / 1 ○ / 2 ×      W.jd[席] = 1 その答えの ○×が きまった      W.js = ○×を つけてくれない人(1<<席)
 *  自分の答えには 自分では ○×を つけられない。つける人の答えだけは、ほかの人が つける(jof)
 *  W.au = 答えないで 見ている「出題者」の席(-1=いない)      W.jw = ○×をつける席(-1=リーダー)
 *
 *  ・押した時刻は 自分の画面の時計で はかって送るので、通信が おそい人も 損をしない
 *  ・問題の中身は share.js が 先に 配っている。まだ 受けとっていない人は「受けとっています」と出て、進行は 少し待つ
 *  ・手書きの線は 自分の p に [問題の番号, 長さ, 何文字めから, 中身] で のせる(board.js と同じ) */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Net: N, QZ: Z, QS: S } = TW, cl = U.clamp;
/* 1問の 流れの 時間(秒)  JA=作った人が ○×をつける時間 JL=そのあと リーダーが つける時間 */
const INTRO = 1.7, CLOSE = 1.5, OPEN = 1.9, RES = 4.6, JA = 60, JL = 120, PT = [4, 3, 2, 1];
const NG = ['わからない', '？？？', 'うーん', 'パス', 'ひみつ', 'たぶん ねこ', 'わすれた'];

class Mina extends TW.Game {
  init() {
    const o = this.cfg.opt || {}; this.R = o.s || []; this.QL = o.q && o.q.length ? o.q : [[0, 0, 0, 2, 0, 10]]; this.NQ = this.QL.length; this.noTimer = true; this.timerTxt = ''; this.kk = {}; this.vk = {};
    Object.assign(this.W, { q: 0, ph: 0, t: .1, au: -1, jw: -1, jt: 0, an: [null, null, null, null], jg: [0, 0, 0, 0], jd: [0, 0, 0, 0], js: 0, gt: [0, 0, 0, 0], rk: [0, 0, 0, 0], ok: [0, 0, 0, 0], nn: [0, 0, 0, 0] });
    this.inks = [null, null, null, null]; this.rx = [null, null, null, null]; this.txN = this.txC = 0; this.gen = -1; this.my = -1; this.dn = false; this.jm = [0, 0, 0, 0]; this.got = [1, 1, 1, 1]; this.jp = [0, 0, 0, 0]; this.sh = [0, 0, 0, 0]; this.pr = [-9, -9, -9, -9];
    this.build(); if (this.host) this.setQ(0);
  }
  dispose() { if (!this.demo) document.getElementById('app').classList.remove('mqon', 'mqh'); TW.Input.onKey = null; this.inks.forEach(k => k && k.free()); this.mt.forEach(t => t && R.freeDyn(t.t)); }
  get in() { return this.slots.includes(this.me); }
  /* いまの問題。中身を まだ 受けとっていなければ null */
  m(i = this.W.q) { return this.QL[Math.min(i, this.NQ - 1)]; }
  q(i = this.W.q) { const m = this.m(i), r = this.R[m[0]], z = r && S.z(r[2]); return z ? z.q[m[1]] || null : null; }
  ref() { return this.R[this.m()[0]]; }
  last() { return this.W.q >= this.NQ - 1; }
  /* 答える人・○×をつける人 */
  ans() { return this.slots.filter(s => s !== this.W.au); }
  jud() { const W = this.W; if (this.demo) return W.jw; return W.jw >= 0 && W.o[W.jw] === 'h' ? W.jw : this.onl ? N.hostSlot() : 0; }
  /* 席 s の答えに ○×を つける人。自分の答えは、ほかに 人が いれば その人が つける */
  jof(s) { const W = this.W, j = this.jud(); if (s !== j || this.demo) return j; const L = this.slots.filter(k => k !== j && W.o[k] === 'h' && !(W.js & 1 << k)); return L.length ? L[0] : j; }
  /* まだ きまっていない答え / そのうち 自分が つける分 */
  left() { return this.need().filter(s => !this.W.jd[s]); }
  my4() { return this.W.ph === 4 && !this.demo && this.in && this.isMe(this.me) ? this.left().filter(s => this.jof(s) === this.me) : []; }
  /* いま 自分が 答えられるか */
  can() { const W = this.W; return this.in && !this.demo && this.isMe(this.me) && this.live() && W.ph === 1 && W.au !== this.me && !W.an[this.me] && !!this.q() && this.simT >= W.t; }
  el() { return Math.max(0, this.simT - this.W.t); }

  /* ---------- 自分の答え ---------- */
  press(k) { if (!this.can() || this.my >= 0 || this.m()[2] || k >= this.m()[3]) return; this.my = k; this.emit(this.me, 'an', this.W.q, k, U.q(this.el())); }
  done(tx) { if (!this.can() || this.dn || !this.m()[2]) return; const k = this.inks[this.me], n = k ? k.str.length : 0; if (!tx && !n) { A.play('ng'); this.note('答えを 書いてね'); return; } this.dn = true; if (tx) this.ink(this.me).text(tx); this.emit(this.me, 'dn', this.W.q, U.q(this.el()), tx || '', tx ? 0 : n); }
  note(t) { this.nt = this.simT + 1.6; this.nx = t; }
  /* ○×が きまった */
  decide() { const L = this.my4(), q = this.W.q, k = q + ':' + L.join(), t = performance.now(); if (!L.length || (this.jdK === k && t - this.jdT < 3000)) return; if (L.some(s => !this.jm[s])) { A.play('ng'); this.note(L.length > 1 ? 'ぜんぶに ○か ×を つけてね' : '○か ×を つけてね'); return; } this.jdK = k; this.jdT = t; A.play('ok'); const v = [0, 1, 2, 3].map(s => L.includes(s) ? this.jm[s] : 0); if (this.host) this.mark(this.me, v); else this.emit(this.me, 'jd', q, v); }
  /* (リーダーの端末)s が つけた ○×を うけとる */
  mark(s, v) { const W = this.W; for (const k of this.left()) if (this.jof(k) === s && (+v[k] === 1 || +v[k] === 2)) { W.jg[k] = +v[k]; W.jd[k] = 1; } if (!this.left().length) this.judged(W.jg); }
  /* ○×を つけないといけない人(白紙は つけなくてよい) */
  need() { return this.ans().filter(s => this.W.an[s] && this.W.an[s][0] >= 0); }
  step(a) { a.vx = a.vz = 0; }
  /* 席の場所は それぞれの画面の向きで ちがう。ほかの端末から来た 場所は 使わない */ ghost() {}

  /* ---------- 出来事 ---------- */
  on_an(s, [q, k, e], loc) { const W = this.W; if (q !== W.q) return; if (this.host && W.ph === 1 && !W.an[s] && s !== W.au && k >= 0 && k < this.m()[3]) W.an[s] = [k, cl(+e || 0, 0, 999)]; this.pr[s] = this.simT; if (this.demo && s === 0) this.my = k; if (loc && this.isMe(s)) { A.play('ok'); H.vib(25); } else A.at('pop', .6); }
  on_dn(s, [q, e, tx, n], loc) { const W = this.W; if (q !== W.q) return; if (this.host && W.ph === 1 && !W.an[s] && s !== W.au) W.an[s] = [1, cl(+e || 0, 0, 999), String(tx || '').slice(0, Z.AL), +n || 0]; this.pr[s] = this.simT; if (this.demo && s === 0) this.dn = true; if (loc && this.isMe(s)) { A.play('ok'); H.vib(25); } else A.at('pop', .6); }
  on_jd(s, [q, v]) { if (this.host && q === this.W.q && this.W.ph === 4 && Array.isArray(v)) this.mark(s, v); }
  hon_cl() { A.play('drum'); this.slots.forEach(s => { this.pr[s] = -9; }); }
  hon_op() { A.play('fan'); A.at('whoosh', .8); H.vib(35); }
  hon_rs(g) {
    const W = this.W, me = this.me; let n = 0; this.slots.forEach(s => { const a = this.A[s]; if (g[s] > 0) { n++; this.jp[s] = 1; FX.pop(a.x, this.g.dh + .32, -.2, '+' + g[s], '#ffd23f', g[s] > 2 ? 1.3 : 1.05); FX.confetti(a.x, this.g.hy + .2, .5, g[s] > 3 ? 22 : 10, .5, 5); } });
    if (this.in && W.au !== me) { A.play(g[me] > 0 ? 'big' : W.jr && W.jr[me] === 1 ? 'cup' : 'bad'); if (g[me] > 0) H.vib([30, 40, 30]); } else A.play(n ? 'cup' : 'drop'); if (n && n === this.ans().length) A.play('cheer');
  }

  /* ---------- 進行(リーダーの端末だけ) ---------- */
  /* 作った人が いま その席に いるか */
  author(r) { if (!r || r[0] < 0) return -1; if (!this.onl) return r[1] === 'me' && this.slots.includes(0) ? 0 : -1; const m = N.mem[r[0]]; return m && m.sid === r[1] && this.slots.includes(r[0]) && this.W.o[r[0]] === 'h' ? r[0] : -1; }
  setQ(n) {
    const W = this.W, T = Math.max(0, this.simT); W.q = n; W.ph = 0; W.t = U.q(n ? T : .1); W.an = [null, null, null, null]; W.jg = [0, 0, 0, 0]; W.jd = [0, 0, 0, 0]; W.js = 0; W.gt = [0, 0, 0, 0]; W.rk = [0, 0, 0, 0]; W.jr = null; this.seat();
  }
  /* 作った人は 答えを知っているので、ほかに人が いれば「出題者」になって 見まもる */
  seat() { const W = this.W, a = this.demo ? 3 : this.author(this.ref()), hu = this.slots.filter(s => W.o[s] === 'h'); W.au = a >= 0 && !+(this.cfg.opt || {}).me && (this.demo || hu.some(s => s !== a)) ? a : -1; W.jw = a; }
  /* 画面を 開いている人が みんな 問題を 受けとったか */
  ready() { return this.slots.every(s => this.W.o[s] !== 'h' || (s === this.me ? !!this.q() : this.got[s])); }
  hostStep() {
    const W = this.W, T = this.simT, e = T - W.t, m = this.m(), L = this.ans(), lag = this.onl ? .6 : .05;
    if (W.ph === 0) { if (T < .1) this.seat(); if (e > INTRO && (this.ready() || e > 14)) { if (W.au >= 0 && W.o[W.au] !== 'h' && !this.demo) this.seat(); W.ph = 1; W.t = U.q(T); } return; }
    if (W.ph === 1) { /* 出題者が ぬけたら、その席は CPUが 答える */ if (W.au >= 0 && W.o[W.au] !== 'h' && !this.demo) this.seat(); if (L.every(s => W.an[s]) ? T - this.lastA(L) > .45 : e > m[5] + lag) { for (const s of L) if (!W.an[s]) W.an[s] = [-1, m[5]]; W.ph = 2; W.t = U.q(T); this.hemit('cl'); } return; }
    if (W.ph === 2) { /* 手書きの線が とどききるのを 少しだけ 待つ */ const ok = !m[2] || L.every(s => !W.an[s][3] || s === this.me || W.o[s] !== 'h' || (this.rx[s] && this.rx[s].n >= W.an[s][3])); if (e > CLOSE && (ok || e > 6)) { W.ph = 3; W.t = U.q(T); this.hemit('op'); } return; }
    if (W.ph === 3) { if (e < OPEN) return; if (!m[2]) { this.score(L.filter(s => W.an[s][0] === m[4])); return; } /* CPUの答えには はじめから しるしを つけておく */ for (const s of this.need()) if (W.o[s] !== 'h' || this.demo) W.jg[s] = this.brain[s].kn && this.brain[s].q === W.q ? 1 : 2; if (!this.need().some(s => W.o[s] === 'h') && !this.demo) { this.judged(W.jg); return; } W.ph = 4; W.t = W.jt = U.q(T); return; }
    if (W.ph === 4) { if (this.demo) { if (e > 2.4) this.judged(W.jg); return; } const j = this.jud(), P = this.left(), late = T - W.jt > JA; if (!P.length) { this.judged(W.jg); return; }
      /* 作った人が いなくなった・ずっと つけないときは、リーダーが かわりに つける */ if (W.jw >= 0 && (j !== W.jw || (late && P.some(s => this.jof(s) === j))) && !(this.host && j === this.me)) { W.js |= 1 << W.jw; W.jw = -1; W.jt = U.q(T); }
      /* つける人の答えだけ のこって、たのまれた人が ずっと つけないときは つぎの人へ */ else if (late && P.every(s => this.jof(s) !== j)) { W.js |= 1 << this.jof(P[0]); W.jt = U.q(T); } if (T - W.jt > JL) this.judged(W.jg.map((v, s) => (this.me === j && this.jm[s]) || v)); return; }
    const q = this.q(); if (e > RES + (q ? Math.min(2.4, (m[2] ? q.m : q.a[m[4]] || '').length * .07) : 0) + (m[2] ? .8 : 0)) { if (this.last()) { let b = 0; for (const s of this.slots) b = Math.max(b, W.ok[s]); const w = this.slots.filter(s => W.ok[s] === b); this.finish(null, b ? 'いちばん 正解した人: ' + w.map(s => this.nm(s)).join('・') + '（' + b + '問）' : ''); } else this.setQ(W.q + 1); }
  }
  lastA(L) { let t = -9; for (const s of L) t = Math.max(t, this.pr[s]); return t; }
  judged(v) { const W = this.W, L = this.need(); W.jg = [0, 1, 2, 3].map(s => L.includes(s) ? (+v[s] === 1 ? 1 : 2) : 0); this.score(L.filter(s => W.jg[s] === 1)); }
  /* 正解した人のうち、早い順に 点を もらう */
  score(ok) {
    const W = this.W, one = +(this.cfg.opt || {}).pt === 1; for (const s of this.ans()) W.nn[s]++; W.jr = [0, 1, 2, 3].map(s => !W.an[s] ? 0 : ok.includes(s) ? 1 : 2); ok.sort((a, b) => W.an[a][1] - W.an[b][1] || a - b);
    ok.forEach((s, i) => { const p = one ? (i ? 0 : 1) : PT[i]; W.gt[s] = p; W.rk[s] = i + 1; W.ok[s]++; this.add(s, p); }); W.ph = 5; W.t = U.q(this.simT); this.hemit('rs', ...W.gt);
  }
  timeUp() { this.finish(); }
  /* ずっと「出題者」で 1問も 答えなかった人は、点が 0でも パーティーの点を 2つ もらう(2位と おなじ) */
  ptsFix(r) { const n = this.W.nn; if (n.some(v => v)) this.slots.forEach(s => { if (!n[s]) r.pts[s] = Math.max(2, r.pts[s]); }); }
  extra() { return { ok: this.W.ok.slice(), a: this.W.nn.slice(), n: this.NQ, t: this.R.map(r => [r[3], r[4]]).slice(0, 8) }; }

  /* ---------- 通信(手書きの線・問題を 受けとったか) ---------- */
  packX() { return []; }
  sync() { const q = this.W.q; if (this.gen === q) return; this.gen = q; this.inks.forEach(k => k && k.reset()); this.rx = [null, null, null, null]; this.txC = 0; this.txL = 0; this.my = -1; this.dn = false; this.jm = [0, 0, 0, 0]; const a = this.W.an[this.me]; if (a) { if (this.m()[2]) this.dn = true; else this.my = a[0]; } this.back2(); }
  packP() {
    this.sync(); const o = super.packP(), k = this.inks[this.me]; if (!this.onl) return o; o.k = this.q() ? 1 : 0; if (!this.m()[2] || !this.in || !k || !k.str) return o; const s = k.str, n = s.length; if (!this.dn) this.keep2(s); this.txN++; if (n !== this.txL) { this.txL = n; this.txT = performance.now(); }
    /* 書いている間は 新しい所を、とまったら はじめから 順に くり返し送る */ if (performance.now() - (this.txT || 0) < 900 && this.txN % 3) { const f = Math.max(0, n - 260); o.b = [this.gen, n, f, s.slice(f)]; } else { if (this.txC >= n) this.txC = 0; o.b = [this.gen, n, this.txC, s.slice(this.txC, this.txC + 900)]; this.txC += 900; } return o;
  }
  recvP(from, p) { super.recvP(from, p); if (from === this.me) return; if (p.k !== undefined) this.got[from] = p.k; if (p.b && this.W.o[from] === 'h') this.inB(from, p.b); }
  onW() { this.sync(); }
  local(h) {
    this.sync(); for (const s of this.slots) this.jp[s] = Math.max(0, this.jp[s] - h * .4);
    /* 時間ぎれ: 手書きは、書いた所までを そのまま 出す */ if (this.m()[2] && !this.dn && this.el() >= this.m()[5] && this.can()) { const k = this.inks[this.me], t = this.kn && this.kn.inp ? this.kn.inp.value.trim().slice(0, 20) : ''; if (t || (k && k.str)) { this.done(t); this.note('時間ぎれ！ 書いた所までを 出したよ'); } }
  }

  /* ---------- CPU ---------- */
  bot(a, b) {
    const W = this.W, s = a.s, m = this.m(), q = this.q(), lv = Math.max(0, this.lv); if (b.q !== W.q || b.g !== this.cfg.n) {
      b.q = W.q; b.g = this.cfg.n; b.x = 0; b.kn = Math.random() < (m[2] ? [.3, .5, .7] : [.35, .55, .78])[lv] + (m[3] < 3 && !m[2] ? .12 : 0); const f = Math.min(m[5], m[2] ? 24 : 16); b.at = cl(f * U.rr(.22, .8) * [1.15, 1, .8][lv], 1.1, m[5] - .4); const O = q && !m[2] ? q.a.map((_, i) => i).filter(i => i !== m[4]) : []; b.v = b.kn || !O.length ? m[4] : U.pick(O); b.tx = m[2] ? (b.kn && q ? q.m.replace(/[（(].*/, '').trim() || q.m : U.pick(NG)) : '';
      if (this.demo) { const d = W.q ? [[4.6, 1, 'ふじ山'], [6.2, 1, 'ふじさん'], [5.4, 0, 'たかお山']] : [[2.7, 1, 1], [4.1, 1, 1], [3.3, 0, 0]]; const c = d[s] || d[2]; b.at = c[0]; b.kn = !!c[1]; if (m[2]) b.tx = c[2]; else b.v = c[2]; }
    }
    if (W.ph !== 1 || W.an[s] || s === W.au || b.x) return {}; const e = this.simT - W.t; if (this.demo && s === 0 && m[2]) this.ink(0).text(b.tx, undefined, cl((e - .8) / (b.at - 1.5), 0, 1));
    if (e > b.at) { b.x = 1; if (m[2]) this.emit(s, 'dn', W.q, U.q(b.at), b.tx, 0); else this.emit(s, 'an', W.q, b.v, U.q(b.at)); } return {};
  }
  scSub(s) { const W = this.W; return this.t < 0 ? '' : s === W.au ? '出題者' : W.ph === 1 && W.an[s] ? '回答ずみ' : W.ok[s] ? '正解 ' + W.ok[s] : ''; }
  /* チャット・スタンプの ふきだし */
  bub(s, t) { H.say(s, t); }
}
/* 書くための 道具は お絵かきのゲームと おなじ物を つかう */
for (const k of ['ink', 'inB', 'inkK', 'back2', 'keep2', 'pen', 'penAsk', 'kana']) Mina.prototype[k] = TW.BT.prototype[k];
TW.Mina = Mina;
})();
