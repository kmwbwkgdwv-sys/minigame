/* 縁日の道具。すごろくとカートで同じ絵を使い、色は役割ごとに揃える。 */
(function (TW) {
'use strict';
const { SG, KT, R } = TW, ink='#251f46', milk='#fff8e8', gold='#ffcc38', sun='#f18422',
 red='#fa4257', ruby='#bc2047', sky='#58e2ff', blue='#3778eb', jade='#31d99d', violet='#9263ff', pink='#ff76ac';
const p=(d,f='none',s=ink,w=3)=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>',
 line=(d,s=ink,w=3)=>p(d,'none',s,w), color=(d,c)=>p(d,c,'none',0),
 c=(x,y,r,f,s=ink,w=3)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>',
 dot=(x,y,r,f=milk)=>c(x,y,r,f,'none',0),
 g=(t,h)=>'<g transform="'+t+'">'+h+'</g>',
 place=(x,y,k,h,a=0)=>g('translate('+x+' '+y+') rotate('+a+') scale('+k+')',h),
 rot=(a,h)=>g('rotate('+a+' 32 32)',h),
 times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join(''),
 glint=(x,y,k=1,f=milk)=>place(x,y,k,p('M0 -8 Q1 -1 7 0 Q1 1 0 8 Q-1 1 -7 0 Q-1 -1 0 -8',f,ink,1.7)),
 star=(x,y,k=1,f=gold)=>place(x,y,k,p('M0 -11 L3 -4 11 -3 5 2 7 10 0 6 -7 10 -5 2 -11 -3 -3 -4Z',f,ink,2.6)),
 flash=(x,y,k=1)=>place(x,y,k,p('M1 -14 L-12 3 -2 3 -6 16 12 -5 3 -5 8 -14Z',gold,ink,2.6)),
 orb=(x,y,r,f,b)=>place(x,y,r/10,c(0,0,10,f,ink,2.8)+color('M-8 2 Q0 9 8 -3 A8.6 8.6 0 0 1 -8 2',b)+line('M-5 -3 Q-4 -5 -2 -5',milk,2.6)),
 streak=line('M5 19H18M10 26H14M5 34H10',ink,5)+line('M5 19H18M10 26H14M5 34H10',gold,2.6),
 stick=line('M0 0V43',ink,6)+line('M0 0V43','#fdbe65',3)+orb(0,27,9,jade,'#129575')+orb(0,13.5,9,milk,'#efc6ab')+orb(0,0,9,pink,'#eb376a'),
 die=(top,front,side)=>p('M-22 -13 L0 -24 22 -13 22 12 0 24 -22 12Z',front)+p('M0 -2 L22 -13 22 12 0 24Z',side)+p('M-22 -13 L0 -24 22 -13 0 -2Z',top)+
 g('scale(1 .55)',dot(0,-23,6,front===gold?ruby:red))+g('skewY(26)',dot(-16,0,3,ink)+dot(-6,11,3,ink))+g('skewY(-26)',dot(6,0,2.8)+dot(11,5,2.8)+dot(16,10,2.8)),
 cube=die(milk,'#e9edff','#678bea'), rubyCube=die('#fff7f3','#ff8293','#cb2749'),
 tag=(f)=>p('M14 17 L25 7H39L50 17V54Q50 58 46 58H18Q14 58 14 54Z',f)+line('M19 24V53H45V24M21 18L27 12H37L43 18',milk,2)+c(32,16,4,gold)+line('M32 16Q25 1 36 3Q42 4 39 8',ink,3),
 bolt=flash(47,16,1),
 rocket=(f,b)=>rot(39,p('M25 40 Q14 51 32 62 Q50 51 39 40Z',sun)+color('M32 57Q24 50 32 43Q40 50 32 57',milk)+p('M24 28L14 39V48L25 43H39L50 48V39L40 28Z',b)+p('M22 19H42V43H22Z',f)+p('M32 2Q21 10 18 22H46Q43 10 32 2Z',gold)+line('M24 39H40',milk,3)+c(32,30,5,sky,ink,2.6)+dot(31,29,2)+line('M28 14L31 10',milk,3)),
 magnet=rot(36,p('M8 11H23V34A9 9 0 0 0 41 34V11H56V34A24 24 0 0 1 8 34Z',red)+p('M8 22V11H23V22ZM41 11H56V22H41Z',sky)+line('M13 28V34Q13 46 25 51',milk,3))+flash(45,15,.8)+glint(7,40,.7),
 drum=rot(-21,p('M14 18H54L59 25V47L53 54H14Z',red)+line('M42 24L51 49 56 24M48 23L55 39',gold,2)+g('translate(25 36) scale(.97 1)',c(0,0,22,ruby)+c(0,0,18,'#ffe8a0')+times(3,i=>g('rotate('+i*120+')',color('M0 -6 C-3 -4 -10 -10 -3 -14 Q7 -16 12 -7Q6 -11 0 -6',ink)))+dot(0,0,4,ink)))+bolt;
const icons={
 dash:streak+place(47,15,1.09,stick,42)+glint(52,35,.75),
 dash3:place(11,22,.87,stick,-26)+place(53,22,.87,stick,26)+place(32,11,1,stick)+star(32,48,.76),
 nor:p('M10 27L4 7 23 17Q32 13 41 17L60 7 54 27 56 40 44 55 32 60 20 55 8 40Z',violet)+p('M14 23L6 5 23 18M50 23L58 5 41 18',gold)+p('M13 30L29 35Q23 46 13 30ZM51 30L35 35Q41 46 51 30Z',gold)+p('M21 46Q32 50 43 46L39 54 32 50 25 54Z',milk,ink,2)+color('M32 18L37 23 32 30 27 23Z',milk),
 w2:place(43,22,.84,rubyCube,9)+place(22,41,.88,cube,-8)+glint(12,13),
 w3:place(32,18,.71,die(milk,gold,sun))+place(46,41,.75,rubyCube,6)+place(18,42,.75,cube,-6),
 gold:place(31,34,1.09,die('#fff190',gold,sun),-7)+glint(48,12,1.2)+glint(9,41,.85),
 aim:c(28,36,25,red)+c(28,36,18,milk,ink,2)+c(28,36,12,red,ink,2)+dot(28,36,5)+line('M28 36L55 9',ink,6)+line('M28 36L55 9',gold,3)+p('M43 21L45 10 56 3 55 10 62 11 53 21Z',sky),
 swp:rot(12,tag(blue))+p('M8 22H37V14L53 28 37 40V33H8Z',jade)+p('M56 39H27V32L11 45 27 58V51H56Z',gold),
 box:rot(-9,p('M5 12L23 6 41 14 59 9V52L41 58 23 50 5 56Z','#ffdc87')+color('M23 8L41 16V56L23 49Z','#fff2bb')+color('M7 29L15 34 20 31 29 42 23 49 7 54Z',jade)+line('M12 45L16 41M22 37L26 35M32 35L35 37M41 36L44 32',ink,3)+line('M39 18L52 29M51 17L40 30',ruby,5)+c(14,19,5,sky,ink,2)),
 trp:rot(-10,tag(red))+p('M21 18H43L54 29V43L43 54H21L10 43V29Z',ruby)+p('M15 31H49V41H15Z',milk),
 dul:p('M7 24L31 7 57 24V53H7Z',gold)+p('M10 5L20 9 48 38 41 45 11 15ZM54 5L44 9 16 38 23 45 53 15Z',sky)+p('M5 25L32 41 59 25V56H5Z',milk)+line('M7 54L26 38M57 54L38 38',ink,2)+c(32,39,9,red)+star(32,39,.53),
 crw:rot(-13,p('M9 30Q14 10 32 11Q49 12 51 34L59 42 46 44Q42 56 27 54Q8 52 9 30Z','#514984')+p('M7 28L17 31 14 43 3 41Z',gold)+p('M37 27L61 36 39 40Z',gold)+c(31,24,6,milk)+dot(33,24,3,ink)+c(23,41,7,sky)+line('M13 20L9 12 21 15',ink,4))+line('M48 16V6L57 9M44 16H47',blue,4),
 omr:rot(9,tag(red)+line('M32 22C6 4 9 37 32 22C55 4 58 37 32 22ZM32 22L25 32M32 22L39 32',ink,6)+line('M32 22C6 4 9 37 32 22C55 4 58 37 32 22ZM32 22L25 32M32 22L39 32',gold,3)+star(32,42,.88)),
 net:magnet,jisha:magnet,
 hi:streak+p('M22 27L34 16Q42 30 47 32Q61 32 60 46Q41 57 11 49L9 40Z',red)+p('M10 43Q39 50 59 40L61 48Q41 59 9 50Z',milk)+line('M35 25L30 31M41 30L36 36',milk,3)+p('M20 37Q3 36 3 24L12 26Q5 20 6 11L28 21Q35 30 20 37Z',sky)+star(22,30,.67),
 rkt:rocket(red,blue)+glint(12,25),roket:rocket(red,blue)+p('M5 25V12H18M46 52H59V39','none',ruby,4),
 agn:rot(8,tag(jade))+place(30,35,.63,cube)+p('M7 37C2 13 34 7 49 20L55 13 58 34 36 31 42 25C28 16 14 26 7 37Z',gold),
 bal:line('M30 39C35 51 21 55 30 61M50 33Q47 51 29 53',ink,2.5)+orb(46,22,15,sky,blue)+p('M24 41L19 50H31Z',gold)+orb(23,24,20,pink,ruby)+star(23,26,.8),
 hrn:rot(-24,p('M9 26Q38 28 43 13V49Q38 33 9 37Z',gold)+p('M4 23H11V40H4ZM41 16Q49 -5 55 16V46Q49 67 41 46Z',sun)+line('M21 35Q16 56 32 48Q39 44 32 36',ink,9)+line('M21 35Q16 56 32 48Q39 44 32 36',gold,4)+line('M48 19V43',ruby,4))+glint(56,8,.8),
 thn:drum,kami:drum,
 web:p('M32 4L52 12 60 32 52 52 32 60 12 52 4 32 12 12Z',violet)+times(8,i=>rot(i*45,line('M32 32V5M32 15L44 20',milk,2.3)))+c(32,32,9,sky)+glint(48,13,.9),
 mir:rot(31,p('M27 34H37L39 57Q32 63 25 57Z',red)+c(32,24,21,gold)+c(32,24,16,sky)+color('M17 23L25 11Q32 8 37 11L21 33ZM24 36L43 16 45 20 29 38Z',milk)+c(32,46,4,violet,ink,2))+glint(55,18),
 ham:rot(37,p('M27 22H37V59H27Z',sun)+p('M12 11H52V38H12Z',pink)+p('M6 9H16V40H6ZM48 9H58V40H48Z',gold)+p('M20 21L19 12 28 17H36L45 12 44 21Q49 37 32 37Q15 37 20 21Z','#ffa6bd')+dot(26,23,2,ink)+dot(38,23,2,ink)+p('M28 26H36Q42 32 36 33H28Q22 32 28 26Z',red,ink,1.8))+glint(12,26),
 bag:p('M21 20L14 8 25 11 32 3 40 11 52 7 44 21Q68 43 50 56Q33 63 14 56Q-4 43 21 20Z',red)+color('M11 43Q31 61 54 40Q54 61 22 56Q12 53 11 43',ruby)+line('M20 20H44',ink,8)+line('M20 20H44',gold,4)+c(32,39,14,milk)+star(32,38,.95)+glint(53,18),
 cmp:c(32,10,7,gold)+c(32,36,25,gold)+c(32,36,20,'#204077')+times(4,i=>g('rotate('+i*90+' 32 36)',line('M32 18V22',milk,2.2)))+p('M47 20L36 40 28 32Z',red)+p('M17 52L36 40 28 32Z',sky)+dot(32,36,3)+glint(12,17),
 pch:c(18,15,10,gold)+c(38,12,10,gold)+p('M16 22H48Q69 52 46 57H18Q-5 52 16 22Z',violet)+line('M10 33Q11 20 32 20Q53 20 54 33',ink,9)+line('M10 33Q11 20 32 20Q53 20 54 33',gold,4)+c(27,18,5,gold)+c(37,18,5,gold)+c(32,41,10,gold)+p('M29 38H35V44H29Z',sun,ink,2),
 kuji:p('M19 38H35L42 54H60V60H4V54H12Z',red)+p('M18 5H36L49 18V36L36 49H18L5 36V18Z',sun)+c(27,27,17,gold)+line('M27 27L42 27',ink,7)+c(27,27,5,red)+c(43,27,5,sky)+orb(54,48,6,red,ruby),
 big:p('M21 21V11Q32 2 43 11V21Z',gold)+p('M9 21Q32 8 55 21L60 53Q32 62 4 53Z','#bf523e')+p('M8 19H56V33Q32 44 8 33Z',sun)+p('M13 31H21V54H13ZM43 31H51V54H43Z',gold)+star(32,36,.92),
 suika:rot(-17,p('M3 18Q3 61 32 61Q61 61 61 18Z',jade)+line('M13 29L19 48M31 31V59M50 29L45 48','#107554',5)+p('M5 15Q32 34 59 15L61 20Q35 62 3 20Z',milk)+p('M4 13Q15 22 24 15Q34 24 44 14Q52 20 60 13V20Q31 50 4 20Z',red,ink,2)+dot(18,23,2,ink)+dot(32,28,2,ink)+dot(46,22,2,ink)),
 temari:rot(24,c(32,32,27,red)+p('M32 5Q9 32 32 59Q55 32 32 5Z',violet,gold,3)+p('M5 32Q32 11 59 32Q32 53 5 32Z',jade,milk,3)+c(32,32,12,red)+star(32,32,.94)+line('M12 23Q14 16 21 13',milk,3))+glint(51,12),
 bomb:line('M39 24Q39 6 52 13',ink,7)+line('M39 24Q39 6 52 13',sun,3)+p('M31 13L45 18 41 30 27 25Z',gold)+c(27,39,21,'#383660')+line('M12 36Q13 29 20 26','#9baafc',4)+flash(31,41,.83)+star(52,12,.98),
 tate:rot(16,line('M32 19V53Q32 64 22 56',ink,7)+line('M32 19V53Q32 64 22 56',gold,3)+p('M3 34Q6 15 32 8Q58 15 61 34Q53 29 46 36Q39 30 32 37Q25 30 18 36Q11 29 3 34Z',red)+p('M18 34Q21 17 32 8Q43 17 46 34Q39 30 32 37Q25 30 18 34Z',milk)+line('M32 6V35',ink,3)+c(32,8,4,gold))+glint(11,39,.9),
 happi:p('M21 7H43L61 17 55 36 46 33 48 57H16L18 33 9 36 3 17Z',blue)+p('M5 24L19 30 16 37 4 33ZM59 24L45 30 48 37 60 33ZM16 47H48V56H16Z',jade)+p('M20 8H44L39 17H25Z',ruby)+star(32,31,1.26)+glint(53,12,.9)
};
const family={};
for (const [t,keys] of Object.entries({run:'dash dash3 hi gold w2 w3 aim agn',guard:'omr mir tate happi',trick:'nor trp dul web bal suika bomb temari',bolt:'rkt roket thn kami crw net jisha hrn swp',find:'box pch cmp ham bag kuji big'}))
  for(const key of keys.split(' ')) family[key]=t;
function art(key){
 return '<svg xmlns="http://www.w3.org/2000/svg" class="prize pr-'+family[key]+'" viewBox="0 0 64 64" width="64" height="64" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+icons[key]+'</svg>';
}
for(const src of [SG.ITEM, SG.GOOD, KT.IT]) for(const key in src) if(icons[key]) src[key].e=art(key);
const P = TW.Prizes = { art };
/* 効果時間は自分のカートの値から取る。通信相手のスナップショットには秒数がない。 */
const book={
 dash:['一気に加速','直線で使うと一気に加速。芝生の上も減速せず走れる。'],
 dash3:['連続ダッシュ','1回押すたびに1本消費。カーブの出口で1本ずつ使おう。'],
 suika:['後ろに置く','後ろに置いて相手をすべらせる。上を押しながら使うと前に置ける。'],
 temari:['前に飛ばす','壁ではね返る手まりを発射。下を押しながら使うと後ろに飛ぶ。'],
 roket:['前の相手を追う','前を走る相手を追いかける。追われる側には警告が出る。'],
 bomb:['前に投げる','爆発して周りを巻き込む。下を押しながら使うと後ろに置ける。'],
 tate:['1回ガード','攻撃を1回防ぐ。攻撃を受けなくても12秒で閉じる。'],
 jisha:['スピードアップ','3.6秒間、スピードが上がる。'],
 happi:['無敵で加速','6.5秒間、無敵で加速。相手のアイテムを気にせず突き進もう。'],
 kami:['前の相手を縮小','自分より前の相手を小さくしてスピードを落とす。']
};
const kart=TW.GAMES.kart;
kart.helpL=TW.Art.icon('book')+' アイテム図鑑';
kart.help=()=>TW.App.modal('<span class="awn" style="--c1:#ed4852;--c2:#ffcc46"></span><button class="x" aria-label="閉じる">✕</button>'+
 '<div class="in pr-book"><h3>カートの道具箱</h3><p>「？」の箱で手に入るよ。絵が止まったら、Bボタンか Kキーで使おう。</p><ul>'+
 Object.entries(book).map(([k,a])=>'<li><i>'+KT.IT[k].e+'</i><span><b>'+KT.IT[k].n+'</b>'+a[1]+'</span></li>').join('')+'</ul></div>', 'wide');
const effects=[['tate','tate',12],['star','happi',6.5],['mg','jisha',3.6],['bo','dash',1.35]];
P.kartHud=(g,f)=>{
 const slot=g.uS, own=g.isMe(f.s), spin=f.rl>0, ids=KT.K.IK;
 const k=spin?ids[Math.floor(R.t*14)%ids.length]:f.it?.k, q=KT.IT[k], count=(!spin&&f.it?.n)||0;
 const code=[k,count,spin,own,g.itm].join('/');
 if(g.lbl!==code){
   g.lbl=code;
   slot.style.display=g.itm?'':'none';
   slot.className='ks'+(spin?' on rl':q?' on ready':'');
   const badge=q?q.e:'', num=!spin&&k==='dash3'?'<i class="pr-num">×'+count+'</i>':'';
   slot.innerHTML='<span>'+badge+'</span>'+num+(q?'<em>'+(spin?'抽選中':q.n+'<small>'+book[k][0]+'</small>')+'</em>':'');
   if(g.bb){
     const show=own&&!!q&&g.itm;
     g.bb.innerHTML=show?badge+num:g.b0;
     g.bb.parentNode.classList.toggle('kti',show);
     if(show)g.bb.setAttribute('aria-label',spin?'抽選中':q.n+(count>1?' 残り'+count+'回':''));
     else g.bb.removeAttribute('aria-label');
   }
 }
 if(!g.power){g.power=document.createElement('div');g.power.className='pr-power';slot.after(g.power)}
 if(!(f.bo>0))g.boMax=0;
 const active=own&&!f.fn?effects.filter(([v])=>f[v]>0):[];
 const id=active.map(x=>x[0]).join('/');
 if(g.powerKey!==id){
   g.powerKey=id;
   g.power.innerHTML=active.map(([,key])=>'<span>'+KT.IT[key].e+'<i></i></span>').join('');
 }
 active.forEach(([v,,max],i)=>{
   const el=g.power.children[i].lastChild;
   if(v==='bo')g.boMax=Math.max(g.boMax||0,f.bo);
   const pct=Math.min(1,f[v]/(v==='bo'?g.boMax:max)).toFixed(2);
   if(el._pct!==pct){el.style.transform='scaleX('+pct+')';el._pct=pct;}
 });
};
/* コース上の立体の道具。ここでは描画のみ行い、判定や乱数列を変えない。 */
const at=R.at, pi=Math.PI, tau=pi*2, pair=[-1,1], lamp={e:.53,ns:true}, metal={g:1,e:.23,ns:true};
function star3(x,y,z,size,col,angle=0) {
 R.save();R.move(x,y,z);R.ry(angle);R.rx(pi/2);at('star',0,0,0,size,size*.19,size,col,lamp);R.restore();
}
function lantern(x,y,z,size,tint){
 R.save();R.move(x,y,z);R.scl(size);
 at('rcyl',0,-.57,0,.48,1.14,.48,tint,{p:18,c2:R.mix(tint,milk,.56),s:6,e:.43});
 for(const i of pair){
   at('cyls',0,i*.56-.08,0,.35,.16,.35,ink);
   at('cyls',0,i*.47-.05,0,.48,.1,.48,gold,metal);
 }
 at('cyls',0,-.96,0,.07,.34,.07,red);
 star3(0,.02,.49,.31,milk);star3(0,.02,-.49,.31,milk,pi);
 R.restore();
}
/* 回る箱の縁と台座。遠い列は軽いモデルに切り替える。 */
const colors=['#ff4367','#3778f0','#f08a23','#2bc687'];
P.pickup=(b,k,rise,near)=>{
 if(rise<=.01)return;
 const col=colors[k%4],t=R.t,y=1.07+Math.sin(t*2.8+k)*.1;
 R.save();R.move(b.x,b.y+.05,b.z);R.scl(rise);
 at('disc',0,0,0,.79,1,.79,ink,{ns:true,a:.44});
 at('ring',0,.025,0,.82,1,.82,col,lamp);
 R.move(0,y,0);R.ry(t*1.34+k);R.rz(.07*Math.sin(t*2.8+k));
 at('rbox',0,0,0,1.22,1.21,1.22,col,{g:.65,e:.27});
 for(const sign of pair)at('rbox',0,.515*sign,0,1.27,.143,1.27,gold,metal);
 if(near){
   for(const x of pair)for(const z of pair)at('box',.568*x,0,.568*z,.088,.96,.088,milk,metal);
   at('rbox',0,.61,0,.2,.05,1.16,gold,metal);
   at('rbox',0,.61,0,1.16,.05,.2,gold,metal);
   for(const s of pair){
     R.save();R.move(s*.18,.72,0);R.rz(s*.4);R.rx(pi/2);at('torul',0,0,0,.2,.48,.128,gold,metal);R.restore();
   }
   const pt=R.tp(.8,.7+Math.sin(t*3)*.2,0);
   R.sprite(...pt,.31,milk,.9,3,t*1.2,1);
 }
 for(let side=0;side<4;side++){
   R.save();R.ry(side*pi/2);R.move(0,0,.621);
   R.decal(R.label('?',{c:'#fffdeb',o:'#291948',w:128,h:128,fs:102}),1.02,1.02);R.restore();
 }
 R.restore();
};
/* 荷物の紅白の帯、ふたの水引、開く直前の光 */
P.gift=(v,y,k,el,spin=.7+el*2.8)=>{
 const open=TW.U.smooth(.61,.84,el);
 R.save();R.move(v.x,y,v.z);R.ry(spin);R.scl(k);
 at('rbox',0,0,0,.92,.76,.92,ruby,{g:.45});
 at('rbox',0,0,0,.96,.79,.19,gold,metal);at('rbox',0,0,0,.19,.79,.96,gold,metal);
 R.move(0,.35+.47*open,0);R.rz(open*.34);
 at('rbox',0,0,0,1.02,.2,1.02,red);at('rbox',0,-.085,0,1.04,.065,1.04,gold,metal);
 for(const i of pair){
   R.save();R.move(.19*i,.23,0);R.rz(i*.43);R.rx(pi/2);at('torul',0,0,0,.185,.52,.11,milk,metal);R.restore();
 }
 at('sphl',0,.16,0,.13,.12,.13,gold,metal);
 if(open>0)R.glowL(0,-.16,0,.83+1.78*open,'#fff39e',open*.85);
 R.restore();
};
P.marker=n=>{
 const t=R.t+n.i*.3, y=n.y+.79+.08*Math.sin(t*2.8);
 at('disc',n.x,n.y+.209,n.z,.55,1,.55,'#2963a3',{a:.7,ns:true});
 at('ringt',n.x,n.y+.215,n.z,.86,1,.86,milk,lamp);
 P.gift(n,y,.92,0,t*.8);
 R.sprite(n.x+.59*Math.cos(t*2),y+.39,n.z+.56*Math.sin(t*2),.28,milk,.85,3,t,1);
};
P.finish=(T)=>{
 const i=2, pos=T.at(i,0);
 R.save();R.move(...pos);R.ry(Math.atan2(T.fx[i],T.fz[i]));
 for (const s of pair){
   R.save();R.move(0,5.7,.3*s);if(s<0)R.ry(pi);
   R.move(0,-.16,0);R.decal(R.label(s<0?'スタート':'ぶっとびカート',{c:s<0?ruby:blue,o:milk,w:s<0?512:768,h:128,fs:99}),s<0?5.4:8.35,1.0);R.restore();
 }
 R.restore();
};
P.gate=(w,y,col,isKart)=>{
 const z=isKart?-.16:.2;
 for(const s of pair){
   const x=s*w;
   for(const h of [.21,.82,y-.76]){
     at('rcyl',x,h,0,.47,.19,.47,ink);
     at('cyll',x,h+.19,0,.48,.09,.48,gold,metal);
   }
   at('rbox',x+s*.64,3.6,0,1.43,.17,.18,ink);
   lantern(x+s*1.16,2.76,0,1.15,col);
   at('sphl',x+s*1.39,3.6,0,.17,.17,.17,gold,metal);
   if(isKart){
     for(let j=0;j<3;j++)for(let h=0;h<2;h++)at('box',s*(w-.67-j*.5),y+.24-h*.48,0,.5,.48,.61,(j+h)%2?ink:milk,lamp);
   }else{
     at('rbox',x,1.79,0,.67,1.3,.67,ink);
     for(let j=0;j<2;j++)for(const f of pair){
       R.save();R.move(x+f*.114,1.52+.43*j,.346);R.rz(-f*.66);at('box',0,0,0,.37,.14,.05,milk,lamp);R.restore();
     }
   }
 }
 at('rbox',0,y+(isKart ? .94 : .66),0,w*2+1.4,.2,.75,ink);
 at('rbox',0,y-(isKart ? .84 : .56),0,w*2+.86,.115,.61,gold,metal);
 for(let x=-Math.floor(w);x<=Math.floor(w);x++)
   at('sphs',x,y+(isKart ? .93 : .64),z*2,.087,.087,.085,milk,lamp);
};
P.checkpoint=(w,z)=>{
 for (const s of pair){
   const x=s*(w+.14);
   at('cyls',x,0,z,.13,2.65,.13,ink);
   at('sphl',x,2.68,z,.2,.2,.2,gold,metal);
   at('rbox',x+s*.49,1.92,z,.96,1.13,.11,'#0c937d');
   at('box',x+s*.49,2.45,z,1,.11,.15,gold);
   star3(x+s*.49,1.93,z+.08,.39,milk);
 }
 for(let i=0;i<12;i++)at('box',-w+(i+.5)*w/6,.022,z,w/6,.02,.28,i%2?'#13b693':milk,lamp);
};
/* 近距離だけ細かな傘骨、尾灯、火花を描く。 */
P.effects=(a,near,t)=>{
 if(near){
   at('rbox',0,.728,-1.132,.94,.1,.034,ink);
   for(const s of pair){
     at('rbox',.54*s,.725,-1.132,.21,.098,.044,'#fff0af',lamp);
     at('rbox',s*.695,.72,-1.034,.065,.32,.29,milk,metal);
     R.save();R.move(.34*s,.62,-1.194);R.rx(-pi/2);
     at('cyll',0,-.04,0,.126,.115,.126,'#423856',metal);at('torul',0,.08,0,.11,.2,.11,'#b4bedc',metal);R.restore();
   }
   if(a.bo>0){
     for(const s of pair)for(let j=0;j<3;j++){
       const f=(t*3.3+j*.33)%1, x=s*(.64+f*.25);
       at('rbox',x,.31+j*.085,-1.06-f*1.94,.044,.045,.79-f*.4,j===1?milk:gold,{ns:true,e:.72,a:.87*(1-f)});
     }
   }
 }
 if(a.tate>0){
   R.save();R.move(0,2.32,-.11);R.ry(t*1.48);
   at('cone',0,0,0,1.13,.44,1.13,'#ef2541',{p:13,c2:'#fff1d6',s:6,a:.88,e:.1});
   at('cyls',0,-.56,0,.039,1.08,.039,'#744634');
   at('sphl',0,.48,0,.09,.09,.09,gold,metal);
   if(near){
     at('torust',0,.012,0,1.105,.2,1.105,gold,metal);
     for(let i=0;i<12;i++){
       const a=tau*i/12,x=Math.sin(a)*1.13,z=Math.cos(a)*1.13;
       R.limb(0,.46,0,x,.007,z,.016,ink,lamp,'cyls');
       at('sphs',x,0,z,.044,.044,.044,gold,metal);
     }
   }R.restore();
 }
 if(!near)return;
 if(a.mg>0)for(const s of pair){
   const f=(t*1.55+(s+1)*.25)%1;
   R.save();R.move(0,.8,.5-f*1.4);R.rx(pi/2);at('torul',0,0,0,1.37-f*.4,.27,1.16-f*.5,s>0?sky:red,{e:.6,ns:true,a:.65*(1-f)});R.restore();
 }
 if(a.star>0)for(let i=0;i<4;i++){
   const u=t*3+i*pi/2;
   star3(1.16*Math.cos(u),.97+.42*Math.sin(u*2+t),1.08*Math.sin(u),.215,i%2?milk:gold,pi+t*.6);
 }
};
P.ball=()=>{
 at('sph',0,0,0,.56,.56,.56,'#e82c5b',{p:13,c2:'#9d49dc',s:6,g:.62});
 for(let i=0;i<3;i++){
   R.save();R.rz(i*pi/3);at('torul',0,0,0,.56,.42,.56,i===1?milk:gold,metal);R.restore();
 }
 R.save();R.rx(pi/2);at('torul',0,0,0,.56,.56,.56,jade,lamp);R.restore();
 for (const s of pair)star3(0,0,s*.56,.23,gold);
};
})(window.TW);
