/* mogu.js — もぐって宝ひろい。海を 横から見て もぐり、息が つづくうちに 宝を 自分の船へ はこぶ
 *
 *  ・x=よこ、y=深さ(水面が 0、下へ マイナス)。地形は 文字の絵(1マス CS)を 左右に うつして 作る
 *  ・W.it = { 番号: [種類, x, y, はじめの y, 時こく] }  W.cg[席] = 持っている宝の 種類(ならび)。ひろう・おとす・船に つむ は リーダーが きめる
 *  ・息・動き・ぶつかったかは 自分の端末が きめる。クラゲと サメは 時刻から 計算するので どの端末でも 同じ所に いる */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Kit: K } = TW, cl = U.clamp, TAU = U.TAU, MG = TW.Mogu = {};
const CS = 1.6, NC = 20, NR = 22, WX = NC * CS / 2, DP = NR * CS, HH = DP / 2, CAP = 8, RB = .44;
/* 宝 [名前, 点, 重さ, 浅い所, 深い所, 数, 絵札] */
const IT = MG.IT = [['コイン', 1, 1, 3, 15, 9, TW.Art.icon('coin')], ['貝がら', 2, 1, 7, 20, 7, TW.Art.icon('shell')], ['つぼ', 3, 2, 13, 28, 6, TW.Art.icon('vase')], ['宝石', 5, 1, 19, 35, 5, TW.Art.icon('gem')], ['宝箱', 8, 3, 25, 35, 3, TW.Art.icon('bag')], ['黄金の像', 15, 4, 30, 35, 0, TW.Art.icon('idol')]];
/* 地形は 左半分だけ 書く。#=岩 I=氷 o=あわの貝(息が ふえる) ^=上へ ながれる < >=よこへ ながれる  jl=クラゲの数 sk=サメ [深さ, 時間のずれ] */
const MAPS = MG.MAPS = [
  { n: 'サンゴの 入り江', th: 'reef', jl: 3, g: ['..........', '..........', '..........', '..........', '..........', '##........', '###.......', '#.........', '..........', '......##..', '......###.', '.......o..', '..........', '###.......', '####......', '##........', '.........#', '........##', '..........', '....##....', '#..####..#', '##########'], d: 'きほんの海。クラゲに 気をつけよう' },
  { n: 'しずんだ 船', th: 'ship', jl: 2, sk: [[9, 0]], g: ['..........', '..........', '..........', '..........', '..........', '..........', '##........', '.........#', '.........#', '.........#', '...#.....#', '...####..#', '...#......', '...#..o.##', '...#......', '...###.###', '....#.....', '....#.....', '#...###..#', '##........', '###....o..', '##########'], d: '船の中に 高い宝が ねむっている' },
  { n: '海底 どうくつ', th: 'cave', jl: 2, g: ['..........', '..........', '..........', '###...####', '###....###', '##..##..##', '##.####..#', '#..####...', '#.#####.##', '#..###..##', '##....o..#', '###.##.###', '#....#...#', '#.##.###..', '#.##...##.', '#.o###..#.', '##..##.##.', '###.......', '##..###.##', '#..#####..', '#...o.....', '##########'], d: '道は 細い。帰り道を おぼえておこう' },
  { n: '氷の 海', th: 'ice', jl: 4, g: ['I...II...I', '..........', '..........', '..........', '..........', '..........', '....##....', '....##....', '..........', '#.........', '##.....o..', '..........', '..........', '......##..', '.....####.', '......##..', '..........', '#.........', '###......#', '####....##', '##...o....', '##########'], d: '水面は 氷。船の下でしか 息が できない' },
  { n: 'サメの 海', th: 'deep', jl: 1, sk: [[8, 0], [17, 7], [26, 3]], g: ['..........', '..........', '..........', '..........', '..........', '..........', '..........', '###.......', '#.........', '..........', '..........', '.....##.o.', '..........', '..........', '##........', '..........', '..........', '........##', '...##.....', '..........', '#....##..o', '##########'], d: 'サメに かまれると 宝を 2つ おとす' },
  { n: 'あわの 火山', th: 'volc', jl: 2, g: ['...^......', '...^......', '...^......', '...^......', '##.^......', '...^....##', '...^....##', '...^......', '...^......', '...^##....', '#..^###...', '#..^......', '...^......', '...^....##', '...^...###', '.###....##', '##.#......', '...#...o..', '..##......', '#.....##..', '##...####.', '##########'], d: 'あわに のると いっきに 上へ 行ける' },
  { n: '夜の 海', th: 'night', jl: 4, sk: [[20, 0]], g: ['..........', '..........', '..........', '..........', '..........', '......##..', '......##..', '..........', '##........', '###.......', '....o.....', '.........#', '.....##..#', '....####..', '..........', '#.........', '##.....##.', '........o.', '...##.....', '..####....', '#..##...##', '##########'], d: 'あかりの とどく所しか 見えない' },
  { n: 'おかしの 海', th: 'candy', jl: 3, g: ['..........', '..........', '..........', '..........', '>>>>>>....', '>>>>>>....', '..........', '..##......', '..###..o..', '..........', '....<<<<<<', '....<<<<<<', '..........', '#.........', '##....##..', '>>>>>>>...', '>>>>>>>...', '..........', '......###.', '###....#..', '#####o....', '##########'], d: '水の ながれに のると はやい' }
];
const mir = s => s + [...s].reverse().map(c => c === '<' ? '>' : c === '>' ? '<' : c).join('');
const BOAT = [-12, 12, -4, 4]; /* 席ごとの 船の場所(cs で わりあて) */

class Mogu extends TW.Game {
  init() {
    const M = this.map, r = U.rng(this.cfg.seed ^ 0x51), G = this.G = new K.Grid(M.g.map(mir), CS, '#I'); this.snap = 7; this.xmax = .25; this.GY = y => -y - HH; this.vent = G.find('^'); this.pearl = G.find('o').map(c => ({ x: c.x, y: -(c.z + HH), i: c.i, j: c.j }));
    /* 宝を おける所: 下が 岩の マス(コインは とちゅうの 水中も) */ this.fl = []; this.mid = []; for (const f of G.free()) { if (f.j < 1) continue; const y = -(f.z + HH); if (G.at(f.i, f.j + 1) === '#') this.fl.push([f.x, y - CS / 2 + .34]); else if (f.j < 11 && f.j > 1 && f.i > 0 && f.i < NC - 1) this.mid.push([f.x, y]); }
    this.bx = {}; const n = this.slots.length; this.slots.forEach((s, i) => { this.bx[s] = this.team ? (this.cfg.tm[s] ? [12, 4] : [-12, -4])[this.ix[s]] : n === 2 ? [-4, 4][i] : BOAT[i]; });
    this.slots.forEach(s => Object.assign(this.A[s], { x: this.bx[s], y: -1.2, z: 0, dir: this.bx[s] > 0 ? -Math.PI / 2 : Math.PI / 2, ar: 100, st: 0, da: 0, dc: 0, iv: 0, sw: 0, aa: 0, tk: 0, bt: 0, lk: 0 }));
    Object.assign(this.W, { it: {}, id: 0, cg: [[], [], [], []], pr: this.pearl.map(() => 0), gl: 0 }); this.jl = []; for (let i = 0; i < (M.jl || 0); i++) { const mid = this.mid.concat(this.fl), c = mid[Math.floor(r() * mid.length)]; this.jl.push({ x: cl(c[0], -WX + 2, WX - 2), y: -6 - i / M.jl * 22 - r() * 3, a: 1.6 + r() * 1.4, p: r() * TAU, w: .55 + r() * .3 }); }
    this.gone = {}; this.nx = 0; for (let k = 0; k < 5; k++) for (let i = 0; i < IT[k][5]; i++) this.spawn(k, r); this.build();
  }
  sol(x, y) { const c = this.G.cell(x, this.GY(y)); return this.G.sol(c[0], c[1]); }
  /* ---------- リーダー: 宝 ---------- */
  spawn(k, r) { const q = IT[k], W = this.W, L = (k ? this.fl : this.mid.concat(this.fl)).filter(c => -c[1] >= q[3] && -c[1] <= q[4]), used = Object.values(W.it); for (let n = 0; n < 24 && L.length; n++) { const c = L[Math.floor(r() * L.length)], x = c[0] + (r() - .5) * .7; if (used.some(o => Math.hypot(o[1] - x, o[2] - c[1]) < 1.3)) continue; if (this.simT > 0 && this.slots.some(s => Math.hypot(this.A[s].x - x, this.A[s].y - c[1]) < 3.5)) continue; W.it[++W.id] = [k, U.q(x), U.q(c[1]), U.q(c[1]), 0]; return true; } return false; }
  /* 下の 地面 */
  land(x, y) { let j = this.G.cell(x, this.GY(y))[1]; const i = cl(this.G.cell(x, 0)[0], 0, NC - 1); while (j < NR - 1 && !this.G.sol(i, j + 1)) j++; return -(j + 1) * CS + .34; }
  drop(s, n) { const W = this.W, g = W.cg[s], a = this.A[s]; g.sort((p, q) => IT[p][1] - IT[q][1]); for (let i = 0; i < n && g.length; i++) { const k = g.pop(), x = cl(a.x + U.rr(-1.1, 1.1) * (n > 1 ? 1.2 : .6), -WX + .8, WX - .8), y = Math.min(-1, a.y), X = this.sol(x, y) ? a.x : x; W.it[++W.id] = [k, U.q(X), U.q(this.land(X, y)), U.q(y), U.q(this.simT)]; } }
  hostStep(h) {
    const W = this.W, t = this.simT; for (const s of this.slots) { const a = this.A[s], g = W.cg[s]; if (g.length && a.y > -1.7 && this.dock(a)) { const v = g.reduce((q, k) => q + IT[k][1], 0), b = [0, 0, 0, 1, 2, 4, 6, 8, 10][Math.min(8, g.length)]; this.add(s, v + b); this.hemit('dp', s, v, b, g.length); W.cg[s] = []; } }
    this.nx -= h; if (this.nx <= 0) { this.nx = .9; const c = [0, 0, 0, 0, 0, 0]; for (const k in W.it) c[W.it[k][0]]++; for (const g of W.cg) for (const k of g) c[k]++; for (let k = 0; k < 5; k++) if (c[k] < IT[k][5]) { this.spawn(k, Math.random); break; } }
    /* 黄金の像: 前半に 1つ、のこり 30秒で もう1つ */ if (W.gl === 0 && t > 28) { W.gl = 1; if (this.spawn(5, Math.random)) this.hemit('gd'); } else if (W.gl === 1 && t > this.dur - 32) { W.gl = 2; if (this.spawn(5, Math.random)) this.hemit('gd'); }
  }
  dock(a) { return this.slots.some(s => this.same(s, a.s) && Math.abs(a.x - this.bx[s]) < 1.9); }
  on_tk(s, [id]) { const W = this.W, q = W.it[id]; if (!this.isMe(s)) this.gone[id] = this.simT; if (!this.host || !q || this.load(s) + IT[q[0]][2] > CAP) return; delete W.it[id]; W.cg[s].push(q[0]); }
  on_dr(s) { if (this.host) this.drop(s, 1); A.at('plop', this.isMe(s) ? .8 : .25); }
  /* やられた: n=おとす数 by=だれに */
  on_ht(s, [n, by, k]) { const a = this.A[s]; if (this.host) this.drop(s, n); FX.burst(a.x, a.y, .6, 12, { col: ['#ffffff', '#bfeaff'], sp: 3.6, s: .2, life: .5 }); if (this.isMe(s)) { H.vib(120); A.play('hit'); R.shake(.22); H.banner(k === 0 ? 'クラゲに しびれた！' : k === 1 ? 'サメに かまれた！' : k === 3 ? '息ぎれ！ 宝を おとした…' : this.nm(by) + 'に ぶつかられた！', 'bad sub', 1300); } else A.at('hit', .3); if (by >= 0 && this.isMe(by)) { H.banner('宝を おとさせた！', 'good sub', 1000); A.play('punch'); } }
  on_ds(s) { const a = this.A[s]; A.at('dash', this.isMe(s) ? .8 : .3); for (let i = 0; i < 6; i++) this.bub(a.x, a.y, .5); }
  hon_dp([s, v, b, n]) { const x = this.bx[s]; A.at('coins', this.isMe(s) ? 1 : .35); FX.pop(this.A[s].x, .9, 0, '+' + (v + b), this.col(s), v > 9 ? 1.5 : 1.1); FX.confetti(this.A[s].x, .6, 0, v > 9 ? 26 : 10, 1, 5); if (this.isMe(s)) { H.banner(b ? n + 'こ まとめて ＋' + v + '　ボーナス ＋' + b : '＋' + v + '点', 'good sub', 1500); H.vib(40); if (v > 14) A.play('big'); } this.pl = this.pl || {}; this.pl[s] = (this.pl[s] || 0) + v; void x; }
  hon_gd() { H.banner('海の底に 黄金の像が あらわれた！', 'good sub', 2200); A.play('kira'); }

  /* ---------- 動き ---------- */
  load(s) { return this.W.cg[s].reduce((q, k) => q + IT[k][2], 0); }
  jel(q, t) { return [q.x + Math.sin(t * q.w * .5 + q.p) * q.a * .8, q.y + Math.sin(t * q.w + q.p) * q.a]; }
  /* サメ: よこに いったりきたり。t から 場所と 向き */
  shark(q, t) { const T = 15, u = ((t + q[1]) % T + T) % T / T, k = u < .5 ? u * 2 : 2 - u * 2, e = k * k * (3 - 2 * k); return [U.lerp(-WX + 1.4, WX - 1.4, e), -q[0] - Math.sin(t * .7 + q[1]) * 1.1, u < .5 ? 1 : -1]; }
  bub(x, y, z) { FX.add({ x: x + U.rr(-.3, .3), y: y + U.rr(-.2, .3), z: z || .3, vx: U.rr(-.4, .4), vy: U.rr(1.2, 2.6), life: U.rr(.6, 1.3), s0: U.rr(.06, .16), s1: .14, col: '#dff6ff', k: 2, a: .9 }); }
  step(a, inp, h, live) {
    const t = this.simT, w = this.load(a.s), top = a.y > -.55, free = top && !this.roof(a.x); a.dc -= h; a.iv -= h; a.da -= h; if (a.aa > 0) a.aa -= h; if (!live) { a.vx = U.damp(a.vx, 0, 4, h); a.vy = U.damp(a.vy, 0, 4, h); a.x += a.vx * h; a.y += a.vy * h; this.wall(a); return; }
    const sp = 5.5 * (1 - w * .055); let ix = inp.x, iy = inp.y, m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; m = 1; } if (a.stun > 0) { a.stun -= h; ix = iy = m = 0; }
    if (a.st === 1) { /* 息ぎれ: 岩を よけながら ひとりでに 船の下へ うかぶ(天井に ひっかからないように 道を たどる) */ const hx = this.slots.filter(s => this.same(s, a.s)).map(s => this.bx[s]).sort((p, q) => Math.abs(p - a.x) - Math.abs(q - a.x))[0], n = this.G.next(a.x, this.GY(a.y), hx, this.GY(-.8), .5), dx = n[0] - a.x, dy = -(n[1] + HH) - a.y, l = Math.hypot(dx, dy) || 1; ix = dx / l * 1.35; iy = dy / l * 1.35; if (a.y > -1.9 && !this.roof(a.x)) { ix = 0; iy = 1.35; } if (free) { a.st = 0; a.ar = 30; a.iv = 1.5; } }
    if (inp.ap && a.dc <= 0 && a.st === 0 && a.stun <= 0) { a.dc = .95; a.da = .34; const d = m > .2 ? Math.atan2(ix, iy) : a.dir > 0 ? Math.PI / 2 : -Math.PI / 2; a.kx = Math.sin(d) * 8.2; a.kz = Math.cos(d) * 8.2; a.ar -= 4; this.emit(a.s, 'ds'); }
    if (inp.bp && w && a.st === 0 && t - a.lk > .35) { a.lk = t; this.emit(a.s, 'dr'); }
    const f = Math.exp(-4.6 * h); a.kx *= f; a.kz *= f; a.wx = U.damp(a.wx, ix * sp, 6, h); a.wz = U.damp(a.wz, iy * sp + (m < .15 && a.st === 0 ? .28 : 0), 6, h); let cx = 0, cy = 0; const c = this.G.at(...this.G.cell(a.x, this.GY(a.y))); if (c === '^') cy = 5.4; else if (c === '<') cx = -2.7; else if (c === '>') cx = 2.7; a.cu = U.damp(a.cu || 0, cx, 5, h); a.cv = U.damp(a.cv || 0, cy, 5, h);
    a.vx = a.wx + a.kx + a.cu; a.vy = a.wz + a.kz + a.cv; if (a.y > -.35 && a.vy > 0) a.vy *= .2; a.x += a.vx * h; a.y += a.vy * h; if (Math.abs(ix) > .15) a.dir = ix > 0 ? 1.5708 : -1.5708; if (m > .15) a.aa = .4; this.apart2(a); this.wall(a); a.sw += (1.2 + Math.hypot(a.vx, a.vy) * .55) * h * 3;
    /* 息 */ if (free) { if (a.ar < 99 && a.ar < 60 && this.isMe(a.s) && !a.br) { A.at('phew', .5); a.br = 1; } a.ar = Math.min(100, a.ar + 130 * h); } else { a.br = 0; if (a.st === 0) a.ar -= (4.1 + -a.y * .055) * h; if (a.ar <= 0 && a.st === 0) { a.ar = 0; a.st = 1; this.emit(a.s, 'ht', 9, -1, 3); } }
    this.pearl.forEach((p, i) => { if (a.st === 0 && t > (this.W.pr[i] || 0) && !(this.pt && this.pt[i] > t) && a.ar < 92 && Math.hypot(p.x - a.x, p.y - a.y) < 1.05) { (this.pt = this.pt || {})[i] = t + 2; a.ar = Math.min(100, a.ar + 40); this.emit(a.s, 'pr', i); } });
    /* 宝を ひろう */ if (a.st === 0 && a.stun <= 0) for (const id in this.W.it) { const q = this.W.it[id]; if (this.gone[id] && t - this.gone[id] < .8) continue; if (Math.abs(q[1] - a.x) > 1 || Math.abs(this.iy(q) - a.y) > 1 || Math.hypot(q[1] - a.x, this.iy(q) - a.y) > .98 || (q[4] && t - q[4] < .7)) continue; if (w + IT[q[0]][2] > CAP) { if (this.isMe(a.s) && t - a.tk > 2) { a.tk = t; H.banner('重くて もてない。船に つもう', 'sub', 1100); A.play('ng'); } continue; } this.gone[id] = t; this.emit(a.s, 'tk', +id); if (this.isMe(a.s)) { A.play('coin'); FX.pop(a.x, a.y + .6, 0, IT[q[0]][0], '#fff', .95); } break; }
    /* あぶない物 */ if (a.iv <= 0 && a.st === 0) { for (const q of this.jl) { const p = this.jel(q, t); if (Math.hypot(p[0] - a.x, p[1] - a.y) < .95) { this.hurt(a, 1, -1, 0, a.x - p[0], a.y - p[1]); break; } } if (a.iv <= 0 && this.map.sk) for (const q of this.map.sk) { const p = this.shark(q, t); if (Math.abs(p[0] - a.x) < 1.75 && Math.abs(p[1] - a.y) < .95) { a.ar -= 12; this.hurt(a, 2, -1, 1, a.x - p[0], a.y - p[1] || 1); break; } } if (a.iv <= 0) for (const b of this.A) if (b && !this.same(b.s, a.s) && b.da > .02 && Math.hypot(b.x - a.x, b.y - a.y) < 1.08) { this.hurt(a, 1, b.s, 2, a.x - b.x, a.y - b.y); break; } }
  }
  hurt(a, n, by, k, dx, dy) { const l = Math.hypot(dx, dy) || 1; a.kx += dx / l * 6; a.kz += dy / l * 6; a.stun = k === 2 ? .45 : 1; a.iv = 2.4; this.emit(a.s, 'ht', n, by, k); }
  roof(x) { return this.G.at(cl(this.G.cell(x, 0)[0], 0, NC - 1), 0) === 'I'; }
  on_pr(s, [i]) { if (this.host) this.W.pr[i] = U.q(this.simT + 9); const p = this.pearl[i]; for (let k = 0; k < 14; k++) this.bub(p.x, p.y, .5); A.at('bub', this.isMe(s) ? 1 : .3); if (this.isMe(s)) FX.pop(p.x, p.y + .8, 0, '息 ＋', '#bff0ff', 1); }
  apart2(a) { for (const b of this.A) { if (!b || b === a) continue; const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy); if (d < .84 && d > .001) { a.x += dx / d * (.84 - d) * .5; a.y += dy / d * (.84 - d) * .5; } } }
  /* 岩と 水面・はし */
  wall(a) {
    a.x = cl(a.x, -WX + RB, WX - RB); if (a.y > -.3) { a.y = -.3; if (a.vy > 0) a.vy = 0; } const c = this.G.cell(a.x, this.GY(a.y)), h = CS / 2; for (let j = c[1] - 1; j <= c[1] + 1; j++) for (let i = c[0] - 1; i <= c[0] + 1; i++) { if (i < 0 || i >= NC || j < 0 || j >= NR) { if (j >= NR) { const y0 = -DP + RB; if (a.y < y0) a.y = y0; } continue; } if (!this.G.sol(i, j)) continue; const [X, z] = this.G.pos(i, j), Y = -(z + HH), px = cl(a.x, X - h, X + h), py = cl(a.y, Y - h, Y + h), dx = a.x - px, dy = a.y - py, d = Math.hypot(dx, dy); if (d >= RB) continue; if (d > 1e-4) { a.x = px + dx / d * RB; a.y = py + dy / d * RB; const v = a.kx * dx / d + a.kz * dy / d; if (v < 0) { a.kx -= v * dx / d; a.kz -= v * dy / d; } } else { const ex = h - Math.abs(a.x - X), ey = h - Math.abs(a.y - Y); if (ex < ey) a.x = X + (a.x > X ? 1 : -1) * (h + RB); else a.y = Y + (a.y > Y ? 1 : -1) * (h + RB); } }
  }
  /* 宝の 今の 高さ(おとした物は ゆっくり しずむ) */
  iy(q) { return q[4] ? Math.max(q[2], q[3] - (this.simT - q[4]) * 2.4) : q[2]; }
  local(h) { for (const s of this.slots) { const a = this.A[s]; if (!a.mine) a.sw += (1.2 + Math.hypot(a.vx, a.vy) * .55) * h * 3; if (a.y < -.8 && Math.random() < h * (a.st ? 9 : 1.6)) this.bub(a.x + (a.dir > 0 ? .4 : -.4), a.y + .2, .3); } for (const c of this.vent) if (Math.random() < h * 1.7) FX.add({ x: c.x + U.rr(-.6, .6), y: -(c.z + HH) + U.rr(-.7, .7), z: U.rr(-.6, .6), vy: 5.5, vx: U.rr(-.3, .3), life: .9, s0: U.rr(.1, .24), s1: .2, col: '#e8faff', k: 2, a: .8 }); }

  /* ---------- 通信 ---------- */
  packX(a) { return [Math.round(a.ar), a.st | (a.da > 0 ? 2 : 0) | (a.stun > 0 ? 4 : 0)]; }
  unpackX(a, r, i) { a.ar = r[i]; const f = r[i + 1]; a.st = f & 1; a.da = f & 2 ? .1 : 0; a.stun = f & 4 ? .1 : 0; }
  adopt(a) { a.wx = a.vx || 0; a.wz = a.vy || 0; a.kx = a.kz = 0; a.iv = 1; a.dc = 0; }

  /* ---------- CPU ---------- */
  bot(a, b, h) {
    const t = this.simT, lv = this.lv, W = this.W, G = this.G; if (a.st === 1 || a.stun > 0) return {}; b.tm = (b.tm || 0) - h; const w = this.load(a.s), hx = this.slots.filter(s => this.same(s, a.s)).map(s => this.bx[s]).sort((p, q) => Math.abs(p - a.x) - Math.abs(q - a.x))[0]; const go = (x, y, st = .25) => { const n = G.next(a.x, this.GY(a.y), x, this.GY(y), .5), dx = n[0] - a.x, dy = -(n[1] + HH) - a.y, l = Math.hypot(dx, dy); if (Math.hypot(x - a.x, y - a.y) < st || l < .05) return { x: 0, y: 0 }; b.sk = Math.max(0, (b.sk || 0) + (Math.hypot(a.vx, a.vy) < .8 ? h : -h * 2)); if (b.sk > .6) { b.sk = 0; b.sa = Math.random() * TAU; b.sT = .35; } if (b.sT > 0) { b.sT -= h; return { x: Math.sin(b.sa), y: Math.cos(b.sa) }; } return { x: dx / l, y: dy / l }; };
    /* 帰るのに かかる 息 */ const sp = 5.5 * (1 - w * .055), dist = (x, y) => Math.max(Math.hypot(x - hx, y), G.steps(x, this.GY(y), hx, this.GY(-1)) * CS * .85), need = (x, y, s2) => dist(x, y) / s2 * (4.1 + -y * .03), back = need(a.x, a.y, sp) * [1.55, 1.3, 1.14][lv] + [14, 8, 4][lv];
    if (b.up && a.y > -1 && !w && a.ar > 88) b.up = 0; if (!b.up && (a.ar < back || w >= [4, 6, 7][lv] || (this.dur - t < 9 + -a.y / 4 && w))) b.up = 1; let o;
    if (b.up) { if (a.ar < back * .8 && a.ar < 60) { const p = this.pearl.map((p, i) => [p, i]).filter(q => t > (W.pr[q[1]] || 0) && Math.hypot(q[0].x - a.x, q[0].y - a.y) < 6)[0]; if (p) return go(p[0].x, p[0].y, .1); } o = go(hx, -.35, .1); if (a.dc <= 0 && a.y < -4 && a.ar > 25 && Math.random() < .01 + lv * .01) o.ap = true; }
    else {
      if (b.tm <= 0 || !W.it[b.id] || (this.gone[b.id] && t - this.gone[b.id] < 1)) { b.tm = U.rr(.7, 1.4); b.id = 0; let bv = -1; for (const id in W.it) { const q = W.it[id], I2 = IT[q[0]]; if (w + I2[2] > CAP || (this.gone[id] && t - this.gone[id] < 1)) continue; const d = Math.max(Math.hypot(q[1] - a.x, q[2] - a.y), G.steps(a.x, this.GY(a.y), q[1], this.GY(q[2])) * CS * .85), s2 = 5.5 * (1 - (w + I2[2]) * .055), cost = d / sp * (4.1 + -q[2] * .05) + need(q[1], q[2], s2) * [1.5, 1.28, 1.12][lv] + 6; if (cost > a.ar) continue; let v = Math.pow(I2[1], .9) / (d + 3 + (w ? 0 : -q[2] * .35)) * U.rr(1 - [.6, .35, .1][lv], 1); if (this.map.sk && lv > 0) for (const k of this.map.sk) if (Math.abs(this.shark(k, t + d / sp)[0] - q[1]) < 3 && Math.abs(-k[0] - q[2]) < 2) v *= .3; if (v > bv) { bv = v; b.id = +id; } } if (!b.id && w) b.up = 1; }
      const q = W.it[b.id]; o = q ? go(q[1], this.iy(q), .1) : go(hx, a.ar < 80 ? -.35 : -5, .4);
      /* たくさん 持っている人に ぶつかる */ if (lv > 0 && a.dc <= 0 && a.ar > back + 10) for (const f of this.foes(a.s)) { const e = this.A[f]; if (W.cg[f].length > 1 && e.iv <= 0 && Math.hypot(e.x - a.x, e.y - a.y) < 2.4 && Math.random() < .03 * lv) { const d = Math.hypot(e.x - a.x, e.y - a.y) || 1; return { x: (e.x - a.x) / d, y: (e.y - a.y) / d, ap: true }; } }
    }
    /* よける */ if (lv > 0 && a.iv <= 0) { for (const q of this.jl) { const p = this.jel(q, t + .25), dx = a.x - p[0], dy = a.y - p[1], d = Math.hypot(dx, dy); if (d < 2.1) { o.x += dx / d * (2.1 - d) * 1.3; o.y += dy / d * (2.1 - d) * 1.3; } } if (this.map.sk) for (const q of this.map.sk) { const p = this.shark(q, t + .5); if (Math.abs(p[0] - a.x) < 4.2 && Math.abs(p[1] - a.y) < 1.9) o.y += a.y > p[1] ? 1.1 : -1.1; } }
    return o;
  }
  scSub(s) { const g = this.W.cg[s]; return this.t < 0 ? '' : g.length ? g.map(k => IT[k][6]).slice(-5).join('') : ''; }
}
TW.MoguG = Mogu; MG.K = { CS, NC, NR, WX, DP, HH, CAP };
TW.def({ id: 'mogu', n: 'もぐって宝ひろい', sub: '息が つづくうちに 船へ はこべ', cols: ['#22b8d8', '#ffd23f'], orient: 'land', dur: 100, bgm: 'mogu', mapd: MAPS, cls: Mogu, score: v => v + '点',
  rule: t => ['もぐって 宝を ひろい、<b>自分の色の 船</b>まで はこぶと 点に なる', '息が なくなると <b>持っている宝を ぜんぶ おとす</b>', '深いほど 高い宝。まとめて はこぶと ボーナス'],
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', 'およぐ'], [m ? 'A' : 'スペース', 'ダッシュ', 'A'], [m ? 'B' : 'K', '宝を 1つ すてる', 'B']], pad: () => ['stick', 'ダッシュ', 'すてる'] });
})();
