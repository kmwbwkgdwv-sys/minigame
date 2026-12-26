/* taka.js — 宝かくし。かくすのは 自分ではなく 宝ばこ。1人2つ かくしてから、相手の宝ばこを さがす
 *  W.ti[s*2+k]=宝ばこの場所(-1=まだ)  W.tf[…]=見つけた人(-1=まだ)  W.cn=コインの のこり(場所ごとの 0/1) */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A } = TW, WD = TW.Wide, HD = TW.Hide, at = R.at, cl = U.clamp, W1 = '#ffffff', K = 2, HOT = [['つめたい', '#7ac4ff', 99], ['ぬるい', '#8fe0c0', 32], ['あたたかい', '#ffd23f', 20], ['あつい！', '#ff9a3a', 11], ['もえそう！！', '#ff4a3a', 5]];
class Taka extends HD {
  times(o) { return { h: +o.sec ? 20 : 30, s: +o.sec || [100, 140, 75][+o.t || 0] || 100, r: 4.4 }; }
  roles() { return [[]]; }
  setup(D, W) { this.chase = false; W.ti = new Array(8).fill(-1); W.tf = new Array(8).fill(-1); const r = U.rng(this.cfg.seed + 21); W.cn = D.spots.map(() => r() < .42 ? 1 : 0).join(''); this.slots.forEach(s => { this.A[s].dn = {}; }); this.hot = 0; }
  frozen() { return this.W.rd.p === 2; }
  startAt(a, o, an) { return [this.C[0] + Math.sin(an) * 2, this.C[1] + Math.cos(an) * 2, an]; }
  enter(a) { super.enter(a); a.dn = {}; }
  pre(a, inp, h) { this.rum(a, h); return false; }
  mineN(s) { let n = 0; for (let k = 0; k < K; k++) if (this.W.ti[s * K + k] < 0) n++; return n; }
  act1(a, inp) { if (!inp.ap) return; const q = this.spotNear(a), p = this.W.rd.p; if (p === 0) { if (q && a.cd <= 0) { a.cd = .5; this.emit(a.s, 'hd', q.i); } else if (!q) this.dash(a); return; } if (q) this.rumGo(a, q, .5); else if (!this.dash(a) && this.isMe(a.s)) A.at('ng', .4); }
  /* かくす: 2つとも かくした後に おすと、古いほうを ここへ うつす */
  on_hd(s, [i]) { const W = this.W, q = this.wd.spots[i], a = this.A[s]; if (!q) return; this.sfx(q.x, q.z, 'gasa', .6, 8); if (this.host && W.rd.p === 0) { const L0 = [0, 1].map(k => s * K + k); if (L0.some(j => W.ti[j] === i)) return; let j = L0.find(j => W.ti[j] < 0); if (j === undefined) { j = L0[a.tn || 0]; a.tn = ((a.tn || 0) + 1) % K; } W.ti[j] = i; } if (this.isMe(s)) { A.play('chest'); FX.pop(q.x, WD.SK[q.k].h + .4, q.z, 'かくした！', '#ffe27a', .95); } }
  prep(h, t) { if (this.T.h - t > 1.6 && this.slots.every(s => !this.mineN(s)) && t > 6) this.W.rd.t = U.q(this.simT - this.T.h + 1.5); }
  onSeek() { const W = this.W, D = this.wd; for (const s of this.slots) for (let k = 0; k < K; k++) if (W.ti[s * K + k] < 0) W.ti[s * K + k] = U.pick(D.spots).i; }
  foeT(s) { const W = this.W, o = []; for (const f of this.foes(s)) for (let k = 0; k < K; k++) { const j = f * K + k; if (W.ti[j] >= 0 && W.tf[j] < 0) o.push(j); } return o; }
  on_ck(s, [i]) {
    const W = this.W, q = this.wd.spots[i], a = this.A[s]; if (!q) return; a.dn[i] = 1; const L0 = this.foeT(s).filter(j => W.ti[j] === i), coin = W.cn[i] === '1'; if (this.host && W.rd.p === 1) { for (const j of L0) { W.tf[j] = s; this.add(s, 5); this.hemit('gt', s, j); } if (coin) { W.cn = W.cn.slice(0, i) + '0' + W.cn.slice(i + 1); this.add(s, 1); } } if (!L0.length && this.isMe(s)) { const y = WD.SK[q.k].h + .3; if (coin) { A.play('coin'); FX.pop(q.x, y, q.z, 'コイン +1', '#ffe27a', .9); FX.burst(q.x, y - .4, q.z, 6, { col: '#ffd23f', sp: 3, k: 1, s: .14 }); } else { A.at('drop', .7); FX.pop(q.x, y, q.z, 'からっぽ', '#dfe6f4', .8); } }
  }
  hon_gt([s, j]) { const o = Math.floor(j / K), q = this.wd.spots[this.W.ti[j]]; this.sfx(q.x, q.z, 'fan', 1, 60); FX.confetti(q.x, 1.4, q.z, 20, 1.2, 6); H.log(this.nm(s) + ' が ' + this.nm(o) + ' の宝ばこを 見つけた！', this.col(s)); if (this.isMe(s)) { H.banner('宝ばこ 発見！ +5', 'big', 1700); H.vib([40, 30, 80]); } else if (this.isMe(o)) { H.banner('宝ばこを 見つけられた！', 'bad', 1500); A.play('bad'); } }
  play() {} done() { return this.slots.every(s => !this.foeT(s).length); }
  bonus() { const W = this.W; for (const s of this.slots) for (let k = 0; k < K; k++) if (W.tf[s * K + k] < 0) this.add(s, 4); }
  seekTxt() { return '相手の 宝ばこを さがそう！'; } endTxt() { const n = this.slots.reduce((v, s) => v + [0, 1].filter(k => this.W.tf[s * K + k] < 0).length, 0); return n ? 'おわり！ 見つからなかった宝 1つ +4' : 'ぜんぶ 見つかった！'; }
  /* いちばん近い 相手の宝までの 遠さ → 熱さ 0〜4 */
  heat(a) { let d = 99; for (const j of this.foeT(a.s)) { const q = this.wd.spots[this.W.ti[j]]; d = Math.min(d, Math.hypot(q.x - a.x, q.z - a.z)); } let k = 0; HOT.forEach((q, i) => { if (d < q[2]) k = i; }); return k; }

  think(a, b, h, p) {
    const o = { x: 0, y: 0 }, t = this.simT, D = this.wd, W = this.W, lv = Math.max(0, this.lv); if (a.rm > 0) return o;
    if (p === 0) { if (!this.mineN(a.s)) return o; if (!b.pl || b.pn !== this.mineN(a.s)) { b.pn = this.mineN(a.s); const L0 = D.spots.filter(q => { const d = Math.hypot(q.x - a.x, q.z - a.z); return d > 8 && d < (b.pn > 1 ? 36 : 30) && !W.ti.includes(q.i); }); b.pl = U.pick(L0.length ? L0 : D.spots); } if (this.spotNear(a) === b.pl) { if (a.cd <= 0) o.ap = true; return o; } return this.mrg(o, this.route(a, b, [b.pl.ex, b.pl.ez, 0], .25)); }
    if (p !== 1) return o; const k = this.heat(a); if (!b.pl || a.dn[b.pl.i] || (b.hk !== undefined && k > b.hk && k > 1 && Math.random() < [.3, .6, .9][lv])) { let bv = -1e9; for (const q of D.spots) { if (a.dn[q.i] || W.ti.slice(a.s * K, a.s * K + K).includes(q.i)) continue; const d = Math.hypot(q.x - a.x, q.z - a.z); let v = -d + Math.random() * 6; if (k > 1) v = -Math.abs(d - [0, 0, 15, 8, 3][k]) * [1, 1.5, 2][lv] + Math.random() * 5; for (const s of this.slots) if (s !== a.s && this.brain[s].pl === q) v -= 8; if (v > bv) { bv = v; b.pl = q; } } b.pE = t + 18; } b.hk = k; if (!b.pl) return o; if (t > b.pE) { a.dn[b.pl.i] = 1; b.pl = null; return o; }
    if (this.spotNear(a, .9) === b.pl) { if (t > (b.wT || 0)) { b.wT = t + [1, .6, .35][lv]; o.ap = true; } return o; } const r = this.route(a, b, [b.pl.ex, b.pl.ez, 0], .25); if (r.there && this.spotNear(a) !== b.pl) a.dn[b.pl.i] = 1; if (a.dc <= 0 && r.d > 13 && Math.random() < h * .4) o.ap = !this.spotNear(a); return this.mrg(o, r);
  }

  role(a) { return this.W.rd.p === 0 ? ['かくす時間', 'hi'] : ['さがす時間', 'on']; }
  scSub(s) { if (this.over) return ''; const n = [0, 1].filter(k => this.W.tf[s * K + k] < 0).length; return this.W.rd.p === 0 ? (this.mineN(s) ? 'かくし中' : 'OK') : '宝 のこり' + n; }
  acts(F, oni, p) { const q = this.spotNear(F); return [q ? (p === 0 ? 'かくす' : 'しらべる') : 'ダッシュ', null, 'ジャンプ', q ? (F.rm > 0 ? 1 : 0) : F.dc, 0]; }
  say(F, oni, p) { if (p === 2) return ''; if (p === 0) { const n = this.mineN(F.s); return n ? '宝ばこを かくそう！ のこり ' + n + 'こ' : 'かくしおわり！ ほかの人を まっています'; } const n = this.foeT(F.s).length; return n ? '相手の宝ばこを さがそう　のこり ' + n + 'こ' : 'ぜんぶ 見つけた！ のこりは コインを さがそう'; }
  hudX() { return '<div class="ht"><b></b><span><i></i></span></div>'; }
  hudI(e) { this.eh = e.querySelector('.ht'); }
  hud1(dt, F, oni, p) { const on = p === 1 && this.foeT(F.s).length > 0 && !this.W.ov; if (this.hon !== on) { this.hon = on; this.eh.classList.toggle('on', on); } if (!on) return; const k = this.heat(F); if (this.hot !== k) { if (k > this.hot && !this.demo) A.at('tick', .5 + k * .12); this.hot = k; this.eh.style.setProperty('--h', HOT[k][1]); this.eh.querySelector('b').textContent = HOT[k][0]; this.eh.querySelector('i').style.width = 12 + k * 22 + '%'; } if (k > 2 && !this.demo) { this.bpT = (this.bpT || 0) - dt; if (this.bpT < 0) { this.bpT = k > 3 ? .45 : .9; A.at('tick', .5); } } }
  dots1(P, F) { super.dots1(P, F); const W = this.W; for (let k = 0; k < K; k++) { const j = F.s * K + k; if (W.ti[j] >= 0) { const q = this.wd.spots[W.ti[j]]; P.push([q.x, q.z, W.tf[j] < 0 ? '#ffd23f' : '#8a84a0', 2]); } } }
  draw1(dt, F) {
    const W = this.W, p = W.rd.p; if (p < 2) { const q = this.spotNear(F); if (q) Mo.ring(q.x, .04, q.z, p === 1 && F.dn[q.i] ? '#9a94b0' : '#ffe27a', q.r + .3 + Math.sin(R.t * 7) * .04, .95); }
    for (const s of this.slots) for (let k = 0; k < K; k++) { const j = s * K + k, i = W.ti[j]; if (i < 0) continue; const q = this.wd.spots[i], mine = this.same(s, F.s); if (!(mine || p === 2 || W.tf[j] >= 0)) continue; if (mine && p < 2 && W.tf[j] < 0 && Math.hypot(q.x - F.x, q.z - F.z) > 30) continue; const y = WD.SK[q.k].h + .35 + (k ? .75 : 0) * (W.ti[s * K] === i ? 1 : 0) + Math.sin(R.t * 3 + j) * .06; R.save(); R.move(q.x, y, q.z); R.ry(R.t * 1.2 + j); R.scl(.62); if (W.tf[j] >= 0) R.fade(.45); WD.PR.chest.d(); at('box', 0, .5, .34, .3, .12, .04, this.col(s)); if (W.tf[j] >= 0) R.fade(1); R.restore(); if (p === 2 && W.tf[j] < 0) at('cone', q.x, 9.4, q.z, .9, -8, .9, this.col(s), { a: .3, e: 1, r: 0 }); }
    /* 持っている宝ばこ */ if (p === 0) for (const s of this.slots) { const a = this.A[s], n = this.mineN(s); if (a === F && this.near) continue; for (let k = 0; k < n; k++) { R.save(); R.move(a.x, a.y + 1.62 + k * .42, a.z); R.ry(a.vdir); R.scl(.55); WD.PR.chest.d(); at('box', 0, .5, .34, .3, .12, .04, this.col(s)); R.restore(); } }
  }
  pose(a) { return this.W.rd.p === 0 && this.mineN(a.s) ? { hold: true } : {}; }
}
TW.def({ id: 'taka', n: '宝かくし', sub: '宝を かくして、相手の宝を さがす', cat: 'hide', cols: ['#e9a13f', '#fff3c4'], orient: 'land', dur: 136, bgm: 'sneak', mapd: WD.MAPS, mapL: 'マップ', cls: Taka, score: v => v + '点',
  opts: o => '<span>さがす時間</span>' + HD.seg(o, 'at', ['100秒', '140秒', '75秒']), inf: o => '<em>' + (+o.sec ? o.sec + '秒' : ['100秒', '140秒', '75秒'][+o.at || 0]) + '</em>', cupOpt: () => ({ at: '0', sec: 70 }), pack: o => Object.assign({ t: +o.at || 0 }, +o.sec > 0 ? { sec: +o.sec } : {}),
  ctl: (t, m) => m ? [['スティック', '動く'], ['右を なぞる', '見まわす'], ['ボタン', 'かくす・しらべる・ダッシュ']] : [['WASD', '動く'], ['マウス', '見まわす'], ['左クリック', 'かくす・しらべる'], ['スペース', 'ジャンプ', 'A']], pad: () => ['cam', 'ダッシュ', null, 'ジャンプ'] });
void cl; void W1;
})();
