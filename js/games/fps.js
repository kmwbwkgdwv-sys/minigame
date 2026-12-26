/* fps.js — FPS コルクバトル(三人称視点)
 *
 *  ・動きと 撃った弾の当たりは「撃った人の端末」で決める(見えたとおりに当たる)。体力・たおした数・復活は リーダーの端末(W)が決める
 *  ・エイムアシスト(しょうじゅんの お手つだい)は、指で操作しているときだけ。マウスとコントローラーには 付かない
 *  ・a.yw/a.pi=ねらっている向き a.wp=持っている銃 a.mg=のこりの弾 a.sn=撃った回数(ほかの端末は これで 弾すじと音を出す) */
(function () {
'use strict';
const TW = window.TW, { U, FX, HUD: H, Audio: A, Input: I, Layout: L, Kit: K } = TW, R = TW.R;
const { STEP, CR } = TW.FpsWorld.K, cl = U.clamp;
/* rt=撃つ間かく dmg=1発 hd=頭に当たったときの倍率 mag=弾の数 rl=リロード pel=いちどに出る数 sp/sz=ばらつき(ふつう/のぞいたとき) mv=走っているときに足す分 kc=はねあがり fov/bk=のぞいたときの画角と カメラの近さ r0〜r1=遠くで弱くなる mn=いちばん弱いとき */
const WP = [
  { n: 'コルクライフル', e: '銃', rt: .13, dmg: 13, hd: 1.6, mag: 28, rl: 1.45, pel: 1, sp: .022, sz: .005, mv: .014, kc: .0075, fov: 38, bk: 2.6, r0: 16, r1: 34, mn: .6, s: 'cork', c: '#e8693e' },
  { n: 'ポップコーンガン', e: '散', rt: .78, dmg: 11, hd: 1.3, mag: 6, rl: 1.9, pel: 9, sp: .082, sz: .058, mv: .008, kc: .04, fov: 44, bk: 2.7, r0: 6, r1: 17, mn: .2, s: 'corks', c: '#ffc21a' },
  { n: 'ロングコルク', e: '狙', rt: 1.2, dmg: 70, hd: 1.7, mag: 5, rl: 2.2, pel: 1, sp: .07, sz: 0, mv: .04, kc: .05, fov: 15, bk: .9, r0: 99, r1: 100, mn: 1, s: 'corkz', c: '#2f8bff', sc: 1 },
  { n: 'マメマシンガン', e: '連', rt: .075, dmg: 8, hd: 1.4, mag: 42, rl: 1.7, pel: 1, sp: .042, sz: .02, mv: .01, kc: .0046, fov: 43, bk: 2.6, r0: 10, r1: 24, mn: .5, s: 'mame', c: '#35c46a' }
];
const HP = 100, HEAL = 4.5, HEALV = 30, DEAD = 3, SAFE = 1.4, GUNT = 16, CRED = 6, SPD = 5.6, TM = [120, 180, 300], EYE = 1.34; /* EYE=弾の出る高さ。1.25m の物かげから 顔を出して撃てる */
/* 向き → 前(x,y,z)。yw=0 は +z */
const fwd = (y, p) => [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
const worlds = [];

class Fps extends TW.Game {
  /* 銃の表と 絵(島で最後の1人 は べつの表を つかう)。P(s)=s番の体。deal=当たりを 知らせる。dm=ダメージの倍率 */
  get wt() { return WP; } get gn() { return TW.FpsDraw.GUN; } P(s) { return this.A[s]; } deal(s, t, d, hd, w) { this.emit(s, 'ht', t, d, hd, w); } dm() { return 1; }
  init() {
    const M = this.map, o = this.cfg.opt || {}; this.wd = worlds[this.mp] || (worlds[this.mp] = new TW.FpsWorld(M)); this.env = K.env(M.th); this.env.fog = [46, 120]; /* 暗いマップは 相手が見えるように 少し明るく */ const br = { lava: [1.35, 1.35, 1.1], matsuri: [1.2, 1.2, 1.15], space: [1.15, 1.2, 1.1] }[M.th]; if (br) { this.env.sunK *= br[0]; this.env.skyK *= br[1]; this.env.gndK *= br[2]; } this.wb = o.w > 0 ? cl(o.w - 1, 0, 3) : 0; this.free = !(o.w > 0); this.dur = o.sec || TM[cl(o.t === undefined ? 1 : +o.t, 0, 2)]; this.snap = 5; this.xmax = .2;
    const D = this.wd; this.SP = D.sp[0].concat(D.sp[1], D.mid); const n0 = D.sp[0].length, first = [0, 0, 0, 0]; if (this.team) { const c = [0, 0]; this.slots.forEach(s => { const t = this.cfg.tm[s]; first[s] = (t ? n0 : 0) + 1 + c[t]++; }); } else { const L4 = [1, n0 + 1, n0 * 2, n0 * 2 + 2].map(i => Math.min(this.SP.length - 1, i)); this.slots.forEach((s, i) => { first[s] = L4[i]; }); }
    Object.assign(this.W, { hp: [HP, HP, HP, HP], dt: [0, 0, 0, 0], sn: [1, 1, 1, 1], sp: first, st: [-9, -9, -9, -9], kd: [0, 0, 0, 0], pk: D.guns.map(() => 0) }); this.la = [[-1, -99], [-1, -99], [-1, -99], [-1, -99]]; this.hr = [-99, -99, -99, -99];
    this.slots.forEach(s => { const a = this.A[s]; Object.assign(a, { yw: 0, pi: 0, wp: this.wb, mg: this.wt[this.wb].mag, cl: 0, rl: 0, zk: 0, zo: false, bl: 0, gr: true, cj: 0, jb: 0, sn: 0, ls: 0, sv: 0, dd: false, fd: false, dy: 0, ly: 0 }); this.put(a); });
    this.arcs = []; this.shots = []; this.nav = [{}, {}, {}, {}]; this.str = 0; this.strT = -99; this.kby = -1; this.dead0 = 0; this.aT = -1; this.aS = -1; this.build(); this.mkHud();
  }
  /* はじめの場所・復活した場所に立つ */
  put(a) { const W = this.W, q = this.SP[W.sp[a.s]] || this.SP[0], w = this.wt[this.wb]; a.sv = W.sn[a.s]; Object.assign(a, { x: q[0], z: q[1], y: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, kx: 0, kz: 0, yw: Math.atan2(-q[0], -q[1]), pi: 0, wp: this.wb, mg: w.mag, cl: .25, rl: 0, zk: 0, zo: false, bl: 0, gr: true, dd: false, fd: false, dy: 0 }); a.dir = a.vdir = a.yw; if (this.isMe(a.s)) I.unzoom(); this.nav && (this.nav[a.s] = {}); }
  /* 撃たれる側として いるか */
  up(s) { const a = this.A[s]; return !!a && !this.W.dt[s] && !a.fd; }
  safe(s) { return this.simT - this.W.st[s] < SAFE; }

  /* ================= 動き ================= */
  step(a, inp, h, live) {
    const W = this.W, D = this.wd; if (a.sv !== W.sn[a.s]) this.put(a); if (W.dt[a.s]) { a.dd = true; a.vx = a.vy = a.vz = 0; a.zo = false; a.zk = U.damp(a.zk, 0, 12, h); return; } a.dd = false; if (a.fd) return;
    const w = this.wt[a.wp]; a.cl -= h; a.cj -= h; a.jb -= h; a.bl = Math.max(0, a.bl - h * .09); a.zo = !!inp.zm && a.rl <= 0 && live; a.zk = U.damp(a.zk, a.zo ? 1 : 0, 15, h);
    const y = a.yw, fx = Math.sin(y), fz = Math.cos(y), ix = inp.x || 0, iy = inp.y || 0, sp = SPD * (a.zo ? (w.sc ? .4 : .55) : 1) * (inp.fr && !a.zo ? .88 : 1) * (iy < -.2 ? .86 : 1); a.kd = a.gr ? 7 : .25;
    this.walk(a, { x: -fz * ix + fx * iy, y: -(fx * ix + fz * iy) }, h, sp, a.gr ? 13 : 3.4); a.dir = a.yw;
    if (inp.ap) a.jb = .13; if (a.jb > 0 && (a.gr || a.cj > 0) && live) { a.vy = D.jv; a.gr = false; a.jb = a.cj = 0; if (this.isMe(a.s)) A.play('jump'); }
    D.push(a); a.vy = Math.max(-22, a.vy - D.gr * h); const y0 = a.y; a.y += a.vy * h; if (a.vy > 0) { const r = D.roof(a.x, a.z, a.y); if (a.y + 1.55 > r) { a.y = r - 1.55; a.vy = 0; } }
    const g = D.ground(a.x, a.z, Math.max(a.y, y0)); if (a.vy <= 0 && a.y <= g + (a.gr ? .2 : .03)) { if (!a.gr && a.vy < -7 && this.isMe(a.s)) FX.dust(a.x, g, a.z); if (g - a.y > .05) a.dy -= g - y0; a.y = g; a.vy = 0; a.gr = true; a.cj = .1; for (const p of D.pads) if (live && Math.abs(p.y - a.y) < .3 && Math.hypot(a.x - p.x, a.z - p.z) < p.r) { a.vy = p.v; a.gr = false; a.cj = 0; a.kx = p.dx; a.kz = p.dz; this.emit(a.s, 'jp'); } } else a.gr = false;
    a.dy = U.damp(a.dy, 0, 14, h); if (a.y < -5 && !a.fd) { a.fd = true; this.emit(a.s, 'fl'); return; }
    if (live && this.free) D.guns.forEach((q, i) => { if (W.pk[i] <= this.simT && !(a.wp === q.w && a.mg >= this.wt[q.w].mag) && Math.abs(q.y - a.y) < .7 && Math.hypot(a.x - q.x, a.z - q.z) < 1) { W.pk[i] = U.q(this.simT + GUNT); a.wp = q.w; a.mg = this.wt[q.w].mag; a.rl = 0; a.cl = .3; this.emit(a.s, 'pk', i, q.w); } });
    /* 銃 */ if (a.rl > 0) { a.rl -= h; if (a.rl <= 0) { a.mg = w.mag; if (this.isMe(a.s)) A.play('rel1'); } return; } if (!live) return;
    if ((inp.rp && a.mg < w.mag) || (a.mg <= 0 && a.cl < -.05)) { a.rl = w.rl; if (this.isMe(a.s)) { A.play('rel0'); I.unzoom(); } return; } if (inp.fr && a.cl <= 0 && a.mg > 0) this.fire(a);
  }

  /* ================= 撃つ ================= */
  /* その線に いちばん早く当たる相手。体は 玉3つ(頭・むね・こし)で見る。k=当たりやすさ */
  foeOn(s, o, d, max, k = 1) { let r = null; for (const t of this.foes(s)) { if (!this.up(t)) continue; const a = this.P(t); for (const [y, q, hd] of [[1.36, .4, 1], [.9, .4, 0], [.44, .37, 0]]) { const X = a.x - o[0], Y = a.y + y - o[1], Z = a.z - o[2], b = X * d[0] + Y * d[1] + Z * d[2]; if (b < 0) continue; const m = q * k, c = X * X + Y * Y + Z * Z - b * b; if (c > m * m) continue; const u = Math.max(0, b - Math.sqrt(m * m - c)); if (u < max && (!r || u < r.t - (hd ? .25 : 0))) r = { t: u, s: t, hd }; } } return r; }
  /* 銃口 */
  muz(a) { const y = a.yw, fx = Math.sin(y), fz = Math.cos(y); return [a.x - fz * .4 + fx * 1.1, a.y + a.dy + 1.0 + Math.sin(a.pi) * 1.0, a.z + fx * .4 + fz * 1.1]; }
  /* 指で操作している人だけ お手つだいが付く */
  help(a) { return this.isMe(a.s) && L.touch && I.by === 'touch' && !this.demo; }
  fire(a) {
    const w = this.wt[a.wp], D = this.wd, me = this.isMe(a.s) || (this.demo && a.s === 0); a.cl = w.rt; a.mg--; a.sn = (a.sn + 1) % 250; a.ls = a.sn; const mv = Math.min(1, Math.hypot(a.wx, a.wz) / SPD), sp = U.lerp(w.sp, w.sz, a.zk) + w.mv * mv * (1 - a.zk * .5) + (a.gr ? 0 : .03) + a.bl * (w.pel > 1 ? 0 : 1) * (1 - a.zk * .4), as = this.help(a) ? 1.32 : 1, sum = {};
    const m0 = [a.x, a.y + EYE, a.z], cam = this.isMe(a.s) && this.eye0 ? this.eye0 : null, ends = [];
    for (let i = 0; i < w.pel; i++) {
      const an = Math.random() * U.TAU, r = sp * Math.sqrt(Math.random()), d = fwd(a.yw + Math.cos(an) * r, a.pi + Math.sin(an) * r); let P;
      /* 画面の まん中が さしている点を もとめてから、銃口から そこへ 撃つ */
      if (cam) { const o = [cam[0] + d[0] * (this.cbk + .35), cam[1] + d[1] * (this.cbk + .35), cam[2] + d[2] * (this.cbk + .35)], q = D.ray(o[0], o[1], o[2], d[0], d[1], d[2], 75), f = this.foeOn(a.s, o, d, q.t, as), u = f ? f.t : q.t; P = [o[0] + d[0] * u, o[1] + d[1] * u, o[2] + d[2] * u]; if (f) { /* 当たりを広げた分は、体の まん中がわへ よせる */ const b = this.P(f.s); P[0] = U.lerp(P[0], b.x, .45); P[2] = U.lerp(P[2], b.z, .45); } } else P = [m0[0] + d[0] * 75, m0[1] + d[1] * 75, m0[2] + d[2] * 75];
      const v = [P[0] - m0[0], P[1] - m0[1], P[2] - m0[2]], l = Math.hypot(v[0], v[1], v[2]) || 1, e = v.map(q => q / l), q = D.ray(m0[0], m0[1], m0[2], e[0], e[1], e[2], 78), f = this.foeOn(a.s, m0, e, q.t, as), u = f ? f.t : q.t; ends.push([m0[0] + e[0] * u, m0[1] + e[1] * u, m0[2] + e[2] * u, f ? 1 : 0, q.n]);
      if (f) { const g = U.lerp(1, w.mn, cl((f.t - w.r0) / (w.r1 - w.r0), 0, 1)), z = sum[f.s] || (sum[f.s] = [0, 0]); z[0] += w.dmg * g * (f.hd ? w.hd : 1) * this.dm(a, f.s); if (f.hd) z[1] = 1; }
    }
    a.bl = Math.min(.034, a.bl + w.kc * .55); if (me && !this.demo) { a.pi = cl(a.pi + w.kc * (a.zk > .5 ? .75 : 1), -1.2, 1.15); a.yw += (Math.random() - .5) * w.kc * .7; R.shake(w.pel > 1 || w.sc ? .09 : .025); if (w.pel > 1 || w.sc) H.vib(25); }
    this.boom(a, w, ends); for (const t in sum) this.deal(a.s, +t, Math.round(sum[t][0]), sum[t][1], a.wp);
  }
  /* 弾すじ・音・けむり(自分の端末で 動かしていない人の分も ここを通る) */
  boom(a, w, ends) { const m = this.muz(a); if (this.shots.length > 60) this.shots.splice(0, 20); ends.forEach((e, i) => { if (i < 5) this.shots.push({ a: m, b: e, t: 0, c: w.c, w: w.sc ? 1.5 : 1 }); if (!e[3] && e[4] && Math.hypot(e[0] - m[0], e[2] - m[2]) < 60) this.chip(e, i); }); a.fl2 = .06; this.sfx(a, w.s, w.sc ? 1 : .8); }
  /* 遠さと 左右を つけた音 */
  sfx(a, n, v = 1) { const f = this.foc(); if (a === f) { A.play(n); return; } const X = a.x - f.x, Z = a.z - f.z, d = Math.hypot(X, Z), y = f.yw === undefined ? 0 : f.yw; A.at(n, v * cl(1.15 - d / 26, .06, 1) * .75, cl((-Math.cos(y) * X + Math.sin(y) * Z) / Math.max(4, d), -1, 1) * .85); }

  /* ================= 出来事 ================= */
  on_jp(s) { const a = this.A[s]; this.sfx(a, 'flip', .8); FX.ring(a.x, a.y, a.z, 1.3, '#ffffff', .35); }
  on_pk(s, [i, w]) { const q = this.wd.guns[i], W = this.W; if (q) FX.ring(q.x, q.y + .1, q.z, 1.2, this.wt[w].c, .4); if (this.host) W.pk[i] = Math.max(W.pk[i], U.q(this.simT + GUNT)); if (this.isMe(s)) { A.play('big'); this.got(this.wt[w].e + ' ' + this.wt[w].n, 'を ひろった', false); } }
  on_ht(s, [t, d, hd, w], loc) {
    const a = this.P(t); if (!a) return; this.brain[s].ok = this.simT; if (this.host) this.hurt(t, d, s, hd, w); const ok = this.up(t) && !this.safe(t); if (ok) { FX.burst(a.x, a.y + (hd ? 1.4 : .95), a.z, hd ? 7 : 4, { col: ['#ffe14a', '#ffffff'], sp: 3.4, k: 1, s: .17, life: .3 }); a.hf = .16; }
    if (loc && (this.isMe(s) || (this.demo && s === 0))) { this.mark(ok ? (hd ? 2 : 1) : 0, d); }
    if (this.isMe(t) && ok) { this.arcs.push({ s, t: this.simT }); if (this.arcs.length > 4) this.arcs.shift(); A.play('ouch'); H.vib(35); R.shake(Math.min(.16, d * .004)); }
  }
  on_fl(s) { const a = this.A[s]; if (!a) return; a.fd = true; FX.smoke(a.x, -.6, a.z, 6, this.map.th === 'lava' ? '#ff8a3a' : '#9fb8ff'); this.sfx(a, 'splash'); if (this.host && !this.W.dt[s]) { const l = this.la[s]; this.kill(s, this.simT - l[1] < CRED ? l[0] : -1, -1, 0); } }
  hurt(t, d, s, hd, w) { const W = this.W; if (W.ov || W.dt[t] || this.simT - W.st[t] < SAFE || this.same(s, t)) return; W.hp[t] = Math.max(0, Math.round(W.hp[t] - d)); this.hr[t] = this.simT; this.la[t] = [s, this.simT]; if (W.hp[t] <= 0) this.kill(t, s, w, hd); }
  kill(t, s, w, hd) { const W = this.W; W.dt[t] = U.q(Math.max(.01, this.simT)); W.hp[t] = 0; W.kd[t]++; if (s >= 0 && !this.same(s, t)) this.add(s, 1); this.hemit('kl', s, t, w, hd ? 1 : 0); }
  hon_kl([s, t, w, hd]) {
    const a = this.A[t], me = this.me; if (!a) return; if (w >= 0) { FX.smoke(a.x, a.y + .8, a.z, 7, '#ffffff'); FX.burst(a.x, a.y + 1, a.z, 16, { col: [this.col(t), '#ffe14a', '#ffffff'], sp: 5, k: 3, s: .26, life: .6 }); this.sfx(a, 'pop', 1); } a.dx = a.x; a.dz = a.z; a.dyy = Math.max(0, a.y);
    H.log((s >= 0 ? this.nm(s) + ' ' + (w >= 0 ? this.wt[w].e : '落下') + (hd ? '★' : '') + ' ' : '落下 ') + this.nm(t), s >= 0 ? this.col(s) : this.col(t));
    if (t === me) { this.kby = s; this.arcs = []; I.unzoom(); H.vib([60, 40, 90]); A.play('bad'); } if (s === me && s !== t && this.isMe(s)) { this.str = this.simT - this.strT < 5 ? this.str + 1 : 1; this.strT = this.simT; A.play('kil'); H.vib(40); this.got(this.str > 1 ? this.str + '連続！' : hd ? 'ヘッドショット！' : 'たおした！', this.nm(t), this.str > 1); }
  }

  /* ================= リーダーの仕事 ================= */
  hostStep(h) {
    const W = this.W, T = this.simT; for (const s of this.slots) { if (W.dt[s]) { if (T > W.dt[s] + DEAD) { W.sp[s] = this.spot(s); W.sn[s]++; W.dt[s] = 0; W.hp[s] = HP; W.st[s] = U.q(T); this.hr[s] = -99; this.la[s] = [-1, -99]; } } else if (W.hp[s] < HP && T - this.hr[s] > HEAL) W.hp[s] = Math.min(HP, Math.round((W.hp[s] + HEALV * h) * 100) / 100); }
  }
  onW() { /* リーダーを 引きついだときのため、復活の時計は W から分かる分だけで動く */ }
  /* 復活する場所: 相手から遠く、見えない所 */
  spot(s) { const D = this.wd, n0 = D.sp[0].length, F = this.foes(s).filter(k => this.up(k)).map(k => this.A[k]), L0 = this.team ? D.sp[this.cfg.tm[s]].map((q, i) => i + (this.cfg.tm[s] ? n0 : 0)) : this.SP.map((q, i) => i); let b = L0[0], bs = -1e9; for (const i of L0) { const q = this.SP[i]; let v = Math.random() * 3; for (const a of F) { const d = Math.hypot(a.x - q[0], a.z - q[1]); v += Math.min(d, 16) * .7 / F.length; if (d < 22 && D.see([a.x, a.y + 1.4, a.z], [q[0], 1, q[1]])) v -= 7; } for (const k of this.slots) if (k !== s && this.up(k) && Math.hypot(this.A[k].x - q[0], this.A[k].z - q[1]) < 1.6) v -= 6; if (v > bs) { bs = v; b = i; } } return b; }

  /* ================= CPU ================= */
  bot(a, b, h) {
    const W = this.W, D = this.wd, t = this.simT, lv = this.demo && a.s === 0 ? 2 : this.lv, o = { x: 0, y: 0 }; if (W.dt[a.s] || a.fd) { b.tg = -1; b.go = null; return o; } if (b.sv !== a.sv) { b.sv = a.sv; Object.assign(b, { tg: -1, go: null, see: 0, lt: -9, sd: Math.random() < .5 ? 1 : -1, sT: 0, eT: 0, ex: 0, ey: 0, rT: 0, bT: 0, ho: null }); } const w = this.wt[a.wp];
    /* 見えている相手をさがす(0.1秒ごと) */
    if (t > (b.vT || 0)) { b.vT = t + .1 + Math.random() * .04; let best = -1, bv = 1e9; const eye = [a.x, a.y + 1.4, a.z]; for (const s of this.foes(a.s)) { if (!this.up(s)) continue; const e = this.A[s], X = e.x - a.x, Z = e.z - a.z, d = Math.hypot(X, Z), an = Math.abs(U.wrap(Math.atan2(X, Z) - a.yw)); if (an > 1.45 && d > 5 && this.la[a.s][0] !== s && b.tg !== s) continue; const c1 = D.see(eye, [e.x, e.y + .95, e.z]); if (!c1 && !D.see(eye, [e.x, e.y + 1.42, e.z])) continue; const v = d + an * 3 - (s === b.tg ? 3 : 0) + W.hp[s] * .03; if (v < bv) { bv = v; best = s; b.hi = !c1; } } if (best >= 0) { if (b.tg !== best) { b.tg = best; b.s0 = b.ok = t; } b.lt = t; const e = this.A[best]; b.lp = [e.x, e.z, e.y]; } else if (b.tg >= 0 && t - b.lt > .5) b.tg = -1; }
    const e = b.tg >= 0 && this.up(b.tg) ? this.A[b.tg] : null, hp = W.hp[a.s]; let yaw = null, pit = 0;
    if (e) {
      /* ねらう。はじめは ずれていて、だんだん合う */
      if (t > b.eT) { b.eT = t + U.rr(.22, .5); const k = [.15, .092, .045][lv] * (.5 + .8 * Math.exp(-(t - b.s0) / [1.8, 1.1, .6][lv])); b.gx = U.rr(-1, 1) * k; b.gy = U.rr(-1, 1) * k * .55; } b.ex = U.damp(b.ex, b.gx || 0, 6, h); b.ey = U.damp(b.ey, b.gy || 0, 6, h);
      const X = e.x - a.x, Z = e.z - a.z, d = Math.hypot(X, Z), hd = b.hi ? 1.42 : [.78, .86, d < 14 ? 1.05 : .95][lv]; yaw = Math.atan2(X, Z) + b.ex; pit = Math.atan2(e.y + hd - a.y - EYE, d) + b.ey; const off = Math.abs(U.wrap(yaw - a.yw)), T0 = [.75, .45, .22][lv];
      const sz = Math.atan(.55 / Math.max(1, d)) + .02, can = t - b.s0 > T0 && t - b.lt < .15 && off < sz * 1.7; if (t > b.bT) { b.bo = !b.bo; b.bT = t + (b.bo ? U.rr(.35, [.6, .8, 1][lv]) : U.rr(.2, [1, .6, .28][lv])); } o.fr = can && (b.bo || w.pel > 1 || w.sc); o.zm = d > (w.sc ? 6 : 9) && w.pel < 2 && t - b.s0 > .15; if (w.sc && a.zk < .8 && d > 6) o.fr = false;
      /* 横に動きながら。銃ごとの とくいな間合いへ */
      if (t > b.sT) { b.sT = t + U.rr(.5, 1.3); if (Math.random() < .7) b.sd *= -1; if (Math.random() < [.06, .16, .26][lv] && a.gr) o.ap = true; } const id = [9, 4, 17, 6][a.wp]; let fy = d > id * 1.35 ? 1 : d < id * .55 ? -1 : 0, sx = b.sd * [.65, .85, 1][lv]; if (hp < 38 && lv > 0) fy = -1;
      const ok = (x, y) => { const c = Math.cos(a.yw), s = Math.sin(a.yw), vx = -c * x + s * y, vz = s * x + c * y, l = Math.hypot(vx, vz) || 1, q = D.ground(a.x + vx / l * 1.1, a.z + vz / l * 1.1, a.y); return q > -5 && (q > a.y - 1.2 || !(w.sc && a.y > 1)); }; if (!ok(sx, 0)) { b.sd *= -1; sx *= -1; if (!ok(sx, 0)) sx = 0; } if (fy && !ok(0, fy)) fy = 0;
      if (hp < 38 && lv > 0) { /* かくれる場所へ */ if (!b.ho || t > b.hT) { b.hT = t + 2.5; b.ho = this.hide(a, e); } if (b.ho) { this.go(a, b, o, b.ho, h, true); if (o.x || o.y) { sx = null; } } } else { b.ho = null; /* 撃っても 当たらないままなら、道をたどって 近づく */ if (t - b.ok > 2.4) { b.ok = t + 1.6; b.pu = t + 3; } if (t < b.pu && d > 3.5) { if (!b.pg || t > b.pq) { b.pq = t + .8; b.pg = [e.x, e.z, e.y]; } this.go(a, b, o, b.pg, h, true); sx = null; } } if (sx !== null) { o.x = sx; o.y = fy; } if (a.mg < w.mag * .12 && w.mag > 9 && d > 7) o.rp = true;
    } else {
      if (a.mg < w.mag * .55 && t - b.lt > 1) o.rp = true; const G = D.guns; if (!b.go || t > b.rT || Math.hypot(b.go[0] - a.x, b.go[1] - a.z) < 1.2) {
        /* 行き先をきめる: 音のした所・銃の台・相手のいそうな所 */ b.rT = t + U.rr(4, 8); if (t - b.lt < 5 && b.lp) { b.go = [b.lp[0], b.lp[1], b.lp[2]]; b.lp = null; } else { const g = this.free && a.wp === this.wb && Math.random() < .55 ? G.map((q, i) => [q, W.pk[i]]).filter(q => q[1] <= t).sort((p, q) => Math.hypot(p[0].x - a.x, p[0].z - a.z) - Math.hypot(q[0].x - a.x, q[0].z - a.z)).slice(0, 2) : []; if (g.length) { const q = U.pick(g)[0]; b.go = [q.x, q.z, q.y]; } else { const F = this.foes(a.s).filter(s => this.up(s)); if (F.length && Math.random() < .8) { const q = this.A[U.pick(F)]; b.go = [q.x + U.rr(-3, 3), q.z + U.rr(-3, 3), q.y]; } else { const q = U.pick(D.good); b.go = [q.x, q.z, q.y]; } } } }
      this.go(a, b, o, b.go, h); if (o.wy !== undefined) yaw = o.wy + Math.sin(t * .9 + a.s) * .25; if (t - b.lt < 1.6 && b.lp) yaw = Math.atan2(b.lp[0] - a.x, b.lp[1] - a.z); pit = 0;
      /* うしろから 撃たれたら ふり向く */ const l = this.la[a.s]; if (l[0] >= 0 && t - l[1] < .9 && t - l[1] > [.45, .3, .15][lv] && this.up(l[0])) { const q = this.A[l[0]]; yaw = Math.atan2(q.x - a.x, q.z - a.z); }
    }
    if (yaw !== null) { const m = [3.4, 5, 7.5][lv] * h, dy = U.wrap(yaw - a.yw), k = 1 - Math.exp(-(e ? 11 : 6) * h); a.yw += cl(dy * k, -m, m); a.pi += cl((pit - a.pi) * k, -m, m); if (o.wx !== undefined) { /* 道の向き(世界の向き)を 体の向きに なおす */ const C = Math.cos(a.yw), S = Math.sin(a.yw); o.x = -C * o.wx + S * o.wz; o.y = S * o.wx + C * o.wz; } }
    return o;
  }
  /* 道を たどる。o.wx/o.wz に 進む向き、o.ap に ジャンプ */
  go(a, b, o, to, h, face) {
    if (!to) return; const D = this.wd, t = this.simT, q = this.nav[a.s]; if (!q.f || t > q.t || q.to !== to) { const n = D.at(to[0], to[1], to[2] || 0); if (!n) return; q.to = to; q.t = t + 1.5; q.g = n.i; q.f = D.flow(n.i); } const n0 = D.at(a.x, a.z, a.y); if (!n0) return; let i = n0.i, jp = 0, tx = to[0], tz = to[1]; if (q.f.nx[i] < 0 && i !== q.g) { b.go = null; q.f = null; return; }
    if (i !== q.g) { let c = i, L1 = null; for (let k = 0; k < 5 && c !== q.g; k++) { const m = q.f.nx[c]; if (m < 0) break; const N = D.N[m]; if (k === 0) { jp = q.f.jp[c]; L1 = N; } else if (jp || q.f.jp[c] || !D.clear(a.x, a.z, a.y, N.x, N.z) || Math.abs(N.y - D.N[c].y) > STEP) break; else L1 = N; c = m; if (jp) break; } if (L1) { tx = L1.x; tz = L1.z; b.nh = L1.y; } if (jp === 2) { /* とびはね台へ */ let P = null, bd = 9; for (const p of D.pads) { const d = Math.hypot(p.x - a.x, p.z - a.z); if (d < bd) { bd = d; P = p; } } if (P && a.gr) { tx = P.x; tz = P.z; } } }
    const X = tx - a.x, Z = tz - a.z, l = Math.hypot(X, Z) || 1, k = Math.min(1, l / .35); o.wx = X / l * k; o.wz = Z / l * k; if (!face) o.wy = Math.atan2(X, Z); if (face) { const C = Math.cos(a.yw), S = Math.sin(a.yw); o.x = -C * o.wx + S * o.wz; o.y = S * o.wx + C * o.wz; } if (jp === 1 && a.gr && l < 1.5 && (b.nh || 0) > a.y + STEP) o.ap = true;
    /* 動けていないときは とんでみる・行き先をかえる */ if (Math.hypot(a.x - (b.px || 0), a.z - (b.pz || 0)) > .5) { b.px = a.x; b.pz = a.z; b.pT = t; } else if (t - b.pT > .7) { if (a.gr) o.ap = true; if (t - b.pT > 1.8) { b.go = null; q.f = null; b.pT = t; b.rT = 0; } }
  }
  /* 相手から見えない 近くの場所 */
  hide(a, e) { const D = this.wd; let b = null, bd = 1e9; for (let i = 0; i < 26; i++) { const n = D.good[Math.floor(Math.random() * D.good.length)], d = Math.hypot(n.x - a.x, n.z - a.z); if (d > 11 || d < 1.5 || d > bd) continue; if (D.see([e.x, e.y + 1.4, e.z], [n.x, n.y + 1.2, n.z])) continue; bd = d; b = [n.x, n.z, n.y]; } return b; }

  packX(a) { return [(a.gr ? 1 : 0) | (a.zo ? 2 : 0) | (a.rl > 0 ? 4 : 0) | (a.fd ? 8 : 0), Math.round(a.pi * 100) / 100, a.wp, a.sn]; }
  unpackX(a, r, i) { const f = r[i]; a.gr = !!(f & 1); a.zo = !!(f & 2); a.rl = f & 4 ? .5 : 0; a.fd = !!(f & 8); a.pi = +r[i + 1] || 0; a.wp = cl(r[i + 2] | 0, 0, this.wt.length - 1); a.sn = r[i + 3] | 0; a.sv = this.W.sn[a.s]; }
  adopt(a) { a.yw = a.dir; a.mg = this.wt[a.wp].mag; a.rl = 0; a.bl = 0; a.dy = 0; a.cl = .2; if (a.sv === 0) a.sv = this.W.sn[a.s]; }
}
TW.Fps = Fps; Fps.K = { WP, HP, DEAD, SAFE, GUNT, SPD, fwd, STEP, CR };
const seg = (o, k, L0) => '<div class="seg" data-o="' + k + '">' + L0.map((t, i) => '<button data-v="' + i + '" class="' + (o[k] === String(i) ? 'on' : '') + '">' + t + '</button>').join('') + '</div>', GN = ['ひろう', 'ライフル', 'ポップコーン', 'ロング', 'マメ'];
TW.def({ id: 'fps', n: 'FPS コルクバトル', sub: 'ねらって撃って たおそう', cols: ['#ff5a3a', '#ffe08a'], orient: 'land', dur: 180, bgm: 'panic', mapd: TW.FpsMaps, mapL: 'マップ', cls: Fps, score: v => v + '人 たおした',
  opts: o => { if (!'012'.includes(o.ft) || !o.ft) o.ft = '1'; if (!'01234'.includes(o.fw) || !o.fw) o.fw = '0'; return '<span>時間</span>' + seg(o, 'ft', ['2分', '3分', '5分']) + '<span>銃</span>' + seg(o, 'fw', GN); },
  inf: o => '<em>' + (+o.sec ? o.sec + '秒' : ['2分', '3分', '5分'][+o.ft || 0]) + '</em><em>銃: ' + GN[+o.fw || 0] + '</em>', cupOpt: c => ({ ft: '0', fw: '0', sec: c && c.k === 'duel' ? 90 : 0 }), pack: o => Object.assign({ t: cl(o.ft === undefined ? 1 : +o.ft, 0, 2), w: cl(+o.fw || 0, 0, 4) }, +o.sec > 0 ? { sec: cl(+o.sec, 60, 300) } : {}),
  ctl: (t, m) => m ? [['スティック', '動く'], ['右を なぞる', '見まわす'], ['右のボタン', '撃つ・のぞく・ジャンプ・リロード']] : [['WASD', '動く'], ['マウス', '見まわす'], ['左クリック', '撃つ'], ['右クリック', 'のぞく'], ['スペース', 'ジャンプ', 'A'], ['R', 'リロード']], pad: () => ['fps', null, null] });
})();
