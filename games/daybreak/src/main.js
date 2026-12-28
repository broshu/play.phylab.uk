// Sky Isles, Level 2: Daybreak. Camera, controls, and the course of the game
import * as T from 'three';
import { U, makeNoise, clamp, lerp, sm, col } from './gfx.js';
import * as K from './level.js';
import * as Road from './track.js';
import { create, enter, step, spot, solids, tubeAt, wave } from './world.js';
import { makeSky, setSky, exposure } from './sky.js';
import { Post } from './post.js';
import { Land } from './isle.js';
import { Walker } from './walker.js';
import { View } from './view.js';
import { POS, MAGC, AMB } from './view1.js';
import { Sound } from './audio.js';
import { pickAll } from './lod.js';
import { rest, settled, drawAll, speed } from '../../common/loading.js';
import { makePad } from '../../common/pad.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], qs = new URLSearchParams(location.search), TEST = qs.has('test'), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = (dt, r) => 1 - Math.exp(-dt * r), R1 = () => Math.random() * 2 - 1;
const canvas = $('#c'), sorry = () => { document.body.dataset.s = 'load'; window.stairs?.no('This device cannot run the game'); };
let R; try { R = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) { sorry(); throw e; }
R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.autoClear = false; R.setPixelRatio(1);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(52, 1.6, .12, 9000), post = new Post(R), snd = new Sound();
const SH = 27, sun = new T.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .045; sun.shadow.radius = 1.6; { const c = sun.shadow.camera; c.left = c.bottom = -SH; c.right = c.top = SH; c.near = 5; c.far = 260; } scene.add(sun, sun.target);
let sky, land, view, hero, w = create(0), skyT = 0, state = 'load', paused = false, touch = false;

// Where no grass grows: under everything that stands on an island, and along the way
const FEET = K.ISLES.map(i => K.STATIC.filter(b => b.y0 < i.y + .6 && b.y1 > i.y + .02 && Math.hypot((b.x0 + b.x1) / 2 - i.x, (b.z0 + b.z1) / 2 - i.z) < i.r + 3));
const DOORS = K.ISLES.map((_, i) => K.GATES.filter(g => [0, 2, 3, 4, 5, 6][g.n - 1] === i));
const near = (P, x, z) => { let m = 9; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], u = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)); m = Math.min(m, Math.hypot(x - a - u * (c - a), z - b - u * (d - b))); } return m; };
const avoid = (i, x, z, m) => FEET[i]?.some(a => x > a.x0 - m && x < a.x1 + m && z > a.z0 - m && z < a.z1 + m) || [K.PATHS[i], K.PATHS2[i]].some(P => P && near(P, x, z) < .64 + m) || DOORS[i].some(g => Math.abs(g.d === 'x' ? x - g.x : z - g.z) < .62 + m && Math.abs(g.d === 'x' ? z - g.z : x - g.x) < g.w / 2 + .6 + m) || (i === 6 && Math.hypot(x - K.RING.x, z - K.RING.z) < 1.7 + m);
export async function load(tick) {
  await makeNoise(p => tick(p * .36)); sky = makeSky(R); scene.add(sky.mesh); await tick(.42); land = new Land(scene); await tick(.50); await land.grass(avoid, rest); land.gd = Q[qn].gd; await tick(.68); await document.fonts?.load('400 200px T', 'NS123456').catch(() => { }); view = new View(scene, land); const L = view.stages(); for (let i = 0; i < L.length; i++) { view[L[i]](); await tick(.68 + .30 * (i + 1) / L.length); } hero = new Walker(scene); await tick(1);
}

// ———————————— Camera ————————————
const C = { yaw: 0, pitch: .4, dist: 7, zoom: 1, man: 9, zk: '', ease: 0, t: 0, dt: .016, tg: V(), cut: true, fade: 0, fc: [0, 0, 0], shake: 0, mix: 0, from: null, moving: false, off: V(), k: {} };
function zone() { // the camera that suits a place: name, angle from above, distance, and if it matters a direction and something to keep in view
  const p = w.p, r = w.room; if (p.ride === 'bike') { const b = w.bike, q = Road.road(Math.min(Road.LEN, b.s + 3 + Math.max(0, b.v) * .42)); return { k: 'bike', a: 11, d: 7.0 + 1.5 * clamp(b.v / 14), yaw: -q.th, up: .45, aside: [Math.cos(b.th) * b.n, Math.sin(b.th) * b.n] }; } if (w.lift.mode === 'go') return { k: 'up', a: 8, d: 11.5, yaw: 0, up: 1.1 };
  if (r === 0 && p.z > 12.6 && p.x < 12) return p.z > 34.6 ? { k: 'start', a: 15, d: 9.6, yaw: 0, up: .7 } : { k: 'open', a: 29, d: 10.6, yaw: 0, up: .5 };
  if (r === 0) return K.FIELDS.some(f => p.x > f.x0 - 4.4 && p.x < f.x1 + .4) ? { k: 'gap', a: 17, d: 9.4, yaw: -.98, up: .3 } : { k: 'isle', a: 17, d: 7.4 };
  if (r === 1) return p.z < -12.6 ? { k: 'pier', a: 11, d: 8.8, yaw: 0, up: 1.1 } : p.z < -7.4 ? { k: 'sock', a: 20, d: 9.2, yaw: 0, see: [62, -14], s: .32 } : { k: 'isle2', a: 17, d: 8 };
  if (r === 2) return p.x < 47.4 && p.y < 43.6 ? { k: 'in3', a: 15, d: 8.6, yaw: -1.30, up: .4 } : p.y > 43.6 ? { k: 'top', a: 13, d: 9.4, up: .5 } : p.z < -42.4 ? p.x < 60.3 && p.z > -47.6 ? { k: 'rack', a: 21, d: 9.8, yaw: 0, up: .5, see: [55.6, -47], s: .5, turn: 1 } : { k: 'rail', a: 25, d: 12.6, yaw: 0, up: .6, see: [62.4, -50], s: .45, turn: 1 } : { k: 'far', a: 17, d: 8, up: .5 };
  if (r === 3) return p.y > 42.6 && !p.ride ? { k: 'cyc', a: 41, d: 11.6, yaw: 0, see: [97, -64], s: .45 } : { k: 'isle4', a: 19, d: 8.4 };
  if (r === 4) return p.z < -87 && p.z > -99.5 ? { k: 'fnt', a: 21, d: 11.4, yaw: 0, see: [98, -96.6], s: .42 } : p.z < -99 ? { k: 'lift', a: 33, d: 9 } : { k: 'isle5', a: 17, d: 8.8 };
  const q = Math.hypot(p.x - K.RING.x, p.z - K.RING.z); return p.y > 70 && q < 11 ? { k: 'gang', a: 37, d: 9.2 } : q < 3.4 ? { k: 'hole', a: 50, d: 10.5 } : { k: 'ring', a: 15, d: 9.8, up: 1.1 };
}
const BLOCK = [...K.GATES, { ...K.PAVILION }, { x: K.BRIDGE.b.x, y: 45.68, z: K.BRIDGE.b.z, d: 'z', w: 7.4, t: 2.3 }, { x: K.BRIDGE.e.x, y: 45.75, z: K.BRIDGE.e.z, d: 'z', w: 5.4, t: 2.9 }].map(b => ({ ...b, f: 0 }));
const orbit = (t, yaw, pitch, d) => V(t.x + d * Math.sin(yaw) * Math.cos(pitch), t.y + d * Math.sin(pitch), t.z + d * Math.cos(yaw) * Math.cos(pitch));
const MENU = t => ({ p: V(-1.4 + Math.sin(t * .13) * .35, 47.6 + Math.sin(t * .17) * .1, 49), t: V(-4.6, 48.05, 31), fov: 42 });      // the left half stays calm: the title stands there
// Short looks at something: from where, at what, for how long
const LOOK = { 1: { p: [70, 82, -2], t: [17, 38, -62], f: 54, d: 5.6 }, 2: { p: [50.4, 49.4, -34.2], t: [57.6, 42, -50], f: 56, d: 4.6 }, 3: { p: [88.4, 51.6, -45.4], t: [98.4, 41.8, -65], f: 54, d: 4.4 }, 4: { p: [93.4, 45.2, -84.2], t: [97.6, 40.4, -97.4], f: 56, d: 4.4 }, ember: { p: [95.4, 43.6, -90.4], t: [100.7, 40.2, -101.6], f: 52, d: 4 }, pour: { p: [111, 71.8, -136.2], t: [100.4, 66.4, -154.6], f: 54, d: 5 } }; let peek = null;
const FIN = [{ p: [107.6, 72.6, -145.4], t: [100, 67.2, -156], f: 56 }, { p: [101.6, 65.8, -140.3], t: [99.4, 73, -158], f: 62 }, { p: [58, 75, 76], t: [80, 60, -90], f: 58 }];
function cine() { // camera of the story: position, target, field of view, and its share
  if (state === 'menu') return { ...MENU(C.t), w: 1 };
  if (state === 'end' || w.won) { const t = w.wonT, a = sm(2.6, 7.4, t), b = sm(8.4, 18, t), L = (k, i) => lerp(lerp(FIN[0][k][i], FIN[1][k][i], a), FIN[2][k][i], b), q = Math.sin(t * .05) * 4 * b, s = Math.sin(t * .35) * 1.6 * (1 - a); return { p: V(L('p', 0) + q + s, L('p', 1) + 9 * Math.sin(Math.PI * b) * (1 - b), L('p', 2) - s), t: V(L('t', 0), L('t', 1), L('t', 2)), fov: lerp(lerp(FIN[0].f, FIN[1].f, a), FIN[2].f, b), w: sm(.2, 1.9, t) }; }
  if (peek) { const q = LOOK[peek.r]; peek.t += C.dt; if (C.moving && peek.t > 1 && peek.t < q.d - 1) peek.t = q.d - 1; const k = sm(0, 1, peek.t) * (1 - sm(q.d - 1, q.d, peek.t)); if (peek.t > q.d) peek = null; return { p: V(...q.p), t: V(...q.t), fov: q.f, w: k, soft: 1 }; }
  return null;
}
// Views that hold while a machine is at work
function hold(dt, P, L, fov) {
  const p = w.p, c = w.cyc, k = C.k, on = (n, v, a, b) => { k[n] = clamp((k[n] || 0) + (v ? dt / a : -dt / b)); return sm(0, 1, k[n]); }, mix = (q, pos, at, f) => { if (q <= 0) return; P.lerp(pos, q); L.lerp(at, q); fov = lerp(fov, f, q); };
  { // the accelerator from the side: along with him up the ramp, then a wide view of the whole jump
    const go = p.ride === 'linac', fly = p.ride === 'toss', u = (p.x - 60) * .4; if (go || fly) { const a = go ? V(61.6 + u * 1.5, 46.2, -39.9) : V(77.4, 46.6, -33.6), b = go ? V(62.4 + u * 1.2, 44, -50.6) : V(77.8, 43.6 + Math.min(0, p.y - 42) * .5, -50.6); if (!(C.rt > 0)) { C.rp = a; C.rl = b; } else { const q = ease(dt, fly ? 2.6 : 5); C.rp.lerp(a, q); C.rl.lerp(b, q); } C.rt = fly ? .75 : .3; } else C.rt = Math.max(0, (C.rt || 0) - dt); if (C.rp) mix(on('rail', C.rt > 0, .8, 1.1), C.rp, C.rl, 58 + 5 * (C.kick || 0)); }
  const ch = c.mode === 'charge' || c.mode === 'spin'; mix(on('cyc', ch, .9, .5), V(96, 58.4, -55.6), V(97.1, 43, -64.6), 46);
  if (p.ride === 'fly') { C.fy = (C.fy ?? p.y) + (p.y - (C.fy ?? p.y)) * ease(dt, 6); C.fl = V(p.x - 2.2, C.fy + 4.4 + 2.6 * sm(-81, -67, p.z), p.z + 9.4); C.ft = V(p.x, C.fy - 1.6, p.z - 9); } else C.fy = undefined; mix(C.fl ? on('fly', p.ride === 'fly', .35, 1) : 0, C.fl || P, C.ft || L, 58); return fov;
}
function camera(dt) {
  const p = w.p, z = zone(), cut = C.cut; C.cut = false; if (cut) { C.snap = true; C.k = {}; C.fl = null; C.rt = 0; }
  if (z.k !== C.zk || cut) { C.zk = z.k; C.ease = 1.5; if (cut) { C.pitch = z.a * D; C.dist = z.d * C.zoom; C.yaw = p.dir; C.man = 9; } }
  C.man += dt; if (C.ease > 0 && C.man > .25) { C.ease -= dt; C.pitch += (z.a * D - C.pitch) * ease(dt, 3.2); }
  const ride = !!p.ride; if (z.yaw !== undefined && ((!C.moving || z.turn) && C.man > 1.4 || ride && C.man > .5)) C.yaw += wrap(z.yaw - C.yaw) * ease(dt, ride ? 2.6 : C.moving ? .9 : 1.3);
  C.dist += (z.d * C.zoom - C.dist) * ease(dt, 2.4);
  if (C.moving && C.man > .9 && !ride) C.yaw += Math.sin(wrap(p.dir - C.yaw)) * 1.25 * sm(.9, 1.9, C.man) * dt * (z.see ? .07 : 1);      // while walking the camera slowly turns behind him
  C.yaw = wrap(C.yaw); C.pitch = clamp(C.pitch, -.16, 1.42);
  { const o = z.see ? V(clamp((z.see[0] - p.x) * z.s, -4.4, 4.4), 0, clamp((z.see[1] - p.z) * z.s, -3.4, 3.4)) : V(); o.y = z.up || 0; if (z.aside) { o.x -= z.aside[0] * .55; o.z -= z.aside[1] * .55; } C.off.lerp(o, cut ? 1 : ease(dt, z.aside ? 5 : 1.7)); }
  const H = V(p.x + C.off.x, hero.a.y + .98 - .15 * sm(.9, 1.4, C.pitch) + C.off.y, p.z + C.off.z); if (cut) C.tg.copy(H); else { C.tg.x += (H.x - C.tg.x) * ease(dt, 15); C.tg.z += (H.z - C.tg.z) * ease(dt, 15); const dy = H.y - C.tg.y; C.tg.y += dy * ease(dt, 5 + Math.min(22, Math.abs(dy) * 7)); }
  const P = orbit(C.tg, C.yaw, C.pitch, C.dist);
  for (const i of K.ISLES) { const r = Math.hypot(P.x - i.x, P.z - i.z); if (r < i.r + 2 && C.tg.y > i.y) P.y = Math.max(P.y, i.y + .42 * sm(i.r + 2, i.r - 1, r)); }      // never under the ground
  const L = C.tg.clone(); let fov = hold(dt, P, L, 52); const c = cine(); if (c) { C.mix = c.w; P.lerp(c.p, c.w); L.lerp(c.t, c.w); fov = lerp(fov, c.fov, c.w); } else if (C.from) { C.from.k += dt / 2.4; const k = 1 - sm(0, 1, C.from.k), m = MENU(C.from.t); P.lerp(m.p, k); L.lerp(m.t, k); fov = lerp(fov, m.fov, k); if (C.from.k >= 1) C.from = null; }
  C.fast = (C.fast || 0) + ((p.ride === 'bike' ? clamp((w.bike.v - 4) / 9) : 0) - (C.fast || 0)) * (cut ? 1 : ease(dt, 2.2)); fov += 9 * C.fast; C.kick = Math.max(0, (C.kick || 0) - dt * 3.2); C.shake = Math.max(0, C.shake - dt * 2.2); const a = C.shake * C.shake * .22, t = C.t * 33; P.x += Math.sin(t * 1.1) * a; P.y += Math.sin(t * 1.37 + 1) * a; L.x += Math.sin(t * .93 + 2) * a;
  cam.fov = cam.aspect < 1.5 ? fov / lerp(1, .84, clamp((1.5 - cam.aspect) * 2)) : fov; cam.position.copy(P); cam.lookAt(L); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); U.uCam.value.copy(cam.position);
  // a gate or a roof he has walked through fades while it stands between him and the camera
  { const N = BLOCK.map(b => { const x = b.d === 'x', c = x ? P.x - b.x : P.z - b.z, q = x ? L.x - b.x : L.z - b.z; let v = 0; if (b.r) v = sm(b.r + 2.6, b.r + 1.2, Math.hypot(P.x - b.x, P.z - b.z)) * (P.y < b.y + 8 ? 1 : 0); else if (c * q < 0 && !(b.still && w.p.ride)) { const k = c / (c - q), o = x ? lerp(P.z, L.z, k) - b.z : lerp(P.x, L.x, k) - b.x, y = lerp(P.y, L.y, k); v = Math.abs(o) < b.w / 2 + 3.4 && y < b.y + 10 && y > b.y - 1 && Math.abs(q) > (b.f > .5 ? .6 : 1.2) ? 1 : 0; } b.f = cut ? v : (b.f || 0) + (v - (b.f || 0)) * ease(dt, 7); return b; }).sort((a, b) => b.f - a.f); for (let i = 0; i < 2; i++) { const b = N[i], a = U.uGa.value[i], h = U.uGh.value[i], W = (b.w || 0) / 2 + 1.5; a.set(b.x, b.y + 5.5, b.z, b.f > .01 ? b.f * 1.02 : 0); if (b.r) h.set(b.r + .5, 5.05, b.r + .5); else if (b.d === 'x') h.set(.85, 5.05, W); else h.set(W, 5.05, b.t || .85); } }
  U.uHk.value += ((p.hold ? .5 : p.ride === 'bike' ? 1.1 : 0) - U.uHk.value) * (cut ? 1 : ease(dt, 9)); U.uCut.value += ((c && c.w > .5 && !c.soft || C.k.cyc > .5 ? 0 : 1) - U.uCut.value) * (cut ? 1 : ease(dt, 7));
}
// ———————————— Light and weather ————————————
const SKY = [0, 1, 2, 3, 4, 5], skyTo = () => w.won ? 5 + 2 * sm(3.2, 19, w.wonT) : state === 'menu' ? 0 : SKY[w.room];
const lx = V(), ly = V(), lz = V();
function light() { // shadows follow the robot, in whole steps of the shadow map so that edges stand still
  sun.color.copy(U.uSunC.value); sun.intensity = 1.05; const c = C.tg.clone().addScaledVector(V(-Math.sin(C.yaw), 0, -Math.cos(C.yaw)), 7), d = U.uSun.value; if (state === 'menu') c.set(2, 46, 30); if (w.won && w.wonT > 3) c.set(100, 62, -150); lz.copy(d); lx.set(0, 1, 0).cross(lz).normalize(); ly.crossVectors(lz, lx); const q = SH * 2 / sun.shadow.mapSize.x, x = Math.round(c.dot(lx) / q) * q, y = Math.round(c.dot(ly) / q) * q, z = c.dot(lz);
  sun.target.position.set(0, 0, 0).addScaledVector(lx, x).addScaledVector(ly, y).addScaledVector(lz, z); sun.position.copy(sun.target.position).addScaledVector(d, 130); sun.target.updateMatrixWorld();
}
let ld = 0, mark = null, glow = 0;
export function tickWorld(dt, o = {}) { // bring the whole picture up to date with w
  C.t += dt; C.dt = dt; { const t = o.time ?? U.uTime.value + dt; U.uDt.value = clamp(t - U.uTime.value, 0, .05); U.uTime.value = t; } const to = skyTo(); skyT = o.cut ? to : skyT + clamp(to - skyT, -dt * .24, dt * (w.won ? .3 : .24)); setSky(skyT); w.sky = skyT;
  { const a = Math.abs(w.p.q || 0), c = U.uHeroC.value; glow = Math.max(0, glow - dt * 5); c.setRGB(.42, .05, .02).multiplyScalar(a); c.r += glow * 2.4; c.g += glow * .9; c.b += glow * .6; if (a > .3 && Math.random() < dt * 9 * a) view.burst(V(w.p.x + R1() * .35, w.p.y + .3 + Math.random() * .8, w.p.z + R1() * .35), 3, col(POS, 1.8), .9, { life: .28, size: .06 }); }
  const env = sky.env(skyT); if (scene.environment !== env) scene.environment = env; scene.environmentIntensity = .55;
  mark = null; if (w.p.hold && !w.p.hold.L && state === 'play') { const S = solids(w), s = spot(w, S); if (s) mark = { ...s, gy: under(s, S) }; }
  hero.update(w, dt, { land: ld, moving: C.moving && !w.p.ride, cheer: w.won && w.wonT > .6 || C.joy > 0, roll: w.p.ride === 'bike' ? w.bike.roll : 0 }); C.joy = Math.max(0, (C.joy || 0) - dt); ld = 0; camera(dt); { const f = view.focus ||= V(), q = peek && peek.t < LOOK[peek.r].d - 1 ? V(...LOOK[peek.r].p).lerp(V(...LOOK[peek.r].t), .5) : V(w.p.x, w.p.y, w.p.z); if (C.snap || f.distanceTo(q) > 90) f.copy(q); else f.lerp(q, ease(dt, 4)); } view.update(w, dt, hero, mark); land.update(w, cam.position); light(); if (o.cut || ++C.n % 2 === 0 || !C.n) pickAll(cam);
  track(o.cut || C.snap); const F = post.F; F.uVig.value = .5; C.fade = Math.max(0, C.fade - dt * 1.9); F.uFade.value.set(...C.fc, sm(0, 1, C.fade));
}
C.n = 0;
const under = (b, S) => { let y = -99; for (const L of [K.STATIC, S]) for (const s of L) if (s.item !== w.p.hold && b.x + b.w > s.x0 && b.x - b.w < s.x1 && b.z + b.w > s.z0 && b.z - b.w < s.z1 && s.y1 < b.y + .02 && s.y1 > y) y = s.y1; for (const i of K.ISLES) if (K.onIsle(i, b.x, b.z) && i.y < b.y + .02 && i.y > y) y = i.y; return y; };
// How far each large moving thing went this frame: the picture is made of many frames laid over each other, and has to follow them
const HP = new T.Matrix4(), HM = { m: new T.Matrix4(), c: new T.Vector4() }, BX = new Map(); let boxes = [];
function track(cut) {
  const M = hero.bodyG.matrixWorld; HM.m.copy(M).invert().premultiply(HP); if (cut) HM.m.identity(); HP.copy(M); HM.c.set(w.p.x, hero.a.y, w.p.z, .56); boxes = [];
  const q = (k, g, x, y0, y1, z) => { g.updateWorldMatrix(true, false); const m = g.matrixWorld, e = m.elements; let b = BX.get(k); if (!b) BX.set(k, b = { a: V(), b: V(), m: new T.Matrix4(), p: m.clone() }); const go = !cut && g.visible && !b.p.equals(m); if (go) { b.m.copy(m).invert().premultiply(b.p); b.a.set(e[12] - x, e[13] + y0, e[14] - z); b.b.set(e[12] + x, e[13] + y1, e[14] + z); boxes.push(b); } b.p.copy(m); };
  q('mag', view.mag, .42, -.6, .6, .42); for (const t of view.tb) if (t.moving) q('tb' + t.i, t.g, 1.7, -1.2, 1.7, 1.7); if (w.p.ride === 'bike') q('bike', view.bike, 1.4, .03, 1.62, 1.4); if (w.p.x > 40 && w.p.x < 84 && w.p.ride !== 'bike') q('wh', view.wheel, 1.06, -1.06, 1.06, .12); if (w.room === 4) view.btl.forEach((b, i) => q('co' + i, b.g, .5, -1.7, 1.8, 1.8)); if (w.p.x < 20) { q('brb', view.brB, 3.1, -.5, .1, 2.6); q('bre', view.brE, 2.3, -.45, .1, 2.6); } q('lift', view.lf, 2.3, -3.2, 2.2, 2.3); if (w.room === 5) q('dm', view.dmg, .12, -.2, .95, .12);
  if (Math.abs(view.mA - (w.flip > 0 ? 0 : Math.PI)) > .002) { view.big.forEach((m, i) => m.j && q('bm' + i, m.g, 3.7, -1.4, 1.4, 3.7)); q('mini', view.mini, .5, -.2, .2, .5); } for (const m of view.mk) if (m.k > .1) q('mk' + view.mk.indexOf(m), m.g, .24, -.35, .5, .24);
}
export const draw = (cut = false) => { post.render(scene, cam, { rays: 1, bloom: .21, exp: exposure * .76, flare: .7, cut: cut || C.snap, hero: HM, boxes }); C.snap = false; };
const still = () => { if (state === 'load' || !view) return; U.uDt.value = 0; C.snap = true; for (let i = 0; i < 12; i++) draw(); };      // when the window or the quality changes while paused: draw one clean picture

// ———————————— Course of the game ————————————
const store = { get() { try { return JSON.parse(localStorage.getItem('sky-isles-daybreak')) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem('sky-isles-daybreak', JSON.stringify({ ...store.get(), ...v })); } catch { } } };
const keys = {}, inp = { jump: false, act: false }, joy = { x: 0, y: 0 }, stick = { x: 0, y: 0 }; let drops = 0, tipK = '';
const look = r => { if (LOOK[r]) peek = { r, t: 0 }; };
function events() {
  const p = w.p, foot = V(p.x, p.y + .05, p.z), chest = V(p.x, p.y + .6, p.z), B = (...a) => view.burst(...a), dust = col('#fff4ea', .34), P = (o, y = 0) => V(o.x, o.y + y, o.z), coral = k => col(POS, k), jolt = (a, b, n = 3, life = .3) => { for (let i = 0; i < n; i++) view.bolts.strike(4 + i, V(a.x + R1() * .2, a.y, a.z + R1() * .2), V(b.x + R1() * .12, b.y + R1() * .3, b.z + R1() * .12), life * (.6 + Math.random() * .6), 1); };
  for (const e of w.ev) {
    if (e.t === 'land') { ld = e.v; if (e.v > 5) B(foot, Math.min(16, e.v * 1.2 | 0), dust, 1.5, { up: 1, flat: 1.6, life: .7, size: .3 }); if (e.v > 13) C.shake = Math.max(C.shake, .5); }
    if (e.t === 'thud') { B(P(e.o).setY(e.o.y + .05), 14, dust, 1.7, { up: 1, flat: 1.6, life: .7, size: .34, w: .7 }); C.shake = Math.max(C.shake, Math.min(.5, e.v * .035)); }
    if (e.t === 'touch') { const d = K.DOMES[e.i] || (e.i === 3 ? { x: w.bike.x, y: w.bike.y - .9, z: w.bike.z } : e.i === 4 ? { x: K.PAD.x, y: K.PAD.y - 1.4, z: K.PAD.z } : { x: K.CYC.x, y: K.CYC.y - 1.3, z: K.CYC.z }); jolt(V(d.x, d.y + 1.5, d.z), chest, 4, .4); B(chest, 34, coral(1.9), 2.6, { life: .5, size: .085, w: .5, wy: .8 }); glow = .7; C.shake = Math.max(C.shake, .25); }
    if (e.t === 'zap') { B(V(p.x, p.y + .2, p.z), 30, coral(1.8), 3.4, { up: 1, life: .4, size: .075, w: .5 }); B(foot, 10, col('#ffffff', 1.6), 2, { life: .25, size: .09, w: .4 }); glow = .3; }
    if (e.t === 'pull') { B(P(e, 1.3), 26, col(AMB, 1.8), 2, { life: .6, size: .075, w: .4 }); view.pulse(e.k + '0'); C.shake = Math.max(C.shake, .2); }
    if (e.t === 'push') { B(P(e, e.id[0] === 'c' ? 1.4 : 1.2), 14, col(AMB, 1.6), 1.6, { life: .45, size: .065, w: .3 }); for (const k of e.id === 'mix' ? ['e2', 'b2'] : e.id === 'tune' ? ['t'] : []) view.pulse(k); if (e.id[0] === 'c') { B(V(e.x, 39.4, -96.1), 12, dust, 1.4, { up: 1, flat: 1.6, life: .7, size: .28, w: .5 }); C.shake = Math.max(C.shake, .18); } }
    if (e.t === 'stop') { const q = Road.road(Road.STOPS[e.i]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; B(V(q.x + Math.cos(a) * 2.9, Road.Y + 3.7, q.z + Math.sin(a) * 2.9), 5, col(AMB, 2.2), 1.6, { life: .9, size: .08, w: .4 }); } } if (e.t === 'flip') { B(V(K.TURN.x, K.TURN.y + 1.05, K.TURN.z), 24, col(MAGC, 1.8), 1.8, { life: .5, size: .07, w: .4 }); C.shake = Math.max(C.shake, .15); }
    if (e.t === 'clang') { const c = e.k === 'b' ? col(MAGC, 2) : coral(1.9), W = K.BRIDGE[e.k]; for (const s of [-1, 1]) { B(V(e.x + s * (W.w - .5), e.y, e.z), 22, c, 2.6, { life: .5, size: .08, w: .6 }); for (const f of [-1, 1]) B(V(e.x + s * W.w * .5, e.y, e.z + f * W.l), 8, dust, 1.6, { up: 1, flat: 1.6, life: .7, size: .3, w: .8 }); } C.shake = Math.max(C.shake, .42); }
    if (e.t === 'tip') { C.shake = Math.max(C.shake, .4); } if (e.t === 'dock') { B(foot, 20, dust, 2, { up: 1, flat: 1.8, life: .8, size: .34, w: 2 }); C.shake = Math.max(C.shake, .25); }
    if (e.t === 'set' && e.rail) B(P(e), 26, col(AMB, 1.6), 2.2, { life: .5, size: .07, w: .5 });
    if (e.t === 'gap') { const [x, y, z] = K.onRail(e.s), q = V(x, y, z), good = e.g > .5; view.boost(e.s, good); if (good) { B(q, 52, col(AMB, 2.3), 4.6, { life: .5, size: .075, w: .5 }); B(q, 16, coral(2), 3, { life: .4, size: .08 }); for (let i = 0; i < 3; i++) { const a = Math.random() * 6.3, r = K.RAIL.r, c = V(0, Math.cos(a) * r, Math.sin(a) * r); view.bolts.strike(7 + i, q.clone().add(c).add(V(-.18, -.09, 0)), q.clone().add(c).add(V(.18, .09, 0)), .2, 1.6); } C.shake = Math.max(C.shake, .20 + .07 * e.e); C.kick = 1; } else B(q, 7, col('#cfc8de', .6), 1, { life: .5, size: .07 }); }
    if (e.t === 'toss') { const [x, y, z] = K.onRail(K.RAIL.len); view.boost(K.RAIL.len, true); B(V(x, y, z), 40 + 14 * e.e | 0, col(AMB, 2.2), 3 + e.e, { life: .7, size: .09, w: .8 }); B(V(x, y, z), 30, dust, 3, { life: .9, size: .4, w: 1 }); C.shake = Math.max(C.shake, .3 + .1 * e.e); C.kick = 1; }
    if (e.t === 'spill') { B(foot, 14, dust, 1.6, { up: 1, flat: 1.6, life: .7, size: .3 }); C.shake = Math.max(C.shake, .2); } if (e.t === 'caught') { C.yaw = -1.3; C.joy = 1.8; B(foot, 46, dust, 3, { up: 1, flat: 2, life: 1, size: .42, w: 1 }); B(V(K.TARGET.x + .5, K.TARGET.y + .2, K.TARGET.z), 60, col(AMB, 2.2), 3.2, { life: .9, size: .08, w: 1.2 }); C.shake = Math.max(C.shake, .45); }
    if (e.t === 'kick') { const y = K.CYC.y + .75; for (let i = 0; i < 3; i++) view.gapB.strike(i, V(e.x + R1() * .25, y + R1() * .3, K.CYC.z - .24), V(e.x + R1() * .25, y + R1() * .3, K.CYC.z + .24), .16, 1.6); B(V(e.x, y, K.CYC.z), 14, coral(2), 2.2, { life: .35, size: .08 }); C.shake = Math.max(C.shake, .16 + .2 * e.k / e.n); if (e.k === 1) { view.pulse('e2'); view.pulse('b2'); } }
    if (e.t === 'fling') { C.shake = Math.max(C.shake, .5); B(chest, 40, coral(2), 3, { life: .6, size: .08 }); } if (e.t === 'mark') { B(P(e), 26, col('#ffffff', .4), 2.4, { up: 1, flat: 1.4, life: 1, size: .5 }); } if (e.t === 'made') { C.yaw = 0; C.joy = 1.6; B(foot, 40, dust, 2.6, { up: 1, flat: 1.8, life: .9, size: .4, w: 1 }); }
    if (e.t === 'ember') { look('ember'); C.shake = Math.max(C.shake, .3); B(V(K.FNT.M, K.FNT.y, K.FNT.z), 90, col(AMB, 2.2), 3.4, { life: 1, size: .1, w: 1 }); } if (e.t === 'rise') C.shake = Math.max(C.shake, .4); if (e.t === 'pour') look('pour');
    if (e.t === 'win') { const q = K.RING; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; B(V(q.x + Math.cos(a) * q.R, q.y, q.z + Math.sin(a) * q.R), 9, col(AMB, 2.4), 3.2, { life: 1.2, size: .1, w: .8 }); } C.shake = 1; unlock(); setTimeout(() => { if (w.won && state === 'play') { state = 'end'; document.body.dataset.s = 'end'; focus('#again'); } }, 15500); store.set({ won: 1, room: 0 }); peek = null; }
    if (e.t === 'fall') { C.cut = true; C.fade = 1; C.fc = [.95, .95, .98]; view.trail.clear(); } if (e.t === 'room') { chapter(e.r); stay = 0; look(e.r); store.set({ room: e.r, max: Math.max(store.get().max || 0, e.r) }); }
    if (e.t === 'drop') drops++; if (e.t === 'nope') { const q = $('#tip'); q.classList.remove('no'); void q.offsetWidth; q.classList.add('no'); }
    snd.sfx(e.t, e, w);
  }
  w.ev.length = 0;
}
// After a long while in one part, the thing that matters glitters now and then; in the opening after a few seconds. No words
let stay = 0, wink = 0; const top = s => ({ x: s.x, y: s.y + 1.1, z: s.z }), HINT = [
  w => w.p.z > 13.4 && w.p.x < 12 ? (k => w.pull[k] ? [] : [top(K.PULL[k])])(w.p.z > 25.2 ? 'b' : 'e') : w.p.x < 21 ? [{ ...K.DOMES[0], y: K.DOMES[0].y + 1.5 }] : w.flip < 0 ? [{ ...K.TURN, y: K.TURN.y + 1.05 }] : [{ ...K.DOMES[1], y: K.DOMES[1].y + 1.5 }],
  w => w.p.ride ? [] : [{ x: w.bike.x, y: w.bike.y + 1.4, z: w.bike.z }],
  w => { const on = w.rail.on.map(i => K.TUBES[i].L); for (const l of [3, 2, 4, 5].map(i => K.TUBES[i].L)) if (!on.includes(l)) return [w.tubes.find(t => t.L === l && t.at === 'rack')].filter(Boolean).map(t => tubeAt(w, t)); return [{ ...K.PAD, y: 41.6 }]; },
  () => [{ x: K.SLIDE.x[3], y: K.SLIDE.y + 1.2, z: K.SLIDE.z }], w => w.fnt.done ? [{ x: K.LIFT.x, y: 39.6, z: K.LIFT.a[1] }] : w.tune !== 3 ? [{ x: K.TUNE.x[w.tune], y: 39.8, z: K.TUNE.z }] : [{ x: K.COILS.x[w.co[1]], y: 40.2, z: -95.6 }], w => w.p.hold ? [{ x: K.RING.x, y: 71.9, z: K.RING.z }] : [{ x: w.items[0].x, y: w.items[0].y + .4, z: w.items[0].z }, { x: K.DEMO.x, y: 65.6, z: K.DEMO.z }]];
function nudge(dt) { if (state !== 'play' || w.won) return; stay += dt; if (stay > (w.room === 0 && w.p.z > 13.4 && w.p.x < 12 ? 9 : 150) && (wink -= dt) < 0) { wink = 3.2; for (const o of HINT[w.room](w)) view.burst(V(o.x, o.y, o.z), 18, col(AMB, 2.2), 1.1, { life: .9, size: .075, w: .7 }); } }
function chapter(r) { const e = $('#chap'); e.classList.remove('go'); e.innerHTML = `<b>${r + 1}</b><span>${K.ROOMS[r].name}</span>`; void e.offsetWidth; e.classList.add('go'); }
const VERB = { pull: 'Pull', push: 'Push', flip: 'Turn', ride: 'Ride', off: 'Get off', launch: 'Launch', tube: 'Lift', set: 'Place', long: 'Too long', back: 'Put back', spin: 'Ride', lift: 'Lift', drop: 'Put down' }, HIGH = { pull: 1.95, push: 1.62, flip: 1.7, launch: 2, ride: 1.95, off: 1.75, spin: 1.9, set: 1.05, long: 1.05, back: .6 }, q3 = V();
function tip() { // whatever can be done shows its key right there
  const n = state === 'play' && !w.won && !C.from && !(peek && peek.t < LOOK[peek.r].d - .8) ? w.near : null, e = $('#tip'), k = n && (n.t !== 'drop' || mark && drops < 3) ? n.t : '', kk = k === 'push' ? k + n.dir : k; if (kk !== tipK) { tipK = kk; if (k) e.querySelector('span').textContent = k === 'push' ? n.dir > 0 ? 'Push \u2192' : '\u2190 Push' : VERB[k]; e.classList.toggle('on', !!k); } const a = $('#tAct'), rides = w.p.ride === 'bike', v = rides && n?.t !== 'off' ? 'Slower' : n ? VERB[n.t] : ''; if (a.dataset.v !== v) { a.dataset.v = v; a.textContent = v || 'Use'; a.classList.toggle('dim', !v); $('#tJump').textContent = rides ? 'Faster' : 'Jump'; $('#touch').classList.toggle('ride', rides); }
  if (!k) return; if (k === 'drop') q3.set(mark.x, mark.gy + .25, mark.z); else if (k === 'lift') q3.set(n.o.x, n.o.y + n.o.h + .42, n.o.z); else if (k === 'tube') q3.set(n.x, n.y + (w.tubes[n.id].at === 'rail' ? 1.05 : .5), n.z); else q3.set(n.x, n.y + HIGH[k] + (k === 'push' && n.id[0] === 'c' ? .55 : 0), n.z); q3.project(cam); e.style.left = clamp((q3.x * .5 + .5) * 100, 6, 94) + '%'; e.style.top = clamp((.5 - q3.y * .5) * 100, 8, 90) + '%';
}
const focus = (s, n = 9) => setTimeout(() => { const e = $(s); if (!e) return; e.focus({ preventScroll: true }); if (document.activeElement !== e && n) focus(s, n - 1); }, 60);
// After Esc a browser waits more than a second before it will capture the mouse again: if it fails, try again a little later
function lock(n = 3) { if (touch || !canvas.requestPointerLock || document.pointerLockElement === canvas) return; const again_ = () => { if (n > 0) setTimeout(() => { if (state === 'play' && !paused && !w.won && document.hasFocus()) lock(n - 1); }, 650); }; try { const r = canvas.requestPointerLock(); r?.catch?.(again_); } catch { again_(); } }
const unlock = () => { if (document.pointerLockElement) document.exitPointerLock(); };
const wipe = () => { view.trail.clear(); view.flyT.clear(); view.pt = 0; hero.fresh = true; view.wayW = view.roadW = undefined; };
function start(room = 0) {
  const menu = state === 'menu' && room === 0; w = create(room); stay = 0; peek = null; C.from = null; if (menu) { C.from = { k: 0, t: C.t }; C.cut = true; } else { C.cut = true; C.fade = 1; C.fc = [.96, .95, .97]; if (state !== 'play') skyT = SKY[room]; look(room === 5 ? 'pour' : room); } state = 'play'; paused = false; tipK = ''; document.body.classList.remove('paused'); document.body.dataset.s = 'play'; for (const k in keys) keys[k] = false; wipe(); view.hot = 0; store.set({ room, max: Math.max(store.get().max || 0, room) }); chapter(room); snd.start(room); document.activeElement?.blur(); lock();
}
function again() { if (state !== 'play' || w.won) return; enter(w, w.room, false); C.cut = true; C.fade = 1; C.fc = [.96, .95, .97]; peek = null; wipe(); snd.sfx('reset'); }
function pause(v) { if (state !== 'play' || w.won || paused === v) return; paused = v; document.body.classList.toggle('paused', v); if (v) { for (const k in keys) keys[k] = false; joy.x = joy.y = held.act = held.jump = 0; unlock(); snd.pause(true); focus('#resume'); } else { snd.pause(false); document.activeElement?.blur(); lock(); } }
// The title screen. A part can be chosen there once it has been reached
function menu() { unlock(); state = 'menu'; paused = false; peek = null; w = create(0); C.cut = true; C.from = null; C.fade = 1; C.fc = [.96, .95, .97]; skyT = 0; wipe(); view.hot = 0; document.body.classList.remove('paused'); document.body.dataset.s = 'menu'; snd.pause(false); snd.menu(); const s = store.get(), r = s.room || 0; $('#go').textContent = r ? 'Continue' : 'Play'; $$('#rooms button').forEach((e, i) => { const seen = i <= (s.max || 0) || !!s.won; e.classList.toggle('on', i === r); e.classList.toggle('seen', seen); e.disabled = !seen; }); focus('#go'); }

// —— Keyboard and mouse ——
const KEY = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', KeyK: 'jump', KeyE: 'act', KeyJ: 'act', Enter: 'act' };
const press = k => { if (state !== 'play' || paused || w.won) return; if (w.p.ride === 'bike' && (k === 'jump' || w.near?.t !== 'off' || Math.abs(trigger()) > .1)) return; if (k === 'jump') inp.jump = true; else if (k === 'act') inp.act = true; };
// On the motorbike there are only two things to do: forward and back. Keys, stick, the triggers of a controller, or the two buttons of a touch screen, held down
const held = { act: 0, jump: 0 }, trigger = () => { for (const p of navigator.getGamepads?.() || []) if (p?.connected && p.mapping === 'standard') { const v = (p.buttons[7]?.value || 0) - (p.buttons[6]?.value || 0); if (Math.abs(v) > .06) return v; } return 0; };
const gas = () => clamp((keys.up ? 1 : 0) - (keys.down ? 1 : 0) + joy.y + stick.y + trigger() + held.jump - held.act, -1, 1);
const tell = { up: 0, down: 0, t: 0, v: false, hot: '' }; function rideTip(dt, th) { // which keys: at first, after a fall, when someone tries to steer, and while he drifts without the right key. After a fall that key also lights up
  const b = w.bike, on = w.p.ride === 'bike' && b.mode === 'go'; if (w.p.ride !== 'bike') tell.up = tell.down = tell.t = 0; let hot = '';
  if (on) { if (b.t < .1 && !tell.up && !tell.down) tell.t = 9; if (b.t < .1 && b.falls) tell.t = 4; if (th > .3) tell.up += dt; if (th < -.3) tell.down += dt; if (keys.left || keys.right || Math.abs(joy.x) > .6 || Math.abs(stick.x) > .7) tell.t = Math.max(tell.t, 2.5); const off = Math.abs(b.n) > .6 && Math.abs(b.f) > 1 && Road.field(b.s).e > .3; if (off && !(b.n < 0 ? tell.down : tell.up)) tell.t = Math.max(tell.t, 1.5); if (off && b.falls && tell.t > -6) { tell.t = Math.max(tell.t, .6); hot = b.n < 0 ? 's' : 'w'; } tell.t -= dt; }
  const v = on && tell.t > 0; if (v !== tell.v) { tell.v = v; $('#ride').classList.toggle('on', v); } if (hot !== tell.hot) { tell.hot = hot; const [f, b_] = $('#ride').children; for (const e of [f, $('#tJump')]) e.classList.toggle('hot', hot === 'w'); for (const e of [b_, $('#tAct')]) e.classList.toggle('hot', hot === 's'); }
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; snd.wake(); if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'play') { e.preventDefault(); pause(!paused); } return; } if (e.code === 'KeyM') return mute();
  if (state !== 'play' || paused) return; const k = KEY[e.code]; if (k) { e.preventDefault(); if (!e.repeat) { keys[k] = true; press(k); } } else if (e.code === 'KeyR' && !e.repeat) again();
});
addEventListener('keyup', e => { const k = KEY[e.code]; if (k) keys[k] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); }); addEventListener('contextmenu', e => e.preventDefault());
const turn = (dx, dy, k = 1) => { if (state !== 'play' || paused || w.won) return; C.yaw -= dx * .0031 * k; C.pitch += dy * .0026 * k; C.man = 0; };
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && state === 'play' && !paused && !w.won && !touch) pause(true); });
addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) turn(clamp(e.movementX, -140, 140), clamp(e.movementY, -140, 140)); });
let drag = null; canvas.addEventListener('mousedown', e => { if (state !== 'play' || paused || touch) return; if (document.pointerLockElement === canvas) { if (e.button === 0) press('act'); } else { drag = [e.clientX, e.clientY]; lock(); } }); addEventListener('mousemove', e => { if (drag && document.pointerLockElement !== canvas) { turn(e.clientX - drag[0], e.clientY - drag[1], 1.4); drag = [e.clientX, e.clientY]; } }); addEventListener('mouseup', () => drag = null);
addEventListener('wheel', e => { if (state === 'play' && !paused) C.zoom = clamp(C.zoom * Math.exp(e.deltaY * .0009), .6, 1.7); }, { passive: true });
// —— Touch ——  the left half is a stick, dragging on the right half turns the camera
const useTouch = () => { if (touch) return; touch = true; document.body.classList.add('touch'); resize(); }; if (matchMedia('(hover:none) and (pointer:coarse)').matches) setTimeout(useTouch); addEventListener('touchstart', useTouch, { once: true, passive: true });
let rot = false; const pt = e => rot ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY], tp = { mv: null, lk: null }, sk = $('#stick');
$('#pad').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || state !== 'play') return; e.preventDefault(); const [x, y] = pt(e), L = x < (rot ? innerHeight : innerWidth) * .45; try { $('#pad').setPointerCapture(e.pointerId); } catch { } if (L && !tp.mv) { tp.mv = { id: e.pointerId, x, y }; sk.style.left = x + 'px'; sk.style.top = y + 'px'; sk.classList.add('on'); sk.firstElementChild.style.transform = ''; } else if (!tp.lk) tp.lk = { id: e.pointerId, x, y }; });
$('#pad').addEventListener('pointermove', e => { const [x, y] = pt(e); if (tp.mv?.id === e.pointerId) { const M = 52; let dx = x - tp.mv.x, dy = y - tp.mv.y; const d = Math.hypot(dx, dy); if (d > M) { dx *= M / d; dy *= M / d; } sk.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; const k = d < 7 ? 0 : 1; joy.x = dx / M * k; joy.y = -dy / M * k; } else if (tp.lk?.id === e.pointerId) { turn(x - tp.lk.x, y - tp.lk.y, 1.9); tp.lk.x = x; tp.lk.y = y; } });
const lift = e => { if (tp.mv?.id === e.pointerId) { tp.mv = null; joy.x = joy.y = 0; sk.classList.remove('on'); } if (tp.lk?.id === e.pointerId) tp.lk = null; }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('#pad').addEventListener(n, lift);
for (const e of $$('#touch button')) { const k = e.dataset.k; e.addEventListener('pointerdown', v => { v.preventDefault(); e.classList.add('on'); held[k] = 1; press(k); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, () => { e.classList.remove('on'); held[k] = 0; }); }
// —— Gamepad ——  see common/pad.js
const gamepad = makePad({ screen: () => state === 'play' ? (paused ? 'pause' : w.won ? '' : 'play') : state, stick, turn, jump: () => press('jump'), act: () => press('act'), again, pause, wake: () => snd.wake(), zoom: k => { C.zoom = clamp(C.zoom * k, .6, 1.7); } });
function moveIn() { let x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + joy.x + stick.x, y = (keys.up ? 1 : 0) - (keys.down ? 1 : 0) + joy.y + stick.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (w.won || C.from && C.from.k < .3) x = y = 0; C.moving = l > .12 && !w.won; const s = Math.sin(C.yaw), c = Math.cos(C.yaw); return [x * c - y * s, -x * s - y * c]; }

// —— Buttons ——
function mute() { snd.mute(!snd.muted); for (const e of $$('.bSnd')) e.textContent = snd.muted ? 'Sound: off' : 'Sound: on'; }
// lo: keep at least this sharpness, rather a few frames fewer; ms: time per frame to aim for when there is power to spare; slow: the longest a frame may take to keep lo; min: never below; d: highest pixel ratio; c: width of the clouds; sh: shadow map; gd: density of the grass
const Q = { Ultra: { lo: .67, ms: 14, slow: 28, min: .5, d: 2, c: 720, sh: 3072, gd: 1 }, High: { lo: .6, ms: 13, slow: 20, min: .42, d: 1.6, c: 600, sh: 2048, gd: .7 }, Smooth: { lo: .5, ms: 11, slow: 15, min: .36, d: 1.3, c: 480, sh: 2048, gd: .4 } }; let qn = Object.keys(Q)[+qs.get('q') || 0] || 'Ultra';
function quality(n) { qn = n; const q = Q[n]; if (land) land.gd = q.gd; post.cloudW = q.c; const S = sun.shadow; if (S.mapSize.x !== q.sh) { S.mapSize.set(q.sh, q.sh); S.map?.dispose(); S.map = null; } perf.hold = 2; perf.lat = []; perf.fi = []; for (const e of $$('.bQ')) e.textContent = 'Graphics: ' + n; resize(); }
const full = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch?.(() => { });
$('#rooms').innerHTML = K.ROOMS.map((r, i) => `<button data-r="${i}"><b>${i + 1}</b>${r.name}</button>`).join(''); for (const e of $$('#rooms button')) e.onclick = () => { snd.wake(); snd.sfx('ui'); start(+e.dataset.r); };
$('#go').onclick = () => { snd.wake(); snd.sfx('ui'); start(store.get().room || 0); }; $('#again').onclick = () => { snd.sfx('ui'); store.set({ room: 0 }); start(0); }; $('#resume').onclick = () => pause(false); $('#redo').onclick = () => { pause(false); again(); }; for (const e of $$('.home')) e.onclick = menu; $('#bPause').onclick = e => { e.currentTarget.blur(); pause(true); };
for (const e of $$('.bSnd')) e.onclick = () => { snd.wake(); mute(); }; for (const e of $$('.bQ')) e.onclick = () => { const k = Object.keys(Q); quality(k[(k.indexOf(qn) + 1) % 3]); }; for (const e of $$('.bFull')) { if (!document.documentElement.requestFullscreen) e.hidden = true; e.onclick = full; } document.addEventListener('fullscreenchange', () => { for (const e of $$('.bFull')) e.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });

// ———————————— Picture quality ————————————
function resize() {
  const W = innerWidth, H = innerHeight; rot = touch && H > W; const x = rot ? H : W, y = rot ? W : H, a = $('#app').style; a.width = x + 'px'; a.height = y + 'px'; a.setProperty('--short', W + 'px'); document.body.classList.toggle('rot', rot); document.body.classList.toggle('low', y <= 460); const d = Math.min(devicePixelRatio || 1, Q[qn].d, Math.sqrt(5.6e6 / (x * y))); R.setSize(Math.round(x * d), Math.round(y * d), false); cam.aspect = x / y; post.W = canvas.width; post.H = canvas.height; post.dirty = true; fit(); if (paused) still();
}
addEventListener('resize', resize);
// While loading, time a frame of the heaviest places to learn how many pixels this device can draw; while playing, adjust by how long frames really take
const gl = R.getContext(), px4 = new Uint8Array(4), done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px4), FIX = +qs.get('scale') || 0;
const perf = { a: 5, c: 5, lat: [], fi: [], n: 0, hold: 0 }, fast = speed('sky-isles-daybreak-speed', gl);      // one frame takes about a + c × million inner pixels (ms)
addEventListener('pagehide', () => { if (state !== 'load' && !FIX) fast.set(qn, perf.a, perf.c); });
const mpx = () => canvas.width * canvas.height / 1e6, want = ms => Math.sqrt(Math.max(.02, (ms - perf.a) / perf.c) / mpx());
const pick = () => { const q = Q[qn], a = want(q.ms); return clamp(a >= q.lo ? a : Math.max(Math.min(q.lo, want(q.slow)), Math.min(q.min, want(q.slow * 1.5))), .34, 1); };
function fit() { const s = FIX || pick(); if (post.dirty || Math.abs(s - post.scale) > .02) { post.scale = s; post.dirty = false; post.alloc(); } }
async function warm(say) { // draw everything once, so that nothing has to be prepared during play
  tickWorld(.016, { cut: true }); const s = post.scale; post.scale = .12; post.alloc(); await drawAll({ R, scene, cam, post, draw: () => draw(true), say }); post.scale = s; post.alloc();
}
async function calibrate(say) {
  if (FIX) return; const old = fast.get(qn); if (old) { perf.a = old.a; perf.c = old.c; post.dirty = true; return fit(); }
  const mp = mpx(), t0 = performance.now(), B = [0, 1, 2, 4, 5]; let worst = 0, at = 1, n = 0; const set = s => { post.scale = s; post.alloc(); return mp * s * s; };
  const cost = async q => { w = create(q); C.cut = true; tickWorld(.016, { cut: true }); draw(true); await settled(gl); let m = 1e9; for (let i = 0; i < 4; i++) { const t = performance.now(); draw(false); done(); m = Math.min(m, performance.now() - t); await rest(); if (m > 250) break; } return m; };
  const s0 = Math.min(.5, Math.sqrt(1 / mp)), p0 = set(s0); for (const q of B) { const m = await cost(q); if (m > worst) { worst = m; at = q; } await say(++n / (B.length + 1)); if (m > 120 || performance.now() - t0 > 8000) break; }
  if (worst < 70) { const p1 = set(Math.min(1, s0 * 1.7)), m1 = await cost(at); perf.c = Math.max(.4, (m1 - worst) / (p1 - p0)); perf.a = Math.max(.5, worst - perf.c * p0); } else { perf.a = 0; perf.c = worst / p0; } perf.a = Math.min(perf.a, 12); perf.t = Math.round(performance.now() - t0); post.dirty = true; fit(); fast.set(qn, perf.a, perf.c); await say(1);
}
function probe() { // from handing a frame over until it is drawn
  const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!s) return; gl.flush(); const t0 = performance.now(), poll = () => { const d = performance.now() - t0; if (gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.SIGNALED || d > 400) { gl.deleteSync(s); perf.lat.push(d); } else setTimeout(poll, 1); }; setTimeout(poll, 1);
}
function adapt(dt) {
  if (FIX || document.hidden) return; perf.fi.push(dt * 1000); if (++perf.n % 12 === 0) probe(); if (perf.lat.length < 5) return; const mid = L => L.sort((a, b) => a - b)[L.length >> 1], ms = perf.ms = Math.min(mid(perf.lat) - 1.5, mid(perf.fi)); perf.lat = []; perf.fi = []; perf.hold--;
  const c = clamp((ms - perf.a) / (mpx() * post.scale ** 2), .1, 80); perf.c += (c - perf.c) * (c > perf.c ? .5 : .25); const k = pick() / post.scale, set = s => { post.scale = clamp(s, .34, 1); post.alloc(); };
  if (k < .94) { set(post.scale * Math.max(k, .85)); perf.hold = 4; } else if (k > 1.06 && perf.hold <= 0) { set(post.scale * Math.min(k, 1.12)); perf.hold = 3; }
}
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); const k = Object.keys(Q).indexOf(qn) + 1; if (k < 3) location.replace('?q=' + k); else sorry(); });

// ———————————— Main loop ————————————
export function sim(dt) { const [mx, mz] = moveIn(), n = Math.max(1, Math.ceil(dt * 118)), h = dt / n, th = w.p.ride === 'bike' && !w.won ? gas() : 0; for (let i = 0; i < n; i++) { step(w, { mx, mz, th, jump: inp.jump, act: inp.act }, h); inp.jump = inp.act = false; } rideTip(dt, th); events(); }
function tune(dt) { const b = snd.beat(); if (b === null || w.room !== 2 || w.rail.shot) return; const e = b - (w.ac - .5), d = e - Math.round(e); w.ac += d * Math.min(1, dt * 2.5); }      // the current swings with the beat of the music: with the right tubes the ball strikes every gap on the beat
let last = 0; function loop(now) { requestAnimationFrame(loop); const dt = clamp((now - last) / 1000, .001, .05); last = now; gamepad(dt); if (paused) return; tune(dt); sim(dt); tickWorld(dt); nudge(dt); tip(); if (!window.NODRAW) draw(); snd.update(dt, w, state); adapt(dt); }
async function boot() { // meanwhile the page shows the endless stairs (stairs.js)
  quality(qn); const S = window.stairs, tick = async p => { S?.set(p); await rest(); }, part = (a, b) => p => tick(a + (b - a) * p); snd.load();
  await tick(.01); await load(part(.01, .34)); await warm(part(.34, .88)); await calibrate(part(.88, 1)); await S?.end(); menu(); C.fade = 0; if (qs.has('room')) start(clamp(+qs.get('room') - 1 || 0, 0, 5)); last = performance.now(); requestAnimationFrame(loop); S?.gone();
}
const API = { T, U, R, C, V, K, post, scene, cam, perf, keys, inp, joy, store, load, sim, tickWorld, nudge, draw, start, again, pause, menu, press, turn, tip, resize, snd, look, tubeAt, wave, get w() { return w; }, set w(v) { w = v; }, get hero() { return hero; }, get view() { return view; }, get state() { return state; }, set state(v) { state = v; }, get paused() { return paused; }, get peek() { return peek; }, set peek(v) { peek = v; }, set stay(v) { stay = v; }, set sky(v) { skyT = v; }, get sky() { return skyT; }, step, create, enter, zone, setTouch: useTouch };
window.G3 = API; if (!TEST) boot().catch(e => { console.error(e); sorry(); });
