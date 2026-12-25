/* reg.js — ダンジョンを 登録する。TW.GAMES の一らんには 入れない(すごろく・大会・ミニゲームの欄には 出さない) */
(function () {
'use strict';
const TW = window.TW, DN = TW.Dan; DN.BGM = ['dan1', 'dan1', 'dan2', 'dan3', 'dan3', 'dan2'];
TW.GAMES.dan = { id: 'dan', n: 'ダンジョン', sub: '4人で力を合わせて 下の階へ', cols: ['#4a3fa8', '#ffc93c'], orient: 'land', dur: 1e9, bgm: '', flow: 2, coop: 1, mapd: DN.AR, maps: DN.AR.map(a => a.n), mapL: '場所', cls: DN.G, pack: o => ({ f: +o.f || 1 }), ctl: () => [], pad: () => ['stick', 'こうげき', 'よける', 'わざ'] };
})();
