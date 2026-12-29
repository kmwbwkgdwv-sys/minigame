/* open.js — 1パックと10連の開封。確定した抽選結果を順に演出。 */
(function () {
'use strict';
const TW = window.TW, { U, Audio: A, Layout: L } = TW, G = TW.Tcg, SV = G.SV, App = TW.App, $ = id => document.getElementById(id), ic = TW.Art.icon;
const el = document.createElement('section'); el.id = 'tcop'; el.hidden = true; el.innerHTML = '<div class="op-bg"><i></i></div><div class="op-st"></div><canvas></canvas><div class="op-cut"></div><div class="op-ui"></div>'; $('app').insertBefore(el, $('modal'));
const st = el.querySelector('.op-st'), ui = el.querySelector('.op-ui'), cut = el.querySelector('.op-cut'), fx = new G.Fx(el.querySelector('canvas')), O = G.Op = { on: false, n: 0, q: [] };
/* 時計: ゲームの 1コマごとに すすむ(タブを 閉じている間は 止まる)。とばすと q を ぜんぶ 起こす */
const wait = (ms, my) => new Promise(r => O.q.push({ t: O.fast ? 0 : ms / 1000, r: () => { if (my === O.n && O.on) r(); } }));
const t0 = App.otoTick; App.otoTick = (dt, draw) => { t0(dt, draw); if (!O.on) return; if (App.scr === 'game') { close(); return; } fx.size(L.w, L.h, L.rem); fx.step(dt, draw); for (let i = 0; i < O.q.length; i++) { const q = O.q[i]; if ((q.t -= dt) <= 0) { O.q.splice(i--, 1); q.r(); } } };
const an = (e, k, o) => { if (O.fast) o = Object.assign({}, o, { duration: 1, delay: 0 }); const a = e.animate(k, Object.assign({ fill: 'both', easing: 'cubic-bezier(.2,.8,.3,1)' }, o)); return a.finished.catch(() => {}); };
const close = () => { el.querySelector('.op-skip')?.remove(); st.onclick=cut.onclick=null; O.on = false; O.n++; O.q = []; O.fast = 0; el.hidden = true; st.innerHTML = ui.innerHTML = cut.innerHTML = ''; fx.clear(); fx.step(0); if (App.scr === 'lobby') { $('stalls').dataset.k = ''; App.lobby(); } };
const best = a => Math.max(...a.map(q => G.C[q.i].r)), mid = e => { const r = e.getBoundingClientRect(), b = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return L.rot ? [(y - b.top) / b.height * L.w, (b.right - x) / b.width * L.h] : [x - b.left, y - b.top]; };
/* n枚を ならべる: 1枚の幅(px)と 場所 */
const grid = (n, W, H, g) => { let b = null; for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), w = Math.min((W - g * (c - 1)) / c, (H - g * (r - 1)) / r / 1.334); if (!b || w > b.w + .5) b = { c, r, w }; } return b; };
G.opening = (p, how, packs) => {
  O.on = true; const my = ++O.n; O.q = []; O.fast = 0; el.hidden = false; el.className = 'foil-' + p + (how === 10 ? ' ten' : ''); fx.size(L.w, L.h, L.rem); fx.clear(); st.innerHTML = ui.innerHTML = cut.innerHTML = ''; el.style.setProperty('--cc', G.CL[G.PK[p - 1].c].c); G.preload(packs.flat().map(q => q.i)); 
  el.querySelector('.op-skip')?.remove();
  st.onclick=cut.onclick=null;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){O.fast=1;sum(p,packs.flat(),my,how);return;}
  const skip=document.createElement('button');
  skip.className='op-skip';skip.id='oS';skip.textContent='スキップ';
  el.appendChild(skip);
  skip.onclick=event=>{
    event.stopPropagation();if(O.n!==my)return;
    O.q=[];cut.onclick=null;A.play('ui');
    sum(p,packs.flat(),++O.n,how);
  };
  if (how === 10) ten(p, packs, my); else single(p, how, packs[0], my);
};
const again = (p, how) => { const r = SV.open(p, how); if (typeof r === 'string') { A.play('ng'); App.toast(r === 'coin' ? 'コインが たりません' : 'このパックは もう ぜんぶ そろっています'); return; } A.play('ok'); G.opening(p, how, r); };
const foot = (p, how) => { el.querySelector('.op-skip')?.remove();const n = how === 10 ? 10 : 1, ok = SV.load().c >= G.PRICE[n] && SV.left(p); ui.innerHTML = '<div class="op-ft"><button class="btn sm" id="oX">とじる</button>' + (ok ? '<button class="btn sm red" id="oA">もう1回 ' + (n === 10 ? '10連' : '1パック') + '<small>' + ic('coin') + G.PRICE[n] + '</small></button>' : '') + '</div>'; $('oX').onclick = () => { A.play('back'); close(); }; if ($('oA')) $('oA').onclick = () => again(p, n); };
/* ---------- 札を 大きく 見せる ---------- */
const big = async (q, my, quick) => {
  const c = G.C[q.i], r = c.r, w = Math.min(L.w * .56, L.h * .465 / 1.334, 30 * L.rem), x = L.w / 2, y = L.h * .445; cut.innerHTML = '<div class="op-dk"></div>' + (r === 3 ? '<i class="op-ry"></i>' : '') + '<div class="op-bc" style="font-size:' + (w / 10).toFixed(2) + 'px"><div class="op-fl"><div class="op-f1">' + G.back$() + '</div><div class="op-f2">' + G.card$(q.i, { nw: q.nw }) + '</div></div></div><p class="op-nm r' + r + '"><small>' + G.RN[r] + '</small>' + U.esc(G.nm(q.i)) + '</p>'; const b = cut.querySelector('.op-bc'), f = cut.querySelector('.op-fl');
  if (r === 3) A.play('beam');
  an(b, [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: quick ? 180 : 300 }); await wait(quick ? 160 : r === 3 ? 620 : 300, my); A.play('cflip'); an(f, [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(180deg)' }], { duration: 340 }); await wait(170, my); cut.querySelector('.op-nm').classList.add('on');
  A.play(r === 3 ? 'yaku' : 'kira'); if (r === 3) A.play('cheer'); const C2 = G.RCS[r]; fx.sigil(r===3?'wings':'cast',x,y,w*.95,1.43,c.c); fx.flash(x, y, { r: 30, c: C2[0], l: .4 }); fx.ring(x, y, { r: 34, w: 1.6, c: C2[0], l: .6 }); for (const k of C2) fx.burst(x, y, { n: r === 3 ? 13 : 16, v: 46, c: [k, '#ffffff'], g: 20, l: 1, k: 1, s: 1.3 }); if (r === 3) { fx.petals(x, y - 10 * L.rem, { n: 40, w: 24, h: 12, c: C2, l: 2.2, s: 1.1 }); TW.HUD.vib(60); }
  b.onclick=e=>{e.stopPropagation(); if(my===O.n) { A.play('ui'); G.zoom(q.i); }};
  let done; const tap = new Promise(z => { done = z; }); cut.onclick = () => done(); await Promise.race([wait(r === 3 ? 2100 : quick ? 720 : 1100, my), tap]); cut.onclick = null; if (my !== O.n) return;
  while(document.querySelector('.sheet.tcz'))await wait(80,my);
  b.onclick=null; await an(b, [{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(.7)', opacity: 0 }], { duration: 160 }); if (my === O.n) cut.innerHTML = '';
};
/* ---------- 1パック ---------- */
async function single(p, how, a, my) {
  const w = Math.min(L.w * .52, L.h * .52 / 1.45, 27 * L.rem), mx = best(a); st.innerHTML = '<div class="op-pk" style="font-size:' + (w / 10).toFixed(2) + 'px">' + G.pack$(p) + '<i class="op-ln"></i></div><p class="op-hint">上の光をなぞって開封<small>タップでも開けます</small></p>'; ui.innerHTML = '';
  const pk = st.querySelector('.op-pk'), tp = pk.querySelector('.tcp'); an(pk, [{ transform: 'translate(-50%,-50%) translateY(60%) scale(.6) rotate(-8deg)', opacity: 0 }, { transform: 'translate(-50%,-50%)', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,1.5,.4,1)' }); A.play('whoosh');
  await new Promise(done => { let x0 = null, r = 0, ok = 0; const set = v => { r = v; tp.style.setProperty('--tr', v.toFixed(3)); }; const fin = () => { if (ok) return; ok = 1; done(); }; pk.onpointerdown = e => { x0 = L.pt(e).x; try { pk.setPointerCapture(e.pointerId); } catch (x) { /* */ } }; pk.onpointermove = e => { if (x0 === null) return; const d = Math.abs(L.pt(e).x - x0) / w; if (d > r) { set(Math.min(1, d * 1.35)); if (Math.random() < .5) { const q = mid(tp); fx.burst(L.pt(e).x, q[1] - w * .62, { n: 3, v: 14, c: ['#fff6c0', '#ffd23f'], s: .8, l: .4 }); } if (d * 1.35 >= 1) fin(); } }; pk.onpointerup = () => { x0 = null; fin(); }; pk.onclick = fin; });
  if (my !== O.n) return; A.play('cflip'); A.play('flip'); st.querySelector('.op-hint').remove(); const m = mid(tp), y = m[1] - w * .55, C2 = G.RCS[Math.max(1, mx)]; tp.style.setProperty('--tr', 1); tp.classList.add('open'); fx.flash(m[0], y, { r: 26, c: C2[0], l: .5 }); fx.burst(m[0], y, { n: 34, v: 44, c: C2.concat('#ffffff'), a: -Math.PI / 2, sp: 1.1, l: .9, g: 40 }); if (mx > 1) { fx.rays(m[0], y, { r: 44, c: C2[0], l: 1.2, a: .5 }); A.play(mx === 3 ? 'warp' : 'kira'); } TW.HUD.vib(30);
  pk.querySelector('.op-ln').remove();
  pk.style.pointerEvents='none';
  fx.sigil('cast',m[0],m[1],w*.93,1,G.PK[p-1].c);
  const peel=document.createElement('i');peel.className='j-peel';pk.appendChild(peel);
  an(peel,[{transform:'translate(0,0) rotate(0deg)'},{transform:'translate(44%,-170%) rotate(21deg)',offset:.5},{transform:'translate(108%,-270%) rotate(70deg)',opacity:0}],{duration:620});
  const fan=document.createElement('div');
  fan.className='j-fan';fan.style.fontSize=(w/10)+'px';
  fan.innerHTML=a.map(()=>G.back$()).join('');st.appendChild(fan);
  Array.from(fan.children).forEach((card,k)=>{
    const n=k-(a.length-1)*.5;
    an(card,[{transform:'translate(-50%,-22%) scale(.64)',opacity:0},
      {transform:'translate(-50%,-50%) translateY(-1.7em) rotate('+(n*9)+'deg) scale(.88)',opacity:1,offset:.63},
      {transform:'translate(-50%,-50%) scale(.66)',opacity:1}],{duration:650,delay:k*24});
  });
  await wait(175,my);
  an(pk,[{transform:'translate(-50%,-50%)',opacity:1},{transform:'translate(-50%,39%) rotate(8deg)',opacity:0}],{duration:420});
  await wait(605,my);
  st.innerHTML='';
  deal(p,how,a,my);
}
async function deal(p, how, a, my) {
  const g = 1.1 * L.rem, sb = L.ins ? L.ins[2] : 0, top = (L.ins ? L.ins[0] : 0) + 5.4 * L.rem, W = L.w - 3 * L.rem - (L.ins ? L.ins[1] + L.ins[3] : 0), H = L.h - top - sb - 8.4 * L.rem, q = grid(a.length, W, H, g), w = Math.min(q.w, 19 * L.rem), n = a.length; const bx = document.createElement('div'); bx.className = 'op-cs'; st.appendChild(bx);
  const tw = q.c * w + (q.c - 1) * g, th = q.r * w * 1.334 + (q.r - 1) * g, y0 = top + (H - th) / 2 + w * .667, E = a.map((z, k) => { const r = Math.floor(k / q.c), last = r === q.r - 1, nn = last ? n - r * q.c : q.c, c = k % q.c, x = L.w / 2 - (nn * w + (nn - 1) * g) / 2 + c * (w + g) + w / 2, y = y0 + r * (w * 1.334 + g), rr = G.C[z.i].r, e = document.createElement('button'); e.className = 'op-c g' + rr; e.style.cssText = 'font-size:' + (w / 10).toFixed(2) + 'px;left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px'; e.setAttribute('aria-label', 'めくる'); e.innerHTML = '<div class="op-fl"><div class="op-f1">' + G.back$() + '</div><div class="op-f2">' + G.card$(z.i, { nw: z.nw }) + '</div></div>'; bx.appendChild(e); return { e, z, x, y, r: rr, o: 0 }; });
  E.forEach((q, k) => { q.e.style.opacity = 0; wait(k * 75, my).then(() => { A.play('cdeal'); an(q.e, [{ transform: 'translate(' + (L.w / 2 - q.x) + 'px,' + (L.h * .5 - q.y) + 'px) translate(-50%,-50%) scale(.4) rotate(' + (k * 23 - 80) + 'deg)', opacity: 0 }, { transform: 'translate(-50%,-50%)', opacity: 1 }], { duration: 360 }); }); }); await wait(75 * n + 330, my);
  let left = n, busy = 0; const flip = async q => { if (q.o) return; q.o = 1; q.e.classList.add('on'); A.play('cflip'); an(q.e.querySelector('.op-fl'), [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(180deg)' }], { duration: 320 }); await wait(160, my); const C2 = G.RCS[q.r]; if (q.r) { fx.burst(q.x, q.y, { n: q.r > 1 ? 26 : 10, v: q.r > 1 ? 34 : 20, c: C2, k: 1, l: .8, g: 16 }); fx.ring(q.x, q.y, { r: q.r > 1 ? 18 : 11, c: C2[0] }); } if (q.r > 1) A.play('kira'); if (q.r === 3) { await wait(260, my); await big(q.z, my); } if(my!==O.n)return; q.e.setAttribute('aria-label',G.nm(q.z.i)+' の能力'); left--; if (!left) end(); };
  const end = () => { E.forEach((q, k) => { q.e.setAttribute('aria-label', G.nm(q.z.i)); q.e.onclick = () => { A.play('ui'); G.zoom(q.z.i, { list: E.map(z => z.z.i).filter((v, i, l) => l.indexOf(v) === i) }); }; }); foot(p, how); A.play('ok'); };
  E.forEach(q => { q.e.onclick = async () => {
    if (busy) return;
    if(q.o){A.play('ui');G.zoom(q.z.i,{list:[...new Set(E.filter(b=>b.o).map(b=>b.z.i))]});return;}
    busy=1;await flip(q);busy=0;
  }; }); ui.innerHTML = '<div class="op-ft"><button class="btn sm red" id="oF">ぜんぶ めくる</button></div>'; $('oF').onclick = async () => { if (busy) return; busy = 1; ui.innerHTML = ''; for (const q of E) if (!q.o) { const w8 = flip(q); if (q.r === 3) await w8; else await wait(150, my); } };
}
/* 10連は各パックの最高レアを1枚ずつ表に。結果の集計は必ず全パックを使用する。 */
async function ten(p,packs,my){
  const all=packs.flat(), picks=packs.map(pack=>pack.find(q=>G.C[q.i].r===best(pack)));
  const gap=L.rem*.85, safe=L.ins||[0,0,0,0], cols=L.w>L.h?5:3, rows=Math.ceil(packs.length/cols);
  const w=Math.min(15*L.rem,(L.w-safe[1]-safe[3]-gap*(cols+2))/cols,(L.h-safe[0]-safe[2]-10.4*L.rem-gap*(rows-1))/(rows*1.52));
  const top=safe[0]+4.6*L.rem+(L.h-safe[0]-safe[2]-10.4*L.rem-rows*1.52*w-(rows-1)*gap)*.5;
  const colors=['#dc976e','#caf2ff','#ffd462','#ff97eb'];
  st.innerHTML='<div class="j-head">'+G.PK[p-1].n+'　10連開封</div><div class="j-meter"></div>';
  const head=st.querySelector('.j-head'),meter=st.querySelector('.j-meter');
  const tiles=picks.map((q,k)=>{
    const row=Math.floor(k/cols),col=k%cols,m=Math.min(cols,picks.length-cols*row);
    const x=(L.w+safe[3]-safe[1])*.5+(col-(m-1)*.5)*(w+gap),y=top+.76*w+row*(1.52*w+gap);
    const r=G.C[q.i].r, tile=document.createElement('div'), dot=document.createElement('i');
    dot.style.setProperty('--hit',colors[r]);meter.appendChild(dot);
    tile.className='j-tile';tile.style.cssText='left:'+x+'px;top:'+y+'px;font-size:'+w/10+'px;--hit:'+colors[r];
    tile.innerHTML=G.card$(q.i,{nw:q.nw})+G.pack$(p);
    st.appendChild(tile);
    an(tile,[{transform:'translate(-50%,-130%) rotateY(85deg)',opacity:0},{transform:'translate(-50%,-50%) rotateY(0deg)',opacity:1}],{duration:440,delay:46*k});
    return {tile,x,y,r,dot};
  });
  ui.innerHTML='<div class="op-ft"><button class="btn red sm" id="j-start">10パックを開ける</button></div>';
  await new Promise(done=>{st.onclick=$('j-start').onclick=()=>{st.onclick=null;ui.innerHTML='';done();};});
  if(my!==O.n)return;
  meter.classList.add('on'); A.play('launch');
  for(const [k,item] of tiles.entries()){
    const {tile,x,y,r,dot}=item,pack=tile.querySelector('.tcp'),face=tile.querySelector('.tc');
    head.textContent=(k+1)+' / '+tiles.length+'　各パックの最高レア';
    dot.classList.add('lit');pack.classList.add('open');
    an(pack,[{transform:'translateY(0)',opacity:1},{transform:'translateY(48%) rotate(-8deg) scale(.84)',opacity:0}],{duration:365});
    an(face,[{transform:'translateY(23%) scale(.6) rotateY(-92deg)',opacity:0},{transform:'translateY(-7%) scale(1.1) rotateY(0deg)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:440});
    fx.burst(x,y-w*.4,{n:15,k:1,c:G.RCS[r],v:24,l:.57});
    fx.sigil('cast',x,y,w*.84,.69,G.PK[p-1].c);
    if(r>=2){fx.bloom(x,y,{cs:G.RCS[r],b:r===3?.79:.48});A.play('kira');}
    else A.play('cflip');
    await wait(k===tiles.length-1?560:182,my);
  }
  head.textContent='各パックの最高レア';
  const ids=[...new Set(picks.map(q=>q.i))];
  tiles.forEach(({tile},k)=>tile.onclick=()=>{A.play('ui');G.zoom(picks[k].i,{list:ids});});
  const rare=all.filter(q=>G.C[q.i].r===3);
  await wait(1030,my);
  while(document.querySelector('.sheet.tcz'))await wait(80,my);
  for(const q of rare){if(my!==O.n)return;await big(q,my);}
  if(my===O.n)sum(p,all,my,10);
}
/* さいごの いちらん */
function sum(p, all, my, how) {
  if(my!==O.n)return;
  cut.innerHTML = ''; el.classList.add('done'); fx.clear(); const m = new Map(); for (const q of all) { const v = m.get(q.i) || { i: q.i, n: 0, nw: 0 }; v.n++; if (q.nw) v.nw = 1; m.set(q.i, v); } const l = [...m.values()].sort((a, b) => G.C[b.i].r - G.C[a.i].r || b.nw - a.nw || G.C[a.i].co - G.C[b.i].co), cn = r => all.filter(q => G.C[q.i].r === r).length;
  st.onclick = null; st.innerHTML = '<div class="op-sum"><p class="op-sh"><b>獲得 ' + all.length + '枚</b>' + [3, 2, 1, 0].map(r => '<i class="ti-r r' + r + '">' + G.RN[r] + ' ' + cn(r) + '</i>').join('') + '<b>はじめての カード ' + l.filter(q => q.nw).length + '種類</b></p><div class="tcg-l">' + l.map(q => G.card$(q.i, { tag: 'button', at: 'data-i="' + q.i + '"', n: q.n > 1 ? '×' + q.n : undefined, nw: q.nw })).join('') + '</div></div>'; const ids = l.map(q => q.i); st.querySelectorAll('.tc').forEach((b, k) => { b.onclick = () => { A.play('ui'); G.zoom(ids[k], { list: ids }); }; if (k < 24) an(b, [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: k * 22 }); }); A.play('win'); foot(p, how);
}
})();
