/* snd.js — 音ゲーの 曲を 用意して 鳴らす
 *  ・曲は この端末の中で 音に する(べつの作業場 = Worker で。できた物は 3曲まで とっておく)
 *  ・ノーツは「いま 耳に 聞こえている 所」(O.pos)に 合わせて 動かす。音の 時計は 画面の 時計より 正かく
 *  ・音の 大きさや ノーツの速さは みんな 同じ。音の おくれ(O.aj)だけは、たたいた時の ずれから 自動で 合わせる(play.js の learn) */
(function () {
'use strict';
const TW = window.TW, { U, Audio: A } = TW, O = TW.Oto;
const auto = U.store.get('otoauto', {}) || {}, num = v => typeof v === 'number' && isFinite(v) ? v : 0, HIT = .5; O.aj = U.clamp(num(auto.aj), -150, 400); /* 自動で 合わせた 音の おくれ(ミリ秒) */ let slow = auto.sr ? 1 : 0; /* 1=軽い音で作る(おそい端末) */
const keepA = () => U.store.set('otoauto', { aj: Math.round(O.aj), sr: slow }); /* 急に 動くと ノーツが とんで 見えるので、1秒に 0.12秒ずつ ゆっくり ずらす */ let aim = O.aj; O.eye = 0; O.keepAj = () => { O.aj = aim; keepA(); }; O.shift = k => { const a = aim; aim = U.clamp(a + k * 1000, -150, 400); return (aim - a) / 1000; }; O.moving = () => Math.abs(aim - O.aj) > .5; O.slide = h => { if (aim !== O.aj) O.aj += U.clamp(aim - O.aj, -120 * h, 120 * h); };
const GAIN = Math.pow(.8, 1.6) * 1.05;
/* ---------- 曲を 音に する ---------- */
const B = new Map(); /* 名前 → { st:0=作っている 1=できた -1=だめ, p:すすみぐあい, L, R, sr, buf } */
let job = null, que = null;
const KEEP = 3, plain = C => ({ len: C.len, bt: C.bt, br: C.br, rv: C.rv, lv: C.lv, tr: C.tr });
/* 作業場で 動かす 仕事: S=楽譜を 音に / z=小さくした音を もどす / e=音を 小さくする / a=曲の速さを しらべる */
const JOB = 'const doJob=(d,f)=>d.z?Dec().dec(d.z,f):d.e?{b:Dec().enc(d.e[0],d.e[1],d.e[2],f)}:d.a?{r:Ana().run(d.a,f)}:Lib().render(d.S,d.sr,f)', doJob = (d, f) => d.z ? TW.OCod.Lib().dec(d.z, f) : d.e ? { b: TW.OCod.Lib().enc(d.e[0], d.e[1], d.e[2], f) } : d.a ? { r: TW.OAna.Lib().run(d.a, f) } : TW.OSyn.Lib().render(d.S, d.sr, f);
let url = null; const work = () => { if (url === null) { try { url = URL.createObjectURL(new Blob(['"use strict";const Lib=' + TW.OSyn.Lib.toString() + ';const Dec=' + TW.OCod.Lib.toString() + ';const Ana=' + TW.OAna.Lib.toString() + ';' + JOB + ';onmessage=e=>{const d=e.data;try{const r=doJob(d,p=>postMessage({p}));const t=[];if(r.L){t.push(r.L.buffer);if(r.R!==r.L)t.push(r.R.buffer);}if(r.b)t.push(r.b.buffer);postMessage(r,t);}catch(x){postMessage({x:String(x)});}};'], { type: 'text/javascript' })); } catch (e) { url = ''; } } if (!url) return null; try { return new Worker(url); } catch (e) { url = ''; return null; } };
/* 1つの 仕事を たのむ(作る画面で 使う)。画面が 固まらない */
O.job = (d, pg, tr) => new Promise((ok, ng) => { const w = work(), main = () => setTimeout(() => { try { ok(doJob(d, pg)); } catch (x) { ng(x); } }, 40); if (!w) { main(); return; } w.onmessage = q => { const r = q.data; if (r.p !== undefined && !r.L && !r.b && !r.r) { if (pg) pg(r.p); return; } w.terminate(); if (r.x) ng(new Error(r.x)); else ok(r); }; w.onerror = x => { if (x.preventDefault) x.preventDefault(); w.terminate(); url = ''; main(); }; try { w.postMessage(d, tr || []); } catch (x) { w.terminate(); main(); } });
function run(k, make) {
  const e = B.get(k); if (!e) return; const t0 = performance.now(); let D; const done = r => { if (job && job.k === k) job = null; if (r && r.L) { Object.assign(e, { st: 1, p: 1, L: r.L, R: r.R || r.L, sr: r.sr, buf: null }); if (!D.z && performance.now() - t0 > 6500 && !slow) { slow = 1; keepA(); } } else e.st = -1; next(); };
  try { D = make(); } catch (x) { console.error('曲', k, x); D = null; } if (!D) { D = {}; done(null); return; } const m = D.z ? { z: D.z } : { S: plain(D), sr: slow ? 32000 : 44100 }, w = work();
  if (w) { job = { k, w }; w.onmessage = q => { const d = q.data; if (d.p !== undefined && !d.L) { e.p = d.p; return; } w.terminate(); if (d.x) console.error('曲', k, d.x); done(d.L ? d : null); }; w.onerror = x => { if (x.preventDefault) x.preventDefault(); w.terminate(); job = null; url = ''; run(k, make); }; w.postMessage(m); }
  else { job = { k, w: null }; setTimeout(() => { try { done(doJob(m)); } catch (x) { console.error(x); done(null); } }, 40); }
}
const next = () => { if (job || !que) return; const q = que; que = null; if (B.has(q.k) && B.get(q.k).st === 0) run(q.k, q.make); };
/* 曲を 用意する。もう あれば すぐ 返す */
O.need = (k, make) => {
  let e = B.get(k); if (e && e.st >= 0) { e.at = performance.now(); return e; } e = { st: 0, p: 0, at: performance.now() }; B.set(k, e);
  if (job && job.k !== k) { /* 前の曲は いらなくなった */ if (job.w) { job.w.terminate(); B.delete(job.k); job = null; } else { que = { k, make }; return e; } }
  const L = [...B].filter(q => q[0] !== k && q[0] !== cur.k).sort((a, b) => a[1].at - b[1].at); while (L.length && B.size > KEEP) B.delete(L.shift()[0]);
  if (job) que = { k, make }; else run(k, make); return e;
};
O.buf = k => B.get(k); O.drop = k => { B.delete(k); }; O.busy = () => !!job; /* もう ある音を わたす(ファイルの ためし聞き) */ O.give = (k, L, R, sr) => { B.set(k, { st: 1, p: 1, L, R: R || L, sr, buf: null, at: performance.now() }); };
/* ゲームの曲 */
O.needSong = id => O.need('b:' + id, () => O.comp(id));
/* ---------- 鳴らす ---------- */
let out = null, src = null, est = null, bads = 0; const cur = O.cur = { k: null, t0: 0, lat: 0, on: 0, rate: 1 };
const conn = c => { if (!out || out.context !== c) { out = c.createGain(); out.gain.value = GAIN; out.connect(c.destination); } return out; };
O.out = () => { const c = A.ctx(); return c ? conn(c) : null; };
/* 音の時計(秒)。currentTime は とびとびに 進むので、いちばん 進んでいる 値に 合わせて なめらかに する */
const clk = ts => { const c = A.ctx(); if (!c) return null; const n = performance.now() / 1000, d = c.currentTime - n; if (est === null || d > est) { est = d; bads = 0; } else if (d < est - .05) { if (++bads > 3) { est = d; bads = 0; } } else { bads = 0; est -= 2e-6; } return (ts === undefined ? n : ts / 1000) + est; };
const lat = c => { const l = c.outputLatency; return Math.min(.45, l > 0 ? l : (c.baseLatency || 0) + .008); };
const session = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (e) { /* */ } };
O.stop = (f = .06) => { cur.k = null; cur.on = 0; if (src) { const s = src; src = null; try { const c = A.raw(), t = c.currentTime; s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, f / 3); s.n.stop(t + f + .05); } catch (e) { /* */ } } session('auto'); };
/* k の曲を、いま 耳に at 秒めが 聞こえるように 鳴らす。鳴らせたら 1 */
O.play = (k, at, rate = 1) => {
  const e = B.get(k), c = A.ctx(); if (src) O.stop(.03); if (!c || !e || e.st !== 1 || A.mute) return 0; try {
    if (!e.buf) { const b = c.createBuffer(e.R === e.L ? 1 : 2, e.L.length, e.sr); if (b.copyToChannel) { b.copyToChannel(e.L, 0); if (e.R !== e.L) b.copyToChannel(e.R, 1); } else { b.getChannelData(0).set(e.L); if (e.R !== e.L) b.getChannelData(1).set(e.R); } e.buf = b; e.bc = c; e.n = e.L.length; /* 同じ物を 2つ 持たない */ if (!e.keep) e.L = e.R = null; }
    const n = c.createBufferSource(), g = c.createGain(), la = lat(c), st = c.currentTime + .03, p = at + (la + .03) * rate; n.buffer = e.buf; n.playbackRate.value = rate; n.connect(g); g.connect(conn(c)); if (p >= e.buf.duration) return 0;
    if (p < 0) n.start(st - p / rate, 0); else { g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(1, st + .05); n.start(st, p); } src = { n, g }; est = null; bads = 0; clk(); cur.k = k; cur.lat = la; cur.t0 = st - p / rate; cur.rate = rate; cur.on = 1; cur.len = e.buf.duration; session('playback'); return 1;
  } catch (x) { console.error(x); return 0; }
};
/* いま 聞こえている 所(秒)。鳴っていなければ null。ts=さわった瞬間の 時刻 */
O.raw = ts => { if (!cur.on) return null; const t = clk(ts); return t === null ? null : (t - cur.t0 - cur.lat) * cur.rate; };
O.pos = ts => { const p = O.raw(ts); return p === null ? null : p - O.aj / 1000 * cur.rate; };
/* ネットの 時計と くらべて ずれていたら 鳴らし直す(画面を 閉じて もどった時・とちゅう参加)。want=いま 聞こえていてほしい 所 */
let lch = 0, lre = 0, lk = null; O.sync = (k, want, tol = .12) => { if (A.mute) return; if (lk !== k) { lk = k; lch = lre = 0; } /* とちゅうで イヤホンを つないだ・はずした: 音の おくれが かわるので、鳴らし直して 合わせる */ const c = A.ctx(); if (c && cur.on && cur.k === k) { if (Math.abs(lat(c) - cur.lat) > .04) { if (++lch >= 4 && lre < 3) { lch = 0; lre++; if (O.play(k, want)) return; } } else lch = 0; } const p = cur.k === k ? O.raw() : null; if (p === null || Math.abs(p - want) > tol) { const e = B.get(k); if (e && e.st === 1 && want < (e.L ? e.L.length : e.n) / e.sr - .1) O.play(k, want); } };
/* 音の 中身 [左, 右] */
O.pcm = k => { const e = B.get(k); return !e || e.st !== 1 ? null : e.L ? [e.L, e.R] : [e.buf.getChannelData(0), e.buf.getChannelData(e.buf.numberOfChannels > 1 ? 1 : 0)]; };
/* カチッ・コッ(タイミング合わせ・作る画面)。t=音の時計の 時刻 */
O.click = (t, hi, v = 1) => { const c = A.ctx(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = hi ? 1760 : 1175; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.28 * v, t + .002); g.gain.exponentialRampToValueAtTime(.0008, t + .06); o.connect(g); g.connect(conn(c)); o.start(t); o.stop(t + .08); };
O.clk = clk; O.lat = () => { const c = A.ctx(); return c ? lat(c) : 0; };
/* たたいた音 */
O.tap = n => A.at(n, HIT);
document.addEventListener('visibilitychange', () => { if (document.hidden) { est = null; } });
})();
