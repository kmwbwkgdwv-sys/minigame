/* ニセモノはだれだ — 羊の群れにまぎれて、本物のプレイヤーを見つける */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Kit: K } = TW;
const BX = 11.4, BZ = 6.3, SP = 2.25, NPC = 32, STAY = 1.7, BR = .37; /* BR = からだの太さ(すりぬけない) */
/* 用事をすませる場所は、どのマップも6か所。2番目は上のはしの屋台 */
const ST = n => ({ n, x: 0, z: -5.4, r: 0, w: 1.7, d: .55, k: 'stall' });
const MAPS = [
  { n: '町の広場', sp: [{ n: '井戸', x: -7.6, z: -3.5, r: .95 }, { n: 'パン屋台', x: 0, z: -5.4, r: 0, w: 1.7, d: .55 }, { n: 'ポスト', x: 7.8, z: -3.9, r: .45 }, { n: '花だん', x: -7.9, z: 3.5, r: .95 }, { n: 'ふん水', x: 0, z: .3, r: 1.2 }, { n: 'ベンチ', x: 7.7, z: 3.4, r: 0, w: 1.0, d: .4 }] },
  { n: '秋の温泉街', th: 'autumn', c: ['#7a4a9a', '#fff5e4'], sp: [{ n: '足湯', x: -7.3, z: -3.3, w: 1.3, d: .85, k: 'pool' }, ST('まんじゅう屋'), { n: 'だるま像', x: 7.8, z: -3.6, r: .85, k: 'statue' }, { n: '石どうろう', x: -7.9, z: 3.5, r: .5, k: 'toro' }, { n: 'もみじの木', x: 0, z: .3, r: .62, k: 'tree', c: '#e8622e' }, { n: '長いす', x: 7.7, z: 3.4, w: 1, d: .4, k: 'bench', c: '#d8433a' }] },
  { n: '雪まつり', th: 'snow', c: ['#2672ff', '#ffffff'], sp: [{ n: 'かまくら', x: -7.4, z: -3.3, r: 1.25, k: 'igloo' }, ST('おしるこ屋'), { n: '氷のはしら', x: 7.8, z: -3.7, r: .6, k: 'crystal' }, { n: 'もみの木', x: -7.9, z: 3.4, r: .75, k: 'snowpine' }, { n: '雪だるま', x: 0, z: .3, r: .85, k: 'snowman' }, { n: 'たき火', x: 7.7, z: 3.4, r: .6, k: 'fire' }] },
  { n: '海水浴場', th: 'beach', c: ['#35bdb8', '#ffffff'], sp: [{ n: 'ヤシの木', x: -7.6, z: -3.4, r: .45, k: 'palm' }, ST('海の家'), { n: '大岩', x: 7.6, z: -3.6, r: 1, k: 'rock', c: '#9a8f9c' }, { n: 'ボート', x: -7.5, z: 3.4, w: 1.2, d: .6, k: 'boat' }, { n: 'ビーチボール', x: 0, z: .3, r: .95, k: 'ball' }, { n: 'パラソル', x: 7.7, z: 3.3, r: .2, k: 'parasol' }] },
  { n: 'お菓子の国', th: 'candy', c: ['#ff7fb0', '#ffffff'], sp: [{ n: 'カップケーキ', x: -7.5, z: -3.4, r: .85, k: 'cake' }, ST('お菓子屋'), { n: 'ぺろぺろキャンディ', x: 7.8, z: -3.7, r: .4, k: 'lolly' }, { n: 'キャンディのつえ', x: -7.9, z: 3.5, r: .4, k: 'cane' }, { n: 'プリン', x: 0, z: .3, r: 1.1, k: 'pudding' }, { n: 'クッキーのいす', x: 7.7, z: 3.4, w: 1, d: .4, k: 'bench', c: '#e0a860' }] }
];
class Nise extends TW.Game {
  init() {
    const M = this.map; this.env = M.th ? K.env(M.th) : { sun: [.5, .8, .35], sunC: '#fff0d0', sunK: 1.0, sky: '#a9c8f0', skyK: .55, gnd: '#a0b070', gndK: .38, fog: [40, 90], fogC: '#cfe6f7', top: '#5aa2e6', mid: '#d7ecfb', bot: '#9cc49a', clouds: .8, sh: [0, 0, 0, 13] };
    this.pitch = 54; this.mt = .19; this.snap = 3; this.camPts = [[-BX - .4, 0, BZ + .5], [BX + .4, 0, BZ + .5], [-BX - .4, 1.4, -BZ], [BX + .4, 1.4, -BZ]]; this.bnd = { x: BX, z: BZ };
    this.obs = this.map.sp.map(s => s.r ? { x: s.x, z: s.z, r: s.r } : { x: s.x, z: s.z, w: s.w, d: s.d });
    const T = this.dur + 14; this.npc = []; for (let i = 0; i < NPC; i++) this.npc.push(this.plan(U.rng(this.cfg.seed + i * 7919), T));
    const rnd = U.rng(this.cfg.seed ^ 0x5a5a); Object.assign(this.W, { nd: new Array(NPC).fill(0), ms: [0, 0, 0, 0], ot: [0, 0, 0, 0], sn: [0, 0, 0, 0], sp: [0, 0, 0, 0] }); this.seen = [0, 0, 0, 0]; this.rev = [0, 0, 0, 0]; this.stay = 0; this.mk = [];
    for (const s of this.slots) { const p = this.free(rnd), a = this.A[s]; Object.assign(a, { x: p[0], z: p[1], dir: rnd() * 6.28, cd: 0, st: 0, tp: 0 }); a.vdir = a.dir; this.W.ms[s] = rnd.int(6); }
    this.st = R.makeStatic(() => {
      if (M.th) { K.ground({ th: M.th, bx: BX, bz: BZ, mg: .8, obs: M.sp.filter(q => q.k !== 'stall') }); Mo.stall(0, -5.5, 0, M.c[0], M.c[1], { w: 3 }); return; }
      R.noShadow(1); R.at('plane', 0, -.01, 0, 120, 1, 120, '#8ecb62', { p: 3, c2: '#76b651', s: .8 }); R.at('plane', 0, 0, 0, BX * 2 + 1.4, 1, BZ * 2 + 1.4, '#e6cfa4', { p: 6, c2: '#d9bd8c', s: .85 }); R.at('plane', 0, .004, 0, 6.6, 1, 6.6, '#f2e2c0', { p: 6, c2: '#e4cf9f', s: 1.4 }); R.noShadow(0);
      const F = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.5); for (let i = 0; i <= n; i++) R.at('rbox', U.lerp(x0, x1, i / n), .35, U.lerp(z0, z1, i / n), .18, .8, .18, '#fffaf0'); R.limb(x0, .5, z0, x1, .5, z1, .06, '#fffaf0', null, 'cyll'); R.limb(x0, .25, z0, x1, .25, z1, .06, '#fffaf0', null, 'cyll'); };
      const X = BX + .75, Z = BZ + .7; F(-X, -Z, X, -Z); F(-X, -Z, -X, Z); F(X, -Z, X, Z); F(-X, Z, X, Z);
      let s = this.map.sp[0]; R.save(); R.move(s.x, 0, s.z); R.at('cyl', 0, 0, 0, .95, .7, .95, '#b9b2bd', { p: 6, c2: '#9c95a3', s: 2.4 }); R.at('cyl', 0, .69, 0, .7, .03, .7, '#2f6fae', { g: 1 }); for (const k of [-1, 1]) R.at('rbox', k * .8, 1.15, 0, .13, 1.5, .13, '#8a5a3c'); R.at('pyr', 0, 1.85, 0, 1.5, .7, 1.15, '#e5533d'); R.limb(-.8, 1.55, 0, .8, 1.55, 0, .06, '#8a5a3c', null, 'cyll'); R.at('rcyl', 0, .95, 0, .17, .26, .17, '#d9a566'); R.restore();
      s = this.map.sp[1]; Mo.stall(s.x, s.z - .1, 0, '#ff9f3d', '#fff8ea', { w: 3.0, goods: w => { for (let i = 0; i < 5; i++) R.at('rboxs', -1 + i * .5, 1.2, .5, .36, .22, .3, i % 2 ? '#d98d3e' : '#e9b063'); } });
      s = this.map.sp[2]; R.save(); R.move(s.x, 0, s.z); R.at('rcyl', 0, 0, 0, .42, .3, .42, '#8f1f1f'); R.at('rcyl', 0, .28, 0, .36, 1.05, .36, '#e5352d', { g: .6 }); R.at('dome', 0, 1.3, 0, .42, .3, .42, '#e5352d', { g: .6 }); R.at('rbox', 0, 1.05, .34, .4, .09, .08, '#2a2033'); R.restore();
      s = this.map.sp[3]; R.save(); R.move(s.x, 0, s.z); R.at('rcyl', 0, 0, 0, .98, .32, .98, '#b5764a'); R.at('cyl', 0, .3, 0, .84, .05, .84, '#6b4630'); const r = U.rng(4); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * .72; Mo.flower(Math.cos(a) * d, .3, Math.sin(a) * d, ['#ff6f91', '#ffffff', '#ffd23f', '#b38bff'][i % 4], 1.35); } R.restore();
      s = this.map.sp[4]; R.save(); R.move(s.x, 0, s.z); R.at('rcyl', 0, 0, 0, 1.25, .42, 1.25, '#e9e4ee'); R.at('cyl', 0, .4, 0, 1.06, .03, 1.06, '#57b8ef', { g: 1 }); R.at('rcyl', 0, .3, 0, .22, .9, .22, '#e9e4ee'); R.at('rcyl', 0, 1.1, 0, .55, .14, .55, '#e9e4ee'); R.restore();
      s = this.map.sp[5]; R.save(); R.move(s.x, 0, s.z); R.at('rbox', 0, .42, 0, 2, .12, .62, '#d18f52', { p: 5, c2: '#b8753e', s: 4 }); R.at('rbox', 0, .85, -.28, 2, .45, .1, '#d18f52', { p: 5, c2: '#b8753e', s: 4 }); for (const k of [-.8, .8]) R.at('rbox', k, .2, 0, .12, .4, .5, '#4d4358'); R.restore();
      [[-14, -5, 1.7], [-15, 1, 1.4], [-13.4, 5.5, 1.5], [14, -5.4, 1.6], [15, 0, 1.5], [13.6, 5.4, 1.6], [-6, -9.5, 1.9], [5.5, -9.6, 1.8], [-1, -11, 2], [11, -9, 1.7], [-11, -9, 1.7]].forEach(([x, z, k], i) => Mo.tree(x, z, k, i % 3 ? '#5bb862' : '#7ccb5a', 0, i)); for (let i = 0; i < 14; i++) Mo.bush(-19 + i * 3, i % 2 ? 9.2 : -8.6, .9, '#4fae5c');
    });
  }
  free(rnd) { for (let k = 0; k < 40; k++) { const x = rnd.range(-BX + .7, BX - .7), z = rnd.range(-BZ + .8, BZ - .6); if (this.map.sp.every(s => Math.hypot(s.x - x, s.z - z) > (s.r || 1.6) + .7)) return [U.q(x), U.q(z)]; } return [3, 3]; }
  near2(rnd, i) { const s = this.map.sp[i]; for (let k = 0; k < 30; k++) { const a = rnd() * U.TAU, r = (s.r || (Math.abs(Math.sin(a)) > .6 ? s.d : s.w)) + rnd.range(.5, .95), x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; if (Math.abs(x) < BX - .4 && Math.abs(z) < BZ - .4 && !(i === 1 && z < s.z + .7)) return [x, z]; } return [s.x, s.z + 1.6]; }
  /* 障害物をよける道すじ */
  route(ax, az, bx, bz) { for (const s of this.map.sp) { const r = (s.r || Math.max(s.w, .8)) + .42, dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = ((s.x - ax) * dx + (s.z - az) * dz) / l2; if (t <= .04 || t >= .96) continue; let ox = ax + dx * t - s.x, oz = az + dz * t - s.z; const d = Math.hypot(ox, oz); if (d >= r) continue; const l = Math.sqrt(l2); if (d < .05) { ox = -dz / l; oz = dx / l; } else { ox /= d; oz /= d; } return [[U.clamp(s.x + ox * (r + .25), -BX + .4, BX - .4), U.clamp(s.z + oz * (r + .25), -BZ + .4, BZ - .4)], [bx, bz]]; } return [[bx, bz]]; }
  /* 羊1匹ぶんの一生の予定。乱数の種が同じなので全員の画面で同じ動きになる */
  plan(rnd, T) {
    let [x, z] = this.free(rnd), t = -12, dir = rnd() * 6.28; const S = [{ t, x, z, x1: x, z1: z, e: t + rnd() * 9 + 2, d: dir }]; t = S[0].e;
    while (t < T) { let g, w; const r = rnd(); if (r < .42) { g = this.near2(rnd, rnd.int(6)); w = rnd.range(1.6, 3.6); } else if (r < .86) { for (let k = 0; k < 9; k++) { g = this.free(rnd); if (Math.hypot(g[0] - x, g[1] - z) < 7) break; } w = rnd.range(.25, 2.4); } else { g = [x + rnd.range(-1.6, 1.6), z + rnd.range(-1.6, 1.6)]; if (Math.abs(g[0]) > BX - .4 || Math.abs(g[1]) > BZ - .4 || this.map.sp.some(s => Math.hypot(s.x - g[0], s.z - g[1]) < (s.r || 1.2) + .4)) g = [x, z]; w = rnd.range(.2, 1.2); }
      for (const p of this.route(x, z, g[0], g[1])) { const l = Math.hypot(p[0] - x, p[1] - z); if (l < .12) continue; let q = [p]; if (l > 3 && rnd() < .5) { const m = rnd.range(.35, .65), o = rnd.range(-.7, .7); q = [[x + (p[0] - x) * m - (p[1] - z) / l * o, z + (p[1] - z) * m + (p[0] - x) / l * o], p]; } for (const n of q) { const k = Math.hypot(n[0] - x, n[1] - z), e = t + k / SP; dir = Math.atan2(n[0] - x, n[1] - z); S.push({ t, x, z, x1: n[0], z1: n[1], e, d: dir }); x = n[0]; z = n[1]; t = e; } if (rnd() < .2) { S.push({ t, x, z, x1: x, z1: z, e: t + .3, d: dir }); t += .3; } }
      S.push({ t, x, z, x1: x, z1: z, e: t + w, d: dir }); t += w; }
    return { S, i: 0, vd: S[0].d, mv: 0, run: rnd() * 6, ox: 0, oz: 0 };
  }
  at(i, t) { const n = this.npc[i], S = n.S; if (t < S[n.i].t) n.i = 0; while (n.i < S.length - 1 && S[n.i].e <= t) n.i++; const s = S[n.i], f = s.e > s.t ? U.clamp((t - s.t) / (s.e - s.t), 0, 1) : 1; return { x: U.lerp(s.x, s.x1, f), z: U.lerp(s.z, s.z1, f), d: s.d, go: s.x !== s.x1 || s.z !== s.z1 }; }
  /* 予定の場所 + 押されてずれた分 = いまの場所 */
  pos(i) { const p = this.at(i, this.simT), n = this.npc[i]; p.x += n.ox; p.z += n.oz; return p; }
  /* からだの当たり判定。羊どうし・羊とプレイヤーは半分ずつゆずり合い、押された羊は歩きながら元の道へもどる */
  crowd(h) {
    const W = this.W, L = [], D = BR * 2; for (let i = 0; i < NPC; i++) { if (W.nd[i]) continue; const n = this.npc[i], q = this.at(i, this.simT); if (q.go) { const k = Math.exp(-h * 1.3); n.ox *= k; n.oz *= k; } L.push({ n, q, x: q.x + n.ox, z: q.z + n.oz }); }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = a.x - b.x, dz = a.z - b.z; if (dx > D || dx < -D || dz > D || dz < -D) continue; const d = Math.hypot(dx, dz); if (d >= D) continue; const u = d > .01 ? dx / d : 1, v = d > .01 ? dz / d : 0, k = (D - d) * .3; a.x += u * k; a.z += v * k; b.x -= u * k; b.z -= v * k; }
    const pl = this.slots.filter(s => !W.ot[s] && !this.A[s].st).map(s => this.A[s]);
    for (const a of pl) for (const b of L) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= D) continue; const k = (D - d) * .5, u = d > .01 ? dx / d : 0, v = d > .01 ? dz / d : 1; b.x += u * k + v * k * .25; b.z += v * k - u * k * .25; }
    for (const b of L) { const o = { x: b.x, z: b.z, kx: 0, kz: 0 }; this.collide(o, BR); let ox = o.x - b.q.x, oz = o.z - b.q.z; const l = Math.hypot(ox, oz); if (l > 1.7) { ox *= 1.7 / l; oz *= 1.7 / l; } b.n.ox = ox; b.n.oz = oz; b.x = b.q.x + ox; b.z = b.q.z + oz; }
    for (const a of pl) { if (!a.mine) continue; for (const b of L) { const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz); if (d < D) { const u = d > .01 ? dx / d : 1, v = d > .01 ? dz / d : 0; a.x += u * (D - d); a.z += v * (D - d); } } this.apart(a, BR, b => pl.includes(b)); this.collide(a, .4); }
  }
  step(a, inp, h, live) {
    a.cd -= h; if (this.W.sn[a.s] !== this.seen[a.s]) { this.seen[a.s] = this.W.sn[a.s]; const p = this.W.sp[a.s]; if (p) { a.x = p[0]; a.z = p[1]; a.st = 0; a.tp = (a.tp || 0) + 1; a.cd = .6; } }
    if (a.st || !live || this.W.ot[a.s]) { a.vx = a.vz = 0; return; }
    const m = Math.hypot(inp.x, inp.y), go = m > .32 && a.hold <= 0; a.hold = (a.hold || 0) - h; const vx = go ? inp.x / m * SP : 0, vz = go ? -inp.y / m * SP : 0; if (go) a.dir = Math.atan2(vx, vz); const ox = a.x, oz = a.z; a.x += vx * h; a.z += vz * h; this.collide(a, .4); a.vx = go ? (a.x - ox) / h : 0; a.vz = go ? (a.z - oz) / h : 0;
    const S = this.map.sp[this.W.ms[a.s]], ok = this.onSpot(a, S); a.sty = ok && !go ? (a.sty || 0) + h : 0; if (a.sty > STAY) { a.sty = -99; this.emit(a.s, 'ms', this.W.ms[a.s]); }
    if (this.lastMs === undefined) this.lastMs = []; if (this.lastMs[a.s] !== this.W.ms[a.s]) { this.lastMs[a.s] = this.W.ms[a.s]; a.sty = 0; }
    if (inp.ap && a.cd <= 0) { a.cd = 1.3; a.hold = .55; const q = this.target(a); this.emit(a.s, 'pu', q); }
  }
  onSpot(a, S) { const d = S.r ? Math.hypot(a.x - S.x, a.z - S.z) - S.r : Math.hypot(Math.max(0, Math.abs(a.x - S.x) - S.w), Math.max(0, Math.abs(a.z - S.z) - S.d)); return d < 1.15; }
  /* 正面にいる一番近い羊。0〜=本物の羊 / 100+=プレイヤー */
  target(a) { let b = -1, bd = 1.75; const ux = Math.sin(a.dir), uz = Math.cos(a.dir), ck = (x, z, id) => { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz); if (d > 1.75 || d < .01) return; const c = (dx * ux + dz * uz) / d; if (c < .25) return; const v = d * (1.6 - c * .6); if (v < bd) { bd = v; b = id; } }; for (let i = 0; i < NPC; i++) { if (this.W.nd[i]) continue; const p = this.pos(i); ck(p.x, p.z, i); } for (const s of this.slots) if (s !== a.s && !this.W.ot[s] && !this.A[s].st) ck(this.A[s].x, this.A[s].z, 100 + s); return b; }
  on_pu(s, [q]) {
    const a = this.A[s], W = this.W; a.pt = .4; this.rev[s] = 1.5; FX.smoke(a.x, .6, a.z, 5, '#ffffff', .6); A.play('punch'); if (q >= 0) { const p = q >= 100 ? this.A[q - 100] : this.pos(q); a.dir = Math.atan2(p.x - a.x, p.z - a.z); FX.hit((a.x + p.x) / 2, .9, (a.z + p.z) / 2, '#ffd34d'); R.shake(.12); if (q < 100) A.play('baa'); }
    if (!this.host || W.ov) return; if (q >= 0 && q < 100) { if (!W.nd[q]) { W.nd[q] = U.q(Math.max(.01, this.simT)); this.add(s, -1, 0); this.hemit('no', s); } } else if (q >= 100) { const v = q - 100; if (!W.ot[v] && !W.ot[s]) { W.ot[v] = U.q(this.simT); if (this.same(s, v)) { this.add(s, -1, 0); this.hemit('ff', s, v); } else { this.add(s, 3); this.hemit('ko', s, v); } } }
  }
  on_ms(s, [i]) { if (this.isMe(s)) { A.play('coin'); const a = this.A[s]; FX.pop(a.x, 1.8, a.z, '+1', '#ffc21a'); } this.mk.push({ t: this.simT + 1.1, i, s }); if (this.host && !this.W.ov) { this.add(s, 1); const r = U.rng(this.cfg.seed + s * 31 + this.W.sc[s] * 7 + Math.floor(this.simT * 10)); this.W.ms[s] = (i + 1 + r.int(5)) % 6; } for (const b of this.slots) if (this.host && this.A[b].mine && !this.isMe(b) && !this.same(b, s)) { const B = this.brain[b], P = [.22, .4, .62][this.lv]; if (Math.random() < P) { B.sus = 100 + s; B.st = 7; } else if (Math.random() < .3) { const c = []; for (let k = 0; k < NPC; k++) if (!this.W.nd[k]) { const p = this.pos(k); if (Math.hypot(p.x - this.map.sp[i].x, p.z - this.map.sp[i].z) < 2.4) c.push(k); } if (c.length) { B.sus = U.pick(c); B.st = 5; } } } }
  hon_no([s]) { H.log(this.nm(s) + ' が本物の羊をたたいた… −1', this.col(s)); if (this.isMe(s)) { H.banner('それは本物の羊！', 'bad sub'); A.play('bad'); } }
  hon_ff([s, v]) { H.log(this.nm(s) + ' が味方をたたいた！ −1', this.col(s)); this.down(v); if (this.isMe(s)) H.banner('しまった、味方だった！', 'bad sub'); }
  hon_ko([s, v]) { H.log(this.nm(s) + ' が ' + this.nm(v) + ' を見やぶった！ +3', this.col(s)); this.down(v); A.play('big'); if (this.isMe(s)) { H.banner('見やぶった！', 'good'); const a = this.A[s]; FX.pop(a.x, 1.9, a.z, '+3', '#ffc21a', 1.3); } if (this.isMe(v)) { H.banner('見やぶられた！', 'bad'); H.vib(120); } }
  down(v) { const a = this.A[v]; FX.smoke(a.x, .7, a.z, 9, '#ffffff', .9); }
  hostStep(h) { const W = this.W; for (const s of this.slots) if (W.ot[s] && this.simT > W.ot[s] + 3.4) { const c = []; for (let i = 0; i < NPC; i++) if (!W.nd[i]) { const p = this.pos(i); if (this.slots.every(k => k === s || Math.hypot(this.A[k].x - p.x, this.A[k].z - p.z) > 2.6)) c.push([i, p]); } if (c.length) { const [i, p] = U.pick(c); W.nd[i] = -1; W.sp[s] = [U.q(p.x), U.q(p.z)]; } else W.sp[s] = this.free(U.rng(Math.random() * 1e9)); W.sn[s]++; W.ot[s] = 0; } }
  local(h) { this.crowd(h); for (let i = this.mk.length - 1; i >= 0; i--) { const m = this.mk[i]; if (this.simT > m.t) { this.mk.splice(i, 1); if (!this.isMe(m.s)) { H.log('だれかが「' + this.map.sp[m.i].n + '」で用事をすませた'); A.play('tick'); this.sp0 = { i: m.i, t: 1.6 }; } } } this.rev = this.rev.map(v => Math.max(0, v - h)); }
  bot(a, b, h) {
    const W = this.W; b.w = (b.w === undefined ? U.rr(.3, 3) : b.w) - h; b.st = (b.st || 0) - h;
    if (b.sus !== undefined && b.st > 0) { let p; if (b.sus >= 100) { const v = this.A[b.sus - 100]; if (W.ot[b.sus - 100] || v.st) { b.sus = undefined; return {}; } p = v; } else { if (W.nd[b.sus]) { b.sus = undefined; return {}; } p = this.pos(b.sus); } const d = Math.hypot(p.x - a.x, p.z - a.z); if (d < 1.25 && a.cd <= 0) { a.dir = Math.atan2(p.x - a.x, p.z - a.z); b.sus = undefined; b.path = null; b.w = U.rr(.2, 1); return { ap: true }; } const g = this.go(a, p.x, p.z, .4, .45); return g; }
    b.sus = undefined; if (b.w > 0) return {}; if (!b.path) { const S = this.W.ms[a.s]; let g; if (Math.random() < .72) { g = this.near2(Math.random === undefined ? null : U.rng(Math.random() * 1e9), S); b.stay = STAY + U.rr(.1, 1.3); } else { g = this.free(U.rng(Math.random() * 1e9)); b.stay = U.rr(.2, 1.6); } b.path = this.route(a.x, a.z, g[0], g[1]); b.to = 9; }
    b.to -= h; const p = b.path[0], dx = p[0] - a.x, dz = p[1] - a.z, d = Math.hypot(dx, dz); if (d < .14 || b.to < 0) { b.path.shift(); if (!b.path.length) { b.path = null; b.w = b.stay; } return {}; } return { x: dx / d, y: -dz / d };
  }
  /* かわって動かすとき、まえの「場所がえ」を もう一度 しない */ adopt(a) { this.seen[a.s] = this.W.sn[a.s]; }
  packX(a) { return [a.st || 0, a.tp || 0]; }
  unpackX(a, r, i) { a.st = r[i]; if (r[i + 1] !== a.tp) { a.tp = r[i + 1]; a.buf.splice(0, a.buf.length - 1); } }
  draw(dt) {
    R.drawStatic(this.st); const T = this.simT, W = this.W, ov = !!W.ov; if (this.map.th) K.fall(this.map.th, dt); if (!this.mp && Math.random() < dt * 30) { const a = Math.random() * 6.28; FX.add({ x: 0, y: 1.25, z: .3, vx: Math.cos(a) * 1.1, vy: 2.6, vz: Math.sin(a) * 1.1, life: .75, s0: .11, s1: .05, col: '#bfe8ff', k: 1, g: 9, a: .9 }); }
    for (let i = 0; i < NPC; i++) { const nd = W.nd[i]; if (nd === -1) continue; const n = this.npc[i]; if (nd > 0) { const e = T - nd; if (e > 2.4) { if (!n.gone) { n.gone = 1; FX.smoke(n.px, .5, n.pz, 6, '#ffffff', .7); } continue; } Mo.sheep({ x: n.px, z: n.pz, ry: n.vd, roll: Math.min(1, e * 6) * 1.45, eyeX: 1 }); continue; } const p = this.pos(i); n.px = p.x; n.pz = p.z; n.vd = U.angDamp(n.vd, p.d, 14, dt); n.mv = U.damp(n.mv, p.go ? 1 : 0, 14, dt); n.run += (p.go ? SP : 0) * dt * 3.1; Mo.sheep({ x: p.x, z: p.z, ry: n.vd, mv: n.mv, run: n.run }); }
    for (const s of this.slots) { const a = this.A[s], me = this.isMe(s), go = Math.hypot(a.vx, a.vz) > .5; a.smv = U.damp(a.smv || 0, go ? 1 : 0, 14, dt); a.srun = (a.srun || s) + (go ? SP : 0) * dt * 3.1; const ot = W.ot[s];
      if (ot) { if (T - ot < 3.2) { this.animal(a, { roll: Math.min(1, (T - ot) * 6) * 1.5, eye: 'x', mv: 0, stun: 0 }); H.tag(s, a.x, 1.1, a.z, this.nm(s), this.col(s), me); } continue; }
      if (this.rev[s] > 0 || ov) { this.animal(a, { run: a.srun, mv: a.smv }); this.tag(a, 1.9); this.ringOf(a); if (this.rev[s] > 0 && this.rev[s] - dt <= 0 && !ov) FX.smoke(a.x, .6, a.z, 5, '#ffffff', .6); }
      else Mo.sheep({ x: a.x, z: a.z, ry: a.vdir, mv: a.smv, run: a.srun });
      if (me && !ov) { const c = this.col(s); R.at('ring', a.x, .03, a.z, .6, 1, .6, c, { a: .95, e: .9, r: 0 }); const b = Math.sin(R.t * 6) * .06; R.save(); R.move(a.x, 2.0 + b, a.z); R.rx(Math.PI); R.at('rcone', 0, 0, 0, .15, .26, .15, c, { e: .9 }); R.restore(); const S = this.map.sp[W.ms[s]], k = .5 + .5 * Math.sin(R.t * 5), rr = (S.r || S.w) + 1.15; R.at('ringt', S.x, .035, S.z, rr, 1, S.r ? rr : S.d + 1.15, '#ffffff', { a: .55 + .4 * k, e: 1, r: 0 }); if (a.sty > 0) for (let i = 0; i < 12; i++) if (i / 12 < a.sty / STAY) { const q = i / 12 * U.TAU; R.sprite(a.x + Math.sin(q) * .85, .15, a.z + Math.cos(q) * .85, .13, '#ffc21a', 1, 1); } }
    }
    if (this.sp0) { this.sp0.t -= dt; const S = this.map.sp[this.sp0.i]; if (this.sp0.t > 0) R.sprite(S.x, 2.7 + Math.sin(R.t * 8) * .1, S.z, .42, '#ff5148', Math.min(1, this.sp0.t * 2), 3, R.t * 2); }
  }
  hud() { const s = this.me; if (!this.isMe(s) || this.W.ov) { H.mission(''); return; } H.mission(this.W.ot[s] ? '別の羊に着がえています…' : '用事：「' + this.map.sp[this.W.ms[s]].n + '」の近くで じっとする'); }
}
TW.def({ id: 'nise', n: 'ニセモノはだれだ', sub: '羊にまぎれて 正体を見やぶる', cols: ['#57b85a', '#fffbe8'], orient: 'land', dur: 95, bgm: 'sneak', smooth: true, mapd: MAPS, cls: Nise,
  rule: t => ['羊だらけの広場に、着ぐるみを着て全員がまぎれこむ。羊のふりをしながら用事をすませると <b>+1点</b>', 'あやしい羊をたたいて、相手プレイヤーなら <b>+3点</b>。本物の羊なら −1点で、自分の正体もバレる', t ? '味方がどれかは分からない。しぐさで気づき合おう。味方をたたくと −1点' : 'だれかが用事をすませると場所だけが全員に知らされる'],
  ctl: (t, m) => [[m ? 'スティック' : 'WASD', '羊っぽく歩く'], [m ? 'A' : 'スペース', '正面の羊をたたく', 'A']], pad: () => ['stick', 'たたく', null] });
})();
