/* どんどこ祭り太鼓 — 流れてくる音符に合わせて たたく
 * 全員が同じ譜面を同時にたたく。判定は自分の端末だけで決めて、点数とコンボを配る。
 * 譜面: 1小節=8文字。 d ドン  k カッ  D K 大きい音符  w ドド(16分)  e カカ  q ドカ  . 休み */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Input: I, Layout: L, Kit: K } = TW, N = TW.Net;
const S0 = 2.4, DF = ['かんたん', 'ふつう', 'むずかしい'], WIN = [[.085, .17], [.065, .14], [.055, .12]], APP = [2.3, 1.95, 1.65];
const OND = 'd.ddk.kd d.dkD... d.ddk.dd d.dkK... d.ddk.kd d.dkD... d.ddkddk D..kD...', CAN = 'D...ddkk d.d.ddkd k.k.ddkk dkdkddkk D...ddkk d.d.ddkd k.k.ddkk dkddD...';
const MAPS = [
  { n: 'てんやわんや音頭', by: 'オリジナル', tr: 'matsuri', rep: 2, th: 'matsuri', c: [OND, 'd.dwk.kd d.dkDkk. d.dwk.dd d.dkKdd. dwddk.kd dwdkDkk. d.ddkwdk D.ekD...', 'ddkdddkd ddkdD.k. ddkdddkd ddkdK.d. dkddkddk dkddD.k. dkwkdkwk D.dkD...', 'dwkddwkd wkwkD.k. dwkddwkd wkwkK.d. qdkdqdkd wewkD.k. wkwkwewe D.dkD...'] },
  { n: '天国と地獄', by: 'オッフェンバック', tr: 'cancan', rep: 2, th: 'candy', c: [CAN, 'D.k.ddkk d.d.ddkd k.k.ddkk dkdkwkwk D.k.ddkk d.dkddkd k.kdddkk dkddD...', 'D.w.ddkk d.dkwdkd k.kdwdkk dkdkwkwk D.w.ddkk dkdkwdkd kdkdwdkk dkwdD...', 'Dwk.wdkk dwdkwdkd kwkdwdkk wkwkwewe Dwk.wdkk dwdkwdkd kwkdwdkk wkwkD...'] },
  { n: 'トルコ行進曲', by: 'モーツァルト', tr: 'turk', rep: 1, th: 'desert', c: ['..ww', 'd.wwd.ee wwwwD.dk dkdkdkdk dkddD.ww', 'd.wwd.ee wwwwD.dk dwkddwkd dwddD.dk', 'ddeed.dk ddeed.dk kkwwd.dk kkwwd.ww', 'd.wwd.ee wwwwD.dk Dkdkdkdk d.k.D.dk', 'ddeed.dk ddeed.dk kkwwd.dk kkwwd.ww', 'd.wwd.ee wewed.dk Ddkddkdk dkw.D...'] },
  { n: 'さくらさくら', by: '日本古謡', tr: 'sakura2', rep: 1, th: 'sakura', c: ['d.d.D... k.k.D... d.d.k.k. d.dkD... k.d.k.d. d.dkD... d.d.k.k. d.dkD... k.d.k.d. d.dkD... d.d.D... k.k.D... d.k.ddk. D...K...', 'd.ddD.k. k.kkD.d. ddkdkkdk d.dkDkk. kdkdkdkd ddkkD.k. ddkdkkdk d.dkDkk. kdkdkdkd ddkkD.k. d.ddD.w. k.kkD.e. dkdkwdk. D.kkD...'] },
  { n: 'よろこびの歌', by: 'ベートーベン', tr: 'joy', rep: 2, th: 'sky', c: ['d.d.k.k. k.k.d.d. d.d.k.k. d..dD... d.d.k.k. k.k.d.d. d.d.k.k. d..dD... d.d.k.d. d.kkk.d. d.kkk.d. d.d.K... d.d.k.k. k.k.d.d. d.d.k.k. d..dD...', 'd.ddk.kk k.kkd.dd d.ddk.kk d.kdD.k. ddk.ddk. kkd.kkd. ddk.kdk. d.kdD.k. d.w.k.d. d.kkkdd. d.kkkdd. dkdkK.w. dkdkdkdk kdkdkdkd dwkddwkd d.kdD...'] },
  { n: 'ジングルベル', by: 'ピアポント', tr: 'jingle', rep: 2, th: 'snow', c: ['d.d.D... d.d.D... d.k.d.kd D...k.k. k.k.k.kk k.d.d.dd d.k.k.d. K...D... d.d.D... d.d.D... d.k.d.kd D...k.k. k.k.k.kk k.d.d.dd k.k.d.d. D...D...', 'ddk.D.k. ddk.D.k. d.kkd.kd D.kkddkk kkd.kkd. kkd.dddd ddk.kkd. K.ddD.kk ddk.D.w. ddk.D.w. d.kkd.kd D.kkddkk kkdkkkdk kkdkdkdk kdkdwdkd D.k.D...'] }
];
const OJ = [['けむり玉', '#cfd6e4'], ['スピードアップ', '#ff8a4a'], ['ゆらゆら', '#8fd0ff']];

class Taiko extends TW.Game {
  init() {
    const M = this.map, df = this.df = this.cfg.opt.df === undefined ? 1 : this.cfg.opt.df, inf = A.songInfo(M.tr); this.ln = inf.len * M.rep; this.dur = S0 + this.ln + 1.2; this.env = Object.assign({}, K.TH[M.th].e, { sh: [0, 0, 0, 7] });
    /* 譜面をならべる */
    const s = M.c.join('').replace(/ /g, ''), nt = this.nt = [], st = inf.bar / 8, tot = Math.round(this.ln / inf.bar); let k = 0;
    for (let i = 0; i < tot * 8; i++) { const c = s[i] || '.', t = S0 + i * st; if (c === '.') continue; if (df === 0 && i % 2 && !/[DK]/.test(c)) continue; if (df === 0 && M.tr !== 'sakura2' && i % 4 === 2 && /[wkeqd]/.test(c) && (i >> 3) % 2 && c === 'd') continue; const two = 'weq'.includes(c), a = /[dwqD]/.test(c) ? 0 : 1; nt.push({ t, k: a, b: /[DK]/.test(c) ? 1 : 0, i: k++ }); if (two && df === 2) nt.push({ t: t + st / 2, k: c === 'w' ? 0 : 1, b: 0, i: k++ }); } this.bar = inf.bar;
    this.hit = new Int8Array(nt.length); this.p = 0; this.win = WIN[df]; this.oj = [null, null, null, null]; this.fly = []; this.noTimer = false;
    this.slots.forEach((s, i) => { const a = this.A[s]; Object.assign(a, { x: 0, z: -.75, dir: 0, pts: 0, cb: 0, mx: 0, gd: 0, ok: 0, ms: 0, n: 0, lt: 0, lj: 0, hL: 0, hR: 0, q: 0, no: 15 }); a.vdir = 0; });
    this.pk = ''; this.place(); I.onTap = p => this.press(p.x < L.w / 2 ? 0 : 1); I.onKey = c => { if (/^(KeyF|KeyJ|Space|KeyG|KeyH)$/.test(c)) { this.press(0); return true; } if (/^(KeyD|KeyK|KeyS|KeyL)$/.test(c)) { this.press(1); return true; } return false; };
    this.root = H.ui('<div class="tkp l"><span>ドン<small>' + (L.touch ? '左をタップ' : 'F・J') + '</small></span></div><div class="tkp r"><span>カッ<small>' + (L.touch ? '右をタップ' : 'D・K') + '</small></span></div><div class="tj"></div><div class="tcb"></div>'); this.pd = [...this.root.querySelectorAll('.tkp')]; this.ej = this.root.querySelector('.tj'); this.ec = this.root.querySelector('.tcb'); this.sg = 0; document.getElementById('hud').classList.add('slim');
  }
  /* 縦画面と横画面で、ならび方を変える */
  place() {
    const P = L.port, k = P ? 'p' : 'l'; if (this.pk === k) return; this.pk = k; this.lw = P ? 3.2 : 6; this.ly = P ? 3.5 : 3.35; this.jx = -this.lw + (P ? .85 : 1.35); const n = this.slots.length, d = P ? 1.55 : 1.95; this.slots.forEach((s, i) => { this.A[s].x = (i - (n - 1) / 2) * d; }); this.camKey = '';
    if (this.st) R.freeStatic(this.st); const M = this.map, th = K.TH[M.th], N0 = { r: 0 }; this.st = R.makeStatic(() => { R.noShadow(1); if (th.out) R.at('plane', 0, -.5, -4, 90, 1, 90, th.out[0], { p: th.out[2], c2: th.out[1], s: th.out[3] }); R.noShadow(0); R.at('rbox', 0, -.26, -.8, 9.6, .5, 4.4, '#b87a48', { p: 5, c2: '#96603a', s: 1.6 }); for (let i = 0; i < 24; i++) R.at('rbox', -4.6 + i * .4, -.24, 1.43, .4, .46, .05, i % 2 ? '#ffffff' : '#e5352d', N0); for (const k of [-1, 1]) { R.limb(k * 4.5, 0, -2.6, k * 4.5, 5.6, -2.6, .13, '#e5352d', null, 'cyll'); } R.at('rbox', 0, 5.5, -2.6, 9.6, .3, .4, '#e5352d'); Mo.lanternLine([-4.5, 5.2, -2.4], [4.5, 5.2, -2.4], 9, ['#ffb347', '#ff6b52', '#ffd86b'], .5, 1); const r = U.rng(3), ob = th.ob; for (let i = 0; i < 12; i++) { const o = ob[i % ob.length], x = (i - 5.5) * 2.7 + r.range(-.6, .6), z = -6.4 - r() * 4; R.save(); R.move(0, -.5, 0); K.O[o[0]](x, z, o[1] * 1.1, i, o[2]); R.restore(); }
      const w = this.lw, y = this.ly; R.at('rbox', 0, y, -.12, w * 2 + .3, 1.55, .14, '#ffc21a'); R.at('rbox', 0, y, -.08, w * 2 + .1, 1.35, .14, '#3a2f52', N0); R.at('rbox', this.jx - (P ? .02 : .1), y, -.03, P ? 1.4 : 1.9, 1.35, .12, '#ff8a3a', N0); });
  }
  mkCam() { const P = L.port, w = this.lw + .15; return R.fit({ pts: [[-w, this.ly + .8, 0], [w, this.ly + .8, 0], [-w, -.2, .9], [w, -.2, .9]], pitch: 10, fov: 30, mt: P ? .17 : .15, mb: P ? .37 : .1, ml: .015, mr: .015 }); }
  camera(dt) { this.place(); return super.camera(dt); }
  now() { return (N.now() - this.cfg.t0) / 1000; }
  /* ---- たたく ---- */
  press(k) {
    const a = this.A[this.me]; if (!a || !this.isMe(this.me) || this.W.ov || this.t < -3) return; const e = this.pd[k]; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 90); A.play(k ? 'ka' : 'don'); a.n++; a.lt = k; this.swing(a, k); a.lj = 3; if (!this.live()) return;
    const t = this.now() - A.lag / 1000, W = this.win[1]; for (let i = this.p; i < this.nt.length; i++) { const q = this.nt[i]; if (q.t > t + W) break; if (this.hit[i] || q.k !== k || q.t < t - W) continue; const d = t - q.t, g = Math.abs(d) <= this.win[0] ? 2 : 1; this.hit[i] = g; this.judge(a, g, q); this.fly.push({ x: this.jx, k, b: q.b, t: 0 }); this.say(g === 2 ? '良' : '可', g === 2 ? '#ffd23f' : '#ffffff', g === 2 ? '' : d < 0 ? 'はやい' : 'おそい'); if (q.b) { H.vib(25); FX.ring(this.jx, this.ly, .2, 1.2, '#ffe14a', .3); } return; }
  }
  judge(a, g, q) { if (g) { a.cb++; a.mx = Math.max(a.mx, a.cb); a.pts += (g === 2 ? 10 : 5) * (q.b ? 2 : 1) + Math.min(5, Math.floor(a.cb / 10)); if (g === 2) a.gd++; else a.ok++; a.lj = g; if (a.cb >= a.no) { a.no += 25; const k = Math.floor(Math.random() * 3); this.emit(a.s, 'oj', k); } } else { a.cb = 0; a.ms++; a.no = Math.max(15, Math.min(a.no, 15)); a.lj = 0; } }
  say(t, c, s) { const e = this.ej; e.className = 'tj'; void e.offsetWidth; e.innerHTML = t + (s ? '<small>' + s + '</small>' : ''); e.style.color = c; const p = R.project(this.jx, this.ly + 1.25, 0); e.style.transform = 'translate(' + p.x.toFixed(0) + 'px,' + p.y.toFixed(0) + 'px) translate(-50%,-60%)'; e.className = 'tj go'; }
  swing(a, k) { if (k) a.q = a.q ? 0 : 1; if (a.n % 2) a.hR = 1; else a.hL = 1; a.hk = k; a.hd = .16; }
  on_oj(s, [k]) { const n = OJ[k], a = this.A[s]; FX.pop(a.x, 2.5, .3, 'おじゃま「' + n[0] + '」！', this.col(s), .95); A.play('flip'); for (const f of this.foes(s)) this.oj[f] = { k, t: this.simT }; if (!this.same(s, this.me) && this.isMe(this.me)) H.vib(60); }
  bad(s) { const o = this.oj[s]; return o && this.simT - o.t < 5 ? o.k : -1; }
  step(a, inp) { a.vx = a.vz = a.vy = 0; if (this.isMe(a.s)) { /* ゲームパッドの A / B */ if (inp.ap) this.press(0); if (inp.bp) this.press(1); } }
  /* CPUのたたき方(自分以外の、この端末が動かす分) */
  bot() { return {}; }
  bots(h) {
    const lv = this.lv, t = this.simT; for (const s of this.slots) { const a = this.A[s]; if (!a.mine || this.isMe(s)) continue; const b = this.brain[s]; if (b.i === undefined) { b.i = 0; while (b.i < this.nt.length && this.nt[b.i].t < t) b.i++; b.r = null; b.ca = [.5, .68, .86][lv] + U.rr(-.06, .06); } while (b.i < this.nt.length) { const q = this.nt[b.i]; if (b.r === null || b.r === undefined) { const p = b.ca - (this.bad(s) >= 0 ? .16 : 0) - (this.df === 2 ? .06 : 0), x = Math.random(); b.r = x < p ? 2 : x < p + (1 - p) * .62 ? 1 : 0; b.d = b.r === 2 ? U.rr(-.03, .03) : b.r === 1 ? U.rr(.05, .11) : .14; } if (t < q.t + b.d) break; if (b.r) { a.n++; a.lt = q.k; this.swing(a, q.k); } this.judge(a, b.r, q); b.i++; b.r = null; } }
  }
  local(h, live) {
    const a = this.A[this.me], t = this.simT; if (live) this.bots(h); if (live && a && this.isMe(this.me)) { const T = t - A.lag / 1000; while (this.p < this.nt.length && (this.hit[this.p] || this.nt[this.p].t < T - this.win[1])) { if (!this.hit[this.p]) { this.hit[this.p] = 3; this.judge(a, 0, this.nt[this.p]); this.say('不可', '#8fa0c8'); } this.p++; } } else while (this.p < this.nt.length && this.nt[this.p].t < t - .02) { if (!this.hit[this.p]) { this.hit[this.p] = 1; this.fly.push({ x: this.jx, k: this.nt[this.p].k, b: this.nt[this.p].b, t: 0 }); } this.p++; }
    if (t > -2.9 && t < this.dur - 1) { this.sg -= h; if (this.sg <= 0) { this.sg = .5; const d = S0 - this.now(); if (!this.sn) { this.sn = 1; A.song(this.map.tr, this.map.rep, d); } else A.songSync(d); } }
  }
  adopt(a) { const b = this.brain[a.s]; if (b) b.i = undefined; }
  hostStep() { this.W.sc = this.A.map(a => a ? a.pts : 0); }
  timeUp() { this.W.sc = this.A.map(a => a ? a.pts : 0); this.W.x = this.A.map(a => a ? [a.gd, a.ok, a.ms, a.mx] : null); this.finish(); }
  extra() { return this.W.x; }
  onOver() { A.music(null); }
  dispose() { document.getElementById('hud').classList.remove('slim'); if (this.st) { R.freeStatic(this.st); this.st = null; } A.music(null); }
  packX(a) { return [a.pts, a.cb, a.n, a.lt, a.lj, a.mx, a.gd, a.ok, a.ms, a.no]; }
  unpackX(a, r, i) { const n = r[i + 2]; a.pts = r[i]; a.cb = r[i + 1]; a.lt = r[i + 3]; a.lj = r[i + 4]; a.mx = r[i + 5]; a.gd = r[i + 6]; a.ok = r[i + 7]; a.ms = r[i + 8]; a.no = r[i + 9]; if (n !== a.n) { a.n = n; this.swing(a, a.lt); } }
  /* ---- 絵 ---- */
  face(x, y, z, k, b, s = 1) { const r = (b ? .55 : .38) * s, c = k ? '#2f8bff' : '#ff4a3d'; R.save(); R.move(x, y, z); R.rx(1.5708); R.at('cyl', 0, -.05, 0, r * 1.18, .1, r * 1.18, '#fffaf0', { r: 0, e: .15 }); R.at('cyl', 0, .02, 0, r, .06, r, c, { r: 0, e: .25 }); R.restore(); for (const e of [-1, 1]) R.at('sphs', x + e * r * .34, y + r * .12, z + .1, r * .11, r * .16, .02, '#2a2033', { r: 0 }); R.at('box', x, y - r * .22, z + .1, r * .36, r * .1, .02, '#2a2033', { r: 0 }); }
  draw(dt) {
    const t = this.now(), tt = R.t, y = this.ly, w = this.lw, jx = this.jx, bd = this.isMe(this.me) ? this.bad(this.me) : -1, ns = L.port ? .76 : 1, ap = APP[this.df] * (bd === 1 ? .62 : 1) * (L.port ? .82 : 1), v = (w - jx) / ap; R.drawStatic(this.st); K.fall(this.map.th, dt, 6, -5, 1);
    /* 判定の輪と音符 */
    const pu = 1 + Math.max(0, 1 - ((t - S0) % (this.bar / 4)) / (this.bar / 4) * 2.4) * .1; R.save(); R.move(jx, y, .1); R.rx(1.5708); R.at('torust', 0, 0, 0, .5 * pu * ns, .5, .5 * pu * ns, '#ffffff', { r: 0, e: .7 }); R.at('ringt', 0, 0, 0, .66 * ns, 1, .66 * ns, '#ffffff', { r: 0, a: .5, e: .4 }); R.restore();
    for (let i = Math.ceil((t - S0 - .4) / this.bar); i * this.bar + S0 < t + ap; i++) { if (i < 0 || i * this.bar > this.ln) continue; const x = jx + (S0 + i * this.bar - t) * v; if (x > -w && x < w) R.at('box', x, y, .02, .035, 1.3, .02, '#ffffff', { r: 0, a: .55, e: .3 }); }
    for (let i = this.nt.length - 1; i >= 0; i--) { const q = this.nt[i]; if (q.t > t + ap || q.t < t - .5) continue; if (this.hit[i] && this.hit[i] !== 3) continue; const x = jx + (q.t - t) * v; if (x < -w + .1 || x > w - .1) continue; const oy = bd === 2 ? Math.sin(x * 2.2 + tt * 7) * .32 : 0; this.face(x, y + oy, .06 + (this.nt.length - i) * .0006, q.k, q.b, ns * U.clamp((w - .1 - x) * 5, 0, 1)); }
    if (bd === 0) for (let i = 0; i < 6; i++) R.sprite(U.lerp(jx + 1.5, w - .8, i / 5) + Math.sin(tt * 2 + i) * .15, y + Math.cos(tt * 2.3 + i * 2) * .1, .5, 1.5, '#d5dbe8', .93, 4, tt + i);
    for (let i = this.fly.length - 1; i >= 0; i--) { const f = this.fly[i]; f.t += dt; if (f.t > .42) { this.fly.splice(i, 1); continue; } const q = f.t / .42; this.face(f.x + q * w * 1.1, y + Math.sin(q * 2.2) * 2.3, .5, f.k, f.b, ns * (1 - q * .5)); }
    /* みんなの太鼓 */
    const P = L.port; for (const s of this.slots) { const a = this.A[s], ds = P ? 1.15 : 1.35; a.hL = Math.max(0, a.hL - dt * 7); a.hR = Math.max(0, a.hR - dt * 7); a.hd = Math.max(0, (a.hd || 0) - dt); const c = this.col(s), hp = Math.max(a.hL, a.hR); Mo.taiko(a.x, 0, .25, ds, 0, a.hk ? 0 : hp * .8); const up = x => [.55 - x * .3, 1.75 - Math.sin((1 - x) * Math.PI) * .5 - x * .9]; const y0 = Math.abs(Math.sin((t - S0) / (this.bar / 4) * Math.PI)) * (t > S0 ? .07 : 0); this.animal(a, { y: .12 + y0, s: P ? .95 : 1.08, armL: up(a.hL), armR: up(a.hR), eye: a.cb >= 30 ? 'h' : this.bad(s) >= 0 ? 'w' : undefined, tool: (k, x, y1, z, dx, dy, dz) => R.limb(x, y1, z, x + dx * .2, y1 + dy * .34 - .02, z + dz * .42 + .1, .032, '#ffe3b0', { r: 0 }, 'cyll') }); if (a.hd > .13) { FX.add({ x: a.x, y: ds * .8, z: .7, life: .22, s0: .3, s1: 1, col: a.hk ? '#8fd0ff' : '#ffb08a', k: 0, add: 1, a: .8 }); } if (a.cb >= 10 && Math.random() < dt * 5) FX.add({ x: a.x + U.rr(-.6, .6), y: .3, z: .3, vy: 1.8, life: .9, s0: .16, s1: 0, col: a.cb >= 50 ? '#ffe14a' : c, k: 3 }); if (this.bad(s) >= 0) R.sprite(a.x + .55, 1.9 + Math.sin(tt * 6) * .06, .3, .4, OJ[this.bad(s)][1], .95, 4, tt); this.tag(a, P ? 1.95 : 2.2); }
  }
  scText(s) { return this.A[s].pts; }
  teamSc() { const T = [0, 0]; this.slots.forEach(s => { T[this.cfg.tm[s]] += this.A[s].pts; }); return T; }
  scSub(s) { return this.A[s].cb >= 5 ? this.A[s].cb + 'コンボ' : ''; }
  hud() { const a = this.A[this.me]; if (!a) return; const c = this.isMe(this.me) && a.cb >= 5 ? a.cb : 0; if (this.lc !== c) { this.lc = c; this.ec.innerHTML = c ? c + '<small>コンボ</small>' : ''; } if (c) { const p = R.project(this.jx, this.ly - 1.05, .2); const k = L.port ? 'translate(-50%,0)' : 'translate(' + p.x.toFixed(0) + 'px,' + p.y.toFixed(0) + 'px) translate(-50%,-20%)'; if (this.ek !== k) { this.ek = k; this.ec.style.transform = k; } } const m = this.t > -3 && this.t < S0 - .3 ? '♪ ' + this.map.n + '（' + this.map.by + '）' : ''; H.mission(m); }
}
TW.def({ id: 'taiko', n: 'どんどこ祭り太鼓', sub: '曲に合わせてドンとカッ', cols: ['#e5352d', '#ffd23f'], orient: 'any', dur: 60, bgm: '', mapd: MAPS, mapL: '曲', cls: Taiko, score: v => v + '点',
  opts: o => { if (!['0', '1', '2'].includes(o.df)) o.df = '1'; return '<span>むずかしさ</span><div class="seg" data-o="df">' + DF.map((n, i) => '<button data-v="' + i + '" class="' + (o.df === String(i) ? 'on' : '') + '">' + n + '</button>').join('') + '</div>'; },
  pack: o => ({ df: U.clamp(o.df === undefined ? 1 : +o.df || 0, 0, 2) }),
  resHtml: g => { const x = g.res.ex; return '<table class="tw-tbl"><tr><th></th><th>良</th><th>可</th><th>不可</th><th>最大コンボ</th></tr>' + [0, 1, 2, 3].filter(k => g.pl[k] && x[k]).map(k => '<tr><td>' + U.esc(g.pl[k].nm) + '</td>' + x[k].map(v => '<td>' + v + '</td>').join('') + '</tr>').join('') + '</table>'; },
  rule: t => ['<b>赤い音符はドン</b>、<b>青い音符はカッ</b>。白い輪に重なったらたたく', 'つづけて成功するとコンボ。点数が増えて、<b>15コンボ</b> で相手に <b>おじゃま</b> が発動', t ? '同じ曲をみんなで同時にたたく。2人の合計が多いチームの勝ち' : '同じ曲をみんなで同時にたたいて、点数で勝負'],
  ctl: (t, m) => m ? [['画面の左', 'ドン'], ['画面の右', 'カッ']] : [['F・J', 'ドン'], ['D・K', 'カッ']], pad: () => ['tap', null, null] });
})();
