/* poker.js — ポーカー(手札2枚 + 真ん中の5枚から いちばん強い5枚を作る。チップは この中だけの点数)
 *  G={rd, dl:親, dk, h, bd:真ん中の札, st:持ちチップ, in:この回に出した枚数, tot:この勝負で出した合計, fold, all:全部かけた, act:もう決めた人, stg:0〜3, cur:いまの高さ, mr:レイズの最小, ln:借りた回数} */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, CD, Table, shuf } = TW, A = TW.Audio, H = TW.HUD, PI = Math.PI, { TY, EZ, RS } = Table, esc = U.esc, at = R.at, sm = U.smooth;
const START = 1000, LOAN = 500, CC = [[500, '#7a3fc4'], [100, '#2b2440'], [50, '#1fa367'], [10, '#2f7cf6']], HN = ['役なし', 'ワンペア', 'ツーペア', 'スリーカード', 'ストレート', 'フラッシュ', 'フルハウス', 'フォーカード', 'ストレートフラッシュ', 'ロイヤルフラッシュ'], STG = ['はじめ', '3枚 オープン', '4枚目', '5枚目'];
/* 強さ(大きいほど強い)。5〜7枚から いちばん強い5枚をさがす */
const rk = c => (c % 13 || 13) - 1; /* 2→0 … K→11 A→12 */
const evalH = cs => {
  const n = new Array(13).fill(0), s = [[], [], [], []]; for (const c of cs) { n[rk(c)]++; s[c / 13 | 0].push(rk(c)); } const st = a => { const m = new Set(a); for (let h = 12; h >= 4; h--) { let ok = 1; for (let k = 0; k < 5; k++) if (!m.has(h - k)) { ok = 0; break; } if (ok) return h; } return m.has(12) && m.has(0) && m.has(1) && m.has(2) && m.has(3) ? 3 : -1; }; const pack = (t, a) => { let v = t; for (let i = 0; i < 5; i++) v = v * 13 + (a[i] || 0); return v; };
  const f = s.find(a => a.length > 4); if (f) { const q = st(f); if (q >= 0) return pack(q === 12 ? 9 : 8, [q]); } const g = []; for (let i = 12; i >= 0; i--) if (n[i]) g.push([n[i], i]); g.sort((a, b) => b[0] - a[0] || b[1] - a[1]); const rest = (ex, k) => g.map(q => q[1]).filter(x => !ex.includes(x)).sort((a, b) => b - a).slice(0, k);
  if (g[0][0] === 4) return pack(7, [g[0][1], ...rest([g[0][1]], 1)]); if (g[0][0] === 3 && g[1] && g[1][0] > 1) return pack(6, [g[0][1], g[1][1]]); if (f) return pack(5, f.sort((a, b) => b - a).slice(0, 5)); const q = st(cs.map(rk)); if (q >= 0) return pack(4, [q]); if (g[0][0] === 3) return pack(3, [g[0][1], ...rest([g[0][1]], 2)]); if (g[0][0] === 2 && g[1] && g[1][0] === 2) return pack(2, [g[0][1], g[1][1], ...rest([g[0][1], g[1][1]], 1)]); if (g[0][0] === 2) return pack(1, [g[0][1], ...rest([g[0][1]], 3)]); return pack(0, g.map(x => x[1]).slice(0, 5));
};
const nameOf = v => HN[Math.floor(v / 371293)];
/* 役を作っている札(光らせる用) */
const usedOf = cs => { const v = evalH(cs), t = Math.floor(v / 371293); let b = cs.slice(); if (cs.length > 5) { let done = 0; for (let i = 0; i < cs.length && !done; i++) for (let j = i + 1; j < cs.length; j++) { const q = cs.filter((_, k) => k !== i && k !== j); if (q.length === 5 && evalH(q) === v) { b = q; done = 1; break; } } } if (t === 0) return []; if ([4, 5, 6, 8, 9].includes(t)) return b; const m = {}; b.forEach(c => { m[rk(c)] = (m[rk(c)] || 0) + 1; }); return b.filter(c => m[rk(c)] > 1); };

class Poker extends Table {
  setup() { this.back = 'b1'; this.RN = +(this.cfg.opt.n || 8); this.amt = 0; if (!this.G.h) this.W.G = { rd: 0, dl: -1, dk: [], h: [[], [], [], []], bd: [], st: [0, 1, 2, 3].map(s => this.slots.includes(s) ? START : 0), inn: [0, 0, 0, 0], tot: [0, 0, 0, 0], fold: [1, 1, 1, 1], act: [0, 0, 0, 0], stg: 0, cur: 0, mr: 20, wn: [0, 0, 0, 0], ln: [0, 0, 0, 0] }; }
  hs(s) { return this.G.h[s]; }
  out(s) { return this.G.st[s] <= 0 && this.G.fold[s] && this.G.rd > 0; }
  /* この勝負に まだいる人 / まだ かけられる人 */
  ins() { return this.slots.filter(s => !this.G.fold[s]); }
  can() { return this.ins().filter(s => this.G.st[s] > 0); }
  pot() { return this.G.tot.reduce((a, b) => a + b, 0); }
  bb() { return [20, 20, 40, 40, 60, 80, 100, 120, 160, 200, 240, 300][Math.min(11, this.G.rd - 1)] || 20; }
  pay(s, n) { const G = this.G, p = Math.min(n, G.st[s]); G.st[s] -= p; G.inn[s] += p; G.tot[s] += p; return p; }
  begin() { this.hand1(); }
  hand1() {
    const G = this.G, L = this.slots.filter(s => G.st[s] > 0); G.rd++; G.dk = shuf([...Array(52).keys()]); Object.assign(G, { h: [[], [], [], []], bd: [], inn: [0, 0, 0, 0], tot: [0, 0, 0, 0], fold: [1, 1, 1, 1], act: [0, 0, 0, 0], stg: 0 }); L.forEach(s => { G.fold[s] = 0; G.h[s] = [G.dk.pop(), G.dk.pop()]; }); const ok = s => L.includes(s); G.dl = G.dl < 0 ? L[Math.floor(Math.random() * L.length)] : this.after(G.dl, ok); const sb = L.length === 2 ? G.dl : this.after(G.dl, ok), b2 = this.after(sb, ok), B = this.bb(); this.pay(sb, B / 2); this.pay(b2, B); G.cur = B; G.mr = B; G.sb = sb; G.b2 = b2; this.go('deal', this.after(b2, ok));
  }
  /* つぎに決める人をさがす。全員そろったら 札を開く */
  turn(from) {
    const G = this.G, I = this.ins(); if (I.length === 1) { this.go('won', I[0], this.settle()); return; } const need = s => !G.fold[s] && G.st[s] > 0 && (!G.act[s] || G.inn[s] < G.cur), C = this.can(); if (this.slots.some(need) && !(C.length === 1 && G.inn[C[0]] >= G.cur)) { this.go('bet', this.after(from, need)); return; }
    if (G.stg >= 3) { this.go('open', I[0]); return; } G.stg++; G.inn = [0, 0, 0, 0]; G.act = [0, 0, 0, 0]; G.cur = 0; G.mr = this.bb(); const n = G.stg === 1 ? 3 : 1; for (let i = 0; i < n; i++) G.bd.push(G.dk.pop()); this.go('flop', this.after(G.dl, s => !G.fold[s]), { n });
  }
  /* だれが いくら もらうか(出した額がちがうときは 山を分ける) */
  settle() {
    const G = this.G, w = [0, 0, 0, 0], T = G.tot.slice(), I = this.ins(), V = [0, 1, 2, 3].map(s => I.length > 1 && I.includes(s) ? evalH(G.h[s].concat(G.bd)) : 0); let top = [], guard = 0; while (T.some(t => t > 0) && guard++ < 9) { const m = Math.min(...T.filter(t => t > 0)), P = [0, 1, 2, 3].filter(s => T[s] > 0); let p = 0; P.forEach(s => { T[s] -= m; p += m; }); let E = P.filter(s => I.includes(s)); if (!E.length) E = I; const b = Math.max(...E.map(s => V[s])), win = E.filter(s => V[s] === b), q = Math.floor(p / win.length); win.forEach((s, i) => { w[s] += q + (i === 0 ? p - q * win.length : 0); }); if (!top.length) top = win; } return { w, top, V, p: this.pot() };
  }
  focus(s) { const W = this.W; if (W.ph === 'flop' || (W.ph === 'open' && this.el < 1)) return [0, TY, 0]; if (W.ph === 'won') return s === W.s ? null : this.eyeOf(W.s); return null; }
  fanN(s) { return this.G.fold[s] || this.W.ph === 'open' || (this.W.ph === 'won' && this.ins().length > 1) ? 0 : 2; }
  badge(s) { const G = this.G; if (!G.rd) return ''; return (this.out(s) ? 'からっぽ' : G.st[s] + '') + (G.ln[s] ? '<em>（借り' + G.ln[s] * LOAN + '）</em>' : '') + (G.fold[s] && G.st[s] > 0 ? ' おりた' : !G.fold[s] && G.st[s] === 0 ? ' <em>全部！</em>' : ''); }
  pose(s) { const W = this.W, G = this.G; if (W.ph === 'won' && W.d.w[s] > 0) return { cheer: 1, eye: 'h' }; if (G.fold[s] && G.rd) return { eye: 'c' }; return null; }
  /* チップの山 */
  chips(x, z, n, sc = 1, seed = 0) { let k = 0; for (const [v, c] of CC) { const m = Math.min(9, Math.floor(n / v)); n -= m * v; if (!m) continue; const px = x + ((k % 2) - .5) * .17 * sc, pz = z + (k > 1 ? .15 : 0) * sc; for (let i = 0; i < m; i++) at('rcyls', px + (U.hash(i + seed, k) - .5) * .012, TY + .008 + i * .03 * sc, pz, .072 * sc, .027 * sc, .072 * sc, c, { p: 13, c2: '#ffffff', s: 6, r: .4 }); k++; } }
  cards() {
    const G = this.G, W = this.W, me = this.my, d = W.d, el = this.el, dl = W.ph === 'deal'; if (this.t < 0 || !W.ph) { this.stack(-.72, -.42, 52); return; } this.stack(-.72, -.42, 30); const shw = W.ph === 'open' || (W.ph === 'won' && this.ins().length > 1), hi = shw && W.ph === 'won' ? new Set(d.top.flatMap(s => usedOf(G.h[s].concat(G.bd)))) : null;
    for (const s of this.slots) { const h = this.hs(s), o = { z: G.rd, dl: dl ? (c, i) => i * .4 + this.slots.indexOf(s) * .1 : null }; if (G.fold[s] && h.length) { h.forEach((c, i) => { const f = this.front(s, .8, (i - .5) * .12); this.put(c, 'fd', f[0], TY + .012 + i * .006, f[1], this.seat(s).th + i * .5, PI / 2, 0, { k: null, dim: 1, s: .8 }); }); continue; } if (!h.length) continue;
      if (s === me && !shw) this.putMine(h, Object.assign(o, { face: c => 't' + c, x: { snd: 'cdeal' } })); else if (shw) h.forEach((c, i) => { const f = this.opP(s); f[0] += (i - .5) * (s === me ? .42 : .37); this.put(c, 'op', f[0], TY + .2, f[1], 0, -.62, 0, { k: 't' + c, s: 1.12, flip: el > .2 + this.slots.indexOf(s) * .35 || W.ph === 'won' || s === me ? 0 : PI, hi: hi && hi.has(c) && d.top.includes(s) ? '#ffd23f' : null }); }); else this.putFan(s, h, Object.assign(o, { c: () => ({ snd: 'cdeal' }) })); }
    G.bd.forEach((c, i) => { const nw = W.ph === 'flop' && i >= G.bd.length - d.n; this.put(c, shw ? 'bd2' : 'bd', (i - 2) * (shw ? .43 : .47), TY + .19, shw ? -.2 : -.02, 0, -.78, 0, { k: 't' + c, s: shw ? 1.2 : 1.34, h: shw ? .02 : undefined, dl: nw ? (i - (G.bd.length - d.n)) * .22 : 0, snd: 'cflip', hi: hi && hi.has(c) ? '#ffd23f' : null }); });
    /* チップ: 持っている分は 前に、出した分は 真ん中寄りに */ for (const s of this.slots) { const q = this.seat(s), mv = W.ph === 'won' ? sm(.9, 1.5, el) : 0; const a = s === me ? [1.06, .72] : this.front(s, 1.16, s === me ? 0 : .42); this.chips(a[0], a[1], G.st[s], 1, s); const b = s === me ? [.36, .66] : this.front(s, .72, .3); if (G.inn[s] > 0 && W.ph !== 'won') this.chips(b[0], b[1], G.inn[s], 1.05, s + 5); }
    const P = this.pot() - (W.ph === 'won' ? 0 : G.inn.reduce((a, b) => a + b, 0)); if (P > 0) { if (W.ph === 'won') { const k = sm(.9, 1.6, el); if (k < 1) d.top.forEach(s => { const f = s === me ? [.8, 1.0] : this.front(s, 1.1); this.chips(U.lerp(.0, f[0], k), U.lerp(-.52, f[1], k), Math.round(P / d.top.length), 1.1, 9); }); } else this.chips(0, -.52, P, 1.1, 9); }
    /* 親のしるし */ if (G.dl >= 0) { const f = G.dl === me ? [-.5, 1.12] : this.front(G.dl, 1.22, -.4); at('rcyl', f[0], TY + .005, f[1], .1, .03, .1, '#ffc21a', { g: 1 }); R.save(); R.move(f[0], TY + .037, f[1]); R.rx(-PI / 2); R.decal(R.label('親', { c: '#5b3a08', w: 128, h: 128, fs: 90 }), .15, .15); R.restore(); }
  }
  /* 勝負のとき 手札を並べる所(真ん中の札と かさならないように 手前へ) */
  opP(s) { const q = this.seat(s); return s === this.my ? [0, .95] : Math.abs(q.ux) < .3 ? [0, -.96] : [q.ux * 1.02, .42]; }
  /* レイズの選びかた */
  raises() { const G = this.G, s = this.me, call = G.cur - G.inn[s], st = G.st[s], pot = this.pot(), min = Math.max(G.mr, this.bb()), O = []; const add = (h, r) => { r = Math.round(r / 10) * 10; if (r >= min && call + r < st && !O.some(q => q.r === r)) O.push({ h, r }); }; add('すこし', min); add('ふつう', Math.max(min * 2, (pot + call) * .5)); add('つよく', Math.max(min * 3, pot + call)); if (st > call) O.push({ h: '全部！', r: st - call, all: 1 }); return O; }
  paint() {
    const G = this.G, W = this.W, me = this.me, d = W.d, ip = this.in && this.t > 0 && !W.ov, h = this.in ? this.hs(me) : [], my = W.ph === 'bet' && this.mine(), call = G.cur - G.inn[me], shw = W.ph === 'open' || (W.ph === 'won' && this.ins().length > 1), nm = s => esc(this.nm(s)); if (!my) this.rz = 0;
    this.hand(ip && !G.fold[me] && !shw ? { ids: W.ph === 'deal' ? h.filter((c, i) => this.el > i * .4 + .5) : h, face: c => 't' + c, big: 7.4 } : null); const v = ip && !G.fold[me] && h.length && W.ph !== 'deal' ? evalH(h.concat(G.bd)) : -1; this.info(v >= 0 && !shw ? '<p class="dk">いまの役 <b>' + nameOf(v) + '</b></p>' : ''); let m = '', c = ''; const B = [];
    if (my && this.rz) { const O = this.raises(); this.ask({ id: 'rz' + W.pn, ttl: 'いくつ 上げる？', opts: O.map(q => ({ v: q.r, h: q.h + '<small>＋' + q.r + '</small>', c: q.all ? 'red' : '' })), on: r => { this.ask(null); this.rz = 0; this.send('up', r); } }); B.push({ k: 'bk', h: 'もどる' }); m = 'いくつ 上げる？'; c = 'my'; } else {
      this.ask(null); if (my) { c = 'my'; const st = G.st[me], full = call >= st; m = call > 0 ? '<b>' + (full ? st : call) + '</b> 出して ついていく？' : 'そのまま？ それとも 上げる？'; if (this.raises().length && !full) B.push({ k: 'up', h: 'レイズ<small>上げる</small>', c: 'yel' }); B.push({ k: 'ok', h: call > 0 ? (full ? '全部 出す！' : 'コール<small>' + call + ' 出す</small>') : 'チェック<small>そのまま</small>', c: 'red' }); if (call > 0) B.push({ k: 'no', h: 'おりる' }); }
      else if (W.ph === 'bet') m = nm(W.s) + ' が 考えている…'; else if (W.ph === 'loan') m = d.z.map(nm).join('・') + ' は <b>500</b> 借りて つづける（さいごに 引かれる）'; else if (W.ph === 'deal') m = '第' + G.rd + '勝負　参加費 ' + this.bb(); else if (W.ph === 'flop') m = STG[G.stg]; else if (W.ph === 'open') m = '勝負！ 札を 見せ合おう'; else if (W.ph === 'won') m = '<b>' + d.top.map(nm).join('・') + '</b> の勝ち！ ' + (this.ins().length > 1 ? nameOf(d.V[d.top[0]]) + '　' : '') + '＋' + d.w[d.top[0]]; }
    this.tell(m, c); this.btns(B, k => { if (k === 'up') { A.play('ui'); this.rz = 1; } else if (k === 'bk') { A.play('back'); this.rz = 0; } else this.send(k); }); this.round('第<b>' + Math.max(1, G.rd) + '</b>／' + this.RN + '勝負<br>まとめて <b>' + this.pot() + '</b>'); this.mePl(ip ? (this.out(me) ? 'からっぽ' : 'チップ') + '<b>' + G.st[me] + '</b>' + (G.ln[me] ? '借り ' + G.ln[me] * LOAN : '') : '');
    /* 勝負のとき: それぞれの役の名前 */ const L = shw ? this.ins().filter(s => W.ph === 'won' || this.el > .5 + this.slots.indexOf(s) * .35) : []; const key = L.join() + (W.ph === 'won' ? 'w' : ''); if (this.kk.yk !== key) { this.kk.yk = key; (this.yk || []).forEach(e => e.remove()); this.yk = L.map(s => { const e = document.createElement('div'); e.className = 'c-yk' + (W.ph === 'won' && d.top.includes(s) ? ' win' : ''); e.textContent = nameOf(evalH(G.h[s].concat(G.bd))); e.dataset.s = s; this.ui.appendChild(e); return e; }); } (this.yk || []).forEach(e => { const s = +e.dataset.s, o = this.opP(s), p = R.project(o[0], TY + .5, o[1]); e.style.transform = 'translate(' + p.x.toFixed(0) + 'px,' + p.y.toFixed(0) + 'px) translate(-50%,-50%)'; });
  }
  tagOff(s) { return (this.W.ph === 'open' || this.W.ph === 'won') && this.ins().length > 1 && this.ins().includes(s); }
  hon_ev([k, s, n]) { const t = { ok: 'チェック', call: 'コール', up: 'レイズ！ ＋' + n, all: '全部 かける！', no: 'おりる' }[k]; this.bub(s, t, 1500); A.play(k === 'no' ? 'drop' : k === 'ok' ? 'don' : 'chip'); if (k === 'all') { A.play('drum'); R.shake(.05); } }
}
Poker.PH = {
  deal: { on: () => { A.play('cmix'); A.play('chip'); }, t: 1.7, out: (g, d, s) => g.go('bet', s) },
  bet: {
    lim: 30, on(g) { g.rz = 0; if (g.mine()) A.play('turn'); }, think: (g, d, s) => 1 + g.rnd01(s) * 1.7, demoBtn: (g, a) => a[0],
    cpu(g, d, s) {
      const G = g.G, call = G.cur - G.inn[s], pot = g.pot(), st = G.st[s], O = g.ins().filter(k => k !== s).length, bb = g.bb(), key = G.rd + ':' + G.stg + ':' + s + ':' + O; /* 勝てる見こみを、山をまぜて何度も試して見積もる */ let w; if (g.wk === key) w = g.wv; else { const used = new Set(G.h[s].concat(G.bd)), D = [...Array(52).keys()].filter(c => !used.has(c)); let win = 0; const N = 140; for (let i = 0; i < N; i++) { const need = 5 - G.bd.length + O * 2; for (let k = 0; k < need; k++) { const j = k + Math.floor(Math.random() * (D.length - k)); [D[k], D[j]] = [D[j], D[k]]; } const b = G.bd.concat(D.slice(0, 5 - G.bd.length)); let q = 5 - G.bd.length; const v = evalH(G.h[s].concat(b)); let r = 1; for (let o = 0; o < O; o++) { const u = evalH([D[q++], D[q++]].concat(b)); if (u > v) { r = 0; break; } if (u === v) r = Math.min(r, .5); } win += r; } w = win / N; g.wk = key; g.wv = w; }
      const nz = [.2, .1, .05][g.lv], x = w + (g.rnd01(3) - .5) * nz, odds = call / (pot + call || 1), fair = 1 / (O + 1), bluff = g.rnd01(4) < [.03, .09, .13][g.lv]; const can = st > call, up = q => { const r = Math.round(Math.max(G.mr, bb, q) / 10) * 10; return call + r >= st * .82 ? ['up', st - call] : ['up', r]; };
      if (call <= 0) { if (can && (x > fair + .16 || bluff) && g.rnd01(5) < .75) return up(pot * (x > .75 ? .8 : .45)); return ['ok']; } if (can && x > Math.max(.62, fair + .3) && g.rnd01(6) < .55 && G.cur < bb * 14) return up(pot * .7); if (x > odds + (call > st * .5 ? .13 : .02) || (call <= bb && x > fair * .62) || (bluff && call < st * .25)) return ['ok']; return ['no'];
    },
    act(g, s, k, v) {
      const G = g.G, call = G.cur - G.inn[s]; if (k === 'no') { if (call <= 0) k = 'ok'; else { G.fold[s] = 1; g.hemit('ev', 'no', s); g.go('did', s); return; } } if (k === 'ok') { const p = g.pay(s, Math.max(0, call)); G.act[s] = 1; g.hemit('ev', p ? (G.st[s] === 0 ? 'all' : 'call') : 'ok', s, p); g.go('did', s); return; }
      if (k !== 'up') return; let r = Math.floor(+v || 0); if (G.st[s] <= call) return; const all = call + r >= G.st[s]; if (!all && r < Math.max(G.mr, g.bb())) return; if (all) r = G.st[s] - call; g.pay(s, call + r); if (G.inn[s] > G.cur) { G.mr = Math.max(G.mr, G.inn[s] - G.cur); G.cur = G.inn[s]; g.slots.forEach(o => { if (o !== s) G.act[o] = 0; }); } G.act[s] = 1; g.hemit('ev', all ? 'all' : 'up', s, r); g.go('did', s);
    }
  },
  did: { t: .7, out: (g, d, s) => g.turn(s) }, flop: { on: () => A.play('whoosh'), t: (g, d) => .9 + d.n * .22, out(g, d, s) { /* だれも もう かけられないなら そのまま開いていく */ if (g.can().length < 2) { g.turn(s); return; } g.turn(g.G.dl); } },
  open: { on: g => { A.play('drum'); g.ins().forEach(s => g.cue(.25 + g.slots.indexOf(s) * .35, () => A.play('cflip'))); }, t: 2.7, out: (g, d, s) => { const q = g.settle(); g.go('won', q.top[0], q); } },
  won: { on(g, d, s) { A.play('fan'); g.cue(1, () => A.play('coins')); d.top.forEach(k => { const p = k === g.my ? [0, 1.2, 1] : g.headPos(k); FX.confetti(p[0], 1.6, p[2], 18, .6, 5); }); }, t: (g) => g.ins().length > 1 ? 4.6 : 2.8, out(g, d) { const G = g.G; d.w.forEach((n, s) => { G.st[s] += n; }); G.wn[d.top[0]]++; G.tot = [0, 0, 0, 0]; G.inn = [0, 0, 0, 0]; if (G.rd >= g.RN) { g.finish(G.st.map((n, s) => n - G.ln[s] * LOAN), ''); return; } const Z = g.slots.filter(s => G.st[s] <= 0); if (Z.length) { Z.forEach(s => { G.st[s] = LOAN; G.ln[s]++; }); g.go('loan', Z[0], { z: Z }); return; } g.hand1(); } },
  /* からっぽになった人は 500 借りて つづける(さいごに 引かれる) */
  loan: { on(g, d) { A.play('coins'); d.z.forEach(s => g.bub(s, '500 かしてください…', 1900)); }, t: 2.1, out: g => g.hand1() }
};
const help = () => { const E = [['ロイヤルフラッシュ', 'マークが同じ 10・J・Q・K・A', [9, 10, 11, 12, 0]], ['ストレートフラッシュ', 'マークが同じで 数字が5つ続く', [17, 18, 19, 20, 21]], ['フォーカード', '同じ数字が 4枚', [7, 20, 33, 46]], ['フルハウス', '3枚と2枚の 組み合わせ', [12, 25, 38, 3, 16]], ['フラッシュ', 'マークが 5枚とも同じ', [27, 30, 33, 35, 38]], ['ストレート', '数字が 5つ続く', [4, 18, 32, 46, 8]], ['スリーカード', '同じ数字が 3枚', [9, 22, 35]], ['ツーペア', 'ペアが 2組', [10, 23, 4, 43]], ['ワンペア', '同じ数字が 2枚', [0, 26]], ['役なし', 'いちばん大きい札で くらべる', [12]]], m = TW.App.modal('<span class="awn" style="--c1:#1c6a62;--c2:#ffe08a"></span><button class="x" aria-label="閉じる">✕</button><div class="in cdhp" style="--c1:#1c6a62"><h3>ポーカーの 役</h3><p>手札2枚と 真ん中の5枚、あわせて7枚から <b>いちばん強い5枚</b>を作る。上にある役ほど 強い</p><div class="yl">' + E.map((q, i) => '<div class="yi" data-i="' + i + '"><div><b>' + q[0] + '</b><p>' + q[1] + '</p></div><span></span></div>').join('') + '</div></div>', 'wd'); m.querySelectorAll('.yi').forEach((e, i) => { const s = e.querySelector('span'); E[i][2].forEach(c => s.appendChild(CD.el('t' + c, .6))); }); };
TW.defCard({ id: 'poker', n: 'ポーカー', sub: '強気に見せて チップを かき集めろ', cols: ['#1c6a62', '#ffe08a'], cls: Poker, bgm: 'cardB', score: v => v + '枚', help, helpL: TW.Art.icon('book') + ' 役の一覧',
  opts: o => '<span>勝負の数</span><div class="seg" data-o="n">' + ['5', '8', '12'].map(q => '<button data-v="' + q + '" class="' + ((o.n || '8') === q ? 'on' : '') + '">' + q + '回</button>').join('') + '</div>', pack: o => ({ n: ['5', '8', '12'].includes(o.n) ? o.n : '8' }), note: o => '約' + ({ 5: 4, 8: 7, 12: 10 }[o.n] || 7) + '分。お金は使いません' });
TW.pokerEval = evalH;
})();
