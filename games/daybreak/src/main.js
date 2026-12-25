// Sky Isles, Level 2: Daybreak. Camera, controls, and the course of the game
import * as T from 'three';
import { U, makeNoise, clamp, lerp, sm, col } from './gfx.js';
import * as K from './level.js';
import { create, enter, step, spot, solids, tubeAt, wave } from './world.js';
import { makeSky, setSky, exposure } from './sky.js';
import { Post } from './post.js';
import { Land } from './isle.js';
import { Walker } from './walker.js';
import { View } from './view.js';
import { POS, NEG, MAGC, AMB } from './view1.js';
import { Sound } from './audio.js';
import { pickAll } from './lod.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], qs = new URLSearchParams(location.search), TEST = qs.has('test'), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = (dt, r) => 1 - Math.exp(-dt * r), R1 = () => Math.random() * 2 - 1;
const canvas = $('#c'), sorry = () => { document.body.dataset.s = 'load'; $('#load p').textContent = 'This device cannot run the game'; };
let R; try { R = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) { sorry(); throw e; }
R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.autoClear = false; R.setPixelRatio(1);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(52, 1.6, .12, 9000), post = new Post(R), snd = new Sound();
const SH = 27, sun = new T.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .045; sun.shadow.radius = 1.6; { const c = sun.shadow.camera; c.left = c.bottom = -SH; c.right = c.top = SH; c.near = 5; c.far = 260; } scene.add(sun, sun.target);
let sky, land, view, hero, w = create(0), skyT = 0, state = 'load', paused = false, touch = false;

// Where no grass grows: under everything that stands on an island, and along the paths
const FEET = K.ISLES.map(i => K.STATIC.filter(b => b.y0 < i.y + .6 && b.y1 > i.y + .02 && Math.hypot((b.x0 + b.x1) / 2 - i.x, (b.z0 + b.z1) / 2 - i.z) < i.r + 3)), PATHS = [[[-1, 6.2], [1.4, 2], [5.4, .3], [10, 0]], [[24, 0], [28, -.2], [34, 0]], [[50, 0], [55, -1.4], [59, -6], [62, -13]], [[62, -40], [62, -45]], [[88, 0], [91, -1.2], [95, -4.4], [97, -8]], [[100, -31], [100, -36.5], [99.4, -43]], [[100, -88], [100, -94.6], [95, -96.6]]], EXTRA = { 2: [[50, 0], [54, 4], [57, 7.4], [62, 7.4]], 5: [[100, -49], [100, -55]] };
const near = (P, x, z) => { let m = 9; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], u = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)); m = Math.min(m, Math.hypot(x - a - u * (c - a), z - b - u * (d - b))); } return m; };
const avoid = (i, x, z, m) => FEET[i]?.some(a => x > a.x0 - m && x < a.x1 + m && z > a.z0 - m && z < a.z1 + m) || [PATHS[i], EXTRA[i]].some(P => P && near(P, x, z) < .5 + m && Math.sin(z * 2.3 + x * 5) > -.55) || (i === 6 && Math.hypot(x - 100, z + 106) < 1.7 + m);
export async function load(tick) {
  await makeNoise(p => tick(p * .40)); sky = makeSky(R); scene.add(sky.mesh); await tick(.46); land = new Land(scene, avoid); land.gd = Q[qn].gd; await tick(.64); view = new View(scene); await tick(.76); hero = new Walker(scene); await tick(.80);
}

// ———————————— Camera ————————————
const C = { yaw: 0, pitch: .4, dist: 7, zoom: 1, man: 9, zk: '', ease: 0, t: 0, dt: .016, tg: V(), cut: true, fade: 0, fc: [0, 0, 0], shake: 0, mix: 0, from: null, moving: false, off: V(), k: {} };
function zone() { // the camera that suits a place: name, angle from above, distance, and if it matters a direction and something to keep in view
  const p = w.p, r = w.room; if (p.ride === 'sled') return { k: 'sled', a: 14, d: 8.8, yaw: w.sled.side ? Math.PI : 0, up: .9 }; if (w.lift.mode === 'go') return { k: 'up', a: 8, d: 11.5, yaw: 0, up: 1.1 };
  if (r === 0) return K.FIELDS.some(f => p.x > f.x0 - 4.4 && p.x < f.x1 + .4) ? { k: 'gap', a: 17, d: 9.4, yaw: -.98, up: .3 } : { k: 'isle', a: 17, d: 7.2 };
  if (r === 1) return p.z < -36 ? { k: 'far', a: 17, d: 8, up: .5 } : p.z < -12.6 ? { k: 'pier', a: 13, d: 8.6, yaw: 0, up: .9 } : p.z < -7.4 ? { k: 'sock', a: 22, d: 8.8, yaw: 0, see: [62, -14], s: .32 } : { k: 'isle2', a: 18, d: 7.8 };
  if (r === 2) return p.x > 69 ? { k: 'steps', a: 19, d: 8.4 } : { k: 'rail', a: 37, d: 12, yaw: 0, see: [58.8, 5.2], s: .42 };
  if (r === 3) return p.y > 42.6 && !p.ride ? { k: 'cyc', a: 41, d: 11.6, yaw: 0, see: [97, -14], s: .45 } : { k: 'isle4', a: 20, d: 8.2 };
  if (r === 4) return p.z < -38 && p.z > -49.5 ? { k: 'fnt', a: 21, d: 11.4, yaw: 0, see: [98, -46.6], s: .42 } : { k: 'isle5', a: 17, d: 8.6 };
  const q = Math.hypot(p.x - K.RING.x, p.z - K.RING.z); return p.y > 70 && q < 11 ? { k: 'gang', a: 37, d: 9.2 } : q < 3.4 ? { k: 'hole', a: 50, d: 10.5 } : { k: 'ring', a: 15, d: 9.6, up: 1.1 };
}
const orbit = (t, yaw, pitch, d) => V(t.x + d * Math.sin(yaw) * Math.cos(pitch), t.y + d * Math.sin(pitch), t.z + d * Math.cos(yaw) * Math.cos(pitch));
const MENU = t => ({ p: V(-4.4 + Math.sin(t * .13) * .35, 48.5 + Math.sin(t * .17) * .1, 12.6), t: V(5.6, 48.5, -4.4), fov: 46 });
// Short looks at something: from where, at what, for how long
const LOOK = { 1: { p: [61.9, 45.3, -7.4], t: [62, 43.5, -36], f: 50, d: 4.4 }, 2: { p: [58.9, 50.8, 17.4], t: [59.3, 42.2, 5], f: 53, d: 4 }, 3: { p: [89.4, 52.6, 3.4], t: [98.6, 41.2, -23], f: 54, d: 4.6 }, 4: { p: [93.4, 44.8, -35.2], t: [97.4, 40.2, -47.4], f: 56, d: 4.4 }, slabs: { p: [71.4, 46.2, 7.6], t: [82.4, 40.8, -.6], f: 54, d: 4 }, ember: { p: [95.4, 43.6, -40.4], t: [100.7, 40.2, -51.6], f: 52, d: 4 }, pour: { p: [111, 71.8, -86.2], t: [100.4, 66.4, -104.6], f: 54, d: 5 } }; let peek = null;
const FIN = [{ p: [107.6, 72.6, -95.4], t: [100, 67.2, -106], f: 56 }, { p: [101.6, 65.8, -90.3], t: [99.4, 73, -108], f: 62 }, { p: [66, 74, 34], t: [84, 63.4, -80], f: 50 }];
function cine() { // camera of the story: position, target, field of view, and its share
  if (state === 'menu') return { ...MENU(C.t), w: 1 };
  if (state === 'end' || w.won) { const t = w.wonT, a = sm(2.6, 7.4, t), b = sm(8.4, 18, t), L = (k, i) => lerp(lerp(FIN[0][k][i], FIN[1][k][i], a), FIN[2][k][i], b), q = Math.sin(t * .05) * 4 * b, s = Math.sin(t * .35) * 1.6 * (1 - a); return { p: V(L('p', 0) + q + s, L('p', 1) + 9 * Math.sin(Math.PI * b) * (1 - b), L('p', 2) - s), t: V(L('t', 0), L('t', 1), L('t', 2)), fov: lerp(lerp(FIN[0].f, FIN[1].f, a), FIN[2].f, b), w: sm(.2, 1.9, t) }; }
  if (peek) { const q = LOOK[peek.r]; peek.t += C.dt; if (C.moving && peek.t > 1 && peek.t < q.d - 1) peek.t = q.d - 1; const k = sm(0, 1, peek.t) * (1 - sm(q.d - 1, q.d, peek.t)); if (peek.t > q.d) peek = null; return { p: V(...q.p), t: V(...q.t), fov: q.f, w: k, soft: 1 }; }
  return null;
}
// Views that hold while a machine is at work
function hold(dt, P, L, fov) {
  const p = w.p, c = w.cyc, s = w.rail.shot, k = C.k, on = (n, v, a, b) => { k[n] = clamp((k[n] || 0) + (v ? dt / a : -dt / b)); return sm(0, 1, k[n]); }, mix = (q, pos, at, f) => { if (q <= 0) return; P.lerp(pos, q); L.lerp(at, q); fov = lerp(fov, f, q); };
  C.rt = s && (s.mode !== 'wait' || s.t > .15) ? 1.5 : Math.max(0, (C.rt || 0) - dt); mix(on('rail', C.rt > 0 && !peek, .7, 1), V(59.8, 50.6, 15.8), V(60.1, 42.3, 5.4), 53);
  const ch = c.mode === 'charge' || c.mode === 'spin'; mix(on('cyc', ch, .9, .5), V(96, 58.4, -5.6), V(97.1, 43, -14.6), 46);
  if (p.ride === 'fly') { C.fy = (C.fy ?? p.y) + (p.y - (C.fy ?? p.y)) * ease(dt, 6); C.fl = V(p.x - 2.2, C.fy + 4.4 + 2.6 * sm(-31, -17, p.z), p.z + 9.4); C.ft = V(p.x, C.fy - 1.6, p.z - 9); } else C.fy = undefined; mix(C.fl ? on('fly', p.ride === 'fly', .35, 1) : 0, C.fl || P, C.ft || L, 58); return fov;
}
function camera(dt) {
  const p = w.p, z = zone(), cut = C.cut; C.cut = false; if (cut) { C.snap = true; C.k = {}; C.fl = null; C.rt = 0; }
  if (z.k !== C.zk || cut) { C.zk = z.k; C.ease = 1.5; if (cut) { C.pitch = z.a * D; C.dist = z.d * C.zoom; C.yaw = p.dir; C.man = 9; } }
  C.man += dt; if (C.ease > 0 && C.man > .25) { C.ease -= dt; C.pitch += (z.a * D - C.pitch) * ease(dt, 3.2); }
  const ride = !!p.ride; if (z.yaw !== undefined && (!C.moving && C.man > 1.4 || ride && C.man > .5)) C.yaw += wrap(z.yaw - C.yaw) * ease(dt, ride ? 2.6 : 1.3);
  C.dist += (z.d * C.zoom - C.dist) * ease(dt, 2.4);
  if (C.moving && C.man > .9 && !ride) C.yaw += Math.sin(wrap(p.dir - C.yaw)) * 1.25 * sm(.9, 1.9, C.man) * dt * (z.see ? .07 : 1);      // while walking the camera slowly turns behind him
  C.yaw = wrap(C.yaw); C.pitch = clamp(C.pitch, -.16, 1.42);
  { const o = z.see ? V(clamp((z.see[0] - p.x) * z.s, -4.4, 4.4), 0, clamp((z.see[1] - p.z) * z.s, -3.4, 3.4)) : V(); o.y = z.up || 0; C.off.lerp(o, cut ? 1 : ease(dt, 1.7)); }
  const H = V(p.x + C.off.x, hero.a.y + .98 - .15 * sm(.9, 1.4, C.pitch) + C.off.y, p.z + C.off.z); if (cut) C.tg.copy(H); else { C.tg.x += (H.x - C.tg.x) * ease(dt, 15); C.tg.z += (H.z - C.tg.z) * ease(dt, 15); const dy = H.y - C.tg.y; C.tg.y += dy * ease(dt, 5 + Math.min(22, Math.abs(dy) * 7)); }
  const P = orbit(C.tg, C.yaw, C.pitch, C.dist);
  for (const i of K.ISLES) { const r = Math.hypot(P.x - i.x, P.z - i.z); if (r < i.r + 2 && C.tg.y > i.y) P.y = Math.max(P.y, i.y + .42 * sm(i.r + 2, i.r - 1, r)); }      // never under the ground
  const L = C.tg.clone(); let fov = hold(dt, P, L, 52); const c = cine(); if (c) { C.mix = c.w; P.lerp(c.p, c.w); L.lerp(c.t, c.w); fov = lerp(fov, c.fov, c.w); } else if (C.from) { C.from.k += dt / 2.4; const k = 1 - sm(0, 1, C.from.k), m = MENU(C.from.t); P.lerp(m.p, k); L.lerp(m.t, k); fov = lerp(fov, m.fov, k); if (C.from.k >= 1) C.from = null; }
  C.shake = Math.max(0, C.shake - dt * 2.2); const a = C.shake * C.shake * .22, t = C.t * 33; P.x += Math.sin(t * 1.1) * a; P.y += Math.sin(t * 1.37 + 1) * a; L.x += Math.sin(t * .93 + 2) * a;
  cam.fov = cam.aspect < 1.5 ? fov / lerp(1, .84, clamp((1.5 - cam.aspect) * 2)) : fov; cam.position.copy(P); cam.lookAt(L); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); U.uCam.value.copy(cam.position);
  U.uHk.value += ((p.hold ? .5 : 0) - U.uHk.value) * (cut ? 1 : ease(dt, 9)); U.uCut.value += ((c && c.w > .5 && !c.soft || C.k.cyc > .5 ? 0 : 1) - U.uCut.value) * (cut ? 1 : ease(dt, 7));
}
// ———————————— Light and weather ————————————
const SKY = [0, 1, .7, 1.75, 1.9, 2], skyTo = () => w.won ? 2 + 1.85 * sm(3.2, 19, w.wonT) : state === 'menu' ? .1 : SKY[w.room];
const lx = V(), ly = V(), lz = V();
function light() { // shadows follow the robot, in whole steps of the shadow map so that edges stand still
  sun.color.copy(U.uSunC.value); sun.intensity = 1.05; const c = C.tg.clone().addScaledVector(V(-Math.sin(C.yaw), 0, -Math.cos(C.yaw)), 7), d = U.uSun.value; if (state === 'menu') c.set(4, 46, 2); if (w.won && w.wonT > 3) c.set(100, 62, -100); lz.copy(d); lx.set(0, 1, 0).cross(lz).normalize(); ly.crossVectors(lz, lx); const q = SH * 2 / sun.shadow.mapSize.x, x = Math.round(c.dot(lx) / q) * q, y = Math.round(c.dot(ly) / q) * q, z = c.dot(lz);
  sun.target.position.set(0, 0, 0).addScaledVector(lx, x).addScaledVector(ly, y).addScaledVector(lz, z); sun.position.copy(sun.target.position).addScaledVector(d, 130); sun.target.updateMatrixWorld();
}
const storm = { next: 2.5, a: 0, b: 0, q: [] };
function weather(dt) { // lightning inside the two thunderclouds, more often the harder they push
  const night = 1 - sm(2.3, 3, skyT), d = Math.hypot(w.p.x - 62, w.p.z + 28), close = state === 'menu' ? .35 : sm(95, 22, d), E = w.s.e1; U.uTw.value.w = night; storm.next -= dt * (.55 + .9 * close) * (1 + .5 * E); if (storm.next < 0 && night > .5) { storm.next = 2.2 + Math.random() * 5; const s = Math.random() < .5 ? -1 : 1, p = V(62 + s * (17 + Math.random() * 7), 28 + Math.random() * 20, -28 + R1() * 13); storm.q.push({ t: 0, p, k: .55 + Math.random() * .7 }); snd.thunder?.(close, s); }
  let best = null; for (const f of storm.q) { f.t += dt; f.v = f.k * (Math.exp(-f.t * 13) + .8 * Math.exp(-(((f.t - .16) / .05) ** 2))); if (!best || f.v > best.v) best = f; } storm.q = storm.q.filter(f => f.t < .8); if (best) { U.uFlash.value = best.v * (.35 + .65 * close); U.uFlashP.value.copy(best.p); } else U.uFlash.value = 0;
  if (strike.t > 0) { strike.t -= dt; const v = Math.max(0, strike.t / .42) ** 1.6 * 1.5; if (v > U.uFlash.value) { U.uFlash.value = v; U.uFlashP.value.copy(strike.p); } } const g = .5 + .5 * Math.sin(C.t * .9) * Math.sin(C.t * .37 + 1); U.uCoreP.value.set(62 + (Math.sin(C.t * .21) > 0 ? 18 : -18), 33, -28 + 7 * Math.sin(C.t * .33)); U.uCoreC.value.copy(col('#7f8dff', (.4 + g) * night * (.5 + .4 * E) * Math.abs(Math.sin(C.t * .21)) ** .3));
}
const strike = { t: 0, p: V() };
let ld = 0, mark = null, glow = 0;
export function tickWorld(dt, o = {}) { // bring the whole picture up to date with w
  C.t += dt; C.dt = dt; { const t = o.time ?? U.uTime.value + dt; U.uDt.value = clamp(t - U.uTime.value, 0, .05); U.uTime.value = t; } const to = skyTo(); skyT = o.cut ? to : skyT + clamp(to - skyT, -dt * .10, dt * (w.won ? .3 : .10)); setSky(skyT); w.sky = skyT; weather(dt);
  { const q = w.p.q || 0, a = Math.abs(q), c = U.uHeroC.value, n = 1 - sm(2.4, 3.2, skyT); glow = Math.max(0, glow - dt * 5); c.setRGB(1, .80, .48).multiplyScalar(.09 * n * (1 - a)); c.r += (q > 0 ? .40 : .12) * a + glow * 1.7; c.g += (q > 0 ? .13 : .24) * a + glow * 1.9; c.b += (q > 0 ? .07 : .46) * a + glow * 2.4; if (a > .3 && Math.random() < dt * 9 * a) view.burst(V(w.p.x + R1() * .35, w.p.y + .3 + Math.random() * .8, w.p.z + R1() * .35), 3, col(q > 0 ? '#ff9a7a' : '#9fd4ff', 1.5), .9, { life: .25, size: .045 }); }
  const env = sky.env(skyT); if (scene.environment !== env) scene.environment = env; scene.environmentIntensity = .55;
  mark = null; if (w.p.hold && !w.p.hold.L && state === 'play') { const S = solids(w), s = spot(w, S); if (s) mark = { ...s, gy: under(s, S) }; }
  hero.update(w, dt, { land: ld, moving: C.moving && !w.p.ride, cheer: w.won && w.wonT > .6 || C.joy > 0, roll: w.p.ride === 'sled' ? view.sled.rotation.z : 0 }); C.joy = Math.max(0, (C.joy || 0) - dt); ld = 0; camera(dt); { const f = view.focus ||= V(), q = peek && peek.t < LOOK[peek.r].d - 1 ? V(...LOOK[peek.r].p).lerp(V(...LOOK[peek.r].t), .5) : V(w.p.x, w.p.y, w.p.z); if (C.snap || f.distanceTo(q) > 90) f.copy(q); else f.lerp(q, ease(dt, 4)); } view.update(w, dt, hero, mark); land.update(w, cam.position); light(); if (o.cut || ++C.n % 2 === 0 || !C.n) pickAll(cam);
  track(o.cut || C.snap); const F = post.F; F.uVig.value = .5; F.uNight.value = 1 - sm(2.4, 3.1, skyT); C.fade = Math.max(0, C.fade - dt * 1.9); F.uFade.value.set(...C.fc, sm(0, 1, C.fade));
}
C.n = 0;
const under = (b, S) => { let y = -99; for (const L of [K.STATIC, S]) for (const s of L) if (s.item !== w.p.hold && b.x + b.w > s.x0 && b.x - b.w < s.x1 && b.z + b.w > s.z0 && b.z - b.w < s.z1 && s.y1 < b.y + .02 && s.y1 > y) y = s.y1; for (const i of K.ISLES) if (K.onIsle(i, b.x, b.z) && i.y < b.y + .02 && i.y > y) y = i.y; return y; };
// How far each large moving thing went this frame: the picture is made of many frames laid over each other, and has to follow them
const HP = new T.Matrix4(), HM = { m: new T.Matrix4(), c: new T.Vector4() }, BX = new Map(); let boxes = [];
function track(cut) {
  const M = hero.bodyG.matrixWorld; HM.m.copy(M).invert().premultiply(HP); if (cut) HM.m.identity(); HP.copy(M); HM.c.set(w.p.x, hero.a.y, w.p.z, .56); boxes = [];
  const q = (k, g, x, y0, y1, z) => { g.updateWorldMatrix(true, false); const m = g.matrixWorld, e = m.elements; let b = BX.get(k); if (!b) BX.set(k, b = { a: V(), b: V(), m: new T.Matrix4(), p: m.clone() }); const go = !cut && g.visible && !b.p.equals(m); if (go) { b.m.copy(m).invert().premultiply(b.p); b.a.set(e[12] - x, e[13] + y0, e[14] - z); b.b.set(e[12] + x, e[13] + y1, e[14] + z); boxes.push(b); } b.p.copy(m); };
  q('mag', view.mag, .42, -.6, .6, .42); for (const t of view.tb) if (w.tubes[t.i].at === 'hand' || t.up > .02 && t.up < .98) q('tb' + t.i, t.g, 1.9, -1.9, 1.9, 1.9); if (w.p.x > 48 && w.p.x < 76) { q('sled', view.sled, 1.08, -.75, .45, 1.08); if (Math.abs(w.rail.om) > .002) q('bell', view.bell, 2.5, -2.55, .35, .74); q('wh', view.wheel, 1.06, -1.06, 1.06, .12); } q('lift', view.lf, 2.3, -3.2, 2.2, 2.3); if (w.room === 5) q('dm', view.dmg, .12, -.2, .95, .12);
  if (Math.abs(view.mags[0].a - (w.flip > 0 ? 0 : Math.PI)) > .01) view.mags.forEach((g, i) => q('m' + i, g.h, 4.6, -2.5, 2.5, 2.5)); if (w.rail.up > 0 && w.rail.up < 4) view.slabs.forEach((g, i) => q('sl' + i, g, .72, -1.5, .1, 1.35)); for (const m of view.mk) if (m.k > .1) q('mk' + view.mk.indexOf(m), m.g, .24, -.35, .5, .24);
}
export const draw = (cut = false) => { post.render(scene, cam, { rays: 1, bloom: .21, exp: exposure * .88, flare: .7, cut: cut || C.snap, hero: HM, boxes }); C.snap = false; };
const still = () => { if (state === 'load' || !view) return; U.uDt.value = 0; C.snap = true; for (let i = 0; i < 12; i++) draw(); };      // when the window or the quality changes while paused: draw one clean picture

// ———————————— Course of the game ————————————
const store = { get() { try { return JSON.parse(localStorage.getItem('sky-isles-daybreak')) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem('sky-isles-daybreak', JSON.stringify({ ...store.get(), ...v })); } catch { } } };
const keys = {}, inp = { jump: false, act: false }, joy = { x: 0, y: 0 }, stick = { x: 0, y: 0 }; let drops = 0, tipK = '';
const look = r => { if (LOOK[r]) peek = { r, t: 0 }; };
function events() {
  const p = w.p, foot = V(p.x, p.y + .05, p.z), chest = V(p.x, p.y + .6, p.z), B = (...a) => view.burst(...a), dust = col('#b9c4e6', .12), P = o => V(o.x, o.y, o.z), sock = id => { const s = K.SOCK[id]; return V(s.x, s.y + 1.1, s.z); }, qc = q => col(q > 0 ? POS : NEG, 1.8), jolt = (a, b, n = 3, life = .3) => { for (let i = 0; i < n; i++) view.bolts.strike(4 + i, V(a.x + R1() * .2, a.y, a.z + R1() * .2), V(b.x + R1() * .12, b.y + R1() * .3, b.z + R1() * .12), life * (.6 + Math.random() * .6), 1); };
  for (const e of w.ev) {
    if (e.t === 'land') { ld = e.v; if (e.v > 5) B(foot, Math.min(16, e.v * 1.2 | 0), dust, 1.5, { up: 1, flat: 1.6, life: .7, size: .3 }); if (e.v > 13) C.shake = Math.max(C.shake, .5); }
    if (e.t === 'thud') { B(P(e.o).setY(e.o.y + .05), 14, dust, 1.7, { up: 1, flat: 1.6, life: .7, size: .34, w: .7 }); C.shake = Math.max(C.shake, Math.min(.5, e.v * .035)); }
    if (e.t === 'touch') { jolt(V(e.x, e.y + 1.5, e.z), chest, 4, .4); B(chest, 34, qc(e.q), 2.6, { life: .5, size: .07, w: .5, wy: .8 }); glow = .7; C.shake = Math.max(C.shake, .3); }
    if (e.t === 'zap') { B(V(p.x, p.y + .2, p.z), 34, qc(e.q), 3.6, { up: 1, life: .4, size: .065, w: .5 }); B(foot, 10, col('#ffffff', 1.6), 2, { life: .25, size: .09, w: .4 }); glow = .5; }
    if (e.t === 'add') { B(sock(e.id), 20, col(AMB, 1.6), 1.6, { life: .5, size: .07, w: .3 }); view.pulse(e.id); } if (e.t === 'take') B(sock(e.id), 14, col(AMB, 1.2), 1.2, { life: .5, size: .06, w: .5 });
    if (e.t === 'quantum') { B(P(e), 60, col(AMB, 1.8), 2.8, { life: .9, size: .085, w: .3 }); glow = .5; C.joy = 1.1; } if (e.t === 'flip') { view.pulse('b1'); C.shake = Math.max(C.shake, .22); }
    if (e.t === 'bolt') { const o = V(e.x, e.y + .9, e.z); if (e.small) { for (const s of [-1, 1]) jolt(V(o.x + R1() * .6, o.y - .4, o.z + s * .3), o, 2, .4); } else { const s = R1(); for (let i = 0; i < 4; i++) view.bolts.strike(4 + i, V(o.x + s * 9 + R1() * 2, o.y + 24, o.z - 3 + R1() * 2), o, .42, .55); strike.t = .42; strike.p.set(o.x + s * 5, o.y + 13, o.z); } B(o, 60, col('#cfd6ff', 2), 5, { life: .5, size: .08, w: .4 }); glow = 1; C.shake = Math.max(C.shake, e.small ? .35 : .85); }
    if (e.t === 'tip') { C.shake = Math.max(C.shake, .4); } if (e.t === 'dock') { B(foot, 20, dust, 2, { up: 1, flat: 1.8, life: .8, size: .34, w: 2 }); C.shake = Math.max(C.shake, .25); }
    if (e.t === 'gap') { const q = V(e.x, K.RAIL.y, K.RAIL.z), g = Math.max(0, e.g); B(q, 8 + g * g * 34 | 0, e.g > .92 ? col('#ffc870', 2) : e.g > 0 ? col('#8f97ad', .7) : col(POS, 1.4), 1 + 2.4 * g * g, { life: .4, size: .06 }); if (e.g > .8) jolt(V(e.x - .1, K.RAIL.y + .22, K.RAIL.z), V(e.x + .1, K.RAIL.y - .22, K.RAIL.z), 2, .18); }
    if (e.t === 'fizz') B(V(e.x, K.RAIL.y, K.RAIL.z), 18, col('#8f97ad', .5), .8, { life: .9, size: .16, up: 1 });
    if (e.t === 'bell') { B(V(K.RAIL.bell - .3, K.RAIL.y, K.RAIL.z), 20 + e.e * 12 | 0, col('#ffd48a', 1.8), 2 + e.e * .5, { life: .5, size: .08 }); C.shake = Math.max(C.shake, .15 + .09 * e.e); } if (e.t === 'latch') { B(view.catchP, 50, col('#9dffb8', 1.7), 2.4, { life: .8, size: .08 }); view.pulse('bell'); C.shake = Math.max(C.shake, .4); look('slabs'); C.joy = 1.4; }
    if (e.t === 'kick') { const y = K.CYC.y + .75; for (let i = 0; i < 3; i++) view.gapB.strike(i, V(e.x + R1() * .25, y + R1() * .3, K.CYC.z - .24), V(e.x + R1() * .25, y + R1() * .3, K.CYC.z + .24), .16, 1.6); B(V(e.x, y, K.CYC.z), 14, col('#ffd48a', 1.8), 2.2, { life: .35, size: .07 }); C.shake = Math.max(C.shake, .16 + .2 * e.k / e.n); if (e.k === 1) { view.pulse('e2'); view.pulse('b2'); } }
    if (e.t === 'fling') { C.shake = Math.max(C.shake, .5); B(chest, 40, col('#ffd48a', 1.6), 3, { life: .6, size: .08 }); } if (e.t === 'mark') { B(P(e), 26, col('#cfd8ff', .3), 2.4, { up: 1, flat: 1.4, life: 1, size: .5 }); } if (e.t === 'made') { C.yaw = 0; C.joy = 1.6; B(foot, 40, dust, 2.6, { up: 1, flat: 1.8, life: .9, size: .4, w: 1 }); }
    if (e.t === 'bring') { for (let i = 0; i < 3; i++) B(chest, 14, col(AMB, 1.5), 1.6, { life: .7, size: .07 }); }
    if (e.t === 'ember') { look('ember'); C.shake = Math.max(C.shake, .3); B(V(K.FNT.M, K.FNT.y, K.FNT.z), 90, col('#ffc870', 1.8), 3.4, { life: 1, size: .09, w: 1 }); } if (e.t === 'rise') C.shake = Math.max(C.shake, .4); if (e.t === 'pour') { look('pour'); view.pulse('c'); }
    if (e.t === 'win') { const q = K.RING; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; B(V(q.x + Math.cos(a) * q.R, q.y, q.z + Math.sin(a) * q.R), 9, col('#ffc870', 1.8), 3.2, { life: 1.2, size: .1, w: .8 }); } C.shake = 1; unlock(); setTimeout(() => { if (w.won && state === 'play') { state = 'end'; document.body.dataset.s = 'end'; focus('#again'); } }, 15500); store.set({ won: 1 }); peek = null; }
    if (e.t === 'fall') { C.cut = true; C.fade = 1; C.fc = [.05, .08, .20]; view.trail.clear(); } if (e.t === 'room') { chapter(e.r); stay = 0; look(e.r); store.set({ room: e.r, max: Math.max(store.get().max || 0, e.r) }); }
    if (e.t === 'drop') drops++; if (e.t === 'nope') { const q = $('#tip'); q.classList.remove('no'); void q.offsetWidth; q.classList.add('no'); }
    snd.sfx(e.t, e, w);
  }
  w.ev.length = 0;
}
// After a long while in one part, the thing that matters glitters now and then. No words
let stay = 0, wink = 0; const top = s => ({ x: s.x, y: s.y + 1.1, z: s.z }), HINT = [w => [K.DOMES[w.p.x < 22 ? 0 : 3]].map(d => ({ x: d.x, y: d.y + 1.5, z: d.z })), w => w.sled.side ? [{ ...K.FLIP[1], y: 41.8 }] : w.got[2] ? [{ ...K.FLIP[0], y: 41.8 }] : [top(K.SOCK.b1), ...(w.have + w.s.b1 + w.s.e1 ? [] : [K.QUANTA[1]])], w => { if (w.rail.done) return [{ x: 78.8, y: 41.6, z: 0 }]; const L = [1, 1.414, 1.732, 2], on = w.rail.on.map(i => K.TUBES[i]); for (const l of L) if (!on.includes(l)) return [w.tubes.find(t => t.L === l && t.at === 'rack')].filter(Boolean).map(t => { const o = tubeAt(w, t); return { x: o.x, y: o.y + .3, z: o.z }; }); return [{ ...K.FIRE, y: 41.9 }]; }, w => w.got.every(Boolean) ? [top(K.SOCK.b2)] : K.QUANTA.filter((q, i) => !w.got[i]).map(q => ({ x: 89, y: 42.6, z: 0 })), w => w.fnt.done ? [{ x: K.LIFT.x, y: 39.6, z: K.LIFT.a[1] }] : ['t', 'l', 'r'].map(k => top(K.SOCK[k])), w => w.p.hold ? [{ x: K.RING.x, y: 71.9, z: K.RING.z }] : [{ x: w.items[0].x, y: w.items[0].y + .4, z: w.items[0].z }, { x: K.DEMO.x, y: 65.6, z: K.DEMO.z }]];
function nudge(dt) { if (state !== 'play' || w.won) return; stay += dt; if (stay > 150 && (wink -= dt) < 0) { wink = 3.2; for (const o of HINT[w.room](w)) view.burst(V(o.x, o.y, o.z), 18, col('#ffe9a8', 1.6), 1.1, { life: .9, size: .075, w: .7 }); } }
function chapter(r) { const e = $('#chap'); e.classList.remove('go'); e.innerHTML = `<b>${r + 1}</b><span>${K.ROOMS[r].name}</span>`; void e.offsetWidth; e.classList.add('go'); }
const VERB = { touch: 'Touch', add: 'Add', take: 'Take back', flip: 'Flip', ride: 'Ride', launch: 'Launch', tube: 'Lift', set: 'Place', back: 'Put back', spin: 'Ride', lift: 'Lift', drop: 'Put down' }, HIGH = { touch: 2.35, add: 1.85, take: 1.85, flip: 1.6, launch: 1.6, ride: 1.85, spin: 1.9, set: 1.9, back: 2.2 }, q3 = V();
function tip() { // whatever can be done shows its key right there
  const n = state === 'play' && !w.won && !C.from && !(peek && peek.t < LOOK[peek.r].d - .8) ? w.near : null, e = $('#tip'), k = n && (n.t !== 'drop' || mark && drops < 3) ? n.t : ''; if (k !== tipK) { tipK = k; if (k) e.querySelector('span').textContent = VERB[k]; e.classList.toggle('on', !!k); } const a = $('#tAct'), v = n ? VERB[n.t] : ''; if (a.dataset.v !== v) { a.dataset.v = v; a.textContent = v || 'Use'; a.classList.toggle('dim', !v); }
  const g = $('#gems').children; for (let i = 0; i < 3; i++) { const v = i < w.have ? 'in' : i < w.got.reduce((a, b) => a + b, 0) ? 'out' : ''; if (g[i].dataset.v !== v) g[i].dataset.v = v; }
  if (!k) return; if (k === 'drop') q3.set(mark.x, mark.gy + .25, mark.z); else if (k === 'lift') q3.set(n.o.x, n.o.y + n.o.h + .42, n.o.z); else if (k === 'tube') { const o = tubeAt(w, w.tubes[n.id]); q3.set(o.x, o.up ? o.y + w.tubes[n.id].L * K.RAIL.a / 2 + .4 : o.y + .75, o.z); } else q3.set(n.x, n.y + HIGH[k], n.z); q3.project(cam); e.style.left = clamp((q3.x * .5 + .5) * 100, 6, 94) + '%'; e.style.top = clamp((.5 - q3.y * .5) * 100, 8, 90) + '%';
}
const focus = s => setTimeout(() => $(s)?.focus({ preventScroll: true }), 60);
// After Esc a browser waits more than a second before it will capture the mouse again: if it fails, try again a little later
function lock(n = 3) { if (touch || !canvas.requestPointerLock || document.pointerLockElement === canvas) return; const again_ = () => { if (n > 0) setTimeout(() => { if (state === 'play' && !paused && !w.won && document.hasFocus()) lock(n - 1); }, 650); }; try { const r = canvas.requestPointerLock(); r?.catch?.(again_); } catch { again_(); } }
const unlock = () => { if (document.pointerLockElement) document.exitPointerLock(); };
const wipe = () => { view.trail.clear(); view.ballT.clear(); view.pt = 0; hero.fresh = true; storm.q.length = 0; strike.t = 0; for (const g of view.gems) g.new = 1; };
function start(room = 0) {
  const menu = state === 'menu' && room === 0; w = create(room); stay = 0; peek = null; C.from = null; if (menu) { C.from = { k: 0, t: C.t }; C.cut = true; } else { C.cut = true; C.fade = 1; C.fc = [0, 0, 0]; if (state !== 'play') skyT = SKY[room]; look(room === 5 ? 'pour' : room); } state = 'play'; paused = false; tipK = ''; document.body.classList.remove('paused'); document.body.dataset.s = 'play'; for (const k in keys) keys[k] = false; wipe(); view.hot = 0; store.set({ room, max: Math.max(store.get().max || 0, room) }); chapter(room); snd.start(room); document.activeElement?.blur(); lock();
}
function again() { if (state !== 'play' || w.won) return; enter(w, w.room, false); C.cut = true; C.fade = 1; C.fc = [0, 0, 0]; peek = null; wipe(); snd.sfx('reset'); }
function pause(v) { if (state !== 'play' || w.won || paused === v) return; paused = v; document.body.classList.toggle('paused', v); if (v) { for (const k in keys) keys[k] = false; joy.x = joy.y = 0; unlock(); snd.pause(true); focus('#resume'); } else { snd.pause(false); document.activeElement?.blur(); lock(); } }
function menu() { unlock(); state = 'menu'; paused = false; peek = null; w = create(0); C.cut = true; C.from = null; C.fade = 1; C.fc = [0, 0, 0]; skyT = .1; wipe(); view.hot = 0; document.body.classList.remove('paused'); document.body.dataset.s = 'menu'; snd.pause(false); snd.menu(); const s = store.get(), r = s.room || 0; $('#go').textContent = r ? 'Continue' : 'Play'; $$('#rooms button').forEach((e, i) => { e.classList.toggle('on', i === r); e.classList.toggle('seen', i <= (s.max || 0) || !!s.won); }); focus('#go'); }

// —— Keyboard and mouse ——
const KEY = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', KeyK: 'jump', KeyE: 'act', KeyJ: 'act', Enter: 'act' };
const press = k => { if (state !== 'play' || paused || w.won) return; if (k === 'jump') inp.jump = true; else if (k === 'act') inp.act = true; };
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
for (const e of $$('#touch button')) { const k = e.dataset.k; e.addEventListener('pointerdown', v => { v.preventDefault(); e.classList.add('on'); press(k); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, () => e.classList.remove('on')); }
// —— Gamepad ——  left stick walks, right stick looks, A jumps, X or B uses, Y restarts the part
let pb = []; function gamepad(dt) {
  const g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected); stick.x = stick.y = 0; if (!g) return; const B = g.buttons.map(x => x.pressed), dn = i => B[i] && !pb[i], ax = i => { const v = g.axes[i] || 0; return Math.abs(v) > .16 ? v : 0; };
  if (state === 'play' && !paused) { stick.x = ax(0) + (B[15] ? 1 : 0) - (B[14] ? 1 : 0); stick.y = -ax(1) + (B[12] ? 1 : 0) - (B[13] ? 1 : 0); const x = ax(2), y = ax(3); if (x || y) turn(x * dt * 900, y * dt * 620); if (dn(0)) press('jump'); if (dn(1) || dn(2) || dn(7)) press('act'); if (dn(3)) again(); if (dn(9)) pause(true); } else if (dn(0) || dn(9)) { if (paused) pause(false); else if (state === 'menu') $('#go').click(); else if (state === 'end') menu(); } pb = B;
}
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
const perf = { a: 5, c: 5, lat: [], fi: [], n: 0, hold: 0 };      // one frame takes about a + c × million inner pixels (ms)
const mpx = () => canvas.width * canvas.height / 1e6, want = ms => Math.sqrt(Math.max(.02, (ms - perf.a) / perf.c) / mpx());
const pick = () => { const q = Q[qn], a = want(q.ms); return clamp(a >= q.lo ? a : Math.max(Math.min(q.lo, want(q.slow)), Math.min(q.min, want(q.slow * 1.5))), .34, 1); };
function fit() { const s = FIX || pick(); if (post.dirty || Math.abs(s - post.scale) > .02) { post.scale = s; post.dirty = false; post.alloc(); } }
async function warm(tick) { // draw everything once, so that nothing has to be prepared during play
  const vis = [], cull = []; tickWorld(.016, { cut: true }); scene.traverse(o => { if (!o.visible) { vis.push(o); o.visible = true; } if (o.frustumCulled) { cull.push(o); o.frustumCulled = false; } });
  try { await Promise.race([R.compileAsync(scene, cam), new Promise(r => setTimeout(r, 25000))]); } catch (e) { console.warn(e); } await tick(.86); const s = post.scale; post.scale = .12; post.alloc(); draw(true); await tick(.89); draw(true); done(); post.scale = s; post.alloc(); vis.forEach(o => o.visible = false); cull.forEach(o => o.frustumCulled = true); await tick(.91);
}
async function calibrate(tick) {
  if (FIX) return; const mp = mpx(), t0 = performance.now(), B = [0, 1, 2, 4, 5]; let worst = 0, at = 1, n = 0; const set = s => { post.scale = s; post.alloc(); return mp * s * s; };
  const cost = q => { w = create(q); C.cut = true; tickWorld(.016, { cut: true }); draw(true); done(); let m = 1e9; for (let i = 0; i < 4; i++) { const t = performance.now(); draw(false); done(); m = Math.min(m, performance.now() - t); } return m; };
  const s0 = Math.min(.5, Math.sqrt(1 / mp)), p0 = set(s0); for (const q of B) { const m = cost(q); if (m > worst) { worst = m; at = q; } await tick(.91 + .09 * ++n / (B.length + 1)); if (m > 120 || performance.now() - t0 > 8000) break; }
  if (worst < 70) { const p1 = set(Math.min(1, s0 * 1.7)), m1 = cost(at); perf.c = Math.max(.4, (m1 - worst) / (p1 - p0)); perf.a = Math.max(.5, worst - perf.c * p0); } else { perf.a = 0; perf.c = worst / p0; } perf.a = Math.min(perf.a, 12); perf.t = Math.round(performance.now() - t0); post.dirty = true; fit(); await tick(1);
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
export function sim(dt) { const [mx, mz] = moveIn(), n = Math.max(1, Math.ceil(dt * 118)), h = dt / n; for (let i = 0; i < n; i++) { step(w, { mx, mz, jump: inp.jump, act: inp.act }, h); inp.jump = inp.act = false; } events(); }
function tune(dt) { const b = snd.beat(); if (b === null || w.room !== 2 || w.rail.shot) return; const e = b - (w.ac - .5), d = e - Math.round(e); w.ac += d * Math.min(1, dt * 2.5); }      // the current swings with the beat of the music: with the right tubes the ball strikes every gap on the beat
let last = 0; function loop(now) { requestAnimationFrame(loop); const dt = clamp((now - last) / 1000, .001, .05); last = now; gamepad(dt); if (paused) return; tune(dt); sim(dt); tickWorld(dt); nudge(dt); tip(); if (!window.NODRAW) draw(); snd.update(dt, w, state); adapt(dt); }
async function boot() {
  quality(qn); const bar = $('#load i'), pc = $('#load b'), prog = [0, 0], show = () => { const p = prog[0] * .8 + prog[1] * .2; bar.style.transform = `scaleX(${p})`; pc.textContent = Math.round(p * 100); }, tick = async p => { prog[0] = p; show(); await new Promise(r => setTimeout(r)); }; const mus = snd.load(p => { prog[1] = p; show(); });
  await tick(.01); await load(tick); await warm(tick); await calibrate(tick); await mus; prog[1] = 1; show(); last = performance.now(); menu(); if (qs.has('room')) start(clamp(+qs.get('room') - 1 || 0, 0, 5)); requestAnimationFrame(loop);
}
const API = { T, U, R, C, V, K, post, scene, cam, perf, keys, inp, joy, store, load, sim, tickWorld, nudge, draw, start, again, pause, menu, press, turn, tip, resize, snd, look, tubeAt, wave, get w() { return w; }, set w(v) { w = v; }, get hero() { return hero; }, get view() { return view; }, get state() { return state; }, set state(v) { state = v; }, get paused() { return paused; }, get peek() { return peek; }, set peek(v) { peek = v; }, set stay(v) { stay = v; }, set sky(v) { skyT = v; }, get sky() { return skyT; }, step, create, enter, zone, setTouch: useTouch };
window.G3 = API; if (!TEST) boot().catch(e => { console.error(e); sorry(); });
