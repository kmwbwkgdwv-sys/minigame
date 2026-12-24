/* meku.js — まわる神経衰弱。めくるたびに 丸い机が まわる
 *  G={k:[絵の番号(場所の順)], w:[取った人 -1=まだ], up:[めくっている場所], rot:いまの角度, r0:前の角度, pt, cm:連続} */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, CD, Table, shuf } = TW, A = TW.Audio, H = TW.HUD, L = TW.Layout, PI = Math.PI, TAU = PI * 2, { TY, EZ } = Table, esc = U.esc, at = R.at, N0 = { r: 0 }, sm = U.smooth;
/* 内がわから 輪にならべる: [半径, 枚数] */
const RING = { 24: [[.36, 5], [.8, 9], [1.2, 10]], 32: [[.34, 5], [.76, 11], [1.2, 16]], 40: [[.32, 6], [.76, 14], [1.2, 20]] };

class Meku extends Table {
  setup() { this.back = 'b1'; this.N = +(this.cfg.opt.n || 32); this.pos = []; for (const [r, n] of RING[this.N]) for (let i = 0; i < n; i++) this.pos.push([r, (i + (r > 1 ? .5 : 0)) * TAU / n]); this.sz = { 24: .98, 32: .84, 40: .72 }[this.N]; this.mem = {}; if (!this.G.k) this.W.G = { k: [], w: [], up: [], rot: 0, r0: 0, pt: [0, 0, 0, 0], cm: 0 }; }
  begin() { const P = shuf([...CD.MEM.keys()]).slice(0, this.N / 2); this.W.G.k = shuf(P.concat(P)); this.W.G.w = this.W.G.k.map(() => -1); this.go('deal', this.slots[Math.floor(Math.random() * this.n)]); }
  /* 机の向き。どの端末でも「同じ人の前」に見えるように、自分の席の分だけ回す */
  ang() { const G = this.G, W = this.W, k = W.ph === 'spin' ? sm(.1, 1.15, this.el) : 1; return U.lerp(G.r0, G.rot, k) + this.slots.indexOf(this.seatK) * TAU / this.n; }
  at(i) { const [r, a] = this.pos[i], q = a + this.ang(); return [Math.sin(q) * r, Math.cos(q) * r]; }
  camAim() { return this.t < 0 ? null : { eye: [0, 3.3, 2.15], at: [0, TY, .1], k: 3, f: 1.06 }; }
  /* さわった所(マウスなら 指している所)を見る */
  myGaze() { if (this.gz && this.t - this.gzT < 1.6) return this.aim(this.me, this.gz); return super.myGaze(); }
  look2(p) { const g = R.ground(p.x, p.y, TY); if (g && Math.hypot(g[0], g[1]) < 2) { this.gz = [g[0], TY, g[1]]; this.gzT = this.t; } }
  hover(p, e) { this.look2(p); super.hover(p, e); }
  tapAt(p) { this.look2(p); super.tapAt(p); }
  focus(s) { const W = this.W, G = this.G; if (G.up.length && (W.ph === 'pick' || W.ph === 'cmp')) { const p = this.at(G.up[G.up.length - 1]); return [p[0], TY, p[1]]; } if (W.ph === 'pick' && W.s === s) { const i = Math.floor(U.hash(Math.floor(this.t / .6), s) * this.N), p = this.at(i); return [p[0], TY, p[1]]; } return null; }
  badge(s) { return this.G.pt[s] + '組'; }
  dirN() { return 0; }
  pose(s) { const W = this.W; if (W.ph === 'cmp' && W.s === s && this.el > .55) return W.d.ok ? { cheer: 1, eye: 'h' } : { eye: 'x' }; return null; }
  cards(dt) {
    const G = this.G, W = this.W, a = this.ang(), my = W.ph === 'pick' && this.mine(); /* まわる台と 目じるし */ at('cyl', 0, TY, 0, 1.39, .014, 1.39, this.room.tb.c, { p: this.room.tb.p || 0, c2: this.room.tb.c2, s: this.room.tb.s || 1, r: 0 }); R.save(); R.ry(a); at('ringt', 0, TY + .016, 0, 1.39, 1, 1.39, this.room.tb.l, N0); for (let i = 0; i < 8; i++) { const q = i * TAU / 8; at(i % 2 ? 'sphl' : 'star', Math.sin(q) * 1.33, TY + .02, Math.cos(q) * 1.33, .055, .022, .055, TW.FFA[i >> 1], { e: .5 }); } R.restore(); if (this.t < 0 || !G.k.length) return;
    const cnt = [0, 0, 0, 0]; G.k.forEach((k, i) => { const w = G.w[i]; if (w >= 0) { const n = cnt[w]++, f = w === this.my ? [1.55 - (n >> 1) * .035, 1.02] : this.front(w, 1.62, .5); this.put(i, 'w' + w, f[0], TY + .02 + (n >> 1) * .016, f[1], this.seat(w).th + (n % 2) * .1, PI / 2, 0, { k: null, s: .62, d: .6, dl: (n % 2) * .08, snd: n % 2 ? undefined : 'cput' }); return; } const p = this.at(i), up = G.up.includes(i), dl = W.ph === 'deal' ? i * .035 : 0, hi = my && this.hv === i && !up ? '#ffd23f' : up && W.ph === 'cmp' && this.el > .5 && W.d.ok ? '#5ee08a' : null; this.put(i, up ? 'u' : 'd', p[0], TY + (up ? .16 : .024), p[1], 0, up ? -1.06 : -PI / 2, 0, { k: 'm' + k, flip: up ? 0 : PI, s: up ? this.sz * 1.3 : this.sz, dl, d: up ? .3 : .34, h: up ? .12 : undefined, snd: up ? 'cflip' : W.ph === 'deal' ? 'cdeal' : undefined, tap: my && !up && this.el > .1 ? i : undefined, hi }); });
  }
  onPick(i) { if (this.W.ph === 'pick' && this.mine() && !this.G.up.includes(i)) { const p = this.at(i); this.gz = [p[0], TY, p[1]]; this.gzT = this.t; this.send('f', i); } }
  onHover(i) { this.hv = i === null ? -1 : i; }
  navX(l, u, ok) { const W = this.W, G = this.G; if (W.ph !== 'pick' || !this.mine()) return false; const F = G.k.map((_, i) => i).filter(i => G.w[i] < 0 && !G.up.includes(i)); if (!F.length) return true; if (ok) { if (F.includes(this.hv)) this.onPick(this.hv); return true; } const c = F.includes(this.hv) ? this.at(this.hv) : [0, .3]; let b = F[0], bs = 1e9; for (const i of F) { if (i === this.hv) continue; const p = this.at(i), dx = p[0] - c[0], dz = p[1] - c[1], al = dx * l - dz * u, d = Math.hypot(dx, dz); if (al < d * .35 || d < .01) continue; const s = d * (2 - al / d); if (s < bs) { bs = s; b = i; } } if (bs < 1e9) { this.hv = b; A.play('tick'); } return true; }
  paint() {
    const G = this.G, W = this.W, me = this.me, my = W.ph === 'pick' && this.mine(), nm = s => esc(this.nm(s)); this.hand(null); let m = '', c = ''; if (my) { m = G.up.length ? 'おなじ絵は <b>どこだ？</b>' : '札を <b>2枚</b> めくろう'; c = 'my'; } else if (W.ph === 'pick') m = nm(W.s) + ' の番'; else if (W.ph === 'cmp' && this.el > .5) m = W.d.ok ? '<b>そろった！</b> もう一度 めくれる' : 'ざんねん…'; else if (W.ph === 'spin') m = 'ぐるぐるぐる…'; this.tell(m, c); const left = G.w.filter(w => w < 0).length / 2; this.round('のこり <b>' + left + '</b>組'); this.mePl(this.in && this.t > 0 ? '取った数<b>' + G.pt[me] + '組</b>' : ''); this.btns([]); this.info('');
  }
}
Meku.PH = {
  deal: { t: g => g.N * .035 + .9, out: (g, d, s) => g.go('pick', s) },
  pick: {
    lim: 20, on(g) { if (g.mine() && !g.G.up.length) A.play('turn'); }, think: (g, d, s) => (g.G.up.length ? .75 : 1) + g.rnd01(s) * .8,
    cpu(g, d, s) {
      const G = g.G, M = g.mem[s] || (g.mem[s] = {}), F = G.k.map((_, i) => i).filter(i => G.w[i] < 0 && !G.up.includes(i)), kn = i => M[i] !== undefined, rnd = a => a[Math.floor(g.rnd01(a.length + s) * a.length)]; if (G.up.length) { const k = G.k[G.up[0]], j = F.find(i => kn(i) && M[i] === k); if (j !== undefined) return ['f', j]; const U2 = F.filter(i => !kn(i)); return ['f', rnd(U2.length ? U2 : F)]; }
      const by = {}; for (const i of F) if (kn(i)) { if (by[M[i]] !== undefined) return ['f', i]; by[M[i]] = i; } const U2 = F.filter(i => !kn(i)); return ['f', rnd(U2.length ? U2 : F)];
    },
    demoAt(g, a) { const p = g.at(a[1]); return [p[0], TY + .03, p[1]]; },
    act(g, s, k, i) {
      const G = g.G; if (k !== 'f' || !(i >= 0 && i < G.k.length) || G.w[i] >= 0 || G.up.includes(i)) return; G.up.push(i); /* CPUの記憶。強いほど わすれにくい */ g.slots.forEach(q => { const M = g.mem[q] || (g.mem[q] = {}); if (Math.random() < [.42, .66, .9][g.lv]) M[i] = G.k[i]; if (Math.random() < [.3, .16, .04][g.lv]) { const K = Object.keys(M); if (K.length > 3) delete M[K[Math.floor(Math.random() * K.length)]]; } }); if (G.up.length < 2) g.go('pick', s); else { const ok = G.k[G.up[0]] === G.k[G.up[1]] ? 1 : 0; g.go('cmp', s, { ok }); }
    }
  },
  cmp: { on(g, d, s) { g.cue(.55, () => { A.play(d.ok ? 'big' : 'drop'); if (d.ok) { const p = g.at(g.G.up[1] || 0); FX.burst(p[0], TY + .3, p[1], 14, { col: ['#ffe14a', '#ffffff', '#5ee08a'], sp: 2.6, k: 3, s: .16, life: .6, g: 4 }); } }); }, t: (g, d) => d.ok ? 1.15 : 1.5, out(g, d, s) { const G = g.G; if (d.ok) { G.up.forEach(i => { G.w[i] = s; }); G.pt[s]++; G.up = []; if (G.w.every(w => w >= 0)) { g.go('end', s); return; } g.go('pick', s); return; } G.up = []; const o = g.cfg.opt.r || '1'; G.r0 = G.rot; if (o === '0') { g.go('pick', g.after(s)); return; } G.rot += o === '1' ? TAU / 8 : (Math.random() < .5 ? -1 : 1) * U.rr(.9, 2.6); g.go('spin', g.after(s)); } },
  spin: { on: () => A.play('whoosh'), t: 1.3, out(g, d, s) { g.G.r0 = g.G.rot; g.go('pick', s); } }, end: { on: () => A.play('fan'), t: 1.3, out: g => g.finish(g.G.pt.slice(), '') }
};
const seg = (o, k, d, L2) => '<div class="seg" data-o="' + k + '">' + L2.map(q => '<button data-v="' + q[0] + '" class="' + ((o[k] || d) === q[0] ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>';
TW.defCard({ id: 'meku', n: 'まわる神経衰弱', sub: 'めくるたびに 机が ぐるり', cols: ['#e06a2a', '#fff0c2'], cls: Meku, bgm: 'cardA', score: v => v + '組', ctl: (t, touch) => touch ? [['タップ', '札を めくる'], ['なぞる', 'まわりを 見る']] : [['クリック', '札を めくる'], ['← → ↑ ↓', '札を えらぶ'], ['Enter', 'めくる']],
  opts: o => '<span>枚数</span>' + seg(o, 'n', '32', [['24', '24枚'], ['32', '32枚'], ['40', '40枚']]) + '<span>机</span>' + seg(o, 'r', '1', [['0', 'まわらない'], ['1', 'ゆっくり'], ['2', '大回転']]), pack: o => ({ n: ['24', '32', '40'].includes(o.n) ? o.n : '32', r: ['0', '1', '2'].includes(o.r) ? o.r : '1' }), note: () => '約5分' });
})();
