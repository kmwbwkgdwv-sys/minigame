/* 宝物の絵。図鑑・装備・取得通知で同じ紋章を使う。 */
(() => {
'use strict';
const D=window.TW.Dan, cache=new Map();
const ink='#281d44',cream='#fff5d2',white='#fff',red='#ee4359',gold='#ffc13b',mint='#60e9b3',blue='#529ce9',pink='#ff86b1';
const p=(d,f,s='none',w=1.45)=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>',
  l=(d,s,w=1.8)=>p(d,'none',s,w),
  dot=(x,y,r,c,s='none',w=1.6)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>',
  g=(tr,v)=>'<g transform="'+tr+'">'+v+'</g>',at=(x,y,k,v)=>g('translate('+x+' '+y+') scale('+k+')',v),
  nset=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''),
  radial=(n,v,x=24,y=24)=>nset(n,i=>g('rotate('+(360*i/n)+' '+x+' '+y+')',v)),
  pair=v=>v+g('translate(48 0) scale(-1 1)',v),
  star=(x,y,r,c)=>at(x,y,r/10,p('M0-10 3-3 10-2 5 3 6 9 0 6-6 9-5 3-10-2-3-3Z',c)),
  gem=(x,y,k,c)=>at(x,y,k,p('M0-7 6 0 0 7-6 0Z',c,ink)+p('M0-7 0 0-6 0Z',white)+p('M0 7 0 0 6 0Z','#23144a66')),
  gleam=(x,y,k=1)=>at(x,y,k,p('M0-4 1-1 3 0 1 1 0 4-1 1-3 0-1-1Z',white)),
  shine=(x,y)=>l('M'+x+' '+y+'q1 -4 5 -5',white,2.2),
  shade=c=>'#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*.57+14).toString(16).padStart(2,'0')).join(''),
  jewel=(x,y,r,c)=>dot(x,y,r,shade(c),ink)+dot(x,y-r*.18,r*.81,c)+dot(x-r*.24,y-r*.44,r*.2,white),
  ring=(x,y,r,c,w=2.4)=>dot(x,y,r,'none',c,w);
function charm(id,a,b,c){
  const look=dot(19,26,1.7,ink)+dot(29,26,1.7,ink)+l('M22 29 Q24 32 26 29',ink,1.25);
  switch(id){
    case 0:return p('M5 32Q5 19 17 16L23 6Q26 11 33 14Q43 18 43 32Q42 41 24 41T5 32Z',a,ink,2)+p('M6 33Q25 40 42 29Q40 41 24 41Q8 41 6 33',b)+shine(13,24)+look;
    case 8:return l('M18 44Q27 37 24 22',mint,3)+radial(4,p('M24 24C3 15 15-2 24 8C34-2 45 15 24 24Z',a,b)+p('M24 24V8C15-2 3 15 24 24',mint))+jewel(24,24,4,gold);
    case 11:return pair(p('M21 42 6 33 4 15 14 11 21 20Z',a,blue)+p('M6 33 14 18 4 15Z',white))+gem(24,23,2.95,a)+gleam(37,11);
    case 19:return p('M16 44C40 42 47 16 33 8C13-3-1 18 10 29Q17 35 26 29Q26 36 16 44Z',a,ink,2)+dot(21,18,5,ink,cream)+shine(11,16)+l('M28 36Q36 30 37 19',b,3);
    case 23:return p('M24 45C6 43 1 29 11 16L16 24Q24 18 20 3Q34 9 33 23L38 17C48 29 41 43 24 45',red,ink)+p('M24 43Q8 39 16 26L21 30 26 14Q40 35 29 42Z',gold)+gem(25,34,.93,cream);
    case 29:return ring(24,10,6,red,4)+jewel(24,27,16,a)+l('M8 25H40',cream,3)+dot(24,32,3,ink)+l('M24 32V43',ink,2.7)+pair(l('M22 11Q6-1 6 10T22 11',red,3));
    case 30:return p('M12 4Q24 9 36 4L31 15Q46 33 38 39T8 37Q5 28 17 15Z',a,ink,2)+l('M13 16L34 13M17 15L7 23',red,3)+p('M10 29 24 37 39 26 36 38 24 42 11 39Z',b)+jewel(24,28,9,gold)+p('M21 25H27V31H21Z',b);
    case 35:return nset(4,i=>at(11+i*8,24,1,l('M0 0Q6 5 0 10T1 19',i%2?a:pink,3)))+p('M5 28Q4 6 24 6T43 28Q38 34 33 29Q24 36 15 29Q10 34 5 28Z',a,ink,2)+shine(13,17)+p('M25 10 17 22H24L21 29 32 17H25Z',gold,cream);
    case 40:return p('M5 36 11 15Q24 8 37 15L43 36Q40 45 24 44T5 36Z',a,ink,2)+p('M10 18Q7 10 24 10T38 19Q36 29 31 20Q26 17 23 22T15 19Z','#b05739')+jewel(25,9,5,red)+look;
    case 45:case 68:case 87:{
      const book=id===87, test=id===68;
      return g('rotate(11 24 24)',p('M9 4H39V43H9Z',a,ink,2)+l('M13 7V40M16 9H35M16 37H35',book?gold:b,2)+(book?ring(25,23,10,gold)+star(25,23,9,pink)+gem(25,23,.55,mint)+p('M31 35V46L35 42 39 46V35Z',red):test?l('M16 14H31M16 18H35M17 22H26M17 34H34',b)+ring(28,24,10,red)+l('M22 21V27M27 21Q23 25 27 27Q30 25 27 21M33 21Q29 25 33 27Q36 25 33 21',red,1.6):ring(25,22,10,red)+p('M25 10 29 23 25 35 21 23Z',red)+l('M17 22H33',red)));
    }
    case 53:return ring(24,7,5,gold)+jewel(24,27,18,a)+dot(24,27,13,cream,b)+radial(12,dot(24,16,1,ink),24,27)+l('M17 23 24 27 29 19',ink,2.3)+dot(24,27,2,red);
    case 58:return pair(p('M17 41Q1 35 3 12L10 19 8 5 19 14Z',gold,ink))+jewel(24,26,16,a)+radial(3,star(24,19,4,cream),24,26)+gleam(34,18);
    case 73:return p('M7 20H41V43H7Z',a,ink,2)+p('M8 37 40 29V43H8Z',b)+p('M20 19H28V43H20Z',gold)+pair(l('M24 15Q6-3 11 10Q14 14 24 15',gold,4))+g('rotate(-9 24 16)',p('M4 13H44V23H4Z',red,ink,2)+p('M20 14H28V22H20Z',gold))+star(24,31,8,cream);
    case 78:return p('M24 3C12 3-4 44 24 44S36 3 24 3',a,ink,2)+dot(29,16,5,'#83b452')+dot(16,26,6,'#83b452')+dot(30,36,4,'#83b452')+l('M37 24 29 27 32 30 24 32',b)+shine(17,18);
    case 83:return nset(6,i=>at(10+i%3*14,15+Math.floor(i/3)*16,1,jewel(0,0,7,gold)+p('M-2-2H2V2H-2Z',b)))+l('M5 6H43M4 39H44',red,2.6);
    default:return ring(24,10,7,gold)+p('M8 19 17 11H31L40 19V41H8Z',a,ink,2)+l('M11 20H37M11 37H37',gold,2.7)+gem(24,29,1.2,c);
  }
}
function armor(id,a,b,c){
  const animal=[4,14,32,48,60,77].includes(id);
  if(animal){
    const mask=id===60, frog=id===4, fur=id===14||id===32;
    const ears=frog?jewel(13,12,8,a)+dot(13,12,4,ink)+dot(12,11,1.5,white):fur?dot(11,12,8,id===32?ink:a,ink)+dot(11,12,4,id===32?'#574363':pink):p('M6 25 4 4 20 13Z',a,ink,2)+p('M9 19 8 10 16 14Z',mask?red:pink);
    const eyes=mask?p('M9 20 21 24Q18 33 9 20',ink)+l('M11 17 17 19M11 30 16 29',red,2):frog?l('M12 22 16 24',pink,3):(id===32?g('rotate(28 15 23)','<ellipse cx="15" cy="23" rx="5" ry="7" fill="'+ink+'"/>'):'')+dot(16,22,3,id===48?gold:ink)+dot(15,21,1,white);
    return pair(ears)+p('M6 24Q6 11 24 11T42 24Q41 38 24 42Q7 38 6 24',a,ink,2)+p('M6 25Q24 42 42 25Q41 38 24 42Q7 38 6 25',b)+pair(ears)+
      (frog?p('M8 27Q25 32 40 27Q38 37 24 38Q11 37 8 27',cream):dot(24,31,7,cream)+p('M20 28Q24 26 28 28L24 32Z',ink))+l('M19 32Q24 36 29 32',ink,1.5)+pair(eyes)+
      (mask?gem(24,16,.64,red):id===77?pair(p('M11 20 8 2 19 17Z',cream,ink))+p('M20 22 24 11 28 22Z',cream,ink):'');
  }
  const body=p('M15 5Q24 16 33 5L44 12 37 21 39 39 24 45 9 39 11 21 4 12Z',a,ink,2)+p('M24 12 34 7 43 12 36 22 38 39 24 44Z',b);
  switch(id){
    case 7:return p('M9 19Q7 36 24 45Q41 36 39 19',a,ink,2)+l('M24 15Q21 6 30 3',b,4)+p('M5 22C5 2 43 2 43 22Z',b,ink)+l('M11 19 18 10M20 19 26 10M29 19 33 13',a,3)+gem(24,30,1,gold);
    case 15:return body+l('M12 13 34 23 13 31 32 38M17 8 37 17M12 23 31 32',b,6)+l('M12 12 34 22 13 30 32 37M17 7 37 16M12 22 31 31',cream,4.3)+dot(24,21,4,ink)+dot(24,21,2,red);
    case 22:return p('M7 13 24 3 41 13 44 31 24 45 4 31Z',b,gold,2)+radial(6,p('M19 18 24 4 29 18Z',a,gold,1))+gem(24,24,1.45,red);
    case 36:return p('M5 33Q-2 7 27 6T39 36L23 44Z',a,ink,2)+l('M10 34Q4 13 25 12T34 32Q17 42 14 27T29 20Q36 29 22 27',cream,3)+star(35,35,8,gold);
    case 43:return body+p('M6 12Q10 4 24 7Q41 6 42 13Q38 24 31 17Q22 29 17 18Q10 23 6 12',white)+l('M11 30 24 34 36 30',red,4)+jewel(24,11,7,red)+p('M17 4 24 6 32 3 25 10Z',mint);
    case 50:return body+radial(8,p('M21 11H27V20H21Z',gold),24,25)+jewel(24,25,10,b)+ring(24,25,4,gold)+pair(dot(10,14,3,cream));
    case 55:case 80:return body+pair(p('M11 8 2 34 12 38 17 16',a,ink))+l('M15 7 28 24M33 7 18 26',id===80?blue:'#81d6fd',4)+l('M10 28H38',id===80?red:gold,6)+pair(dot(9,30,2,cream))+gem(24,28,.76,gold);
    case 65:case 70:return body+p('M15 4H33V13H15Z',b,gold,2)+l('M24 14V41',ink)+nset(3,i=>pair(dot(19,18+i*8,2.2,gold,ink,1)))+pair(l('M5 12 14 9',gold,4))+(id===70?star(24,9,6,gold):'');
    case 86:return body+pair(p('M16 18 3 13 6 1 13 10 22 13 17 24 5 28Z',b,'#ba93ff'))+l('M10 31 24 40 38 31',c,2)+gem(24,24,1.53,'#f23e8c');
    default:return body+pair(p('M4 12 16 7 20 16 6 21Z',a,ink)+l('M6 17 17 13M12 27 22 30M12 33 22 36',c,2.1))+(id===27?pair(p('M23 19 10 10 8 3 19 10 24 9Z',gold)): '')+gem(24,22,1.08,c);
  }
}
function blade(i,a,b,c){
  const tip=({3:'M9 35Q20 14 45 3Q42 23 15 38Z',12:'M8 34 29 11 29 16 45 2 36 23 35 19 16 38Z',24:'M9 35Q18 9 27 17L25 11 32 14 45 2Q42 20 29 25L37 23 15 38Z',33:'M8 32 37 4 45 3 43 11 15 38Z',44:'M8 34 31 8Q45-2 44 10Q42 22 16 38Z',49:'M10 31Q6 18 18 24L35 7C34-1 47 1 43 9Q47 19 37 15L21 30Q29 41 14 38Z',59:'M9 34 31 7 32 14 45 2 41 18 15 38Z'})[i]||'M8 33 33 8 45 3 40 15 15 39Z';
  let accent=({3:l('M18 26 26 24 27 18 33 18',b),12:gem(31,17,.6,white),24:p('M18 26 25 19 24 24 39 13 24 29Z',gold),33:l('M21 21 28 28M29 13 36 20',b,2.8),44:dot(33,15,4,red)+dot(27,21,2,pink),59:star(29,18,5,gold)})[i]||'';
  return p(tip,a,ink,2)+p('M14 34 41 7 34 19 15 37Z',b)+l('M15 31 35 11',white,1.5)+accent+
    l('M6 42 15 33',ink,8)+l('M6 42 15 33',c,5)+l('M8 37 11 40M11 34 14 37',ink)+p('M5 24 15 30 24 42 16 39 8 31Z',gold,ink)+gem(14,34,.73,a);
}
function weapon(i,k,kind,a,b,c){
  if(D.SX[kind]){
    const s=D.SX[kind](a,b,c);
    return s+({31:gleam(33,12),37:gem(24,24,1.1,c),38:gem(24,19,.73,gold),41:gleam(38,10),42:gleam(16,10),46:gem(24,21,.7,gold),51:gleam(13,12),52:gleam(39,12),54:gem(24,22,.99,red),61:gleam(18,12),62:gleam(34,10),64:star(31,18,6,gold),66:star(26,19,5,gold),67:l('M16 29 34 11',cream,1.45),69:star(24,34,4,gold),71:gleam(24,8),72:gem(32,16,.75,red),75:l('M17 25 34 9',white,2),81:gem(29,29,.57,gold),84:gleam(33,13),88:gem(24,24,1,mint),89:gem(22,25,.8,red)})[i];
  }
  if(k===0)return blade(i,a,b,c);
  const stick=l('M6 42 30 18',ink,7)+l('M6 42 30 18',b,4)+l('M7 37 11 41M11 33 15 37',gold,2.6);
  const mush=p('M20 21H36L32 31H22Z',cream,ink)+p('M10 19Q18-9 38 7Q44 12 44 22Q24 28 10 19',a,ink,2)+dot(20,14,4,white)+dot(34,10,3,white)+dot(36,18,2.5,white)+dot(25,26,1.35,ink)+dot(30,26,1.35,ink);
  if(k===1){
    if(i===21)return stick+p('M9 31 27 4 40 4 45 16 17 38Z',a,ink,2)+nset(3,j=>at(19+j*7,27-j*7,1,p('M-5-2 1-10 3 0 8 3 6 9Z',gold,ink)))+l('M12 27 21 36',gold,3);
    if(i===9)return stick+g('rotate(36 28 17)',mush);
    return stick+p(i===2?'M9 13 18 3 30 3 45 18 40 30 30 34 8 20Z':'M7 14 19 2 45 26 32 38Z',a,ink,2)+p('M8 14 32 29 45 20 32 35 8 20Z',b)+l('M14 12 20 6 29 9',cream,2)+gem(27,18,1,c)
  }
  if(k===2){
    const body=p(({6:'M4 6Q18 0 32 14Q49 30 42 44L34 30 19 16Z',16:'M3 10 13 3 12 10 27 6 41 22 37 33 45 30 42 44 30 35 30 21 15 16Z',34:'M5 5 27 9 38 20 43 44 33 25 24 16Z',47:'M4 5Q17 12 18 2L22 14Q44 12 35 27Q46 28 43 43L30 32 24 21 12 19Z',57:'M4 5 22 10 26 4 34 17 45 23 38 26 43 44 30 30 18 18Z',79:'M4 4 20 7 17 11 34 13 37 30 42 27 44 44 30 33 27 20 11 17Z',85:'M4 4 21 7 25 3 31 15 45 18 40 27 44 44 33 32 31 22 19 18 13 15Z'})[i]||'M4 5Q37 7 43 44L33 32Q26 20 16 15Z',a,ink,2);
    return l('M5 6 7 41 42 43',cream,1.35)+body+l('M10 8 22 13M35 26 40 38',c,2.4)+
      (i===34?l('M16 6 14 13M35 33 42 30',b,3):i===26?star(19,12,6,gold)+star(36,28,5,gold):'')+
      nset(i===6?3:1,j=>g('rotate('+(i===6?j*15-15:0)+' 7 41)',l('M7 41 37 11',cream,1.65)+p('M30 11 44 4 38 18Z',c,ink,1)))+gem(29,18,.88,i===6?gold:c);
  }
  if(k===3){
    if(i===5)return stick+mush;
    if(i===17)return stick+p('M11 17Q28-5 45 17Q26 38 11 17Z',a,ink,2)+jewel(28,17,10,c)+dot(28,17,5,ink)+dot(26,15,2,white);
    return stick+(i===74?pair(dot(19,17,9,pink,ink)):ring(28,17,14,a,5)+dot(18,9,3,mint))+star(28,17,15,c)+jewel(28,17,5,i===74?pink:a)+gleam(38,6)
  }
  if(k===4){
    const spots=({10:6,18:10,25:4,63:6,66:4,82:8})[i]||5;
    const fin=({10:l('M24 4V24M18 8 24 14 30 8',a,3.2),18:p('M19 13 24 2 29 13Z',gold,ink),63:p('M24 23Q8 4 24 3L30 10Q20 8 24 23',a,ink),66:dot(20,13,5,a,ink)+l('M24 14V3L31 7',white,2.1),82:p('M18 16Q19 6 30 2L28 8 34 6 29 16Z',a,red)})[i]||p('M17 23 21 5 35 2 28 9 31 19Z',a,c);
    return radial(spots,fin)+jewel(24,24,i===10?7:12,c)+dot(24,24,4.5,ink,cream);
  }
  const bat=i===1||i===76;
  return p(bat?'M24 44 3 17 13 18 12 7 22 13 25 4 32 13 39 7 38 18 46 15Z':'M24 44 2 18Q24-9 46 18Z',a,ink,2)+
    nset(5,j=>g('rotate('+(j*19-38)+' 24 41)',p('M24 41 21 15 24 10 27 15Z',j%2?b:c)))+
    (i===56?p('M24 3 15 22H24L20 36 34 15H25L30 3Z',gold,ink):i===39?nset(5,j=>dot(j*6.5+11,19,2.3,cream,red,1)):i===20?p('M17 31 13 17 23 22 27 7 33 30Z',gold,red):i===76?p('M23 31 15 18 36 13 28 24Z',cream,ink):i===13?radial(6,l('M24 10V22',white,2),24,22):'')+jewel(24,39,5,gold)
}
D.icon=o=>{
  const u=D.UQ[o.u],id=u?u.i:-1,tier=D.tier(o.l||1),k=o.k==='w'?o.t:o.k;
  const key=u?'u'+id:k+'-'+tier;
  if(!cache.has(key)){
    const [a,b,c]=u?[u.lk[1],shade(u.lk[1]),u.lk[2]||gold]:D.TC[tier];
    const core=k==='a'?armor(id,a,b,c):k==='c'?charm(id,a,b,c):weapon(id,k,u?u.lk[0]:'',a,b,c);
    cache.set(key,'<svg class="relic" aria-hidden="true" viewBox="-1 -1 50 50" stroke-linejoin="round" stroke-linecap="round">'+core+(u?gleam(7,8,.83)+gleam(41,37,.65):'')+'</svg>');
  }
  return cache.get(key);
};
D.portrait=i=>'img/boss/'+String(i).padStart(2,'0')+'.webp';
})();
