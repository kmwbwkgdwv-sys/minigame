/* 縁日の案内。ゲームの進行・参加可否の判定は既存の入口を使う。 */
(function(){
'use strict';
const TW=window.TW,{App,U,Audio:A,Layout:L}=TW,$=id=>document.getElementById(id);
const ui=TW.Festival={}, esc=U.esc;
const glyph={
 team:'<circle cx="12" cy="9" r="4" fill="currentColor"/><path fill="currentColor" d="M4 24v-2c0-9 16-9 16 0v2z"/><path d="M20 6a4 4 0 0 1 0 7m3 4q4 1 4 6h-3"/>',
 ticket:'<path d="M3 6h24v6a3 3 0 0 0 0 6v6H3v-6a3 3 0 0 0 0-6zM11 10l-2 10m10-10-2 10m-9-7h13M8 17h13"/>',
 player:'<circle cx="15" cy="9" r="5"/><path d="M5 25v-2c0-9 20-9 20 0v2Z"/>',
 pen:'<path d="m5 20 15-15q2-2 4 0l1 1q2 2 0 4L10 25l-7 2zM17 8l5 5M5 20l5 5"/>',
 search:'<circle cx="13" cy="13" r="9"/><path d="m20 20 7 7" stroke-width="4"/>',
 right:'<path d="m10 6 9 9-9 9" stroke-width="4.5"/>',
 menu:'<path d="M5 7h20M5 15h20M5 23h20" stroke-width="3"/>',
 star:'<path class="uf-star" d="m15 2 4.1 8.4L28 12l-6.5 6.3 1.6 9.2L15 23l-8.1 4.5 1.6-9.2L2 12l8.9-1.6Z"/>',
 clock:'<circle cx="15" cy="15" r="12"/><path d="M15 8v8l5 3"/>',
 grid:'<rect x="3" y="3" width="9" height="9" rx="2"/><rect x="18" y="3" width="9" height="9" rx="2"/><rect x="3" y="18" width="9" height="9" rx="2"/><rect x="18" y="18" width="9" height="9" rx="2"/>',
 close:'<path d="M7 7l16 16M23 7 7 23"/>'
};
const mark=k=>'<svg aria-hidden="true" class="uf-icon" viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">'+glyph[k]+'</svg>';
document.querySelectorAll('[data-mark]').forEach(i=>i.innerHTML=mark(i.dataset.mark));
$('menuBtn').innerHTML=mark('menu');
$('spL').innerHTML=$('spR').innerHTML=mark('right');
$('myFace').innerHTML=TW.Mo.SP[App.prof.sp].e;
const tabName=Object.fromEntries(Array.from($('tabs').children,b=>[b.dataset.t,b.textContent.trim()]));
const sound=()=>{A.unlock();A.play('ui');};
const loadList=name=>{const a=U.store.get(name,[]);return Array.isArray(a)?a.filter(k=>typeof k==='string'):[];};
const saved=new Set(loadList('stars')), recent=loadList('recent').slice(0,16);
const normal=s=>String(s).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s・　\u200b]/g,'');
const catalog=[],byKey=new Map();
function add(t,id,mp,n,pic,sub,open){
 const key=id+(mp==null?'':'/'+mp);
 const item={t,key,n,pic,sub,open,match:normal(n+' '+tabName[t]+' '+(sub||''))};
 byKey.set(key,item);catalog.push(item);
}
ui.add=add; /* みんなの作品(js/pub.js)も「さがす」に 出す */
const hides=TW.HIDE_MODES;
TW.GAMES.forEach((d,i)=>{
 const t=hides.includes(d.id)?'hide':'mini';
 if(!d.cat||t==='hide')add(t,d.id,null,d.n,'img/'+d.id+'.jpg',d.sub,()=>App.stall(i));
});
TW.CARDS.filter(d=>d.tab!=='mina').forEach(d=>add(d.tab||'card',d.id,null,d.n,'img/cd_'+d.id+'.jpg',d.sub,()=>App.openRule(d.id)));
const hit=sel=>{const b=$('stalls').querySelector(sel); if(b)b.click();};
TW.Dan.ORD.forEach(a=>{const d=TW.Dan.AR[a];add('dan','dan',a,d.n,'img/dn_'+d.id+'.jpg','',()=>hit('[data-a="'+a+'"]'));});
TW.SG.BOARDS.forEach((d,i)=>add('sugo','sugo',i,d.n,'img/sg_'+d.id+'.jpg',d.sub,()=>hit('[data-b="'+i+'"]')));
TW.Oto.SONGS.forEach((s,i)=>add('oto','oto',i,s.n,TW.Oto.pic(s.bg),s.g+' '+s.by,()=>TW.Oto.openSong(i)));
add('mina','mina',null,'クイズ作り','', '自分のクイズを作る・遊ぶ',()=>{});
function gameKey(id,opt){
 if(id==='oto'&&opt&&opt.sg)return '';
 return ['dan','sugo','oto'].includes(id)?id+'/'+(opt&&opt.mp):id;
}
ui.played=g=>{
 const key=gameKey(g.id,g.opt);
 if(!byKey.has(key))return;
 const i=recent.indexOf(key);if(i!==-1)recent.splice(i,1);
 recent.unshift(key);if(recent.length>16)recent.pop();
 U.store.set('recent',recent);
};
function styleStar(button,item){
 const yes=saved.has(item.key);
 button.setAttribute('aria-pressed',String(yes));
 button.title=item.n+(yes?'をお気に入りから外す':'をお気に入りに追加');
 button.setAttribute('aria-label',button.title);
}
function favorite(button,item,after){
 button.classList.add('uf-fav');button.innerHTML=mark('star');styleStar(button,item);
 button.onclick=()=>{
   sound();if(saved.has(item.key))saved.delete(item.key);else saved.add(item.key);
   U.store.set('stars',[...saved]);styleStar(button,item);if(after)after();
 };
}
const close='<button class="x" aria-label="閉じる">'+mark('close')+'</button>';
function findGames(mode){
 if(App.scr!=='lobby'||App.hw.on)return;
 sound();
 const panel=App.modal('<div class="uf-bar"><h3>ゲームをさがす</h3>'+close+'</div>'+
 '<div class="uf-query">'+mark('search')+'<input type="search" autocomplete="off" enterkeyhint="search" aria-label="ゲーム名・曲名" placeholder="ゲーム名・曲名で検索"><button aria-label="検索欄をクリア" hidden>'+mark('close')+'</button></div>'+
 '<div class="uf-filter">'+[['grid','すべて'],['star','お気に入り'],['clock','最近遊んだ']].map(([i,t],k)=>'<button data-list="'+k+'">'+mark(i)+t+'</button>').join('')+'</div>'+
 '<div class="uf-found"></div>','uf-finder');
 const input=panel.querySelector('input'), cancel=panel.querySelector('.uf-query button'), list=panel.querySelector('.uf-found'),filters=[...panel.querySelectorAll('[data-list]')];
 function show(){
   const q=input.value.trim().split(/\s+/).map(normal).filter(Boolean);
   const items=(mode?(mode===1?[...saved].reverse():recent).map(key=>byKey.get(key)).filter(Boolean):catalog).filter(d=>q.every(t=>d.match.includes(t)));
   cancel.hidden=!input.value;filters.forEach((el,i)=>el.setAttribute('aria-pressed',String(mode===i)));
   list.innerHTML=items.map(d=>'<div class="uf-item"><button class="uf-go">'+(d.pic?'<img loading="lazy" alt="" src="'+esc(d.pic)+'">':TW.Art.icon(d.key.startsWith('pub-')?'globe':'quiz'))+'<span><small>'+esc(tabName[d.t])+'</small><b>'+esc(d.n)+'</b></span></button><button></button></div>').join('')||
   '<p role="status">'+(q.length?'見つかりません。短い言葉でもう一度さがしてみよう。':mode===1?'星を押すと、お気に入りに追加できます。':'ゲームを遊ぶと、ここに表示されます。')+'</p>';
   Array.from(list.children).forEach((r,i)=>{
     const d=items[i];if(!d)return;
     r.firstChild.onclick=()=>{sound();input.blur();App.closeModal();if(App.tab!==d.t)App.tabGo(d.t);d.open();};
     favorite(r.lastChild,d,()=>{if(mode===1)show();});
   });
 }
 const refresh=()=>{show();list.scrollTop=0;};
 input.addEventListener('input',refresh);
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();input.blur();}};
 cancel.onclick=()=>{input.value='';refresh();input.focus();};
 filters.forEach((b,i)=>b.onclick=()=>{sound();mode=i;refresh();});
 refresh();if(!L.touch&&!mode)input.focus();
}
$('findGames').onclick=()=>findGames(0);
const shortcuts=document.createElement('nav');shortcuts.id='quickShelf';shortcuts.setAttribute('aria-label','ゲームのショートカット');
shortcuts.innerHTML='<button>'+mark('star')+'お気に入り</button><button>'+mark('clock')+'履歴</button>';
Array.from(shortcuts.children).forEach((b,i)=>b.onclick=()=>findGames(i+1));
$('lobby').append(shortcuts);
ui.rule=(page,d,q,redraw)=>{
 const item=d.id!=='mina'&&byKey.get(gameKey(d.id,{...q.opt,mp:q.mp}));
 if(item&&!App.hw.cup){
   const star=document.createElement('button');favorite(star,item);
   page.querySelector('header h3').after(star);
 }
 page.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('on'))));
 const label=page.querySelector('.stpr b');
 if(!label||!d.maps)return;
 const pick=document.createElement('button');pick.className='uf-pick';pick.innerHTML=label.innerHTML+mark('grid');pick.setAttribute('aria-label',(d.mapL||'マップ')+'の一覧を開く　'+label.textContent);
 label.replaceWith(pick);
 pick.onclick=()=>{
   sound();const choices=['おまかせ',...d.maps];
   const panel=App.modal('<div class="uf-bar"><h3>'+esc(d.mapL||'マップ')+'を選ぶ</h3>'+close+'</div><div class="uf-choices">'+
    choices.map((m,i)=>'<button aria-pressed="'+(q.mp===i-1)+'">'+(i?'<small>'+i+'</small>':TW.Art.icon('dice'))+esc(m)+'</button>').join('')+'</div>','uf-map');
   const group=panel.lastChild;
   Array.from(group.children).forEach((b,i)=>b.onclick=()=>{
     sound();App.closeModal();if(!App.hw.on||TW.GAMES[App.hw.i]!==d)return;
     App.mps[d.id]=i-1;U.store.set('mps',App.mps);redraw();
   });
   const selected=group.querySelector('[aria-pressed=true]');if(selected)group.scrollTop=selected.offsetTop-group.offsetTop-group.clientHeight*.38;
 };
};
})();
