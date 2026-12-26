/* pen.js — ホワイトボードに かいた線と、ひらがなの入力
 *  線は「追記だけの文字列」で表す。だから 新しいところだけ送れば、ほかの人の画面でも 同じ絵が 育っていく
 *    !色太さXXYY … 新しい線の始まり(座標は2文字ずつ)  つづく2文字ずつ … 前の点からの ずれ(-31〜31)
 *    ( … 1本もどす   ) … ぜんぶ消す */
(function () {
'use strict';
const TW = window.TW, { U, R } = TW, TAU = Math.PI * 2;
const W = 512, H = 340, A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', IX = {}; [...A64].forEach((c, i) => { IX[c] = i; });
const COL = ['#2a2033', '#e5352d', '#ff8f1f', '#ffc21a', '#2fa85a', '#2f7cf6', '#8a4fd0', '#ff7fb0', '#94582f', '#ffffff'], WID = [5, 10, 20, 42];
const P2 = v => A64[v >> 6 & 63] + A64[v & 63];

/* 1枚のボード。str=線の文字列 */
class Ink {
  constructor() { this.t = R.dyn(W, H); this.cv = this.t.cv; this.g = this.t.g; this.reset(); }
  reset() { this.str = ''; this.pos = 0; this.L = []; this.bk = null; this.txt = null; this.pen = null; this.wipe(); }
  wipe() { const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); this.t.dirty = 1; }
  free() { R.freeDyn(this.t); }
  /* 文字列が のびた分だけ描く */
  set(str) { if (str === this.str) return; if (!str.startsWith(this.str)) { this.str = ''; this.pos = 0; this.L = []; this.bk = null; this.wipe(); } this.str = str; this.run(); }
  run() {
    const s = this.str; let i = this.pos, re = 0; for (;;) { const c = s[i]; if (c === undefined) break; if (c === '!') { if (s.length < i + 7) break; const l = { c: IX[s[i + 1]], w: IX[s[i + 2]], p: [[IX[s[i + 3]] * 64 + IX[s[i + 4]], IX[s[i + 5]] * 64 + IX[s[i + 6]]]], n: 0 }; this.L.push(l); i += 7; if (!re) this.stroke(l); } else if (c === '(') { this.L.pop(); re = 1; i++; } else if (c === ')') { this.bk = this.L; this.L = []; re = 1; i++; } else if (c === '*') { /* けす の とりけし */ if (this.bk) { this.L = this.bk; this.bk = null; } re = 1; i++; } else { if (s.length < i + 2) break; const l = this.L[this.L.length - 1]; if (l) { const q = l.p[l.p.length - 1]; l.p.push([q[0] + IX[c] - 31, q[1] + IX[s[i + 1]] - 31]); if (!re) this.stroke(l); } i += 2; } }
    this.pos = i; if (re) { this.wipe(); this.L.forEach(l => { l.n = 0; this.stroke(l, 1); }); }
  }
  stroke(l) {
    const g = this.g, p = l.p; g.strokeStyle = g.fillStyle = COL[l.c] || COL[0]; g.lineWidth = WID[l.w] || 8; g.lineCap = g.lineJoin = 'round'; if (!l.n) { g.beginPath(); g.arc(p[0][0], p[0][1], g.lineWidth / 2, 0, TAU); g.fill(); l.n = 1; }
    if (p.length > l.n) { g.beginPath(); for (let i = Math.max(1, l.n); i < p.length; i++) { const a = p[i - 1], b = p[i], z = p[i - 2] || a; g.moveTo((z[0] + a[0]) / 2, (z[1] + a[1]) / 2); g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); if (i === p.length - 1) g.lineTo(b[0], b[1]); } g.stroke(); l.n = p.length; } this.t.dirty = 1;
  }
  /* 大きな文字(CPU や ひとこと) */
  text(t, c = COL[0], k = 1) { const id = t + '|' + c + '|' + k; if (this.txt === id) return; this.txt = id; this.str = ''; this.pos = 0; this.L = []; this.wipe(); if (!t) return; const g = this.g, ch = [...t], n = Math.ceil(ch.length * k), rows = ch.length > 8 ? 2 : 1, per = Math.ceil(ch.length / rows), px = Math.min(170, 440 / per); g.font = '900 ' + px + 'px ' + R.FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; for (let i = 0; i < n; i++) { const r = i / per | 0, m = Math.min(per, ch.length - r * per), x = W / 2 + ((i % per) - (m - 1) / 2) * px * 1.02, y = H / 2 + (r - (rows - 1) / 2) * px * 1.15; g.save(); g.translate(x, y + Math.sin(i * 2.7) * px * .04); g.rotate(Math.sin(i * 3.1 + 1) * .05); g.fillText(ch[i], 0, 0); g.restore(); } this.t.dirty = 1; }
  /* 何行かの文字(1行ずつ 幅に合わせる) */
  lines(a, c = COL[0]) { const id = 'L' + a.join('\n') + c; if (this.txt === id) return; this.txt = id; this.str = ''; this.pos = 0; this.L = []; this.wipe(); const n = a.length; if (!n) return; const g = this.g, h = H * .9 / Math.max(2, n); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; a.forEach((t, i) => { let px = Math.min(h * .78, 78); g.font = '900 ' + px + 'px ' + R.FONT; const w = g.measureText(t).width; if (w > W * .92) { px *= W * .92 / w; g.font = '900 ' + px + 'px ' + R.FONT; } g.fillText(t, W / 2, H / 2 + (i - (n - 1) / 2) * h); }); this.t.dirty = 1; }
  /* ---- かく ---- */
  add(s) { this.str += s; this.run(); }
  down(x, y, c, w) { x = U.clamp(Math.round(x), 0, W); y = U.clamp(Math.round(y), 0, H); this.pen = [x, y]; this.add('!' + A64[c] + A64[w] + P2(x) + P2(y)); }
  move(x, y) { const q = this.pen; if (!q) return; x = U.clamp(Math.round(x), 0, W); y = U.clamp(Math.round(y), 0, H); if (Math.hypot(x - q[0], y - q[1]) < 3.2) return; let s = ''; while (q[0] !== x || q[1] !== y) { const m = Math.max(Math.abs(x - q[0]), Math.abs(y - q[1])), n = Math.ceil(m / 31), dx = Math.round((x - q[0]) / n), dy = Math.round((y - q[1]) / n); s += A64[dx + 31] + A64[dy + 31]; q[0] += dx; q[1] += dy; } this.add(s); }
  up() { this.pen = null; }
  undo() { if (this.L.length) this.add('('); else if (this.bk && this.bk.length) this.add('*'); } clear() { if (this.L.length) this.add(')'); }
}

/* ---------- CPUの絵 ---------- [色, 太さ, 形, 数…]  形: C=円(x,y,r,[はじめ,おわり]) E=だ円(x,y,rx,ry,[傾き]) L=曲線 P=折れ線 S=ぬる(だ円の中を ジグザグ x,y,rx,ry) */
/* 1本の線 → 文字列 */
const ln1 = (c, w, p) => { let s = ''; let q = p[0].map(Math.round); s += '!' + A64[c] + A64[w] + P2(U.clamp(q[0], 0, W)) + P2(U.clamp(q[1], 0, H)); q = [U.clamp(q[0], 0, W), U.clamp(q[1], 0, H)]; for (const r of p.slice(1)) { const x = U.clamp(Math.round(r[0]), 0, W), y = U.clamp(Math.round(r[1]), 0, H); while (q[0] !== x || q[1] !== y) { const m = Math.max(Math.abs(x - q[0]), Math.abs(y - q[1])), n = Math.ceil(m / 16), dx = Math.round((x - q[0]) / n), dy = Math.round((y - q[1]) / n); s += A64[dx + 31] + A64[dy + 31]; q[0] += dx; q[1] += dy; } } return s; };
/* 文字列 → [{c:色, w:太さ, p:[点…]}] と その逆 */
const dec = s => { const L = []; let i = 0, bk = []; while (i < s.length) { const c = s[i]; if (c === '!') { if (s.length < i + 7) break; L.push({ c: IX[s[i + 1]], w: IX[s[i + 2]], p: [[IX[s[i + 3]] * 64 + IX[s[i + 4]], IX[s[i + 5]] * 64 + IX[s[i + 6]]]] }); i += 7; } else if (c === '(') { L.pop(); i++; } else if (c === ')') { bk = L.slice(); L.length = 0; i++; } else if (c === '*') { L.length = 0; L.push(...bk); i++; } else { if (s.length < i + 2) break; const l = L[L.length - 1]; if (l) { const q = l.p[l.p.length - 1]; l.p.push([q[0] + IX[c] - 31, q[1] + IX[s[i + 1]] - 31]); } i += 2; } } return L; };
const encL = L => L.map(l => ln1(l.c, l.w, l.p)).join('');
const enc = D => { let s = ''; const ln = (c, w, p) => { s += ln1(c, w, p); };
  for (const [c, w, k, ...v] of D) { if (k === 'C' || k === 'E') { const e = k === 'E', rx = v[2], ry = e ? v[3] : v[2], ro = e ? v[4] || 0 : 0, a0 = e ? -1.6 : v[3] === undefined ? -1.6 : v[3], a1 = e || v[4] === undefined ? a0 + TAU + .12 : v[4], n = Math.max(8, Math.ceil(Math.abs(a1 - a0) * Math.max(rx, ry) / 14)), p = []; for (let i = 0; i <= n; i++) { const a = U.lerp(a0, a1, i / n), x = Math.cos(a) * rx, y = Math.sin(a) * ry; p.push([v[0] + x * Math.cos(ro) - y * Math.sin(ro), v[1] + x * Math.sin(ro) + y * Math.cos(ro)]); } ln(c, w, p); } else if (k === 'S') { const [x, y, rx, ry] = v, st = WID[w] * .8, p = []; let d = 1; for (let q = -ry + st * .5; q < ry - st * .3; q += st) { const h = rx * Math.sqrt(Math.max(0, 1 - q * q / (ry * ry))) - st * .5; if (h < 2) continue; p.push([x - h * d, y + q], [x + h * d, y + q]); d = -d; } if (p.length) ln(c, w, p); } else { const p = []; for (let i = 0; i < v.length; i += 2) p.push([v[i], v[i + 1]]); if (k === 'L' && p.length > 2) { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], q = p[i + 1], e = p[i + 2] || q; for (let j = 0; j < 6; j++) { const t = j / 6, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(z => .5 * (2 * b[z] + (q[z] - a[z]) * t + (2 * a[z] - 5 * b[z] + 4 * q[z] - e[z]) * t2 + (3 * b[z] - a[z] - 3 * q[z] + e[z]) * t3))); } } o.push(p[p.length - 1]); ln(c, w, o); } else ln(c, w, p); } }
  return s; };

/* ---------- ひらがな ---------- */
const kata = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96)), BIG = { ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お', ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', っ: 'つ', ゎ: 'わ', ゔ: 'ぶ', を: 'お', ぢ: 'じ', づ: 'ず' }, VOW = {}; ['あかさたなはまやらわがざだばぱぁゃ', 'いきしちにひみりぎじぢびぴぃ', 'うくすつぬふむゆるぐずづぶぷぅゅ', 'えけせてねへめれげぜでべぺぇ', 'おこそとのほもよろをごぞどぼぽぉょ'].forEach((s, i) => { for (const c of s) VOW[c] = 'あいうえお'[i]; });
/* くらべるときの形: カタカナ→ひらがな、小さい字→大きい字、のばす音→前の母音 */
const norm = s => { let o = ''; for (const c of kata(String(s || '')).replace(/[\s　・、。!！?？]/g, '')) { if (c === 'ー' || c === '〜' || c === '-') o += VOW[o[o.length - 1]] || ''; else o += BIG[c] || c; } return o.replace(/おう/g, 'おお').replace(/えい/g, 'ええ').replace(/([こそとのほもよろごぞどぼぽ])う/g, '$1お').replace(/([けせてねへめれげぜでべぺ])い/g, '$1え'); };
/* 画面の ひらがなキー(フリック と くり返しタップの両方で打てる) */
const KEY = [['あ', 'いうえお'], ['か', 'きくけこ'], ['さ', 'しすせそ'], ['た', 'ちつてと'], ['な', 'にぬねの'], ['は', 'ひふへほ'], ['ま', 'みむめも'], ['や', ' ゆ よ'], ['ら', 'りるれろ'], ['゛゜小', ''], ['わ', 'をんー '], ['ー', '']], SYM = KEY.slice(0, 11).concat([['ー', '、。？！']]), CYC = [];
for (const g of ['かが', 'きぎ', 'くぐ', 'けげ', 'こご', 'さざ', 'しじ', 'すず', 'せぜ', 'そぞ', 'ただ', 'ちぢ', 'つっづ', 'てで', 'とど', 'はばぱ', 'ひびぴ', 'ふぶぷ', 'へべぺ', 'ほぼぽ', 'やゃ', 'ゆゅ', 'よょ', 'あぁ', 'いぃ', 'うぅゔ', 'えぇ', 'おぉ', 'わゎ']) CYC.push([...g]);
const mark = c => { const g = CYC.find(g => g.includes(c)); return g ? g[(g.indexOf(c) + 1) % g.length] : c; };
const RO = { a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お', nn: 'ん', '-': 'ー' }; 'k:かきくけこ s:さしすせそ t:たちつてと n:なにぬねの h:はひふへほ m:まみむめも r:らりるれろ g:がぎぐげご z:ざじずぜぞ d:だぢづでど b:ばびぶべぼ p:ぱぴぷぺぽ l:ぁぃぅぇぉ x:ぁぃぅぇぉ c:かしくせこ q:くくくくく'.split(' ').forEach(q => { const [c, s] = q.split(':'); [...s].forEach((k, i) => { RO[c + 'aiueo'[i]] = k; }); });
Object.assign(RO, { ya: 'や', yu: 'ゆ', yo: 'よ', wa: 'わ', wo: 'を', shi: 'し', chi: 'ち', tsu: 'つ', fu: 'ふ', ji: 'じ', ja: 'じゃ', ju: 'じゅ', jo: 'じょ', je: 'じぇ', sha: 'しゃ', shu: 'しゅ', sho: 'しょ', she: 'しぇ', cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', che: 'ちぇ', fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ', va: 'ゔぁ', vi: 'ゔぃ', vu: 'ゔ', ve: 'ゔぇ', vo: 'ゔぉ', wi: 'うぃ', we: 'うぇ', ti: 'ち', tu: 'つ', thi: 'てぃ', dhi: 'でぃ', ltu: 'っ', xtu: 'っ', lya: 'ゃ', lyu: 'ゅ', lyo: 'ょ', xya: 'ゃ', xyu: 'ゅ', xyo: 'ょ' }); for (const [c, k] of Object.entries({ k: 'き', s: 'し', t: 'ち', n: 'に', h: 'ひ', m: 'み', r: 'り', g: 'ぎ', z: 'じ', j: 'じ', d: 'ぢ', b: 'び', p: 'ぴ' })) { RO[c + 'ya'] = k + 'ゃ'; RO[c + 'yu'] = k + 'ゅ'; RO[c + 'yo'] = k + 'ょ'; }
const ROK = Object.keys(RO), VW = 'aiueo';
/* ローマ字まじりの文 → ひらがな。とちゅうの字(k, sh など)は そのまま のこす。fin=おわり(のこった n は「ん」にして、ほかは けす)。ひらがなに できない字(漢字・記号)は けす。kj=漢字も そのまま のこす */
const rom = (s, fin, kj) => {
  let o = ''; s = kj ? String(s).replace(/[ａ-ｚＡ-Ｚ]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)) : kata(String(s).normalize('NFKC')).toLowerCase();
  for (let i = 0; i < s.length;) {
    if (!/[a-z]/.test(s[i])) { const c = s[i++]; if (kj) o += /[<>&\n]/.test(c) ? '' : c === '-' ? 'ー' : c; else if (/[ぁ-ゖ]/.test(c)) o += c; else if (/[ー〜~\-‐−―]/.test(c)) o += 'ー'; continue; }
    let j = i; while (j < s.length && /[a-z]/.test(s[j])) j++; let r = s.slice(i, j); const end = j >= s.length; i = j;
    while (r) {
      if (r[0] === 'n' && r[1] !== undefined && !(VW + 'y').includes(r[1])) { o += 'ん'; r = r.slice(r[1] === 'n' && !(r[2] && VW.includes(r[2])) ? 2 : 1); continue; }
      if (r.length > 1 && r[0] === r[1] && !(VW + 'n').includes(r[0])) { o += 'っ'; r = r.slice(1); continue; }
      let n = 3; for (; n; n--) if (r.length >= n && RO[r.slice(0, n)] && r.slice(0, n) !== 'nn') break; if (n) { o += RO[r.slice(0, n)]; r = r.slice(n); continue; }
      if (end && ROK.some(k => k.startsWith(r))) { if (!fin) o += r; else if (r === 'n') o += 'ん'; r = ''; } else r = r.slice(1);
    }
  }
  return o;
};
/* e=置く場所  o={max, on(text), go(text), ok:ボタンの文字, pc:1=パソコン(キーボードで打つ), ro:1=見せるだけ} */
class Kana {
  /* パソコン: ふつうの入力らん。ローマ字のまま打っても、日本語入力で変換しても、ひらがなで入る */
  pc1(e, o) {
    e.innerHTML = '<div class="kv"><input type="text" lang="ja" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"' + (o.ro ? ' readonly tabindex="-1"' : '') + '><button class="kx" data-x="del" aria-label="ぜんぶ けす" tabindex="-1">✕</button></div><button class="kg btn red" tabindex="-1">' + (o.ok || '決定') + '</button><p class="kh"></p>'; const f = this.inp = e.querySelector('input'); f.placeholder = o.ph || ''; f.setAttribute('aria-label', o.ph || 'こたえ'); this.kh = e.querySelector('.kh'); this.say(); if (o.ro) return;
    const keep = ev => ev.preventDefault(); e.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', keep)); e.querySelector('.kg').onclick = () => { if (this.cmp) f.blur(); this.go(); f.focus(); }; e.querySelector('[data-x=del]').onclick = () => { TW.Audio.play('tick'); this.clear(); f.focus(); };
    /* 日本語入力の とちゅうは さわらない。漢字に変換されたら、打ったときの よみに もどす */
    f.addEventListener('compositionstart', () => { this.cmp = { v: f.value, a: f.selectionStart, b: f.selectionEnd, r: '' }; }); f.addEventListener('compositionupdate', ev => { const c = this.cmp, d = ev.data || ''; if (c && /^[ぁ-ゖァ-ヶー〜a-zａ-ｚＡ-Ｚ]*$/i.test(d) && d) c.r = d; });
    f.addEventListener('compositionend', ev => { this.cw = [this.cmp, ev.data || '']; this.cmp = null; setTimeout(() => this.cend(), 0); });
    f.addEventListener('input', ev => { if (this.cmp || ev.isComposing) return; TW.Audio.play('tick'); this.fix(); }); f.addEventListener('focus', () => { TW.Input.keys = {}; });
    f.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.isComposing || ev.keyCode === 229) return; if (ev.key === 'Enter') { ev.preventDefault(); if (!ev.repeat) this.go(); } else if (ev.key === 'Escape') { ev.preventDefault(); f.blur(); if (TW.Input.onKey) TW.Input.onKey('Escape'); } else if (ev.key === 'Tab') ev.preventDefault(); }); f.focus({ preventScroll: true });
  }
  /* 変換が おわった: 漢字なら よみに もどす */
  cend() { if (!this.cw || this.cmp) return; const [c, d] = this.cw, f = this.inp; this.cw = null; if (c && c.r && !this.o.kj && /[^ぁ-ゖァ-ヶー〜a-zａ-ｚＡ-Ｚ\s　]/i.test(d)) { f.value = c.v.slice(0, c.a) + c.r + c.v.slice(c.b); const p = c.a + c.r.length; try { f.setSelectionRange(p, p); } catch (x) { /* */ } } this.fix(); }
  say(t) { this.kh.innerHTML = t || 'キーボードで 打って <b>Enter</b>'; this.kh.classList.toggle('er', !!t); clearTimeout(this.kt); if (t) this.kt = setTimeout(() => { if (this.inp) this.say(); }, 2600); }
  /* 打った字を ひらがなに そろえる */
  fix() {
    const f = this.inp, s = f.value; let c = f.selectionStart === null ? s.length : f.selectionStart, h = s.slice(0, c), t = s.slice(c); /* 「konna」と打っても「こんな」になる */ if (this.nn === c - 1 && /[aiueo]$/i.test(h) && h[c - 2] === 'ん') h = h.slice(0, -1) + 'n' + h.slice(-1); const n2 = /n$/.test(this.pv || '') && /nn$/i.test(h);
    const kj = this.o.kj; let a = rom(h, 0, kj), b = rom(t, 0, kj); const m = this.o.max, lost = !kj && /[^ぁ-ゖァ-ヶー〜a-zａ-ｚＡ-Ｚ\s　\-]/i.test(s), cnt = q => [...q.replace(/[a-z]/g, '')].length; if (cnt(a + b) > m) { while (cnt(a + b) > m && a) a = [...a].slice(0, -1).join(''); TW.Audio.play('ng'); this.say('<b>' + m + '文字</b>まで'); } else if (lost) this.say('<b>ひらがな</b>で 打ってね');
    this.nn = n2 ? a.length : -1; this.pv = a; if (f.value !== a + b) { f.value = a + b; try { f.setSelectionRange(a.length, a.length); } catch (x) { /* */ } } this.v = (a + b).replace(/[a-z]/g, ''); if (this.o.on) this.o.on(this.v);
  }
  constructor(e, o) {
    this.e = e; this.o = o; this.KY = o.sym ? SYM /* チャット用: 右下のキーで 、。？！ も打てる */ : KEY; this.v = ''; this.ro = ''; this.last = null; e.classList.toggle('pc', !!o.pc); if (o.pc) { this.pc1(e, o); return; } e.innerHTML = '<div class="kv"><b></b><i></i><button class="kx kn1" data-x="nx" aria-label="つぎの文字へ">▶</button><button class="kx" data-x="del" aria-label="1文字けす">⌫</button></div><div class="kk">' + this.KY.map((k, i) => '<button data-i="' + i + '">' + (k[0].length > 1 ? '<small>゛゜<br>小</small>' : o.sym && i === 11 ? 'ー<small>、。？！</small>' : k[0]) + '</button>').join('') + '</div><button class="kg btn red">' + (o.ok || '決定') + '</button><div class="kp"></div>'; this.b = e.querySelector('.kv b'); this.q = e.querySelector('.kv i'); this.pop = e.querySelector('.kp');
    e.querySelector('.kg').onclick = () => this.go(); e.querySelector('[data-x=del]').addEventListener('pointerdown', ev => { ev.preventDefault(); this.del(); }); /* 「なな」のように 同じキーを 続けて打つとき */ this.n1 = e.querySelector('.kn1'); this.n1.addEventListener('pointerdown', ev => { ev.preventDefault(); TW.Audio.play('tick'); this.last = null; this.draw(); }); e.querySelectorAll('.kk button').forEach(b => { const i = +b.dataset.i; let p0 = null, id = null; const dir = ev => { const p = TW.Layout.pt(ev), dx = p.x - p0.x, dy = p.y - p0.y, r = TW.Layout.rem * 1.5; return Math.hypot(dx, dy) < r ? 0 : Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 3) : dy < 0 ? 2 : 4; };
      b.addEventListener('pointerdown', ev => { ev.preventDefault(); TW.Audio.unlock(); id = ev.pointerId; p0 = TW.Layout.pt(ev); try { b.setPointerCapture(id); } catch (x) { /* */ } b.classList.add('on'); this.show(b, i, 0); }); b.addEventListener('pointermove', ev => { if (ev.pointerId === id && p0) this.show(b, i, dir(ev)); });
      const up = ev => { if (ev.pointerId !== id) return; const d = p0 && ev.type === 'pointerup' ? dir(ev) : -1; id = null; b.classList.remove('on'); this.pop.className = 'kp'; if (d >= 0) this.key(i, d); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', ev => ev.preventDefault()); b.addEventListener('touchstart', ev => ev.preventDefault(), { passive: false }); }); this.draw();
  }
  ch(i, d) { const k = this.KY[i]; return d ? (k[1][d - 1] || ' ') : k[0]; }
  show(b, i, d) { if (!this.KY[i][1]) return; const p = this.pop; p.className = 'kp on'; p.style.left = b.offsetLeft + b.offsetWidth / 2 + b.parentNode.offsetLeft + 'px'; p.style.top = b.offsetTop + b.offsetHeight / 2 + b.parentNode.offsetTop + 'px'; const h = [0, 1, 2, 3, 4].map(q => '<b class="d' + q + (q === d ? ' on' : '') + '">' + this.ch(i, q) + '</b>').join(''); if (this.ph !== h) { this.ph = h; p.innerHTML = h; } }
  key(i, d) {
    const A = TW.Audio, now = performance.now(); A.play('tick'); this.ro = ''; if (i === 9) { const l = this.v[this.v.length - 1]; if (l) this.v = this.v.slice(0, -1) + mark(l); this.last = null; this.draw(); return; } let c = this.ch(i, d); if (c === ' ') return;
    /* 同じキーを すばやく たたくと あ→い→う… */ const q = this.last; if (!d && q && q.i === i && now - q.t < 900 && this.KY[i][1] && this.v) { const row = [this.KY[i][0], ...this.KY[i][1]].filter(x => x !== ' '); q.n = (q.n + 1) % row.length; this.v = this.v.slice(0, -1) + row[q.n]; q.t = now; this.draw(); return; } if ([...this.v].length >= this.o.max) { A.play('ng'); return; } this.v += c; this.last = d ? null : { i, n: 0, t: now }; this.draw();
  }
  del() { TW.Audio.play('tick'); if (this.ro) this.ro = this.ro.slice(0, -1); else this.v = this.v.slice(0, -1); this.last = null; this.draw(); }
  go() { if (this.inp) { this.cend(); const v = [...rom(this.inp.value, true, this.o.kj).trim()].slice(0, this.o.max).join(''); if (!v) { TW.Audio.play('ng'); return; } this.clear(); this.o.go(v); return; } if (this.ro === 'n') this.v += 'ん'; this.ro = ''; const v = this.v; if (!v) { TW.Audio.play('ng'); return; } this.v = ''; this.last = null; this.draw(); this.o.go(v); }
  clear() { this.v = this.ro = ''; this.draw(); }
  /* 打ったばかりの字(もう一度 押すと 変わる字)に 下線 */
  tick() { if (this.inp) { /* ほかの所を さわったあとも、そのまま 打てるように */ if (!this.o.ro && !TW.Input.block && document.activeElement !== this.inp && (!document.activeElement || !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) this.inp.focus({ preventScroll: true }); return; } const on = !!this.last && performance.now() - this.last.t < 900; if (on !== this.pd) { this.pd = on; this.b.classList.toggle('pd', on); this.n1.classList.toggle('on', on); } }
  draw() { if (this.inp) { this.inp.value = this.v; this.nn = -1; this.pv = this.v; return; } this.tick(); const c = [...this.v], l = c.pop() || ''; this.b.innerHTML = c.join('') + '<u>' + l + '</u>'; const n = c.length + 1; this.b.className = (this.pd ? 'pd' : '') + (n > 18 ? ' xl' : n > 11 ? ' lg' : ''); this.q.textContent = this.ro || (this.v ? '' : this.o.ph || ''); if (this.o.on) this.o.on(this.v); }
  /* パソコンのキー(ローマ字) */
  type(c) {
    if (this.inp) { this.inp.focus({ preventScroll: true }); return true; } if (c === 'Backspace') { this.del(); return true; } if (c === 'Enter' || c === 'NumpadEnter') { this.go(); return true; } if (c === 'Minus') { if ([...this.v].length < this.o.max) this.v += 'ー'; this.draw(); return true; } const m = /^Key([A-Z])$/.exec(c); if (!m) return false; if ([...this.v].length >= this.o.max) { TW.Audio.play('ng'); return true; } const lc = m[1].toLowerCase(); let r = this.nn && 'aiueo'.includes(lc) ? 'n' + lc : this.ro + lc; this.nn = false; this.last = null;
    for (;;) { if (RO[r] && !(r === 'n')) { this.v += RO[r]; this.nn = r === 'nn'; r = ''; break; } if (r.length > 1 && r[0] === r[1] && !'aiueon'.includes(r[0])) { this.v += 'っ'; r = r.slice(1); continue; } if (r[0] === 'n' && r.length > 1 && !'aiueoyn'.includes(r[1])) { this.v += 'ん'; r = r.slice(1); continue; } if (r.length > 3) { r = r.slice(1); continue; } if (r.length > 1 && !Object.keys(RO).some(k => k.startsWith(r))) { r = r.slice(1); continue; } break; } this.ro = r; TW.Audio.play('tick'); this.draw(); return true;
  }
}
/* その文字は どのキーにあるか(ルール映像で キーを光らせる) */
const keyOf = c => { const b = (CYC.find(g => g.includes(c)) || [c])[0]; return KEY.findIndex(k => k[0] === b || k[1].includes(b)); };
TW.Pen = { Ink, enc, dec, encL, keyOf, CYC, COL, WID, W, H, norm, Kana, kata, rom };
})();
