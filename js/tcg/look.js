/* look.js — カードの 見た目(HTML)と、くわしい説明の まど */
(function () {
'use strict';
const TW = window.TW, U = TW.U, G = TW.Tcg, SV = G.SV, App = TW.App, A = TW.Audio, esc = U.esc, $ = id => document.getElementById(id);
/* 絵は 20枚で 1つの 画像(5列×4段) */
const sheet = i => i >= 900 ? 'tk' : 'c' + String(Math.floor(i / 20)).padStart(2, '0'), at20 = i => (i >= 900 ? i - 900 : i) % 20;
G.artS = i => { const k = at20(i); return 'background-image:url(img/tcg/' + sheet(i) + '.webp?v=324);background-position:' + (k % 5) * 25 + '% ' + (Math.floor(k / 5) * 33.3333).toFixed(3) + '%'; };
/* 先に 読みこんでおく(対戦や パックで 絵が おくれて 出ないように) */
const got = {}; G.preload = l => Promise.all([...new Set(l.map(sheet))].map(s => got[s] || (got[s] = new Promise(r => { const m = new Image(); m.onload = m.onerror = () => { if (m.decode) m.decode().then(r, r); else r(); }; m.src = 'img/tcg/' + s + '.webp?v=324'; }))));
G.preAll = l => { const o = []; for (const i of l) { o.push(i); G.rel(i).forEach(q => o.push(q)); } return G.preload(o); };
/* 通信だけ 先に すませておく(2対2の ほかの人の カード。ぜんぶ ひろげると 重いので、ひろげるのは 出た時) */
const wm = {}; G.warm = l => { const o = []; for (const i of l) { o.push(i); G.rel(i).forEach(q => o.push(q)); } for (const s of new Set(o.map(sheet))) if (!got[s] && !wm[s]) { const m = wm[s] = new Image(); m.src = 'img/tcg/' + s + '.webp?v=324'; } };
/* とくちょうの しるし */
const IC = {
  G: ['#2f86e8', '<path d="M12 2.500l7.500 2.700v6c0 4.800-3.200 8.400-7.500 10.300-4.300-1.900-7.500-5.500-7.500-10.300v-6z" fill="#fff"/><path d="M12 6v11.500" stroke="#2f86e8" stroke-width="2"/><path d="M7.500 10.500h9" stroke="#2f86e8" stroke-width="2"/>'],
  R: ['#f0801e', '<path d="M4 5l8 7-8 7zM12 5l8 7-8 7z" fill="#fff"/>'], S: ['#e8b010', '<path d="M14.500 2L5 13.500h6L9 22l10-12.500h-6.200z" fill="#fff"/>'],
  K: ['#8a34c8', '<path d="M5 3c1 7 2 12 1 18M12 2c1 7 1 13 0 20M19 3c-1 7-2 12-1 18" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>'], D: ['#d82a4e', '<path d="M12 2.500c4 5.500 6.500 8.500 6.500 12a6.500 6.500 0 0 1-13 0c0-3.500 2.500-6.500 6.500-12z" fill="#fff"/>'],
  H: ['#4a5678', '<path d="M3 13c3-6 6-8 9-8s6 2 9 8c-3 4-6 6-9 6s-6-2-9-6z" fill="#fff"/><path d="M4 4l16 17" stroke="#4a5678" stroke-width="4"/><path d="M5 3l15 17" stroke="#fff" stroke-width="2"/>'], B: ['#25b4cc', '<circle cx="12" cy="12" r="8" fill="none" stroke="#fff" stroke-width="3"/><path d="M8 10c.7-1.800 2-3 4-3.300" stroke="#fff" stroke-width="2.200" stroke-linecap="round" fill="none"/>'],
  W: ['#d8481e', '<path d="M4 4l13 13M20 4L7 17" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M4 15l5 5M20 15l-5 5" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/>'], N: ['#2a9a62', '<circle cx="12" cy="12" r="7.500" fill="none" stroke="#fff" stroke-width="2.600"/><path d="M5 5l14 14" stroke="#fff" stroke-width="3"/>'],
  X: ['#6a6478', '<path d="M7 11V8a5 5 0 0 1 10 0v3" stroke="#fff" stroke-width="2.600" fill="none"/><rect x="5" y="11" width="14" height="10" rx="2" fill="#fff"/>'], L: ['#6a4ac0', '<path d="M12 3c4.500 0 7 3 7 7.500V21l-3-2-2 2-2-2-2 2-2-2-3 2V10.500C5 6 7.500 3 12 3z" fill="#fff"/><path d="M9.500 9v3M14.500 9v3" stroke="#6a4ac0" stroke-width="2.400" stroke-linecap="round"/>'],
  T: ['#b07818', '<path d="M19 12a7 7 0 1 1-2.500-5.400" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M19.500 2.500v6h-6z" fill="#fff"/>']
};
const ico = G.ico = k => '<svg class="tc-i" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="7" fill="' + IC[k][0] + '"/>' + IC[k][1] + '</svg>';
/* その仲間が 持っている しるし(場の 小さい表示) */
const marks = G.marks = (c, kw) => { let s = [...(kw === undefined ? c.kw : kw)].map(ico).join(''); if (c.on.includes('L') && c.k === 'f') s += ico('L'); if (/[ABTSCDKHY]/.test(c.on.replace(/[PLE]/g, ''))) s += ico('T'); return s; };
const NMS = n => { const l = n.replace(/ /g, '').length; return l <= 4 ? 1.34 : l <= 5 ? 1.26 : l <= 6 ? 1.13 : l <= 7 ? .98 : l <= 8 ? .87 : l <= 9 ? .78 : l <= 10 ? .7 : .64; };
G.nm = i => G.C[i].n.replace(/ /g, '');
const vars = c => '--cc:' + G.CL[c.c].c + ';--cd:' + G.CL[c.c].d;
/* 金属彫りの外枠。アートの上と下にだけ装飾を配置し、縮小時にも宝石の数で判別できる。 */
const frames = [0,1,2,3].map(r => {
  const ornament = [
    'M13 139V65L53 14H108L88 21H60L21 70Z M13 285V327L48 377H75L47 385L19 357Z',
    'M12 154L10 56Q28 45 34 15L119 12L75 23L50 20Q41 48 21 61Z M12 258L26 339L85 377L41 379L13 352Z',
    'M11 178L8 82L27 34L17 13L66 19L121 9L78 29L48 25Q43 61 17 65L30 72Z M12 221Q16 305 42 330L103 383L51 376L14 349Z',
    'M12 196L5 82L27 45L11 52L22 15L64 9L45 22L131 9L69 32L47 30Q49 54 18 70L34 63L16 107Z M13 221L31 306L37 290L55 346L122 384L45 378L13 352Z'
  ][r];
  let side = '<path d="'+ornament+'" fill="var(--metal)" stroke="var(--ink)" stroke-width="2"/><path d="M13 204L19 238M18 118L11 66L36 23L86 14M18 295L32 349L93 382" fill="none" stroke="var(--sun)" stroke-width="2"/>';
  if (r>0) side+='<path d="M9 126L21 164L11 197L5 160ZM15 337L64 373L103 380L68 383L37 370Z" fill="var(--ink)" stroke="var(--sun)" stroke-width="2"/>';
  if (r>1) side+='<path d="M13 243L25 207L20 270ZM17 112L42 70L30 106ZM36 326L32 295L67 349Z" fill="var(--metal)" stroke="var(--sun)" stroke-width="2"/>';
  if (r===3) side+='<path d="M11 139L17 161L11 182L6 161Z M32 321L52 347L39 340Z" fill="#96ffff"/>';
  const gems = Array.from({length:r+1},(_,k)=>'<g transform="translate('+(150+(k-r/2)*26)+' 371)"><path d="M0 -17L14 0L0 17L-14 0Z" fill="var(--ink)" stroke="var(--sun)" stroke-width="2"/><path d="M0 -12L9 0L0 12L-9 0Z" fill="'+(r===3?['#8ffaff','#a2f6ce','#f5adff','#ffde82'][k]:'var(--metal)')+'"/><path d="M0 -12V0H-9Z" fill="white"/></g>').join('');
  return '<svg class="j-frame" viewBox="0 0 300 400" aria-hidden="true"><rect x="10" y="10" width="280" height="380" rx="19" fill="none" stroke="var(--ink)" stroke-width="6"/><rect x="14" y="14" width="272" height="372" rx="16" stroke="var(--sun)" stroke-width="2" fill="none"/>'+side+'<g transform="translate(300) scale(-1 1)">'+side+'</g><path d="M65 360Q150 392 235 360Q150 367 65 360Z" fill="var(--sun)"/>'+gems+'</svg>';
});
const compass = '<svg viewBox="0 0 300 400" class="j-back" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M150 12L286 200L150 388L14 200Z M150 34L273 200L150 366L27 200Z"/><g transform="translate(150 200)"><circle r="105"/><circle r="87" stroke-width="6" stroke-dasharray="2 6"/><circle r="77"/>'+Array.from({length:8},(_,i)=>'<g transform="rotate('+i*45+')"><path d="M0 -80L18 -26L0 0L-18 -26Z" fill="#17355c"/><path d="M0 -80V0L-18 -26Z" fill="currentColor"/><path d="M0 -120L7 -98L0 -91L-7 -98Z" fill="currentColor"/></g>').join('')+'<circle r="24" fill="#242143"/><path d="M0 -19L14 0L0 19L-14 0Z" fill="#65f4f5"/></g></svg>';
/* カード 1枚。o: {co,a,h:いまの数 cls,at:つけたす属性 n:枚数 nw:はじめて tag} */
G.card$ = (i, o = {}) => {
  const c = G.C[i], T = o.tag || 'div', co = o.co === undefined ? c.co : o.co, a = o.a === undefined ? c.a : o.a, h = o.h === undefined ? c.h : o.h, cl = (v, b) => v > b ? ' up' : v < b ? ' dw' : '';
  return '<' + T + ' class="tc r' + c.r + ' k' + c.k + (c.tk ? ' tk' : '') + (o.cls ? ' ' + o.cls : '') + '" style="' + vars(c) + '" ' + (o.at || '') + '><i class="tc-a" style="' + G.artS(i) + '"></i><i class="tc-f"></i>' + frames[c.r] + '<i class="j-glint"></i><b class="tc-n" style="--ns:' + NMS(c.n) + '">' + esc(G.nm(i)) + '</b><b class="tc-o' + (co < c.co ? ' up' : co > c.co ? ' dw' : '') + '">' + co + '</b>'
    + (c.k === 'f' ? '<b class="tc-at' + cl(a, c.a) + '">' + a + '</b><b class="tc-hp' + cl(h, c.h) + '">' + h + '</b>' : '<b class="tc-ty">' + (c.k === 's' ? '術' : 'お守り') + '</b>' + (c.ct ? '<b class="tc-ct">' + c.ct + '</b>' : '')) + '<i class="tc-g"></i>' + (c.k === 'f' && !o.nok ? '<span class="tc-m">' + marks(c) + '</span>' : '') + (o.n !== undefined ? '<em class="tc-x">' + o.n + '</em>' : '') + (o.nw ? '<em class="tc-w">NEW</em>' : '') + '</' + T + '>';
};
G.back$ = (cls = '', at = '') => '<div class="tc bk ' + cls + '" ' + at + '><i></i>' + compass + '</div>';
/* 場の 仲間・お守り(絵馬の 形) */
G.unit$ = u => { const c = G.C[u.c], f = c.k === 'f'; return '<i class="tu-b"></i><i class="tu-p"><i class="tc-a" style="' + G.artS(u.c) + '"></i></i>' + (f ? '<b class="tc-at">' + G.atk(u) + '</b><b class="tc-hp">' + u.h + '</b>' : c.ct ? '<b class="tc-ct">' + u.n + '</b>' : '') + '<span class="tc-m"></span><i class="tu-fz"></i><i class="tu-br"></i><i class="tu-tg"></i>'; };

/* ---------- くわしい説明 ---------- */
G.info$ = (i, o = {}) => { const c = G.C[i], gl = G.gloss(i), rel = G.rel(i); return '<div class="ti-h"><h4>' + esc(G.nm(i)) + '</h4><p><b style="--c:' + G.CL[c.c].c + '">' + G.CL[c.c].n + '</b>' + (c.tk ? '' : '<b class="ti-r r' + c.r + '">' + G.RN[c.r] + '</b>') + '<span>コスト' + c.co + (c.k === 'f' ? '　攻撃' + c.a + '・体力' + c.h : c.k === 's' ? '　術' : '　お守り') + '</span></p></div><div class="ti-t">' + G.html(i) + (c.k === 'f' && !o.noev ? '<p class="ti-ev"><b class="tc-w">進化</b>+' + c.ev[0] + '/+' + c.ev[1] + '</p>' : '') + '</div>' + (gl.length ? '<dl class="ti-g">' + gl.map(q => '<dt>' + q[0] + '</dt><dd>' + q[1] + '</dd>').join('') + '</dl>' : '') + (rel.length ? '<div class="ti-l"><small>出てくるカード</small>' + rel.map(q => '<div data-rel="' + q + '">' + G.card$(q) + '<p>' + (G.html(q)) + '</p></div>').join('') + '</div>' : ''); };
/* list=前後に おくれる ならび */
G.zoom = (i, o = {}) => {
  const L = o.list || [i], k = L.indexOf(i), c = G.C[i], own = SV.own(i), ln = SV.loan(i); if (SV.load().nw[i]) { delete SV.load().nw[i]; SV.save(); }
  const m = App.modal('<button class="x" aria-label="閉じる">✕</button><div class="in ti">' + '<div class="ti-c">' + G.card$(i) + (c.tk ? '' : '<p class="ti-n">' + (own ? '持っている数 <b>' + Math.min(3, own) + '</b>／3' : 'まだ 持っていません') + (ln ? '<small>はじめから ' + ln + '枚 デッキに 入れられます</small>' : '') + '<small>第' + c.p + '弾 ' + G.PK[c.p - 1].n + '</small></p>') + '</div><div class="ti-b">' + G.info$(i) + '</div></div>' + (L.length > 1 ? '<div class="foot"><button class="btn sm" id="zP"' + (k > 0 ? '' : ' disabled') + '>‹ 前</button>' + (o.foot ? o.foot(i) : '<p>' + (k + 1) + '／' + L.length + '</p>') + '<button class="btn sm" id="zN"' + (k < L.length - 1 ? '' : ' disabled') + '>次 ›</button></div>' : o.foot ? '<div class="foot">' + o.foot(i) + '</div>' : ''), 'tcz');
  const go = d => { const n = L[k + d]; if (n !== undefined) { A.play('ui'); G.zoom(n, o); } }; if ($('zP')) $('zP').onclick = () => go(-1); if ($('zN')) $('zN').onclick = () => go(1); if (o.on) o.on(i, m);
  if (o.close) { m.querySelector('.x').onclick = () => { A.play('back'); App.closeModal(); o.close(); }; $('modal').onclick = e => { if (e.target === $('modal')) { App.closeModal(); o.close(); } }; }
  m.querySelectorAll('[data-rel] .tc').forEach(e => { e.onclick = () => { A.play('ui'); G.zoom(+e.parentNode.dataset.rel, { close: () => G.zoom(i, o) }); }; });
};
})();
