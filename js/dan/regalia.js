/* ボスの紋章と宝物。描画だけを担当し、移動・当たり判定・通信には触れない */
(() => {
'use strict';
const {Dan:D,R}=window.TW, {sin:S,cos:C,PI}=Math, at=R.at;
const gold='#ffc245', sun='#fff1ac', ink='#302149', ice='#7ae8ff', hot='#ff4b30';
const mat={r:.1,g:.8,e:.22}, lit={r:0,e:.83,ns:true}, sides=[-1,1];
function frame(x,y,z,angle,f,rx=0){
  R.save(); R.move(x,y,z); if(angle) R.rz(angle); if(rx) R.rx(rx); f(); R.restore();
}
function orb(x,y,z,r,c,opt=mat){at('sphs',x,y,z,r,r,r,c,opt)}
function jewel(x,y,z,r,c,shine=lit){
  at('pyr',x,y,z,r,r*1.52,r,c,shine);at('pyr',x,y,z,r,-r*1.3,r,R.mix(c,ink,.33),mat);
}
function hoop(x,y,z,r,c,opt=mat){
  frame(x,y,z,0,()=>at('torul',0,0,0,r,r*.6,r,c,opt),PI/2);
}
function medal(x,y,z,r,c,spin=0){
  frame(x,y,z,spin,()=>{
    hoop(0,0,0,r,gold);orb(0,0,0,r*.81,ink);
    jewel(0,0,r*.68,r*.54,c);
    for(const k of sides)orb(k*r,0,0,r*.15,sun,lit)
  });
}
function spark(x,y,z,r,c){
  frame(x,y,z,0,()=>at('star',0,-.03,0,r,.09,r,c,lit),PI/2);
}
function flame(x,y,z,r,c,t){
  frame(x,y,z,.13*S(t*6+x),()=>{
    at('drop',0,0,0,r,r*1.55,r,c,lit);at('conel',0,-r*.2,r*.68,r*.52,r*1.55,r*.52,sun,lit);
    R.glowL(0,r*.48,0,r*4,c,.4);
  });
}
function fanback(n,reach,height,dy,col,f){
  for(const k of sides) for(let j=0;j<n;j++){
    const a=.3+j*.235, x=k*S(a)*reach;
    frame(x,height+C(a)*dy,-.82,-k*a,()=>f(j,col,k));
  }
}
function decorate(i,o) {
  const {t,w}=o, angry=o.an&&!o.st, p=o.st?0:w, pulse=S(t*2.7+i);
  const c=angry?'#ff632e':D.BT[i].c, glow={r:0,g:.7,ns:true,e:.38+p*.68+o.e};
  const lift=.09*pulse+.23*p;
  switch(i){
    case 0: // 睡蓮と水の玉
      for(const k of sides){
        frame(k*1.47,1.62+lift,-.44,-k*.67,()=>{
          for(let j=-1;j<=1;j++) frame(.33*j,.52,0,-j*.46,()=>{
            at('sphl',0,.25,0,.35,.95,.17,j?'#28976d':'#71d990',mat);
            at('box',0,.15,.15,.048,1.15,.038,'#b8f59c',mat)
          });
          for(let j=-1;j<=1;j++)frame(.16*j,.25,.25,-.72*j,()=>at('sphl',0,.14,0,.16,.36,.13,j?'#ff7fa8':'#ffd3e3',glow));
          orb(0,.18,.4,.16,gold,lit);
        });
        for(let j=0;j<2;j++){let x=k*(1.85+.23*j), y=1.72+j*.67+.15*S(t*3+k+j);
          orb(x,y,.19,.21-j*.06,ice,{e:.45,g:1,a:.6,ns:true});orb(x-.045,y+.07,.33,.05,'#fffaff',lit)}
      }
      break;
    case 1: // 小さなキノコの従者
      for(const k of sides)frame(k*1.73,.54+lift,.68,k*.32,()=>{
        at('rcyll',0,-.35,0,.29,.57,.29,'#fff2cc',mat);
        at('dome',0,.1,0,.56,.59,.55,k<0?'#ff557c':'#69bbff',glow);
        for(const j of sides){orb(j*.14,-.12,.26,.055,ink);orb(j*.19,.42,.39,.085,'#fff6d0')}
        orb(0,.63,.18,.12,gold)
      });break;
    case 2: // 氷山
      fanback(3,2,2.13+lift,1.03,ice,(j,c)=>{
        const h=1.35-j*.22;at('pyr',0,-.75,0,.43,h+.63,.41,'#4193e8',glow);
        at('pyr',0,.12,.03,.3,h-.22,.32,c,lit);jewel(0,h+.15,0,.095,'#ffffff')
      });break;
    case 3: // 日輪
      frame(0,2.66+lift,-1.08,t*.27,()=>{
        hoop(0,0,0,1.8,gold,lit);hoop(0,0,0,1.59,'#c77930');
        for(let j=0;j<12;j++)frame(0,0,0,j*PI/6,()=>jewel(0,1.85,0,j%2?.14:.26,j%2?ice:gold))
      });break;
    case 4: // 鍛冶の炎と金鋲
      for(const k of sides){
        for(let j=0;j<3;j++)flame(k*(1.03+j*.45),2.05+.4*(2-j)+lift,-.95,.41+.17*p,hot,t+j);
        at('sphl',k*1.03,2.28,0,.54,.28,.57,'#44354f',mat);
        at('torul',k*1.03,2.24,0,.51,.57,.54,gold,glow);
        for(const j of sides)at('conel',k*1.09,2.43,j*.25,.135,.38,.135,'#f6dac1',mat);
      } medal(0,1.23,.92,.32,hot);break;
    case 5: // 星宿
      for(let j=0;j<7;j++){const a=(j-3)*.44;let x=S(a)*2.64,y=2.23+C(a)*2.07+lift;
        spark(x,y,-.04,j===3?.41:.22,j%2?gold:sun);if(j<6)R.limb(x,y,-.07,S(a+.44)*2.64,2.23+C(a+.44)*2.07+lift,-.07,.018,'#ffd4ff',lit,'cyls')
      }break;
    case 6: // 笹と結び飾り
      for(const k of sides)frame(k*1.35,2.54+lift,-.7,-k*(.72+p*.18),()=>{
        for(let j=-1;j<=1;j++)frame(j*.3,.47,0,-j*.68,()=>at('sphl',0,.47,0,.24,1,.12,j?'#60af45':'#b9ec5b',mat));
        at('rcyll',0,-.6,0,.18,1.3,.18,'#549444',mat);
        for(const j of sides)at('cyls',0,.27+j*.15,0,.21,.075,.21,gold,mat)
      });medal(0,1.06,1.29,.27,'#74ed7d');break;
    case 7: // 海賊旗
      for(const k of sides)frame(k*1.55,2.18,-.88,-k*(.39+.05*pulse),()=>{
        at('cyll',0,-1,0,.055,2.72,.055,gold,mat);jewel(0,1.8,0,.16,ice);
        at('box',k*.49,1.04,0,1,1.01,.1,ink,mat);
        for(const j of sides)at('box',k*.49,1.04+j*.45,.07,1,.07,.05,gold,mat);
        hoop(k*.49,1.18,.11,.13,'#ffffea');at('box',k*.49,.94,.1,.07,.35,.07,'#ffffff',lit);
        for(const j of sides)frame(k*.49+j*.13,.85,.11,j*.72,()=>at('box',0,0,0,.32,.08,.08,'#ffffff',lit));
      });break;
    case 8: // 苺とチョコの扇
      for(const k of sides){
        frame(k*1.27,2.28,-.83,-k*.37,()=>{
          at('rcyll',0,0,0,.18,1.87,.18,'#763d34',mat);
          for(let j=0;j<5;j++)at('cyls',0,.25+j*.34,0,.19,.15,.19,'#ffdf9f',mat)
        });
        for(let j=0;j<2;j++)frame(k*(.59+j*.49),1.39-j*.04,1.31-.3*j,k*.24,()=>{
          at('sphl',0,0,0,.21,.26,.2,'#ea2552',{g:.95});at('star',0,.21,0,.22,.04,.22,'#87ca4b');
          for(const a of sides)orb(.08*a,.08,.175,.035,sun)
        })
      }break;
    case 9: // 人魂
      for(const k of sides){for(let j=0;j<3;j++)flame((1.52+j*.42)*k,3.51-.61*j+lift,-.69,.26+.05*S(t*4+j),j%2?'#a472ff':'#53cfed',t);
        at('sphl',k*1.02,2.08,.05,.56,.27,.54,'#433469',mat);
        at('torul',k*1.02,2.04,.05,.51,.53,.54,gold,glow);
        jewel(k*1.03,2.1,.56,.19,'#a584ff')
      }break;
    case 10: // 二つの遊星歯車
      for(const k of sides)frame(k*1.66,3.38+lift,-.93,k*t*.86,()=>{
        hoop(0,0,0,.82,gold);hoop(0,0,0,.43,'#cc7936');
        for(let j=0;j<8;j++)frame(0,0,0,j*PI/4,()=>at('box',0,.78,0,.23,.58,.21,j%2?gold:'#ef913c',mat));
        jewel(0,0,0,.26,ice)
      });break;
    case 11: // 雷雲
      for(const k of sides){frame(k*2.03,2.84+lift,-1,k*.28,()=>{
        for(let j=-1;j<=1;j++)orb(j*.36,0,0,j?.35:.51,j?'#a8d7ef':'#fcffff',glow);
        for(const j of sides)frame(j*.05,-.71+j*.22,0,-.41,()=>at('pyr',0,.06,0,.24,-.8,.24,gold,lit));
      });}break;
    case 12: // 祭り提灯
      for(const k of sides)frame(k*2.06,2.99+lift,-.79,k*.14*pulse,()=>{
        at('sphl',0,0,0,.48,.66,.48,'#ea3e30',glow);
        for(const j of sides){at('cyls',0,j*.58-.08,0,.32,.16,.32,ink,mat);at('torul',0,j*.29,0,.45,.4,.45,gold,glow)}
        at('cyls',0,-1.1,0,.1,.53,.1,gold,mat);spark(0,0,.48,.24,sun)
      });break;
    case 13: // 五線のアーチ
      for(const k of sides)for(let j=0;j<4;j++)frame(k*(1.13+.38*j),2.8-j*.32+lift,-.88,-k*.29,()=>{
        at('rbox',0,0,0,.31,1.55-.16*j,.25,'#f7efff',mat);
        at('box',-.095,-.12,.16,.15,.88-.12*j,.13,ink,mat);
        at('box',0,-.76+.08*j,0,.33,.1,.28,'#e991ff',lit)
      });break;
    case 14: // 飛び出すおもちゃ
      for(const k of sides)for(let j=0;j<3;j++)frame(k*(1.49+.39*j),3.83-.58*j+.22*S(t*3+j),-.28,t+k+j,()=>{
        if(j===1)spark(0,0,0,.4,gold);
        else {at('rbox',0,0,0,.43,.43,.43,k<0?'#309cea':'#ef4662',mat);orb(0,0,.19,.13,sun,lit)}
      });break;
    case 15: // 化石の肩当てとトゲ
      for(const k of sides)frame(k*.92,2.11,-.08,-k*.45,()=>{
        at('sphl',0,0,0,.64,.43,.69,'#4b3c56',mat);at('torul',0,0,0,.61,.76,.68,gold,mat);
        for(let j=-1;j<=1;j++)frame(0,.22,j*.35,-k*.26,()=>at('conel',0,0,0,.17,j?.52:.77,.17,'#fff1bf',mat));
        jewel(0,0,.69,.17,hot)
      });break;
    case 16: // 炎の裁き
      for(const k of sides)for(let j=0;j<3;j++){
        const x=k*(1.15+.45*j), y=3.67-j*.72+lift;
        flame(x,y,-.81,.38,hot,t+j);hoop(x,y,-.79,.4,gold)
      }medal(0,1.48,1.22,.29,hot);break;
    case 17: // 黒曜石の翼
      for(const k of sides)frame(k*1.1,2.47,-.84,-k*(.24+p*.28+.08*pulse),()=>{
        for(let j=0;j<4;j++)frame(k*.36*j,.45-j*.28,0,-k*(.15+j*.22),()=>{
          at('pyr',0,-.62,0,.46,2.54-.16*j,.34,'#271842',mat);
          at('pyr',0,-.61,0,.28,2.05-.17*j,.37,'#793bc6',glow);
          jewel(0,1.85-.16*j,0,.15,'#ff62d9')
        });
      });break;
  }
  if(!o.st&&(angry||p>.24)){
    const r=1.86+.28*p;
    for(let j=0;j<5;j++){
      const a=t*1.8+j*PI*.4, y=1.65+S(a*2)*.58+.45*p;
      const x=S(a)*r,z=C(a)*r;
      jewel(x,y,z,.065+.037*p,c,glow);R.glowL(x,y,z,.62,c,.5)
    }
  }
}
D.BM.forEach((base,i)=>{D.BM[i]=o=>{R.save();base(o);R.restore();decorate(i,o)}});
D.lootMark=(d,t,c)=>{
  const n=d.it.r;if(n<1)return;
  const r=.33+n*.055;
  at('torul',d.x,.053,d.z,r,.18,r,c,lit);
  if(n>=3)for(let i=0;i<n;i++){
    const a=i*2*PI/n+t*1.9;
    jewel(d.x+S(a)*r,.21+S(a*2+t)*.08,d.z+C(a)*r,.064,n===4?sun:c)
  }
};
D.relic=o=>{
  const [k,c,b]=D.UQ[o.u].lk;
  if(o.k==='a'){
    at('bodyl',0,-.33,0,.32,.59,.24,c,mat);
    for(const s of sides){at('sphs',s*.29,.14,0,.18,.14,.22,b||gold,mat);at('torul',s*.29,.11,0,.16,.2,.2,gold,mat)}
    at('box',0,-.18,.185,.5,.07,.1,ink,mat);medal(0,.017,.22,.115,b||sun);
  }else{
    hoop(0,.205,0,.145,gold);medal(0,-.07,0,.25,c);jewel(0,-.42,0,.095,b||c);
    jewel(0,-.07,-.19,.14,c)
  }
};
})();
