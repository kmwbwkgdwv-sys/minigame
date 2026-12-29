/* fx.js — カードの 上に かさねる 光(2Dの canvas)。対戦と パックの 開封で つかう
 *  座標は 画面の px(L.w × L.h)。粒は 種類ごとに 1つの 配列に 入れて、step で うごかして 描く */
(function () {
'use strict';
const TW = window.TW, U = TW.U, G = TW.Tcg, S = Math.sin, C = Math.cos, PI = Math.PI, rr = (a, b) => a + (b - a) * Math.random(), pk = a => a[Math.floor(Math.random() * a.length)];
/* 色ごとの 丸い光・星を 小さな絵に しておく(毎回 ぼかすと 重い) */
const dots = {}, stars = {}; const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const dot = c => { let d = dots[c]; if (d) return d; d = dots[c] = cv(64, 64); const g = d.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.18, c); q.addColorStop(.45, c + '66'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return d; };
const star = c => { let d = stars[c]; if (d) return d; d = stars[c] = cv(64, 64); const g = d.getContext('2d'); g.drawImage(dot(c), 14, 14, 36, 36); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 4 : 31; g.lineTo(32 + C(a) * r, 32 + S(a) * r); } g.fill(); return d; };
/* 粒と同じ時間軸で、発動したカードから効果先へ描く。盤上の座標のみを使う。 */
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const jewel = ['#ffdf91','#ff7943','#70ffab','#6ce7ff','#d59cff','#ffce52'];
const tau = 2*PI;
function sealArt(g,p,t) {
  const f=1-t, e=1-f*f*f, a=Math.min(1,8*t,2.7*f), u=p.r, c=p.c;
  g.save();
  g.translate(p.x,p.y); g.scale(u,u);
  g.globalCompositeOperation='lighter';g.globalAlpha=a;
  g.lineJoin='round';g.lineCap='round';g.fillStyle=g.strokeStyle=c;
  const path=(xy,wd=0,color=c)=>{
    g.beginPath();g.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
    if(wd){g.strokeStyle=color;g.lineWidth=wd;g.stroke();}
    else{g.fillStyle=color;g.fill();}
  };
  const arc=(r,w,b=0,end=tau,col=c)=>{g.beginPath();g.arc(0,0,r,b,end);g.strokeStyle=col;g.lineWidth=w;g.stroke();};
  const repeat=(n,fn)=>{g.save();for(let i=0;i<n;i++){fn(i);g.rotate(tau/n);}g.restore();};
  const diamond=(x,y,w,h,color)=>path([x,y-h,x+w,y,x,y+h,x-w,y],0,color);
  const mist=(r,col,amt)=>{
    const m=g.createRadialGradient(0,0,r*.48,0,0,r);
    m.addColorStop(0,col+'00');m.addColorStop(.61,col);m.addColorStop(1,col+'00');
    g.fillStyle=m;g.globalAlpha=a*amt;g.fillRect(-r,-r,r*2,r*2);g.globalAlpha=a;
  };
  switch(p.type){
    case 'strike': {
      g.rotate(p.dir);const n=p.dist/u, head=Math.min(1,t*1.8)*1.17*n, tail=t*t*n;
      for(let j=-1;j<=1;j++){
        g.beginPath();g.moveTo(tail,.11*j);g.quadraticCurveTo(head*.63,-.44+j*.23,head,0);
        g.quadraticCurveTo(head*.63,-.13+j*.19,tail,.11*j);g.fillStyle=j?c+'83':'#fffae6';g.fill();
      }
      diamond(head,0,.32,.065,'#fff');break;
    }
    case 'crack':
    case 'shards': {
      const split=p.type==='shards';g.rotate(p.dir);
      for(let i=0;i<10;i++){
        const r=(.32+e*.7)*(.72+.28*S(i*3.7)),k=i%3===0;
        if(split){g.save();g.translate(r,0);g.rotate(i+4*t);path([-.05,-.16,.09,-.03,-.015,.19,-.09,.03],0,k?'#fff4c9':c);g.restore();}
        else path([.13,0,r*.49,.07,r*.58,-.026,r,k?-.14:.09],k?.036:.017,k?'#ffefca':c);
        g.rotate(tau/10);
      }break;
    }
    case 'frost': {
      g.rotate(.33*f);g.scale(e,e);mist(1.18,c,.37);
      repeat(6,()=>{path([0,.29,0,1],.04,'#c6f6ff');for(const d of [.54,.74])path([-.17,d+.12,0,d,.17,d+.12],.04);diamond(0,.34,.1,.22,'#e2fbff');});break;
    }
    case 'barrier': {
      g.scale(.45+.62*e,.45+.62*e);g.rotate(-.24*f);mist(1.12,c,.34);
      const hex=()=>{const z=[];for(let i=0;i<=6;i++)z.push(.334*S(i*PI/3),.334*C(i*PI/3));path(z,0,'#44dbfe40');path(z,.018,'#acf5fe');};
      hex();repeat(6,()=>{g.translate(.58,0);hex();g.translate(-.58,0);});break;
    }
    case 'heal':
    case 'raise':
    case 'lower': {
      if(p.type==='lower')g.rotate(PI);
      for(let i=0;i<5;i++){
        const x=.76*S(i*3.8+1),y=(i%3)*.39+.42-t*2.05,h=i%2?.11:.155;
        if(p.type==='heal'){path([x-h,y,x+h,y],.085);path([x,y-h,x,y+h],.085);}
        else path([x-h,y+h,x,y,x+h,y+h],.062);
      }
      g.scale(1,.39);arc(.88*e,.045);break;
    }
    default:{
      const grand=p.type==='wings', cast=p.type==='cast', summon=p.type==='arrive';
      if(summon){g.scale(1,.44);g.translate(0,.6);}
      if(grand){
        for(const sign of [-1,1]){
          g.save();g.scale(sign,1);g.translate(.24,.12);
          g.rotate(.55*f*f-.14);
          for(let k=0;k<7;k++){
            const l=(1.14-k*.095)*e;
            g.beginPath();g.moveTo(.01,.07);g.quadraticCurveTo(l*.58,-.5,l,-.94+k*.075);g.quadraticCurveTo(l*.85,-.24,.01,.09);
            g.fillStyle=k%2?'#fff3bc97':c+'8a';g.fill();g.strokeStyle='#fff5c1';g.lineWidth=.012;g.stroke();g.rotate(.154);
          }g.restore();
        }
      }
      const size=.46+.54*e;g.scale(size,size);g.rotate(t*.63);
      mist(1.16,c,.28);arc(.985,.012);arc(.808,.009,0,tau,'#ffefcc');arc(.764,.018);
      repeat(12,i=>{arc(.925,.024,.03,.41,i%2?c:'#fff5c9');diamond(0,.902,.036,.117,'#fff1d3');});
      g.rotate(-t*1.52);
      repeat(6,i=>{
        path([-.682,.39,0,-.79,.682,.39],.009,c+'af');
        g.save();g.translate(0,-.79);
        switch(p.kind){
          case 1: path([0,-.36,.074,-.17,0,.02,-.069,-.095,-.072,-.218,.014,-.13]);break;
          case 2: g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-.18,-.19,.06,-.33);g.quadraticCurveTo(.155,-.15,0,0);g.fillStyle=c;g.fill();break;
          case 3: arc(.145,.027,PI,tau+.9);arc(.095,.017,PI,tau);break;
          case 4: arc(.127,.055,.5,4.6);diamond(.04,-.03,.031,.084,'#fff');break;
          case 5: arc(.114,.035);repeat(8,()=>path([-.023,.119,-.023,.157,.023,.157,.023,.119]));break;
          default: diamond(0,-.084,.053,.19,c);diamond(0,-.084,.153,.028,'#fff');
        }
        g.restore();
      });
      if(grand||cast){g.rotate(t);repeat(16,i=>{const h=1.12+e*(.12+.1*S(i*98));diamond(0,h,.012,i%2?.066:.124,i%2?c:'#fffae3');});}
    }
  }
  g.restore();
}

class Fx {
  sigil(type,x,y,r,duration,kind=0,options={}) {
    if (calm.matches || !Number.isFinite(x+y+r) || r<=0) return;
    if (TW.R && TW.R.quality==='lo' && (type==='crack'||type==='raise'||type==='lower')) return;
    const color={heal:'#57ffae',raise:'#fff77a',lower:'#dd89ff',barrier:'#76deff',frost:'#72caff',crack:'#ff864f',shards:'#b18bff'};
    this.add({k:10,type,x,y,r,l:duration,kind,c:color[type]||jewel[kind]||jewel[0],dir:0,...options});
  }
  constructor(el) { this.el = el; this.g = el.getContext('2d'); this.p = []; this.w = this.h = 0; this.k = 1; this.dirty = false; }
  size(w, h, u) { const k = Math.min(window.devicePixelRatio || 1, TW.R && TW.R.quality === 'lo' ? 1 : 1.6); this.u = u || 10; if (this.w === w && this.h === h && this.k === k) return; this.w = w; this.h = h; this.k = k; this.el.width = Math.round(w * k); this.el.height = Math.round(h * k); }
  add(o) { if (this.p.length > 520) this.p.splice(0, 40); o.t = -(o.dl || 0); this.p.push(o); return o; }
  clear() { this.p.length = 0; }
  /* --- かたまり --- u=1文字分(10px くらい)。n 数 v 速さ c 色 */
  burst(x, y, o = {}) { const u = this.u, c = o.c || ['#ffd23f', '#ff8a2a', '#fff2b0'], n = o.n || 18; for (let i = 0; i < n; i++) { const a = o.a === undefined ? rr(0, 7) : o.a + rr(-1, 1) * (o.sp || .5), v = rr(.35, 1) * (o.v || 26) * u; this.add({ k: o.k || 0, x: x + rr(-1, 1) * (o.r || 0), y: y + rr(-1, 1) * (o.r || 0), vx: C(a) * v, vy: S(a) * v, g: (o.g === undefined ? 30 : o.g) * u, dr: o.dr || 3.2, s: rr(.6, 1.4) * (o.s || 1.1) * u, l: rr(.6, 1) * (o.l || .6), c: pk(c), dl: o.dl }); } }
  ring(x, y, o = {}) { this.add({ k: 3, x, y, r0: (o.r0 || .5) * this.u, r1: (o.r || 9) * this.u, wd: (o.w || .9) * this.u, l: o.l || .45, c: o.c || '#fff2b0', dl: o.dl, sq: o.sq || 1 }); }
  flash(x, y, o = {}) { this.add({ k: 0, x, y, vx: 0, vy: 0, g: 0, dr: 0, s: (o.r || 9) * this.u, l: o.l || .28, c: o.c || '#fff2b0', dl: o.dl, hold: 1, a: o.a || .9 }); }
  rays(x, y, o = {}) { this.add({ k: 9, x, y, r1: (o.r || 26) * this.u, l: o.l || .9, c: o.c || '#ffe9a0', n: o.n || 14, rt: rr(0, 6), vr: o.vr || .5, dl: o.dl, a: o.a || .5 }); }
  /* 上へ のぼる 光(回復・強化) */
  rise(x, y, o = {}) { const u = this.u, w = (o.w || 5) * u; for (let i = 0; i < (o.n || 14); i++) this.add({ k: o.k === undefined ? 1 : o.k, x: x + rr(-w, w), y: y + rr(-.5, 1) * (o.h || 5) * u, vx: 0, vy: -rr(6, 16) * u, g: 0, dr: 1, s: rr(.7, 1.5) * (o.s || 1) * u, l: rr(.5, 1) * (o.l || .8), c: pk(o.c || ['#a8ffb0', '#e8ffd0', '#7ae08a']), dl: rr(0, .25) + (o.dl || 0) }); }
  /* A から B へ とぶ 光の玉。ついたら f */
  shot(x0, y0, x1, y1, o = {}) { this.add({ k: 6, x0, y0, x1, y1, x: x0, y: y0, bx: o.bend === undefined ? rr(-1, 1) * 6 * this.u : o.bend * this.u, s: (o.s || 2.2) * this.u, l: o.l || .28, c: o.c || '#ffb04a', f: o.f, dl: o.dl, tr: 0 }); }
  slash(x, y, o = {}) { this.add({ k: 5, x, y, r1: (o.r || 8) * this.u, l: o.l || .26, c: o.c || '#ffffff', a0: o.a === undefined ? rr(-1, 1) * .5 - .75 : o.a, dl: o.dl }); }
  bolt(x0, y0, x1, y1, o = {}) { const p = [[x0, y0]], n = 9; for (let i = 1; i < n; i++) { const t = i / n; p.push([U.lerp(x0, x1, t) + rr(-1, 1) * 2.4 * this.u, U.lerp(y0, y1, t) + rr(-1, 1) * 1.4 * this.u]); } p.push([x1, y1]); this.add({ k: 7, p, x: x1, y: y1, l: o.l || .3, c: o.c || '#a8c8ff', wd: (o.w || .5) * this.u, dl: o.dl }); }
  petals(x, y, o = {}) { const u = this.u; for (let i = 0; i < (o.n || 14); i++) this.add({ k: 4, x: x + rr(-1, 1) * (o.w || 6) * u, y: y + rr(-1, 1) * (o.h || 5) * u, vx: rr(-6, 6) * u, vy: rr(-10, 2) * u, g: 14 * u, dr: 1.4, s: rr(.5, 1) * (o.s || .9) * u, l: rr(.6, 1) * (o.l || 1.1), c: pk(o.c || ['#ffb8d4', '#ffe0ec']), rt: rr(0, 6), vr: rr(-6, 6), dl: o.dl }); }
  smoke(x, y, o = {}) { const u = this.u; for (let i = 0; i < (o.n || 10); i++) this.add({ k: 2, x: x + rr(-1, 1) * (o.w || 3) * u, y: y + rr(-1, 1) * (o.w || 3) * u, vx: rr(-5, 5) * u, vy: rr(-9, -1) * u, g: 0, dr: 2, s: rr(2, 4) * (o.s || 1) * u, l: rr(.5, 1) * (o.l || .7), c: pk(o.c || ['#d8d0f0', '#f4f0ff']), dl: o.dl }); }
  /* 花火: 下から のぼって ひらく。f=ひらいた時 */
  hanabi(x, y0, y1, o = {}) { this.add({ k: 8, x, y: y0, y0, y1, l: o.up || .75, c: o.c || '#ffd23f', s: 1.6 * this.u, o, dl: o.dl, f: q => { this.bloom(x, y1, o); if (o.f) o.f(q); } }); }
  bloom(x, y, o = {}) { const u = this.u, c = o.cs || [o.c || '#ffd23f', '#ffffff'], b = o.b || 1; this.flash(x, y, { r: 16 * b, c: c[0], l: .35 }); for (let k = 0; k < 3; k++) { const n = [16, 26, 34][k], v = [16, 27, 37][k] * b * u; for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + k * .3; this.add({ k: k === 2 && i % 2 ? 1 : 0, x, y, vx: C(a) * v * rr(.94, 1.04), vy: S(a) * v * rr(.94, 1.04), g: 11 * u, dr: 2.1, s: (k === 1 ? 1 : 1.35) * b * u, l: rr(.85, 1.25), c: c[(k + i % 2) % c.length], tl: 1 }); } } }
  step(dt, draw = true) {
    const P = this.p, g = this.g; if (!P.length) { if (this.dirty) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.el.width, this.el.height); this.dirty = false; } return; } if (draw) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.el.width, this.el.height); g.setTransform(this.k, 0, 0, this.k, 0, 0); this.dirty = true; }
    let j = 0; const n0 = P.length; for (let i = 0; i < n0; i++) {
      const p = P[i]; p.t += dt; if (p.t < 0) { P[j++] = p; continue; } const q = p.t / p.l; if (q >= 1) { if (p.f) { const f = p.f; p.f = null; f(p); } continue; } P[j++] = p;
      if (p.vx !== undefined) { const d = Math.exp(-p.dr * dt); p.vx *= d; p.vy = p.vy * d + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; } if (p.vr) p.rt += p.vr * dt; if (!draw) continue; const f = 1 - q;
      switch (p.k) {
        case 10: sealArt(g,p,q); break;
        case 0: { const s = p.hold ? p.s * (.6 + q * .7) : p.s * (.35 + f * .65); g.globalCompositeOperation = 'lighter'; g.globalAlpha = p.hold ? f * p.a : Math.min(1, f * 1.7); g.drawImage(dot(p.c), p.x - s, p.y - s, s * 2, s * 2); break; }
        case 1: { const s = p.s * 1.5 * S(Math.min(1, q * 1.1) * PI); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1; g.drawImage(star(p.c), p.x - s, p.y - s, s * 2, s * 2); break; }
        case 2: g.globalCompositeOperation = 'source-over'; g.globalAlpha = f * .5; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.s * (.6 + q * .8), 0, 7); g.fill(); break;
        case 3: { const e = 1 - f * f * f; g.globalCompositeOperation = 'lighter'; g.globalAlpha = f; g.strokeStyle = p.c; g.lineWidth = Math.max(.5, p.wd * f); g.beginPath(); g.ellipse(p.x, p.y, U.lerp(p.r0, p.r1, e), U.lerp(p.r0, p.r1, e) * p.sq, 0, 0, 7); g.stroke(); break; }
        case 4: g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.min(1, f * 2); g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.rt); g.beginPath(); g.ellipse(0, 0, p.s, p.s * .5, 0, 0, 7); g.fill(); g.restore(); break;
        case 5: { const e = Math.min(1, q * 2.2), r = p.r1; g.globalCompositeOperation = 'lighter'; g.globalAlpha = f; g.save(); g.translate(p.x, p.y); g.rotate(p.a0); for (const [w, c] of [[.3, p.c], [.13, '#ffffff']]) { g.fillStyle = c; g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(-r + r * e, -r * w, -r + r * 2 * e, 0); g.quadraticCurveTo(-r + r * e, r * w * .3, -r, 0); g.fill(); } g.restore(); break; }
        case 6: { const e = q * q * (3 - 2 * q), nx = -(p.y1 - p.y0), ny = p.x1 - p.x0, l = Math.hypot(nx, ny) || 1, b = S(q * PI) * p.bx; p.x = U.lerp(p.x0, p.x1, e) + nx / l * b; p.y = U.lerp(p.y0, p.y1, e) + ny / l * b; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1; g.drawImage(dot(p.c), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); if ((p.tr += dt) > .012) { p.tr = 0; this.add({ k: 0, x: p.x, y: p.y, vx: 0, vy: 0, g: 0, dr: 0, s: p.s * .7, l: .22, c: p.c }); } break; }
        case 7: g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; for (const [w, c, a] of [[5, p.c, .3], [2.4, p.c, .7], [1, '#ffffff', 1]]) { g.globalAlpha = f * a; g.strokeStyle = c; g.lineWidth = p.wd * w; g.beginPath(); p.p.forEach((v, i) => i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); g.stroke(); } break;
        case 8: { const e = 1 - (1 - q) * (1 - q); p.y = U.lerp(p.y0, p.y1, e); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1; g.drawImage(dot(p.c), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); this.add({ k: 0, x: p.x + rr(-1, 1), y: p.y, vx: rr(-1, 1) * this.u, vy: 3 * this.u, g: 0, dr: 1, s: p.s * .6, l: .34, c: '#ffe6a0' }); break; }
        case 9: { g.globalCompositeOperation = 'lighter'; g.save(); g.translate(p.x, p.y); g.rotate(p.rt); const a = S(Math.min(1, q * 1.4) * PI * .5) * Math.min(1, f * 2.2) * p.a, h = g.createRadialGradient(0, 0, 0, 0, 0, p.r1); h.addColorStop(0, p.c); h.addColorStop(1, p.c + '00'); g.fillStyle = h; g.globalAlpha = a; g.beginPath(); for (let i = 0; i < p.n; i++) { const b = i / p.n * PI * 2, w = PI / p.n * .5; g.moveTo(0, 0); g.lineTo(C(b - w) * p.r1, S(b - w) * p.r1); g.lineTo(C(b + w) * p.r1, S(b + w) * p.r1); g.closePath(); } g.fill(); g.restore(); break; }
      }
    }
    /* とちゅうで 足された 粒を のこす */ for (let i = n0; i < P.length; i++) P[j++] = P[i]; P.length = j; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
}
G.Fx = Fx; G.RC = ['#e0935a', '#cfe0ff', '#ffd23f', '#ff7ad0']; /* レア度の 光の色 */
G.RCS = [['#e8b080', '#ffffff'], ['#a8c4ff', '#ffffff'], ['#ffc21a', '#fff6c0'], ['#ff5f7e', '#ffd34d', '#5fe39a', '#4fb4ff', '#c878ff']];
})();
