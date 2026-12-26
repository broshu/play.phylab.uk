// The endless stairs: something to look at, and to play with, while a level loads.
// Fourteen steps that only go up and still close into a ring (after Lionel and Roger Penrose). It works from one side only: turn them, and the trick shows.
//
// This one file runs in three places. The page starts it and passes on the pointer. A worker draws, so the picture keeps moving however busy the page is
// with building the level. An audio worklet rings the bells. On the page: stairs.set(0…1) says how far loading has come, stairs.end() that it is done.
(() => {
'use strict';
const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mod = (a, n) => ((a % n) + n) % n;

// ———————————— The bells ————————————
if (typeof registerProcessor === 'function') {
  // Every bell sounds in all octaves at once, loudest in the middle. A scale of such bells can rise for ever, like the stairs (Roger Shepard, 1964)
  registerProcessor('bells', class extends AudioWorkletProcessor {
    constructor() { super(); this.v = []; this.g = 0; this.to = 1; this.b = [new Float32Array(Math.round(sampleRate * .341)), new Float32Array(Math.round(sampleRate * .457))]; this.i = [0, 0]; this.lp = [0, 0];
      this.port.onmessage = e => { if (e.data.port) e.data.port.onmessage = m => this.ring(...m.data); if (e.data.off) this.to = 0; }; }
    ring(n, vol, pan) { for (let o = 0; o < 8; o++) { const f = 55 * 2 ** (o + n / 12), x = Math.log2(f / 392) / 1.15, a = vol * Math.exp(-x * x); if (a < .002 || f > 9000) continue; const s = .62 * Math.sqrt(220 / f) + .10; this.v.push({ p: 0, w: TAU * f / sampleRate, a, e: 0, d: Math.exp(-1 / (sampleRate * s)), l: Math.sqrt(.5 - pan * .32), r: Math.sqrt(.5 + pan * .32) }); } if (this.v.length > 160) this.v.splice(0, this.v.length - 160); }
    process(_, [[L, R]]) { if (!R) R = L; const n = L.length; for (const q of this.v) for (let i = 0; i < n; i++) { q.e += (1 - q.e) * .012; const s = Math.sin(q.p) * q.a * q.e; q.p += q.w; q.a *= q.d; L[i] += s * q.l; if (R !== L) R[i] += s * q.r; } this.v = this.v.filter(q => q.a > 2e-5);
      for (let i = 0; i < n; i++) { const [a, b] = this.b, x = a[this.i[0]], y = b[this.i[1]]; this.lp[0] += (x - this.lp[0]) * .28; this.lp[1] += (y - this.lp[1]) * .28; a[this.i[0]] = L[i] * .5 + this.lp[1] * .42; b[this.i[1]] = R[i] * .5 + this.lp[0] * .42; this.i[0] = (this.i[0] + 1) % a.length; this.i[1] = (this.i[1] + 1) % b.length; this.g += (this.to - this.g) * (this.to ? .00006 : .00012); L[i] = Math.tanh((L[i] + x * .5) * this.g); if (R !== L) R[i] = Math.tanh((R[i] + y * .5) * this.g); } return true; }
  }); return;
}

// ———————————— The picture ————————————
const N = 14, EL0 = 36 * PI / 180, K = 3, RISE = K * Math.SQRT2 * Math.tan(EL0) / N, FLOOR = -2.2;
const PLAN = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [5, 1], [5, 2], [5, 3], [5, 4], [5, 5], [4, 5], [3, 5], [3, 4]];
const LOOK = {
  1: { top: '#fff4df', top2: '#ffecce', px: ['#f3a78c', '#e58f86', '#c9a9d6'], pz: ['#ffd9ab', '#f8c39c', '#d9d3ee'], trim: '#fffaf0', win: '#a4536c', win2: '#cf8a86', inlay: '#f3d3ac', beat: 60 / 88 / 2, scale: [-2, 0, 2, 5, 7] },
  2: { top: '#fff1f3', top2: '#ffe3ea', px: ['#c78cf0', '#a97fe6', '#a9aef0'], pz: ['#ffc4d8', '#f9a9cf', '#d8c8f4'], trim: '#fffaf5', win: '#6a3fb0', win2: '#c77bb8', inlay: '#f5cbd9', beat: 60 / 96 / 2, scale: [5, 7, 9, 12, 14] } };
const GOLD = ['#ffe28a', '#ffb62e', '#f28f16'], NAVY = '#1c3157', COATS = ['#ffc02e', '#ff7f66', '#4fb8ff', '#6fd3a2', '#b79bff', '#ff9cc4', '#fff0cf'];
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mixc = (a, b, t) => { a = hex(a); b = hex(b); return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t)))})`; };

function Picture(canvas, level) {
  const g = canvas.getContext('2d'), L = LOOK[level]; let W = 1, H = 1, D = 1, S = 60, ox = 0, oy = 0;
  const cam = { a: 0, va: 0, e: 0, ve: 0, da: 0, de: 0, held: false, used: false }; let sf, cf, se, ce, dir, t = 0, last = 0, beat = 0, bf = 0, real = 0, shown = 0, over = 0, hover = -1, hint = 0, ring = null, still = false;
  // the view: right, up and towards the viewer
  const view = () => { const f = PI / 4 + cam.a, e = EL0 + cam.e; sf = Math.sin(f); cf = Math.cos(f); se = Math.sin(e); ce = Math.cos(e); dir = [ce * sf, se, ce * cf]; };
  const MID = [3.571, 1.45, 2.071], X = (x, z) => ox + S * ((x - MID[0]) * cf - (z - MID[2]) * sf), Y = (x, y, z) => oy - S * ((y - MID[1]) * ce - ((x - MID[0]) * sf + (z - MID[2]) * cf) * se), at = (x, y, z) => [X(x, z), Y(x, y, z)];
  const steps = PLAN.map(([x, z], i) => ({ i, x, z, y: i * RISE, dip: 0, vd: 0, lit: 0, pop: 0 })), open = () => Math.abs(cam.a) > .03 || Math.abs(cam.e) > .03;
  // where step i is, going on round the ring: after the last one the first, higher by as much as one cannot see
  const spot = i => { const n = Math.floor(i / N), s = steps[mod(i, N)]; return [s.x + n * K, s.y - s.dip + n * N * RISE, s.z + n * K]; };
  const heading = i => { const a = PLAN[mod(i, N)], b = mod(i, N) === N - 1 ? [3, 3] : PLAN[mod(i, N) + 1]; return [b[0] - a[0], b[1] - a[1]]; };

  // —— Shapes ——
  const face = (p, e, v, c, w) => { // a side: p top corner, e along its edge, v down to the ground, colours from top to bottom
    let nx = -e[1], ny = e[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; let k = nx * v[0] + ny * v[1]; if (k < 0) { nx = -nx; ny = -ny; k = -k; } const q = g.createLinearGradient(p[0], p[1], p[0] + nx * k, p[1] + ny * k); c.forEach((x, i) => q.addColorStop(w[i], x)); g.fillStyle = g.strokeStyle = q; g.lineWidth = .8 * D; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + e[0], p[1] + e[1]); g.lineTo(p[0] + e[0] + v[0], p[1] + e[1] + v[1]); g.lineTo(p[0] + v[0], p[1] + v[1]); g.closePath(); g.fill(); g.stroke(); };
  const plane = (p, e, v, f) => { g.save(); g.transform(e[0], e[1], v[0], v[1], p[0], p[1]); f(); g.restore(); };
  const arch = (x, y, w, h) => { g.beginPath(); g.moveTo(x - w / 2, y + h); g.lineTo(x - w / 2, y + w / 2); g.arc(x, y + w / 2, w / 2, PI, 0); g.lineTo(x + w / 2, y + h); g.closePath(); };
  function block(s) {
    const y = s.y - s.dip, a = .5, P = (i, j) => at(s.x + i * a, y, s.z + j * a), down = [0, S * ce * (y - FLOOR)], one = [0, S * ce];
    const sides = [[dir[0] > 0, dir[0] > 0 ? [1, 1] : [-1, -1], dir[0] > 0 ? [1, -1] : [-1, 1], dir[0] > 0 ? L.px : L.pz, 'x', dir[0] > 0 ? 1 : -1], [dir[2] > 0, dir[2] > 0 ? [-1, 1] : [1, -1], dir[2] > 0 ? [1, 1] : [-1, -1], dir[2] > 0 ? L.pz : L.px, 'z', dir[2] > 0 ? 1 : -1]];
    for (const [, A, B, c, ax, sg] of sides) { const p = P(...A), q = P(...B), e = [q[0] - p[0], q[1] - p[1]]; if (Math.abs(e[0]) < .4) continue; face(p, e, down, [c[0], c[1], c[2]], [0, clamp(1.5 / (y - FLOOR), .2, .6), 1]);
      const nb = steps.some(o => o !== s && (ax === 'x' ? o.x === s.x + sg && o.z === s.z : o.z === s.z + sg && o.x === s.x)); plane(p, e, one, () => { g.fillStyle = '#8a3d5a22'; g.fillRect(0, .10, 1, .05); g.fillStyle = L.trim; g.fillRect(0, 0, 1, .10); if (!nb) { const o = s.i % 2 ? 1.02 : .56; for (const k of [0, 1]) { const v = o + k * 1.05; if (v + .5 > y - FLOOR - .8) break; arch(.5, v - .03, .34, .53); g.fillStyle = L.trim; g.globalAlpha = .85; g.fill(); g.globalAlpha = 1; arch(.5, v + .01, .25, .47); const q = g.createLinearGradient(0, v, 0, v + .5); q.addColorStop(0, L.win); q.addColorStop(1, L.win2); g.fillStyle = q; g.fill(); } } }); }
    const p = P(-1, -1), e = P(1, -1), v = P(-1, 1), E = [e[0] - p[0], e[1] - p[1]], V = [v[0] - p[0], v[1] - p[1]]; face(p, E, V, [s.i % 2 ? L.top : L.top2, s.i % 2 ? L.top2 : L.top], [0, 1]);
    plane(p, E, V, () => { if (hover === s.i) { g.fillStyle = '#ffffff99'; g.fillRect(0, 0, 1, 1); } const [hx, hz] = heading(s.i); g.translate(.5, .5); g.rotate(Math.atan2(hz, hx)); const chev = k => { g.beginPath(); g.moveTo(-.20 * k, -.27 * k); g.lineTo(.03 * k, -.27 * k); g.lineTo(.26 * k, 0); g.lineTo(.03 * k, .27 * k); g.lineTo(-.20 * k, .27 * k); g.lineTo(.03 * k, 0); g.closePath(); }; chev(1.12); g.fillStyle = L.inlay; g.fill(); if (s.lit > 0) { const q = g.createLinearGradient(-.25, 0, .3, 0); GOLD.forEach((c, i) => q.addColorStop(i / 2, c)); g.save(); g.beginPath(); g.rect(-.4, -.5, .8 * s.lit, 1); g.clip(); chev(1.12); g.fillStyle = q; g.fill(); g.restore(); } });
    if (s.pop > 0) { const c = at(s.x, y + .05, s.z), r = S * (.5 + (1 - s.pop) * .7), q = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); q.addColorStop(0, `rgba(255,226,130,${.8 * s.pop})`); q.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = q; g.fillRect(c[0] - r, c[1] - r, 2 * r, 2 * r); }
  }
  // round towers: rings from bottom to top [radius, height], each with its colour (light, dark)
  function round(x, z, R) { const c = X(x, z); for (let i = 0; i < R.length - 1; i++) { const [r0, y0, a, b] = R[i], [r1, y1] = R[i + 1]; if (!a) continue; const A = Y(x, y0, z), B = Y(x, y1, z), q = g.createLinearGradient(c - Math.max(r0, r1) * S, 0, c + Math.max(r0, r1) * S, 0); q.addColorStop(0, b); q.addColorStop(.3, a); q.addColorStop(.55, a); q.addColorStop(1, b); g.fillStyle = q; g.beginPath(); g.ellipse(c, A, r0 * S, r0 * S * se, 0, 0, PI); g.lineTo(c - r1 * S, B); g.ellipse(c, B, r1 * S, Math.max(.01, r1 * S * se), 0, PI, TAU); g.closePath(); g.fill(); } }
  const disc = (x, y, z, r, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(X(x, z), Y(x, y, z), r * S, r * S * se, 0, 0, TAU); g.fill(); };
  const TW = [4, 3.55];
  function lighthouse() {
    const [x, z] = TW, r = y => lerp(.43, .27, clamp((y + 1) / 5.6)), B = [-1.5, .2, 1.3, 2.15, 2.85, 3.5, 4.1, 4.6], C = B.slice(0, -1).map((y, i) => [r(y), y, ...(i % 2 ? ['#ff7a5e', '#cf4a48'] : ['#fffaf0', '#dccfd8'])]); round(x, z, [...C, [r(4.6), 4.6]]);
    const w = (y, a) => { const f = PI / 4 + cam.a, q = a - f, k = Math.cos(q); if (k < .15) return; const cx = X(x, z) + Math.sin(q) * r(y) * S, cy = Y(x, y, z) + k * r(y) * S * se; g.save(); g.translate(cx, cy); g.scale(S * k, S * ce); arch(0, 0, .15, .26); g.fillStyle = '#5b4a7a'; g.fill(); g.restore(); }; w(3.42, .95); w(2.62, .2); w(4.36, .5); w(4.36, 2.7); w(3.42, 3.6);
    round(x, z, [[.30, 4.6, '#fffaf0', '#d8ccd6'], [.44, 4.72, '#fffaf0', '#d8ccd6'], [.44, 4.79]]); disc(x, 4.79, z, .44, '#fffdf6'); const on = sm(0, .5, over), glow = .25 + .75 * on;
    round(x, z, [[.21, 4.79, mixc('#bfe6f2', '#fff2b0', glow), mixc('#8fc3da', '#ffc64a', glow)], [.21, 5.16]]); g.strokeStyle = '#2a6f86'; g.lineWidth = .022 * S; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + cam.a, s = Math.sin(a), c = Math.cos(a); if (c > 0) { g.beginPath(); g.moveTo(X(x, z) + s * .21 * S, Y(x, 4.79, z) + c * .21 * S * se); g.lineTo(X(x, z) + s * .21 * S, Y(x, 5.16, z) + c * .21 * S * se); g.stroke(); } }
    g.strokeStyle = '#2a6f86'; g.lineWidth = .02 * S; g.beginPath(); g.ellipse(X(x, z), Y(x, 4.95, z), .42 * S, .42 * S * se, 0, 0, PI); g.stroke(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + cam.a, s = Math.sin(a), c = Math.cos(a); if (c > -.1) { g.beginPath(); g.moveTo(X(x, z) + s * .42 * S, Y(x, 4.79, z) + c * .42 * S * se); g.lineTo(X(x, z) + s * .42 * S, Y(x, 4.95, z) + c * .42 * S * se); g.stroke(); } }
    round(x, z, [[.29, 5.16, '#2f9a9a', '#1d6676'], [.03, 5.58]]); g.fillStyle = GOLD[1]; g.beginPath(); g.arc(X(x, z), Y(x, 5.63, z), .055 * S, 0, TAU); g.fill();
  }
  const lamp = () => [X(...TW), Y(TW[0], 4.98, TW[1])];
  function beams() { // the light goes on when everything is ready
    const k = sm(.05, .6, over), [x, y] = lamp(); const h = g.createRadialGradient(x, y, 0, x, y, S * (1 + 1.6 * k)); h.addColorStop(0, `rgba(255,244,190,${.35 + .6 * k})`); h.addColorStop(.3, `rgba(255,226,140,${.12 + .35 * k})`); h.addColorStop(1, 'rgba(255,220,130,0)'); g.fillStyle = h; g.beginPath(); g.arc(x, y, S * (1 + 1.6 * k), 0, TAU); g.fill(); if (!k) return;
    for (const s of [0, PI]) { const a = over * 1.5 + s - .5, c = Math.cos(a), l = S * 11 * k, x1 = x + c * l, y1 = y + Math.sin(a) * l * .22, w = S * (1.25 + .8 * Math.sin(a)); const q = g.createLinearGradient(x, y, x1, y1); q.addColorStop(0, 'rgba(255,248,214,.85)'); q.addColorStop(.35, 'rgba(255,246,206,.34)'); q.addColorStop(1, 'rgba(255,246,206,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x, y - .06 * S); g.lineTo(x1, y1 - w); g.lineTo(x1, y1 + w); g.lineTo(x, y + .06 * S); g.fill(); }
  }
  function sunTower() {
    const [x, z] = TW; round(x, z, [[.42, -1.5, '#fff3f0', '#d9c0dc'], [.36, 1.6, '#fff3f0', '#d9c0dc'], [.34, 3.0, GOLD[0], GOLD[2]], [.34, 3.08, '#fff3f0', '#d9c0dc'], [.31, 3.62, '#9a5cf0', '#6b34c4'], [.40, 3.74, '#9a5cf0', '#6b34c4'], [.40, 3.84]]); disc(x, 3.84, z, .40, '#b78bff');
    const c = X(x, z), y = Y(x, 4.72, z), r = .60 * S, k = sm(0, .7, over), f = shown; const h = g.createRadialGradient(c, y, r * .4, c, y, r * (1.9 + 2.2 * k)); h.addColorStop(0, `rgba(255,214,110,${.25 * f + .7 * k})`); h.addColorStop(1, 'rgba(255,196,90,0)'); g.fillStyle = h; g.beginPath(); g.arc(c, y, r * (1.9 + 2.2 * k), 0, TAU); g.fill();
    const hoop = (a, b) => { g.lineWidth = .17 * S; g.strokeStyle = '#e08a1a'; g.beginPath(); g.ellipse(c, y + .012 * S, r * 1.42, r * 1.42 * se * .62, 0, a, b); g.stroke(); g.lineWidth = .10 * S; g.strokeStyle = '#ffc64a'; g.beginPath(); g.ellipse(c, y - .012 * S, r * 1.42, r * 1.42 * se * .62, 0, a, b); g.stroke(); g.lineWidth = .03 * S; g.strokeStyle = '#fff0b8'; g.beginPath(); g.ellipse(c, y - .035 * S, r * 1.42, r * 1.42 * se * .62, 0, a, b); g.stroke(); };
    g.fillStyle = GOLD[1]; g.fillRect(c - .035 * S, Y(x, 3.84, z), .07 * S, y - Y(x, 3.84, z)); hoop(PI, TAU); g.save(); g.beginPath(); g.arc(c, y, r, 0, TAU); g.clip(); const u = g.createRadialGradient(c - r * .3, y - r * .4, r * .1, c, y, r * 1.1); u.addColorStop(0, '#ffffff'); u.addColorStop(.6, '#ffe6ee'); u.addColorStop(1, '#e9bfe0'); g.fillStyle = u; g.fillRect(c - r, y - r, 2 * r, 2 * r); const q = g.createLinearGradient(0, y - r, 0, y + r); q.addColorStop(0, '#fff0a8'); q.addColorStop(.5, '#ffc23a'); q.addColorStop(1, '#ff9430'); g.fillStyle = q; g.beginPath(); const lv = y + r - 2 * r * f; g.moveTo(c - r, y + r); for (let i = 0; i <= 24; i++) { const a = i / 24; g.lineTo(c - r + 2 * r * a, lv + Math.sin(a * 9 + t * 3.2) * r * .045 * (1 - f)); } g.lineTo(c + r, y + r); g.fill(); g.fillStyle = '#ffffff55'; g.beginPath(); g.ellipse(c - r * .34, y - r * .42, r * .26, r * .15, -.6, 0, TAU); g.fill(); g.restore(); hoop(0, PI);
    if (k) { g.save(); g.translate(c, y); g.fillStyle = `rgba(255,214,110,${.85 * k})`; for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.beginPath(); const a = r * (1.75 + .1 * Math.sin(t * 4 + i)), b = a + r * (.5 + .22 * (i % 2)) * k; g.moveTo(-r * .07, -a); g.lineTo(0, -b); g.lineTo(r * .07, -a); g.fill(); } g.restore(); }
  }
  const cone = (c, x, y, r) => { const q = g.createRadialGradient(x - r * .35, y - r * .5, r * .05, x, y, r * 1.35); q.addColorStop(0, mixc(c, '#ffffff', .62)); q.addColorStop(.45, c); q.addColorStop(1, mixc(c, '#a8421c', .42)); return q; };
  function robot(m, p, k) { // m: how he moves, p: where his feet are, k: his size
    const u = S * k, [fx, fz] = m.h, q = (a, b, c) => { const qx = -fz * a + fx * c, qz = fx * a + fz * c, d = qx * sf + qz * cf; return [(qx * cf - qz * sf) * u, -(b * ce - d * se) * u, d]; };
    const [X0, Y0] = at(...p), up = m.up * S * ce, sq = 1 + m.sq; // shadow on the step
    g.fillStyle = `rgba(110,40,80,${.24 * (1 - clamp(m.up / 1.4) * .8)})`; g.beginPath(); g.ellipse(X0, Y0, .33 * u, .33 * u * se, 0, 0, TAU); g.fill(); g.save(); g.translate(X0, Y0 - up); g.scale(2 - sq, sq);
    const c = m.c, dark = mixc(c, '#a8421c', .30), w = m.w, swing = Math.sin(w * TAU), foot = s => { const f = s * swing * .15, l = Math.max(0, s * Math.cos(w * TAU)) * .10 * m.go, P = q(s * .135, .05 + l, f * m.go + .03); g.fillStyle = '#f6efe0'; g.beginPath(); g.ellipse(P[0], P[1] + .03 * u, .115 * u, .075 * u, 0, 0, TAU); g.fill(); g.fillStyle = '#1b2d40'; g.beginPath(); g.ellipse(P[0], P[1] - .005 * u, .11 * u, .078 * u, 0, 0, TAU); g.fill(); };
    const arm = s => { const hi = m.cheer, a = q(s * .31, .62, 0), b = q(s * lerp(.40, .44, hi), lerp(.40 + .05 * Math.abs(swing), 1.02 + .05 * Math.sin(t * 16 + s), hi), -s * swing * .17 * m.go * (1 - hi)); g.strokeStyle = dark; g.lineWidth = .10 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.fillStyle = cone(c, b[0], b[1], .085 * u); g.beginPath(); g.arc(b[0], b[1], .085 * u, 0, TAU); g.fill(); };
    const tail = () => { const n = 9, A = []; for (let i = 0; i <= n; i++) { const v = i / n, a = q(.10 + .05 * Math.sin(t * 7 - v * 4 + m.k), .42 + (.05 + .12 * m.go) * Math.sin(t * 9 - v * 5 + m.k) * v - (1 - m.go) * .30 * v * v + m.up * .28 * v, -.30 - .62 * v * lerp(.55, 1, m.go)); A.push(a); } g.lineCap = 'butt'; g.lineJoin = 'round'; g.strokeStyle = '#12938b'; g.lineWidth = .15 * u; g.beginPath(); A.forEach((a, i) => g[i ? 'lineTo' : 'moveTo'](a[0], a[1])); g.stroke(); g.strokeStyle = '#d8f0dc'; g.beginPath(); g.moveTo(A[7][0], A[7][1]); g.lineTo(lerp(A[7][0], A[8][0], .55), lerp(A[7][1], A[8][1], .55)); g.stroke(); };
    const F = q(0, 0, 1)[2], back = [-1, 1].sort((a, b) => q(a, 0, 0)[2] - q(b, 0, 0)[2]); foot(back[0]); foot(back[1]); if (F > 0) tail(); arm(back[0]); if (F > 0 && Math.abs(q(back[1] * .4, 0, 0)[2]) < .05) arm(back[1]);
    const b = q(0, .64, 0), rx = .352 * u, ry = Math.hypot(.47 * ce, .33 * se) * u; g.fillStyle = cone(c, b[0], b[1], ry * 1.05); g.beginPath(); for (let i = 0; i <= 44; i++) { const a = i / 44 * TAU, x = Math.cos(a), y = Math.sin(a), e = v => Math.sign(v) * Math.abs(v) ** .84; g[i ? 'lineTo' : 'moveTo'](b[0] + e(x) * rx * (1 + .035 * y), b[1] + e(y) * ry); } g.closePath(); g.fill();
    const band = (y, r, lw, col) => { const o = q(0, y, 0); g.strokeStyle = col; g.lineWidth = lw * u; g.lineCap = 'round'; g.beginPath(); g.ellipse(o[0], o[1], r * u, r * u * se, 0, 0, PI); g.stroke(); };
    g.save(); g.clip(); band(.885, .325, .052, '#5a3b26'); g.restore(); band(.43, .325, .13, '#12938b'); band(.455, .335, .03, '#3fc0b2');
    const on = (a, y, r, f) => { const P = q(Math.sin(a) * r, y, Math.cos(a) * r), v = P[2] / r; if (v > .12) { g.save(); g.translate(P[0], P[1]); g.scale(Math.min(1, v * 1.06), 1); f(); g.restore(); } }, el = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x * u, y * u, a * u, b * u, 0, 0, TAU); g.fill(); };
    const bl = m.blink ? .12 : 1; for (const s of [-1, 1]) { on(s * .37, .735, .335, () => { el(0, 0, .046, .068 * bl, '#16202c'); if (bl === 1) el(.014, -.026, .015, .017, '#fff'); }); on(s * .70, .645, .335, () => el(0, 0, .055, .034, '#ff8a5c')); on(s * .345, .915, .345, () => { el(0, 0, .096, .092, '#b87a2c'); el(0, -.004, .080, .076, '#e2aa4c'); el(0, 0, .062, .058, '#0f3b4a'); el(-.018, -.02, .02, .015, '#9fe0ea'); }); }
    on(0, .625, .34, () => { g.fillStyle = '#8a2a22'; g.beginPath(); if (m.cheer > .3 || m.up > .5) g.ellipse(0, 0, .042 * u, .05 * u, 0, 0, TAU); else { g.arc(0, -.02 * u, .046 * u, .15, PI - .15); } g.fill(); });
    if (F <= 0) tail(); arm(back[1]);
    const T = q(0, 1.075, 0), A = q(m.sw * .22, 1.33, -.10 - m.sv * .22), B = q(m.sw * .10, 1.22, -.02); g.strokeStyle = '#1b2d40'; g.lineWidth = .032 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(T[0], T[1]); g.quadraticCurveTo(B[0], B[1], A[0], A[1]); g.stroke(); const h = g.createRadialGradient(A[0], A[1], 0, A[0], A[1], .20 * u); h.addColorStop(0, 'rgba(255,236,150,.75)'); h.addColorStop(1, 'rgba(255,226,120,0)'); g.fillStyle = h; g.beginPath(); g.arc(A[0], A[1], .20 * u, 0, TAU); g.fill(); g.fillStyle = '#ffe58a'; g.beginPath(); g.arc(A[0], A[1], .066 * u, 0, TAU); g.fill(); el(A[0] / u - .02, A[1] / u - .022, .02, .018, '#fff');
    g.restore();
  }
  function spark(m, p) { const [x, y0] = at(...p), y = y0 - m.up * S * ce - .20 * S, r = .20 * S, c = m.q > 0 ? '#ff4a2a' : '#18a0ff'; g.fillStyle = `rgba(110,40,120,${.22 * (1 - clamp(m.up))})`; g.beginPath(); g.ellipse(x, y0, r * .95, r * .95 * se, 0, 0, TAU); g.fill(); const h = g.createRadialGradient(x, y, 0, x, y, r * 2.4), k = m.q > 0 ? '255,120,80' : '90,190,255'; h.addColorStop(0, `rgba(${k},.75)`); h.addColorStop(1, `rgba(${k},0)`); g.fillStyle = h; g.beginPath(); g.arc(x, y, r * 2.4, 0, TAU); g.fill(); g.save(); g.translate(x, y); g.scale(2 - 1 - m.sq, 1 + m.sq); const q = g.createRadialGradient(-r * .35, -r * .45, r * .05, 0, 0, r * 1.2); q.addColorStop(0, mixc(c, '#ffffff', .6)); q.addColorStop(.45, c); q.addColorStop(1, mixc(c, '#5a1060', .35)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(-r * .5, -r * .15, r, r * .3); if (m.q > 0) g.fillRect(-r * .15, -r * .5, r * .3, r); g.restore(); }

  // —— Clouds ——
  // heads one before the other, white above and bluish below
  const cloud = (w, h, seed, base) => {
    const c = new OffscreenCanvas(Math.max(2, Math.ceil(w)), Math.max(2, Math.ceil(h))), x = c.getContext('2d'); let s = seed * 9301 + 49297; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280, B = [];
    if (base) for (let k = 0; k < 3; k++) { const n = Math.ceil(w / h * [1.5, 1.9, 2.4][k]); for (let i = 0; i < n; i++) { const R = h * [.36, .30, .25][k] * (.72 + .5 * r()); const x0 = (i + .2 + .6 * r()) / n * w, y0 = Math.max(R + 2, h * [.40, .60, .82][k] + h * .10 * (r() - .5)); B.push([x0 - w, y0, R], [x0, y0, R], [x0 + w, y0, R]); } }      // both ends fit together
    else { const n = 7; for (let i = 0; i < n; i++) { const u = i / (n - 1), R = h * (.17 + .20 * Math.sin(lerp(.30, 2.80, u)) ** 2 + .05 * r()); B.push([lerp(h * .24, w - h * .24, u), h * .74 - R * .70, R]); } for (let i = 0; i < 5; i++) { const u = (i + .5) / 5, R = h * (.20 + .05 * r()); B.push([lerp(h * .34, w - h * .34, u), h * .78 - R * .4, R]); } }
    for (const [a, b, R] of B) { const q = x.createRadialGradient(a - R * .25, b - R * .55, R * .25, a - R * .1, b - R * .3, R * 1.42); q.addColorStop(0, '#ffffff'); q.addColorStop(.5, '#fbfdff'); q.addColorStop(.78, '#e3effc'); q.addColorStop(1, base ? '#cfe1f8' : '#c4dcf6'); x.fillStyle = q; x.beginPath(); x.arc(a, b, R, 0, TAU); x.fill(); }
    if (base) { const q = x.createLinearGradient(0, h * .55, 0, h); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, '#ffffff'); x.fillStyle = q; x.fillRect(0, h * .55, w, h * .45); }
    else { x.globalCompositeOperation = 'destination-out'; const q = x.createLinearGradient(0, h * .70, 0, h * .90); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, '#000'); x.fillStyle = q; x.fillRect(0, h * .70, w, h * .30); } return c; };
  const strip = (c, x, y) => { for (x = mod(x, c.width) - c.width; x < W; x += c.width) g.drawImage(c, x, y); };
  let far = [], sea = [];
  function size(w, h, d) { D = d; W = canvas.width = Math.max(2, Math.round(w * d)); H = canvas.height = Math.max(2, Math.round(h * d)); S = Math.min(H * .120, W * .120); ox = W * .5 - S * .10; oy = H * .55; const m = Math.min(W, H * 1.6); far = [[.08, .13, .22, 3], [.74, .08, .26, 8], [.42, .26, .13, 5], [.90, .36, .17, 11], [-.02, .42, .19, 6]].map(([x, y, s, k]) => ({ x, y, v: .004 + s * .02, c: cloud(m * s, m * s * .46, k) })); sea = [[.38, 21, .62, 1], [.30, 34, .77, -1], [.24, 55, .885, 1]].map(([k, sd, y, v]) => ({ c: cloud(W * 1.25, H * k, sd, true), y, v, k })); }
  const petals = Array.from({ length: 16 }, (_, i) => ({ x: (i * .618) % 1, y: (i * .377) % 1, s: .5 + (i * .73 % 1), k: i * 1.7 }));

  // —— Who is on the stairs ——
  const robots = [], sparks = [], man = (i, k, c) => ({ i, k: i * 1.3 + c, s: k, c: COATS[c], h: [1, 0], up: 0, vy: 0, sq: 0, vq: 0, w: 0, go: 0, sw: 0, vsw: 0, sv: 0, cheer: 0, drop: 0, hop: 0, blink: 0, wait: 0, jump: 0 });
  robots.push(man(1, 1, 0)); let nextCoat = 1, q = 1;
  const ding = (i, v) => { const s = steps[mod(i, N)], n = L.scale[mod(i, N) % 5]; s.vd += v * 2.2; if (ring) ring.postMessage([n, v * .13, clamp((X(s.x, s.z) - W / 2) / (W * .4), -1, 1)]); };
  function add(i) {
    if (level === 1) { const o = robots.find(r => mod(r.i, N) === i || (bf > .5 && mod(r.i + 1, N) === i)); if (o) return o.jump = 1; if (robots.length > 6) { const r = robots.splice(1, 1)[0]; r.i = -99; } const r = man(i, .82, nextCoat); nextCoat = nextCoat % (COATS.length - 1) + 1; r.drop = 3.2; r.go = 0; robots.push(r); }
    else { if (sparks.length > 7) sparks.shift(); sparks.push({ i, q, up: 0, sq: 0, drop: 3.2, vy: 0 }); q = -q; }
  }
  function onBeat() { // everybody moves on by one step
    const shut = !open() && !still;
    for (const r of [...robots].sort((a, b) => b.i - a.i)) { if (r.drop > 0) { r.go = 0; continue; } const k = mod(r.i, N), nx = k + 1, busy = robots.some(o => o !== r && mod(o.i, N) === nx % N && (o.stay || o.drop > 0)); r.stay = nx === N && !shut || busy || still; if (r.stay) { r.wait++; continue; } r.wait = 0; r.i = k; r.moving = true; }
    for (const s of [...sparks]) { if (s.drop > 0 || s.fall) continue; const k = mod(s.i, N); if (k === 0 && !shut) { s.fall = 1; const h = heading(N - 1); s.p = spot(0); s.v = [-h[0] * 2.4, 2.2, -h[1] * 2.4]; continue; } s.i = k; s.moving = true; }
  }
  function land() { // … and arrives
    for (const r of robots) if (r.moving) { r.i = mod(r.i + 1, N); r.moving = false; ding(r.i, r.s > .9 ? 1 : .75); } for (const s of sparks) if (s.moving) { s.i = mod(s.i - 1, N); s.moving = false; s.sq = -.24; ding(s.i, .62); }
  }
  let made = 0, wig = 0;
  function tick(dt) {
    t += dt; const e = (k, r) => k * (1 - Math.exp(-dt * r)); shown += Math.max(e(real - shown, 2.6), 0); if (shown > real - .004 && real < 1) shown = Math.min(shown + dt * .010 * (1 - shown), Math.min(.985, real + .07)); if (over) { over += dt; shown += e(1 - shown, 9); }
    steps.forEach((s, i) => { const l = clamp(shown * N * 1.0001 - i); if (l >= 1 && s.lit < 1) { s.pop = 1; s.vd += 1.6; } s.lit = l; s.pop = Math.max(0, s.pop - dt * 1.7); s.vd += (-s.dip * 420 - s.vd * 19) * dt; s.dip += s.vd * dt; });
    // turning: it follows the pointer, and swings back when let go
    if (!cam.used && t > 5 && !still) { wig += dt; if (wig < 1.5) { cam.da = Math.sin(wig / 1.5 * TAU) * .20 * (1 - wig / 1.5 * .3); } else if (wig < 1.6) cam.da = 0; if (wig > 12) wig = 0; }
    if (cam.held) { cam.va += ((cam.da - cam.a) * 260 - cam.va * 30) * dt; cam.ve += ((cam.de - cam.e) * 260 - cam.ve * 30) * dt; } else { const T = cam.used ? Math.round(cam.a / TAU) * TAU : cam.da; cam.va += ((T - cam.a) * 46 - cam.va * 9.5) * dt; cam.ve += (-cam.e * 46 - cam.ve * 9.5) * dt; if (Math.abs(cam.a - T) < .002 && Math.abs(cam.va) < .01) { cam.a = T; cam.va = 0; if (cam.used) cam.a = cam.da = 0; } if (Math.abs(cam.e) < .002 && Math.abs(cam.ve) < .01) cam.e = cam.ve = 0; } cam.a += cam.va * dt; cam.e = clamp(cam.e + cam.ve * dt, -.42, .75); view();
    // the beat
    const o = bf; beat += dt / L.beat; bf = beat % 1; if (bf < o) { land(); onBeat(); }
    if (level === 2 && t > .8 + made * L.beat * 9 && made < 3) { made++; add(12 - made); }
    for (const r of robots) {
      const k = mod(r.i, N), mv = r.moving ? sm(.02, .92, bf) : 0; let P;
      if (r.moving) { const a = spot(k), b = spot(k + 1), n = k === N - 1 && mv > .5 ? 1 : 0; P = [0, 1, 2].map(j => lerp(a[j], b[j], mv) - n * [K, N * RISE, K][j]); r.h = heading(k); } else P = spot(k); r.p = P;
      const base = r.moving ? .17 * Math.sin(clamp(bf / .92) * PI) : 0; let leap = 0; for (const s of sparks) if (!s.fall && s.drop <= 0) { const d = mod(s.i - (s.moving ? mv : 0) - (k + mv) + N / 2, N) - N / 2; leap = Math.max(leap, .82 * Math.exp(-(((d - .1) / 1.05) ** 2))); }
      if (r.drop > 0) { r.vy -= 17 * dt; r.drop += r.vy * dt; if (r.drop <= 0) { r.drop = 0; r.vq -= 5; ding(k, .9); r.vy = 0; } } if (r.jump) { r.vj = 5.2; r.jump = 0; r.vq += 3; } if (r.vj || r.uj > 0) { r.vj = (r.vj || 0) - 17 * dt; r.uj = Math.max(0, (r.uj || 0) + r.vj * dt); if (!r.uj) { r.vj = 0; r.vq -= 4; ding(k, .8); } }
      const up = Math.max(base + leap, r.uj || 0) + r.drop; r.vy2 = (up - r.up) / Math.max(dt, .001); r.up = up; r.vq += (-r.sq * 300 - r.vq * 15) * dt; r.sq = clamp(r.sq + r.vq * dt, -.3, .3); r.go += e((r.moving ? 1 : 0) - r.go, 14); r.w = (Math.floor(beat) % 2 + (r.moving ? bf : 0)) / 2; r.vsw += (-r.sw * 130 - r.vsw * 5 + (r.vy2 * .5 + Math.sin(t * 5 + r.k) * 3)) * dt; r.sw += r.vsw * dt; r.sv = clamp(r.vy2 * .10, -.7, .7); r.cheer += e((over || r.uj > .2 || leap > .5 ? 1 : 0) - r.cheer, 12); r.blink = (t + r.k) % 3.1 < .12;
      if (r.stay && !r.moving) { const d = heading(k), a = Math.atan2(d[1], d[0]) + (r.wait > 1 ? Math.sin(t * 1.9 + r.k) * 1.0 : 0); r.h = [Math.cos(a), Math.sin(a)]; }
    }
    for (const s of [...sparks]) { if (s.fall) { s.v[1] -= 13 * dt; s.p = s.p.map((x, j) => x + s.v[j] * dt); s.up = 0; if (s.p[1] < FLOOR - 1) sparks.splice(sparks.indexOf(s), 1); continue; } const k = mod(s.i, N), mv = s.moving ? bf : 0; if (s.drop > 0) { s.vy -= 17 * dt; s.drop += s.vy * dt; if (s.drop <= 0) { s.drop = 0; s.sq = -.3; ding(k, .7); } } s.sq += e(-s.sq, 10); if (s.moving) { const a = spot(k), b = spot(k - 1), n = k === 0 && mv > .5 ? 1 : 0; s.p = [0, 1, 2].map(j => lerp(a[j], b[j], mv) + n * [K, N * RISE, K][j]); } else s.p = spot(k); s.up = s.drop + (s.moving ? 4 * mv * (1 - mv) * .40 : 0); }
    for (const p of petals) { p.x += dt * (.018 + .012 * p.s); p.y += dt * (.03 + .02 * p.s); if (p.y > 1.05) { p.y = -.05; p.x = (p.x * 7.3) % 1; } if (p.x > 1.05) p.x -= 1.1; }
  }
  // —— Back to front: of two boxes that a plane keeps apart, the one on the viewer's side comes later ——
  function order(I) {
    const B = I.map(o => { const [a, b] = o.box, xs = [], ys = []; for (let i = 0; i < 8; i++) { const p = at(i & 1 ? b[0] : a[0], i & 2 ? b[1] : a[1], i & 4 ? b[2] : a[2]); xs.push(p[0]); ys.push(p[1]); } return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), (a[0] + b[0]) * dir[0] + (a[1] + b[1]) * dir[1] + (a[2] + b[2]) * dir[2]]; }), n = I.length, after = I.map(() => []), deg = new Array(n).fill(0);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const p = B[i], q = B[j]; if (p[1] <= q[0] + .5 || q[1] <= p[0] + .5 || p[3] <= q[2] + .5 || q[3] <= p[2] + .5) continue; let s = 0, bad = false; const [a, b] = I[i].box, [c, d] = I[j].box; for (let k = 0; k < 3; k++) { let r = 0; if (b[k] <= c[k] + .012) r = 1; else if (d[k] <= a[k] + .012) r = -1; if (!r || Math.abs(dir[k]) < 1e-6) continue; r *= Math.sign(dir[k]); if (s && s !== r) bad = true; s = s || r; } if (!s || bad) continue; if (s > 0) { after[i].push(j); deg[j]++; } else { after[j].push(i); deg[i]++; } }
    const out = [], left = new Set(I.keys()); while (left.size) { let m = -1; for (const i of left) if (!deg[i] && (m < 0 || B[i][4] < B[m][4])) m = i; if (m < 0) for (const i of left) if (m < 0 || B[i][4] < B[m][4]) m = i; left.delete(m); out.push(I[m]); for (const j of after[m]) deg[j]--; } return out;
  }
  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); const px = -cam.a * W * .10;
    { const x = W * .78, y = H * .16, r = H * .55, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,250,225,.75)'); q.addColorStop(.25, 'rgba(255,246,214,.30)'); q.addColorStop(1, 'rgba(255,246,214,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    for (const c of far) { const w = c.c.width, x = mod(c.x * W + t * c.v * W + px * .5 + w, W + w * 1.2) - w; g.globalAlpha = .9; g.drawImage(c.c, x, c.y * H + cam.e * H * .06); } g.globalAlpha = 1;
    const back = sea[0]; g.globalAlpha = .75; strip(back.c, Math.sin(t * .05) * W * .05 + px * .6, H * back.y); g.globalAlpha = 1;
    const I = steps.map(s => ({ box: [[s.x - .5, FLOOR, s.z - .5], [s.x + .5, s.y - s.dip, s.z + .5]], f: () => block(s) })), [tx, tz] = TW; I.push({ box: [[tx - .46, FLOOR, tz - .46], [tx + .46, 9, tz + .46]], f: level === 1 ? lighthouse : sunTower });
    const stand = (p, r) => { let y = p[1] - .02; for (const s of steps) if (Math.abs(s.x - p[0]) < .5 + r && Math.abs(s.z - p[2]) < .5 + r && Math.abs(s.y - p[1]) < RISE * 1.6) y = Math.max(y, s.y - s.dip); return y; };
    for (const r of robots) if (r.p) { const y = stand(r.p, .26); I.push({ box: [[r.p[0] - .26, y, r.p[2] - .26], [r.p[0] + .26, y + 1.4 + r.up, r.p[2] + .26]], f: () => robot(r, r.p, r.s) }); }
    for (const s of sparks) if (s.p) { const y = s.fall ? s.p[1] : stand(s.p, .16); I.push({ box: [[s.p[0] - .16, y, s.p[2] - .16], [s.p[0] + .16, y + .4 + s.up, s.p[2] + .16]], f: () => spark(s, s.p) }); }
    for (const o of order(I)) o.f(); if (level === 1) beams();
    for (const c of sea.slice(1)) strip(c.c, c.v * Math.sin(t * .07 + c.y * 9) * W * .06 + px * (c.y + .3), H * c.y);
    for (const p of petals) { const s = p.s * H * .011, a = t * (1 + p.s) + p.k; g.save(); g.translate(p.x * W + px * p.s, (p.y + .012 * Math.sin(a)) * H); g.rotate(a * .7); g.scale(1, .35 + .65 * Math.abs(Math.sin(a * 1.3))); g.fillStyle = p.k % 2 > 1 ? '#ffc2d6' : '#fff1f5'; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s, s, 0); g.quadraticCurveTo(0, s * .9, -s, 0); g.fill(); g.restore(); }
    // words
    const f = clamp(H * .026, 13 * D, 25 * D), say = [level === 1 ? 'These stairs never end. Drag to see why.' : 'Sparks can fall for ever here. Drag to see why.', level === 1 ? 'Tap a step for more company.' : 'Tap a step for another spark.'][hint]; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = NAVY; g.font = `600 ${f}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`; g.fillText(say, W / 2, H - f * 2.75); g.globalAlpha = .72; g.font = `600 ${f * .84}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`; g.fillText(`Loading ${Math.min(100, Math.round(shown * 100))}%`, W / 2, H - f * 1.35); g.globalAlpha = 1;
  }
  const now = () => performance.now() / 1000, frame = () => { const n = now(); let dt = Math.min(.1, n - (last || n)); last = n; while (dt > 0) { tick(Math.min(dt, 1 / 60)); dt -= 1 / 60; } draw(); };
  // —— Pointer: drag to turn, tap a step ——
  let P = null; const near = (x, y) => { let b = -1, m = .72; for (const s of steps) { const [a, c] = at(s.x, s.y, s.z), d = Math.hypot((x * D - a) / S, (y * D - c) / S / .75); if (d < m) { m = d; b = s.i; } } return b; };
  const on = { size: e => { size(e.w, e.h, e.d); view(); }, p: e => { real = Math.max(real, e.v); }, end: () => { real = 1; over = over || .001; for (const r of robots) r.cheer = .5; }, bells: e => { ring = e.port; }, still: () => { still = true; },
    down: e => { P = { x: e.x, y: e.y, a: cam.a, e: cam.e, far: false }; }, up: e => { if (P && !P.far) { const i = near(e.x, e.y); if (i >= 0) add(i); else robots[0].jump = 1; } P = null; cam.held = false; hover = -1; },
    move: e => { if (!P) { hover = e.touch ? -1 : near(e.x, e.y); return; } const dx = (e.x - P.x) * D / S, dy = (e.y - P.y) * D / S; if (!P.far && Math.hypot(e.x - P.x, e.y - P.y) > 7) { P.far = cam.held = cam.used = true; hover = -1; } if (P.far) { cam.da = P.a - dx * .30; cam.de = clamp(P.e + dy * .16, -.40, .72); if (Math.abs(cam.da) > .35) hint = 1; } },
    key: e => { if (e.k === 'hop') robots[0].jump = 1; else { cam.used = true; cam.va += e.k === 'left' ? -5.5 : 5.5; hint = 1; } } };
  view(); return { frame, on };
}

// In the worker
if (typeof document === 'undefined') { let pic = null; const next = self.requestAnimationFrame ? f => self.requestAnimationFrame(f) : f => setTimeout(f, 16), loop = () => { pic.frame(); next(loop); }; onmessage = e => { const m = e.data; if (m.t === 'start') { pic = Picture(m.canvas, m.level); pic.on.size(m); loop(); } else pic?.on[m.t]?.(m); }; return; }

// ———————————— On the page ————————————
const me = document.currentScript, level = +me.dataset.level || 1, canvas = document.querySelector('#toy'), box = document.querySelector('#app');
// an upright phone shows everything turned, from the first moment on (as the level itself will)
if (matchMedia('(hover:none) and (pointer:coarse)').matches && innerHeight > innerWidth) { box.style.width = innerHeight + 'px'; box.style.height = innerWidth + 'px'; box.style.setProperty('--short', innerWidth + 'px'); document.body.classList.add('rot'); }
const dims = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; return { w, h, d: Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.6e6 / (w * h))) }; };
let post, stop, ctx = null, bells = null;
try { const W = new Worker(me.src), c = canvas.transferControlToOffscreen(); W.postMessage({ t: 'start', canvas: c, level, ...dims() }, [c]); post = (m, x) => W.postMessage(m, x || []); stop = () => W.terminate(); }
catch { const p = Picture(canvas, level); let go = true; p.on.size(dims()); const loop = () => { if (go) { p.frame(); requestAnimationFrame(loop); } }; loop(); post = m => p.on[m.t]?.(m); stop = () => { go = false; }; }
if (matchMedia('(prefers-reduced-motion:reduce)').matches) post({ t: 'still' });
const see = new ResizeObserver(() => post({ t: 'size', ...dims() })); see.observe(canvas);
const off = new AbortController(), on = (el, n, f, o = {}) => el.addEventListener(n, f, { signal: off.signal, ...o }), xy = (t, e) => ({ t, x: e.offsetX, y: e.offsetY, touch: e.pointerType !== 'mouse' });
on(canvas, 'pointerdown', e => { e.preventDefault(); wake(); try { canvas.setPointerCapture(e.pointerId); } catch { } canvas.classList.add('held'); post(xy('down', e)); }); on(canvas, 'pointermove', e => post(xy('move', e))); for (const n of ['pointerup', 'pointercancel']) on(canvas, n, e => { canvas.classList.remove('held'); post(xy('up', e)); wake(); });
on(window, 'keydown', e => { const k = { Space: 'hop', ArrowUp: 'hop', KeyW: 'hop', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }[e.code]; if (k && !e.repeat) { wake(); post({ t: 'key', k }); } });
// the bells may ring at once if the browser lets them (after a click on the level page), otherwise from the first touch on
async function wake() { try { if (ctx) return ctx.state === 'suspended' && ctx.resume(); ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.audioWorklet.addModule(me.src); bells = new AudioWorkletNode(ctx, 'bells', { outputChannelCount: [2] }); bells.connect(ctx.destination); const c = new MessageChannel(); bells.port.postMessage({ port: c.port2 }, [c.port2]); post({ t: 'bells', port: c.port1 }, [c.port1]); } catch { } }
wake();
window.stairs = {
  no(why) { this.gone(); canvas.hidden = true; const p = document.querySelector('#load p'); p.textContent = why; p.className = 'why'; }, // this device cannot run the game
  set(v) { post({ t: 'p', v }); },
  end() { post({ t: 'end' }); return new Promise(r => setTimeout(r, 520)); },
  gone() { off.abort(); see.disconnect(); bells?.port.postMessage({ off: 1 }); setTimeout(() => { stop(); canvas.remove(); ctx?.close(); }, 1100); } };
})();
