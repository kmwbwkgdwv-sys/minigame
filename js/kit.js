/* kit.js — マップを組み立てる部品
 *   K.TH    テーマ(空・光・地面・まわりの飾り)
 *   K.stage 平らな広場を1枚つくる(地面・さく・飾り・障害物)
 *   K.O     障害物の形。{k:'crate',x,z,w,d} や {k:'rock',x,z,r} と書くだけで、当たり判定と絵がそろう
 *   K.Grid  文字で書いた迷路(部屋)と、CPUの道さがし
 */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo } = TW;
const K = TW.Kit = {}; const at = R.at, N0 = { r: 0 };
const E = o => Object.assign({ sun: [.45, .8, .4], sunC: '#fff3d6', sunK: 1.0, sky: '#a6cdf7', skyK: .55, gnd: '#9cc060', gndK: .4, fog: [42, 95], fogC: '#cfeaf8', top: '#4f9fe8', mid: '#d8f0fb', bot: '#93c77c', clouds: .8, stars: 0, aurora: 0, disc: 0 }, o);

/* ---------- 飾りと障害物の形(足もとの中心が x,z) ---------- */
const O = K.O = {
  tree(x, z, s, i = 0, c = '#58b368') { R.limb(x, 0, z, x + .06 * s, 1.15 * s, z, .15 * s, '#8a5a3c', null, 'cyll'); for (let k = 0; k < 4; k++) { const a = k * 2.1 + i, q = k ? .42 : 0; at('sphl', x + Math.cos(a) * q * s, (1.5 + (k % 3) * .26) * s, z + Math.sin(a) * q * s, (.66 - (k % 2) * .1) * s, .58 * s, .62 * s, R.mul(c, .88 + (k % 3) * .1)); } },
  pine(x, z, s, i = 0, c = '#2f7f56') { Mo.pine(x, z, s * .92, c); },
  snowpine(x, z, s) { at('cyll', x, 0, z, .15 * s, .6 * s, .15 * s, '#7a5540'); for (let i = 0; i < 3; i++) { const y = (.4 + i * .58) * s, q = (.92 - i * .22) * s; at('rcone', x, y, z, q, 1.05 * s, q, R.mul('#3f8f74', .9 + i * .1)); at('rcone', x, y + .42 * s, z, q * .64, .66 * s, q * .64, '#ffffff'); } },
  palm(x, z, s, i = 0) { let p = [x, 0, z]; for (let k = 1; k <= 5; k++) { const q = [x + Math.sin(i + 1) * k * k * .035 * s, k * .52 * s, z]; R.limb(p[0], p[1], p[2], q[0], q[1], q[2], (.16 - k * .012) * s, k % 2 ? '#b98a5a' : '#a67748', null, 'cyll'); p = q; } for (let k = 0; k < 7; k++) { const a = k * .9 + i, dx = Math.cos(a), dz = Math.sin(a); R.limb(p[0], p[1], p[2], p[0] + dx * .75 * s, p[1] + .22 * s, p[2] + dz * .75 * s, .07 * s, '#3fae5f', null, 'cap'); R.limb(p[0] + dx * .7 * s, p[1] + .22 * s, p[2] + dz * .7 * s, p[0] + dx * 1.35 * s, p[1] - .28 * s, p[2] + dz * 1.35 * s, .085 * s, '#58c172', null, 'cap'); } for (let k = 0; k < 3; k++) at('sphl', p[0] + Math.cos(k * 2.1) * .16 * s, p[1] - .1 * s, p[2] + Math.sin(k * 2.1) * .16 * s, .13 * s, .13 * s, .13 * s, '#7a4a2c'); },
  cactus(x, z, s) { at('cap', x, 0, z, .3 * s, 1.7 * s, .3 * s, '#4f9e58', { p: 13, c2: '#468f50', s: 9 }); for (const k of [-1, 1]) { R.limb(x + k * .22 * s, .75 * s, z, x + k * .62 * s, .8 * s, z, .15 * s, '#4f9e58'); at('cap', x + k * .64 * s, (.62 + (k > 0 ? .1 : 0)) * s, z, .16 * s, .7 * s, .16 * s, '#5aae63'); } at('sphl', x, 1.72 * s, z, .13 * s, .1 * s, .13 * s, '#ff7fa8'); },
  bamboo(x, z, s, i = 0) { for (let k = 0; k < 5; k++) { const a = k * 1.3 + i, dx = Math.cos(a) * .3 * s, dz = Math.sin(a) * .3 * s, h = (2.6 + (k % 3) * .6) * s; at('cyll', x + dx, 0, z + dz, .085 * s, h, .085 * s, k % 2 ? '#6fbf5a' : '#5aa84a', { p: 18, c2: '#8bd070', s: 7 }); for (let j = 0; j < 3; j++) { const b = a + j * 2; R.limb(x + dx, h * (.55 + j * .16), z + dz, x + dx + Math.cos(b) * .5 * s, h * (.55 + j * .16) + .1 * s, z + dz + Math.sin(b) * .5 * s, .075 * s, '#8fdc74', N0, 'pyr'); } } },
  rock(x, z, s, i = 0, c = '#8d93a3') { Mo.rock(x, z, s, c, 0, i * 1.7); },
  crystal(x, z, s, i = 0, c = '#7ad9ff') { for (let k = 0; k < 4; k++) { const a = k * 1.7 + i, h = (1.5 - k * .28) * s; R.save(); R.move(x + Math.cos(a) * .2 * s * (k ? 1 : 0), 0, z + Math.sin(a) * .2 * s * (k ? 1 : 0)); R.rz(Math.cos(a) * -.3 * (k ? 1 : 0)); R.rx(Math.sin(a) * .3 * (k ? 1 : 0)); at('hex', 0, 0, 0, .2 * s, h * .7, .2 * s, c, { e: .45, g: 1 }); at('pyr', 0, h * .7, 0, .33 * s, h * .3, .33 * s, c, { e: .6, g: 1 }); R.restore(); } },
  crate(x, z, s, i = 0, c = '#c98d52') { Mo.crate(x, 0, z, s * 2, (i % 3 - 1) * .05, c); },
  barrel(x, z, s, i = 0, c = '#b5703e') { at('rcyl', x, 0, z, s, s * 1.9, s, c, { p: 13, c2: R.mul(c, .85), s: 14 }); for (const y of [.35, 1.35]) at('torust', x, y * s, z, s * 1.02, s * .7, s * 1.02, '#5b5264'); },
  hay(x, z, s) { at('rcyl', x, 0, z, s, 1.0, s, '#e8c25f', { p: 18, c2: '#d9ad48', s: 9 }); },
  stump(x, z, s) { at('cyll', x, 0, z, s * .85, .5, s * .85, '#9a6a42'); at('disc', x, .51, z, s * .82, 1, s * .82, '#e9c79a'); at('torust', x, .5, z, s * .46, .1, s * .46, '#b98a5c'); },
  snowman(x, z, s) { at('sphl', x, .5 * s, z, .62 * s, .56 * s, .6 * s, '#ffffff'); at('sphl', x, 1.32 * s, z, .44 * s, .42 * s, .42 * s, '#ffffff'); R.save(); R.move(x, 1.3 * s, z + .4 * s); R.rx(1.57); at('rcone', 0, 0, 0, .07 * s, .3 * s, .07 * s, '#ff8a2e'); R.restore(); for (const k of [-1, 1]) { at('sphl', x + k * .15 * s, 1.42 * s, z + .38 * s, .05 * s, .06 * s, .04 * s, '#2a2033'); R.limb(x + k * .5 * s, .85 * s, z, x + k * .95 * s, 1.15 * s, z, .035 * s, '#7a5540', null, 'cyll'); } at('cyll', x, 1.66 * s, z, .34 * s, .34 * s, .34 * s, '#e5352d'); at('torust', x, .98 * s, z, .42 * s, .6 * s, .4 * s, '#2f8bff'); },
  pillar(x, z, s, i = 0, c = '#efe6d8') { at('rcyl', x, 0, z, s * 1.2, .3, s * 1.2, R.mul(c, .9)); at('cyl', x, .25, z, s * .92, 2.3, s * .92, c, { p: 13, c2: R.mul(c, .88), s: 12 }); at('rcyl', x, 2.5, z, s * 1.2, .28, s * 1.2, R.mul(c, .95)); },
  toro(x, z, s) { at('frus4', x, 0, z, .55 * s, .45 * s, .55 * s, '#a9a2b5'); at('cyll', x, .4 * s, z, .2 * s, .9 * s, .2 * s, '#a9a2b5'); at('rbox', x, 1.55 * s, z, .72 * s, .62 * s, .72 * s, '#ffcf7a', { e: .9 }); at('pyr', x, 1.86 * s, z, .85 * s, .5 * s, .85 * s, '#8d86a0'); },
  taiko(x, z, s) { Mo.taiko(x, 0, z, s * 2, .3); },
  lolly(x, z, s, i = 0) { R.limb(x, 0, z, x, 1.4 * s, z, .07 * s, '#ffffff', N0, 'cyll'); R.save(); R.move(x, 1.9 * s, z); R.rx(1.57); at('rcyl', 0, -.12 * s, 0, .62 * s, .24 * s, .62 * s, ['#ff6fa5', '#6fc7ff', '#ffd23f', '#a986ff'][i % 4], { p: 13, c2: '#ffffff', s: 5, g: .8 }); R.restore(); },
  cane(x, z, s) { let p = [x, 0, z]; for (let k = 1; k <= 9; k++) { const q = k <= 5 ? [x, k * .36 * s, z] : [x + (1 - Math.cos((k - 5) / 4 * Math.PI)) * .32 * s, (1.8 + Math.sin((k - 5) / 4 * Math.PI) * .42) * s, z]; R.limb(p[0], p[1], p[2], q[0], q[1], q[2], .13 * s, k % 2 ? '#ffffff' : '#e5352d', { g: .6 }, 'cyll'); p = q; } },
  cake(x, z, s, i = 0) { at('frus', x, .75 * s, z, .7 * s, -.75 * s, .7 * s, '#e9a13f', { p: 13, c2: '#d08a2e', s: 14 }); at('puff', x, .62 * s, z, .72 * s, .75 * s, .72 * s, ['#ff9ac0', '#fff1c9', '#9fe0d0'][i % 3]); at('sphl', x, 1.5 * s, z, .16 * s, .16 * s, .16 * s, '#e5283c', { g: 1 }); },
  parasol(x, z, s, i = 0) { R.limb(x, 0, z, x, 2.1 * s, z, .05 * s, '#ffffff', N0, 'cyll'); at('cone', x, 1.75 * s, z, 1.3 * s, .6 * s, 1.3 * s, ['#e5352d', '#2f8bff', '#ffc21a'][i % 3], { p: 13, c2: '#ffffff', s: 5 }); },
  stall(x, z, s, i = 0) { const c = [['#ffc21a', '#e5352d'], ['#35bdb8', '#ffffff'], ['#e5352d', '#ffffff'], ['#2672ff', '#ffffff'], ['#ff7fb0', '#ffffff']][i % 5]; Mo.stall(x, z, x < -4 ? 1.1 : x > 4 ? -1.1 : 0, c[0], c[1]); },
  igloo(x, z, s) { at('dome', x, 0, z, 1.2 * s, 1.1 * s, 1.2 * s, '#ffffff', { p: 6, c2: '#e2f0fb', s: 2.2 }); at('dome', x, 0, z + 1.0 * s, .55 * s, .62 * s, .6 * s, '#eaf5ff'); at('disc', x, .3 * s, z + 1.5 * s, .001, 1, .001, '#24507a'); },
  planet(x, z, s, i = 0) { at('sph', x, 2.4 * s, z, 1.1 * s, 1.1 * s, 1.1 * s, ['#ffb36b', '#7fd0ff', '#d59bff'][i % 3], { p: 4, c2: ['#e07a4a', '#4a8fe0', '#9a5fd6'][i % 3], s: 1.2 }); R.save(); R.move(x, 2.4 * s, z); R.rz(.4); at('torust', 0, 0, 0, 1.75 * s, .4 * s, 1.75 * s, '#ffe9b0', { e: .3 }); R.restore(); },
  cloud(x, z, s, i = 0) { for (let k = 0; k < 4; k++) at('sphl', x + (k - 1.5) * .7 * s, .1 + (k % 2) * .25 * s, z + Math.sin(k * 2 + i) * .3 * s, .75 * s, .5 * s, .6 * s, '#ffffff', { e: .12 }); },
  bush(x, z, s, i = 0, c = '#4fae5c') { at('sphl', x, .3 * s, z, .7 * s, .55 * s, .62 * s, c); at('sphl', x + .5 * s, .2 * s, z + .1 * s, .45 * s, .4 * s, .45 * s, R.mul(c, .88)); at('sphl', x - .48 * s, .2 * s, z, .45 * s, .38 * s, .45 * s, R.mul(c, 1.1)); },
  ball(x, z, s, i = 0) { at('sph', x, s, z, s, s, s, '#ffffff', { p: 13, c2: ['#ff5a6e', '#2f8bff', '#ffc21a'][i % 3], s: 3, g: .8 }); },
  pot(x, z, s, i = 0) { at('rcyl', x, 0, z, s, s * 1.2, s, '#4a6ab8', { p: 13, c2: '#ffffff', s: 6 }); O.bush(x, z, s * 1.25, i, '#4fae5c'); },
  fire(x, z, s) { for (let k = 0; k < 4; k++) { const a = k * .8; R.limb(x - Math.cos(a) * .5 * s, .1 * s, z - Math.sin(a) * .5 * s, x + Math.cos(a) * .5 * s, .22 * s, z + Math.sin(a) * .5 * s, .1 * s, '#7a4a2c', null, 'cyll'); } at('drop', x, .5 * s, z, .3 * s, .36 * s, .3 * s, '#ff7a2a', { e: 1, r: 0 }); at('drop', x, .45 * s, z + .1 * s, .17 * s, .22 * s, .17 * s, '#ffe14a', { e: 1.3, r: 0 }); },
  pudding(x, z, s) { at('rcyl', x, 0, z, s * 1.2, .12 * s, s * 1.2, '#ffffff'); at('frus', x, .1 * s, z, s, .95 * s, s, '#ffd86b', { g: .6 }); at('frus', x, .92 * s, z, s * .74, .16 * s, s * .74, '#8a4a1c', { g: 1 }); at('sphl', x, 1.2 * s, z, .16 * s, .16 * s, .16 * s, '#e5283c', { g: 1 }); },
  statue(x, z, s) { at('rbox', x, .3 * s, z, 1.3 * s, .6 * s, 1.3 * s, '#a9a2b5'); Mo.daruma(x, .6 * s, z, .62 * s, 0); },
  fountain(x, z, s) { at('rcyl', x, 0, z, s, .45, s, '#e9e4ee'); at('cyl', x, .42, z, s * .86, .03, s * .86, '#57b8ef', { g: 1 }); at('rcyl', x, .3, z, s * .18, 1.0, s * .18, '#e9e4ee'); at('rcyl', x, 1.2, z, s * .45, .14, s * .45, '#e9e4ee'); }
};
/* 四角い障害物 {w,d,h} */
const BOX = {
  wall(o, t) { const c = o.c || t.wl[0]; at('rbox', o.x, (o.h || 1.2) / 2, o.z, o.w * 2, o.h || 1.2, o.d * 2, c, { p: t.wl[2] || 6, c2: o.c ? R.mul(o.c, .86) : t.wl[1], s: 1.6 }); at('rbox', o.x, (o.h || 1.2) + .03, o.z, o.w * 2 + .14, .12, o.d * 2 + .14, t.wl[3] || R.mul(c, 1.12)); if (t.wl[3]) at('rbox', o.x, (o.h || 1.2) + .06, o.z, o.w * 2 - .14, .12, o.d * 2 - .14, R.mul(c, 1.1), { p: t.wl[2] || 6, c2: c, s: 1.6 }); },
  hedge(o, t) { at('rbox', o.x, (o.h || 1) / 2, o.z, o.w * 2, o.h || 1, o.d * 2, t.hc || '#3f9e54', { p: 8, c2: R.mul(t.hc || '#3f9e54', .82), s: 2.4 }); const n = Math.max(1, Math.round(Math.max(o.w, o.d) / .5)); for (let i = 0; i < n; i++) { const f = (i + .5) / n * 2 - 1; at('sphl', o.x + (o.w > o.d ? f * o.w : 0), o.h || 1, o.z + (o.w > o.d ? 0 : f * o.d), .42, .26, .42, R.mul(t.hc || '#3f9e54', 1.12)); } },
  box(o) { Mo.crate(o.x, 0, o.z, Math.min(o.w, o.d) * 2, 0, o.c || '#c98d52'); },
  crates(o) { const s = Math.min(o.w, o.d) * 2, h = o.w > o.d, n = Math.max(1, Math.round((h ? o.w : o.d) * 2 / s)); for (let i = 0; i < n; i++) { const f = (i + .5) / n * 2 - 1, L = (h ? o.w : o.d) * 2 / n; Mo.crate(o.x + (h ? f * o.w : 0), 0, o.z + (h ? 0 : f * o.d), Math.min(L, s) * .98, .03 * (i % 3 - 1), i % 2 ? '#c98d52' : '#d9a164'); } },
  table(o) { at('rbox', o.x, .62, o.z, o.w * 2, .16, o.d * 2, o.c || '#a4532c', { p: 5, c2: '#8a4422', s: 1.6, g: .4 }); for (const i of [-1, 1]) for (const j of [-1, 1]) at('rbox', o.x + i * (o.w - .15), .28, o.z + j * (o.d - .15), .16, .56, .16, '#6b3a22'); },
  stage(o, t) { at('rbox', o.x, .5, o.z, o.w * 2, 1, o.d * 2, '#b87a48', { p: 5, c2: '#96603a', s: 2 }); for (let i = 0, n = Math.round(o.w * 2 / .5); i < n; i++) at('rbox', o.x - o.w + (i + .5) * o.w * 2 / n, .55, o.z + o.d + .03, o.w * 2 / n, .8, .05, i % 2 ? '#ffffff' : '#e5352d', N0); },
  pool(o) { at('plane', o.x, .02, o.z, o.w * 2, 1, o.d * 2, '#3f9fdc', { p: 7, c2: '#63bdf0', s: 1.3 }); for (const k of [-1, 1]) { R.limb(o.x - o.w, .06, o.z + k * o.d, o.x + o.w, .06, o.z + k * o.d, .13, '#d9d2c4', null, 'cyll'); R.limb(o.x + k * o.w, .06, o.z - o.d, o.x + k * o.w, .06, o.z + o.d, .13, '#d9d2c4', null, 'cyll'); } },
  shelf(o) { at('rbox', o.x, .95, o.z, o.w * 2, 1.9, o.d * 2, '#8a5a3c', { p: 5, c2: '#744a30', s: 1.4 }); const h = o.w > o.d, n = Math.max(2, Math.round((h ? o.w : o.d) * 2 / .34)); for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const f = (i + .5) / n * 2 - 1; at('rbox', o.x + (h ? f * o.w * .92 : o.w * .55), .62 + r * .72, o.z + (h ? o.d * .55 : f * o.d * .92), h ? .2 : o.d, .5, h ? o.d : .2, ['#e5533d', '#3a6ab8', '#e9b84a', '#4fa36c', '#8a5bb0'][(i * 3 + r * 2) % 5], N0); } },
  bench(o) { at('rbox', o.x, .42, o.z, o.w * 2, .12, o.d * 1.55, o.c || '#d18f52', { p: 5, c2: '#b8753e', s: 4 }); at('rbox', o.x, .85, o.z - o.d * .7, o.w * 2, .45, .1, o.c || '#d18f52', { p: 5, c2: '#b8753e', s: 4 }); for (const k of [-1, 1]) at('rbox', o.x + k * (o.w - .2), .2, o.z, .12, .4, o.d * 1.25, '#4d4358'); },
  boat(o) { at('rboxs', o.x, .32, o.z, o.w * 2, .5, o.d * 2, '#e5533d'); at('rbox', o.x, .5, o.z, o.w * 1.7, .2, o.d * 1.5, '#fff5e4'); at('rbox', o.x, .56, o.z, .3, .14, o.d * 1.7, '#a8693e'); },
  sofa(o) { const c = o.c || '#8a3f5c'; at('rboxs', o.x, .35, o.z, o.w * 2, .7, o.d * 2, c); at('rboxs', o.x, .75, o.z - o.d * .7, o.w * 2, .8, o.d * .6, R.mul(c, .85)); },
  desk(o) { at('rbox', o.x, .72, o.z, o.w * 2, .1, o.d * 2, '#e0b27a', { p: 5, c2: '#cf9f66', s: 2 }); for (const i of [-1, 1]) for (const j of [-1, 1]) at('cyll', o.x + i * (o.w - .1), 0, o.z + j * (o.d - .1), .05, .7, .05, '#8f97a8'); }
};
const SOL = { parasol: .15, igloo: 1.2, tree: .42, pine: .5, snowpine: .5, palm: .3, cactus: .42, bamboo: .55, rock: .62, crystal: .42, snowman: .6, pillar: 1.15, toro: .5, taiko: 1, lolly: .3, cane: .3, cake: .7, statue: .75 };
/* 障害物の並び → 当たり判定 */
K.solid = L => L.filter(o => !o.ghost).map(o => o.w !== undefined ? { x: o.x, z: o.z, w: o.w, d: o.d, k: o.k } : { x: o.x, z: o.z, r: o.r, k: o.k });
K.paint = (L, t) => L.forEach((o, i) => { if (o.w !== undefined) (BOX[o.k] || BOX.wall)(o, t); else (O[o.k] || O.rock)(o.x, o.z, o.r / (SOL[o.k] || 1), o.i === undefined ? i : o.i, o.c); });

/* ---------- テーマ ---------- */
const T = K.TH = {
  meadow: { e: E({}), out: ['#9ad85e', '#7fc64b', 3, .9], fld: ['#a9df70', '#93cf5b', 3, 1.5], fen: 'white', wl: ['#d9c7a4', '#c9b48c', 6], ob: [['tree', 1.6, '#58b368'], ['tree', 1.5, '#7ccb5a'], ['bush', 1]] },
  sakura: { e: E({ sunC: '#fff0e0', sky: '#ffd6e6', gnd: '#c9d08a', fogC: '#ffe3ee', top: '#7fb8f0', mid: '#ffe3ee', bot: '#d8c8a0' }), out: ['#a8d876', '#93c862', 3, .9], fld: ['#e6d3b0', '#d8c199', 6, .85], fen: 'wood', wl: ['#f0e6da', '#ded0c0', 6, '#6a5a7a'], ob: [['tree', 1.7, '#f8b2cb'], ['tree', 1.5, '#ffc9dc'], ['toro', 1.1]] },
  matsuri: { e: E({ sun: [-.4, .8, .45], sunC: '#cfd6ff', sunK: .72, sky: '#7f86e0', skyK: .6, gnd: '#d0704a', gndK: .36, fog: [36, 80], fogC: '#3a2f6b', top: '#17164a', mid: '#6a4a9a', bot: '#2a2352', stars: 1, clouds: 0 }), out: ['#4d4468', '#413a5c', 8, 1], fld: ['#b7a5bd', '#a08cab', 6, .95], fen: 'red', wl: ['#8d86a5', '#7a7392', 6, '#ffc21a'], hc: '#3a7a68', ob: [['pine', 1.7, '#3a5a6b'], ['stall', 1], ['toro', 1.1]], lan: 1 },
  snow: { e: E({ sun: [.4, .75, .5], sunC: '#eef6ff', sunK: .92, sky: '#b9d6ff', skyK: .62, gnd: '#9fc0ea', gndK: .42, fogC: '#dcecfb', top: '#6fa8e6', mid: '#e6f2ff', bot: '#cfe0f2' }), out: ['#f2f8ff', '#dcebfa', 8, 1], fld: ['#d3e6f7', '#bcd7ee', 4, .8], fen: 'snow', wl: ['#8dbde2', '#74a8d4', 4, '#ffffff'], hc: '#dfeefa', ob: [['snowpine', 1.7], ['snowpine', 1.4], ['snowman', 1]], fall: 'snow' },
  beach: { e: E({ sunC: '#fff6da', sunK: 1.08, sky: '#a9e0ff', gnd: '#f0d8a0', gndK: .45, fogC: '#d5f1fb', top: '#2f9be6', mid: '#c9f0ff', bot: '#6fd0e6' }), out: ['#2aa3d6', '#46c0e6', 7, .55], fld: ['#f8e6b8', '#eed596', 8, 1.3], fen: 'rope', wl: ['#e6cfa0', '#d6b982', 6], ob: [['palm', 1.5], ['parasol', 1.2], ['palm', 1.3]], isle: 1 },
  autumn: { e: E({ sun: [-.5, .62, .5], sunC: '#ffe8cc', sunK: 1.0, sky: '#ffe0cc', gnd: '#c98a4a', gndK: .34, fogC: '#ffd9b8', top: '#e08a5a', mid: '#ffdcae', bot: '#b87a4a', clouds: .6 }), out: ['#d9ae72', '#c4965a', 3, .9], fld: ['#e9dcc4', '#d9c8a8', 6, .8], fen: 'wood', wl: ['#c9a27a', '#b58d64', 6, '#7a3f2c'], hc: '#c9682e', ob: [['tree', 1.7, '#e8622e'], ['tree', 1.5, '#f2a52e'], ['tree', 1.6, '#d8432e']] },
  desert: { e: E({ sunC: '#fff0c8', sunK: 1.12, sky: '#ffdca8', gnd: '#e6b06a', gndK: .45, fogC: '#ffe6bf', top: '#58a8e0', mid: '#ffe9c4', bot: '#e0b070', clouds: .25 }), out: ['#eec788', '#e0b26c', 8, .8], fld: ['#f4d9a4', '#e6c386', 8, 1.4], fen: 'stone', wl: ['#dba86a', '#c8935a', 6], ob: [['cactus', 1.4], ['rock', 1.8, '#c98f62'], ['cactus', 1.1]] },
  bamboo: { e: E({ sunC: '#f4ffd8', sunK: .9, sky: '#bfe8b0', gnd: '#6fa04a', gndK: .42, fog: [30, 70], fogC: '#cfe9bf', top: '#7fc48a', mid: '#dff4c8', bot: '#6a9a55', clouds: .3 }), out: ['#7fb35a', '#6a9e49', 3, .9], fld: ['#cbbf98', '#b8aa80', 6, .9], fen: 'bamboo', wl: ['#a9a2b5', '#958da3', 6, '#6a7f5a'], hc: '#4c9a4a', ob: [['bamboo', 1.5], ['bamboo', 1.3], ['toro', 1.1]] },
  lava: { e: E({ sun: [.3, .8, .4], sunC: '#ffc49a', sunK: .72, sky: '#8a5a7a', skyK: .5, gnd: '#ff5a2a', gndK: .62, fog: [32, 76], fogC: '#5a2430', top: '#2a1430', mid: '#a8402e', bot: '#ff6a2a', clouds: 0, stars: .3 }), out: ['#7a1c10', '#ffb02e', 16, .4], fld: ['#6a5a66', '#584a56', 6, .8], fen: 'stone', wl: ['#4d414c', '#3f343e', 6, '#ff8a2e'], hc: '#5a4a52', ob: [['rock', 2, '#4a3c48'], ['crystal', 1.4, '#ff7a3a'], ['rock', 1.6, '#5a4854']], isle: 1 },
  sky: { e: E({ sunC: '#fffaf0', sunK: 1.05, sky: '#c4dcff', gnd: '#ffffff', gndK: .5, fogC: '#dff0ff', top: '#3f8fe8', mid: '#bfe2ff', bot: '#e8f6ff', clouds: 1 }), out: null, fld: ['#fdf6e6', '#efe2c8', 6, .8], fen: 'gold', wl: ['#fff6e2', '#ecdcbe', 6, '#ffd34d'], hc: '#8fd8a0', ob: [['cloud', 1.6], ['pillar', .5], ['cloud', 2]], isle: 1 },
  space: { e: E({ sun: [-.3, .85, .4], sunC: '#dfe6ff', sunK: .85, sky: '#7f8fe0', skyK: .5, gnd: '#5a4ab0', gndK: .45, fog: [44, 100], fogC: '#1a1440', top: '#0a0826', mid: '#2a1f66', bot: '#140f38', clouds: 0, stars: 1 }), out: null, fld: ['#5a6296', '#4a5184', 9, .6], fen: 'neon', wl: ['#7a86c0', '#6672ac', 9, '#4be0ff'], hc: '#4a5fb0', ob: [['crystal', 1.4, '#7ad9ff'], ['planet', 1.1], ['crystal', 1.2, '#d58bff']] },
  candy: { e: E({ sunC: '#fff4f0', sky: '#ffd0e6', gnd: '#ffb0cc', gndK: .45, fogC: '#ffe4f0', top: '#ff9ac8', mid: '#ffe6f2', bot: '#ffc9b0' }), out: ['#ffc2da', '#ffafcd', 11, .5], fld: ['#fff1da', '#ffe0b8', 1, .55], fen: 'candy', wl: ['#ffd9e8', '#ffc2d8', 10, '#ffffff'], hc: '#9fe0c0', ob: [['lolly', 1.5], ['cake', 1.3], ['cane', 1.3]] }
};
/* ---------- 床のしかけ ----------
 *  {t:'belt',x,z,w,d,vx,vz}  乗ると流される    {t:'rot',x,z,r,w}  回る円盤(w=回る速さ)
 *  {t:'slow',x,z,w,d,k}      足がおそくなる(水・砂)  */
K.floor = (L, a, h) => { if (!L || a.y > .3) return; for (const l of L) { if (l.t === 'belt') { if (Math.abs(a.x - l.x) < l.w && Math.abs(a.z - l.z) < l.d) { a.x += l.vx * h; a.z += l.vz * h; } } else if (l.t === 'rot') { const dx = a.x - l.x, dz = a.z - l.z; if (dx * dx + dz * dz < l.r * l.r) { const q = l.w * h, c = Math.cos(q), s = Math.sin(q); a.x = l.x + dx * c - dz * s; a.z = l.z + dx * s + dz * c; a.dir -= q; } } } };
K.slow = (L, a) => { let k = 1; if (L) for (const l of L) if (l.t === 'slow' && Math.abs(a.x - l.x) < l.w && Math.abs(a.z - l.z) < l.d) k = Math.min(k, l.k || .55); return k; };
K.floorStatic = L => { if (!L) return; for (const l of L) if (l.t === 'belt') { const hz = Math.abs(l.vx) > Math.abs(l.vz), c = l.rim || '#7ab648'; for (const k of [-1, 1]) { if (hz) R.limb(l.x - l.w, .09, l.z + k * (l.d + .06), l.x + l.w, .09, l.z + k * (l.d + .06), .12, c, null, 'cyll'); else R.limb(l.x + k * (l.w + .06), .09, l.z - l.d, l.x + k * (l.w + .06), .09, l.z + l.d, .12, c, null, 'cyll'); } } };
K.floorDraw = (L, t, dt) => {
  if (!L) return; for (const l of L) {
    if (l.t === 'belt') { const hz = Math.abs(l.vx) > Math.abs(l.vz), sp = hz ? l.vx : l.vz, len = hz ? l.w : l.d, wd = hz ? l.d : l.w, c = l.c || ['#4fb7ea', '#8fdcff', 7]; at('box', l.x, .03, l.z, l.w * 2, .06, l.d * 2, c[0], { p: c[2], c2: c[1], s: 1.5, ns: true }); const n = Math.max(2, Math.round(len * 2 / 1.95)); for (let k = 0; k < n; k++) { const u = ((k / n + sp * t / (len * 2)) % 1 + 1) % 1 * 2 - 1, q = u * len * .97; R.save(); R.move(l.x + (hz ? q : 0), .07, l.z + (hz ? 0 : q)); R.ry(hz ? (sp > 0 ? Math.PI / 2 : -Math.PI / 2) : (sp > 0 ? 0 : Math.PI)); at('chev', 0, 0, 0, Math.min(.95, wd * 1.1), .01, .7, '#ffffff', { a: .7 * Math.min(1, (1 - Math.abs(u)) * 6), r: 0, e: .6 }); R.restore(); } }
    else if (l.t === 'rot') { l.a = (l.a || 0) - l.w * (dt || 0); R.save(); R.move(l.x, 0, l.z); R.ry(l.a); at('cyl', 0, 0, 0, l.r, .045, l.r, l.c1 || '#ffd9e8', { p: 13, c2: l.c2 || '#ff9ac0', s: 6, ns: true }); at('ringt', 0, .055, 0, l.r, 1, l.r, '#ffffff', { e: .4, r: 0 }); for (let k = 0; k < 10; k++) { R.save(); R.ry(k * U.TAU / 10); at('box', 0, .05, l.r * .52, l.r * .17, .012, l.r * .88, l.c2 || '#ff9ac0', { r: 0, ns: true }); R.restore(); } for (let k = 0; k < 6; k++) { R.save(); R.ry(k * Math.PI / 3); R.move(0, .06, l.r * .68); R.ry(l.w > 0 ? -Math.PI / 2 * -1 : -Math.PI / 2); at('chev', 0, 0, 0, .8, .01, .8, '#ffffff', { a: .75, r: 0, e: .5 }); R.restore(); } R.restore(); }
    else if (l.t === 'slow') { const c = l.c || ['#4fb0e2', '#7fd0f4', 7]; at('box', l.x, .02, l.z, l.w * 2, .04, l.d * 2, c[0], { p: c[2], c2: c[1], s: 1.1, ns: true }); }
  }
};
/* はね返るたいこ {x,z,r}。当たったら true(a.wx / a.vx のどちらを動かすかは key で決める) */
K.bump = (L, a, r, kx, kz, pw) => { let hit = -1; L.forEach((b, i) => { const dx = a.x - b[0], dz = a.z - b[1], d = Math.hypot(dx, dz) || .01, m = (b[2] || .9) + r; if (d >= m) return; const nx = dx / d, nz = dz / d, v = a[kx] * nx + a[kz] * nz; a.x = b[0] + nx * m; a.z = b[1] + nz * m; if (v < .5) { const k = Math.max(0, -v) * 2 + pw; a[kx] += nx * k; a[kz] += nz * k; hit = i; } }); return hit; };
/* 夜の屋内など、広場以外で使う光 */
K.night = o => E(Object.assign({ sun: [.3, .8, .5], sunC: '#c9d2ff', sunK: .5, sky: '#6a70c0', skyK: .5, gnd: '#a06a5a', gndK: .3, fog: [40, 90], fogC: '#1c1740', top: '#120f33', mid: '#3a2f6b', bot: '#1c1740', clouds: 0, stars: .8 }, o || {}));
K.day = o => E(o || {});

const FEN = {
  white(X, Z) { K.posts(X, Z, 1.5, (x, z) => at('rbox', x, .4, z, .16, .9, .16, '#fffaf0')); K.rails(X, Z, [.3, .6], .05, '#fffaf0'); },
  wood(X, Z) { K.posts(X, Z, 2, (x, z) => at('cyll', x, 0, z, .15, .85, .15, '#9a6a42')); K.rails(X, Z, [.32, .66], .08, '#b98a5c'); },
  bamboo(X, Z) { K.posts(X, Z, 1.2, (x, z) => at('cyll', x, 0, z, .09, 1, .09, '#7fbf5f')); K.rails(X, Z, [.35, .75], .06, '#96d074'); },
  rope(X, Z) { K.posts(X, Z, 2.4, (x, z) => { at('cyll', x, 0, z, .13, .8, .13, '#c9985f'); at('sphl', x, .82, z, .15, .15, .15, '#e5533d'); }); K.rails(X, Z, [.6], .05, '#fff3d8'); },
  red(X, Z) { let i = 0; K.posts(X, Z, 1.35, (x, z) => at('rbox', x, .32, z, .55, .7, .55, i++ % 2 ? '#e5352d' : '#fff5e4')); },
  candy(X, Z) { let i = 0; K.posts(X, Z, 1.35, (x, z) => at('sphl', x, .38, z, .42, .42, .42, ['#ff6fa5', '#6fc7ff', '#ffd23f', '#a9e08a'][i++ % 4], { g: .9 })); },
  stone(X, Z) { let i = 0; K.posts(X, Z, 1.1, (x, z) => { i++; Mo.rock(x, z, .72 + (i % 3) * .1, i % 2 ? '#a88a78' : '#97796a', 0, i); }); },
  snow(X, Z) { let i = 0; K.posts(X, Z, 1.15, (x, z) => { i++; at('sphl', x, .18, z, .72, .42 + (i % 3) * .06, .62, '#ffffff'); }); },
  gold(X, Z) { K.posts(X, Z, 2, (x, z) => { at('rcyl', x, 0, z, .2, .9, .2, '#fff6e2'); at('sphl', x, 1.0, z, .2, .2, .2, '#ffd34d', { g: 1 }); }); K.rails(X, Z, [.7], .06, '#ffd34d'); },
  neon(X, Z) { K.posts(X, Z, 2.4, (x, z) => at('rbox', x, .4, z, .3, .8, .3, '#3a3f70')); K.rails(X, Z, [.35, .65], .05, '#4be0ff', { e: 1, r: 0 }); }
};
K.posts = (X, Z, st, f) => { const n = Math.round(X * 2 / st), m = Math.round(Z * 2 / st); for (let i = 0; i <= n; i++) { const x = -X + i * X * 2 / n; f(x, -Z); f(x, Z); } for (let i = 1; i < m; i++) { const z = -Z + i * Z * 2 / m; f(-X, z); f(X, z); } };
K.rails = (X, Z, ys, r, c, o) => { for (const y of ys) for (const k of [-1, 1]) { R.limb(-X, y, k * Z, X, y, k * Z, r, c, o || null, 'cyll'); R.limb(k * X, y, -Z, k * X, y, Z, r, c, o || null, 'cyll'); } };

/* 広場の外側の飾り。カメラは手前(+z)から見るので、手前には置かない */
K.deco = (t, bx, bz, seed = 7) => {
  const r = U.rng(seed), L = t.ob; let i = 0; const put = (x, z) => { const o = L[(i * 7 + r.int(2)) % L.length], s = o[1] * r.range(.85, 1.15); i++; if (O[o[0]]) O[o[0]](x, z, s, i, o[2]); };
  for (let x = -bx - 3; x <= bx + 3.1; x += 3.3) put(x + r.range(-.8, .8), -bz - 2.9 - r() * 1.8); for (let x = -bx - 6; x <= bx + 6.1; x += 4.2) put(x + r.range(-1, 1), -bz - 6.6 - r() * 2.4);
  for (const k of [-1, 1]) for (let z = -bz + .5; z <= bz + .5; z += 3.4) put(k * (bx + 2.9 + r() * 1.5), z + r.range(-.7, .7));
  if (t.lan) { for (const k of [-1, 1]) R.limb(k * (bx + 1.4), 0, -bz - 1.4, k * (bx + 1.4), 5, -bz - 1.4, .1, '#4b3a33', null, 'cyll'); Mo.lanternLine([-bx - 1.4, 4.9, -bz - 1.4], [bx + 1.4, 4.9, -bz - 1.4], 11, ['#ffb347', '#ff6b52', '#ffd86b'], 1, 1.1); }
};
/* 平らな広場をまるごと。o:{th,bx,bz,obs,seed,fen:false,fld:[..]} 必ず makeStatic の中で呼ぶ */
K.ground = o => {
  const t = T[o.th], bx = o.bx, bz = o.bz, f = o.fld || t.fld, m = o.mg === undefined ? .6 : o.mg; R.noShadow(1);
  if (t.out) at('plane', 0, t.isle ? -1.2 : -.02, 0, 150, 1, 150, t.out[0], { p: t.out[2], c2: t.out[1], s: t.out[3] });
  R.noShadow(0); if (t.isle || !t.out) { at('rbox', 0, -.62, 0, (bx + m + .9) * 2, 1.2, (bz + m + .9) * 2, R.mul(f[1], .8), { p: 8, c2: R.mul(f[1], .7) }); if (!t.out) at('frus4', 0, -1.2, 0, (bx + 1) * 1.38, -3.2, (bz + 1) * 1.38, R.mul(f[1], .62), { p: 8, c2: R.mul(f[1], .5) }); }
  R.noShadow(1); at('plane', 0, 0, 0, (bx + m) * 2, 1, (bz + m) * 2, f[0], { p: f[2], c2: f[1], s: f[3] }); R.noShadow(0);
  if (o.fen !== false) FEN[o.fen || t.fen](bx + m, bz + m);
  if (o.deco !== false) { if (t.isle || !t.out) { const r = U.rng(5); for (let i = 0; i < 14; i++) { const a = i / 14 * U.TAU, q = t.ob[i % t.ob.length]; const x = Math.cos(a) * (bx + 7 + r() * 5), z = Math.sin(a) * (bz + 6 + r() * 4) - 2; if (z > bz + 1) continue; R.save(); R.move(0, -1.0 - r() * (t.out ? .2 : 1.6), 0); at('dome', x, -.3, z, 1.7 * q[1], .5, 1.4 * q[1], R.mul(f[0], .92)); O[q[0]](x, z, q[1], i, q[2]); R.restore(); } } else K.deco(t, bx, bz, o.seed); }
  if (o.obs) K.paint(o.obs, t);
};
K.env = (th, sh) => Object.assign({}, T[th].e, { sh: sh || [0, 0, 0, 13] });
/* 降ってくるもの(雪・花びら・もみじ・火の粉) */
K.fall = (th, dt, w = 13, z0 = -8, z1 = 7, cx = 0) => { const c = { snow: ['#ffffff', 1, -1.5, 24], sakura: ['#ffb9d2', 9, -1.0, 9], autumn: ['#f0762e', 9, -1.0, 8], lava: ['#ffa24a', 1, 1.7, 16], candy: ['#ffffff', 3, -.8, 5], bamboo: ['#a8dc7a', 9, -.9, 5] }[th]; if (!c || Math.random() > dt * c[3]) return; TW.FX.add({ x: cx + U.rr(-w, w), y: c[2] > 0 ? 0 : 8, z: U.rr(z0, z1), vx: U.rr(-.7, .7), vy: c[2] * U.rr(.8, 1.2), vz: U.rr(-.2, .2), life: 5, s0: th === 'snow' ? .07 : .12, s1: th === 'lava' ? 0 : .08, col: c[0], k: c[1] === 9 ? 1 : c[1], a: .9, add: th === 'lava' ? 1 : 0, asp: c[1] === 9 ? 1.7 : 1, vr: 2 }); };

/* ---------- 文字で書いた部屋 ---------- */
class Grid {
  /* rows: ['####','#..#'] / cs: 1マスの大きさ / wall: かべになる文字 */
  constructor(rows, cs, wall = '#') { this.r = rows; this.h = rows.length; this.w = Math.max(...rows.map(s => s.length)); this.cs = cs; this.wl = wall; this.ox = -(this.w - 1) / 2 * cs; this.oz = -(this.h - 1) / 2 * cs; this.memo = new Map(); this.bx = this.w * cs / 2; this.bz = this.h * cs / 2; }
  at(i, j) { return j < 0 || j >= this.h || i < 0 || i >= this.w ? '#' : this.r[j][i] || '#'; }
  sol(i, j) { return this.wl.includes(this.at(i, j)); }
  pos(i, j) { return [this.ox + i * this.cs, this.oz + j * this.cs]; }
  cell(x, z) { return [Math.round((x - this.ox) / this.cs), Math.round((z - this.oz) / this.cs)]; }
  find(ch) { const o = []; for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) if (ch.includes(this.at(i, j))) { const p = this.pos(i, j); o.push({ i, j, x: p[0], z: p[1], c: this.at(i, j) }); } return o; }
  free() { if (!this.fr) { this.fr = []; for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) if (!this.sol(i, j)) { const p = this.pos(i, j); this.fr.push({ i, j, x: p[0], z: p[1] }); } } return this.fr; }
  /* 横に続くかべを1つの箱にまとめる(縦だけの列は縦にまとめる) */
  boxes() {
    if (this.bs) return this.bs; const done = {}, c = this.cs / 2, o = this.bs = []; const S = (i, j) => i >= 0 && j >= 0 && i < this.w && j < this.h && this.sol(i, j) && !done[i + '_' + j];
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { if (!S(i, j)) continue; let a = i; while (S(a + 1, j)) a++; let b = j; while (S(i, b + 1)) b++; if (a - i >= b - j) { for (let k = i; k <= a; k++) done[k + '_' + j] = 1; const p = this.pos((i + a) / 2, j); o.push({ x: p[0], z: p[1], w: (a - i + 1) * c, d: c }); } else { for (let k = j; k <= b; k++) done[i + '_' + k] = 1; const p = this.pos(i, (j + b) / 2); o.push({ x: p[0], z: p[1], w: c, d: (b - j + 1) * c }); } }
    return o;
  }
  /* 目的地からの歩数 */
  flow(ti, tj) { const k = ti + '_' + tj; let d = this.memo.get(k); if (d) return d; d = new Int16Array(this.w * this.h).fill(-1); const q = [[ti, tj]]; d[tj * this.w + ti] = 0; for (let n = 0; n < q.length; n++) { const [i, j] = q[n], v = d[j * this.w + i]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= this.w || y >= this.h || this.sol(x, y) || d[y * this.w + x] >= 0) continue; d[y * this.w + x] = v + 1; q.push([x, y]); } } if (this.memo.size > 160) this.memo.clear(); this.memo.set(k, d); return d; }
  steps(x, z, tx, tz) { const a = this.cell(x, z), b = this.near(tx, tz); const d = this.flow(b[0], b[1])[a[1] * this.w + a[0]]; return d === undefined || d < 0 ? 99 : d; }
  /* かべの中を指していたら、いちばん近い床へ */
  near(x, z) { const c = this.cell(x, z); if (!this.sol(c[0], c[1]) && c[0] >= 0 && c[1] >= 0 && c[0] < this.w && c[1] < this.h) return c; let b = this.free()[0], bd = 1e9; for (const f of this.free()) { const d = (f.x - x) * (f.x - x) + (f.z - z) * (f.z - z); if (d < bd) { bd = d; b = f; } } return [b.i, b.j]; }
  /* 光線がかべに当たるまでの長さ */
  ray(x, z, dx, dz, max) { const st = this.cs * .16; for (let t = st; t < max; t += st) { const c = this.cell(x + dx * t, z + dz * t); if (this.sol(c[0], c[1])) return Math.max(0, t - st * .5); } return max; }
  see(x, z, tx, tz) { const dx = tx - x, dz = tz - z, l = Math.hypot(dx, dz) || 1; return this.ray(x, z, dx / l, dz / l, l) >= l - .01; }
  wide(x, z, tx, tz, r) { const dx = tx - x, dz = tz - z, l = Math.hypot(dx, dz) || 1, nx = -dz / l * r, nz = dx / l * r; return this.see(x + nx, z + nz, tx + nx, tz + nz) && this.see(x - nx, z - nz, tx - nx, tz - nz); }
  /* 次に向かう地点。まっすぐ行けるなら目的地そのもの */
  next(x, z, tx, tz, r = .4) { if (this.wide(x, z, tx, tz, r)) return [tx, tz]; const c = this.near(x, z), t = this.near(tx, tz), d = this.flow(t[0], t[1]); let i = c[0], j = c[1], best = this.pos(i, j); for (let n = 0; n < 5; n++) { const v = d[j * this.w + i]; if (v <= 0) break; let m = null; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= this.w || q >= this.h) continue; const e = d[q * this.w + p]; if (e >= 0 && e < v) { m = [p, q]; break; } } if (!m) break; const p = this.pos(m[0], m[1]); if (n && !this.wide(x, z, p[0], p[1], r)) break; i = m[0]; j = m[1]; best = p; } return best; }
}
K.Grid = Grid;
/* CPU: 迷路の中を目的地へ。止まっていたら少しずらす */
K.go = (g, a, b, tx, tz, stop = .3, h = 1 / 60) => { const d = Math.hypot(tx - a.x, tz - a.z); if (d < stop) return { x: 0, y: 0 }; const n = g.next(a.x, a.z, tx, tz), dx = n[0] - a.x, dz = n[1] - a.z, l = Math.hypot(dx, dz) || 1; b.sk = (b.sk || 0) + (Math.hypot(a.vx, a.vz) < .5 ? h : -h * 2); if (b.sk < 0) b.sk = 0; if (b.sk > .5) { b.sk = 0; b.sd = Math.random() * 6.28; b.sT = .3; } if (b.sT > 0) { b.sT -= h; return { x: Math.sin(b.sd), y: Math.cos(b.sd) }; } return { x: dx / l, y: -dz / l }; };
})();
