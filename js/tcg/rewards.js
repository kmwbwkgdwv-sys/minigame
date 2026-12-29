/* パック用のコイン。すごろくの所持金・パーティーの得点からは独立。
   報酬と受取記録は、カードの所持数と同じ端末のセーブに一度で書き込む。 */
(function () {
'use strict';
const TW = window.TW, G = TW.Tcg, SV = G.SV, N = TW.Net, R = G.Rewards = {};
const pay = R.pay = Object.freeze({
  win: 20, draw: 15, loss: 10, gift: 10, first: 30, third: 30, mini: 10, school: 50
});
R.dailyMax = pay.gift + pay.first + pay.third + 3 * pay.mini;
R.day = () => Math.floor(SV.slot() / 2);
const records = () => SV.load().rewards;
R.today = () => {
  const r = records(), day = R.day();
  if (!r.daily || r.daily.day !== day) r.daily = { day, gift: false, first: false, plays: 0, mini: [] };
  return r.daily;
};
R.bonus = d => (d.gift ? pay.gift : 0) + (d.first ? pay.first : 0)
  + (d.plays >= 3 ? pay.third : 0) + d.mini.length * pay.mini;
R.gift = () => {
  const d = R.today();
  if (d.gift) return 0;
  d.gift = true;
  SV.addCoins(pay.gift);
  return pay.gift;
};
// 試合番号だけでは「ひとりで遊ぶ」を選び直すと重複する。時刻は一時停止で変わる。
const key = g => [g.id, g.seed, g.n].join('/');
R.receipt = g => records().recent.find(item => item.key === key(g));
function save(g, items, note = '') {
  const recent = records().recent;
  const total = items.reduce((n, item) => n + item[1], 0);
  const receipt = { key: key(g), total, items, note, balance: SV.load().c + total };
  recent.unshift(receipt);
  if (recent.length > 64) recent.length = 64;
  SV.addCoins(total);
  return receipt;
}
// 同時に2卓が進む場合は自分の卓の決着で確定。結果を再受信しても再加算しない。
R.battle = (g, { w, team, school, round, reason }) => {
  const seen = R.receipt(g);
  if (seen) return seen;
  const win = w === team, draw = w < 0;
  if (!draw) SV.load()[win ? 'w' : 'ls']++;
  if (reason === 'quit' && (!win || round < 3)) {
    return save(g, [], win ? '相手が第3ターンより前に降参したため、報酬はありません' : '降参したチームは報酬の対象外です');
  }
  const d = R.today(), schools = records().schools;
  const items = [win ? ['勝利', pay.win] : draw ? ['引き分け', pay.draw] : ['対戦完了', pay.loss]];
  if (win && !d.first) {
    d.first = true;
    items.push(['本日の初勝利', pay.first]);
  }
  if (++d.plays === 3) items.push(['本日3戦', pay.third]);
  if (win && Number.isInteger(school) && school > 0 && G.CL[school] && !schools.includes(school)) {
    schools.push(school);
    items.push([G.CL[school].n + 'で初勝利', pay.school]);
  }
  return save(g, items);
};
const mini = g => {
  const def = TW.GAMES[g.id];
  return !!def && !def.cat && TW.GAMES.includes(def) && !g.sg && !g.res.sg && !g.cup?.sg;
};
R.finish = g => {
  const me = N.slot;
  if (!g.res || g.res.fin || g.st !== 'result' || !g.pl?.[me] || g.pl[me].b
    || g.ts?.[me] !== (N.online ? N.sid : 'me') || (g.id !== 'tcg' && !mini(g))) return null;
  const seen = R.receipt(g);
  if (seen) return seen;
  if (g.id === 'tcg') {
    // 再接続などで決着のフレームを見ていないときも自分の卓の結果だけを使う。
    const x = g.res.ex, table = x?.tb?.find(t => t.q.includes(me));
    if (!table) return null;
    const p = table.q.indexOf(me);
    return R.battle(g, { w: table.w, team: x.md === 2 ? p >> 1 : p, school: table.c[p], round: table.n, reason: table.r });
  }
  const d = R.today();
  if (d.mini.length >= 3 || d.mini.includes(g.id)) return save(g, []);
  d.mini.push(g.id);
  return save(g, [['ミニゲーム ' + d.mini.length + ' / 3種目', pay.mini]]);
};
})();
