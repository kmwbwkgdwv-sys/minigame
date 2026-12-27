/* cod.js — スマホの中の曲を 小さくする・もどす(どの端末でも 同じように 開けるように、ぜんぶ 自前)
 *  32kHz・1024点の MDCT(急に 大きくなる所は 128点×8)。耳に 聞こえにくい所を あらく して、文脈つきの 算術符号で つめる。1分で 約 420KB(56kbps)
 *  Lib() は べつの作業場(Worker)でも 動くように、外の物を 使わない */
(function () {
'use strict';
const Lib = () => {
  const N = 1024, SN = 128, PI = Math.PI, MAX = 900;
  const LB = [0, 4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 304, 352, 416, 480, 560, 640, 736, 832, 900], SB = [0, 2, 4, 6, 8, 10, 13, 16, 20, 26, 32, 40, 50, 62, 78, 96, 112];
  /* ---- FFT を 使った MDCT ---- M=出てくる 数 */
  const mk = M => {
    const n = M / 2, lg = Math.log2(n) | 0, rev = new Uint16Array(n), wr = new Float64Array(n / 2), wi = new Float64Array(n / 2), tc = new Float64Array(n), ts = new Float64Array(n), re = new Float64Array(n), im = new Float64Array(n);
    for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < lg; b++) if (i >> b & 1) r |= 1 << lg - 1 - b; rev[i] = r; tc[i] = Math.cos(2 * PI * (i + .125) / (2 * M)); ts[i] = Math.sin(2 * PI * (i + .125) / (2 * M)); } for (let i = 0; i < n / 2; i++) { wr[i] = Math.cos(2 * PI * i / n); wi[i] = -Math.sin(2 * PI * i / n); }
    const fft = () => { for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } } for (let s = 2; s <= n; s <<= 1) { const h = s >> 1, k = n / s; for (let i = 0; i < n; i += s) for (let j = 0, w = 0; j < h; j++, w += k) { const a = i + j, b = a + h, xr = re[b] * wr[w] - im[b] * wi[w], xi = re[b] * wi[w] + im[b] * wr[w]; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; } } };
    const h = M / 2, rot = new Float64Array(M);
    /* x: 2M個(窓を かけた後) → X: M個 */
    const fwd = (x, o, X, p, st) => { for (let i = 0; i < h; i++) { rot[i] = -x[o + 3 * h - 1 - i] - x[o + 3 * h + i]; rot[h + i] = x[o + i] - x[o + M - 1 - i]; } for (let i = 0; i < n; i++) { const a = rot[2 * i], b = rot[M - 1 - 2 * i]; re[i] = a * tc[i] + b * ts[i]; im[i] = b * tc[i] - a * ts[i]; } fft(); const g = Math.sqrt(2 / M); for (let i = 0; i < n; i++) { const a = re[i] * tc[i] + im[i] * ts[i], b = im[i] * tc[i] - re[i] * ts[i]; X[p + 2 * i * st] = a * g; X[p + (M - 1 - 2 * i) * st] = -b * g; } };
    /* X: M個 → x: 2M個(窓を かける前) */
    const inv = (X, p, st, x) => { for (let i = 0; i < n; i++) { const a = X[p + 2 * i * st], b = X[p + (M - 1 - 2 * i) * st]; re[i] = a * tc[i] + b * ts[i]; im[i] = b * tc[i] - a * ts[i]; } fft(); const g = Math.sqrt(2 / M); for (let i = 0; i < n; i++) { const a = re[i] * tc[i] + im[i] * ts[i], b = im[i] * tc[i] - re[i] * ts[i]; rot[2 * i] = a * g; rot[M - 1 - 2 * i] = -b * g; } for (let i = 0; i < h; i++) { x[i] = rot[h + i]; x[M - 1 - i] = -rot[h + i]; x[3 * h - 1 - i] = -rot[i]; x[3 * h + i] = -rot[i]; } };
    return { fwd, inv };
  };
  const TL = mk(N), TS = mk(SN), wl = new Float64Array(N), ws = new Float64Array(SN); for (let i = 0; i < N; i++) wl[i] = Math.sin(PI * (i + .5) / (2 * N)); for (let i = 0; i < SN; i++) ws[i] = Math.sin(PI * (i + .5) / (2 * SN));
  const F0 = (N - SN) / 2; /* 448 */ /* 窓の 左半分・右半分(1=短い つなぎ) */ const half = (short, i) => short ? (i < F0 ? 0 : i < F0 + SN ? ws[i - F0] : 1) : wl[i];
  const buf = new Float64Array(2 * N), sb = new Float64Array(2 * SN), out = new Float64Array(2 * N), so = new Float64Array(2 * SN);
  /* 種類 0=長い 1=短くなる手前 2=短い×8 3=もどる所 */ const ana = (x, o, ty, X) => { if (ty !== 2) { for (let i = 0; i < N; i++) { buf[i] = (x[o + i] || 0) * half(ty === 3, i); buf[2 * N - 1 - i] = (x[o + 2 * N - 1 - i] || 0) * half(ty === 1, i); } TL.fwd(buf, 0, X, 0, 1); } else for (let k = 0; k < 8; k++) { const q = o + F0 + k * SN; for (let i = 0; i < SN; i++) { sb[i] = (x[q + i] || 0) * ws[i]; sb[2 * SN - 1 - i] = (x[q + 2 * SN - 1 - i] || 0) * ws[i]; } TS.fwd(sb, 0, X, k, 8); } };
  const syn = (X, ty, y, o) => { if (ty !== 2) { TL.inv(X, 0, 1, out); for (let i = 0; i < N; i++) { y[o + i] += out[i] * half(ty === 3, i); y[o + 2 * N - 1 - i] += out[2 * N - 1 - i] * half(ty === 1, i); } } else for (let k = 0; k < 8; k++) { TS.inv(X, k, 8, so); const q = o + F0 + k * SN; for (let i = 0; i < SN; i++) { y[q + i] += so[i] * ws[i]; y[q + 2 * SN - 1 - i] += so[2 * SN - 1 - i] * ws[i]; } } };
  /* ---- 算術符号(0か1を、出やすさを 学びながら つめる) ---- */
  class Enc { constructor() { this.o = []; this.lo = 0; this.r = 4294967295; this.c = 0; this.n = 1; this.b = 0; }
    sh() { if (this.lo < 4278190080 || this.lo > 4294967295) { const cy = this.lo > 4294967295 ? 1 : 0; let t = this.c; do { this.o.push(t + cy & 255); t = 255; } while (--this.n); this.c = Math.floor(this.lo / 16777216) & 255; } this.n++; this.lo = (this.lo % 16777216) * 256; }
    bit(P, i, v) { const p = P[i], b = (this.r >>> 12) * p; if (v) { this.lo += b; this.r = this.r - b >>> 0; P[i] = p - (p >> 5); } else { this.r = b; P[i] = p + (4096 - p >> 5); } while (this.r < 16777216) { this.r = this.r * 256 >>> 0; this.sh(); } }
    raw(v, n) { for (let k = n - 1; k >= 0; k--) { this.r = this.r >>> 1; if (v >> k & 1) this.lo += this.r; while (this.r < 16777216) { this.r = this.r * 256 >>> 0; this.sh(); } } } end() { for (let i = 0; i < 5; i++) this.sh(); return Uint8Array.from(this.o.slice(1)); } }
  class Dec { constructor(b, p) { this.b = b; this.p = p; this.r = 4294967295; this.c = 0; for (let i = 0; i < 4; i++) this.c = (this.c * 256 + (b[this.p++] || 0)) >>> 0; }
    bit(P, i) { const p = P[i], b = (this.r >>> 12) * p; let v; if (this.c < b) { this.r = b; P[i] = p + (4096 - p >> 5); v = 0; } else { this.c = this.c - b >>> 0; this.r = this.r - b >>> 0; P[i] = p - (p >> 5); v = 1; } while (this.r < 16777216) { this.r = this.r * 256 >>> 0; this.c = (this.c * 256 + (this.b[this.p++] || 0)) >>> 0; } return v; }
    raw(n) { let v = 0; for (let k = 0; k < n; k++) { this.r = this.r >>> 1; let b = 0; if (this.c >= this.r) { this.c = this.c - this.r >>> 0; b = 1; } v = v << 1 | b; while (this.r < 16777216) { this.r = this.r * 256 >>> 0; this.c = (this.c * 256 + (this.b[this.p++] || 0)) >>> 0; } } return v; } }
  const NC = 13, NU = 14; const model = () => ({ ty: new Uint16Array(16).fill(2048), ms: new Uint16Array(2).fill(2048), z: new Uint16Array(64 * 4).fill(2048), sf: new Uint16Array(3 * 24).fill(2048), nf: new Uint16Array(3 * 24).fill(2048), m: new Uint16Array(2 * 3 * NC * (NU + 2)).fill(2048) });
  /* 数字(プラスとマイナス)を 0・±1・±2…の 順に */ const eS = (E, P, o, v) => { const c = Math.min(2, o); let k = c * 24; if (!v) { E.bit(P, k, 0); return; } E.bit(P, k, 1); E.bit(P, k + 1, v < 0 ? 1 : 0); let a = Math.abs(v) - 1, i = 2; while (a > 0) { E.bit(P, k + i, 1); a--; if (i < 23) i++; } E.bit(P, k + i, 0); }, dS = (D, P, o) => { const k = Math.min(2, o) * 24; if (!D.bit(P, k)) return 0; const s = D.bit(P, k + 1); let a = 1, i = 2; while (D.bit(P, k + i)) { a++; if (i < 23) i++; if (a > 200) break; } return s ? -a : a; };
  /* まわりの 大きさ → 文脈 */ const cx = t => t < 9 ? t : t < 12 ? 9 : t < 17 ? 10 : t < 27 ? 11 : 12;
  const zone = (i, sh) => sh ? (i < 64 ? 0 : i < 256 ? 1 : 2) : i < 48 ? 0 : i < 224 ? 1 : 2;
  /* 1フレームの 中身を 読み書き する 共通の 道すじ。W={bit,raw} */
  const flow = (E, D, M, ch, sh, S, Q, PQ) => { /* S: 帯ごとの {q:段(1.5dB) か null, n:ざわめきの段} */
    const B = sh ? SB : LB, nb = B.length - 1, mul = sh ? 8 : 1; let ps = S.p, pn = S.pn, pz = 1, dc = 0, dn = 0; const mo = ch * 3 * NC * (NU + 2), P = M.m; Q.fill(0);
    for (let b = 0; b < nb; b++) {
      const zc = b * 4 + pz * 2 + (S.lz[b] ? 1 : 0); let nz; if (E) { nz = S.q[b] === null ? 0 : 1; E.bit(M.z, zc, nz); } else nz = D.bit(M.z, zc); pz = nz; S.lz[b] = nz;
      if (!nz) { let d; if (E) { d = S.n[b] - pn; eS(E, M.nf, dn, d); } else { d = dS(D, M.nf, dn); S.n[b] = pn + d; S.q[b] = null; } pn = S.n[b]; dn = Math.abs(d); continue; }
      let d; if (E) { d = S.q[b] - ps; eS(E, M.sf, dc, d); } else { d = dS(D, M.sf, dc); S.q[b] = ps + d; } ps = S.q[b]; dc = Math.abs(d);
      for (let i = B[b] * mul; i < B[b + 1] * mul; i++) {
        const a = sh ? (i >= 8 ? Math.abs(Q[i - 8]) : 0) : i ? Math.abs(Q[i - 1]) : 0, a2 = sh ? (i % 8 ? Math.abs(Q[i - 1]) : 0) : i > 1 ? Math.abs(Q[i - 2]) : 0, pr = PQ ? 2 * PQ[i] + (i ? PQ[i - 1] : 0) + PQ[i + 1] : -1, t = pr < 0 ? 2 * a + 2 * a2 : 2 * a + a2 + (pr + 1 >> 1), o = mo + (zone(i, sh) * NC + cx(t)) * (NU + 2); let v = 0;
        if (E) { const w = Q0[i], m = Math.abs(w); let k = 0; while (k < NU && k < m) { E.bit(P, o + k, 1); k++; } if (k < NU) E.bit(P, o + k, 0); else { let r = m - NU + 1, l = 31 - Math.clz32(r); for (let z = 0; z < l; z++) E.raw(1, 1); E.raw(0, 1); if (l) E.raw(r - (1 << l), l); } if (m) E.raw(w < 0 ? 1 : 0, 1); v = w; }
        else { let k = 0; while (k < NU && D.bit(P, o + k)) k++; if (k === NU) { let l = 0; while (D.raw(1) && l < 20) l++; k += (l ? (1 << l) + D.raw(l) : 1) - 1; } v = k && D.raw(1) ? -k : k; } Q[i] = v;
      }
    } S.p = ps; S.pn = pn; };
  let Q0 = null; const nst = () => ({ q: new Array(32).fill(null), n: new Int16Array(32), lz: new Uint8Array(32), p: -40, pn: -30 });
  const stp = k => Math.pow(2, k / 4), mag = Q => { const o = new Int32Array(N + 1); for (let i = 0; i < N; i++) o[i] = Math.abs(Q[i]); return o; };
  /* ---- 小さくする ---- L,R: 32kHz の 音、kbps */
  const enc = (L, R, kbps = 56, pg) => {
    const st = R && R !== L ? 2 : 1, len = L.length, nf = Math.ceil(len / N) + 1, src = st === 2 ? [L, R] : [L]; /* 前に 1フレームぶんの 0 を おく */
    const pad = src.map(s => { const x = new Float32Array((nf + 2) * N); x.set(s, N); return x; });
    /* 急に 大きくなる所を さがす */ const tr = new Uint8Array(nf + 1), hp = new Float64Array((nf + 2) * 8); { let y = 0; for (let i = 0; i < hp.length; i++) { let e = 0; for (let j = 0; j < SN; j++) { let v = 0; for (const x of pad) v += x[i * SN + j]; const d = v - y; y = v; e += d * d; } hp[i] = e; } for (let f = 0; f < nf; f++) { let m = 1e-7; const s = f * 8 + 4; for (let j = Math.max(0, s - 8); j < s; j++) m += hp[j] / 8; for (let j = 0; j < 8; j++) { const e = hp[s + j] || 0; if (e > m * 9 && e > 2e-4) { tr[f] = 1; break; } m = m * .8 + e * .2; } } }
    const ty = new Uint8Array(nf); for (let f = 0; f < nf; f++) ty[f] = tr[f] ? 2 : 0; for (let f = 0; f < nf; f++) if (ty[f] !== 2) { const a = f && ty[f - 1] === 2, b = f < nf - 1 && tr[f + 1]; ty[f] = a && b ? 2 : b ? 1 : a ? 3 : 0; }
    const X = [new Float64Array(N), new Float64Array(N)], Q = [new Int32Array(N + 1), new Int32Array(N + 1)], q0 = [new Int32Array(N), new Int32Array(N)];
    const run = (gq, from, to, pgf) => { const E = new Enc(), M = model(), S = [nst(), nst()]; let PQ = [null, null], ls = -1; for (let f = from; f < to; f++) {
      const t = ty[f], sh = t === 2; for (let c = 0; c < st; c++) ana(pad[c], f * N, t, X[c]); E.bit(M.ty, (f > from ? ty[f - 1] : 0) * 4, t > 1 ? 1 : 0); E.bit(M.ty, (f > from ? ty[f - 1] : 0) * 4 + 1 + (t > 1 ? 1 : 0), t & 1);
      let ms = 0; if (st === 2) { let el = 0, er = 0, em = 0, es = 0; for (let i = 0; i < 400; i++) { const l = X[0][i], r = X[1][i]; el += l * l; er += r * r; em += (l + r) ** 2 / 2; es += (l - r) ** 2 / 2; } ms = Math.min(em, es) < Math.min(el, er) ? 1 : 0; E.bit(M.ms, 0, ms); if (ms) for (let i = 0; i < N; i++) { const l = X[0][i], r = X[1][i]; X[0][i] = (l + r) * Math.SQRT1_2; X[1][i] = (l - r) * Math.SQRT1_2; } }
      const B = sh ? SB : LB, nb = B.length - 1, mul = sh ? 8 : 1; const EN = []; for (let c = 0; c < st; c++) { const e = []; for (let b = 0; b < nb; b++) { let s = 1e-12, g = 0; const n = (B[b + 1] - B[b]) * mul; for (let i = B[b] * mul; i < B[b + 1] * mul; i++) { const v = X[c][i] * X[c][i] + 1e-13; s += v; g += Math.log(v); } e.push([s / n, Math.exp(g / n) / (s / n)]); } EN.push(e); }
      const TM = []; for (let c = 0; c < st; c++) { const s = S[c], e = EN[c]; let pt = 0; for (let b = 0; b < nb; b++) {
        const hz = (B[b] + B[b + 1]) / 2 * (sh ? 125 : 15.625), tone = Math.max(0, Math.min(1, -Math.log10(e[b][1] + 1e-9) / 1.7 - .1)), sn = (hz < 300 ? 19 : hz < 800 ? 16.5 : hz < 2000 ? 13.5 : hz < 3500 ? 10.5 : hz < 5500 ? 6.5 : hz < 8000 ? 3 : 0) + tone * (hz < 1000 ? 5 : hz < 5000 ? 7 : 5) - (sh ? 1.5 : 0); let th = e[b][0] * Math.pow(10, -sn / 10); const sp = b ? pt * (hz < 1000 ? .06 : .16) : 0; if (sp > th) th = sp; if (b < nb - 1) th = Math.max(th, e[b + 1][0] * .003); pt = e[b][0]; /* 差の音の 雑音は まんなかの音の 雑音と おなじ大きさまで ゆるせる */ if (c === 0) TM.push(th); else th = Math.max(th, TM[b] * (ms ? .8 : .3)); th = Math.max(th * gq, 2.2e-10 * (hz > 9000 ? 40 : 6));
        const sf = Math.max(-72, Math.min(24, Math.round(4 * Math.log2(Math.sqrt(th * 12))))), D = stp(sf); let nz = 0; for (let i = B[b] * mul; i < B[b + 1] * mul; i++) { const a = Math.abs(X[c][i]) / D, k = a + (b < 12 ? .44 : .4) | 0; q0[c][i] = X[c][i] < 0 ? -k : k; if (k) nz++; } if (nz) { s.q[b] = sf; s.n[b] = 0; } else { s.q[b] = null; s.n[b] = Math.max(-60, Math.round(2 * Math.log2(Math.sqrt(e[b][0])) )); } } Q0 = q0[c]; flow(E, null, M, c, sh, s, Q[c], !sh && ls === 0 ? PQ[c] : null); PQ[c] = mag(Q[c]); }
      ls = sh ? 1 : 0; if (pgf && !(f & 63)) pgf(f / nf); } return E.end(); };
    /* ちょうどよい 大きさになる あらさを さがす(曲の ところどころで ためす) */ const goal = kbps * 1000 / 8 * N / 32000; let lo = -3, hi = 7; const W = []; const k = Math.max(1, Math.min(6, nf / 90 | 0)), w = Math.min(nf, 44); for (let i = 0; i < k; i++) W.push(Math.floor((nf - w) * (i + .5) / k)); for (let it = 0; it < 7; it++) { const m = (lo + hi) / 2; let b = 0; for (const s of W) b += run(Math.pow(2, m), s, s + w).length - 40; if (b / (k * w) > goal) lo = m; else hi = m; if (pg) pg(.3 * (it + 1) / 7); }
    const z = run(Math.pow(2, Math.max(-2.5, hi)), 0, nf, pg ? v => pg(.3 + v * .7) : null), o = new Uint8Array(16 + z.length), d = new DataView(o.buffer); d.setUint32(0, 0x54574131); d.setUint8(4, st); d.setUint32(8, len); d.setUint16(12, nf); o.set(z, 16); return o;
  };
  /* ---- もどす ---- */
  const dec = (z, pg) => {
    const d = new DataView(z.buffer, z.byteOffset, z.byteLength); if (d.getUint32(0) !== 0x54574131) throw new Error('codec'); const st = d.getUint8(4) === 2 ? 2 : 1, len = d.getUint32(8), nf = d.getUint16(12); if (len > 32000 * 400 || nf !== Math.ceil(len / N) + 1) throw new Error('codec'); const D = new Dec(z, 16), M = model(), S = [nst(), nst()], X = [new Float64Array(N), new Float64Array(N)], Q = [new Int32Array(N + 1), new Int32Array(N + 1)], y = [new Float32Array((nf + 2) * N), st === 2 ? new Float32Array((nf + 2) * N) : null]; let PQ = [null, null], ls = -1, pt = 0, rs = 12345;
    for (let f = 0; f < nf; f++) {
      const a = D.bit(M.ty, pt * 4), t = a << 1 | D.bit(M.ty, pt * 4 + 1 + a), sh = t === 2, ms = st === 2 ? D.bit(M.ms, 0) : 0; pt = t; const B = sh ? SB : LB, nb = B.length - 1, mul = sh ? 8 : 1;
      for (let c = 0; c < st; c++) { const s = S[c]; flow(null, D, M, c, sh, s, Q[c], !sh && ls === 0 ? PQ[c] : null); PQ[c] = mag(Q[c]); const x = X[c]; x.fill(0); for (let b = 0; b < nb; b++) { if (s.q[b] === null) { const g = Math.pow(2, s.n[b] / 2) * (b < nb * .4 ? .35 : .62); if (g > 3e-6) for (let i = B[b] * mul; i < B[b + 1] * mul; i++) { rs = (rs * 1103515245 + 12345) & 2147483647; x[i] = (rs / 1073741824 - 1) * 1.7 * g; } continue; } const g = stp(s.q[b]); for (let i = B[b] * mul; i < B[b + 1] * mul; i++) { const v = Q[c][i]; if (v) x[i] = (v > 0 ? v - .02 : v + .02) * g; else if (b > 7) { rs = (rs * 1103515245 + 12345) & 2147483647; x[i] = (rs / 1073741824 - 1) * (sh ? .2 : .3) * g; } } } }
      if (ms) for (let i = 0; i < N; i++) { const m = X[0][i], s = X[1][i]; X[0][i] = (m + s) * Math.SQRT1_2; X[1][i] = (m - s) * Math.SQRT1_2; } for (let c = 0; c < st; c++) syn(X[c], t, y[c], f * N); ls = sh ? 1 : 0; if (pg && !(f & 127)) pg(f / nf);
    }
    const cut = v => { const o = v.slice(N, N + len); for (let i = 0; i < o.length; i++) o[i] = Math.max(-1, Math.min(1, o[i])); return o; }, l = cut(y[0]); return { L: l, R: st === 2 ? cut(y[1]) : l, sr: 32000 };
  };
  return { enc, dec, _: { ana, syn, N } };
};
if (typeof window !== 'undefined') window.TW.OCod = { Lib }; if (typeof module !== 'undefined') module.exports = Lib; void 0;
})();
