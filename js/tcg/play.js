/* play.js — カードバトルの 画面(2): さわる所。カードを 使う・攻撃・進化・相手を えらぶ・説明の まど・はじめの手札
 *  カード: 上へ なぞって はなす / おして「使う」    攻撃: 仲間から 相手へ なぞる / 仲間を おして 相手を おす
 *  うごきは send([…]) で 送る(core.js の G.act と 同じ 形)。画面の 動きが おわっていないときは 早送りして、おわってから する(run) */
(function () {
'use strict';
const TW = window.TW, { U, HUD: H, Audio: A, Layout: L, Input: I } = TW, App = TW.App, G = TW.Tcg, K = G.K, P = G.Game.prototype, esc = U.esc, mk = G.mk, an = G.an, px = v => v.toFixed(1) + 'px';
const WHY = { turn: 'いまは 相手の番です', pp: '気力が たりません', full: '場が いっぱいです', tgt: 'えらべる 仲間が いません', no: 'いまは 使えません' };
const SAY = { e: '相手の仲間を', a: '味方の仲間を', x: '相手の仲間か リーダーを' };

/* ---------- どこを さわったか ---------- */
P.hit = function (x, y, ref) {
  const v = this.v, B = v.B0, inC = q => Math.abs(x - q.x) < B.cw * q.s / 2 && y > q.y - B.ch * q.s / 2 && y < q.y + B.ch * q.s / 2 + B.u; if (!ref && v.face && !v.ask && !(v.sel && v.sel.k !== 'h' && v.infO)) { const s = v.sel && v.sel.k === 'h' ? v.sel.H : null; if (s && inC(s)) return { k: 'h', H: s }; for (let i = v.Hd.length - 1; i >= 0; i--) if (v.Hd[i] !== s && inC(v.Hd[i])) return { k: 'h', H: v.Hd[i] }; }
  let b = null, bd = 1e9; v.U.forEach(e => { const dx = Math.abs(x - e.x) / (B.uw * .5), dy = Math.abs(y - e.y) / (B.uh * .5), d = Math.max(dx, dy); if (d < (ref ? 1.25 : 1.05) && d < bd) { bd = d; b = e; } }); if (b) return { k: 'u', id: b.id, e: b };
  for (const s of [0, 1]) { const q = B.ld[s], m = 2.6 * B.u, x0 = Math.min(q.hx - q.hs / 2, ...q.l.map(l => l[1] - m)), x1 = Math.max(q.hx + q.hs / 2, ...q.l.map(l => l[1] + m)), y1 = q.l[0][2] + B.u, y0 = q.l[0][2] - q.s - B.u; if (x > x0 && x < x1 && y > (s ? y0 : -9e9) && y < y1) return { k: 'l', t: s ? v.bt : 1 - v.bt }; } return null;
};
const refOf = h => !h ? 0 : h.k === 'u' ? h.id : h.k === 'l' ? -h.t - 1 : 0;

/* ---------- 指・マウス ---------- */
P.bind = function () {
  const v = this.v, r = v.r; let pid = null, sx = 0, sy = 0, tg = null, was = false, mv = false; const at = e => { const q = L.pt(e); return [q.x, q.y]; }, UIQ = 'button,.tb-i,.tb-q,.tb-mu,.tb-hs';
  const end = () => { pid = null; tg = null; if (v.drag) { v.drag = null; this.layH(); } this.arrow(); this.marks1(); };
  r.addEventListener('pointerdown', e => {
    if (e.button || (pid !== null && e.pointerId !== pid)) return; if (e.target.closest && e.target.closest(UIQ)) return; if (this.vsBusy()) return; const [x, y] = at(e); v.mouse = e.pointerType === 'mouse'; if (this.busy() && this.canAct()) v.ff = 1; A.unlock();
    if (v.ask) { const ref = refOf(this.hit(x, y, 1)); if (v.ask.l && v.ask.l.includes(ref)) this.askPick(ref); else if (v.ask.l) { A.play('ng'); this.say('光っている 仲間を えらんでください'); } return; }
    const h = this.hit(x, y), s = v.sel; if (s && s.k === 'u' && !s.hv && h && h.k !== 'h') { const ref = refOf(h), e0 = v.U.get(s.id); if (e0 && ref !== s.id && e0.p === v.me && e0.reach && (e0.reach.length || (ref < 0 && this.canAct())) && (ref < 0 ? -ref - 1 !== v.bt : h.e.p !== v.me && !this.v.B0.side(h.e.p))) { if (e0.reach.includes(ref)) { this.run(() => this.doAtk(s.id, ref)); return; } this.whyAtk(e0, ref); return; } }
    if (!h || h.k === 'l') { if (s) A.play('back'); this.unsel(); return; } was = !!s && !s.hv && (h.k === 'h' ? s.H === h.H : s.id === h.id); this.pick(h.k === 'h' ? { k: 'h', H: h.H } : { k: 'u', id: h.id }); if (!was) A.play('cflip'); tg = h; pid = e.pointerId; sx = x; sy = y; mv = false; try { r.setPointerCapture(pid); } catch (x) { /* */ }
  });
  r.addEventListener('pointermove', e => {
    const [x, y] = at(e); if (pid === null) { if (e.pointerType === 'mouse') this.hover(x, y, e); return; } if (e.pointerId !== pid || !tg) return; const B = v.B0, dx = x - sx, dy = y - sy; if (Math.hypot(dx, dy) > 9) mv = true;
    if (tg.k === 'h') {
      if (!v.drag) { if (sy - y > B.u * 2.4 && (y < B.yH || -dy > Math.abs(dx) * 1.1)) { const i = v.Hd.indexOf(tg.H), S = this.tbl.s, w = !this.canAct() ? 'turn' : i < 0 ? 'no' : G.why(S, v.me, i); if (w && !this.busy()) { if (!tg.no) { tg.no = 1; A.play('ng'); this.say(WHY[w]); } return; } v.drag = { k: 'h', H: tg.H, on: 1, x, y }; this.infOff(); this.marks1(); } else if (Math.abs(dx) > B.cw * .3 && Math.abs(dy) < B.ch * .5) { const h = this.hit(x, y); if (h && h.k === 'h' && h.H !== tg.H) { tg = h; was = false; sx = x; this.pick({ k: 'h', H: h.H }); A.play('cflip'); } } }
      if (v.drag) { v.drag.x = x; v.drag.y = y; v.drag.up = y < B.yH - B.u * .5; this.layH(); this.aimAt(refOf(this.hit(x, y, 1))); }
    } else if (tg.k === 'u') { const e0 = v.U.get(tg.id); if (!e0 || e0.p !== v.me) return; if (!v.drag && mv) { if (!this.canAct()) { if (!tg.no && v.me >= 0) { tg.no = 1; this.say(WHY.turn); } return; } if (!e0.reach || !e0.reach.length) { if (!tg.no && !this.busy()) { tg.no = 1; this.whyAtk(e0, 0); } return; } v.drag = { k: 'a', id: tg.id, on: 1, x, y }; this.infOff(); this.marks1(); } if (v.drag) { v.drag.x = x; v.drag.y = y; this.aimAt(refOf(this.hit(x, y, 1))); } }
  });
  r.addEventListener('pointerup', e => {
    if (e.pointerId !== pid) return; const [x, y] = at(e), d = v.drag, B = v.B0, t = tg, w = was, m = mv; if (d && d.k === 'h') { const ref = refOf(this.hit(x, y, 1)), up = y < B.yH - B.u * .5; end(); if (up) this.run(() => this.doPlay(d.H, ref)); else this.unsel(); return; }
    if (d && d.k === 'a') { const ref = refOf(this.hit(x, y, 1)); end(); if (ref && ref !== d.id) { const e0 = v.U.get(d.id); if (e0 && e0.reach.includes(ref)) this.run(() => this.doAtk(d.id, ref)); else if (e0 && (ref > 0 ? v.U.get(ref) && !B.side(v.U.get(ref).p) : -ref - 1 !== v.bt)) this.whyAtk(e0, ref); } this.unsel(); return; } end(); if (t && w && !m) { A.play('back'); this.unsel(); }
  });
  r.addEventListener('pointercancel', e => { if (e.pointerId === pid) { end(); this.unsel(); } }); r.addEventListener('pointerleave', () => { if (pid === null) this.hover(-99, -99); }); r.addEventListener('contextmenu', e => e.preventDefault());
  v.end.onclick = () => { if (this.vsBusy()) return; if (!this.canAct() && !this.busy()) { if (v.me >= 0 && this.tbl && !this.tbl.s.ov) { A.play('ng'); this.say(this.tbl.s.P[v.me].dn ? 'もう 番を おわっています' : WHY.turn); } return; } this.run(() => { if (!this.canAct()) return; A.play('ok'); this.unask(); this.send(['x']); }); };
  v.epE.onclick = () => { if (v.me < 0 || this.vsBusy()) return; if (v.ask) { this.unask(); return; } const s = v.sel; this.run(() => { const e = s && s.k === 'u' && !s.hv && v.U.get(s.id); if (e && e.p === v.me && !e.u.e && G.C[e.c].k === 'f') this.doEvo(e.id); else this.askEvo(); }); };
  v.hs.onclick = e => { const q = e.target.closest('[data-c]'); if (!q) return; A.play('ui'); this.pick({ k: 'c', c: +q.dataset.c }); }; v.ot.onclick = () => { A.play('ui'); this.unsel(); this.open(1 - v.k); };
  /* パソコンの キー: 数字=手札 Enter=使う E=番を おわる Esc=やめる */
  I.onKey = c => { if (this.v !== v || !this.tbl) return false; const m = /^(?:Digit|Numpad)([1-9])$/.exec(c); if (m) { const q = v.Hd[+m[1] - 1]; if (q && v.face && !v.ask) { A.play('cflip'); if (v.sel && v.sel.H === q && !v.sel.hv) this.unsel(); else this.pick({ k: 'h', H: q }); } return true; } if (c === 'Enter' && v.sel && v.sel.k === 'h') { const q = v.sel.H; this.run(() => this.doPlay(q, 0)); return true; } if (c === 'KeyE') { v.end.click(); return true; } return false; };
};
/* Esc(main.js から): えらんでいる物を やめる。なければ メニュー */ P.esc = function () { const v = this.v; if (!v || !(v.ask || (v.sel && !v.sel.hv))) return false; A.play('back'); this.unask(); this.unsel(); return true; };
/* マウスを のせた時: カードが 上がって 説明が 出る */
P.hover = function (x, y) { const v = this.v; if (v.ask || (v.sel && !v.sel.hv) || this.vsBusy() || v.k < 0) return; const h = this.hit(x, y); if (h && h.k === 'h') { if (!v.sel || v.sel.H !== h.H) this.pick({ k: 'h', H: h.H, hv: 1 }); v.hvU = 0; } else if (h && h.k === 'u') { if (v.hvU !== h.id) { v.hvU = h.id; v.hvT = .28; if (v.sel) this.unsel(); } } else { v.hvU = 0; if (v.sel) this.unsel(); } };

/* ---------- 動きが おわってから する ---------- */
P.run = function (f) { const v = this.v; if (this.busy()) { v.ff = 1; v.todo = f; return; } f(); };
P.send = function (Q) { const v = this.v; v.pend = this.tbl.n; v.pendT = this.simT; const q = Q[0] === 'p' ? v.Hd[Q[1]] : null; this.unsel(); this.emit(this.me, 'ac', v.k, Q); if (q && this.tbl.n === v.pend) q.el.classList.add('pd'); this.state(); };
const can0 = P.canAct; P.canAct = function () { const v = this.v; if (v.pend !== undefined && this.tbl && v.pend === this.tbl.n && this.simT - v.pendT < 2.5) return false; return can0.call(this); };

/* ---------- えらぶ・やめる ---------- */
P.pick = function (s) { const v = this.v; v.sel = s; this.layH(); this.info(); this.marks1(); };
P.unsel = function () { const v = this.v; if (!v || !v.sel) { if (v) this.infOff(); return; } v.sel = null; v.hvU = 0; this.layH(); this.infOff(); this.marks1(); };
/* 光らせる: えらべる 相手 */
P.marks1 = function () {
  const v = this.v; if (v.k < 0) return; const S = this.tbl.s; v.r.classList.toggle('tb-see', v.me < 0 && !this.demo && this.W.T.length < 2); let l = []; /* えらんでいる間に そのカードや 仲間が なくなったら やめる */ if (v.ask && !this.busy() && ((v.ask.k === 'p' && !v.Hd.includes(v.ask.q)) || (v.ask.k === 'e' && !v.U.has(v.ask.id)) || !this.canAct())) { this.unask(); return; } if (v.ask) { if (v.ask.l) { l = v.ask.get ? v.ask.get() : v.ask.l; v.ask.l = l; } } else if (this.canAct()) { const d = v.drag, s = v.sel; if ((d && d.k === 'a') || (s && s.k === 'u' && !s.hv && !d)) { const e = v.U.get(d ? d.id : s.id); if (e && e.p === v.me) l = e.reach || []; } else if (d && d.k === 'h') { const i = v.Hd.indexOf(d.H), H1 = S.P[v.me].hd[i]; if (H1) { const x = { p: v.me, cb: S.P[v.me].cb, z: G.cost(S, v.me, H1)[1], b: H1.b }, C = G.C[H1.c]; if (!G.choice(S, C, 'P', x)) { const n = G.needs(S, C, 'P', x); if (n.length === 1) l = G.tgs(S, v.me, n[0]); } } } }
  v.tgl = l; v.U.forEach(e => e.el.classList.toggle('tu-T', l.includes(e.id))); v.le[0].classList.toggle('tg', l.includes(-(2 - v.bt))); v.le[1].classList.toggle('tg', l.includes(-(1 + v.bt))); v.r.classList.toggle('tb-drop', !!(v.drag && v.drag.k === 'h' && v.drag.up)); v.U.forEach(e => e.el.classList.toggle('tu-S', !!(v.sel && v.sel.k === 'u' && v.sel.id === e.id) || !!(v.drag && v.drag.id === e.id)));
  v.ot.classList.toggle('on', this.W.T.length > 1 && (v.me < 0 || !!S.ov)); this.muDraw();
};
P.aimAt = function (ref) { const v = this.v, ok = v.tgl && v.tgl.includes(ref) ? ref : 0; if (v.drag && v.drag.up !== v.upW) { v.upW = v.drag.up; v.r.classList.toggle('tb-drop', !!v.drag.up && v.drag.k === 'h'); } if (v.aim1 !== ok) { v.aim1 = ok; v.U.forEach(e => e.el.classList.toggle('tu-M', e.id === ok)); v.le.forEach((e, s) => e.classList.toggle('am', ok === -((s ? v.bt : 1 - v.bt) + 1))); if (ok) { A.play('ui'); H.vib(12); } } this.arrow(); };
P.arrow = function () { const v = this.v, d = v.drag, s = v.ar; if (!d || d.k !== 'a') { if (v.arO) { v.arO = 0; s.classList.remove('on'); } if (!d && v.aim1) { v.aim1 = 0; v.U.forEach(e => e.el.classList.remove('tu-M')); v.le.forEach(e => e.classList.remove('am')); } return; } const e = v.U.get(d.id); if (!e) return; const u = v.B0.u, tp = v.aim1 ? this.pos(v.aim1) : [d.x, d.y], x0 = e.x, y0 = e.y, dx = tp[0] - x0, dy = tp[1] - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, b = Math.min(4 * u, l * .16) * (dx < 0 ? 1 : -1), mx = (x0 + tp[0]) / 2 + nx * b, my = (y0 + tp[1]) / 2 + ny * b, ex = tp[0] - mx, ey = tp[1] - my, el = Math.hypot(ex, ey) || 1, hx = ex / el, hy = ey / el, w = .75 * u, hw = 1.9 * u, hl = 2.6 * u, bx = tp[0] - hx * hl, by = tp[1] - hy * hl; const f = n => n.toFixed(1), D = 'M' + f(x0 + nx * w * .5) + ' ' + f(y0 + ny * w * .5) + 'Q' + f(mx + nx * w) + ' ' + f(my + ny * w) + ' ' + f(bx - hy * w) + ' ' + f(by + hx * w) + 'L' + f(bx - hy * hw) + ' ' + f(by + hx * hw) + 'L' + f(tp[0]) + ' ' + f(tp[1]) + 'L' + f(bx + hy * hw) + ' ' + f(by - hx * hw) + 'L' + f(bx + hy * w) + ' ' + f(by - hx * w) + 'Q' + f(mx - nx * w) + ' ' + f(my - ny * w) + ' ' + f(x0 - nx * w * .5) + ' ' + f(y0 - ny * w * .5) + 'Z'; v.arO = 1; s.setAttribute('class', 'tb-ar on' + (v.aim1 ? ' ok' : '')); s.querySelectorAll('path').forEach(p => p.setAttribute('d', D)); };

/* ---------- カードを 使う・進化・攻撃 ---------- */
P.doPlay = function (q, ref) { const v = this.v, S = this.tbl.s, i = v.Hd.indexOf(q); if (i < 0 || v.me < 0) return; const w = !this.canAct() ? 'turn' : G.why(S, v.me, i); if (w) { A.play('ng'); this.say(WHY[w] || WHY.no); this.unsel(); return; } this.askOn({ k: 'p', q, c: q.c, w: 'P', T: {}, ref }); };
P.doEvo = function (id) { const S = this.tbl.s, v = this.v, Q = S.P[v.me]; if (!this.canAct()) { A.play('ng'); this.say(WHY.turn); return; } if (!G.canEvo(S, v.me)) { A.play('ng'); this.say(!Q.ep ? '進化は もう 使いきりました' : Q.eu ? '進化は 1つの番に 1回です' : '進化は ' + K.ET + '番めの 番から できます（あと' + (K.ET - Q.tt) + '番）', 1900); return; } const e = v.U.get(id); if (!e || e.p !== v.me || e.u.e || G.C[e.c].k !== 'f') return; this.askOn({ k: 'e', id, c: e.c, w: 'E', T: {} }); };
P.askEvo = function () { const v = this.v, S = this.tbl.s, Q = S.P[v.me]; if (!this.canAct() || !G.canEvo(S, v.me)) { this.doEvo(0); return; } const get = () => this.tbl.s.P[v.me].bd.filter(u => !u.e && G.C[u.c].k === 'f').map(u => u.u); if (!get().length) { A.play('ng'); this.say('進化させる 仲間が いません'); return; } A.play('ui'); this.unsel(); v.ask = { l: get(), get, f: id => { v.ask = null; this.askUI(); this.doEvo(id); }, tx: '進化させる 仲間を えらんでください' }; this.askUI(); this.marks1(); };
P.doAtk = function (id, ref) { const v = this.v, S = this.tbl.s, u = v.me >= 0 && S.P[v.me].bd.find(q => q.u === id); if (!u || !this.canAct()) return; if (!G.reach(S, v.me, u).includes(ref)) { this.whyAtk(v.U.get(id), ref); return; } this.send(['a', id, ref]); };
/* 攻撃できない わけ */
const atkReason = {
  amulet: 'お守りは攻撃できません', frozen: 'こおっていて攻撃できません',
  locked: 'この仲間は攻撃できません', zero: '攻撃が0なので攻撃できません',
  spent: 'この番はもう攻撃しました'
};
const guarded = (S, t) => G.fols(S, 1 - t).some(q => q.k.includes('G') && !q.k.includes('H'));
const nextLeader = 'リーダーを狙えるのは次の自分の番からです';
P.whyAtk = function (e, ref) {
  const S = this.tbl.s, v = this.v, u = e && S.P[v.me] && S.P[v.me].bd.find(q => q.u === e.id);
  A.play('ng');
  if (!u || !this.canAct()) { this.say(WHY.turn); return; }
  let t = atkReason[G.attackBlock(u)];
  if (!t) {
    if (ref && guarded(S, v.bt)) t = '「まもり」を持つ仲間を先に攻撃してください';
    else if (ref <= 0 && G.waitLeader(u)) t = nextLeader;
    else if (ref > 0) t = 'かくれている仲間は攻撃できません';
    else t = '攻撃できる相手がいません';
  }
  this.say(t, 1900);
};
// 場の仲間を選んだとき、光る枠と同じ攻撃先を文字でも表示する。
function attackNote(S, p, u) {
  const blocked = G.attackBlock(u);
  if (blocked) return blocked === 'frozen' ? '' : atkReason[blocked];
  const targets = G.reach(S, p, u);
  if (targets.some(id => id < 0)) return targets.length > 1 ? '相手の仲間とリーダーを攻撃できます' : '相手のリーダーを攻撃できます';
  if (guarded(S, S.P[p].t)) return '今は「まもり」の仲間だけを攻撃できます';
  return targets.length ? '今は仲間のみ。次の自分の番からリーダーも狙えます' : nextLeader;
}


/* ---------- 相手・どちらか を えらぶ ---------- */
P.askOn = function (a) { this.unsel(); this.v.ask = a; this.askStep(); };
P.askStep = function () {
  const v = this.v, a = v.ask, S = this.tbl.s, p = v.me, Q = S.P[p], C = G.C[a.c]; let x, src = 0; if (a.k === 'p') { const i = v.Hd.indexOf(a.q), H1 = Q.hd[i]; if (i < 0 || !H1 || H1.c !== a.c) { this.unask(); return; } x = { p, cb: Q.cb, z: G.cost(S, p, H1)[1], b: H1.b }; a.i = i; } else { const u = Q.bd.find(q => q.u === a.id); if (!u) { this.unask(); return; } x = { p, u }; src = u.u; } if (a.ch !== undefined) x.ch = a.ch;
  const ch = G.choice(S, C, a.w, x); if (ch && a.ch === undefined) { a.l = null; a.cho = [1, 2].map(k => ({ t: G.opT(ch[k], a.c), ok: C.k !== 's' || a.k !== 'p' || G.needs(S, C, a.w, Object.assign({}, x, { ch: k - 1 })).every(q => G.tgs(S, p, q, src).length) })); this.askUI(); this.marks1(); return; }
  a.cho = null; for (const code of G.needs(S, C, a.w, x)) { if (a.T[code] !== undefined) continue; const get = () => G.tgs(this.tbl.s, p, code, src), l = get(); if (!l.length) continue; if (a.ref && l.includes(a.ref)) { a.T[code] = a.ref; a.ref = 0; continue; } a.ref = 0; a.code = code; a.l = l; a.get = get; a.f = r => { a.T[code] = r; a.l = null; a.get = null; this.askStep(); }; const f = code.slice(2); a.tx = SAY[code[0]] + ' えらんでください'; this.askUI(); this.marks1(); return; }
  const R1 = a.k === 'p' ? ['p', a.i, a.T, a.ch || 0] : ['e', a.id, a.T, a.ch || 0]; v.ask = null; this.askUI(); this.send(R1);
};
P.askPick = function (ref) { const a = this.v.ask; if (!a || !a.f) return; A.play('ok'); H.vib(15); this.run(() => { if (this.v.ask === a && a.f) a.f(ref); }); };
P.unask = function () { const v = this.v; if (!v.ask) return; v.ask = null; this.askUI(); this.layH(); this.marks1(); };
P.askUI = function () {
  const v = this.v, a = v.ask, e = v.qE, B = v.B0; v.r.classList.toggle('tb-ask', !!a); if (!a) { e.className = 'tb-q'; e.innerHTML = ''; return; } const x0 = B.po ? B.X0 : B.hand[0], w = B.po ? B.W : B.hand[1] - B.hand[0]; e.style.left = px(x0); e.style.width = px(w); e.style.top = px(B.yH + .1 * B.u); e.style.height = px(B.HH - .4 * B.u); e.className = 'tb-q on' + (a.cho ? ' cho' : '');
  e.innerHTML = (a.c !== undefined ? '<div class="tq-c" style="font-size:' + px(Math.min(B.ce * .8, B.HH * .062)) + '">' + G.card$(a.c) + '</div>' : '') + '<div class="tq-b"><p>' + (a.cho ? 'どちらかを えらんでください' : a.tx) + '</p>' + (a.cho ? '<div class="tq-s">' + a.cho.map((q, k) => '<button class="btn" data-ch="' + k + '"' + (q.ok ? '' : ' disabled') + '>' + esc(q.t) + '</button>').join('') + '</div>' : '') + '<button class="btn sm no">やめる</button></div>';
  e.querySelector('.no').onclick = () => { A.play('back'); this.unask(); }; e.querySelectorAll('[data-ch]').forEach(b => { b.onclick = () => { A.play('ok'); a.ch = +b.dataset.ch; this.run(() => { if (v.ask === a) this.askStep(); }); }; });
};

/* ---------- 説明の まど ---------- */
P.infOff = function () { const v = this.v; if (!v.infO) return; v.infO = 0; v.inf.className = 'tb-i'; v.inf.innerHTML = ''; v.r.classList.remove('tb-uinf'); };
P.info = function () {
  const v = this.v, s = v.sel, B = v.B0, S = this.tbl.s, e = v.inf; if (!s) { this.infOff(); return; } const hand = s.k === 'h', E = s.k === 'u' ? v.U.get(s.id) : null; if (s.k === 'u' && !E) { this.unsel(); return; } const c = hand ? s.H.c : E ? E.c : s.c, C = G.C[c], my = v.me >= 0; let st = '', bt = '', nt = '';
  if (hand) { const i = v.Hd.indexOf(s.H), H1 = S.P[v.pv].hd[i], w = !my ? 'x' : this.busy() ? '' : !this.canAct() ? 'turn' : i < 0 ? 'no' : G.why(S, v.me, i), co = H1 && H1.c === c ? G.cost(S, v.pv, H1)[0] : C.co; st = 'コスト<b' + (co < C.co ? ' class="up"' : '') + '>' + co + '</b>' + (C.k === 'f' ? '攻撃<b>' + C.a + '</b>体力<b>' + C.h + '</b>' : C.k === 's' ? '術' : 'お守り'); if (H1 && H1.b && C.bo && C.bo !== 'c') nt = '<p class="ti-w">しお: いま +' + H1.b + '</p>'; if (my) bt = w ? '<em>' + (WHY[w] || '') + '</em>' : '<button class="btn red" data-go>使う</button>'; }
  else if (E) { const u = E.u, own = E.p === v.me && my, C1 = C.k === 'f'; st = C1 ? '攻撃<b' + (G.atk(u) > C.a ? ' class="up"' : G.atk(u) < C.a ? ' class="dw"' : '') + '>' + G.atk(u) + '</b>体力<b' + (u.h < u.m ? ' class="dw"' : u.m > C.h ? ' class="up"' : '') + '>' + u.h + '<small>/' + u.m + '</small></b>' : 'お守り' + (C.ct ? 'のこり<b>' + u.n + '</b>' : ''); const add = [...(u.k || '')].filter(k => !C.kw.includes(k)), lost = [...C.kw].filter(k => !(u.k || '').includes(k)); if (add.length) nt += '<p class="ti-w">もらった力: ' + add.map(k => G.KW[k][0]).join('・') + '</p>'; if (lost.length) nt += '<p class="ti-w">なくなった力: ' + lost.map(k => G.KW[k][0]).join('・') + '</p>'; if (u.z) nt += '<p class="ti-w">こおっています</p>'; if (own && C1 && !u.e && G.canEvo(S, v.me) && this.canAct()) bt = '<button class="btn red" data-ev>進化する <small>+' + C.ev[0] + '/+' + C.ev[1] + '</small></button>'; if (u.e) st += '<i>進化ずみ</i>'; if (this.md === 2 || !my) st += '<i style="background:' + this.col(this.slotOf(E.p)) + '">' + esc(this.nm(this.slotOf(E.p))) + '</i>'; }
  else st = 'コスト<b>' + C.co + '</b>' + (C.k === 'f' ? '攻撃<b>' + C.a + '</b>体力<b>' + C.h + '</b>' : C.k === 's' ? '術' : 'お守り');
  if (E && my && E.p === v.me && C.k === 'f' && this.canAct()) {
    const live = S.P[v.me].bd.find(q => q.u === E.id);
    const note = live && attackNote(S, v.me, live);
    if (note) nt = '<p class="ti-attack">' + note + '</p>' + nt;
  }
  const gl = G.gloss(c), rel = G.rel(c), html = '<header style="--cc:' + G.CL[C.c].c + ';--cd:' + G.CL[C.c].d + '"><b>' + esc(G.nm(c)) + '<small>' + (C.tk?'追加カード':G.RN[C.r]) + '</small></b><span>' + st + '</span><button class="x" aria-label="閉じる">✕</button></header><div class="ti-x">' + nt + '<div class="ti-y">' + G.html(c) + (C.k === 'f' && !(E && E.u.e) ? '<p class="ti-v"><b class="tc-w">進化</b>+' + C.ev[0] + '/+' + C.ev[1] + '</p>' : '') + '</div>' + (gl.length ? '<dl>' + gl.map(q => '<dt>' + q[0] + '</dt><dd>' + q[1] + '</dd>').join('') + '</dl>' : '') + (rel.length ? '<div class="ti-z">' + rel.map(q => '<p><u style="' + G.artS(q) + '"></u><b>' + esc(G.nm(q)) + '</b>' + (G.C[q].k === 'f' ? 'コスト' + G.C[q].co + ' ' + G.C[q].a + '/' + G.C[q].h : 'コスト' + G.C[q].co) + '<br><small>' + esc(G.plain(q)) + '</small></p>').join('') + '</div>' : '') + '</div>' + (bt ? '<footer>' + bt + '</footer>' : ''), key = html + '|' + (hand ? s.H.id : s.id || s.c); /* 中身が 同じなら 作りなおさない(おしている ボタンが きえないように) */ const nw = v.infK !== key || !v.infO; if (nw) { v.infK = key; e.innerHTML = html; }
  /* 手札: 横長は 左、縦長は カードの 上。場の仲間: 手札の 上に かさねる(攻撃する 相手を かくさない) */
  const q = e.style; q.top = q.bottom = q.height = q.maxHeight = ''; const cls = hand || s.k === 'c' ? 'h' : 'u'; if (cls === 'h') { if (B.po) { q.left = px(B.X0); q.width = px(B.W); const y = hand ? B.yH - 3.2 * B.u : B.yH; q.bottom = px(B.h - y); q.maxHeight = px(Math.min(30 * B.u, y - B.it - B.TH)); } else { q.left = px(hand && s.H.x < B.w * .42 ? B.X1 - 23 * B.u : B.X0); q.width = px(23 * B.u); q.top = px(B.it + 5.1 * B.u); q.maxHeight = px(B.yH - B.it - 5.4 * B.u); } } else { const x0 = B.po ? B.X0 : B.hand[0], w = B.po ? B.W : B.hand[1] - B.hand[0]; q.left = px(x0); q.width = px(w); q.bottom = px(B.ib + .2 * B.u); q.maxHeight = px(B.HH + (B.po ? 1.2 : .6) * B.u); q.height = B.po ? px(B.HH) : px(B.HH - .3 * B.u); }
  e.className = 'tb-i on ' + cls; v.infO = 1; v.r.classList.toggle('tb-uinf', cls === 'u'); if (!nw) return; e.querySelector('.x').onclick = () => { A.play('back'); this.unsel(); }; const g = e.querySelector('[data-go]'), w = e.querySelector('[data-ev]'); if (g) g.onclick = () => { const H1 = s.H; this.run(() => this.doPlay(H1, 0)); }; if (w) w.onclick = () => { const id = s.id; this.run(() => this.doEvo(id)); };
};
P.inf0 = function () { if (this.v.ask) this.askUI(); if (this.v.sel) this.info(); this.muDraw(1); };

/* ---------- はじめの手札 ---------- */
P.muOn = function () { const v = this.v; v.muS = new Set(); v.muK = ''; this.muDraw(); };
P.muDraw = function (re) {
  const v = this.v, t = this.tbl; if (!t || !v.mu) return; const S = t.s, e = v.mu, on = v.me >= 0 && S.ph === 'mu' && !this.demo, me = on && S.P[v.me], B = v.B0; if (!on) { if (v.muK) { v.muK = ''; e.className = 'tb-mu'; setTimeout(() => { if (this.v && !this.v.muK) e.innerHTML = ''; }, 260); } return; } const k = me.mu ? 'w' : 's'; if (v.muK === k && !re) return; v.muK = k; const fs = B.po ? Math.min(B.W * .308 / 10, 1.3 * B.u) : Math.min(B.W * .0308, (B.h - B.it - B.ib - 19.2 * B.u) / 13.34, 1.6 * B.u), fi = S.P[v.me].t === S.ft;
  if (k === 'w') { e.innerHTML = '<div class="tm-b w"><p>' + (this.md === 2 ? 'みんなを' : '相手を') + ' まっています…</p></div>'; e.className = 'tb-mu on w'; return; }
  e.innerHTML = '<div class="tm-b"><h3><em class="' + (fi ? 'f' : 's') + '">' + (fi ? '先攻' : '後攻') + '</em>はじめの 手札</h3><p>' + (fi ? 'さきに 番が 来ます。進化は 2回' : 'あとから 番が 来ます。最初に 2枚 引けて、進化は 3回') + '</p><div class="tm-c" style="font-size:' + px(fs) + '">' + me.hd.map((q, i) => '<div>' + G.card$(q.c, {tag:'button', cls:v.muS.has(i)?'rd':'', at:'data-i="'+i+'"'}) + '<button class="j-redraw" data-i="'+i+'" aria-pressed="'+v.muS.has(i)+'">'+(v.muS.has(i)?'もどす':'引き直す')+'</button></div>').join('') + '</div><p class="tm-h">カードをタップで能力を確認</p><button class="btn red">' + (v.muS.size ? v.muS.size + '枚 かえて はじめる' : 'このまま はじめる') + '</button></div>'; e.className = 'tb-mu on';
  const box=e.querySelector('.tm-b'), cards=box.querySelector('.tm-c');
  const excess=box.offsetHeight+B.it+(L.ins[2]||0)-B.h;
  if(excess>0) cards.style.fontSize=px(Math.max(B.u*.52,fs-(excess+3)/15));
  e.querySelectorAll('.tm-c .tc').forEach(card => {
    card.onclick = () => {
      const id=me.hd[+card.dataset.i].c;
      A.play('ui');
      const panel=document.createElement('div');
      panel.className='j-read';
      panel.innerHTML='<article class="ti-b" role="dialog" aria-label="カードの能力"><button class="x" aria-label="閉じる">×</button>'+G.info$(id)+'</article>';
      e.appendChild(panel);
      panel.onclick=ev=>{if(ev.target===panel||ev.target.closest('.x'))panel.remove();};
    };
  });
  e.querySelectorAll('.j-redraw').forEach(b=>{
    b.onclick=()=>{
      const i=+b.dataset.i, swap=!v.muS.has(i);
      if(swap) v.muS.add(i); else v.muS.delete(i);
      A.play('cflip');
      b.previousElementSibling.classList.toggle('rd',swap);
      b.setAttribute('aria-pressed',String(swap));
      b.textContent=swap?'もどす':'引き直す';
      e.querySelector('.btn').textContent=v.muS.size?v.muS.size+'枚 かえて はじめる':'このまま はじめる';
    };
  });
  e.querySelector('.btn').onclick = () => { if (v.muSent && this.simT - v.muSent < 2) return; v.muSent = this.simT; A.play('ok'); this.emit(this.me, 'ac', v.k, ['m', [...v.muS]]); };
};
/* 説明の映像: 「あなた」の 指の うごきを 見せる(CPUが きめた うごきを、少し まえから なぞる) */
P.demo1 = function () {
  const v = this.v, t = this.tbl, h = this.th[0], B = v.B0, D = TW.Demo; if (!t) return; if (!h || !h.a || h.p !== v.pv || this.busy() || h.n !== t.n) { if (v.dA) { v.dA = 0; v.sel = v.drag = null; v.aim1 = 0; this.layH(); this.arrow(); } return; }
  const Q = h.a, q = U.clamp((this.simT - h.t0) / .8, 0, 1), e = U.smooth(.35, .85, q); v.dA = 1; if (Q[0] === 'p') { const c = v.Hd[Q[1]]; if (!c) return; if (q < .32) { if (!v.sel) { v.sel = { k: 'h', H: c, hv: 1 }; this.layH(); v.dX = [c.x, c.y]; } D.tap(c.x, c.y, .12); } else { v.sel = null; const s = v.dX || [c.x, c.y], x = U.lerp(s[0], B.w / 2, e), y = U.lerp(s[1], B.my + B.uh * .2, e); v.drag = { k: 'h', H: c, on: 1, x, y }; this.layH(); D.tap(x, y, .12); } }
  else if (Q[0] === 'a') { const u = v.U.get(Q[1]); if (!u) return; const [x1, y1] = this.pos(Q[2]), x = U.lerp(u.x, x1, e), y = U.lerp(u.y, y1, e); v.drag = { k: 'a', id: Q[1], on: 1, x, y }; if (q > .1) this.arrow(); D.tap(x, y, .12); } else if (Q[0] === 'e') { const u = v.U.get(Q[1]), f = q < .5; if (u) D.tap(f ? B.ep[0] + B.ep[2] / 2 : u.x, f ? B.ep[1] + B.ep[3] / 2 : u.y, .12); } else if (Q[0] === 'x' && q > .4) D.tap(B.end[0] + B.end[2] / 2, B.end[1] + B.end[3] / 2, .12);
};
/* 毎フレーム */
P.play1 = function (dt) { const v = this.v; if (this.demo || v.k < 0) return; if (v.hvU && !v.sel && (v.hvT -= dt) < 0) { const e = v.U.get(v.hvU); if (e) this.pick({ k: 'u', id: v.hvU, hv: 1 }); v.hvU = 0; } if (v.pend !== undefined && v.pend === this.tbl.n && this.simT - v.pendT > 2.5) { v.pend = undefined; v.Hd.forEach(q => q.el.classList.remove('pd')); this.state(); } const t = this.tbl, S = t.s; 
  if (S.ov && v.me >= 0 && !this.rec1 && this.cfg.pl[this.me] && !this.cfg.pl[this.me].b) {
    this.rec1 = 1;
    const player = S.P[v.me];
    G.Rewards.battle(this.cfg, { w: S.ov.w, team: player.t, school: player.c, round: Math.ceil(S.tn / 2), reason: S.ov.r });
  }
  if (v.at0 !== t.n + '|' + v.n) { v.at0 = t.n + '|' + v.n; if (v.sel && v.sel.k === 'u' && !v.U.has(v.sel.id)) this.unsel(); } };
})();
