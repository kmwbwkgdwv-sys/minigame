/* board.js — すごろくのマップの絵(地面・道・マス・飾り)と、宝箱やカラスなどの小物 */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX } = TW, SG = TW.SG, K = TW.Kit, O = K.O, at = R.at;
const N0 = { r: 0 }, GL = { g: .8 }, W = '#ffffff', TAU = Math.PI * 2;
/* マスの大きさ・道のはば */
const TS = SG.TS = 1.24, RW = 2.05;

/* ---------- 道 ---------- */
/* 2点の間に 板を1枚しく。w=はば h=厚み */
const slab = (a, b, w, h, col, o, dy = 0, name = 'box') => { const dx = b[0] - a[0], dy2 = b[1] - a[1], dz = b[2] - a[2], q = Math.hypot(dx, dz), l = Math.hypot(q, dy2); if (l < .01) return; R.save(); R.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + dy, (a[2] + b[2]) / 2); R.ry(Math.atan2(dx, dz)); R.rx(-Math.atan2(dy2, q)); at(name, 0, 0, 0, w, h, l + w * .12, col, o); R.restore(); };
/* 道すじ全体に f(点, つぎの点, つなぎ) */
const each = (bd, f, ok) => bd.L.forEach(l => { if (l.kind || (ok && !ok(l))) return; for (let i = 1; i < l.pts.length; i++) f(l.pts[i - 1], l.pts[i], l, i); });
/* 進む向きの やじるし */
const arrows = (bd, col, o, ok) => bd.L.forEach(l => { if (l.kind || (ok && !ok(l))) return; const A = bd.N[l.a], B = bd.N[l.b]; if (Math.hypot(A.x - B.x, A.z - B.z) < 3.1) return; const p = SG.along(l.pts, .46), q = SG.along(l.pts, .54); R.save(); R.move(p[0], p[1] + .075, p[2]); R.ry(Math.atan2(q[0] - p[0], q[2] - p[2])); R.rx(-Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2]))); at('chev', 0, 0, 0, .62, .04, .46, col, o); R.restore(); });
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
const LBL = { s: ['store', 1], K: ['crow', 1], i: ['gift', 1], v: ['VS'], d: ['fight', 1], o: ['oni', 1], c: ['？'], k: ['pig', 1] };
/* 絵で書く印(毎フレーム)。遠いものは省く */
const icon = (n, k, y, yw) => { const q = LBL[k]; if (!q) return; R.save(); R.move(n.x, n.y + y, n.z); if (yw) R.ry(yw); R.rx(-Math.PI / 2); R.decal(q[1] ? R.tex('tile-'+q[0],128,128,ctx=>TW.Art.draw(ctx,q[0],64,64,112)) : R.label(q[0], { c: W, o: '#2a2033', w: 128, h: 128, fs: q[0].length > 1 ? 70 : 104 }), 1.34 * TS, 1.34 * TS); R.restore(); };
const tile = (n, k, y0 = 0) => {
  const c = SG.SPACE[k].c; R.save(); R.move(n.x, n.y + y0, n.z); R.scl(TS, 1, TS); at('rcyls', 0, 0, 0, 1.13, .12, 1.13, '#fffaf0'); at('rcyls', 0, .04, 0, 1.0, .14, 1.0, c, GL); at('ring', 0, .186, 0, .92, 1, .92, R.mul(c, 1.3), N0); mark(k, .19); R.restore();
};
/* スタートの門・店・木・頂上の旗 */
const SPOTS = {
  S(n) { at('rcyl', n.x, n.y, n.z, 1.2, .14, 1.2, '#fffaf0'); at('rcyl', n.x, n.y + .04, n.z, 1.06, .14, 1.06, '#e5352d', { g: .5 }); at('ring', n.x, n.y + .186, n.z, .92, 1, .92, W, N0); R.save(); R.move(n.x, n.y + .19, n.z); R.ry(Math.atan2(n.tx, n.tz)); at('chev', 0, 0, .16, .8, .03, .62, W, N0); at('chev', 0, 0, -.26, .8, .03, .62, W, N0); R.restore(); },
  $(n) { at('rcyl', n.x, n.y, n.z, 1.2, .12, 1.2, '#fffaf0'); at('rcyl', n.x, n.y + .04, n.z, 1.06, .13, 1.06, '#35bdb8', { g: .5 }); at('rcyl', n.x, n.y + .06, n.z, .62, .16, .62, '#ffc21a', GL); at('rbox', n.x, n.y + .23, n.z, .16, .03, .5, '#b87a00', N0); },
  K(n) { at('rcyl', n.x, n.y, n.z, 1.2, .12, 1.2, '#fffaf0'); at('rcyl', n.x, n.y + .04, n.z, 1.06, .13, 1.06, '#ffc21a', { g: .4 }); },
  '^'(n) { at('rcyl', n.x, n.y, n.z, 1.35, .14, 1.35, '#fffaf0'); at('rcyl', n.x, n.y + .04, n.z, 1.18, .15, 1.18, '#ffc21a', { p: 13, c2: '#ffe38a', s: 10, g: .8 }); }
};
/* スタートの門。マスの奥に立てて、コマがかくれないようにする */
const gate = n => { R.save(); R.move(n.x, n.y, n.z - 1.7); R.scl(TS); for (const k of [-1, 1]) { at('rcyl', k * 1.5, 0, 0, .17, 2.5, .17, '#e5352d', { p: 18, c2: '#ffffff', s: 6 }); at('sphl', k * 1.5, 2.6, 0, .24, .24, .24, '#ffc21a', { g: 1 }); } at('rbox', 0, 2.42, 0, 3.0, .62, .18, '#2b2250'); R.restore(); };
const gateTxt = n => { R.save(); R.move(n.x, n.y + 3, n.z - 1.57); R.scl(TS); R.decal(R.label('スタート', { c: '#ffc21a', o: '', w: 384, h: 96, fs: 72 }), 2.5, .56); R.restore(); };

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
P.web = (n, col) => { R.save(); R.move(n.x, n.y + .21, n.z); at('disc',0,-.008,0,1.13,1,1.13,'#6330a8',{ns:true,a:.7});
  at('torul',0,.025,0,1.16,.46,1.16,col,{e:.24});
  for (let i = 0; i < 4; i++) { R.save(); R.ry(i * Math.PI / 4); at('box', 0, 0, 0, 2.5, .03, .06, W, N0); R.restore(); } for (const q of [.45, .85, 1.2]) at('torust', 0, .01, 0, q, .35, q, W, N0); at('sphl', .62, .12, -.3, .17, .14, .17, col, GL); for (const k of [-1, 1]) at('sphl', .62 + k * .07, .2, -.18, .03, .04, .02, '#2a2033', N0); R.restore(); };
P.toll = (n, col, e) => { R.save(); R.move(n.x + .92, n.y, n.z - .62); at('cyll', 0, 0, 0, .06, 1.15, .06, '#8a5a3c'); at('rbox', 0, 1.1, 0, .96, .62, .1, col);
  at('sphs',0,1.44,0,.1,.1,.1,'#ffcc38',GL);
  at('rbox',0,.54,0,.52,.32,.1,'#dc2741');
  at('box',0,.54,.06,.37,.087,.03,W,N0); at('rbox', 0, 1.1, .02, .8, .44, .1, W); R.save(); R.move(0, 1.1, .08); R.decal(R.label(e, { c: '#2a2033', w: 160, h: 96, fs: 62 }), .8, .46); R.restore(); R.restore(); };
/* サイコロ。sp=回っている間は1、n=出た目 */
P.dice = (x, y, z, n, col, sp, s = 1, seed = 0) => {
  /* sp=1:ころがる sp=2:こちらを向いたまま 目が 切りかわる(n が 今の目) */ const t = R.t; R.save(); R.move(x, y, z); if (sp === 2) { R.rx(-.42 + Math.sin(t * 5.1 + seed) * .1); R.ry(Math.sin(t * 3.7 + seed * 2) * .42); R.rz(Math.sin(t * 4.3 + seed) * .12); sp = 0; } else if (sp) { R.ry(t * 11 + seed); R.rx(t * 8.3 + seed * 2); } else { R.rx(-.62); R.rz(Math.sin(t * 2 + seed) * .04); } R.scl(s);
  const gold=col==='#b87a00', curse=col==='#7b3fc0', fast=col==='#e06a00';
  const base=gold?'#ffcc35':curse?'#5c2ba1':fast?'#ffead2':W;
  const print=gold?'#68240a':curse?'#fff8ae':fast?'#a6380c':col;
  at('rboxs', 0, 0, 0, .98, .98, .98, base, { g:gold?1:.78, r:.5, e:gold?.32:.12 });
  for(const i of [-1,1]) for(const j of [-1,1]) for(const h of [-1,1])
    at('sphs',.392*i,.392*j,.392*h,.073,.073,.073,gold?'#fff2b8':curse?'#d6adff':col,{e:.3,g:.7,ns:true});
  if(gold) R.glowL(.36,.42,.39,.45,'#fffac7',.55+.25*Math.sin(t*7+seed));
  const D = [[0, 0], [Math.PI / 2, 0], [Math.PI, 0], [-Math.PI / 2, 0], [0, -Math.PI / 2], [0, Math.PI / 2]], f = sp ? Math.floor(t * 17 + seed * 7) : 0; for (let i = 0; i < 6; i++) { if (!sp && (i === 2 || i === 5)) continue; const v = sp ? (f * 7 + i * 3) % 10 + 1 : i ? (n * 3 + i * 4) % 10 + 1 : n; R.save(); R.ry(D[i][0]); R.rx(D[i][1]); R.move(0, 0, .5); R.decal(R.label(String(v), { c: print, o: '', w: 128, h: 128, fs: v > 9 ? 88 : 104 }), .84, .84); R.restore(); } R.restore();
};

/* ================= マップごとの絵 =================
 *  st: 動かない絵(1回だけ作る)  dy: 動く絵(毎フレーム)  env: 空と光  lt: あかり[x,y,z,半径,色,強さ] */
const lay = (bd, o) => { /* 道とマスをまとめて */
  each(bd, (a, b) => { slab(a, b, o.w + .34, .1, o.rim, o.rimO, -.045); }, o.ok); each(bd, (a, b) => { slab(a, b, o.w, .12, o.c[0], { p: o.c[2], c2: o.c[1], s: o.c[3] }, -.02); }, o.ok); arrows(bd, o.ar || W, Object.assign({ r: 0, a: 1 }, o.arO || {}), o.ok);
  bd.N.forEach(n => { if (o.nk && !o.nk(n)) return; if (n.spot) { R.save(); R.move(n.x, n.y, n.z); R.scl(TS, 1, TS); SPOTS[n.k]({ x: 0, y: 0, z: 0, tx: n.tx, tz: n.tz }); R.restore(); } else tile(n, n.k); });
};
/* 道をよけて 飾りを散らす */
const TALL = { palm: 3.1, lolly: 2.5, cane: 2.3, snowpine: 2.4, toro: 1.9, cake: 1.6, snowman: 1.9, crystal: 1.2, barrel: .9, crate: .9 };
/* 道の点(すべり台などは のぞく) */
const PTS = bd => bd.pts || (bd.pts = bd.L.filter(l => !l.kind).flatMap(l => l.pts));
/* 背の高いものが、奥の道を歩くコマを かくしてしまう場所か(カメラは手前から見ている) */
const hides = (bd, x, z, h) => PTS(bd).some(p => Math.abs(p[0] - x) < 1.9 && z - p[2] > .2 && z - p[2] < (h - p[1]) * 1.95);
const inBox = (Q, x, z, r) => Q.some(q => Math.abs(q[0] - x) < q[2] + r && Math.abs(q[1] - z) < q[3] + r);
const scatter = (bd, seed, n, x, z0, z1, r, L, Q = bd.box || []) => { const g = U.rng(seed), put = []; for (let i = 0, c = 0; i < n * 14 && c < n; i++) { const px = g.range(-x, x), pz = g.range(z0, z1), q = L[c % L.length]; if (!clear(bd, px, pz, r + (q[3] || 0)) || inBox(Q, px, pz, .5 * q[1]) || hides(bd, px, pz, (TALL[q[4] || q[0]] || .8) * q[1]) || put.some(p => Math.hypot(p[0] - px, p[1] - pz) < p[2] + (q[3] || .6) + .5)) continue; put.push([px, pz, q[3] || .6]); (O[q[0]] || q[0])(px, pz, q[1] * g.range(.85, 1.15), c, q[2]); c++; } };
/* 道の奥がわに 家をならべて 町にする。道をふさぐ所・奥の道のコマが かくれる所には 建てない
 *  K=[{w:はば, d:おくゆき, h:高さ, n:数, f(x,z,番号,乱数), o:道からの すきま}]  z=[建ててよい z の はんい]  bd.box に 建てた場所を のこす(飾りが かさならないように) */
const blocks = (bd, seed, K, o = {}) => {
  const g = U.rng(seed), Q = bd.box || (bd.box = []), P0 = PTS(bd), z0 = o.z ? o.z[0] : -17, z1 = o.z ? o.z[1] : 19, X = o.x || 33; bd.N.forEach(n => { if (/^[$Kks]$/.test(n.k)) { const q = SG.side(bd, n); Q.push([q[0], q[1], 1.5, 1.2]); } });
  const ok = (x, z, k) => { const hw = k.w / 2, hd = k.d / 2; if (Q.some(q => Math.abs(q[0] - x) < q[2] + hw + .3 && Math.abs(q[1] - z) < q[3] + hd + .3)) return false; for (const p of P0) { const dx = Math.max(0, Math.abs(p[0] - x) - hw), dz = Math.max(0, Math.abs(p[2] - z) - hd); if (dx * dx + dz * dz < 3.5) return false; if (p[2] < z && dx < 1.1 && k.h > p[1] + .45 + .385 * (z - p[2])) return false; } return true; };
  for (const k of K) { const C = []; for (let r = 0; r < (k.r || 4); r++) for (let i = 0; i < P0.length; i += 2) C.push([g() + r * .6, P0[i], r]); C.sort((a, b) => a[0] - b[0]); let c = 0; for (const q of C) { if (c >= k.n) break; const p = q[1], x = p[0] + g.range(-.6, .6), z = p[2] - (1.95 + (k.o || 0) + k.d / 2 + q[2] * (k.d + 1.1) + g.range(0, .35)); if (z < (k.z0 || z0) || z > z1 || Math.abs(x) > X || !ok(x, z, k)) continue; Q.push([x, z, k.w / 2, k.d / 2]); k.f(x, z, c, g); c++; } }
};
/* n から R だけ離れた、道から いちばん遠い場所 */
const roomy = (bd, n, R) => { let b = null, bs = -1; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, x = n.x + Math.sin(a) * R, z = n.z + Math.cos(a) * R; let c = 99; for (const p of PTS(bd)) c = Math.min(c, Math.hypot(p[0] - x, p[2] - z)); if (c > bs) { bs = c; b = [x, z]; } } return b; };
/* 夜の あかりを 道ぞいに おく(近いものから 3つだけ 光る) */
const lamps = (cs, h, r, s) => { const o = []; let i = 0; for (const z of [15, 5, -5, -16]) for (const x of [-32, -19, -6, 7, 20, 32]) o.push([x + (i % 2) * 2, h, z, r, cs[i++ % cs.length], s]); return o; };
const LANT = ['#ffb347', '#ff6b52', '#ffd86b', '#ff8a5c'];
/* 場面の演出で つかう、大きな置き物の場所 */
const POS = SG.POS = { ship: [-4.6, -8.8], volcano: [0, -27.5], cannon: [22.6, -8.6], shrine: [.3, -27.8] };
const ART = SG.ART = {
  matsuri: {
    env: () => Object.assign({}, K.TH.matsuri.e, { sunK: .92, skyK: .76, gndK: .44, stars: 1 }),
    lt: lamps(['#ffa04a', '#ffb45c', '#ff8a4a'], 3.4, 11, .72),
    st(bd) {
      R.noShadow(1); at('plane', 0, -.03, 0, 240, 1, 240, '#4d4468', { p: 8, c2: '#413a5c' }); at('plane', 0, -.02, 0, 104, 1, 58, '#6d9068', { p: 3, c2: '#5a7c5c', s: .9 }); at('plane', -15.2, -.012, .2, 17.6, 1, 9.8, '#2f6fae', { p: 7, c2: '#4a94cf', s: 1.2 }); R.noShadow(0);
      for (let i = 0; i < 38; i++) { const a = i / 38 * TAU, x = -15.2 + Math.cos(a) * 9, z = .2 + Math.sin(a) * 5.05; if (clear(bd, x, z, 1.75)) Mo.rock(x, z, .72 + (i % 3) * .16, i % 2 ? '#9a93a8' : '#847d95', -.05, i); }
      lay(bd, { w: RW, rim: '#8a7c92', c: ['#d9c9bd', '#c4b2ab', 6, 1.5], ar: '#ffffff', arO: { a: .75 } });
      /* 太鼓橋の らんかん */ const br = n => n.ln === 'E' && n.x > -25 && n.x < -5.6; each(bd, (a, b, l) => { if (!br(bd.N[l.a]) || !br(bd.N[l.b])) return; const dx = b[0] - a[0], dz = b[2] - a[2], q = Math.hypot(dx, dz) || 1, ox = -dz / q * 1.55, oz = dx / q * 1.55; for (const k of [-1, 1]) { R.limb(a[0] + ox * k, .76, a[2] + oz * k, b[0] + ox * k, .76, b[2] + oz * k, .1, '#e23c2e'); R.limb(a[0] + ox * k, .38, a[2] + oz * k, b[0] + ox * k, .38, b[2] + oz * k, .07, '#e23c2e'); } });
      bd.N.forEach(n => { if (!br(n)) return; for (const k of [-1, 1]) { const x = n.x - n.tz * 1.55 * k, z = n.z + n.tx * 1.55 * k; at('rcyl', x, 0, z, .15, 1.1, .15, '#e23c2e'); at('sphl', x, 1.18, z, .18, .2, .18, '#ffc21a', GL); } });
      /* 石だんの鳥居と 神社 */ Mo.torii(-.85, -6.9, 1.36); Mo.torii(POS.shrine[0], -22.6, 1.62); R.save(); R.move(POS.shrine[0], 0, POS.shrine[1]); R.scl(1.42); at('rbox', 0, .3, 0, 9, .6, 5, '#a9a2b5', { p: 6, c2: '#958da3' }); at('rbox', 0, 1.7, -.4, 6, 2.4, 3.2, '#b5402c'); for (const k of [-1.5, -.5, .5, 1.5]) at('rcyl', k * 1.7, .6, 1.5, .17, 2.6, .17, '#e23c2e'); at('rbox', 0, 1.6, 1.25, 1.8, 2, .2, '#ffe9b0', { e: .55 }); for (const k of [-1, 1]) { R.save(); R.move(k * 2.2, 3.9, 0); R.rz(-k * .42); at('rbox', 0, 0, 0, 5.4, .34, 5.6, '#3f6a72', { p: 15, c2: '#355a62', s: 12 }); R.restore(); } at('rbox', 0, 4.95, 0, .7, .5, 5.9, '#2c4a52'); at('rbox', 0, 3.1, 1.6, 5.8, .24, .3, '#ffc21a'); R.restore();
      for (const k of [-1, 1]) for (const z of [-7.6, -11.2, -15.4]) O.toro(k * 3.1 - .4, z, 1);
      /* 太鼓やぐら */ bd.box = [[-15.2, .2, 9.3, 5.4], [9.4, -6, 2.6, 2.4], [-.5, -10.5, 3.4, 6], [.3, -25, 7.6, 4]]; /* 石だたみの広場 */ for (const [x, z, w, d] of [[-19, -10.4, 27, 7.6], [17.4, -9.4, 27, 12], [4, 5.4, 30, 5.2], [22, 5, 9, 4], [-6, 15.4, 32, 6.6], [16, 15, 18, 4.4]]) { R.noShadow(1); at('plane', x, -.016, z, w, 1, d, '#8d7f98', { p: 6, c2: '#7d708a', s: .9 }); R.noShadow(0); } R.save(); R.move(9.4, 0, -6); R.scl(1.42); for (const i of [-1, 1]) for (const j of [-1, 1]) at('rbox', i * 1.15, 1.3, j * 1.15, .2, 2.6, .2, '#a8693e'); at('rbox', 0, 1.15, 0, 2.7, .16, 2.7, '#d79a62', { p: 5, c2: '#c08a52', s: 2 }); for (const [i, j, a] of [[0, 1.3, 0], [1.3, 0, 1.57], [0, -1.3, 0], [-1.3, 0, 1.57]]) { R.save(); R.move(i, .55, j); R.ry(a); at('rbox', 0, 0, 0, 2.5, .95, .1, '#e5352d', { p: 2, c2: '#ffffff', s: 1.6 }); R.restore(); } Mo.taiko(0, 1.24, 0, 1.25, .3); at('pyr', 0, 2.6, 0, 2.6, 1.2, 2.6, '#e5352d'); at('sphl', 0, 3.9, 0, .2, .24, .2, '#ffc21a', GL); R.restore();
      for (const [x, z] of [[3.4, -5.4], [15.8, -6.6]]) { R.limb(x, 0, z, x, 4.6, z, .09, '#4b3a33', null, 'cyll'); Mo.lanternLine([x, 4.5, z], [9.4, 5.1, -4.6], 5, LANT, .5, .9); }
      /* 町: 道の奥に 町家と 屋台 */ const S = [['#ffc21a', '#e5352d'], ['#35bdb8', '#ffffff'], ['#e5352d', '#ffffff'], ['#2672ff', '#ffffff'], ['#ff7fb0', '#ffffff']], T = SG.Town; bd.gl = [];
      blocks(bd, 5, [{ w: 5.3, d: 4.6, h: 5.3, n: 7, f: (x, z, i, g) => T.machiya(x, z, 0, 4.5, 3.8, i) }, { w: 5.1, d: 4.6, h: 4.2, n: 12, f: (x, z, i, g) => T.machiya(x, z, 0, 4.3, 2.7, i + 3) },
        { w: 3.7, d: 2.6, h: 2.9, n: 36, r: 3, z0: -25.6, f: (x, z, i, g) => { bd.gl.push([x, 2.1, z + 1.1]); Mo.stall(x, z, g.range(-.08, .08), S[i % 5][0], S[i % 5][1], { w: 2.9, goods: w => { for (let q = 0; q < 4; q++) at('sphl', -w / 2 + .5 + q * .55, 1.3, .5, .19, .19, .19, ['#e5283c', '#ffc21a', '#ffffff', '#8fd8ff'][(q + i) % 4], GL); } }); } }]);
      /* 屋台の お客さん */ const cr = U.rng(6), CC = ['#5b7bd8', '#d86a8a', '#58b0a0', '#e0a04a', '#9a78d0']; bd.gl.forEach(([x, y, z], i) => { for (let k = 0; k < 2; k++) { const a = x + cr.range(-1.3, 1.3), b = z + .75 + cr() * .4; if (clear(bd, a, b, 1.5)) Mo.fan(a, 0, b, Math.PI + cr.range(-.5, .5), cr.int(10), CC[(i + k) % 5], 0); } });
      for (const z of [-22.8]) for (const k of [-1, 1]) { R.limb(k * 28, 0, z, k * 28, 6.4, z, .13, '#4b3a33', null, 'cyll'); R.limb(k * 7.6, 0, z, k * 7.6, 6.2, z, .13, '#4b3a33', null, 'cyll'); Mo.lanternLine([k * 28, 6.3, z], [k * 7.6, 6.1, z], 12, LANT, .8, 1.15); }
      for (const [x, z, s] of [[-39, -19, 2.3], [39.4, -19.6, 2.4], [-39.6, 14, 2.1], [40, 15, 2.2], [-10.6, -28.4, 1.9], [11.2, -28.6, 1.9], [-40, -2, 2], [40.2, -2, 2]]) Mo.pine(x, z, s, '#3a5a6b', '#5b4152');
      /* のぼり旗と 桜 */ const nob = (x, z, s, i) => { const c = ['#e5352d', '#2f5fa8', '#ffc21a', '#7a4fb0', '#2f8f7f'][i % 5]; at('cyll', x, 0, z, .05, 2.7 * s, .05, '#6b4a30'); at('box', x + .34 * s, 1.75 * s, z, .6 * s, 1.7 * s, .05, c, { p: 18, c2: W, s: 1.1 }); at('box', x + .3 * s, 2.64 * s, z, .7 * s, .05, .05, '#6b4a30'); };
      scatter(bd, 9, 96, 36, -17, 18, 2.05, [['toro', .9, 0, .4], [nob, 1, 0, .3, 'cane'], ['bush', .95, '#4a7a58', .6], [(x, z, s, i) => O.tree(x, z, s, i, '#ffaecb'), 1.05, 0, .7, 'cane'], [nob, .95, 0, .3, 'cane'], ['bush', .8, '#5b8a52', .5]]);
      gate(bd.N[bd.S]);
    },
    dy(bd, dt, g) { for (const q of bd.gl || []) if (Math.hypot(q[0] - g.cg.at[0], q[2] - g.cg.at[2]) < 16) R.glow(q[0], q[1], q[2], 3.8, '#ff9c3a', .3); g.fwT = (g.fwT === undefined ? 1 : g.fwT) - dt; if (g.fwT < 0 && !g.demo) { g.fwT = 2.4 + Math.random() * 3; FX.firework(g.cg.at[0] + U.rr(-20, 20), U.rr(12, 18), -36, U.pick(['#ff6b8a', '#ffd34d', '#6be0ff', '#9dff8a', '#c59bff']), 2.1, 24); } }
  }
};

/* 道にそって 小さな飾りを置く(島や雲の上など、地面が道のまわりにしか無いマップ用) */
const beside = (bd, seed, n, r0, r1, L, ok) => { const g = U.rng(seed), Q = bd.N.filter(q => !q.spot && (!ok || ok(q))), put = []; for (let i = 0, c = 0; i < n * 12 && c < n; i++) { const q = Q[g.int(Q.length)], a = g() * U.TAU, d = g.range(r0, r1), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d, o = L[c % L.length]; if (!clear(bd, x, z, r0 - .1) || inBox(bd.box || [], x, z, .4) || hides(bd, x, z, (TALL[o[0]] || .8) * o[1] + q.y) || put.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.5)) continue; put.push([x, z]); R.save(); R.move(0, q.y, 0); (O[o[0]] || o[0])(x, z, o[1] * g.range(.85, 1.15), c, o[2]); R.restore(); c++; } };
/* 道の下に じめんを敷く。f(点, はば) */
const under = (bd, f, ok) => bd.L.forEach(l => { if (l.kind || (ok && !ok(l))) return; for (let i = 0; i < l.pts.length; i += 2) f(l.pts[i], l); });

/* 店番・ブタ・カラスの足もと */
const foot = (bd, f) => bd.N.forEach(n => { if (!/^[$Kks]$/.test(n.k)) return; const q = SG.side(bd, n); f(q[0], n.y, q[1], n); });

ART.umi = {
  env: () => Object.assign({}, K.TH.beach.e, { sunK: 1.05 }),
  st(bd) {
    const low = l => bd.N[l.a].low || bd.N[l.b].low, br = l => bd.N[l.a].ln === 'B' && bd.N[l.b].ln === 'B' && bd.N[l.a].ix < 4, PI = /[GPW]/, pier = l => PI.test(bd.N[l.a].ln) || PI.test(bd.N[l.b].ln), wood = l => br(l) || pier(l), dry = l => !low(l) && !wood(l), T = SG.Town;
    /* 町のある島 [x,z,はば,おくゆき] */ const IS = [[-19.6, -7.6, 4.6, 3], [-12, -10.4, 5.6, 3.2], [1.6, -9.6, 4, 3], [21, -7.8, 6.6, 3.6], [-12.4, 14, 5, 2], [2.6, 15.8, 4.6, 1.7], [15.4, 13, 2.6, 1.3]]; bd.box = [[POS.ship[0], POS.ship[1], 4.6, 1.9]];
    R.noShadow(1); at('plane', 0, -2.4, 0, 260, 1, 260, '#1c86b8', { p: 8, c2: '#1a78aa' });
    under(bd, p => at('rcyls', p[0], -2.3, p[2], 5.4, 1.2, 5, '#5fd3da'), dry); under(bd, p => at('rcyls', p[0], -2.3, p[2], 3.8, 1.35, 3.6, '#7fe0dc'), low); for (const [x, z, a, b] of IS) at('rcyls', x, -2.3, z, a + 2.6, 1.2, b + 2.4, '#5fd3da'); R.noShadow(0);
    const g = U.rng(3), SA = { p: 8, c2: '#ecd294', s: 1.4 }; under(bd, p => { const r = 3 + g() * .9; at('rcyls', p[0] + g.range(-.3, .3), -1.6, p[2] + g.range(-.3, .3), r, 1.55, r * .95, '#f6e2ae', SA); }, dry); under(bd, p => at('rcyls', p[0], -1.6, p[2], 2.35 + g() * .4, .96, 2.3, '#dcc48c', { p: 8, c2: '#cfb47a', s: 1.4 }), low);
    /* 小島と 草むら */ for (const [x, z, a, b] of IS) { at('rcyls', x, -1.6, z, a, 1.52, b, '#f6e2ae', SA); at('dome', x, -.32, z, a * .86, .5, b * .84, '#7ccb5e', { p: 3, c2: '#68b84e', s: 1.4 }); } for (const [x, z, r] of [[-35, 14.4, 3.4], [-20.6, -19.6, 3], [4.2, -23.6, 6], [16.8, -23.4, 4.6], [35.4, 6, 4], [38, 16.6, 3.6], [-38, 1.6, 3.2]]) at('dome', x, -.35, z, r, .6, r * .8, '#7ccb5e', { p: 3, c2: '#68b84e', s: 1.4 });
    lay(bd, { w: 1.9, rim: '#d9b877', c: ['#fbeecb', '#eed9a4', 8, 1.6], ar: '#c98a3a', arO: { a: .85 }, ok: l => !wood(l), nk: () => true });
    /* つり橋と さんばし */ each(bd, (a, b, l) => { slab(a, b, 2.3, .13, '#b97b48', { p: 5, c2: '#a06436', s: 3 }, -.04); if (!br(l)) return; const dx = b[0] - a[0], dz = b[2] - a[2], q = Math.hypot(dx, dz) || 1, ox = -dz / q * 1.5, oz = dx / q * 1.5; for (const k of [-1, 1]) R.limb(a[0] + ox * k, .7, a[2] + oz * k, b[0] + ox * k, .7, b[2] + oz * k, .05, '#e9d9b0', N0, 'cyll'); }, wood); arrows(bd, W, { r: 0 }, wood);
    bd.N.forEach(n => { const B = n.ln === 'B' && n.ix < 5; if (!B && !PI.test(n.ln)) return; at('cyll', n.x, -2.2, n.z, .5, 2.2 + n.y, .5, '#8a5a3c'); at('rcyls', n.x, n.y - .14, n.z, 1.62, .14, 1.62, '#b97b48'); for (const k of [-1, 1]) at('cyll', n.x - n.tz * 1.52 * k, n.y - 1.9 * !B - .1, n.z + n.tx * 1.52 * k, .1, B ? 1.1 : 2.3, .1, '#8a5a3c'); });
    /* とりで */ R.save(); R.move(9.4, 0, -28); R.scl(1.4); for (const k of [-1, 1]) { at('cyl', k * 3.4, -.6, 0, 1.35, 4, 1.35, '#c9b79c', { p: 6, c2: '#b7a488', s: 1.4 }); at('cone', k * 3.4, 3.3, 0, 1.8, 1.9, 1.8, '#e5533d'); R.limb(k * 3.4, 5, 0, k * 3.4, 6.2, 0, .05, '#6b4a30', N0, 'cyll'); at('rbox', k * 3.4 + .5, 5.9, 0, .9, .5, .04, '#2a2033', N0); } at('rbox', 0, .8, 0, 6, 2.8, 1.6, '#d6c4a8', { p: 6, c2: '#c2af92', s: 1.4 }); for (let i = 0; i < 6; i++) at('rbox', -2.4 + i * .96, 2.45, 0, .56, .6, 1.7, '#d6c4a8'); at('cap', 0, -.2, .8, .9, 1.8, .12, '#4a3526', N0); R.restore(); at('dome', 9.4, -1.6, -28, 11, 1.9, 6, '#f0dca4', { p: 8, c2: '#e4cb8c' });
    /* 火山 */ at('cone', 52, -1.4, -42, 21, 18, 19, '#8a6a5c', { p: 8, c2: '#775a4e' }); at('rcyl', 52, 13, -42, 4.4, 1.1, 4.2, '#ff8a3a', { e: .8 });
    /* 海ぞく船 */ R.save(); R.move(POS.ship[0], -.55, POS.ship[1]); R.ry(.12); R.scl(1.22); at('rboxs', 0, .45, 0, 6.2, 1.2, 2.2, '#8a4f2c', { p: 5, c2: '#74401f', s: 2 }); at('rbox', 0, 1.05, 0, 6.4, .2, 2.3, '#c98a4a'); at('rboxs', -2.6, 1.35, 0, 1.5, .9, 2.1, '#9c5c34'); at('rboxs', 2.9, 1.25, 0, .9, .6, 1.7, '#9c5c34'); R.limb(3.1, 1.3, 0, 4.7, 2.1, 0, .09, '#6b3f22', null, 'cyll'); for (const [x, h] of [[-.9, 2.7], [1.3, 2.35]]) { R.limb(x, .9, 0, x, h + .6, 0, .1, '#6b3f22', null, 'cyll'); at('rboxs', x, h - .5, .12, .3, 1.05, 2, '#fff6e2'); R.limb(x, h + .1, -1.1, x, h + .1, 1.1, .06, '#6b3f22', N0, 'cyll'); } at('rbox', -.5, 3.15, 0, .85, .45, .04, '#2a2033', N0); at('sphl', -.5, 3.17, .03, .13, .13, .03, W, N0); for (let i = 0; i < 4; i++) at('sphl', -1.6 + i * 1.05, .62, 1.1, .2, .2, .08, '#ffcb3a', GL); R.restore();
    for (const [x, z, s] of [[-24, 5.6, 1.3], [8, 6, 1.5], [18.4, 4.4, 1.3], [-4.6, 5.4, 1.2], [14.6, -9.6, 1.4], [-2, 14.4, 1.1], [23, 13, 1.3], [-40, -12, 2.4], [40.4, -14, 2.8], [-17.6, 5, 1]]) if (clear(bd, x, z, 2.6)) Mo.rock(x, z, s, '#9aa3ad', -.95, x);
    bd.N.forEach(n => { if (n.h === 0) { const q = SG.side(bd, n); SG.cannon(q[0], n.y - .08, q[1], Math.atan2(n.x - q[0], n.z - q[1]) + 2.4, .95, 0); if (PI.test(n.ln)) at('rcyls', q[0], -.16, q[1], 1.2, .14, 1.2, '#b97b48'); (bd.box = bd.box || []).push([q[0], q[1], 1.1, 1.1]); } });
    /* 小島の家と ヤシの木 */ let c = 0; const H = [[-21.4, -7.8, 2.6], [-17.8, -7.4, 2.2], [-14.6, -10.8, 2.6], [-9.6, -10.4, 2.4], [1.6, -9.8, 2.7], [17.8, -8, 2.7], [21.6, -8.2, 2.9], [25, -7.6, 2.5]]; for (const [x, z, h] of H) if (!hides(bd, x, z, h + .6)) T.harbor(x, z, 0, 3, h, c++, .1); for (const [x, z, s] of [[-23.6, -6.6, 1], [-7.2, -9.4, 1.1], [4.6, -9, 1], [27, -6.6, 1.1], [-15, 14.4, .7], [-9.6, 13.8, .7], [0, 16, .6], [5.4, 15.7, .6]]) if (clear(bd, x, z, 1.7) && !hides(bd, x, z, 3.1 * s)) O.palm(x, z, s, x);
    /* 舟だまり */ for (const [x, z, a, k] of [[-18.6, 5.4, .3, 0], [1.4, 6.2, -.2, 1], [21.4, 4, .5, 2], [-7.4, 14.6, 1.2, 1], [9.6, 14, -.9, 0]]) if (clear(bd, x, z, 2.7)) { R.save(); R.move(x, -.62, z); R.ry(a); at('rboxs', 0, .1, 0, 2.7, .55, 1.15, ['#e8693e', '#fffaf0', '#2f7fae'][k], { p: 5, c2: W, s: .8 }); at('rbox', .2, .36, 0, .3, .1, 1.1, '#8a5a3c'); at('rbox', -.7, .36, 0, .3, .1, 1.1, '#8a5a3c'); R.restore(); }
    beside(bd, 8, 48, 2.2, 2.95, [['palm', .95, 0, 1], ['rock', .7, '#a9b0b8'], ['crate', .4], ['palm', 1.15, 0, 1], ['barrel', .38], ['bush', .6, '#63b84e', 1]], q => !q.low && q.ln !== 'B' && !PI.test(q.ln) && q.z < 22); for (const [x, z, s] of [[-36, 16.4, 1.8], [-22.6, -22, 1.7], [16.6, -25, 1.8], [22, -23.4, 1.6], [37, 7, 1.9], [38, 17, 1.6], [-39, 2.4, 1.6]]) O.palm(x, z, s, x);
    foot(bd, (x, y, z, n) => { if (PI.test(n.ln)) at('rcyls', x, y - .14, z, 1.4, .14, 1.4, '#b97b48'); else at('rcyls', x, -1.6, z, 1.5, 1.55 + y, 1.5, n.low ? '#dcc48c' : '#f6e2ae', { p: 8, c2: n.low ? '#cfb47a' : '#ecd294', s: 1.4 }); }); gate(bd.N[bd.S]);
  },
  dy(bd, dt, g, wide) { const to = g.B.bs.hi ? -.34 : -.98; g.sea = g.sea === undefined ? to : U.damp(g.sea, to, 1.6, dt); at('plane', 0, g.sea, 0, 260, 1, 260, '#2aa9d8', { p: 7, c2: '#52c8e8', s: .5, a: .74 }); if (g.B.bs.hi) for (const n of bd.N) if (n.low && !wide && Math.random() < dt * .5 && Math.hypot(n.x - g.cg.at[0], n.z - g.cg.at[2]) < 9) FX.add({ x: n.x, y: g.sea + .05, z: n.z, mesh: 'ring', s0: .2, s1: 1.3, sy: .01, col: W, life: 1.2, fade: 1, a: .6 }); }
};

ART.yuki = {
  /* 山のうら側を歩くときは、山にかくれないように 真上に近い所から見る */ pit: n => n.ln === 'B' && n.z < -10 && Math.abs(n.x) < 21 ? 62 : 0,
  env: () => Object.assign({}, K.TH.snow.e, { fog: [60, 130] }),
  st(bd) {
    const T0 = SG.Town, LK = [-23.4, -8.6], HI = bd.L.filter(l => bd.N[l.a].hill).flatMap(l => l.kind ? [] : l.pts), near = (x, z, r) => HI.some(p => Math.hypot(p[0] - x, p[2] - z) < r + p[1] * .3);
    R.noShadow(1); at('plane', 0, -.03, 0, 240, 1, 240, '#eaf3fd', { p: 8, c2: '#d6e6f7', s: .7 }); at('rcyls', LK[0], -.11, LK[1], 6.6, .1, 5.4, '#9fd2f2', { p: 4, c2: '#c4e6fa', s: .8, g: 1 }); R.noShadow(0);
    for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, x = LK[0] + Math.cos(a) * 6.7, z = LK[1] + Math.sin(a) * 5.5; if (clear(bd, x, z, 1.7)) at('sphl', x, 0, z, .85, .42, .72, W); }
    /* 山: 道の下に 雪の台を積みあげる */ const hill = l => bd.N[l.a].hill && bd.N[l.b].hill, g = U.rng(12); bd.L.forEach(l => { if (!hill(l)) return; for (const i of [0, 4]) { const p = l.pts[i], h = Math.max(.12, p[1] - .22); at('frus', p[0], -.08, p[2], 3.3, h, 3.3, i ? '#a9bbd4' : '#9fb2ce', { p: 8, c2: '#8ea3c2', s: 1.1 }); at('rcyls', p[0], h - .2, p[2], 2.42, .16, 2.38, W); if (h > 1.6) { at('frus', p[0] + g.range(-.4, .4), -.08, p[2] + g.range(-.3, .5), 4.2, h * .56, 4.2, '#a9bbd4', { p: 8, c2: '#93a8c6', s: 1.1 }); at('rcyls', p[0], h * .56 - .16, p[2] + .1, 3.12, .12, 3.12, W); } } });
    const T = bd.N.find(n => n.k === '^'); at('frus', T.x + .4, -.08, T.z - .4, 9, T.y * .7, 7.6, '#9fb2ce', { p: 8, c2: '#8ea3c2', s: 1.1 }); at('rcyls', T.x + .4, T.y * .7 - .2, T.z - .4, 6.5, .16, 5.5, W); at('frus', -2.6, -.08, -5.6, 6.4, 7.2, 4.6, '#a9bbd4', { p: 8, c2: '#93a8c6' }); at('rcyls', -2.6, 7, -5.6, 4.7, .16, 3.4, W); R.limb(T.x - 1.8, T.y, T.z - 1.2, T.x - 1.8, T.y + 3.2, T.z - 1.2, .08, '#8a5a3c', null, 'cyll'); at('rbox', T.x - 1, T.y + 2.75, T.z - 1.2, 1.5, .9, .05, '#e5352d', N0);
    lay(bd, { w: 1.95, rim: '#c4d8ee', c: ['#f7fbff', '#dbe9f7', 8, 1.2], ar: '#7fb8ee', arO: {} });
    /* スキーの すべり台 */ bd.L.forEach(l => { if (l.kind !== 'slide') return; for (let i = 1; i < l.pts.length; i++) { const a = l.pts[i - 1], b = l.pts[i]; slab(a, b, 3.3, .16, '#bfe4ff', { a: .42, g: 1.2 }, -.08); /* 氷のすべり台。うしろのコマが すけて見える */ const dx = b[0] - a[0], dz = b[2] - a[2], q = Math.hypot(dx, dz) || 1; for (const k of [-1, 1]) R.limb(a[0] - dz / q * 1.65 * k, a[1] + .06, a[2] + dx / q * 1.65 * k, b[0] - dz / q * 1.65 * k, b[1] + .06, b[2] + dx / q * 1.65 * k, .13, '#7fb8ee', null, 'cyll'); if (i % 3 === 0 && !bd.N.some(n => Math.hypot(n.x - a[0], n.z - a[2]) < 3.6)) { /* 柱。山道のそばには立てない(コマがかくれる) */ at('frus', a[0], -.08, a[2], .8, Math.max(.05, a[1] - .1), .8, '#c6d6ea'); } } });
    /* 温泉 */ const oz = bd.N.find(n => n.h === 1 && n.ln === 'B') || bd.N[0], q0 = roomy(bd, oz, 4.7), ox = q0[0], ozz = q0[1]; bd.spa = q0; at('rcyl', ox, -.02, ozz, 2.3, .2, 2, '#8fd8e0', { p: 7, c2: '#b8ecee', s: 1.6 }); for (let i = 0; i < 15; i++) { const a = i / 15 * TAU; Mo.rock(ox + Math.cos(a) * 2.4, ozz + Math.sin(a) * 2.1, .66, i % 2 ? '#8f8a9c' : '#a29cae', 0, i); }
    /* 村の家 */ const hut = (x, z, c, a, k = 1.25) => { R.save(); R.move(x, 0, z); R.ry(a); R.scl(k); at('rbox', 0, .75, 0, 2.3, 1.5, 1.8, c, { p: 5, c2: R.mul(c, .84), s: 2.4 }); for (const k of [-1, 1]) { R.save(); R.move(k * .72, 1.85, 0); R.rz(-k * .62); at('rboxs', 0, 0, 0, 1.75, .34, 2.3, W); R.restore(); } at('rbox', 0, .55, .92, .5, .9, .06, '#7a4a2c', N0); for (const k of [-1, 1]) at('rbox', k * .75, .85, .92, .42, .42, .06, '#ffd86b', { e: .7, r: 0 }); R.restore(); };
    bd.box = [[ox, ozz, 2.9, 2.5], [LK[0], LK[1], 6.6, 5.2], [1, -.4, 14, 9.4]]; HI.forEach((p, i) => { if (i % 3 === 0) bd.box.push([p[0], p[2], 2.6, 2.6]); });
    blocks(bd, 7, [{ w: 5.4, d: 4.6, h: 5.6, n: 4, f: (x, z, i) => T0.ryokan(x, z, 0, 4.6, 4, i) }, { w: 3.7, d: 3, h: 2.8, n: 16, f: (x, z, i, g) => hut(x, z, ['#c9764a', '#b5603c', '#a8683f'][i % 3], g.range(-.15, .15)) }], { z: [-18, 18.6] });
    scatter(bd, 21, 78, 38, -17.6, 18.4, 2.2, [['snowpine', 1.35, 0, .9], ['snowpine', 1.05, 0, .8], ['snowman', .9, 0, .8], ['snowpine', 1.6, 0, 1]].map(q => [(x, z, s, i, c) => { if (!near(x, z, 2.9) && Math.hypot(x - T.x, z - T.z) > 9 && !bd.L.some(l => l.kind === 'slide' && l.pts.some(p => Math.hypot(p[0] - x, p[2] - z) < 2.7))) O[q[0]](x, z, s, i, c); }, q[1], q[2], q[3], q[0]]));
    const r = U.rng(4); for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, x = Math.cos(a) * r.range(42, 50), z = Math.sin(a) * r.range(26, 32) - 3; if (z > 12 || Math.abs(x) < 39 || i % 2) continue; O.snowpine(x, z, r.range(1.8, 2.7)); } gate(bd.N[bd.S]);
  },
  dy(bd, dt, g, wide) { const c = g.cg.at; K.fall('snow', dt * (wide ? 2 : 1.3), 16, c[2] - 10, c[2] + 9, c[0]); const n = bd.spa; if (n && Math.random() < dt * 6) FX.add({ x: n[0] + U.rr(-1.5, 1.5), y: .4, z: n[1] + U.rr(-1.1, 1.1), vx: U.rr(-.2, .2), vy: U.rr(.7, 1.2), life: 2.2, s0: .5, s1: 1.4, col: W, k: 4, a: .4, rot: Math.random() * 6 }); }
};

ART.okashi = {
  env: () => Object.assign({}, K.TH.candy.e, { sunK: 1 }),
  st(bd) {
    R.noShadow(1); at('plane', 0, -.03, 0, 240, 1, 240, '#ffc9de', { p: 11, c2: '#ffb9d4', s: .45 }); at('plane', -18.6, -.02, 0, 33, 1, 38, '#fff0d2', { p: 1, c2: '#ffe6bc', s: .5 }); at('plane', 19, -.018, 0, 32, 1, 39, '#e6f7e4', { p: 1, c2: '#d6f0d6', s: .5 }); R.noShadow(0);
    const bl = l => bd.N[l.b].belt; lay(bd, { w: RW, rim: '#c98a4a', c: ['#f0c27e', '#e2ae62', 11, 1.7], ar: '#8a4a1c', arO: { a: .8 }, ok: l => !bl(l), nk: () => true });
    each(bd, (a, b) => { slab(a, b, 3.2, .14, '#8a4a78', null, -.05); }, bl); each(bd, (a, b) => { slab(a, b, 2.8, .16, '#ff9ac6', null, -.03); const dx = b[0] - a[0], dz = b[2] - a[2], q = Math.hypot(dx, dz) || 1; for (const k of [-1, 1]) R.limb(a[0] - dz / q * 1.56 * k, a[1] + .14, a[2] + dx / q * 1.56 * k, b[0] - dz / q * 1.56 * k, b[1] + .14, b[2] + dx / q * 1.56 * k, .15, W, { g: .8 }, 'cyll'); }, bl);
    /* 大きなケーキ */ const CK = [-17.2, -8.2], DN = [19.6, -5.2]; R.save(); R.move(CK[0], 0, CK[1]); R.scl(1.05); at('rcyl', 0, 0, 0, 4.2, .2, 3.9, W); at('rcyl', 0, .15, 0, 3.6, 1.5, 3.3, '#ffe9c4', { p: 18, c2: '#ff9ac0', s: 3 }); at('puff', 0, 1.35, 0, 3.75, .55, 3.45, W); at('rcyl', 0, 1.65, 0, 2.3, 1.2, 2.1, '#ffd0e0', { p: 18, c2: '#fff3da', s: 3 }); at('puff', 0, 2.6, 0, 2.4, .5, 2.2, W); for (let i = 0; i < 8; i++) { const a = i / 8 * U.TAU; at('drop', Math.cos(a) * 3, 2.05, Math.sin(a) * 2.75, .3, .26, .3, '#ff4a5e', GL); } for (let i = 0; i < 5; i++) { const a = i / 5 * U.TAU; at('cyll', Math.cos(a) * 1.3, 2.9, Math.sin(a) * 1.2, .09, .85, .09, ['#7ad9ff', '#ffd23f', '#9fe0a0'][i % 3], { p: 18, c2: W, s: 4 }); at('drop', Math.cos(a) * 1.3, 3.85, Math.sin(a) * 1.2, .1, .1, .1, '#ffb02e', { e: 1 }); } at('drop', 0, 3.3, 0, .55, .48, .55, '#ff4a5e', GL); R.restore();
    /* 大きなドーナツと マカロン */ R.save(); R.move(DN[0], 1.4, DN[1]); R.rx(.42); R.scl(1.4); at('torus', 0, 0, 0, 2.5, 2.6, 2.5, '#e8b06a', { r: .5 }); at('torus', 0, .22, 0, 2.5, 2.3, 2.5, '#ff8fc0', GL); for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 2.5 + ((i * 7) % 5 - 2) * .16; R.save(); R.move(Math.cos(a) * r, .92, Math.sin(a) * r); R.ry(a * 3); at('box', 0, 0, 0, .34, .1, .1, ['#ffffff', '#7ad9ff', '#ffd23f', '#9fe0a0'][i % 4], N0); R.restore(); } R.restore();
    const mac = (x, z, s, c) => { at('puff', x, 0, z, s, s * .55, s, c); at('rcyl', x, s * .42, z, s * .9, s * .26, s * .9, W); at('puff', x, s * .6, z, s, s * .55, s, c); }, MC = [[9.4, 12, 1.3, '#a8e0b0'], [12.6, 12.6, 1.1, '#ffb0cf'], [22.6, 11.6, 1.35, '#c9b0ff'], [-20.6, 5.6, 1.2, '#ffd28a'], [-9, 5.4, 1.1, '#a8d8ff'], [27.4, 10.6, 1.05, '#ffd28a']]; MC.forEach(q => mac(...q));
    /* チョコの火山 */ const [VX, VZ] = POS.volcano; at('cone', VX, -.2, VZ, 10, 10.2, 7.4, '#6b3a22', { p: 8, c2: '#5a2f1a' }); at('rcyl', VX, 7.2, VZ, 3, 1.1, 2.4, '#8a4a28', GL); at('rcyl', VX, 8.15, VZ, 2.4, .28, 1.9, '#4a2412', { g: 1 }); for (const [x, h] of [[-2.3, 5.3], [.6, 3.7], [2.9, 5.7]]) R.limb(VX + x * .6, 7.8, VZ + 1.9, VX + x * 1.5, h, VZ + 4 + Math.abs(x) * .1, .65, '#4a2412', { g: 1 });
    /* おかしの家 */ bd.box = [[CK[0], CK[1], 4.6, 4.2], [DN[0], DN[1], 5, 4]].concat(MC.map(q => [q[0], q[1], q[2], q[2]])); const T = SG.Town; blocks(bd, 11, [{ w: 5, d: 4.5, h: 5.2, n: 5, f: (x, z, i) => T.candy(x, z, 0, 4.1, 3.3, i) }, { w: 4.6, d: 4.4, h: 4.2, n: 8, f: (x, z, i) => T.candy(x, z, 0, 3.7, 2.4, i + 2) }, { w: 3.4, d: 2.6, h: 2.9, n: 10, f: (x, z, i, g) => Mo.stall(x, z, g.range(-.1, .1), ['#ff8fc0', '#8fd8ff', '#ffd23f'][i % 3], W, { w: 2.7, goods: w => { for (let q = 0; q < 4; q++) at('sphl', -w / 2 + .5 + q * .5, 1.3, .5, .2, .2, .2, ['#ff5a7a', '#ffd23f', '#9fe0a0', '#a986ff'][(q + i) % 4], GL); } }) }]);
    scatter(bd, 15, 92, 36, -17, 18, 2.15, [['lolly', 1.1, 0, .5], ['cane', 1, 0, .5], ['cake', .95, 0, .7], ['pudding', .9, 0, .7], ['lolly', 1.3, 0, .5]]);
    const r = U.rng(9); for (let i = 0; i < 38; i++) { const a = i / 38 * TAU, x = Math.cos(a) * r.range(41, 47), z = Math.sin(a) * r.range(26, 31) - 3; if (z > 12 || Math.abs(x) < 39 || i % 2) continue; O[['lolly', 'cane', 'cake'][i % 3]](x, z, r.range(2.3, 3.4), i); } gate(bd.N[bd.S]);
  },
  dy(bd, dt, g) { const r = g.B.bs.r > 0 ? 1 : -1; bd.L.forEach(l => { if (!bd.N[l.b].belt) return; for (let k = 0; k < 2; k++) { const u = ((R.t * .45 * r + k / 2) % 1 + 1) % 1, p = SG.along(l.pts, u), q = SG.along(l.pts, Math.min(1, u + .05)), q0 = SG.along(l.pts, Math.max(0, u - .05)); if (Math.abs(p[0] - g.cg.at[0]) > 24) continue; R.save(); R.move(p[0], p[1] + .07, p[2]); R.ry(Math.atan2(q[0] - q0[0], q[2] - q0[2]) + (r > 0 ? 0 : Math.PI)); at('chev', 0, 0, 0, 2, .02, 1, W, { a: .85 * Math.min(1, u * 6, (1 - u) * 6), r: 0, e: .3, ns: true }); R.restore(); } }); const [VX, VZ] = POS.volcano; if (Math.random() < dt * 1.5) FX.smoke(VX + U.rr(-1.2, 1.2), 8.7, VZ, 1, '#8a5a3c', 1.7); }
};

ART.uchu = {
  env: () => Object.assign({}, K.TH.space.e, { sunK: .95, skyK: .62 }),
  st(bd) {
    const M = l => bd.N[l.a].ln === 'M' && bd.N[l.b].ln === 'M', pl = (x, z, a, b) => { at('oct', x, -.9, z, a, .78, b, '#454c82', { p: 9, c2: '#3b4274', s: .7 }); at('torust', x, -.2, z, a * .93, .5, b * .93, '#4be0ff', { e: .9, r: 0 }); }; under(bd, p => { at('oct', p[0], -.75, p[2], 2.6, .68, 2.6, '#454c82', { p: 9, c2: '#3b4274', s: .7 }); }); bd.N.forEach(n => at('oct', n.x, -.9, n.z, 3, .8, 3, '#343a68', { p: 9, c2: '#2c3158', s: .7 }));
    each(bd, (a, b, l) => { const dx = b[0] - a[0], dz = b[2] - a[2], q = Math.hypot(dx, dz) || 1, c = M(l) ? '#ff6a8a' : '#4be0ff'; for (const k of [-1, 1]) R.limb(a[0] - dz / q * 1.72 * k, .03, a[2] + dx / q * 1.72 * k, b[0] - dz / q * 1.72 * k, .03, b[2] + dx / q * 1.72 * k, .07, c, { e: 1, r: 0 }, 'cyll'); });
    lay(bd, { w: RW, rim: '#2a2f58', c: ['#8a94cc', '#7a84bc', 9, 1], ar: '#bff4ff', arO: { e: .8 } });
    /* ワープゲート */ bd.N.forEach(n => { if (!n.warp) return; R.save(); R.move(n.x, 0, n.z - 1.8); R.rx(1.57); at('torus', 0, 0, -1.6, 1.4, .8, 1.4, '#6a74c0', { g: 1 }); at('torust', 0, .14, -1.6, 1.4, 1.1, 1.4, '#7ae0ff', { e: 1.2, r: 0 }); R.restore(); });
    /* ロケット */ R.save(); R.move(12.6, -.6, -27.6); R.scl(1.55); at('oct', 0, -.6, 0, 3.4, .7, 3.2, '#454c82'); at('rcyl', 0, .8, 0, 1.1, 4.2, 1.1, W, { g: .8 }); at('rcyl', 0, 2.2, 0, 1.13, .7, 1.13, '#e5352d', GL); at('dome', 0, 4.9, 0, 1.08, 2, 1.08, '#e5352d', GL); at('sph', 0, 3.7, 1.0, .42, .42, .2, '#7ae0ff', { g: 1, e: .4 }); for (let i = 0; i < 4; i++) { R.save(); R.ry(i * 1.57 + .78); at('wedge', 0, .3, 1.25, .2, 1.7, .9, '#e5352d'); R.restore(); } at('frus', 0, .9, 0, .8, -.7, .8, '#3a3f60'); R.restore();
    /* アンテナ・月・星 */ R.save(); R.move(-37, -.4, -17); R.scl(1.6); at('frus', 0, 0, 0, .8, 2.2, .8, '#6a74b0'); R.move(0, 2.8, 0); R.rx(-.9); R.rz(-.3); at('dome', 0, .9, 0, 1.7, -.9, 1.7, '#dfe6ff', { g: .6 }); R.limb(0, .1, 0, 0, 1.5, 0, .07, '#ffc21a', N0, 'cyll'); at('sphl', 0, 1.5, 0, .2, .2, .2, '#ff5a6e', { e: 1 }); R.restore();
    at('sph', 48, 2, -40, 10, 10, 10, '#ffd9a0', { p: 8, c2: '#f2bd7a', s: .4 }); R.save(); R.move(48, 2, -40); R.rz(.42); R.rx(.2); at('torust', 0, 0, 0, 15.6, 3.4, 15.6, '#ffe9b8', { e: .3 }); R.restore(); at('sph', -50, 8, -52, 8, 8, 8, '#7fd0ff', { p: 4, c2: '#4a8fe0', s: .4 }); at('sph', 37.6, -1.8, 16.8, 4.6, 4, 4.6, '#e4e2ee', { p: 8, c2: '#cfcddf' }); for (const [x, y, z, s] of [[36.8, 2, 17.4, .9], [39.2, 1.4, 16, .6], [35.6, .9, 19, .6]]) at('torust', x, y, z, s, .5, s, '#bdbbd0');
    /* まん中の砲台 */ const CN = POS.cannon; R.save(); R.move(CN[0], -.4, CN[1]); R.scl(1.45); at('oct', 0, -.5, 0, 1.9, .6, 1.9, '#454c82'); at('frus', 0, 0, 0, 1, 1.5, 1, '#5a62a0'); R.move(0, 1.9, 0); R.ry(-1.9); R.rx(1.2); at('rcyl', 0, -1, 0, .62, 2.6, .62, '#c9d2ff', { g: 1 }); at('torust', 0, 1.6, 0, .66, 1.2, .66, '#ff5a7a', { e: 1 }); R.restore();
    /* 道のあいだの 小さな町(うかぶ島の上) */ bd.box = [[CN[0], CN[1], 3, 3]]; const T = SG.Town, col = ['#5a7cff', '#ff7ab8', '#ffd27a', '#7ae0ff', '#a8ffcf'];
    const dome = (x, z, i) => { pl(x, z, 2.3, 2); at('rcyl', x, -.14, z, 1.7, .5, 1.5, '#8f9ad0', { g: .5 }); at('dome', x, .3, z, 1.5, 1.5, 1.35, col[i % 5], { a: .5, g: 1, e: .3 }); at('sphl', x - .4, .6, z + .1, .34, .42, .34, '#8fe0a0'); at('sphl', x + .4, .6, z - .1, .4, .5, .4, '#5fc48a'); at('cyll', x + 1.3, 0, z + 1, .05, 1.7, .05, '#c9d2ff', N0); at('sphl', x + 1.3, 1.8, z + 1, .13, .13, .13, '#ff5a6e', { e: 1.2 }); };
    blocks(bd, 13, [{ w: 6, d: 4.4, h: 5, n: 5, o: .7, f: (x, z, i, g) => { pl(x, z, 3.6, 2.5); T.tower(x - 1.4, z - .2, 2.1, 2, 3.1 + g() * .5, i, -.14); T.tower(x + 1.2, z + .1, 1.7, 1.8, 2.2 + g() * .4, i + 1, -.14); } }, { w: 4.8, d: 3.8, h: 3.4, n: 7, o: .6, f: (x, z, i, g) => { pl(x, z, 2.8, 2.2); T.tower(x - .7, z, 1.8, 1.8, 1.9 + g() * .4, i * 3 + 1, -.14); at('rbox', x + 1, .35, z + .4, 1.1, .9, 1.1, col[i % 5], { e: .4 }); } }, { w: 4.2, d: 3.4, h: 2.1, n: 12, o: .4, f: dome }]);
    const g = U.rng(31); for (let i = 0; i < 40; i++) { const a = g() * TAU, r = g.range(40, 62), x = Math.cos(a) * r, z = Math.sin(a) * r * .8 - 6; if (z > 12) continue; Mo.rock(x, z, g.range(.9, 2.4), ['#6a6890', '#5a5880', '#7a78a0'][i % 3], g.range(-5, 3), i); } beside(bd, 5, 26, 2.02, 2.36, [['crystal', .6, '#7ad9ff'], ['crystal', .5, '#d58bff'], ['crystal', .55, '#ffd86b']], q => q.z < 22); foot(bd, (x, y, z) => { at('oct', x, y - .75, z, 1.5, .72, 1.5, '#454c82', { p: 9, c2: '#3b4274', s: .7 }); }); gate(bd.N[bd.S]);
  },
  dy(bd, dt, g, wide) { for (let i = 0; i < 90; i++) { const a = i * 2.39996, r = 3.2 * Math.sqrt(i) + 4; R.sprite(Math.cos(a) * r + g.cg.at[0] * .72, -9 - (i % 7) * 2, Math.sin(a) * r * .8 + g.cg.at[2] * .72 - 4, .16 + (i % 5) * .07, i % 6 ? '#dfe8ff' : '#ffd8f4', .55 + .45 * Math.sin(R.t * 1.6 + i * 1.9), 0, 0, 1); } bd.N.forEach(n => { if (!n.warp) return; const y = 1.6; R.save(); R.move(n.x, y, n.z - 1.8); R.rx(1.57); R.ry(R.t * 2); at('disc', 0, 0, 0, 1.28, 1, 1.28, '#7a5cff', { a: .5, e: .8, r: 0 }); for (let i = 0; i < 3; i++) { R.ry(2.09); at('chev', .6, .02, 0, .6, .02, .6, '#bff4ff', { a: .8, e: 1, r: 0 }); } R.restore(); R.glow(n.x, y, n.z - 1.7, 3.6, '#8a7aff', .5); });
    const c = g.B.bs.cd, col = c < 2 ? '#ff5a5a' : c < 4 ? '#ffc21a' : '#7ae0ff', CN = POS.cannon; R.save(); R.move(CN[0], 5.6 + Math.sin(R.t * 2) * .12, CN[1]); R.ry(g.yaw || 0); R.decal(R.label(String(c), { c: col, o: '#14102e', w: 128, h: 128, fs: 104 }), 2.7, 2.7); R.restore(); R.glow(CN[0], 5.6, CN[1] - .1, 4.2, col, .4 + .3 * Math.sin(R.t * 5)); if (SG.ufo) SG.ufo(-22 + Math.sin(R.t * .4) * 4, 6.4 + Math.sin(R.t * 1.1) * .5, -26 + Math.cos(R.t * .5) * 2, .95, 0, 1); }
};
SG.ufo = (x, y, z, k, i = 0, dark = 0) => { R.save(); R.move(x, y, z); R.scl(k); R.ry(R.t * 1.5 + i); at('sph', 0, .32, 0, .85, .72, .85, '#9ff0ff', { a: .55, g: 1, e: .3 }); Mo.head && at('sphl', 0, .42, 0, .34, .36, .34, '#8fe06a', N0); for (const q of [-1, 1]) at('sphl', q * .13, .5, .28, .08, .11, .05, '#2a2033', N0); at('sph', 0, 0, 0, 1.7, .42, 1.7, '#c9d2ff', { g: 1 }); at('torust', 0, -.02, 0, 1.68, 1.1, 1.68, '#ff7ab8', { g: .8 }); for (let q = 0; q < 6; q++) { const a = q / 6 * U.TAU; at('sphl', Math.cos(a) * 1.25, -.24, Math.sin(a) * 1.25, .14, .1, .14, (q + Math.floor(R.t * 6)) % 2 ? '#ffe14a' : '#ff5a7a', { e: 1, r: 0 }); } R.restore(); if (!dark) at('cone', x, y - 7.4 * k, z, 1.5 * k, 7.2 * k, 1.5 * k, '#fff6a0', { a: .3, e: 1, r: 0 }); };

/* マップを 1枚の絵にまとめる */
const CH = 15;
SG.build = bd => {
  R.lite = true; const all = R.makeStatic(() => { (ART[bd.d.id] || ART.matsuri).st(bd); if (SG.South && SG.South[bd.d.id]) SG.South[bd.d.id](bd); R.noShadow(1); const b = SG.BACK[bd.d.id]; if (b) { R.save(); R.move(0, 0, SG.DZ); b.st(bd); R.restore(); } }), M = new Map(); R.lite = false;
  /* 場所ごとに分けておいて、カメラに映る所だけ描く */
  all.parts.forEach(p => { const B = new Map(); for (let i = 0; i < p.n; i++) { const o = i * 24, big = Math.hypot(p.a[o], p.a[o + 4], p.a[o + 8]) + Math.hypot(p.a[o + 2], p.a[o + 6], p.a[o + 10]) > 12, x = p.a[o + 3], z = p.a[o + 11], h = z < -26 || Math.abs(x) > 42 ? CH * 2 : CH, k = big ? 'all' : Math.round(x / h) * h + ',' + Math.round(z / h) * h + ',' + h; let b = B.get(k); if (!b) B.set(k, b = []); b.push(i); } B.forEach((L, k) => { /* 大きい物から ならべる。遠くでは はじめの nl 個だけ かく */ const sz = i => { const o = i * 24, v = p.a; return Math.max(Math.hypot(v[o], v[o + 4], v[o + 8]), Math.hypot(v[o + 1], v[o + 5], v[o + 9]), Math.hypot(v[o + 2], v[o + 6], v[o + 10])); }; let nl; if (p.pass < 2) { const Z = new Map(L.map(i => [i, sz(i)])); L.sort((x, y) => Z.get(y) - Z.get(x)); nl = L.filter(i => Z.get(i) >= .4).length; } const a = new Float32Array(L.length * 24); L.forEach((i, j) => a.set(p.a.subarray(i * 24, i * 24 + 24), j * 24)); let c = M.get(k); if (!c) { const q = k === 'all' ? [0, 0, 0] : k.split(',').map(Number); M.set(k, c = { all: k === 'all', x: q[0], z: q[1], h: q[2], st: { parts: [] } }); } c.st.parts.push({ pass: p.pass, id: p.id, n: L.length, nl, a, vbo: null, vao: null, gen: -1 }); }); });
  return [...M.values()];
};
SG.drawBoard = (C, cam, sh, wide) => {
  const e = cam.eye, a = cam.at, l = Math.hypot(a[0] - e[0], a[1] - e[1], a[2] - e[2]) || 1, f = [(a[0] - e[0]) / l, (a[1] - e[1]) / l, (a[2] - e[2]) / l], q = Math.hypot(f[0], f[2]) || 1, r = [-f[2] / q, f[0] / q], T = Math.tan(cam.fov * Math.PI / 360), H = T * R.w / R.h * (1 + Math.abs(cam.sx || 0));
  for (const c of C) { let far = 0; if (!c.all) { const x = c.x - e[0], y = 1.5 - e[1], z = c.z - e[2], d = x * f[0] + y * f[1] + z * f[2], s = Math.abs(x * r[0] + z * r[1]), k = c.h * .85; if (d < -k * .4 || s > (d + k * .5) * H + k) continue; if (!wide && d > 38) far = 1; } R.drawStatic(c.st, !c.all && sh && Math.max(Math.abs(c.x - sh[0]), Math.abs(c.z - sh[2])) > sh[3] + c.h * .5 + 5, far); }
};
SG.freeBoard = C => C.forEach(c => R.freeStatic(c.st));
SG.kit = { slab, each, arrows, clear, tile, icon, gate, gateTxt, lay, scatter, blocks, hides, mark, SPOTS, beside, under, foot, inBox, roomy };
})();
