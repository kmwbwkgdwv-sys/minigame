/* 縁日のライブステージ。音の時刻と入力は従来どおり play.js で扱う。 */
(() => {
'use strict';
const {R,Oto:O}=window.TW, at=R.at, mix=R.mix, sides=[-1,1], white='#fffcf4', ink='#14132f', gold='#ffd766';
const neon={e:.83,r:0,ns:true}, solid={e:.36,r:0,ns:true}, dim={e:.2,r:0,ns:true};
const box=(x,y,z,w,h,d,c,opts=neon)=>at('box',x,y,z,w,h,d,c,opts);
const key=(x,y,z,w,h,d,c,opts=neon)=>at('rbox',x,y,z,w,h,d,c,opts);
const lane=(S,i)=>O.noteCol(S.co,i);
function diamond(x,y,z,w,d,c,material=neon){
  R.save();R.move(x,y,z);R.scl(w,1,d);R.ry(Math.PI/4);
  box(0,0,0,.707,.013,.707,c,material);R.restore()
}
const normal=O.note;
O.note=(sk,x,z,w,d,c,t,big,hold)=>{
  const y=.06+d*.16;
  if(sk){normal(sk,x,z,w,d,c,t,big);return}
  const base=mix(c,ink,.54), face=mix(c,white,.07);
  key(x,y-d*.09,z,w*.986,d*.56,d*1.13,ink,solid);
  key(x,y,z,w*.94,d*.55,d,c,{e:.39,g:.56,r:0,ns:true});
  key(x,y+d*.29,z,w*.85,d*.086,d*.71,base,solid);
  key(x,y+d*.35,z,w*.81,d*.066,d*.57,face,solid);
  box(x,y+d*.41,z-d*.22,w*.69,.011,d*.088,white);
  const yy=y+d*.42;
  if(hold){
    for(const k of sides){
      diamond(x+k*w*.128,yy,z+.04*d,w*.22,d*.67,base);
      diamond(x+k*w*.128,yy+.013,z+.04*d,w*.146,d*.48,white)
    }
  }else{
    diamond(x,yy,z,w*.26,d*.79,base);
    diamond(x,yy+.011,z,w*.164,d*.56,white)
  }
};
O.runway=(g,pu,t,tail)=>{
  const L=g.L,z=(tail-L)/2,d=L+tail,S=g.src,Q=g.q,bar=Q.P?10:7;
  box(0,-.054,z,4.26,.085,d,ink,dim);
  for(let i=0;i<4;i++){
    const c=lane(S,i);
    box(i-1.5,-.008,z,.988,.014,d,mix('#15132f',c,i%3?.058:.052),solid);
    box(i-1.5,-.001,z,.011,.004,d,mix('#211a44',c,.14),dim)
  }
  for(const k of sides){
    const col=lane(S,k===1?1:0), alt=lane(S,k===1?0:1);
    box(k*2.12,.007,z,.23,.1,d,'#171634',solid);
    box(k*2.018,.035,z,.037,.077,d,col,neon);
    box(k*2.216,.031,z,.033,.06,d,'#8276c2',solid);
    box(k,.002,z,.022,.007,d,'#635683',solid);
    for(let i=0;i<bar;i++){
      const z0=tail-(i+.5)*d/bar,a=.29+.42*pu+.19*Math.cos(t*4+i*1.25);
      box(k*2.118,.067,z0,.128,.022,d/bar*.83,mix('#29204b',i%3===1?alt:col,a),neon)
    }
    box(k*2.121,.076,0,.212,.042,g.nd*1.56,white);
    R.glow(k*2.12,.135,0,.57+pu*.15,col,.29+pu*.19);
  }
  box(0,.002,z,.035,.007,d,'#9284b0',solid);
  // 舞台正面のランプとリズムに合わせて動くメーター
  const z0=Q.cz+Q.sd*.5+.06*Q.u;
  for(const x of Q.P?[0]:[-Q.sx,Q.sx]){
    const n=Q.P?24:12,step=Q.sw*1.89/n;
    box(x,Q.cy*.49,z0,Q.sw*1.93,Q.cy*.68,.044*Q.u,'#211e45',dim);
    for(let j=0;j<n;j++){
      const amp=.18+(.21+.25*pu)*(.5+.5*Math.sin(t*5+j*1.27));
      box(x+(j-(n-1)*.5)*step,Q.cy*(.2+amp/2),z0+.037*Q.u,step*.76,Q.cy*amp,.043*Q.u,
        j%6===0?gold:lane(S,Math.floor(j/3)%4),neon)
    }
  }
};
O.pad=(x,d,c,v,r)=>{
  const flash=Math.max(v,r*.64), edge=mix(c,white,.08+.4*v);
  key(x,.012,0,.953,.047,d*1.53,edge,solid);
  key(x,.035,0,.873,.024,d*1.24,mix(ink,c,.17+flash*.45),solid);
  for(const k of sides)box(x+k*.282,.057,0,.245,.012,d*.123,edge);
  diamond(x,.058,0,.29,d*.84,white);diamond(x,.073,0,.172,d*.48,mix(ink,c,flash*.87),solid);
  if(v>.18){
    const e=1-v;
    for(const k of sides){
      box(x+k*.428,.09,-d*(.83+e),.049,.028,d*(1+e),edge);
      R.glow(x+k*.35,.115,-d*.35,.325,c,v*.54)
    }
  }
};
})();
