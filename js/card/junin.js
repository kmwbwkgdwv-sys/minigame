/* junin.js — 十人札(じゅうにんふだ)。18枚・10種類の役の札で、相手の手札を読みあう
 *  札の番号 id → 数字: 0〜15 は 1〜8 が2枚ずつ、16=9、17=10
 *  G={dk:山, rb:生まれかわりの札, h, dis:[[id,出した席]], out, gd:おまもり, sg:3枚から選べる, kn:[見る人][相手]=知っている札, rd, pt} */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, CD, Table, shuf } = TW, A = TW.Audio, H = TW.HUD, PI = Math.PI, { TY, RS, CW } = Table, esc = U.esc, at = R.at, TEN = CD.TEN, N0 = { r: 0 };
const val = id => id < 16 ? (id >> 1) + 1 : id - 7, NUM = [0, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1], TG = [2, 3, 5, 6, 8, 9], face = id => 'x' + val(id);
const nmv = v => '<b>' + v + ' ' + TEN[v].n + '</b>';

class Junin extends Table {
  setup() { this.back = 'b0'; this.RN = +(this.cfg.opt.n || 3); this.pk = {}; if (!this.G.h) this.W.G = { dk: [], rb: -1, h: [[], [], [], []], dis: [], out: [0, 0, 0, 0], gd: [0, 0, 0, 0], sg: [0, 0, 0, 0], kn: [0, 1, 2, 3].map(() => [-1, -1, -1, -1]), rd: 0, pt: [0, 0, 0, 0], st: -1 };
    this.uC = document.createElement('button'); this.uC.className = 'c-cnt'; this.uC.setAttribute('aria-label', '札の説明'); this.ui.appendChild(this.uC); this.uC.onclick = () => { if (this.demo) return; A.play('ui'); this.refT(!this.rfO); }; }
  hs(s) { return this.G.h[s]; }
  out(s) { return !!this.G.out[s]; }
  alive() { return this.slots.filter(s => !this.G.out[s]); }
  /* 力の相手に えらべる人 */
  tgs(s) { return this.slots.filter(k => k !== s && !this.G.out[k] && !this.G.gd[k]); }
  /* 場に出た 1 の枚数 */
  ones() { return this.G.dis.filter(q => val(q[0]) === 1).length; }
  needT(v) { return TG.includes(v) || (v === 1 && this.ones() >= 1); }
  begin() { this.deal(); }
  deal() { const G = this.G, S = this.slots, D = shuf([...Array(18).keys()]); G.rd++; G.st = G.st < 0 ? S[Math.floor(Math.random() * S.length)] : this.after(G.st); Object.assign(G, { h: [[], [], [], []], dis: [], out: [0, 0, 0, 0], gd: [0, 0, 0, 0], sg: [0, 0, 0, 0], kn: [0, 1, 2, 3].map(() => [-1, -1, -1, -1]) }); S.forEach(s => G.h[s].push(D.pop())); G.rb = D.pop(); G.dk = D; this.go('deal', G.st); }
  /* 手番のはじまり */
  start(s) { const G = this.G; G.gd[s] = 0; if (G.sg[s] && G.dk.length > 1) { G.sg[s] = 0; const c = G.dk.splice(-3); this.go('three', s, { c }); return; } G.sg[s] = 0; const c = G.dk.pop(); G.h[s].push(c); this.go('draw', s, { c }); }
  endTurn(s) { const G = this.G, L = this.alive(); if (L.length <= 1) { this.go('win', L.length ? L[0] : s, { w: L, a: 1 }); return; } if (!G.dk.length) { const m = Math.max(...L.map(k => val(this.hs(k)[0]))); this.go('open', s, { w: L.filter(k => val(this.hs(k)[0]) === m), m }); return; } this.start(this.after(s, k => !G.out[k])); }
  /* 手札から 出ていった札を、みんなの「知っている札」からも消す */
  forget(s, id) { this.G.kn.forEach(k => { if (k[s] === id) k[s] = -1; }); }
  toss(s, id) { const h = this.hs(s), i = h.indexOf(id); if (i >= 0) h.splice(i, 1); this.G.dis.push([id, s]); this.forget(s, id); }
  /* 札の力 */
  effect(s, d) {
    const G = this.G, v = val(d.id), t = d.t; if (v === 1 && this.ones() < 2) { this.go('fizz', s, { m: '1枚目は なにも起きない' }); return; } if (this.needT(v) && t < 0) { this.go('fizz', s, { m: 'えらべる相手が いない' }); return; } if ((v === 5 || v === 9 || v === 1) && !G.dk.length) { this.go('fizz', s, { m: '山札が ないので なにも起きない' }); return; }
    if (v === 2) this.go('gues', s, { t, g: d.g, ok: val(this.hs(t)[0]) === d.g ? 1 : 0 }); else if (v === 3) { G.kn[s][t] = this.hs(t)[0]; this.go('peek', s, { t, c: this.hs(t)[0] }); } else if (v === 4) { G.gd[s] = 1; this.go('gard', s); } else if (v === 5) { this.hs(t).push(G.dk.pop()); shuf(this.hs(t)); this.go('cold', s, { t }); }
    else if (v === 6) { const a = val(this.hs(s)[0]), b = val(this.hs(t)[0]); G.kn[s][t] = this.hs(t)[0]; G.kn[t][s] = this.hs(s)[0]; this.go('sumo', s, { t, r: a > b ? 1 : a < b ? -1 : 0 }); } else if (v === 7) { G.sg[s] = 1; this.go('wise', s); } else if (v === 8) this.go('swap', s, { t }); else { this.hs(t).push(G.dk.pop()); this.go('exec', s, { t, by: v }); }
  }
  /* 脱落させる。10 なら(おとのさま以外は) 生まれかわる */
  knock(s, L, by) { const G = this.G, o = L[0], h = this.hs(o); if (h.some(c => val(c) === 10) && by !== 9 && G.rb >= 0) { this.go('born', s, { t: o, r: L.slice(1), by }); return; } const c = h.slice(); c.forEach(id => this.toss(o, id)); G.out[o] = 1; this.go('gone', s, { t: o, r: L.slice(1), by, c }); }

  /* ---- 目線・カメラ・人 ---- */
  focus(s) { const W = this.W, d = W.d, t = d.t; if (t !== undefined && t >= 0 && ['cast', 'gues', 'peek', 'cold', 'sumo', 'swap', 'exec', 'lose'].includes(W.ph)) { if (s === W.s) return Math.sin(this.t * 1.3) > -.5 ? this.eyeOf(t) : [0, TY + .2, 0]; if (s === t) return this.eyeOf(W.s); return U.hash(s, W.pn) < .5 ? this.eyeOf(t) : this.eyeOf(W.s); } if (W.ph === 'gone' || W.ph === 'born') return s === t ? null : this.eyeOf(t); return null; }
  tagOff(s) { return Math.abs(this.seat(s).ux) < .3 && ['cast', 'exec', 'cold', 'lose', 'sumo', 'gues', 'gone', 'born'].includes(this.W.ph); }
  fanN(s) { return this.hs(s).length; }
  badge(s) { const G = this.G; if (G.out[s]) return 'アウト'; const k = this.in && !G.out[this.me] ? G.kn[this.me][s] : -1; return (G.gd[s] ? TW.Art.icon('guard') : '') + (G.sg[s] ? TW.Art.icon('cards') : '') + (k >= 0 && this.hs(s).includes(k) ? '<em>' + val(k) + '</em>' : '') + (G.pt[s] ? G.pt[s] + '点' : ''); }
  pose(s) { const W = this.W, d = W.d, G = this.G; if (G.out[s]) return { eye: 'x', y: Table.SIT - .1, gaze: [this.A[s].gy, .5] }; if (d.t === s && (W.ph === 'exec' || W.ph === 'cold')) return { eye: 'w', mouth: 'o' }; if (W.ph === 'sumo' && (s === W.s || s === d.t)) return { armL: [.9, 1.2], armR: [.9, 1.2], eye: this.el > 1.5 ? undefined : 'c' }; if (W.ph === 'lose' && d.t === s) return { eye: 'x', htilt: Math.sin(this.t * 20) * .08 }; if (W.ph === 'win' && d.w.includes(s)) return { cheer: 1, eye: 'h' }; return null; }

  /* ---- カード ---- */
  src() { return [-.55, TY + .16, -.18, 0, PI / 2]; }
  cards() {
    const G = this.G, W = this.W, d = W.d, me = this.my, el = this.el, dl = W.ph === 'deal'; if (this.t < 0 || !W.ph) { this.stack(-.55, -.18, 18); return; } this.stack(-.55, -.18, G.dk.length); if (G.rb >= 0) { R.save(); R.move(-.55 + .16, TY + .01, -.18); R.ry(PI / 2); R.rx(-PI / 2); at('card', 0, 0, 0, CW, CW, .012, '#efe6d4', N0); R.move(0, 0, .008); R.decal(CD.tex('b0'), CW, CW * CD.RATIO); R.restore(); }
    const held = {}, mv = (id, zone, p, o) => { held[id] = 1; this.put(id, zone, ...p, o); }, big = s => ({ s });
    if (W.ph === 'cast') mv(d.id, 'cast', this.show(0, 1, big(2)), { k: face(d.id), s: 2, snd: 'cput', d: .34 });
    if (W.ph === 'three' && W.s !== me) d.c.forEach((id, i) => mv(id, 'th', this.fan(W.s, i + 1, 4), { k: null, s: .84, dl: i * .12, snd: 'cdeal' }));
    if (W.ph === 'exec') this.hs(d.t).forEach((id, i) => mv(id, 'ex', this.show(i, 2, { s: 1.9, g: 1.16 }), { k: face(id), s: 1.9, dl: .25 + i * .15, flip: 0, snd: 'cflip', tap: id, hi: this.mine() && el > 1 ? '#ffd23f' : null }));
    if (W.ph === 'cold') this.hs(d.t).forEach((id, i) => mv(id, 'co', this.show(i, 2, { s: 1.9, g: 1.16 }), { k: d.t === me && this.isMe(me) ? face(id) : null, flip: d.t === me && this.isMe(me) ? 0 : PI, s: 1.9, dl: .25 + i * .15, snd: 'cflip', tap: id, hi: this.mine() && el > 1 ? '#ffd23f' : null }));
    if (W.ph === 'lose') { const h = this.hs(d.t); h.forEach((id, i) => mv(id, 'ls', this.show(d.ix ? 0 : 1, 2, { s: 1.9, g: 1.16 }), { k: d.by === 5 ? (d.t === me ? face(id) : null) : face(id), flip: d.by === 5 && d.t !== me ? PI : 0, s: 1.9 })); }
    if (W.ph === 'gues' && el > 1) { const id = this.hs(d.t)[0]; if (d.ok) mv(id, 'gu', this.show(0, 1, big(1.9)), { k: face(id), s: 1.9, snd: 'cflip' }); }
    if (W.ph === 'peek') { const see = W.s === me && this.isMe(me), id = d.c; if (see) mv(id, 'pe', [0, 1.38, 1.35, 0, -.35, 0], { k: face(id), s: 1.35, snd: 'cflip', d: .5 }); else { const f = this.front(W.s, .95); mv(id, 'pe', [f[0], 1.0, f[1], this.seat(W.s).th, -.3, 0], { k: null, s: 1, snd: 'cflip', d: .5 }); } }
    if (W.ph === 'sumo') [W.s, d.t].forEach((s, i) => { const id = this.hs(s)[0], sd = (W.s === me || d.t === me) && this.isMe(me), k = d.r === 0 ? 1 : (d.r > 0) === (i === 0), q = Math.sin(Math.min(1, U.clamp((el - .6) / .8, 0, 1)) * PI * 3) * .06, p = this.show(i, 2, { s: 1.9, g: 1.2 }); p[0] += (i ? -1 : 1) * q; if (el > 1.7) p[1] += k ? .12 : -.1; mv(id, 'su', p, { k: sd ? face(id) : null, flip: sd ? 0 : PI, s: el > 1.7 && !k ? 1.6 : 1.9, dl: i * .1, snd: 'cput' }); });
    if (W.ph === 'gone') d.c.forEach((id, i) => { if (el < 1.3) mv(id, 'go', this.show(i, d.c.length, big(1.9)), { k: face(id), s: 1.9, snd: 'cflip' }); }); if (W.ph === 'born') { const id = this.hs(d.t).concat(d.x || []).find(c => val(c) === 10); if (id !== undefined && el < 1.5) mv(id, 'bo', this.show(0, 1, { s: 2.1, y: Math.sin(this.t * 4) * .03 + .08 }), { k: face(id), s: 2.1, hi: '#ffd23f' }); }
    const op = W.ph === 'open' || (W.ph === 'win' && !d.a);
    for (const s of this.slots) { const h = this.hs(s).filter(id => !held[id]), o = { dl: dl ? () => this.slots.indexOf(s) * .16 : null }; if (s === me) this.putMine(h, Object.assign(o, { face, x: { snd: 'cdeal' } })); else if (op) h.forEach((id, i) => { const f = this.front(s, 1.02); this.put(id, 'op', f[0], TY + .24, f[1], 0, -.5, 0, { k: face(id), s: 1.45, dl: .3 + this.slots.indexOf(s) * .3, snd: 'cflip', hi: d.w.includes(s) && el > 1.7 ? '#ffd23f' : null }); }); else this.putFan(s, h, Object.assign(o, { c: () => ({ snd: 'cdeal' }) })); }
    /* 出した札は その人の前に。読みやすいように こちら向きに置く */ const n = [0, 0, 0, 0]; G.dis.forEach(([id, s]) => { const i = n[s]++; if (held[id]) return; const f = this.front(s, s === me ? .74 : .9, (i - 1.4) * .23), q = this.seat(s); this.put(id, 'd', f[0], TY + .012 + i * .004, f[1], (U.hash(id, 6) - .5) * .16, -PI / 2, 0, { k: face(id), s: .92, snd: 'cput' }); });
    for (const s of this.slots) if (G.gd[s] && !G.out[s] && s !== me) { const q = this.seat(s); at('sph', q.x, .95, q.z, .78, .95, .78, '#7ad0ff', { a: .16 + Math.sin(this.t * 4) * .04, e: .7, r: 1 }); }
  }

  /* ---- 操作 ---- */
  onPick(id) { const W = this.W; if ((W.ph === 'exec' || W.ph === 'cold') && this.mine() && this.el > .9) { A.play('cflip'); this.send('ch', this.hs(W.d.t).indexOf(id)); } }
  onCard(id) { const W = this.W; if (W.ph === 'three' && this.mine()) { if (this.sel.has(id) && W.d.c.includes(id)) { A.play('ok'); this.sel.clear(); this.send('tk', W.d.c.indexOf(id)); return; } if (!W.d.c.includes(id)) return; } A.play('tick'); this.pk = {}; this.sel = new Set(this.sel.has(id) ? [] : [id]); }
  onFlick(id) { this.sel = new Set([id]); if (this.W.ph === 'play' && this.mine() && val(id) < 10) this.use(); }
  use() { const id = [...this.sel][0], v = val(id), T = this.tgs(this.me); if (v === 10) { A.play('ng'); return; } this.pk = { id }; if (!this.needT(v) || !T.length) { this.fire(-1, 0); return; } if (T.length === 1) this.aimed(T[0]); }
  aimed(t) { this.pk.t = t; if (val(this.pk.id) !== 2) this.fire(t, 0); }
  fire(t, g) { const id = this.pk.id; this.pk = {}; this.sel.clear(); this.send('use', [id, t, g]); }
  /* まだ見えていない札の枚数(自分の手札と 場に出た札をのぞく) */
  rest(s) { const c = NUM.slice(); this.G.dis.forEach(q => c[val(q[0])]--); if (s >= 0) this.hs(s).forEach(id => c[val(id)]--); return c; }
  paint() {
    const G = this.G, W = this.W, d = W.d, me = this.me, ip = this.in && this.t > 0 && !W.ov, h = this.in ? this.hs(me) : [], my = this.mine(), pl = W.ph === 'play' && my, p3 = W.ph === 'three' && my; [...this.sel].forEach(c => { if (!h.includes(c) && !(p3 && d.c.includes(c))) this.sel.delete(c); }); if (!pl) this.pk = {};
    const away = (W.ph === 'exec' || W.ph === 'cold' || W.ph === 'lose') && d.t === me ? h : (W.ph === 'sumo' && (W.s === me || d.t === me)) || (W.ph === 'gues' && d.t === me && d.ok && this.el > 1) || (W.ph === 'born' && d.t === me) || (W.ph === 'peek' && d.t === me && this.el < 2.4) ? h.slice(0, 1) : []; let ids = h.filter(c => !away.includes(c)); if (p3) ids = d.c.filter((c, i) => this.el > i * .12 + .2); if (W.ph === 'deal' && this.el < .6) ids = []; if (W.ph === 'draw' && W.s === me && this.el < .4) ids = ids.filter(c => c !== d.c);
    this.hand(ip ? { ids, face, big: 8.8, on: pl ? c => val(c) < 10 : null } : null); const id = [...this.sel][0], v = id === undefined ? 0 : val(id), pk = this.pk;
    /* 札の力の説明 */ this.info(ip && v && !pk.id ? '<p>' + (v === 1 && pl ? (this.ones() ? '2枚目！ 相手に 1枚引かせて 公開。<b>どちらを捨てるか 自分が決める</b>' : TEN[1].d) : TEN[v].d) + '</p>' : '');
    if (pl && pk.id !== undefined && pk.t === undefined) { this.target(s => this.tgs(me).includes(s), s => this.aimed(s)); this.tell(nmv(val(pk.id)) + ' を だれに 使う？', 'my'); this.btns([{ k: 'bk', h: 'もどる' }], () => { A.play('back'); this.pk = {}; }); }
    else { this.target(null); if (pl && pk.t !== undefined) { const r = this.rest(me), kn = G.kn[me][pk.t], K = kn >= 0 && this.hs(pk.t).includes(kn) ? val(kn) : 0; this.tell(esc(this.nm(pk.t)) + ' の手札を 当てよう', 'my'); this.ask({ id: 'g' + W.pn, ttl: '何の札だと 思う？', c: 'num', opts: TEN.slice(1).map((q, i) => ({ v: i + 1, h: (i + 1) + '<small>' + q.n + '</small>', no: r[i + 1] <= 0, c: K === i + 1 ? 'red' : '' })), on: g => { this.ask(null); this.fire(pk.t, g); } }); this.btns([{ k: 'bk', h: 'もどる' }], () => { A.play('back'); this.pk = {}; }); } else {
      this.ask(null); if (pl) { this.tell(id === undefined ? '2枚のうち 1枚を 使おう' : v === 10 ? '<b>10</b> は 自分では 出せない' : nmv(v) + ' を 使う？', 'my'); this.btns([{ k: 'use', h: '使う', c: 'red', no: !v || v === 10 }], () => { A.play('ok'); this.use(); }); } else if (p3) { this.tell('3枚から 1枚 えらぼう', 'my'); this.btns([{ k: 'tk', h: 'これにする', c: 'red', no: id === undefined || !d.c.includes(id) }], () => { this.sel.clear(); this.send('tk', d.c.indexOf(id)); }); } else { this.btns([]); this.say(); } } }
    this.round('<b>' + G.rd + '</b>／' + this.RN + '回戦'); this.mePl(ip ? (G.out[me] ? 'アウト' : (G.gd[me] ? TW.Art.icon('guard') + ' おまもり中' : '') + (G.sg[me] ? TW.Art.icon('cards') + ' 次は3枚' : '')) + '<b>' + G.pt[me] + '点</b>' : '');
    const r = this.rest(-1), k = r.join(); if (this.kk.cn !== k) { this.kk.cn = k; this.uC.innerHTML = '<u>' + TW.Art.icon('book') + ' のこり</u>' + r.slice(1).map((n, i) => '<span class="' + (n ? '' : 'z') + '" style="--c:' + TEN[i + 1].c + '">' + (i + 1) + '<i>' + '●'.repeat(n) + '○'.repeat(NUM[i + 1] - n) + '</i></span>').join(''); }
    if (W.ph === 'rend') this.panel(G.rd + '回戦の 結果', d.r.map(q => ({ s: q[0], r: q[1], h: q[2], d: '＋' + q[3] }))); else this.panel('');
  }
  say() {
    const W = this.W, d = W.d, a = esc(this.nm(W.s)), t = d.t >= 0 ? esc(this.nm(d.t)) : '', my = this.mine(), el = this.el, ph = W.ph; let m = '', c = '';
    if (ph === 'play' || ph === 'draw') m = a + ' の番'; else if (ph === 'three') m = a + ' が 3枚から えらんでいる'; else if (ph === 'cast') { const v = val(d.id); m = a + '：' + nmv(v) + (t ? ' → ' + t : ''); } else if (ph === 'fizz') m = d.m; else if (ph === 'gues') m = el < 1 ? a + '「' + t + 'の手札は <b>' + d.g + '</b>！」' : d.ok ? '<b>大当たり！</b>' : 'はずれ…'; else if (ph === 'peek') m = my ? t + ' の手札は ' + nmv(val(d.c)) : a + ' が ' + t + ' の手札を のぞいた'; else if (ph === 'gard') m = a + ' は 次の番まで <b>無敵</b>！'; else if (ph === 'wise') m = a + ' は 次の番に <b>3枚から</b> えらべる';
    else if (ph === 'cold') { m = my ? '捨てさせる札を タップ' : a + ' が 捨てる札を えらんでいる'; c = my ? 'my' : ''; } else if (ph === 'exec') { m = my ? '捨てさせる札を タップ' : a + ' が どちらを捨てるか 決めている'; c = my ? 'my' : ''; } else if (ph === 'lose') m = t + ' は ' + nmv(val(d.id)) + ' を 捨てた'; else if (ph === 'sumo') m = el < 1.7 ? 'はっけよい… のこった！' : d.r ? (d.r > 0 ? a : t) + ' の <b>勝ち！</b>' : '<b>ひきわけ！</b> 2人とも アウト'; else if (ph === 'swap') m = a + ' と ' + t + ' の 手札を 交換！'; else if (ph === 'gone') m = t + ' は <b>脱落</b>！'; else if (ph === 'born') m = t + ' は <b>まつりの神様</b>！ 生まれかわって 復活！'; else if (ph === 'open') m = '山札が なくなった！ みんなの札を 見せ合おう'; else if (ph === 'win') m = d.w.length === 1 ? '<b>' + esc(this.nm(d.w[0])) + '</b> の 勝ち！' : d.w.length ? '引き分け！' : 'だれも のこらなかった…';
    this.tell(m, c);
  }
}
const DN = (g, d, s) => g.endTurn(s);
Junin.PH = {
  deal: { on: () => A.play('cmix'), t: 1.5, out: (g, d, s) => g.start(s) }, draw: { on: g => { if (g.mine()) A.play('turn'); }, t: .8, out: (g, d, s) => g.go('play', s) },
  three: { lim: 25, think: 1.8, on(g) { if (g.mine()) { A.play('turn'); g.sel.clear(); } }, cpu(g, d, s) { const k = val(g.hs(s)[0]); let b = 0, bs = -9; d.c.forEach((id, i) => { const v = val(id), q = (k === 10 ? [0, 1, 6, 4, 9, 5, 7, 6, 2, 4, 0][v] : v) + g.rnd01(i) * [6, 2, .5][g.lv]; if (q > bs) { bs = q; b = i; } }); return ['tk', b]; }, act(g, s, k, v, d) { if (k !== 'tk') return; const id = d.c[v | 0]; if (id === undefined) return; g.hs(s).push(id); g.G.dk = shuf(g.G.dk.concat(d.c.filter(c => c !== id))); g.go('draw', s, { c: id }); }, demoCard: (g, a) => g.W.d.c[a[1]] },
  play: {
    lim: 40, think: (g, d, s) => 1.5 + g.rnd01(1) * 1.6, on(g) { g.pk = {}; g.sel.clear(); }, demoCard: (g, a) => a[1][0],
    cpu(g, d, s) {
      const G = g.G, h = g.hs(s), T = g.tgs(s), r = g.rest(s), nz = [5, 1.8, .5][g.lv], late = G.dk.length <= g.alive().length + 1; let best = null, bs = -1e9;
      /* 相手 t の手札の見当。知っていれば確実、知らなければ のこり枚数と「大きい札は残されやすい」で見積もる */ const pr = t => { const k = G.kn[s][t]; if (k >= 0 && g.hs(t).includes(k) && g.hs(t).length === 1) return TEN.map((q, i) => i === val(k) ? 1 : 0); const w = r.map((n, i) => n * (1 + i * .14)), z = w.reduce((a, b) => a + b, 0) || 1; return w.map(x => x / z); };
      h.forEach((id, ix) => { const v = val(id); if (v === 10) return; const o = h.find(c => c !== id), k = o === undefined ? 0 : val(o); let q = (late ? k * 1.3 : k * .55) + (k === 10 ? 4 : k === 9 ? 1.5 : 0), t = -1, gs = 0; const TT = g.needT(v) ? T : []; if (TT.length) { let bt = -1e9; for (const c of TT) { const p = pr(c); let e = g.rnd01(c * 3 + v) * nz * .5; if (v === 2) { const m = Math.max(...p); const i = p.indexOf(m); e += m * 10; if (e > bt) gs = i; } else if (v === 3) e += (G.kn[s][c] >= 0 ? 0 : 2) - (late ? 1 : 0); else if (v === 5) e += 2 + p[10] * 4 + p[9]; else if (v === 6) { let w = 0; p.forEach((x, i) => { w += x * (i < k ? 8 : i > k ? -10 : -5); }); e += w; } else if (v === 8) { let m = 0; p.forEach((x, i) => { m += x * i; }); e += (m - k) * (late ? 2 : 1.1) - (k > 8 ? 9 : 0); } else e += 3 + p[10] * (v === 9 ? 14 : 5) + p[9] * 2 - (v === 9 ? 3 : 0); if (e > bt) { bt = e; t = c; } } q += bt; } else if (v === 4) q += k > 7 ? 3.5 : 1.4; else if (v === 7) q += G.dk.length > 3 ? 2.6 : 0; else if (v === 6) q -= 0; q += g.rnd01(ix + 40) * nz; if (q > bs) { bs = q; best = [id, t, gs]; } }); return ['use', best];
    },
    act(g, s, k, a) { if (k !== 'use' || !Array.isArray(a)) return; const G = g.G, [id, t0, gs] = a, h = g.hs(s), v = val(id); if (!h.includes(id) || v === 10) return; const T = g.tgs(s), t = g.needT(v) && T.length ? (T.includes(t0) ? t0 : T[0]) : -1; if (v === 2 && t >= 0 && !(gs >= 1 && gs <= 10)) return; g.toss(s, id); g.go('cast', s, { id, t, g: gs | 0 }); }
  },
  cast: { on(g, d, s) { A.play('taiko'); if (s !== g.my) g.jolt[s] = .15; }, t: 1.5, out: (g, d, s) => g.effect(s, d) }, fizz: { on: () => A.play('drop'), t: 1.2, out: DN },
  gues: { on(g, d, s) { g.bub(s, '「' + d.g + '」でしょ！', 1500); A.play('count'); g.cue(1, () => { A.play(d.ok ? 'big' : 'ng'); if (d.ok) R.shake(.1); else if (d.t !== g.my) g.bub(d.t, 'ちがうよ〜', 1300); }); }, t: 2.3, out(g, d, s) { if (d.ok) g.knock(s, [d.t], 2); else g.endTurn(s); } },
  peek: { on(g, d, s) { A.play('spook'); if (g.isMe(d.t)) g.bub(s, 'ふむふむ…', 2000); }, t: 2.8, out: DN }, gard: { on: () => A.play('shield'), t: 1.3, out: DN }, wise: { on: () => A.play('use'), t: 1.3, out: DN },
  cold: { lim: 20, think: 1.9, on: g => { if (g.mine()) g.sel.clear(); A.play('cdeal'); }, cpu: (g, d) => ['ch', g.rnd01(3) < .5 ? 0 : 1], act(g, s, k, v, d) { if (k !== 'ch') return; const i = v ? 1 : 0, id = g.hs(d.t)[i]; if (id === undefined) return; g.toss(d.t, id); g.go('lose', s, { t: d.t, id, ix: i, by: 5 }); } },
  exec: { lim: 25, think: 2.6, on: g => { if (g.mine()) g.sel.clear(); A.play('drum'); }, cpu(g, d, s) { const h = g.hs(d.t).map(val), hi = h[0] >= h[1] ? 0 : 1; return ['ch', g.rnd01(3) < [.3, .1, 0][g.lv] ? 1 - hi : hi]; }, act(g, s, k, v, d) { if (k !== 'ch') return; const i = v ? 1 : 0, h = g.hs(d.t), id = h[i]; if (id === undefined) return; const o = h[1 - i]; g.G.kn.forEach((q, x) => { if (x !== d.t) q[d.t] = o; }); g.toss(d.t, id); g.go('lose', s, { t: d.t, id, ix: i, by: d.by }); } },
  lose: { on(g, d) { A.play('hit'); if (d.t !== g.my) g.jolt[d.t] = .4; else R.shake(.08); }, t: 1.5, out(g, d, s) { if (val(d.id) !== 10) { g.endTurn(s); return; } /* 10 を捨てさせられた */ if (d.by === 9 || g.G.rb < 0) g.knock(s, [d.t], 9); else { const x = g.hs(d.t).slice(); x.forEach(c => g.toss(d.t, c)); g.go('born', s, { t: d.t, r: [], x: [d.id] }); } } },
  sumo: { on(g, d, s) { A.play('taiko'); g.cue(.6, () => A.play('drum')); g.cue(1.7, () => { A.play('boom'); R.shake(.15); }); }, t: 3, out(g, d, s) { g.knock(s, d.r > 0 ? [d.t] : d.r < 0 ? [s] : [d.t, s], 6); } },
  swap: { on: () => A.play('flip'), step(g, d, el) { if (el > .5 && !d.x) { d.x = 1; const G = g.G, a = g.W.s, b = d.t; [G.h[a], G.h[b]] = [G.h[b], G.h[a]]; G.kn.forEach((k, o) => { if (o === a || o === b) return; [k[a], k[b]] = [k[b], k[a]]; }); G.kn[a][b] = G.h[b][0]; G.kn[b][a] = G.h[a][0]; } return false; }, t: 1.7, out: DN },
  gone: { on(g, d) { A.play('lose'); const p = d.t === g.my ? [0, 1.1, 1.2] : g.headPos(d.t); FX.smoke(p[0], p[1], p[2], 10, '#d8cfe8', .5); if (d.t !== g.my) g.bub(d.t, 'やられた〜！', 2000); else { g.bub(d.t, 'やられた…！', 2000); H.vib(120); } }, t: 1.9, out(g, d, s) { if (d.r.length) g.knock(s, d.r, d.by); else g.endTurn(s); } },
  born: { on(g, d) { A.play('fan'); const p = d.t === g.my ? [0, 1.2, 1] : g.headPos(d.t); FX.firework(p[0], p[1] + .3, p[2], '#ffd23f', .5, 18); }, step(g, d, el) { if (el > 1.5 && !d.k) { d.k = 1; const G = g.G, h = g.hs(d.t); h.slice().forEach(c => g.toss(d.t, c)); G.h[d.t] = [G.rb]; G.rb = -1; G.kn.forEach(k => { k[d.t] = -1; }); } return false; }, t: 2.4, out(g, d, s) { if (d.r.length) g.knock(s, d.r, d.by); else g.endTurn(s); } },
  open: { on: g => { A.play('drum'); g.cue(1.7, () => A.play('big')); }, t: 3.2, out: (g, d, s) => g.go('win', d.w[0], { w: d.w, m: d.m }) },
  win: { in(g, d) { const L = g.alive(); d.p = g.slots.map(s => [s, d.w.includes(s) ? (d.w.length > 1 ? 2 : 3) : !g.G.out[s] ? 1 : 0]); d.p.forEach(q => { g.G.pt[q[0]] += q[1]; }); }, on(g, d) { A.play(d.w.length ? 'fan' : 'lose'); d.w.forEach(s => { const p = s === g.my ? [0, 1.2, 1] : g.headPos(s); FX.confetti(p[0], 1.6, p[2], 26, .6, 5); }); }, t: 2.4, out(g, d) { const G = g.G, o = d.p.slice().sort((a, b) => b[1] - a[1]); g.go('rend', d.w[0] === undefined ? 0 : d.w[0], { r: o.map(q => [q[0], o.filter(x => x[1] > q[1]).length, q[1] > 1 ? (d.w.length > 1 ? '引き分け' : '勝ち') : q[1] ? '生きのこり' : '脱落', q[1]]) }); } },
  rend: { on: () => A.play('taiko'), t: 4.6, out(g) { if (g.G.rd >= g.RN) g.finish(g.G.pt); else g.deal(); } }
};
/* 札の一覧 */
const help = () => { const App = TW.App, m = App.modal('<span class="awn" style="--c1:#d21f4f;--c2:#fff1bf"></span><button class="x" aria-label="閉じる">✕</button><div class="in cdhp" style="--c1:#d21f4f"><h3>十人札の 札と力</h3><p>手札はいつも1枚。自分の番に 1枚引いて、<b>2枚のうち1枚を使う</b>。さいごまで残るか、山札がなくなったとき <b>数字がいちばん大きい人</b>の勝ち</p><div class="xl">' + TEN.slice(1).map((q, i) => '<div class="xi" data-v="' + (i + 1) + '"><div><b>' + (i + 1) + '</b>' + q.n + '<em>' + NUM[i + 1] + '枚</em></div><p>' + q.d + '</p></div>').join('') + '</div></div>', 'wd'); m.querySelectorAll('.xi').forEach(e => e.insertBefore(CD.el('x' + e.dataset.v, 1), e.firstChild)); };
TW.defCard({ id: 'junin', n: '十人札', sub: '18枚の 読みあい。最強の10を かくせ', cols: ['#d21f4f', '#fff1bf'], cls: Junin, big: 1, bgm: 'cardB', score: v => v + '点', help, helpL: TW.Art.icon('book') + ' 札と力',
  opts: o => '<span>回数</span><div class="seg" data-o="n">' + ['1', '3', '5'].map(q => '<button data-v="' + q + '" class="' + ((o.n || '3') === q ? 'on' : '') + '">' + q + '回戦</button>').join('') + '</div>', pack: o => ({ n: ['1', '3', '5'].includes(o.n) ? o.n : '3' }), note: () => '4人で 1回戦 約2分' });
})();
