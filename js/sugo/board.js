/* board.js — すごろくのマップの絵(地面・道・マス・飾り)と、宝箱やカラスなどの小物 */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX } = TW, SG = TW.SG, K = TW.Kit, O = K.O, at = R.at;
const N0 = { r: 0 }, GL = { g: .8 }, W = '#ffffff';

/* ---------- 道 ---------- */
/* 2点の間に 板を1枚しく。w=はば h=厚み */
const slab = (a, b, w, h, col, o, dy = 0, name = 'box') => { const dx = b[0] - a[0], dy2 = b[1] - a[1], dz = b[2] - a[2], q = Math.hypot(dx, dz), l = Math.hypot(q, dy2); if (l < .01) return; R.save(); R.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + dy, (a[2] + b[2]) / 2); R.ry(Math.atan2(dx, dz)); R.rx(-Math.atan2(dy2, q)); at(name, 0, 0, 0, w, h, l + w * .12, col, o); R.restore(); };
/* 道すじ全体に f(点, つぎの点, つなぎ) */
const each = (bd, f, ok) => bd.L.forEach(l => { if (l.kind || (ok && !ok(l))) return; for (let i = 1; i < l.pts.length; i++) f(l.pts[i - 1], l.pts[i], l, i); });
/* 進む向きの やじるし */
const arrows = (bd, col, o, ok) => bd.L.forEach(l => { if (l.kind || (ok && !ok(l))) return; const A = bd.N[l.a], B = bd.N[l.b]; if (Math.hypot(A.x - B.x, A.z - B.z) < 2.3) return; const p = SG.along(l.pts, .46), q = SG.along(l.pts, .54); R.save(); R.move(p[0], p[1] + .075, p[2]); R.ry(Math.atan2(q[0] - p[0], q[2] - p[2])); R.rx(-Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2]))); at('chev', 0, 0, 0, .42, .04, .36, col, o); R.restore(); });
/* 道から r より離れているか */
const clear = (bd, x, z, r) => !bd.L.some(l => l.pts.some(p => Math.hypot(p[0] - x, p[2] - z) < r));

/* ---------- マス ---------- */
const plus = (y, c) => { at('box', 0, y, 0, .82, .06, .24, c, N0); at('box', 0, y, 0, .24, .06, .82, c, N0); };
/* マスの上の印。立体で書けるものは立体、ほかは絵 */
const mark = (k, y) => {
  if (k === 'b') plus(y, W); else if (k === 'r') at('box', 0, y, 0, .84, .06, .25, W, N0);
  else if (k === 'l') { R.save(); R.move(0, y, 0); R.ry(Math.PI); at('star', 0, 0, 0, .62, .1, .62, W, { r: 0, e: .25 }); R.restore(); }
  else if (k === 'u') { for (const a of [.785, -.785]) { R.save(); R.move(0, y, 0); R.ry(a); at('box', 0, 0, 0, .9, .06, .23, W, N0); R.restore(); } }
  else if (k === 'h') { at('box', 0, y, -.16, .27, .07, .6, W, N0); at('cyll', 0, y - .03, .38, .16, .07, .16, W, N0); }
};
const LBL = { K: ['🐦', 1], i: ['🎁', 1], v: ['VS'], d: ['🥊', 1], o: ['👹', 1], c: ['？'], k: ['🐷', 1] };
/* 絵で書く印(毎フレーム)。遠いものは省く */
const icon = (n, k, y) => { const q = LBL[k]; if (!q) return; R.save(); R.move(n.x, n.y + y, n.z); R.rx(-Math.PI / 2); R.decal(R.label(q[0], { c: W, o: q[1] ? '' : '#2a2033', w: 128, h: 128, fs: q[1] ? 88 : q[0].length > 1 ? 70 : 104 }), 1.34, 1.34); R.restore(); };
const tile = (n, k, y0 = 0) => {
  const c = SG.SPACE[k].c, y = n.y + y0; at('rcyls', n.x, y, n.z, 1.13, .12, 1.13, '#fffaf0'); at('rcyls', n.x, y + .04, n.z, 1.0, .14, 1.0, c, GL); at('ring', n.x, y + .186, n.z, .92, 1, .92, R.mul(c, 1.3), N0); R.save(); R.move(n.x, y, n.z); mark(k, .19); R.restore();
};
/* スタートの門・店・木・頂上の旗 */
const SPOTS = {
  S(n) { at('rcyl', n.x, n.y, n.z, 1.2, .14, 1.2, '#fffaf0'); at('rcyl', n.x, n.y + .04, n.z, 1.06, .14, 1.06, '#e5352d', { g: .5 }); at('ring', n.x, n.y + .186, n.z, .92, 1, .92, W, N0); R.save(); R.move(n.x, n.y + .19, n.z); R.ry(Math.atan2(n.tx, n.tz)); at('chev', 0, 0, .16, .8, .03, .62, W, N0); at('chev', 0, 0, -.26, .8, .03, .62, W, N0); R.restore(); },
  $(n) { at('rcyl', n.x, n.y, n.z, 1.2, .12, 1.2, '#fffaf0'); at('rcyl', n.x, n.y + .04, n.z, 1.06, .13, 1.06, '#35bdb8', { g: .5 }); at('rcyl', n.x, n.y + .06, n.z, .62, .16, .62, '#ffc21a', GL); at('rbox', n.x, n.y + .23, n.z, .16, .03, .5, '#b87a00', N0); },
  K(n) { at('rcyl', n.x, n.y, n.z, 1.2, .12, 1.2, '#fffaf0'); at('rcyl', n.x, n.y + .04, n.z, 1.06, .13, 1.06, '#ffc21a', { g: .4 }); },
  '^'(n) { at('rcyl', n.x, n.y, n.z, 1.35, .14, 1.35, '#fffaf0'); at('rcyl', n.x, n.y + .04, n.z, 1.18, .15, 1.18, '#ffc21a', { p: 13, c2: '#ffe38a', s: 10, g: .8 }); }
};
/* スタートの門。マスの奥に立てて、コマがかくれないようにする */
const gate = n => { R.save(); R.move(n.x, n.y, n.z - 1.35); for (const k of [-1, 1]) { at('rcyl', k * 1.5, 0, 0, .17, 2.5, .17, '#e5352d', { p: 18, c2: '#ffffff', s: 6 }); at('sphl', k * 1.5, 2.6, 0, .24, .24, .24, '#ffc21a', { g: 1 }); } at('rbox', 0, 2.42, 0, 3.0, .62, .18, '#2b2250'); R.restore(); };
const gateTxt = n => { R.save(); R.move(n.x, n.y + 2.42, n.z - 1.25); R.decal(R.label('スタート', { c: '#ffc21a', o: '', w: 384, h: 96, fs: 72 }), 2.5, .56); R.restore(); };

/* ---------- 小物 ---------- */
const P = SG.Prop = {};
/* 宝箱 open=0〜1 */
P.chest = (x, y, z, s, open = 0, rich = 0, ry = 0) => {
  const w = rich ? '#c23a8a' : '#a8582c', g = '#ffcb3a'; R.save(); R.move(x, y, z); if (ry) R.ry(ry); R.scl(s);
  at('rbox', 0, .32, 0, 1.2, .62, .82, w, { p: 5, c2: R.mul(w, .78), s: 3 }); for (const k of [-1, 0, 1]) at('rbox', k * .5, .32, 0, .13, .66, .87, g, GL); at('rbox', 0, .06, 0, 1.25, .12, .87, g, GL);
  if (open > .05) { at('sphl', 0, .58, 0, .5, .2 + open * .1, .32, '#ffd84a', { e: .7, g: 1 }); }
  R.save(); R.move(0, .62, -.4); R.rx(-open * 1.95); R.move(0, 0, .4); at('rboxs', 0, .14, 0, 1.24, .46, .86, w, { p: 5, c2: R.mul(w, .78), s: 3 }); for (const k of [-1, 0, 1]) at('rboxs', k * .5, .15, 0, .14, .5, .9, g, GL); at('rbox', 0, .02, .43, .3, .34, .12, g, { g: 1, e: .2 }); at('sphl', 0, .0, .5, .06, .08, .03, '#5a3010', N0); R.restore(); R.restore();
};
/* 場所が分かるように立つ光 */
P.beacon = (x, y, z, k = 1, col = '#ffd84a') => { const b = .7 + Math.sin(R.t * 3) * .12; at('cyl', x, y + .1, z, .85, 7.5 * k, .85, col, { a: .16 * b, e: 1, r: 0 }); at('cyl', x, y + .1, z, .5, 7.5 * k, .5, '#fff6c4', { a: .2 * b, e: 1, r: 0 }); R.glow(x, y + .7, z, 3.4, col, .5 * b); };
P.crow = (x, y, z, ry, fl = 0, s = 1, bag = 0) => { const k = Math.sin(R.t * (fl ? 17 : 2.2)) * (fl ? .9 : .06); R.save(); R.move(x, y, z); R.ry(ry); R.scl(s); if (fl) R.rx(.35); at('egg', 0, .42, 0, .34, .4, .36, '#3a3552', { r: .8 }); at('sphl', 0, .92, .08, .28, .27, .27, '#3a3552', { r: .8 }); R.save(); R.move(0, .88, .3); R.rx(1.57); at('rcone', 0, 0, 0, .09, .3, .07, '#ffc21a', GL); R.restore(); for (const i of [-1, 1]) { at('sphl', i * .12, .99, .3, .055, .07, .03, W, N0); at('sphl', i * .115, .985, .325, .026, .035, .015, '#2a2033', N0); R.save(); R.move(i * .28, .55, -.02); R.rz(i * (fl ? 1.35 + k : .22 + k)); R.move(0, -.26, 0); at('sphl', 0, 0, -.04, .08, .36, .24, '#2d2944', { r: .7 }); R.restore(); R.limb(i * .11, .1, .02, i * .11, -.06, .05, .028, '#ffc21a', N0); } R.save(); R.move(0, .28, -.34); R.rx(-.9); at('sphl', 0, .06, 0, .15, .06, .3, '#2d2944', N0); R.restore(); if (bag) { at('puff', 0, -.55, .06, .3, .42, .3, '#d9a94a'); at('torust', 0, -.17, .06, .13, .4, .13, '#e5352d', N0); } R.restore(); };
/* ちょきん箱のブタ。中身が多いほど大きい */
P.pig = (x, y, z, ry, n) => { const s = .75 + Math.min(1, n / 45) * .55, b = Math.sin(R.t * 2.4) * .02; R.save(); R.move(x, y, z); R.ry(ry); R.scl(s, s * (1 + b), s); at('sph', 0, .62, 0, .62, .55, .7, '#ff9dbf', { g: .8, r: .6 }); for (const i of [-1, 1]) { for (const j of [-1, 1]) at('cyll', i * .3, 0, j * .34, .14, .3, .14, '#ff8ab2'); R.save(); R.move(i * .3, 1.02, .34); R.rz(-i * .4); at('rcone', 0, 0, 0, .15, .24, .08, '#ff7fab'); R.restore(); at('sphl', i * .2, .78, .62, .06, .08, .04, '#2a2033', GL); } R.save(); R.move(0, .58, .62); R.rx(1.57); at('rcyl', 0, 0, 0, .2, .16, .16, '#ff7fab'); R.restore(); for (const i of [-1, 1]) at('sphl', i * .07, .58, .79, .03, .045, .02, '#a94c63', N0); at('rbox', 0, 1.17, -.02, .36, .04, .09, '#8a3450', N0); R.restore(); };
/* 司会のコバン(まねき猫)と よろず屋のポン */
const KOB = { n: 'コバン', fur: '#ffffff', f2: '#fff6ea', in: '#ff9fae' }, PON = { n: 'ポン', fur: '#a5794f', f2: '#f1dcb8', in: '#6b4a30' };
P.koban = (x, y, z, ry, o = {}) => { const t = R.t; Mo.animal(Object.assign({ x, y, z, ry, sp: 0, S: KOB, col: '#e5352d', band: '#ffc21a', seed: 3.3, armR: [2.75 + Math.sin(t * 7) * .22, .35], armL: [.55, .8], tool(k, hx, hy, hz) { if (k < 0) { R.save(); R.move(hx, hy + .16, hz + .12); at('koban', 0, 0, 0, .24, .36, .09, '#ffc928', { g: 1, e: .25 }); R.restore(); } } }, o)); };
P.pon = (x, y, z, ry, o = {}) => Mo.animal(Object.assign({ x, y, z, ry, sp: 2, S: PON, col: '#2f8f7f', band: '#ffc21a', seed: 5.1 }, o));
P.oni = (x, y, z, ry, s, o = {}) => Mo.animal(Object.assign({ x, y, z, ry, sp: 9, s, col: '#3a2a6b', band: null, seed: 1.2, eye: 'w', armR: [2.4 + Math.sin(R.t * 5) * .15, .6], tool(k, hx, hy, hz) { if (k > 0) { R.save(); R.move(hx, hy - .06, hz); R.rz(-.35); R.rx(.3); at('frus', 0, 0, 0, .07, .82, .07, '#4a3f55'); at('rcyl', 0, .3, 0, .15, .58, .15, '#5d5068', { p: 11, c2: '#ffd34d', s: 7 }); R.restore(); } } }, o));
/* 通せんぼ札 */
P.toll = (n, col, e) => { R.save(); R.move(n.x + .92, n.y, n.z - .62); at('cyll', 0, 0, 0, .06, 1.15, .06, '#8a5a3c'); at('rbox', 0, 1.1, 0, .92, .56, .1, col); at('rbox', 0, 1.1, .02, .8, .44, .1, W); R.save(); R.move(0, 1.1, .08); R.decal(R.label(e + '5', { c: '#2a2033', w: 160, h: 96, fs: 62 }), .8, .46); R.restore(); R.restore(); };
/* サイコロ。sp=回っている間は1、n=出た目 */
P.dice = (x, y, z, n, col, sp, s = 1, seed = 0) => {
  const t = R.t; R.save(); R.move(x, y, z); if (sp) { R.ry(t * 11 + seed); R.rx(t * 8.3 + seed * 2); } else { R.rx(-.62); R.rz(Math.sin(t * 2 + seed) * .04); } R.scl(s); at('rboxs', 0, 0, 0, .98, .98, .98, W, { g: .9, r: .5, e: .12 });
  const D = [[0, 0], [Math.PI / 2, 0], [Math.PI, 0], [-Math.PI / 2, 0], [0, -Math.PI / 2], [0, Math.PI / 2]], f = sp ? Math.floor(t * 17 + seed * 7) : 0; for (let i = 0; i < 6; i++) { if (!sp && (i === 2 || i === 5)) continue; const v = sp ? (f * 7 + i * 3) % 10 + 1 : i ? (n * 3 + i * 4) % 10 + 1 : n; R.save(); R.ry(D[i][0]); R.rx(D[i][1]); R.move(0, 0, .5); R.decal(R.label(String(v), { c: col, o: '', w: 128, h: 128, fs: v > 9 ? 88 : 104 }), .84, .84); R.restore(); } R.restore();
};

/* ================= マップごとの絵 =================
 *  st: 動かない絵(1回だけ作る)  dy: 動く絵(毎フレーム)  env: 空と光  lt: あかり[x,y,z,半径,色,強さ] */
const lay = (bd, o) => { /* 道とマスをまとめて */
  each(bd, (a, b) => { slab(a, b, o.w + .34, .1, o.rim, o.rimO, -.045); }, o.ok); each(bd, (a, b) => { slab(a, b, o.w, .12, o.c[0], { p: o.c[2], c2: o.c[1], s: o.c[3] }, -.02); }, o.ok); arrows(bd, o.ar || W, Object.assign({ r: 0, a: 1 }, o.arO || {}), o.ok);
  bd.N.forEach(n => { if (o.nk && !o.nk(n)) return; if (n.spot) SPOTS[n.k](n); else tile(n, n.k); });
};
/* 道をよけて 飾りを散らす */
const TALL = { palm: 3.1, lolly: 2.5, cane: 2.3, snowpine: 2.4, toro: 1.9, cake: 1.6, snowman: 1.9, crystal: 1.2, barrel: .9, crate: .9 };
/* 背の高いものが、奥の道を歩くコマを かくしてしまう場所か(カメラは手前から見ている) */
const hides = (bd, x, z, h) => bd.L.some(l => !l.kind && l.pts.some(p => Math.abs(p[0] - x) < 1.7 && z - p[2] > .2 && z - p[2] < (h - p[1]) * 1.95));
const scatter = (bd, seed, n, x, z0, z1, r, L) => { const g = U.rng(seed), put = []; for (let i = 0, c = 0; i < n * 14 && c < n; i++) { const px = g.range(-x, x), pz = g.range(z0, z1), q = L[c % L.length]; if (!clear(bd, px, pz, r + (q[3] || 0)) || hides(bd, px, pz, (TALL[q[4] || q[0]] || .8) * q[1]) || put.some(p => Math.hypot(p[0] - px, p[1] - pz) < p[2] + (q[3] || .6) + .5)) continue; put.push([px, pz, q[3] || .6]); (O[q[0]] || q[0])(px, pz, q[1] * g.range(.85, 1.15), c, q[2]); c++; } };
const LANT = ['#ffb347', '#ff6b52', '#ffd86b', '#ff8a5c'];
const ART = SG.ART = {
  matsuri: {
    env: () => Object.assign({}, K.TH.matsuri.e, { sunK: .92, skyK: .76, gndK: .44, stars: 1 }),
    lt: [[-10, 3, 4.4, 9, '#ffa04a', .75], [6, 4, 8, 11, '#ffb45c', .9], [0, 3, -7, 9, '#ff8a4a', .7], [14, 3, -5, 9, '#ffb45c', .6], [-14, 3, -5, 9, '#ff9c4a', .6], [14, 3, 7, 9, '#ff9c4a', .6], [0, 3, 12, 9, '#ffb45c', .6]],
    st(bd) {
      R.noShadow(1); at('plane', 0, -.03, 0, 150, 1, 150, '#4d4468', { p: 8, c2: '#413a5c' }); at('plane', 0, -.02, 2, 72, 1, 52, '#6d9068', { p: 3, c2: '#5a7c5c', s: .9 }); at('plane', -9.2, -.012, 1.2, 9.4, 1, 6.4, '#2f6fae', { p: 7, c2: '#4a94cf', s: 1.2 }); R.noShadow(0);
      for (let i = 0; i < 22; i++) { const a = i / 22 * U.TAU; Mo.rock(-9.2 + Math.cos(a) * 4.9, 1.2 + Math.sin(a) * 3.3, .62 + (i % 3) * .12, i % 2 ? '#9a93a8' : '#847d95', -.05, i); }
      lay(bd, { w: 1.5, rim: '#8a7c92', c: ['#d9c9bd', '#c4b2ab', 6, 1.5], ar: '#ffffff', arO: { a: .75 } });
      /* 太鼓橋の らんかん */ each(bd, (a, b, l) => { const n = bd.N[l.a]; if (n.ln !== 'E' || n.ix < 1 || n.ix > 4) return; const dx = b[0] - a[0], dz = b[2] - a[2], q = Math.hypot(dx, dz) || 1, ox = -dz / q * 1.05, oz = dx / q * 1.05; for (const k of [-1, 1]) { R.limb(a[0] + ox * k, .62, a[2] + oz * k, b[0] + ox * k, .62, b[2] + oz * k, .09, '#e23c2e'); R.limb(a[0] + ox * k, .3, a[2] + oz * k, b[0] + ox * k, .3, b[2] + oz * k, .06, '#e23c2e'); } });
      bd.N.forEach(n => { if (n.ln !== 'E' || n.ix < 1 || n.ix > 5) return; for (const k of [-1, 1]) { at('rcyl', n.x - n.tz * 1.08 * k - n.tx * 1.25, 0, n.z + n.tx * 1.08 * k - n.tz * 1.25, .13, .95, .13, '#e23c2e'); at('sphl', n.x - n.tz * 1.08 * k - n.tx * 1.25, 1.02, n.z + n.tx * 1.08 * k - n.tz * 1.25, .15, .17, .15, '#ffc21a', GL); } });
      /* 神社と鳥居 */ Mo.torii(-.2, -5.4, .92); R.save(); R.move(.2, 0, -15.6); at('rbox', 0, .3, 0, 9, .6, 5, '#a9a2b5', { p: 6, c2: '#958da3' }); at('rbox', 0, 1.7, -.4, 6, 2.4, 3.2, '#b5402c'); for (const k of [-1.5, -.5, .5, 1.5]) at('rcyl', k * 1.7, .6, 1.5, .17, 2.6, .17, '#e23c2e'); at('rbox', 0, 1.6, 1.25, 1.8, 2, .2, '#ffe9b0', { e: .55 }); for (const k of [-1, 1]) { R.save(); R.move(k * 2.2, 3.9, 0); R.rz(-k * .42); at('rbox', 0, 0, 0, 5.4, .34, 5.6, '#3f6a72', { p: 15, c2: '#355a62', s: 12 }); R.restore(); } at('rbox', 0, 4.95, 0, .7, .5, 5.9, '#2c4a52'); at('rbox', 0, 3.1, 1.6, 5.8, .24, .3, '#ffc21a'); R.restore();
      /* 太鼓やぐら */ R.save(); R.move(6.4, 0, 8.1); for (const i of [-1, 1]) for (const j of [-1, 1]) at('rbox', i * 1.15, 1.3, j * 1.15, .2, 2.6, .2, '#a8693e'); at('rbox', 0, 1.15, 0, 2.7, .16, 2.7, '#d79a62', { p: 5, c2: '#c08a52', s: 2 }); for (const [i, j, a] of [[0, 1.3, 0], [1.3, 0, 1.57], [0, -1.3, 0], [-1.3, 0, 1.57]]) { R.save(); R.move(i, .55, j); R.ry(a); at('rbox', 0, 0, 0, 2.5, .95, .1, '#e5352d', { p: 2, c2: '#ffffff', s: 1.6 }); R.restore(); } Mo.taiko(0, 1.24, 0, 1.25, .3); at('pyr', 0, 2.6, 0, 2.6, 1.2, 2.6, '#e5352d'); at('sphl', 0, 3.9, 0, .2, .24, .2, '#ffc21a', GL); R.restore();
      for (const [x, z] of [[-1.2, 8.4], [14.8, 7]]) { R.limb(x, 0, z, x, 3.9, z, .08, '#4b3a33', null, 'cyll'); Mo.lanternLine([x, 3.8, z], [6.4, 3.7, 8.1], 5, LANT, .5, .8); }
      /* 屋台 */ const S = [['#ffc21a', '#e5352d'], ['#35bdb8', '#ffffff'], ['#e5352d', '#ffffff'], ['#2672ff', '#ffffff'], ['#ff7fb0', '#ffffff']]; [[-13.6, 6.4, .25], [-8.8, 7.2, .1], [-4.2, 6.4, -.1]].forEach(([x, z, a], i) => Mo.stall(x, z, a, S[i][0], S[i][1], { w: 2.8, goods: w => { for (let q = 0; q < 4; q++) at('sphl', -w / 2 + .5 + q * .55, 1.3, .5, .19, .19, .19, ['#e5283c', '#ffc21a', '#ffffff'][(q + i) % 3], GL); } })); [[-13, -13.4], [-8, -14.2], [8.4, -14.2], [13.6, -12.6]].forEach(([x, z], i) => Mo.stall(x, z, 0, S[(i + 1) % 5][0], S[(i + 1) % 5][1], { w: 3 })); [[-12.6, -3.3, .12], [7.4, -3.5, 0], [12.8, -4.2, -.1]].forEach(([x, z, a], i) => Mo.stall(x, z, a, S[(i + 3) % 5][0], S[(i + 3) % 5][1], { w: 2.6 }));
      for (const z of [-12.6]) { for (const k of [-1, 1]) R.limb(k * 16, 0, z, k * 16, 4.6, z, .1, '#4b3a33', null, 'cyll'); Mo.lanternLine([-16, 4.5, z], [-3.6, 4.3, z], 8, LANT, .5, .9); Mo.lanternLine([3.6, 4.3, z], [16, 4.5, z], 8, LANT, .5, .9); }
      for (const [x, z, s] of [[-22.6, -13, 1.5], [22.4, -13.2, 1.6], [-22.8, 8.6, 1.4], [22.9, 9.2, 1.5], [-5.6, -15.8, 1.2], [5.9, -15.9, 1.2]]) Mo.pine(x, z, s, '#3a5a6b', '#5b4152');
      scatter(bd, 9, 16, 18, -8, 9, 1.75, [['toro', .8, 0, .5], ['bush', .8, '#4a7a58', .7], ['bush', .65, '#5b8a52', .6]]);
      const cr = U.rng(6); for (let i = 0; i < 18; i++) { const L = [[-13.6, 8.4], [-8.6, 9.0], [-4.2, 8.4], [3.4, 8.4], [9.4, 8], [12, 8]][i % 6], x = L[0] + cr.range(-1.3, 1.3), z = L[1] - cr() * .5; if (clear(bd, x, z, 1.5)) Mo.fan(x, 0, z, Math.PI + cr.range(-.5, .5), cr.int(10), ['#5b7bd8', '#d86a8a', '#58b0a0', '#e0a04a'][i % 4], 0); }
      gate(bd.N[bd.S]);
    },
    dy(bd, dt, g) { for (const [x, y, z] of [[-13.6, 2.1, 7.4], [-8.8, 2.1, 8.2], [-4.2, 2.1, 7.4], [6.4, 3.1, 9.1]]) R.glow(x, y, z, 3.6, '#ff9c3a', .3); g.fwT = (g.fwT === undefined ? 1 : g.fwT) - dt; if (g.fwT < 0 && !g.demo) { g.fwT = 2.4 + Math.random() * 3; FX.firework(U.rr(-16, 16), U.rr(9, 13), -24, U.pick(['#ff6b8a', '#ffd34d', '#6be0ff', '#9dff8a', '#c59bff']), 1.5, 22); } }
  }
};

/* 道にそって 小さな飾りを置く(島や雲の上など、地面が道のまわりにしか無いマップ用) */
const beside = (bd, seed, n, r0, r1, L, ok) => { const g = U.rng(seed), Q = bd.N.filter(q => !q.spot && (!ok || ok(q))), put = []; for (let i = 0, c = 0; i < n * 12 && c < n; i++) { const q = Q[g.int(Q.length)], a = g() * U.TAU, d = g.range(r0, r1), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d, o = L[c % L.length]; if (!clear(bd, x, z, r0 - .1) || hides(bd, x, z, (TALL[o[0]] || .8) * o[1] + q.y) || put.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.5)) continue; put.push([x, z]); R.save(); R.move(0, q.y, 0); (O[o[0]] || o[0])(x, z, o[1] * g.range(.85, 1.15), c, o[2]); R.restore(); c++; } };
/* 道の下に じめんを敷く。f(点, はば) */
const under = (bd, f, ok) => bd.L.forEach(l => { if (l.kind || (ok && !ok(l))) return; for (let i = 0; i < l.pts.length; i += 2) f(l.pts[i], l); });

/* 店番・ブタ・カラスの足もと */
const foot = (bd, f) => bd.N.forEach(n => { if (!/^[$Kk]$/.test(n.k)) return; const q = SG.side(bd, n); f(q[0], n.y, q[1], n); });

ART.umi = {
  env: () => Object.assign({}, K.TH.beach.e, { sunK: 1.05 }),
  st(bd) {
    const low = l => bd.N[l.a].low || bd.N[l.b].low, br = l => bd.N[l.a].ln === 'B' && bd.N[l.b].ln === 'B' && bd.N[l.a].ix < 4;
    R.noShadow(1); at('plane', 0, -2.4, 0, 190, 1, 190, '#1c86b8', { p: 8, c2: '#1a78aa' });
    under(bd, p => at('rcyls', p[0], -2.3, p[2], 4.6, 1.2, 4.2, '#5fd3da'), l => !low(l) && !br(l)); under(bd, p => at('rcyls', p[0], -2.3, p[2], 3.2, 1.35, 3, '#7fe0dc'), low); R.noShadow(0);
    const g = U.rng(3); under(bd, p => { const r = 2.5 + g() * .8; at('rcyls', p[0] + g.range(-.3, .3), -1.6, p[2] + g.range(-.3, .3), r, 1.55, r * .95, '#f6e2ae', { p: 8, c2: '#ecd294', s: 1.4 }); }, l => !low(l) && !br(l)); under(bd, p => at('rcyls', p[0], -1.6, p[2], 1.9 + g() * .35, .96, 1.85, '#dcc48c', { p: 8, c2: '#cfb47a', s: 1.4 }), low);
    /* 草むら */ for (const [x, z, r] of [[-19.6, 8.2, 2.2], [-11.4, -11.4, 1.8], [2.4, -13.2, 3.4], [9.6, -13, 2.6], [19.8, 3.6, 2.6], [21.6, 9.4, 2.2], [-21.4, 1, 2]]) at('dome', x, -.35, z, r, .55, r * .9, '#7ccb5e', { p: 3, c2: '#68b84e', s: 1.4 });
    lay(bd, { w: 1.35, rim: '#d9b877', c: ['#fbeecb', '#eed9a4', 8, 1.6], ar: '#c98a3a', arO: { a: .85 }, ok: l => !br(l), nk: () => true });
    /* つり橋 */ each(bd, (a, b, l) => { if (!br(l)) return; slab(a, b, 1.7, .12, '#b97b48', { p: 5, c2: '#a06436', s: 3 }, -.04); const dx = b[0] - a[0], dz = b[2] - a[2], q = Math.hypot(dx, dz) || 1, ox = -dz / q * .95, oz = dx / q * .95; for (const k of [-1, 1]) R.limb(a[0] + ox * k, .55, a[2] + oz * k, b[0] + ox * k, .55, b[2] + oz * k, .045, '#e9d9b0', N0, 'cyll'); }, br); arrows(bd, W, { r: 0 }, br);
    bd.N.forEach(n => { if (n.ln !== 'B' || n.ix > 4) return; at('cyll', n.x, -2.2, n.z, .45, 2.2, .45, '#8a5a3c'); at('rcyls', n.x, -.14, n.z, 1.3, .14, 1.3, '#b97b48'); for (const k of [-1, 1]) at('cyll', n.x - n.tz * .98 * k + n.tx * 1.2, -.1, n.z + n.tx * .98 * k + n.tz * 1.2, .08, .85, .08, '#8a5a3c'); });
    /* とりで */ R.save(); R.move(4.6, 0, -15); for (const k of [-1, 1]) { at('cyl', k * 3.4, -.6, 0, 1.35, 4, 1.35, '#c9b79c', { p: 6, c2: '#b7a488', s: 1.4 }); at('cone', k * 3.4, 3.3, 0, 1.8, 1.9, 1.8, '#e5533d'); R.limb(k * 3.4, 5, 0, k * 3.4, 6.2, 0, .05, '#6b4a30', N0, 'cyll'); at('rbox', k * 3.4 + .5, 5.9, 0, .9, .5, .04, '#2a2033', N0); } at('rbox', 0, .8, 0, 6, 2.8, 1.6, '#d6c4a8', { p: 6, c2: '#c2af92', s: 1.4 }); for (let i = 0; i < 6; i++) at('rbox', -2.4 + i * .96, 2.45, 0, .56, .6, 1.7, '#d6c4a8'); at('cap', 0, -.2, .8, .9, 1.8, .12, '#4a3526', N0); R.restore();
    /* 火山 */ at('cone', 31, -1.4, -24, 13, 11, 12, '#8a6a5c', { p: 8, c2: '#775a4e' }); at('rcyl', 31, 7.4, -24, 2.7, .7, 2.6, '#ff8a3a', { e: .8 });
    /* 海ぞく船 */ R.save(); R.move(1.2, -.55, 6.7); R.ry(.16); R.scl(.92); at('rboxs', 0, .45, 0, 6.2, 1.2, 2.2, '#8a4f2c', { p: 5, c2: '#74401f', s: 2 }); at('rbox', 0, 1.05, 0, 6.4, .2, 2.3, '#c98a4a'); at('rboxs', -2.6, 1.35, 0, 1.5, .9, 2.1, '#9c5c34'); at('rboxs', 2.9, 1.25, 0, .9, .6, 1.7, '#9c5c34'); R.limb(3.1, 1.3, 0, 4.7, 2.1, 0, .09, '#6b3f22', null, 'cyll'); for (const [x, h] of [[-.9, 2.7], [1.3, 2.35]]) { R.limb(x, .9, 0, x, h + .6, 0, .1, '#6b3f22', null, 'cyll'); at('rboxs', x, h - .5, .12, .3, 1.05, 2, '#fff6e2'); R.limb(x, h + .1, -1.1, x, h + .1, 1.1, .06, '#6b3f22', N0, 'cyll'); } at('rbox', -.5, 3.15, 0, .85, .45, .04, '#2a2033', N0); at('sphl', -.5, 3.17, .03, .13, .13, .03, W, N0); for (let i = 0; i < 4; i++) at('sphl', -1.6 + i * 1.05, .62, 1.1, .2, .2, .08, '#ffcb3a', GL); R.restore();
    for (const [x, z, s] of [[-7.4, 5.2, .9], [9.2, 5.4, 1.1], [-3, -4.6, 1], [12.4, -3.4, .8], [-11.2, -4.4, 1.1], [-22.6, -7, 1.6], [23, -8, 1.8]]) Mo.rock(x, z, s, '#9aa3ad', -.95, x);
    bd.N.forEach(n => { if (n.h === 0) { const q = SG.side(bd, n); SG.cannon(q[0], n.y - .08, q[1], Math.atan2(n.x - q[0], n.z - q[1]) + 2.4, .8, 0); } });
    beside(bd, 8, 26, 1.75, 2.35, [['palm', .85, 0, 1], ['rock', .6, '#a9b0b8'], ['crate', .34], ['palm', 1, 0, 1], ['barrel', .32], ['bush', .5, '#63b84e', 1]], q => !q.low && q.ln !== 'B'); for (const [x, z, s] of [[-20.6, 9.4, 1.3], [-13, -12.6, 1.2], [9, -14, 1.3], [12.4, -13, 1.1], [21, 4.2, 1.4], [21.6, 9.6, 1.1]]) O.palm(x, z, s, x); foot(bd, (x, y, z, n) => at('rcyls', x, -1.6, z, 1.25, 1.55 + y, 1.25, n.low ? '#dcc48c' : '#f6e2ae', { p: 8, c2: n.low ? '#cfb47a' : '#ecd294', s: 1.4 })); gate(bd.N[bd.S]);
  },
  dy(bd, dt, g, wide) { const to = g.B.bs.hi ? -.34 : -.98; g.sea = g.sea === undefined ? to : U.damp(g.sea, to, 1.6, dt); at('plane', 0, g.sea, 0, 190, 1, 190, '#2aa9d8', { p: 7, c2: '#52c8e8', s: .5, a: .74 }); if (g.B.bs.hi) for (const n of bd.N) if (n.low && !wide && Math.random() < dt * .5 && Math.hypot(n.x - g.cg.at[0], n.z - g.cg.at[2]) < 9) FX.add({ x: n.x, y: g.sea + .05, z: n.z, mesh: 'ring', s0: .2, s1: 1.1, sy: .01, col: W, life: 1.2, fade: 1, a: .6 }); }
};

ART.yuki = {
  /* 山のうら側を歩くときは、山にかくれないように 真上に近い所から見る */ pit: n => n.ln === 'B' && n.z < -5 ? 66 : n.ln === 'B' && n.z < -1 ? 56 : 0,
  env: () => Object.assign({}, K.TH.snow.e, { fog: [44, 95] }),
  st(bd) {
    R.noShadow(1); at('plane', 0, -.03, 0, 170, 1, 170, '#eaf3fd', { p: 8, c2: '#d6e6f7', s: .7 }); at('plane', -12.8, -.015, -3.2, 7.4, 1, 6.4, '#9fd2f2', { p: 4, c2: '#c4e6fa', s: .8 }); R.noShadow(0);
    for (let i = 0; i < 20; i++) { const a = i / 20 * U.TAU; at('sphl', -12.8 + Math.cos(a) * 3.9, 0, -3.2 + Math.sin(a) * 3.4, .7, .36, .6, W); }
    /* 山: 道の下に 雪の台を積みあげる */ const hill = l => bd.N[l.a].hill && bd.N[l.b].hill, g = U.rng(12); bd.L.forEach(l => { if (!hill(l)) return; for (const i of [0, 4]) { const p = l.pts[i], h = Math.max(.12, p[1] - .22); at('frus', p[0], -.08, p[2], 2.7, h, 2.7, i ? '#a9bbd4' : '#9fb2ce', { p: 8, c2: '#8ea3c2', s: 1.1 }); at('rcyls', p[0], h - .2, p[2], 1.98, .16, 1.94, W); if (h > 1.4) { at('frus', p[0] + g.range(-.4, .4), -.08, p[2] + g.range(-.3, .5), 3.5, h * .56, 3.5, '#a9bbd4', { p: 8, c2: '#93a8c6', s: 1.1 }); at('rcyls', p[0], h * .56 - .16, p[2] + .1, 2.6, .12, 2.6, W); } } });
    const T = bd.N[bd.ref('M.15')]; at('frus', T.x + .3, -.08, T.z - .4, 5.8, T.y * .7, 5.6, '#9fb2ce', { p: 8, c2: '#8ea3c2', s: 1.1 }); at('rcyls', T.x + .3, T.y * .7 - .2, T.z - .4, 4.2, .16, 4.05, W); at('frus', -2, -.08, -3.4, 3.6, 5.05, 3.4, '#a9bbd4', { p: 8, c2: '#93a8c6' }); at('rcyls', -2, 4.85, -3.4, 2.7, .16, 2.5, W); R.limb(T.x - 1.5, T.y, T.z - .9, T.x - 1.5, T.y + 2.7, T.z - .9, .07, '#8a5a3c', null, 'cyll'); at('rbox', T.x - .85, T.y + 2.3, T.z - .9, 1.25, .75, .05, '#e5352d', N0);
    lay(bd, { w: 1.4, rim: '#c4d8ee', c: ['#f7fbff', '#dbe9f7', 8, 1.2], ar: '#7fb8ee', arO: {} });
    /* スキーの すべり台 */ bd.L.forEach(l => { if (l.kind !== 'slide') return; for (let i = 1; i < l.pts.length; i++) { const a = l.pts[i - 1], b = l.pts[i]; slab(a, b, 2.9, .16, '#bfe4ff', { a: .42, g: 1.2 }, -.08); /* 氷のすべり台。うしろのコマが すけて見える */ const dx = b[0] - a[0], dz = b[2] - a[2], q = Math.hypot(dx, dz) || 1; for (const k of [-1, 1]) R.limb(a[0] - dz / q * 1.45 * k, a[1] + .06, a[2] + dx / q * 1.45 * k, b[0] - dz / q * 1.45 * k, b[1] + .06, b[2] + dx / q * 1.45 * k, .12, '#7fb8ee', null, 'cyll'); if (i % 3 === 0 && !bd.N.some(n => Math.hypot(n.x - a[0], n.z - a[2]) < 3.3)) { /* 柱。山道のそばには立てない(コマがかくれる) */ at('frus', a[0], -.08, a[2], .8, Math.max(.05, a[1] - .1), .8, '#c6d6ea'); } } });
    /* 温泉 */ const oz = bd.N.find(n => n.h === 1 && n.ln === 'B') || bd.N[0], ox = oz.x - 2.9, ozz = oz.z + 2.6; at('rcyl', ox, -.02, ozz, 2.1, .2, 1.8, '#8fd8e0', { p: 7, c2: '#b8ecee', s: 1.6 }); for (let i = 0; i < 13; i++) { const a = i / 13 * U.TAU; Mo.rock(ox + Math.cos(a) * 2.2, ozz + Math.sin(a) * 1.9, .62, i % 2 ? '#8f8a9c' : '#a29cae', 0, i); }
    /* 村の家 */ for (const [x, z, c, a] of [[-6.4, 8.9, '#c9764a', .1], [-10.6, 8.6, '#b5603c', .3], [5.4, 8.7, '#c9764a', -.1], [12.8, 5.2, '#b5603c', -.4], [-10, -14.4, '#c9764a', .1], [11.4, -13.4, '#b5603c', -.1]]) { R.save(); R.move(x, 0, z); R.ry(a); at('rbox', 0, .75, 0, 2.3, 1.5, 1.8, c, { p: 5, c2: R.mul(c, .84), s: 2.4 }); for (const k of [-1, 1]) { R.save(); R.move(k * .72, 1.85, 0); R.rz(-k * .62); at('rboxs', 0, 0, 0, 1.75, .34, 2.3, W); R.restore(); } at('rbox', 0, .55, .92, .5, .9, .06, '#7a4a2c', N0); for (const k of [-1, 1]) at('rbox', k * .75, .85, .92, .42, .42, .06, '#ffd86b', { e: .7, r: 0 }); R.restore(); }
    scatter(bd, 21, 30, 24, -17, 9, 1.8, [['snowpine', 1.15, 0, .9], ['snowpine', .9, 0, .8], ['snowman', .75, 0, .8], ['snowpine', 1.3, 0, 1]].map(q => [(x, z, s, i, c) => { const n = bd.L.some(l => bd.N[l.a].hill && l.pts.some(p => Math.hypot(p[0] - x, p[2] - z) < 2.6 + p[1] * .5)) || Math.hypot(x - T.x, z - T.z) < 7 || Math.hypot(x + 12.8, z + 3.2) < 4.6 || Math.hypot(x - ox, z - ozz) < 3 || bd.L.some(l => l.kind === 'slide' && l.pts.some(p => Math.hypot(p[0] - x, p[2] - z) < 2.4)); if (!n) O[q[0]](x, z, s, i, c); }, q[1], q[2], q[3], q[0]]));
    const r = U.rng(4); for (let i = 0; i < 30; i++) { const a = i / 30 * U.TAU, x = Math.cos(a) * r.range(25, 31), z = Math.sin(a) * r.range(18, 23) - 3; if (z > 4 || Math.abs(x) < 26 || i % 2) continue; O.snowpine(x * .92, z, r.range(1.2, 1.8)); } gate(bd.N[bd.S]);
  },
  dy(bd, dt, g, wide) { K.fall('snow', dt * (wide ? 2 : 1), 15, g.cg.at[2] - 9, g.cg.at[2] + 8); const n = bd.N.find(q => q.h === 1 && q.ln === 'B'); if (n && Math.random() < dt * 6) FX.add({ x: n.x - 2.9 + U.rr(-1.4, 1.4), y: .4, z: n.z + 2.6 + U.rr(-1, 1), vx: U.rr(-.2, .2), vy: U.rr(.7, 1.2), life: 2.2, s0: .5, s1: 1.4, col: W, k: 4, a: .4, rot: Math.random() * 6 }); }
};

ART.okashi = {
  env: () => Object.assign({}, K.TH.candy.e, { sunK: 1 }),
  st(bd) {
    R.noShadow(1); at('plane', 0, -.03, 0, 170, 1, 170, '#ffc9de', { p: 11, c2: '#ffb9d4', s: .45 }); at('plane', -10.6, -.02, 0, 19, 1, 22, '#fff0d2', { p: 1, c2: '#ffe6bc', s: .5 }); at('plane', 11, -.018, 0, 18.4, 1, 22.6, '#e6f7e4', { p: 1, c2: '#d6f0d6', s: .5 }); R.noShadow(0);
    const bl = l => bd.N[l.b].belt; lay(bd, { w: 1.5, rim: '#c98a4a', c: ['#f0c27e', '#e2ae62', 11, 1.7], ar: '#8a4a1c', arO: { a: .8 }, ok: l => !bl(l), nk: () => true });
    each(bd, (a, b) => { slab(a, b, 2.5, .14, '#8a4a78', null, -.05); }, bl); each(bd, (a, b) => { slab(a, b, 2.16, .16, '#ff9ac6', null, -.03); const dx = b[0] - a[0], dz = b[2] - a[2], q = Math.hypot(dx, dz) || 1; for (const k of [-1, 1]) R.limb(a[0] - dz / q * 1.2 * k, a[1] + .14, a[2] + dx / q * 1.2 * k, b[0] - dz / q * 1.2 * k, b[1] + .14, b[2] + dx / q * 1.2 * k, .13, W, { g: .8 }, 'cyll'); }, bl);
    /* 大きなケーキ */ R.save(); R.move(-10.2, 0, -4.2); R.scl(.74); at('rcyl', 0, 0, 0, 4.2, .2, 3.9, W); at('rcyl', 0, .15, 0, 3.6, 1.5, 3.3, '#ffe9c4', { p: 18, c2: '#ff9ac0', s: 3 }); at('puff', 0, 1.35, 0, 3.75, .55, 3.45, W); at('rcyl', 0, 1.65, 0, 2.3, 1.2, 2.1, '#ffd0e0', { p: 18, c2: '#fff3da', s: 3 }); at('puff', 0, 2.6, 0, 2.4, .5, 2.2, W); for (let i = 0; i < 8; i++) { const a = i / 8 * U.TAU; at('drop', Math.cos(a) * 3, 2.05, Math.sin(a) * 2.75, .3, .26, .3, '#ff4a5e', GL); } for (let i = 0; i < 5; i++) { const a = i / 5 * U.TAU; at('cyll', Math.cos(a) * 1.3, 2.9, Math.sin(a) * 1.2, .09, .85, .09, ['#7ad9ff', '#ffd23f', '#9fe0a0'][i % 3], { p: 18, c2: W, s: 4 }); at('drop', Math.cos(a) * 1.3, 3.85, Math.sin(a) * 1.2, .1, .1, .1, '#ffb02e', { e: 1 }); } at('drop', 0, 3.3, 0, .55, .48, .55, '#ff4a5e', GL); R.restore();
    /* 大きなドーナツと マカロン */ R.save(); R.move(11.2, .9, -2.4); R.rx(.42); R.scl(.86); at('torus', 0, 0, 0, 2.5, 2.6, 2.5, '#e8b06a', { r: .5 }); at('torus', 0, .22, 0, 2.5, 2.3, 2.5, '#ff8fc0', GL); for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 2.5 + ((i * 7) % 5 - 2) * .16; R.save(); R.move(Math.cos(a) * r, .92, Math.sin(a) * r); R.ry(a * 3); at('box', 0, 0, 0, .34, .1, .1, ['#ffffff', '#7ad9ff', '#ffd23f', '#9fe0a0'][i % 4], N0); R.restore(); } R.restore();
    const mac = (x, z, s, c) => { at('puff', x, 0, z, s, s * .55, s, c); at('rcyl', x, s * .42, z, s * .9, s * .26, s * .9, W); at('puff', x, s * .6, z, s, s * .55, s, c); }; mac(8, 7, .9, '#a8e0b0'); mac(9.9, 7.3, .75, '#ffb0cf'); mac(13.6, 6.6, .95, '#c9b0ff'); mac(-13.2, 6.6, .9, '#ffd28a'); mac(-6.4, 6.4, .8, '#a8d8ff');
    /* チョコの火山 */ at('cone', 0, -.2, -15.2, 6.4, 6.6, 4.8, '#6b3a22', { p: 8, c2: '#5a2f1a' }); at('rcyl', 0, 4.6, -15.2, 1.9, .7, 1.5, '#8a4a28', GL); at('rcyl', 0, 5.2, -15.2, 1.5, .18, 1.2, '#4a2412', { g: 1 }); for (const [x, h] of [[-1.5, 3.4], [.4, 2.4], [1.9, 3.7]]) R.limb(x * .6, 5, -14, x * 1.5, h, -12.6 + Math.abs(x) * .1, .42, '#4a2412', { g: 1 });
    scatter(bd, 15, 34, 21, -11.6, 10, 1.75, [['lolly', .95, 0, .5], ['cane', .85, 0, .5], ['cake', .8, 0, .7], ['pudding', .75, 0, .7], ['lolly', 1.1, 0, .5]].map(q => [(x, z, s, i, c) => { if (Math.hypot(x + 10.2, z + 4.2) > 4 && Math.hypot(x - 11.2, z + 2.4) > 3.6 && ![[8, 7], [9.9, 7.3], [13.6, 6.6], [-13.2, 6.6], [-6.4, 6.4]].some(p => Math.hypot(p[0] - x, p[1] - z) < 1.6)) O[q[0]](x, z, s, i, c); }, q[1], q[2], q[3], q[0]]));
    const r = U.rng(9); for (let i = 0; i < 26; i++) { const a = i / 26 * U.TAU, x = Math.cos(a) * r.range(25, 30), z = Math.sin(a) * r.range(18, 22) - 3; if (z > 4 || Math.abs(x) < 25 || i % 2) continue; O[['lolly', 'cane', 'cake'][i % 3]](x, z, r.range(1.7, 2.5), i); } gate(bd.N[bd.S]);
  },
  dy(bd, dt, g) { const r = g.B.bs.r > 0 ? 1 : -1; bd.L.forEach(l => { if (!bd.N[l.b].belt) return; for (let k = 0; k < 2; k++) { const u = ((R.t * .55 * r + k / 2) % 1 + 1) % 1, p = SG.along(l.pts, u), q = SG.along(l.pts, Math.min(1, u + .05)), q0 = SG.along(l.pts, Math.max(0, u - .05)); if (Math.abs(p[0] - g.cg.at[0]) > 24) continue; R.save(); R.move(p[0], p[1] + .07, p[2]); R.ry(Math.atan2(q[0] - q0[0], q[2] - q0[2]) + (r > 0 ? 0 : Math.PI)); at('chev', 0, 0, 0, 1.5, .02, .8, W, { a: .85 * Math.min(1, u * 6, (1 - u) * 6), r: 0, e: .3, ns: true }); R.restore(); } }); if (Math.random() < dt * 1.5) FX.smoke(U.rr(-.8, .8), 5.6, -15.2, 1, '#8a5a3c', 1.1); }
};

ART.uchu = {
  env: () => Object.assign({}, K.TH.space.e, { sunK: .95, skyK: .62 }),
  st(bd) {
    const M = l => bd.N[l.a].ln === 'M' && bd.N[l.b].ln === 'M'; under(bd, p => { at('oct', p[0], -.75, p[2], 2.15, .68, 2.15, '#454c82', { p: 9, c2: '#3b4274', s: .7 }); }); bd.N.forEach(n => at('oct', n.x, -.9, n.z, 2.5, .8, 2.5, '#343a68', { p: 9, c2: '#2c3158', s: .7 }));
    each(bd, (a, b, l) => { const dx = b[0] - a[0], dz = b[2] - a[2], q = Math.hypot(dx, dz) || 1, c = M(l) ? '#ff6a8a' : '#4be0ff'; for (const k of [-1, 1]) R.limb(a[0] - dz / q * 1.3 * k, .03, a[2] + dx / q * 1.3 * k, b[0] - dz / q * 1.3 * k, .03, b[2] + dx / q * 1.3 * k, .06, c, { e: 1, r: 0 }, 'cyll'); });
    lay(bd, { w: 1.5, rim: '#2a2f58', c: ['#8a94cc', '#7a84bc', 9, 1], ar: '#bff4ff', arO: { e: .8 } });
    /* ワープゲート */ bd.N.forEach(n => { if (!n.warp) return; R.save(); R.move(n.x, 0, n.z - 1.45); R.rx(1.57); at('torus', 0, 0, -1.35, 1.15, .7, 1.15, '#6a74c0', { g: 1 }); at('torust', 0, .12, -1.35, 1.15, 1, 1.15, '#7ae0ff', { e: 1.2, r: 0 }); R.restore(); });
    /* ロケット */ R.save(); R.move(6.4, -.6, -15); at('oct', 0, -.6, 0, 3.4, .7, 3.2, '#454c82'); at('rcyl', 0, .8, 0, 1.1, 4.2, 1.1, W, { g: .8 }); at('rcyl', 0, 2.2, 0, 1.13, .7, 1.13, '#e5352d', GL); at('dome', 0, 4.9, 0, 1.08, 2, 1.08, '#e5352d', GL); at('sph', 0, 3.7, 1.0, .42, .42, .2, '#7ae0ff', { g: 1, e: .4 }); for (let i = 0; i < 4; i++) { R.save(); R.ry(i * 1.57 + .78); at('wedge', 0, .3, 1.25, .2, 1.7, .9, '#e5352d'); R.restore(); } at('frus', 0, .9, 0, .8, -.7, .8, '#3a3f60'); R.restore();
    /* アンテナ・月・星 */ R.save(); R.move(-20.5, -.4, -10.4); at('frus', 0, 0, 0, .8, 2.2, .8, '#6a74b0'); R.move(0, 2.8, 0); R.rx(-.9); R.rz(-.3); at('dome', 0, .9, 0, 1.7, -.9, 1.7, '#dfe6ff', { g: .6 }); R.limb(0, .1, 0, 0, 1.5, 0, .07, '#ffc21a', N0, 'cyll'); at('sphl', 0, 1.5, 0, .2, .2, .2, '#ff5a6e', { e: 1 }); R.restore();
    at('sph', 27, 1, -22, 6.4, 6.4, 6.4, '#ffd9a0', { p: 8, c2: '#f2bd7a', s: .5 }); R.save(); R.move(27, 1, -22); R.rz(.42); R.rx(.2); at('torust', 0, 0, 0, 10, 2.4, 10, '#ffe9b8', { e: .3 }); R.restore(); at('sph', -28, 5, -30, 5, 5, 5, '#7fd0ff', { p: 4, c2: '#4a8fe0', s: .5 }); at('sph', 20.8, -1.6, 9.6, 2.9, 2.6, 2.9, '#e4e2ee', { p: 8, c2: '#cfcddf' }); for (const [x, y, z, s] of [[20.2, .9, 9.8, .6], [21.8, .5, 9, .42], [19.6, .2, 11, .4]]) at('torust', x, y, z, s, .5, s, '#bdbbd0');
    /* まん中の砲台 */ R.save(); R.move(12.4, -.4, -4.6); at('oct', 0, -.5, 0, 1.9, .6, 1.9, '#454c82'); at('frus', 0, 0, 0, 1, 1.5, 1, '#5a62a0'); R.move(0, 1.9, 0); R.ry(-1.9); R.rx(1.2); at('rcyl', 0, -1, 0, .62, 2.6, .62, '#c9d2ff', { g: 1 }); at('torust', 0, 1.6, 0, .66, 1.2, .66, '#ff5a7a', { e: 1 }); R.restore();
    const g = U.rng(31); for (let i = 0; i < 26; i++) { const a = g() * U.TAU, r = g.range(24, 40), x = Math.cos(a) * r, z = Math.sin(a) * r * .8 - 6; if (z > 6) continue; Mo.rock(x, z, g.range(.6, 1.7), ['#6a6890', '#5a5880', '#7a78a0'][i % 3], g.range(-5, 3), i); } beside(bd, 5, 12, 1.62, 1.95, [['crystal', .5, '#7ad9ff'], ['crystal', .42, '#d58bff'], ['crystal', .46, '#ffd86b']]); foot(bd, (x, y, z) => { at('oct', x, y - .75, z, 1.25, .72, 1.25, '#454c82', { p: 9, c2: '#3b4274', s: .7 }); }); gate(bd.N[bd.S]);
  },
  dy(bd, dt, g, wide) { for (let i = 0; i < 90; i++) { const a = i * 2.39996, r = 3.2 * Math.sqrt(i) + 4; R.sprite(Math.cos(a) * r + g.cg.at[0] * .55, -9 - (i % 7) * 2, Math.sin(a) * r * .8 + g.cg.at[2] * .55 - 4, .16 + (i % 5) * .07, i % 6 ? '#dfe8ff' : '#ffd8f4', .55 + .45 * Math.sin(R.t * 1.6 + i * 1.9), 0, 0, 1); } bd.N.forEach(n => { if (!n.warp) return; const y = 1.35; R.save(); R.move(n.x, y, n.z - 1.45); R.rx(1.57); R.ry(R.t * 2); at('disc', 0, 0, 0, 1.05, 1, 1.05, '#7a5cff', { a: .5, e: .8, r: 0 }); for (let i = 0; i < 3; i++) { R.ry(2.09); at('chev', .5, .02, 0, .5, .02, .5, '#bff4ff', { a: .8, e: 1, r: 0 }); } R.restore(); R.glow(n.x, y, n.z - 1.4, 3, '#8a7aff', .5); });
    const c = g.B.bs.cd, col = c < 2 ? '#ff5a5a' : c < 4 ? '#ffc21a' : '#7ae0ff'; R.save(); R.move(12.4, 3.6 + Math.sin(R.t * 2) * .12, -4.6); R.ry(g.yaw || 0); R.decal(R.label(String(c), { c: col, o: '#14102e', w: 128, h: 128, fs: 104 }), 2.1, 2.1); R.restore(); R.glow(12.4, 3.6, -4.7, 3.4, col, .4 + .3 * Math.sin(R.t * 5)); if (SG.ufo) SG.ufo(-13 + Math.sin(R.t * .4) * 3, 4.4 + Math.sin(R.t * 1.1) * .4, -15 + Math.cos(R.t * .5) * 2, .7, 0, 1); }
};
SG.ufo = (x, y, z, k, i = 0, dark = 0) => { R.save(); R.move(x, y, z); R.scl(k); R.ry(R.t * 1.5 + i); at('sph', 0, .32, 0, .85, .72, .85, '#9ff0ff', { a: .55, g: 1, e: .3 }); Mo.head && at('sphl', 0, .42, 0, .34, .36, .34, '#8fe06a', N0); for (const q of [-1, 1]) at('sphl', q * .13, .5, .28, .08, .11, .05, '#2a2033', N0); at('sph', 0, 0, 0, 1.7, .42, 1.7, '#c9d2ff', { g: 1 }); at('torust', 0, -.02, 0, 1.68, 1.1, 1.68, '#ff7ab8', { g: .8 }); for (let q = 0; q < 6; q++) { const a = q / 6 * U.TAU; at('sphl', Math.cos(a) * 1.25, -.24, Math.sin(a) * 1.25, .14, .1, .14, (q + Math.floor(R.t * 6)) % 2 ? '#ffe14a' : '#ff5a7a', { e: 1, r: 0 }); } R.restore(); if (!dark) at('cone', x, y - 7.4 * k, z, 1.5 * k, 7.2 * k, 1.5 * k, '#fff6a0', { a: .3, e: 1, r: 0 }); };

/* マップを 1枚の絵にまとめる */
const CH = 15;
SG.build = bd => {
  R.lite = true; const all = R.makeStatic(() => { (ART[bd.d.id] || ART.matsuri).st(bd); R.noShadow(1); const b = SG.BACK[bd.d.id]; if (b) b.st(bd); }), M = new Map(); R.lite = false;
  /* 場所ごとに分けておいて、カメラに映る所だけ描く */
  all.parts.forEach(p => { const B = new Map(); for (let i = 0; i < p.n; i++) { const o = i * 24, big = Math.hypot(p.a[o], p.a[o + 4], p.a[o + 8]) + Math.hypot(p.a[o + 2], p.a[o + 6], p.a[o + 10]) > 12, x = p.a[o + 3], z = p.a[o + 11], h = z < -17 || Math.abs(x) > 24 ? CH * 2 : CH, k = big ? 'all' : Math.round(x / h) * h + ',' + Math.round(z / h) * h + ',' + h; let b = B.get(k); if (!b) B.set(k, b = []); b.push(i); } B.forEach((L, k) => { const a = new Float32Array(L.length * 24); L.forEach((i, j) => a.set(p.a.subarray(i * 24, i * 24 + 24), j * 24)); let c = M.get(k); if (!c) { const q = k === 'all' ? [0, 0, 0] : k.split(',').map(Number); M.set(k, c = { all: k === 'all', x: q[0], z: q[1], h: q[2], st: { parts: [] } }); } c.st.parts.push({ pass: p.pass, id: p.id, n: L.length, a, vbo: null, vao: null, gen: -1 }); }); });
  return [...M.values()];
};
SG.drawBoard = (C, cam) => {
  const e = cam.eye, a = cam.at, l = Math.hypot(a[0] - e[0], a[1] - e[1], a[2] - e[2]) || 1, f = [(a[0] - e[0]) / l, (a[1] - e[1]) / l, (a[2] - e[2]) / l], q = Math.hypot(f[0], f[2]) || 1, r = [-f[2] / q, f[0] / q], T = Math.tan(cam.fov * Math.PI / 360), H = T * R.w / R.h * (1 + Math.abs(cam.sx || 0));
  for (const c of C) { if (!c.all) { const x = c.x - e[0], y = 1.5 - e[1], z = c.z - e[2], d = x * f[0] + y * f[1] + z * f[2], s = Math.abs(x * r[0] + z * r[1]), k = c.h * .85; if (d < -k * .4 || s > (d + k * .5) * H + k) continue; } R.drawStatic(c.st); }
};
SG.freeBoard = C => C.forEach(c => R.freeStatic(c.st));
SG.kit = { slab, each, arrows, clear, tile, icon, gate, gateTxt, lay, scatter, mark, SPOTS };
})();
