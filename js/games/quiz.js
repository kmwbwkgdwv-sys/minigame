/* ひらめき三番勝負 — 数える・さがす・おぼえる の早押し
 * 問題は種(seed)と問題番号から全員の端末で同じものができる。W.q が今の問題番号、W.qs が出題した時刻。
 * 早さは「問題が開いてから答えるまで」の時間を各自の端末ではかって送るので、回線の遅れで損をしない。 */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, FX, HUD: H, Audio: A, Input: I, Layout: L, Kit: K } = TW;
const NQ = 10, INTRO = 1.5, REV = 3.4, PT = [5, 4, 3, 2], CC = ['#ff4a3d', '#2f8bff', '#ffc21a', '#35c46a'];
/* 図案のIDから出題し、答えも同じ図案から作る。各端末での生成はシードだけで決まる。 */
const {icon,labels,faces}=TW.Art;
const fruit=['apple','orange','tomato','berry','banana','grape','melon'];
const sets=[['cat','fox','tiger','lion','tanuki'],['panda','bear','ham','koala','monkey'],['pig','dog','cow','sheep','bunny'],['chick','frog','oni','penguin','dino'],
  fruit,['dango','ice','rice','donut','pudding','tea','corn','oden','candy'],['lamp0','lamp1','lamp2','lamp3'],['koi','mask','drum','fire','chime','flower','bell','gift'],['rocket','balloon','ball','umbrella','fish','octo','star','moon']];
const all=sets.flat(), alike=[
  ['apple','tomato','berry','balloon','octo','lamp0','melon'],['cat','fox','tiger','lion','ham'],['tea','veg','melon','frog','dino','lamp2'],
  ['chick','banana','corn','bell','pudding','lamp3','flower','moon'],
  ['penguin','lamp1','fish','chime','koala'],['rice','panda','cow','ball','mask'],['ice','drum','gift','candy','apple','lamp0']];
const shadow=[['cat','fox','uni','oni','cow'],['bunny','panda','monkey','dog','koala'],['apple','orange','tomato','berry'],['candy','chime','balloon','bell'],['drum','tea','lamp0','gift','pudding'],['dango','rocket','fish','banana'],['ice','octo','rice','corn','flower']];
const pairs=[['cat','fox'],['panda','bear'],['bear','ham'],['tiger','cat'],['apple','tomato'],['cow','panda'],['koala','bear'],['tiger','ham']];
const words=[['こいのぼり','はなふぶき','たからもの','くるまいす','さくらもち','みずふうせん','なつまつり','かたつむり','あまのがわ','たまてばこ'],
 ['せんこうはなび','わたあめやさん','おまつりひろば','たこやきやたい','きもだめしたい','おばけやしき','かざぐるまうり','きんぎょすくい','りんごあめうり','うちあげはなび'],
 ['てんやわんや','くるくるくるま','すももともも','たぬきときつね','かたたたきけん','あかまきがみ','しましましまい','われものちゅうい','なまむぎなまごめ','くさむらのむし']];
const difficulty=o=>o&&[0,1,2].includes(+o.qlevel)?+o.qlevel:1;
const levels=['ふつう','むずかしい','激むず'];
const some=(r,a,n)=>r.shuffle(a.slice()).slice(0,n);
function numeric(r,value,near=[],min=0){
  const s=new Set([value]);
  for(const x of near.concat(r.shuffle([value-1,value+1,value-2,value+2,value-3,value+3]))){
    if(x>=min) s.add(x);
    if(s.size===4) break;
  }
  const c=r.shuffle([...s]); return {c:c.map(String),a:c.indexOf(value)};
}
function pictures(r,id,pool){
  const c=r.shuffle([id,...some(r,pool.filter(x=>x!==id),3)]);return {c,a:c.indexOf(id),pic:true};
}
const grid=(list,cols,fn,extra='')=>'<div class="q-grid '+extra+'" style="--cols:'+cols+';--rows:'+Math.ceil(list.length/cols)+'">'+list.map((x,i)=>'<div class="q-tile">'+fn(x,i)+'</div>').join('')+'</div>';
const mark=(pic,yes)=>'<div class="q-mark'+(yes?' check':'')+'">'+pic+'</div>';
const arrange=(r,n,items)=>r.shuffle(n.flatMap((v,i)=>Array(v).fill(items[i])));
const tap=(sel,e,x,y)=>[...e.querySelectorAll(sel)].findIndex(node=>{const b=node.getBoundingClientRect();return x>=b.left&&x<b.right&&y>=b.top&&y<b.bottom;});
const areas=['左上','右上','左下','右下'];
const shapes=['赤の丸','青のひし形','黄の星','緑の三角'];
const shape=i=>'<div class="q-shape s'+i+'"></div>';
const Q={
  cnt:{n:'かぞえる',g(r,d){
    const k=some(r,faces,5), n=some(r,[5,6,7,8,9,10],2), v=d===0?n[0]:d===1?n[0]+n[1]:Math.abs(n[0]-n[1]);
    const rest=[24,30,35][d]-n[0]-n[1],m=d?3:2;
    for(let i=0;i<m;i++)n.push(Math.floor((rest+i)/m));
    const items=arrange(r,n,k);
    const head=icon(k[0])+(d?' と '+icon(k[1]):'')+[' は何匹？',' は合わせて何匹？',' の数の差は？'][d];
    return {t:head,...numeric(r,v,[],d===2?0:1),T:[11,13,14][d],
      h:grid(items,d===2?7:6,x=>mark(icon(x),x===k[0]||!!d&&x===k[1])),
      why:icon(k[0])+' '+n[0]+'匹'+(d?'　'+icon(k[1])+' '+n[1]+'匹　'+(d===1?'合計':'差')+v+'匹':'')};
  }},
  odd:{n:'絵さがし',g(r,d){
    const lamp='lamp'+r.int(4),matching=[[lamp,lamp+'x'],['temari0','temari1'],['ticket0','ticket1'],['fan0','fan1']];
    const [usual,odd]=r.shuffle((d===2||(d===1&&r()<.35)?r.pick(matching):r.pick(d?pairs:[['cat','dog'],['berry','apple'],['bear','monkey'],['rice','panda']])).slice());
    const a=r.int(4), cols=[3,4,5][d], rows=d?3:2, pos=r.int(cols*rows);
    return {t:'ひとつだけ違う絵はどこ？',c:areas,a,T:14,hit:(e,x,y)=>tap('.q-zone',e,x,y),
      h:'<div class="q-zones">'+areas.map((q,i)=>'<div class="q-zone z'+i+'"><strong>'+(i+1)+'</strong>'+
        grid(Array(cols*rows).fill(usual),cols,(x,j)=>mark(icon(i===a&&j===pos?odd:x),i===a&&j===pos))+'</div>').join('')+'</div>',
      why:areas[a]+' の '+(Math.floor(pos/cols)+1)+'段目・左から'+(pos%cols+1)+'番目'};
  }},
  most:{n:'見くらべ',g(r,d){
    const n=r.shuffle([[9,7,5,3],[9,8,7,6],[11,10,8,7]][d].slice()), rank=d===2?r.pick([1,2]):d?r.pick([0,1,3]):0;
    const a=n.indexOf(n.slice().sort((a,b)=>b-a)[rank]), items=arrange(r,n,[0,1,2,3]);
    return {t:['いちばん多い','2番目に多い','2番目に少ない','いちばん少ない'][rank]+'形はどれ？',
      c:shapes,a,shapes:true,T:d?15:12,hit:(e,x,y)=>{const i=tap('.q-shape',e,x,y);return i<0?-1:items[i];},
      h:grid(items,6,i=>mark(shape(i),i===a)),why:n.map((v,i)=>shape(i)+' '+v).join('　')};
  }},
  ord:{n:'順番を記憶',g(r,d){
    const n=[5,7,8][d],s=some(r,all,n),D=[.85,.72,.61][d],w=1+r.int(n-2),rev=d&&r()<.55;
    const title=d===2?icon(s[w+(rev?1:-1)])+' のすぐ'+(rev?'前':'後')+'に出たのは？':(rev?'後ろから'+(n-w):'最初から'+(w+1))+'番目は？';
    const op=.35+D*n, cue=d===2?w+(rev?1:-1):-1;
    const recall=d===2?'<div class="q-stage"><div class="q-hint">'+(rev?'？ → '+icon(s[cue]):icon(s[cue])+' → ？')+'</div></div>':grid(s,Math.ceil(n/2),(_,j)=>'<div class="q-mark'+(j===w?' q-ask':'')+'">'+(j===w?'？':'・')+'<small>'+(j+1)+'</small></div>','memory recall');
    return {t:'絵が出る順番を覚えよう',t2:title,...pictures(r,s[w],s.filter((_,i)=>d!==2||i!==w+(rev?1:-1))),op,T:9,h:'<div class="q-stage"></div>',
      f(e,t,rv){const i=Math.floor((t-.25)/D),idx=rv?-3:i<0?-2:i>=n?-1:i;
        if(e._v===idx)return;e._v=idx;
        e.innerHTML=idx===-1?recall:rv?grid(s,Math.ceil(n/2),(x,j)=>mark(icon(x)+'<small>'+(j+1)+'</small>',j===w),'memory'):
          '<div class="q-stage">'+(idx===-2?'':'<div class="q-item">'+icon(s[i])+'</div><small>'+(i+1)+' / '+n+'</small>')+'</div>';},
      why:(w+1)+'番目は '+icon(s[w])+' '+labels[s[w]]};
  }},
  gone:{n:'消えた絵',g(r,d){
    const n=[7,9,10][d], pool=r.pick(sets),target=r.pick(pool),decoys=some(r,pool.filter(x=>x!==target),3);
    // 難しい問題では、残った絵と選択肢を重ねない。残りを見て消去法で解けるのを防ぐ。
    const s=r.shuffle([target,...some(r,all.filter(x=>x!==target&&!decoys.includes(x)),n-1)]),left=r.shuffle(s.filter(x=>x!==target));
    const op=[4.4,4,3.6][d], mem=(items,rv)=>grid(items,n>8?5:4,x=>mark(icon(x),rv&&x===target),'memory');
    return {t:n+'枚の絵を覚えよう',t2:'消えた絵はどれ？',...pictures(r,target,d?decoys:s),op,T:9,h:mem(s,false),
      f(e,t,rv){const v=rv?3:t<op-.55?0:t<op?1:2;if(e._v===v)return;e._v=v;
        e.innerHTML=v===1?'<div class="q-stage"><b>？</b></div>':mem(v===2?left:s,rv);},why:'消えた絵は '+icon(target)+' '+labels[target]};
  }},
  /* ボールはどのコップ: 5〜7個。だんだん速くなり、2組いっぺん・3つ回し・フェイントがまざる。さいごに はずれのコップがどいて 4つ残る */
  cup: { n: 'コップを追え', g: (r, level, seen) => {
    const N = [5,6,7][level], M = [9,14,17][level]+Math.min(seen,2), st = 1.55, mv = [], a0 = r.int(N), L = [...Array(N).keys()]; let x = a0, t0 = st;
    for (let i = 0; i < M; i++) {
      const D = U.lerp(.42, [.32,.25,.21][level], Math.min(1, i / (M - 3))), u = r(), rest = r.shuffle(L.filter(q => q !== x)), wi = r() < .72, g = wi ? [x].concat(rest) : rest.slice(0, N - 1); let m, fe = 0, d = D;
      if (i > 1 && u < .17) { fe = 1; d = D * 1.25; m = [[g[0], g[1]], [g[1], g[0]]]; } else if (u < .42) m = [[g[0], g[1]], [g[1], g[0]], [g[2], g[3]], [g[3], g[2]]]; else if (u < .64) { d = D * 1.25; m = [[g[0], g[1]], [g[1], g[2]], [g[2], g[0]]]; } else m = [[g[0], g[1]], [g[1], g[0]]];
      mv.push({ t: t0, d, m, fe }); t0 += d + .015; if (!fe) { const q = m.find(v => v[0] === x); if (q) x = q[1]; }
    }
    const out = r.shuffle(L.filter(q => q !== x)).slice(0, N - 4), left = L.filter(q => !out.includes(q)), tE = t0, W = 100 / N;
    return { t: 'ボールの入ったコップを 目で追って！', t2: 'ボールは どのコップ？', c: ['1番', '2番', '3番', '4番'], why: 'ボールは '+(left.indexOf(x)+1)+'番の中', a: left.indexOf(x), op: tE + .5, T: 8, h: '<div class="qc" style="--n:' + N + '"><s></s>' + L.map(() => '<b></b>').join('') + left.map((q, i) => '<em style="--c:' + CC[i] + ';left:' + ((q + .5) * W).toFixed(2) + '%">' + (i + 1) + '</em>').join('') + '</div>',
      /* コップそのものを おしても 答えられる */
      hit: (e, x1) => { const R1 = e.firstChild.getBoundingClientRect(), rot = R1.height > R1.width * 1.2 ? null : (x1 - R1.left) / R1.width * N - .5; if (rot === null) return -1; let b = -1, bd = .75; left.forEach((q, i) => { const d = Math.abs(q - rot); if (d < bd) { bd = d; b = i; } }); return b; },
      f: (e, t, rv, my) => {
        const box = e.firstChild, cs = box.children, pos = L.slice(), px = L.slice(), hh = L.map(() => 0);
        for (const v of mv) { if (t >= v.t + v.d) { if (!v.fe) { const n = pos.slice(); for (const [p, q] of v.m) n[pos.indexOf(p)] = q; for (let i = 0; i < N; i++) { pos[i] = n[i]; px[i] = n[i]; } } } else if (t > v.t) { const k = (t - v.t) / v.d, f = v.fe ? Math.sin(k * Math.PI) * .46 : U.smooth(0, 1, k), h = v.fe ? Math.sin(k * Math.PI) * .8 : Math.sin(k * Math.PI); for (const [p, q] of v.m) { const i = pos.indexOf(p); px[i] = U.lerp(p, q, f); hh[i] = q > p ? h : -h; } break; } else break; }
        const up = rv ? 1 : t < 1 ? 1 : t < 1.35 ? 1 - (t - 1) / .35 : 0, go = U.clamp((t - tE - .05) / .4, 0, 1);
        for (let i = 0; i < N; i++) { const o = out.includes(pos[i]) && t >= tE, s = cs[i + 1]; s.style.transform = 'translate(' + (px[i] * 100).toFixed(1) + '%,' + (hh[i] * 30 - (i === a0 ? up * 62 : 0) - (o ? go * 120 : 0)).toFixed(1) + '%) scale(' + (1 + hh[i] * .13).toFixed(3) + ')'; s.style.zIndex = hh[i] > .01 ? 3 : hh[i] < -.01 ? 1 : 2; s.style.opacity = o ? 1 - go : 1; const pk = my >= 0 && t >= tE && pos[i] === left[my]; if (s._pk !== pk) { s._pk = pk; s.className = pk ? 'pk' : ''; } }
        cs[0].style.transform = 'translateX(' + (px[a0] * 100).toFixed(1) + '%)'; cs[0].style.opacity = up > .02 ? 1 : 0; const op = t >= tE + .4; if (box._op !== op) { box._op = op; box.classList.toggle('op', op); }
      } }; } },
  sil:{n:'影絵',g(r,d){
    const c=some(r,d?r.pick(shadow):shadow.map(set=>r.pick(set)),4),a=r.int(4),dir=r()<.5?1:-1,r0=r.int(360);
    return {t:'回る影と同じ絵はどれ？',c,a,pic:true,T:11,
      h:'<div class="q-stage shadow"><div class="q-item">'+icon(c[a])+'</div></div>',
      f(e,t,rv){const el=e.firstChild.firstChild;
        el.style.transform=rv?'none':'rotate('+(r0+dir*t*[18,39,56][d]).toFixed(2)+'deg)';},why:'影の正体は '+labels[c[a]]};
  }},
  zoom:{n:'拡大鏡',g(r,d){
    const c=some(r,d?r.pick(alike):all,4),a=r.int(4),ox=r.range(-12,12),oy=r.range(-12,12),deg=d===2?r.range(50,290):0;
    return {t:'拡大した絵はどれ？',c,a,pic:true,T:11,
      h:'<div class="q-stage zoom"><div class="q-item">'+icon(c[a])+'</div></div>',
      f(e,t,rv){const el=e.firstChild.firstChild, k=rv?0:1-U.clamp(t/[7.5,9,9.5][d],0,1),z=1+[4.5,8,11][d]*k*k;
        el.style.transform='rotate('+(deg*k).toFixed(2)+'deg) scale('+z.toFixed(3)+') translate('+(k*ox).toFixed(2)+'%,'+(k*oy).toFixed(2)+'%)';},why:'もとの絵は '+labels[c[a]]};
  }},
  calc:{n:'絵の計算',g(r,d){
    const [a,b,c]=some(r,fruit,3), [x,y,z]=some(r,d===2?[3,4,5,6,7,8,9]:[2,3,4,5,6,7],3), A=icon(a),B=icon(b),C=icon(c);
    const clues=d?[A+'＋'+A+'＝'+(2*x),A+'＋'+B+'＝'+(x+y),B+'＋'+C+'＝'+(y+z)]:[A+'＝'+x,B+'＝'+y,C+'＝'+z];
    const asks=d===0?[[A+'＋'+B+'＋'+C,x+y+z,x+y-z],[A+'＋'+B+'−'+C,x+y-z,x+y+z]]:
      d===1?[[A+'＋'+B+'×'+C,x+y*z,(x+y)*z],[A+'×'+B+'＋'+C,x*y+z,x*(y+z)]]:
      [['('+A+'＋'+B+')×'+C,(x+y)*z,x+y*z],[A+'×'+B+'−'+C,x*y-z,x*y+z],[A+'×('+B+'＋'+C+')',x*(y+z),x*y+z]];
    const [expr,v,trap]=r.pick(asks.filter(q=>q[1]>=0));
    return {t:d?'絵の値を求めて計算しよう':'絵を数字に直して計算しよう',...numeric(r,v,[trap,v-z,v+z]),T:[13,20,22][d],
      h:'<div class="q-math"><div>'+clues.map(q=>'<p>'+q+'</p>').join('')+'</div><b>'+expr+'＝？</b></div>',
      why:A+'＝'+x+'　'+B+'＝'+y+'　'+C+'＝'+z+'　答え '+v};
  }},
  rev:{n:'さかさ読み',g(r,d){
    const w=r.pick(words[d]),s=[...w].reverse(),ans=s.join(''),alt=new Set();
    for(let step=1;step<s.length;step++)for(let i=0;i+step<s.length;i++){
      const a=s.slice();[a[i],a[i+step]]=[a[i+step],a[i]];
      const v=a.join('');if(v!==ans&&v!==w)alt.add(v);
    }
    const c=r.shuffle([ans,...some(r,[...alt].slice(0,d?6:16),3)]);
    return {t:'最後の文字から逆に読むと？',c,a:c.indexOf(ans),T:12,words:true,
      h:'<div class="q-stage"><b class="q-word" style="--n:'+s.length+'">'+w+'</b></div>',why:w+' → '+ans};
  }}
};
const MAPS = [{ n: 'ぜんぶミックス', k: ['cnt', 'odd', 'ord', 'sil', 'most', 'gone', 'calc', 'cup', 'zoom', 'rev'], th: ['#3b2a8a', '#ff8fc0', '#ffd23f'] }, { n: 'かぞえる・さがす', k: ['cnt', 'odd', 'most'], th: ['#1f5fae', '#7fd8ff', '#ffd23f'] }, { n: 'おぼえる', k: ['ord', 'gone', 'cup'], th: ['#1f7a5a', '#b8f0a0', '#ff9a4a'] }, { n: 'ひらめき', k: ['sil', 'zoom', 'calc', 'rev'], th: ['#a8421f', '#ffc98a', '#ff5f8a'] }];

class Quiz extends TW.Game {
  init() {
    this.level = difficulty(this.cfg.opt); const T = this.map.th; this.env = K.night({ sun: [.2, .75, .6], sunC: '#fff2e0', sunK: .85, sky: '#c8b8ff', skyK: .6, gnd: T[1], gndK: .45, top: T[0], mid: R.mix(T[0], T[1], .45), bot: T[0], stars: .5, fog: [50, 110], fogC: T[0], sh: [0, 0, 0, 7] }); this.noTimer = true; this.timerTxt = '';
    const r = U.rng(this.cfg.seed), ks = this.map.k; this.ty = []; let bag = []; for (let i = 0; i < NQ; i++) { if (!bag.length) { bag = r.shuffle(ks.slice()); if (bag[0] === this.ty[i - 1] && bag.length > 1) bag.push(bag.shift()); } this.ty.push(bag.shift()); } Object.assign(this.W, { q: 0, qs: .6, ph: 0, pt: 0, an: [null, null, null, null], gt: [0, 0, 0, 0] }); this.qn = -1; this.my = -1; this.jp = [0, 0, 0, 0]; this.sd = [0, 0, 0, 0];
    this.slots.forEach((s, i) => { const a = this.A[s], n = this.slots.length; Object.assign(a, { x: (i - (n - 1) / 2) * 1.75, z: 0, dir: 0 }); a.vdir = 0; });
    this.st = R.makeStatic(() => { const N = { r: 0 }; R.at('rcyl', 0, -.4, -.6, 5.6, .4, 3.4, T[0], { g: .6 }); R.at('disc', 0, .01, -.6, 5.3, 1, 3.1, R.mix(T[0], T[1], .25), { p: 13, c2: R.mix(T[0], T[1], .4), s: 12 }); for (let i = 0; i < 26; i++) { const a = i / 26 * U.TAU; R.at('sphl', Math.cos(a) * 5.45, .06, -.6 + Math.sin(a) * 3.25, .1, .1, .1, i % 2 ? T[2] : '#ffffff', { e: 1 }); } this.slots.forEach(s => { const a = this.A[s], c = this.col(s); R.at('rbox', a.x, .42, .72, 1.35, .84, .5, c); R.at('rbox', a.x, .9, .72, 1.5, .14, .62, '#fff5e4'); R.at('rbox', a.x, .45, .99, .9, .5, .06, R.mul(c, .7), N); }); for (let i = 0; i < 9; i++) { const x = (i - 4) * 1.5; R.at('rbox', x, 1.6, -3.4, 1.3, 4.4, .3, i % 2 ? T[1] : R.mix(T[0], T[1], .35)); R.at('star', x, 2.9 + (i % 2) * .5, -3.2, .3, .1, .3, T[2], { e: .7 }); } });
    this.el = H.ui('<div class="qz"><div class="qs"><div class="qt"></div><div class="qx"></div><div class="qn"></div><div class="qm"></div></div><div class="qa">' + [0, 1, 2, 3].map(i => '<button data-i="' + i + '" style="--c:' + CC[i] + '"></button>').join('') + '</div></div>').firstChild; this.eT = this.el.querySelector('.qt'); this.eX = this.el.querySelector('.qx'); this.eM = this.el.querySelector('.qm'); this.eN = this.el.querySelector('.qn'); this.el.querySelector('.qs').addEventListener('pointerdown', e => { if (this.demo) return; e.preventDefault(); this.tapQ(e); }); this.eB = [...this.el.querySelectorAll('.qa button')]; this.eB.forEach((b, i) => b.addEventListener('pointerdown', e => { e.preventDefault(); if (this.demo) return; try { A.unlock(); } catch (q) { /* 音が使えない時も 答えは受けつける */ } this.press(i); }));
    I.onKey = c => { const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(c), j = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'].indexOf(c), k = i >= 0 ? i : j; if (k < 0) return false; this.press(k); return true; };
  }
  q() { if (this.qn !== this.W.q) { this.qn = this.W.q; this.nt = 0; this.cur = Q[this.ty[this.qn]].g(U.rng(this.cfg.seed + this.qn * 101 + 7), this.level, this.ty.slice(0, this.qn).filter(k => k === this.ty[this.qn]).length); this.my = -1; this.bf = null; this.note(''); this.jp.fill(0); this.dn = false; } return this.cur; }
  el0() { return this.simT - this.W.qs - INTRO - (this.q().op || 0); }
  /* 答えを おした。まだ開いていない時も、もう答えた時も かならず 返事をする。暗記やコップ以外は開く直前(0.6秒以内)に おした分は 開いたときに 受けつける */
  press(i) {
    const b = this.eB[i]; if (b) { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); } if (!this.live()) return; const W = this.W, q = this.q(), e = this.el0();
    if (!this.isMe(this.me)) { this.note('いまは 見るだけです', 1); return; } if (W.ph !== 0 || e > q.T) { this.note(this.my < 0 ? '時間ぎれ！' : '', 1); return; } if (this.my >= 0) { this.note('もう こたえたよ', 1); A.play('ui'); return; }
    if (e < 0) { A.play('ui'); if (!q.op && e > -.6) { this.bf = i; return; } this.note(this.simT - W.qs < INTRO ? 'もんだいが 出るまで まってね' : 'まだだよ。よく見て！', 1); return; }
    this.my = i; this.bf = null; this.emit(this.me, 'an', W.q, i, U.q(e));
  }
  /* 問題の絵を おした。コップ・絵の位置・図形は そのまま 答えになる */
  tapQ(e) { try { A.unlock(); } catch (q) { /* 音なしで続ける */ } if (!this.live()) return; const q = this.q(); if (this.W.ph !== 0 || this.simT - this.W.qs < INTRO) return; if (q.hit && this.el0() >= 0) { const i = q.hit(this.eX, e.clientX, e.clientY); if (i >= 0) { this.press(i); return; } } if (this.my >= 0) { this.note('もう こたえたよ', 1); return; } if (this.el0() < 0) return; this.el.classList.remove('gd'); void this.el.offsetWidth; this.el.classList.add('gd'); this.note('4つのボタンから選ぼう', 1); }
  note(t, k) { if (!this.eN) return; if (k) this.nt = this.simT + 1.3; else if (this.simT < (this.nt || 0) && t !== '') return; if (this.eN._v !== t) { this.eN._v = t; this.eN.textContent = t; this.eN.classList.toggle('on', !!t); } }
  on_an(s, [q, i, e], loc) { if (q !== this.W.q) return; this.sd[s] = this.simT; if (loc && this.isMe(s)) { const ok = i === this.q().a; A.play(ok ? 'ok' : 'bad'); H.vib(ok ? 25 : 70); } else A.play('ui'); if (this.host && this.W.ph === 0 && !this.W.an[s] && e <= this.q().T + .05) this.W.an[s] = [i, e]; }
  step(a) { a.vx = a.vz = 0; if (typeof this.bf === 'number' && this.isMe(a.s) && this.W.ph === 0 && this.el0() >= 0 && this.my < 0) this.press(this.bf); }
  hostStep() {
    const W = this.W, T = this.simT, q = this.q(); if (W.ph === 0) { const e = this.el0(); if (e < 0) return; if (e > q.T + (this.onl ? .7 : .05) || this.slots.every(s => W.an[s])) { W.ph = 1; W.pt = U.q(T); const g = [0, 0, 0, 0], ok = this.slots.filter(s => W.an[s] && W.an[s][0] === q.a).sort((a, b) => W.an[a][1] - W.an[b][1]); ok.forEach((s, i) => { g[s] = PT[i]; }); this.slots.forEach(s => { if (W.an[s] && W.an[s][0] !== q.a) g[s] = -1; this.add(s, g[s], 0); }); W.gt = g; this.hemit('rv', W.q); } }
    else if (T > W.pt + REV) { if (W.q >= NQ - 1) { this.finish(); return; } W.q++; W.qs = U.q(T + .15); W.ph = 0; W.an = [null, null, null, null]; W.gt = [0, 0, 0, 0]; }
  }
  hon_rv() { const W = this.W; this.slots.forEach(s => { const g = W.gt[s], a = this.A[s]; if (g > 0) { this.jp[s] = 1; FX.pop(a.x, 1.95, .4, '+' + g, '#ffc21a', 1.2); } else if (g < 0) FX.pop(a.x, 1.95, .4, 'ブブー', '#ff8d7e', .9); }); const m = W.gt[this.me]; A.play(m > 0 ? 'big' : 'cup'); if (m === 5) FX.confetti(this.A[this.me].x, 1.4, .5, 22, .6, 5); }
  timeUp() { this.finish(); }
  bot(a, b) { const W = this.W; if (W.ph !== 0 || W.an[a.s]) return {}; const e = this.el0(), lv = this.lv; if (b.q !== W.q) { b.q = W.q; const k = { cnt: 1.35, odd: 1.3, calc: 1.3, zoom: 1.2, rev: 1.1, ord: .62, gone: .85, cup: .55, sil: .8, most: 1 }[this.ty[W.q]]; b.at = Math.min(this.q().T - .25, Math.max(.7, [5.6, 4, 2.7][lv] * k * U.rr(.6, 1.45) * (1 + this.level * (this.ty[W.q] === 'calc' ? .38 : .1)))); b.ok = Math.random() < [.62, .8, .93][lv] * (this.ty[W.q] === 'cup' ? .72 : 1); } if (e >= b.at) { const q = this.q(); let i = q.a; if (!b.ok) i = (q.a + 1 + Math.floor(Math.random() * 3)) % 4; W.an[a.s] = W.an[a.s] || null; this.emit(a.s, 'an', W.q, i, U.q(e)); } return {}; }
  packX() { return []; }
  mkCam() { const P = L.port, n = this.slots.length, x = (n - 1) / 2 * 1.75 + 1.05; return R.fit({ pts: [[-x, 0, .9], [x, 0, .9], [-x, 2.0, 0], [x, 2.0, 0]], pitch: 9, fov: 30, ml: P ? .03 : .56, mr: .03, mt: P ? .53 : .17, mb: P ? .315 : .47 }); }
  draw(dt) {
    const t = R.t, W = this.W, T = this.map.th; R.drawStatic(this.st); for (const k of [-1, 1]) R.light(k * 3, 3.2, 2.4, 8, k > 0 ? T[1] : T[2], .55);
    this.slots.forEach(s => { const a = this.A[s], j = this.jp[s] > 0 ? Math.abs(Math.sin(t * 9)) * .32 : 0, an = !!W.an[s], bad = W.ph === 1 && W.gt[s] < 0; if (this.jp[s] > 0) this.jp[s] -= dt * .5; const pr = this.simT - this.sd[s] < .25; this.animal(a, { y: j, cheer: this.jp[s] > 0, eye: bad ? 'x' : this.jp[s] > 0 ? 'h' : undefined, armR: pr ? [.3, 1.3] : undefined, look: an ? 0 : Math.sin(t * 1.3 + s * 2) * .25, nod: bad ? .25 : 0 }); R.at('rcyl', a.x, .97, .72, .26, .1, .26, an ? '#ffe14a' : '#ff4a3d', { g: 1, e: an ? .9 : .1 }); this.tag(a, 1.85); if (an && W.ph === 0) { R.at('sphl', a.x + .5, 1.55, .6, .1, .1, .1, '#ffe14a', { e: 1, r: 0 }); } });
  }
  scSub(s) { const W = this.W; return W.ph === 1 && W.gt[s] ? (W.gt[s] > 0 ? '+' + W.gt[s] + '（' + W.an[s][1].toFixed(1) + '秒）' : '−1') : W.an[s] ? '回答ずみ' : ''; }
  hud() {
    const W=this.W; this.timerTxt=(Math.min(NQ,W.q+1))+'/'+NQ;
    if(this.t<0){
      if(this.ky!=='wait'){this.ky='wait'; this.eT.textContent='まもなく 第1問！'; this.eX.innerHTML='';
        this.eB.forEach(b=>{b.innerHTML='';b.className='off';});}
      return;
    }
    const q=this.q(), T=this.simT-W.qs, e=this.el0(), ph=W.ph?3:T<INTRO?0:e<0?1:2, ky=W.q+':'+ph;
    if(this.ky!==ky) {
      this.ky=ky;this.nt=0;this.note('');
      this.el.className='qz '+['in','watch','go','rv'][ph];
      this.el.dataset.kind=this.ty[W.q];
      if(!ph){
        this.eT.textContent='第'+(W.q+1)+'問　'+levels[this.level];
        this.eX.innerHTML='<div class="qb tt"><i>'+Q[this.ty[W.q]].n+'</i></div>'; A.play('taiko');
      }else{
        if(!this.dn||this.eX._q!==W.q){ this.dn=true;this.eX._q=W.q;this.eX._v=undefined;this.eX.innerHTML=q.h; }
        this.eT.innerHTML=ph===3?q.why:ph===1?q.t:q.t2||q.t;
        if(ph===2&&q.op)A.play('ok');
      }
      this.eB.forEach((b,i)=>{
        const v=q.c[i],name=q.pic?labels[v]:v;
        const body=q.pic?icon(v)+'<span>'+name+'</span>':(q.shapes?shape(i):'')+'<span>'+v+'</span>';
        b.setAttribute('aria-label',ph<2?'準備中':(i+1)+'番 '+name);
        b.dataset.form=q.pic?'pic':q.shapes?'shape':q.words?'word':'plain';
        b.innerHTML=ph<2?'':'<small>'+(i+1)+'</small>'+body;
      });
    }
    if(ph&&q.f)q.f(this.eX,T-INTRO,ph===3,this.my);
    if(this.simT>(this.nt||0))this.note(ph===2&&this.my>=0&&!this.slots.every(s=>W.an[s])?'回答ずみ　ほかの人を待っています':ph===2&&e>q.T?'時間ぎれ！':'');
    this.eB.forEach((b,i)=>{
      const state=ph<2?'off':ph===3?(i===q.a?'ok':i===this.my?'ng':'dim'):this.my<0?'':i===this.my?'picked':'dim';
      const c=state+(this.isMe(this.me)?'':' off');
      if(b._c!==c){b._c=c;b.className=c;b.setAttribute('aria-pressed',String(this.my===i));}
    });
    const f=ph===2?U.clamp(1-e/q.T,0,1):ph===3?0:1,v=Math.round(100*f);
    if(this.eM._v!==v){this.eM._v=v;this.eM.style.width=v+'%';this.eM.classList.toggle('hot',f<.3);}
  }
}
TW.def({ id: 'quiz', n: 'ひらめき三番勝負', sub: '数える・さがす・おぼえる', cols: ['#5a3fd0', '#ffd23f'], orient: 'any', dur: 400, bgm: 'quiz', mapd: MAPS, mapL: 'もんだい', cls: Quiz, score: v => v + '点',
  opts: o => '<span>問題の難度</span><div class="seg" data-o="qlevel">'+levels.map((n,i)=>'<button data-v="'+i+'" class="'+(difficulty(o)===i?'on':'')+'">'+n+'</button>').join('')+'</div>',
  pack: o => ({qlevel:difficulty(o)}),
  inf: o => '<em>問題 '+levels[difficulty(o)]+'</em>',
  rule: t => ['画面の問題を見て、4つの答えから <b>早く正しく</b> えらぶ', '正解した順に <b>5・4・3・2点</b>。まちがえると <b>−1点</b> で、その問題はもう答えられない', t ? '全10問。2人の合計が多いチームの勝ち' : '全10問。いちばん点の高い人の勝ち'],
  ctl: (t, m) => [[m ? 'タップ' : 'クリック', '答えをえらぶ']].concat(m ? [] : [['1〜4', 'キーボードでえらぶ']]), pad: () => ['none', null, null] });
})();
