/* app.js — ダンジョンの ロビー・そうびの画面・ずかん・結果・メニュー */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, Audio: A, Layout: L } = TW, DN = TW.Dan, SV = DN.SV, App = TW.App, N = TW.Net, M = TW.Match, cl = U.clamp, nf = DN.nf, esc = U.esc;
const $ = id => document.getElementById(id), clone = o => JSON.parse(JSON.stringify(o)), X = '<button class="x" aria-label="閉じる">✕</button>', D = TW.GAMES.dan, awn = '<span class="awn" style="--c1:#4a3fa8;--c2:#ffc93c"></span>';
/* はじめる階(場所ごとに おぼえる) */
const OP = App.dno = Object.assign({ s: {}, c: 1 }, U.store.get('dno', {})); /* c=CPUの なかまも 入れるか */ /* 入れる場所。なかまが「やりたい」と言った所は、自分が まだでも いっしょに 行ける */ const VO = new Set(), opn = a => { if (SV.open(a)) return true; if (!N.online) { VO.clear(); return false; } if (App.slots().some(m => m && m.v === 150 + a)) VO.add(a); return VO.has(a); };
const ar = () => { const v = App.mps.dan; return v >= 0 && v < DN.AR.length && opn(v) ? v : 0; }, stOf = a => { const S = SV.starts(a), v = +OP.s[a] || 1; return S.includes(v) ? v : S[S.length - 1]; };
const dfT = a => '<b class="ddf" style="--c:' + DN.dif(a).c + '">' + DN.dif(a).n + '</b>', rec = q => { const p = SV.pw(); return '<em class="' + (p >= q * .8 - 4 ? '' : 'ng') + '">あなた ' + p + (p >= q ? ' だいじょうぶ' : p >= q * .8 - 4 ? ' いい勝負' : ' まだ きびしいかも') + '</em>'; };
Object.assign(D, {
  /* 難しさは 場所ごとに 決まっている。CPUの 強さも えらべない */ fixLv: () => OP.c ? DN.CPL : -1,
  opts: () => { const a = ar(), S = SV.starts(a), v = stOf(a); return '<span>難しさ</span><p class="dnrec">' + dfT(a) + '<small>場所ごとに 決まっています</small></p><span>CPUの なかま</span><div class="seg" data-o="c">' + [['1', '入れる'], ['0', '入れない']].map(q => '<button data-v="' + q[0] + '" class="' + (+q[0] === (OP.c ? 1 : 0) ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div><span>はじめる階</span><div class="seg' + (S.length > 3 ? ' dnf6' : '') + '" data-o="f">' + S.map(f => '<button data-v="' + f + '" class="' + (f === v ? 'on' : '') + '">' + (S.length > 3 ? '' : '地下') + f + '階</button>').join('') + '</div><span>おすすめ</span><p class="dnrec">つよさ <b>' + DN.rec(a, v) + '</b>' + rec(DN.rec(a, v)) + '</p>'; },
  setOpt: (k, v) => { if (k === 'c') OP.c = +v; else OP.s[ar()] = +v; U.store.set('dno', OP); }, getOpt: () => ({ f: stOf(ar()), a: ar(), c: OP.c ? 1 : 0 }), pack: o => ({ f: +o.f || 1 }),
  inf: o => '<em>' + DN.dif(o.a || 0).n + '</em><em>' + (o.c === 0 ? 'いる人だけで 行く' : 'CPUの なかまも いっしょ') + '</em><em>地下' + (o.f || 1) + '階から</em><em>おすすめ つよさ ' + DN.rec(o.a || 0, o.f || 1) + '</em>',
    ctl: (t, m) => [[m ? 'スティック' : 'W A S D', 'うごく'], [m ? 'A' : 'スペース', 'こうげき(長おしOK)', 'A'], [m ? 'B' : 'K', 'よける', 'B'], [m ? 'C' : 'L', 'わざ(向いている方へ)', 'C'], [m ? TW.Art.icon('blade') : 'I', 'そうびを かえる']],
  tipM: mp => DN.AR[mp >= 0 ? mp : 0].tip, help: () => App.danGear(), helpL: TW.Art.icon('blade') + ' そうび', pic: mp => 'dn_' + DN.AR[mp >= 0 ? mp : 0].id, menu: () => App.danMenu(), res: g => danResult(g), extra: 1
});
/* ---------- ロビーの欄 ---------- */
App.danKey = () => 'dan' + SV.load().ar.join() + SV.count() + SV.pw() + SV.load().g + SV.load().it.filter(o => o.n).length;
App.danTab = (box, sl) => {
  const d = SV.load(), key = App.danKey() + DN.AR.map((_, a) => opn(a) ? 1 : 0).join(''); if (box.dataset.k !== key) {
    const top = box.scrollTop; box.dataset.k = key; const nw = d.it.filter(o => o.n && !SV.worn(o)).length, E = SV.eq(); box.innerHTML = '<div class="dntop"><button class="stall wide dg" id="bDG"><span class="ic">' + (E.w ? DN.icon(E.w) : '') + '</span><span>そうび<small>つよさ <b>' + SV.pw() + '</b>　Lv' + d.L + '</small></span>' + (nw ? '<em class="nb">' + nw + '</em>' : '') + '</button><button class="stall wide db" id="bDB"><span class="em">' + TW.Art.icon('book') + '</span><span>ずかん<small>でんせつ <b>' + SV.count() + '／' + DN.UQ.length + '</b></small></span></button></div>'
      + DN.ORD.map(a => { const q = DN.AR[a], op = opn(a), mx = d.ar[a], bk = DN.UQ.filter(u => u.a === a); return '<button class="stall dq' + (op ? '' : ' lk') + '" data-a="' + a + '" style="--c1:' + q.cols[0] + ';--c2:' + q.cols[1] + '"><span class="awn"></span><img class="pic" alt="" src="img/dn_' + q.id + '.jpg">' + (op ? '<img class="trboss" alt="' + DN.BT[a].n + '" loading="lazy" src="' + DN.portrait(a) + '">' : '') + (op ? '' : '<span class="lkx">' + TW.Art.icon('lock') + '<small>『' + DN.AR[q.op].n + '』の<br>地下5階の ボスを たおすと 入れる</small></span>') + '<span class="nmx">' + (op ? '<em class="tw">つよさ ' + DN.rec(a, 1) + '〜</em>' : '') + q.n + '<small>' + (op && mx ? '地下' + mx + '階まで クリア' : q.sub) + '</small><i class="dts">' + bk.map(u => '<s class="' + (d.bk[u.i] ? 'on' : '') + '" style="--u:' + u.lk[1] + '"></s>').join('') + '</i></span><span class="vt"></span></button>'; }).join(''); box.scrollTop = top;
    box.querySelectorAll('.dq').forEach(b => { b.onclick = () => { const a = +b.dataset.a; A.unlock(); if (!opn(a)) { A.play('ng'); App.toast('『' + DN.AR[DN.AR[a].op].n + '』の 地下5階のボスを たおすと 入れます'); return; } A.play('ui'); App.mps.dan = a; U.store.set('mps', App.mps); App.openRule('dan'); }; const im = b.querySelector('img'); im.onerror = () => { im.style.visibility = 'hidden'; }; }); $('bDG').onclick = () => { A.unlock(); A.play('ui'); App.danGear(); }; $('bDB').onclick = () => { A.unlock(); A.play('ui'); App.danBook(); };
  }
  box.querySelectorAll('.dq').forEach(e => { const v = e.querySelector('.vt'), a = +e.dataset.a, s = sl.map((m, k) => m && m.v === 150 + a ? '<i style="--vc:' + TW.FFA[k] + '">' + Mo.SP[m.sp].e + '</i>' : '').join(''); if (v.innerHTML !== s) v.innerHTML = s; });
};
/* ---------- そうび ---------- */
const KN = { w: '武器', a: 'よろい', c: 'おまもり' }, GS = { k: 'w', id: 0, back: null };
const pow = o => o.k === 'w' ? 'こうげき ' + nf(DN.itA(o)) : o.k === 'a' ? '体力 ' + nf(DN.itH(o)) : 'こうげき・体力 +' + DN.itC(o) + '%';
const tile = (o, cls = '') => { const r = DN.RR[o.r], w = SV.worn(o), b = w ? 0 : SV.better(o); return '<button class="gt' + cls + (w ? ' e' : '') + (o.r > 3 ? ' lg' : '') + '" aria-label="' + esc(DN.itN(o)) + ' レベル' + o.l + '" data-i="' + o.i + '" style="--c:' + r.c + '">' + DN.icon(o) + '<b>' + o.l + '</b>' + (w ? '<em>E</em>' : b > 0 ? '<em class="u">▲</em>' : '') + (o.n && !w ? '<s></s>' : '') + (o.lk ? '<i>' + TW.Art.icon('lock') + '</i>' : '') + (o.s ? '<u>★' + o.s + '</u>' : '') + '</button>'; };
const bon = o => o.b.map(([k, v]) => '<li>' + DN.BN[k][0] + ' <b>+' + v + '%</b></li>').join('');
App.danGear = back => {
  if (back !== undefined) GS.back = back; const d = SV.load(), E = SV.eq(), S = SV.stat(), g0 = M.cur && M.cur.def.id === 'dan' && !M.cur.demo ? M.cur : null; let L0 = d.it.filter(o => o.k === GS.k).sort((a, b) => (SV.worn(b) ? 1 : 0) - (SV.worn(a) ? 1 : 0) || b.r - a.r || b.l - a.l || a.t - b.t); let o = d.it.find(q => q.i === GS.id && q.k === GS.k) || E[GS.k] || L0[0]; GS.id = o ? o.i : 0; const top = $('modal').querySelector('.gg'), sc = top ? top.scrollTop : 0;
  const w = o && SV.worn(o), dl = o && !w ? SV.better(o) : 0, u = o && o.u !== undefined ? DN.UQ[o.u] : null, up = o ? DN.upc(o) : 0, cap = SV.cap(), dp = o && SV.dup(o), junk = d.it.filter(q => !SV.worn(q) && !q.lk && q.r < 2 && q.u === undefined && SV.better(q) <= 0 && !(q.k === 'w' && !d.it.some(z => z !== q && z.k === 'w' && z.t === q.t && (z.l > q.l || (z.l === q.l && (z.r > q.r || (z.r === q.r && z.i < q.i))))))); /* 武器は 種類ごとに いちばん強い物を のこす */
  /* おまかせ: 今の武器と 同じ種類・よろい・おまもりから いちばん強い組みあわせ */ const bT = Object.assign({}, E), pwr = T => DN.pw(DN.stat(T, d.L)); let bP = pwr(bT); const b0 = bP; for (const k of ['w', 'a', 'c']) for (const q of d.it) { if (q.k !== k || (k === 'w' && E.w && q.t !== E.w.t)) continue; const F = Object.assign({}, bT), v = (F[k] = q, pwr(F)); if (v > bP) { bP = v; bT[k] = q; } }
  const det = o ? '<div class="gdm"><div class="gdh" style="--c:' + DN.RR[o.r].c + '"><span class="ic">' + DN.icon(o) + '</span><span><small>' + DN.RR[o.r].n + (o.k === 'w' ? '　' + DN.WT[o.t].n : '') + (o.s ? '　★' + o.s : '') + '</small><b>' + DN.itN(o) + '</b><i>Lv' + o.l + '　' + pow(o) + '</i></span></div>' + (u ? '<p class="uq">' + u.d + '</p><p class="trsource">' + TW.Art.icon('gift') + DN.AR[u.a].n + ' ／ ' + DN.srcN(u) + '</p>' : '') + (o.b.length ? '<ul class="bn">' + bon(o) + '<li class="rb"><button id="gB"' + (d.g < DN.rbc(o) ? ' class="no"' : '') + '>' + TW.Art.icon('dice') + ' つけなおす<small>' + TW.Art.icon('coin') + ' ' + nf(DN.rbc(o)) + '</small></button></li></ul>' : '') + (o.k === 'w' ? '<p class="ws">' + DN.WT[o.t].d + '<br><b>わざ：' + DN.WT[o.t].S.n + '</b>　' + DN.WT[o.t].S.d + '</p>' : '') + '</div><div class="gbt">' + (w ? '<span class="on">そうび中</span>' : '<button class="btn sm red" id="gW">そうびする' + (dl ? '<em class="' + (dl > 0 ? 'up' : 'dw') + '">' + (dl > 0 ? '▲' : '▼') + Math.abs(dl) + '</em>' : '') + '</button>') + '<button class="btn sm' + (o.l >= cap || d.g < up ? ' no' : ' yel') + '" id="gU">きたえる<small>' + (o.l >= cap ? '今は ここまで' : TW.Art.icon('coin') + ' ' + nf(up)) + '</small></button>' + (dp ? '<button class="btn sm tea" id="gF">かさねる<small>★+1</small></button>' : '') + (w ? '' : '<button class="btn sm" id="gK">' + (o.lk ? TW.Art.icon('unlock') : TW.Art.icon('lock')) + '<small>' + (o.lk ? 'はずす' : 'まもる') + '</small></button>' + (o.lk ? '' : '<button class="btn sm" id="gS">売る<small>' + TW.Art.icon('coin') + ' ' + nf(DN.price(o)) + '</small></button>')) + '</div>' : '<p class="ws">まだ 持っていません。ダンジョンで 見つけよう</p>';
  const m = App.modal(awn + X + '<div class="in gin" style="--c1:#4a3fa8"><div class="gl"><div class="gh"><h3>そうび</h3><p class="gp"><span>つよさ <b>' + SV.pw() + '</b></span><span>Lv <b>' + d.L + '</b></span><span>' + TW.Art.icon('coin') + ' <b>' + nf(d.g) + '</b></span></p></div><div class="ge">' + ['w', 'a', 'c'].map(k => '<button data-k="' + k + '" class="' + (GS.k === k ? 'on' : '') + '" style="--c:' + (E[k] ? DN.RR[E[k].r].c : '#cfc6dc') + '"><span>' + (E[k] ? DN.icon(E[k]) : '') + '</span><small>' + KN[k] + '</small></button>').join('') + '</div><p class="gst">こうげき <b>' + nf(S.atk) + '</b>　体力 <b>' + nf(S.mhp) + '</b>　会心 <b>' + Math.round(S.cr) + '%</b>' + (bP > b0 ? '<button id="gA">おまかせ<em>▲' + (bP - b0) + '</em></button>' : '') + '</p><div class="gd">' + det + '</div>' + (g0 && N.online && !g0.W.ov ? '<p class="glv">見ている間は CPUが かわりに たたかいます</p>' : '') + '</div><div class="gr"><div class="gg">' + L0.map(q => tile(q, q.i === GS.id ? ' sel' : '')).join('') + (L0.length < 4 ? '<p class="gn">' + (GS.k === 'w' ? 'ほかの武器は 全部で 6種類。' : '') + 'ダンジョンの 敵や 宝箱から 手に入ります</p>' : '') + '</div><div class="gf">' + d.it.length + '／' + SV.MAX + (junk.length ? '<button class="btn sm" id="gJ">いらない物を まとめて売る<small>' + junk.length + 'こ ' + TW.Art.icon('coin') + nf(junk.reduce((s, q) => s + DN.price(q), 0)) + '</small></button>' : '') + '</div></div></div>', 'wide gear' + (g0 && N.online ? ' lv' : ''));
  const gg = m.querySelector('.gg'); gg.scrollTop = sc;
  const details=m.querySelector('.gdm');
  if(details){
    const tell=()=>details.parentNode.classList.toggle('trmore',details.scrollHeight-details.clientHeight-details.scrollTop>4);
    details.addEventListener('scroll',tell,{passive:true});
    if(window.ResizeObserver){
      const observer=new ResizeObserver(()=>{if(details.isConnected)tell();else observer.disconnect()});
      observer.observe(details);
    }
    tell();
  }
   const re = () => { if (g0) { g0.reS(g0.A[g0.me]); g0.kk = Object.assign({}, g0.kk, { lv: null, hp: null }); } App.danGear(); }; const cls = () => { A.play('back'); const f = GS.back; GS.back = null; if (f) f(); else { App.closeModal(); if (App.scr === 'lobby') App.lobby(); if (App.hw.on) { App.hw.key = ''; App.ruleDraw(); } } }; m.querySelector('.x').onclick = cls; $('modal').onclick = e => { if (e.target === $('modal')) cls(); };
  m.querySelectorAll('.ge button').forEach(b => { b.onclick = () => { A.play('ui'); GS.k = b.dataset.k; GS.id = 0; App.danGear(); }; }); m.querySelectorAll('.gt').forEach(b => { b.onclick = () => { A.play('ui'); GS.id = +b.dataset.i; const q = d.it.find(z => z.i === GS.id); if (q && q.n) { q.n = 0; SV.save(); } App.danGear(); }; }); const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
  on('gA', () => { for (const k of ['w', 'a', 'c']) if (bT[k] && bT[k] !== E[k]) SV.wear(bT[k]); A.play('ok'); GS.id = 0; re(); }); on('gW', () => { SV.wear(o); A.play('ok'); re(); }); on('gU', () => { if (o.l >= cap) { A.play('ng'); App.toast('もっと 深い階へ 行くと、さらに きたえられます'); return; } if (!SV.upg(o)) { A.play('ng'); App.toast('小判が たりません'); return; } A.play('kon'); A.play('kira'); re(); }); on('gB', () => { if (!SV.reb(o)) { A.play('ng'); App.toast('小判が たりません'); return; } A.play('kon'); A.play('kira'); re(); }); on('gF', () => { if (SV.fuse(o)) { A.play('win'); App.toast('★が ふえて 強くなった！'); re(); } }); on('gK', () => { o.lk = o.lk ? 0 : 1; SV.save(); A.play('ui'); re(); }); on('gS', () => { if (o.r > 2 && GS.sure !== o.i) { GS.sure = o.i; A.play('ng'); App.toast('めずらしい物です。もう1回 おすと 売ります'); return; } SV.sell(o); A.play('coin'); GS.id = 0; re(); }); on('gJ', () => { junk.forEach(q => SV.sell(q)); A.play('coins'); re(); });
};
/* ---------- ずかん ---------- */
let bkA=0;
App.danBook=(a,back)=>{
  if(DN.AR[a])bkA=a;
  const d=SV.load(),area=DN.AR[bkA],boss=DN.BT[bkA],ord=DN.ORD,pos=ord.indexOf(bkA);
  const items=DN.UQ.filter(u=>u.a===bkA), got=items.filter(u=>d.bk[u.i]).length;
  const art=u=>DN.icon({u:u.i,k:u.k,t:u.t||0,l:1}),type=u=>u.k==='w'?DN.WT[u.t].n:KN[u.k];
  const options=ord.map((j,i)=>'<option value="'+j+'" '+(j===bkA?'selected':'')+'>'+String(i+1).padStart(2,'0')+'　'+DN.AR[j].n+'</option>').join('');
  const buttons=items.map((u,i)=>{
    const n=d.bk[u.i]||0,luck=SV.luck(u.i),rate=+(DN.UP[u.s]*100).toFixed(2);
    return '<button class="trrow'+(n?' found':'')+'" data-u="'+i+'" aria-pressed="false">'+
      '<span class="trimage">'+art(u)+'</span><span class="trtext"><strong>'+u.n+'</strong><small>'+u.d+'</small>'+
      '<span class="trfrom">'+TW.Art.icon(u.s===3?'gift':u.s===4?'crown':'oni')+DN.srcN(u)+'<em>基本 '+rate+'%</em>'+(luck>1.05?'<b>今 ×'+luck.toFixed(1)+'</b>':'')+'</span></span>'+
      '<span class="trstate">'+(n?'入手済'+(n>1?' ×'+n:''):'未入手')+'</span></button>'
  }).join('');
  const m=App.modal(awn+X+'<div class="in folio"><div class="trhead"><h3>ずかん<small>でんせつ '+SV.count()+' / '+DN.UQ.length+'</small></h3>'+
    '<div class="trnav"><button aria-label="前の場所">‹</button><select aria-label="場所を選ぶ">'+options+'</select><button aria-label="次の場所">›</button></div></div>'+
    '<div class="trbody"><div class="trleft"><div class="trhero" style="--glint:'+boss.c+'"></div>'+
    '<div class="trcollect"><strong>'+area.n+'</strong><b>'+got+' / '+items.length+'</b><span><i style="width:'+got*20+'%"></i></span></div>'+
    '<p>宝物をタップすると拡大できます。深い階ほど、また入手できない回が続くほど、出やすくなります。</p></div>'+
    '<div class="trlist">'+buttons+'</div></div></div>','wide treasureBook');
  const hero=m.querySelector('.trhero'),rows=Array.from(m.querySelectorAll('.trrow'));
  let active=-1;
  function inspect(i){
    active=i;
    rows.forEach((r,j)=>r.setAttribute('aria-pressed',String(j===i)));
    const u=items[i];
    hero.innerHTML=u?'<button class="trzoom" aria-label="ボスの絵に戻る">'+art(u)+'<span><small>'+type(u)+'　／　ボスに戻る</small><b>'+u.n+'</b></span></button>':
      '<img src="'+DN.portrait(bkA)+'" alt=""><span class="trlabel"><small>ボス</small><b>'+boss.n+'</b></span>';
    if(u)hero.firstChild.onclick=()=>{A.play('back');inspect(-1)};
  }
  inspect(-1);
  rows.forEach((r,i)=>r.onclick=()=>{A.play('ui');inspect(active===i?-1:i)});
  function go(j){A.play('ui');App.danBook(j,back)}
  m.querySelector('select').onchange=e=>go(+e.target.value);
  m.querySelectorAll('.trnav button').forEach((b,i)=>b.onclick=()=>go(ord[(pos+(i?1:-1)+ord.length)%ord.length]));
  if(back)m.querySelector('.x').onclick=()=>{A.play('back');back()};
};
/* ---------- とちゅうの メニュー ---------- */
App.danMenu = () => {
  const g = M.cur; if (!g) return; App.awayOn(g); const h = N.isHost(), on = (id, f) => { const b = $(id); if (b) b.onclick = () => { A.play('ok'); f(); }; }; App.modal(awn + '<div class="in" style="--c1:#4a3fa8"><h3>' + DN.AR[g.mp].n + '<small>地下' + g.fl + '階</small></h3><p style="margin:.2rem 0 1rem">手に入れた物は もう しまってあるので、いつ帰っても なくなりません</p><div class="mbtn"><button class="btn red" id="mC">つづける</button><button class="btn" id="mG">そうびを かえる</button><button class="btn" id="mB">ずかん</button><button class="btn" id="mS">設定</button>' + (h ? '<button class="btn" id="mL">ダンジョンを 出る</button>' : '') + (N.online ? '<button class="btn" id="mQ">パーティーをぬける</button>' : '') + '</div></div>');
  on('mC', App.closeModal); on('mG', () => App.danGear(App.danMenu)); on('mB', () => App.danBook(g.mp, App.danMenu)); on('mS', () => { App.setBack = App.danMenu; App.settings(); }); on('mL', () => { App.closeModal(); if (g.host && !g.W.ov && g.live()) { g.over1(1); if (!N.online) { M.tick(0); } } else App.toLobby(); }); on('mQ', () => { App.closeModal(); App.quit(); });
};
/* ---------- 結果 ---------- */
function danResult(g) {
  const r = g.res, x = r.ex || {}, sl = [0, 1, 2, 3].filter(k => g.pl[k]), h = N.isHost(), l = DN.last || { got: [], gx: 0, gg: 0 }, mx = Math.max(1, ...sl.map(k => x.st ? x.st[k][0] : 0)), a = g.opt && g.opt.mp || 0;
  $('result').innerHTML = '<div class="rs dnr"><span class="awn" style="--c1:' + DN.AR[a].cols[0] + ';--c2:' + DN.AR[a].cols[1] + '"></span><div class="in"><p class="cno">' + DN.AR[a].n + '</p><h3>' + (x.end ? '地下' + x.fl + '階から 帰ってきた！' : '地下' + x.fl + '階で 力つきた…') + '</h3>' + '<h4>手に入れた物<small>' + TW.Art.icon('coin') + ' +' + nf(l.gg) + '　けいけん +' + nf(l.gx) + (l.L1 > l.L0 ? '　<b>レベル ' + l.L0 + ' → ' + l.L1 + '</b>' : '') + '</small></h4><div class="gg rg">' + (l.got.length ? l.got.slice().sort((p, q) => q.r - p.r || q.l - p.l).map(o => '<span class="gt' + (o.r > 3 ? ' lg' : '') + '" style="--c:' + DN.RR[o.r].c + '" title="' + DN.itN(o) + '">' + DN.icon(o) + '<b>' + o.l + '</b></span>').join('') : '<p>今回は なし。つぎは 出るかも！</p>') + '</div><div class="rwh"><span></span><span></span><span>たおした</span><span>ダメージ</span><span>助けた</span></div>' + sl.map(k => { const s = x.st ? x.st[k] : [0, 0, 0]; return '<div class="row' + (k === N.slot ? ' me' : '') + '" style="--c:' + TW.FFA[k] + '"><span class="ic">' + Mo.SP[g.pl[k].sp].e + '</span><span class="nn">' + esc(g.pl[k].nm) + (s[0] >= mx && sl.length > 1 ? '<em>大活やく</em>' : '') + '</span><span class="sc">' + s[1] + '</span><span class="sc">' + nf(s[0]) + '</span><span class="sc">' + s[2] + '</span></div>'; }).join('') + '</div><div class="foot"><button class="btn sm yel" id="rG">' + TW.Art.icon('blade') + ' そうび</button>' + (h ? '<button class="btn sm" id="rA">もう一回</button><button class="btn sm red" id="rL">もどる</button>' : '<p>リーダーが つぎを 選んでいます</p>') + '</div></div>';
  const c = (id, f) => { const b = $(id); if (b) b.onclick = () => { A.play('ok'); f(); }; }; c('rG', () => App.danGear(null)); c('rL', () => { App.tab = 'dan'; App.toLobby(); }); c('rA', () => App.danStart({ f: g.opt.f, mp: a }, g.pl.some(p => p && p.b) ? g.lv : -1)); if (App.resN !== g.n + 'd') { App.resN = g.n + 'd'; A.play(x.end ? 'win' : 'lose'); if (x.end) { setTimeout(() => A.play('cheer'), 500); TW.FX.confetti(-1, 1.5, 0, 36, 2.5, 8); } }
}
/* ---------- はじめる(リーダーの端末) ---------- */
App.danStart = (o, lv) => {
  const g = clone(App.g || App.newG()), sl = App.slots(), cn = U.rng(Math.random() * 1e9).shuffle(TW.CPUN.slice()), used = sl.filter(Boolean).map(m => m.sp), sp = U.rng(Math.random() * 1e9).shuffle(Mo.all().filter(k => !used.includes(k))); App.tab = 'dan'; App.hnOf(g, g.st === 'result'); g.n = (g.n || 0) + 1; g.st = 'play'; g.id = 'dan'; g.mode = 'ffa'; g.lv = Math.max(0, lv); g.seed = Math.floor(Math.random() * 1e9); g.opt = { mp: cl(+o.mp || 0, 0, DN.AR.length - 1), f: cl(+o.f || 1, 1, DN.MAXF) }; g.cup = null; g.sg = null; g.res = null; g.look = null; g.tm = [0, 0, 1, 1]; g.pl = sl.map((m, k) => m ? { nm: m.nm, sp: m.sp, b: 0 } : lv >= 0 ? { nm: cn[k], sp: sp.pop(), b: 1 } : null); g.t0 = Math.round(N.now() + 1500); App.setG(g);
};
/* おわったとき(リーダーの端末) */
App.danOut = m => { const g = clone(App.g); if (g.st !== 'play' || g.n !== m.cfg.n) return; for (const s of m.slots) { const w = m.who(s); g.pl[s].nm = w.nm; g.pl[s].sp = w.sp; } g.st = 'result'; g.res = { rank: [0, 0, 0, 0], pts: [0, 0, 0, 0], v: m.W.ov.v, tie: true, team: null, nt: m.W.ov.nt, ex: { st: m.W.st, fl: m.fl, end: m.W.end ? 1 : 0 } }; App.setG(g); };
void R; void L;
})();
