// What is seen, first half: buildings, the golden way, the two gaps. The opening is in opening.js, the long road and the motorbike in road.js, the rail in linac.js, levers and sliders in knobs.js
import * as T from 'three';
import { U, std, raw, merge, col, lerp, clamp, sm, rng, late, LPRE } from './gfx.js';
import * as K from './level.js';
import { OM, G, sideOf } from './world.js';
import { Parts, V, TAU, rbox, at, cyl, tor, sph, lathe, rod, pipe, curve, rx, ry, rz, noUv, Ribbon, FLOW, Trail, Bolts, Streaks, Halos } from './parts.js';
import { Kit, PAL } from './kit.js';
import { POS, NEG, MAGC, AMB, cP, cN, cM, cA, cG, cD, tmp, tint, pole, lit, sign, ease } from './ink.js';
import { OPENING } from './opening.js';
import { LINAC } from './linac.js';
import { STORM } from './road.js';
import { KNOBS } from './knobs.js';
export * from './ink.js';
export const S4 = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
const PALOF = [0, 0, 1, 2, 3, 4, 5, 0, 0], ISLEOF = [0, 2, 3, 4, 5, 6];      // colours of each island; the island of each gate

export class View1 extends Parts {
  constructor(scene, land) {
    super(scene); this.land = land; this.halo = new Halos(this, 200); this.bolts = new Bolts(this, 14, 16, .045, POS); this.wht = this.paint('#fdf4e8'); this.vio = this.paint(MAGC); this.cor = this.paint(POS); this.azu = this.paint(NEG); this.white = this.glow('#ffffff', 1.5);
  }
  stages() { return ['buildings', 'way', 'opening', 'leap', 'knobs', 'storm', 'rail', 'castles']; } // built one after the other while the level loads
  // A bar magnet, north end towards -z
  bar(w, h, l, to = this.g) {
    const g = this.group(0, 0, 0, to), c = Math.min(w, h) * .09, k = Math.min(h * .72, l * .34); for (const [z, m] of [[-l / 4, this.vio], [l / 4, this.wht]]) this.add(at(rbox(w, h, l / 2, c), 0, 0, z), m, { to: g }); this.add(merge([rbox(w * 1.02, h * 1.03, l * .03, .012), ...[-1, 1].map(s => at(rbox(w * 1.02, h * 1.03, l * .018, .01), 0, 0, s * l * .455))]), this.gold, { to: g });
    for (const [z, n, q, e] of [[-l / 4, 'N', '#ffffff', -1], [l / 4, 'S', MAGC, 1]]) { for (const s of [-1, 1]) { const d = this.number(n, k, q, { to: g }); d.position.set(s * (w / 2 + .008), 0, z); d.rotation.y = s * Math.PI / 2; } const u = this.number(n, k * .9, q, { to: g }), f = this.number(n, k * 1.05, q, { to: g }); u.position.set(0, h / 2 + .008, z); u.rotation.x = -Math.PI / 2; f.position.set(0, 0, e * (l / 2 + .008)); f.rotation.y = e < 0 ? Math.PI : 0; } return g;
  }
  // —— Buildings ——
  buildings() {
    this.kits = K.ISLES.map((_, i) => new Kit(this, PAL[PALOF[i]])); this.feet = this.kits.map(k => new Kit(this, k.p)); const kits = this.kits, home = (x, y, z) => { let b = 0, m = 1e9; K.ISLES.forEach((i, k) => { const d = Math.hypot(x - i.x, z - i.z) - i.r + Math.abs(y - i.y) * 2; if (d < m) { m = d; b = k; } }); return b; }, plate = [], rims = [];
    for (const b of K.STATIC) { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, w = b.x1 - b.x0, d = b.z1 - b.z0, i = home(x, b.y1, z), q = kits[i], y = K.ISLES[i].y; if (b.m === 'stone') { q.box('w', x, b.y0, z, w, b.y1 - b.y0 - .10, d); q.box('t', x, b.y1 - .16, z, w + .12, .16, d + .12, .035); if (w > 2 && d > 2 && b.z1 > -999) q.box('w', x, b.y1 - .10, z, w - .62, .115, d - .62, .02); if (b.y1 < y + .1 && w > 3) q.hang(x, b.y0 + .02, z, w - .3, d - .3); } if (b.m === 'metal') { plate.push(at(rbox(w, b.y1 - b.y0, d, .02), x, (b.y0 + b.y1) / 2, z)); for (let k = -2; k <= 2; k++) rims.push(at(w > d ? rbox(.05, .02, d - .3, .006) : rbox(w - .3, .02, .05, .006), x + (w > d ? k * w / 5.4 : 0), b.y1 + .004, z + (w > d ? 0 : k * d / 5.4))); } }
    kits[4].hang(95.3, 40.02, -66.9, 6.6, 4); for (const g of K.GATES) kits[ISLEOF[g.n - 1]].gate(g); kits[1].pavilion(K.PAVILION); for (const [i, x, z, w, h, r] of K.TOWERS) kits[i].tower(x, K.ISLES[i].y, z, w, h, r, { p: i % 2 }); kits[6].stairs(K.RING, 19, 8.84, 10.56, 63.9);
    this.add(merge(plate), this.copper); this.add(merge(rims), this.gold);
  }
  castles() { // buildings on some of the islands far away
    const L = (this.land?.L || []).filter(q => q.s > 15 && q.s < 60).sort((a, b) => a.p.distanceTo(V(60, 46, -60)) - b.p.distanceTo(V(60, 46, -60))).slice(0, 12), r = rng(77), k = [0, 2, 3, 4].map(i => new Kit(this, PAL[i])); L.forEach((q, j) => { const n = 3 + Math.floor(r() * 3), a0 = r() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i * 2.4, d = i ? q.s * (.16 + .16 * r()) : 0, h = q.s * (i ? .30 + .34 * r() : .95), w = q.s * (i ? .10 + .05 * r() : .16); k[j % 4].far(q.p.x + Math.cos(a) * d, q.p.y - q.s * .05, q.p.z + Math.sin(a) * d, w, h, i % 3 === 1 ? 3 : 1 + (i + j) % 2); } }); for (const q of k) q.done({ far: 1, cast: false, recv: false });
  }
  // —— The golden way: paving stones and arrows of gold, lit as far as one has come ——
  way() {
    const S = [], A = [], W = this.wayP = []; let s0 = 0; const gy = (i, x, z) => { let y = K.ISLES[i].y, st = false; for (const b of K.STATIC) if ((b.m === 'stone' || b.m === 'metal') && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 < K.ISLES[i].y + 1 && b.y1 > y - .1) { y = Math.max(y, b.y1); st = true; } return [y, st]; }, ar = new T.Shape(); [[0, .21], [.19, 0], [.19, -.15], [0, .06], [-.19, -.15], [-.19, 0]].forEach(([x, y], i) => i ? ar.lineTo(x, y) : ar.moveTo(x, y)); ar.closePath(); const G0 = noUv(new T.ExtrudeGeometry(ar, { depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .010, bevelSegments: 1 })); G0.rotateX(-Math.PI / 2); const r = rng(6);
    K.WAY.forEach(i => { for (const P of [K.PATHS[i], K.PATHS2[i]]) { if (!P) continue; const C = new T.CatmullRomCurve3(P.map(p => V(p[0], 0, p[1])), false, 'centripetal'), L = C.getLength(), n = Math.max(2, Math.round(L / .90)); for (let k = 0; k < n; k++) { const u = (k + .5) / n, p = C.getPointAt(u), t = C.getTangentAt(u), a = Math.atan2(-t.x, -t.z), [y, st] = gy(i, p.x, p.z), s = s0 + u * L; if (!st) S.push(at(ry(rbox(1.18 + r() * .10, .12, .78, .035), a + (r() - .5) * .05), p.x, y - .035, p.z)); const g = at(ry(G0.clone(), a), p.x, y + (st ? .002 : .024), p.z); g.setAttribute('aS', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(s), 1)); A.push(g); W.push({ i, s, x: p.x, z: p.z }); } s0 += L + 1; } });
    this.add(merge(S), this.trim, { cast: false }); this.u.way = { uW: { value: 0 } }; this.add(merge(A), std({ color: col('#ffb01f'), roughness: .42, metalness: .12 }, { key: 'way', cut: 1, uniforms: this.u.way, vpars: 'attribute float aS;varying float vS;', vert: 'vS=aS;', fpars: 'varying float vS;uniform float uW;', color: 'float ah=vS-uW,on=smoothstep(.6,-.6,ah),q_=ah-mod(uTime*6.,26.),pu=step(0.,ah)*exp(-q_*q_*.45)*smoothstep(24.,6.,ah);xE+=vec3(1.,.60,.13)*(on*.75+pu*2.2);' }), { cast: false });
  }
  // —— 1 Leap ——
  leap() {
    // the coral spheres: whoever comes near one is charged
    this.domes = K.DOMES.map(d => { const g = this.group(d.x, d.y, d.z), Go = []; for (let i = 0; i < 6; i++) Go.push(at(rx(tor(.165, .042, 8, 28), Math.PI / 2), 0, .42 + i * .11, 0)); this.add(merge([at(cyl(.52, .12, 44, .48), 0, .06, 0), at(cyl(.38, .16, 40, .30), 0, .20, 0), at(cyl(.12, .85, 20), 0, .66, 0)]), this.trimL, { to: g }); Go.push(at(lathe([[.10, 0], [.26, .05], [.36, .14], [.40, .24], [.37, .24], [.10, .12]], 36), 0, 1.02, 0), at(rx(tor(.50, .022, 6, 44), Math.PI / 2), 0, .12, 0)); this.add(merge(Go), this.gold, { to: g }); this.add(at(sph(.46, 44, 30), 0, 1.52, 0), this.cor, { to: g }); const sg = this.group(0, 1.52, 0, g); this.add(at(sign(1, .40), 0, 0, .435), this.white, { to: sg, cast: false }); return { sg, h: this.halo.take(), p: V(d.x, d.y + 1.52, d.z), t: Math.random() }; });
    // two big magnets on either side of each gap, and the field between them
    this.big = []; K.FIELDS.forEach((f, j) => { for (const s of [1, -1]) { const g = this.bar((f.x1 - f.x0) * .56, 2.3, 4.8), x = (f.x0 + f.x1) / 2; g.position.set(x, f.y + .1, s * 11.1); this.big.push({ g, j, y: f.y + .1, a: 0, s }); } }); this.magA = [0, Math.PI];
    this.fl = K.FIELDS.map((f, j) => ({ f, R: new Ribbon(this, 40, 14, FLOW(.15, 1.2, .72), {}, { c: MAGC, k: 1.15, w: .042 }), side: 0, j }));
    // positive drops fall from a golden spout above each gap and show which way the field pushes
    const P = [], N = []; for (const [i, d] of K.DRIPS.entries()) { const x0 = i ? 36.4 : 13, y0 = i ? 43.44 : 46.04, z0 = d.z * .42; P.push(pipe(curve([[x0, y0 - .3, z0], [x0 + .1, y0 + 2.0, z0 * 1.1], [lerp(x0, d.x, .5), d.y + 1.1, lerp(z0, d.z, .6)], [d.x - .15, d.y + .85, d.z], [d.x, d.y + .22, d.z]], 34), .055, 10)); N.push(at(cyl(.13, .2, 22, .20), d.x, d.y + .12, d.z), at(cyl(.05, .20, 16, .11), d.x, d.y - .06, d.z), at(rx(tor(.20, .03, 8, 28), Math.PI / 2), d.x, d.y + .22, d.z), at(cyl(.15, .22, 20, .10), x0, y0 + .08, z0)); } this.add(merge([...P, ...N]), this.gold);
    this.drop = [[], []]; this.dropT = 0; this.dots = new Streaks(this, 420, .085, .08); this.dh = Array.from({ length: 12 }, () => this.halo.take()); this.trail = new Trail(this, 620, POS, .075, 11);
    // the turntable: turn the small magnet, and the two big ones of the second gap turn with it
    const q = K.TURN, tg = this.group(q.x, q.y, q.z); this.add(merge([at(cyl(.42, .12, 40, .38), 0, .06, 0), at(cyl(.20, .62, 26, .15), 0, .42, 0), at(cyl(.24, .12, 34, .40), 0, .76, 0)]), this.trimL, { to: tg }); this.add(merge([at(rx(tor(.40, .025, 8, 44), Math.PI / 2), 0, .82, 0), at(cyl(.09, .10, 20), 0, .86, 0)]), this.gold, { to: tg }); this.mini = this.group(0, 1.05, 0, tg); this.bar(.27, .27, .80, this.mini); this.miniH = this.halo.take();
  }
  // ———— every frame ————
  update1(w, dt, hero) {
    this.openingTick(w, dt); this.knobsTick(w, dt); this.stormTick(w, dt, hero); this.railTick(w, dt, hero);
    const t = U.uTime.value, p = w.p, H = this.halo, eye = U.uCam.value, P = (o, y = 0) => V(o.x, o.y + y, o.z), face = (g, x, z) => { g.rotation.y = Math.atan2(eye.x - x, eye.z - z); }, R1 = () => Math.random() * 2 - 1;
    // the way: gold as far as he has come, and a gleam that runs on ahead
    { const W = this.wayP, i = w.room ? ISLEOF[w.room] : 7, u = this.u.way.uW; if (this.wayW === undefined) u.value = this.wayW = W.find(q => q.i === i).s - .6; for (const q of W) if (q.s > this.wayW && Math.hypot(q.x - p.x, q.z - p.z) < 1.5 && Math.abs(K.ISLES[q.i].y - p.y) < 1.5) this.wayW = q.s; u.value += (this.wayW + .3 - u.value) * ease(dt, 7); }
    // coral spheres
    this.domes.forEach((d, i) => { const n = sm(7, 1.6, d.p.distanceTo(p)); face(d.sg, d.p.x, d.p.z); H.set(d.h, d.p.x, d.p.y, d.p.z, 2.9, cP, .55 + .35 * n); if ((d.t -= dt) < 0) { d.t = .25 + Math.random() * (1.5 - n); const a = Math.random() * TAU, b = Math.random() * 1.6 - .6, q = V(Math.cos(a) * .46, Math.sin(b) * .46, Math.sin(a) * .46); if (d.p.distanceTo(eye) < 40) this.bolts.strike(i % 4, d.p.clone().add(q), d.p.clone().addScaledVector(q, 1.8 + Math.random() * .8), .16, 1.3); } });
    // the magnets of the gaps; the second pair turns with the small one
    const to = w.flip > 0 ? 0 : Math.PI, A = this.mA = this.mA === undefined ? to : this.mA + clamp(to - this.mA, -dt * 3.4, dt * 3.4) * sm(0, .25, Math.abs(to - this.mA) + .06), still_ = clamp(1 - Math.abs(to - A) * 4); for (const m of this.big) { m.g.position.y = m.y + Math.sin(t * .7 + m.j * 2 + m.s) * .10; m.g.rotation.y = m.j ? A : 0; } this.mini.rotation.y = A; H.set(this.miniH, K.TURN.x, K.TURN.y + 1.05, K.TURN.z, 2, cM, w.near && w.near.t === 'flip' ? .55 + .2 * Math.sin(t * 6) : .22);
    for (const L of this.fl) { const f = L.f, a = L.R.u.uA, s = sideOf(w, L.j), n = sm(24, 5, Math.hypot(Math.max(0, f.x0 - p.x, p.x - f.x1), Math.max(0, Math.abs(p.z) - 8))); if (L.side !== s && (!L.side || a.value < .06)) { L.side = s; const r = rng(5 + L.j); for (let i = 0; i < L.R.m; i++) { const x = lerp(f.x0 + .3, f.x1 - .2, r()), y = lerp(37, 51.5, r()), b = r() * 6; L.R.set(i, u => { const z = lerp(8.6, -8.6, u) * s, k = 1 - z * z / 74; return V(x + Math.sin(u * 3 + b) * .22, y + Math.sin(u * 2.4 + b * 2) * .25 + (y - f.y) * .16 * k, z); }); } L.R.flush(); } const go = L.side !== s ? 0 : (L.j ? still_ : 1) * (.42 + .40 * n + .25 * (p.fl && Math.abs(p.x - (f.x0 + f.x1) / 2) < 6 ? 1 : 0)); a.value += (go - a.value) * ease(dt, L.side !== s ? 9 : 4); L.R.mesh.visible = p.x < 64; }
    // drops
    this.dots.begin(); let dn = 0; if (p.x < 58) { this.dropT -= dt; K.DRIPS.forEach((d, i) => { const L = this.drop[i], f = K.FIELDS[i], sd = sideOf(w, i); if (this.dropT < 0) L.push({ x: d.x, y: d.y - .2, z: d.z, vx: 0, vy: -.4, t: 0, h: [] }); for (const o of L) { o.t += dt; const n = 2, h = dt / n; for (let k = 0; k < n; k++) { o.vy -= G * .55 * h; if (o.x > f.x0 && o.x < f.x1) { const a = OM * .62 * sd * h, c = Math.cos(a), s = Math.sin(a), vx = o.vx, vy = o.vy; o.vx = (vx * c - vy * s) * (1 - .5 * h); o.vy = (vx * s + vy * c) * (1 - .5 * h); } o.x += o.vx * h; o.y += o.vy * h; } if (o.x > f.x1 - .1 || o.x < f.x0 + .1) o.end = (o.end || 0) + dt; o.h.push([o.x, o.y]); if (o.h.length > 26) o.h.shift(); const al = clamp(1 - (o.end || 0) * 3) * clamp(o.t * 6) * clamp((7 - o.t) * 2); for (let k = 1; k < o.h.length; k++) { const [a, b] = o.h[k - 1], [e, g] = o.h[k]; this.dots.put((a + e) / 2, (b + g) / 2, o.z, (e - a) * 1.6, (g - b) * 1.6, 0, cP.r * 1.9, cP.g * 1.9, cP.b * 1.9, al * (k / o.h.length) ** 1.4 * 1.2); } this.dots.put(o.x, o.y, o.z, 0, .0001, 0, cP.r * 2.2, cP.g * 2.2, cP.b * 2.2, al * 1.6); if (dn < 12) H.set(this.dh[dn++], o.x, o.y, o.z, 1.5, cP, al * .9); } this.drop[i] = L.filter(o => o.t < 7 && (o.end || 0) < .4); }); if (this.dropT < 0) this.dropT = .62; } this.dots.end(); while (dn < 12) H.set(this.dh[dn++], 0, 0, 0, 0, cP, 0);
    this.trail.push(V(p.x, p.y + .62, p.z), p.fl || p.ride === 'cyc' || p.ride === 'fly', t);
  }
}
Object.assign(View1.prototype, OPENING, KNOBS, STORM, LINAC);
