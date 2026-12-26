/* save.js — ダンジョンの記録(この端末に保存)。もちもの・レベル・小判・ずかん・どこまで進んだか */
(function () {
'use strict';
const TW = window.TW, U = TW.U, DN = TW.Dan, cl = U.clamp, SV = DN.SV = {}, MAX = SV.MAX = 120, LMAX = 80;
const num = (v, d) => typeof v === 'number' && isFinite(v) ? v : d;
/* ---------- 物 ---------- {i:番号 k:w武器/a よろい/c おまもり t:武器の種類 l:レベル r:レア度 u:でんせつの番号 s:かさね b:[[効果,数]] n:新しい lk:まもる} */
const okIt = o => o && typeof o === 'object' && 'wac'.includes(o.k) && o.k && num(o.l, 0) >= 1 && num(o.r, -1) >= 0 && o.r <= 4 && (o.k !== 'w' || DN.WT[o.t]) && (o.u === undefined || DN.UQ[o.u]) && Array.isArray(o.b);
/* はじめに 持っているのは 刀と よろいだけ。ほかの武器は 敵や 宝箱から 手に入れる */
const NEWS = () => ({ v: 1, st: 1, L: 1, xp: 0, g: 0, it: [{ i: 1, k: 'w', t: 0, l: 1, r: 0, b: [] }, { i: 2, k: 'a', t: 0, l: 1, r: 0, b: [] }], eq: { w: 1, a: 2, c: 0 }, bk: {}, pt: {}, ar: DN.AR.map(() => 0), sn: 8, mr: 1, run: 0, kl: 0 });
let D = null;
SV.load = () => {
  if (D) return D; const o = U.store.get('dan', null), n = NEWS(); if (!o || typeof o !== 'object' || o.v !== 1 || !Array.isArray(o.it)) return (D = n);
  D = Object.assign(n, o); D.it = o.it.filter(okIt); D.L = cl(Math.round(num(o.L, 1)), 1, 99); D.xp = Math.max(0, num(o.xp, 0)); D.g = Math.max(0, Math.round(num(o.g, 0))); D.ar = DN.AR.map((_, k) => cl(num(o.ar && o.ar[k], 0), 0, DN.MAXF)); D.mr = Math.max(1, num(o.mr, 1)); D.bk = o.bk && typeof o.bk === 'object' ? o.bk : {}; D.pt = o.pt && typeof o.pt === 'object' ? o.pt : {}; D.eq = Object.assign({ w: 0, a: 0, c: 0 }, o.eq); D.sn = Math.max(num(o.sn, 8), ...D.it.map(q => q.i + 1), 8);
  /* 3.9.0 では はじめから 武器を 6つ 持っていた。まだ 使っていない はじめの武器は 記録から はずす */ if (!o.st) { D.st = 1; D.it = D.it.filter(q => !(q.k === 'w' && q.t && q.i < 7 && q.l === 1 && !q.r && !q.b.length && !q.lk && q.i !== D.eq.w)); }
  /* 武器が 1つもない(こわれた記録)ときは はじめの武器を わたす */ if (!D.it.some(q => q.k === 'w')) n0(D); for (const k of ['w', 'a', 'c']) if (!D.it.some(q => q.i === D.eq[k] && q.k === k)) D.eq[k] = k === 'c' ? 0 : (D.it.find(q => q.k === k) || { i: 0 }).i; return D;
};
const n0 = q => { q.it.push({ i: q.sn++, k: 'w', t: 0, l: 1, r: 0, b: [] }); };
let tm = 0; SV.save = now => { if (!D) return; clearTimeout(tm); const f = () => U.store.set('dan', D); if (now) f(); else tm = setTimeout(f, 250); };
SV.flush = () => { if (tm) { clearTimeout(tm); tm = 0; if (D) U.store.set('dan', D); } }; window.addEventListener('pagehide', SV.flush); document.addEventListener('visibilitychange', () => { if (document.hidden) SV.flush(); });
SV.reset = () => { D = NEWS(); SV.save(1); };

/* ---------- 名前・強さ ---------- */
DN.itN = o => o.u !== undefined ? DN.UQ[o.u].n : o.k === 'w' ? DN.PRE[DN.tier(o.l)] + DN.WT[o.t].n : o.k === 'a' ? DN.ARN[DN.tier(o.l)] : DN.CHN[DN.tier(o.l)];
const RK = o => DN.RR[o.r].k * (1 + .08 * (o.s || 0));
DN.itA = o => 10 * Math.pow(DN.GH, o.l - 1) * RK(o); DN.itH = o => 100 * Math.pow(DN.GA, o.l - 1) * RK(o); DN.itC = o => 3 + o.r * 2 + (o.s || 0);
/* 大きな数は 読みやすく */
DN.nf = v => v < 1 ? String(Math.round(v * 10) / 10) : String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',');
SV.eq = () => { const d = SV.load(), g = k => d.it.find(q => q.i === d.eq[k] && q.k === k) || null; return { w: g('w'), a: g('a'), c: g('c') }; };
/* そうび → たたかう力 */
DN.stat = (E, L, kl) => {
  const B = {}, ef = {}; for (const k of ['w', 'a', 'c']) { const o = E[k]; if (!o) continue; for (const [n, v] of o.b) B[n] = (B[n] || 0) + v; if (o.u !== undefined) { const u = DN.UQ[o.u]; ef[u.ef] = 1 + (o.s || 0) * .12; if (u.ef2) ef[u.ef2] = 1 + (o.s || 0) * .12; } }
  const cp = E.c ? DN.itC(E.c) : 0, b = k => B[k] || 0, w = E.w || { k: 'w', t: 0, l: 1, r: 0, b: [] };
  return { t: w.t, atk: DN.itA(w) * (1 + (kl || DN.TU.lv) * (L - 1)) * (1 + (b('atk') + cp) / 100), mhp: Math.round((E.a ? DN.itH(E.a) : 70) * (1 + (kl || DN.TU.lv) * (L - 1)) * (1 + (b('hp') + cp) / 100) * (ef.bear ? 1.25 : 1)), cr: 5 + b('cr') + (ef.cdmg ? 15 : 0), cd: 1.6 + b('cd') / 100 + (ef.cdmg ? 1 * ef.cdmg : 0), sp: 1 + b('sp') / 100, mv: 1 + b('mv') / 100 + (ef.swift ? .12 * ef.swift : 0), ct: 1 - Math.min(.6, b('ct') / 100 + (ef.cdr ? .35 * ef.cdr : 0)), lk: b('lk') + (ef.leech ? 4 * ef.leech : 0), rg: b('rg') + (ef.regen ? .8 * ef.regen : 0), lu: 1 + b('lu') / 100 + (ef.luck ? .4 * ef.luck : 0), gd: 1 + b('gd') / 100 + (ef.gold ? 1 * ef.gold : 0), df: Math.min(.6, b('df') / 100 + (ef.thorn ? .15 : 0) + (ef.aura ? .1 : 0) + (ef.guard ? .2 : 0)), bs: 1 + b('bs') / 100, ef, L };
};
/* 「つよさ」の数。階の「おすすめ」と くらべられる(R の 10倍) */
DN.pw = s => Math.max(1, Math.round(10 * (.6 * (1 + Math.log(s.atk / 10) / Math.log(DN.GH)) + .4 * (1 + Math.log(s.mhp / 100) / Math.log(DN.GA)))));
SV.stat = () => DN.stat(SV.eq(), SV.load().L); SV.pw = () => DN.pw(SV.stat());
/* つよさが 足りない人は、いっしょに遊べるように 少し強くする */
DN.help = (s, r) => { const q = 1 + (DN.eR(r) - 1) * .7, a = 10 * Math.pow(DN.GH, q - 1), h = Math.round(100 * Math.pow(DN.GA, q - 1)); s.hp = s.atk < a || s.mhp < h ? 1 : 0; s.atk = Math.max(s.atk, a); s.mhp = Math.max(s.mhp, h); return s; };
/* CPU の力 */
DN.botSt = (r, lv, t) => { const l = Math.max(1, DN.eR(r) * [.76, .92, 1.06][lv] + (lv > 1 ? .6 : 0)); return DN.stat({ w: { k: 'w', t, l, r: 1, b: [] }, a: { k: 'a', l: l + .5, r: 1, b: [] }, c: null }, 1 + Math.round(l * .6), .02); };

/* ---------- レベル・小判 ---------- */
DN.need = L => Math.round(46 * Math.pow(1.115, L - 1) + 14 * (L - 1));
SV.xp = n => { const d = SV.load(); if (d.L >= LMAX) return 0; d.xp += n; let up = 0; while (d.L < LMAX && d.xp >= DN.need(d.L)) { d.xp -= DN.need(d.L); d.L++; up++; } SV.save(); return up; };
SV.gold = n => { const d = SV.load(); d.g = Math.max(0, d.g + Math.round(n)); SV.save(); return d.g; };
DN.price = o => Math.max(3, Math.round(8 * Math.pow(1.08, o.l - 1) * [1, 1.6, 2.8, 5, 12][o.r])); DN.upc = o => Math.round(80 * Math.pow(1.095, o.l - 1) * [1, 1.1, 1.25, 1.5, 1.8][o.r]); SV.cap = () => Math.round(SV.load().mr) + 2;
SV.upg = o => { const d = SV.load(), c = DN.upc(o); if (o.l >= SV.cap() || d.g < c) return false; d.g -= c; o.l++; SV.save(1); return true; };
/* おまけの効果を つけなおす(小判の 使い道) */
DN.rbc = o => Math.round(DN.upc(o) * .7); SV.reb = o => { const d = SV.load(), c = DN.rbc(o); if (!o.b.length || d.g < c) return false; d.g -= c; const was = JSON.stringify(o.b); for (let i = 0; i < 6; i++) { o.b = DN.mk(o.k, o.t, o.l, o.r, o.u).b; if (JSON.stringify(o.b) !== was) break; } SV.save(1); return true; };
/* 同じ でんせつを 1つに かさねる */
SV.dup = o => o.u === undefined || (o.s || 0) >= 5 ? null : SV.load().it.filter(q => q !== o && q.u === o.u && !q.lk).sort((a, b) => (a.s || 0) - (b.s || 0))[0] || null;
SV.fuse = o => { const q = SV.dup(o); if (!q) return false; const d = SV.load(); o.l = Math.max(o.l, q.l); o.s = Math.min(5, (o.s || 0) + (q.s || 0) + 1); d.it.splice(d.it.indexOf(q), 1); for (const k in d.eq) if (d.eq[k] === q.i) d.eq[k] = o.i; SV.save(1); return true; };
const worn = o => { const e = SV.load().eq; return e.w === o.i || e.a === o.i || e.c === o.i; }; SV.worn = worn;
SV.sell = o => { const d = SV.load(), k = d.it.indexOf(o); if (k < 0 || worn(o) || o.lk) return 0; d.it.splice(k, 1); const p = DN.price(o); d.g += p; SV.save(1); return p; };
SV.wear = o => { SV.load().eq[o.k] = o.i; o.n = 0; SV.save(1); };
/* 手に入れる。いっぱいのときは 弱いものから 小判にする */
SV.add = o => {
  const d = SV.load(); o.i = d.sn++; o.n = 1; d.it.push(o); if (o.u !== undefined) { d.bk[o.u] = (d.bk[o.u] || 0) + 1; d.pt[o.u] = 0; } let sold = null;
  if (d.it.length > MAX) { const c = d.it.filter(q => !worn(q) && !q.lk && q.u === undefined && q !== o).sort((a, b) => a.r * 6 + a.l - b.r * 6 - b.l)[0]; if (c) { sold = c; d.g += DN.price(c); d.it.splice(d.it.indexOf(c), 1); } } SV.save(); return sold;
};
/* 今より 強いか(そうびの やじるし) */
SV.better = o => { const E = SV.eq(), L = SV.load().L, a = DN.pw(DN.stat(E, L)), F = Object.assign({}, E); F[o.k] = o; return DN.pw(DN.stat(F, L)) - a; };

/* ---------- 落ちる物を 決める ---------- */
const rr = (a, b) => a + (b - a) * Math.random();
DN.mk = (k, t, l, r, u) => {
  const o = { k, l: Math.max(1, Math.round(l)), r, b: [] }; if (k === 'w') o.t = t; else o.t = 0; if (u !== undefined) o.u = u; const P = Object.keys(DN.BN).filter(n => DN.BN[n][4].includes(k)); for (let i = 0; i < DN.RR[r].b && P.length; i++) { const n = P.splice(Math.floor(Math.random() * P.length), 1)[0], q = DN.BN[n], v = rr(q[1], q[2]) * (r > 2 ? 1.12 : 1); o.b.push([n, v < 3 ? Math.round(v * 10) / 10 : Math.round(v)]); } return o;
};
/* 1こ つくる。q=よさ(0 ふつうの敵 1 つよい敵・宝箱 2 ボス) */
DN.rnd = (R, q, f) => { const d = (DN.deep(f) - 1) * .035, x = Math.random(), T = [[.5, .85, .97], [.18, .62, .9], [0, .38, .8]][q], r = x < T[0] - d * 2 ? 0 : x < T[1] - d ? 1 : x < T[2] - d ? 2 : 3, kx = Math.random(), k = kx < .5 ? 'w' : kx < .78 ? 'a' : 'c'; /* 武器は いま つかっている種類が 出やすい */ const E = SV.eq(), t = Math.random() < .4 && E.w ? E.w.t : Math.floor(Math.random() * 6); return DN.mk(k, t, R + rr(-2.2, .3 + q * .5), r); };
/* でんせつの くじ。はずれるほど 当たりやすくなる */
SV.luck = u => 1 + Math.min(4, (SV.load().pt[u] || 0));
SV.uq = (u, R, f, lu, mul = 1) => { const d = SV.load(), p = DN.UP[DN.UQ[u].s] * DN.deep(f) * mul * lu, q = p * SV.luck(u); d.pt[u] = Math.min(6, (d.pt[u] || 0) + p); if (Math.random() >= q) return null; const v = DN.UQ[u]; return DN.mk(v.k, v.t || 0, R + rr(-.5, 1), 4, u); };

/* ---------- すすみぐあい ---------- */
SV.open = a => { const o = DN.AR[a].op, r = SV.load().ar; return o < 0 || r[o] >= 5 || r[a] > 0; }; /* はじめられる階: ボスを たおした所まで。つよさが じゅうぶん(おすすめの 1.2倍)なら、はじめての場所でも 深い階から はじめられる */ SV.starts = a => { const m = SV.load().ar[a], p = SV.pw(), o = [1]; for (let f = 5; f < DN.MAXF; f += 5) if (m >= f || p >= DN.rec(a, f + 1) * 1.2) o.push(f + 1); return o; };
SV.clear = (a, f) => { const d = SV.load(), o = d.ar[a]; d.ar[a] = Math.max(o, f); d.mr = Math.max(d.mr, DN.rk(a, f)); SV.save(1); return o < f; };
SV.count = a => { const b = SV.load().bk; let n = 0; DN.UQ.forEach(u => { if ((a === undefined || u.a === a) && b[u.i]) n++; }); return n; };
})();
