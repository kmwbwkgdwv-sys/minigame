/* mj.js — 麻雀(4人・東風/半荘)。計算は mjlogic.js
 *  ふつうの手番は「10秒 + 持ち時間」。10秒は毎回もどり、持ち時間は 局が変わるまで もどらない
 *  G={rd:何局目, hb:本場, kb:供託リーチ棒, e0:はじめの親, sc:点, wl:山, dw:王牌(0〜3嶺上 4〜8ドラ表示 9〜13裏), kn:カンの数, h:手牌, rv:河[[牌,しるし(1横 2鳴かれた 4ツモ切り)]],
 *     md:鳴き, ri:リーチ(1/2), rt:リーチしたときの lg の長さ, ip:一発, fu:同巡フリテン, fr:リーチ後フリテン, bk:持ち時間, fst:だれも鳴いていない, lg:捨てた順, pr:供託前のリーチ, kf:カンの直後} */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, CD, Table, shuf, MJ } = TW, A = TW.Audio, H = TW.HUD, L = TW.Layout, PI = Math.PI, TAU = PI * 2, { TY, EZ, RS, HY } = Table, esc = U.esc, at = R.at, sm = U.smooth, cl = U.clamp, N0 = { r: 0 };
const K = MJ.kind, TURN = 10, WN = ['東', '南', '西', '北'], S4 = [0, 1, 2, 3], w3 = .137, h3 = .186, d3 = .08, IV = '#fbf6e6', BK = '#2aa37a', fmt = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
const RVS = 1.12, GAP = .085, HT1 = .75, HT2 = 1.1; /* 河の牌の大きさ・ツモ牌のすき間・手出しの すき間を見せる時間 */
const HAND = { t: 'ポン', p: 'ポン', c: 'チー', k: 'カン', a: 'カン' };

class Mj extends Table {
  setup() {
    const o = this.cfg.opt; this.back = 'jb'; this.O = { n: { 0: 1, 1: 4, 2: 8 }[o.l] || 4, t: +(o.t || 10), box: o.b === '1', aka: o.a !== '0', ura: o.u !== '0', dbl: o.w !== '0', ab: o.r !== '0', loc: o.c === '1' }; this.R0 = { aka: this.O.aka, kui: o.k !== '0', loc: this.O.loc }; this.wc = {}; this.nc = false; this.rcm = false; this.env.sh = [0, .6, 0, 3.4];
    if (!this.G.sc) this.W.G = { rd: 0, hb: 0, kb: 0, e0: -1, sc: [25000, 25000, 25000, 25000], wl: [], dw: [], kn: 0, h: [[], [], [], []], rv: [[], [], [], []], md: [[], [], [], []], ri: [0, 0, 0, 0], rt: [0, 0, 0, 0], ip: [0, 0, 0, 0], fu: [0, 0, 0, 0], fr: [0, 0, 0, 0], bk: [0, 0, 0, 0], fst: 1, lg: [], pr: -1, kf: 0 };
    this.ui.classList.add('mjx'); const mk = (c, first) => { const e = document.createElement('div'); e.className = c; first ? this.ui.insertBefore(e, this.ui.firstChild) : this.ui.appendChild(e); return e; }; const tp = mk('mj-top', 1); this.uMid = document.createElement('div'); this.uDo = document.createElement('div'); tp.append(this.uMid, this.uDo); this.hx = [null, null, null, null]; this.uMd = mk('mj-md'); this.uTm = mk('mj-tm'); this.uWt = mk('mj-wt'); this.uSh = mk('mj-show'); this.uPy = mk('mj-pay'); this.uYk = mk('mj-ykm');
    this.uNc = document.createElement('button'); this.uNc.className = 'mj-nc'; this.ui.appendChild(this.uNc); this.uNc.onclick = () => { if (this.demo) return; this.nc = !this.nc; A.play('ui'); }; if (this.demo) this.uNc.remove();
  }
  /* つぎの人は 右どなり(反時計回り) */
  seat(s) { const m = this.in ? this.me : this.slots[0]; if (this.seatK !== m) { this.seatK = m; this.seats = []; } let q = this.seats[s]; if (!q) { const j = (s - m + 4) % 4, th = j * TAU / 4; q = this.seats[s] = { th, x: Math.sin(th) * RS, z: Math.cos(th) * RS, ux: Math.sin(th), uz: Math.cos(th), ry: th + PI, j }; } return q; }
  face1(id) { return (this.O.aka && MJ.isRed(id) ? 'jr' : 'j') + (id >> 2); }
  dealer() { return (Math.max(0, this.G.e0) + this.G.rd) % 4; }
  wind(s) { return (s - this.dealer() + 4) % 4; }
  rn() { return WN[this.G.rd >> 2] + (this.G.rd % 4 + 1) + '局'; }
  doraI() { return this.G.dw.slice(4, 5 + this.G.kn); }
  uraI() { return this.G.dw.slice(9, 10 + this.G.kn); }
  hu(s) { return this.W.o[s] === 'h' && !this.demo; }

  /* ---------- 計算 ---------- */
  ctx(s, c, ts, x) { const G = this.G; return Object.assign({ h: ts ? G.h[s].filter(i => i !== c) : G.h[s], m: G.md[s], c, tsumo: ts, rw: 27 + (G.rd >> 2), sw: 27 + this.wind(s), ri: G.ri[s], ip: G.ip[s] && this.O.ura ? 1 : 0, dealer: s === this.dealer(), dora: this.doraI().map(i => MJ.next(K(i))), ura: this.O.ura ? this.uraI().map(i => MJ.next(K(i))) : [], o: this.R0, hb: 0, first: G.fst && !G.rv[s].length && ts ? 1 : 0, last: G.wl.length ? 0 : 1 }, x); }
  waits(s) { const h = this.G.h[s], k = this.G.md[s].length, q = h.join() + '|' + k; const w = this.wc[s]; if (w && w.q === q) return w.w; const v = h.length % 3 === 1 ? MJ.waits(MJ.cnt(h), k) : []; this.wc[s] = { q, w: v }; return v; }
  furi(s, w) { const G = this.G; return !!(G.fu[s] || G.fr[s] || G.rv[s].some(q => w.includes(K(q[0])))); }
  ron(s, c, x) { const w = this.waits(s); return !w.includes(K(c)) || this.furi(s, w) ? null : MJ.judge(this.ctx(s, c, false, x)); }
  /* s から見えている枚数 */
  vis(s) { const G = this.G, c = MJ.cnt(G.h[s]); S4.forEach(k => { G.rv[k].forEach(q => { if (!(q[1] & 2)) c[K(q[0])]++; }); G.md[k].forEach(m => m.i.forEach(i => c[K(i)]++)); }); this.doraI().forEach(i => c[K(i)]++); return c.map(v => Math.min(4, v)); }
  /* リーチなど こわい人たち */
  scary(s) { const G = this.G, o = []; for (const k of S4) { if (k === s) continue; if (G.ri[k]) o.push({ safe: new Set(G.rv[k].map(q => K(q[0])).concat(G.lg.slice(G.rt[k]).map(K))) }); else if (this.lv > 1 && G.md[k].filter(m => m.t !== 'a').length > 2) o.push({ safe: new Set(G.rv[k].map(q => K(q[0]))) }); } return o; }
  /* 自分の番に できること */
  opts(s, id, rin) {
    const G = this.G, h = G.h[s], k = G.md[s].length, c = MJ.cnt(h), d = { t: id, rs: rin ? 1 : 0, ts: 0, ak: [], kk: [], rc: [], k9: 0, ng: [] }; if (MJ.judge(this.ctx(s, id, true, { rin: rin ? 1 : 0 }))) d.ts = 1; const can = G.wl.length > 0 && G.kn < 4, men = G.md[s].every(m => m.t === 'a');
    if (can) { for (let i = 0; i < 34; i++) if (c[i] > 3) { if (G.ri[s]) { if (K(id) !== i) continue; const a = this.wo(h.filter(x => x !== id), k), b = this.wo(h.filter(x => K(x) !== i), k + 1); if (a !== b) continue; } d.ak.push(i); } if (!G.ri[s]) G.md[s].forEach(m => { if (m.t === 'p') { const x = h.find(i => K(i) === K(m.i[0])); if (x !== undefined) d.kk.push(x); } }); }
    if (!G.ri[s] && men && G.wl.length > 3 && (G.sc[s] >= 1000 || this.O.box)) d.rc = MJ.cuts(c, k); if (this.O.ab && G.fst && !G.rv[s].length && !rin && c.filter((v, i) => v && MJ.isT(i)).length > 8) d.k9 = 1; return d;
  }
  wo(h, k) { return MJ.waits(MJ.cnt(h), k).join(); }

  /* ---------- 局の はじまり ---------- */
  begin() { this.G.e0 = Math.floor(Math.random() * 4); if (this.demo) this.G.e0 = 3; this.deal1(); }
  deal1() {
    const G = this.G; let D = shuf([...Array(136).keys()]); if (this.rig) D = this.rig(D); Object.assign(G, { kn: 0, md: [[], [], [], []], rv: [[], [], [], []], ri: [0, 0, 0, 0], rt: [0, 0, 0, 0], ip: [0, 0, 0, 0], fu: [0, 0, 0, 0], fr: [0, 0, 0, 0], bk: S4.map(() => this.O.t), fst: 1, lg: [], pr: -1, kf: 0 });
    G.dw = D.splice(0, 14); G.h = S4.map(() => D.splice(0, 13).sort((a, b) => a - b)); G.wl = D; if (this.demo) this.preset(); this.go('deal', this.dealer());
  }
  /* 説明の映像: すぐに リーチ → ツモ が見られる手にする */
  preset() {
    const G = this.G, all = G.wl.concat(G.dw, ...G.h), take = k => { const i = all.findIndex(x => K(x) === k && !MJ.isRed(x)); return all.splice(i, 1)[0]; }, P = U.pick([[[1, 2, 3, 10, 11, 12, 24, 25, 13, 13, 27, 19, 20], [21, 26]], [[4, 5, 6, 13, 14, 15, 22, 23, 10, 10, 31, 1, 2], [3, 21]]]), h0 = P[0].map(take), d0 = P[1].map(take); shuf(all); G.dw = all.splice(0, 14); [1, 2, 3].forEach(s => { G.h[s] = all.splice(0, 13).sort((a, b) => a - b); }); G.h[0] = h0.sort((a, b) => a - b); const rest = all.slice(); G.wl = rest; /* 自分のツモ番(4枚に1枚)に 決めた牌を入れる */ const n = G.wl.length, f = (0 - this.dealer() + 4) % 4; d0.forEach((x, i) => { G.wl.splice(n - f - i * 3, 0, x); }); /* 先に入れた牌の ぶんだけ うしろへ ずれるので 3枚ずつ */
  }
  draw1(s, rin) {
    const G = this.G; if (!rin && !G.wl.length) { this.ryu(); return; } const id = rin ? G.dw[G.kn - 1] : G.wl.pop(); if (rin) G.wl.shift(); G.h[s].push(id); G.fu[s] = 0; this.go('turn', s, this.opts(s, id, rin));
  }
  sort(s) { this.G.h[s].sort((a, b) => a - b); }
  use(s, el) { if (!this.hu(s)) return; const u = Math.max(0, el - TURN); if (u > 0) this.G.bk[s] = Math.max(0, U.q(this.G.bk[s] - u)); }

  /* ---------- 捨てる ---------- */
  cut(s, id, ri) {
    const G = this.G, d = this.W.d, tg = id === d.t; G.h[s].splice(G.h[s].indexOf(id), 1); this.sort(s); G.rv[s].push([id, (ri ? 1 : 0) | (tg ? 4 : 0)]); G.lg.push(id); G.ip[s] = 0; const kf = d.rs ? 1 : 0; if (ri) { G.ri[s] = G.fst && G.rv[s].length === 1 ? 2 : 1; G.pr = s; } this.go('disc', s, { c: id, r: ri ? 1 : 0, tg: tg ? 1 : 0, dr: d.t >= 0 ? 1 : 0, kf });
  }
  /* 捨て牌(や 加カンした牌)に 声をかけられる人を さがす */
  react(f, c, ch) {
    const G = this.G, o = {}, k = K(c), dd = this.W.d; for (let j = 1; j < 4; j++) {
      const s = (f + j) % 4, h = G.h[s], q = {}, x = { chan: ch ? 1 : 0, tg: !ch && dd.r ? 1 : 0, kf: !ch && dd.kf ? 1 : 0, fr: G.fst && !G.rv[s].length && s !== this.dealer() ? 1 : 0 }; if (this.ron(s, c, x)) q.r = 1;
      if (!ch && !G.ri[s] && G.wl.length && !(this.demo)) {
        const same = h.filter(i => K(i) === k), rd = same.find(MJ.isRed), nr = same.filter(i => i !== rd); if (same.length > 1) { q.p = []; if (nr.length > 1) q.p.push(nr.slice(0, 2)); if (rd !== undefined && this.O.aka) q.p.push([rd, nr[0]]); if (!q.p.length) q.p.push(same.slice(0, 2)); } if (same.length > 2 && G.kn < 4) q.k = 1;
        if (j === 1 && k < 27) { const n = k % 9, P = []; for (const [a, b] of [[-2, -1], [-1, 1], [1, 2]]) { if (n + a < 0 || n + b > 8) continue; const pa = this.kinds(h, k + a), pb = this.kinds(h, k + b); for (const u of pa) for (const v of pb) P.push([u, v]); } const ok = P.filter(p => this.leftOk(h, p, k)); if (ok.length) q.c = ok; } if (q.p && !this.leftOk(h, q.p[0], k)) delete q.p;
      } if (Object.keys(q).length) o[s] = q;
    }
    if (Object.keys(o).length) this.go('call', f, { c, o, a: {}, ch: ch ? 1 : 0, tg: dd.r && !ch ? 1 : 0, kf: dd.kf && !ch ? 1 : 0, wt: .12 }); else this.pass(f, c, ch);
  }
  /* 種類 k の牌を「ふつう・赤」1枚ずつ */
  kinds(h, k) { const q = h.filter(i => K(i) === k); if (!q.length) return []; const r = this.O.aka ? q.find(MJ.isRed) : undefined, n = q.find(i => i !== r); return [n, r].filter(i => i !== undefined); }
  /* 鳴いたあとに すぐ切れない牌(喰い替え) */
  kuikae(p, k) { if (K(p[0]) === K(p[1])) return [k]; const a = Math.min(K(p[0]), K(p[1])), b = Math.max(K(p[0]), K(p[1])), o = [k]; if (b - a === 1) { if (k === a - 1 && b % 9 < 8) o.push(b + 1); if (k === b + 1 && a % 9 > 0) o.push(a - 1); } return o; }
  leftOk(h, p, k) { const ng = this.kuikae(p, k); return h.some(i => !p.includes(i) && !ng.includes(K(i))); }
  /* だれも声をかけなかった */
  pass(f, c, ch) {
    const G = this.G, k = K(c); S4.forEach(s => { if (s === f) return; if (this.waits(s).includes(k)) { if (G.ri[s]) G.fr[s] = 1; else G.fu[s] = 1; } }); if (ch) { this.rin(f); return; } if (this.dep()) return; if (this.O.ab) { if (G.fst && G.lg.length === 4 && S4.every(s => G.rv[s].length === 1) && K(G.lg[0]) > 26 && K(G.lg[0]) < 31 && G.lg.every(i => K(i) === K(G.lg[0]))) { this.abo('四風連打'); return; } if (G.kn === 4 && !S4.some(s => G.md[s].filter(m => m.t !== 'p' && m.t !== 'c').length === 4)) { this.abo('四開槓'); return; } } this.draw1((f + 1) % 4);
  }
  /* リーチ棒を出す。4人目なら 流局 */
  dep() { const G = this.G, s = G.pr; if (s < 0) return false; G.pr = -1; G.sc[s] -= 1000; G.kb++; G.ip[s] = 1; G.rt[s] = G.lg.length; if (this.O.ab && G.ri.every(Boolean)) { this.abo('四家立直'); return true; } return false; }
  open(s) { const G = this.G; G.fst = 0; G.ip = [0, 0, 0, 0]; }
  meld(s, t, ids, c, f) { const G = this.G, h = G.h[s]; if (this.dep()) return; ids.forEach(i => h.splice(h.indexOf(i), 1)); const rv = G.rv[f]; rv[rv.length - 1][1] |= 2; this.open(s); G.md[s].push({ t, i: ids.concat(c), f, c }); if (t === 'k') G.kn++; this.go('meld', s, { k: t, ng: t === 'k' ? [] : this.kuikae(ids, K(c)) }); }
  rin(s) { this.open(s); this.draw1(s, 1); }
  /* 返事が出そろったか(強い順に 決める) */
  settle() {
    const W = this.W, d = W.d, f = W.s, O = d.o, A2 = d.a, S = [1, 2, 3].map(j => (f + j) % 4).filter(s => O[s]), un = s => A2[s] === undefined; const rs = S.filter(s => A2[s] && A2[s][0] === 'r'); if (S.some(s => O[s].r && un(s)) && !(rs.length && !this.O.dbl && S.filter(s => O[s].r && un(s)).every(s => S.indexOf(s) > S.indexOf(rs[0])))) return;
    if (rs.length) { this.agari(this.O.dbl ? rs : rs.slice(0, 1), f, d.c, { chan: d.ch, tg: d.tg, kf: d.kf }); return; } const pk = S.find(s => A2[s] && (A2[s][0] === 'p' || A2[s][0] === 'k')); if (pk !== undefined) { const h = this.G.h[pk]; if (A2[pk][0] === 'k') this.meld(pk, 'k', h.filter(i => K(i) === K(d.c)), d.c, f); else this.meld(pk, 'p', O[pk].p[A2[pk][1]] || O[pk].p[0], d.c, f); return; } if (S.some(s => (O[s].p || O[s].k) && un(s))) return;
    const ci = S.find(s => A2[s] && A2[s][0] === 'c'); if (ci !== undefined) { this.meld(ci, 'c', O[ci].c[A2[ci][1]] || O[ci].c[0], d.c, f); return; } if (S.some(un)) return; this.pass(f, d.c, d.ch);
  }

  /* ---------- 上がり・流局 ---------- */
  agari(ws, f, c, x) {
    const G = this.G, ts = f < 0, dl = [0, 0, 0, 0], sh = [], hb = G.hb; ws.forEach((s, n) => {
      const r = MJ.judge(this.ctx(s, c, ts, x || {})); if (!r) return; const h = n ? 0 : hb; let gain = 0; const p = MJ.points(r.han, r.fu, r.ym, s === this.dealer(), ts, h); if (ts) S4.forEach(k => { if (k === s) return; const v = p.all !== undefined ? p.all : k === this.dealer() ? p.od : p.on; dl[k] -= v; gain += v; }); else { dl[f] -= p.ron; gain += p.ron; } if (!n) gain += G.kb * 1000; dl[s] += gain;
      const sd = { s, f, c, ts: ts ? 1 : 0, h: G.h[s].filter(i => i !== c), y: r.y, ym: r.ym, han: r.han, fu: r.fu, nm: p.nm, pt: ts ? (p.all !== undefined ? p.all - 100 * h + 'オール' : p.on - 100 * h + '・' + (p.od - 100 * h)) : String(p.tot), tot: p.tot, gain, dora: this.doraI(), ura: G.ri[s] && this.O.ura ? this.uraI() : [] }; if (r.ym) sh.push(['ykm', s, { n: r.y.map(q => q[0]), m: r.ym }]); sh.push(['show', s, sd]);
    }); G.kbw = G.kb; const old = G.sc.slice(); G.kb = 0; this.nxt = null; G.pr = -1; this.seq([['win', ws[0], { w: ws, f, c, ts: ts ? 1 : 0, y: sh.some(q => q[0] === 'ykm') ? 1 : 0 }]].concat(sh, [['pay', ws[0], { o: old, d: dl, w: ws, ren: ws.includes(this.dealer()) ? 1 : 0, up: 0, st: G.kbw }]]));
  }
  ryu() {
    const G = this.G; const nag = S4.filter(s => G.rv[s].length && G.rv[s].every(q => MJ.isT(K(q[0])) && !(q[1] & 2))), tp = S4.filter(s => this.waits(s).length), dl = [0, 0, 0, 0], dn = this.dealer(); let t = '流局'; if (nag.length) { t = '流し満貫'; nag.forEach(s => S4.forEach(k => { if (k === s) return; const v = s === dn || k === dn ? 4000 : 2000; dl[k] -= v; dl[s] += v; })); } else if (tp.length && tp.length < 4) S4.forEach(s => { dl[s] = tp.includes(s) ? 3000 / tp.length : -3000 / (4 - tp.length); });
    this.seq([['ryu', dn, { tp, t, nag }], ['pay', dn, { o: G.sc.slice(), d: dl, w: nag.length ? nag : tp, ren: tp.includes(dn) ? 1 : 0, up: 1, st: 0, rt: nag.length ? '流し満貫' : 'テンパイ ' + tp.length + '人' }]]);
  }
  abo(t) { this.seq([['abo', this.dealer(), { t }]]); this.W.d.ab = 1; }
  flow() { const d = this.W.d; this.nextR(this.W.ph === 'abo' ? 1 : d.ren, this.W.ph === 'abo' ? 1 : d.up); }
  nextR(ren, up) {
    const G = this.G, dn = this.dealer(), end = () => { const mx = Math.max(...G.sc), t = [0, 1, 2, 3].map(j => (Math.max(0, G.e0) + j) % 4).find(s => G.sc[s] === mx); G.sc[t] += G.kb * 1000; G.kb = 0; this.go('fin', t); }; if (!this.O.box && G.sc.some(v => v < 0)) { end(); return; } const last = G.rd >= this.O.n - 1, top = G.sc[dn] >= Math.max(...G.sc); if (last && (this.O.n === 1 || !ren || (top && G.sc[dn] > 25000))) { end(); return; } if (ren) G.hb++; else { G.rd++; G.hb = up ? G.hb + 1 : 0; } this.deal1();
  }

  /* ---------- 目線・カメラ・ポーズ ---------- */
  seeMe() { return ['ykm', 'show'].includes(this.W.ph); }
  focus(s) { const W = this.W; if (W.ph === 'show' || W.ph === 'ykm' || W.ph === 'win') return s === W.s ? null : this.headPos(W.s); if (W.ph === 'disc' || W.ph === 'call') { const p = this.front(W.s, .7); return [p[0], TY, p[1]]; } if (W.ph === 'turn' && W.s !== s && U.hash(Math.floor(this.t / 2.3), s) < .5) return this.handPos(s); return null; }
  camAim(el) {
    if (this.t < 0) return null; const W = this.W; if (W.ph === 'ykm' || W.ph === 'show') { const q = this.seat(W.s), sw = W.ph === 'show', e = RS - (sw ? 1.94 : 1.72 * (1 - .25 * sm(0, 3, el))); return { eye: [q.ux * e, 1.42, q.uz * e], at: [q.ux * RS, 1.12, q.uz * RS], k: 8, f: 1.02, sh: sw ? this.showX() : 0 }; }
    const c = Mj.CAM; return { eye: [0, c[0], c[1]], at: [0, TY, c[2]], k: 4.5, f: c[3] };
  }
  tagAt(s) { const q = this.seat(s); return q.j === 2 ? [.98, 1.0, -1.75] : [q.ux * 1.95, .86, .1]; }
  tagOff() { return ['ykm', 'show', 'pay', 'fin'].includes(this.W.ph); }
  acts() { return this.W.ph === 'call' ? [] : super.acts(); }
  badge(s) { const G = this.G; return G.e0 < 0 ? '' : '<em>' + WN[this.wind(s)] + '</em> ' + fmt(G.sc[s]) + (G.ri[s] ? ' <em class="ri">リーチ</em>' : ''); }
  /* 向かいの人は 少し低く、となりの人は 少し奥に(顔が 画面に入るように) */
  pose(s) { const q = this.seat(s), p = this.pose1(s); if (!p || this.seeMe() || this.W.ov) return p; const n = Math.abs(p.y || 0); return Object.assign(p, q.j === 2 ? { y: Table.SIT - .27 + n * .3 } : q.j ? { z: q.z - .34, y: Table.SIT + n * .3 } : {}); }
  pose1(s) {
    const W = this.W, el = this.el, d = W.d; if (W.ph === 'show' || W.ph === 'ykm') { if (W.s !== s) return null; const k = Math.floor(el / 1.7) % 3, b = Math.abs(Math.sin(el * 6)); return k === 0 || W.ph === 'ykm' ? { y: .12 + b * .2, cheer: 1, eye: 'h', gaze: [0, -.04], armL: null, armR: null } : k === 1 ? { gaze: [Math.sin(el * 3) * .16, 0], htilt: Math.sin(el * 4) * .2, eye: 'n', armL: [.3, 1.2], armR: [2.5 + Math.sin(el * 12) * .3, .2] } : { y: .12 + b * .05, gaze: [0, 0], htilt: .18, eye: 'h', armL: [.95, 1.35], armR: [.95, 1.35] }; }
    if (W.ph === 'win') return d.w.includes(s) ? { cheer: 1, eye: 'h' } : d.f === s || d.f < 0 ? { eye: 'x', mouth: 'o' } : { eye: 'w' }; if (W.ph === 'ryu') return d.tp.includes(s) ? { eye: 'h' } : { eye: 'c' }; return {};
  }

  /* ---------- 牌の絵(机の上) ---------- */
  tile3(x, z, yaw, k, o = {}) {
    R.save(); R.move(x, TY + (o.y || 0), z); R.ry(yaw + (o.side ? PI / 2 : 0)); if (o.pit) R.rx(o.pit); if (o.sc) R.scl(o.sc);
    if (o.st) { at('rbox', 0, h3 / 2, .015, w3 * .9, h3, d3 * .6, IV); at('rbox', 0, h3 / 2, -.022, w3 * .9, h3, d3 * .5, BK); R.restore(); return; }
    at('rbox', 0, d3 * .56, 0, w3 * .97, d3 * .88, h3 * .97, IV); at('box', 0, .012, 0, w3 * .93, .024, h3 * .93, BK); if (o.hi) at('rbox', 0, d3 * .5, 0, w3 * 1.12, d3 * .7, h3 * 1.1, o.hi, { e: 1, r: 0, ns: true }); R.move(0, d3 + .0025, 0); R.rx(-PI / 2); R.decal(CD.tex(k), w3 * .9, h3 * .92, 1, o.dim ? [.72, .72, .76] : null); R.restore();
  }
  cards() {
    const G = this.G, W = this.W, el = this.el, d = W.d, me = this.my; if (this.t < 0 || !W.ph) return; const DL = W.ph === 'deal', shw = W.ph === 'show' || W.ph === 'ykm'; 
    for (const s of S4) {
      const q = this.seat(s); /* 河 */ const V = G.rv[s].filter(r => !(r[1] & 2)); let row = -1, x = 0; V.forEach((r, i) => { const rw = Math.min(2, i / 6 | 0), wk = w3 * RVS, hk = h3 * RVS; if (rw !== row) { row = rw; x = -3 * (wk + .004); } const wd = r[1] & 1 ? hk : wk, o = x + wd / 2; x += wd + .004; let p = this.front(s, .59 + rw * (hk + .006) - (r[1] & 1 ? (hk - wk) / 2 : 0), o), y = 0, pit = 0; const nw = i === V.length - 1 && r === G.rv[s][G.rv[s].length - 1] && W.s === s; if (nw && W.ph === 'disc' && el < .3) { /* 手牌の 抜けた所から 飛んでくる */ const q0 = this.hx[s], f = this.front(s, 1.24, q0 ? q0.o : .3), k = sm(0, .3, el); p = [U.lerp(f[0], p[0], k), U.lerp(f[1], p[1], k)]; y = Math.sin(k * PI) * .2; } this.tile3(p[0], p[1], q.th, this.face1(r[0]), { sc: RVS, side: r[1] & 1, y, pit, hi: nw && (W.ph === 'call' || (W.ph === 'disc' && el > .3)) ? '#ffd23f' : null, dim: r[1] & 4 && !(nw) }); });
      /* リーチ棒 */ if (G.ri[s] && G.pr !== s) { const p = this.front(s, .41); R.save(); R.move(p[0], TY + .012, p[1]); R.ry(q.th); at('rbox', 0, 0, 0, .46, .022, .034, '#fffaf0'); at('sphl', 0, .008, 0, .012, .008, .012, '#e5352d', N0); R.restore(); }
      /* 手牌と 鳴いた牌 */ if (s === me && !(shw && W.s === s)) continue; const h = G.h[s], M = G.md[s], open = (W.ph === 'show' && W.s === s) || (W.ph === 'ryu' && d.tp.includes(s) && el > .7 + this.wind(s) * .3) || (W.ph === 'ykm' && W.s === s) || (W.ph === 'pay' && d.w.includes(s)), dr = W.ph === 'turn' && W.s === s && d.t >= 0 ? 1 : 0, cw = w3 * .9, mw = M.map(m => this.meldT(m, s).reduce((a, t) => a + (t[2] ? 0 : t[1] ? h3 : w3), .03)), n = h.length, vis = DL ? Math.min(n, Math.floor(el / .07)) : n, tot = n * cw + mw.reduce((a, b) => a + b, 0) + (dr ? .04 : 0) + (M.length ? .05 : 0); let o = -tot / 2; if (s === me) continue; const hr = 1.24; if (!open && !DL) { this.hide1(s, hr); continue; }
      for (let i = 0; i < n; i++) { if (i >= vis) break; const p = this.front(s, hr, o + cw / 2 + (dr && i === n - 1 ? .04 : 0)); o += cw; if (open) this.tile3(p[0], p[1], q.th, this.face1(h[i]), {}); else this.tile3(p[0], p[1], q.th, 'jb', { st: 1 }); } if (dr) o += .04; if (M.length) o += .05;
      M.forEach(m => { this.meldT(m, s).forEach(([id, side, up]) => { const wd = side ? h3 : w3; const p = this.front(s, hr + (side ? .02 : 0) - (up ? w3 : 0), o + (up ? -h3 / 2 : wd / 2)); this.tile3(p[0], p[1], q.th, id < 0 ? 'jb' : this.face1(id), { side }); if (!up) o += wd; }); o += .03; });
    }
  }
  /* 相手の手牌(うら向き)。ツモった牌は 少し右に はなして立てる
   *   ツモ切り … 右の牌だけが 消える。手牌は うごかない
   *   手出し   … 手牌の中から 1枚 消えて すき間があく。少しして 右の牌が そこへ入る(抜ける場所は 毎回ばらばら。中身の ヒントには ならない) */
  hide1(s, hr) {
    const G = this.G, W = this.W, d = W.d, q = this.seat(s), M = G.md[s], n = G.h[s].length, n0 = 13 - 3 * M.length, cw = w3 * .9, mw = M.map(m => this.meldT(m, s).reduce((a, t) => a + (t[2] ? 0 : t[1] ? h3 : w3), .03)), L0 = this.hl0(n0, mw), dr = W.ph === 'turn' && W.s === s && d.t >= 0, x = this.hx[s], a = x ? this.t - x.t : 9, at1 = i => L0 + (i + .5) * cw, od = L0 + n0 * cw + GAP + cw / 2; const put = (o, y = 0, yaw = 0) => { const p = this.front(s, hr, o); this.tile3(p[0], p[1], q.th + yaw, 'jb', { st: 1, y }); };
    if (dr) { for (let i = 0; i < n0; i++) put(at1(i)); const k = sm(0, .16, this.el); put(od, (1 - k) * .14); }
    else if (a < HT2 && W.ph !== 'meld' && !(W.ph === 'turn' && W.s === s)) {
      if (x.tg) for (let i = 0; i < n0; i++) put(at1(i)); else { const m = sm(HT1, HT2, a), hole = x.p; if (x.dr) { for (let i = 0; i < n0; i++) if (i !== hole) put(at1(i)); put(U.lerp(od, at1(hole), m), Math.sin(m * PI) * .22); } else for (let i = 0; i <= n0; i++) if (i !== hole) put(at1(i) - (i > hole ? m * cw : 0)); }
    } else for (let i = 0; i < n; i++) put(at1(i));
    let o = L0 + n0 * cw + GAP + cw + .05; M.forEach(m => { this.meldT(m, s).forEach(([id, side, up]) => { const wd = side ? h3 : w3, p = this.front(s, hr + (side ? .02 : 0) - (up ? w3 : 0), o + (up ? -h3 / 2 : wd / 2)); this.tile3(p[0], p[1], q.th, id < 0 ? 'jb' : this.face1(id), { side }); if (!up) o += wd; }); o += .03; });
  }
  hl0(n0, mw) { return -(n0 * w3 * .9 + GAP + w3 * .9 + (mw.length ? .05 : 0) + mw.reduce((a, b) => a + b, 0)) / 2; }
  /* 捨てた瞬間: どこから 抜けたかを おぼえる */
  cutFx(s, d) { const M = this.G.md[s], n0 = 13 - 3 * M.length, mw = M.map(m => this.meldT(m, s).reduce((a, t) => a + (t[2] ? 0 : t[1] ? h3 : w3), .03)), L0 = this.hl0(n0, mw), p = Math.floor(U.hash(this.W.pn, s * 7 + 3) * (d.dr ? n0 : n0 + 1)), cw = w3 * .9; this.hx[s] = { t: this.t, tg: d.tg, dr: d.dr, p, o: d.tg ? L0 + n0 * cw + GAP + cw / 2 : L0 + (p + .5) * cw }; }
  /* 鳴きの ならび: [牌, 横向き, 上に重ねる]。だれから鳴いたかで 横向きの場所が変わる */
  meldT(m, s) { if (m.t === 'a') return [[-1], [m.i[1]], [m.i[2]], [-1]]; const j = (m.f - s + 4) % 4, own = m.i.filter(i => i !== m.c && i !== m.ad), o = own.map(i => [i]); if (m.t === 'c') o.sort((a, b) => a[0] - b[0]); const at0 = j === 3 ? 0 : j === 2 ? 1 : o.length; o.splice(at0, 0, [m.c, 1]); if (m.ad !== undefined) o.splice(at0 + 1, 0, [m.ad, 1, 1]); return o; }

  /* ---------- 画面の下の手牌 ---------- */
  hand(o) {
    const h = this.hd, ids = o ? o.ids : []; h.o = o; const wk = L.w + 'x' + L.h + 'x' + L.rem + (o ? '|' + (o.mw || 0) : ''); if (h.wk !== wk) { h.wk = wk; h.W = this.uH.clientWidth; } const key = ids.join() + '|' + h.W + '|' + (o ? [o.gap, o.mw, o.dim].join() : '') + '|' + ids.map(i => (this.sel.has(i) ? 's' : '') + (o.on && !o.on(i) ? 'x' : '') + (o.hot && o.hot(i) ? 'h' : '')).join() + '|' + h.hov + '|' + h.cur; if (h.key === key) return; h.key = key;
    const rem = L.rem, n = ids.length, gap = o && o.gap ? rem * 1.1 : 0, W = h.W - (o && o.mw ? o.mw + rem * 1.2 : 0), cw = Math.min(5.7 * rem, (W - gap) / Math.max(o && o.mw ? n : 14, 1)), tw = cw * n + gap, x0 = o && o.mw ? Math.max(0, (W - tw) / 2) : (h.W - tw) / 2; h.cw = cw; h.sp = cw; h.x0 = x0; h.gap = gap; const live = new Set(ids);
    for (const [id, e] of h.el) if (!live.has(id)) { h.el.delete(id); e.remove(); }
    ids.forEach((id, i) => { let e = h.el.get(id); if (!e) { e = document.createElement('div'); e.className = 'cd mjt'; e.appendChild(CD.el(this.face1(id), 1)); this.uH.appendChild(e); h.el.set(id, e); } const hov = i === h.hov || i === h.cur, up = this.sel.has(id) ? 1.5 : hov ? .7 : 0; e.style.width = (cw - rem * .16).toFixed(1) + 'px'; e.style.transform = 'translate(' + (x0 + cw * i + (gap && i === n - 1 ? gap : 0)).toFixed(1) + 'px,' + (-up * rem).toFixed(1) + 'px)'; e.classList.toggle('no', !!(o.on && !o.on(id))); e.classList.toggle('sel', this.sel.has(id)); e.classList.toggle('dr', !!(o.hot && o.hot(id))); e.classList.toggle('cur', i === h.cur); });
  }
  handAt(p) { const h = this.hd, n = h.ids.length; if (!n) return -1; let x = 0, e = this.uH; while (e && e.id !== 'app') { x += e.offsetLeft; e = e.offsetParent; } const q = p.x - x - h.x0; if (q < -h.cw * .3 || q > h.cw * (n + .3) + h.gap) return -1; if (h.gap && q > h.cw * (n - 1) + h.gap * .5) return n - 1; return cl(Math.floor(q / h.cw), 0, n - (h.gap ? 2 : 1)); }
  myTurn() { return this.W.ph === 'turn' && this.mine() && !this.G.ri[this.me]; }
  okCut(id) { const d = this.W.d; return !(d.ng || []).includes(K(id)) && (!this.rcm || d.rc.includes(K(id))); }
  onCard(id) { if (!this.myTurn()) { A.play('tick'); this.sel = this.sel.has(id) ? new Set() : new Set([id]); return; } if (!this.okCut(id)) { A.play('ng'); return; } if (this.sel.has(id) || !L.touch) { this.doCut(id); return; } A.play('tick'); this.sel = new Set([id]); }
  onFlick(id) { if (this.myTurn() && this.okCut(id)) this.doCut(id); else this.onCard(id); }
  doCut(id) { this.sel.clear(); this.send(this.rcm ? 'ri' : 'd', id); this.rcm = false; }

  /* ---------- 文字とボタン ---------- */
  paint() {
    const G = this.G, W = this.W, d = W.d, me = this.me, el = this.el, ip = this.in && this.t > 0 && !W.ov, nm = s => esc(this.nm(s)), play = ['turn', 'disc', 'call', 'meld', 'win'].includes(W.ph), my = W.ph === 'turn' && this.mine(), T1 = (id, c = '') => '<img class="mji ' + c + '" src="' + src(this.face1(id)) + '">';
    if (!my) this.rcm = false; const dk = this.doraI().map(i => MJ.next(K(i))), h = ip ? G.h[me] : [], n0 = W.ph === 'deal' ? Math.min(h.length, Math.floor(el / .07)) : h.length, dr = my && d.t >= 0, ids = dr ? h.filter(i => i !== d.t).concat(d.t) : h.slice(0, n0), big = ip && (play || W.ph === 'deal' || W.ph === 'ryu'); [...this.sel].forEach(i => { if (!h.includes(i)) this.sel.delete(i); });
    /* 自分の鳴いた牌 */ const mh = big ? G.md[me].map(m => '<span class="m">' + this.meldT(m, me).map(([id, sd, up]) => '<i class="' + (sd ? 'sd' : '') + (up ? ' up' : '') + '"><img src="' + src(id < 0 ? 'jb' : this.face1(id)) + '"></i>').join('') + '</span>').join('') : ''; if (this.set1(this.uMd, 'md', mh, 'mj-md') || this.mwk !== L.w + mh.length) { this.mwk = L.w + mh.length; this.mw = mh ? this.uMd.offsetWidth : 0; }
    this.hand(big ? { ids, gap: dr, mw: this.mw, on: my && !G.ri[me] ? i => this.okCut(i) : null, hot: i => dk.includes(K(i)) || (this.O.aka && MJ.isRed(i)) } : null);
    /* 局と のこり・ドラ(左上) */ const mid = this.t > 0 && G.e0 >= 0 && !this.tagOff() ? '<b>' + this.rn() + '</b><span>' + [G.hb ? G.hb + '本場' : '', G.kb ? '供託' + G.kb : ''].filter(Boolean).join(' ') + '</span><u>のこり<b>' + G.wl.length + '</b></u>' : ''; this.set1(this.uMid, 'mid', mid, 'mj-mid' + (mid ? ' on' : ''));
    this.set1(this.uDo, 'do', this.t > 0 && G.e0 >= 0 && !this.tagOff() ? '<small>ドラ表示</small>' + S4.concat(4).map(i => i <= G.kn ? '<img src="' + src(this.dKey(i)) + '">' : '').join('') : '', 'mj-do'); this.round(''); this.mePl(ip && !this.tagOff() && G.e0 >= 0 ? '<em class="wd' + (this.wind(me) ? '' : ' oya') + '">' + WN[this.wind(me)] + '</em>' + fmt(G.sc[me]) + (G.ri[me] ? '<em class="ri">リーチ</em>' : '') : '');
    /* 待ち */ let wt = ''; if (ip && play && W.ph !== 'win') { const s1 = my && this.sel.size === 1 ? [...this.sel][0] : undefined; let w = [], fz = false; if (my && s1 !== undefined) { const c = h.filter(i => i !== s1), q = c.join(); if (this.wq !== q) { this.wq = q; this.wv = MJ.waits(MJ.cnt(c), G.md[me].length); } w = this.wv; fz = w.length && (this.furi(me, w) || w.includes(K(s1))); } else if (!my) { w = this.waits(me); fz = w.length && this.furi(me, w); } if (w.length) { const v = this.vis(me); wt = '<small>待ち</small>' + w.map(k => '<span><img src="' + src('j' + k) + '">' + Math.max(0, 4 - v[k]) + '</span>').join('') + (fz ? '<em>フリテン</em>' : ''); } } this.set1(this.uWt, 'wt', wt, 'mj-wt' + (wt ? ' on' : ''));
    /* 持ち時間 */ const nd = ip && this.need(me) && this.isMe(me) && !this.demo; let tm = ''; if (nd && !(W.ph === 'turn' && G.ri[me] && !d.ts && !d.ak.length)) { const a = TURN - (el - (d.wt || 0)), b = G.bk[me]; tm = a > 0 ? '<b>' + Math.ceil(a) + '</b>' + (b > 0 ? '<span>＋' + Math.ceil(b) + '</span>' : '') : '<b class="hot">' + Math.max(0, Math.ceil(b + a)) + '</b>'; const lf = a > 0 ? 99 : Math.ceil(b + a); if (lf < 6 && lf !== this.lsc) { this.lsc = lf; A.play('tick'); } } this.set1(this.uTm, 'tm', tm, 'mj-tm' + (tm ? ' on' : ''));
    /* ボタン */ const B = []; let m = '', cs = ''; if (my) {
      if (G.ri[me]) m = ''; else { m = this.rcm ? 'リーチ！ <b>切る牌</b>を えらぼう' : this.sel.size ? 'もう一度タップで <b>切る</b>' : L.touch ? '切る牌を <b>タップ</b>' : '切る牌を <b>クリック</b>'; cs = 'my'; } if (d.ts) B.push({ k: 'ts', h: 'ツモ', c: 'red' }); if (d.rc.length) B.push(this.rcm ? { k: 'rx', h: 'もどる' } : { k: 'rc', h: 'リーチ', c: 'yel' }); d.ak.forEach(k => B.push({ k: 'ak' + k, h: 'カン' })); d.kk.forEach(i => B.push({ k: 'kk' + i, h: 'カン' })); if (d.k9) B.push({ k: 'k9', h: '九種九牌' });
    } else if (W.ph === 'call' && nd && d.o[me]) { const o = d.o[me]; if (this.nc && !o.r) { if (this.ncS !== W.pn) { this.ncS = W.pn; this.send('no'); } } else { m = o.r ? '<b>上がれる！</b>' : '鳴きますか？'; cs = 'my'; if (o.r) B.push({ k: 'r', h: 'ロン', c: 'red' }); if (o.k) B.push({ k: 'k', h: 'カン' }); if (o.p) B.push({ k: 'p', h: 'ポン', c: 'yel' }); if (o.c) B.push({ k: 'c', h: 'チー', c: 'tea' }); B.push({ k: 'no', h: 'パス', c: 'gry' }); } }
    if (W.ph !== 'call' || !nd) this.pk = null; if (this.pk && nd) { const q = d.o[me][this.pk]; this.ask({ id: this.pk + W.pn, ttl: 'どれで ' + (this.pk === 'p' ? 'ポン' : 'チー') + '？', c: 'mjq', opts: q.map((p, i) => ({ v: i, h: (this.pk === 'c' ? p.concat(d.c).sort((a, b) => a - b) : p.concat(d.c)).map(i => T1(i, i === d.c ? 'cl' : '')).join('') })), on: i => { const k = this.pk; this.pk = null; this.ask(null); this.send(k, i); } }); } else this.ask(null);
    this.tell(this.pk ? '' : m, cs); this.info(''); this.btns(this.pk ? [] : B, k => { if (k === 'rc') { this.rcm = true; this.sel.clear(); A.play('ui'); } else if (k === 'rx') { this.rcm = false; A.play('back'); } else if (/^ak/.test(k)) this.send('ak', +k.slice(2)); else if (/^kk/.test(k)) this.send('kk', +k.slice(2)); else if ((k === 'c' || k === 'p') && d.o && d.o[me][k].length > 1) { this.pk = k; A.play('ui'); } else if (k === 'c' || k === 'p') this.send(k, 0); else { H.vib(30); this.send(k); } });
    this.set1(this.uNc, 'nc', '鳴き<b>' + (this.nc ? 'なし' : 'あり') + '</b>', 'mj-nc' + (this.nc ? ' on' : '')); this.uNc.style.display = ip && play ? '' : 'none'; this.showP(T1); this.payP(); this.ykP();
  }
  dKey(i) { return this.face1(this.G.dw[4 + i]); }
  /* 上がった人の 手と役を 1つずつ見せる */
  /* 役の板の 左の あいている所の まん中 */
  showX() { const x = this.uSh.offsetLeft, w = this.ui.offsetWidth; return x > 0 && w > 0 ? x / w - 1 : -.6; }
  showP(T1) {
    const W = this.W, d = W.d, el = this.el; if (W.ph !== 'show') { this.set1(this.uSh, 'sh', '', 'mj-show'); return; } const n = d.y.length, st = stepT(n), k = Math.floor((el - .9) / st), T = .9 + n * st + .15, s = W.s;
    const hd = '<h4><i>' + TW.Mo.SP[this.who(s).sp].e + '</i>' + esc(this.nm(s)) + '<em class="' + (d.ts ? 'ts' : 'rn') + '">' + (d.ts ? 'ツモ' : 'ロン') + '</em></h4>', tl = '<div class="tl">' + d.h.map(i => T1(i)).join('') + this.G.md[s].map(m => '<span class="m">' + this.meldT(m, s).map(([id]) => id < 0 ? '<img class="mji" src="' + src('jb') + '">' : T1(id)).join('') + '</span>').join('') + T1(d.c, 'win') + '</div>', dr = '<div class="dl"><small>ドラ表示</small>' + d.dora.map(i => T1(i)).join('') + (d.ura.length ? '<small>裏</small>' + d.ura.map(i => T1(i)).join('') : '') + '</div>';
    const y = '<ul class="' + (n > 6 ? 'tw' : '') + '">' + d.y.map((q, i) => '<li class="' + (i <= k ? 'on' : '') + '"><span>' + q[0] + '</span><b>' + (d.ym ? (q[1] > 13 ? 'ダブル役満' : '役満') : q[1] + '翻') + '</b></li>').join('') + '</ul>', t = '<div class="tt' + (el > T ? ' on' : '') + '">' + (d.ym ? '' : '<span>' + (d.fu ? d.fu + '符 ' : '') + d.han + '翻</span>') + (d.nm ? '<em>' + d.nm + '</em>' : '') + '<b>' + d.pt + (d.ts && !/オール/.test(d.pt) ? '' : '') + '<small>点</small></b></div>'; this.set1(this.uSh, 'sh', hd + tl + dr + y + t, 'mj-show on');
  }
  /* 点の うごき */
  payP() {
    const W = this.W, d = W.d, el = this.el; if (W.ph !== 'pay') { if (this.kk.py) { this.kk.py = ''; this.uPy.innerHTML = ''; this.uPy.className = 'mj-pay'; } return; } const rk = v => S4.map(s => S4.filter(k => v[k] > v[s] || (v[k] === v[s] && this.order(k) < this.order(s))).length), nw = S4.map(s => d.o[s] + d.d[s]), r0 = rk(d.o), r1 = rk(nw), key = 'p' + W.pn;
    if (this.kk.py !== key) { this.kk.py = key; const tr = []; const lo = S4.filter(s => d.d[s] < 0), hi = S4.filter(s => d.d[s] > 0); lo.forEach(s => { let a = -d.d[s]; hi.forEach((h, i) => { const v = i === hi.length - 1 ? a : Math.min(a, Math.round(a * d.d[h] / hi.reduce((q, k) => q + d.d[k], 0) / 100) * 100); a -= v; if (v) tr.push([s, h, v]); }); }); this.uPy.innerHTML = '<h4>' + (d.rt || '点の うけわたし') + '</h4><div class="rows">' + S4.map(s => '<div class="rw2' + (s === this.me ? ' me' : '') + '" data-s="' + s + '" style="--c:' + this.col(s) + '"><em></em><i>' + TW.Mo.SP[this.who(s).sp].e + '</i><span>' + esc(this.nm(s)) + '</span><u class="' + (d.d[s] > 0 ? 'up' : 'dn') + '">' + (d.d[s] ? (d.d[s] > 0 ? '＋' : '−') + fmt(Math.abs(d.d[s])) : '') + '</u><b></b></div>').join('') + tr.map(([a, b, v]) => '<div class="fly" data-a="' + a + '" data-b="' + b + '">' + fmt(v) + '</div>').join('') + '</div>' + (d.st ? '<p>リーチ棒 ' + d.st + '本ぶんも もらいます</p>' : ''); this.uPy.className = 'mj-pay on'; this.pe = [...this.uPy.querySelectorAll('.rw2')]; this.fe = [...this.uPy.querySelectorAll('.fly')]; }
    const hh = this.pe[0].offsetHeight + L.rem * .5, mv = sm(3.1, 3.6, el), dn = sm(.7, 1.4, el), u2 = sm(2.1, 2.9, el), fl = sm(1.25, 2.1, el); this.pe.forEach(e => { const s = +e.dataset.s, y = U.lerp(r0[s], r1[s], mv) * hh, v = d.d[s] < 0 ? d.o[s] + Math.round(d.d[s] * dn / 100) * 100 : d.o[s] + Math.round(d.d[s] * u2 / 100) * 100; e.style.transform = 'translateY(' + y.toFixed(1) + 'px)'; const t = fmt(v), k = mv > .5 ? r1[s] : r0[s]; if (e.lastChild.textContent !== t) e.lastChild.textContent = t; if (e.firstChild.textContent !== String(k + 1)) e.firstChild.textContent = k + 1; e.classList.toggle('neg', v < 0); const c = e.children[3]; c.style.opacity = d.d[s] < 0 ? sm(.5, .7, el) : sm(2.0, 2.2, el); }); this.fe.forEach((e, i) => { const a = r0[+e.dataset.a] * hh, b = r0[+e.dataset.b] * hh, k = fl; e.style.opacity = el > .9 && el < 2.15 ? 1 : 0; e.style.transform = 'translate(' + (Math.sin(k * PI) * -L.rem * 4).toFixed(1) + 'px,' + (U.lerp(a, b, k) + L.rem * .6).toFixed(1) + 'px)'; void i; });
  }
  order(s) { return (s - Math.max(0, this.G.e0) + 4) % 4; }
  /* 役満の 大きな文字 */
  ykP() { const W = this.W, d = W.d, el = this.el; if (W.ph !== 'ykm') { if (this.kk.yk) { this.kk.yk = ''; this.uYk.innerHTML = ''; this.uYk.className = 'mj-ykm'; } return; } const i = Math.min(d.n.length - 1, Math.floor(Math.max(0, el - .7) / 1.9)), k = W.pn + ':' + (el < .7 ? 'x' : i); if (this.kk.yk === k) return; this.kk.yk = k; this.uYk.className = 'mj-ykm on'; const nm = d.n[i]; this.uYk.innerHTML = el < .7 ? '<div class="dk"></div>' : '<div class="ray"></div><div class="nmz n' + Math.min(9, nm.length) + '">' + [...nm].map((c, j) => '<b style="animation-delay:' + (j * .11).toFixed(2) + 's">' + c + '</b>').join('') + '</div><div class="ymt">' + (d.m > 1 ? ['', '', 'ダブル', 'トリプル', '4倍', '5倍', '6倍'][Math.min(6, d.m)] : '') + '役満</div>'; }
  deco(dt) { const W = this.W; if ((W.ph === 'show' || W.ph === 'ykm') && Math.random() < dt * (W.ph === 'ykm' ? 40 : 9)) { const q = this.seat(W.s), o = U.rr(-1.5, 1.5), r = U.rr(1.0, 1.35); FX.add({ x: q.x * r + q.uz * o, y: 2.3 + Math.random() * .5, z: q.z * r - q.ux * o, vx: U.rr(-.2, .2), vy: -.8, vz: U.rr(-.2, .2), life: 2, s0: .1, s1: .06, col: U.pick(['#ffd23f', '#ff8fc0', '#7ad9ff', '#ffffff']), k: 3, rot: Math.random() * 6, vr: 3, g: .6 }); } }
  hon_mj([k, s, x]) { void x; const t = { p: 'ポン！', c: 'チー！', k: 'カン！', r: 'リーチ！' }[k]; if (t) { this.bub(s, t, 1500); A.say && A.say(t.replace('！', ''), 1.2); } }
}
/* 画面の文字の中で使う 小さな牌の絵 */
const URLS = {}; const src = k => URLS[k] || (URLS[k] = CD.el(k, .5).toDataURL());
const stepT = n => Math.min(.62, 4.6 / Math.max(1, n));

/* ---------- CPU ---------- */
const cpuTurn = (g, d, s) => {
  const G = g.G, h = G.h[s], k = G.md[s].length, vis = g.vis(s), T = g.scary(s), dora = g.doraI().map(i => MJ.next(K(i))), rw = 27 + (G.rd >> 2), sw = 27 + g.wind(s); if (d.ts) return ['ts']; if (G.ri[s]) { if (d.ak.length) return ['ak', d.ak[0]]; return ['d', d.t]; } const c = MJ.cnt(h); if (d.k9 && MJ.sh13(c) > 2 && MJ.shN(c, 0) > 2) return ['k9'];
  if (!T.length) { for (const x of d.ak) { const c2 = c.slice(), b = MJ.sh(c, k); c2[x] = 0; if (MJ.shN(c2, k + 1) <= b) return ['ak', x]; } if (g.lv > 0) for (const i of d.kk) { const c2 = c.slice(); c2[K(i)]--; if (MJ.shN(c2, k) <= MJ.shN(c, k)) return ['kk', i]; } }
  const plan = k && !G.md[s].every(m => m.t === 'a') ? MJ.plan({ h, m: G.md[s], vis, rw, sw, o: g.R0, lv: g.lv }) : '', id = MJ.pickCut({ h, k, m: G.md[s], vis, dora, rw, sw, T, lv: g.lv, no: d.ng, plan });
  if (d.rc.length) { let b = null, bn = 0; for (const x of d.rc) { const c2 = c.slice(); c2[x]--; const n = MJ.waits(c2, k).reduce((a, w) => a + 4 - vis[w], 0) + (dora.includes(x) ? -1 : 0); if (n > bn) { bn = n; b = x; } } if (b !== null && bn > (g.lv > 1 ? 2 : 1) && (g.lv < 2 || !T.length || bn > 3)) { const q = h.filter(i => K(i) === b); return ['ri', q.find(i => !MJ.isRed(i)) !== undefined ? q.find(i => !MJ.isRed(i)) : q[0]]; } } return ['d', id];
};
const cpuCall = (g, d, s) => {
  const o = d.o[s], G = g.G; if (!o) return ['no']; if (o.r) return ['r']; if (g.demo) return ['no']; const h = G.h[s], k = G.md[s].length, c = MJ.cnt(h), b = MJ.sh(c, k), vis = g.vis(s), rw = 27 + (G.rd >> 2), sw = 27 + g.wind(s), kc = K(d.c); if (b <= 0 && !k) return ['no']; if (g.scary(s).length && g.lv > 0 && b > 1) return ['no']; if (g.rnd01(s + 9) > [.4, .8, .95][g.lv]) return ['no'];
  let best = null, bv = b; const tr = (t, list) => (list || []).forEach((p, i) => { const h2 = h.filter(x => !p.includes(x)), ng = g.kuikae(p, kc), c2 = MJ.cnt(h2); let m = 99; for (let q = 0; q < 34; q++) { if (!c2[q] || ng.includes(q)) continue; c2[q]--; m = Math.min(m, MJ.shN(c2, k + 1)); c2[q]++; } if (m >= bv) return; const pl = MJ.plan({ h: h2, m: G.md[s].concat({ t, i: p.concat(d.c) }), vis, rw, sw, o: g.R0, lv: g.lv, hot: -1 }); if (!pl) return; if (pl !== 'y' && b < 2 && !k && g.lv > 1) return; bv = m; best = [t, i]; }); tr('p', o.p); tr('c', o.c); return best || ['no'];
};

/* 目の高さ・手前からの距離・見る所・画角 */
Mj.CAM = [1.85, 2.95, .2, .9];
/* ---------- 場面 ---------- */
Mj.PH = {
  deal: { on(g) { A.play('tiles'); g.sel.clear(); g.wc = {}; H.banner(g.rn() + (g.G.hb ? '　' + g.G.hb + '本場' : ''), 'cbn', 1500); g.cue(1.0, () => A.play('tiles')); }, t: 2.3, out: g => g.draw1(g.dealer()) },
  turn: {
    strict: 1, lim: (g, d, s) => TURN + g.G.bk[s], over: (g, d, s) => ['d', d.t >= 0 && !g.G.ri[s] ? d.t : d.t >= 0 ? d.t : g.G.h[s].slice().reverse().find(i => !d.ng.includes(K(i)))],
    on(g, d, s) { if (g.mine() && !g.G.ri[s]) A.play('turn'); g.pk = null; }, think: (g, d, s) => g.G.ri[s] ? .5 : (g.demo ? .5 : .42) + g.rnd01(s) * (g.demo ? .25 : .75), cpu: cpuTurn,
    step(g, d, el) { const s = g.W.s; if (g.hu(s) && g.G.ri[s] && !d.ts && !d.ak.length && el > .65) { g.cut(s, d.t); return true; } return false; },
    act(g, s, k, v, d, el) {
      const G = g.G, h = G.h[s]; if (k === 'ts') { if (!d.ts) return; g.use(s, el); g.agari([s], -1, d.t, { rin: d.rs }); return; } if (k === 'k9') { if (d.k9) g.abo('九種九牌'); return; }
      if (k === 'ak') { if (!d.ak.includes(v)) return; g.use(s, el); const q = h.filter(i => K(i) === v); G.h[s] = h.filter(i => K(i) !== v); g.sort(s); G.md[s].push({ t: 'a', i: q, f: s }); G.kn++; g.open(s); g.go('meld', s, { k: 'a', ng: [] }); return; }
      if (k === 'kk') { if (!d.kk.includes(v)) return; g.use(s, el); h.splice(h.indexOf(v), 1); g.sort(s); const m = G.md[s].find(m => m.t === 'p' && K(m.i[0]) === K(v)); m.t = 'k'; m.i.push(v); m.ad = v; G.kn++; g.go('meld', s, { k: 'k', ad: v, ng: [] }); return; }
      if (k !== 'd' && k !== 'ri') return; if (!h.includes(v) || d.ng.includes(K(v)) || (G.ri[s] && v !== d.t)) return; if (k === 'ri' && (!d.rc.includes(K(v)) || G.ri[s])) return; g.use(s, el); g.cut(s, v, k === 'ri');
    }, demoCard: (g, a) => a[0] === 'd' || a[0] === 'ri' ? a[1] : undefined, demoBtn: (g, a) => a[0]
  },
  disc: { on(g, d, s) { g.cutFx(s, d); g.cue(.24, () => A.play('tile')); if (d.r) { A.play('stick'); g.cue(.15, () => { g.hon_mj(['r', s]); H.banner('リーチ！', 'cbn', 1100); A.play('big'); }); } }, t: (g, d) => d.r ? 1.25 : .44, out: (g, d, s) => g.react(s, d.c) },
  call: { strict: 1, who: (g, d) => Object.keys(d.o).map(Number).filter(s => d.a[s] === undefined), lim: (g, d, s) => TURN + g.G.bk[s], over: () => ['no'], think: (g, d, s) => d.o[s] && d.o[s].r ? .35 : .3 + g.rnd01(s) * .45, on(g, d) { if (d.o[g.me] && g.isMe(g.me) && !(g.nc && !d.o[g.me].r)) A.play(d.o[g.me].r ? 'big' : 'turn'); }, cpu: cpuCall, act(g, s, k, v, d, el) { const o = d.o[s]; if (!o || d.a[s] !== undefined) return; if (k === 'r' ? !o.r : k === 'p' ? !o.p : k === 'k' ? !o.k : k === 'c' ? !o.c : k !== 'no') return; g.use(s, el - (d.wt || 0)); d.a[s] = [k, v | 0]; if (k === 'no' && o.r) { if (g.G.ri[s]) g.G.fr[s] = 1; else g.G.fu[s] = 1; } g.settle(); }, demoBtn: (g, a) => a[0] },
  meld: { on(g, d, s) { A.play('tile'); g.cue(.06, () => { g.hon_mj([d.k === 'a' ? 'k' : d.k, s]); A.play(d.k === 'p' ? 'use' : d.k === 'c' ? 'pop' : 'dodon'); if (d.k !== 'p' && d.k !== 'c') g.cue(.4, () => A.play('kira')); }); }, t: (g, d) => d.k === 'a' || d.k === 'k' ? 1.0 : .75, out(g, d, s) { const G = g.G; if (d.ad !== undefined) { g.react(s, d.ad, 1); return; } if (d.k === 'a' || d.k === 'k') { g.rin(s); return; } g.go('turn', s, { t: -1, rs: 0, ts: 0, ak: [], kk: [], rc: [], k9: 0, ng: d.ng }); void G; } },
  win: { on(g, d, s) { A.play('dodon'); R.shake(.12); H.vib(60); d.w.forEach(k => { if (k !== g.my) g.bub(k, d.ts ? 'ツモ！' : 'ロン！', 2000); }); H.banner(d.ts ? 'ツモ' : d.w.length > 1 ? 'ダブロン' : 'ロン', 'mjbn ' + (d.ts ? 'ts' : 'rn'), 1700); if (A.say) A.say(d.ts ? 'ツモ' : 'ロン', 1); g.cue(.5, () => { const p = d.f >= 0 ? g.front(d.f, .7) : g.front(s, .9); FX.burst(p[0], TY + .3, p[1], 22, { col: ['#ffe14a', '#ffffff', '#ff8a3d'], sp: 3.6, k: 3, s: .17, life: .7, g: 4 }); }); }, t: (g, d) => d.y ? 1.5 : 1.9 },
  ykm: { on(g, d, s) { A.play('gong'); R.shake(.3); H.vib(150); d.n.forEach((n, i) => g.cue(.7 + i * 1.9, () => { A.play('dodon'); A.play('boom'); R.shake(.35); H.vib([60, 40, 120]); const q = g.seat(s); FX.burst(q.x * .9, 1.5, q.z * .9, 40, { col: ['#ffd23f', '#ffffff', '#ff5a4a'], sp: 6, k: 3, s: .26, life: 1, g: 3 }); [...n].forEach((c, j) => g.cue(.7 + i * 1.9 + j * .11, () => A.play('taiko'))); g.cue(1.4 + i * 1.9, () => A.play('kira')); })); }, t: (g, d) => .7 + d.n.length * 1.9 + .5 },
  show: { on(g, d, s) { A.play('fan'); const n = d.y.length, st = stepT(n); d.y.forEach((q, i) => g.cue(.9 + i * st, () => A.play('yaku'))); g.cue(.9 + n * st + .15, () => { A.play(d.nm ? 'big' : 'coin'); if (d.nm) { A.play('dodon'); R.shake(.12); } const q = g.seat(s); FX.burst(q.x * .85, 1.6, q.z * .85, 26, { col: ['#ffd23f', '#ff8fc0', '#7ad9ff', '#ffffff'], sp: 4, k: 3, s: .18, life: .9, g: 3 }); }); }, t: (g, d) => .9 + d.y.length * stepT(d.y.length) + .15 + (d.nm ? 3.2 : 2.7) },
  pay: { in(g, d) { S4.forEach(s => { g.G.sc[s] += d.d[s]; }); }, on(g, d) { if (d.d.some(Boolean)) { g.cue(.7, () => A.play('chip')); g.cue(1.3, () => A.play('whoosh')); g.cue(2.1, () => A.play('coins')); } }, t: (g, d) => d.d.some(Boolean) ? 4.7 : 2 },
  ryu: { on(g, d) { A.play('drop'); H.banner(d.t, 'cbn', 2000); d.tp.forEach(s => g.cue(.7 + g.wind(s) * .3, () => { A.play('tile'); g.bub(s, 'テンパイ', 1600); })); }, t: 3.0 },
  abo: { on(g, d) { A.play('drop'); H.banner(d.t, 'cbn', 2200); }, t: 2.6 },
  fin: { on: () => A.play('end'), t: 1.4, out(g) { g.finish(g.G.sc.slice(), ''); } }
};

/* ---------- 役の一覧 ---------- */
const YL = [['1翻', [['リーチ', '鳴かずに あと1枚で 宣言。1000点を出す'], ['一発', 'リーチのあと 1まわり以内に 上がる'], ['ツモ', '鳴かずに 自分で 引いて上がる'], ['平和（ピンフ）', '順番の組4つ＋役のない頭。両がわ待ち'], ['タンヤオ', '2〜8だけで作る'], ['一盃口', '同じ順番の組が 2つ（鳴くとダメ）'], ['役牌', '白・發・中・場の風・自分の風を 3枚'], ['海底・河底', 'いちばん最後の牌で 上がる'], ['嶺上開花', 'カンで 引いた牌で 上がる'], ['搶槓', '人が 足した カンの牌で ロン']]],
  ['2翻', [['ダブルリーチ', 'いちばん はじめの番で リーチ'], ['七対子', 'ちがう 2枚組を 7つ'], ['三色同順', '同じ数字の並びを 萬・筒・索で（鳴くと1翻）'], ['一気通貫', '同じ種類で 1〜9（鳴くと1翻）'], ['チャンタ', '全部の組に 1・9・字牌（鳴くと1翻）'], ['対々和', '同じ牌3枚の組を 4つ'], ['三暗刻', '自分で そろえた3枚組が 3つ'], ['三色同刻', '同じ数字の3枚組を 萬・筒・索で'], ['三槓子', 'カンを 3つ'], ['小三元', '白發中のうち 2つが3枚、1つが頭'], ['混老頭', '1・9・字牌だけ']]],
  ['3翻', [['混一色（ホンイツ）', '1種類の数牌と 字牌だけ（鳴くと2翻）'], ['純チャン', '全部の組に 1か9（鳴くと2翻）'], ['二盃口', '一盃口が 2つ（鳴くとダメ）']]], ['6翻', [['清一色（チンイツ）', '1種類の数牌だけ（鳴くと5翻）']]],
  ['役満', [['国士無双', '1・9・字牌を 全種類'], ['四暗刻', '自分で そろえた3枚組が 4つ'], ['大三元', '白・發・中を 全部3枚'], ['四喜和', '東南西北を そろえる'], ['字一色', '字牌だけ'], ['清老頭', '1と9だけ'], ['緑一色', '緑の牌だけ'], ['九蓮宝燈', '1種類で 1112345678999＋1枚'], ['四槓子', 'カンを 4つ'], ['天和・地和', 'はじめの1枚で もう 上がり']]],
  ['ローカル役（「あり」のとき）', [['人和 5翻', '自分の番が来る前に ロン'], ['三連刻 2翻', '続いた数字の3枚組が 3つ'], ['一色三順 3翻', '同じ順番の組が 3つ（鳴くと2翻）'], ['五門斉 2翻', '萬・筒・索・風・三元を 全部使う'], ['燕返し 1翻', 'リーチの宣言牌で ロン'], ['槓振り 1翻', 'カンのあとの捨て牌で ロン'], ['十三不塔 役満', '配られた14枚が 頭1つ以外 バラバラ'], ['大車輪 役満', '筒子の2〜8を 2枚ずつ'], ['四連刻 役満', '続いた数字の3枚組が 4つ'], ['紅孔雀 役満', '索子の1579と 中だけ'], ['大七星 役満', '字牌だけの 七対子'], ['石の上にも三年 役満', 'ダブルリーチで 最後の牌で 上がる']]]];
TW.MJYL = YL;
const help = () => { const App = TW.App, m = App.modal('<span class="awn" style="--c1:#1d6b4f;--c2:#ffe08a"></span><button class="x" aria-label="閉じる">✕</button><div class="in mjh"><h3>役の一覧</h3><p>4組（3枚ずつ）と 頭（2枚）で <b>14枚</b>そろえると 上がり。役が 1つは いります。</p><div class="rfb"></div></div>', 'mjm'); TW.Ref.fill(m.querySelector('.rfb'), 'mj', null, false); return m; };

const seg = (o, k, df, L2) => '<div class="seg" data-o="' + k + '">' + L2.map(q => '<button data-v="' + q[0] + '" class="' + ((o[k] === undefined ? df : o[k]) === q[0] ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>', YN = [['1', 'あり'], ['0', 'なし']];
const DF = { l: '1', t: '10', b: '0', a: '1', k: '1', u: '1', w: '1', r: '1', c: '0' }, OKV = { l: '012', b: '01', a: '01', k: '01', u: '01', w: '01', r: '01', c: '01' };
TW.defCard({ id: 'mj', n: '麻雀', sub: '4人で本格対局。CPUもいるよ', cols: ['#1d6b4f', '#ffe08a'], cls: Mj, bgm: 'cardB', all4: 1, optc: ' mjo', score: v => fmt(v) + '点', help, helpL: TW.Art.icon('book') + ' 役の一覧',
  ctl: (t, touch) => touch ? [['タップ×2', '牌を 切る'], ['ボタン', 'リーチ・ポンなど']] : [['クリック', '牌を 切る'], ['← →', '牌を えらぶ'], ['スペース', '決める']],
  opts: o => '<span>長さ</span>' + seg(o, 'l', '1', [['0', '1局だけ'], ['1', '東風戦'], ['2', '半荘戦']]) + '<span>持ち時間</span>' + seg(o, 't', '10', [['10', '10秒'], ['30', '30秒'], ['60', '60秒']]) + '<span>箱下</span>' + seg(o, 'b', '0', [['1', 'あり（続ける）'], ['0', 'なし（終わる）']]) + '<span>ローカル役</span>' + seg(o, 'c', '0', YN) + '<span>赤ドラ</span>' + seg(o, 'a', '1', [['1', 'あり（3枚）'], ['0', 'なし']]) + '<span>裏ドラ・一発</span>' + seg(o, 'u', '1', YN) + '<span>喰いタン</span>' + seg(o, 'k', '1', YN) + '<span>2人同時ロン</span>' + seg(o, 'w', '1', [['1', '2人とも'], ['0', '先の1人']]) + '<span>途中流局</span>' + seg(o, 'r', '1', YN),
  pack: o => { const p = {}; for (const k in DF) p[k] = o[k] === undefined || (k === 't' ? !['10', '30', '60'].includes(o[k]) : !OKV[k].includes(o[k])) ? DF[k] : o[k]; return p; }, note: o => '25000点スタート。約' + { 0: 3, 1: 12, 2: 25 }[o.l || '1'] + '分' });
TW.Mj = Mj;
})();
