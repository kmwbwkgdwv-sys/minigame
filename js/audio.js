/* audio.js — 効果音とBGM。音声ファイルは使わず、その場で合成する */
(function () {
'use strict';
const TW = window.TW, U = TW.U;
const A = TW.Audio = { bgm: U.store.get('bgm', .7), se: U.store.get('se', .9), voice: U.store.get('voice', true), cur: null };
let ctx = null, master, gB, gS, nbuf = null;
A.unlock = () => {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); } catch (e) { return; }
    const cp = ctx.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = .85; master.connect(cp); gB = ctx.createGain(); gB.connect(master); gS = ctx.createGain(); gS.connect(master); A.apply();
    nbuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(sched, 70);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
};
/* iPhoneは「指を離した瞬間」でないと音を出せない。電話やロック画面のあとも、次に触ったときに鳴り直す */
let primed = false;
const wake = () => { A.unlock(); if (!primed && window.speechSynthesis) { primed = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) { /* 読み上げなしで続行 */ } } };
['pointerup', 'touchend', 'click', 'keydown'].forEach(k => document.addEventListener(k, wake, { capture: true, passive: true }));
A.apply = () => { if (ctx) { gB.gain.value = A.bgm * .34; gS.gain.value = A.se * .75; } U.store.set('bgm', A.bgm); U.store.set('se', A.se); U.store.set('voice', A.voice); };
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); });

function tone(f0, f1, dur, type, vol, dl = 0, out = gS, atk = .004) {
  const t = ctx.currentTime + dl, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .03);
}
function noise(dur, ft, f0, f1, vol, dl = 0, q = 1, out = gS) {
  const t = ctx.currentTime + dl, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nbuf; s.loop = true; f.type = ft; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .03);
}
const S = {
  ui() { tone(720, 980, .07, 'triangle', .3); }, ok() { tone(660, 660, .09, 'triangle', .3); tone(990, 990, .16, 'triangle', .3, .08); }, back() { tone(620, 400, .1, 'triangle', .28); }, ng() { tone(180, 140, .22, 'square', .16); },
  count() { tone(150, 70, .3, 'sine', .8); noise(.06, 'bandpass', 900, 400, .25); }, go() { tone(170, 60, .5, 'sine', .9); noise(.1, 'bandpass', 1200, 500, .3); tone(784, 784, .35, 'triangle', .25, .02); tone(1175, 1175, .45, 'triangle', .22, .05); },
  jump() { tone(280, 640, .15, 'triangle', .3); }, dash() { noise(.2, 'bandpass', 700, 2600, .35, 0, 1.4); }, whoosh() { noise(.28, 'bandpass', 400, 1800, .3, 0, 1.2); },
  hit() { tone(210, 70, .16, 'triangle', .5); noise(.09, 'lowpass', 2600, 500, .4); }, bonk() { tone(330, 110, .2, 'square', .16); tone(170, 60, .2, 'sine', .5); }, punch() { noise(.07, 'lowpass', 3000, 700, .5); tone(260, 80, .14, 'sine', .6); },
  coin() { tone(1175, 1175, .07, 'triangle', .3); tone(1760, 1760, .2, 'triangle', .28, .06); }, big() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, .16, 'triangle', .28, i * .06)); }, pop() { tone(420, 900, .08, 'sine', .4); }, drop() { tone(700, 260, .16, 'sine', .35); },
  bad() { tone(300, 170, .22, 'sawtooth', .13); tone(220, 110, .3, 'sawtooth', .13, .12); }, boom() { noise(.75, 'lowpass', 1500, 60, .9); tone(130, 32, .6, 'sine', .9); }, fuse() { noise(.035, 'highpass', 5200, 4200, .16); },
  tick() { tone(1250, 1100, .035, 'square', .1); }, splash() { noise(.5, 'bandpass', 1600, 280, .55, 0, .8); tone(260, 90, .2, 'sine', .3); }, crack() { noise(.12, 'highpass', 2500, 1200, .28); tone(520, 180, .08, 'square', .08); },
  flip() { tone(180, 900, .28, 'sawtooth', .1); noise(.3, 'bandpass', 500, 2600, .2); }, shot() { tone(980, 240, .1, 'square', .12); }, missile() { noise(.4, 'bandpass', 500, 1600, .35); tone(140, 260, .35, 'sawtooth', .12); }, shield() { tone(520, 1040, .25, 'sine', .28); tone(780, 1560, .3, 'sine', .18, .04); },
  beam() { tone(1700, 160, .4, 'sawtooth', .16); noise(.35, 'highpass', 3000, 900, .22); }, whistle() { for (let i = 0; i < 2; i++) { tone(2350, 2330, .16 + i * .2, 'square', .07, i * .2); tone(2470, 2440, .16 + i * .2, 'square', .06, i * .2); } }, kick() { tone(190, 60, .16, 'sine', .8); noise(.05, 'lowpass', 3500, 900, .35); },
  putt() { noise(.03, 'bandpass', 2600, 1700, .5, 0, 2); tone(900, 520, .06, 'triangle', .35); }, wall() { tone(300, 190, .07, 'triangle', .3); noise(.03, 'lowpass', 2200, 800, .2); }, cup() { tone(620, 300, .12, 'sine', .4); [784, 1047, 1319, 1568].forEach((f, i) => tone(f, f, .3, 'triangle', .26, .14 + i * .07)); },
  don() { tone(165, 66, .26, 'sine', 1); noise(.035, 'lowpass', 1500, 450, .4); }, ka() { noise(.045, 'bandpass', 2300, 1700, .75, 0, 2.2); tone(980, 760, .05, 'triangle', .26); },
  taiko() { tone(150, 62, .36, 'sine', .9); noise(.05, 'lowpass', 1400, 400, .3); }, zap() { for (let i = 0; i < 4; i++) tone(200 + Math.random() * 1400, 100 + Math.random() * 400, .07, 'square', .1, i * .05); noise(.24, 'highpass', 2600, 1500, .2); },
  chew() { for (let i = 0; i < 3; i++) noise(.09, 'lowpass', 1500, 400, .34, i * .3); }, yum() { [880, 1109, 1319].forEach((f, i) => tone(f, f, .18, 'triangle', .26, i * .09)); }, fire() { noise(1.1, 'lowpass', 1800, 300, .75); tone(260, 700, .5, 'sawtooth', .14); },
  baa() { const t = ctx.currentTime, o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(360, t); o.frequency.linearRampToValueAtTime(300, t + .5); l.frequency.value = 19; lg.gain.value = 26; l.connect(lg); lg.connect(o.frequency); f.type = 'bandpass'; f.frequency.value = 950; f.Q.value = 1.6; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.4, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + .55); o.connect(f); f.connect(g); g.connect(gS); o.start(t); l.start(t); o.stop(t + .6); l.stop(t + .6); },
  hen() { [0, .14, .3].forEach((d, i) => tone(i === 2 ? 620 : 480, i === 2 ? 900 : 420, i === 2 ? .22 : .08, 'sawtooth', .11, d)); }, cheer() { noise(1.3, 'bandpass', 900, 1300, .3, 0, .6); noise(1.1, 'bandpass', 1900, 1500, .16, .1, .7); },
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, i === 5 ? .7 : .15, 'triangle', .32, [0, .13, .26, .39, .56, .69][i])); [262, 392, 523].forEach(f => tone(f, f, .8, 'triangle', .13, .69)); }, lose() { [440, 415, 392, 349].forEach((f, i) => tone(f, f * .98, i === 3 ? .6 : .2, 'triangle', .28, i * .2)); }, end() { S.whistle(); tone(150, 55, .7, 'sine', .8, .1); }
};
A.play = (n, v) => { if (!ctx || ctx.state !== 'running' || A.se <= 0 || !S[n]) return; try { S[n](v); } catch (e) { /* 音が出なくても続行 */ } };

/* ---------- BGM(簡単な楽譜を順に鳴らす) ---------- */
const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
function parse(src, bpm) {
  let s = src.replace(/[\s|]/g, ''); while (/\(([^()]*)\)(\d+)/.test(s)) s = s.replace(/\(([^()]*)\)(\d+)/g, (_, a, n) => a.repeat(+n));
  let i = 0, o = 4, l = 8, t = 0; const ev = [], bt = 240 / bpm, num = () => { let n = ''; while (i < s.length && s[i] >= '0' && s[i] <= '9') n += s[i++]; return n ? +n : 0; };
  while (i < s.length) { const c = s[i++]; if (c === 'o') o = num(); else if (c === 'l') l = num(); else if (c === '>') o++; else if (c === '<') o--; else { let ac = 0; if (s[i] === '+') { ac = 1; i++; } else if (s[i] === '-') { ac = -1; i++; } const n = num() || l; let d = bt / n; if (s[i] === '.') { d *= 1.5; i++; } if (c !== 'r') ev.push({ t, d, c, f: NOTE[c] !== undefined ? 440 * Math.pow(2, (NOTE[c] + ac + (o + 1) * 12 - 69) / 12) : 0 }); t += d; } }
  return { ev, len: t };
}
const IN = {
  flute(e, t, v) { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.setValueAtTime(e.f * .97, t); o.frequency.linearRampToValueAtTime(e.f, t + .04); o2.frequency.value = e.f * 2; l.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(e.f * .009, t + .22); l.connect(lg); lg.connect(o.frequency); const g2 = ctx.createGain(); g2.gain.value = .22; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.setValueAtTime(v * .85, t + e.d * .8); g.gain.linearRampToValueAtTime(0, t + e.d * .98); o.connect(g); o2.connect(g2); g2.connect(g); g.connect(gB); [o, o2, l].forEach(x => { x.start(t); x.stop(t + e.d + .02); }); },
  pluck(e, t, v) { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = e.f; f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(500, t + .25); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + .34); o.connect(f); f.connect(g); g.connect(gB); o.start(t); o.stop(t + .36); },
  sq(e, t, v) { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'square'; o.frequency.value = e.f; f.type = 'lowpass'; f.frequency.value = 2400; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.setValueAtTime(v * .7, t + e.d * .6); g.gain.linearRampToValueAtTime(0, t + e.d * .92); o.connect(f); f.connect(g); g.connect(gB); o.start(t); o.stop(t + e.d); },
  bass(e, t, v) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = e.f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + Math.min(.5, e.d * .95)); o.connect(g); g.connect(gB); o.start(t); o.stop(t + .52); },
  bell(e, t, v) { [1, 2.76].forEach((k, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = e.f * k; g.gain.setValueAtTime(v / (1 + i * 3), t); g.gain.exponentialRampToValueAtTime(.0008, t + .6 / (1 + i)); o.connect(g); g.connect(gB); o.start(t); o.stop(t + .62); }); },
  drum(e, t, v) { const dl = Math.max(0, t - ctx.currentTime); if (e.c === 'k') { tone(130, 46, .22, 'sine', v * 1.5, dl, gB); } else if (e.c === 't') { tone(170, 74, .3, 'sine', v * 1.4, dl, gB); noise(.03, 'lowpass', 1600, 500, v * .5, dl, 1, gB); } else if (e.c === 's') { noise(.13, 'bandpass', 2100, 1500, v * .9, dl, .7, gB); tone(210, 150, .08, 'triangle', v * .5, dl, gB); } else if (e.c === 'h') noise(.03, 'highpass', 7500, 7000, v * .35, dl, 1, gB); else if (e.c === 'x') { noise(.025, 'bandpass', 2500, 2100, v, dl, 3, gB); tone(1050, 850, .03, 'square', v * .12, dl, gB); } else if (e.c === 'n') { tone(2900, 2850, .11, 'triangle', v * .35, dl, gB); tone(4270, 4200, .07, 'sine', v * .2, dl, gB); } }
};
const TR = {
  matsuri: { bpm: 140, p: [['flute', .34, 'l8o5 e4gab4ag a4b>de2< >e4d<ba4ba g4aba2 e4gab4>d<b a4ged2 e4gagage e2.r4 >e4ede4<b4 >d4d<ba2 >e4de<b4ag a2.r4 e4gab4>d<b a4geg4ed e4gagage e2.r4'], ['pluck', .13, 'l8o4 (eb>e<b)2 (a>e<ae)2 (eb>e<b)2 (dada)2 (eb>e<b)2 (dada)2 (gb>d<b)2 (eb>e<b)2'], ['bass', .42, 'l4o2 e8e8r8e8e4b4 a8a8r8a8a4e4 e8e8r8e8e4b4 d8d8r8d8d4a4 e8e8r8e8e4b4 d8d8r8d8d4a4 g8g8r8g8g4b4 e8e8r8e8e4r4'], ['drum', .3, 'l8 t4xxt4xx t4xxtxt16t16x'], ['drum', .2, 'l8 n.n16nn n.n16nn n.n16nn n.n16n16n16n']] },
  action: { bpm: 164, p: [['sq', .11, 'l8o5 eg4ega4g >c4<bag4e4 fa4fab4a g2.r4 eg4ega4g >c4dc<b4g4 ab>c<ab4>d4< >c2.r4<'], ['pluck', .12, 'l8o4 r(ceg)2c rr(ceg)1ceg (<a>ce)2<a>c (<a>ce)2<a>c (fa>c<)2fa (fa>c<)2fa (gb>d<)2gb (gb>d<)2gb'], ['bass', .42, 'l8o2 (cc>c<c)2 (aa>a<a)2 (ff>f<f)2 (gg>g<g)2 (cc>c<c)2 (aa>a<a)2 ff>f<fgg>g<g (cc>c<c)2'], ['drum', .28, 'l8 khshkkshkhshkhss16s16']] },
  sneak: { bpm: 116, p: [['pluck', .24, 'l8o4 a4r>c<b4r4 a4rg+a4r4 >c4r<ba4rf e4r4r2 a4r>c<b4r4 >d4rc<b4rg+ a4re c4<b4> a4r4r2'], ['bass', .46, 'l8o2 arere r<g+r> arerfrer frcrfrar erbrer<b>r arere r<g+r> drarfrdr erbrerg+r a4e4a4r4'], ['drum', .22, 'l8 k4hxr4hx k4hxkrxh']] },
  cyber: { bpm: 142, p: [['pluck', .15, 'l16o4 (a>ce<a>ec<)2a>c<ae (fa>cf<a>c<)2fa>c<f (cegcegce)2 (gb>dg<b>d<)2gb>d<g'], ['sq', .085, 'l8o5 a4.e4.a4 >c4.<b4.a4 g4.e4.g4 b4.a4.g+4 a4.e4.a4 >c4.d4.e4< g4a4b4>c4< b2.r4'], ['bass', .4, 'l8o2 (aa>a<a)2 (ff>f<f)2 (cc>c<c)2 (gg>g<g)2'], ['drum', .3, 'l8 khkhskhh khkhskss']] },
  quiz: { bpm: 152, p: [['sq', .11, 'l8o5 c4fga4fc d4b-ag4r4 c4ega4gb- a4ffg4c4 c4fga4>c4< b-4>d<b-a4r4 g4ab-c4eg f4ff f4r4'], ['pluck', .13, 'l8o4 r4f>c<r4f>c< r4dfr4gb- r4egr4cg r4far4eg r4f>c<r4f>c< r4dfr4fa r4gb-r4eg r4far4fa'], ['bass', .44, 'l4o2 f>c<f>c< b->f<g>d< c g c g f a c c f>c<f>c< b->f<f>c< g>d<c g f c f r'], ['drum', .28, 'l8 khshkhsh khshkks16s16s']] },
  golf: { bpm: 108, p: [['flute', .22, 'l8o5 d4.eg4a4 b4agadr4 g4.ab4>d4< a2.r4 >d4.<ba4g4 a4gedgr4 e4.gd4e4 g2.r4'], ['pluck', .16, 'l8o4 (gb>d<b)2 (gb>d<b)2 (ea>c<a)2 (da>d<a)2 (gb>d<b)2 (eg>c<g)2 (cg>e<g)2 (gb>d<b)2'], ['bass', .38, 'l4o2 g.g8>d<b g.g8>d<b a.a8e>c< d.d8a>d< g.g8>d<b c.c8g>c< c.c8gd g.d8g4r4'], ['drum', .17, 'l8 kxhxkhxh']] },
  /* あやしい・にぎやか など、新しい種目のBGM */
  spooky: { bpm: 104, p: [['bell', .2, 'l8o5 e4r<b>e4r4 f4rce4r4 e4r<b>g4f4 d+4rf+e4r4'], ['bass', .44, 'l8o2 err4bre4 frr4>cr<f4 err4bre4 brr4f+rb4'], ['pluck', .1, 'l16o4 (eb>e<b)4 (fa>c<a)4 (eb>e<b)4 (d+f+bf+)4'], ['drum', .2, 'l8 k4rxr4xr k4rxrxxr']] },
  kitchen: { bpm: 158, p: [['sq', .1, 'l8o5 cegeabag f4a4g2 egfedfed c4e4d2 cegeabag f4a4>c2< bagfedcd c4g4c2'], ['pluck', .12, 'l8o4 (rere)2 (rfrf)2 (rere)2 (rfrf)2 (rere)2 (rfrf)2 (rfrf)2 (rere)2'], ['bass', .42, 'l8o2 (cr<g>r)2 (fr>c<r)2 (cr<g>r)2 (gr>d<r)2 (cr<g>r)2 (fr>c<r)2 (gr>d<r)2 (cr<g>r)2'], ['drum', .26, 'l8 kxshkxsh kxshkkss']] },
  dash: { bpm: 172, p: [['sq', .11, 'l8o5 a4ae>c4<b4 a4aeg4e4 f4fg a4>c4< b4bag+4e4 a4ae>c4<b4 >d4dce4c4< f4g4a4b4 >c4<b4a2'], ['pluck', .12, 'l16o4 (a>ce<a)4 (a>ce<a)4 (fa>c<a)4 (eg+b>e<)4 (a>ce<a)4 (d>fa<f)4 (fa>c<agb>d<b)2 (eg+b>e<a>cec<)2'], ['bass', .42, 'l8o2 (aa>a<a)2 (aa>a<a)2 (ff>f<f)2 (ee>e<e)2 (aa>a<a)2 (dd>d<d)2 ffffgggg eeeea4a4'], ['drum', .29, 'l8 khskkhsh khskkhss']] },
  result: { bpm: 132, p: [['flute', .26, 'l8o5 g4>c4e4d8c8< a4>c4<g2 f4a4>c4<b8a8 g2.r4 g4>c4e4f8e8 d4c4<a2 b4>c4d4<g4 >c2.r4<'], ['pluck', .15, 'l8o4 (ceg>c<)2 (cfa>c<)2 (cfa>c<)2 (<g>dgb)2 (ceg>c<)2 (<a>cea)2 (<g>dgb)2 (ceg>c<)2'], ['bass', .42, 'l4o2 cgcg fcfc fcfa gdgb cgcg aeae gdgb cgc r'], ['drum', .26, 'l8 k4shk4s4 k4shkks4']] }
};
/* ---------- 太鼓の曲(むかしからある曲と、この作品のための曲だけ) ---------- */
const CHD = { C: ['o3c', 'o2g', 'o4e', 'o4g'], G: ['o2g', 'o3d', 'o4f', 'o4b'], F: ['o2f', 'o3c', 'o4f', 'o4a'], Am: ['o2a', 'o3e', 'o4e', 'o5c'], Em: ['o2e', 'o2b', 'o4e', 'o4g'], B: ['o2b', 'o3f+', 'o4d+', 'o4a'], E: ['o2e', 'o2b', 'o4e', 'o4g+'], Dm: ['o3d', 'o2a', 'o4f', 'o4a'] };
/* 和音の名前の並びから、ベースと合いの手を作る。u=1つの和音の長さ(拍) */
const back = (c, u) => { const L = c.split(' '), P = k => 'l8' + L.map(n => { const q = CHD[n]; let o = ''; for (let i = 0; i < u; i++) o += k === 0 ? q[i % 2] + '8r8' : 'r8' + q[k + 1] + '8'; return o; }).join(''); return [['bass', .44, P(0)], ['pluck', .12, P(1)], ['pluck', .1, P(2)]]; };
const CAN = 'c2d8f8e8d8 g4g4g8a8e8f8 d4d4d8f8e8d8 c8>c8<b8a8g8f8e8d8 c2d8f8e8d8 g4g4g8a8e8f8 d4d4d8f8e8d8 c8g8d8e8c4r4 ';
const TA = ['o5c8r8d16c16o4b16o5c16', 'e8r8f16e16d+16e16', 'b16a16g+16a16b16a16g+16a16', 'o6c4o5a8o6c8', 'o5b8a8g8a8', 'b8a8g8a8', 'b8a8g8f+8'], TB = ['g8g8a16g16f16e16', 'd4e8f8', 'g8g8a16g16f16e16', 'd4c8d8', 'e8e8f16e16d16c16', 'o4b4o5c8d8', 'e8e8f16e16d16c16'], TP = 'o4b16a16g+16a16', TZ = TA.slice(0, 3).concat(['o6c4o5a8b8', 'o6c8o5b8a8g+8', 'a8e8f8d8', 'c4o4b8.a16']);
const SK = 'a4a4b2 a4a4b2 a4b4>c4<b4 a4b8a8f2 e4c4e4f4 e4e8c8<b2> a4b4>c4<b4 a4b8a8f2 e4c4e4f4 e4e8c8<b2> a4a4b2 a4a4b2 e4f4b8a8f4 e2.r4 ';
Object.assign(TR, {
  cancan: { bpm: 152, p: [['sq', .13, 'o5' + CAN + 'o6' + CAN], ['flute', .12, '(r1)8 o5' + CAN], ...back('C C G C C C G C C C G C C C G C', 4), ['drum', .28, 'l8 khshkhsh khshkhsh khshkhsh khshkkss']] },
  turk: { bpm: 126, p: [['pluck', .3, 'r4' + TP + TA.join('') + 'e4' + TP + TA.join('') + 'e4e8f8' + TB.join('') + 'o4b4' + TP + TZ.join('') + 'a4o5e8f8' + TB.join('') + 'o4b4' + TP + TZ.join('') + 'a4r4 r2'], ...back('Am Am Am Am Am Em Em B Em Am Am Am Am Em Em B Em C G C G Am E Am E Am Am Am Am Am Dm E Am C G C G Am E Am E Am Am Am Am Am Dm E Am Am', 2), ['drum', .25, 'l8 khshkhsh khshkhss']] },
  sakura2: { bpm: 126, p: [['flute', .34, 'o5' + SK + 'o5' + SK], ['pluck', .15, '(r1)14 o6' + SK], ...back('Am Am Am F C E Am F C E Am Am F E Am Am Am F C E Am F C E Am Am F E', 4), ['drum', .3, 'l8 t4xxt4xx t4xxtxt16t16x'], ['drum', .16, 'l8 n4nnn4nn']] },
  joy: { bpm: 138, p: [['flute', .3, 'l4o5 eefg gfed ccde e.d8d2 eefg gfed ccde d.c8c2 ddec de8f8ec de8f8ed cd<g2> eefg gfed ccde d.c8c2'], ['sq', .06, 'l4o5 ccde edc<b> <gg>c4c <b.b8b2> ccde edc<b> <gg>c4c <b.>c8c2 <bb>c4<g b>c8d8c4<g b>c8d8c4<b g>c<b2> ccde edc<b> <gg>c4c <b.>c8c2'], ...back('C G C G C G C C G G G G C G C C', 4), ['drum', .27, 'l8 khshkhsh khshkkss']] },
  jingle: { bpm: 160, p: [['sq', .12, 'l4o5 eee2 eee2 egc.d8 e1 fff.f8 feee8e8 edde d2g2 eee2 eee2 egc.d8 e1 fff.f8 feee8e8 ggfd c1'], ['bell', .12, 'l4o6 eee2 eee2 egc.d8 e1 fff.f8 feee8e8 edde d2g2 eee2 eee2 egc.d8 e1 fff.f8 feee8e8 ggfd c1'], ...back('C C C C F C G G C C C C F C G C', 4), ['drum', .27, 'l8 khshkhsh khshkhss'], ['drum', .22, 'l8 nnnnnnnn']] }
});
A.lag = U.store.get('lag', 0); A.setLag = v => { A.lag = v; U.store.set('lag', v); };
const load = n => { const T = TR[n]; if (!T.c) T.c = T.p.map(q => Object.assign({ i: q[0], v: q[1] }, parse(q[2], T.bpm))); return T; };
A.songInfo = n => { const T = load(n); return { len: Math.max(...T.c.map(c => c.len)), bar: 240 / T.bpm }; };
/* 曲を「あと d 秒で頭が来る」位置から、rep 回だけ流す。ずれたら sync で直す */
A.song = (n, rep, d) => { const T = load(n); A.cur = 'song'; st = { T, t0: 0, idx: T.c.map(() => 0), lp: T.c.map(() => 0), once: rep, L: Math.max(...T.c.map(c => c.len)) }; A.songSync(d); };
A.songSync = d => { if (!st || !st.once || !ctx || ctx.state !== 'running') return; const w = ctx.currentTime + d - Math.min(.25, ctx.outputLatency || ctx.baseLatency || 0); if (st.t0 && Math.abs(w - st.t0) < .03) return; st.t0 = w; const el = ctx.currentTime - w; st.T.c.forEach((c, k) => { if (el <= 0) { st.idx[k] = 0; st.lp[k] = 0; return; } st.lp[k] = Math.floor(el / c.len); const q = el - st.lp[k] * c.len; let i = c.ev.findIndex(e => e.t >= q); if (i < 0) { i = 0; st.lp[k]++; } st.idx[k] = i; }); };
let st = null;
A.music = n => {
  if (A.cur === n) return; A.cur = n; st = null; if (!n || !TR[n]) return; const T = load(n);
  st = { T, t0: 0, idx: T.c.map(() => 0), lp: T.c.map(() => 0) };
};
A.trackInfo = () => Object.keys(TR).map(k => [k, TR[k].p.map(q => { const c = parse(q[2], TR[k].bpm); return +(c.len / (240 / TR[k].bpm)).toFixed(4); })]);
function sched() {
  if (!st || !ctx || ctx.state !== 'running' || A.bgm <= 0) { if (st) st.t0 = 0; return; }
  const now = ctx.currentTime; if (!st.t0) { if (st.once) return; st.t0 = now + .12; st.idx.fill(0); st.lp.fill(0); }
  st.T.c.forEach((c, k) => { for (let g = 0; g < 40; g++) { if (st.once && st.lp[k] * c.len >= st.once * st.L - .01) break; const e = c.ev[st.idx[k]], t = st.t0 + st.lp[k] * c.len + e.t; if (t > now + .26) break; if (t > now - .05) { try { IN[c.i](e, Math.max(t, now), c.v); } catch (x) { /* 続行 */ } } if (++st.idx[k] >= c.ev.length) { st.idx[k] = 0; st.lp[k]++; } } });
}
/* よみあげ(旗あげ用)。日本語の声がある端末だけ */
let jv;
A.say = (txt, rate = 1.3) => { if (!A.voice || A.se <= 0 || !window.speechSynthesis) return; try { if (jv === undefined || jv === null) { const vs = speechSynthesis.getVoices(); jv = vs.find(v => /^ja/i.test(v.lang)) || null; } if (!jv) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'ja-JP'; u.voice = jv; u.rate = rate; u.volume = Math.min(1, A.se); speechSynthesis.speak(u); } catch (e) { /* 読み上げなしで続行 */ } };
})();
