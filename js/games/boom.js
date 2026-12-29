/* どっかん花火迷路 — 花火玉を置いて、十字の爆発で相手をふっとばす
 * マス目(13x7)。玉・箱・アイテムはホストが決めて W で配る。爆発に当たったかは自分の端末で決める。
 *   W.bm 玉 [番号, 置いた人, i, j, 爆発する時刻, 火の長さ, (けられた向き, けった時刻, 進むマス)]   W.cr 箱の有無(91文字)   W.it 落ちている物 [i,j,種類]   W.st 強さ [玉の数, 火の長さ, 足の速さ] */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Kit: K } = TW;
const NW = 13, NH = 7, CS = 1.6, FUSE = 2.3, BURN = .44, KV = 5.2, DR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const P1 = '.#+#+#+#+#+#.', P2 = '+++++++++++++', P3 = '+#+#+#+#+#+#+', PB = '.............', TOP = '1.+++++++++.2', BOT = '3.+++++++++.4', BC = ['#3a3f70', '#4a5090', 9];
const MAPS = [
  { n: '縁日の路地', th: 'matsuri', p: .55, r: [TOP, P1, P2, P3, P2, P1, BOT] },
  { n: '氷の迷路', th: 'snow', p: .6, slip: 1, r: ['1..+++++++..2', '.#.#.+#+.#.#.', '+.+.+.+.+.+.+', '.#+##.+.##+#.', '+.+.+.+.+.+.+', '.#.#.+#+.#.#.', '3..+++++++..4'] },
  { n: 'ベルト工場', th: 'space', p: .6, r: [TOP, P1, PB, P3, PB, P1, BOT], fl: [{ t: 'belt', x: 0, z: -CS, w: 10.3, d: .72, vx: 1.9, vz: 0, c: BC, rim: '#4be0ff' }, { t: 'belt', x: 0, z: CS, w: 10.3, d: .72, vx: -1.9, vz: 0, c: BC, rim: '#4be0ff' }] },
  { n: 'お菓子のワープ庭', th: 'candy', p: .55, r: ['1.++++#++++.2', '..+#+++++#+..', '++o+#+++#+u++', '+#++++#++++#+', '++u+#+++#+o++', '..+#+++++#+..', '3.++++#++++.4'] },
  { n: 'ふん火する火山', th: 'lava', p: .48, vol: 1, r: [TOP, P1, P2, P3, P2, P1, BOT] },
  { n: '空中コロシアム', th: 'sky', p: 0, st: [3, 3, 0], r: ['1...........2', '...#..#..#...', '.+..+...+..+.', '.#.#..#..#.#.', '.+..+...+..+.', '...#..#..#...', '3...........4'] }
];
const px = i => (i - 6) * CS, pz = j => (j - 3) * CS, ci = x => U.clamp(Math.round(x / CS) + 6, 0, NW - 1), cj = z => U.clamp(Math.round(z / CS) + 3, 0, NH - 1), id = (i, j) => j * NW + i, inn = (i, j) => i >= 0 && j >= 0 && i < NW && j < NH;
class Boom extends TW.Game {
  init() {
    const M = this.map, t = K.TH[M.th]; this.env = K.env(M.th, [0, 0, 0, 13]); this.pitch = 60; this.mt = .19; this.mb = .015; this.snap = 2.2; this.bnd = { x: NW * CS / 2, z: NH * CS / 2 }; const X = this.bnd.x, Z = this.bnd.z; this.camPts = [[-X - .2, 0, Z + .5], [X + .2, 0, Z + .5], [-X - .2, .6, -Z], [X + .2, .6, -Z]];
    this.hard = new Uint8Array(NW * NH); this.cand = []; this.wp = {}; const S = {}, r = U.rng(this.cfg.seed ^ 0x77); let cr = '';
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const c = M.r[j][i]; if (c === '#') this.hard[id(i, j)] = 1; if (c === '+') this.cand.push([i, j]); if ('1234'.includes(c)) S[c] = [i, j]; if (c === 'o' || c === 'u') (this.wp[c] = this.wp[c] || []).push([i, j]); cr += c === '+' && r() < (M.p || .28) ? '1' : '0'; }
    this.S = [S[1], S[2], S[3], S[4]]; const b0 = M.st || [2, 2, 0]; this.b0 = b0; Object.assign(this.W, { bm: [], cr, it: [], st: [0, 1, 2, 3].map(() => b0.slice()), id: 0, ls: 0, nc: 7, nv: 5 }); this.bl = []; this.pb = []; this.fa = {}; this.vw = null; this.obs = [];
    /* 1・4 が対角。2対2は左右に分かれる */
    const sp = this.team ? [0, 2, 1, 3] : this.slots.length === 2 ? [0, 3] : [0, 3, 1, 2], c2 = [0, 0]; this.slots.forEach((s, k) => { const q = this.S[this.team ? sp[this.cfg.tm[s] * 2 + c2[this.cfg.tm[s]]++] : sp[k]], a = this.A[s]; Object.assign(a, { x: px(q[0]), z: pz(q[1]), st: 0, iv: 1, kc: 0, wc: 0, pass: {}, kt: 0, dir: q[0] < 6 ? Math.PI / 2 : -Math.PI / 2 }); a.vdir = a.dir; });
    this.st = R.makeStatic(() => {
      K.ground({ th: M.th, bx: X, bz: Z, mg: .12 }); if (M.fl) K.floorStatic(M.fl); const w = t.wl; for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const x = px(i), z = pz(j); if (this.hard[id(i, j)]) { R.at('rbox', x, .5, z, 1.5, 1, 1.5, w[0], { p: w[2] || 6, c2: w[1], s: 1.6 }); R.at('rbox', x, 1.02, z, 1.56, .16, 1.56, w[3] || R.mul(w[0], 1.14)); } else if ((i + j) % 2) R.at('box', x, .004, z, CS * .98, .008, CS * .98, R.mul(t.fld[1], .93), { r: 0, ns: true }); }
    }); this.cw = [];
  }
  /* ---- マスを調べる ---- */
  crate(i, j) { return this.W.cr[id(i, j)] === '1'; }
  bombAt(i, j, T = this.simT) { for (const b of this.W.bm) { const p = this.bcell(b, T); if (p[0] === i && p[1] === j) return b; } return null; }
  bpos(b, T) { if (b[6] === undefined) return [b[2], b[3]]; const f = Math.min(b[8], Math.max(0, T - b[7]) * KV), d = DR[b[6]]; return [b[2] + d[0] * f, b[3] + d[1] * f]; }
  bcell(b, T) { const p = this.bpos(b, T); return [Math.round(p[0]), Math.round(p[1])]; }
  arms(i, j, r, cr = this.W.cr) { const o = [[i, j]]; for (const d of DR) for (let k = 1; k <= r; k++) { const x = i + d[0] * k, y = j + d[1] * k; if (!inn(x, y) || this.hard[id(x, y)]) break; o.push([x, y]); if (cr[id(x, y)] === '1') break; } return o; }
  rng(s) { return this.W.st[s][1] + (this.W.ls ? 2 : 0); }
  left(s) { return this.W.st[s][0] - this.W.bm.filter(b => b[1] === s).length - this.pb.filter(q => q.s === s).length; }
  /* ---- 動き ---- */
  step(a, inp, h, live) {
    a.iv -= h; a.kc -= h; a.wc -= h; if (a.st) { a.kt -= h; a.y = Math.max(0, a.y + a.vy * h); a.vy -= 22 * h; a.x = U.clamp(a.x + a.kx * h, -this.bnd.x, this.bnd.x); a.z = U.clamp(a.z + a.kz * h, -this.bnd.z, this.bnd.z); a.vx = a.vz = 0; if (a.kt <= 0) this.rise(a); return; }
    const T = this.simT, sp = 3.9 + this.W.st[a.s][2] * .42, ix = inp.x, iz = -inp.y; this.walk(a, inp, h, sp, this.map.slip ? 4.5 : 16); if (this.map.fl) K.floor(this.map.fl, a, h);
    /* 通路のまん中へ、そっと寄せる(角でひっかからない) */
    if (Math.abs(ix) > Math.abs(iz) * 1.6 && Math.abs(ix) > .3) { const c = cj(a.z), k = ci(a.x + Math.sign(ix) * .9); if (!this.hard[id(k, c)]) a.z += (pz(c) - a.z) * Math.min(1, 7 * h); } else if (Math.abs(iz) > Math.abs(ix) * 1.6 && Math.abs(iz) > .3) { const c = ci(a.x), k = cj(a.z + Math.sign(iz) * .9); if (!this.hard[id(c, k)]) a.x += (px(c) - a.x) * Math.min(1, 7 * h); }
    for (const k in a.pass) { const b = this.W.bm.find(q => q[0] === +k), p = b && this.bpos(b, T); if (!b || Math.hypot(px(p[0]) - a.x, pz(p[1]) - a.z) > 1.12) delete a.pass[k]; } this.near4(a); this.collide(a, .43); this.obs = [];
    if (this.wp.o && a.wc <= 0) for (const c in this.wp) this.wp[c].forEach((q, k) => { if (a.wc <= 0 && Math.hypot(px(q[0]) - a.x, pz(q[1]) - a.z) < .42) { const w = this.wp[c][1 - k]; a.x = px(w[0]); a.z = pz(w[1]); a.wc = 1.6; this.emit(a.s, 'wp', U.q(a.x), U.q(a.z)); } });
    if (!live) return; const i = ci(a.x), j = cj(a.z);
    if (inp.ap && this.left(a.s) > 0 && !this.bombAt(i, j) && !this.pb.some(q => q.i === i && q.j === j)) this.emit(a.s, 'bm', i, j);
    if (inp.bp && a.kc <= 0) { a.kc = .35; a.pt = .22; const d = this.face(a, inp); let b = null, bd = 1.75; for (const q of this.W.bm) { if (q[6] !== undefined) continue; const dx = px(q[2]) - a.x, dz = pz(q[3]) - a.z, l = Math.hypot(dx, dz); if (l < bd && (l < .5 || (dx * DR[d][0] + dz * DR[d][1]) / l > .6)) { bd = l; b = q; } } if (b) this.emit(a.s, 'kk', b[0], d); }
    /* 爆発に当たったか */
    if (a.iv <= 0) for (const e of this.bl) { if (T - e.t > BURN || (e.s >= 0 && e.s !== a.s && this.same(e.s, a.s))) continue; if (e.c.some(c => Math.abs(px(c[0]) - a.x) < .8 && Math.abs(pz(c[1]) - a.z) < .8)) { const c = e.c[0], dx = a.x - px(c[0]), dz = a.z - pz(c[1]), l = Math.hypot(dx, dz) || 1; a.st = 1; a.kt = 1.8; a.vy = 9.5; a.kx = dx / l * 2.4; a.kz = dz / l * 2.4; a.wx = a.wz = 0; this.emit(a.s, 'ht', e.s); break; } }
  }
  /* まわり3x3の かたいマス・箱・玉 を障害物にする */
  near4(a) { const o = this.obs = [], i = ci(a.x), j = cj(a.z), hc = CS / 2; for (let y = j - 1; y <= j + 1; y++) for (let x = i - 1; x <= i + 1; x++) if (inn(x, y) && (this.hard[id(x, y)] || this.crate(x, y))) o.push({ x: px(x), z: pz(y), w: hc, d: hc }); for (const b of this.W.bm) { if (b[6] !== undefined || a.pass[b[0]]) continue; const x = px(b[2]), z = pz(b[3]), d = Math.hypot(x - a.x, z - a.z); if (d > 2) continue; if (d < .72) { a.pass[b[0]] = 1; continue; } o.push({ x, z, r: .52 }); } }
  face(a, inp) { let x = Math.sin(a.dir), z = Math.cos(a.dir); if (Math.hypot(inp.x, inp.y) > .3) { x = inp.x; z = -inp.y; } return Math.abs(x) > Math.abs(z) ? (x > 0 ? 0 : 2) : (z > 0 ? 1 : 3); }
  rise(a) { const dg = this.danger(); let b = this.S[0], bv = -1; for (const q of this.S.concat([[6, 3], [0, 3], [12, 3]])) { if (this.hard[id(q[0], q[1])] || this.crate(q[0], q[1])) continue; let v = dg[id(q[0], q[1])] < 1e8 ? -5 : 0; v += Math.min(8, ...this.slots.filter(s => s !== a.s).map(s => Math.hypot(this.A[s].x - px(q[0]), this.A[s].z - pz(q[1])))) + Math.random(); if (v > bv) { bv = v; b = q; } } Object.assign(a, { st: 0, x: px(b[0]), z: pz(b[1]), y: 0, vy: 0, kx: 0, kz: 0, iv: 2, pass: {} }); this.emit(a.s, 'up'); }
  /* ---- 出来事 ---- */
  on_bm(s, [i, j]) { this.pb.push({ i, j, s, t: this.simT }); A.play('drop'); if (!this.host || this.W.ov) return; const W = this.W; this.pb.pop(); if (this.bombAt(i, j) || W.bm.filter(b => b[1] === s).length >= W.st[s][0]) return; W.bm.push([++W.id, s, i, j, U.q(this.simT + FUSE), this.rng(s)]); }
  on_kk(s, [k, d]) { const a = this.A[s]; a.pt = .22; A.play('hit'); FX.hit(a.x + DR[d][0] * .7, .5, a.z + DR[d][1] * .7, '#ffffff'); if (!this.host) return; const b = this.W.bm.find(q => q[0] === k); if (!b || b[6] !== undefined) return; let n = 0; for (let q = 1; q < NW; q++) { const x = b[2] + DR[d][0] * q, y = b[3] + DR[d][1] * q; if (!inn(x, y) || this.hard[id(x, y)] || this.crate(x, y) || this.bombAt(x, y) || this.slots.some(v => v !== s && !this.A[v].st && ci(this.A[v].x) === x && cj(this.A[v].z) === y)) break; n = q; } if (n) { b[6] = d; b[7] = U.q(this.simT); b[8] = n; } }
  on_wp(s, [x, z]) { const a = this.A[s]; FX.smoke(a.x, .6, a.z, 6, '#ffd9ff', .5); FX.ring(x, 0, z, 1.3, '#ff8fd0', .4); A.play('whoosh'); }
  on_up(s) { const a = this.A[s]; FX.ring(a.x, 0, a.z, 1.5, this.col(s), .5); A.play('pop'); }
  on_ht(s, [o]) {
    const a = this.A[s], W = this.W; FX.hit(a.x, .8, a.z, '#ffb02e'); FX.pop(a.x, 1.9, a.z, o >= 0 && !this.same(o, s) ? 'どっかーん！' : 'あちちっ！', '#ffe14a', 1.05); A.play('bonk'); if (this.isMe(s)) { H.vib(160); H.banner(o === s ? '自分の花火に 当たった！' : 'ふっとばされた！', 'bad sub', 1300); } if (!this.host || W.ov) return;
    if (o >= 0 && !this.same(o, s)) { this.add(o, 3); this.hemit('ko', o, s); } else this.add(s, -1, 0); const q = W.st[s], c = [0, 1, 2].filter(k => q[k] > this.b0[k]); if (c.length) { const k = U.pick(c); q[k]--; const f = this.cand.filter(p => !this.crate(p[0], p[1]) && !W.it.some(t => t[0] === p[0] && t[1] === p[1])); if (f.length) { const p = U.pick(f); W.it.push([p[0], p[1], [1, 0, 2][k]]); } }
  }
  hon_ko([o, s]) { const a = this.A[o]; H.log(this.nm(o) + ' が ' + this.nm(s) + ' を ふっとばした！', this.col(o)); FX.pop(a.x, 2, a.z, '+3', '#ffc21a', 1.2); if (this.isMe(o)) A.play('big'); }
  on_it(s, [i, j]) { const a = this.A[s], W = this.W, k = W.it.findIndex(q => q[0] === i && q[1] === j); this.gi = this.gi || {}; this.gi[id(i, j)] = this.simT; if (k < 0) return; const t = W.it[k][2]; FX.pop(a.x, 1.9, a.z, ['火が のびた！', '玉が ふえた！', '足が 速くなった！'][t], ['#ff9a4a', '#ffffff', '#7fd8ff'][t], .85); if (this.isMe(s)) A.play('coin'); if (!this.host) return; W.it.splice(k, 1); if (!W.ov) this.add(s, 1); const q = W.st[s]; if (t === 0) q[1] = Math.min(6, q[1] + 1); if (t === 1) q[0] = Math.min(6, q[0] + 1); if (t === 2) q[2] = Math.min(4, q[2] + 1); }
  hon_ex(L) { for (const [s, i, j, r, cs] of L) { const c = cs; this.bl.push({ t: this.simT, s, c }); this.pb = this.pb.filter(q => q.i !== i || q.j !== j); const col = s >= 0 ? this.col(s) : '#ff6a2a'; for (const q of c) { const x = px(q[0]), z = pz(q[1]); FX.add({ x, y: .6, z, life: .4, s0: .9, s1: 1.5, col: '#ff9a2e', k: 0, add: 1, a: .8 }); FX.add({ x: x + U.rr(-.3, .3), y: .7, z: z + U.rr(-.3, .3), vy: 1.8, life: .6, s0: .35, s1: .9, col: U.pick(['#ff7a2a', '#ffb02e', '#6b5a70']), k: 4, a: .75 }); } FX.burst(px(i), .7, pz(j), 12, { col: [col, '#fff3c4', '#ffb02e'], sp: 6, k: 0, s: .3, life: .6, g: 5, add: 1 }); } A.play('boom'); R.shake(.16 + L.length * .04); }
  hon_cr(L) { L.forEach(k => { this.fa[k] = this.simT; }); A.play('drop'); }
  hon_vw(L) { this.vw = { t: this.simT + 1.7, c: L.map(k => [k % NW, k / NW | 0]) }; A.play('fire'); if (this.live()) H.banner('ふん火が くるぞ！', 'bad sub', 1200); }
  hon_ls() { H.banner('ラストスパート！ 火が のびる！', 'good', 1900); A.play('taiko'); }
  /* ---- ホスト ---- */
  hostStep() {
    const W = this.W, T = this.simT; for (const b of W.bm) if (b[6] !== undefined && T - b[7] > b[8] / KV) { const p = this.bcell(b, T); b[2] = p[0]; b[3] = p[1]; b.length = 6; }
    const Q = W.bm.filter(b => T >= b[4]); if (Q.length) { const out = [], cr0 = W.cr, br = new Set(), it0 = W.it.slice(), burn = new Set(); while (Q.length) { const b = Q.pop(), n = W.bm.indexOf(b); if (n < 0) continue; const [i, j] = this.bcell(b, T); W.bm.splice(n, 1); const c = this.arms(i, j, b[5], cr0); out.push([b[1], i, j, b[5], c]); for (const q of c) { burn.add(id(q[0], q[1])); if (cr0[id(q[0], q[1])] === '1') br.add(id(q[0], q[1])); for (const o of W.bm) { const p = this.bcell(o, T); if (p[0] === q[0] && p[1] === q[1] && !Q.includes(o)) Q.push(o); } } } this.brk(br, it0, burn); this.hemit('ex', ...out); }
    if (this.vw && T >= this.vw.t && !this.vw.d) { this.vw.d = 1; const s = new Set(this.vw.c.map(c => id(c[0], c[1])).filter(k => W.cr[k] === '1')); this.brk(s, [], new Set()); }
    if (!W.ls && T > this.dur - 25) { W.ls = 1; this.hemit('ls'); }
    if (this.map.vol && T > W.nv && T < this.dur - 3) { W.nv = U.q(T + U.rr(6.5, 8.5)); const o = [], me = this.slots.map(s => id(ci(this.A[s].x), cj(this.A[s].z))); for (let k = 0; k < 60 && o.length < 9; k++) { const q = k < 3 ? U.pick(me) : Math.floor(Math.random() * NW * NH); if (!this.hard[q] && !o.includes(q)) o.push(q); } this.hemit('vw', ...o); }
    /* 箱がへってきたら、空から足す */
    if (T > W.nc && T < this.dur - 6) { W.nc = U.q(T + 4.2); const n = [...W.cr].filter(c => c === '1').length, mx = this.map.p ? 12 : 6; if (n < mx) { const f = this.cand.filter(([i, j]) => !this.crate(i, j) && !this.bombAt(i, j) && !W.it.some(q => q[0] === i && q[1] === j) && this.slots.every(s => Math.hypot(this.A[s].x - px(i), this.A[s].z - pz(j)) > 2.6)); const o = U.rng(Math.random() * 1e9).shuffle(f).slice(0, this.map.p ? 5 : 2).map(q => id(q[0], q[1])); if (o.length) { const c = [...W.cr]; o.forEach(k => { c[k] = '1'; }); W.cr = c.join(''); this.hemit('cr', ...o); } } }
  }
  brk(set, it0, burn) { const W = this.W; if (burn.size) W.it = W.it.filter(q => !burn.has(id(q[0], q[1])) || !it0.includes(q)); if (!set.size) return; const c = [...W.cr]; for (const k of set) { c[k] = '0'; if (Math.random() < .5) W.it.push([k % NW, k / NW | 0, U.pick([0, 0, 0, 1, 1, 1, 2, 2])]); } W.cr = c.join(''); }
  onW(o, w) { if (o.cr && w.cr && o.cr !== w.cr) for (let k = 0; k < w.cr.length; k++) if (o.cr[k] === '1' && w.cr[k] === '0') this.pop(k); }
  pop(k) { const x = px(k % NW), z = pz(k / NW | 0); FX.burst(x, .7, z, 7, { col: ['#c98d52', '#e0b074', '#a06a3a'], sp: 4, up: 3, s: .28, life: .55, g: 13, mesh: 0, k: 7 }); }
  local(h, live) {
    const T = this.simT; if (this.host) { if (this.c0 && this.c0 !== this.W.cr) this.onW({ cr: this.c0 }, this.W); this.c0 = this.W.cr; } this.bl = this.bl.filter(e => T - e.t < BURN + .2); this.pb = this.pb.filter(q => T - q.t < .7 && !this.W.bm.some(b => b[2] === q.i && b[3] === q.j));
    if (this.vw && T >= this.vw.t && !this.vw.e) { this.vw.e = 1; const c = this.vw.c; this.bl.push({ t: T, s: -1, c }); c.forEach(q => { FX.burst(px(q[0]), .3, pz(q[1]), 9, { col: ['#ff6a2a', '#ffd34d'], sp: 2.4, up: 8, k: 0, s: .34, life: .7, g: 12, add: 1 }); }); A.play('boom'); R.shake(.25); }
    if (live) for (const s of this.slots) { const a = this.A[s]; if (!a.mine || a.st) continue; const i = ci(a.x), j = cj(a.z), q = this.W.it.find(t => t[0] === i && t[1] === j); if (q && !(this.gi && T - this.gi[id(i, j)] < .6) && Math.hypot(px(i) - a.x, pz(j) - a.z) < .72) this.emit(s, 'it', i, j); }
  }
  /* ---- CPU ---- */
  /* それぞれのマスが燃える時刻(燃えないマスは 1e9) */
  danger(ex) { const T = this.simT, g = new Float64Array(NW * NH).fill(1e9), L = this.W.bm.map(b => ({ p: this.bcell(b, T + (b[6] !== undefined ? 3 : 0)), t: b[4], r: b[5] })); if (ex) L.push(ex); for (let n = 0; n < 3; n++) for (const q of L) for (const c of this.arms(q.p[0], q.p[1], q.r)) for (const o of L) if (o.p[0] === c[0] && o.p[1] === c[1] && o.t > q.t) o.t = q.t; for (const q of L) for (const c of this.arms(q.p[0], q.p[1], q.r)) { const k = id(c[0], c[1]); if (q.t < g[k]) g[k] = q.t; } for (const e of this.bl) if (T - e.t < BURN) for (const c of e.c) g[id(c[0], c[1])] = T; if (this.vw && !this.vw.e) for (const c of this.vw.c) { const k = id(c[0], c[1]); g[k] = Math.min(g[k], this.vw.t); } return g; }
  bfs(i, j, g, tc, b0) { const D = new Int16Array(NW * NH).fill(-1), F = new Int16Array(NW * NH).fill(-1), q = [[i, j]], T = this.simT; D[id(i, j)] = 0; for (let n = 0; n < q.length; n++) { const [x, y] = q[n], d = D[id(x, y)]; for (const [a, b] of DR) { const u = x + a, v = y + b, k = id(u, v); if (!inn(u, v) || D[k] >= 0 || this.hard[k] || this.W.cr[k] === '1' || this.bombAt(u, v) || (b0 && b0[0] === u && b0[1] === v)) continue; const t = T + (d + 1) * tc; if (g[k] < 1e8 && t > g[k] - .28 && t - tc < g[k] + BURN + .12) continue; D[k] = d + 1; F[k] = id(x, y); q.push([u, v]); } } return { D, F, q }; }
  back(F, k) { const o = []; while (F[k] >= 0) { o.unshift([k % NW, k / NW | 0]); k = F[k]; } return o; }
  bot(a, b, h) {
    const lv = this.lv, T = this.simT; if (a.st) { b.p = null; return {}; } b.w = (b.w || 0) - h; const i = ci(a.x), j = cj(a.z), tc = CS / (3.7 + this.W.st[a.s][2] * .4); b.th = (b.th === undefined ? U.rr(0, .2) : b.th) - h;
    if (b.th <= 0) {
      b.th = [.24, .13, .07][lv] * U.rr(.8, 1.3); const g = this.danger(), me = g[id(i, j)], B = this.bfs(i, j, g, tc);
      if (me < 1e8 && b.mk !== me) { b.mk = me; b.rt = T < (b.fl || 0) ? 9 : U.rr(...[[.35, 1.5], [.6, 1.9], [1.1, 2.5]][lv]); } if (me < 1e8 && me - T < b.rt) { let k = -1, bd = 1e9; for (const q of B.q) { const n = id(q[0], q[1]); if (g[n] > 1e8 && B.D[n] < bd) { bd = B.D[n]; k = n; } } b.p = k >= 0 ? this.back(B.F, k) : b.p; b.run = 1; }
      else {
        b.run = 0; let go = false; if (this.left(a.s) > 0 && !this.bombAt(i, j) && b.w <= 0) { const r = this.rng(a.s), c = this.arms(i, j, r); let v = 0; for (const q of c) { if (this.crate(q[0], q[1])) v += 1; for (const f of this.foes(a.s)) if (!this.A[f].st && ci(this.A[f].x) === q[0] && cj(this.A[f].z) === q[1]) v += 2.4 + lv; } if (v >= 1) { const g2 = this.danger({ p: [i, j], t: T + FUSE, r }), C = this.bfs(i, j, g2, tc * 1.12, [i, j]); let k = -1, bd = 1e9; for (const q of C.q) { const n = id(q[0], q[1]); if (g2[n] > 1e8 && C.D[n] < bd) { bd = C.D[n]; k = n; } } if (k >= 0 && bd * tc < FUSE - .5) { go = true; b.p = this.back(C.F, k); b.w = [1.6, .8, .3][lv] * U.rr(.6, 1.4); b.run = 1; b.fl = T + [.3, .9, 1.4][lv]; } } }
        if (go) return { ap: true };
        if (!b.p || !b.p.length || b.pt < T) { let k = -1, bv = -1e9; for (const q of B.q) { const n = id(q[0], q[1]), d = B.D[n]; if (g[n] < 1e8 || !d) continue; let v = -d + Math.random() * 1.5; if (this.W.it.some(t => t[0] === q[0] && t[1] === q[1])) v += 7; for (const e of DR) { const x = q[0] + e[0], y = q[1] + e[1]; if (inn(x, y) && this.crate(x, y)) v += 1.3; } for (const f of this.foes(a.s)) { const o = this.A[f]; if (o.st) continue; const di = Math.abs(ci(o.x) - q[0]), dj = Math.abs(cj(o.z) - q[1]); if ((di === 0 && dj <= 3) || (dj === 0 && di <= 3)) v += 3 + lv; } if (v > bv) { bv = v; k = n; } } b.p = k >= 0 ? this.back(B.F, k) : null; b.pt = T + 2.2; }
        else { const n = b.p[0], k = id(n[0], n[1]); if (g[k] < 1e8) { b.p = null; return {}; } }
      }
    }
    /* あぶないときは、近くの玉をけることもある */
    if (!b.p || !b.p.length) { const dx = px(i) - a.x, dz = pz(j) - a.z; return Math.hypot(dx, dz) > .2 ? { x: dx * 2, y: -dz * 2 } : {}; } const n = b.p[0], dx = px(n[0]) - a.x, dz = pz(n[1]) - a.z, d = Math.hypot(dx, dz); if (d < .24) { b.p.shift(); return { x: dx, y: -dz }; } b.sk = Math.hypot(a.vx, a.vz) < .6 ? (b.sk || 0) + h : 0; if (b.sk > .5) { b.sk = 0; b.p = null; return { bp: true, x: dx / d, y: -dz / d }; } return { x: dx / d, y: -dz / d, bp: !!this.bombAt(n[0], n[1]) && Math.random() < .2 };
  }
  packX(a) { return [a.st || 0, a.iv > 0 ? 1 : 0]; }
  unpackX(a, r, i) { if (r[i] !== a.st) a.st = r[i]; a.iv = r[i + 1] ? .2 : 0; }
  /* ---- 絵 ---- */
  draw(dt) {
    const T = this.simT, t = R.t, W = this.W; R.drawStatic(this.st); K.fall(this.map.th, dt); if (this.map.fl) K.floorDraw(this.map.fl, t, dt);
    for (const c in this.wp) this.wp[c].forEach(q => { const x = px(q[0]), z = pz(q[1]), k = c === 'o' ? '#ff6fd0' : '#7a8bff'; R.at('ringt', x, .03, z, .62, 1, .62, k, { e: 1, r: 0 }); R.at('disc', x, .025, z, .58, 1, .58, R.mul(k, .55), { r: 0, e: .4 }); for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; R.sprite(x + Math.cos(a) * .38, .15 + (t * .7 + i * .33) % 1 * .8, z + Math.sin(a) * .38, .12, k, .8, 3); } });
    for (let k = 0; k < W.cr.length; k++) if (W.cr[k] === '1') { const f = this.fa[k], y = f !== undefined && T - f < .5 ? Math.pow(1 - (T - f) / .5, 2) * 7 : 0; Mo.crate(px(k % NW), y, pz(k / NW | 0), 1.44, 0, (k * 7) % 3 ? '#c98d52' : '#d9a164'); }
    for (const q of W.it) { if (this.gi && T - this.gi[id(q[0], q[1])] < .5) continue; const x = px(q[0]), z = pz(q[1]), y = .5 + Math.sin(t * 4 + x) * .08; R.at('disc', x, .02, z, .5, 1, .5, '#ffffff', { a: .75, r: 0, e: .5 }); if (q[2] === 0) { R.at('drop', x, y + .1, z, .3, .4, .3, '#ff5a2a', { e: .8, r: 0 }); R.at('drop', x, y + .02, z + .12, .16, .24, .16, '#ffe14a', { e: 1, r: 0 }); } else if (q[2] === 1) Mo.bomb(x, y + .05, z, .85, 0); else { R.save(); R.move(x, y, z); R.ry(Math.sin(t * 2) * .5); for (const k of [-1, 1]) { R.at('rboxs', k * .17, 0, .06, .22, .2, .5, '#2fa8ff'); R.at('rbox', k * .17, .2, -.1, .2, .3, .22, '#2fa8ff'); R.at('rbox', k * .17, -.1, .06, .24, .07, .54, '#ffffff'); } R.restore(); } }
    /* もうすぐ燃えるマス */
    for (const b of W.bm) { const lf = b[4] - T; if (lf < 1.05) { const p = this.bcell(b, T), al = U.clamp(1.05 - lf, 0, 1) * (.3 + .25 * Math.sin(t * 22)); for (const c of this.arms(p[0], p[1], b[5])) R.at('box', px(c[0]), .02, pz(c[1]), CS * .94, .02, CS * .94, '#ff3a22', { a: Math.max(.05, al), r: 0, e: .8, ns: true }); } }
    if (this.vw && !this.vw.e) for (const c of this.vw.c) R.at('disc', px(c[0]), .03, pz(c[1]), .7, 1, .7, '#ff5a1a', { a: .45 + .3 * Math.sin(t * 16), r: 0, e: 1 });
    const bomb = (x, z, s, lf) => { const p = lf < 1 ? .5 + .5 * Math.sin(t * 24) : .5 + .5 * Math.sin(t * 7); Mo.bomb(x, .5, z, 1.5 + p * .1, lf < 1 ? p * .8 : p * .15); R.at('ringt', x, .025, z, .62, 1, .62, this.col(s), { r: 0, e: .5 }); }; for (const b of W.bm) { const p = this.bpos(b, T); bomb(px(p[0]), pz(p[1]), b[1], b[4] - T); if (b[6] !== undefined && Math.random() < .5) FX.dust(px(p[0]), 0, pz(p[1])); } for (const q of this.pb) bomb(px(q.i), pz(q.j), q.s, FUSE);
    for (const e of this.bl) { const q = (T - e.t) / BURN; if (q > 1 || q < 0) continue; const k = 1 - q * q; for (const c of e.c) R.at('rbox', px(c[0]), .35, pz(c[1]), CS * .9 * k + .1, .6 * k, CS * .9 * k + .1, q < .25 ? '#ffe14a' : '#ff7a1e', { e: .9, r: 0, a: .9, ns: true }); if (e.c[0]) R.light(px(e.c[0][0]), 1.4, pz(e.c[0][1]), 7, '#ffb35a', 1.3 * k); }
    for (const s of this.slots) { const a = this.A[s]; if (a.st) { a.ko = (a.ko || 0) + dt; if (a.ko < 1.1) this.animal(a, { air: 1, roll: a.ko * 13, eye: 'x' }); continue; } a.ko = 0; if (a.iv > 0 && Math.sin(t * 26) > .3 && this.t > 0) continue; this.ringOf(a, .015, .55); this.animal(a, { s: 1.02 }); this.tag(a, 2); }
  }
  scSub(s) { const q = this.W.st[s]; return '玉' + q[0] + ' 火' + this.rng(s); }
}
TW.def({ id: 'boom', n: 'どっかん花火迷路', sub: '花火玉を置いて相手をふっとばす', cols: ['#ff6a2a', '#2b2250'], orient: 'land', dur: 90, bgm: 'action', mapd: MAPS, cls: Boom,
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', '歩く'], [m ? 'A' : 'スペース', '花火玉を置く', 'A'], [m ? 'B' : 'K', '玉をける', 'B']], pad: () => ['stick', '玉をおく', 'ける'] });
})();
