/* edit.js — みんなでクイズを作る: ロビーの「クイズ作り」の欄と、作る画面
 *
 *  流れ: クイズを作る → 問題を追加 → 問題文・答え(2〜8つ か 手書き)・正解・考える時間・画像 → できた → … → 題名をつけて 完成
 *  ・書いたことは すぐに この端末へ おぼえる。とちゅうで閉じても、つぎに「作りかけ」から 続けられる
 *  ・漢字も 打つので、文字は 端末の ふつうのキーボードで 入れる。キーボードが 出ている間も、打っている らんが 見えるように する */
(function () {
'use strict';
const TW = window.TW, { U, Net: N, Audio: A, Layout: L, Input: I, Mo, HUD: H, FX, QZ: Z, QS: S } = TW, App = TW.App, D = TW.GAMES.mina, CC = Z.CC, ic = TW.Art.icon, esc = U.esc;
const $ = id => document.getElementById(id), X = '<button class="x" aria-label="閉じる">✕</button>', awn = '<span class="awn" style="--c1:' + D.cols[0] + ';--c2:' + D.cols[1] + '"></span>', mins = s => '約' + Math.max(1, Math.round(s / 60)) + '分', tap = (e, f) => { e.onclick = ev => { A.unlock(); f(ev); }; };

/* ================ ロビーの「クイズ作り」 ================ */
/* 「やりたい」の しるし。クイズの番号から 計算した マイナスの数(ほかの しるしと ぶつからない) */
const code = h => -(10 + parseInt(h.replace(/[^a-z0-9]/g, '').slice(0, 6), 36));
D.wish = o => o && o.qz && o.qz[0] ? code(o.qz[0][2]) : -1; D.wishN = o => o && o.qz && o.qz[0] ? o.qz[0][3] : D.n; D.hd = o => Z.ttl(Z.optFix(o)); D.take = o => { App.copt.mina = JSON.parse(JSON.stringify(o)); };
const play = R => { App.copt.mina = Object.assign(App.copt.mina || {}, { qz: R }); App.openRule('mina'); };
const meta = (n, sec, im, hd) => '<span>' + n + '問</span><span>' + mins(sec * .62 + n * 9) + '</span>' + (im ? '<span>' + ic('photo') + im + '</span>' : '') + (hd ? '<span>' + ic('pencil') + hd + '</span>' : '');
/* 単語カードの たば 1つ */
const card = (r, o) => '<div class="mq-c' + (o.w ? ' wip' : '') + (o.hi ? ' hi' : '') + '"' + (r ? ' data-h="' + r[2] + '"' : '') + ' style="--c:' + (o.c || D.cols[0]) + '"><s></s><div class="tx"><b>' + esc(o.t || '題名は まだ') + '</b><small>' + (o.w ? '<em>作りかけ</em>' : '') + o.m + '</small></div><div class="bt">' + o.b + '</div><span class="vt"></span></div>';
let hiId = '';
App.minaTab = (box, sl) => {
  const h = N.isHost(), go = h ? '遊ぶ' : 'やりたい！', me = Z.L.map(m => [m.id, m.h, m.t, m.ok, m.n, m.sec, m.im, m.hd]), O = S.others(), key = JSON.stringify([h, N.online, me, O.map(o => [o.k, o.nm, o.sp, o.e, o.on, o.L]), hiId, Z.on, Z.mem]);
  if (box.dataset.k !== 'mina' || box._mq !== key) {
    const y = box.dataset.k === 'mina' ? box.scrollTop : 0; box.dataset.k = 'mina'; box._mq = key; const own = Z.L.filter(m => m.ok), wip = Z.L.filter(m => !m.ok), all = own.map(m => S.ref(m)).concat(...O.map(o => o.L.map(q => q.r)));
    const mc = m => card(m.ok ? S.ref(m) : null, { t: m.t, w: !m.ok, hi: m.id === hiId, m: meta(m.n, m.sec, m.im, m.hd), b: m.ok ? '<button data-ed="' + m.id + '">直す</button><button class="r" data-go="' + m.id + '">' + go + '</button>' : '<button class="y" data-ed="' + m.id + '">つづきを 作る</button>' });
    box.innerHTML = '<div class="mq-tab"><button class="mq-new" id="mqNew"><span class="pk"><i></i><i></i><i>？</i></span><span class="tx"><b>クイズを 作る</b><small>問題と 答えを 自分で 考えよう。画像も つけられる</small></span><u>' + ic('plus') + '</u></button>'
      + (Z.on ? '<h4>' + '自分のクイズ</h4><div class="mq-ls own">' + (wip.concat(own).map(mc).join('') || '<p class="no">まだ ないよ。「クイズを 作る」を おしてみよう</p>') + '</div>' : '')
      + (N.online ? '<h4>パーティーの みんなのクイズ</h4>' + (O.length ? O.map(o => '<div class="mq-who" style="--c:' + TW.FFA[o.k] + '"><i>' + Mo.SP[o.sp].e + '</i><b>' + esc(o.nm) + '</b><small>' + (!o.on ? 'まっています…' : o.e >= 0 ? '作っています…' + (o.e ? '（' + o.e + '問 できた）' : '') : o.L.length ? '' : 'まだ ありません') + '</small></div>' + (o.L.length ? '<div class="mq-ls">' + o.L.map(q => card(q.r, { t: q.r[3], c: TW.FFA[o.k], m: meta(q.r[5], q.r[6], q.im, q.hd), b: '<button class="r" data-r="' + q.r[2] + '">' + go + '</button>' })).join('') + '</div>' : '')).join('') : '<p class="no">友だちが 入ると、友だちの作ったクイズも ここに ならぶよ</p>') : '')
      + (h && all.length > 1 ? '<button class="mq-mix" id="mqMix">' + ic('cards') + '<span>まぜて 遊ぶ<small>いくつかの クイズを えらんで、1回で 遊べる</small></span></button>' : '')
      + '<h4>見本</h4><div class="mq-ls">' + Z.SMP.map(s => { const z = Z.smp(s.h); return card(S.smp(s), { t: s.t, c: '#8a93b8', m: meta(z.q.length, z.q.reduce((a, q) => a + q.s, 0), z.q.filter(q => q.im).length, z.q.filter(q => q.k).length), b: '<button class="r" data-s="' + s.h + '">' + go + '</button>' }); }).join('') + '</div><button class="mq-fl" id="mqFl">' + ic('file') + 'ファイルから クイズを 入れる</button>' + (Z.mem ? '<p class="no">この端末では 保存できません。ページを 閉じると 作ったクイズは 消えます</p>' : '') + '</div>'; box.scrollTop = y;
    tap($('mqNew'), () => { A.play('ok'); open(null); }); box.querySelectorAll('[data-ed]').forEach(b => tap(b, () => { A.play('ui'); open(b.dataset.ed); })); box.querySelectorAll('[data-go]').forEach(b => tap(b, () => { A.play('ui'); const m = Z.meta(b.dataset.go); if (m) play([S.ref(m)]); })); box.querySelectorAll('[data-s]').forEach(b => tap(b, () => { A.play('ui'); play([S.smp(Z.SMP.find(s => s.h === b.dataset.s))]); })); box.querySelectorAll('[data-r]').forEach(b => tap(b, () => { A.play('ui'); const r = [].concat(...S.others().map(o => o.L)).find(q => q.r[2] === b.dataset.r); if (r) play([r.r]); }));
    if ($('mqMix')) tap($('mqMix'), () => { A.play('ui'); mix(); }); tap($('mqFl'), () => { A.play('ui'); pick('.txt,.json,text/plain', readF); });
  }
  box.querySelectorAll('.mq-c[data-h]').forEach(e => { const c = code(e.dataset.h), v = e.querySelector('.vt'), s = sl.map((m, k) => m && m.v === c ? '<i style="--vc:' + TW.FFA[k] + '">' + Mo.SP[m.sp].e + '</i>' : '').join(''); if (v.innerHTML !== s) v.innerHTML = s; });
};
/* いくつか えらんで まぜる */
let mx = new Set();
function mix() {
  const all = Z.L.filter(m => m.ok).map(m => S.ref(m)).concat(...S.others().map(o => o.L.map(q => q.r)), Z.SMP.map(s => S.smp(s))); mx = new Set([...mx].filter(h => all.some(r => r[2] === h))); if (!mx.size) all.filter(r => r[0] >= 0).slice(0, 8).forEach(r => mx.add(r[2]));
  const m = App.modal(awn + X + '<div class="in" style="--c1:' + D.cols[0] + '"><h3>まぜて 遊ぶ</h3><p class="mq-p1">遊びたい クイズを えらんでね（8つまで）</p><div class="mq-pk">' + all.map(r => '<button data-h="' + r[2] + '"><i></i><span><b>' + esc(r[3]) + '</b><small>' + esc(r[4]) + '　' + r[5] + '問</small></span></button>').join('') + '</div></div><div class="foot"><p id="mxN"></p><button class="btn red" id="mxG">これで 遊ぶ</button></div>');
  const re = () => { const R = all.filter(r => mx.has(r[2])); m.querySelectorAll('.mq-pk button').forEach(b => b.classList.toggle('on', mx.has(b.dataset.h))); $('mxN').innerHTML = '<b>' + R.length + 'つ・' + R.reduce((a, r) => a + r[5], 0) + '問</b>'; $('mxG').disabled = !R.length; }; re();
  m.querySelectorAll('.mq-pk button').forEach(b => { b.onclick = () => { const k = b.dataset.h; if (mx.has(k)) mx.delete(k); else if (mx.size >= 8) { A.play('ng'); App.toast('まぜられるのは 8つまでです'); return; } else mx.add(k); A.play('tick'); re(); }; }); $('mxG').onclick = () => { A.play('ok'); App.closeModal(); play(all.filter(r => mx.has(r[2]))); };
}
/* ファイルを えらんでもらう */
let fin = null; function pick(ac, f) { if (fin) fin.remove(); fin = document.createElement('input'); fin.type = 'file'; fin.accept = ac; fin.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0'; fin.onchange = () => { const q = fin.files && fin.files[0]; if (q) f(q); }; document.body.appendChild(fin); fin.click(); }
async function readF(f) { try { const z = await Z.readFile(f); await Z.put(z); hiId = z.id; A.play('coin'); App.toast('「' + (z.t || '題名なし') + '」を 入れました'); } catch (e) { A.play('ng'); App.toast('このファイルは クイズでは ないようです', 3600); } }

/* ================ 作る画面 ================ */
const mq = document.createElement('section'); mq.id = 'mq'; mq.hidden = true; mq.innerHTML = '<span class="awn" style="--c1:' + D.cols[0] + ';--c2:' + D.cols[1] + '"></span><header></header><div class="bd"></div><footer></footer>'; $('app').insertBefore(mq, $('howto')); const hd = mq.querySelector('header'), bd = mq.querySelector('.bd'), ft = mq.querySelector('footer');
const E = App.mqE = { on: false, z: null, i: -1, was: 0, ex: [] }; let svT = 0, dirty = false;
const cur = () => E.z.q[E.i], okAll = z => !!z.t.trim() && z.q.length > 0 && !z.q.some(Z.miss);
function save(now) { dirty = true; clearTimeout(svT); const f = () => { if (!dirty || !E.z) return; dirty = false; const z = E.z; if (!z.q.length && !z.t.trim() && !Z.meta(z.id)) return; z.at = Date.now(); if (!z.by || !E.was) z.by = myN(); z.ok = E.was && okAll(z) ? 1 : 0; Z.put(z); }; if (now) f(); else svT = setTimeout(f, 500); }
const myN = () => { const m = App.slots()[N.online ? N.slot : 0]; return m ? m.nm : 'あなた'; };
async function open(id) { E.z = null; if (id) { const z = await Z.get(id); if (!z) { A.play('ng'); App.toast('このクイズを 開けませんでした'); return; } E.z = z; } else E.z = Z.newQuiz(); E.was = E.z.ok; E.i = -1; E.on = true; hiId = ''; mq.hidden = false; draw(); }
function close() { save(true); const z = E.z; if (E.was && z && !okAll(z)) App.toast('まだ できていない 問題が あるので「作りかけ」に しました', 3600); E.on = false; E.z = null; mq.hidden = true; if (App.scr === 'lobby') App.lobby(); }
/* 何も 書いていない問題は 残さない */
const blank = q => !q.t.trim() && !q.im && !q.m.trim() && q.a.every(v => !v.trim());
const head = (t, back, more) => { hd.innerHTML = '<button class="m-bk">‹ もどる</button><h3>' + t + '</h3>' + (N.online ? '<button class="round" data-chat aria-label="チャット">' + ic('chat') + '<i></i></button>' : '') + (more ? '<button class="round" id="mqMo" aria-label="そのほか">' + ic('more') + '</button>' : ''); tap(hd.querySelector('.m-bk'), () => { A.play('back'); back(); }); if (TW.Chat) TW.Chat.badge(); };
function draw() { if (!E.on) return; mq.className = E.i < 0 ? 'ls' : 'qe'; if (E.i < 0) drawL(); else drawQ(); App.minaS = 1; }

/* ---------- 問題の一覧 ---------- */
function drawL() {
  const z = E.z, sec = z.q.reduce((a, q) => a + q.s, 0), y = bd.scrollTop; head(E.was || z.t ? '<button class="m-tt" id="mqTt">' + esc(z.t || '題名を つける') + ic('pencil') + '</button>' : 'クイズを 作る', close, z.q.length > 0);
  bd.innerHTML = '<div class="m-lsb">' + z.q.map((q, i) => { const ms = Z.miss(q); return '<div class="m-qc' + (ms ? ' ng' : '') + '" data-i="' + i + '"><button class="m-op"><i>' + (i + 1) + '</i><span class="t">' + (q.t.trim() ? esc(q.t) : q.im ? '（画像の 問題）' : '（まだ 書いていない）') + '<small>' + (ms ? '<em>とちゅう</em>' : '') + '<u>' + (q.k ? ic('pencil') + '手書き' : q.a.length + 'つから えらぶ') + '</u><u>' + ic('clock') + Z.secN(q.s) + '</u></small></span>' + (q.im ? '<img alt="" src="' + Z.url(q.im) + '">' : '') + '</button><div class="m-mv"><button data-m="-1" aria-label="上へ"' + (i ? '' : ' disabled') + '>' + ic('up') + '</button><button data-m="1" aria-label="下へ"' + (i < z.q.length - 1 ? '' : ' disabled') + '>' + ic('down') + '</button></div></div>'; }).join('') + '<button class="m-add" id="mqAd">' + ic('plus') + '問題を 追加</button>' + (z.q.length ? '' : '<p class="m-ld">問題は 好きな数だけ 作れます。<br>できたら さいごに 題名を つけて 完成！</p>') + '</div>';
  ft.innerHTML = '<p>' + (z.q.length ? '<b>' + z.q.length + '問</b>　' + mins(sec * .62 + z.q.length * 9) : 'まだ 0問') + '</p><button class="btn red" id="mqOk"' + (z.q.length ? '' : ' disabled') + '>' + (E.was ? 'できた！' : '題名を つけて 完成') + '</button>'; bd.scrollTop = y;
  tap($('mqAd'), add); tap($('mqOk'), finish); if ($('mqTt')) tap($('mqTt'), () => { A.play('ui'); title(false); }); if ($('mqMo')) tap($('mqMo'), more);
  bd.querySelectorAll('.m-qc').forEach(e => { const i = +e.dataset.i; tap(e.querySelector('.m-op'), () => { A.play('ui'); goQ(i); }); e.querySelectorAll('.m-mv button').forEach(b => tap(b, () => { const j = i + +b.dataset.m; if (j < 0 || j >= z.q.length) return; [z.q[i], z.q[j]] = [z.q[j], z.q[i]]; A.play('tick'); save(); drawL(); })); });
}
function add() { const z = E.z; if (z.q.length >= Z.MAXQ) { A.play('ng'); App.toast('問題は ' + Z.MAXQ + '問までです'); return; } A.play('ok'); const p = z.q[z.q.length - 1], q = Z.newQ(p); if (p && !p.k) q.a = p.a.map(() => ''); z.q.push(q); goQ(z.q.length - 1); if (!L.touch) { const t = bd.querySelector('textarea'); if (t) t.focus(); } }
const goQ = i => { E.i = i; E.ex = []; draw(); bd.scrollTop = 0; };
function back() { const q = cur(); if (q && blank(q)) E.z.q.splice(E.i, 1); const i = E.i; E.i = -1; save(); draw(); const e = bd.querySelector('.m-qc[data-i="' + i + '"]') || $('mqAd'); if (e) e.scrollIntoView({ block: 'nearest' }); const a = $('mqAd'); if (a && a.offsetTop + a.offsetHeight > bd.scrollTop + bd.clientHeight && i >= E.z.q.length - 1) bd.scrollTop = bd.scrollHeight; }
/* さいごに 題名 */
function title(end) {
  const z = E.z, m = App.modal(awn + X + '<div class="in" style="--c1:' + D.cols[0] + '"><h3>' + (end ? '題名を つけて 完成！' : '題名') + '</h3><p class="mq-p1">' + (end ? z.q.length + '問の クイズが できました。名前を つけてね' : 'クイズの 名前だよ') + '</p><div class="mq-tr"><input class="mq-ti" id="mqTi" maxlength="' + Z.TL + '" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="れい：音楽クイズ" value="' + esc(z.t) + '"><button class="btn red" id="mqTg">' + (end ? '完成！' : 'きめる') + '</button></div><p class="err" id="mqTe"></p></div>', 'mq-tm'), i = $('mqTi');
  const go = () => { const t = i.value.trim(); if (!t) { A.play('ng'); $('mqTe').textContent = '題名を 入れてね'; i.focus(); return; } z.t = t.slice(0, Z.TL); App.closeModal(); if (end) done(); else { A.play('ok'); save(); drawL(); } }; $('mqTg').onclick = go; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); go(); } }; setTimeout(() => { if (document.contains(i)) i.focus(); }, 80); void m;
}
function finish() { const z = E.z, n = z.q.findIndex(Z.miss); if (!z.q.length) return; if (n >= 0) { A.play('ng'); App.toast((n + 1) + '問めが まだ できていません', 3000); goQ(n); check(true); return; } A.play('ui'); if (!z.t.trim() || !E.was) title(true); else done(); }
function done() { const z = E.z, nw = !E.was; E.was = 1; z.by = myN(); dirty = true; save(true); hiId = z.id; E.on = false; E.z = null; mq.hidden = true; A.play('fan'); App.lobby(); App.toast('「' + z.t + '」が ' + (nw ? '完成！' : 'できました') + (N.online ? ' みんなも えらべるよ' : ''), 3200); $('stalls').scrollTop = 0; if (N.online) N.emote(3); FX.confetti(0, 2.2, 0, 40, 2.4, 7); }
function more() {
  A.play('ui'); App.modal(awn + X + '<div class="in" style="--c1:' + D.cols[0] + '"><h3>' + esc(E.z.t || '作りかけの クイズ') + '</h3><div class="mbtn"><button class="btn" id="mqC">おなじ物を もう1つ 作る</button><button class="btn" id="mqF">ファイルに のこす・友だちに 送る</button><button class="btn red" id="mqD">このクイズを 消す</button></div></div>');
  $('mqC').onclick = () => { A.play('ok'); save(true); const z = Z.fix(Object.assign({}, E.z, { id: Z.uid(), t: (E.z.t ? E.z.t.slice(0, Z.TL - 4) + 'のコピー' : ''), at: Date.now() })); z.ok = E.was && okAll(z) ? 1 : 0; Z.put(z); App.closeModal(); App.toast('もう1つ 作りました'); };
  $('mqF').onclick = async () => { const f = Z.toFile(E.z); App.closeModal(); try { if (navigator.canShare && navigator.canShare({ files: [f] }) && L.touch) { await navigator.share({ files: [f], title: E.z.t }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 9000); App.toast('ファイルに のこしました。「ファイルから クイズを 入れる」で もどせます', 4200); };
  $('mqD').onclick = () => { App.modal(awn + X + '<div class="in" style="--c1:' + D.cols[0] + '"><h3>本当に 消す？</h3><p class="mq-p1">「' + esc(E.z.t || '作りかけの クイズ') + '」の ' + E.z.q.length + '問が 消えます。もとには もどせません</p></div><div class="foot"><button class="btn sm" id="mqN">やめる</button><button class="btn red" id="mqY">消す</button></div>'); $('mqN').onclick = () => { A.play('back'); App.closeModal(); }; $('mqY').onclick = () => { const id = E.z.id; clearTimeout(svT); dirty = false; E.on = false; E.z = null; mq.hidden = true; Z.del(id); A.play('drop'); App.closeModal(); App.lobby(); App.toast('消しました'); }; };
}

/* ---------- 1つの問題 ---------- */
const segs = (id, a, v, c = '') => '<div class="seg ' + c + '" id="' + id + '">' + a.map(q => '<button data-v="' + q[0] + '" class="' + (String(q[0]) === String(v) ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>';
function drawQ() {
  const q = cur(), y = bd.scrollTop, an = q.a.map((t, i) => '<div class="m-an' + (q.c === i ? ' ok' : '') + '" data-a="' + i + '" style="--c:' + CC[i] + '"><i>' + (i + 1) + '</i><input data-f="a' + i + '" maxlength="' + Z.AL + '" autocomplete="off" spellcheck="false" enterkeyhint="' + (i < q.a.length - 1 ? 'next' : 'done') + '" placeholder="' + (i + 1) + 'ばんの 答え" value="' + esc(t) + '"><button class="m-mk" aria-label="' + (i + 1) + 'ばんを 正解に する"><s class="mq-o"></s><small>正解</small></button></div>').join('');
  head('問題 ' + (E.i + 1), () => back(), false);
  bd.innerHTML = '<div class="m-qeb"><div class="m-cd l"><div class="m-fl"><b>問題文</b><small id="mqCt"></small></div><textarea data-f="t" rows="3" maxlength="' + Z.QL + '" spellcheck="false" placeholder="れい：この曲を 歌っているのは だれ？">' + esc(q.t) + '</textarea><div class="m-pic' + (q.im ? ' on' : '') + '" id="mqPi">' + (q.im ? '<img alt="つけた画像" src="' + Z.url(q.im) + '"><div><button data-p="1">画像を かえる</button><button data-p="0">画像を はずす</button></div>' : '<button class="m-ap" data-p="1">' + ic('photo') + '<span>画像を つける<small>つけなくても いい</small></span></button>') + '</div></div>'
    + '<div class="m-cd r"><div class="m-rw"><b>答えかた</b>' + segs('mqK', [[0, 'えらぶ'], [1, '手で 書く']], q.k) + '</div>' + (q.k ? '<div class="m-fl"><b>正解</b></div><input class="m-ma" data-f="m" maxlength="' + Z.AL + '" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="れい：ふじ山" value="' + esc(q.m) + '"><p class="m-tp">書いた答えが 合っているかは、<b>作った人（あなた）</b>が ○か ×を つけて きめます</p>' : '<div class="m-rw"><b>答えの数</b>' + segs('mqNn', [2, 3, 4, 5, 6, 7, 8].map(n => [n, n]), q.a.length, 'm-nn') + '</div><p class="m-tp" id="mqCm">答えを 書いて、<b>正解の ○</b>を おしてね' + (q.a.length === 2 && q.a.every(v => !v.trim()) ? '<button id="mqOx">○と×に する</button>' : '') + '</p><div class="m-ans2">' + an + '</div>')
    + '<div class="m-rw m-tmw"><b>考える時間</b><div class="m-stm"><button data-t="-1" aria-label="みじかく">−</button><b id="mqTm">' + Z.secN(q.s) + '</b><button data-t="1" aria-label="ながく">＋</button></div></div></div></div>';
  ft.innerHTML = '<button class="btn sm m-dl" id="mqRm">' + ic('bin') + 'この問題を 消す</button><p class="m-er" id="mqEr"></p><button class="btn red" id="mqQo">できた！</button>'; bd.scrollTop = y; cnt();
  bd.querySelectorAll('[data-f]').forEach(e => { e.addEventListener('input', () => { const f = e.dataset.f; if (f === 't') { q.t = e.value; cnt(); } else if (f === 'm') q.m = e.value; else q.a[+f.slice(1)] = e.value; e.classList.remove('ng'); if ($('mqEr').textContent) $('mqEr').textContent = ''; const ox = $('mqOx'); if (ox && f[0] === 'a') ox.remove(); save(); }); for (const n of ['keyup', 'keypress']) e.addEventListener(n, ev => ev.stopPropagation()); e.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key !== 'Enter' || ev.isComposing || ev.keyCode === 229 || e.tagName === 'TEXTAREA') return; ev.preventDefault(); const f = e.dataset.f, nx = f[0] === 'a' && bd.querySelector('[data-f="a' + (+f.slice(1) + 1) + '"]'); if (nx) nx.focus(); else e.blur(); }); });
  bd.querySelectorAll('#mqK button').forEach(b => tap(b, () => { if (+b.dataset.v === q.k) return; q.k = +b.dataset.v; if (q.k && q.s < 30) q.s = 30; A.play('tick'); save(); drawQ(); }));
  bd.querySelectorAll('#mqNn button').forEach(b => tap(b, () => { const n = +b.dataset.v; if (n === q.a.length) return; /* へらしても、また ふやしたら 書いた字が もどる */ q.a.forEach((v, i) => { if (v) E.ex[i] = v; }); q.a = Array.from({ length: n }, (_, i) => q.a[i] !== undefined ? q.a[i] : E.ex[i] || ''); if (q.c >= n) q.c = -1; A.play('tick'); save(); drawQ(); }));
  bd.querySelectorAll('.m-an').forEach(e => tap(e.querySelector('.m-mk'), () => { q.c = +e.dataset.a; A.play('cup'); H.vib(15); bd.querySelectorAll('.m-an').forEach(x => x.classList.toggle('ok', x === e)); $('mqCm').classList.remove('ng'); $('mqEr').textContent = ''; save(); }));
  if ($('mqOx')) tap($('mqOx'), () => { q.a = ['○', '×']; A.play('tick'); save(); drawQ(); });
  bd.querySelectorAll('[data-p]').forEach(b => tap(b, () => { if (b.dataset.p === '0') { q.im = null; A.play('drop'); save(); drawQ(); return; } A.play('ui'); pick('image/*', f => photo(f)); }));
  bd.querySelectorAll('.m-stm button').forEach(b => { let t = 0; const st = () => { let i = Z.SEC.findIndex(v => v >= q.s); if (i < 0) i = Z.SEC.length - 1; i = U.clamp(i + +b.dataset.t, 0, Z.SEC.length - 1); if (Z.SEC[i] === q.s) return; q.s = Z.SEC[i]; $('mqTm').textContent = Z.secN(q.s); A.play('tick'); save(); }, off = () => { clearTimeout(t); clearInterval(t); }; /* おしつづけると どんどん かわる */ b.addEventListener('pointerdown', ev => { ev.preventDefault(); A.unlock(); st(); off(); t = setTimeout(() => { t = setInterval(st, 130); }, 420); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, off); b.addEventListener('contextmenu', ev => ev.preventDefault()); });
  tap($('mqQo'), () => { if (check(true)) { A.play('ok'); back(); } }); tap($('mqRm'), () => { if (blank(q)) { A.play('drop'); back(); return; } App.modal(awn + X + '<div class="in" style="--c1:' + D.cols[0] + '"><h3>この問題を 消す？</h3><p class="mq-p1">' + esc(q.t || '（画像の 問題）') + '</p></div><div class="foot"><button class="btn sm" id="mqN">やめる</button><button class="btn red" id="mqY">消す</button></div>'); $('mqN').onclick = () => { A.play('back'); App.closeModal(); }; $('mqY').onclick = () => { E.z.q.splice(E.i, 1); E.i = -1; A.play('drop'); App.closeModal(); save(); draw(); }; });
}
const cnt = () => { const q = cur(), e = $('mqCt'); if (e && q) { const n = [...q.t].length; e.textContent = n + '／' + Z.QL; e.classList.toggle('hot', n > Z.QL - 10); } };
/* 足りないところを 教える */
function check(say) { const ms = Z.miss(cur()); if (!ms) return true; if (say) { A.play('ng'); $('mqEr').textContent = ms[1]; const e = bd.querySelector(ms[0] === 'c' ? '#mqCm' : '[data-f="' + ms[0] + '"]'); if (e) { e.classList.add('ng'); e.scrollIntoView({ block: 'center' }); if (!L.touch && ms[0] !== 'c') e.focus(); } } return false; }
/* 画像を つける。大きな写真でも、小さく 作りなおしてから つける */
let phN = 0; async function photo(f) { const q = cur(), my = ++phN, bx = $('mqPi'); if (!q) return; if (bx) { bx.className = 'm-pic m-ld'; bx.innerHTML = '<p>画像を よみこんでいます…</p>'; } try { const im = await Z.fromFile(f, E.z.q.filter(p => p.im).length); if (my !== phN) return; q.im = im; A.play('coin'); save(); } catch (e) { if (my !== phN) return; A.play('ng'); App.toast('この画像は 使えませんでした。ほかの画像を えらんでね', 3800); } if (E.on && cur() === q) drawQ(); }
/* パソコン: はりつけ・ドラッグでも つけられる */
const imgOf = dt => dt && [...(dt.files || [])].find(f => /^image\//.test(f.type)); document.addEventListener('paste', e => { if (!E.on || E.i < 0 || mq.hidden) return; const f = imgOf(e.clipboardData); if (f) { e.preventDefault(); photo(f); } }); mq.addEventListener('dragover', e => { if (E.i >= 0) e.preventDefault(); }); mq.addEventListener('drop', e => { e.preventDefault(); const f = E.i >= 0 && imgOf(e.dataTransfer); if (f) photo(f); });

/* ---------- スマホの キーボード ---------- */
const field = () => { const f = document.activeElement; return f && /INPUT|TEXTAREA/.test(f.tagName) && (mq.contains(f) || f.id === 'mqTi') ? f : null; };
function see() {
  const f = field(), vv = window.visualViewport, bt = vv ? vv.offsetTop + vv.height : window.innerHeight, kb = f && L.touch ? Math.max(0, L.vh - bt) : 0; mq.classList.toggle('kbd', kb > 80); bd.style.paddingBottom = kb > 80 ? Math.round(kb) + 'px' : ''; const ml = $('modal'); ml.classList.toggle('kbd', kb > 80); if (f && f.id === 'mqTi') ml.style.paddingBottom = kb > 80 ? Math.round(kb) + 10 + 'px' : ''; else if (ml.style.paddingBottom) ml.style.paddingBottom = '';
  if (!f || !mq.contains(f) || kb < 80) return; const r = f.getBoundingClientRect(), tp = Math.max(vv ? vv.offsetTop : 0, bd.getBoundingClientRect().top) + 8; if (r.bottom > bt - 12) bd.scrollTop += r.bottom - bt + 12; else if (r.top < tp) bd.scrollTop -= tp - r.top;
}
if (window.visualViewport) { visualViewport.addEventListener('resize', see); visualViewport.addEventListener('scroll', see); }
document.addEventListener('focusin', () => { if (!field()) return; L.hold = true; I.keys = {}; setTimeout(see, 60); setTimeout(see, 350); }); document.addEventListener('focusout', () => setTimeout(() => { if (field()) return; if (L.hold) { L.hold = false; L.check(); if (window.scrollY || window.scrollX) window.scrollTo(0, 0); } see(); }, 60));

/* 毎フレーム: 出す・かくす、友だちの クイズが とどいたら 知らせる */
let v0 = -1, seen = null, rp = ''; Z.cbs.push(() => { v0 = -1; if (Z.full && !Z.said) { Z.said = 1; App.toast('この端末が いっぱいで 保存できませんでした。画像を へらすか、いらないクイズを 消してね', 5200); } });
App.minaTick = () => {
  S.ed = E.on ? E.z ? E.z.q.length : 0 : -1; const lb = App.scr === 'lobby'; if (E.on && mq.hidden === lb) { mq.hidden = !lb; if (!lb) save(true); } if (E.on && (App.hw.on || !lb) && field()) document.activeElement.blur();
  if (v0 !== S.ver) { v0 = S.ver; if (lb && App.tab === 'mina' && !App.hw.on) App.lobby(); if (App.hw.on && App.hw.i === 'mina') App.ruleFoot();
    if (N.online) { const now = new Map(); for (const o of S.others()) if (o.on) now.set(N.mem[o.k].sid, [o.nm, new Map(o.L.map(q => [q.r[2], q.r[3]]))]); if (seen) for (const [k, [nm, m]] of now) { const p = seen.get(k); if (p) for (const [h, t] of m) if (!p[1].has(h) && ![...p[1].values()].includes(t) && lb) { App.toast(nm + ' の「' + t + '」が できました', 3000); A.play('pop'); } } seen = now; } else seen = null; }
  if (App.hw.on && App.hw.i === 'mina') { const p = Math.floor(performance.now() / 400) + ''; if (p !== rp) { rp = p; App.ruleFoot(); } }
};
window.addEventListener('pagehide', () => { if (E.on) save(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden && E.on) save(true); });
})();
