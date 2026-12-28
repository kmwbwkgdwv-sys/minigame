/* try.js — 作っているステージを、その場で ためしに 遊ぶ(パーティーには 何も 送らない) */
(function () {
'use strict';
const TW = window.TW, { U, R, FX, HUD: H, Audio: A, Input: I, Layout: L, Net: N } = TW, App = TW.App, O = TW.Oto, OS = TW.OS, M = TW.Match;
const $ = id => document.getElementById(id), T = O.Try = { on: false, g: null }; let cb = null, src = null, from = 0, box = null, end = 0, n = 0;
/* 本物の試合と 同じ しくみを、ひとりの試合として 動かす */ const inn = f => { const o = [N.online, N.slot]; N.online = false; N.slot = 0; try { return f(); } finally { N.online = o[0]; N.slot = o[1]; } };
/* z=ステージ at=はじめる所(秒) back=おわった後 */
T.start = (z, at, back) => {
  if (T.on) T.stop(); const G = OS.song(z), nt = OS.ms(z, G); src = { key: G.key, bdf: 0, df: 4, dn: '自作', n: z.t || 'ためし', by: OS.name(z), cols: OS.cols(z), bg: z.bg, sk: z.sk, co: z.co, wd: z.wd, len: G.len, beats: G.beats, bars: G.bars, secs: G.secs, nt, lv: O.level(nt), need: G.need }; cb = back; from = Math.max(0, at || 0); T.on = true; $('app').classList.add('otry'); if (!box) { box = document.createElement('div'); box.id = 'otq'; $('app').appendChild(box); } box.hidden = false; box.innerHTML = '<button class="btn sm" id="otQ">やめる</button>'; $('otQ').onclick = () => { A.unlock(); A.play('back'); T.stop(); }; A.music(null); begin();
};
function begin() {
  end = 0; kill(); H.reset(); H.show(true); I.block = false; L.apply(); FX.clear(); const me = App.prof, cfg = { id: 'oto', mode: 'ffa', lv: 1, seed: 1, n: -9 - (++n), opt: { mp: 0, df: 1, sp: +O.opt.sp, oj: 0, src }, tm: [0, 0, 1, 1], pl: [{ nm: me.nm || 'あなた', sp: me.sp, b: 0 }, null, null, null], t0: Math.round(N.now() - (O.S0 + from - (from > 0 ? 2.2 : 3.4)) * 1000), cup: null };
  inn(() => { const g = T.g = new O.Game(cfg); g.trial = 1; g.init(); /* とちゅうから: 前の音符は なかったことに */ if (from > 0) { const t = from - .02; let k = 0; for (const q of g.nt) if (q.t < t) { q.j = 3; q.au = 1; if (q.h) q.tj = 3; k += q.h ? 2 : 1; } g.nj -= k; while (g.rp < g.rl.length && g.rl[g.rp].t < t) { const r = g.rl[g.rp++]; r.j = 3; r.au = 1; k += r.u; g.nj--; } g.tot = Math.max(1, g.tot - k); while (g.p < g.nt.length && g.nt[g.p].t < t) g.p++; } M.pads(g); });
}
const kill = () => { if (T.g) { const g = T.g; T.g = null; inn(() => { try { g.dispose(); } catch (e) { /* */ } if (g.st) R.freeStatic(g.st); }); } I.onKey = I.onTap = I.onPtr = null; I.set('none'); H.reset(); H.show(false); $('labels').innerHTML = ''; FX.clear(); };
T.stop = () => { if (!T.on) return; T.on = false; kill(); O.stop(); $('app').classList.remove('otry'); if (box) box.hidden = true; const f = cb; cb = null; src = null; if (App.scr === 'lobby' && !App.hw.on && !(O.Ed && O.Ed.on)) A.music('matsuri'); if (f) f(); };
T.step = (dt, draw) => {
  const g = T.g; if (!g) return; I.poll(); try { inn(() => { g.tick(dt); if (draw) { R.begin(dt); g.view(dt); R.end(); } }); } catch (e) { console.error('try', e); T.stop(); return; }
  if (g.over && !end) { end = 1; setTimeout(() => { if (T.g === g) result(g); }, 900); }
};
function result(g) { const a = g.A[0], c = a.c, p = O.pts(a.v, a.mx, g.tot), r = O.rank(p); A.play(r === 'S' || r === 'A' ? 'fan' : 'ok'); box.innerHTML = '<div class="ot-res"><b class="otk r' + r + '">' + r + '</b><strong>' + p.toLocaleString('en') + '点</strong><p>ぴったり <b>' + c[3] + '</b>　いいね <b>' + c[2] + '</b>　おしい <b>' + c[1] + '</b>　ミス <b>' + c[0] + '</b></p><p>最大コンボ <b>' + a.mx + '</b>' + (g.rl.length ? '　連打 <b>' + a.rt + '回</b>' : '') + '</p><div><button class="btn" id="otA">もう一度</button><button class="btn red" id="otB">作る画面に もどる</button></div></div>'; $('otA').onclick = () => { A.play('ok'); box.innerHTML = '<button class="btn sm" id="otQ">やめる</button>'; $('otQ').onclick = () => { A.play('back'); T.stop(); }; begin(); }; $('otB').onclick = () => { A.play('back'); T.stop(); }; }
})();
