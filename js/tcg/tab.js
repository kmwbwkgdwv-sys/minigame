/* tab.js — カードバトルの ロビーの欄・パックの棚・コレクション・デッキ作り */
(function () {
'use strict';
const TW = window.TW, { U, Audio: A, Layout: L, Net: N, Mo } = TW, G = TW.Tcg, SV = G.SV, K = G.K, App = TW.App, esc = U.esc, $ = id => document.getElementById(id), ic = TW.Art.icon;
const X = '<button class="x" aria-label="閉じる">✕</button>', awn = p => '<span class="awn" style="--c1:' + G.CL[p].c + ';--c2:#ffffff"></span>';
/* 金箔押しの紋。パックの中央と選択画面は同じシンボルを使う。 */
const em = G.em$ = (c, cls = '') => '<i class="tce ' + cls + '" style="--cc:' + G.CL[c].c + ';--cd:' + G.CL[c].d + '"><b>' + G.CL[c].s + '</b></i>';
const radial = (n, d) => Array.from({length:n}, (_, k) => '<path transform="rotate(' + (k*360/n) + ')" d="' + d + '"/>').join('');
const crests = [
  radial(8, 'M0 -43L4 -35L0 -28L-4 -35Z M0 -26Q10 -18 0 -7Q-10 -18 0 -26Z') + '<circle r="5"/>',
  '<path d="M-8 36L-5 10Q-37 11 -39 -20Q-11 -20 -5 4L-20 -6L-2 11L1 -9Q1 -37 37 -38Q38 -7 8 -4L23 -23L6 -7L3 16Q15 -4 37 1Q32 25 8 22L24 10L4 22L9 36Z"/>',
  '<path d="M0 -40Q9 -26 24 -9C50 30 -9 56 -29 21Q-38 3 -16 -18Q-19 2 -4 6Q17 13 15 -4Q13 -11 7 -7Q10 3 1 0Q-14 -4 0 -40Z"/>',
  '<path d="M19 -35A38 38 0 1 0 38 5A31 31 0 1 1 19 -35Z M11 -24L16 -10L30 -6L16 -1L11 13L6 -1L-8 -6L6 -10Z"/>',
  radial(10, 'M-5 -40H5L7 -27H-7Z') + '<circle r="28" fill="none" stroke="currentColor" stroke-width="8"/><path d="M-3 -21H3V-2L15 7L11 12L-3 3Z"/><circle r="5"/>'
];
const crest = p => '<svg viewBox="-50 -50 100 100" aria-hidden="true" fill="currentColor">'+crests[p-1]+'</svg>';
/* 10 × 14.6 em。切り口と上端の圧着部分は開封アニメーションから操作する。 */
G.pack$ = (p, cls = '', at = '', T = 'div') => {
  const q=G.PK[p-1], c=G.CL[q.c];
  return '<'+T+' class="tcp foil-'+p+' '+cls+'" style="--cc:'+c.c+';--cd:'+c.d+'" '+at+'>'
    + '<i class="tcp-a"></i><i class="tcp-edge"></i>'
    + '<span class="tcp-o">第'+p+'弾</span>'
    + '<i class="tcp-e">'+crest(p)+'</i>'
    + '<b class="tcp-n" style="--title-size:'+Math.min(1.57,9.15/q.n.length)+'em">'+q.n+'</b>'
    + '<small class="tcp-en" lang="en" aria-hidden="true">'+q.en+'</small>'
    + '<i class="tcp-l"></i><i class="tcp-t"></i><i class="tcp-b"></i></'+T+'>';
};
const hm = ms => { const m = Math.ceil(ms / 6e4), h = Math.floor(m / 60); return h ? h + '時間' + (m % 60 ? m % 60 + '分' : '') : m + '分'; };
const freeT = () => SV.free() ? '<b>無料で 1パック 引けます！</b>' : 'つぎの 無料パックまで <b>' + hm(SV.wait()) + '</b>';

/* ---------- ロビーの欄 ---------- */
let fk = '';
App.tcgTab = (box, sl) => {
  const d = SV.load(), cur = SV.cur(), bad = SV.bad(cur), nw = Object.keys(d.nw).length, key = ['tcg', G.Rewards.day(), d.c, d.op, d.w, d.ls, SV.free() ? 1 : 0, SV.kinds(), nw, cur.i, cur.n, bad, d.dk.length].join('|');
  if (box.dataset.k !== key) {
    const top = box.scrollTop; box.dataset.k = key; const fan = cur.l.filter((c, i, a) => a.indexOf(c) === i).sort((a, b) => G.C[b].r - G.C[a].r || G.C[b].co - G.C[a].co).slice(0, 3);
    box.innerHTML = '<button class="stall wide tcgo" id="tcGo"><span class="tcgo-f">' + fan.map(i => G.card$(i, { nok: 1 })).join('') + '</span><span class="tcgo-t">対戦する<small>' + (d.w + d.ls ? d.w + '勝 ' + d.ls + '敗' : '1対1・2対2') + '</small></span><span class="vt"></span></button>'
      + '<div class="dntop"><button class="stall wide dg" id="tcDk">' + em(cur.c) + '<span>デッキ<small>' + (bad ? '<b class="ng">' + bad + '</b>' : esc(cur.n)) + '</small></span></button><button class="stall wide db" id="tcBk"><span class="em">' + ic('book') + '</span><span>コレクション<small><b>' + SV.kinds() + '／' + G.N + '</b> 種類</small></span>' + (nw ? '<em class="nb">' + nw + '</em>' : '') + '</button></div>'
      + '<div class="tcsh"><h3>カードパック</h3>' + G.Rewards.button() + '<p class="tcfr' + (SV.free() ? ' on' : '') + '" id="tcFr"></p></div><div class="tcps">' + G.PK.map((q, k) => '<button class="tcpb foil-' + (k+1) + '" aria-label="第' + (k+1) + '弾 '+q.n+' の詳細" data-p="' + (k + 1) + '">' + G.pack$(k + 1) + (SV.free() && SV.left(k + 1) ? '<em>無料</em>' : '') + '<small class="fp-count">' + SV.kinds(k + 1) + ' / 60</small></button>').join('') + '</div>'; box.scrollTop = top; fk = '';
    $('tcWallet').onclick = () => { A.unlock(); A.play('ui'); G.Rewards.open(); };
    $('tcGo').onclick = () => { A.unlock(); A.play('ui'); App.openRule('tcg'); }; $('tcDk').onclick = () => { A.unlock(); A.play('ui'); S.open('decks'); }; $('tcBk').onclick = () => { A.unlock(); A.play('ui'); S.open('book'); }; box.querySelectorAll('.tcpb').forEach(b => { b.onclick = () => { A.unlock(); A.play('ui'); packM(+b.dataset.p); }; });
  }
  const v = box.querySelector('.vt'), s = sl.map((m, k) => m && m.v === 180 ? '<i style="--vc:' + TW.FFA[k] + '">' + Mo.SP[m.sp].e + '</i>' : '').join(''); if (v.innerHTML !== s) v.innerHTML = s; tick(1);
};
/* 残り時間を ときどき 書きかえる。0時・12時に なったら 棚を 作りなおす */
let tt = 0; const tick = now => { if (!now && performance.now() - tt < 1000) return; tt = performance.now(); const e = $('tcFr'); if (!e || App.tab !== 'tcg' || App.scr !== 'lobby') return; G.Rewards.refresh(); const t = freeT(); if (fk !== t) { fk = t; e.innerHTML = t; if (SV.free() !== e.classList.contains('on')) App.lobby(); } const m = $('tcPf'); if (m && m.dataset.t !== t) { m.dataset.t = t; m.innerHTML = t; } }; const t0 = App.otoTick; App.otoTick = (dt, draw) => { t0(dt, draw); tick(); hide(); };

/* ---------- パックの まど ---------- */
const packM = G.packM = p => {
  const q=G.PK[p-1], d=SV.load(), left=SV.left(p), fr=SV.free() && left;
  const kinds=SV.kinds(p), coins=ic('coin');
  const cost=(n,label)=>'<button class="fp-buy'+(d.c<G.PRICE[n]?' no':'')+'" id="p'+n+'">'+label+'<small>'+coins+G.PRICE[n]+'</small></button>';
  const arrow=(delta,label)=>'<button class="fp-arrow" data-delta="'+delta+'" aria-label="'+label+'のパック"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5L7 12L14 19"/></svg></button>';
  const m=App.modal(X
    +'<div class="in tcpm"><div class="tcpm-l">'+arrow(-1,'前')+G.pack$(p)+arrow(1,'次')+'</div>'
    +'<div class="tcpm-r"><div class="fp-kicker"><span>第'+p+'弾</span>'+G.CL[q.c].n+'</div>'
    +'<h3>'+q.n+'</h3><p class="fp-story">'+q.desc+'</p>'
    +'<p class="fp-blend">'+G.CL[q.c].n+' 48種類 ・ 中立 12種類</p>'
    +'<p class="fp-progress">収集状況 <b>'+kinds+' / 60</b><span><i style="width:'+kinds/60*100+'%"></i></span></p>'
    +'<p class="fp-size">1パック '+G.PER+'枚 ・ 8枚目はシルバー以上</p>'
    +'<div class="tcpm-b"><button id="pL">収録カード</button><button id="pR">提供割合</button></div></div></div>'
    +'<div class="foot tcpm-f"><div class="fp-balance"><p class="tcfr" id="tcPf">'+freeT()+'</p>'+G.Rewards.button(true)+'</div>'
    + (left ? (fr ? '<button class="fp-buy" id="pF">無料で引く</button>' : '')+cost(1,'1パック')+cost(10,'10連') : '<p>すべてのカードが3枚ずつそろいました！</p>')+'</div>',
    'tcpk foil-'+p);
  tick(1);
  m.querySelector('#pWallet').onclick = () => { A.play('ui'); G.Rewards.open(p); };
  m.querySelectorAll('[data-delta]').forEach(b=>{b.onclick=()=>{
    A.play('ui');
    const count=G.PK.length;
    packM((p-1+Number(b.dataset.delta)+count)%count+1);
  };});
  const go = how => { const r = SV.open(p, how); if (typeof r === 'string') { A.play('ng'); if (r === 'coin') { G.Rewards.open(p, G.PRICE[how]); return; } App.toast(r === 'full' ? 'このパックは もう ぜんぶ そろっています' : 'つぎの 無料パックは ' + hm(SV.wait()) + '後です'); return; } A.unlock(); A.play('ok'); App.closeModal(); G.opening(p, how, r); };
  const on = (id, f) => { const b = $(id); if (b) b.onclick = f; }; on('pF', () => go('free')); on('p1', () => go(1)); on('p10', () => go(10)); on('pL', () => { A.play('ui'); App.closeModal(); S.open('book', p); }); on('pR', () => { A.play('ui'); rateM(p); });
};
const rateM = p => { App.modal(awn(G.PK[p - 1].c) + X + '<div class="in"><h3>提供割合<small>第' + p + '弾　' + G.PK[p-1].n + '</small></h3><table class="tcrt"><tr><th></th><th>1〜7枚め</th><th>8枚め</th><th>種類</th></tr>' + [3, 2, 1, 0].map(r => '<tr><td><i class="ti-r r' + r + '">' + G.RN[r] + '</i></td><td>' + (G.RATE[0][r] ? G.RATE[0][r] + '%' : 'なし') + '</td><td>' + (G.RATE[1][r] ? G.RATE[1][r] + '%' : 'なし') + '</td><td>' + [24, 18, 12, 6][r] + '</td></tr>').join('') + '</table><p class="tcrn">同じレア度の中では、どのカードも 同じだけ 出ます。3枚 そろったカードは もう 出ないで、ほかのカードに かわります。<br>10連は、レジェンドが かならず 1枚以上 出ます。</p></div><div class="foot"><button class="btn sm red" id="rO">もどる</button></div>'); $('rO').onclick = () => { A.play('back'); packM(p); }; };

/* ---------- いっぱいの画面(コレクション・デッキ) ---------- */
const el = document.createElement('section'); el.id = 'tcs'; el.hidden = true; el.innerHTML = '<header></header><nav></nav><div class="bd"></div><footer></footer>'; $('app').insertBefore(el, $('howto')); const hd = el.querySelector('header'), nv = el.querySelector('nav'), bd = el.querySelector('.bd'), ft = el.querySelector('footer');
const S = G.Scr = { on: '', p: 1, own: 0, flt: { c: -1, co: -1, k: '', r: -1, own: 1 }, d: null, chg: 0 };
/* ゲームや 説明が 出ているあいだは かくす */ const hide = () => { if (!S.on) return; const h = App.scr !== 'lobby' || App.hw.on; if (h !== el.hidden) el.hidden = h; };
S.open = (m, a) => { S.on = m; el.hidden = false; el.className = 'm-' + m; bd.scrollTop = 0; if (m === 'book' && a) S.p = a; if (m === 'edit') { S.d = a; S.chg = 0; S.flt = { c: a.c, co: -1, k: '', r: -1, own: 1 }; } S.draw(); };
S.close = () => { S.on = ''; el.hidden = true; bd.innerHTML = ''; if (App.scr === 'lobby') { $('stalls').dataset.k = ''; App.lobby(); } if (App.hw.on) { App.hw.key = ''; App.ruleDraw(); } };
const head = (t, back, right = '') => { hd.innerHTML = '<button class="m-bk"><i data-mark></i>もどる</button><h3>' + t + '</h3>' + right; hd.querySelector('[data-mark]').textContent = '‹'; hd.querySelector('.m-bk').onclick = () => { A.play('back'); back(); }; };
S.draw = () => { ({ book, decks, edit })[S.on](); };


/* ---- コレクション ---- */
function book() {
  const p = S.p, l = G.inPack(p).filter(i => !S.own || SV.own(i)), nw = SV.load().nw; head('コレクション<small>' + SV.kinds() + '／' + G.N + ' 種類</small>', S.close, '<button class="tcsw' + (S.own ? ' on' : '') + '" id="tcOw">持っている物だけ</button>'); $('tcOw').onclick = () => { A.play('ui'); S.own = S.own ? 0 : 1; S.draw(); };
  nv.innerHTML = G.PK.map((q, k) => {
    const no=k+1;
    return '<button data-p="'+no+'" class="foil-'+no+(p===no?' on':'')+'" aria-pressed="'+(p===no)+'">'
      +'<i class="fp-thumb"></i><span>'+q.n+'<small>第'+no+'弾　'+SV.kinds(no)+' / 60</small></span>'
      +(G.inPack(no).some(i=>nw[i])?'<s></s>':'')+'</button>';
  }).join('');
  nv.querySelectorAll('button').forEach(b => { b.onclick = () => { A.play('ui'); S.p = +b.dataset.p; bd.scrollTop = 0; S.draw(); }; }); const on = nv.querySelector('.on'); if (on) nv.scrollLeft = on.offsetLeft - (nv.clientWidth - on.offsetWidth) / 2;
  const R = [3, 2, 1, 0].map(r => l.filter(i => G.C[i].r === r).sort((a, b) => (G.C[a].c ? 0 : 1) - (G.C[b].c ? 0 : 1) || G.C[a].co - G.C[b].co)), ord = R.flat();
  bd.innerHTML = l.length ? R.map((q, k) => q.length ? '<h4><i class="ti-r r' + (3 - k) + '">' + G.RN[3 - k] + '</i>' + q.filter(i => SV.own(i)).length + '／' + G.inPack(p).filter(i => G.C[i].r === 3 - k).length + '</h4><div class="tcg-l">' + q.map(i => { const o = SV.own(i); return G.card$(i, { tag: 'button', at: 'data-i="' + i + '" aria-label="' + esc(G.nm(i)) + '"', cls: o ? '' : 'no', n: o ? '×' + Math.min(3, o) : undefined, nw: nw[i] }); }).join('') + '</div>' : '').join('') : '<p class="tcem">まだ ありません。<br>パックを 引いて 集めよう！</p>'; ft.innerHTML = '';
  bd.querySelectorAll('.tc').forEach(b => { b.onclick = () => { A.play('ui'); const i = +b.dataset.i; const w = b.querySelector('.tc-w'); if (w) w.remove(); G.zoom(i, { list: ord }); }; });
}
/* ---- デッキの いちらん ---- */
const curve = l => { const n = Array(8).fill(0); for (const i of l) n[Math.min(7, G.C[i].co)]++; const mx = Math.max(6, ...n); return '<i class="tccv">' + n.map((v, k) => '<u style="--h:' + (v / mx).toFixed(2) + '"><b>' + (v || '') + '</b><s>' + (k === 7 ? '7+' : k) + '</s></u>').join('') + '</i>'; };
const face = l => l.slice().sort((a, b) => G.C[b].r - G.C[a].r || G.C[b].co - G.C[a].co)[0];
function decks() {
  const cur = SV.cur(), mine = SV.load().dk; head('デッキ', S.close); nv.innerHTML = '';
  const one = d => { const bad = SV.bad(d); return '<div class="tcd' + (d.i === cur.i ? ' on' : '') + '" data-d="' + d.i + '" style="--cc:' + G.CL[d.c].c + ';--cd:' + G.CL[d.c].d + '"><i class="tcd-a" style="' + (d.l.length ? G.artS(face(d.l)) : '') + '"></i><div class="tcd-h">' + em(d.c) + '<b>' + esc(d.n || 'なまえなし') + '<small>' + G.CL[d.c].n + (bad ? '<em>' + bad + '</em>' : '　40枚') + '</small></b></div><div class="tcd-b">' + (d.i === cur.i ? '<span>使っています</span>' : '<button data-a="use"' + (bad ? ' disabled' : '') + '>使う</button>') + '<button data-a="ed">' + (d.st ? '見る・まねて作る' : '直す') + '</button></div></div>'; };
  bd.innerHTML = '<button class="tcdn" id="tcNew"><b>＋</b>新しい デッキを 作る</button>' + (mine.length ? '<h4>自分の デッキ</h4><div class="tcds">' + mine.map(one).join('') + '</div>' : '') + '<h4>はじめから 使える デッキ</h4><div class="tcds">' + G.ST.map((_, k) => one(SV.deck(-k - 1))).join('') + '</div>'; ft.innerHTML = '';
  $('tcNew').onclick = () => { A.play('ui'); newM(); }; bd.querySelectorAll('.tcd').forEach(e => { const id = +e.dataset.d; e.querySelectorAll('button').forEach(b => { b.onclick = () => { const d = SV.deck(id); if (b.dataset.a === 'use') { A.play('ok'); SV.use(id); S.draw(); } else { A.play('ui'); if (d.st) viewM(d); else S.open('edit', { i: d.i, n: d.n, c: d.c, l: d.l.slice() }); } }; }); });
}
const viewM = d => { const m = SV.cnt(d.l), l = Object.keys(m).map(Number).sort((a, b) => G.C[a].co - G.C[b].co || a - b); App.modal(awn(d.c) + X + '<div class="in"><h3>' + esc(d.n) + '</h3>' + curve(d.l) + '<div class="tcg-l sm">' + l.map(i => G.card$(i, { tag: 'button', at: 'data-i="' + i + '"', n: '×' + m[i] })).join('') + '</div></div><div class="foot"><button class="btn sm" id="vC">まねて 作る</button><button class="btn sm red" id="vU">このデッキを 使う</button></div>', 'tcvw'); $('modal').querySelectorAll('.tcg-l .tc').forEach(b => { b.onclick = () => { A.play('ui'); G.zoom(+b.dataset.i, { list: l, close: () => viewM(d) }); }; }); $('vU').onclick = () => { A.play('ok'); SV.use(d.i); App.closeModal(); S.draw(); }; $('vC').onclick = () => { A.play('ok'); App.closeModal(); S.open('edit', { i: 0, n: '', c: d.c, l: d.l.slice() }); }; };
const newM = () => { App.modal(awn(1) + X + '<div class="in"><h3>どの 流派で 作る？</h3><div class="tccl">' + G.CL.slice(1).map((c, k) => '<button data-c="' + (k + 1) + '" style="--cc:' + c.c + ';--cd:' + c.d + '">' + em(k + 1) + '<b>' + c.n + '<small>' + G.PK[k].s + '</small></b></button>').join('') + '</div></div>'); $('modal').querySelectorAll('.tccl button').forEach(b => { b.onclick = () => { A.play('ok'); App.closeModal(); S.open('edit', { i: 0, n: '', c: +b.dataset.c, l: [] }); }; }); };
/* ---- デッキを 作る ---- */
const pool = () => { const d = S.d, f = S.flt, o = []; for (let i = 0; i < G.N; i++) { const c = G.C[i]; if (c.c !== d.c && c.c !== 0) continue; if (f.c >= 0 && c.c !== f.c) continue; if (f.co >= 0 && (f.co === 7 ? c.co < 7 : c.co !== f.co)) continue; if (f.k && c.k !== f.k) continue; if (f.own && !SV.have(i)) continue; o.push(i); } return o.sort((a, b) => G.C[a].co - G.C[b].co || a - b); };
function edit() {
  const d = S.d, m = SV.cnt(d.l), l = Object.keys(m).map(Number).sort((a, b) => G.C[a].co - G.C[b].co || a - b), f = S.flt, P = pool(), full = d.l.length >= K.DECK, y = bd.querySelector('.tced-p'), y0 = y ? y.scrollTop : 0, z = bd.querySelector('.tced-d'), z0 = z ? [z.scrollLeft, z.scrollTop] : [0, 0];
  head('<input id="tcNm" maxlength="12" autocomplete="off" spellcheck="false" placeholder="デッキの 名前" value="' + esc(d.n) + '">', back, '<button class="tcsv btn sm red" id="tcSv">完成</button>'); $('tcNm').oninput = e => { d.n = e.target.value; S.chg = 1; }; $('tcSv').onclick = save;
  nv.innerHTML = ''; const seg = (k, a) => '<div class="tcfl" data-k="' + k + '">' + a.map(q => '<button data-v="' + q[0] + '" class="' + (String(f[k]) === String(q[0]) ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>';
  bd.innerHTML = '<div class="tced"><div class="tced-t"><p class="' + (full ? 'ok' : '') + '"><b>' + d.l.length + '</b>／' + K.DECK + '枚</p>' + curve(d.l) + '<button id="tcAu">' + ic('wand') + (L.port ? 'おまかせ' : 'おまかせで うめる') + '</button></div><div class="tced-d">' + (l.length ? l.map(i => '<div class="tcdc" data-i="' + i + '">' + G.card$(i, { nok: 1, n: '×' + m[i], cls: m[i] > SV.have(i) ? 'ng' : '' }) + '</div>').join('') : '<p class="tcem">カードをタップして能力を確認<br>「＋」「−」で枚数を変更</p>') + '</div><div class="tced-f">' + seg('c', [[-1, 'ぜんぶ'], [d.c, G.CL[d.c].n], [0, '中立']]) + seg('co', [[-1, '全コスト']].concat([1, 2, 3, 4, 5, 6, 7].map(n => [n, n === 7 ? '7+' : n]))) + seg('k', [['', '全種類'], ['f', '仲間'], ['s', '術'], ['a', 'お守り']]) + seg('own', [[1, '使える物'], [0, 'ぜんぶ見る']]) + '</div><div class="tced-p"><div class="tcg-l">' + P.map(i => { const h = SV.have(i), r = h - (m[i] || 0); return G.card$(i, { tag: 'button', at: 'data-i="' + i + '" aria-label="' + esc(G.nm(i)) + '"', cls: !h ? 'no' : r <= 0 ? 'out' : '', n: h ? '×' + Math.max(0, r) : undefined }); }).join('') + (P.length ? '' : '<p class="tcem">この しぼりこみでは ありません</p>') + '</div></div></div>'; ft.innerHTML = '';
  const y1 = bd.querySelector('.tced-p'), z1 = bd.querySelector('.tced-d'); y1.scrollTop = y0; z1.scrollLeft = z0[0]; z1.scrollTop = z0[1]; $('tcAu').onclick = () => { A.play('kira'); d.l = SV.auto(d.c, d.l); S.chg = 1; edit(); if (d.l.length < K.DECK) App.toast('使えるカードが たりません'); };
  bd.querySelectorAll('.tcfl button').forEach(b => { b.onclick = () => { A.play('ui'); const k = b.parentNode.dataset.k; f[k] = k === 'k' ? b.dataset.v : +b.dataset.v; bd.querySelector('.tced-p').scrollTop = 0; edit(); }; });
  function inspect(b,list) {
    b.onclick = () => {
      A.play('ui');
      G.zoom(+b.dataset.i, {
        list,
        foot: () => '<div class="j-add"><button aria-label="デッキから1枚外す">−</button><span aria-live="polite"></span><button aria-label="デッキに1枚追加">＋</button></div>',
        on(i,modal) {
          const box=modal.querySelector('.j-add'), [minus,plus]=box.querySelectorAll('button');
          function update() {
            const n=SV.cnt(d.l)[i]||0, limit=Math.min(SV.have(i),K.SAME);
            minus.disabled=!n;
            plus.disabled=n>=limit||d.l.length>=K.DECK;
            box.querySelector('span').innerHTML=(limit?'採用 '+n+' / '+limit:'未所持')+'<small>デッキ '+d.l.length+' / '+K.DECK+'</small>';
          }
          function change(add) {
            if (add ? plus.disabled : minus.disabled) return;
            if (add) d.l.push(i); else d.l.splice(d.l.indexOf(i),1);
            S.chg=1; A.play(add?'pop':'back'); update(); edit();
          }
          minus.onclick=()=>change(false); plus.onclick=()=>change(true); update();
        }
      });
    };
  }
  bd.querySelectorAll('.tced-p .tc').forEach(b=>inspect(b,P));
  bd.querySelectorAll('.tcdc').forEach(b=>inspect(b,l));
}
const keep = () => { const d = S.d; d.n = (d.n || '').trim() || G.CL[d.c].n + 'デッキ'; d.l = SV.sort(d.l); const id = SV.put({ i: d.i, n: d.n.slice(0, 12), c: d.c, l: d.l }); if (!id) { A.play('ng'); App.toast('デッキは ' + SV.MAX + 'こまで です。いらない物を 消してください'); return 0; } d.i = id; S.chg = 0; return id; };
function save() { const id = keep(); if (!id) return; const bad = SV.bad(SV.deck(id)); if (!bad) { SV.use(id); A.play('win'); App.toast('デッキが できました！ このデッキを 使います'); } else { A.play('ok'); App.toast('ほぞんしました（' + bad + '）'); } S.open('decks'); }
function back() { const d = S.d; if (!S.chg) { S.open('decks'); if (d.i) S.draw(); return; } App.modal(awn(d.c) + '<div class="in"><h3>デッキを ほぞんする？</h3><p style="margin:.6rem 0 1rem">' + (d.l.length === K.DECK ? '40枚 そろっています。' : 'いま ' + d.l.length + '枚です。40枚に なると 使えます。') + '</p><div class="mbtn"><button class="btn red" id="kY">ほぞんする</button><button class="btn" id="kN">ほぞんしないで もどる</button><button class="btn" id="kC">つづける</button>' + (d.i ? '<button class="btn" id="kD">このデッキを 消す</button>' : '') + '</div></div>'); $('kY').onclick = () => { App.closeModal(); save(); }; $('kN').onclick = () => { A.play('back'); App.closeModal(); S.open('decks'); }; $('kC').onclick = () => { A.play('ui'); App.closeModal(); }; if ($('kD')) $('kD').onclick = () => { const b = $('kD'); if (!b.dataset.s) { b.dataset.s = 1; b.textContent = 'もう1回 おすと 消えます'; A.play('ng'); return; } SV.del(d.i); A.play('back'); App.closeModal(); S.open('decks'); }; }
/* 消すボタンは 直す画面の 下にも 出す */
})();
