/* shiki.js — 四季あわせ(いろ=季節 か 数字を合わせて出す。＋2・＋4は重ねられる。のこり1枚で「リーチ！」)
 *  札の番号 → KEY[id]='季節'+'値'(0〜9 s=おやすみ r=ぎゃく回り d=＋2) / 'w'=季節がえ / 'f'=季節がえ＋4
 *  G={h, dk:山, top:[出た札(新しいものが後ろ)], c:いまの季節, v:いまの値, dir, dr:引く枚数, rc:リーチを言っていない人, say:[言った], rd, pt, cd:引いた札} */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, CD, Table, shuf } = TW, A = TW.Audio, H = TW.HUD, PI = Math.PI, { TY } = Table, esc = U.esc, at = R.at;
const KEY = []; for (let c = 0; c < 4; c++) { KEY.push(c + '0'); for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 's', 'r', 'd']) KEY.push(c + v, c + v); } for (let i = 0; i < 4; i++) KEY.push('w', 'f');
const wild = id => KEY[id].length === 1, col = id => wild(id) ? 9 : +KEY[id][0], vl = id => wild(id) ? KEY[id] : KEY[id][1], ACT = 'srd', SEA = CD.SEA;

class Shiki extends Table {
  setup() { this.tgx = 1; this.back = 'b4'; this.RN = +(this.cfg.opt.n || 2); if (!this.G.h) this.W.G = { h: [[], [], [], []], dk: [], top: [], c: 0, v: '0', dir: 1, dr: 0, rc: -1, say: [0, 0, 0, 0], rd: 0, pt: [0, 0, 0, 0], cd: -1 }; }
  hs(s) { return this.G.h[s]; }
  ok(id) { const G = this.G, v = vl(id); if (G.dr) return v === 'f' || (G.v === 'd' && v === 'd'); return wild(id) || col(id) === G.c || v === G.v; }
  begin() { this.deal(); }
  deal() { const G = this.G, S = this.slots, D = shuf([...KEY.keys()]); G.rd++; Object.assign(G, { h: [[], [], [], []], dir: 1, dr: 0, rc: -1, say: [0, 0, 0, 0], cd: -1 }); for (let k = 0; k < 7; k++) S.forEach(s => G.h[s].push(D.pop())); const i = D.findIndex(id => /^\d\d$/.test(KEY[id])), t = D.splice(i, 1)[0]; G.top = [t]; G.c = col(t); G.v = vl(t); G.dk = D; S.forEach(s => this.sort(s)); this.go('deal', S[Math.floor(Math.random() * S.length)]); }
  sort(s) { this.hs(s).sort((a, b) => (wild(a) ? 100 : 0) - (wild(b) ? 100 : 0) || (KEY[a] < KEY[b] ? -1 : KEY[a] > KEY[b] ? 1 : a - b)); }
  /* 山札から n枚 引く。なくなったら 出た札を まぜて山にする */
  draw(s, n) { const G = this.G, o = []; for (let i = 0; i < n; i++) { if (!G.dk.length) { const t = G.top.pop(); G.dk = shuf(G.top); G.top = [t]; if (!G.dk.length) break; } const c = G.dk.pop(); G.h[s].push(c); o.push(c); } this.sort(s); G.say[s] = 0; if (G.rc === s) G.rc = -1; return o; }
  nx(s, k = 1) { let q = s; for (let i = 0; i < k; i++) q = this.after(q, null, this.G.dir); return q; }
  dirN() { return this.G.dir; }
  fanN(s) { return this.hs(s).length; }
  badge(s) { const n = this.hs(s).length; return (n === 1 && this.G.say[s] ? '<em>リーチ！</em> ' : '') + n + '枚'; }
  pose(s) { const W = this.W; if (W.ph === 'eat' && W.s === s) return { eye: 'x', mouth: 'o' }; if (W.ph === 'skip' && W.d.o === s) return { eye: 'c', htilt: .3 }; return null; }
  /* リーチの宣言と「言ってない！」は いつでも受けつける */
  on_in(s, a) { const [pn, k] = a, G = this.G; if (this.host && !this.W.ov && (k === 'ri' || k === 'nr')) { this.call(s, k); return; } super.on_in(s, a); }
  call(s, k) { const G = this.G; if (k === 'ri') { if (G.say[s] || this.hs(s).length > 2) return; G.say[s] = 1; if (G.rc === s) G.rc = -1; this.hemit('ev', 'ri', s); } else if (G.rc >= 0 && G.rc !== s && this.hs(G.rc).length === 1) { const o = G.rc; G.rc = -1; this.draw(o, 2); this.hemit('ev', 'nr', s, o); } }
  hostStep(h) {
    const W = this.W, G = this.G; super.hostStep(h); if (W.ov) return; /* CPUの「リーチ」と「言ってない！」 */ if (G.rc >= 0) { const el = this.simT - G.rt, o = G.rc; if ((W.o[o] !== 'h' || this.demo) && !G.fg && el > .35 + this.rnd01(o) * .4) { if (G.fr < [.7, .85, .95][this.lv]) this.call(o, 'ri'); else G.fg = 1; } if (G.rc >= 0) for (const s of this.slots) if (s !== o && (W.o[s] !== 'h' || this.demo) && el > 1.5 + U.hash(s + W.pn, 7) * 1.6 && U.hash(s * 5 + G.top.length, 3) < [.35, .55, .8][this.lv]) { this.call(s, 'nr'); break; } }
  }

  cards() {
    const G = this.G, W = this.W, me = this.my, dl = W.ph === 'deal'; if (this.t < 0 || !W.ph) { this.stack(-.42, -.08, 60, { s: 1.15 }); return; } this.stack(-.52, -.1, Math.min(60, G.dk.length + 6), { s: 1.15, ry: .1 });
    /* いまの季節の色で 机が光る */ const c = SEA[G.c].c, k = .7 + Math.sin(this.t * 3) * .15; at('ring', 0, TY + .008, 0, .8, 1, .8, c, { e: k, a: .9, r: 0, ns: true }); R.light(0, 1.3, 0, 2.4, c, .7);
    for (const s of this.slots) { const o = { dl: dl ? (id, i) => i * .1 + this.slots.indexOf(s) * .025 : W.ph === 'eat' && W.s === s ? (id) => W.d.c.indexOf(id) * .16 : null }; if (s === me) this.putMine(this.hs(s), Object.assign(o, { face: id => 's' + KEY[id], x: { snd: 'cdeal' } })); else this.putFan(s, this.hs(s), Object.assign(o, { show: W.ph === 'rend' ? id => 's' + KEY[id] : null, c: () => ({ snd: 'cdeal' }) })); }
    const T = G.top, n0 = Math.max(0, T.length - 7); for (let i = n0; i < T.length; i++) { const id = T[i], last = i === T.length - 1; if (last) this.put(id, 'top', ...this.show(0, 1, { s: 1.62, x: .3 }), { k: 's' + KEY[id], s: 1.62, snd: 'cput', dl: dl ? 1.1 : 0 }); else this.put(id, 'old', .3 + (U.hash(id, 3) - .5) * .3, TY + .012 + (i - n0) * .005, -.2 + (U.hash(id, 4) - .5) * .24, (U.hash(id, 5) - .5) * 1.4, -PI / 2, 0, { k: 's' + KEY[id], dim: 1 }); }
  }
  src(id) { return [-.52, TY + .2, -.1, 0, PI / 2]; }
  onPick(v) { if (v === 'deck' && this.W.ph === 'play' && this.mine()) this.doDraw(); }
  tapAt(p) { const q = R.project(-.52, TY + .2, -.1); if (this.W.ph === 'play' && this.mine() && Math.hypot(q.x - p.x, q.y - p.y) < TW.Layout.rem * 5) { this.doDraw(); return; } super.tapAt(p); }
  doDraw() { this.sel.clear(); this.wt = null; this.send('dr'); }
  onCard(id) { const W = this.W, my = (W.ph === 'play' || W.ph === 'drew') && this.mine(); if (!my) { A.play('tick'); this.sel = new Set(this.sel.has(id) ? [] : [id]); return; } if (!this.can(id)) { A.play('ng'); return; } if (this.sel.has(id)) { this.play1(id); return; } A.play('tick'); this.sel = new Set([id]); this.wt = null; }
  onFlick(id) { const W = this.W; if ((W.ph === 'play' || W.ph === 'drew') && this.mine() && this.can(id)) { this.sel = new Set([id]); this.play1(id); } else this.onCard(id); }
  can(id) { return this.ok(id) && (this.W.ph !== 'drew' || id === this.W.d.c); }
  play1(id) { if (wild(id) && this.hs(this.me).length > 1) { this.wt = id; return; } this.sel.clear(); this.send('put', [id, wild(id) ? 0 : -1]); }
  paint() {
    const G = this.G, W = this.W, me = this.me, ip = this.in && this.t > 0 && !W.ov, h = this.in ? this.hs(me) : [], my = (W.ph === 'play' || W.ph === 'drew') && this.mine(); [...this.sel].forEach(c => { if (!h.includes(c)) this.sel.delete(c); }); if (this.wt !== null && !h.includes(this.wt)) this.wt = null; const id = [...this.sel][0];
    const a = W.ph === 'deal' ? h.filter((c, i) => this.el > i * .1 + .45) : W.ph === 'eat' && W.s === me ? h.filter(c => { const i = W.d.c.indexOf(c); return i < 0 || this.el > i * .16 + .35; }) : h; this.hand(ip ? { ids: a, face: c => 's' + KEY[c], on: my ? c => this.can(c) : null } : null);
    if (my && this.wt !== null && this.wt !== undefined) this.ask({ id: 'sea' + W.pn, ttl: 'どの季節に する？', c: 'sea', opts: SEA.map((q, i) => ({ v: i, h: q.n, s: 'background:' + q.c })), on: v => { const w = this.wt; this.wt = null; this.ask(null); this.sel.clear(); this.send('put', [w, v]); } }); else this.ask(null);
    const seaT = '<b style="color:' + SEA[G.c].l + '">' + SEA[G.c].n + '</b>', num = /\d/.test(G.v) ? ' か <b>' + G.v + '</b>' : { s: ' か <b>おやすみ</b>', r: ' か <b>ぎゃく回り</b>', d: ' か <b>＋2</b>' }[G.v] || '', any = my && h.some(c => this.can(c)); if (my) this.tell(W.ph === 'drew' ? '引いた札を 出せます' : G.dr ? (any ? '＋を <b>重ねる</b>か、' : '') + '<b>' + G.dr + '枚</b> 引こう' : seaT + num + ' を 出そう', 'my'); else this.tell(W.ph === 'play' || W.ph === 'drew' ? esc(this.nm(W.s)) + ' の番　' + seaT + num : '');
    const B = []; if (my) { if (any) B.push({ k: 'put', h: '出す', c: 'red', no: id === undefined || !this.can(id) }); B.push(W.ph === 'drew' ? { k: 'kp', h: 'とっておく' } : { k: 'dr', h: G.dr ? G.dr + '枚 引く' : '1枚 引く', c: any ? '' : 'red' }); } if (ip && h.length < 3 && !G.say[me] && (G.rc === me || (my && h.length === 2 && any))) B.unshift({ k: 'ri', h: 'リーチ！', c: 'yel' }); if (ip && G.rc >= 0 && G.rc !== me && this.t - G.rt > .7) B.unshift({ k: 'nr', h: '言ってない！<small>' + esc(this.nm(G.rc)) + '</small>', c: 'tea' });
    this.btns(B, k => { if (k === 'put') this.play1([...this.sel][0]); else if (k === 'dr') { A.play('cdeal'); this.doDraw(); } else if (k === 'kp') { this.sel.clear(); this.send('kp'); } else if (k === 'ri') { this.emit(me, 'in', W.pn, 'ri'); } else this.emit(me, 'in', W.pn, 'nr'); });
    this.round('<b>' + G.rd + '</b>／' + this.RN + '回戦'); this.mePl(ip ? '<b>' + G.pt[me] + '点</b>' : ''); if (W.ph === 'rend') this.panel(G.rd + '回戦の 結果', W.d.r.map(q => ({ s: q[0], r: q[1], h: q[2] ? 'のこり ' + q[2] + '枚' : 'あがり！', d: '＋' + q[3] }))); else this.panel(''); this.info('');
  }
  hon_ev([k, s, x]) { const b = (t, c = '') => H.banner(t, 'cbn ' + c, 1200); if (k === 'ri') { this.bub(s, 'リーチ！', 1800); A.play('big'); } else if (k === 'nr') { this.bub(s, 'リーチって 言ってない！', 2000); b(this.nm(x) + ' は 2枚 引く！'); A.play('whistle'); this.jolt[x] = .5; } else if (k === 'sk') { b('おやすみ！'); A.play('drop'); } else if (k === 'rv') { b('ぎゃく回り！'); A.play('whoosh'); } else if (k === 'pl') { b('＋' + x + '！'); A.play('hap'); R.shake(.05); } else if (k === 'se') { b(SEA[x].n + '！'); A.play('use'); } else if (k === 'fin') { this.bub(s, 'あがり！', 2600); A.play('fan'); const p = s === this.my ? [0, 1.2, 1] : this.headPos(s); FX.confetti(p[0], 1.6, p[2], 24, .6, 5); } }
}
/* 点: のこり枚数の少ない順 */
const score = g => { const G = g.G, S = g.slots.slice().sort((a, b) => g.hs(a).length - g.hs(b).length); return S.map(s => { const n = g.hs(s).length, r = S.filter(k => g.hs(k).length < n).length, p = [g.n, g.n - 2, g.n - 3, 0][r]; return [s, r, n, Math.max(0, p === undefined ? 0 : p)]; }); };
Shiki.PH = {
  deal: { on: () => A.play('cmix'), t: 1.9, out: (g, d, s) => g.go('play', s) },
  play: {
    lim: 25, on(g, d, s) { g.wt = null; if (g.mine()) A.play('turn'); }, think: (g, d, s) => .85 + g.rnd01(1) * .9, demoCard: (g, a) => a[0] === 'put' ? a[1][0] : undefined,
    cpu(g, d, s) {
      const G = g.G, h = g.hs(s), L = h.filter(c => g.ok(c)); if (!L.length) return ['dr']; if (h.length === 2 && G.say[s] === 0 && g.rnd01(11) < [.45, .7, .9][g.lv]) g.call(s, 'ri'); const cnt = [0, 0, 0, 0]; h.forEach(c => { if (!wild(c)) cnt[col(c)]++; }); const nn = g.hs(g.nx(s)).length, best = cnt.indexOf(Math.max(...cnt));
      let b = L[0], bs = -1e9; for (const c of L) { const v = vl(c); let q = g.rnd01(c) * [5, 2, .6][g.lv]; if (wild(c)) q -= h.length > 3 ? 6 : 0; else q += cnt[col(c)]; if (ACT.includes(v)) q += nn < 3 ? 6 : 1.2; if (v === 'f') q += nn < 3 ? 14 : 0; if (/\d/.test(v)) q += +v * .12; if (q > bs) { bs = q; b = c; } } return ['put', [b, wild(b) ? best : -1]];
    },
    act(g, s, k, v, d) { const G = g.G; if (k === 'dr') { if (G.dr) { const n = G.dr; G.dr = 0; const c = g.draw(s, n); g.go('eat', s, { c }); return; } const c = g.draw(s, 1)[0]; if (c !== undefined && g.ok(c)) g.go('drew', s, { c }); else g.go('got', s, { c }); return; } if (k === 'put') g.lay(s, v); }
  },
  /* 1枚引いたら 出せた → 出すか とっておくか */
  drew: { lim: 15, on(g, d, s) { A.play('cdeal'); if (g.mine()) g.sel = new Set([d.c]); }, think: 1, cpu: (g, d, s) => { const c = d.c, cnt = [0, 0, 0, 0]; g.hs(s).forEach(x => { if (!wild(x)) cnt[col(x)]++; }); return ['put', [c, wild(c) ? cnt.indexOf(Math.max(...cnt)) : -1]]; }, act(g, s, k, v, d) { if (k === 'kp') g.pass(s); else if (k === 'put' && v[0] === d.c) g.lay(s, v); }, demoBtn: () => 'put' },
  got: { on: () => A.play('cdeal'), t: .7, out: (g, d, s) => g.pass(s) },
  eat: { on(g, d, s) { A.play('bad'); g.bub(s, d.c.length > 3 ? 'ひえ〜！' : 'うわっ', 1500); if (g.isMe(s)) R.shake(.06); }, t: (g, d) => .8 + d.c.length * .16, out: (g, d, s) => g.pass(s) },
  put: { t: .55, out: (g, d, s) => g.pass(s) }, skip: { t: 1.05, out: (g, d, s) => { g.go('play', g.nx(s, 2)); } },
  rend: { in(g, d) { d.r = score(g); d.r.forEach(q => { g.G.pt[q[0]] += q[3]; }); }, on: () => A.play('taiko'), t: 5, out(g) { if (g.G.rd >= g.RN) g.finish(g.G.pt); else g.deal(); } }
};
/* 札を出す */
Shiki.prototype.lay = function (s, a) {
  const G = this.G, h = this.hs(s), id = a && a[0]; if (!h.includes(id) || !this.ok(id)) return; h.splice(h.indexOf(id), 1); const v = vl(id); G.top.push(id); if (G.top.length > 60) G.dk = shuf(G.dk.concat(G.top.splice(0, 40))); G.v = v; G.c = wild(id) ? U.clamp(a[1] | 0, 0, 3) : col(id); if (v === 'w' || v === 'f') this.hemit('ev', 'se', s, G.c); G.rc = -1;
  if (!h.length) { this.hemit('ev', 'fin', s); this.go('rend', s); return; } if (h.length === 1 && !G.say[s]) { G.rc = s; G.rt = U.q(this.simT); G.fr = U.q(Math.random()); G.fg = 0; }
  if (v === 'd' || v === 'f') { G.dr += v === 'd' ? 2 : 4; this.hemit('ev', 'pl', s, G.dr); } if (v === 'r') { G.dir *= -1; this.hemit('ev', 'rv', s); if (this.n === 2) { this.go('skip', s, { o: this.nx(s) }); return; } } if (v === 's') { this.hemit('ev', 'sk', s); this.go('skip', s, { o: this.nx(s) }); return; } this.go('put', s);
};
Shiki.prototype.pass = function (s) { this.go('play', this.nx(s)); };
TW.defCard({ id: 'shiki', n: '四季あわせ', sub: '季節か数字を そろえて 手札をなくせ', cols: ['#18b06b', '#ff5f9e'], cls: Shiki, bgm: 'cardA', score: v => v + '点',
  opts: o => '<span>回数</span><div class="seg" data-o="n">' + ['1', '2', '3'].map(q => '<button data-v="' + q + '" class="' + ((o.n || '2') === q ? 'on' : '') + '">' + q + '回戦</button>').join('') + '</div>', pack: o => ({ n: ['1', '2', '3'].includes(o.n) ? o.n : '2' }), note: () => '4人で 1回戦 約3分' });
})();
