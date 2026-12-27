/* board.js — ホワイトボードを使うゲームの土台(お絵かき・全員一致・ワードウルフ)
 *  ・かいた線は 自分の p に [世代, 全体の長さ, 何文字めから, 中身] で のせて送る。新しい所を いつも、古い所は 少しずつ くり返し送るので、
 *    通信が 抜けても、とちゅうから来ても、同じ絵になる
 *  ・ボードは それぞれのキャラが 手に持って、こちらに見せる */
(function () {
'use strict';
const TW = window.TW, { U, R, CD, Table, Pen } = TW, A = TW.Audio, H = TW.HUD, I = TW.Input, L = TW.Layout, PI = Math.PI, { TY, RS, EZ, SIT } = Table, at = R.at, N0 = { r: 0 }, cl = U.clamp, sm = U.smooth;
const { Ink, COL, WID, W, Kana } = Pen, PH = Pen.H;

class BT extends Table {
  setup() {
    this.inks = [null, null, null, null]; this.rx = [null, null, null, null]; this.txN = 0; this.txC = 0; this.pc = 0; this.pw = 1; this.gen = -1; const mk = c => { const e = document.createElement('div'); e.className = c; this.ui.appendChild(e); return e; }; this.ui.classList.add('btx'); this.uPn = mk('pn'); this.uKn = mk('kn'); this.uBg = mk('bt-top'); this.setup2();
  }
  setup2() {}
  dispose() { super.dispose(); this.inks.forEach(k => k && k.free()); }
  ink(s) { return this.inks[s] || (this.inks[s] = new Ink()); }
  /* 新しいボードにする番号。変わったら みんな まっさらになる */
  boardGen() { return this.W.G.dg || 0; }
  sync() { const g = this.boardGen(); if (this.gen !== g) { this.gen = g; this.inks.forEach(k => k && k.reset()); this.rx = [null, null, null, null]; this.txC = 0; this.back2(); } }
  /* かいている とちゅうで 落ちて 入り直しても、かきかけの絵が 消えないように、この端末に おぼえておく */
  inkK() { return TW.Net.code + ':' + this.cfg.n + ':' + this.gen; }
  back2() { if (!this.onl || this.demo || !this.in) return; const q = U.store.get('ink', null); if (q && q.k === this.inkK() && typeof q.s === 'string' && q.s) this.ink(this.me).set(q.s); }
  keep2(s) { const t = performance.now(); if (this.kpS === s || t - (this.kpT || 0) < 700) return; this.kpS = s; this.kpT = t; U.store.set('ink', { k: this.inkK(), s }); }

  /* ---------- 通信 ---------- */
  packP() {
    this.sync(); const o = super.packP(), k = this.inks[this.me]; if (!this.onl || !k || !k.str || !this.in || !this.sending()) return o; const s = k.str, n = s.length, g = this.boardGen(); this.keep2(s); this.txN++; const nw = n !== this.txL; if (nw) { this.txL = n; this.txT = performance.now(); } const act = performance.now() - (this.txT || 0) < 1600;
    if (act && this.txN % 4) { const f = Math.max(0, n - 260); o.b = [g, n, f, s.slice(f)]; } else if (this.txN % 4 === 0) { if (this.txC >= n) this.txC = 0; o.b = [g, n, this.txC, s.slice(this.txC, this.txC + 420)]; this.txC += 420; } return o;
  }
  sending() { return true; }
  recvP(from, p) { super.recvP(from, p); if (p.b && this.W.o[from] === 'h' && from !== this.me) this.inB(from, p.b); }
  inB(s, [g, n, f, d]) { this.sync(); if (g !== this.gen) return; let b = this.rx[s]; if (!b || b.g !== g) b = this.rx[s] = { g, a: [], n: 0, s: '' }; for (let i = 0; i < d.length; i++) if (b.a[f + i] === undefined) b.a[f + i] = d[i]; let k = b.n; while (b.a[k] !== undefined) k++; if (k > b.n) { b.s += b.a.slice(b.n, k).join(''); b.n = k; } b.tot = n; }
  /* 受けとった線を 見えるようにする */
  show2(s) { const b = this.rx[s]; if (b && b.g === this.boardGen()) this.ink(s).set(b.s); }

  /* ---------- かく画面 ----------
   * pen({on, cols:えらべる色の番号, done:ボタンの文字, go(), ttl}) を毎フレーム呼んでよい */
  pen(o) {
    const on = !!o, key = on ? [o.cols.join(), o.done, o.k || o.ttl, o.wid ? 1 : 0, o.one ? 1 : 0].join('|') : ''; if (this.kk.pn !== key) {
      this.kk.pn = key; this.kk.pt = ''; const e = this.uPn; e.className = 'pn' + (on ? ' on' + (o.ttl ? ' tt' : '') + (o.cols.length > 6 ? '' : ' n1') : ''); this.ui.classList.toggle('pnon', on); this.sk = null; if (!on) { e.innerHTML = ''; return; } this.pc = o.cols[0]; this.pw = o.wid ? 0 : 1; e.innerHTML = '<div class="ph">' + o.ttl + '</div><div class="pl' + (o.cols.length > 6 ? ' w2' : '') + '">' + o.cols.map(c => '<button data-c="' + c + '" class="' + (c === 9 ? 'er' : '') + '" style="--c:' + COL[c] + '" aria-label="' + (c === 9 ? '消しゴム' : '色') + '">' + (c === 9 ? TW.Art.icon('erase') : '') + '</button>').join('') + '</div><div class="pc"></div><div class="pr">' + (o.wid ? WID.map((w, i) => '<button data-w="' + i + '" aria-label="太さ"><i style="width:' + [.5, .9, 1.4, 2.1][i] + 'rem;height:' + [.5, .9, 1.4, 2.1][i] + 'rem"></i></button>').join('') : '') + '<button data-u aria-label="1本もどす">' + TW.Art.icon('back') + '<small>もどす</small></button><button data-x aria-label="ぜんぶ消す">' + TW.Art.icon('bin') + '<small>けす</small></button>' + (o.done ? '<button class="btn red" data-ok>' + o.done + '</button>' : '') + (o.ex ? '<button class="ex" data-ex>' + o.ex + '</button>' : '') + '</div>'; const exb = e.querySelector('[data-ex]'); if (exb) exb.onclick = () => { if (!this.demo && !I.block && this.penEx) this.penEx(); };
      const k = this.ink(this.me), c = e.querySelector('.pc'); c.appendChild(k.cv); if (o.gd) c.className = 'pc ' + o.gd; const mark = () => { e.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('on', +b.dataset.c === this.pc)); e.querySelectorAll('[data-w]').forEach(b => b.classList.toggle('on', +b.dataset.w === this.pw)); }; mark(); e.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => { if (this.demo) return; this.pc = +b.dataset.c; if (this.pc === 9 && this.pw < 2) this.pw = 3; else if (this.pc !== 9 && this.pw === 3) this.pw = o.wid ? 0 : 1; A.play('tick'); mark(); }; }); e.querySelectorAll('[data-w]').forEach(b => { b.onclick = () => { if (this.demo) return; this.pw = +b.dataset.w; A.play('tick'); mark(); }; });
      const u = e.querySelector('[data-u]'), x = e.querySelector('[data-x]'), ok = e.querySelector('[data-ok]'); /* もとからある線(penLo 本)は 消さない */ const lo = () => this.penLo || 0; u.onclick = () => { if (this.demo) return; A.play('tick'); const k0 = this.ink(this.me); /* けすの あとは、もどすで 元どおりになる */ if (k0.L.length > lo() || (!lo() && !k0.L.length)) k0.undo(); }; x.onclick = () => { if (this.demo) return; A.play('drop'); const k0 = this.ink(this.me); if (lo()) while (k0.L.length > lo()) k0.undo(); else k0.clear(); }; /* 手のひらが 当たって 終わってしまわないように、かいている間と 直後は きかない。押したら まず たしかめる */ if (ok) ok.onclick = () => { ok.blur(); if (this.demo || I.block || this.sk !== null || performance.now() - (this.skT || 0) < 450) return; if (o.cf === 0 || !this.ink(this.me).L.length) { if (this.penGo) this.penGo(); return; } this.penAsk(o); };
      /* 指の場所 → ボードの場所(画面が回っていても 同じ) */ const pos = ev => { const [u, v] = L.inn(c, ev); return [u * W, v * PH]; };
      c.addEventListener('pointerdown', ev => { if (I.block || this.demo || (ev.target.closest && ev.target.closest('.pcf'))) return; ev.preventDefault(); A.unlock(); this.penAsk(null); if (this.sk !== null && this.sk !== undefined) this.ink(this.me).up(); this.sk = ev.pointerId; try { c.setPointerCapture(ev.pointerId); } catch (z) { /* */ } const [x0, y0] = pos(ev), k0 = this.ink(this.me); /* 1本だけのゲームでは、かき直すと 前の線が消える */ if (o.one && k0.L.length > lo()) k0.undo(); k0.down(x0, y0, this.pc, this.pw); }); c.addEventListener('pointermove', ev => { if (ev.pointerId !== this.sk) return; const E = ev.getCoalescedEvents ? ev.getCoalescedEvents() : []; for (const z of E.length ? E : [ev]) { const [x1, y1] = pos(z); this.ink(this.me).move(x1, y1); } }); const up = ev => { if (ev.pointerId !== this.sk) return; this.sk = null; this.skT = performance.now(); this.ink(this.me).up(); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('touchstart', ev => ev.preventDefault(), { passive: false }); c.addEventListener('contextmenu', ev => ev.preventDefault());
    } if (on) { this.penGo = o.go; this.penEx = o.exGo; if (o.k) { const h = this.uPn.querySelector('.ph'); if (h && this.kk.pt !== o.ttl) { this.kk.pt = o.ttl; h.innerHTML = o.ttl; } } else this.kk.pt = ''; }
  }

  /* 「これで できあがり？」。まん中に 出すので、手のひらでは 押せない。つづきを かくと 消える */
  penAsk(o) {
    const c = this.uPn.querySelector('.pc'), q = c && c.querySelector('.pcf'); if (q) q.remove(); if (!o || !c) return; A.play('ui'); const e = document.createElement('div'); e.className = 'pcf'; e.innerHTML = '<b>' + (o.cq || 'これで できあがり？') + '</b><div><button data-no>まだ かく</button><button data-yes>' + (o.cy || o.done) + '</button></div>'; c.appendChild(e); const t0 = performance.now(), stop = ev => ev.stopPropagation(); for (const n of ['pointerdown', 'touchstart', 'pointerup']) e.addEventListener(n, stop); e.querySelector('[data-no]').onclick = () => { A.play('tick'); e.remove(); }; e.querySelector('[data-yes]').onclick = () => { if (performance.now() - t0 < 250 || this.demo || I.block) return; e.remove(); if (this.penGo) this.penGo(); };
  }

  /* ---------- ひらがなの入力 ---------- */
  kana(o) { const on = !!o, pc = on && L.kb(), key = on ? o.id + (pc ? 'p' : '') : ''; if (this.kk.kn !== key) { this.kk.kn = key; this.uKn.className = 'kn' + (on ? ' on ' + (o.c || '') : ''); if (on) { this.kn = new Kana(this.uKn, { max: o.max, ok: o.ok, ph: o.ph, pc, kj: o.kj, ro: this.demo, go: v => { if (I.block || this.demo) { this.kn.v = v; this.kn.draw(); return; } this.knGo(v); } }); } else { this.uKn.innerHTML = ''; this.kn = null; } } if (this.kon !== on) { this.kon = on; this.ui.classList.toggle('kon', on); } if (on) { this.knGo = o.go; this.kn.tick(); } }
  key(c) { if (this.kon && this.kn && c !== 'Escape' && !this.demo && this.kn.type(c)) return true; return super.key(c); }

  /* ---------- 机のまわりの ホワイトボード ----------
   * o={w:はば, y:高さ, r:机の中心からの距離, to:[x,z] 向ける先, back:1=うら向き, k:出てくる具合} */
  board3(s, o = {}) {
    const q = this.seat(s), k = o.k === undefined ? 1 : o.k; if (k <= .02) return; const w = o.w || .9, h = w * PH / W, r = o.r || RS - .42, x = o.x === undefined ? q.ux * r : o.x, z = o.z === undefined ? q.uz * r : o.z, to = o.to || [0, 0], ry = Math.atan2(to[0] - x, to[1] - z) + (o.back ? PI : 0) + (o.turn || 0); R.save(); R.move(x, (o.y || 1) - (1 - k) * .3, z); R.ry(ry); if (o.tilt) R.rx(o.tilt); R.scl(k); at('rbox', 0, 0, -.022, w + .07, h + .07, .04, o.fr || this.col(s), { g: .6 }); at('box', 0, 0, .001, w, h, .012, '#ffffff', N0); at('rbox', 0, -h / 2 - .05, .02, w * .5, .035, .06, '#d8d4e6'); R.save(); R.move(0, 0, .0095); R.decal((o.ink || this.ink(s)).t, w, h); R.restore(); const f = TW.Mo.SP[this.who(s).sp].fur; if (!o.nh) for (const e of [-1, 1]) at('sphl', e * (w / 2 + .035), -h * .12, .01, .075, .085, .075, f); R.restore();
  }

  /* ---------- みんなの ボードを いっぺんに見る ならび ----------
   * 正面の人は 少し高く、となりは 真ん中、自分のは 手前の低い所(おたがいに かくれない)。dx=右へずらす(右に キーが出るとき) */
  cam4(dx = 0) { return dx ? { eye: [dx, 1.85, 5.1], at: [dx, .92, -.2], k: 5, f: .96 } : { eye: [0, 1.75, 4.2], at: [0, .98, -.2], k: 5, f: .93 }; }
  op4(s) { return this.seat(s).uz < -.55; }
  b4(s) { const q = this.seat(s), op = this.op4(s); return s === this.my ? { w: 1.04, x: 0, z: 1.62, y: .8, to: [0, 9], tilt: -.34 } : { w: op ? 1.32 : 1, x: q.x * .93, z: q.z * .93 + .5, y: op ? 1.47 : 1.06, to: [0, 5.4] }; }
  tag4(s) { const b = this.b4(s); return [b.x, b.y - (this.op4(s) ? .53 : .44), b.z + .04]; }
  /* ボードを 前に かかげる(こちらを向いて 立つ)。o=つけたす表情など */
  pose4(s, o, up = 0) { const q = this.seat(s); return Object.assign({ ry: Math.atan2(-q.x, 5.4 - q.z), y: SIT + (this.op4(s) ? .74 : .42) + up, armL: [.6, 1.1], armR: [.6, 1.1] }, o); }
  /* ---------- 投票の矢印(cam4 で 見ているとき) ----------
   * 頭の上から 頭の上へ。自分が かかわる分は、板の文字や絵に かぶらないように 板のかどを 結ぶ */
  tip(s) { const q = this.seat(s); return s === this.my ? [0, 1.12, 1.55] : [q.x * .98, this.op4(s) ? 2.54 : 2.1, q.z * .98 + .1]; }
  arw(a, b) {
    const me = this.my; if (a !== me && b !== me) { const A0 = this.tip(a), B0 = this.tip(b); return [A0, [(A0[0] + B0[0]) / 2, Math.max(A0[1], B0[1]) + .35, (A0[2] + B0[2]) / 2], B0]; }
    const k = a === me ? b : a, p = this.b4(k), out = a === me, h = p.w * .33; let P; if (this.op4(k)) { const g = out ? -1 : 1; P = [[g * .36, 1.14, 1.55], [g * 1.02, 1.72, .3], [g * p.w * .43, p.y + h + .05, p.z + .05]]; } else { const g = Math.sign(p.x) || 1, y = out ? 0 : -.16; P = [[g * .44, 1.13 + y, 1.56], [p.x * .62, 1.62 + y, 1.15], [p.x - g * p.w * .5, p.y + h + y, p.z + .1]]; }
    return out ? P : P.reverse();
  }
  /* 板や 絵を そのまま おしても 投票できるように、見えないボタンを かさねる。L2=[[番号(-1=自分の), まんなか, はば, 高さ]]。null で なくなる */
  taps(L2, on) {
    const P = this.tpE || (this.tpE = []), n = L2 && !this.demo ? L2.length : 0; this.tpO = n ? on : null;
    for (let i = 0; i < Math.max(n, P.length); i++) {
      let b = P[i]; if (i >= n) { if (b.style.display !== 'none') b.style.display = 'none'; continue; }
      if (!b) { let x0 = 0, y0 = 0; b = P[i] = document.createElement('button'); b.className = 'c-tap'; b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); b.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; }); /* 指を すべらせて 見まわしたときは、おしたことに しない */ b.onclick = e => { b.blur(); if (I.block || this.demo || !this.tpO || Math.hypot(e.clientX - x0, e.clientY - y0) > 16) return; A.unlock(); const v = +b.dataset.v; if (v < 0) { A.play('ng'); H.banner('自分には 投票できないよ', 'sub', 1200); return; } A.play('ok'); this.tpO(v); }; this.uH.after(b); }
      const [v, c, w, h] = L2[i], p = R.project(c[0] - w / 2, c[1] + h / 2, c[2]), q = R.project(c[0] + w / 2, c[1] - h / 2, c[2]); b.dataset.v = v; b.style.display = p.ok && q.ok ? '' : 'none'; b.style.transform = 'translate(' + p.x.toFixed(0) + 'px,' + p.y.toFixed(0) + 'px)'; b.style.width = Math.max(0, q.x - p.x).toFixed(0) + 'px'; b.style.height = Math.max(0, q.y - p.y).toFixed(0) + 'px';
    }
  }
  /* cam4 で ならべた みんなの板(ok=えらべる人) */
  tap4(ok, on) { this.taps(ok ? this.slots.filter(s => s === this.me || ok(s)).map(s => { const b = this.b4(s); return [s === this.me ? -1 : s, [b.x, b.y, b.z], b.w, b.w * PH / W]; }) : null, on); }
  arrows(V, el, st = .45) {
    V.forEach(([a, b], i) => { if (a < 0) return; const t = (el - .4 - i * st) / .35; if (t <= 0) return; const [A0, m, B0] = this.arw(a, b), k = sm(0, 1, t), c = this.col(a), at1 = u => [0, 1, 2].map(x => (1 - u) * (1 - u) * A0[x] + 2 * u * (1 - u) * m[x] + u * u * B0[x]); let q = A0; for (let j = 1; j <= 10; j++) { const z = at1(j / 10 * k); R.limb(q[0], q[1], q[2], z[0], z[1], z[2], .035, c, { e: .5, r: 0, ns: true }); q = z; } at('sphl', q[0], q[1], q[2], .1, .1, .1, c, { e: .6, r: 0 }); });
  }
}
TW.BT = BT;
/* 題やことばを えらぶとき: まだ使っていない番号を n 個 */
TW.pickN = (len, used, n) => { let a = [...Array(len).keys()].filter(i => !used.includes(i)); if (a.length < n) { used.length = 0; a = [...Array(len).keys()]; } return TW.shuf(a).slice(0, n); };
})();
