/* demo.js — ルール説明で流す「プレイ映像」
 *  録画ではなく、本物の種目を CPU 4人で実際に動かして、小さくした画面(#stage)に映す。
 *  ・通信と時計と音は、この映像を動かしている間だけ すりかえる(パーティーには何も送らない)
 *  ・1番の人(赤)が「あなた」。その人のボタン操作を、画面のボタンを光らせて見せる */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Input: I, Layout: L } = TW, N = TW.Net, M = TW.Match;
const $ = id => document.getElementById(id);
const D = TW.Demo = { on: false, g: null, dr: false, o: null, loop: 0 };
let vt = 1e12, ph = 'off', ft = 0, bad = 0, mp = 0, kill = null, tapT = 0;
const st = { x: 0, y: 0, ax: 0, ay: 0, a: 0, b: 0, c: 0, F: 0, Z: 0, J: 0, R: 0 };
const inn = f => {
  const o = [N.online, N.slot, N.now, A.mute]; N.online = false; N.slot = 0; N.now = () => vt; A.mute = !(D.g && D.g.snd);
  try { return f(); } finally { N.online = o[0]; N.slot = o[1]; N.now = o[2]; A.mute = o[3]; }
};
const pic = o => { const d = TW.GAMES[o.id]; return d.pic ? d.pic(o.mp) : (d.card ? 'cd_' : '') + o.id; }, veil = (v, id) => { const e = $('veil'); if (id) { const s = 'img/' + id + '.jpg', i = e.firstElementChild; if (i.getAttribute('src') !== s) i.setAttribute('src', s); } e.classList.toggle('on', !!v); };

/* 映像を置く場所(#vid)に合わせて #stage を縮める */
D.place = () => {
  if (!D.on || !D.slot) return; const e = $('stage'), k = D.slot.clientWidth / L.w; if (!(k > 0)) return; let x = 0, y = 0, p = D.slot; while (p && p.id !== 'app') { x += p.offsetLeft; y += p.offsetTop; p = p.offsetParent; }
  e.style.width = L.w + 'px'; e.style.height = L.h + 'px'; e.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + k.toFixed(4) + ')'; e.style.setProperty('--k', k.toFixed(4)); R.dk = U.clamp(k * 1.35, .42, 1); R.resize();
};
/* o: {id, mode, mp(-1=おまかせ), opt, pl, tm} */
D.open = (slot, o) => { D.slot = slot; D.o = o; D.loop = 0; mp = o.mp >= 0 ? o.mp : Math.floor(Math.random() * 97); bad = 0; I.demo = true; if (!D.on) { D.on = true; $('stage').classList.add('demo'); L.demo = { w: 80, h: 38 }; L.apply(); } D.place(); veil(1, pic(o)); ph = 'wait'; ft = .16; };
D.close = () => { if (!D.on) return; stop(); D.on = false; ph = 'off'; I.demo = false; veil(0); const e = $('stage'); e.classList.remove('demo'); e.removeAttribute('style'); L.demo = null; R.dk = 1; L.apply(); };
function stop() { if (!D.g) return; const g = D.g; inn(() => { try { g.dispose(); } catch (e) { /* */ } if (g.st) R.freeStatic(g.st); }); D.g = null; if (kill) { kill(); kill = null; } finger(null); R.lod = false; H.reset(); H.show(false); I.onKey = I.onTap = I.onPtr = null; I.set('none'); }
function start() {
  stop(); const o = D.o, d = TW.GAMES[o.id], h = TW.App.howOf(d, o.opt), dm = h.dm || {}, n = d.maps ? d.maps.length : 1; const op = Object.assign({}, d.pack ? d.pack(o.opt || {}) : {}, dm.opt || {}); if (d.maps) op.mp = o.mp >= 0 ? o.mp : mp % n; mp++;
  const cfg = { id: o.id, mode: o.mode, lv: 2, seed: Math.floor(Math.random() * 1e9), n: -7, opt: op, tm: o.tm.slice(), pl: JSON.parse(JSON.stringify(o.pl)), t0: vt + 20, cup: null };
  R.lod = !d.card && !/^(choux|flag|golf|quiz|taiko|sugo|oto)$/.test(o.id); H.reset(); H.show(true); Object.assign(st, { x: 0, y: 0, ax: 0, ay: 0, a: 0, b: 0, c: 0, F: 0, Z: 0, J: 0, R: 0 });
  inn(() => { const g = new d.cls(cfg); D.g = g; g.demo = true; g.snd = dm.snd; g.isMe = s => D.dr && s === 0; g.init(); I.onKey = I.onTap = I.onPtr = null; M.pads(g); kill = HK[o.id] ? HK[o.id](g) || null : null; }); D.t1 = (dm.t || 2) + (dm.len || 20); D.t0 = dm.t || 0; if (D.g.demoT) { /* 曲の もりあがる所から 見せる(音ゲー) */ D.t0 = D.g.demoT; D.t1 = D.t0 + (dm.len || 20); } $('stage').classList.toggle('cdm', !!d.card); $('stage').classList.toggle('nvt', !!d.novt); $('vtag').innerHTML = 'こんなふうに あそぶよ' + (d.maps && d.tab !== 'talk' ? '<small>' + (d.noMap && d.noMap(o.opt) ? TW.U.esc(d.hd(o.opt)) : d.maps[op.mp]) + '</small>' : '');
}
/* 見せたい場面まで、描かずに一気に進める(1フレームに少しずつ) */
const run = n => inn(() => { for (let i = 0; i < n && D.g; i++) { vt += 1000 / 60; D.g.tick(1 / 60); } });
D.step = (dt, draw) => {
  if (!D.on) return; ft -= dt;
  try {
    if (ph === 'wait') { if (ft <= 0) { start(); ph = 'ff'; } return; }
    if (ph === 'ff') { const e = performance.now() + 9; let n = 0; while (D.g.simT < D.t0 && n++ < 240 && performance.now() < e) run(4); if (D.g.simT >= D.t0) { FX.clear(); ph = 'play'; D.loop++; if (D.onLoop) D.onLoop(); veil(0); } }
    if (ph === 'play' || ph === 'out') {
      inn(() => { const g = D.g; vt += dt * 1000; g.tick(dt); if (kill && kill.step) kill.step(dt); if (draw) { R.begin(dt); D.dr = true; try { g.view(dt); } finally { D.dr = false; } R.end(); } }); show(dt);
      if (ph === 'play' && (D.g.simT > D.t1 || D.g.over)) { ph = 'out'; ft = .3; veil(1); } else if (ph === 'out' && ft <= 0) { ph = 'wait'; ft = 0; }
    }
  } catch (e) { console.error('demo', D.o && D.o.id, e); D.dr = false; D.err = e; if (++bad > 2) { ph = 'off'; stop(); veil(1, pic(D.o)); } else { ph = 'wait'; ft = .2; veil(1, pic(D.o)); } }
};
/* ---- 「あなた」の操作を、画面のボタンに映す ---- */
D.see = i => { st.x = i.x || 0; st.y = i.y || 0; st.ax = i.fire || i.ax || i.ay ? i.ax || 0 : 0; st.ay = i.ay || 0; for (const k of ['a', 'b', 'c']) { if (i[k + 'p']) st[k] = Math.max(st[k], .24); else if (i[k]) st[k] = Math.max(st[k], .07); } if (i.fr) st.F = Math.max(st.F, .08); if (i.zm) st.Z = Math.max(st.Z, .08); if (i.ap) st.J = .26; if (i.rp) st.R = .3; };
function show(dt) {
  const q = L.rem * 3.3, s = $('stick'), a = $('aim'), f = (e, x, y) => { const l = Math.hypot(x, y), k = l > 1 ? 1 / l : 1; e.classList.toggle('on', l > .1); e.firstElementChild.style.transform = 'translate(' + (x * k * q).toFixed(1) + 'px,' + (-y * k * q).toFixed(1) + 'px)'; }; f(s, st.x, st.y); f(a, st.ax, st.ay);
  for (const [k, id] of [['a', 'btnA'], ['b', 'btnB'], ['c', 'btnC']]) { st[k] = Math.max(0, st[k] - dt); $(id).classList.toggle('on', st[k] > 0); }
  if (I.layout === 'fps') for (const k of ['F', 'Z', 'J', 'R']) { st[k] = Math.max(0, st[k] - dt); $('fp' + k).classList.toggle('on', st[k] > 0); }
  if (tapT > 0) { tapT -= dt; if (tapT <= 0) finger(null); }
}
/* 指のしるし。x,y は映像の中の座標 */
function finger(x, y, dn = true, hold = 0) { const f = $('finger'); if (x === null) { f.className = ''; tapT = 0; return; } f.style.transform = 'translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px)'; f.className = 'on' + (dn ? ' dn' : ''); if (hold) tapT = hold; }
const mid = e => { const r = e.getBoundingClientRect(), s = $('stage').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return L.rot ? [(y - s.top) / s.height * L.w, (s.right - x) / s.width * L.h] : [(x - s.left) / s.width * L.w, (y - s.top) / s.height * L.h]; };
const press = (e, hold = .34) => { if (!e) return; const [x, y] = mid(e); finger(x, y, true, hold); e.classList.add('on'); setTimeout(() => e.classList.remove('on'), 150); };
/* 部品 e の中の (u,v)=0〜1 の点に 指をおく */ D.on2 = (e, u, v, h = .12) => { const r = e.getBoundingClientRect(), s = $('stage').getBoundingClientRect(), x = L.rot ? r.right - v * r.width : r.left + u * r.width, y = L.rot ? r.top + u * r.height : r.top + v * r.height; if (L.rot) finger((y - s.top) / s.height * L.w, (s.right - x) / s.width * L.h, true, h); else finger((x - s.left) / s.width * L.w, (y - s.top) / s.height * L.h, true, h); };
D.press = press; D.tap = (x, y, h = .5) => finger(x, y, true, h);
const spy = (g, f) => { const em = g.emit; g.emit = function (s, t, ...a) { em.call(this, s, t, ...a); if (s === 0) f(t, a); }; };

/* 画面を直接さわる種目は、さわる所を指で見せる */
const HK = {
  oto(g) { g.onHit = q => { if (!g.lx) return; const p = R.project(q.l - 1.5, 0, 0); finger(p.x, p.y, true, q.h ? Math.min(3, q.h) : .16); }; },
  taiko(g) { const f = g.swing; g.swing = function (a, k) { f.call(this, a, k); if (a.s === 0) { press(g.pd[k], .16); A.play(k ? 'ka' : 'don'); } }; },
  river(g) { spy(g, (t, a) => { if (t === 'sk') press(g.oa[g.team ? g.side(0) : a[0]], .2); }); },
  flag(g) { let o = [0, 0]; spy(g, (t, a) => { if (t !== 'fg') return; const c = a[0] !== o[0] ? 'r' : 'w', v = c === 'r' ? a[0] : a[1]; o = a.slice(); press(document.querySelector('#gameui .fbtn button[data-k="' + c + '"][data-v="' + v + '"]'), .3); }); },
  quiz(g) { spy(g, (t, a) => { if (t === 'an') { g.my = a[1]; press(g.eB[a[1]], .5); } }); },
  haya(g) { spy(g, (t, a) => { if (t === 'bz') press(g.eZ, .5); else if (t === 'an') press(g.eB[a[1]], .7); }); },
  mina(g) { spy(g, (t, a) => { if (t === 'an') press(g.eB[a[1]], .7); else if (t === 'dn') press(document.querySelector('#gameui .pn [data-ok]'), .6); }); },
  /* ピンボール: 押している側の 画面の下に 指を出す */
  pin(g) { let k = -1; const f = () => {}; f.step = () => { const h = g.A[0].hl, n = h[0] ? 0 : h[1] ? 1 : -1; if (n >= 0 && n !== k) finger(L.w * (n ? .88 : .12), L.h * .84, true, .24); k = n; }; return f; },
  /* いあい斬り: タップ・はらう */
  iai(g) { spy(g, (t, a) => { if (t !== 'ct' && t !== 'sl') return; if (t === 'ct' && g.q.c === 'd') return; finger(L.w * .5, L.h * .72, true, .3); }); },
  /* 消しゴム落とし: 引いている 指 */
  keshi(g) { const f = () => {}; f.step = () => { const a = g.A[0], b = a.pc >= 0 && g.B[a.pc]; if (g.W.ph || a.ok || !(a.pw > .02) || !b) return; const d = 1 + a.pw * 3, p = R.project(b.x - Math.sin(a.an) * d, .2, b.z - Math.cos(a.an) * d); finger(p.x, p.y, true, .12); }; return f; },
  /* とりで防衛: 建てた所・送った札・つよくした所に 指を出す */
  toride(g) { const f = g.act2, C = TW.Toride.K; g.act2 = function (a, c) { if (a.s === 0) { if (c[0] === 'b') g.sel = c[2]; if (c[0] === 'b' || c[0] === 'u') { const p = R.project(C.wx(c[1] % C.CX), .1, C.wz(Math.floor(c[1] / C.CX))); finger(p.x, p.y, true, .55); } if (c[0] === 'e') press(g.uL.querySelectorAll('button[data-e]')[c[1]], .55); } return f.call(this, a, c); }; },
  choux(g) { spy(g, (t, a) => { const B = s => document.querySelector('#gameui .ask button' + s); if (t === 'cu' && a[0] >= 0) { g.sel = a[0]; g.key = ''; const q = g.pos[a[0]], p = R.project(q[0], q[1] + .35, q[2]); finger(p.x, p.y, true, .6); } if (t === 'tk') { press(a[1] < 0 ? B('.red') : B('[data-s="' + a[1] + '"]'), .5); g.sel = -1; } if (t === 'ac') press(B('[data-a="' + (a[0] ? 'y' : 'n') + '"]'), .5); }); },
  shot(g) { spy(g, (t, a) => { if (t === 'sh') { const p = R.project(a[0], a[1], -4); finger(p.x, p.y, true, .22); } }); },
  /* ゴルフ: 引いて → 上へはじく を、玉を打つ前に見せる */
  golf(g) {
    g.nolock = 1; const sh = g.shoot, bt = g.bot; let w = null, pa = g.A[0].aim; g.shoot = function (a, v, an) { if (a.s !== 0) return sh.call(this, a, v, an); if (!w) { w = { t: 0, v, a0: pa, a1: an }; a.aim = pa; } }; g.bot = function (a, b, h) { return a.s === 0 && w ? {} : bt.call(this, a, b, h); };
    const f = () => {}; f.step = dt => { const a = g.A[0]; if (!w) { pa = a.aim; return; } if (a.st !== 0) { w = null; g.sw.s = -.36; finger(null); return; } w.t += dt; const t = w.t, e = document.querySelector('#gameui .gpad'), c = e ? mid(e) : [L.w * .8, L.h * .6], pull = U.smooth(.55, 1.15, t) * (.75 + w.v * .05), go = U.clamp((t - 1.32) / .1, 0, 1); a.aim = w.a0 + U.wrap(w.a1 - w.a0) * U.smooth(0, .5, t); const s = -.36 - pull + go * (pull + .75); if (t > .4) finger(c[0], c[1] + (-s - .36) * L.rem * 6.2 - L.rem * 2, true); if (g.sw.s < -.24 && s >= -.24) { sh.call(g, a, w.v, w.a1); g.sw.s = .3; w = null; setTimeout(() => { if (D.g === g) { finger(null); g.sw.s = -.36; } }, 380); return; } g.sw.s = s; }; return f;
  }
};
})();
