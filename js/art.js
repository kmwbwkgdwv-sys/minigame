/* 絵札と案内板の図案。64角の同じパスを画面とカードのテクスチャで共用する。 */
(function () {
'use strict';
const TW = window.TW, book = Object.create(null), labels = Object.create(null);
const ink='#302340', w='#fffaf0', pink='#ff95ac', red='#fa4c4d', sun='#ffce38', green='#4dc886', sea='#55cdd9', blue='#518af1', violet='#9a69df', gold='#f3912d';
let page;
function tile(id, name, ...parts) { labels[id]=name; book[id]=parts.flat(Infinity).filter(Boolean); }
const p=(d,c,s=ink,k=3)=>({d,c,s,k}), line=(d,c=ink,k=3)=>p(d,'',c,k),
  oval=(x,y,a,b,c,s=ink,k=3)=>p('M'+(x-a)+' '+y+'a'+a+' '+b+' 0 1 0 '+(2*a)+' 0a'+a+' '+b+' 0 1 0 '+(-2*a)+' 0Z',c,s,k),
  dot=(x,y,r,c,s='',k=3)=>oval(x,y,r,r,c,s,k),
  box=(x,y,a,b,r,c,s=ink,k=3)=>p('M'+(x+r)+' '+y+'h'+(a-2*r)+'q'+r+' 0 '+r+' '+r+'v'+(b-2*r)+'q0 '+r+' '+(-r)+' '+r+'h'+(2*r-a)+'q'+(-r)+' 0 '+(-r)+' '+(-r)+'v'+(2*r-b)+'q0 '+(-r)+' '+r+' '+(-r)+'Z',c,s,k),
  duo=fn=>[-1,1].map(d=>fn(d)), points=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)),
  star=(x,y,r,c=sun)=>p('M'+points(10,i=>[x+Math.sin(i*Math.PI/5)*r*(i%2?.52:1),y-Math.cos(i*Math.PI/5)*r*(i%2?.52:1)].join(' ')).join('L')+'Z',c,ink,2.5);
function paths(id) {
  return book[id].map(q=>'<path d="'+q.d+'" fill="'+(q.c||'none')+'"'+(q.s?' stroke="'+q.s+'" stroke-width="'+q.k+'"':'')+'/>').join('');
}
function data(id) {
  const body=paths(id);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>';
}
const Art=TW.Art={
  labels,
  badge(id,y) { return '<g transform="translate(15 '+(y-9)+') scale(.28125)" stroke-linecap="round" stroke-linejoin="round">'+paths(id)+'</g>'; },
  // ゲーム内の定数だけを受け取る。名前やチャット本文はここに通さない。
  icon(id) {
    if(!book[id]) throw new Error('未登録の絵札 '+id);
    if(!page) { page=document.createElement('style'); document.head.appendChild(page); }
    if(!book[id].ready) {
      page.sheet.insertRule('tw-icon.ti-'+id+'{background-image:url("data:image/svg+xml,'+encodeURIComponent(data(id))+'")}',page.sheet.cssRules.length);
      book[id].ready=true;
    }
    return '<tw-icon class="ti-'+id+'" role="img" aria-label="'+labels[id]+'"></tw-icon>';
  },
  draw(ctx,id,x,y,size) {
    const shapes=book[id]; if(!shapes) throw new Error('未登録の絵札 '+id);
    ctx.save(); ctx.translate(x-size/2,y-size/2); ctx.scale(size/64,size/64);
    ctx.lineJoin='round'; ctx.lineCap='round';
    for(const q of shapes) {
      const path=q.path||(q.path=new Path2D(q.d));
      if(q.c){ctx.fillStyle=q.c;ctx.fill(path);}
      if(q.s){ctx.strokeStyle=q.s;ctx.lineWidth=q.k;ctx.stroke(path);}
    }
    ctx.restore();
  }
};
/* どうぶつ。耳・角の輪郭は影絵でも違いが残るようにする。 */
const faces=[
 ['cat','ねこ','#ffbc69'],['bunny','うさぎ','#fff1e8'],['bear','くま','#c88758'],['frog','かえる','#87d957'],
 ['chick','ひよこ','#ffdd52'],['penguin','ペンギン','#4976af'],['fox','きつね','#ff8a35'],['panda','パンダ',w],
 ['pig','ぶた','#ffacbc'],['oni','おに',red],['dog','いぬ','#ffd799'],['ham','ハムスター','#ffc166'],
 ['koala','コアラ','#a7b9d1'],['lion','ライオン',sun],['tiger','とら','#ffab36'],['sheep','ひつじ','#ffe0bc'],
 ['cow','うし',w],['monkey','さる','#b56e44'],['tanuki','たぬき','#bb906c'],['uni','ユニコーン',w],['dino','きょうりゅう','#52cd9c']
];
Art.faces=faces.map(a=>a[0]);
for(const [id,n,c] of faces) {
  const is=(...ids)=>ids.includes(id), a=[],b=[],f=[];
  const bird=is('chick','penguin'), muzzle=is('bear','dog','tiger','lion','ham','dino');
  let ear=is('bear','panda','ham','tiger','monkey','tanuki','koala');
  if(is('lion','sheep')) {
    const g=id==='lion'?'#d87533':w;
    a.push(dot(32,32,27,g,ink),points(10,i=>dot(32+Math.sin(i*.628)*21,32+Math.cos(i*.628)*20,9,g,ink,2.6)),dot(32,32,25,g));
  }
  if(ear) {
    const m=id==='monkey', k=id==='koala', x=m?21:k?18:15,y=m?33:k?22:16,r=m?8:k?12:9;
    a.push(duo(d=>[dot(32+x*d,y,r,is('panda','tanuki')?ink:c,ink),dot(32+x*d,y,r*.59,is('panda')?'#685a78':is('tiger')?ink:pink)]));
  }
  if(is('bunny')) a.push(duo(d=>[oval(32+10*d,18,7.5,15.8,c),oval(32+10*d,17,3.4,11,pink,'')]));
  if(is('pig')) a.push(p('M10 33Q-4 0 26 16L40 16Q68 0 54 33Z','#f5869e'));
  if(is('cow','sheep')) a.push(p('M24 15Q-2 7 4 22Q9 30 19 28H45Q58 29 60 19Q62 7 41 15Z',is('cow')?ink:'#d78c5c'));
  if(is('cow')) a.push(p('M16 19L19 4L26 14M38 14L45 4L48 19',sun));
  if(is('chick')) a.push(p('M25 18Q11 0 28 9Q40 -4 37 17Z',gold));
  if(is('uni')) a.push(p('M12 28L11 8L26 17H38L53 8L52 28Z',w));
  if(is('dino')) a.push(p('M13 27L9 12L23 16L26 3L38 12L49 5L51 23Z',gold));
  const head=is('cat')?'M9 31L9 7L24 16Q32 13 40 16L55 7L55 31Q64 56 32 57Q0 56 9 31Z':
    is('fox')?'M12 32L6 4L26 15H38L58 4L52 32L60 39L32 58L4 39Z':
    is('frog')?'M7 35C0 7 22 4 28 17H36C42 4 64 7 57 35Q64 57 32 57Q0 57 7 35Z':
    is('bunny')?'M10 40Q10 23 24 22H40Q54 23 54 40Q54 57 32 57Q10 57 10 40Z':null;
  b.push(head?p(head,c):oval(32,35,is('lion','sheep')?20:24,is('lion','sheep')?19:22,c));
  if(is('dog')) b.push(p('M19 14C5 8 0 30 5 39Q14 47 19 14ZM45 14C59 8 64 30 59 39Q50 47 45 14Z','#af6d43'));
  if(is('oni')) b.push(p('M13 20L14 5L25 15L41 15L51 5L51 22',sun),p('M10 26Q6 12 19 15Q24 6 32 12Q42 5 45 15Q59 13 54 26Q49 29 44 24Q37 30 32 24Q25 30 20 24Q15 29 10 26Z','#484171'));
  if(is('cat','fox')) b.push(p(is('cat')?'M13 14L20 19L13 24ZM51 14L44 19L51 24Z':'M12 12L22 19L15 24ZM52 12L42 19L49 24Z',is('cat')?pink:ink,''));
  if(is('cat')) b.push(line('M13 38L4 36M13 43L4 45M51 38L60 36M51 43L60 45',ink,2.6));
  if(is('tiger','cat')) b.push(p('M23 18L26 26L28 16L32 26L36 16L38 26L41 18Q32 14 23 18Z',is('cat')?'#da713c':ink,''));
  if(is('tiger')) b.push(p('M10 31L18 36L10 38M54 31L46 36L54 38',ink,''));
  if(is('fox')) b.push(p('M8 39Q19 31 32 45Q45 31 56 39L32 55Z',w,''));
  if(is('monkey','penguin')) b.push(p('M32 29C13 9 6 43 22 49Q32 57 42 49C58 43 51 9 32 29Z',is('monkey')?'#ffdaaa':w,''));
  if(is('uni')) b.push(p('M14 27Q20 1 49 18Q40 16 29 28L31 20Z',pink,ink,2.4),p('M26 20L32 2L38 20Z',sun));
  if(is('panda','tanuki')) b.push(duo(d=>oval(32+10*d,34,is('tanuki')?12:8,9,ink,'')));
  if(is('cow')) b.push(p('M14 28Q22 12 33 15Q28 31 14 28Z',ink,''));
  if(muzzle)b.push(oval(32,44,13,9,is('dino')?'#c9f4bf':'#fff0cc',''));
  const y=is('frog')?23:is('bunny')?37:is('oni')?35:33,x=is('frog')?14:10;
  b.push(duo(d=>[is('frog')&&dot(32+x*d,y,7,w),oval(32+x*d,y,3.4,4.4,is('panda','tanuki')?w:ink,''),dot(31+x*d,y-1.6,1.35,is('panda','tanuki')?ink:w)]));
  if(!is('panda','tanuki','lion'))b.push(duo(d=>oval(32+(is('sheep')?14:16)*d,y+7,3.4,2.3,is('frog')?'#fa8873':'#fa8895','')));
  if(is('frog')) f.push(line('M20 39Q32 52 44 39'));
  else if(bird) f.push(p('M24 41L32 37L40 41L32 47Z',gold,ink,2));
  else if(is('pig','cow','dino','uni')) f.push(oval(32,45,12,7,id==='dino'?'#c1f3aa':pink,ink,2.3),duo(d=>dot(32+4*d,45,2,ink)));
  else if(is('koala')) f.push(oval(32,39,5,7,ink,''));
  else if(is('oni')) f.push(p('M20 42H44Q32 60 20 42Z',w,ink,2.6));
  else f.push(oval(32,y+6,4,2.7,ink,''),line('M25 '+(y+10)+'q3 4 7 0q4 4 7 0',ink,2));
  tile(id,n,a,b,f);
}
/* 縁日・食べ物 */
const gloss=line('M18 29Q18 24 23 23',w,4), leaf=p('M31 18Q31 3 50 4Q48 18 31 18Z',green);
tile('apple','りんご',p('M32 19C5 2 0 51 22 58Q27 59 32 56Q37 59 42 58C64 51 59 2 32 19Z',red),line('M32 20L28 7',ink,4),leaf,gloss);
tile('orange','みかん',oval(32,36,25,22,'#ff9f25'),p('M34 15Q18 18 12 4Q30 3 34 15Z',green),gloss,[[39,48],[47,42],[40,40]].map(([x,y])=>dot(x,y,1.7,'#b95d1c')));
tile('tomato','トマト',oval(32,36,26,21,red),p('M32 15L47 11L41 18L54 22L37 23L30 30L26 22L12 21L22 16L17 11Z',green,ink,2.4),line('M32 16L34 5',ink,4),line('M16 34L19 30',w,4));
tile('berry','いちご',p('M32 59Q23 57 11 36C-1 10 23 15 32 17C50 11 62 19 53 36Q40 57 32 59Z',red),
 p('M32 11L42 4L42 13L55 15L40 22L32 17L24 22L9 15L22 13L22 4Z',green),
 [[19,28],[32,26],[45,28],[26,36],[38,36],[32,46]].map(([x,y])=>oval(x,y,1.8,2.6,'#ffe57d','')));
tile('banana','バナナ',p('M8 39Q37 47 43 14L41 6L49 4L52 12C70 50 28 72 5 46Z',sun),line('M13 47Q44 55 49 23','#d57b24',3),line('M45 13L51 11M9 41L13 48'));
tile('grape','ぶどう',line('M31 19L37 6L49 6',ink,4),p('M34 15Q14 21 10 4Q29 1 34 15Z',green),
 [[18,24],[45,24],[32,50],[21,38],[43,38],[32,26]].map(([x,y],i)=>[dot(x,y,10,i%2?violet:'#8357c6',ink),dot(x-3,y-3,2.4,'#dfc8ff')]));
tile('melon','すいか',p('M4 21L32 7L60 21Q60 57 32 57Q4 57 4 21Z',green),p('M8 23L32 9L56 23Q54 48 32 48Q10 48 8 23Z',red,'#fff8ce',3),[[19,26],[32,19],[45,26],[26,36],[38,36]].map(([x,y])=>oval(x,y,2,3,ink,'')));
tile('dango','だんご',line('M11 54L52 12',ink,7),line('M11 54L52 12','#f5ba73',3),[green,w,pink].map((c,i)=>dot(19+i*13,44-i*13,12,c,ink)));
tile('rice','おにぎり',p('M6 39L21 14Q32 -1 43 14L58 39Q66 56 45 56H19Q-1 56 6 39Z',w),box(22,32,20,25,3,'#385065'),line('M15 38L17 35M24 23L26 20M41 26L43 29','#dfc39f'));
tile('tea','お茶',box(18,47,28,11,3,green),p('M9 19Q8 55 32 54Q56 55 55 19Z','#99db78'),oval(32,19,23,8,w),oval(32,20,18,4,'#76b941',''),line('M16 34L25 42L34 34L43 42L51 34',w,4));
tile('donut','ドーナツ',dot(32,32,27,gold,ink),p('M6 32C5 -3 59 -3 58 32Q53 43 49 34Q44 29 42 41Q37 54 31 40Q28 32 22 37Q13 48 6 32Z',pink,ink,2.5),dot(32,32,9,w,ink),line('M16 24L19 20M30 13L34 15M45 20L48 24',w,3.5));
tile('pudding','プリン',oval(32,50,28,9,w),p('M9 45L16 16H48L55 45Q32 57 9 45Z',sun),p('M14 22L16 16Q32 8 48 16L50 26Q44 34 39 25Q35 21 30 27Q25 32 21 24Z','#b95732'),dot(32,11,7,red,ink));
tile('candy','ペロペロ',line('M32 31V59',ink,8),line('M32 31V59','#ffce8c',3),dot(32,26,22,red,ink),line('M32 26C28 20 22 30 30 33C44 40 49 15 34 12C14 6 7 39 30 44',w,4));
tile('corn','とうもろこし',oval(32,29,16,25,sun),line('M26 8V41M36 8V43M19 16H45M17 25H47M18 35H46','#d98625',2.5),p('M32 59Q10 56 7 26Q25 29 32 46Q43 25 57 24Q53 54 32 59Z',green));
tile('ice','かき氷',box(20,54,24,6,2,blue),line('M32 46V55',ink,6),p('M9 32Q4 23 11 18Q10 10 21 10Q31 -2 42 10Q54 10 53 18Q60 23 55 32Z',w),p('M10 19Q28 -10 54 19Q49 29 43 20Q40 18 36 24Q32 30 26 22Q22 18 18 22Q14 27 10 19Z',red,''),
 p('M6 31H58Q51 50 32 50Q13 50 6 31Z',sea),line('M18 38H46',w,3.5));
tile('oden','おでん',line('M32 6V60',ink,5),box(18,36,28,17,3,'#ef9553'),dot(32,29,12,'#ffeaaa',ink),p('M12 22L32 4L52 22Z','#bd93b1'));
tile('fish','さかな',p('M43 26L60 15L57 33L60 51L43 40C25 56 9 45 4 33Q19 6 43 26Z',sea),line('M23 20Q31 32 23 46M34 27L39 32L34 37'),dot(16,31,4,ink),dot(15,30,1.5,w));
tile('octo','たこ',p('M14 34C1 -4 63 -4 50 34Q46 43 56 41C67 41 59 62 44 52Q41 62 32 54Q23 62 20 52C5 62 -3 41 8 41Q18 43 14 34Z',red),
 duo(d=>dot(32+10*d,24,3.5,ink)),oval(32,32,7,5,pink),dot(32,32,2,ink),line('M20 44L20 51M44 44L44 51M32 46V54'));
tile('flower','ひまわり',points(10,i=>dot(32+Math.sin(i*.6283)*19,32+Math.cos(i*.6283)*19,9,sun,ink,2.5)),dot(32,32,14,'#a0553f',ink),line('M27 31L29 29M35 36L37 34','#f7af4a',4));
tile('ball','サッカー',dot(32,32,27,w,ink),p('M32 20L44 29L39 42L25 42L20 29Z M23 7H41L32 13Z M5 32L10 19L14 29Z M54 19L59 32L50 29Z M10 46L21 47L23 57Z M54 46L43 47L41 57Z',ink),line('M32 10V22M12 27L23 30M52 27L41 30M38 40L45 51M26 40L19 51',ink,2));
tile('rocket','ロケット',p('M20 38Q6 40 5 57Q25 56 26 43Z',sun),p('M18 28L6 28Q11 13 32 14M37 46L37 58Q52 53 51 32',blue),p('M14 34Q28 5 58 6Q59 36 30 50Z',w),p('M39 10Q47 6 58 6Q58 18 54 25Z',red),dot(34,30,7,sea,ink),line('M16 35L29 48',red,4));
tile('balloon','風船',line('M32 42C22 53 41 53 30 60'),p('M32 37L25 50H39Z',red),oval(32,24,19,21,red),line('M21 19L25 14',w,4));
tile('bell','ベル',dot(32,53,7,gold,ink),dot(32,10,5,sun,ink),p('M9 45Q16 39 15 29C15 4 49 4 49 29Q48 39 55 45V49H9Z',sun),line('M13 43H51M22 30Q22 23 26 21','#df7928',3.4));
tile('gift','プレゼント',p('M32 20C-10 14 26 -11 32 20C38 -11 74 14 32 20Z',sun),box(10,24,44,33,3,red),box(6,18,52,14,3,red),box(26,18,12,39,1,sun));
tile('chime','風鈴',line('M32 5V49'),box(26,38,12,22,1,pink),p('M10 31C8 0 56 0 54 31Q32 37 10 31Z',sea),p('M14 23Q22 15 32 23Q40 30 51 21V28Q32 34 14 28Z',w,''),dot(35,16,4,red));
tile('drum','たいこ',p('M7 21H57V41Q57 59 32 59Q7 59 7 41Z',red),oval(32,21,25,12,'#ffeabb'),line('M12 37L22 50L32 38L42 50L52 37',sun,4),line('M11 5L27 22M53 5L37 22',ink,6),line('M11 5L27 22M53 5L37 22',gold,3));
tile('koi','こいのぼり',line('M8 8V59',ink,4),dot(8,9,5,sun,ink),[red,blue].map((c,i)=>[p('M14 '+(i*21+13)+'q14 -6 31 0l13 -3l-5 10l5 8l-13 -3q-20 6 -31 0Z',c),dot(23,19+i*21,5,w),dot(24,19+i*21,3,ink),line('M33 '+(i*21+15)+'q6 4 0 8m8 -8q6 4 0 8',w,2)]));
tile('mask','お面',p('M7 5L24 17H40L57 5L55 39L40 56H24L9 39Z',w),p('M8 6L20 18L11 22ZM56 6L44 18L53 22Z',red),line('M16 28L24 34M48 28L40 34M32 23V29',red,5),line('M15 34L24 36M49 34L40 36M28 44H36',ink,4));
tile('fire','花火',dot(32,32,27,'#403270',ink),points(12,i=>{const x=Math.sin(i*Math.PI/6),y=Math.cos(i*Math.PI/6);return line('M'+(32+10*x)+' '+(32+10*y)+'l'+(11*x)+' '+(11*y),[sun,red,sea][i%3],4)}),dot(32,32,5,w));
for(const [i,c] of [red,blue,green,sun].entries()){
 const name=['赤','青','緑','黄'][i];
 for(let k=0;k<2;k++) tile('lamp'+i+(k?'x':''),name+'ちょうちん',box(20,4,24,56,4,ink),box(11,10,42,44,15,c),line('M14 19H50M14 45H50',ink,2.5),dot(32,32,10,w),line(k?'M32 27V37':'M27 32H37',ink,4.5));
}
tile('moon','月',p('M42 6A26 26 0 1 0 58 40A23 23 0 0 1 42 6Z',sun),star(46,21,12,blue));
/* 目印・操作ボタン */
tile('tent','屋台',box(10,26,44,31,3,w),box(20,38,24,18,2,ink),p('M6 22L13 9H51L58 22V29Q52 38 45 29Q39 38 32 29Q26 38 19 29Q12 38 6 29Z',red),p('M23 10L19 23V29Q26 36 32 29V10ZM44 10L46 25V29Q52 35 56 29L56 23L50 10Z',w,''),line('M8 55H56',red,6));
tile('find','さがす',line('M37 37L55 55',ink,14),line('M37 37L55 55',gold,8),dot(26,26,20,sea,ink,4),line('M15 24L22 17',w,5),dot(29,29,5,ink));
tile('blade','そうび',p('M8 6L19 9L50 40L40 50L9 19Z',sea),p('M56 6L45 9L14 40L24 50L55 19Z',w),line('M12 38L26 52M38 52L52 38M16 48L9 55M48 48L55 55',ink,10),line('M12 38L26 52M38 52L52 38',sun,5),line('M16 48L9 55M48 48L55 55',red,4));
tile('dice','サイコロ',box(6,6,52,52,10,w),[[17,17],[17,47],[47,17],[47,47],[32,32]].map(([x,y],i)=>dot(x,y,i===4?7:5,i===4?red:ink)));
tile('cards','カード',p('M5 15L37 5L50 47L18 57Z',blue),box(24,10,34,47,5,w),p('M41 20L52 33L41 47L30 33Z',red,''));
tile('pencil','かく',p('M7 57L10 39L44 5Q48 1 59 16L25 51Z',sun),p('M7 57L10 39L25 51Z',w),p('M36 13L45 4Q54 4 60 16L51 25Z',pink),line('M11 52L13 50M18 40L38 20',ink,3));
tile('cup','大会',p('M18 15H5Q8 35 24 34H40Q56 35 59 15H46V9H18Z',gold),box(26,32,12,22,2,gold),p('M13 8H51Q51 42 32 42Q13 42 13 8Z',sun),box(15,50,34,9,3,gold),star(32,23,11,w));
tile('gear','設定',p('M26 4H38L40 12L48 15L55 13L61 25L54 30V35L60 41L53 52L45 49L39 52L38 60H26L24 52L18 49L10 52L4 41L10 35V30L3 25L9 13L16 15L24 12Z',w),dot(32,32,11,'#5c5293',ink));
tile('book','説明',p('M32 15Q21 6 4 11V52Q18 48 32 56Q46 48 60 52V11Q43 6 32 15Z',w),line('M32 15V55M12 24H23M12 34H23M41 24H52M41 34H52'),p('M40 9V31L46 25L51 31V9Z',red,ink,2));
tile('chat','チャット',p('M9 16Q9 8 18 8H47Q59 8 59 20V36Q59 47 47 47H33L16 58V47Q5 47 5 35V19Z',w),[18,32,46].map(x=>dot(x,28,4,ink)));
tile('tap','タップ',p('M23 58L6 33Q5 24 14 27L23 34V9Q29 0 34 9V24Q41 20 44 27Q51 25 53 31Q61 31 55 45L50 58Z',w),line('M33 24V30M43 27V32M52 31V34'));
tile('robot','CPU',line('M32 7V18',ink,4),dot(32,8,5,red,ink),box(6,16,52,39,10,sea),box(12,23,40,21,8,ink),duo(d=>dot(32+10*d,33,4,sun)));
tile('coin','コイン',dot(32,32,28,gold,ink),dot(32,31,22,sun,'#bc6326'),box(24,23,16,16,2,'#fffaaf','#bd6c1a',4),line('M18 20L23 16',w,4));
tile('pack','カバン',box(23,4,18,15,4,w),box(10,11,44,48,13,gold),box(17,34,30,18,3,red),line('M19 28H45M25 39V43',ink,3),dot(32,20,4,w));
tile('map','マップ',p('M5 14L23 6L41 14L59 6V50L41 58L23 50L5 58Z','#bdf1b4'),line('M22 8V49M42 14V56','#558c83',2),line('M6 39L19 29L39 47L58 33',blue,6),p('M40 38C-5 -7 85 -7 40 38Z',red),dot(40,18,5,w));
tile('store','店',box(7,18,50,39,5,green),line('M20 24Q20 5 32 5Q44 5 44 24',ink,5),star(32,38,13));
tile('door','出口',box(10,6,42,52,3,w),box(17,13,30,45,1,'#605388'),line('M23 36H57M47 27L57 36L47 45',ink,9),line('M23 36H57M47 27L57 36L47 45',sun,5));
tile('water','しずく',p('M32 4Q54 28 54 39C54 66 10 66 10 39Q10 28 32 4Z',sea),line('M20 37Q19 45 26 48',w,5));
tile('bag','宝箱',box(6,10,52,44,7,'#ad5c33'),box(6,10,52,22,7,red),line('M14 14V51M50 14V51M6 30H58',sun,6),box(24,23,16,17,2,sun),dot(32,30,3,ink));
tile('flag','旗',line('M12 6V58',ink,5),p('M13 9C27 1 42 22 56 11V38C40 48 27 27 13 36Z',red));
tile('crow','カラス',p('M9 39Q6 11 32 9Q51 9 51 24L61 30L48 36Q39 56 25 51L6 58Z','#565276'),dot(39,23,5,w),dot(40,23,3,ink),line('M15 36L27 29',ink,4));
tile('fight','勝負',p('M13 43Q2 13 25 6C45 0 59 12 57 26Q54 39 39 47L33 57Z',red),p('M25 40C20 10 -3 25 8 42L22 55Z',red),box(13,45,28,13,4,w),line('M26 15L34 13',w,4));
tile('torii','スタート',line('M17 14V57M47 14V57M7 28H57',ink,10),line('M17 14V57M47 14V57M7 28H57',red,5),p('M4 6Q32 13 60 6L55 17H9Z',red));
tile('blast','ばくだん',line('M37 24Q41 5 54 13',ink,5),dot(27,38,21,'#564e71',ink),line('M16 33L20 29',w,4),star(52,13,10,sun));
tile('bolt','かみなり',p('M30 4H52L36 24H55L17 60L26 36H9Z',sun));
tile('star','スター',star(32,34,30));
tile('magnet','じしゃく',p('M8 8H23V36C23 47 41 47 41 36V8H56V36C56 66 8 66 8 36Z',red),box(8,8,15,14,1,w),box(41,8,15,14,1,w));
tile('umbrella','かさ',line('M33 6V50C33 62 47 60 47 50',ink,5),p('M4 35C4 3 60 3 60 35Q51 29 44 35Q32 29 20 35Q13 29 4 35Z',red),line('M20 34Q23 14 32 12Q41 14 44 34'));
tile('hammer','ハンマー',p('M8 52L39 15L48 23L16 60Z',gold),p('M16 21L31 6L58 32L43 48Z',sea),line('M26 15L48 36',w,4));
tile('target','ねらう',dot(32,32,27,red,ink),dot(32,32,20,w),dot(32,32,14,red),dot(32,32,7,w),dot(32,32,4,ink));
tile('erase','消しゴム',p('M5 38L32 8Q36 4 40 8L57 24L29 54H20Z',pink),p('M16 26L34 7L57 26L39 46Z',blue),line('M19 55H59'));
tile('bin','ごみ箱',p('M11 18L16 58H48L53 18Z',red),box(22,5,20,11,4,w),box(6,13,52,9,2,w),line('M25 30V48M39 30V48',w,4));
tile('back','もどす',p('M4 26L26 6V18Q60 17 58 57Q50 33 26 35V47Z',blue));
tile('lock','ロック',box(17,5,30,39,14,w),box(24,12,16,22,8,'#504473'),box(9,24,46,34,7,sun),dot(32,39,6,ink),line('M32 39V48',ink,5));
tile('guard','おまもり',p('M32 4L56 14Q56 48 32 60Q8 48 8 14Z',blue),star(32,30,16));
tile('cupdrink','ジュース',p('M12 18H52L45 59H19Z',red),line('M30 30L36 8L51 5',ink,4),box(8,16,48,9,3,w),star(32,40,11));
tile('crown','王冠',p('M5 13L20 27L32 7L44 27L59 13L53 54H11Z',sun),line('M12 44H52',ink,3),dot(32,33,5,red,ink));
tile('grain','こな',p('M17 7H47L42 17Q70 56 47 58H17Q-6 56 22 17Z',w),line('M19 17H45',red,5),line('M32 48V28M23 32L32 39L41 32M23 40L32 47L41 40',gold,4));
tile('veg','キャベツ',dot(32,32,26,'#90db69',ink),p('M7 26Q38 15 47 52Q12 65 7 26Z',green),p('M57 18Q60 57 25 57Q26 25 57 18Z','#99e696'),line('M48 29L33 49M42 37V31M39 41H47',w));
tile('noodles','めん',p('M4 32H60Q53 58 32 58Q11 58 4 32Z',red),line('M9 28Q14 18 21 28T34 28T47 28T55 28M18 25Q20 14 29 23T46 22',sun,6),line('M19 16L56 5M18 19L58 13',ink,3),line('M16 42H48',w,4));
tile('sausage','ソーセージ',p('M12 43Q24 39 30 23C39 0 62 13 52 31Q40 55 18 56Q1 57 12 43Z','#f68b4a'),line('M31 24L41 30M25 33L35 39M17 41L25 47','#a63631',3));
/* 絵さがし用。中心の印は小さくなっても差が残る太さにする。 */
for(const k of [0,1]){
  tile('temari'+k,k?'星の手まり':'丸の手まり',dot(32,32,27,sea,ink),line('M11 17Q32 27 53 17M11 47Q32 37 53 47',w,5),k?star(32,32,17):dot(32,32,11,sun,ink));
  tile('ticket'+k,k?'ひし形の札':'四角の札',box(11,6,42,52,7,sun),line('M17 14H47M17 50H47',ink),k?p('M32 16L48 32L32 48L16 32Z',red):box(21,21,22,22,1,red));
  tile('fan'+k,k?'横線のうちわ':'縦線のうちわ',box(27,30,10,30,4,gold),oval(32,26,26,21,pink),line(k?'M19 26H45':'M32 13V39',ink,7));
}
tile('pair','チーム',box(5,31,31,24,10,blue),dot(20,21,12,blue,ink),box(28,31,31,24,10,red),dot(44,21,12,red,ink));
tile('shoe','はや足',p('M6 26L16 13L34 25L41 36L56 39Q63 48 54 52H9Z',red),line('M9 45H56M24 27L29 22M30 34L36 28',w,4));
tile('warp','いれかえ',p('M6 16H39V6L59 22L39 35V26H6Z',red),p('M58 48H25V58L5 42L25 29V38H58Z',blue));
tile('web','ネット',p('M32 4L56 17V47L32 60L8 47V17Z',w),line('M8 17L56 47M8 47L56 17M32 5V59M32 18L44 25V39L32 46L20 39V25Z'));
tile('mirror','かがみ',box(27,34,10,26,3,gold),oval(32,25,22,21,sun),dot(32,25,16,sea,ink),line('M22 25L31 16M28 32L41 19',w,4));
tile('horn','ラッパ',box(16,27,10,28,3,red),p('M5 21H22L54 7V49L22 35H5Z',sun),box(48,5,10,46,3,red));
tile('stop','通せんぼ',line('M17 25V54M47 25V54',ink,6),box(4,14,56,25,3,sun),line('M13 34L22 19M28 34L37 19M43 34L52 19',ink,6));
tile('purse','さいふ',p('M11 18Q32 10 53 18L59 43Q60 57 44 57H20Q4 57 5 43Z',pink),line('M11 19H53',ink,5),dot(26,12,6,sun,ink),dot(38,12,6,sun,ink),dot(32,37,9,sun,ink));
tile('compass','コンパス',dot(32,32,27,w,ink),p('M47 11L38 39L17 53L26 25Z',red),p('M38 39L17 53L26 25Z',blue),dot(32,32,4,w,ink));
tile('flame','火',p('M32 4Q50 15 46 32L54 24C72 70 -8 72 13 24L20 31Q20 20 32 4Z',red),p('M32 26Q54 58 32 58Q10 58 32 26Z',sun));
tile('wall','かべ',box(5,11,54,42,2,'#f28960'),line('M5 25H59M5 39H59M32 11V25M32 39V52M19 25V39M45 25V39',ink,3));
tile('skull','どくろ',p('M20 42C-30 -5 94 -5 44 42V56H20Z',w),dot(22,28,7,ink),dot(42,28,7,ink),line('M28 56V48M36 56V48'));
tile('wand','おはらい棒',line('M9 54L47 16',ink,10),line('M9 54L47 16',violet,5),star(43,21,18));
tile('bead','数珠',points(10,i=>dot(32+21*Math.sin(i*.62832),32+21*Math.cos(i*.62832),7,i===0?sun:violet,ink)));
tile('salt','塩',box(15,13,34,45,6,w),box(13,6,38,14,4,blue),line('M17 34H47',sea,10),dot(25,13,2,ink),dot(39,13,2,ink));
tile('unlock','ロック解除',line('M18 31V18C18 1 46 1 46 15',ink,7),box(9,25,46,33,6,green),dot(32,39,6,ink),line('M32 39V48',ink,5));
tile('plug','配線',line('M20 5V25M44 5V25M32 36V59',ink,6),p('M10 18H54V32Q50 48 32 48Q14 48 10 32Z',gold),line('M21 28H43',w,5));
tile('aid','手当て',box(6,9,52,46,10,w),line('M32 20V44M20 32H44',red,10));
tile('power','電池',box(23,4,18,12,2,w),box(13,10,38,49,5,green),line('M22 21H42M22 34H42M22 47H42',w,5));
tile('seed','芽',p('M30 37Q5 38 4 10Q32 10 30 37Z',green),p('M32 38Q32 7 60 7Q60 38 32 38Z','#a3e151'),line('M32 55V37M15 55H49',ink,5));
tile('gem','宝石',p('M5 23L18 8H46L59 23L32 57Z',sea),line('M5 23H59M32 57L20 23L32 8L44 23Z',ink,2.5));
tile('vase','つぼ',p('M16 7H48L42 20C62 27 56 55 42 57H22C8 55 2 27 22 20Z',gold),line('M16 34L24 41L32 34L40 41L48 34',w,5));
tile('shell','貝がら',p('M23 49Q-9 24 13 17Q20 2 32 10Q44 2 51 17Q73 24 41 49V57H23Z',pink),line('M16 23L28 44M32 16V42M48 23L36 44',w,4));
tile('idol','黄金の像',box(8,47,48,10,3,gold),box(14,8,36,39,8,sun),line('M20 23H44M32 23V32H27M26 40H38',ink,4),dot(23,28,3,ink),dot(41,28,3,ink));
tile('cake','ケーキ',p('M6 24L51 8L57 24V53H6Z',w),dot(37,15,10,red,ink),line('M7 27H56M9 40H54',pink,6));
tile('cookie','クッキー',dot(32,32,27,'#ecb477',ink),[[16,29],[31,17],[46,24],[28,35],[21,46],[42,43]].map(([x,y])=>dot(x,y,4,'#614031')));
tile('dish','アンテナ',line('M32 30V53M16 55H48',ink,6),p('M7 9L50 43Q5 63 7 9Z',blue),line('M26 25L40 13',ink,4),dot(41,13,6,red,ink),line('M49 6Q58 10 58 21',ink,3));
tile('parcel','荷物',p('M6 15L31 5L58 15V48L31 59L6 48Z','#ffc780'),line('M6 15L31 25L58 15M31 25V58'),line('M20 11L44 21V33','#9a5828',6));
tile('swab','スポンジ',box(5,22,54,32,8,green),box(5,15,54,30,8,sun),dot(15,26,3,gold),dot(33,35,4,gold),dot(45,20,10,w,ink),dot(32,14,6,sea,ink));
tile('thermo','温度計',p('M23 35V14C23 2 41 2 41 14V35A14 14 0 1 1 23 35Z',w),dot(32,46,8,red),line('M32 45V20',red,6),line('M47 15H57M47 24H52M47 33H57'));
tile('fuel','燃料',box(6,6,35,50,5,red),box(12,12,23,15,3,w),line('M41 29C58 29 42 48 54 48Q58 48 58 42V19L50 10M6 57H43',ink,4),dot(23,40,6,w));
tile('bath','お風呂',line('M18 52L15 58M46 52L49 58',ink,5),p('M6 30H58Q56 54 45 54H19Q8 54 6 30Z',sea),box(4,25,56,8,3,w),line('M18 18Q15 14 18 10M32 17Q29 12 32 6M46 18Q43 14 46 10',ink,4));
tile('axe','おの',p('M9 53L35 7L43 12L18 59Z',gold),p('M30 8Q44 20 57 18Q61 35 45 42Q38 28 23 24Z',sea),line('M45 37L54 26',w,4));
tile('tissue','ティッシュ',p('M18 32L10 9Q27 3 32 14L50 10L40 32Z',w),box(5,26,54,28,4,blue),line('M18 28H46',ink,3),line('M23 42H41',w,5));
tile('die2','ダブルサイコロ',box(4,5,37,37,6,sea),dot(14,15,4,ink),dot(30,15,4,ink),dot(14,31,4,ink),box(23,23,37,37,6,w),dot(33,33,5,red),dot(50,50,5,red));
tile('die3','トリプルサイコロ',box(4,5,37,37,6,sun),dot(14,15,4,ink),dot(30,15,4,ink),dot(14,31,4,ink),box(23,23,37,37,6,w),dot(32,32,4,ink),dot(42,42,4,ink),dot(51,51,4,ink));
/* クイズ作り */
tile('quiz','クイズ',p('M12 14L49 5L58 45L21 55Z','#8fdcea'),p('M6 17H46V58H6Z',w),dot(14,24,2.6,ink),line('M19 32Q20 23 28 24Q37 26 32 34Q28 37 28 42',red,6),dot(28,51,3.6,red));
tile('plus','ふやす',dot(32,32,27,green,ink),line('M32 17V47M17 32H47',w,8));
tile('photo','画像',box(5,11,54,42,6,w),box(10,16,44,32,3,sea,''),dot(21,26,5,sun),p('M10 48L26 30L36 41L43 34L54 48Z',green));
tile('clock','時間',dot(32,33,26,w,ink),line('M32 17V33L43 40',red,5),dot(32,33,3.4,ink));
tile('up','上へ',p('M32 10L56 42H8Z',blue)); tile('down','下へ',p('M32 54L56 22H8Z',blue));
tile('more','そのほか',dot(13,32,6,ink),dot(32,32,6,ink),dot(51,32,6,ink));
tile('file','ファイル',p('M12 5H39L52 18V59H12Z',w),p('M39 5V18H52Z',sea),line('M21 30H43M21 40H43M21 50H35',ink,4));
/* 音ゲー */
tile('oto','音ゲー',line('M23 47V15M51 40V9',ink,5),p('M20 13L54 6V17L20 24Z',violet),oval(15,48,9,7,pink),oval(43,41,9,7,sea));
tile('play','流す',p('M15 7L55 32L15 57Z',green)); tile('stop','止める',box(11,11,42,42,7,red)); tile('rec','入れる',dot(32,32,26,w,ink),dot(32,32,15,red));
tile('undo','もどす',line('M22 10L8 24L22 38M8 24H38Q56 24 56 40Q56 55 38 55H26',ink,7)); tile('redo','すすめる',line('M42 10L56 24L42 38M56 24H26Q8 24 8 40Q8 55 26 55H38',ink,7));
tile('erase','けす',p('M7 40L34 11L57 32L36 55H20Z',pink),p('M7 40L21 25L44 47L36 55H20Z',w)); tile('tune','調整',line('M7 16H57M7 32H57M7 48H57',ink,4),dot(22,16,7,sun),dot(43,32,7,sea),dot(17,48,7,pink));
tile('tcg','カードバトル',p('M5 19L29 9L41 45L17 55Z',sea),p('M27 9L56 14L50 57L21 52Z',red),star(38.5,33,12)); tile('metro','拍',p('M22 7H42L54 57H10Z',gold),p('M17 40H47L51 57H13Z','#c9742a'),line('M32 44L47 14',ink,4),dot(42,24,5,w)); tile('wand','自動',line('M10 54L38 26',ink,8),line('M12 52L36 28',violet,3),star(46,18,13),star(20,16,7,sea));
tile('nt1','ふつうの音符',box(6,22,52,20,9,pink),box(18,28,28,7,3,w,'')); tile('nt2','長い音符',p('M20 6H44V52H20Z','#ffc6dc'),box(8,42,48,17,8,pink),box(8,3,48,10,5,w)); tile('nt3','連打',box(5,5,54,54,8,'#ffb31f'),box(8,11,48,7,0,'#fff3b0',''),box(8,25,48,7,0,'#fff3b0',''),box(3,40,58,17,6,red),line('M13 48.500H25M20 44L25 48.500L20 53M39 48.500H51M46 44L51 48.500L46 53',w,3.400)); tile('globe','みんなの',dot(32,32,26,sea,ink),p('M10 22Q18 13 28 17Q30 26 21 29Q22 38 14 41Q6 33 10 22Z',green,'',0),p('M38 12Q51 15 55 27Q50 33 43 29Q35 25 38 12Z',green,'',0),p('M31 36Q43 33 47 42Q41 54 32 55Q26 45 31 36Z',green,'',0),dot(32,32,26,'',ink)); tile('heart','いいね',p('M32 57C9 41 3 29 7 18C12 5 28 7 32 19C36 7 52 5 57 18C61 29 55 41 32 57Z',red),line('M15 24Q16 16 23 16',w,4)); tile('heart0','いいね する',p('M32 57C9 41 3 29 7 18C12 5 28 7 32 19C36 7 52 5 57 18C61 29 55 41 32 57Z',w)); tile('warn','通報',p('M32 6L60 55H4Z',sun),line('M32 23V38',ink,6),dot(32,47,3.400,ink)); tile('hand','たたく',p('M24 58L10 38Q14 31 21 37L21 12Q26 5 31 12V30Q36 25 41 31Q47 27 50 34Q57 32 57 40L54 58Z','#ffe2bd'));
tile('song','曲',dot(32,32,27,'#4b3f78'),dot(32,32,19,'#5d4f92','#7a6bb5',2),dot(32,32,10,sun),dot(32,32,3,ink)); tile('wave','音の形',line('M6 32V32M15 22V42M24 10V54M33 24V40M42 14V50M51 25V39M59 32V32',violet,6)); tile('copy','写す',box(8,6,34,40,4,w),box(22,18,34,40,4,sea));
document.querySelectorAll('[data-art]').forEach(el=>{el.innerHTML=Art.icon(el.dataset.art);});
})();
