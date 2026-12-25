/* hane.js — 墨ぬり羽根つき。羽根を 打ち合って、落とした人は 顔に墨をぬられる
 *
 *  羽根は「とび方」F[i] = [番号, 打った人, 受ける人, x0, z0, x1, z1, 打った時刻, とどくまでの秒, 種類] だけで きまる。
 *  打ったかどうかは 打つ人の端末が決めて(すぐ返る)、落としたかどうかは ホストが決める。
 *  k: 0ふつう 1スマッシュ 2ポトリ 3はじめの羽根
 */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Kit: K } = TW, cl = U.clamp, PI = Math.PI, HN = TW.Hane = {};
const RC = 1.32, YH = 1.1, SPD = 4.9;
/* c:コートの半分 tm:とぶ時間の倍率 sp:すべる h:高さの倍率 z:羽根の大きさ */
const MAPS = HN.MAPS = [
  { n: '神社の境内', th: 'sakura', c: 4.6 }, { n: 'お正月の夜市', th: 'matsuri', c: 4.6 }, { n: '雪の広場', th: 'snow', c: 4.6, sp: 3 }, { n: '海辺のコート', th: 'beach', c: 5.3, tm: 1.12 }, { n: '竹やぶ道場', th: 'bamboo', c: 4.1, tm: .9 }, { n: 'もみじ寺', th: 'autumn', c: 4.9 }, { n: '大きな羽根のおかし村', th: 'candy', c: 5, z: 1.6, tm: 1.1 }, { n: 'マグマのふち', th: 'lava', c: 4.3, tm: .92 }, { n: 'ふんわり宇宙', th: 'space', c: 5.1, tm: 1.3, h: 1.4 }
];

class Hane extends TW.Game {
  init() {
    const o = this.cfg.opt || {}, M = this.map, n = this.slots.length; this.dur = [60, 90, 150][o.t === undefined ? 1 : +o.t] || 90; this.fast = o.v === undefined ? 1 : +o.v; this.C = M.c; this.env = K.env(M.th); this.snap = 5; const C = this.C, Z = this.Z = {}, X = this.CX = C * (n === 2 && !this.team ? 1.1 : 1.3), D = this.CZ = C * (this.team ? .86 : .94);
    /* 陣地: 2対2 と 2人は 半分ずつ、それ以外は 4つに分ける */
    if (this.team) { for (const s of this.slots) { const g = this.cfg.tm[s] ? 1 : -1; Z[s] = g < 0 ? [-X, 0, -D, D] : [0, X, -D, D]; } this.half = 1; } else if (n === 2) { this.slots.forEach((s, i) => { Z[s] = i ? [-X, X, -D, 0] : [-X, X, 0, D]; }); this.half = 2; } else { const Q = [[-X, 0, 0, D], [0, X, 0, D], [0, X, -D, 0], [-X, 0, -D, 0]]; this.slots.forEach((s, i) => { Z[s] = Q[i]; }); this.half = 0; }
    /* 自分の陣地が 手前に来るように 見る向きを まわす(操作も いっしょに まわる) */
    const f = this.foc().s, z = Z[f]; this.yaw = this.half === 1 ? 0 : (z[2] + z[3]) / 2 > 0 ? 0 : PI; const ix = [0, 0]; for (const s of this.slots) { const a = this.A[s], q = Z[s]; let x = (q[0] + q[1]) / 2, zz = (q[2] + q[3]) / 2; if (this.team) { zz = (ix[this.cfg.tm[s]]++ ? 1 : -1) * D * .45; } Object.assign(a, { x, z: zz, dir: Math.atan2(-x, -zz), ink: 0, sw: -9, swk: 0, bf: 0, bk: 0, wc: 0, hx: x, hz: zz, jy: 0, sad: 0 }); a.vdir = a.dir; }
    this.W.sc = this.W.sc.map((v, s) => this.cfg.pl[s] ? 20 : 0); this.W.ik = [0, 0, 0, 0]; this.W.f = [this.serve(1, this.slots[Math.floor(this.rnd() * n)], .4)]; this.F = this.W.f.map(q => this.wrap(q)); this.dead = []; this.build();
  }
  foc() { return this.A[this.me] && ((this.cfg.pl[this.me] && !this.cfg.pl[this.me].b) || !this.onl) ? this.A[this.me] : this.A[this.slots[0]]; }
  near(s) { return s === this.foc().s; }
  wrap(q) { return { q: q.slice(), lt: -9, r: Math.random() * 6 }; }
  /* とんでくる羽根を 出す(まん中の 高い所から) */
  serve(n, r, t0) { const z = this.Z[r]; return [n, -1, r, 0, 0, U.q(U.lerp(z[0], z[1], .3 + Math.random() * .4)), U.q(U.lerp(z[2], z[3], .3 + Math.random() * .4)), U.q(t0), 1.9, 3]; }
  /* いまの場所。u=0〜1 */
  at(q, t = this.simT) { const M = this.map, u = (t - q[7]) / q[8], v = cl(u, 0, 1), h = (q[9] === 1 ? 1.1 : q[9] === 2 ? 2.4 : q[9] === 3 ? 2.2 : 3.1) * (M.h || 1), y0 = q[9] === 3 ? 4.5 : 1.25; return { u, x: U.lerp(q[3], q[5], v), z: U.lerp(q[4], q[6], v), y: Math.max(.12, y0 * (1 - v) + 4 * h * v * (1 - v)) }; }
  mine(a, q) { return this.half === 1 ? this.cfg.tm[a.s] === this.cfg.tm[q[2]] : q[2] === a.s; }

  /* ---------- 1人の動き ---------- */
  step(a, inp, h, live) {
    a.wc -= h; a.jy = Math.max(0, a.jy - h * 2); a.sad = Math.max(0, a.sad - h); const me = this.isMe(a.s); let i2 = inp; if (me && this.yaw) i2 = Object.assign({}, inp, { x: -inp.x, y: -inp.y }); const z = this.Z[a.s]; this.walk(a, live ? i2 : TW.NOIN, h, SPD, this.map.sp || 14); a.x = cl(a.x, z[0] + .35, z[1] - .35); a.z = cl(a.z, z[2] + .35, z[3] - .35); if (this.team) this.apart(a, .4); if (!live) return;
    /* 顔は 羽根のほうを向く */ let nr = null, bd = 9; this.F.forEach(f => { if (!this.mine(a, f.q)) return; const p = this.at(f.q); if (p.u < 1.02 && 1 - p.u < bd) { bd = 1 - p.u; nr = p; } }); if (nr && Math.hypot(nr.x - a.x, nr.z - a.z) > .3) a.dir = U.angDamp(a.dir, Math.atan2(nr.x - a.x, nr.z - a.z), 14, h); if (inp.ap) { a.bf = .17; a.bk = 0; } if (inp.bp) { a.bf = .17; a.bk = 1; } if (a.bf > 0) { a.bf -= h; if (a.wc <= 0) { if (this.hit(a, i2)) a.bf = 0; else if (a.bf <= 0) { a.wc = .3; a.sw = this.simT; this.emit(a.s, 'wh'); } } }
  }
  /* とどく羽根があれば 打ちかえす */
  hit(a, inp) {
    let b = -1, bu = -1; this.F.forEach((f, i) => { if (!this.mine(a, f.q)) return; const p = this.at(f.q); if (p.u > 1.03 || p.u < .3 || p.y > 2.55 * (this.map.h ? 1.15 : 1)) return; if (Math.hypot(p.x - a.x, p.z - a.z) > RC * (this.map.z ? 1.2 : 1)) return; if (p.u > bu) { bu = p.u; b = i; } }); if (b < 0) return false; const f = this.F[b], p = this.at(f.q), ju = Math.abs(p.y - YH) < .42 && p.u < 1, n = f.q[0]; f.ra = (f.ra || 0) + 1; const T = this.aim(a, inp, a.bk), k = a.bk ? 2 : ju ? 1 : 0, ra = Math.min(16, n - (f.n0 || 0)); let tm = (1.72 - ra * .052) * (this.map.tm || 1) * [1.2, 1, .85][this.fast]; if (k === 1) tm *= .76; if (k === 2) tm *= .96; tm = Math.max(.66 * (this.map.tm || 1), tm);
    const q = [n + 1, a.s, T[0], U.q(p.x), U.q(p.z), U.q(T[1]), U.q(T[2]), U.q(this.simT), U.q(tm), k]; f.q = q; f.lt = this.simT; if (this.host) this.W.f[b] = q.slice(); this.emit(a.s, 'ht', b, ...q); a.wc = .16; return true;
  }
  /* しばらく 羽根が来ていない人を えらびやすくする */
  turn(F) { let b, bs = -1; for (const s of F) { const v = Math.min(14, this.simT - (this.A[s].lr === undefined ? -4 : this.A[s].lr)) * .32 + Math.random() * 3; if (v > bs) { bs = v; b = s; } } return b; }
  /* ねらい: たおした向きの 相手・場所 */
  aim(a, inp, drop) {
    const m = Math.hypot(inp.x, inp.y), ix = m > .3 ? inp.x / m : 0, iz = m > .3 ? -inp.y / m : 0; let r, z; if (this.half) { r = this.turn(this.foes(a.s)); z = this.Z[r]; } else if (m <= .3 || inp.tg !== undefined) { r = inp.tg !== undefined ? inp.tg : this.turn(this.foes(a.s)); z = r === undefined ? null : this.Z[r]; } else { let bs = -9; for (const s of this.foes(a.s)) { const q = this.Z[s], cx = (q[0] + q[1]) / 2 - a.x, cz = (q[2] + q[3]) / 2 - a.z, l = Math.hypot(cx, cz), v = (cx * ix + cz * iz) / l + Math.random() * .12; if (v > bs) { bs = v; r = s; } } z = this.Z[r]; }
    if (r === undefined) { r = a.s; z = this.Z[r]; } const cx = (z[0] + z[1]) / 2, cz = (z[2] + z[3]) / 2, w = (z[1] - z[0]) / 2 - .75, d = (z[3] - z[2]) / 2 - .75; let u = Math.random() * 1.5 - .75, v = Math.random() * 1.5 - .75; if (m > .3) { u = u * .45 + ix * .7; v = v * .45 + iz * .7; } if (drop) { /* 線の近くへ 落とす */ const dx = a.x - cx, dz = a.z - cz, l = Math.max(Math.abs(dx) / w, Math.abs(dz) / d) || 1; u = u * .25 + dx / w / l * .85; v = v * .25 + dz / d / l * .85; } return [r, cx + cl(u, -1, 1) * w, cz + cl(v, -1, 1) * d];
  }

  /* ---------- 出来事 ---------- */
  on_wh(s) { const a = this.A[s]; if (!a.mine) a.sw = this.simT; if (this.near(s)) A.play('whoosh'); }
  on_ht(s, [i, ...q], loc) {
    const a = this.A[s]; a.sw = this.simT; a.jy = q[9] === 1 ? .8 : .3; const f = this.F[i]; if (!loc && f && (q[0] > f.q[0] || (q[0] === f.q[0] && this.host === false && f.lt < 0))) { f.q = q; f.lt = -9; } if (this.host && !loc) { const w = this.W.f[i]; if (w && w[0] === q[0] - 1 && !this.dead[i]) { this.W.f[i] = q.slice(); if (f) { f.q = q; } } else if (w && f) f.q = w.slice(); }
    const me = this.near(s), x = q[3], z = q[4], c = q[9] === 1; FX.hit(x, 1.2, z, c ? '#ffd23f' : '#ffffff'); if (c) FX.ring(x, 1.1, z, 1.3, '#ffd23f', .3); A.at(c ? 'bat' : 'kon', me || this.near(q[2]) ? 1 : .4); if (me) { H.vib(c ? 30 : 14); if (c) FX.pop(x, 2.3, z, 'ジャスト！', '#ffd23f', .95); }
  }
  hostStep(h) {
    const W = this.W, t = this.simT, n = this.slots.length, lg = this.onl ? cl(TW.Net.delay() / 1000 * 1.7 + .08, .3, .75) : .3; /* はなれた人の「打った」が とどくのを 待つ時間 */ W.f.forEach((q, i) => { if (this.dead[i]) return; const r = q[2], gr = this.half === 1 ? (this.slots.some(s => this.cfg.tm[s] === this.cfg.tm[r] && !this.A[s].mine) ? lg : .04) : this.A[r].mine ? .04 : lg; if (t < q[7] + q[8] + gr) return;
      /* 落とした */ let L = r; if (this.half === 1) { let bd = 1e9; for (const s of this.slots) if (this.cfg.tm[s] === this.cfg.tm[r]) { const d = Math.hypot(this.A[s].x - q[5], this.A[s].z - q[6]); if (d < bd) { bd = d; L = s; } } } W.ik[L]++; W.sc[L] = Math.max(0, W.sc[L] - 2); if (q[1] >= 0 && !this.same(q[1], L)) W.sc[q[1]] += q[9] === 1 ? 2 : 1; this.hemit('ms', L, q[1], q[5], q[6], q[9]); const nx = this.half === 1 ? this.slots.filter(s => this.cfg.tm[s] === this.cfg.tm[L]) : [L]; W.f[i] = this.serve(q[0] + 1, nx[Math.floor(Math.random() * nx.length)], t + 1.0); const f = this.F[i]; f.q = W.f[i].slice(); f.n0 = q[0] + 1; f.lt = -9; });
    /* 羽根が ふえる */ const w = (t > this.dur - 25 ? (n > 2 ? 3 : 2) : t > Math.min(14, this.dur * .16) && n > 2 ? 2 : 1); if (W.f.length < w && t < this.dur - 4) { const c = this.slots.slice().sort((p, q) => W.f.filter(f => f[2] === p).length - W.f.filter(f => f[2] === q).length + Math.random() - .5)[0]; W.f.push(this.serve(1, c, t + 1.4)); this.F.push(this.wrap(W.f[W.f.length - 1])); this.F[this.F.length - 1].n0 = 1; this.hemit('nf', W.f.length); } void h;
  }
  hon_nf([n]) { H.banner('羽根が ' + n + 'つに！', 'good', 1300); A.play('gong'); }
  hon_ms([L, s, x, z, k]) { const a = this.A[L]; a.sad = 1.1; a.ink = this.W.ik[L]; FX.smoke(x, .1, z, 6, '#ffffff', .5); FX.splash(a.x, 1.2, a.z, '#2a2440'); FX.burst(a.x, 1.3, a.z, 12, { col: ['#1c1730', '#3a3355'], sp: 4, k: 1, s: .22, g: 9, life: .6 }); FX.pop(a.x, 2.3, a.z, '−2', '#ff8d7e', .9); if (s >= 0 && !this.same(s, L)) { const b = this.A[s]; b.jy = 1; FX.pop(b.x, 2.3, b.z, k === 1 ? '+2' : '+1', '#7dffa0', .9); if (this.near(s)) A.play('ok'); } if (this.near(L)) { A.play('splat'); H.vib(90); R.shake(.15); H.banner('落とした！ 顔に墨', 'bad sub', 1100); this.blot = 1; } else A.at('splat', .5); }
  onW(o, w) { (w.f || []).forEach((q, i) => { let f = this.F[i]; if (!f) { f = this.F[i] = this.wrap(q); f.n0 = q[0]; return; } if (q[0] > f.q[0]) { if (q[1] < 0) f.n0 = q[0]; f.q = q.slice(); f.lt = -9; } else if (q[0] === f.q[0]) { if (q[1] !== f.q[1] || Math.abs(q[7] - f.q[7]) > .02) { f.q = q.slice(); f.lt = -9; if (q[1] < 0) f.n0 = q[0]; } } else if (this.simT - f.lt > .9) { f.q = q.slice(); f.lt = -9; } }); for (const s of this.slots) this.A[s].ink = (w.ik || [])[s] || 0; void o; }
  local(h, live) { for (const f of this.F) { const r = this.A[f.q[2]]; if (r && this.simT < f.q[7] + f.q[8]) r.lr = this.simT; } for (const s of this.slots) { const a = this.A[s]; if (!a.mine) { a.jy = Math.max(0, a.jy - h * 2); a.sad = Math.max(0, a.sad - h); } a.ink = this.W.ik[s]; } this.blot = Math.max(0, (this.blot || 0) - h * .7); if (live && !this.lt && this.simT > this.dur - 10) { this.lt = 1; if (this.simT < this.dur - 8) H.banner('のこり10秒！', 'good', 1000); } }
  timeUp() { let b = null; for (const s of this.slots) if (b === null || this.W.ik[s] > this.W.ik[b]) b = s; this.finish(null, this.W.ik[b] ? 'いちばん 墨だらけ: ' + this.nm(b) + ' ' + this.W.ik[b] + '回' : 'だれも 落とさなかった！'); }
  scSub(s) { const n = this.W.ik[s]; return n ? '墨' + n : ''; }

  /* ---------- CPU ---------- */
  bot(a, b, h) {
    const t = this.simT, lv = this.demo ? 2 : this.lv, z = this.Z[a.s]; let f = null, bu = 99; for (const g of this.F) { if (!this.mine(a, g.q)) continue; const p = this.at(g.q); if (p.u > 1.04) continue; const lf = (1 - p.u) * g.q[8]; if (this.half === 1) { const m = this.A[this.mate(a.s)]; if (m && Math.hypot(m.x - g.q[5], m.z - g.q[6]) + (m.s < a.s ? 0 : .02) < Math.hypot(a.x - g.q[5], a.z - g.q[6])) continue; } if (lf < bu) { bu = lf; f = g; } }
    if (!f) { /* 待っている間も 軽く足を動かす */ const cx = (z[0] + z[1]) / 2 + Math.sin(t * .9 + a.s * 2) * .55, cz = Math.cos(t * .7 + a.s) * .3 + (this.team ? (this.ix[a.s] ? 1 : -1) * this.CZ * .42 : (z[2] + z[3]) / 2), d = Math.hypot(cx - a.x, cz - a.z); return d > .3 ? { x: (cx - a.x) / d * .8, y: -(cz - a.z) / d * .8 } : {}; }
    const q = f.q; if (b.n !== q[0] || b.f !== f) { b.n = q[0]; b.f = f; const ra = Math.min(16, q[0] - (f.n0 || 0)), far = Math.hypot(q[5] - a.x, q[6] - a.z); b.ms = Math.random() < [.2, .1, .035][lv] + ra * [.013, .009, .006][lv] + (q[9] === 1 ? [.12, .07, .04][lv] : q[9] === 2 ? [.12, .06, .03][lv] : 0) + Math.max(0, far - 2) * .07; if (this.demo) b.ms = a.s > 0 && q[0] > 3 && Math.random() < .3; b.hy = Math.random() < [.15, .35, .6][lv] ? YH : U.rr(.35, 2.2); b.ox = U.rr(-.4, .4); b.oz = U.rr(-.4, .4); b.wt = t + [.3, .2, .12][lv]; b.dr = Math.random() < [.08, .16, .24][lv]; }
    if (t < b.wt) return {}; const tx = q[5] + b.ox + (b.ms ? Math.sign(b.ox || 1) * 1.1 : 0), tz = q[6] + b.oz, dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz), o = {}; if (d > .15) { const m = Math.min(1, d * 2.2) * (b.ms ? .62 : 1); o.x = dx / d * m; o.y = -dz / d * m; } const p = this.at(q); if (!b.ms && p.u > .6 && p.y <= b.hy + .1 && Math.hypot(p.x - a.x, p.z - a.z) < RC - .1) { if (b.dr) o.bp = true; else o.ap = true; /* ねらい */ const r = this.turn(this.foes(a.s)), g = this.A[r]; if (g && (lv || !this.half)) { const c = this.Z[r], X = (g.x > (c[0] + c[1]) / 2 ? c[0] : c[1]) - a.x, Y = (g.z > (c[2] + c[3]) / 2 ? c[2] : c[3]) - a.z, l = Math.hypot(X, Y) || 1; o.x = X / l; o.y = -Y / l; } o.tg = r; } else if (b.ms && p.u > .97 && !b.wh) { o.ap = true; b.wh = 1; } if (!b.ms) b.wh = 0; return o;
  }
}
TW.HaneG = Hane; HN.K = { RC, YH };
const sg = (o, k, d, L2) => '<div class="seg" data-o="' + k + '">' + L2.map((t, i) => '<button data-v="' + i + '" class="' + ((o[k] === undefined ? d : o[k]) === String(i) ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
TW.def({ id: 'hane', n: '墨ぬり羽根つき', sub: '落とした人は 顔に墨', cols: ['#d8321e', '#2a2440'], orient: 'land', dur: 90, bgm: 'matsuri', mapd: MAPS, mapL: 'コート', cls: Hane, score: v => v + '点',
  opts: o => { if (!o.nt || !'012'.includes(o.nt)) o.nt = '1'; if (!o.nv || !'012'.includes(o.nv)) o.nv = '1'; return '<span>時間</span>' + sg(o, 'nt', '1', ['1分', '1分半', '2分半']) + '<span>羽根の速さ</span>' + sg(o, 'nv', '1', ['ゆっくり', 'ふつう', 'はやい']); }, inf: o => '<em>' + ['1分', '1分半', '2分半'][o.nt === undefined ? 1 : +o.nt] + '</em>' + (o.nv && o.nv !== '1' ? '<em>羽根 ' + ['ゆっくり', '', 'はやい'][+o.nv] + '</em>' : ''), cupOpt: () => ({ nt: '0', nv: '1' }), pack: o => ({ t: cl(o.nt === undefined ? 1 : +o.nt, 0, 2), v: cl(o.nv === undefined ? 1 : +o.nv, 0, 2) }),
  ctl: (t, m) => [[m ? 'スティック' : 'W A S D', 'うごく・ねらう向き'], [m ? 'A' : 'スペース', '打つ', 'A'], [m ? 'B' : 'K', 'ポトリと 近くに落とす', 'B']], pad: () => ['stick', '打つ', 'ポトリ'] });
})();
