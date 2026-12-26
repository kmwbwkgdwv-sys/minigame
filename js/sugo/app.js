/* app.js — すごろくと ミニゲームの行き来・コインの受けわたし・説明の窓 */
(function () {
'use strict';
const TW = window.TW, { U, Mo, Audio: A, Input: I } = TW, App = TW.App, SG = TW.SG, N = TW.Net, M = TW.Match, D = TW.GAMES.sugo;
const $ = id => document.getElementById(id), clone = o => JSON.parse(JSON.stringify(o)), esc = U.esc, S4 = [0, 1, 2, 3];
const X = '<button class="x" aria-label="閉じる">✕</button>', awn = '<span class="awn" style="--c1:' + D.cols[0] + ';--c2:' + D.cols[1] + '"></span>';
const seg = (k, a, v) => '<div class="seg" data-o="' + k + '">' + a.map(q => '<button data-v="' + q[0] + '" class="' + (String(v) === String(q[0]) ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>';

/* ---------- ターン数と かかる時間 ---------- */
SG.TURNS = [10, 15, 20, 25, 30, 40];
SG.est = (tn, v) => { const m = tn * (v > 1 ? 3.2 : 3.7) + 3, q = Math.round(m / 10) * 10; return q < 60 ? '約' + q + '分' : '約' + Math.floor(q / 60) + '時間' + (q % 60 ? (q % 60 === 30 ? '半' : q % 60 + '分') : ''); };
const OP = App.sgo = Object.assign({ tn: 20, bn: 1, v: 1 }, U.store.get('sgo', {}));
Object.assign(D, {
  /* 説明画面の設定。ここで決めたことは 全員同じ */
  opts: () => '<span>ターン数</span>' + seg('tn', SG.TURNS.map(n => [n, n]), OP.tn) + '<span>はやさ</span><div class="two">' + seg('v', [[1, 'ふつう'], [1.5, 'はやい']], OP.v) + '<span>ボーナス賞</span>' + seg('bn', [[1, 'あり'], [0, 'なし']], OP.bn) + '</div>',
  setOpt: (k, v) => { OP[k] = +v; U.store.set('sgo', OP); }, getOpt: () => ({ tn: OP.tn, bn: OP.bn, v: OP.v }),
  inf: o => '<em>' + (o.tn || 20) + 'ターン（' + SG.est(o.tn || 20, o.v) + '）</em><em>はやさ ' + (o.v > 1 ? 'はやい' : 'ふつう') + '</em><em>ボーナス賞 ' + (+o.bn ? 'あり' : 'なし') + '</em>',
  note: o => '<b>' + o.tn + 'ターン</b>で ' + SG.est(o.tn, o.v),
  ctl: (t, m) => [[m ? 'タップ' : 'スペース', m ? 'とめる' : 'えらぶ・とめる'], [m ? TW.Art.icon('pack') : 'K', 'アイテム'], [m ? TW.Art.icon('map') : 'M', 'マップ']], pad: () => [I.layout].concat(I.lab || []), help: () => App.sugoHelp(), pic: mp => 'sg_' + SG.BOARDS[mp >= 0 ? mp : 0].id
});

/* ---------- はじめる・もどる ---------- */
/* いまの4人の顔ぶれ。いない席は、はじめに決めたCPU */
App.sugoPl = sg => { const sl = App.slots(), used = sl.filter(Boolean).map(m => m.sp), left = Mo.all().filter(k => !used.includes(k) && !sg.cs.includes(k)); return sl.map((m, k) => m ? { nm: m.nm, sp: m.sp, b: 0 } : { nm: sg.cn[k], sp: used.includes(sg.cs[k]) ? left.pop() : sg.cs[k], b: 1 }); };
App.sugoStart = (o, lv, mp) => {
  const g = clone(App.g || App.newG()), r = U.rng(Math.random() * 1e9), used = App.slots().filter(Boolean).map(m => m.sp), b = mp >= 0 ? mp : r.int(SG.BOARDS.length), cs = r.shuffle(Mo.all().filter(k => !used.includes(k))).slice(0, 4); while (cs.length < 4) cs.push(cs[0]);
  g.sg = SG.fresh({ b, tn: +o.tn || 20, bn: +o.bn, v: +o.v || 1, lv: Math.max(0, lv), pl: [1, 1, 1, 1], cn: r.shuffle(TW.CPUN.slice()).slice(0, 4), cs }); App.sugoPlay(g);
};
/* すごろくの画面へ(はじめるとき・ミニゲームから もどるとき) */
App.sugoPlay = g => { const sg = g.sg; App.tab = 'sugo'; App.hnOf(g, sg.re !== 'open'); g.n = (g.n || 0) + 1; g.st = 'play'; g.id = 'sugo'; g.mode = 'ffa'; g.lv = sg.lv; g.opt = { mp: sg.b }; g.cup = null; g.res = null; g.look = null; g.tm = [0, 0, 1, 1]; g.seed = Math.floor(Math.random() * 1e9); g.pl = App.sugoPl(sg); g.t0 = Math.round(N.now() + 700); App.setG(g); };
App.sugoBack = () => { const g = clone(App.g); if (g.sg) App.sugoPlay(g); else App.toLobby(); };
/* すごろくから 出るとき: ミニゲームへ か、表彰へ */
App.sugoOut = m => {
  const g = clone(App.g), nx = m.W.nx; if (g.st !== 'play' || g.n !== m.cfg.n || !nx) return; const B = g.sg = clone(m.W.B); S4.forEach(s => { if (!B.P[s]) return; const w = m.who(s); g.pl[s].nm = w.nm; g.pl[s].sp = w.sp; });
  if (nx.k === 'fin') { const v = B.P.map(p => p ? p.c : 0), r = TW.rank({ mode: 'ffa', pl: g.pl, tm: g.tm }, v); g.st = 'result'; g.cup = null; g.res = { rank: r.rank, pts: [0, 0, 0, 0], v, tie: r.tie, team: null, nt: '', fin: 2 }; App.setG(g); return; }
  const d = TW.GAMES[nx.id]; g.tm = nx.m === 't' ? SG.PAIRS[nx.q].slice() : [0, 0, 1, 1];
  g.cup = { sg: 1, k: nx.k, l: [d.id], ms: nx.m === 't' ? 't' : 'f', tq: '', i: 0, dn: 1, sc: B.P.map(p => p ? p.c : 0), w: [0, 0, 0, 0], m: 'sg', lv: B.lv, cn: B.cn, cs: B.cs, x: nx.x || 1, t: B.t, tn: B.tn, pot: nx.pot || 0, pd: nx.pd || null, a: nx.a, b: nx.b };
  M.stop(); g.st = 'lobby'; g.res = null; g.look = null; App.g = g; App.show('lobby'); App.openRule(nx.id, { cup: g.cup }); if (N.online) N.setG(clone(App.g));
};
/* ミニゲームの結果 → コイン */
App.sugoGain = (c, r, pl) => {
  const sl = S4.filter(s => pl[s]), o = [0, 0, 0, 0]; if (c.k === 'mini') { if (r.team) sl.forEach(s => { o[s] = (r.tie ? 5 : r.rank[s] === 0 ? 8 : 2) * c.x; }); else sl.forEach(s => { o[s] = SG.PAY[r.rank[s]] * c.x; }); return o; }
  /* 2対2の かけ勝負は 勝ったチームで 山分け。引き分けなら 出した分が もどる */
  if (r.team) { const w = sl.filter(s => r.rank[s] === 0); if (r.tie) sl.forEach(s => { o[s] = c.pd ? c.pd[s] : Math.floor(c.pot / 4); }); else w.forEach((s, i) => { o[s] = Math.floor(c.pot / w.length) + (i < c.pot % w.length ? 1 : 0); }); return o; }
  const F = c.k === 'duel' ? [1, 0] : [.6, .3, .1, 0], by = sl.slice().sort((a, b) => r.rank[a] - r.rank[b]); let i = 0; while (i < by.length) { const G = by.filter(s => r.rank[s] === r.rank[by[i]]); let f = 0; G.forEach((s, k) => { f += F[i + k] || 0; }); G.forEach(s => { o[s] = Math.floor(c.pot * f / G.length); }); i += G.length; }
  const left = c.pot - o.reduce((a, b) => a + b, 0); if (left > 0) o[by[0]] += left; return o;
};
App.sugoPay = (g, m, r) => {
  const c = g.cup, B = g.sg, G = App.sugoGain(c, r, m.cfg.pl), sl = S4.filter(s => m.cfg.pl[s]), all = sl.every(s => r.rank[s] === 0); sl.forEach(s => { const p = B.P[s]; p.c += G[s]; if (p.c > p.st[7]) p.st[7] = p.c; if (r.rank[s] === 0 && !all) p.st[0]++; const w = m.who(s); g.pl[s].nm = w.nm; g.pl[s].sp = w.sp; });
  c.sc = B.P.map(p => p ? p.c : 0); g.st = 'result'; g.res = { rank: r.rank, pts: G, v: m.W.ov.v, tie: r.tie, team: r.team, nt: m.W.ov.nt, ex: m.extra ? m.extra() : null, sg: 1 }; App.setG(g);
};
/* ミニゲームを とばす(出したコインは もどす) */
App.sugoSkip = () => { const g = clone(App.g), c = g.cup; if (!c || !c.sg) return; if (c.pd) c.pd.forEach((v, s) => { if (g.sg.P[s]) g.sg.P[s].c += v; }); App.closeRule(true); App.sugoPlay(g); };

/* ---------- 説明の窓 ---------- */
App.sugoHelp = (t = 0) => {
  const S = SG.SPACE, dot = (c, x, cl = '') => '<i class="' + cl + '" style="--c:' + c + '">' + x + '</i>', li = (i, n, d) => '<li>' + i + '<span><b>' + n + '</b>' + d + '</span></li>', b = TW.Match.cur && TW.Match.cur.bd ? TW.Match.cur.bd.d : SG.BOARDS[Math.max(0, App.mps.sugo || 0)] || SG.BOARDS[0];
  const T = [['マス', Object.keys(S).filter(k => k !== 'h').map(k => li(dot(S[k].c, k === 'b' ? '＋' : k === 'r' ? '−' : S[k].t), S[k].n, S[k].d)).join('') + li(dot('#c23a8a', TW.Art.icon('bag')), '宝箱', 'たどり着くと コイン 20枚。あけると べつの場所へ 移る') + li(dot('#e5352d', TW.Art.icon('torii')), 'スタート', SG.SPOT.S.d) + li(dot('#35bdb8', TW.Art.icon('tanuki')), 'よろず屋', SG.SPOT.$.d) + li(dot('#ffc21a', TW.Art.icon('crow')), 'カラスの木', SG.SPOT.K.d) + li(dot('#2b2250', TW.Art.icon('find')), '分かれ道・先を見る', '分かれ道に 着くたびに、行く道を えらべる。自分の番なら いつでも「先を見る」で、この先のマスと 宝箱までの 歩数を 見に行ける')],
    ['ハプニング', SG.BOARDS.map(q => '<li class="hd">' + q.n + '<small>' + q.gim + '</small></li>' + q.hap.map(h => li(dot(S.h.c, '！'), h[0], h[1])).join('')).sort((x, y) => (y.includes('>' + b.n + '<') ? 1 : 0) - (x.includes('>' + b.n + '<') ? 1 : 0)).join('')],
    ['アイテム', li(dot('#2b2250', TW.Art.icon('pack')), 'つかい方', '自分の番に 1つだけ つかえる。つかうと その番は おわり。' + TW.Art.icon('dice') + 'が ついたものは、そのまま サイコロも ふれる。持てるのは ' + SG.MAXI + 'つまで。はじめは 何も 持っていない') + SG.IDS.map(k => li(dot('#ffffff', SG.ITEM[k].e, 'it'), SG.ITEM[k].n + (SG.ITEM[k].dc ? '<em>' + TW.Art.icon('dice') + '</em>' : '') + (SG.ITEM[k].p ? '<em class="cn">' + SG.ITEM[k].p + '</em>' : ''), SG.ITEM[k].d)).join('') + Object.keys(SG.GOOD).map(k => li(dot('#ffffff', SG.GOOD[k].e, 'it'), SG.GOOD[k].n + '<em class="cn">' + SG.GOOD[k].p + '</em>', 'お店で 買うもの。' + SG.GOOD[k].d)).join('')],
    ['コイン', li(dot('#ffc21a', TW.Art.icon('tent')), 'ミニゲーム(個人戦)', '1位 10枚・2位 5枚・3位 3枚・4位 1枚') + li(dot('#2f8bff', TW.Art.icon('pair')), 'ミニゲーム(2対2)', '勝ったチームは 8枚ずつ、負けても 2枚ずつ。チームは くじびき') + li(dot('#e5352d', TW.Art.icon('star')), '5ターンごと', 'ミニゲームの コインが 2倍') + li(dot('#7b52d3', TW.Art.icon('bell')), 'さいごの5ターン', '青と赤が 2倍。相手と同じマスに 止まると けっとう。かけ勝負で「ぜんぶ」を 賭けられる。ビリの人が 特別ルールを 引く') + li(dot('#e23a6e', TW.Art.icon('fight')), 'かけ勝負', '1対1は 相手を、2対2は 組む人を 自分で えらぶ。賭ける枚数も 決めて、勝ったほうが 総取り') + li(dot('#35c46a', TW.Art.icon('cup')), 'ボーナス賞', 'ゲームのあとに 3つ発表。1つ ' + SG.AWC + '枚')]];
  const m = App.modal(awn + X + '<div class="in" style="--c1:' + D.cols[0] + '"><div class="seg" id="sgT">' + T.map((q, i) => '<button data-v="' + i + '" class="' + (i === t ? 'on' : '') + '">' + q[0] + '</button>').join('') + '</div><ul class="sg-help">' + T[t][1] + '</ul></div>', 'wide'); m.querySelectorAll('#sgT button').forEach(q => { q.onclick = () => { A.play('ui'); App.sugoHelp(+q.dataset.v); }; });
};
/* やめたら そこで おわり(記録は 残さない)。まちがえて押しても だいじょうぶなように、もう一度 たずねる */
App.sugoStop = () => { App.modal(awn + '<div class="in" style="--c1:' + D.cols[0] + '"><h3>すごろくを やめる？</h3><p style="margin:.7rem 0 1.1rem">みんなの すごろくが ここで おわります。<br>つづきからは 遊べません。</p><div class="mbtn"><button class="btn" id="mC">やめない</button><button class="btn red" id="mL">やめて ロビーへ</button></div></div>'); $('mC').onclick = () => { A.play('back'); App.sugoMenu(); }; $('mL').onclick = () => { A.play('ok'); App.closeModal(); App.closeRule(true); App.toLobby(); }; };
/* メニュー。すごろくの とちゅう・ミニゲームの前・結果の画面で 共通 */
App.sugoMenu = () => {
  const g = App.g, m = M.cur && M.cur.def.flow ? M.cur : null, B = m ? m.B : g && g.sg; if (!B) return; const h = N.isHost(), pl = m ? m.cfg.pl : App.sugoPl(B), S = S4.filter(s => B.P[s]).sort((a, b) => B.P[b].c - B.P[a].c), rule = g.st === 'lobby' && g.cup && g.cup.sg, on = (id, f) => { const b = $(id); if (b) b.onclick = () => { A.play('ok'); f(); }; };
  App.modal(awn + '<div class="in" style="--c1:' + D.cols[0] + '"><h3>すごろく<small>ターン ' + Math.min(B.t || 1, B.tn) + '／' + B.tn + '</small></h3><p class="cst">' + S.map(s => { const w = m ? m.who(s) : pl[s]; return '<span><i>' + Mo.SP[w.sp].e + '</i>' + esc(w.nm) + '<b class="cn">' + B.P[s].c + '</b></span>'; }).join('') + '</p><div class="mbtn m3"><button class="btn red" id="mC">つづける</button><button class="btn" id="mH">マスとアイテムの 説明</button><button class="btn" id="mS">設定</button>' + (h && rule ? '<button class="btn" id="mK">このミニゲームを とばす</button>' : '') + (h ? '<button class="btn" id="mL">すごろくを やめて ロビーへ</button>' : '') + (N.online ? '<button class="btn" id="mQ">パーティーをぬける</button>' : '') + '</div></div>');
  on('mC', App.closeModal); on('mH', () => { App.sugoHelp(); const x = $('modal').querySelector('.x'); if (x) x.onclick = () => { A.play('back'); App.sugoMenu(); }; }); on('mS', () => { App.settings(); $('sOk').onclick = App.sugoMenu; }); on('mK', () => { App.closeModal(); App.sugoSkip(); }); on('mL', App.sugoStop); on('mQ', () => { App.closeModal(); App.quit(); });
};
})();
