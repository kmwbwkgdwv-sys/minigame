/* models.js — キャラクターと小物。全部プログラムで組み立てる */
(function () {
'use strict';
const TW = window.TW, U = TW.U, R = TW.R;
const Mo = TW.Mo = {};
const at = R.at;
const SP = Mo.SP = [
  { n: 'ねこ', e: TW.Art.icon(TW.Art.faces[0]), fur: '#ffc078', f2: '#fff0dc', in: '#ff9fae' },
  { n: 'うさぎ', e: TW.Art.icon(TW.Art.faces[1]), fur: '#fff3ec', f2: '#ffffff', in: '#ffb1c4' },
  { n: 'くま', e: TW.Art.icon(TW.Art.faces[2]), fur: '#b87c4e', f2: '#ecc79c', in: '#e2a878' },
  { n: 'かえる', e: TW.Art.icon(TW.Art.faces[3]), fur: '#79cf5c', f2: '#dff5b8', in: '#4ea83a' },
  { n: 'ひよこ', e: TW.Art.icon(TW.Art.faces[4]), fur: '#ffe05a', f2: '#fff6c4', in: '#ff9b2e' },
  { n: 'ペンギン', e: TW.Art.icon(TW.Art.faces[5]), fur: '#41598f', f2: '#ffffff', in: '#ffad33' },
  { n: 'きつね', e: TW.Art.icon(TW.Art.faces[6]), fur: '#f58a3a', f2: '#fff4e4', in: '#4a2f2a' },
  { n: 'パンダ', e: TW.Art.icon(TW.Art.faces[7]), fur: '#fdfdfd', f2: '#ffffff', in: '#33303c' },
  { n: 'ぶた', e: TW.Art.icon(TW.Art.faces[8]), fur: '#ffb4c0', f2: '#ffd9df', in: '#f0899c' },
  { n: 'おに', e: TW.Art.icon(TW.Art.faces[9]), fur: '#f5745f', f2: '#ffc3a8', in: '#fff0c2' },
  { n: 'いぬ', e: TW.Art.icon(TW.Art.faces[10]), fur: '#fbe4c4', f2: '#fffaf0', in: '#a5663a' },
  { n: 'ハムスター', e: TW.Art.icon(TW.Art.faces[11]), fur: '#ffbb62', f2: '#fffaf0', in: '#ffb3b8' },
  { n: 'コアラ', e: TW.Art.icon(TW.Art.faces[12]), fur: '#a5b2c9', f2: '#eef2f8', in: '#f9d3df' },
  { n: 'ライオン', e: TW.Art.icon(TW.Art.faces[13]), fur: '#ffd47c', f2: '#fff3da', in: '#b8642c' },
  { n: 'とら', e: TW.Art.icon(TW.Art.faces[14]), fur: '#ffa53c', f2: '#fff6e6', in: '#3a2c3a' },
  { n: 'ひつじ', e: TW.Art.icon(TW.Art.faces[15]), fur: '#ffe4cf', f2: '#ffffff', in: '#dda257' },
  { n: 'うし', e: TW.Art.icon(TW.Art.faces[16]), fur: '#ffffff', f2: '#ffc4ba', in: '#3f3746' },
  { n: 'さる', e: TW.Art.icon(TW.Art.faces[17]), fur: '#a5653a', f2: '#ffdcb8', in: '#ffbf97' },
  { n: 'たぬき', e: TW.Art.icon(TW.Art.faces[18]), fur: '#b3906e', f2: '#f7e8d0', in: '#54403a' },
  { n: 'ユニコーン', e: TW.Art.icon(TW.Art.faces[19]), fur: '#ffffff', f2: '#ffe2f0', in: '#ff9fd0' },
  { n: 'きょうりゅう', e: TW.Art.icon(TW.Art.faces[20]), fur: '#58c7a2', f2: '#dff7cf', in: '#ff9d4d' }
];
/* えらべるキャラの番号ぜんぶ */
Mo.all = () => SP.map((_, i) => i);
const INK = '#2a2033', SH = { g: .9 }, SOFT = { r: .8 }, NOR = { r: 0 }, GLOW = { e: 1, r: 0 };

function eyes(kind, y, z, dx, s, seed) {
  if (kind === 'x') { for (const k of [-1, 1]) { R.save(); R.move(k * dx, y, z); R.rz(.78); at('rbox', 0, 0, 0, .15 * s, .036 * s, .03, INK, NOR); R.rz(1.57); at('rbox', 0, 0, 0, .15 * s, .036 * s, .03, INK, NOR); R.restore(); } return; }
  if (kind === 'h' || kind === 'c') { for (const k of [-1, 1]) { R.save(); R.move(k * dx, y - (kind === 'h' ? .02 : -.015), z); R.rx(kind === 'h' ? -1.57 : 1.57); at('torush', 0, 0, 0, .06 * s, .16 * s, .06 * s, INK, NOR); R.restore(); } return; }
  const bl = ((R.t * .9 + seed * 2.7) % 3.4) < .11 ? .12 : 1, w = kind === 'w' ? 1.25 : 1;
  for (const k of [-1, 1]) {
    at('sphl', k * dx, y, z, .058 * s * w, .08 * s * bl * w, .034, INK, SH);
    if (bl === 1) at('sphl', k * dx + .02 * s, y + .032 * s, z + .026, .02 * s, .024 * s, .013, '#ffffff', GLOW);
  }
}
/* 顔と耳。頭の中心が原点、+z が正面。k=大きさ(1で半径およそ0.46) */
Mo.head = o => {
  const S = o.S || SP[o.sp] || SP[0], f = S.fur, seed = o.seed || 0, ey = o.eye || 'n', tilt = o.ear || 0;
  at('sph', 0, 0, 0, .47, .42, .44, o.tint ? R.mix(f, o.tint, o.tk || .5) : f, SOFT);
  let zy = .02, zz = .405, dx = .175, es = 1;
  switch (o.sp) {
    case 0: for (const k of [-1, 1]) { R.save(); R.move(k * .27, .27, 0); R.rz(-k * (.34 + tilt)); at('rcone', 0, 0, 0, .17, .3, .1, f, SOFT); at('rcone', 0, .02, .035, .1, .19, .075, S.in, NOR); R.restore(); for (const j of [0, 1]) R.limb(k * .24, -.1 - j * .05, .37, k * .46, -.07 - j * .09, .3, .011, INK, NOR, 'cyll'); }
      at('sphl', 0, -.12, .38, .15, .1, .09, S.f2, SOFT); at('sphl', 0, -.065, .47, .035, .026, .02, '#e8647a', SH); for (const k of [-1, 1]) { R.save(); R.move(k * .034, -.115, .465); R.rx(1.57); at('torush', 0, 0, 0, .034, .12, .034, INK, NOR); R.restore(); } break;
    case 1: for (const k of [-1, 1]) { R.save(); R.move(k * .15, .3, -.03); R.rz(-k * (.13 + tilt)); R.rx(-.12 - tilt * .6); at('cap', 0, 0, 0, .105, .58, .075, f, SOFT); at('cap', 0, .07, .035, .058, .43, .05, S.in, NOR); R.restore(); }
      at('sphl', 0, -.11, .4, .1, .07, .07, '#fff', SOFT); at('sphl', 0, -.07, .465, .032, .024, .02, '#f0788e', SH); at('rbox', 0, -.15, .455, .07, .055, .02, '#ffffff', NOR); break;
    case 2: for (const k of [-1, 1]) { at('sphl', k * .32, .32, -.02, .15, .15, .09, f, SOFT); at('sphl', k * .32, .32, .05, .09, .09, .05, S.in, NOR); }
      at('sphl', 0, -.1, .36, .18, .135, .13, S.f2, SOFT); at('sphl', 0, -.045, .475, .05, .036, .03, INK, SH); break;
    case 3: for (const k of [-1, 1]) at('sph', k * .22, .33, .12, .16, .16, .15, f, SOFT); zy = .35; zz = .255; dx = .22; es = 1.12;
      R.save(); R.move(0, -.03, .36); R.rx(1.75); at('torush', 0, 0, 0, .22, .12, .19, '#3c7f2c', NOR); R.restore(); at('sphl', 0, -.2, .3, .24, .16, .13, S.f2, SOFT); break;
    case 4: R.save(); R.move(0, -.06, .42); R.rx(1.57); at('rcone', 0, -.02, 0, .1, .19, .065, S.in, SOFT); R.restore(); for (const a of [-.4, 0, .4]) R.limb(0, .38, 0, Math.sin(a) * .17, .56 - Math.abs(a) * .1, -.02, .035, f, SOFT); break;
    case 5: at('sph', 0, -.045, .1, .37, .33, .365, S.f2, SOFT); R.save(); R.move(0, -.07, .43); R.rx(1.57); at('rcone', 0, 0, 0, .09, .17, .05, S.in, SOFT); R.restore(); zz = .435; dx = .15; break;
    case 6: for (const k of [-1, 1]) { R.save(); R.move(k * .27, .25, 0); R.rz(-k * (.26 + tilt)); at('rcone', 0, 0, 0, .165, .37, .1, f, SOFT); at('rcone', 0, .235, 0, .066, .15, .05, S.in, NOR); at('rcone', 0, .02, .04, .09, .2, .07, S.f2, NOR); R.restore(); at('sphl', k * .2, -.14, .28, .2, .15, .15, S.f2, SOFT); }
      R.save(); R.move(0, -.09, .36); R.rx(1.57); at('rcone', 0, 0, 0, .13, .2, .1, S.f2, SOFT); R.restore(); at('sphl', 0, -.075, .555, .042, .034, .032, INK, SH); break;
    case 7: for (const k of [-1, 1]) { at('sphl', k * .33, .32, -.03, .145, .145, .09, S.in, SOFT); R.save(); R.move(k * .185, .0, .37); R.rz(k * .5); at('sphl', 0, 0, 0, .105, .145, .06, S.in, NOR); R.restore(); }
      at('sphl', 0, -.12, .39, .1, .075, .07, '#fff', SOFT); at('sphl', 0, -.085, .458, .042, .03, .024, INK, SH); zz = .425; break;
    case 8: for (const k of [-1, 1]) { R.save(); R.move(k * .26, .3, .06); R.rz(-k * .5); R.rx(.5); at('rcone', 0, 0, 0, .14, .22, .06, f, SOFT); R.restore(); }
      R.save(); R.move(0, -.08, .37); R.rx(1.57); at('rcyl', 0, 0, 0, .145, .12, .105, S.in, SOFT); R.restore(); for (const k of [-1, 1]) at('sphl', k * .05, -.08, .49, .025, .035, .012, '#a94c63', NOR); break;
    /* いぬ */
    case 10: for (const k of [-1, 1]) { R.save(); R.move(k * .29, .29, .02); R.rz(-k * (2.5 - tilt * 2)); at('cap', 0, 0, 0, .125, .42, .075, S.in, SOFT); R.restore(); } zz = .425; at('sphl', .18, .03, .372, .13, .145, .06, S.in, NOR);
      at('sphl', 0, -.125, .385, .15, .1, .095, S.f2, SOFT); at('sphl', 0, -.07, .475, .05, .037, .03, INK, SH); at('sphl', .02, -.2, .435, .042, .055, .02, '#ff7f95', NOR); break;
    /* ハムスター */
    case 11: for (const k of [-1, 1]) { at('sphl', k * .29, .35, -.02, .115, .115, .07, f, SOFT); at('sphl', k * .29, .35, .035, .07, .07, .04, S.in, NOR); at('sph', k * .22, -.13, .22, .23, .18, .2, S.f2, SOFT); }
      at('sphl', 0, -.1, .4, .08, .06, .06, S.f2, SOFT); at('sphl', 0, -.065, .46, .032, .024, .02, '#f0788e', SH); at('rbox', 0, -.155, .445, .07, .06, .02, '#ffffff', NOR); break;
    /* コアラ */
    case 12: for (const k of [-1, 1]) { at('sph', k * .43, .22, -.03, .21, .21, .12, f, SOFT); at('sphl', k * .43, .2, .065, .135, .135, .05, S.in, NOR); at('sphl', k * .54, .1, .04, .06, .07, .05, S.f2, NOR); } dx = .19;
      at('sphl', 0, -.055, .43, .078, .125, .06, INK, SH); at('sphl', -.02, -.01, .488, .02, .028, .008, '#8f8a9c', NOR); break;
    /* ライオン */
    case 13: for (let i = 0; i < 13; i++) { const a = i / 13 * U.TAU; at('sphl', Math.sin(a) * .45, Math.cos(a) * .41 - .02, -.08 + (i % 2) * .04, .17, .17, .17, i % 2 ? S.in : '#cf7a38', SOFT); } for (const k of [-1, 1]) { at('sphl', k * .29, .36, .06, .11, .11, .07, f, SOFT); at('sphl', k * .29, .36, .11, .06, .06, .035, S.in, NOR); at('sphl', k * .065, -.125, .4, .095, .075, .07, S.f2, SOFT); }
      R.save(); R.move(0, -.055, .47); R.rx(3.14); at('rcone', 0, -.03, 0, .055, .07, .03, '#8a4236', SH); R.restore(); break;
    /* とら */
    case 14: for (const k of [-1, 1]) { at('sphl', k * .3, .34, -.01, .14, .14, .085, f, SOFT); at('sphl', k * .3, .34, .055, .08, .08, .045, S.f2, NOR); for (const j of [0, 1]) R.limb(k * .465, .0 - j * .12, .1, k * .36, -.03 - j * .09, .265, .021, S.in, NOR, 'cyll'); }
      for (const a of [-.13, 0, .13]) R.limb(a * .8, .4, .13, a * 1.15, .285, .31, .023, S.in, NOR, 'cyll'); at('sphl', 0, -.125, .38, .16, .105, .09, S.f2, SOFT); at('sphl', 0, -.07, .472, .042, .031, .022, '#e8647a', SH); for (const k of [-1, 1]) { R.save(); R.move(k * .036, -.12, .468); R.rx(1.57); at('torush', 0, 0, 0, .036, .12, .036, INK, NOR); R.restore(); } break;
    /* ひつじ */
    case 15: for (const [x, y, z, r] of [[0, .37, .04, .24], [-.24, .33, .02, .2], [.24, .33, .02, .2], [-.11, .36, .2, .13], [.11, .36, .2, .13], [0, .26, -.28, .26], [-.3, .12, -.24, .2], [.3, .12, -.24, .2], [0, -.04, -.34, .22]]) at('sphl', x, y, z, r, r * .92, r, S.f2, SOFT);
      for (const k of [-1, 1]) { R.save(); R.move(k * .47, .06, .02); R.rz(1.57); R.rx(R.t * 0 + .4); at('torust', 0, 0, 0, .12, .62, .12, S.in, SH); R.restore(); } at('sphl', 0, -.1, .43, .045, .03, .022, '#d98f8f', SH); for (const k of [-1, 1]) { R.save(); R.move(k * .034, -.14, .425); R.rx(1.57); at('torush', 0, 0, 0, .034, .12, .034, INK, NOR); R.restore(); } break;
    /* うし */
    case 16: for (const k of [-1, 1]) { R.save(); R.move(k * .4, .19, -.02); R.rz(-k * (1.75 - tilt)); at('cap', 0, 0, 0, .1, .25, .06, k > 0 ? S.in : f, SOFT); R.restore(); R.save(); R.move(k * .19, .36, 0); R.rz(-k * .38); at('rcone', 0, 0, 0, .062, .19, .062, '#f0dcae', SH); R.restore(); at('sphl', k * .085, -.13, .488, .026, .034, .014, '#b0545f', NOR); }
      at('sphl', .27, .2, .13, .22, .19, .24, S.in, SOFT); at('sphl', -.35, -.06, -.02, .15, .2, .22, S.in, SOFT); at('sphl', 0, -.155, .36, .22, .125, .135, S.f2, SOFT); break;
    /* さる */
    case 17: for (const k of [-1, 1]) { at('sphl', k * .47, .0, -.02, .14, .15, .075, f, SOFT); at('sphl', k * .48, 0, .035, .085, .095, .05, S.in, NOR); at('sphl', k * .14, .05, .285, .2, .19, .155, S.f2, SOFT); at('sphl', k * .028, -.055, .475, .015, .013, .01, '#8a5034', NOR); } zz = .425; dx = .155;
      at('sphl', 0, -.13, .3, .25, .16, .165, S.f2, SOFT); R.save(); R.move(0, -.13, .455); R.rx(1.75); at('torush', 0, 0, 0, .09, .12, .07, '#a0583c', NOR); R.restore(); for (const a of [-.45, 0, .45]) R.limb(0, .38, .02, Math.sin(a) * .16, .52 - Math.abs(a) * .08, .04, .035, f, SOFT); break;
    /* たぬき */
    case 18: for (const k of [-1, 1]) { at('sphl', k * .3, .34, -.01, .14, .14, .085, S.in, SOFT); at('sphl', k * .3, .335, .055, .075, .075, .04, f, NOR); R.save(); R.move(k * .2, -.02, .355); R.rz(-k * .62); at('sphl', 0, 0, 0, .165, .115, .075, S.in, NOR); R.restore(); } zz = .425;
      at('sphl', 0, -.12, .385, .11, .085, .085, S.f2, SOFT); at('sphl', 0, -.075, .468, .042, .031, .026, INK, SH); /* 頭の葉っぱ */ R.save(); R.move(.04, .43, .1); R.rz(-.28 + Math.sin(R.t * 2 + seed) * .06); R.rx(.2); at('sphl', 0, .0, 0, .15, .022, .095, '#67bd4c', NOR); R.limb(-.14, 0, 0, -.22, .03, 0, .014, '#4a8f35', NOR, 'cyll'); R.restore(); break;
    /* ユニコーン */
    case 19: for (const k of [-1, 1]) { R.save(); R.move(k * .25, .31, -.02); R.rz(-k * (.25 + tilt)); at('rcone', 0, 0, 0, .1, .25, .06, f, SOFT); at('rcone', 0, .02, .025, .055, .16, .04, S.in, NOR); R.restore(); at('sphl', k * .055, -.12, .47, .016, .022, .01, '#d98bb0', NOR); }
      { const C = ['#ff9fd0', '#b79cff', '#8fd8ff']; [[.05, .41, -.02, .14], [-.05, .39, -.2, .17], [.04, .24, -.35, .18], [-.04, .02, -.41, .18], [.03, -.18, -.38, .15], [.13, .38, .17, .1], [-.02, .41, .14, .1]].forEach(([x, y, z, r], i) => at('sphl', x, y, z, r, r, r, C[i % 3], SOFT)); }
      at('sphl', 0, -.135, .36, .17, .115, .12, S.f2, SOFT); R.save(); R.move(0, .3, .29); R.rx(.42); at('rcone', 0, 0, 0, .068, .36, .068, '#ffd24a', { g: 1, e: .12 }); for (const y of [.07, .15, .23]) at('torust', 0, y, 0, .06 - y * .14, .08, .06 - y * .14, '#e0a01e', NOR); R.restore(); break;
    /* きょうりゅう */
    case 20: for (let i = 0; i < 5; i++) { const a = .62 - i * .52; R.save(); R.rx(a); R.move(0, .37, 0); at('rcone', 0, 0, 0, .085, .2, .06, S.in, SOFT); R.restore(); } dx = .2; zy = .05; zz = .395;
      at('sph', 0, -.13, .33, .245, .155, .19, R.mix(f, '#ffffff', .12), SOFT); for (const k of [-1, 1]) { at('sphl', k * .07, -.045, .492, .02, .018, .012, '#2c6b58', NOR); at('rbox', k * .1, -.225, .47, .045, .05, .025, '#ffffff', NOR); } R.save(); R.move(0, -.16, .485); R.rx(1.75); at('torush', 0, 0, 0, .15, .12, .1, '#2c7a62', NOR); R.restore(); break;
    default: for (const k of [-1, 1]) { R.save(); R.move(k * .19, .33, .05); R.rz(-k * .28); at('rcone', 0, 0, 0, .085, .27, .085, S.in, SH); at('torust', 0, .07, 0, .075, .1, .075, '#e8a93a', NOR); R.restore(); }
      for (const a of [-.5, -.17, .17, .5]) at('sphl', Math.sin(a) * .34, .33, .1, .13, .11, .15, '#3b2a4a', SOFT); at('rbox', -.09, -.13, .43, .035, .06, .03, '#fff', NOR); at('rbox', .09, -.13, .43, .035, .06, .03, '#fff', NOR); for (const k of [-1, 1]) { R.save(); R.move(k * .17, .15, .4); R.rz(k * .3); at('rbox', 0, 0, 0, .16, .04, .04, '#3b2a4a', NOR); R.restore(); } break;
  }
  if (o.sp === 3) { for (const k of [-1, 1]) at('sphl', k * dx, zy, .2, .115, .115, .075, '#ffffff', SH); }
  if ((o.sp === 7 || o.sp === 18) && ey === 'n') { for (const k of [-1, 1]) at('sphl', k * dx, zy + .01, zz - .012, .05, .062, .02, '#ffffff', NOR); }
  eyes(ey, zy, zz, dx, es, seed);
  if (o.sp !== 5) for (const k of [-1, 1]) at('sphl', k * .3, -.1, .315, .07, .043, .03, o.hot ? '#ff3d2e' : '#ff93a0', NOR);
  if (o.mouth === 'o') at('sphl', 0, o.sp === 3 ? -.1 : -.21, .385, .075, .075, .035, '#8a2438', NOR);
  if (o.band !== null && o.band !== undefined) {
    const b = o.band; at('torust', 0, .195, -.005, .412, .62, .392, b, NOR);
    R.save(); R.move(.33, .23, -.27); R.ry(2.3); for (const k of [-1, 1]) { R.save(); R.rz(k * .75 + Math.sin(R.t * 5 + seed) * .08 - .2); at('rcone', 0, 0, 0, .07, .24, .035, b, NOR); R.restore(); } at('sphl', 0, 0, 0, .06, .06, .06, b, NOR); R.restore();
  }
  if (o.crown) { R.save(); R.move(0, o.sp === 1 ? .36 : .38, .03); R.rz(.1); at('cyll', 0, 0, 0, .2, .09, .2, '#ffc928', SH); for (let i = 0; i < 6; i++) { const a = i / 6 * U.TAU; R.save(); R.move(Math.sin(a) * .18, .07, Math.cos(a) * .18); at('rcone', 0, 0, 0, .06, .15, .035, '#ffc928', SH); at('sphl', 0, .16, 0, .028, .028, .028, '#ff5a6e', SH); R.restore(); } R.restore(); }
};
/* 全身。腕は [横に開く角, 前に振る角] で指定できる */
Mo.animal = o => {
  const S = o.S || SP[o.sp] || SP[0], s = o.s || 1, t = R.t, seed = o.seed || 0, mv = o.mv || 0, ph = o.run || 0, col = o.col || '#ff5148';
  R.save(); R.move(o.x, o.y || 0, o.z); if (o.ry) R.ry(o.ry);
  if (o.roll) { R.move(0, .68 * s, 0); R.rz(o.roll); R.move(0, -.68 * s, 0); }
  if (o.pitch) { R.move(0, .5 * s, 0); R.rx(o.pitch); R.move(0, -.5 * s, 0); }
  const br = Math.sin(t * 2.6 + seed * 2) * .012 * (1 - mv), sq = o.sq || 1; R.scl(s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq));
  const bob = Math.abs(Math.sin(ph)) * .05 * mv, wob = o.stun ? Math.sin(t * 9) * .16 : 0;
  for (const k of [-1, 1]) { const a = ph + (k > 0 ? Math.PI : 0), fy = Math.max(0, Math.cos(a)) * .12 * mv, fz = Math.sin(a) * .18 * mv; if (o.air) { at('sphl', k * .15, .12, -.06 + k * .05, .12, .09, .15, S.fur, SOFT); } else at('sphl', k * .15, .085 + fy, .04 + fz, .125, .088, .165, o.sp === 5 || o.sp === 4 || o.sp === 16 || o.sp === 18 ? S.in : S.fur, SOFT); }
  R.move(0, bob, 0); if (mv > .05) R.rx(.1 * mv); if (wob) R.rz(wob);
  /* はっぴ */
  at('body', 0, .13, 0, .35, .66 + br, .31, col, SOFT); at('body', 0, .118, 0, .357, .16, .317, R.mul(col, .55), NOR);
  at('torust', 0, .4, 0, .335, .45, .3, '#fff6e2', NOR);
  for (const k of [-1, 1]) R.limb(k * .035, .4, .3, k * .15, .72, .185, .032, '#fff6e2', NOR);
  at('rbox', 0, .4, .315, .12, .1, .05, '#2d2850', NOR);
  /* 腕 */
  const sw = Math.sin(ph) * .95 * mv;
  let L = [.42, sw], Q = [.42, -sw];
  if (o.air) { L = [2.3 + Math.sin(t * 14) * .25, .2]; Q = [2.3 - Math.sin(t * 14) * .25, .2]; }
  if (o.hold) { L = Q = [2.75, .25]; }
  if (o.cheer) { const c = Math.sin(t * 9 + seed) * .3; L = [2.5 + c, .1]; Q = [2.5 - c, .1]; }
  if (o.push) { const p = o.push; L = [U.lerp(L[0], .12, p), U.lerp(L[1], 1.5, p)]; Q = [U.lerp(Q[0], .12, p), U.lerp(Q[1], 1.5, p)]; }
  if (o.armL) L = o.armL; if (o.armR) Q = o.armR;
  [[-1, L], [1, Q]].forEach(([k, a]) => {
    const dx = k * Math.sin(a[0]), dy = -Math.cos(a[0]) * Math.cos(a[1]), dz = Math.cos(a[0]) * Math.sin(a[1]) + (a[0] > 1.6 ? .15 : 0), ln = .32, x0 = k * .27, y0 = .66, z0 = .02;
    R.limb(x0, y0, z0, x0 + dx * ln * .72, y0 + dy * ln * .72, z0 + dz * ln * .72, .105, col, SOFT); at('sphl', x0 + dx * ln, y0 + dy * ln, z0 + dz * ln, .088, .088, .088, S.fur, SOFT);
    if (o.tool) o.tool(k, x0 + dx * ln, y0 + dy * ln, z0 + dz * ln, dx, dy, dz);
  });
  /* しっぽ */
  const tw = Math.sin(t * 5 + seed) * .25;
  if (o.sp === 0) { R.limb(0, .3, -.27, tw * .3, .5, -.5, .05, S.fur, SOFT); R.limb(tw * .3, .48, -.5, tw * .6, .78, -.46, .05, S.fur, SOFT); }
  else if (o.sp === 6) { R.save(); R.move(0, .3, -.28); R.rx(-2.1); R.rz(tw); at('drop', 0, .24, 0, .15, .2, .13, S.fur, SOFT); at('sphl', 0, .53, 0, .06, .11, .055, S.f2, SOFT); R.restore(); }
  else if (o.sp === 10) { R.limb(0, .32, -.28, tw * .3, .5, -.4, .055, S.fur, SOFT); at('sphl', tw * .35, .53, -.41, .07, .09, .07, S.in, SOFT); }
  else if (o.sp === 13 || o.sp === 16) { const c = o.sp === 13 ? S.fur : '#ffffff'; R.limb(0, .34, -.27, tw * .5, .3, -.5, .03, c, SOFT); at('sphl', tw * .6, .27, -.54, .07, .08, .07, S.in, SOFT); }
  else if (o.sp === 14 || o.sp === 17) { R.limb(0, .3, -.27, tw * .3, .42, -.5, .042, S.fur, SOFT); R.limb(tw * .3, .42, -.5, tw * .6, .72, -.47, .042, o.sp === 14 ? S.in : S.fur, SOFT); }
  else if (o.sp === 18) { R.save(); R.move(0, .3, -.28); R.rx(-1.95); R.rz(tw); at('sphl', 0, .18, 0, .13, .2, .12, S.fur, SOFT); at('sphl', 0, .28, 0, .125, .07, .115, S.in, SOFT); at('sphl', 0, .38, 0, .105, .12, .1, S.fur, SOFT); at('sphl', 0, .47, 0, .08, .07, .075, S.in, SOFT); R.restore(); }
  else if (o.sp === 19) ['#ff9fd0', '#b79cff', '#8fd8ff'].forEach((c, i) => at('sphl', tw * .2 * i, .36 - i * .07, -.32 - i * .08, .1 - i * .012, .1, .1, c, SOFT));
  else if (o.sp === 20) { R.save(); R.move(0, .24, -.2); R.rx(-1.75); R.rz(tw * .6); at('rcone', 0, 0, 0, .19, .5, .15, S.fur, SOFT); for (const y of [.12, .25, .37]) { R.save(); R.move(0, y, .13 - y * .26); R.rx(1.2); at('rcone', 0, 0, 0, .05, .1, .04, S.in, SOFT); R.restore(); } R.restore(); }
  else if ([1, 2, 7, 11, 12, 15].includes(o.sp)) at('sphl', 0, .3, -.32, .09, .09, .08, o.sp === 7 ? S.in : S.f2, SOFT);
  else if (o.sp === 8) { R.save(); R.move(0, .32, -.32); R.rx(1.2); at('torust', 0, 0, 0, .06, .16, .06, S.in, NOR); R.restore(); }
  R.move(0, 1.05 + br * 1.4, .01); /* カードゲーム: 見ている方向 [横, 縦] と、ふくらんだ頭の大きさ */ if (o.gaze) { R.ry(o.gaze[0]); R.rx(o.gaze[1]); } if (o.hs) { R.move(0, .39 * (o.hs - 1), 0); R.scl(o.hs); } if (o.nod) R.rx(o.nod); if (o.look) R.ry(o.look); if (o.htilt) R.rz(o.htilt);
  if (!o.nohead) Mo.head({ S: o.S, sp: o.sp, eye: o.stun ? 'x' : o.eye, seed, band: o.band === undefined ? col : o.band, crown: o.crown, mouth: o.mouth, ear: o.air ? .25 : mv * .06, tint: o.tint, tk: o.tk, hot: o.hot }); if (o.onHead) o.onHead();
  if (o.stun) { for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; const p = R.tp(Math.cos(a) * .46, .5, Math.sin(a) * .46); R.sprite(p[0], p[1], p[2], .15 * s, '#ffe14a', 1, 3, t * 4, 0); } }
  R.restore();
};
/* 足もとの輪(だれのキャラか分かるように) */
Mo.ring = (x, y, z, col, r = .62, a = .85) => { at('ring', x, y + .02, z, r, 1, r, col, { a, e: .75, r: 0 }); };
Mo.shadow = (x, y, z, r, a = .3) => at('disc', x, y + .015, z, r, 1, r, '#000000', { a, r: 0 });

/* ひつじの着ぐるみ(ニセモノはだれだ) */
Mo.sheep = o => {
  const mv = o.mv || 0, ph = o.run || 0, D = '#4c3f4d'; R.save(); R.move(o.x, o.y || 0, o.z); R.ry(o.ry || 0); if (o.roll) { R.move(0, .3, 0); R.rz(o.roll); R.move(0, -.3, 0); }
  for (const k of [-1, 1]) { const a = ph + (k > 0 ? Math.PI : 0); at('cyll', k * .15, Math.max(0, Math.cos(a)) * .1 * mv, Math.sin(a) * .16 * mv, .075, .26, .085, D, NOR); }
  R.move(0, Math.abs(Math.sin(ph)) * .045 * mv, 0);
  at('wool', 0, .55, 0, .4, .4, .39, '#fffaf0', SOFT); for (const k of [-1, 1]) R.limb(k * .33, .62, .05, k * .42, .42, .1 + Math.sin(ph) * .16 * mv * k, .06, D, NOR);
  R.move(0, 1.02, .1); at('sphl', 0, 0, 0, .27, .26, .27, D, SOFT); at('wool', 0, .2, -.05, .25, .15, .23, '#fffaf0', SOFT);
  for (const k of [-1, 1]) { R.save(); R.move(k * .25, .06, -.02); R.rz(k * 1.9); at('cap', 0, 0, 0, .06, .2, .04, D, NOR); R.restore(); at('sphl', k * .105, .02, .235, .055, .06, .03, '#ffffff', NOR); at('sphl', k * .1, .015, .258, .027, .034, .015, INK, NOR); }
  if (o.eyeX) for (const k of [-1, 1]) at('sphl', k * .105, .02, .25, .06, .065, .03, D, NOR);
  R.restore();
};

/* ---------- 縁日の小物 ---------- */
Mo.lantern = (x, y, z, s, col, e = .95) => { at(R.lite ? 'lantl' : 'lantern', x, y, z, .3 * s, .36 * s, .3 * s, col, { e, r: .2 }); at('cyll', x, y + .34 * s, z, .15 * s, .07 * s, .15 * s, '#2d2233'); at('cyll', x, y - .41 * s, z, .15 * s, .07 * s, .15 * s, '#2d2233'); };
Mo.lanternLine = (a, b, n, cols, sag = .7, s = .8) => { let p = null; for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2), x = U.lerp(a[0], b[0], t), y = U.lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, z = U.lerp(a[2], b[2], t); if (p) R.limb(p[0], p[1], p[2], x, y, z, .025, '#3a2f3f', NOR, 'cyll'); p = [x, y, z]; if (i % 2) Mo.lantern(x, y - .42 * s, z, s, cols[(i >> 1) % cols.length]); } };
Mo.stall = (x, z, ry, c1, c2, o = {}) => {
  R.save(); R.move(x, 0, z); R.ry(ry); const w = o.w || 3.2, W = '#a8693e', W2 = '#7c4a2c';
  for (const i of [-1, 1]) for (const j of [-1, 1]) at('rbox', i * (w / 2 - .1), 1.15, j * .75, .14, 2.3, .14, W2);
  at('rbox', 0, .5, .68, w, 1, .16, W, { p: 5, c2: '#8d5532', s: 3 }); at('rbox', 0, 1.02, .52, w + .1, .1, .62, '#d79a62'); at('box', 0, 1.1, -.72, w, 2.2, .08, '#5d3a2a');
  R.save(); R.move(0, 2.3, .1); R.rx(.2); at('rbox', 0, .12, 0, w + .5, .12, 2.3, c1, { p: 15, c2, s: Math.round(w * 2) }); R.restore();
  const n = Math.round(w * 2); for (let i = 0; i < n; i++) at('sphl', -(w + .5) / 2 + (i + .5) * (w + .5) / n, 2.12, 1.22, (w + .5) / n / 2, .2, .05, i % 2 ? c2 : c1, NOR);
  if (o.goods) o.goods(w); R.restore();
};
Mo.torii = (x, z, s, ry = 0) => { R.save(); R.move(x, 0, z); R.ry(ry); R.scl(s); const C1 = '#e23c2e', K = '#2c2430'; for (const k of [-1, 1]) { R.limb(k * 1.75, 0, 0, k * 1.5, 3.6, 0, .2, C1, null, 'cyl'); at('cyll', k * 1.75, 0, 0, .28, .35, .28, K); } at('rbox', 0, 2.75, 0, 3.9, .26, .24, C1); at('rbox', 0, 3.62, 0, 4.5, .26, .32, C1); for (const k of [-1, 1]) { R.save(); R.move(k * 1.2, 3.88, 0); R.rz(k * .06); at('rbox', 0, 0, 0, 2.6, .2, .46, K); R.restore(); } at('rbox', 0, 3.2, 0, .5, .66, .14, K); R.restore(); };
Mo.pine = (x, z, s, c1 = '#2f7f56', c2 = '#8a5a3c', y = 0) => { at('cyll', x, y, z, .16 * s, .7 * s, .16 * s, c2); for (let i = 0; i < 3; i++) at('rcone', x, y + (.45 + i * .62) * s, z, (.95 - i * .22) * s, 1.1 * s, (.95 - i * .22) * s, R.mul(c1, .86 + i * .14)); };
Mo.tree = (x, z, s, c1 = '#58b368', y = 0, seed = 1) => { R.limb(x, y, z, x + .08 * s, y + 1.2 * s, z, .16 * s, '#8a5a3c', null, 'cyll'); for (let i = 0; i < 5; i++) { const a = i * 2.4 + seed, r = i ? .48 : 0; at('sph', x + Math.cos(a) * r * s, y + (1.55 + (i % 3) * .24) * s, z + Math.sin(a) * r * s, (.62 - (i % 2) * .1) * s, .55 * s, .6 * s, R.mul(c1, .88 + (i % 3) * .1)); } };
Mo.bush = (x, z, s, c = '#4ea35c', y = 0) => { at('sph', x, y + .16 * s, z, .5 * s, .4 * s, .45 * s, c); at('sph', x + .4 * s, y + .1 * s, z + .1 * s, .34 * s, .3 * s, .34 * s, R.mul(c, .88)); at('sph', x - .36 * s, y + .1 * s, z + .05 * s, .32 * s, .28 * s, .32 * s, R.mul(c, 1.1)); };
Mo.rock = (x, z, s, c = '#8d93a3', y = 0, ry = 0) => { R.save(); R.move(x, y, z); R.ry(ry); at('rock', 0, .22 * s, 0, .6 * s, .45 * s, .5 * s, c); R.restore(); };
Mo.crate = (x, y, z, s, ry = 0, c = '#c98d52') => { R.save(); R.move(x, y, z); R.ry(ry); at('rbox', 0, s / 2, 0, s, s, s, c, { p: 5, c2: R.mul(c, .8), s: 3 / s }); for (const k of [-1, 1]) { at('rbox', k * (s / 2 - .06 * s), s / 2, 0, .14 * s, s * 1.03, s * 1.03, R.mul(c, .7)); } R.restore(); };
Mo.flower = (x, y, z, c, s = 1) => { R.limb(x, y, z, x, y + .22 * s, z, .015 * s, '#3f9450', NOR, 'cyll'); for (let i = 0; i < 5; i++) { const a = i / 5 * U.TAU; at('sphl', x + Math.cos(a) * .06 * s, y + .24 * s, z + Math.sin(a) * .06 * s, .045 * s, .03 * s, .045 * s, c, NOR); } at('sphl', x, y + .26 * s, z, .035 * s, .03 * s, .035 * s, '#ffd84a', NOR); };
Mo.penguin = (x, y, z, ry, s, flap = 0) => { R.save(); R.move(x, y, z); R.ry(ry); R.scl(s); at('egg', 0, .48, 0, .3, .42, .28, '#33446e', SOFT); at('egg', 0, .43, .07, .23, .35, .23, '#ffffff', SOFT); for (const k of [-1, 1]) { at('sphl', k * .12, .05, .1, .1, .05, .14, '#ffad33'); R.save(); R.move(k * .27, .6, 0); R.rz(k * (.35 + flap)); at('sphl', 0, -.16, 0, .05, .2, .1, '#33446e'); R.restore(); at('sphl', k * .1, .76, .22, .032, .042, .02, INK, NOR); } R.save(); R.move(0, .69, .26); R.rx(1.57); at('rcone', 0, 0, 0, .055, .12, .04, '#ffad33'); R.restore(); R.restore(); };
/* 応援する動物たち(軽い形) */
Mo.fan = (x, y, z, ry, sp, col, hop) => { const S = SP[sp]; R.save(); R.move(x, y + hop, z); R.ry(ry); at('sphl', 0, .26, 0, .24, .28, .2, col, NOR); at('sphl', 0, .68, 0, .28, .25, .26, S.fur, NOR); for (const k of [-1, 1]) { at('sphl', k * .1, .69, .24, .032, .045, .02, INK, NOR); if (sp === 1) at('cap', k * .1, .84, 0, .055, .3, .045, S.fur, NOR); else if (sp === 0 || sp === 6 || sp === 8) at('cone', k * .16, .84, 0, .08, .16, .05, S.fur, NOR); else if (sp !== 4 && sp !== 5) at('sphl', k * .18, .87, 0, .085, .085, .05, sp === 7 ? S.in : S.fur, NOR); } at('sphl', -.24, .3 + hop * 1.4, .02, .055, .12, .055, S.fur, NOR); at('sphl', .24, .3 + hop * 1.4, .02, .055, .12, .055, S.fur, NOR); R.restore(); };
Mo.daruma = (x, y, z, s, ry, o = {}) => {
  R.save(); R.move(x, y, z); R.ry(ry); if (o.tip) R.rx(o.tip); if (o.sway) R.rz(o.sway); R.scl(s); at('daruma', 0, 0, 0, 1, 1, .95, o.col || '#e0322c', { g: .5 });
  R.save(); R.move(0, 1.02, .34); at('sph', 0, 0, 0, .66, .54, .6, '#ffe9cf', NOR); const ew = o.eye || 0;
  for (const k of [-1, 1]) { at('sph', k * .25, .06, .5, .21, .21, .1, '#ffffff', NOR); at('sphl', k * .25, .06, .575, .1 + ew * .05, .1 + ew * .05, .05, ew > .5 ? '#ff2a1a' : INK, ew > .5 ? { e: 1.4, r: 0 } : SH); R.save(); R.move(k * .26, .31, .5); R.rz(k * (.18 + ew * .22)); at('rboxs', 0, 0, 0, .4, .13, .16, '#1f1a28', NOR); R.restore(); R.save(); R.move(k * .27, -.22, .52); R.rz(-k * .55); at('rboxs', 0, 0, 0, .34, .1, .14, '#1f1a28', NOR); R.restore(); }
  at('sphl', 0, -.06, .6, .08, .07, .06, '#ffd2ad', NOR); at('rboxs', 0, -.27, .55, .26, .06 + ew * .05, .06, '#b0322c', NOR); R.restore();
  for (const k of [-1, 0, 1]) { R.save(); R.ry(k * .34); R.move(0, .34, .985); R.rx(-.1); at('rboxs', 0, 0, 0, .06, .42, .05, '#ffc53d', NOR); at('rboxs', .1, .05, 0, .05, .3, .05, '#ffc53d', NOR); at('rboxs', -.1, .05, 0, .05, .3, .05, '#ffc53d', NOR); R.restore(); } R.restore();
};
Mo.taiko = (x, y, z, s, ry = 0, hit = 0) => { R.save(); R.move(x, y, z); R.ry(ry); R.scl(s); at('rcyl', 0, 0, 0, .5, .72, .5, '#b5402c'); at('cyl', 0, .7, 0, .47, .06, .47, '#fff2d6', { e: hit }); at('cyl', 0, -.03, 0, .47, .06, .47, '#fff2d6'); for (let i = 0; i < 12; i++) { const a = i / 12 * U.TAU; at('sphl', Math.cos(a) * .48, .64, Math.sin(a) * .48, .035, .035, .035, '#2d2233'); at('sphl', Math.cos(a) * .48, .08, Math.sin(a) * .48, .035, .035, .035, '#2d2233'); } R.restore(); };
Mo.pinwheel = (x, y, z, r, ang, cols, ry = 0) => { R.save(); R.move(x, y, z); R.ry(ry); R.rz(ang); for (let i = 0; i < 4; i++) { R.save(); R.rz(i * Math.PI / 2); R.save(); R.move(r * .32, r * .5, 0); R.rz(-.35); at('rbox', 0, 0, 0, r * .56, r * .9, .05, cols[i % cols.length], NOR); R.restore(); R.restore(); } at('sphl', 0, 0, .05, r * .12, r * .12, .08, '#ffffff', SH); R.restore(); };
Mo.cloud = (x, y, z, s, a = 1) => { const o = { r: 0, e: .25, a }; at('sphl', x, y, z, 1.2 * s, .6 * s, .7 * s, '#ffffff', o); at('sphl', x + .9 * s, y - .1 * s, z, .8 * s, .45 * s, .6 * s, '#ffffff', o); at('sphl', x - .95 * s, y - .08 * s, z, .75 * s, .42 * s, .55 * s, '#ffffff', o); };
/* シュークリーム */
Mo.choux = (x, y, z, s, o = {}) => { R.save(); R.move(x, y, z); if (o.ry) R.ry(o.ry); R.scl(s); at('puff', 0, 0, 0, .5, .3, .5, '#e0a052', SOFT); at('puff', 0, .21, 0, .46, .15, .46, o.must ? '#ffc21a' : '#fff4d8', { r: .3, e: o.must ? .15 : 0 }); at('puff', 0, .3, 0, .5, .36, .5, '#e9ad5e', SOFT); for (let i = 0; i < 7; i++) { const a = i * 2.4; at('sphl', Math.cos(a) * .24, .6 - (i % 3) * .03, Math.sin(a) * .24, .05, .02, .05, '#ffffff', NOR); } R.restore(); };
Mo.eggM = (x, y, z, s, gold, rz = 0, spot = '#ffd9a6') => { R.save(); R.move(x, y, z); if (rz) R.rz(rz); at('egg', 0, .26 * s, 0, .2 * s, .22 * s, .2 * s, gold ? '#ffc928' : '#fff5e6', gold ? { g: 1, e: .25 } : { g: .4 }); if (!gold) { at('sphl', .1 * s, .32 * s, .13 * s, .05 * s, .05 * s, .03 * s, spot, NOR); at('sphl', -.1 * s, .2 * s, .15 * s, .04 * s, .04 * s, .03 * s, spot, NOR); } R.restore(); };
/* 花火玉 */
Mo.bomb = (x, y, z, s, pulse) => { const c = R.mix('#2c2636', '#ff3a22', pulse); at('sph', x, y, z, .34 * s, .34 * s, .34 * s, c, { g: 1, e: pulse * .5 }); at('torust', x, y, z, .345 * s, .5 * s, .345 * s, '#ffcb3a', NOR); R.limb(x, y + .3 * s, z, x + .1 * s, y + .52 * s, z, .035 * s, '#d8b48a', NOR, 'cyll'); };
})();
