/* pick.js — 分かれ道をえらぶ画面・「先を見に行く」・お店の画面
 *  this.sc … 下見の状態 { p:[たどるマス], c:[何マスめ], k:見ている所, kk:なめらかに追う値, go:えらんだ道(分かれ道のとき), left:のこりの歩数, w:'way'|'turn' }
 *  下見は 自分の画面だけのこと。ほかの人の画面も、すごろくの進みも 変わらない */
(function () {
'use strict';
const TW = window.TW, { U, R, Mo, Audio: A, Input: I, Layout: L } = TW, SG = TW.SG, P = SG.Prop, cp = SG.Sugo.prototype, PV = SG.PV, cl = U.clamp, esc = U.esc;
/* 印: マスの色と 絵 */
const FAR = 26;
Object.assign(cp, {
  /* そのマスの 名前・説明・色・印 */
  about(i) {
    const n = this.bd.N[i], B = this.B; if (B.tr.includes(i)) return { n: '宝箱', d: 'たどり着くと コイン ' + (B.rc ? 40 : 20) + '枚', c: '#c23a8a', t: TW.Art.icon('bag'), em: 1 }; const k = this.kind(i);
    if (n.spot) return { n: SG.SPOT[n.k].n, d: SG.SPOT[n.k].d, c: { S: '#e5352d', $: '#35bdb8', K: '#d99a00', '^': '#d99a00' }[n.k] || '#2a2033', t: { S: TW.Art.icon('torii'), $: TW.Art.icon('tanuki'), K: TW.Art.icon('crow'), '^': TW.Art.icon('flag') }[n.k], em: 1 };
    if (k === 'h') { const h = this.bd.d.hap[n.h]; return { n: 'ハプニング「' + h[0] + '」', d: h[1], c: SG.SPACE.h.c, t: '！' }; } const q = SG.SPACE[k]; return { n: q.n, d: q.d, c: q.c, t: k === 'b' ? '＋' : k === 'r' ? '−' : q.t, em: q.em };
  },
  /* 道を たどる。i から まっすぐ(分かれ道まで) */
  lane(i, max = 40) { const { bd, B } = this, o = [i]; let n = i; while (o.length < max) { const l = bd.next(n, B.bs); if (l.length !== 1 || (o.length > 1 && bd.N[n].warp)) break; n = l[0].b; if (n === i) break; o.push(n); } return o; },
  /* えらぶ窓に ならべる「この先のマス」 */
  strip(i, left) {
    const { bd, B } = this, p = this.lane(i, 14); let c = 0, h = '', stop = 0; for (const n of p) { const q = this.about(n), tr = B.tr.includes(n); if (!bd.N[n].spot && !tr) c++; const me = !bd.N[n].spot && !tr && c === left && !stop; if (me) stop = 1; h += '<b class="' + (me ? 'me' : '') + (bd.N[n].spot ? ' sp' : '') + '" style="--c:' + q.c + '">' + q.t + '</b>'; if ((stop && c >= left) || h.split('<b').length > 11) break; }
    return h + (stop ? '' : '<u>⋯</u>');
  },
  /* 分かれ道の窓 */
  wayPan(d, s) {
    const g = this, n = g.bd.N[g.P(s).n], B = g.B, left = g.W.T.left, me = g.mine() && !g.demo, opt = d.op.map(i => { const m = g.bd.N[i], a = Math.atan2(m.x - n.x, -(m.z - n.z)), D = Math.min(...B.tr.map(t => (i === t ? 0 : g.bd.dist(t, B.bs)[i]) + (m.spot ? 0 : 1))); return { i, a, D, n: g.bd.d.lines[m.ln].n || '' }; }).sort((x, y) => Math.sin(x.a) - Math.sin(y.a)), mn = Math.min(...opt.map(o => o.D));
    /* 画面で見える向き(縦もちで カメラが回っていることは 無い) */
    const e = g.pan('<h4>' + (g.mine() ? 'どっちへ 行く？' : esc(g.nm(s)) + 'が 道を えらんでいます') + '<small>あと ' + left + 'マス</small></h4><div class="sg-wy">' + opt.map((o, k) => '<div class="wr"><button class="go" data-k="' + k + '"><i style="transform:rotate(' + o.a.toFixed(2) + 'rad)">▲</i><span>' + o.n + '<small class="' + (o.D === mn && o.D < 90 ? 'nr' : '') + '">宝箱まで ' + (o.D > 90 ? '？' : o.D) + 'マス</small></span></button><button class="see" data-k="' + k + '" aria-label="' + o.n + 'を 見に行く"><i>' + TW.Art.icon('find') + '</i>見に行く</button><p>' + g.strip(o.i, left) + '</p></div>').join('') + (d.w ? '<div class="wr"><button class="go" data-k="-1"><i>' + TW.Art.icon('warp') + '</i><span>ワープゲート<small>どこに出るか わからない</small></span></button></div>' : '') + '</div>', 'wy2' + (me ? '' : ' ro'));
    if (!me) return; const go = v => { if (g.W.ov) return; A.play('ok'); g.pan(''); g.send('go', v); }; e.querySelectorAll('.go').forEach(b => { b.onclick = () => { const k = +b.dataset.k; go(k < 0 ? -1 : opt[k].i); }; }); e.querySelectorAll('.see').forEach(b => { b.onclick = () => { A.play('ui'); g.scGo(opt[+b.dataset.k].i, 'way'); }; });
    g.nav = [...e.querySelectorAll('button')]; g.ni = 0; g.navOn();
  },

  /* ---------- 先を見に行く ---------- */
  scGo(first, w) {
    if (this.demo || this.W.ov) return; const n0 = this.P(this.me).n, p = [n0]; if (first === undefined) this.lane(n0).slice(1).forEach(i => p.push(i)); else this.lane(first).forEach(i => p.push(i));
    this.sc = { p, w, first, k: Math.min(1, p.length - 1), kk: 0, left: w === 'way' ? this.W.T.left : 0, hold: 0, ht: 0 }; this.root.classList.add('sc'); this.scCnt(); let e = this.root.querySelector('.sg-sc'); if (!e) { e = document.createElement('div'); e.className = 'sg-sc'; this.root.appendChild(e); }
    e.innerHTML = '<div class="fk"></div><div class="br"><button class="mv" data-d="-1" aria-label="もどる方へ">◀</button><div class="cd"></div><button class="mv" data-d="1" aria-label="先へ">▶</button></div><div class="ft"><button class="bk">もどる</button>' + (w === 'way' ? '<button class="ok">この道に する</button>' : '') + '</div>'; this.uS = e; I.set('none');
    e.querySelectorAll('.mv').forEach(b => { const d = +b.dataset.d; b.onpointerdown = q => { q.preventDefault(); this.sc.hold = d; this.sc.ht = .32; this.scMv(d); try { b.setPointerCapture(q.pointerId); } catch (x) { /* つかめなくても 1マスは動く */ } }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { if (this.sc) this.sc.hold = 0; }; });
    e.querySelector('.bk').onclick = () => { A.play('back'); this.scEnd(); }; const ok = e.querySelector('.ok'); if (ok) ok.onclick = () => this.scOk(); this.scCard();
  },
  scOk() { const q = this.sc; if (!q || q.w !== 'way') return; const v = q.first; this.scEnd(1); A.play('ok'); this.pan(''); this.send('go', v); },
  scEnd(no) { if (!this.sc) return; this.sc = null; this.root.classList.remove('sc'); if (this.uS) { this.uS.remove(); this.uS = null; } if (no) return; if (this.W.ph === 'way' && this.mine()) this.wayPan(this.W.d, this.W.s); else if (this.W.ph === 'turn' && this.mine()) this.turnPad(); },
  /* 何マスめか(通るだけの場所と 宝箱は 数えない) */
  scCnt() { const q = this.sc, B = this.B; let c = 0; q.c = q.p.map((i, k) => { if (k && !this.bd.N[i].spot && !B.tr.includes(i)) c++; return c; }); },
  scMv(d) { const q = this.sc; if (!q) return; const k = cl(q.k + d, 0, q.p.length - 1); if (k === q.k) { if (d > 0) A.play('tick'); return; } q.k = k; A.play('hop'); this.scCard(); },
  /* 先の分かれ道で どちらを見るか */
  scFork() { const q = this.sc, n = q.p[q.p.length - 1], L = q.k >= q.p.length - 2 ? this.bd.next(n, this.B.bs) : []; return q.p.length < 90 && L.length > 1 ? L.map(l => l.b) : []; },
  scCard() {
    const q = this.sc, i = q.p[q.k], a = this.about(i), B = this.B, c = q.c[q.k], n = this.bd.N[i], e = this.uS, who = this.slots.filter(s => this.P(s).n === i && s !== this.me), tp = B.tp.find(t => t[0] === i), land = q.left && c === q.left && !n.spot && !B.tr.includes(i);
    e.querySelector('.cd').innerHTML = '<b style="--c:' + a.c + '">' + a.t + '</b><p><u>' + (!q.k ? 'いま ここ' : (n.spot || B.tr.includes(i) ? '' : c + 'マスめ　') + (land ? '<em>ここに 止まる</em>' : '')) + '</u><strong>' + a.n + '</strong><small>' + a.d + (tp ? '<br>注意　' + esc(this.nm(tp[1])) + 'の ' + (tp[3] ? 'ねばねばネット（停止・最大' + SG.itemLimits.web + '枚）' : '通せんぼ札（最大' + SG.itemLimits.toll + '枚・残り' + Math.min(tp[2], SG.itemLimits.passes) + '回）') : '') + (who.length ? '<br>' + who.map(s => esc(this.nm(s))).join('・') + 'が いる' : '') + (n.warp ? '<br>' + TW.Art.icon('warp') + ' ここから ワープできる' : '') + '</small></p>';
    const F = this.scFork(), f = e.querySelector('.fk'), m = this.bd.N[q.p[q.p.length - 1]]; if (f._k !== F.join()) { f._k = F.join(); f.innerHTML = F.length ? '<span>この先 分かれ道。どちらを 見る？</span>' + F.map(b => { const z = this.bd.N[b], an = Math.atan2(z.x - m.x, -(z.z - m.z)); return '<button data-b="' + b + '"><i style="transform:rotate(' + an.toFixed(2) + 'rad)">▲</i>' + (this.bd.d.lines[z.ln].n || '') + '</button>'; }).join('') : ''; f.querySelectorAll('button').forEach(b => { b.onclick = () => { A.play('ok'); this.scAdd(+b.dataset.b); }; }); }
    e.querySelectorAll('.mv').forEach(b => { const d = +b.dataset.d; b.disabled = d < 0 ? q.k <= 0 : q.k >= q.p.length - 1; });
  },
  scAdd(b) { const q = this.sc, n = q.p[q.p.length - 1]; q.k = q.p.length - 1; this.lane(b).forEach(i => q.p.push(i)); if (q.first === undefined && n === this.P(this.me).n && q.p.length > 1) q.k = 0; q.k = Math.min(q.p.length - 1, q.k + 1); this.scCnt(); this.scCard(); },
  scTick(dt) {
    const q = this.sc; if (!q) return; if (q.hold) { q.ht -= dt; if (q.ht <= 0) { q.ht = .13; this.scMv(q.hold); } }
    const y = Math.abs(I.x) > .5 ? Math.sign(I.x) : Math.abs(I.y) > .5 ? Math.sign(I.y) : 0; if (y) { q.jt = (q.jt === undefined ? 0 : q.jt) - dt; if (q.jt <= 0) { q.jt = q.js ? .14 : .32; q.js = 1; this.scMv(y); } } else { q.jt = 0; q.js = 0; }
    q.kk = U.damp(q.kk, q.k, 7, dt);
  },
  /* 下見のカメラ: 道の上を 上ぎみから 追う */
  scAt() { const q = this.sc, f = cl(q.kk, 0, q.p.length - 1), i = Math.min(q.p.length - 2, Math.floor(f)), u = f - i; if (q.p.length < 2) { const n = this.bd.N[q.p[0]]; return [n.x, n.y, n.z]; } const l = this.bd.linkOf(q.p[i], q.p[i + 1]); if (l) return SG.along(l.pts, u); const a = this.bd.N[q.p[i]], b = this.bd.N[q.p[i + 1]]; return [U.lerp(a.x, b.x, u), U.lerp(a.y, b.y, u), U.lerp(a.z, b.z, u)]; },
  scCam(base) { const p = this.scAt(), P0 = L.port; return { at: [p[0], p[1] + (P0 ? .4 : .9), p[2] + (P0 ? 1 : .4)], d: base * (P0 ? 1.18 : 1.42), p: P0 ? 47 : 42, yw: 0, fov: P0 ? 44 : 39 }; },
  /* 指で 道を なぞって動かす(景色を つかんで 引く感じ) */
  scDrag(k, p, e) {
    const q = this.sc, id = e.pointerId; if (k === 'down') { if (q.id !== undefined && q.id !== null) return true; q.id = id; q.px = p.x; q.py = p.y; q.ac = 0; q.mm = 0; return true; } if (q.id !== id) return true; if (k !== 'move') { q.id = null; if (e.type !== 'pointercancel' && q.mm < L.rem * .8) this.scTap(p); return true; }
    const a = this.bd.N[q.p[q.k]], j = Math.min(q.p.length - 1, q.k + 1), b = this.bd.N[q.p[j === q.k ? Math.max(0, q.k - 1) : j]], s = j === q.k ? -1 : 1, u = R.project(a.x, a.y, a.z), v = R.project(b.x, b.y, b.z), sx = (v.x - u.x) * s, sy = (v.y - u.y) * s, l2 = sx * sx + sy * sy || 1, dx = p.x - q.px, dy = p.y - q.py; q.px = p.x; q.py = p.y; q.mm += Math.hypot(dx, dy); q.ac -= (dx * sx + dy * sy) / l2; while (q.ac > .55) { q.ac -= 1; this.scMv(1); } while (q.ac < -.55) { q.ac += 1; this.scMv(-1); } return true;
  },
  /* マスを さわると そこへ */
  scTap(p) { const q = this.sc; let b = -1, bd = L.rem * 4; q.p.forEach((i, k) => { if (Math.abs(k - q.k) > 9) return; const n = this.bd.N[i], z = R.project(n.x, n.y + .2, n.z), d = Math.hypot(z.x - p.x, z.y - p.y); if (d < bd) { bd = d; b = k; } }); if (b >= 0 && b !== q.k) { q.k = b; A.play('hop'); this.scCard(); } },
  scKey(c) { if (/^(ArrowRight|ArrowUp|KeyD|KeyW)$/.test(c)) { this.scMv(1); return true; } if (/^(ArrowLeft|ArrowDown|KeyA|KeyS)$/.test(c)) { this.scMv(-1); return true; } if (/^(Escape|KeyK|KeyX|Backspace)$/.test(c)) { this.scEnd(); return true; } const f = this.scFork(), i = ['Digit1', 'Digit2', 'Digit3'].indexOf(c); if (i >= 0 && f[i] !== undefined) { this.scAdd(f[i]); return true; } if (/^(Enter|Space)$/.test(c)) { if (this.sc.w === 'way') this.scOk(); else this.scEnd(); return true; } return false; },

  /* ---------- 立体の印: 何マスめか ---------- */
  stepNo(n, t, col, big) { const p = this.cg.p * Math.PI / 180; R.save(); R.move(n.x, n.y + 1.12, n.z); R.ry(this.yaw || 0); R.rx(-p * .62); R.decal(R.label(t, { c: '#ffffff', o: col, w: t.length > 2 ? 320 : 128, h: 128, fs: t.length > 2 ? 78 : 96, ow: 22 }), (t.length > 2 ? 3 : 1.2) * (big || 1), 1.2 * (big || 1)); R.restore(); },
  pathNo(p, left, col, k0 = 0) { const { bd, B } = this, at = this.cg.at; let c = 0; for (let k = k0; k < p.length; k++) { const n = bd.N[p[k]], tr = B.tr.includes(p[k]); if (n.spot || tr) continue; c++; if (left && c > left) break; if (Math.hypot(n.x - at[0], n.z - at[2]) > FAR) continue; const me = c === left; if (me) { const b = Math.sin(R.t * 6) * .1; Mo.ring(n.x, n.y + .22, n.z, '#ffffff', 1.55 + b, .95); } if (!this.slots.some(s => this.P(s).n === p[k])) this.stepNo(n, String(c), me ? '#e5352d' : col, me ? 1.35 : 1); } },
  scDraw() { const q = this.sc, n = this.bd.N[q.p[q.k]]; this.pathNo(q.p, q.left, '#2a2033', 1); const b = Math.sin(R.t * 5) * .12; Mo.ring(n.x, n.y + .2, n.z, '#ffe14a', 1.7 + b, .95); R.save(); R.move(n.x, n.y + 2.6 + b, n.z); R.rx(Math.PI); R.at('rcone', 0, 0, 0, .34, .62, .34, '#ffe14a', { e: .8 }); R.restore(); },

  /* ---------- お店 ---------- */
  shopPan(d, s) {
    const g = this, p = g.P(s), sale = g.B.ev === 'sale', me = g.mine() && !g.demo, bag = p.it.map(k => SG.ITEM[k].e).join('') || 'からっぽ';
    const e = g.pan('<h4>' + (g.mine() ? 'ショップ' : esc(g.nm(s)) + 'が お買い物中') + '<small><b class="cn">' + p.c + '</b>　カバン ' + p.it.length + '/' + g.cap(s) + '</small></h4><div class="sg-sp">' + d.it.map((id, i) => { const q = SG.ware(id), c = g.price(id), no = !g.buyOk(s, id); return '<button data-i="' + i + '" class="' + (no ? 'no' : '') + '"><i>' + q.e + '</i><span>' + q.n + '</span><b class="cn' + (sale ? ' sl' : '') + '">' + c + '</b></button>'; }).join('') + '<aside class="pr-pocket"><strong>持ちもの</strong><div>' + bag + '</div></aside></div><div class="sg-sd"></div><button class="out">' + (d.n ? '店を出る' : '買わずに出る') + '</button>', 'shp' + (me ? '' : ' ro'));
    if (!me) return;
    e.querySelector('h4').append(e.querySelector('.out'));
    const D = e.querySelector('.sg-sd'), B = [...e.querySelectorAll('.sg-sp button')]; let cur = -1;
    const show = i => { D.scrollTop = 0; cur = i; B.forEach((b, k) => b.classList.toggle('on', k === i)); if (i < 0) { D.innerHTML = '<p class="hint">品物を選んで効果を確認。もう一度押すと購入できます。</p>'; return; } const id = d.it[i], q = SG.ware(id), c = g.price(id), full = SG.ITEM[id] && p.it.length >= g.cap(s), no = !g.buyOk(s, id); D.innerHTML = '<p><strong>' + q.e + ' ' + q.n + '</strong>' + SG.itemText(id, g.slots.length) + (SG.ITEM[id] ? '<em>' + g.how(id) + '</em>' : '') + '</p><button class="buy"' + (no ? ' disabled' : '') + '>' + (full ? 'カバンが いっぱい' : p.c < c ? 'コインが たりない' : '<b class="cn">' + c + '</b> で 買う') + '</button>'; const y = D.querySelector('.buy'); y.onclick = () => { if (no || g.W.ov) return; A.play('ok'); g.pan(''); g.say(''); g.send('buy', id); }; };
    B.forEach((b, i) => { b.onclick = () => { if (cur === i && g.buyOk(s, d.it[i])) { D.querySelector('.buy').click(); return; } A.play('ui'); show(i); g.nav = nv(); g.ni = g.nav.indexOf(D.querySelector('.buy')); if (g.ni < 0) g.ni = i; g.navOn(); }; }); const out = e.querySelector('.out'); out.onclick = () => { A.play('back'); g.pan(''); g.say(''); g.send('no'); };
    const nv = () => [...B, D.querySelector('.buy'), out].filter(b => b && !b.disabled); show(-1); g.nav = nv(); g.ni = 0; g.navOn(); this.back = () => out.click();
  },
  /* アイテムの つかいかた(番が おわるか) */
  how(id) { const q = SG.ITEM[id]; return q.ps ? '持っているだけで 効く' : q.dc ? 'つかって そのまま サイコロを ふる' : 'つかうと その番は おわり'; }
});

/* ---- 場面の見せ方を さしかえ ---- */
Object.assign(PV.way, {
  on(g, d, s) { A.play('pop'); g.wayPan(d, s); },
  cam: (g, d, el, s) => { const v = g.vp[s]; return { x: v.x, y: v.y, z: v.z, k: L.port ? 1.3 : 1.42, p: L.port ? 48 : 43 }; },
  dr(g, d, el, s) {
    if (g.sc) return; const n = g.bd.N[g.P(s).n], b = Math.sin(R.t * 7) * .16, CO = ['#1f5fc0', '#b0560a', '#1f7a4a', '#7a2f9a']; d.op.forEach((i, k) => { const l = g.bd.linkOf(n.i, i), p = SG.along(l.pts, .42), q = SG.along(l.pts, .62); R.save(); R.move(p[0], p[1] + .55 + b * .3, p[2]); R.ry(Math.atan2(q[0] - p[0], q[2] - p[2])); R.at('chev', 0, 0, b, 1.5, .16, 1.15, '#ffd23f', { e: .5 }); R.restore(); g.pathNo(g.lane(i, 12), g.W.T.left, CO[k % 4]); });
    if (d.w) { R.save(); R.move(n.x, n.y + 2.9 + b, n.z); R.rx(1.57); R.at('torust', 0, 0, 0, .6, .8, .6, '#7ae0ff', { e: 1 }); R.restore(); }
  }
});
PV.shop.on = (g, d, s) => { const sale = g.B.ev === 'sale'; if (!d.n) A.play('bell'); g.say('pon', d.n ? 'ほかにも どうだい？' : sale ? 'へい、いらっしゃい！ 今日は <b>ぜんぶ半額</b> だよ' : 'へい、いらっしゃい！ ゆっくり 見ていってね'); g.shopPan(d, s); };
PV.buy.on = (g, d, s) => { const q = SG.ware(d.id); A.play('buy'); g.say('pon', d.id === 'big' ? 'まいどあり！ これで アイテムが <b>' + g.cap(s) + 'つ</b> 持てるよ' : 'まいどあり！ <b>' + q.e + q.n + '</b>だよ'); };

/* 屋台のお店(ショップマス・よろず屋の となり)。店番の ポンが 立っている */
P.shop = (x, y, z, ry, o = {}) => {
  const at = R.at, N0 = { r: 0 }, W = '#ffffff', c = o.c || '#00a896'; R.save(); R.move(x, y, z); R.ry(ry); R.scl(.92);
  at('rbox', 0, .42, .42, 1.9, .84, .5, '#fff5e4', { p: 2, c2: R.mix(c, W, .55), s: 2.6 }); at('rbox', 0, .88, .42, 2.05, .12, .66, c); for (const k of [-1, 1]) { at('cyll', k * .95, 0, .62, .05, 2.05, .05, W, N0); at('cyll', k * .95, 0, -.5, .05, 2.2, .05, W, N0); }
  R.save(); R.move(0, 2.12, .1); R.rx(.2); at('rbox', 0, 0, 0, 2.3, .1, 1.5, c, { p: 2, c2: W, s: 2.2 }); R.restore(); for (let i = 0; i < 6; i++) at('sphl', -.95 + i * .38, 1.94, .82, .2, .13, .06, i % 2 ? W : c, N0);
  at('rbox', -.55, 1.06, .42, .34, .26, .3, '#ff6fa5'); at('sphl', -.1, 1.08, .42, .17, .17, .17, '#ffd23f', { g: 1 }); at('rcyl', .3, .94, .42, .13, .34, .13, '#6fc7ff', { g: .6 }); at('star', .66, 1.12, .42, .2, .08, .2, '#ffb02e', { g: .6 }); R.restore();
  P.pon(x - Math.sin(ry) * .22, y + .1, z - Math.cos(ry) * .22, ry, o.pose || {});
};
})();
