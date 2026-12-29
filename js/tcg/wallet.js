/* コインの入手先・達成状況・試合ごとの明細 */
(function () {
'use strict';
const TW = window.TW, { App, Audio: A, U } = TW, G = TW.Tcg, SV = G.SV, R = G.Rewards;
const pay = R.pay, icon = TW.Art.icon, nf = n => n.toLocaleString('ja-JP');
const check = '<svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16"><path d="M3.5 10.2l4.4 4.3 8.5-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
R.button = (pack = false) => {
  const d = R.today(), c = SV.load().c, gift = !d.gift;
  return '<button id="' + (pack ? 'pWallet' : 'tcWallet') + '" class="tcco rw-open" data-day="' + d.day
    + '" aria-label="所持コイン' + c + '枚、コインを集める' + (gift ? '、プレゼントあり' : '') + '">'
    + icon('coin') + '<b>' + nf(c) + '</b><span>集める' + (gift ? icon('gift') : '') + '</span></button>';
};
const row = (pic, text, detail, reward, done, action = '') =>
  '<div class="rw-task' + (done ? ' done' : '') + '"><i>' + icon(pic) + '</i><div><b>' + text + '</b>'
  + (detail ? '<small>' + detail + '</small>' : '') + '</div>'
  + (action || '<strong>' + (done ? check : '') + reward + '</strong>') + '</div>';
function daily(d) {
  const names = d.mini.map(id => TW.GAMES[id]?.n).filter(Boolean).map(U.esc);
  return '<section><h4>毎日ボーナス <small>0時に更新</small><b>' + R.bonus(d) + ' / ' + R.dailyMax + '枚</b></h4>'
    + '<div class="rw-list">'
    + row('gift', '今日のプレゼント', '', '+' + pay.gift, d.gift,
      d.gift ? '' : '<button id="rwClaim">+' + pay.gift + ' 受け取る</button>')
    + row('cup', 'カードバトルで初勝利', '本日 ' + (d.first ? '1 / 1' : '0 / 1'), '+' + pay.first, d.first)
    + row('tcg', 'カードバトルを3戦', '勝敗を問わず ' + Math.min(3, d.plays) + ' / 3', '+' + pay.third, d.plays >= 3)
    + row('tent', 'ミニゲームを遊ぶ', '異なる種目で各' + pay.mini + '枚　' + d.mini.length + ' / 3', '+' + pay.mini * 3, d.mini.length === 3)
    + (names.length ? '<div class="rw-played">' + names.join('、') + '</div>' : '')
    + '</div></section>';
}
function battle() {
  const schools = SV.load().rewards.schools;
  const rates = [['勝ち', pay.win], ['引き分け', pay.draw], ['負け', pay.loss]];
  return '<section><h4>対戦ごと <small>CPU戦・対人戦 共通</small></h4><div class="rw-rates">'
    + rates.map(([k, v]) => '<div>' + k + '<b>' + icon('coin') + '+' + v + '</b></div>').join('')
    + '</div><p class="rw-rule">降参した側は対象外。相手の降参は第3ターン以降に勝利報酬が入ります。</p>'
    + '<h4>流派ごとの初勝利 <b>各 +' + pay.school + '枚</b></h4>'
    + '<div class="rw-schools">' + G.PK.map(({ c }, i) => {
      const ok = schools.includes(c), name = G.CL[c].n;
      return '<div class="foil-' + (i + 1) + (ok ? ' done' : '') + '" aria-label="' + name + (ok ? ' 達成済み' : ' 未達成') + '">'
        + '<i>' + (ok ? check : G.CL[c].s) + '</i><span>' + name + '</span></div>';
    }).join('') + '</div><p class="rw-rule">各流派につき1回。はじめのデッキでも達成できます。</p></section>';
}
const goal = (balance, cost) => {
  const target = cost || (balance < G.PRICE[1] ? G.PRICE[1] : G.PRICE[10]);
  const n = target === G.PRICE[10] ? '10連' : '1パック';
  return balance >= target ? n + '分のコインがあります' : n + 'まで あと' + nf(target - balance) + '枚';
};
let source = null;
R.open = (pack = 0, cost = 0, claimed = false) => {
  source = { pack, cost };
  const d = R.today(), c = SV.load().c;
  const m = App.modal('<button class="x" aria-label="閉じる">✕</button>'
    + '<div class="rw-head" data-day="' + d.day + '"><h3>コインを集める</h3>'
    + '<div aria-live="polite"><b>' + icon('coin') + nf(c) + '</b>' + (claimed ? '<em>+' + pay.gift + '枚 獲得！</em>' : '<span>' + goal(c, cost) + '</span>') + '</div></div>'
    + '<div class="in"><div class="rw-grid">' + daily(d) + battle() + '</div></div>'
    + '<div class="foot"><p>プレゼント以外は自動で加算。<br>すごろく内のコインとは別です。</p>'
    + '<button id="rwBack">' + (pack ? 'パックに戻る' : 'とじる') + '</button></div>', 'rw-book');
  if (claimed) setTimeout(() => {
    const msg = m.querySelector('.rw-head em');
    if (msg && msg.isConnected) {
      const next = document.createElement('span');
      next.textContent = goal(SV.load().c, cost);
      msg.replaceWith(next);
    }
  }, 1800);
  const back = () => { A.play('back'); if (pack) G.packM(pack); else App.closeModal(); };
  m.querySelector('.x').onclick = m.querySelector('#rwBack').onclick = back;
  document.getElementById('modal').onclick = e => { if (e.target.id === 'modal') back(); };
  const claim = m.querySelector('#rwClaim');
  if (claim) claim.onclick = () => {
    claim.disabled = true;
    const got = R.gift();
    A.play(got ? 'coin' : 'ui');
    App.lobby();
    R.open(pack, cost, !!got);
  };
};
// 開きっぱなしでも日付をまたぐとプレゼントと進み具合が切り替わる。
R.refresh = () => {
  const day = String(R.day()), button = document.getElementById('tcWallet');
  if (button && button.dataset.day !== day) App.lobby();
  const head = document.querySelector('#modal .rw-head');
  if (head && head.dataset.day !== day) R.open(source.pack, source.cost);
  const pb = document.getElementById('pWallet');
  if (pb && pb.dataset.day !== day) {
    pb.dataset.day = day;
    pb.querySelector('span').innerHTML = '集める' + icon('gift');
    pb.setAttribute('aria-label', '所持コイン' + SV.load().c + '枚、コインを集める、プレゼントあり');
  }
};
R.result$ = (receipt, mini = false) => {
  if (!receipt) return '';
  if (!receipt.total) return receipt.note ? '<p class="rw-reason">' + U.esc(receipt.note) + '</p>' : '';
  const rows = receipt.items.map(([name, n]) => '<span>' + U.esc(name) + ' +' + n + '</span>').join('');
  return '<div class="rw-get' + (mini ? ' rw-mini' : '') + '"><div>' + icon('coin')
    + '<b>+' + receipt.total + '枚</b>' + (mini ? 'カードパック用' : 'コイン獲得')
    + '<small>' + (mini ? U.esc(receipt.items[0][0]) : '所持 ' + nf(receipt.balance) + '枚') + '</small></div>'
    + (mini ? '' : '<p>' + rows + '</p>') + '</div>';
};
})();
