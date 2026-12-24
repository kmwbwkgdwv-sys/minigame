/* odeko.js — おでこポーカー。自分の札だけ見えない。まわりの札と 顔色を見て、勝負するか おりるか
 *  いちばん強いのは ジョーカー。ただし 2 がいると 2 の勝ち。いちばん強い札で おりた人は 罰金 3
 *  G={rd, dl, c:[おでこの札], pt:[点], inn, fold, act, cur, rz:上げた回数, rs:[上げた人]} */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, CD, Mo, Table, shuf } = TW, A = TW.Audio, H = TW.HUD, PI = Math.PI, { TY, EZ, HY, CW } = Table, esc = U.esc, at = R.at, sm = U.smooth, N0 = { r: 0 };
const START = 20, UP = 2, MAXR = 3, FINE = 3, st = c => c >= 52 ? 15 : (c % 13 || 13) + 1; /* 2=2 … A=14 ジョーカー=15 */
const best = L => { /* L=[[席,札]] → 勝った席たち */ const two = L.some(q => st(q[1]) === 2), jk = L.some(q => st(q[1]) === 15); if (two && jk) return L.filter(q => st(q[1]) === 2).map(q => q[0]); const m = Math.max(...L.map(q => st(q[1]))); return L.filter(q => st(q[1]) === m).map(q => q[0]); };
const cn = c => c >= 52 ? 'ジョーカー' : CD.RANK[c % 13];

class Odeko extends Table {
  setup() { this.back = 'b3'; this.RN = +(this.cfg.opt.n || 8); this.ui.classList.add('low'); if (!this.G.c) this.W.G = { rd: 0, dl: -1, c: [-1, -1, -1, -1], pt: [0, 1, 2, 3].map(s => this.slots.includes(s) ? START : 0), inn: [0, 0, 0, 0], fold: [0, 0, 0, 0], act: [0, 0, 0, 0], cur: 1, rz: 0, rs: [] }; }
  ins() { return this.slots.filter(s => !this.G.fold[s]); }
  pot() { return this.G.inn.reduce((a, b) => a + b, 0); }
  begin() { this.round1(); }
  round1() { const G = this.G, D = shuf([...Array(54).keys()]); G.rd++; G.dl = G.dl < 0 ? this.slots[Math.floor(Math.random() * this.n)] : this.after(G.dl); G.c = [-1, -1, -1, -1]; this.slots.forEach(s => { G.c[s] = D.pop(); }); Object.assign(G, { inn: [0, 1, 2, 3].map(s => this.slots.includes(s) ? 1 : 0), fold: [0, 0, 0, 0], act: [0, 0, 0, 0], cur: 1, rz: 0, rs: [] }); this.go('deal', this.after(G.dl)); }
  turn(from) { const G = this.G, I = this.ins(); if (I.length === 1) { this.go('open', I[0], this.judge()); return; } const need = s => !G.fold[s] && (!G.act[s] || G.inn[s] < G.cur); if (this.slots.some(need)) { this.go('bet', this.after(from, need)); return; } this.go('open', I[0], this.judge()); }
  judge() { const G = this.G, I = this.ins(), win = best(I.map(s => [s, G.c[s]])), all = best(this.slots.map(s => [s, G.c[s]])), fine = this.slots.filter(s => G.fold[s] && all.includes(s)), pot = this.pot() + fine.length * FINE, w = [0, 0, 0, 0]; win.forEach((s, i) => { w[s] = Math.floor(pot / win.length) + (i < pot % win.length ? 1 : 0); }); return { win, fine, w, pot }; }
  focus(s) { const W = this.W, T = this.t + this.A[s].sw, O = this.others(s); if (W.ph === 'open') return this.el < 1.2 ? this.eyeOf(O[Math.floor(U.hash(Math.floor(T / .7), s) * O.length)]) : W.d.win.includes(s) ? null : this.eyeOf(W.d.win[0]); if (W.ph === 'bet' && W.s !== s && U.hash(Math.floor(T / 1.5), s + 9) < .45) return this.eyeOf(W.s); /* みんなの おでこを 見くらべる */ return this.eyeOf(O[Math.floor(U.hash(Math.floor(T / 1.35), s * 7) * O.length)]); }
  badge(s) { const G = this.G; return G.pt[s] - (this.W.ph === 'fin' ? 0 : G.inn[s]) + '点' + (G.fold[s] ? ' おりた' : ''); }
  pose(s) { const W = this.W, G = this.G; if (W.ph === 'open' && this.el > 1.4) return W.d.win.includes(s) ? { cheer: 1, eye: 'h' } : W.d.fine.includes(s) ? { eye: 'x', mouth: 'o' } : { eye: 'c' }; if (W.ph === 'deal' && this.el > .7) return { eye: 'w' }; if (G.fold[s]) return { eye: 'c' }; /* 強い札の人を見ると にやっとする … なんてことは しない(顔には 出ない) */ return null; }
  /* おでこの札。どこを向いていても こちらから読める */
  spot(s) { const h = this.headPos(s), e = this.eye, dx = e[0] - h[0], dz = e[2] - h[2], l = Math.hypot(dx, dz), sp = this.who(s).sp; return [h[0] + dx / l * .5, h[1] + (sp === 3 ? .66 : .46), h[2] + dz / l * .5, Math.atan2(dx, dz)]; }
  cards() {
    const G = this.G, W = this.W, me = this.my, d = W.d, el = this.el; this.stack(0, 0, 40, { s: 1.1 }); if (this.t < 0 || !W.ph || G.c.every(c => c < 0)) return; const op = W.ph === 'open'; for (const s of this.slots) { const c = G.c[s], i = this.slots.indexOf(s), dl = W.ph === 'deal' ? i * .18 : 0; if (s === me) { if (op) this.put(c + 60 * 0, 'mo', 0, 1.42, 1.15, 0, -.3, 0, { k: 't' + c, s: 1.5, flip: el > .35 ? 0 : PI, from: [0, 1.0, 1.9, 0, -.3], hi: el > 1.3 && d.win.includes(s) ? '#ffd23f' : null }); else this.putMine([c], { dl: () => dl }); continue; } const p = this.spot(s), w = op && el > 1.3 && d.win.includes(s); this.put(c, 'od', p[0], p[1] + (w ? .06 + Math.sin(this.t * 7) * .02 : 0), p[2], p[3], -.12, G.fold[s] ? .25 : 0, { k: 't' + c, s: 1.36, dl, d: .5, snd: 'cput', dim: G.fold[s] && !op, hi: w ? '#ffd23f' : null }); }
    /* かけている点 = 真ん中のコイン */ const chip = (x, z, n, k) => { for (let i = 0; i < n; i++) at('rcyls', x + ((i / 5 | 0) % 2) * .19 - .05, TY + .008 + (i % 5) * .032, z + (i / 10 | 0) * .17, .085, .029, .085, k ? '#ffc21a' : '#ffd86b', { g: 1 }); }; for (const s of this.slots) { const f = s === me ? [.62, .72] : this.front(s, .78, .1), k = op ? sm(1.5, 2.1, el) : 0, t = op && d.win.length ? (d.win[0] === me ? [0, 1.3] : this.front(d.win[0], 1.2)) : f; if (k < 1) chip(U.lerp(f[0], t[0], k), U.lerp(f[1], t[1], k), G.inn[s], s % 2); }
  }
  paint() {
    const G = this.G, W = this.W, me = this.me, d = W.d, ip = this.in && this.t > 0 && !W.ov, my = W.ph === 'bet' && this.mine(), nm = s => esc(this.nm(s)), op = W.ph === 'open', el = this.el; const c = G.c[me]; this.hand(ip && c >= 0 && !op && !(W.ph === 'deal' && el < .7) ? { ids: ['q'], face: () => 'b3', big: 7.4 } : null); let m = '', k = ''; const B = [];
    if (my) { const call = G.cur - G.inn[me]; k = 'my'; m = call ? 'あと <b>' + call + '点</b> 出して 勝負する？' : '自分の札は なんだと思う？ みんなの顔を 見てみよう'; if (G.rz < MAXR) B.push({ k: 'up', h: 'もっと！<small>＋' + UP + '点 上げる</small>', c: 'yel' }); B.push({ k: 'ok', h: '勝負！' + (call ? '<small>' + call + '点 出す</small>' : ''), c: 'red' }, { k: 'no', h: 'おりる' }); } else if (W.ph === 'deal') m = el > .8 ? 'おでこの札… <b>自分のだけ 見えない！</b>' : ''; else if (W.ph === 'bet') m = nm(W.s) + ' が 考えている…'; else if (op) m = el < 1.3 ? 'せーの… <b>オープン！</b>' : el > 2.9 && d.fine.length ? nm(d.fine[0]) + ' は <b>いちばん強い札</b>で おりていた！ 罰金 ' + FINE + '点' : '<b>' + d.win.map(nm).join('・') + '</b> の勝ち！ ＋' + d.pot + '点';
    this.tell(m, k); this.btns(B, x => this.send(x)); this.info(''); this.round('<b>' + Math.max(1, G.rd) + '</b>／' + this.RN + '回<br>まとめて <b>' + this.pot() + '点</b>'); this.mePl(ip ? '持ち点<b>' + (G.pt[me] - G.inn[me]) + '</b>' : '');
  }
  hon_ev([k, s, n]) { this.bub(s, { ok: '勝負！', up: 'もっと上げる！', no: 'おりる…' }[k], 1500); A.play(k === 'no' ? 'drop' : k === 'up' ? 'use' : 'chip'); }
}
Odeko.PH = {
  deal: { on: () => A.play('cmix'), t: 2.5, out: (g, d, s) => g.go('bet', s) },
  bet: {
    lim: 25, on(g) { if (g.mine()) A.play('turn'); }, think: (g, d, s) => 1.3 + g.rnd01(s) * 1.9, demoBtn: (g, a) => a[0],
    cpu(g, d, s) {
      const G = g.G, O = g.ins().filter(k => k !== s), seen = new Set(g.slots.filter(k => k !== s).map(k => G.c[k])), call = G.cur - G.inn[s], pot = g.pot(); let w = 0, n = 0; for (let c = 0; c < 54; c++) { if (seen.has(c)) continue; n++; const b = best([[s, c]].concat(O.map(k => [k, G.c[k]]))); if (b.includes(s)) w += 1 / b.length; } let p = w / n; /* ほかの人が上げてくる = 自分の札が弱く見えている、かもしれない */ const rs = G.rs.filter(k => k !== s).length; if (g.lv > 0) p -= rs * (g.lv > 1 ? .09 : .05); p += (g.rnd01(2) - .5) * [.4, .22, .12][g.lv]; const odds = (call || .5) / (pot + (call || .5)); if (G.rz < MAXR && (p > .62 || g.rnd01(5) < [.06, .12, .16][g.lv])) return ['up']; if (p > odds * .85 || (call <= 1 && p > .12)) return ['ok']; return ['no'];
    },
    act(g, s, k) { const G = g.G; if (k === 'up' && G.rz >= MAXR) k = 'ok'; if (k === 'no') { G.fold[s] = 1; } else if (k === 'ok') { G.inn[s] = G.cur; G.act[s] = 1; } else if (k === 'up') { G.rz++; G.cur += UP; G.inn[s] = G.cur; G.rs.push(s); g.slots.forEach(o => { if (o !== s) G.act[o] = 0; }); G.act[s] = 1; } else return; g.hemit('ev', k, s); g.go('did', s); }
  },
  did: { t: .75, out: (g, d, s) => g.turn(s) },
  open: { on(g, d) { A.play('drum'); g.cue(.35, () => A.play('cflip')); g.cue(1.3, () => { A.play(d.win.includes(g.my) ? 'fan' : 'big'); d.win.forEach(k => { const p = k === g.my ? [0, 1.3, 1] : g.headPos(k); FX.confetti(p[0], 1.7, p[2], 20, .5, 5); }); }); g.cue(1.6, () => A.play('coins')); if (d.fine.length) g.cue(2.9, () => { A.play('ng'); d.fine.forEach(k => g.bub(k, 'えーーっ！？', 1800)); }); }, t: (g, d) => d.fine.length ? 5.2 : 3.9, out(g, d) { const G = g.G; g.slots.forEach(s => { G.pt[s] += d.w[s] - G.inn[s] - (d.fine.includes(s) ? FINE : 0); }); G.inn = [0, 0, 0, 0]; if (G.rd >= g.RN) g.finish(G.pt.slice(), ''); else g.round1(); } }
};
TW.defCard({ id: 'odeko', n: 'おでこポーカー', sub: '自分の札だけ見えない 顔色の読みあい', cols: ['#1c7f8a', '#ffd23f'], cls: Odeko, bgm: 'cardC', score: v => v + '点',
  opts: o => '<span>回数</span><div class="seg" data-o="n">' + ['5', '8', '12'].map(q => '<button data-v="' + q + '" class="' + ((o.n || '8') === q ? 'on' : '') + '">' + q + '回</button>').join('') + '</div>', pack: o => ({ n: ['5', '8', '12'].includes(o.n) ? o.n : '8' }), note: o => '約' + ({ 5: 2, 8: 4, 12: 6 }[o.n] || 4) + '分' });
})();
