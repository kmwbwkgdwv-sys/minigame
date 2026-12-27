/* songs.js — 音ゲーの曲を 組み立てる(楽譜 → 音の一覧)
 *
 *  曲 = { id, n:名前, by:作った人, g:ジャンル, bpm, st:伴奏の型, ld:メロディーの楽器, form:'I A B C', p:{ I:{ c:和音, m:メロディー, h:ハモり, k:かざり, e:もりあがり 0〜3 }… } }
 *   ・和音  '小節 小節 …'。1小節に いくつか入れる時は ':' で 分ける(C:G = 2拍ずつ)。C+ = シャープ、B- = フラット、C.G = 低い音だけ G
 *   ・メロディー  l8o5 cde>c<b 4分 8分 付点は . のばすは ^
 *  1拍 = 48 の目もりで 数える。T(目もり) で 秒に なおす(テンポが 変わる曲・はねる曲も ここで そろえる) */
(function () {
'use strict';
const TW = window.TW, Q = 48;
const O = TW.Oto = { SONGS: [], Q };
const NT = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/* メロディーを 読む → { ev:[[目もり, 長さ, 高さ, 強さ]], len } */
const mml = O.mml = src => {
  let s = src.replace(/[\s|]/g, ''); while (/\(([^()]*)\)(\d+)/.test(s)) s = s.replace(/\(([^()]*)\)(\d+)/g, (_, a, n) => a.repeat(+n));
  let i = 0, o = 4, l = 8, t = 0, v = 1; const ev = [], W = Q * 4, num = () => { let n = ''; while (i < s.length && s[i] >= '0' && s[i] <= '9') n += s[i++]; return n ? +n : 0; };
  const len = () => { let d = W / (num() || l), x = d; while (s[i] === '.') { x /= 2; d += x; i++; } return d; };
  while (i < s.length) { const c = s[i++]; if (c === 'o') o = num(); else if (c === 'l') l = num(); else if (c === 'v') v = num() / 10; else if (c === '>') o++; else if (c === '<') o--; else if (c === '^') { const d = len(); if (ev.length && ev[ev.length - 1][0] + ev[ev.length - 1][1] === t) ev[ev.length - 1][1] += d; t += d; } else { let ac = 0, a = 1; if (NT[c] === undefined && c !== 'r') throw new Error('mml ' + c + ' @' + i + ' ' + src.slice(0, 40)); while (s[i] === '+' || s[i] === '-' || s[i] === '!') { if (s[i] === '!') a = 1.2; else ac += s[i] === '+' ? 1 : -1; i++; } const d = len(); if (c !== 'r') ev.push([t, d, NT[c] + ac + (o + 1) * 12, v * a]); t += d; } }
  return { ev, len: t };
};
/* 和音の 名前 → { r:根, b:低い音, k:[音の はば] } */
const KD = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], h: [0, 3, 6, 10], o: [0, 3, 6, 9], u: [0, 4, 8], s: [0, 5, 7], t: [0, 2, 7], a: [0, 4, 7, 14], ma: [0, 3, 7, 14], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 9: [0, 4, 7, 10, 14], m9: [0, 3, 7, 10, 14], M9: [0, 4, 7, 11, 14], 13: [0, 4, 10, 14, 21], 5: [0, 7], N: [] };
const pc = s => (NT[s[0].toLowerCase()] + (s[1] === '+' ? 1 : s[1] === '-' ? -1 : 0) + 12) % 12;
const chord = s => { if (s === 'N') return { r: 0, b: 0, k: [], N: 1 }; const m = /^([A-G][+-]?)([a-zM0-9]*)(?:\.([A-G][+-]?))?$/.exec(s); if (!m || !KD[m[2]]) throw new Error('和音 ' + s); const r = pc(m[1]); return { r, b: m[3] ? pc(m[3]) : r, k: KD[m[2]], m: /^(m|h|o)/.test(m[2]) && m[2] !== 'M7' && m[2] !== 'M9' }; };
/* 小節の並び → [目もり, 長さ, 和音] */
const chords = (src, bar) => { const o = []; src.trim().split(/\s+/).forEach((b, i) => { const L = b.split(':'); L.forEach((c, k) => o.push([i * bar + k * bar / L.length, bar / L.length, chord(c)])); }); return { L: o, n: src.trim().split(/\s+/).length }; };
/* ひびきが なめらかに つながる 重ね方。ce=まん中の 高さ */
const voice = (c, ce, pv, n = 3) => { let k = c.k.slice(); if (k.length > n) k = n === 3 ? (k.length > 3 ? [k[1], k[2] === 7 && k.length > 4 ? k[3] : k[2], k[k.length - 1]] : k) : k.slice(-n); const P = k.map(x => (c.r + x) % 12); let best = null, bs = 1e9; for (let i = 0; i < P.length; i++) { const v = []; let last = -1; for (let j = 0; j < P.length; j++) { let m = P[(i + j) % P.length]; while (m <= last) m += 12; v.push(m); last = m; } for (const o of [36, 48, 60, 72]) { const w = v.map(x => x + o), a = w.reduce((s, x) => s + x, 0) / w.length; let d = Math.abs(a - ce) * 1.2; if (pv) d += w.reduce((s, x) => s + Math.min(...pv.map(y => Math.abs(y - x))), 0) * .6; if (d < bs) { bs = d; best = w; } } } return best || []; };
const low = (p, lo) => { let m = p; while (m < lo) m += 12; return m; };

/* ================ 伴奏の型 ================
 * dr=たいこ(もりあがり 0〜3 ごと。1文字 = 1小節を 文字数で わった長さ。'|' で 2小節めを 変えられる) fl=おかず
 * bs=[楽器, めだち方(dB), [型…], 注文, キックで へこむ量, いちばん低い音]  R=根 O=1オクターブ上 5=5度 4=下の5度 3=3度 7=7度 L=つぎの和音の 手前 -=のばす
 * cp=[{ i:楽器, w:めだち方(dB), ce:高さ, pt:[型…], a:1=1音ずつ(0〜9=何番めの音) , p:左右, r:ひびき, d:やまびこ, sc:へこみ, n:音の数 }] */
const STY = O.STY = {
  rock: { rv: .74, dw: .5, dg: 0, dr: [['h...h...h...h...'], ['k.....k.k.......', '....s.......s...', 'h.h.h.h.h.h.h.h.'], ['k...k...k...k.k.', '....s.......s...', 'h.h.h.h.h.h.h.H.'], ['k..k..k.k.k.....|k..k..k.k...k.k.', '....s.......s...|....s.......s..s', 'H...H...H...H...']], fl: '........s.s.tuvv', cr: 'C',
    bs: ['sbs', 0, ['R-------', 'R.R.R.R.R.R.R.R.', 'R.R.R.R.R.R.R.R.', 'R.R.R.O.R.R.R.O.'], { c: 620, e: 1700 }],
    cp: [{ i: 'dst', w: 0, ce: 45, lo: 1, p: -.55, pt: ['', 'xx.x.xx.x.xx.xx.', 'x---x---x---x---', 'X-----x-----x---'] }, { i: 'dst', w: 0, ce: 45, lo: 1, p: .55, pt: ['', '', 'x---x---x---x---', 'X-----x-----x---'] }, { i: 'agt', w: 1, ce: 62, p: .3, r: .2, pt: ['X---x-x-..x-x-x-', '', '', ''] }, { i: 'ssaw', w: -3, ce: 66, r: .3, pt: ['', '', 'x---------------', 'x-------x-------'] }] },
  edm: { rv: .84, dw: .5, dg: 0, dr: [[], ['K...K...K...K...', '..h...h...h...h.'], ['K...K...K...K...', '....c.......c...', '..h.h.h...h.h.h.'], ['K...K...K...K...', '....c.......c...', '..H...H...H...H.', 'h.h.h.hhh.h.h.hh']], fl: 's...s...s.s.ssss', cr: 'C', rs: 1,
    bs: ['sbs', 0, ['', '..R...R...R...R.', '..R...R...R...R.', '..RR..RR..RR..RO'], { c: 360, e: 2300 }, .75],
    cp: [{ i: 'ssaw', w: 1, ce: 62, r: .35, sc: .85, pt: ['x---------------', 'x---------------', 'x-------x-------', 'x---------------'] }, { i: 'plk', w: 0, ce: 69, a: 1, n: 3, p: .3, d: .28, r: .2, pt: ['0.1.2.1.0.1.2.1.', '0123210301232103', '', '0123012301230123'] }, { i: 'sub', w: -3, ce: 33, lo: 1, sc: .9, pt: ['', '', '', 'x---------------'] }] },
  chip: { rv: .5, dw: .4, dg: -1, dr: [[], ['k...k...k...k...', '....s.......s...', '..h...h...h...h.'], ['k...k...k...k...', '....s.......s...', 'h.h.h.h.h.h.h.h.'], ['k..k..k.k..k..k.', '....s.......s...', 'hhh.hhh.hhh.hhh.']], fl: '........s.ssssss', cr: 'H',
    bs: ['chib', 1, ['R.......O.......', 'R.O.R.O.R.O.R.O.', 'R.R.O.R.R.R.O.R.', 'R.O.R.O.R.O.R.O.']],
    cp: [{ i: 'chip', w: 1, ce: 64, a: 1, n: 3, p: -.4, o: { w: .5, v: 0 }, pt: ['0.1.2.1.0.1.2.1.', '0121012101210121', '0123012301230123', '0123012301230123'] }, { i: 'chip', w: -4, ce: 71, p: .4, o: { w: .125, v: 0 }, pt: ['', '..x...x...x...x.', '..x...x...x...x.', '..x.x...x.x...x.'] }] },
  wa: { rv: .8, dw: .5, dg: 0, dr: [['D.......d.....d.'], ['D..d..d.D..d..d.', 'x...x...x.x.x...', '..n...n...n...n.'], ['D.d.d.d.D.d.d.d.', '....s.......s...', 'n...n...n...n...'], ['k..k..k.k..k..k.', '....s.......s...', 'D..d..d.D.d.d.dd', 'h.h.h.h.h.h.h.h.', '..n.nn....n.nn..']], fl: 'D...D...D.D.dddd', cr: 'C',
    bs: ['sbs', 0, ['R-------', 'R.R.R.R.R.R.R.R.', 'R.R.R.R.R.R.R.R.', 'R.RRR.R.R.RRR.O.'], { c: 560, e: 1700 }],
    cp: [{ i: 'sham', w: 2, ce: 57, lo: 1, a: 1, n: 3, p: -.35, r: .15, pt: ['', '0.00.10.0.00.120', '0.00.10.0.00.120', '0000100000001020'] }, { i: 'dst', w: -1, ce: 45, lo: 1, p: .5, pt: ['', '', 'x-------x-------', 'X--X--X-X--X--X-'] }, { i: 'dst', w: -1, ce: 45, lo: 1, p: -.5, pt: ['', '', '', 'X--X--X-X--X--X-'] }, { i: 'koto', w: 1, ce: 69, a: 1, n: 3, p: .4, r: .35, pt: ['0.1.2.0.1.2.1.0.', '....2.1.....2.1.', '', ''] }] },
  kawa: { rv: .8, dw: .5, dg: 0, dr: [[], ['k.....k...k.....', '....c.......c...', 'h.hhh.h.h.hhh.h.'], ['k...k...k...k...', '....c.......c...', 'h.h.h.h.h.h.h.h.'], ['k..k..k...k.k...', '....S.......S...', 'h.hhh.hhh.hhh.hh', '....c.......c...']], fl: 'c...c...c.c.cccc', cr: 'C', rs: 1,
    bs: ['sub', 0, ['R---------------', 'R--R--R---R-R---', 'R---R---R---R---', 'R--R--R---R-R-O-']],
    cp: [{ i: 'ssaw', w: 1, ce: 65, n: 4, r: .3, sc: .7, pt: ['', '', 'x---x---x---x---', 'x--x--x-..x-x-x-'] }, { i: 'ep', w: 1, ce: 63, n: 4, r: .2, pt: ['x-------x-------', 'x--x--x---x-x---', '', ''] }, { i: 'bel', w: -1, ce: 79, a: 1, n: 3, p: .35, r: .4, d: .2, pt: ['0...1...2...1...', '', '0.1.2.1.0.1.2.1.', '0.2.1.2.0.2.1.2.'] }, { i: 'mrm', w: -2, ce: 72, a: 1, n: 3, p: -.35, r: .2, pt: ['', '..0.1.2...0.2.1.', '', ''] }] },
  samba: { rv: .66, dw: .7, dg: 0, dr: [['qqqqqqqqqqqqqqqq'], ['v.......V.......', 'qqqqqqqqqqqqqqqq', 'r.r..r.r.rr..r.r', '....g.......g.G.'], ['....v.......v.vv', 'qqqqqqqqqqqqqqqq', 'r.r..r.r.rr..r.r', 'g..g..G.g.g.G...'], ['k...v..kk...v.vv', 'qqqqqqqqqqqqqqqq', 'r.r.rr.r.r.rr.rr', 'g..g..G.g.gGG...', '..s..s..s..s..s.', 'w...w.w..w.w..w.']], fl: 's.ss.ss.s.ss.sss', cr: 'C',
    bs: ['fbs', 1, ['R-----4-R-----4-', 'R--RR--4R--RR--4', 'R--R5--5O--O5--5', 'R--R5--5R--R5--L']],
    cp: [{ i: 'agt', w: 1, ce: 62, n: 4, p: -.35, r: .12, pt: ['x..x..x...x..x..', 'x..x..x...x..x..', 'x.xx.xx.x.xx.xx.', 'x.xx.xx.x.xx.xx.'] }, { i: 'brs', w: 1, ce: 67, p: .3, r: .25, pt: ['', '', '......X-........', 'X.....X...X-....'] }, { i: 'pno', w: -1, ce: 72, p: .1, r: .15, pt: ['', '', '', 'x..x..x.x..x..x.'] }] },
  waltz: { rv: .82, dw: .5, dg: -6, dr: [[], ['j...........', '....h...h...'], ['j...........', '....b...b...', 'T...........'], ['k...........', '....b...b.b.', 'T.......T...|........T...']], fl: 's.s.s.ssssss', cr: 'C',
    bs: ['ubs', 0, ['R-----------', 'R---........|5---........', 'R---........|5---........', 'R---........|5---....R---']],
    cp: [{ i: 'acc', w: 1, ce: 64, r: .2, p: -.3, pt: ['....x...x...', '....x...x...', '....x...x...', '....x.x.x...'] }, { i: 'harp', w: 0, ce: 69, a: 1, n: 3, p: .35, r: .35, pt: ['0.1.2.0.1.2.', '', '0.1.2.0.1.2.', '0.1.2.0.1.2.'] }, { i: 'str', w: -2, ce: 60, r: .3, pt: ['x-----------', '', 'x-----------', 'x-----------'] }] },
  swing: { rv: .6, dw: .5, dg: -3, sw: 1, dr: [['R.....R.....'], ['R.....R..R.R|R.....R..R.R', '...h.....h..', 'j.....j.....'], ['R..R.RR..R.R', '...h.....h..', 'j.....j.....', '...........r'], ['R..R.RR..R.R', '...s.....s..', 'k.....k..k..', '...H.....H..']], fl: 's..s.ss.st.v', cr: 'C',
    bs: ['ubs', 2, ['R-----5-----', 'W', 'W', 'W']],
    cp: [{ i: 'pno', w: 0, ce: 63, n: 4, r: .15, p: -.2, pt: ['x-----------', '..x.....x...|x.......x...', 'x....x......|..x...x.....', 'x....x..x...|..x..x..x...'] }, { i: 'brs', w: 0, ce: 67, n: 4, p: .35, r: .25, pt: ['', '', '', 'X....X......|........X...'] }] },
  ball: { rv: .88, dw: .5, dg: -3, dr: [[], ['j.......j.......', 'h...h...h...h...'], ['k.......k.k.....', '....r.......r...', 'h.h.h.h.h.h.h.h.'], ['k.....k.k.......', '....S.......S...', 'h.h.h.h.h.h.h.h.', 'R...R...R...R...']], fl: '........t.t.u.v.', cr: 'C',
    bs: ['sub', -1, ['', 'R---------------', 'R-------R---5---', 'R-----R-R---5---']],
    cp: [{ i: 'pno', w: 2, ce: 62, a: 1, n: 3, r: .3, pt: ['0.1.2.1.0.1.2.1.', '0.1.2.1.0.1.2.1.', '0.1.2.1.2.1.0.1.', '0.1.2.3.2.1.0.1.'] }, { i: 'str', w: 0, ce: 60, r: .4, o: { a: .2 }, pt: ['', 'x---------------', 'x---------------', 'x---------------'] }, { i: 'bel', w: -6, ce: 81, a: 1, n: 3, p: .4, r: .5, d: .3, pt: ['2.......1.......', '', '', '0...2...1...2...'] }] },
  metal: { rv: .7, dw: .5, dg: 1, dr: [['D...............'], ['k.kkk.kkk.kkk.kk', '....s.......s...', 'h...h...h...h...'], ['kkkkkkkkkkkkkkkk', '....S.......S...', 'H...H...H...H...'], ['kkkkkkkkkkkkkkkk', '..s...s...s...s.', 'C...R...R...R...|R...R...R...R...']], fl: 's.s.t.t.uuuuvvvv', cr: 'C',
    bs: ['sbs', -1, ['R---------------', 'R.RRR.RRR.RRR.RR', 'RRRRRRRRRRRRRRRR', 'RRRRRRRRRRRRRRRR'], { c: 700, e: 1800 }],
    cp: [{ i: 'dst', w: -2.5, ce: 40, lo: 1, p: -.6, pt: ['', 'x.xxx.xxx.xxx.xx', 'xxxxxxxxxxxxxxxx', 'X---X---X---X---'] }, { i: 'dst', w: -2.5, ce: 40, lo: 1, p: .6, pt: ['', 'x.xxx.xxx.xxx.xx', 'xxxxxxxxxxxxxxxx', 'X---X---X---X---'] }, { i: 'vox', w: 0, ce: 60, r: .5, pt: ['x---------------', '', 'x---------------', 'x---------------'] }, { i: 'org', w: -3, ce: 67, a: 1, n: 3, r: .3, pt: ['', '', '0121012101210121', '0123210301232103'] }] },
  disco: { rv: .72, dw: .6, dg: 0, dr: [['..h...h...h...h.'], ['K...K...K...K...', '..h...h...h...h.', '....c.......c...'], ['K...K...K...K...', '..H...H...H...H.', '....s.......s...'], ['K...K...K...K...', 'h.H.h.H.h.H.h.H.', '....s.......s...', '....c.......c...', 'm.mmm.mmm.mmm.mm']], fl: 's..s..s.s.s.tuvv', cr: 'C',
    bs: ['slb', 1, ['', 'R..O..R.R.O.R.O.', 'R.O.R.O.R.O.R.O.', 'R.O.R.OOR.O.R.OL']],
    cp: [{ i: 'cgt', w: 0, ce: 66, n: 4, p: -.4, r: .1, pt: ['x.xx.xx.x.xx.xx.', 'x.xx.xx.x.xx.xx.', 'x.xx.xx.x.xx.xx.', 'xxxx.xxxxx.xx.xx'] }, { i: 'str', w: 0, ce: 72, r: .35, p: .25, pt: ['', '', 'x---------------', 'x-----x-----x---'] }, { i: 'ep', w: -2, ce: 62, n: 4, p: .2, pt: ['x-------x-------', 'x--x--......x-..', 'x--x--......x-..', 'x--x--......x-..'] }] },
  fest: { rv: .7, dw: .6, dg: 1, dr: [['D...............', 'n..nn.n.n..nn.n.'], ['d..xd..xd..xdxx.', 'n..nn.n.n..nn.n.'], ['d..xd..xd..xdxx.', 'n..nn.n.n..nn.n.', 'D...............'], ['D..xd.x.D.xxd.x.', 'n.nnn.nnn.nnn.nn', 'k.......k.......', '....c.......c...', 'p.....p.....p...']], fl: 'd.d.d.d.dddddddd', cr: 'D',
    bs: ['fbs', 0, ['R-------', 'R..RR...R..RR.5.', 'R..RR...R..RR.5.', 'R..RR.5.R..RR.5.']],
    cp: [{ i: 'sham', w: 2, ce: 60, lo: 1, a: 1, n: 3, p: -.3, r: .12, pt: ['', '0.1.0.2.0.1.0.2.', '0.1.0.2.0.1.0.2.', '0011002200110022'] }, { i: 'koto', w: -1, ce: 69, p: .35, r: .3, pt: ['x-------x-------', '', '..x...x...x...x.', '..x...x...x...x.'] }] },
  march: { rv: .78, dw: .5, dg: -1, dr: [['........'], ['k.......k.......', '....s.......s.ss'], ['k...s...k...s.ss', 'h.h.h.h.h.h.h.h.'], ['k...s...k.k.s.ss', 'C.......H...H...|H...H...H...H...', 'm.mmm.mmm.mmm.mm']], fl: 's.sss.sss.ssssss', cr: 'C',
    bs: ['fbs', 0, ['R-------5-------', 'R...5...R...5...', 'R...5...R...5...', 'R...5...R...5...']],
    cp: [{ i: 'brs', w: 0, ce: 60, p: -.25, r: .25, pt: ['', '..x...x...x...x.', '..x...x...x...x.', '..x.x...x.x.x...'] }, { i: 'str', w: -1, ce: 66, p: .25, r: .3, pt: ['x---------------', '', 'x---------------', 'x-------x-------'] }] },
  ctry: { rv: .55, dw: .6, dg: -3, dr: [['....m.......m...'], ['k.......k.......', '....b.......b...', '..m...m...m...m.'], ['k.......k.......', '....s.......s...', 'm.m.m.m.m.m.m.m.'], ['k.....k.k.......', '....s.......s..s', 'm.mmm.mmm.mmm.mm']], fl: '....s.s.s.ssssss', cr: 'C',
    bs: ['ubs', 1, ['R-------4-------', 'R---....4---....', 'R---....4---....', 'R---....4---..L.']],
    cp: [{ i: 'bjo', w: 1, ce: 67, a: 1, n: 3, p: .35, r: .1, pt: ['', '0120120101201201', '0120120101201201', '0120120101201201'] }, { i: 'agt', w: 0, ce: 60, n: 4, p: -.35, pt: ['x---....x---....', '....x-......x-..', '....x-......x-..', '..x-x-x-..x-x-xx'] }] },
  rag: { rv: .5, dw: .5, dg: -6, dr: [[], ['j.......j.......', '....b.......b...'], ['k.......k.......', '....b.......b...', 'h.h.h.h.h.h.h.h.'], ['k.......k.......', '....s.......s...', 'h.h.h.h.h.h.h.h.', '..w...w...w...w.']], fl: '....r.r.r.r.rrrr', cr: 'C',
    bs: ['pno', 0, ['R-......4-......', 'R-......4-......', 'R-......4-......', 'R-......4-......'], null, 0, 36],
    cp: [{ i: 'pno', w: 1, ce: 60, n: 4, p: -.15, pt: ['....x-......x-..', '....x-......x-..', '....x-......x-..', '....x-..x-..x-..'] }, { i: 'ubs', w: -3, ce: 38, lo: 1, pt: ['', '', 'x---....x---....', 'x---....x---....'] }] },
  dnb: { rv: .84, dw: .5, dg: 0, dr: [['h.h.h.h.h.h.h.h.'], ['k.........k.....', '....s.......s...', 'h.h.h.hhh.h.h.h.'], ['k.........k.....', '....S..s.s..S...', 'h.hhh.hhh.hhh.hh'], ['k.k.......k.....|k.........k..k..', '....S..s.s..S..s', 'h.hhh.hhh.hhh.hh', 'H.......H.......']], fl: 's.ss.ss.s.ssssss', cr: 'C', rs: 1,
    bs: ['sbs', 1, ['R---------------', 'R-------..R-R---', 'R-------..R-R---', 'R-----R-..R-R-O-'], { c: 300, e: 900 }, .3],
    cp: [{ i: 'str', w: 0, ce: 62, r: .4, sc: .3, o: { a: .12 }, pt: ['x---------------', 'x---------------', 'x---------------', 'x---------------'] }, { i: 'plk', w: 0, ce: 72, a: 1, n: 3, d: .3, r: .25, p: .3, pt: ['0...1...2...1...', '0..1..2.0..1..2.', '0..1..2.0..1..2.', '0120120101201201'] }, { i: 'ssaw', w: -2, ce: 62, r: .3, sc: .3, pt: ['', '', '', 'x-----x-----x---'] }] },
  house: { rv: .74, dw: .5, dg: 0, dr: [['..h...h...h...h.'], ['K...K...K...K...', '..h...h...h...h.'], ['K...K...K...K...', '..H...H...H...H.', '....c.......c...'], ['K...K...K...K...', '..H...H...H...H.', '....c.......c...', 'q.qqq.qqq.qqq.qq']], fl: 'c..c..c.c.c.cccc', cr: 'C', rs: 1,
    bs: ['sbs', 0, ['', 'R..R..R...R.R...', 'R..R..R...R.R...', 'R..R..R.O.R.R.O.'], { c: 300, e: 1500 }, .6],
    cp: [{ i: 'pno', w: 1, ce: 65, n: 4, r: .2, sc: .3, pt: ['x-------x-------', '..x-..x-...x..x-', 'x-.x-.x-..x-..x-', 'x-.x-.x-..x-..x-'] }, { i: 'str', w: -1, ce: 69, r: .35, sc: .5, pt: ['', '', 'x---------------', 'x---------------'] }] }
};

/* ================ 楽譜 → 音の一覧 ================ */
const bpt = (src, k) => src.split('|')[k % src.split('|').length];
O.compile = S => {
  const ST = STY[S.st], BR = Q * (S.bt || 4), sw = S.sw === undefined ? ST.sw : S.sw, key = S.key || 0, F = S.form.trim().split(/\s+/), secs = []; let at = 0;
  /* 部分を 並べる。'C2' のように 数字つきは べつの部分。'C*' は 1つ もりあげる */
  for (const f of F) { const P = S.p[f]; if (!P) throw new Error(S.id + ' 部分 ' + f); const C = chords(P.c, BR), n = P.n || C.n; secs.push({ f, P, C, n, t: at, e: P.e === undefined ? { I: 1, A: 1, B: 2, C: 3, D: 0, O: 2 }[f[0]] : P.e }); at += n * BR; }
  const end = at; /* 目もり → 秒 */
  const TM = []; { let t = 0, s = 0, b = S.bpm; const pts = []; for (const q of secs) { const v = q.P.bpm; if (v) { if (Array.isArray(v)) for (let i = 0; i < q.n; i++) pts.push([q.t + i * BR, v[0] + (v[1] - v[0]) * i / Math.max(1, q.n - 1)]); else pts.push([q.t, v]); } } TM.push([0, 0, b]); for (const [x, v] of pts) { s += (x - t) / Q * 60 / b; t = x; b = v; TM.push([t, s, b]); } }
  const T0 = x => { let i = TM.length - 1; while (i > 0 && TM[i][0] > x) i--; const q = TM[i]; return q[1] + (x - q[0]) / Q * 60 / q[2]; }, T = x => { if (!sw) return T0(x); const b = Math.floor(x / Q) * Q, r = x - b, h = Q / 2, k = Q * 2 / 3; return T0(b + (r < h ? r / h * k : k + (r - h) / h * (Q - k))); };
  const TR = [], TG = { メロディー: -19, ハモり: -25.5, かざり: -26, 太鼓: -21.5, ベース: -20.5, 伴奏: -26.3 }, tk = o => { const t = Object.assign({ p: 0, r: 0, d: 0, sc: 0, ev: [] }, o); t.tg = TG[t.z] + (t.w || 0); if (t.z === 'ベース') t.lo = 1; TR.push(t); return t; }, put = (t, x, d, m, v) => { const a = T(x), b = T(x + d); t.ev.push([a, Math.max(.03, b - a), m, v]); };
  /* メロディー */
  const mel = [], harm = [], arp = [], L0 = Object.assign({ i: 'lead', r: .22, d: .16 }, S.ld), mt = {}; let k0 = 0; const mtr = (o, k) => { const q = Object.assign({}, L0, k === 'm' ? null : { w: 0 }, o), id = k + q.i + (q.p || 0) + '/' + (q.w || 0) + JSON.stringify(q.o || 0); return mt[id] || (mt[id] = tk(Object.assign(q, { z: k === 'm' ? 'メロディー' : k === 'h' ? 'ハモり' : 'かざり' }))); };
  const D = { ev: [] }, dt = tk({ z: '太鼓', k: 1, wd: ST.dw, w: ST.dg + (S.dg || 0), r: .07 }), drums = []; /* 譜面づくりの めやすに する たいこ */
  const hit = (x, c, v) => { dt.ev.push([T(x), 0, c, v]); drums.push([x, c, v]); };
  for (const q of secs) {
    const P = q.P, e = q.e, n = q.n, st = P.st ? STY[P.st] : ST, wl = (o, src, z) => { const M = mml(src), tr = mtr(o, z || 'm'); let r = 0; while (r < n * BR) { for (const v of M.ev) { if (r + v[0] >= n * BR) break; put(tr, q.t + r + v[0], v[1] * (o.sl || .96), v[2] + key + (o.tr || 0), v[3]); } r += M.len || 1e9; } return M; };
    if (P.m) { const M = wl(typeof P.ld === 'string' ? { i: P.ld } : P.ld || {}, P.m); if (Math.abs(M.len - n * BR) > .5 && (n * BR) % M.len) throw new Error(S.id + ' ' + q.f + ' メロディーの長さ ' + M.len / BR + '小節 / ' + n); let r = 0; while (r < n * BR) { for (const v of M.ev) mel.push([q.t + r + v[0], v[1], v[2] + key, v[3]]); r += M.len; } }
    for (const [k, o] of [['h', { p: .4 }], ['k', { p: -.45 }], ['j', { p: .5 }]]) if (P[k]) { const a = Array.isArray(P[k]) ? P[k] : [P[k], {}], M = wl(Object.assign({}, o, typeof a[1] === 'string' ? { i: a[1] } : a[1]), a[0], k); if (Math.abs(M.len - n * BR) > .5 && (n * BR) % M.len) throw new Error(S.id + ' ' + q.f + ' ' + k + 'の長さ ' + M.len / BR + '小節 / ' + n); let r = 0; if (k !== 'h') while (r < n * BR) { for (const v of M.ev) harm.push([q.t + r + v[0], v[1], v[2] + key, v[3]]); r += M.len; } }
    /* 和音の 表(くりかえし) */
    const CL = []; for (let r = 0; r < n; r += q.C.n) for (const c of q.C.L) if (r * BR + c[0] < n * BR) CL.push([r * BR + c[0], c[1], c[2]]); q.CL = CL; const cAt = x => { let i = CL.length - 1; while (i > 0 && CL[i][0] > x + .01) i--; return i; };
    const off = P.no || '';
    /* たいこ */
    if (!off.includes('d')) for (let b = 0; b < n; b++) {
      const last = b === n - 1 && P.fl !== 0 && n > 1, G = (P.dr || st.dr[e]).map(s => bpt(s, b)), fl = last && (e > 0 || P.fl) ? P.fl || st.fl : null, ox = q.t + b * BR;
      for (const g of G) { const u = BR / g.length; for (let i = 0; i < g.length; i++) { if (g[i] === '.') continue; if (fl && i >= g.length / 2 && !'n'.includes(g[i])) continue; hit(ox + i * u, g[i], i % (g.length / (S.bt || 4)) ? .8 : 1); } }
      if (fl) { const u = BR / fl.length; for (let i = fl.length >> 1; i < fl.length; i++) if (fl[i] !== '.') hit(ox + i * u, fl[i], .7 + .3 * i / fl.length); }
      if (!b && e >= 2 && st.cr) hit(ox, st.cr, .9); else if (b === n / 2 && e === 3 && st.cr && n >= 8) hit(ox, st.cr, .7);
    }
    /* もりあがる 手前の ザーッ */
    if (st.rs && secs[secs.indexOf(q) + 1] && secs[secs.indexOf(q) + 1].e > e && n > 3) { const t = mt._rs || (mt._rs = tk({ z: 'かざり', i: 'rise', w: -1, r: .2 })); put(t, q.t + (n - 2) * BR, 2 * BR, 60, 1); }
    /* ベース */
    if (!off.includes('b') && st.bs) {
      const [ins, g, PT, o, sc, lo] = st.bs, t = mt['_b' + ins] || (mt['_b' + ins] = tk({ z: 'ベース', i: ins, w: g, o: o || {}, sc: sc || 0 })), pt = P.bs || PT[e] || ''; if (pt === 'W') { /* 歩くベース */
        for (let b = 0; b < n; b++) for (let k = 0; k < 4; k++) { const x = b * BR + k * Q, i = cAt(x), c = CL[i][2], nx = CL[(i + 1) % CL.length][2], r = low(c.b, 28 + key % 12), z = CL[i][0] + CL[i][1] - x <= Q + .1; let m; if (Math.abs(CL[i][0] - x) < 1) m = r; else if (z) { const w = low(nx.b, 28 + key % 12); m = w > r ? w - 1 : w + 1; if (m < 28) m += 12; } else m = r + [c.k[1] || 4, c.k[2] || 7, 9][(k + b) % 3 === 0 ? 0 : k % 2 ? 0 : 1]; put(t, q.t + x, Q * .92, m + key, k % 2 ? .92 : 1); } }
      else if (pt) for (let b = 0; b < n; b++) { const s = bpt(pt, b), u = BR / s.length; for (let i = 0; i < s.length; i++) { const ch = s[i]; if (ch === '.' || ch === '-') continue; let j = i + 1; while (s[j] === '-') j++; const x = b * BR + i * u, ci = cAt(x), c = CL[ci][2]; if (c.N) continue; const r = low(c.b, lo || 28), d = { R: 0, O: 12, 5: 7, 4: -5, 3: c.m ? 3 : 4, 7: 10 }[ch]; let m = r + (d === undefined ? 0 : c.k[2] === 6 && ch === '5' ? 6 : d); if (ch === 'L') { const w = low(CL[(ci + 1) % CL.length][2].b, lo || 28); m = w > r ? w - 1 : w + 1; } if (m < 26) m += 12; put(t, q.t + x, (j - i) * u * (s[i + 1] === '-' ? .97 : .82), m + key, i % 4 ? .88 : 1); } }
    }
    /* 和音の 楽器 */
    if (!off.includes('c')) (P.cp || st.cp).forEach((c, ck) => {
      const pt = c.pt[e]; if (!pt || off.includes(String(ck))) return; const id = '_c' + (P.cp ? q.f : P.st || '') + ck, t = mt[id] || (mt[id] = tk({ z: '伴奏', i: c.i, w: c.w || 0, p: c.p || 0, r: c.r || 0, d: c.d || 0, sc: c.sc || 0, o: c.o || {} })); let pv = null, li = -1, vc = [];
      for (let b = 0; b < n; b++) { const s = bpt(pt, b), u = BR / s.length; for (let i = 0; i < s.length; i++) { const ch = s[i]; if (ch === '.' || ch === '-') continue; let j = i + 1; while (s[j] === '-') j++; const x = b * BR + i * u, ci = cAt(x), k = CL[ci][2]; if (k.N) continue; if (ci !== li) { li = ci; if (c.lo) { let r = low(k.b, c.ce - 6); if (r > c.ce + 6) r -= 12; vc = c.a ? [r, r + 12, r + 7, r + 19] : [r]; } else { vc = voice(k, c.ce, pv, c.n || 3); pv = vc; } }
        /* のばす音は つぎの和音の 手前で きる */ const d = Math.min((j - i) * u, CL[ci][0] + CL[ci][1] - x) * (s[i + 1] === '-' ? .97 : .78), v = ch === 'X' ? 1.12 : i % (s.length / (S.bt || 4)) ? .84 : 1; if (c.a) { const w = +ch, m = vc.length ? vc[w % vc.length] + 12 * Math.floor(w / vc.length) : 0; if (m) { put(t, q.t + x, d, m + key, v); arp.push([q.t + x, d, m + key, .9]); } } else { if (vc.length > 1) arp.push([q.t + x, d, vc[vc.length - 1] + key, .7]); for (const m of vc) put(t, q.t + x, d, m + key, v * (vc.length > 1 ? 3.2 / (vc.length + .2) * .95 : 1)); } } }
    });
    void D; void k0;
  }
  const len = T(end), bars = [], beats = []; for (let x = 0; x <= end; x += Q) { beats.push(T0(x)); if (x % BR === 0) bars.push(T0(x)); }
  return { len, bt: 60 / S.bpm, br: 60 / S.bpm * (S.bt || 4), tr: TR.filter(t => t.ev.length), rv: S.rv || ST.rv, lv: S.lv, T, end, BR, bars, beats, mel, harm, arp, drums, secs: secs.map(q => ({ f: q.f, t: q.t, e: q.e, n: q.n })) };
};
O.song = id => O.SONGS.find(s => s.id === id);
O.add = L => { for (const s of L) O.SONGS.push(s); };
})();
