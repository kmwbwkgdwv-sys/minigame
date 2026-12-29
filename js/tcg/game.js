/* game.js — カードバトルの 1試合。進行(リーダーの端末)・組み合わせ・説明の画面・結果
 *  W.T = 対戦(テーブル)の ならび。4人なら 1対1が 2つ 同時に すすむ。
 *   t.q=席の人(スロット)  t.s=ようす(core.js の S)  t.L=[[番号, だれ, 出来事…]…](絵を うごかす もと。さいごの 6つ)  t.n=いちばん新しい番号  t.dl=考える時間の おわり
 *  人の うごきは emit('ac', 対戦, うごき) で 送り、リーダーの端末が たしかめて すすめる。だから リーダーが かわっても 続く */
(function () {
'use strict';
const TW = window.TW, { U, Net: N, Audio: A, Mo } = TW, App = TW.App, M = TW.Match, G = TW.Tcg, SV = G.SV, esc = U.esc, $ = id => document.getElementById(id), ic = TW.Art.icon;
const TM = [['0', 'なし', 0], ['1', '40秒', 40], ['2', '75秒', 75], ['3', '150秒', 150]], LVN = ['よわい', 'ふつう', 'つよい'];

/* ---------- 出来事が 絵に なるまでの 時間(ミリ秒) ---------- n=つぎの出来事。同じ種類が 続くときは まとめて 見せる */
const EV = { tn: 1000, pp: 0, ep: 0, so: 0, cs: 0, dr: 240, pl: 760, in: 300, at: 210, dm: 330, kl: 260, he: 280, bf: 240, kw: 200, di: 300, va: 300, ev: 620, fz: 220, uf: 60, tf: 420, bo: 380, st: 520, ct: 200, tr: 170, gt: 240, bn: 620, dc: 320, ft: 420, bl: 260, dn: 0, wn: 1500 }, GRP = { dm: 45, he: 45, bf: 40, kw: 40, di: 50, fz: 40, bl: 45, kl: 45, va: 45, ct: 50 };
G.evT = (e, n) => { let v = EV[e[0]] || 0; if (n && n[0] === e[0] && GRP[e[0]] !== undefined) return GRP[e[0]]; if (e[0] === 'dm' && e[5] !== 'a') v += 170; if (e[0] === 'pl' && G.C[e[2]].k !== 's') v -= 240; if (e[0] === 'ev' && !e[5]) v += 520; if (e[0] === 'dm' && n && n[0] === 'di') v -= 90; return v; };
G.dur = l => l.reduce((s, e, i) => s + G.evT(e, l[i + 1]), 0) / 1000;

/* ---------- CPUの デッキ ---------- つよい CPUは ゴールドや レジェンドも 入った デッキ */
G.cpuDeck = (lv, r, c0, no) => {
  const c = c0 || 1 + Math.floor(r() * 5); if (lv < 2) return { c, l: G.ST[c - 1].l.slice() }; const l = [], m = {}, w = [0, 5, 9, 8, 6, 5, 4, 3], P = []; for (let i = 0; i < G.N; i++) { const C = G.C[i]; if ((C.c === c || (C.c === 0 && r() < .35)) && C.k !== no) P.push([i, C.r * .8 + (C.c ? .8 : 0) + r() * 2.6]); } P.sort((a, b) => b[1] - a[1]);
  for (const pass of [1, 0]) for (const [i] of P) { const b = Math.min(7, Math.max(1, G.C[i].co)), k = Math.min(3 - (m[i] || 0), pass ? Math.min(w[b], G.C[i].r > 2 ? 2 : 3) : 3, 40 - l.length); for (let j = 0; j < k; j++) l.push(i); m[i] = (m[i] || 0) + Math.max(0, k); w[b] -= Math.max(0, k); } return { c, l };
};

/* ---------- 1試合 ---------- */
class Tcg extends TW.Game {
  constructor(cfg) {
    super(cfg); const o = cfg.opt || {}; this.md = +o.md === 2 ? 2 : 1; this.tb = o.tb || (this.md === 2 ? [[0, 1, 2, 3]] : [[0, 1]]); this.lim = (TM[o.tm === undefined ? 2 : +o.tm] || TM[2])[2]; Object.assign(this.W, { ph: 'w', dk: {}, T: [] }); this.noTimer = true; this.th = []; this.gn = [0, 0, 0, 0]; this.kn = 0; this.rd = U.rng(cfg.seed ^ 77); this.view0();
  }
  /* 自分の いる対戦と 席。見ているだけなら -1 */
  myT() { const k = this.tb.findIndex(q => q.includes(this.me)); return k; }
  seatOf(k, s) { return this.tb[k] ? this.tb[k].indexOf(s) : -1; }
  col(s) { const k = this.tb.findIndex(q => q.includes(s)); if (this.md === 2) return TW.TEAMC[this.tb[0].indexOf(s) >> 1][this.tb[0].indexOf(s) & 1]; return k < 0 ? '#8a8398' : TW.FFA[s]; }
  ghost() {} adopt() {} ghostIn(a) { a.nt = 1; } packP() { const o = { a: {}, e: {} }; for (const a of this.A) { if (!a || !a.mine) continue; o.a[a.s] = [0]; if (a.ev.length) o.e[a.s] = a.ev; } return o; }
  tick(dt) { super.tick(dt); if (this.host && !this.W.ov && this.W.ph === 'p') this.cpu(); this.mine(); }
  fixed() { if (this.host && !this.W.ov) this.hs(); }
  /* 自分の デッキを 知らせる(とどくまで ときどき 送りなおす) */
  mine() { if (this.demo || this.W.ph !== 'w' || this.simT < -3 || this.simT < (this.dkT || -9) || this.seatOf(Math.max(0, this.myT()), this.me) < 0 || this.W.dk[this.me]) return; this.dkT = this.simT + 1.2; let d = SV.cur(); if (SV.bad(d)) d = SV.deck(-d.c); this.emit(this.me, 'dk', G.enc(d)); }
  on_dk(s, [c]) { if (this.host && this.W.ph === 'w' && G.dec(c)) this.W.dk[s] = c; }
  /* リーダーの端末: 用意 → 対戦 → おわり */
  hs() {
    const W = this.W; if (W.ph === 'w') {
      let ok = this.simT > -.3; for (const q of this.tb) for (const s of q) if (!W.dk[s]) { const hu = W.o[s] === 'h' && !this.demo; if (!hu || this.simT > 4) W.dk[s] = G.enc(this.demo ? G.cpuDeck(2, this.rd, [[1, 3, 2, 4], [3, 1, 4, 2], [1, 4, 2, 3], [2, 1, 3, 4]][this.cfg.seed % 4][q.indexOf(s)], 'a') : hu ? G.ST[Math.floor(this.rd() * 5)] : G.cpuDeck(this.lv, this.rd)); else ok = false; } if (!ok) return;
      W.T = this.tb.map((q, k) => ({ q, s: G.create(this.md, q.map(s => G.dec(W.dk[s])), (this.cfg.seed + k * 7919) | 0, this.demo ? 0 : undefined), L: [], n: 0, dl: 0, wt: U.q(this.simT + 1.2) })); W.dk = {}; W.ph = 'p'; for (const t of W.T) this.limit(t, 1.2); return;
    }
    let all = true; W.T.forEach((t, k) => { if (!t.s.ov) { all = false; this.late(t, k); } else if (!t.oe) t.oe = U.q(t.wt + 1.4); if (!t.oe || this.simT < t.oe) all = false; }); if (all) { const v = [0, 0, 0, 0]; W.T.forEach(t => t.q.forEach((s, p) => { v[s] = t.s.ov.w === t.s.P[p].t ? 1 : t.s.ov.w < 0 ? .5 : 0; })); this.finish(v); }
  }
  act1(S) { return S.ov ? [] : S.ph === 'mu' ? S.P.map((_, p) => p).filter(p => !S.P[p].mu) : S.P.map((_, p) => p).filter(p => S.P[p].t === S.at && !S.P[p].dn); }
  /* 人が いなくなった席は、少し待ってから CPUが かわる(すぐ もどれば そのまま) */
  auto(s) { if (this.demo) return true; if (this.W.o[s] === 'h') { this.gn[s] = 0; return false; } if (this.cfg.pl[s].b && !(this.onl && N.mem[s])) return true; if (!this.gn[s]) this.gn[s] = this.simT + .01; return this.simT - this.gn[s] > (this.onl && N.mem[s] ? 12 : 2.5); }
  limit(t, add) { const S = t.s; if (!this.onl || this.demo) { t.dl = 0; return; } const l = S.ph === 'mu' ? 30 : this.lim; t.dl = l ? U.q(this.simT + add + l) : 0; }
  late(t, k) { if (!t.dl || this.simT < t.dl) return; const S = t.s; for (const p of this.act1(S)) { if (S.ph === 'mu') this.doAct(k, p, ['m', []]); else this.doAct(k, p, ['x']); if (S.ov || S.ph !== 'mu') break; } }
  /* うごきを 1つ すすめる */
  doAct(k, p, Q) {
    const t = this.W.T[k], S = t && t.s; if (!S || S.ov || p < 0) return false; const tn = S.tn, ph = S.ph; S.ev = []; let ok = false; try { ok = Q[0] === 'm' ? G.redraw(S, p, Array.isArray(Q[1]) ? Q[1] : []) : G.act(S, p, Q); } catch (e) { console.error('tcg', Q, e); } const ev = S.ev; S.ev = null; if (!ok) return false; if (Q[0] === 'm') ev.unshift(['mu', p]);
    t.n++; t.L.push([t.n, p, ev]); if (t.L.length > 6) t.L.shift(); const d = G.dur(ev); t.wt = U.q(Math.max(this.simT, t.wt || 0) + d); if (S.tn !== tn || S.ph !== ph) this.limit(t, t.wt - this.simT); this.th[k] = null; return true;
  }
  on_ac(s, [k, Q]) { if (!this.host || this.W.ov || !Array.isArray(Q) || (this.W.o[s] !== 'h' && !this.demo)) return; this.doAct(k, this.seatOf(k, s), Q); }
  /* CPUの番: 1コマに 少しずつ 考えて、まえの 絵が おわってから うごく */
  cpu() {
    this.W.T.forEach((t, k) => { const S = t.s; if (S.ov || this.simT < 0) return; const p = this.act1(S).find(p => this.auto(t.q[p])); if (p === undefined) { this.th[k] = null; return; } if (S.ph === 'mu') { if (this.simT > t.wt + .6) this.doAct(k, p, ['m', G.thinkMu(S, p, this.lv)]); return; }
      let h = this.th[k]; if (!h || h.p !== p || h.n !== t.n) { const lv = this.cfg.pl[t.q[p]].b ? this.lv : 1; h = this.th[k] = { p, n: t.n, T: G.think(S, p, this.demo ? 1 : lv, this.demo ? { z: .3 } : undefined), a: null, at: t.wt + .35 + this.rd() * .5 }; } if (!h.a) { h.a = h.T.step(this.demo ? 12 : 4); if (h.a && this.demo) { h.t0 = Math.max(this.simT, t.wt + .1); h.at = p ? Math.max(h.at, h.t0 + .1) : h.t0 + .85; } } if (h.a && this.simT >= h.at) { if (!this.doAct(k, p, h.a)) this.doAct(k, p, ['x']); } });
  }
  onOver() { if (this.over1) this.over1(); }
}
G.Game = Tcg;

/* ---------- 説明の画面で えらぶ物 ---------- */
const OP = App.tcgO = Object.assign({ md: 1, tm: 2, ar: [0, 1, 2, 3], hk: '' }, U.store.get('tcgo', {})); if (!Array.isArray(OP.ar) || OP.ar.slice().sort().join() !== '0,1,2,3') OP.ar = [0, 1, 2, 3];
/* 席の じゅん。人が かわったら はじめの形(来た じゅん)に もどす */
const arr = () => { const hu = App.slots().map((m, k) => m ? k : -1).filter(k => k >= 0), hk = hu.join(); if (OP.hk !== hk) { OP.hk = hk; OP.ar = hu.concat([0, 1, 2, 3].filter(k => !hu.includes(k))); } return OP.ar.slice(); };
const seg = (k, a, v) => '<div class="seg" data-o="' + k + '">' + a.map(q => '<button data-v="' + q[0] + '" class="' + (String(v) === String(q[0]) ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>';
const pairs = (o, ed) => {
  const sl = App.slots(); if (sl.filter(Boolean).length < 2 && !ed) return ''; const T = ed ? 'button' : 'span', one = i => { const k = o.ar[i], m = sl[k]; return '<' + T + ' class="tcr-n' + (m ? '' : ' cpu') + '" ' + (ed ? 'data-seat="' + i + '"' : '') + ' style="--c:' + (m ? TW.FFA[k] : '#a49cb4') + '"><i>' + (m ? Mo.SP[m.sp].e : ic('robot')) + '</i><u>' + (m ? esc(m.nm) : 'CPU') + '</u></' + T + '>'; }, vs = '<b>対</b>';
  if (o.md === 2) return '<div class="tcr-s"><div class="tcr-t d2"><div>' + one(0) + one(1) + '</div>' + vs + '<div>' + one(2) + one(3) + '</div></div></div>'; const no = i => !sl[o.ar[i]] && !sl[o.ar[i + 1]]; return '<div class="tcr-s">' + [0, 2].map((i, k) => '<div class="tcr-t' + (no(i) ? ' off' : '') + '"><em>' + (no(i) ? 'なし' : '対戦' + (k + 1)) + '</em>' + one(i) + vs + one(i + 1) + '</div>').join('') + '</div>';
};
const deckRow = () => { const d = SV.cur(), bad = SV.bad(d); return '<div class="tcr-d">' + G.em$(d.c) + '<b>' + esc(d.n) + (bad ? '<small class="ng">' + bad + '。はじめのデッキを 使います</small>' : '<small>' + G.CL[d.c].n + '</small>') + '</b><button class="btn sm" data-tcdk>かえる</button></div>'; };
const party = () => App.slots().filter(Boolean).length > 1;
const D = TW.GAMES.tcg = {
  id: 'tcg', n: 'カードバトル', sub: 'パックで 集めた カードで 1対1・2対2', cols: ['#d4213a', '#ffd98a'], orient: 'any', dur: 1e9, bgm: '', flow: 2, all4: 1, optf: 1, novt: 1, nosay: 1, lead: 4200, cls: Tcg, pad: () => ['none'], pic: () => 'tcg', optc: ' tco',
  getOpt: () => ({ md: OP.md, tm: OP.tm, ar: arr() }), pack: o => ({ md: +o.md === 2 ? 2 : 1, tm: o.tm === undefined ? 2 : +o.tm, ar: Array.isArray(o.ar) ? o.ar : [0, 1, 2, 3] }), again: g => ({ md: g.opt.md, tm: g.opt.tm, ar: OP.hk === App.slots().map((m, k) => m ? k : -1).filter(k => k >= 0).join() ? g.opt.ar : arr() }),
  setOpt: (k, v) => { if (k === 'ar') OP.ar = [...v].map(Number); else OP[k] = +v; U.store.set('tcgo', OP); },
  opts: o => '<span>あそびかた</span>' + seg('md', [[1, '1対1'], [2, '2対2']], o.md) + (party() ? '<span>くみあわせ</span><div class="tcr-w">' + pairs(o, 1) + '<small>名前を 2つ おすと 入れかわります</small>' + seg('ar', [[o.ar.join(''), '']], '').replace('class="seg"', 'class="seg tcr-h"') + '</div>' : '') + '<span>使うデッキ</span>' + deckRow() + (N.online ? '<span>考える時間</span>' + seg('tm', TM, o.tm) : ''),
  inf: o => '<em class="hot">' + (o.md === 2 ? '2対2' : '1対1') + '</em><em>考える時間 ' + (TM[o.tm] || TM[2])[1] + '</em>' + pairs(o, 0) + deckRow(),
  ctl: (t, m) => [[m ? 'カードを 上へ' : 'カードを 上へ ドラッグ', '使う'], ['仲間から 相手へ なぞる', '攻撃'], [m ? 'おす' : 'クリック', '説明を 見る']],
  wish: () => 180, wishN: () => 'カードバトル', tipM: () => 0, help: () => App.tcgPick(), helpL: ic('cards') + ' デッキ', menu: () => menu(), res: g => result(g), out: m => out(m),
  /* 使わない席を 空ける。1対1は、人が いる対戦だけ */
  seat: g => { const o = g.opt, a = o.ar.slice(); let t = o.md === 2 ? [a] : [a.slice(0, 2), a.slice(2)].filter(q => q.some(s => g.pl[s] && !g.pl[s].b)); if (!t.length) t = [a.slice(0, 2)]; o.tb = t; g.pl = g.pl.map((p, k) => t.some(q => q.includes(k)) ? p : null); }
};
$('howto').addEventListener('click', e => {
  const b = e.target.closest('[data-seat]'); if (e.target.closest('[data-tcdk]')) { A.play('ui'); App.tcgPick(); return; } if (!b || !N.isHost()) return; const w = b.closest('.tcr-w'), on = w.querySelector('.pk'); A.play('ui'); if (!on) { b.classList.add('pk'); return; } if (on === b) { b.classList.remove('pk'); return; }
  const i = +on.dataset.seat, j = +b.dataset.seat, a = OP.ar.slice(); [a[i], a[j]] = [a[j], a[i]]; const h = w.querySelector('.tcr-h button'); h.dataset.v = a.join(''); h.click(); /* 設定の ボタンと 同じ 道すじで かえる(みんなにも とどく) */
});
/* デッキを えらぶ(ひとりずつ 自分の端末で) */
App.tcgPick = back => {
  const cur = SV.cur(), l = SV.decks(); const m = App.modal('<span class="awn" style="--c1:#d4213a;--c2:#ffd98a"></span><button class="x" aria-label="閉じる">✕</button><div class="in"><h3>使うデッキ</h3><div class="tcpl">' + l.map(d => { const bad = SV.bad(d); return '<button data-d="' + d.i + '" class="' + (d.i === cur.i ? 'on' : '') + '"' + (bad ? ' disabled' : '') + ' style="--cc:' + G.CL[d.c].c + ';--cd:' + G.CL[d.c].d + '">' + G.em$(d.c) + '<b>' + esc(d.n) + '<small>' + (bad || (d.st ? 'はじめから 使えるデッキ' : G.CL[d.c].n)) + '</small></b></button>'; }).join('') + '</div></div>');
  const done = () => { App.closeModal(); if (App.hw.on) { App.hw.key = ''; App.ruleDraw(); } if (back) back(); }; m.querySelector('.x').onclick = () => { A.play('back'); done(); }; $('modal').onclick = e => { if (e.target === $('modal')) done(); }; m.querySelectorAll('[data-d]').forEach(b => { b.onclick = () => { A.play('ok'); SV.use(+b.dataset.d); done(); }; });
};
/* ---------- 説明の文 ---------- */
TW.HOW.tcg = {
  w: ['相手のリーダーの 体力を 0に したら 勝ち', '相手のリーダーの 体力を 0に したら 勝ち'],
  s: [['1', '自分の番に <b>気力</b>を 使って カードを 出す。気力は 毎番 1ずつ ふえる'], ['2', '出した番から <b>相手の仲間</b>を攻撃。次の自分の番まで残ると <b>リーダー</b>も狙える'], ['3', '自分の4番めの番から、1ターンに1回、仲間を <b>進化</b>させて強くできる'], ['4', 'カードを おすと 能力の 説明が 読める。出しおわったら <b>番を おわる</b>']],
  tip: ['<b>まもり</b>を 持つ仲間が いると、相手は それを さきに 攻撃しないといけません', '<b>まもり</b>を 持つ仲間が いると、相手は それを さきに 攻撃しないといけません'], dm: { t: 34, len: 40 },
  by: o => o.md === 2 ? { s: [['1', '2人で <b>1つの体力</b>を 守る。番は なかまと 2人 いっしょ'], ['2', '自分の番に <b>気力</b>を 使って カードを 出す。気力は 毎番 1ずつ ふえる'], ['3', '出した番から <b>相手の仲間</b>を攻撃。次の自分の番まで残ると <b>リーダー</b>も狙える'], ['4', '「味方の仲間」と 書いてある 能力は、<b>なかまの場</b>にも とどく']] } : null
};

/* 「さがす」からも 開ける */ if (App.tcgVisible && TW.Festival && TW.Festival.add) TW.Festival.add('tcg', 'tcg', null, 'カードバトル', 'img/tcg.jpg', D.sub + ' シャドバ TCG パック デッキ', () => App.openRule('tcg'));
/* ---------- メニュー ---------- */
function menu() {
  const g = M.cur, h = N.isHost(), k = g.myT(), p = k >= 0 ? g.seatOf(k, g.me) : -1, t = g.W.T[k], live = t && !t.s.ov && p >= 0;
  App.modal('<span class="awn" style="--c1:#d4213a;--c2:#ffd98a"></span><div class="in" style="--c1:#d4213a"><h3>カードバトル</h3><div class="mbtn"><button class="btn red" id="mC">つづける</button><button class="btn" id="mR">ことばの 説明</button><button class="btn" id="mS">設定</button>' + (live ? '<button class="btn" id="mG">こうさんする</button>' : '') + (h ? '<button class="btn" id="mL">やめて ロビーへ</button>' : '') + (N.online ? '<button class="btn" id="mQ">パーティーをぬける</button>' : '') + '</div></div>'); const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
  on('mC', App.closeModal); on('mS', () => { App.setBack = App.menu; App.settings(); }); on('mR', () => { A.play('ui'); words(); }); on('mL', () => { App.closeModal(); App.toLobby(); }); on('mQ', () => { App.closeModal(); App.quit(); }); on('mG', () => { const b = $('mG'); if (!b.dataset.s) { b.dataset.s = 1; b.textContent = 'もう1回 おすと こうさん'; A.play('ng'); return; } App.closeModal(); g.emit(g.me, 'ac', k, ['q']); });
}
/* 言葉の いちらん */
const words = G.words = back => { App.modal('<span class="awn" style="--c1:#d4213a;--c2:#ffd98a"></span><button class="x" aria-label="閉じる">✕</button><div class="in"><h3>ことばの 説明</h3><dl class="ti-g tcwd">' + Object.keys(G.KW).filter(k => k !== 'X').map(k => '<dt>' + G.ico(k) + G.KW[k][0] + '</dt><dd>' + G.KW[k][1] + '</dd>').join('') + [['c2', 'にぎわい2'], ['s3', 'たましい3'], ['m', 'みのり'], ['z6', '全力6'], ['l', 'ピンチ']].map(q => '<dt>' + q[1] + '</dt><dd>' + G.cdOf(q[0])[1] + '</dd>').join('') + '<dt>しお</dt><dd>手札にある間、術を 使うたびに コストが へったり、強くなったりする</dd><dt>よみがえり4</dt><dd>やられた 自分の仲間から、コスト4以下で 一番コストの高い1体を 場に出す</dd><dt>こおる</dt><dd>次の その人の番が おわるまで 攻撃できない</dd><dt>手札</dt><dd>9枚まで。それより 多く 引いた カードは なくなる</dd><dt>場</dt><dd>仲間と お守りを 合わせて 5つまで(2対2は 1人 4つまで)</dd><dt>山札</dt><dd>なくなると、引くたびに リーダーが 1・2・3…と ふえる ダメージを 受ける</dd></dl></div>'); const f = back || App.menu; $('modal').querySelector('.x').onclick = () => { A.play('back'); f(); }; };

/* ---------- おわり・結果 ---------- */
function out(m) {
  const g = JSON.parse(JSON.stringify(App.g)); if (g.st !== 'play' || g.n !== m.cfg.n) return; const rank = [9, 9, 9, 9], pts = [0, 0, 0, 0]; const tb = m.W.T.map(t => ({ q: t.q, w: t.s.ov ? t.s.ov.w : -1, r: t.s.ov ? t.s.ov.r : '', h: t.s.L.map(l => Math.max(0, l.h)), c: t.s.P.map(P => P.c), n: Math.ceil(t.s.tn / 2) }));
  tb.forEach(t => t.q.forEach((s, p) => { const te = m.md === 2 ? p >> 1 : p, w = t.w === te; rank[s] = w || t.w < 0 ? 0 : 1; pts[s] = w ? 3 : t.w < 0 ? 2 : 1; }));
  for (let s = 0; s < 4; s++) { if (!m.cfg.pl[s]) continue; const id = N.online ? (N.mem[s] ? N.mem[s].sid : 'cpu') : s ? 'cpu' : 'me'; if (g.ts[s] !== id) { g.ts[s] = id; g.tot[s] = 0; } g.tot[s] += pts[s]; const w = m.who(s); g.pl[s].nm = w.nm; g.pl[s].sp = w.sp; }
  g.st = 'result'; g.res = { rank, pts, v: m.W.ov.v, tie: false, team: null, nt: '', ex: { md: m.md, tb } }; App.setG(g);
}
function result(g) {
  const r = g.res, x = r.ex, h = N.isHost(), me = N.slot, my = x.tb.find(t => t.q.includes(me)) || x.tb[0], p = my.q.indexOf(me), te = p < 0 ? -1 : x.md === 2 ? p >> 1 : p, win = my.w === te; const ttl = my.w < 0 ? '引き分け！' : te >= 0 ? (win ? 'あなたの 勝ち！' : 'まけ…') : g.pl[my.q[my.w * (x.md === 2 ? 2 : 1)]].nm + ' の 勝ち！', RS = { hp: '', quit: 'こうさん', time: '時間ぎれ', deck: '' };
  const side = (t, k) => { const q = x.md === 2 ? t.q.slice(k * 2, k * 2 + 2) : [t.q[k]], w = t.w === k; return '<div class="tcrs' + (w ? ' tcrs-w' : '') + '">' + q.map(s => '<span class="' + (s === me ? 'me' : '') + '"><i>' + Mo.SP[g.pl[s].sp].e + '</i><u>' + esc(g.pl[s].nm) + '</u>' + G.em$(t.c[t.q.indexOf(s)]) + '</span>').join('') + '<b>' + (w ? '勝ち' : t.w < 0 ? '引き分け' : '') + '<small>体力 ' + t.h[k] + '</small></b></div>'; };
  $('result').innerHTML = '<div class="rs"><span class="awn" style="--c1:#d4213a;--c2:#ffd98a"></span><div class="in"><h3>' + esc(ttl) + '</h3>' + G.Rewards.result$(App.roundReward) + x.tb.map(t => '<div class="tcrt2">' + side(t, 0) + '<em>対<small>' + t.n + '番' + (RS[t.r] ? '<br>' + RS[t.r] : '') + '</small></em>' + side(t, 1) + '</div>').join('') + (N.online ? '<p class="tcrp">' + [0, 1, 2, 3].filter(k => g.pl[k] && !g.pl[k].b).map(k => '<span>' + esc(g.pl[k].nm) + ' <b>+' + r.pts[k] + '</b>pt（計' + g.tot[k] + '）</span>').join(' ') + '</p>' : '') + '</div><div class="foot">' + (h ? '<button class="btn sm" id="rA">もう一回</button><button class="btn sm red" id="rL">ロビーへ</button>' : '<p>リーダーがつぎを選んでいます</p><button class="btn sm" id="rS">もう一回！</button>') + '</div></div>';
  const cl = (id, f) => { const b = $(id); if (b) b.onclick = () => { A.play('ok'); f(); }; }; cl('rL', App.toLobby); cl('rA', App.again); cl('rS', () => { N.emote(4); App.toast('「もう一回！」と伝えました'); }); if (App.resN !== g.n + 'c') { App.resN = g.n + 'c'; A.play(win || te < 0 ? 'win' : 'lose'); if (win) setTimeout(() => A.play('cheer'), 500); if (win || te < 0) TW.FX.confetti(-1, 1.5, 0, 36, 2.5, 8); }
}
})();
