/* tune1.js — 音ゲーの曲(この作品のために 作った曲)。書き方は songs.js の はじめを 見てください */
(function () {
'use strict';
const O = window.TW.Oto, BY = 'オリジナル';
O.add([
  { id: 'dash', n: '放課後ダッシュ！', by: BY, g: 'ロック', bpm: 174, st: 'rock', ld: { i: 'lead' }, cols: ['#ff6a3d', '#ffd23f'], bg: 'school', form: 'I A B C O', p: {
    I: { e: 2, c: 'G A F+m Bm', m: 'l8o5 d4.d r d e f+ | e4.e r e f+ g | f+4.f+ r a g f+ | d2.r4' },
    A: { e: 1, c: 'D A.C+ Bm F+m G D Em A', m: 'l8o4 r f+ g a4 a b a | e4.e e4 r4 | r d e f+4 f+ g f+ | c+4.c+ c+4 r4 | r g a b4 b >c+< b | a4.f+ a4 r4 | g g g4 f+ e d e | e2.r4' },
    B: { e: 2, c: 'Bm F+m G D Em F+m G A', m: 'l8o5 d4 d e d4 c+ <b> | c+4.<a a4> r4 | <b4 b> c+ d4 e d | f+4.e f+4 r4 | g4 g a g4 f+ e | a4 a b a4 g f+ | b4.b b4 >d4< | >c+4< r a a a r4', h: 'l8o4 f+4 f+ g f+4 e d | e4.c+ c+4 r4 | d4 d e f+4 g f+ | a4.g a4 r4 | b4 b >c+< b4 a g | >c+4 c+ d c+4< b a | >d4.d d4 g4< | >e4< r >e e e< r4' },
    C: { e: 3, c: 'G A F+m Bm G A D D G A F+m Bm G A D D', m: 'l8o5 b b a b r a g f+ | e4.a a g f+ e | f+ f+ e f+ r e d c+ | <b4.> d d e f+ g | g4.g g f+ e d | e4.e f+ g a4 | f+4.d d e f+ a | a2.r4 | b b a b r b >c+ d< | >e4.< a a b >c+< a | >c+ c+< b >c+< r b a f+ | b4.f+ f+ g a b | b4.b b a g f+ | a4.a b >c+ e4< | >d4.< a f+4 a4 | >d2.<r4',
      k: ['l8o5 r4 d4 r4 d4 | r4 c+4 r4 c+4 | r4 <a4> r4 <a4> | r4 f+4 d4 f+4 | r4 d4 r4 <b4> | r4 c+4 r4 e4 | r4 <a4> r4 a4 | f+4 d4 <a4> r4', { i: 'brs', p: -.45 }] },
    O: { e: 3, c: 'G A D D', m: 'l8o5 d4.d r d e f+ | e4.e r e f+ g | f+4.a >d4< a4 | >d2.<r4', fl: 0 } } },

  { id: 'neon', n: 'ネオンの夜を走れ', by: BY, g: 'ダンス', bpm: 132, st: 'edm', ld: { i: 'lead', d: .3, r: .3 }, cols: ['#7a3cff', '#28e0ff'], bg: 'city', form: 'I A B C O', p: {
    I: { e: 1, c: 'Am F C G', m: 'l8o5 e2.r4 | c2.r4 | g2.r4 | d2.r4', ld: { i: 'str', d: 0 } },
    A: { e: 1, c: 'Am F C G Am F C G', m: 'l8o5 e4.c4.d e | c4.<a4.> c d | e4.g4.e d | d4.<b4.> c d | e4.a4.g e | f4.e4.d c | e4.d4.c d | <b2.>r4', ld: { i: 'plk', o: { c: 6500, l: .3, k: 7 } } },
    B: { e: 2, c: 'F G Am Am', m: 'l8o5 a4 a g a4 >c4< | b4 b a b4 >d4< | >c4< b a b4 >c d< | >e2<r2', h: 'l8o5 c4 c <b> c4 e4 | d4 d c d4 g4 | a4 g f g4 a b | >c2<r2' },
    C: { e: 3, c: 'F G Em Am F G C E F G Em Am F G Am Am', m: 'l8o5 a a r a g a r >c< | b b r b a b r >d< | >e e r e d c< b a | a4.e g a r4 | a a r a g a r >c< | b b r b a b r >d< | >e e r g e d c< b | b4.g+ b >c< b4 | a a r a g a r >c< | b b r b a b r >d< | >e e r e d c< b a | >c4.< a e a >c4< | >c c r c< b >c r e< | >d d r d c d r g< | >e4 d c< b4 a g | a2r2',
      k: ['l16o4 r8a8r8a8r8a8r8a8 | r8b8r8b8r8b8r8b8 | r8g8r8g8r8g8r8g8 | r8a8r8a8r8a8r8a8', { i: 'plk', p: -.5, d: .2 }] },
    O: { e: 1, c: 'Am Am', m: 'l8o5 a4.e4.a4 | a2r2', fl: 0, no: 'd' } } },

  { id: 'pixel', n: 'ドットの勇者', by: BY, g: 'ゲーム音楽', bpm: 156, st: 'chip', ld: { i: 'chip', r: .06, d: .14, o: { w: .25 } }, cols: ['#35c46a', '#c8ff5a'], bg: 'dot', form: 'I A B C C2', p: {
    I: { e: 2, c: 'C F G G', m: 'l8o5 c16c16c16r16 c <g> c e g4 | f16f16f16r16 f c f a >c4< | b.a16 g a b >c d4< | >d4< r4 r g a b' },
    A: { e: 1, c: 'C Am F G C Am F:G C', m: 'l8o5 g4 e c g4 >c4< | a4 g e a2 | f4 g a >c4< a4 | g2.r4 | g4 e c g4 >c4< | >e4 d c< a2 | a g f e d e f d | c2.r4' },
    B: { e: 2, c: 'Am Em F C Dm Am D7 G', m: 'l8o5 a b >c4< b a e4 | g a b4 g e <b4> | a g f4 e f a4 | g2 e4 r4 | f g a4 f d a4 | e f e4 c <a> e4 | f+ g a4 a b >c4< | b4 g4 >d4< r4', k: ['l8o4 c4 e4 a4 e4 | <b4> e4 g4 e4 | c4 f4 a4 f4 | e4 g4 >c4< g4 | d4 f4 a4 f4 | c4 e4 a4 e4 | d4 f+4 a4 >c4< | g4 b4 >d4 g4<', { o: { w: .5 } }] },
    C: { e: 3, c: 'F G Em Am F G C C7', m: 'l8o6 c c <a> c r c d e | d4.<b b a b4> | <b b g b r b> c d | c4.<a a g a4> | <a a f a r a b> c | d4 <b4 g4 b4> | c4.d e4 c4 | c2 r4 <g4>', k: ['l16o4 a8f8a8f8a8f8a8f8 | b8g8b8g8b8g8b8g8 | g8e8g8e8g8e8g8e8 | a8e8a8e8a8e8a8e8 | a8f8a8f8a8f8a8f8 | b8g8b8g8b8g8b8g8 | >c8<g8>c8<g8>c8<g8>c8<g8 | b-8g8b-8g8b-8g8b-8g8', { o: { w: .125 } }] },
    C2: { e: 3, c: 'F G Em Am F G C C', m: 'l8o6 c c <a> c r e d c | d d <b> d r f e d | e4.<b> e d c <b> | <a4.> c <a g a4> | <a b> c4 c d e4 | d4 g4 f4 d4 | e4.d c4 <g4> | c2.r4', h: 'l8o5 a a f a r >c< b a | b b g b r >d c< b | >c4.< g >c< b a g | e4.a e d e4 | f g a4 a b >c4< | b4 >d4 d4< b4 | >c4.< b g4 e4 | g2.r4' } } },

  { id: 'samu', n: 'サムライ・ロック', by: BY, g: '和風ロック', bpm: 166, st: 'wa', ld: { i: 'flu', r: .25, d: .12, o: { b: 1.3 } }, cols: ['#d62d3a', '#2a2140'], bg: 'castle', form: 'I A B C O', p: {
    I: { e: 1, c: 'Am F E E', m: 'l8o5 a a16a16 a e f e c <b> | <a> c e f a4 f e | e f e c <b> c <b a> | <b2.>r4', ld: { i: 'sham', r: .15 } },
    A: { e: 1, c: 'Am Am F G Am Am F E', m: 'l8o5 e4 r d c d e4 | <a4.b a4> r4 | c4 r <a> c d e4 | d4.e d <b g4> | e4 r d e g a4 | a4.g e4 r4 | f4 e c <a4> c4 | <b2.>r4' },
    B: { e: 2, c: 'F G Am Am F G E E', m: 'l8o5 c c d e r e d c | d d e g r g e d | e e g a r a g e | a2 r e g a | a4 f4 >c4< a4 | b4 g4 >d4< b4 | >e4.d c< b a g+ | b4 r4 b16b16b b r' },
    C: { e: 3, c: 'Am F G Am Am F G E Am F G Am Dm Em:E Am Am', m: 'l8o6 c4 <b a e a b> c | c4.<a f a b> c | d4 c <b g b> c d | e4.c <a4> r4 | e e d c d c <b a> | <a> c <a f a4 f a> | <b b a g b4> d4 | <b4 g+4 e4 b4> | c4 <b a e a b> c | c4.<a f a b> c | d4 e d <b> d e g | e4.g e4 c4 | f f e d f4 e d | e e d <b> e4 <g+4> | <a2 r> c <b g> | <a2.> r4',
      k: ['l16o4 (a8aa>e8<a8)2 (f8ff>c8<f8)2 (g8gg>d8<g8)2 (a8aa>e8<a8)2 (a8aa>e8<a8)2 (f8ff>c8<f8)2 (g8gg>d8<g8)2 (e8eeb8e8)2', { i: 'sham', p: -.4, d: 0 }] },
    O: { e: 3, c: 'F G Am Am', m: 'l8o5 a a16a16 a e f e c e | g g16g16 g d e d <b> d | e g a b >c< b a g | a2.r4', fl: 0 } } },

  { id: 'mash', n: 'ましゅまろスキップ', by: BY, g: 'かわいい', bpm: 148, st: 'kawa', ld: { i: 'plk', d: .2, r: .25, o: { c: 7000, l: .26, k: 8 } }, cols: ['#ff8fc0', '#ffe27a'], bg: 'candy', form: 'I A B C O', p: {
    I: { e: 0, c: 'B-M7 C Am7 Dm7', m: 'l8o5 a4 >c< a f4 a4 | g4 a g e4 c4 | e4 g e c4 e4 | f2.r4', ld: { i: 'bel' } },
    A: { e: 1, c: 'F C.E Dm7 C B-M7 Am7 Gm7 C', m: 'l8o5 r c f g a4 g f | g4.e c4 r4 | r d f g a4 g f | g2.r4 | r d f a b-4 a g | a4.g e4 c4 | d f g a b-4 a g | g4.a g4 r4' },
    B: { e: 2, c: 'B-M7 C Am7 Dm7 Gm7 Am7 B-M7 C', m: 'l8o5 f4 f g f4 d4 | e4 e f e4 c4 | e4 e g >c4< g4 | a4.g f g a4 | b-4 b- a g4 f4 | g4 g a e4 g4 | a4 b-4 >c4 d4< | >c2< r >c c c<', h: 'l8o5 d4 d e d4 <b-4> | c4 c d c4 <g4> | c4 c e g4 e4 | f4.e d e f4 | g4 g f d4 d4 | e4 e g c4 e4 | f4 g4 a4 b-4 | g2 r g g g' },
    C: { e: 3, c: 'B-M7 C Am7 Dm7 B-M7 C F F7 B-M7 C Am7 Dm7 B-M7 C F F', m: 'l8o6 d c r <a> d c <a4> | c <g> r <g a g e4> | c <a> r <e a g e4> | <f4.g a4> r4 | d c r <a> d c f4 | e d r c d c <g4> | <a4.> c <a g f4> | <f2 r a b-> c | d c r <a> d c <a4> | c <g> r <g a g e4> | c <a> r <e a g e4> | <f4.g a4> r4 | d d c d f4 d c | e e d e g4 e4 | f4.c <a4> c4 | <f2.> r4', ld: { i: 'lead' },
      k: ['l8o6 r2 r f d r | r2 r e c r | r2 r e c r | r2 r d <a> r', { i: 'bel', p: .45 }] },
    O: { e: 0, c: 'B-M7 C F F', m: 'l8o5 a4 >c< a f4 a4 | g4 a g e4 c4 | f1 | r1', ld: { i: 'bel' }, fl: 0 } } },

  { id: 'samba', n: 'まんげつサンバ', by: BY, g: 'サンバ', bpm: 134, st: 'samba', ld: { i: 'flu', r: .18, d: .1 }, cols: ['#ffb01f', '#12b886'], bg: 'beach', form: 'I A B C', p: {
    I: { e: 1, c: 'Dm7 G7 CM7 A7', m: 'l8o5 d f r a r f d4 | d f r g r f d4 | e g r b r g e4 | e g r a r e c+4', ld: { i: 'brs' } },
    A: { e: 1, c: 'CM7 CM7 Dm7 G7 CM7 A7 Dm7 G7', m: 'l8o5 e4.g r a g4 | e4.c r d e4 | f4.a r >c< a4 | f4.d r e f4 | g4.g r a g4 | g4.e r f g4 | a4 g f r e d4 | d4 e f r g b4' },
    B: { e: 2, c: 'FM7 FM7 Em7 Am7 Dm7 G7 CM7 C7', m: 'l8o5 a a r a r g a4 | >c c< r b r a g4 | g g r g r f g4 | >c< b r a r g e4 | f f r f r e f4 | a g r f r e d4 | e4.g r >c< b4 | b-4 a g r e g4' },
    C: { e: 3, c: 'FM7 F+o C.G A7 Dm7 G7 CM7 C7 FM7 F+o C.G A7 Dm7 G7 C C', m: 'l8o6 c4.<a> r c d4 | e-4.c r <a> c4 | e4.c r <g> c4 | e4 d c+ r <a> c+4 | d d c d r c <a4> | <b b a b r g f4> | <e4.g r b> c4 | c4 <b-4 g4 e4> | c4.<a> r c d4 | e-4.c r <a> c4 | e4.c r <g> c4 | e4 d c+ r <a> c+4 | f f e d r c d4 | <b> d f d r <b g4> | c4 <g> c r e g4 | c c r c r2',
      h: ['l8o5 a4.f r a a4 | a4.a r f+ a4 | >c4.< g r e g4 | >c+4< b a r e a4 | a a a a r a f4 | g g f g r d d4 | c4.e r g g4 | g4 e4 e4 c4 | a4.f r a a4 | a4.a r f+ a4 | >c4.< g r e g4 | >c+4< b a r e a4 | >d d c< a r a a4 | g b >d< b r g f4 | g4 e g r >c e4< | e e r e r2', { i: 'brs', p: .35 }] } } },

  { id: 'waltz', n: 'くるくるワルツ', by: BY, g: 'ワルツ', bpm: 186, bt: 3, st: 'waltz', ld: { i: 'acc', r: .2 }, cols: ['#c77dff', '#ffd6e8'], bg: 'garden', form: 'I A B C O', p: {
    I: { e: 0, c: 'G D7 G D7', m: 'l4o6 d<b>d | c<a>c | <b>dg | f+2.', ld: { i: 'bel' } },
    A: { e: 1, c: 'G G D7 D7 D7 D7 G G G G C C Am D7 G G', m: 'l4o4 d g b | >d2< b | a2 f+ | d2. | d f+ a | >c2< a | b2 g | d2. | d g b | >d2 g< | >e2 c< | >c< b a | a >c e< | >d c< a | g2. | g2 r' },
    B: { e: 2, c: 'Em Em Bm Bm C C G G Am Am Em Em A7 A7 D D7', m: 'l4o4 b.a8 g | e2. | f+.g8 a | f+2. | e g >c< | b a g | d g b | g2. | a.b8 >c< | a2. | g.a8 b | g2. | e g >c+< | a2 g | f+ a >d< | >d e f+<' },
    C: { e: 3, c: 'G G G G C C C C D7 D7 D7 D7 G G D7 G', m: 'l4o5 g2 d | <b> d g | f+ g a | g2. | e2 c | <g> c e | d+ e f+ | e2. | f+ f+ e | d c <a> | <f+ a> c | d2 r | g d <b> | <g b> d | c <a f+> | <g2.>', ld: { i: 'flu' }, k: ['l4o6 r2. | r d <b> | r2. | r d <b> | r2. | r c <g> | r2. | r c <g> | r2. | r c <a> | r2. | r c <a> | r d <b> | r2. | r c <a> | <b2.>', { i: 'bel', p: .4 }] },
    O: { e: 3, c: 'C G.D D7 G', m: 'l4o5 e g >c< | b2 g | a f+ a | g2.', fl: 0 } } },

  { id: 'jazz', n: 'まよなかのピアノ', by: BY, g: 'ジャズ', bpm: 152, st: 'swing', ld: { i: 'pno', r: .14 }, cols: ['#35508f', '#ffc45a'], bg: 'night', form: 'I A A2 B A3', p: {
    I: { e: 1, c: 'Gm7 C7 Am7:D7 Gm7:C7', m: 'l8o5 r4 d f r a4 g | r4 e g r b-4 a | g e c e f+ a >c< a | b-4 g a g e c4' },
    A: { e: 1, c: 'FM7 Dm7 Gm7 C7 FM7 Dm7 Gm7:C7 F6', m: 'l8o5 c f r a r g f e | f4.d r2 | d g r b- r a g f | e4.c r2 | a >c< r a g f e d | f4 a4 >c4.< a | b- a g f e g b- a | f4.f r2' },
    A2: { e: 2, c: 'FM7 Dm7 Gm7 C7 FM7 Dm7 Gm7:C7 F6', m: 'l8o5 c f r a r >c< a g | a4.f r2 | d g r b- r >d c< b- | g4.e r c d e | f a >c e r d c< a | >d4 c< a f4 r4 | g b- a g e d c e | f4.f r4 f f+' },
    B: { e: 2, c: 'A7 A7 D7 D7 G7 G7 C7 C7', m: 'l8o5 g4.g r a b >c+< | >e4.c+< r2 | a4.a r b >c d< | f+4.a r2 | f4.f r g a b | >d4.< b r2 | e g b- >d c< b- a g | b- a g e c4 r4', ld: { i: 'vib' } },
    A3: { e: 3, c: 'FM7 Dm7 Gm7 C7 FM7 Dm7 Gm7:C7 F6', m: 'l8o5 c f r a r g f e | f4.d r a >c d< | d g r b- r a g f | e4.c r g b- >c< | a >c< r a g f e d | f4 a4 >c4.< a | b- a g f e g >c e< | >f4<r4 f4 r4', h: ['l8o5 r2 r4 >c4< | r4 a4 r2 | r2 r4 >d4< | r4 b-4 r2 | r2 r4 >c4< | r4 a4 r2 | r4 b-4 r4 g4 | a4 r4 a4 r4', { i: 'brs', p: .4 }], fl: 0 } } },

  { id: 'star', n: '星ふる夜に', by: BY, g: 'バラード', bpm: 92, st: 'ball', ld: { i: 'ep', r: .35, d: .16 }, cols: ['#4a6cff', '#ffe9a8'], bg: 'star', form: 'I A B C O', p: {
    I: { e: 0, c: 'FM7 G Em7 Am7', m: 'l8o5 e4 g4 >c2< | d4 g4 b2 | d4 e4 g4 b4 | >c2.<r4', ld: { i: 'bel' } },
    A: { e: 1, c: 'C G.B Am7 Em7 F C.E Dm7 G', m: 'l8o5 e4.d e4 g4 | d2.r4 | c4.<b> c4 e4 | <b2.>r4 | <a4.> c f4 e d | e4.d c4 r4 | d4 e4 f4 a4 | g2.r4' },
    B: { e: 2, c: 'Am Em F G', m: 'l8o5 a4.b >c4< b a | g4.a b4 g4 | a4 a b >c4 d4< | >d2< r4 g g' },
    C: { e: 3, c: 'F G Em7 Am7 F G C C', m: 'l8o6 c4.<b> c4 e4 | d4.<b g4 g4> | <b4.a b4> d4 | c4.<a e4 a4> | <a4> c4 f4 e4 | d4 e d <b4> d4 | c1 | r2.r4', ld: { i: 'lead' }, h: ['l8o5 a4.g a4 >c4< | b4.g d4 d4 | g4.f+ g4 b4 | a4.e c4 e4 | f4 a4 >c4 c4< | b4 >c< b g4 b4 | g1 | r1', { i: 'str' }] },
    O: { e: 0, c: 'FM7:G CM9', m: 'l8o5 a4 >c4< b4 >d4< | >c1<', ld: { i: 'bel' }, fl: 0 } } },

  { id: 'boss', n: 'まおう、あらわる', by: BY, g: 'メタル', bpm: 190, st: 'metal', ld: { i: 'dst', r: .2, d: .14, o: { s: 1 } }, cols: ['#4b1f6f', '#ff3b30'], bg: 'maou', form: 'I J A B C O', p: {
    I: { e: 0, c: 'Em Em C B', m: 'l4o5 e2.f+8g8 | b2.a8g8 | >c2< b g | b1', ld: { i: 'brs' } },
    J: { e: 2, c: 'Em C Am B', m: 'l16o5 e8 e b g e b g >c< b g e b g e b | c8 c g e c g e a g e c g e c g | <a8 a> e c <a> e c f e c <a> e c <a> e | <b8 b> f+ d+ <b> f+ d+ b a f+ d+ f+ a b8', ld: { i: 'org' } },
    A: { e: 1, c: 'Em Em C D Em Em C B', m: 'l8o5 e4 e f+ g4 f+ e | b4.a g f+ e4 | g4 g a g4 e g | f+4.e d e f+4 | e4 e f+ g4 a b | >e4.d< b a g4 | >c4< b a g4 a b | b4 a f+ d+4 f+4' },
    B: { e: 2, c: 'C D Em Em Am Bm C B', m: 'l8o5 e g >c< g e g >c4< | f+ a >d< a f+ a >d4< | g b >e< b g b >e g< | >f+4 e4 d4< b4 | >c< a e a >c e d c< | b f+ d f+ b >d c+< b | >c c d d e e f+ g< | >f+4< r b16b16 b b b4' },
    C: { e: 3, c: 'Em C G D Em C Am B Em C G D Am B Em Em', m: 'l8o6 e4.d <b> d e g | e4.c <g> c d e | d4.<b g b> d g | f+4 e d <a4> d4 | e e g e d e <b> d | c c e c <b> c <g b> | <a a> c <a> e c <a> c | d+4 <b4> d+4 f+4 | e4.d <b> d e g | e4.c <g> c d e | d4.<b g b> d g | f+4 e d <a4> d4 | c e d c <a> c e c | d+ f+ e d+ <b> d+ f+ d+ | e4 <b4> g4 f+4 | e2.r4' },
    O: { e: 2, c: 'Em:D:C:B Em', m: 'l4o5 e f+ g b | >e2.<r', fl: 0 } } },

  { id: 'disco', n: 'ディスコにんじゃ', by: BY, g: 'ディスコ', bpm: 126, st: 'disco', ld: { i: 'lead', r: .2, d: .18 }, cols: ['#ff2e93', '#2de2e6'], bg: 'disco', form: 'I A B C O', p: {
    I: { e: 1, c: 'Dm7 Gm7 Dm7 A7', m: 'l8o5 d d16d16 e- d r <b- a> d | g g16g16 a g r e- d g | a a16a16 b- a r g e- d | e c+ e g a4 r4', ld: { i: 'sham', r: .12 } },
    A: { e: 1, c: 'Dm7 G7 CM7 FM7 B-M7 Eh A7 A7', m: 'l8o5 f4.e d4 r a | f4.e d4 r g | e4.d c4 r g | e4.d c4 r f | d4.c <b-4> r f | d4.c <b-4> r e | c+4 e4 g4 b-4 | a2 r a a a', ld: { i: 'flu' } },
    B: { e: 2, c: 'B-M7 C Dm7 A7', m: 'l8o5 b- b- r a b-4 >d4< | >c c< r b- >c4 e4< | >d d r c d4 f4< | >e4 c+4< a4 r4' },
    C: { e: 3, c: 'Dm7 G7 CM7 FM7 B-M7 Eh A7 D7 Gm7 C7 FM7 B-M7 Eh A7 Dm Dm', m: 'l8o6 d d c d r <a> c d | f4 e d r <b> d4 | e e d e r <g b> c | c4 <a f r a> c4 | d d c d r <f a b-> | d4 <b- g r b-> d4 | c+ c+ <b-> c+ r <a> c+ e | d2 r <a> c d | d4.<b- g4 b-4> | c4.<b- g4> c4 | c4.<a f4 a4> | <b-4.f d4 f4> | <g b-> d e r d <b- g> | e e c+ e r g e c+ | d4 <a4 f4 a4> | d4 r4 r2',
      k: ['l8o5 r2 a16g16a f4 | r2 b16a16b g4 | r2 g16f16g e4 | r2 a16g16a f4 | r2 f16e-16f d4 | r2 g16f16g e4 | r2 a16g16a e4 | r2 a16g16a f+4 | r2 b-16a16b- g4 | r2 b-16a16b- g4 | r2 a16g16a f4 | r2 f16e-16f d4 | r2 g16f16g e4 | r2 a16g16a e4 | r2 a4 f4 | d4 r4 r2', { i: 'sham', p: -.45, d: 0 }] },
    O: { e: 3, c: 'Dm7 Dm', m: 'l8o5 d d16d16 e- d r <b- a> d | d4 r4 r2', ld: { i: 'sham' }, fl: 0 } } },

  { id: 'ondo', n: 'てんやわんや音頭', by: BY, g: 'お祭り', bpm: 142, st: 'fest', ld: { i: 'flu', r: .16, o: { b: 1.4 } }, cols: ['#e5352d', '#ffd23f'], bg: 'matsuri', form: 'I A B A2 B2', p: {
    I: { e: 0, c: 'Em Em', m: 'l8o5 r1 | r2 r4 >d< b' },
    A: { e: 1, c: 'Em Am Em D Em D G Em', m: 'l8o5 e4 g a b4 a g | a4 b >d e2< | >e4 d< b a4 b a | g4 a b a2 | e4 g a b4 >d< b | a4 g e d2 | e4 g a g a g e | e2.r4' },
    B: { e: 2, c: 'Em D Em D Em D G Em', m: 'l8o6 e4 e d e4 <b4> | d4 d <b a2> | e4 d e <b4 a g> | <a2.> r4 | <e4 g a b4> d <b> | <a4 g e g4 e d> | <e4 g a g a g e> | <e2.> r4' },
    A2: { e: 3, c: 'Em Am Em D Em D G Em', m: 'l8o5 e4 g a b4 a g | a4 b >d e2< | >e4 d< b a4 b a | g4 a b a2 | e4 g a b4 >d< b | a4 g e d2 | e4 g a g a g e | e2.r4', h: 'l8o5 <b4> e e g4 e e | e4 g a a2 | b4 a g e4 g e | e4 e g f+2 | <b4> e e g4 b g | e4 e <b a2> | <b4> e e e e e <b> | <b2.> r4' },
    B2: { e: 3, c: 'Em D Em D Em D G Em', m: 'l8o6 e4 e d e4 <b4> | d4 d <b a2> | e4 d e <b4 a g> | <a2.> r4 | <e4 g a b4> d <b> | <a4 g e g4 e d> | <e4 g a g a g e> | <e2.> r4', k: ['l8o5 r2 r b >e4< | r2 r a >d4< | r2 r b >e4< | r4 a a >d d< a4 | r2 r e g4 | r2 r d a4 | r2 r d g4 | e e b b >e4< r4', { i: 'sham', p: -.4 }], fl: 0 } } }
]);
})();
