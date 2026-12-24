/* baba.js — ババぬき
 *  G={h:[席ごとの手札], up:[席ごとの「ちょっと上げた札」], fin:[上がった順], disc:[捨てた札], n:引いた回数} */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, CD, Table, shuf } = TW, A = TW.Audio, H = TW.HUD, PI = Math.PI, { TY, RS, EY, EZ } = Table;
const val = id => id >= 52 ? 99 : id % 13, JK = 52, esc = U.esc;

class Baba extends Table {
  setup() { this.back = 'b0'; const few = (this.cfg.opt.n || '0') === '1', D = []; for (let i = 0; i < 52; i++) if (!few || i % 13 < 8) D.push(i); D.push(JK); this.D0 = D; if (!this.G.h) this.W.G = { h: [[], [], [], []], up: [-1, -1, -1, -1], fin: [], disc: [], n: 0, last: -1 }; }
  hs(s) { return this.G.h[s]; }
  left() { return this.slots.filter(s => !this.G.fin.includes(s)); }
  out(s) { return this.G.fin.includes(s); }
  /* だれから引くか = 自分のつぎの(まだ札を持っている)人 */
  prey(s) { return this.after(s, k => !this.out(k)); }
  begin() { const D = shuf(this.D0.slice()), S = this.slots, st = Math.floor(Math.random() * S.length); D.forEach((c, i) => this.G.h[S[(st + i) % S.length]].push(c)); this.go('deal', S[(st + D.length) % S.length]); }
  /* 手札の中の ペアを さがす */
  pairs(s) { const h = this.hs(s), m = {}, o = []; h.forEach(c => { const v = val(c); if (v === 99) return; if (m[v] !== undefined) { o.push(m[v], c); delete m[v]; } else m[v] = c; }); return o; }
  drop(s, L) { const h = this.hs(s); L.forEach(c => { h.splice(h.indexOf(c), 1); this.G.disc.push(c); }); if (L.includes(this.G.up[s])) this.G.up[s] = -1; }
  /* 上がったか・終わったかを調べて つぎへ */
  check(nx) { for (const s of this.slots) if (!this.hs(s).length && !this.out(s)) { this.G.fin.push(s); this.hemit('fin', s, this.G.fin.length); } const L = this.left(); if (L.length <= 1) { const v = [0, 0, 0, 0], n = this.slots.length; this.G.fin.forEach((s, i) => { v[s] = n - 1 - i; }); this.go('end', L[0] === undefined ? 0 : L[0], { v }); return; } this.go('pick', this.out(nx) ? this.after(nx, k => !this.out(k)) : nx); }

  /* ---- 目線とカメラ ---- */
  focus(s) { const W = this.W; if (W.ph === 'pick') { const o = this.prey(W.s); if (s === W.s) return Math.sin(this.t * .9 + s) > -.3 ? this.handPos(o) : this.eyeOf(o); if (s === o) return this.eyeOf(W.s); } return null; }
  camAim() { const W = this.W; if (W.ph !== 'pick' && W.ph !== 'take') return null; if (W.s !== this.me || !this.in || !this.mine()) return null; const o = W.d.o === undefined ? this.prey(W.s) : W.d.o, n = this.hs(o).length, c = this.fan(o, 0, 1, 0, W.s), dx = -c[0], dz = EZ - c[2], l = Math.hypot(dx, dz), r = n > 9 ? 1.75 : 1.45; return { eye: [c[0] + dx / l * r, 1.5, c[2] + dz / l * r], at: [c[0], 1.0, c[2]], k: 4.5 }; }
  px() { return [this.hvC === undefined || this.hvC === null ? -1 : this.hvC]; }
  tagOff(s) { return this.W.ph === 'pick' && this.mine() && s === this.prey(this.W.s); }
  fanN(s) { return this.hs(s).length; }
  badge(s) { return this.out(s) ? (this.G.fin.indexOf(s) + 1) + 'ぬけ' : this.hs(s).length + '枚'; }
  pose(s) { const W = this.W; if (this.out(s)) return { eye: 'h' }; if (W.ph === 'take' && W.s === s && W.d.jk && this.el > .7) return { eye: 'w', mouth: 'o' }; if (W.ph === 'pick' && this.prey(W.s) === s && this.hs(s).includes(JK) && this.mine()) return null; return null; }

  /* ---- 絵 ---- */
  cards() {
    const G = this.G, W = this.W, me = this.my, dl = W.ph === 'deal'; if (this.t < 0 || !W.ph) { this.stack(0, 0, this.D0.length); return; }
    if (dl) { const S = this.slots, m = Math.max(...S.map(s => this.hs(s).length)); let left = 0; S.forEach(s => this.hs(s).forEach((c, i) => { if (this.el < i * .085 + .3) left++; })); this.stack(0, 0, left); if (m * .085 + .3 < this.el) this.dn = 1; }
    for (const s of this.slots) { const h = this.hs(s), o = { dl: dl ? (c, i) => i * .085 + this.slots.indexOf(s) * .02 : null }; if (s === me) { this.putMine(h, Object.assign(o, { face: c => 't' + c, x: dl ? { snd: 'cdeal' } : {} })); continue; } const pk = W.ph === 'pick' && W.s === this.me && this.mine() && this.prey(W.s) === s; const pr = (W.ph === 'pick' && this.prey(W.s) === s) || (W.ph === 'take' && W.d.o === s && this.el < .5); this.putFan(s, h, Object.assign(o, { to: pr ? W.s : undefined, up: G.up[s] >= 0 ? G.up[s] : undefined, tap: pk ? 1 : 0, show: W.ph === 'end' ? c => 't' + c : null, c: c => pk && this.hvC === h.indexOf(c) ? { hi: '#ffd23f' } : {} })); }
    /* 捨てた札は 真ん中に ばらばらと積む(新しい24枚だけ) */
    const D = G.disc, n0 = Math.max(0, D.length - 24); for (let i = n0; i < D.length; i++) { const c = D[i], r = U.hash(c, 5) * .42, a = U.hash(c, 9) * 6.28; this.put(c, 'd', Math.sin(a) * r, TY + .012 + (i - n0) * .006, Math.cos(a) * r, a * 3, -PI / 2, 0, { k: 't' + c, dl: (i % 2) * .06, snd: i % 2 ? undefined : 'cput' }); }
  }
  paint() {
    const G = this.G, W = this.W, me = this.me, ip = this.in, h = ip ? this.hs(me) : [], sh = ip && this.t > 0 && !W.ov, arr = W.ph === 'deal' ? h.filter((c, i) => this.el > i * .085 + .5) : W.ph === 'take' && W.s === me && this.el < .55 ? h.filter(c => c !== W.d.c) : h;
    this.hand(sh ? { ids: arr.slice().sort((a, b) => W.ph === 'deal' || !this.srt ? 0 : 0), face: c => 't' + c, up: G.up[me] } : null); const pr = W.ph === 'pick' ? this.prey(W.s) : -1, my = W.ph === 'pick' && this.mine(), bait = W.ph === 'pick' && pr === me && this.isMe(me);
    if (W.ph === 'pick') { if (my) this.tell(this.hvC >= 0 ? 'もう一度タップで <b>決定</b>' : '<b>' + esc(this.nm(pr)) + '</b>の札を 1枚 タップ', 'my'); else if (bait) this.tell('<b>' + esc(this.nm(W.s)) + '</b> が あなたの札を ねらっている！'); else this.tell(esc(this.nm(W.s)) + ' が ' + esc(this.nm(pr)) + ' から引く'); } else if (W.ph === 'take') this.tell(W.d.t || ''); else this.tell('');
    this.btns(bait && h.length > 1 ? [{ k: 'mix', h: 'まぜる', c: 'tea' }] : [], () => { A.play('cmix'); this.send('mix', 0, 1); }); this.info(bait ? '<p class="dk">札をタップすると <b>ちょっと上げて さそえる</b></p>' : ''); this.round('のこり <b>' + this.left().length + '</b>人'); this.mePl('');
    /* 相手の指が どの札を ねらっているか */
    const a = bait && this.A[W.s], k = a && this.W.o[W.s] === 'h' && a.px ? a.px[0] : bait ? this.cpuHv() : -1; if (this.fgK !== k) { this.fgK = k; this.uH.querySelectorAll('.fg').forEach(e => e.remove()); const e = k >= 0 && this.hd.el.get(h[k]); if (e) { const i = document.createElement('i'); i.className = 'fg'; i.textContent = '👇'; e.appendChild(i); A.play('tick'); } }
  }
  /* CPUの指が 札の上を うろうろする */
  cpuHv() { const n = this.hs(this.me).length, k = Math.floor(this.el / .42); return this.el < .5 ? -1 : Math.floor(U.hash(this.W.pn * 7 + k, 3) * n); }
  onCard(c) { const W = this.W; if (W.ph !== 'pick' || this.prey(W.s) !== this.me || !this.isMe(this.me)) return; A.play('cput'); this.send('up', c, 1); }
  onPick(c) { const W = this.W; if (W.ph !== 'pick' || !this.mine()) return; const i = this.hs(this.prey(W.s)).indexOf(c); if (i < 0) return; if (this.hvC === i && this.hvT < this.t - .12) { this.hvC = null; A.play('cflip'); this.send('get', i); } else { this.hvC = i; this.hvT = this.t; A.play('tick'); } }
  onHover(c) { if (this.W.ph !== 'pick' || !this.mine()) return; const i = c === null ? -1 : this.hs(this.prey(this.W.s)).indexOf(c); if (i !== this.hvC) { this.hvC = i; this.hvT = this.t - 1; if (i >= 0) A.play('tick'); } }
  navX(l, u, ok) { const W = this.W; if (W.ph !== 'pick' || !this.mine()) return false; const n = this.hs(this.prey(W.s)).length; if (l) { this.hvC = ((this.hvC >= 0 ? this.hvC : 0) - l + n) % n; this.hvT = this.t - 1; A.play('tick'); return true; } if (ok || u > 0) { if (this.hvC >= 0) { const i = this.hvC; this.hvC = null; A.play('cflip'); this.send('get', i); } return true; } return false; }
  hon_fin([s, k]) { A.play(k === 1 ? 'fan' : 'big'); if (s !== this.my) { const p = this.headPos(s); FX.confetti(p[0], 1.6, p[2], 20, .5, 4); this.bub(s, k + 'ぬけ！'); } else { this.bub(s, 'あがり！ ' + k + 'ぬけ！'); FX.confetti(0, 1.5, 1, 24, 1, 5); } }
}
Baba.PH = {
  deal: { t: g => Math.max(...g.slots.map(s => g.hs(s).length)) * .085 + 1.1, out: g => g.go('pair', g.W.s) },
  /* はじめの ペア捨て */
  pair: { in(g, d) { d.p = [0, 1, 2, 3].map(s => g.slots.includes(s) ? g.pairs(s) : []); }, step(g, d, el) { let more = false; for (const s of g.slots) { const L = d.p[s]; if (!L.length) continue; more = true; if (el > .4 + (d.k || 0) * .3) g.drop(s, L.splice(0, 2)); } if (more && el > .4 + (d.k || 0) * .3) d.k = (d.k || 0) + 1; if (!more && !d.e) d.e = el; return false; }, t: (g, d) => d.e !== undefined ? d.e + .8 : 99, out: g => { g.slots.forEach(s => shuf(g.hs(s))); g.check(g.W.s); }, on: g => { g.tell('同じ数字の ペアを 捨てます'); } },
  /* 引く。持ち主は その間 札を上げたり まぜたりできる */
  pick: {
    who: g => [g.W.s, g.prey(g.W.s)].filter((s, i, a) => a.indexOf(s) === i), lim: 25, on(g, d, s) { g.hvC = null; if (g.mine()) A.play('turn'); }, think: (g, d, s) => s === g.W.s ? 2.1 + g.rnd01(1) * 1.8 : .8 + g.rnd01(2) * .7,
    cpu(g, d, s) {
      const o = g.prey(g.W.s); if (s !== g.W.s) { /* 引かれる側のCPU: ババを少し上げて さそう(強いほど うまい) */ if (d.b) return null; d.b = 1; const h = g.hs(s); if (g.rnd01(5) < .55 && h.length > 1) { const j = h.indexOf(JK); return ['up', j >= 0 && g.rnd01(6) < [.4, .62, .75][g.lv] ? JK : h[Math.floor(g.rnd01(7) * h.length)]]; } return ['mix']; }
      const h = g.hs(o), u = h.indexOf(g.G.up[o]); let i = Math.floor(g.rnd01(3) * h.length); /* つよいCPUは 上がっている札を あやしむ */ if (u >= 0) { if (g.rnd01(4) < [.45, .25, .12][g.lv]) i = u; else if (i === u && h.length > 1) i = (u + 1) % h.length; } return ['get', i];
    },
    act(g, s, k, v, d) {
      const o = g.prey(g.W.s), h = g.hs(o); if (s === o && s !== g.W.s) { if (k === 'up' && h.includes(v)) g.G.up[o] = g.G.up[o] === v ? -1 : v; else if (k === 'mix') { g.G.up[o] = -1; shuf(h); } return; }
      if (s !== g.W.s || k !== 'get') return; const i = U.clamp(v | 0, 0, h.length - 1), c = h.splice(i, 1)[0], m = g.hs(s), j = Math.floor(Math.random() * (m.length + 1)); if (g.G.up[o] === c) g.G.up[o] = -1; m.splice(j, 0, c); g.G.n++; const p = c === JK ? null : m.find(x => x !== c && val(x) === val(c)); g.go('take', s, { o, c, p: p === undefined || p === null ? -1 : p, jk: c === JK ? 1 : 0, t: '' });
    },
    demoAt(g, a) { if (a[0] !== 'get') return null; const e = g.E.get(g.hs(g.prey(g.W.s))[a[1]]); return e ? [e.x, e.y, e.z] : null; }
  },
  take: {
    on(g, d, s, el) { A.play('cflip'); const mine = g.isMe(s) || g.isMe(d.o); g.cue(.62, () => { if (d.p >= 0) { A.play('coin'); if (g.isMe(s)) g.bub(s, 'そろった！'); } else if (d.jk && mine) { A.play('spook'); if (g.isMe(s)) { g.bub(s, 'ババだ…！'); H.vib(60); R.shake(.06); } else g.bub(g.me, 'ババが いった！'); } else A.play('cput'); }); },
    step(g, d, el) { if (d.p >= 0 && el > .95 && !d.x) { d.x = 1; g.drop(g.W.s, [d.c, d.p]); } return false; }, t: (g, d) => d.p >= 0 ? 1.75 : 1.35, out(g, d, s) { g.check(g.after(s, k => !g.out(k) || k === d.o)); }
  },
  end: { on(g, d, s) { A.play('spook'); g.cue(.5, () => { if (g.slots.includes(s) && g.hs(s).length) g.bub(s, 'ババが のこった〜！', 2600); }); }, t: 2.4, out(g, d, s) { g.finish(d.v, g.left().length ? g.nm(g.left()[0]) + ' に ババが のこりました' : ''); } }
};
TW.defCard({ id: 'baba', n: 'ババぬき', sub: 'さそって だまして おしつける', cols: ['#b5222b', '#ffd86b'], cls: Baba, bgm: 'cardA', score: (v, t) => v ? '★'.repeat(v) : 'ババ',
  opts: o => '<span>カードの数</span><div class="seg" data-o="n">' + [['0', '53枚'], ['1', 'すくなめ33枚']].map(q => '<button data-v="' + q[0] + '" class="' + ((o.n || '0') === q[0] ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>', pack: o => ({ n: o.n || '0' }), note: () => '4人で 約3分' });
})();
