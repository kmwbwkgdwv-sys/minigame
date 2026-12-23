/* fx.js — 粒や煙、紙ふぶき、飛び出す文字 */
(function () {
'use strict';
const TW = window.TW, U = TW.U, R = TW.R;
const FX = TW.FX = {}; const ps = []; const MAX = 520;
FX.clear = () => { ps.length = 0; pops.forEach(p => { if (p.el) p.el.remove(); }); pops.length = 0; };
FX.add = o => { if (ps.length >= MAX) ps.shift(); ps.push(Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: .6, s0: .2, s1: 0, col: '#fff', a: 1, k: 0, rot: 0, vr: 0, add: 0, g: 0, drag: 0, mesh: null, asp: 1 }, o)); };
FX.update = dt => {
  for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; p.t += dt; if (p.t < 0) continue; if (p.t > p.life) { ps.splice(i, 1); continue; } const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d - p.g * dt; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt; if (p.floor !== undefined && p.y < p.floor) { p.y = p.floor; p.vy *= -.35; p.vx *= .6; p.vz *= .6; } }
  popUpdate(dt);
};
FX.draw = () => {
  for (const p of ps) { if (p.t < 0) continue; const q = p.t / p.life, s = U.lerp(p.s0, p.s1, p.ease ? U.easeOut(q) : q); if (p.mesh) { const a = p.a * (p.fade ? 1 - q : 1); R.save(); R.move(p.x, p.y, p.z); if (p.vr) { R.ry(p.rot); R.rx(p.rot * 1.3); } R.at(p.mesh, 0, 0, 0, s * p.asp, s * (p.sy || 1), s, p.col, { a: a >= .99 ? 1 : a, e: p.e || 0, r: 0, ns: true }); R.restore(); } else R.sprite(p.x, p.y, p.z, s, p.col, p.a * (1 - q * q), p.k, p.rot, p.add, p.asp); }
};
const rs = v => (Math.random() * 2 - 1) * v;
FX.burst = (x, y, z, n, o = {}) => { for (let i = 0; i < n; i++) { const a = Math.random() * U.TAU, sp = (o.sp || 4) * (.45 + Math.random() * .75), e = o.flat ? 0 : rs(1); FX.add({ x: x + rs(o.r || .1), y: y + rs(o.r || .1), z: z + rs(o.r || .1), vx: Math.cos(a) * sp * Math.cos(e), vy: (o.up || 0) + Math.sin(e) * sp, vz: Math.sin(a) * sp * Math.cos(e), life: (o.life || .5) * (.7 + Math.random() * .6), s0: (o.s || .16) * (.7 + Math.random() * .6), s1: o.s1 || 0, col: Array.isArray(o.col) && typeof o.col[0] === 'string' ? U.pick(o.col) : (o.col || '#fff'), k: o.k === undefined ? 1 : o.k, g: o.g === undefined ? 9 : o.g, drag: o.drag || 1, add: o.add || 0, vr: rs(8), rot: Math.random() * 6, floor: o.floor, a: o.a || 1 }); } };
FX.smoke = (x, y, z, n, col = '#ffffff', s = .5) => { for (let i = 0; i < n; i++) FX.add({ x: x + rs(s * .5), y: y + Math.random() * s * .4, z: z + rs(s * .5), vx: rs(1.6), vy: .5 + Math.random() * 1.2, vz: rs(1.6), life: .45 + Math.random() * .4, s0: s * (.4 + Math.random() * .3), s1: s * (1 + Math.random() * .5), col, k: 4, drag: 2.5, a: .8, rot: Math.random() * 6 }); };
FX.dust = (x, y, z, col = '#ffffff') => FX.add({ x: x + rs(.12), y: y + .08, z: z + rs(.12), vx: rs(.5), vy: .5, vz: rs(.5), life: .35, s0: .1, s1: .26, col, k: 4, a: .55, drag: 2 });
FX.hit = (x, y, z, col = '#ffe14a') => { FX.add({ x, y, z, life: .22, s0: .3, s1: 1.1, col: '#ffffff', k: 3, add: 1, rot: rs(3), ease: 1 }); FX.add({ x, y, z, life: .3, s0: .2, s1: .95, col, k: 2, ease: 1 }); FX.burst(x, y, z, 7, { col, sp: 5, k: 3, s: .2, life: .35, g: 3 }); };
FX.ring = (x, y, z, r, col, life = .5) => FX.add({ x, y: y + .04, z, mesh: 'ring', s0: r * .2, s1: r, sy: .01, col, life, fade: 1, e: .9, a: .9, ease: 1 });
const CONF = ['#ff5148', '#2f8bff', '#ffc21a', '#35c46a', '#ff8fc0', '#a06bff'];
FX.confetti = (x, y, z, n, w = 2, up = 7) => { for (let i = 0; i < n; i++) FX.add({ x: x + rs(w), y: y + Math.random() * .5, z: z + rs(w * .5), vx: rs(3.4), vy: up * (.5 + Math.random() * .7), vz: rs(2.4), life: 2 + Math.random() * 1.4, s0: .13, s1: .1, asp: .55, sy: .1, mesh: 'box', col: U.pick(CONF), g: 6, drag: 1.1, vr: 4 + Math.random() * 9, e: .25 }); };
FX.rain = (w, y, d, n) => { for (let i = 0; i < n; i++) FX.add({ x: rs(w), y: y + Math.random() * 2, z: rs(d), vx: rs(.8), vy: -1.6 - Math.random(), vz: rs(.5), life: 4, s0: .15, s1: .15, asp: .55, sy: .1, mesh: 'box', col: U.pick(CONF), g: .4, drag: .5, vr: 3 + Math.random() * 6, e: .3 }); };
FX.firework = (x, y, z, col, s = 1, n = 34) => { FX.add({ x, y, z, life: .35, s0: 1.2 * s, s1: 5 * s, col, k: 0, add: 1, a: .9 }); for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const a = Math.random() * U.TAU, c = Math.random() * 2 - 1, q = Math.sqrt(1 - c * c), v = (j ? 3.2 : 5.6) * s * (.9 + Math.random() * .2); FX.add({ x, y, z, vx: Math.cos(a) * q * v, vy: c * v, vz: Math.sin(a) * q * v * .6, life: .9 + Math.random() * .5, s0: .22 * s, s1: .04, col: j ? '#fff3c4' : col, k: 0, add: 1, g: 2.2, drag: 1.7, a: 1.4 }); } };
FX.explode = (x, y, z, s = 1) => { FX.add({ x, y, z, life: .18, s0: 2 * s, s1: 4 * s, col: '#fff6d0', k: 0, add: 1, a: 1.5 }); FX.burst(x, y, z, 14, { col: ['#ffb02e', '#ff6a2a', '#ffe14a'], sp: 7 * s, k: 7, s: .5 * s, life: .45, g: -1, drag: 3 }); FX.smoke(x, y + .3, z, 8, '#5b5264', .8 * s); FX.ring(x, 0, z, 3 * s, '#ffd38a'); R.shake(.25 * s); };
FX.splash = (x, y, z, col = '#d8f4ff') => { FX.burst(x, y, z, 16, { col, sp: 2.6, up: 5.5, s: .15, life: .7, g: 12, drag: .4 }); FX.add({ x, y: y + .05, z, mesh: 'ring', s0: .3, s1: 2, sy: .01, col: '#ffffff', life: .7, fade: 1, a: .8, ease: 1 }); };
FX.zap = (x, y, z) => { FX.burst(x, y + .8, z, 16, { col: ['#fff27a', '#ffffff', '#7ad9ff'], sp: 5, k: 6, s: .3, life: .3, g: 0, add: 1 }); };

/* 飛び出す文字(DOM) */
const pops = [];
FX.pop = (x, y, z, txt, col = '#fff', big = 1) => { const L = document.getElementById('labels'); if (!L) return; if (pops.length > 14) { const o = pops.shift(); o.el.remove(); } const el = document.createElement('div'); el.className = 'pop'; el.textContent = txt; el.style.color = col; el.style.fontSize = (2.1 * big).toFixed(2) + 'rem'; L.appendChild(el); pops.push({ el, x, y, z, t: 0 }); };
function popUpdate(dt) { for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += dt; if (p.t > .95) { p.el.remove(); pops.splice(i, 1); continue; } const s = R.project(p.x, p.y + U.easeOut(Math.min(1, p.t / .6)) * .9, p.z), k = p.t < .14 ? U.backOut(p.t / .14) : 1; p.el.style.opacity = p.t > .7 ? (1 - (p.t - .7) / .25).toFixed(2) : '1'; p.el.style.transform = 'translate(' + s.x.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px) translate(-50%,-50%) scale(' + k.toFixed(2) + ')'; } }
})();
