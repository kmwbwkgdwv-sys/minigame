/* 旗あげパニック — 赤あげて、白さげないで */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Input: I, Layout: L, Kit: K } = TW;
const CN = 22;
/* sp: 号令の長さ(小さいほど速い) */
const MAPS = [
  { n: 'ふつう・夜の舞台', sp: 1 },
  { n: 'ゆっくり・海辺', sp: 1.28, th: 'beach', c: ['#f2dca4', '#35bdb8', '#ffffff', '#2f8bff'] },
  { n: 'はやい・雪まつり', sp: .84, th: 'snow', c: ['#cfe3f5', '#2672ff', '#dff0ff', '#e5352d'] },
  { n: '激はや・宇宙', sp: .7, th: 'space', c: ['#5a6296', '#4a5184', '#8a96d8', '#4be0ff'] }
];
class Flag extends TW.Game {
  init() {
    this.env = { sun: [.2, .8, .65], sunC: '#fff2dc', sunK: .95, sky: '#a9a4f0', skyK: .55, gnd: '#ff9ac0', gndK: .4, fog: [40, 90], fogC: '#46307a', top: '#2a1f62', mid: '#8a4aa0', bot: '#3a2a6b', stars: .5, sh: [0, 0, 0, 7.5] }; const M = this.map, mc = M.c; if (M.th) this.env = K.env(M.th, [0, 0, 0, 7.5]);
    this.noTimer = true; this.gen(); const w = 2.1, n = this.slots.length; this.slots.forEach((s, i) => { const k = this.team ? this.cfg.tm[s] * 2 + this.ix[s] : i; Object.assign(this.A[s], { x: (k - ((this.team ? 4 : n) - 1) / 2) * w, z: 0, y: .62, dir: 0, fr: 0, fw: 0, rt: 0, ju: -1, zz: 0, cb: 0 }); }); this.res = {}; this.ki = -1; this.W.sc = [0, 0, 0, 0];
    this.fan = Array.from({ length: 30 }, (_, i) => ({ x: -7.3 + (i % 15) * 1.04 + (i > 14 ? .5 : 0), y: i > 14 ? 1.3 : .5, z: i > 14 ? -5.6 : -4.4, sp: (i * 7) % 10, c: ['#ff7a7a', '#6aa8ff', '#ffd35a', '#6fd08a'][i % 4] }));
    this.st = R.makeStatic(() => {
      const t = M.th && K.TH[M.th]; R.noShadow(1); if (t) { R.at('plane', 0, 0, 0, 80, 1, 80, mc[0], { p: t.fld[2], c2: t.fld[1], s: .8 }); } else R.at('plane', 0, 0, 0, 80, 1, 80, '#6a4a9a', { p: 1, c2: '#5d3f8c', s: .5 }); R.noShadow(0); R.at('rbox', 0, .13, .1, 10.4, .3, 3.2, t ? mc[2] : '#ffb84a', { p: 5, c2: t ? R.mul(mc[2], .92) : '#eda236', s: 1.6 }); R.at('rbox', 0, .05, .3, 11, .22, 3.8, t ? mc[3] : '#e5352d'); R.at('rbox', 0, .4, -4.4, 18, .8, 1.1, t ? mc[1] : '#54408f'); R.at('rbox', 0, .8, -5.6, 18, 1.5, 1.1, t ? R.mul(mc[1], .85) : '#46347c'); if (t) for (let i = 0; i < 7; i++) { const q = t.ob[i % t.ob.length]; K.O[q[0]](-10.5 + i * 3.5, -8.6 - (i % 2) * 1.4, q[1] * 1.25, i, q[2]); }
      for (const k of [-1, 1]) { R.limb(k * 6.6, 0, -1.6, k * 6.6, 5.6, -1.6, .13, '#e5352d', null, 'cyl'); for (let i = 0; i < 6; i++) R.at('sphl', k * 6.6, .7 + i * .95, -1.42, .13, .13, .13, '#ffe08a', { e: 1 }); } R.limb(-6.6, 5.6, -1.6, 6.6, 5.6, -1.6, .13, '#e5352d', null, 'cyl'); for (let i = 0; i < 12; i++) R.at('rbox', -6.05 + i * 1.1, 5.2, -1.5, 1.08, .7, .06, i % 2 ? '#ffffff' : '#e5352d', { r: 0 });
      this.slots.forEach(s => { const a = this.A[s], c = this.col(s); R.at('rcyl', a.x, .26, 0, .82, .36, .82, c, { g: .4 }); R.at('cyl', a.x, .6, 0, .7, .03, .7, '#fff8ea'); });
    });
    I.onKey = c => { const T = this.team, me = this.A[this.me]; if (!me || !this.isMe(this.me)) return false; const red = !T || this.ix[this.me] === 0, wh = !T || this.ix[this.me] === 1; if (c === 'KeyW' || (T && red && c === 'ArrowUp')) { this.set('r', 1); return true; } if (c === 'KeyS' || (T && red && c === 'ArrowDown')) { this.set('r', 0); return true; } if (c === 'ArrowUp' || (T && wh && c === 'KeyW')) { this.set('w', 1); return true; } if (c === 'ArrowDown' || (T && wh && c === 'KeyS')) { this.set('w', 0); return true; } return false; };
  }
  /* 号令を乱数の種から作る(全員同じ) */
  gen() {
    const M = this.map;
    const r = U.rng(this.cfg.seed ^ 0x3c1); let red = 0, wh = 0, t = 1.2; this.cmd = []; const N = c => c === 'r' ? '<b class="r">赤</b>' : '<b class="w">白</b>', J = c => c === 'r' ? '赤' : '白'; let ch = 0;
    for (let i = 0; i < CN; i++) {
      const q = i / CN; let h = '', say = '', d = U.lerp(2.75, 1.42, Math.pow(q, .8)), nr = red, nw = wh, tail = null; const c = r() < .5 ? 'r' : 'w', o = c === 'r' ? 'w' : 'r', cv = c === 'r' ? red : wh, ov = o === 'r' ? red : wh, st = (k, v) => { if (k === 'r') nr = v; else nw = v; }; let k = r();
      if (i < 3) k = .1; if (ch >= 2) k = Math.min(k, .4);
      if (k < .42) { const v = 1 - cv; h = N(c) + ' <b>' + (v ? 'あげて' : 'さげて') + '</b>'; say = J(c) + (v ? 'あげて' : 'さげて'); st(c, v); }
      else if (k < .66) { const v = 1 - cv; h = N(c) + ' <b>' + (v ? 'あげないで' : 'さげないで') + '</b>'; say = J(c) + (v ? 'あげないで' : 'さげないで'); if (q > .55 && r() < .5) { tail = [N(c) + ' <b>' + (v ? 'あげ…' : 'さげ…') + '</b>', .55]; d += .35; } }
      else if (k < .8) { const v = 1 - cv, u = 1 - ov; h = N(c) + ' <b>' + (v ? 'あげて' : 'さげて') + '</b> ' + N(o) + ' <b>' + (u ? 'あげる' : 'さげる') + '</b>'; say = J(c) + (v ? 'あげて' : 'さげて') + J(o) + (u ? 'あげる' : 'さげる'); st(c, v); st(o, u); d += .6; }
      else if (k < .92) { const v = 1 - cv, u = 1 - ov; h = N(c) + ' <b>' + (v ? 'あげて' : 'さげて') + '</b> ' + N(o) + ' <b>' + (u ? 'あげない' : 'さげない') + '</b>'; say = J(c) + (v ? 'あげて' : 'さげて') + J(o) + (u ? 'あげない' : 'さげない'); st(c, v); d += .6; }
      else { const v = red && wh ? 0 : 1; h = '<b>両方 ' + (v ? 'あげて' : 'さげて') + '</b>'; say = '両方' + (v ? 'あげて' : 'さげて'); nr = nw = v; d += .2; } d *= M.sp;
      ch = nr === red && nw === wh ? ch + 1 : 0; this.cmd.push({ t: U.q3(t), e: U.q3(t + d), h, say, r: nr, w: nw, pr: red, pw: wh, tail, same: nr === red && nw === wh }); red = nr; wh = nw; t += d + U.lerp(.62, .4, q);
    } this.end = t + 1.1;
  }
  at(T) { while (this.ki < CN - 1 && T >= this.cmd[this.ki + 1].t) this.ki++; return this.ki; }
  set(k, v) { const a = this.A[this.me]; if (!a || !this.live()) return; const f = k === 'r' ? 'fr' : 'fw'; if (a[f] === v) return; a[f] = v; a.rt = this.simT; A.play(v ? 'whoosh' : 'drop'); H.vib(12); this.emit(a.s, 'fg', a.fr, a.fw); }
  on_fg(s, [r, w]) { const a = this.A[s]; a.fr = r; a.fw = w; a.mvf = .2; }
  step(a, inp, h, live) {
    if (!live) return; const T = this.simT, i = this.at(T); if (i < 0) return; const c = this.cmd[i]; if (T >= c.e && a.ju < i) { a.ju = i; const red = !this.team || this.ix[a.s] === 0, wh = !this.team || this.ix[a.s] === 1, ok = (!red || a.fr === c.r) && (!wh || a.fw === c.w); let b = c.same ? 3 : Math.max(0, Math.min(5, Math.round(6 * (1 - (a.rt - c.t) / (c.e - c.t))))); if (this.team && ok && !c.same && (red ? c.r === c.pr : c.w === c.pw)) b = 3; this.emit(a.s, 're', i, ok ? 1 : 0, ok ? b : 0); if (!ok) { if (red) a.fr = c.r; if (wh) a.fw = c.w; } }
  }
  on_re(s, [i, ok, b]) {
    const a = this.A[s]; if (ok) { a.cb++; a.okT = .5; if (this.isMe(s)) { A.play('coin'); FX.pop(a.x, 2.6, 0, b >= 5 ? 'はやい！' : 'せいかい', '#ffc21a', .9); } } else { a.cb = 0; a.zz = .75; FX.zap(a.x, .6, 0); A.play('zap'); const c = this.cmd[i]; if (!this.team || this.ix[s] === 0) a.fr = c.r; if (!this.team || this.ix[s] === 1) a.fw = c.w; if (this.isMe(s)) { H.vib(140); FX.pop(a.x, 2.6, 0, 'ちがう！', '#ff8d7e', 1); } }
    if (!this.host || this.W.ov) return; if (!this.team) { if (ok) this.add(s, 10 + b); return; } const k = i + '_' + this.cfg.tm[s], r = this.res[k] = this.res[k] || {}; r[s] = ok ? 10 + b : 0; const m = this.mate(s); if (r[m] !== undefined) { const both = r[s] && r[m]; for (const q of [s, m]) if (r[q]) this.add(q, both ? r[q] : 3); this.hemit('tm', this.cfg.tm[s], both ? 1 : 0); }
  }
  hon_tm([t, ok]) { if (!ok) this.slots.filter(s => this.cfg.tm[s] === t).forEach(s => { const a = this.A[s]; if (!(a.zz > 0)) { a.zz = .5; FX.zap(a.x, .6, 0); if (this.isMe(s)) FX.pop(a.x, 2.6, 0, 'つられた！', '#ff8d7e', .9); } }); }
  hostStep() { if (this.simT > this.end) this.finish(); }
  bot(a, b) { const T = this.simT, i = this.at(T); if (i < 0) return {}; const c = this.cmd[i], lv = this.lv; if (b.i !== i) { b.i = i; const e = [.2, .11, .045][lv] * (1 + i / CN * .8); b.bad = Math.random() < (c.same ? e * 1.7 : e); b.d = c.t + (c.tail ? .5 : 0) + U.rr(.42, 1.0) * [1.2, 1, .8][lv] * Math.min(1, (c.e - c.t) / 1.7); b.dn = 0; } if (!b.dn && T > b.d && T < c.e) { b.dn = 1; let r = c.r, w = c.w; if (b.bad) { if (c.same) { if (/赤/.test(c.say)) r = 1 - c.r; else w = 1 - c.w; } else return {}; } if (r !== a.fr || w !== a.fw) { a.fr = r; a.fw = w; a.rt = T; this.emit(a.s, 'fg', r, w); } } return {}; }
  packX(a) { return [a.fr, a.fw]; } unpackX(a, r, i) { a.fr = r[i]; a.fw = r[i + 1]; }
  mkCam() { const n = this.team ? 4 : this.slots.length, w = (n - 1) * 1.05 + 1.35; return R.fit({ c: [0, 1.4, 0], pts: [[-w, .1, .9], [w, .1, .9], [-w, 3.0, 0], [w, 3.0, 0]], pitch: 12, fov: 34, mt: L.port ? .4 : .4, mb: L.port ? .3 : .06, ml: .04, mr: .04 }); }
  draw(dt) {
    R.drawStatic(this.st); const t = R.t, T = this.simT; for (const f of this.fan) Mo.fan(f.x, f.y, f.z, 0, f.sp, f.c, Math.abs(Math.sin(t * 3.4 + f.x * 2)) * .1); for (const k of [-1, 1]) { R.sprite(k * 3.2, 4.4, -1.2, 2.6, '#ffe9a8', .13, 0, 0, 1); }
    for (const s of this.slots) { const a = this.A[s]; a.zz = Math.max(0, (a.zz || 0) - dt); a.okT = Math.max(0, (a.okT || 0) - dt); a.ar = U.damp(a.ar || 0, a.fr, 20, dt); a.aw = U.damp(a.aw || 0, a.fw, 20, dt); const red = !this.team || this.ix[s] === 0, wh = !this.team || this.ix[s] === 1, zz = a.zz > 0; const arm = v => [U.lerp(.95, 2.72, v), U.lerp(.25, .1, v)];
      this.animal(a, { y: .62 + (a.okT > 0 ? Math.sin(a.okT / .5 * Math.PI) * .18 : 0), x: a.x + (zz ? Math.sin(t * 70) * .05 : 0), mv: 0, eye: zz ? 'x' : a.okT > 0 ? 'h' : 'n', tint: zz && Math.sin(t * 50) > 0 ? '#fff27a' : null, tk: .75, armL: red ? arm(a.ar) : [.42, 0], armR: wh ? arm(a.aw) : [.42, 0], tool: (k, x, y, z, dx, dy, dz) => { if ((k < 0 && !red) || (k > 0 && !wh)) return; const L2 = .95, ex = x + dx * L2, ey = y + dy * L2, ez = z + dz * L2; R.limb(x - dx * .1, y - dy * .1, z, ex, ey, ez, .025, '#e8c48a', null, 'cyll'); const c = k < 0 ? '#e5262a' : '#ffffff'; for (let i = 0; i < 4; i++) { const f = i / 4, wv = Math.sin(t * 9 + i * 1.1 + k) * .05 * (i + .4); R.save(); R.move(ex - dx * .24 + k * (.09 + i * .165), ey - dy * .24, ez + wv); R.ry(Math.cos(t * 9 + i * 1.1 + k) * .32); R.at('box', 0, 0, 0, .172, .46, .03, c, { r: .2, e: k < 0 ? .1 : .18 }); R.restore(); void f; } } });
      this.tag(a, 1.95 + (a.fr || a.fw ? .3 : 0)); }
    void T;
  }
  scSub(s) { const c = this.A[s].cb; return c >= 3 ? c + 'れんぞく' : ''; }
  hud() {
    const T = this.simT, i = this.at(T); this.timerTxt = i < 0 ? '' : (i + 1) + '/' + CN; if (this.t > -3 && !this.ui) { this.ui = 1; const T2 = this.team, red = !T2 || this.ix[this.me] === 0, wh = !T2 || this.ix[this.me] === 1, me = this.isMe(this.me), kb = !L.touch, B = (c, k, K1, K2) => '<div class="fbtn ' + c + '"><button data-k="' + k + '" data-v="1">' + (k === 'r' ? '赤' : '白') + 'あげ' + (kb ? '<small>' + K1 + '</small>' : '') + '</button><button data-k="' + k + '" data-v="0">' + (k === 'r' ? '赤' : '白') + 'さげ' + (kb ? '<small>' + K2 + '</small>' : '') + '</button></div>'; const e = H.ui('<div class="say"><span id="fc"></span></div><div class="tbar"><i id="fb"></i></div>' + (me ? (red ? B(T2 ? 'L' : 'L', 'r', 'W', 'S') : '') + (wh ? B('w R', 'w', '↑', '↓') : '') : '')); e.querySelectorAll('button').forEach(b => { b.addEventListener('pointerdown', q => { q.preventDefault(); A.unlock(); b.classList.add('on'); this.set(b.dataset.k, +b.dataset.v); }); const f = () => b.classList.remove('on'); b.addEventListener('pointerup', f); b.addEventListener('pointercancel', f); b.addEventListener('pointerleave', f); }); }
    if (!this.ui) return; const e = document.getElementById('fc'), b = document.getElementById('fb'); if (!e) return; let h = '', w = 0; if (T >= 0 && !this.W.ov && i >= 0) { const c = this.cmd[i]; if (T < c.e) { h = c.tail && T < c.t + c.tail[1] ? c.tail[0] : c.h; w = 1 - (T - c.t) / (c.e - c.t); } if (this.sy !== i) { this.sy = i; A.play('pop'); A.say(c.say, U.lerp(1.25, 1.75, i / CN)); } } if (this.hh !== h) { this.hh = h; e.innerHTML = h; } b.style.transform = 'scaleX(' + w.toFixed(3) + ')';
    const me = this.A[this.me]; if (me && this.isMe(this.me)) { const k = me.fr + '' + me.fw; if (this.bk !== k) { this.bk = k; document.querySelectorAll('#gameui .fbtn button').forEach(q => { q.style.opacity = (q.dataset.k === 'r' ? me.fr : me.fw) === +q.dataset.v ? '.45' : ''; }); } }
  }
}
TW.def({ id: 'flag', n: '旗あげパニック', sub: '赤あげて、白さげないで', cols: ['#ffffff', '#e5352d'], orient: 'any', dur: 200, bgm: 'quiz', mapL: 'はやさ', mapd: MAPS, cls: Flag, score: v => v + '点',
  rule: t => t ? ['1人が <b>赤</b>、もう1人が <b>白</b> の旗を持つ。号令どおりに旗を動かそう', '2人とも正しければ高得点。どちらかがまちがえると <b>2人ともビリビリ</b>', '「あげないで」にご用心。どんどん速くなる'] : ['号令どおりに赤と白の旗を上げ下げする。早いほど高得点', '「<b>あげないで</b>」「<b>さげないで</b>」は動かさないのが正解', 'どんどん速くなる。まちがえるとビリビリ'],
  ctl: (t, m) => m ? [[t ? 'ボタン' : '左のボタン', t ? '自分の色の旗を上げ下げ' : '赤い旗'], ...(t ? [] : [['右のボタン', '白い旗']])] : [['W / S', '赤あげ / 赤さげ'], ['↑ / ↓', '白あげ / 白さげ']], pad: () => ['none', null, null] });
})();
