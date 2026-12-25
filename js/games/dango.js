/* dango.js — だんごパズル対決。2つ1組で落ちてくる だんごを、同じ色で4つ つなげて消す。れんさすると 相手に「こげだんご」が ふる
 *
 *  盤 a.bd[列 + 段*6](下が0段。13段あって、いちばん上は かくれている): 0=なし 1〜5=色 6=にじ 7=ばくだん 9=こげ。+10 は「消えている とちゅう」
 *  a.ph: 0=まつ 1=うごかせる 2=落ちている 3=消えている 5=つみすぎて KO
 *  盤は その人の端末だけが 動かす。消した点(cl)と こげ(at) は「出来事」で みんなに とどく
 */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Input: I, Layout: L, Kit: K } = TW, cl = U.clamp, NW = 6, NH = 13, N = NW * NH, SX = 2, D = TW.Dango = {};
const DX = [0, 1, 0, -1], DY = [1, 0, -1, 0];
const MAPS = D.MAPS = [
  { n: 'お祭り広場', th: 'matsuri' }, { n: 'にじだんごの野原', th: 'meadow', rb: 6 }, { n: 'ばくだん花火工場', th: 'autumn', bm: 7 }, { n: 'こげつき茶屋', th: 'snow', j0: 3 },
  { n: '3色のおかしの国', th: 'candy', nc: -1 }, { n: 'こげがふるマグマ台所', th: 'lava', rain: 16 }, { n: 'なんでも宇宙', th: 'space', rb: 9, bm: 11, sp: 1.2 }, { n: '海の家の速だんご', th: 'beach', sp: 1.6 }
];
/* ---------- 盤の計算(CPUの頭の中でも使う) ---------- */
/* 落とす。mv に 何段落ちたかを 入れる */
const settle = D.settle = (b, mv) => { let any = 0; for (let x = 0; x < NW; x++) { let w = x; for (let i = x; i < N; i += NW) { if (!b[i]) continue; if (i !== w) { b[w] = b[i]; b[i] = 0; if (mv) mv[w] = (i - w) / NW; any = Math.max(any, (i - w) / NW); } w += NW; } } return any; };
const seen = new Uint8Array(N), stk = new Int16Array(N * 4), out = new Uint8Array(N);
/* 4つ以上 つながった だんごを さがす。out に しるしを つけて [消える数, 色の数, 大きいつながりの おまけ] を返す */
const find = D.find = b => {
  out.fill(0); let n = 0, cs = 0, bo = 0; const top = N - NW;
  for (let c = 1; c <= 5; c++) { seen.fill(0); let hit = 0; for (let i = 0; i < top; i++) { if (b[i] !== c || seen[i]) continue; let q = 0, m = 0; stk[q++] = i; seen[i] = 1; const st = []; while (q) { const j = stk[--q], x = j % NW; st.push(j); m++; if (x > 0 && !seen[j - 1] && (b[j - 1] === c || b[j - 1] === 6)) { seen[j - 1] = 1; stk[q++] = j - 1; } if (x < NW - 1 && !seen[j + 1] && (b[j + 1] === c || b[j + 1] === 6)) { seen[j + 1] = 1; stk[q++] = j + 1; } if (j >= NW && !seen[j - NW] && (b[j - NW] === c || b[j - NW] === 6)) { seen[j - NW] = 1; stk[q++] = j - NW; } if (j + NW < top && !seen[j + NW] && (b[j + NW] === c || b[j + NW] === 6)) { seen[j + NW] = 1; stk[q++] = j + NW; } } for (const j of st) if (b[j] === 6) seen[j] = 0; if (m >= 4) { hit = 1; bo += m - 4; for (const j of st) if (!out[j]) { out[j] = 1; n++; } } } cs += hit; }
  for (let i = 0; i < top; i++) if (b[i] === 7) { const x = i % NW, y = (i - x) / NW; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const X = x + u, Y = y + v, j = X + Y * NW; if (X >= 0 && X < NW && Y >= 0 && Y < NH - 1 && b[j] && !out[j]) { out[j] = 1; n++; } } }
  if (n) for (let i = 0; i < top; i++) if (b[i] === 9 && !out[i]) { const x = i % NW; if ((x > 0 && out[i - 1] === 1 && b[i - 1] !== 9) || (x < NW - 1 && out[i + 1] === 1 && b[i + 1] !== 9) || (i >= NW && out[i - NW] === 1 && b[i - NW] !== 9) || (i + NW < top && out[i + NW] === 1 && b[i + NW] !== 9)) out[i] = 2; }
  return n ? [n, cs, bo] : null;
};
/* k れんさ目の点と、相手に送る こげの数 */
const PTS = D.pts = (k, f) => Math.round((f[0] * k * k + f[2] * k) * (1 + Math.max(0, f[1] - 1) * .5)), ATK = D.atk = (k, f) => [0, 0, 3, 6, 10, 14, 18, 22, 26][Math.min(k, 8)] + Math.floor(f[2] / 2) + Math.max(0, f[1] - 1) * 2;
/* 頭の中で 最後まで消す → [れんさ, 点, こげ] */
const run = D.run = b => { let k = 0, p = 0, at = 0; settle(b); for (let f; (f = find(b));) { k++; p += PTS(k, f); at += ATK(k, f); for (let i = 0; i < N; i++) if (out[i]) b[i] = 0; settle(b); } return [k, p, at]; };

class Dango extends TW.Game {
  init() {
    const o = this.cfg.opt || {}, M = this.map, sd = this.cfg.seed % 99991; this.dur = [90, 120, 180][o.t === undefined ? 1 : +o.t] || 120; this.nc = cl((o.c === undefined ? 4 : +o.c || 4) + (M.nc || 0), 3, 5); this.sp = ([.65, 1, 1.5][o.v === undefined ? 1 : +o.v] || 1) * (M.sp || 1); this.env = K.env(M.th); this.snap = 1e9; this.sd = sd; this.sq = {};
    for (const s of this.slots) { const a = this.A[s]; Object.assign(a, { x: 0, z: 0, y: 0, dir: 0, bd: new Array(N).fill(0), dy: new Float32Array(N), k: -1, ph: 0, tm: 0, px: SX, py: 11, r: 0, c: [1, 1], g: 0, ch: 0, at: 0, pp: 0, lk: 0, lkn: 0, fT: .1, ko: 0, mx: 0, hx: 0, hd: 0, jy: 0, sq: 0, wob: 0 }); if (M.j0) { const r = U.rng(sd + 5); for (let y = 0; y < M.j0; y++) { const h = r.int(0, NW - 1); for (let x = 0; x < NW; x++) if (x !== h) a.bd[x + y * NW] = 9; } settle(a.bd); } }
    this.fly = []; this.dg = null; this.nrain = M.rain || 0; if (!this.demo) I.onPtr = (k, p, e) => this.ptr(k, p, e); this.build();
  }
  dispose() { if (!this.demo) I.onPtr = null; if (this.unb) this.unb(); }
  foc() { return this.A[this.me] && ((this.cfg.pl[this.me] && !this.cfg.pl[this.me].b) || !this.onl) ? this.A[this.me] : this.A[this.slots[0]]; }
  me0() { const a = this.A[this.me]; return a && this.isMe(a.s) ? a : null; }
  near(s) { return s === this.foc().s; }
  late() { return this.simT > this.dur - 30; }
  /* k番目の 2つ組。みんな 同じ順番 */
  pair(k) { const c = this.sq[k]; if (c) return c; const M = this.map, h = i => U.hash(k * 7.13 + i * 3.7, this.sd + i * 1.9), nc = k < 3 ? Math.min(3, this.nc) : this.nc, p = [1 + Math.floor(h(1) * nc) % 5, 1 + Math.floor(h(2) * nc) % 5]; if (M.rb && k % M.rb === M.rb - 1) p[1] = 6; if (M.bm && k % M.bm === M.bm - 2) p[1] = 7; return (this.sq[k] = p); }
  /* ---------- 盤と 組 ---------- */
  free(a, x, y) { return x >= 0 && x < NW && y >= 0 && (y >= NH || !a.bd[x + y * NW]); }
  fit(a, x, y, r) { const y0 = Math.floor(y + 1e-4), y1 = Math.ceil(y - 1e-4), X = x + DX[r]; return this.free(a, x, y0) && this.free(a, x, y1) && this.free(a, X, y0 + DY[r]) && this.free(a, X, y1 + DY[r]); }
  mvx(a, d) { if (a.ph !== 1 || !this.fit(a, a.px + d, a.py, a.r)) return false; a.px += d; a.wob = -d; if (a.lkn < 9) { a.lk = 0; a.lkn++; } if (this.near(a.s)) A.play('tick'); return true; }
  rot(a, d = 1) { if (a.ph !== 1) return false; const r = (a.r + d + 4) % 4, T = [[a.px, a.py, r], [a.px - DX[r], a.py, r], [a.px, Math.floor(a.py) + 1, r], [a.px, a.py, (a.r + 2) % 4], [a.px, Math.floor(a.py) + 1, (a.r + 2) % 4]]; for (const t of T) if (t[1] < NH && this.fit(a, ...t)) { a.px = t[0]; a.py = t[1]; a.ra = (a.ra || 0) + (d > 0 ? -1 : 1) * Math.PI / 2; a.r = t[2]; if (a.lkn < 9) { a.lk = 0; a.lkn++; } if (this.near(a.s)) A.play('hop'); return true; } return false; }
  slam(a) { let n = 0; while (this.fit(a, a.px, a.py - 1, a.r) && n++ < 14) a.py--; a.py = Math.floor(a.py + 1e-4); if (!this.fit(a, a.px, a.py, a.r)) a.py++; this.lock(a, 1); }
  /* 落ちる先の段 */
  land(a) { let y = a.py; while (this.fit(a, a.px, y - 1, a.r) && y > 0) y--; y = Math.max(0, y); return Math.ceil(y - 1e-4) - (this.fit(a, a.px, Math.floor(y + 1e-4), a.r) && Math.floor(y + 1e-4) < Math.ceil(y - 1e-4) ? 1 : 0); }
  lock(a, hard) { const y = Math.round(a.py), q = [[a.px, y, a.c[0]], [a.px + DX[a.r], y + DY[a.r], a.c[1]]]; for (const [x, v, c] of q) if (v < NH) a.bd[x + v * NW] = c; a.ch = 0; a.at = 0; a.pp = 0; a.sq = hard ? 1 : .6; if (this.near(a.s)) { A.play(hard ? 'bonk' : 'drop'); if (hard) H.vib(12); } this.drop(a); }
  drop(a) { a.dy.fill(0); const n = settle(a.bd, a.dy); a.ph = 2; a.tm = 0; a.fT = n ? .07 + Math.sqrt(n) * .085 : .05; }
  next(a) { if (a.bd[SX + 11 * NW]) { this.emit(a.s, 'ko'); return; } a.k++; a.c = this.pair(a.k).slice(); a.px = SX; a.py = 11.6; if (!this.fit(a, SX, 11.6, 0)) a.py = 11; a.r = 0; a.ra = 0; a.ph = 1; a.tm = 0; a.lk = 0; a.lkn = 0; a.low = 99; a.sd = false; }

  /* ---------- 1人の動き ---------- */
  step(a, inp, h, live) {
    a.tm += h; if (!live) return; const me = this.isMe(a.s);
    if (a.ph === 0) { this.next(a); return; }
    if (a.ph === 1) {
      /* よこ: 押した瞬間に1つ、押しつづけると つづけて動く */ const dx = Math.abs(inp.x) > .5 ? Math.sign(inp.x) : 0; if (dx !== a.hx) { a.hx = dx; a.hd = dx ? .2 : 0; if (dx) this.mvx(a, dx); } else if (dx) { a.hd -= h; if (a.hd <= 0) { a.hd = .055; this.mvx(a, dx); } }
      if (inp.ap) this.rot(a, 1); if (me && !L.touch) { const u = inp.y > .6; if (u && !a.up) this.rot(a, 1); a.up = u; } if (inp.rl) this.rot(a, -1);
      if (inp.bp) { this.slam(a); return; }
      if (inp.y > -.4) a.sd = true; const soft = (inp.y < -.6 && a.sd) || inp.dn, v = soft ? 17 : (1.05 + this.simT / this.dur * 1.5) * this.sp, y = a.py - v * h; if (this.fit(a, a.px, y, a.r)) { a.py = y; /* まわして うき上がっても、いちばん下まで来た記録より下に行くまでは 固まる時間を もどさない(ずっと回しつづけて 止まるのを ふせぐ) */ const f = Math.floor(y + 1e-4); if (f < a.low) { a.low = f; a.lk = 0; } } else { a.py = Math.floor(a.py + 1e-4) + (this.fit(a, a.px, Math.floor(a.py + 1e-4), a.r) ? 0 : 1); a.lk += h * (soft ? 5 : 1); if (a.lk > .42) this.lock(a); } return;
    }
    if (a.ph === 2) { if (a.tm < a.fT) return; a.dy.fill(0); const f = find(a.bd); if (f) { a.ch++; const b = this.late() ? 2 : 1, p = PTS(a.ch, f) * b; a.at += ATK(a.ch, f); for (let i = 0; i < N; i++) if (out[i]) a.bd[i] += 10; a.ph = 3; a.tm = 0; a.pp = 1; this.emit(a.s, 'cl', a.ch, p, f[0], this.ctr(a)); return; } this.fin(a); return; }
    if (a.ph === 3) { if (a.tm < Math.max(.3, .46 - a.ch * .03)) return; for (let i = 0; i < N; i++) if (a.bd[i] >= 10) a.bd[i] = 0; if (!a.bd.some(q => q)) { this.emit(a.s, 'ac', this.late() ? 60 : 30); a.at += 8; } this.drop(a); return; }
    if (a.ph === 5 && a.tm > 2.3) { a.bd.fill(0); a.dy.fill(0); a.g = 0; a.ph = 0; }
  }
  ctr(a) { let x = 0, y = 0, n = 0; for (let i = 0; i < N; i++) if (a.bd[i] >= 10) { x += i % NW; y += Math.floor(i / NW); n++; } return n ? Math.round(x / n) + Math.round(y / n) * NW : 0; }
  /* 落ちて 消し終わった: 送る・ふってくる・つぎの組 */
  fin(a) {
    if (a.at > 0) { const c = Math.min(a.g, a.at); a.g -= c; a.at -= c; if (a.at > 0 && this.foes(a.s).length) this.emit(a.s, 'at', a.at, a.ch); a.at = 0; }
    if (a.g > 0 && !a.pp) { let n = Math.min(a.g, 12); a.g -= n; a.dy.fill(0); const L2 = [0, 1, 2, 3, 4, 5], put = x => { for (let y = 0; y < NH; y++) if (!a.bd[x + y * NW]) { a.bd[x + y * NW] = 9; a.dy[x + y * NW] = 13 - y + U.rr(0, 1.4); return; } }; while (n >= NW) { L2.forEach(put); n -= NW; } for (let i = 0; i < n; i++) put(L2.splice(Math.floor(Math.random() * L2.length), 1)[0]); a.ph = 2; a.tm = 0; a.fT = .42; a.pp = 1; if (this.near(a.s)) { A.play('boom'); R.shake(.12); H.vib(40); } return; }
    this.next(a);
  }

  /* ---------- 出来事 ---------- */
  on_cl(s, [k, p, n, c]) { const a = this.A[s], me = this.near(s); if (this.host) this.add(s, p); a.jy = 1; a.mx = Math.max(a.mx, k); a.lc = [k, this.simT]; const q = this.wp(s, c % NW, Math.floor(c / NW)); if (me) { A.chain(k); H.vib(12 + k * 8); if (k > 2) R.shake(.05 * k); } else if (k > 2) A.play('coin'); if (k > 1) FX.pop(q[0], q[1] + .6 * q[3], q[2] + 1, k + 'れんさ！', me ? '#ffd23f' : this.col(s), me ? 1 + Math.min(.9, k * .13) : .75); else if (me) FX.pop(q[0], q[1] + .3, q[2] + 1, '+' + p, '#ffffff', .8); this.bits(s, k); void n; }
  on_ac(s, [p]) { if (this.host) this.add(s, p); const q = this.wp(s, 2.5, 5); FX.pop(q[0], q[1], q[2] + 1, 'ぜんぶ消し！ +' + p, '#ffd23f', this.near(s) ? 1.4 : .8); FX.confetti(q[0], q[1], q[2] + 1, 26, 3 * q[3], 6); if (this.near(s)) A.play('fan'); }
  on_at(s, [n, k]) { const F = this.foes(s), m = Math.max(1, Math.round(n * [0, 1, .7, .55][F.length])); for (const f of F) { const b = this.A[f]; if (b.mine && b.ph !== 5) b.g = Math.min(60, b.g + m); this.fly.push({ a: s, b: f, t: 0, n: m }); } if (k > 2 && !this.near(s) && F.includes(this.foc().s) && this.me0()) H.banner(this.nm(s) + 'の ' + k + 'れんさ！', 'bad sub', 1100); if (this.near(s) && k > 2) H.banner('こげだんご ' + m + 'こ おくった！', 'good sub', 1100); }
  on_ko(s) { const a = this.A[s]; if (this.host) this.add(s, -Math.max(10, Math.round(this.W.sc[s] * .15)), 0); a.ko++; a.ph = 5; a.tm = 0; a.g = 0; const q = this.wp(s, 2.5, 8); FX.pop(q[0], q[1], q[2] + 1, 'つみすぎ！', '#ff8d7e', this.near(s) ? 1.4 : .8); if (this.near(s)) { A.play('crack'); A.play('lose'); R.shake(.4); H.vib(200); H.banner('つみすぎ！ 点が へった…', 'bad', 1700); } else A.play('drop'); }
  hon_rn([n]) { for (const s of this.slots) { const b = this.A[s]; if (b.mine && b.ph !== 5) b.g += n; } H.banner('こげだんごが ふるぞ！', 'bad sub', 1200); A.play('buzz'); }
  hostStep() { if (this.nrain && this.simT > this.nrain && this.simT < this.dur - 3) { this.nrain += this.map.rain; this.hemit('rn', 3); } }
  local(h, live) { for (let i = this.fly.length - 1; i >= 0; i--) { this.fly[i].t += h; if (this.fly[i].t > .7) { const f = this.fly[i], q = this.wp(f.b, 2.5, 12); this.fly.splice(i, 1); FX.burst(q[0], q[1], q[2] + 1, 8, { col: ['#5a4238', '#ff8a3a'], sp: 4, k: 1, s: .2, life: .5, g: 6 }); if (this.near(f.b)) { A.play('bonk'); H.vib(25); } } } for (const s of this.slots) { const a = this.A[s]; if (!a.mine) a.tm += h; a.jy = Math.max(0, a.jy - h * 1.4); a.sq = Math.max(0, a.sq - h * 4); } if (live && !this.lt && this.late()) { this.lt = 1; if (this.simT < this.dur - 28) { H.banner('のこり30秒！ 点が2ばい！', 'good', 1900); A.play('fan'); } } }
  timeUp() { let b = this.slots[0]; for (const s of this.slots) if (this.A[s].mx > this.A[b].mx) b = s; this.finish(null, this.A[b].mx > 1 ? 'さいこう: ' + this.nm(b) + 'の ' + this.A[b].mx + 'れんさ' : ''); }
  scSub(s) { const a = this.A[s]; return a.mx > 1 ? 'さいこう' + a.mx + 'れんさ' : ''; }

  /* ---------- 指・マウス(盤の上): よこに なぞる=うごかす、タップ=まわす、下へ なぞる=はやく落とす、下へ はじく=ストン ---------- */
  ptr(k, p, e) {
    const a = this.me0(), g = this.dg, now = e.timeStamp || performance.now(); if (k === 'down') { if (!a || I.block || g) return false; const q = this.hitB(p); if (!q) return false; if (e.button === 2) { this.gq = { rl: 1 }; return true; } this.dg = { id: e.pointerId, x: p.x, y: p.y, sx: p.x, sy: p.y, t: now, c: q, k: a.k, mv: 0, L: [[p.y, now]] }; return true; }
    if (!g || g.id !== e.pointerId) return false; if (k === 'move') { g.L.push([p.y, now]); if (g.L.length > 20) g.L.shift(); if (!a) return true; if (a.k !== g.k) { g.k = a.k; g.x = p.x; g.y = p.y; g.mv = 1; g.off = 1; } const c = g.c; let n = 0; while (p.x - g.x > c * .8 && n++ < 6) { g.x += c; g.mv = 1; this.mvx(a, 1); } while (p.x - g.x < -c * .8 && n++ < 12) { g.x -= c; g.mv = 1; this.mvx(a, -1); } if (g.off && Math.abs(p.y - g.y) < c * .5) g.off = 0; while (p.y - g.y > c && a.ph === 1 && !g.off && n++ < 24) { g.y += c; g.mv = 1; if (this.fit(a, a.px, a.py - 1, a.r)) a.py--; } return true; }
    this.dg = null; if (!a || e.type === 'pointercancel') return true; const d = Math.hypot(p.x - g.sx, p.y - g.sy); if (d < g.c * .6 && now - g.t < 450) { this.gq = p.x < 0 ? { rl: 1 } : { ap: 1 }; return true; } let o = g.L[0]; for (const q of g.L) if (now - q[1] <= 90) { o = q; break; } const v = (p.y - o[0]) / Math.max(12, now - o[1]) * 1000 / g.c; if (v > 14 && p.y - g.sy > g.c * 1.6 && a.k === g.k) this.gq = { bp: 1 }; return true;
  }
  fixed(h) { const a = this.me0(), q = this.gq; if (q && a) { /* 指の合図を つぎの1コマの 入力に まぜる */ this.gq = null; if (this.live() && a.ph === 1) { if (q.ap) this.rot(a, 1); if (q.rl) this.rot(a, -1); if (q.bp) this.slam(a); } } super.fixed(h); }

  /* ---------- CPU: 置ける所を ぜんぶ ためして、よさそうな所へ ---------- */
  bot(a, b, h) {
    if (a.ph !== 1) return {}; const lv = this.demo ? 2 : this.lv; if (b.k !== a.k || b.ko !== a.ko) { b.k = a.k; b.ko = a.ko; b.rn = 0; b.st = 0; b.i = 0; b.bs = -1e9; b.go = null; b.wt = this.simT + U.rr(...[[.5, 1.1], [.2, .5], [.06, .2]][lv]); b.L = []; for (let r = 0; r < 4; r++) for (let x = 0; x < NW; x++) { const X = x + DX[r]; if (X >= 0 && X < NW && !(r > 1 && a.c[0] === a.c[1])) b.L.push([x, r]); } }
    const T = this.tb || (this.tb = new Array(N)); for (let n = 0; n < (lv ? 3 : 6) && b.i < b.L.length; n++, b.i++) { const [x, r] = b.L[b.i], v = this.eval(a, x, r, T, lv) + (Math.random() - .5) * [46, 10, 3][lv]; if (v > b.bs) { b.bs = v; b.go = [x, r]; } }
    if (b.i < b.L.length || this.simT < b.wt || !b.go) return {}; if (this.simT < (b.nx || 0)) return b.rp ? { y: -1 } : {}; b.nx = this.simT + U.rr(...[[.2, .42], [.1, .22], [.05, .11]][lv]); const [x, r] = b.go; b.rp = false; if (a.r !== r) { b.rn = (b.rn || 0) + 1; if (b.rn > 6) { b.go = [a.px, a.r]; return {}; } const d = (r - a.r + 4) % 4; if (d === 3) return { rl: true }; return { ap: true }; } if (a.px !== x) { a.hx = 0; if (!this.fit(a, a.px + Math.sign(x - a.px), a.py, a.r) && (b.st = (b.st || 0) + 1) > 4) { b.st = 0; b.go = [a.px, a.r]; } return { x: Math.sign(x - a.px) }; } b.st = 0; if (lv === 2 && Math.random() < .6) return { bp: true }; if (lv > 0 || Math.random() < .5) { b.rp = true; a.sd = true; return { y: -1 }; } return {};
  }
  eval(a, x, r, T, lv) {
    for (let i = 0; i < N; i++) T[i] = a.bd[i]; const hgt = c => { let y = 0; while (y < NH && T[c + y * NW]) y++; return y; }, put = (c, v) => { const y = hgt(c); if (y < NH) T[c + y * NW] = v; }; const X = x + DX[r]; if (r === 2) { put(X, a.c[1]); put(x, a.c[0]); } else { put(x, a.c[0]); put(X, a.c[1]); } if (T[SX + 11 * NW]) { const q = run(T); if (T[SX + 11 * NW] || !q[0]) return -9999; return q[1]; }
    const q = run(T), H2 = [0, 1, 2, 3, 4, 5].map(hgt), mh = Math.max(...H2), sum = H2.reduce((m, v) => m + v, 0), dan = sum > 38 || H2[SX] > 8 || a.g > 5 || this.simT > this.dur - 14; let v = 0;
    if (lv === 2 && !dan && q[0] > 0 && q[0] < 3) v -= 40; else v += q[1] * (lv === 0 ? 2.5 : 2) + (q[0] ? 20 : 0);
    v -= H2.reduce((m, y) => m + y * y, 0) * .16 + Math.max(0, H2[SX] - 7) * 26 + Math.max(0, mh - 9) * 14; for (let c = 0; c < NW - 1; c++) v -= Math.abs(H2[c] - H2[c + 1]) * 1.1;
    /* 同じ色が となり合っているほど よい */ let ad = 0; for (let i = 0; i < N - NW; i++) { const c = T[i]; if (!c || c > 5) continue; if (i % NW < NW - 1 && T[i + 1] === c) ad += 3.2; if (T[i + NW] === c) ad += 3.6; } v += ad;
    if (lv) { /* あと1〜2こで 何れんさ できるか */ let bk = 0; const S = this.ts || (this.ts = new Array(N)); for (let c = 0; c < NW; c++) { const y = H2[c]; if (y > 10) continue; const near = new Set(); if (y) near.add(T[c + (y - 1) * NW]); if (c && T[c - 1 + y * NW]) near.add(T[c - 1 + y * NW]); if (c < NW - 1 && T[c + 1 + y * NW]) near.add(T[c + 1 + y * NW]); for (const k of near) { if (k < 1 || k > 5) continue; for (let i = 0; i < N; i++) S[i] = T[i]; S[c + y * NW] = k; if (y + 1 < NH) S[c + (y + 1) * NW] = k; const w = run(S); bk = Math.max(bk, w[0]); } } v += bk * bk * (lv > 1 ? 9 : 4); }
    return v;
  }
  /* ---------- 通信 ---------- */
  packX(a) { let s = ''; for (let i = 0; i < N; i++) s += String.fromCharCode(48 + a.bd[i]); return [s.replace(/0+$/, ''), a.ph, a.g, a.px, U.q(a.py), a.r, a.c[0] * 10 + a.c[1], a.k, a.mx, a.ko]; }
  unpackX(a, r, i) { const s = r[i], o = a.bd.slice(); for (let j = 0; j < N; j++) a.bd[j] = j < s.length ? s.charCodeAt(j) - 48 : 0; if (r[i + 1] !== a.ph) { a.ph = r[i + 1]; a.tm = 0; } a.g = r[i + 2]; if (r[i + 7] !== a.k) { a.k = r[i + 7]; a.vx0 = r[i + 3]; a.vy0 = r[i + 4]; } a.px = r[i + 3]; a.py = r[i + 4]; a.r = r[i + 5]; a.c = [Math.floor(r[i + 6] / 10), r[i + 6] % 10]; a.mx = r[i + 8]; a.ko = r[i + 9]; void o; }
  adopt(a) { for (let i = 0; i < N; i++) if (a.bd[i] >= 10) a.bd[i] = 0; a.tm = 0; a.lk = 0; a.lkn = 0; a.low = 99; a.at = 0; a.pp = 0; a.sd = true; if (a.ph === 1) { if (!this.fit(a, a.px, a.py, a.r)) { a.ph = 0; } } else if (a.ph === 2 || a.ph === 3) this.drop(a); }
}
TW.DangoG = Dango; D.K = { NW, NH, N, SX, DX, DY };
const sg = (o, k, d, L2, v0 = 0) => '<div class="seg" data-o="' + k + '">' + L2.map((t, i) => '<button data-v="' + (i + v0) + '" class="' + ((o[k] === undefined ? d : o[k]) === String(i + v0) ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
TW.def({ id: 'dango', n: 'だんごパズル対決', sub: '4つ つなげて消して 相手に おじゃま', cols: ['#ff7fae', '#6cc24a'], orient: 'any', dur: 120, bgm: 'quiz', mapd: MAPS, mapL: 'ばしょ', cls: Dango, score: v => v + '点',
  opts: o => { if (!o.dt || !'012'.includes(o.dt)) o.dt = '1'; if (!o.dc || !'345'.includes(o.dc)) o.dc = '4'; if (!o.dv || !'012'.includes(o.dv)) o.dv = '1'; return '<span>時間</span>' + sg(o, 'dt', '1', ['1分半', '2分', '3分']) + '<span>だんごの色</span>' + sg(o, 'dc', '4', ['3色', '4色', '5色'], 3) + '<span>落ちる速さ</span>' + sg(o, 'dv', '1', ['ゆっくり', 'ふつう', 'はやい']); }, inf: o => '<em>' + ['1分半', '2分', '3分'][o.dt === undefined ? 1 : +o.dt] + '</em><em>' + (o.dc || 4) + '色</em>', cupOpt: () => ({ dt: '0', dc: '4', dv: '1' }), pack: o => ({ t: cl(o.dt === undefined ? 1 : +o.dt, 0, 2), c: cl(o.dc === undefined ? 4 : +o.dc, 3, 5), v: cl(o.dv === undefined ? 1 : +o.dv, 0, 2) }),
  ctl: (t, m) => [[m ? 'スティック' : 'A / D', m ? '動かす・下で はやく' : '動かす'], ...(m ? [] : [['S', 'はやく落とす']]), [m ? 'A' : 'スペース', 'まわす', 'A'], [m ? 'B' : 'K', 'いっきに落とす', 'B'], ...(m ? [['盤を なぞる', '動かす(タップで まわす)']] : [])], pad: () => ['stick', 'まわす', 'ストン'] });
})();
