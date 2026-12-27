/* tune2.js — 音ゲーの曲(むかしからある 有名な曲を この作品のために 作りかえた物。どれも 作曲者の権利は 切れている) */
(function () {
'use strict';
const O = window.TW.Oto;
/* 天国と地獄 */
const CAN = 'l8 c2 d f e d | g4 g4 g a e f | d4 d4 d f e d | c >c< b a g f e d | c2 d f e d | g4 g4 g a e f | d4 d4 d f e d | c g d e c4 r4 ';
/* トルコ行進曲 */
const TP = 'o4b16a16g+16a16 ', TA = 'o5c8r8d16c16o4b16o5c16 e8r8f16e16d+16e16 b16a16g+16a16b16a16g+16a16 o6c4o5a8o6c8 o5b8a8g8a8 b8a8g8a8 b8a8g8f+8 e4 ', TB = 'o5e8f8 ', TC = 'o5g8g8a16g16f16e16 d4e8f8 g8g8a16g16f16e16 d4c8d8 e8e8f16e16d16c16 o4b4o5c8d8 e8e8f16e16d16c16 o4b4 ', TZ = 'o5c8r8d16c16o4b16o5c16 e8r8f16e16d+16e16 b16a16g+16a16b16a16g+16a16 o6c4o5a8b8 o6c8o5b8a8g+8 a8e8f8d8 c4o4b8.a16 a4 ', TM = 'o6c+4<a8b8> c+8<b8a8g+8 f+8g+8a8b8 g+8e8a8b8 >c+4<a8b8 >c+8<b8a8g+8 f+8b8g+8e8 a4 ', AM = 'Am Am Em B:Em', AZ = 'Am Am Am:Dm E:Am', AC = 'C:G C:G Am:E Am:E', AJ = 'A D:E A Bm:E:A:A';
/* 山の魔王の宮殿で */
const G1 = 'l8 <b> c+ d e f+ d f+4 | f c+ f4 e c e4 | <b> c+ d e f+ d f+ b | a f+ d f+ a2 ', G2 = 'l8 f+ g+ a+ b >c+< a+ >c+4< | >d< a+ >d4 c+< a+ >c+4< | f+ g+ a+ b >c+< a+ >c+4< | >d< a+ >d4 c+2< ', GA = 'Bm C+:C Bm D', GB = 'F+ Du:F+ F+ Du:F+';
/* カノン */
const CC = 'D:A Bm:F+m G:D G:A', C1 = 'l2o5 f+ e | d c+ | <b a | b> c+', C2 = 'l8o4 d f+ a g f+ d f+ e | d <b> d a g b a g | f+ d e >c+ d f+ a< a | b g a f+ d >d d.<', C3 = 'l16o5 a8f+g a8f+g a<ab>c+def+g | f+8de f+8<f+g abagaf+ga | g8ba g8f+e f+ede f+gab | g8ba b8>c+d< ab>c+def+ga';
/* ウィリアム・テル */
const W1 = 'l16o4 g8ggg8gg >c8d8e8<gg | g8ggg8g>c e4 d<bgg | g8ggg8gg >c8d8e8ce | g4fed8 c8e8c8<gg ', WH = 'l16o5 g8ggg8gg >c8d8e8<gg | g8ggg8g>c e4 d<bgg | g8ggg8gg >c8d8e8ce | g4fed8 c8e8c8<gg ', WC = 'C C:C:C:G C G:C';
/* 聖者の行進 */
const SM = 'l4 r c e f | g1 | r c e f | g1 | r c e f | g2 e2 | c2 e2 | d1 | r e e d | c2. c | e2 g2 | g f2. | r e f8g8 f | e2 c2 | d2 <b2> | c1 ', SC = 'C C C C C C C G7 C C7 F F C G7 C C';
/* アルプス一万尺 */
const AL = 'l4o5 c c d e | c e d <g> | c c d e | c2 <b2> | c c d e | f e d c | <b g a b> | c2 c2 | <a.b8 a g | a b> c2 | <g.a8 g f | e2 g2 | a.b8 a g | a b> c <a | g> c <b> d | c2 c2 ', AH = 'C C:G C C:G C F G C F F C C F F C:G C';
/* 白鳥の湖 */
const SW = 'l8o5 f+2 <b> c+ d e | f+4.d f+4.d | f+4.<b> d <b g> d | <b2> r e d c+ | f+2 <b> c+ d e | f+4.d f+4.d | f+4.<b> d <b g> d | <b2.> r4 ', SH = 'Bm Bm Bm:G Bm:F+7 Bm Bm Bm:G Bm';
/* 運命 */
const F1 = 'l8o4 r g g g e- a- a- a- | g >e- e- e- c2< | r g g g d a- a- a- | g >f f f d2< | r >g g f e-2 | r g g f e-2 | r g g f e- c <g> c | d <b g b> d4 g4 ', FH = 'Cm Cm G7 G7 Cm Fm Cm G';
/* 交響曲40番 */
const M40 = 'l8o5 d4 e- d d4 e- d | d4 b-4 r4 b- a | g4 g f e-4 e- d | c4 c4 r4 d c | c4 d c c4 d c | c4 a4 r4 a g | f+4 f+ e- d4 d c | <b-4 b-4> r4 e- d ', MH = 'Gm Gm E- Cm D7 D7 D7 Gm';
/* ねこふんじゃった */
const NK = 'l8 o4f a a o5d16c16 o4f a a o5d16c16 | o4f a d a c b- b- o5d16c16 | o4c b- b- o5d16c16 o4c b- b- o5d16c16 | o4c b- d b- f a a o5d16c16 ', NC = 'F F:C7 C7 C7:F';
/* エリーゼのために */
const E1 = 'l8o5 e d+ e d+ e <b> d c | <a4.> <c e a> r4 | <b4.> <e g+ b> r4 | c4.<e> e d+ e d+ | e d+ e d+ e <b> d c | <a4.> <c e a> r4 | <b4. e> c <b> r4 | <a2.> r4 ', EA = 'Am Am E Am Am Am E Am', E2 = 'l8o5 e4.<g> f e r4 | d4.<f> e d r4 | c4.<e> d c r4 | <b4.e> e4 d+4 ', EB = 'C G Am E';
/* きらきら星 */
const KR = 'l4o5 c c g g | a a g2 | f f e e | d d c2 | g g f f | e e d2 | g g f f | e e d2 | c c g g | a a g2 | f f e e | d d c2 ', KH = 'C F:C F:C G:C C:F C:G C:F C:G C F:C F:C G:C';

O.add([
  { id: 'cancan', n: '天国と地獄', by: 'オッフェンバック', g: 'クラシック', bpm: 164, st: 'march', ld: { i: 'brs' }, cols: ['#ff5a5f', '#ffe066'], bg: 'candy', form: 'I A A2 B A3', p: {
    I: { e: 2, c: 'G G G G', m: 'l8o5 g r g r g r g r | g a b >c d4 r4 | d r d r d r d r | d c< b a g4 g4' },
    A: { e: 1, c: 'C C G C C C G C', m: 'o5' + CAN },
    A2: { e: 2, c: 'C C G C C C G C', m: 'o6' + CAN, ld: { i: 'flu' }, k: ['o5' + CAN, { i: 'brs', p: 0 }] },
    B: { e: 2, st: 'rock', c: 'F C G C F C D7 G', m: 'l8o5 a4 a4 a >c< b a | g4 g4 g >c< b g | f4 f4 f a g f | e g >c< g e4 r4 | a4 a4 a >c< b a | g4 g4 g >c< b g | f+ a >c< a f+ a >c< a | b >d g d< b g a b' },
    A3: { e: 3, st: 'rock', c: 'C C G C C C G C', m: 'o5' + CAN, ld: { i: 'lead' }, k: ['o6' + CAN, { i: 'flu', p: .3 }] } } },

  { id: 'turk', n: 'トルコ行進曲', by: 'モーツァルト', g: 'クラシック', bpm: 138, st: 'edm', ld: { i: 'plk', r: .22, d: .14, o: { c: 7000, l: .22, k: 9 } }, cols: ['#ff9f1c', '#2ec4b6'], bg: 'desert', form: 'I A A2 B Z M B2 Z2', p: {
    I: { e: 1, c: 'Am Am', m: 'l8o5 a4 r4 e4 r4 | a4 r4 r4 ' + TP, fl: 0 },
    A: { e: 1, c: AM, m: TA + TP }, A2: { e: 2, c: AM, m: TA + TB }, B: { e: 2, c: AC, m: TC + TP }, Z: { e: 2, c: AZ, m: TZ + 'o5a8b8 ', fl: 'c...c...c.c.cccc' },
    M: { e: 3, c: AJ + ' ' + AJ, m: TM + 'o5a8b8 ' + TM + 'o5e8f8 ', ld: { i: 'lead' }, k: ['l8o5 (e a >c+< a)2 | f+ a >d< a e g+ b g+ | (e a >c+< a)2 | f+ b e g+ a4 r4', { i: 'bel', p: .4 }] },
    B2: { e: 2, c: AC, m: TC + TP }, Z2: { e: 3, c: AZ, m: TZ + 'r4 ', ld: { i: 'lead' }, fl: 0 } } },

  { id: 'grieg', n: '山の魔王の宮殿で', by: 'グリーグ', g: 'クラシック', bpm: 112, st: 'march', ld: { i: 'fbs', r: .2 }, cols: ['#2f6d4f', '#ffb703'], bg: 'cave', form: 'A B A2 A2 B2 A3 A3 B3 A4 A4 Z', p: {
    A: { e: 0, bpm: 118, c: GA, m: 'o4' + G1, st: 'swing', no: 'dc', fl: 0 }, B: { e: 1, bpm: 124, c: GB, m: 'o4' + G2, no: 'd', fl: 0 },
    A2: { e: 1, bpm: 136, c: GA, m: 'o5' + G1, ld: { i: 'plk', o: { c: 4200 } } }, B2: { e: 2, bpm: 150, c: GB, m: 'o5' + G2, ld: { i: 'plk', o: { c: 5200 } } },
    A3: { e: 2, bpm: 166, c: GA, m: 'o5' + G1, ld: { i: 'brs' }, h: ['o4' + G1, { i: 'dst', p: 0, o: { s: 1 } }] }, B3: { e: 3, bpm: 178, c: GB, m: 'o5' + G2, ld: { i: 'brs' }, st: 'rock' },
    A4: { e: 3, bpm: 192, st: 'metal', c: GA, m: 'o5' + G1, ld: { i: 'brs' }, h: ['o5' + G1, { i: 'dst', p: .3, o: { s: 1 } }] },
    Z: { e: 3, bpm: 192, st: 'metal', c: 'Bm N Bm N Bm Bm', m: 'l8o5 b4 r4 r2 | r1 | b4 r4 r2 | r1 | b b b b b b b b | b2.r4', ld: { i: 'brs' }, dr: ['C...............|................', 'k...............|................', 'S...............|................'], fl: 0 } } },

  { id: 'canon', n: 'カノン', by: 'パッヘルベル', g: 'クラシック', bpm: 100, st: 'rock', ld: { i: 'dst', r: .25, d: .18, o: { s: 1 } }, cols: ['#3d8bff', '#fff1a8'], bg: 'sky', form: 'I A B C D C2 O', p: {
    I: { e: 1, c: CC, m: C1, ld: { i: 'str' }, no: 'd01', fl: 0 },
    A: { e: 1, c: CC, m: C2 + 'c+16', ld: { i: 'plk' }, k: [C1, { i: 'str', p: 0 }], no: '01' },
    B: { e: 2, c: CC, m: C2.replace('o4', 'o5') + 'c+16', k: ['l8o4 d d f+ f+ c+ c+ e e | <b b> d d <a a> c+ c+ | <g g b b> d d f+ f+ | <g g b b> c+ c+ e e', { i: 'ep' }] },
    C: { e: 3, c: CC, m: C3, ld: { i: 'lead' } },
    D: { e: 3, c: CC, m: 'l8o5 f+4. a16g16 e4. g16f+16 | d4. f+16e16 c+4 e4 | <b4>d4 <a4>d4 | <b> d g4 a16g16f+16g16 a4' },
    C2: { e: 3, c: CC, m: C3, ld: { i: 'lead' }, h: [C1, { i: 'dst', p: -.3, o: { s: 1 } }], fl: 's.s.sss.ssssssss' },
    O: { e: 1, c: 'D', n: 2, m: 'l4o5 d1 | r1', fl: 0, no: 'd01' } } },

  { id: 'elise', n: 'エリーゼのために', by: 'ベートーベン', g: 'クラシック', bpm: 132, st: 'house', ld: { i: 'pno', r: .25, d: .1 }, cols: ['#8a4fff', '#ffc2e2'], bg: 'star', form: 'I A B C B2 C2 O', p: {
    I: { e: 0, c: 'Am Am E Am', m: 'l8o5 e d+ e d+ e <b> d c | <a4.> <c e a> r4 | <b4.> <e g+ b> r4 | c4.<e> e d+ e d+', no: 'd', fl: 0 },
    A: { e: 1, c: EA, m: E1 }, B: { e: 2, c: EB, m: E2 },
    C: { e: 3, c: EA, m: E1, ld: { i: 'lead' }, k: ['l8o5 r2 r4 >e4< | r4 r c e a e4 | r4 r e g+ b g+4 | r2 >e4 e4<', { i: 'bel', p: .4 }] },
    B2: { e: 2, c: EB, m: E2, ld: { i: 'str' }, k: [E2.replace('o5', 'o6'), { i: 'bel', p: .3 }] },
    C2: { e: 3, c: EA, m: 'l16o5 ed+ed+e<b>dc <a8>cea>c<ae | a8ec<a>cea >c8<aeceae | ed+ed+e<b>dc <b8>eg+b>e<bg+ | >c8<aecea>c< a8ec<a>cea | ed+ed+e<b>dc <a8>cea>c<ae | a8ec<a>cea >c8<aeceae | e8d+efed+e <b8>eg+bg+e<b> | <a8>ceaec<a> a4r4', ld: { i: 'lead' } },
    O: { e: 0, c: 'Am Am', m: 'l8o5 e d+ e d+ e <b> d c | <a2.> r4', no: 'd', fl: 0 } } },

  { id: 'tell', n: 'ウィリアム・テル', by: 'ロッシーニ', g: 'クラシック', bpm: 154, st: 'march', ld: { i: 'brs' }, cols: ['#d4a017', '#8b1e3f'], bg: 'meadow', form: 'I A A2 B A3 C C2 B2 C3 O', p: {
    I: { e: 1, c: 'G G G G', m: 'l16o5 g4 g4 g8ggg8gg | g4 r4 r2 | g4 g4 g8ggg8gg | g4 r4 r4 r8 <gg>', fl: 0 },
    A: { e: 1, c: WC, m: W1 }, A2: { e: 2, c: WC, m: W1 },
    B: { e: 2, c: 'Am E Am E:G', m: 'l16o5 a8aaa8aa >c8<b8a8ee | b8bbb8bb >d8c8<b8ee | a8aaa8aa >c8e8 e8dc< | b8a8g+8a8 b8 r8 r8 <gg> ', ld: { i: 'str' } }, A3: { e: 2, c: WC, m: W1 },
    C: { e: 3, st: 'rock', c: WC, m: WH, ld: { i: 'lead' } }, C2: { e: 3, st: 'rock', c: WC, m: WH, ld: { i: 'lead' }, k: ['l8o6 e4 e4 e4 r4 | e4 e4 g4 d4 | e4 e4 e4 r4 | d4 <b4> c4 r4', { i: 'brs', p: -.35 }] },
    B2: { e: 2, st: 'rock', c: 'Am E Am E:G', m: 'l16o5 a8aaa8aa >c8<b8a8ee | b8bbb8bb >d8c8<b8ee | a8aaa8aa >c8e8 e8dc< | b8a8g+8a8 b8 r8 r8 gg ', ld: { i: 'dst', o: { s: 1 } } },
    C3: { e: 3, st: 'rock', c: WC, m: WH, ld: { i: 'lead' }, h: [W1, { i: 'brs', p: -.3 }] },
    O: { e: 3, st: 'rock', c: 'C G C C', m: 'l8o6 c4 e4 g4 e4 | d4 <b4 g4 b4> | c c16c16 c c c c16c16 c c | c2.r4', fl: 0 } } },

  { id: 'swan', n: '白鳥の湖', by: 'チャイコフスキー', g: 'クラシック', bpm: 170, st: 'dnb', ld: { i: 'str', r: .4, d: .1 }, cols: ['#5b8def', '#e8f0ff'], bg: 'lake', form: 'I A B C C2 O', p: {
    I: { e: 0, c: SH, m: SW, ld: { i: 'flu' }, no: 'd', fl: 0 },
    A: { e: 1, c: SH, m: SW },
    B: { e: 2, c: 'Em F+m G A Em F+m G F+7', m: 'l8o5 g4.f+ g4 b4 | a4.g f+4 a4 | b4.a b4 >d4< | >c+4< b4 a4 e4 | g4.f+ g4 b4 | >c+4< a4 f+4 a4 | b4 >d4 e4 d4< | >c+4< a+4 f+4 r4' },
    C: { e: 3, c: SH, m: SW, ld: { i: 'lead' }, k: ['l8o6 r1 | r4 d <b> r4 d <b> | r1 | r4 f+ d <b> r r4', { i: 'bel', p: .4 }] },
    C2: { e: 3, c: SH, m: SW, ld: { i: 'lead' }, h: [SW.replace('o5', 'o6'), { i: 'str', p: 0 }] },
    O: { e: 0, c: 'Bm Bm', m: 'l8o5 f+2 <b> c+ d e | f+1', no: 'd', fl: 0 } } },

  { id: 'fate', n: '運命', by: 'ベートーベン', g: 'クラシック', bpm: 162, st: 'metal', ld: { i: 'str', r: .25 }, cols: ['#1d3557', '#e63946'], bg: 'maou', form: 'I A B A2 C O', p: {
    I: { e: 0, c: 'Cm Cm G7 G7', m: 'l8o4 r g g g e-2 | r1 | r f f f d2 | r1', no: 'dbc', ld: { i: 'str' }, h: ['l8o3 r g g g e-2 | r1 | r f f f d2 | r1', { i: 'brs', p: 0 }], fl: 0 },
    A: { e: 1, st: 'rock', c: FH, m: F1 },
    B: { e: 2, st: 'rock', c: 'E- B- E- B- E- Cm A- B-', m: 'l8o4 r b- b- b- >e-2 | f2 <b-2> | <b-4> e-4 d4 e-4 | f4 c4 c4 <b-4 | b-4> e-4 d4 e-4 | g4 e-4 c4 e-4 | a-4 g4 f4 e-4 | d4 f4 b-4 r4', ld: { i: 'flu' } },
    A2: { e: 3, c: FH, m: F1.replace('o4', 'o5').replace('| r >g g f e-2 | r g g f e-2 | r g g f e- c <g> c | d <b g b> d4 g4', '| r g g f e-2 | r g g f e-2 | r g g f e- c <g> c | d <b g b> d4 g4'), ld: { i: 'brs' }, h: [F1, { i: 'dst', p: .2, o: { s: 1 } }] },
    C: { e: 3, c: 'Cm Cm Fm G Cm A- Fm:G Cm', m: 'l8o5 g g g e- g g g e- | g g a- g f e- d c | f f f d f f f a- | g f e- d g4 <g4> | g g g e- g g g e- | a- a- a- f a- g f e- | f e- d c <b> d g f | e- c c c c4 r4', ld: { i: 'brs' }, h: ['l8o4 g g g e- g g g e- | g g a- g f e- d c | f f f d f f f a- | g f e- d g4 <g4> | g g g e- g g g e- | a- a- a- f a- g f e- | f e- d c <b> d g f | e- c c c c4 r4', { i: 'dst', p: 0, o: { s: 1 } }] },
    O: { e: 2, c: 'Cm G Cm Cm', m: 'l8o5 r g g g e-2 | r f f f d2 | r c c c c c c c | c2. r4', ld: { i: 'brs' }, fl: 0 } } },

  { id: 'saints', n: '聖者の行進', by: 'アメリカの古い歌', g: 'クラシック', bpm: 204, st: 'swing', ld: { i: 'brs' }, cols: ['#ffbe0b', '#3a86ff'], bg: 'town', form: 'I A B A2 O', p: {
    I: { e: 1, c: 'C C G7 G7', m: 'l8o5 c e g >c< a4 g4 | e4 c4 r2 | d f a b >d4< b4 | g4 r4 r2', fl: 's.ss.ss.ss.s' },
    A: { e: 1, c: SC, m: 'o5' + SM },
    B: { e: 2, c: SC, m: 'l8o5 r g e g >c< a g e | g4.e r c d e | f+ g e c d e g a | >c4.< g r4 g a | b- a g e g e c d | e4 g a r >c< a g | e g a >c e d c< a | b a g f d4 r4 | r e g a >c d e4< | >e c< b- g e g b- >c< | >c< a f a >c d c< a | a >c d f d c< a f | g >c e g e c< a g | f g a b >d< b g f | e g >c4< r >e d c< | >c4< r4 r2', ld: { i: 'pno' } },
    A2: { e: 3, c: SC, m: 'o5' + SM, k: ['l8o6 r1 | r4 c <a g e> r4 | r1 | r4 <g a b>c r4 | r1 | r4 <b- g e> r r4 | r4 c e g e c4 | r4 d <b g f> r4 | r1 | r4 <b- g> c e r4 | r4 c <a f a> c4 | r4 c d f d c4 | r1 | r4 d <b g> d r4 | r4 c e g e c4 | c4 r4 r2', { i: 'flu', p: .35 }], h: ['l4o4 r e g a | b1 | r e g a | b1 | r e g a | b2 g2 | e2 g2 | f1 | r g g f | e2. e | g2 b-2 | a a2. | r g a8b8 a | g2 e2 | f2 d2 | e1', { i: 'brs', p: -.4 }] },
    O: { e: 3, c: 'C G7 C C', m: 'l8o5 c e g >c< a g e c | d4 g4 b4 >d4< | >c4 r4 c4 r4 | c2 r2', fl: 0 } } },

  { id: 'alps', n: 'アルプス一万尺', by: 'アメリカの古い歌', g: 'クラシック', bpm: 164, st: 'ctry', ld: { i: 'flu', r: .12 }, cols: ['#57cc99', '#c7f9cc'], bg: 'meadow', form: 'I A A2 A3 O', p: {
    I: { e: 1, c: 'C G C G', m: 'l8o5 e g e c e g e c | d g d <b> d g d <b> | e g e c e g e c | d4 d4 d4 r4', ld: { i: 'bjo' } },
    A: { e: 1, bpm: 164, c: AH, m: AL }, A2: { e: 2, bpm: 190, c: AH, m: AL, k: [AL.replace('o5', 'o4'), { i: 'acc', p: -.3 }] }, A3: { e: 3, bpm: 214, c: AH, m: AL, ld: { i: 'lead' }, k: [AL.replace('o5', 'o6'), { i: 'flu', p: .3 }] },
    O: { e: 3, bpm: 214, c: 'F C G C', m: 'l8o5 a4.b a4 >c4< | g4.a g4 >c4< | g4 >c4< b4 >d4< | >c4 c4 c4 r4<', fl: 0 } } },

  { id: 'kira', n: 'きらきら星', by: 'フランスの古い歌', g: 'クラシック', bpm: 126, st: 'kawa', ld: { i: 'bel', r: .3 }, cols: ['#ffd60a', '#7bdff2'], bg: 'star', form: 'A B C O', p: {
    A: { e: 1, c: KH, m: KR },
    B: { e: 2, c: KH, m: 'l8o5 c <g> c e g e g >c< | a >c< a f g e c4 | f a f d e g e c | d f d <b> c2 | g >c< g e f a f c | e g e c d <b g4> | g >c< g e f a f c | e g e c d <b g4> | c <g> c e g e g >c< | a >c< a f g e c4 | f a f d e g e c | d f d <b> c4 r4', ld: { i: 'plk' }, k: [KR, { i: 'bel', p: .3 }] },
    C: { e: 3, c: KH, m: KR.replace('o5', 'o6'), ld: { i: 'lead' }, k: ['l16o5 (c e g e)4 | (c f a f)2 (c e g e)2 | (c f a f)2 (c e g e)2 | (<b> d g d)2 (c e g e)2 | (c e g e)2 (c f a f)2 | (c e g e)2 (<b> d g d)2 | (c e g e)2 (c f a f)2 | (c e g e)2 (<b> d g d)2 | (c e g e)4 | (c f a f)2 (c e g e)2 | (c f a f)2 (c e g e)2 | (<b> d g d)2 (c e g e)2', { i: 'plk', p: -.3 }] },
    O: { e: 0, c: 'C C', m: 'l8o4 g >c e g >c4< g4 | c1', fl: 0 } } },

  { id: 'neko', n: 'ねこふんじゃった', by: 'むかしの曲', g: 'クラシック', bpm: 138, st: 'rag', ld: { i: 'pno', r: .12 }, cols: ['#ff9b71', '#6a4c93'], bg: 'room', form: 'I A A B A2 B2 A3 O', p: {
    I: { e: 1, c: 'C7 C7', m: 'l8o5 c4 r4 c4 r4 | c4 r4 r4 r d16c16', fl: 0 },
    A: { e: 1, c: NC, m: NK },
    B: { e: 2, c: 'B- F C7 F:C7', m: 'l8o5 d d f d b-4 f4 | c c f c a4 f4 | e e g e b- a g e | f4 a4 >c4 r< d16c16', ld: { i: 'cgt' } },
    A2: { e: 2, c: NC + ' ' + NC, m: NK + NK, k: ['l8o6 r2 r4 c4 | r2 r4 <b-4> | r2 r4 <b-4> | r2 r4 <a4>', { i: 'bel', p: .4 }] },
    B2: { e: 2, c: 'B- F C7 F:C7', m: 'l8o5 d f b- f d f b- f | c f a f c f a f | e g b- g e g b- g | f a >c< a f4 r d16c16', ld: { i: 'acc' } },
    A3: { e: 3, c: NC + ' ' + NC, m: (NK + NK).replace(/o5/g, 'o7').replace(/o4/g, 'o5').replace(/o7/g, 'o6'), k: [NK, { i: 'chip', p: -.3 }] },
    O: { e: 3, c: 'F:C7 F', m: 'l8o5 f a >c< a c e g b- | f4 >f4 f4< r4', fl: 0 } } },

  { id: 'mz40', n: '交響曲 第40番', by: 'モーツァルト', g: 'クラシック', bpm: 126, st: 'house', ld: { i: 'str', r: .26 }, cols: ['#e76f51', '#264653'], bg: 'hall', form: 'I A B A2 C O', p: {
    I: { e: 1, c: 'Gm Gm', m: 'l8o5 g4 r4 g4 r4 | g4 r4 r4 e- d', ld: { i: 'pno' }, fl: 0 },
    A: { e: 1, c: MH, m: M40 },
    B: { e: 2, c: 'E- F Gm Gm E- F D7 D7', m: 'l8o5 b-4 b- a g4 b-4 | a4 a g f4 a4 | b-4.a g4 d4 | g2 r4 g a | b-4 b- a g4 b-4 | >c4 c< b- a4 >c4< | >d4 c< a f+4 a4 | >d2< r4 e- d', ld: { i: 'flu' } },
    A2: { e: 3, c: MH, m: M40, ld: { i: 'lead' }, k: [M40.replace('o5', 'o4'), { i: 'str', p: 0 }] },
    C: { e: 3, c: 'E- F Gm Gm E- F Gm Gm', m: 'l8o6 d d r d c <b- r b-> | c c r c <b- a r a> | <b- b- r b- a g r g> | <a b- r a g d g a> | d d r d c <b- r b-> | c c r c d e- r f | d <b- r g> d <b- r g> | <g2> r2', ld: { i: 'lead' } },
    O: { e: 1, c: 'Gm Gm', m: 'l8o5 d4 e- d d4 e- d | <g4> r4 r2', ld: { i: 'pno' }, fl: 0 } } }
]);
})();
