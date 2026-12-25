// The rules, and nothing about pictures: walking, charge, the sled, the tubes, the spiral, the sparks, the ring
import * as K from './level.js';
export const G = 22, DT = 1 / 120, PW = .3, PH = 1.15, OM = 7.3;      // OM: how fast a charged robot turns in the field of the two gaps
const JUMP = 7.42, REACH = 1.35, EPS = 1e-4, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ap = (v, to, d) => v < to ? Math.min(to, v + d) : Math.max(to, v - d), ez = t => { t = clamp(t); return t * t * (3 - 2 * t); }, rnd = Math.random;
const hit = (b, s) => b.x + b.w > s.x0 && b.x - b.w < s.x1 && b.z + b.w > s.z0 && b.z - b.w < s.z1 && b.y + b.h > s.y0 && b.y < s.y1;
const emit = (w, t, o = {}) => w.ev.push({ t, ...o });

export function create(room = 0) {
  const F = K.FNT, w = { t: 0, ev: [], room, seen: [], p: null, items: [], mov: {}, have: 0, got: [0, 0, 0], s: {}, ac: 0, beat: K.RAIL.half, near: null, won: false, wonT: 0, marks: [] }, M = w.mov, mk = (n, boxes) => { M[n] = { n, boxes: boxes.map(b => ({ ...b, mov: n })), rel: boxes, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 }; };
  const S = K.SLED, l = K.LIFT.w; mk('sled', [{ x0: -S.w, x1: S.w, y0: -S.h, y1: 0, z0: -S.w, z1: S.w, m: 'iron' }]); K.SLABS.forEach((q, i) => mk('slab' + i, [{ x0: q.x0, x1: q.x1, y0: -.5, y1: 0, z0: q.z0, z1: q.z1, m: 'stone' }])); mk('lift', [{ x0: -l, x1: l, y0: -K.LIFT.h, y1: 0, z0: -l, z1: l, m: 'stone' }]);
  w.tubes = K.TUBES.map((L, id) => ({ id, L, at: 'rack' })); const f = n => new Float32Array(n);
  w.fnt = { n: F.n, x: f(F.n), y: f(F.n), z: f(F.n), u: f(F.n), v: f(F.n), q: f(F.n), age: f(F.n), st: new Int8Array(F.n).fill(-1), bn: new Uint8Array(F.n), nx: 0, acc: 0, bt: 1, l: 0, m: 0, r: 0, pass: 0, held: 0, fill: 0, ok: 0, done: false, hits: [] };
  const n = K.RING.n; w.ring = { on: 0, I: 0, phi: 0, heat: 0, lit: 0, keep: 0, n, a: f(n), u: f(n), h: f(n), va: f(n), sg: new Int8Array(n), age: f(n), st: new Int8Array(n).fill(-1), nx: 0, acc: 0 };
  enter(w, room, true); return w;
}
const SK = Object.keys(K.SOCK), pull = (w, L) => { let n = 0; for (const k of L) { n += w.s[k] || 0; w.s[k] = 0; } w.have += n; return n; };
// Start at a part of the level, or start that part again
export function enter(w, room, all) {
  const R = K.ROOMS[room]; w.room = room; w.near = null; w.won = false; w.wonT = 0;
  if (all) { w.s = Object.fromEntries(SK.map(k => [k, 0])); w.got = [0, 1, 2].map(i => room > 1 || room === 1 && i < 2 ? 1 : 0); w.have = w.got.reduce((a, b) => a + b, 0); w.seen = [0, 1, 2, 3, 4, 5].map(i => i <= room); }
  if (all || room === 1) { if (!all) { pull(w, ['e1', 'b1']); } w.sled = { side: 0, z: K.SLED.z0, v: 0, dx: 0, vx: 0, dy: 0, mode: 'idle', t: 0 }; w.flip = 1; w.turn = 1; }
  if (all || room === 2) { for (const t of w.tubes) t.at = 'rack'; w.rail = { on: [], shot: null, gain: [], done: room > 2, th: room > 2 ? Math.PI / 3 : 0, om: 0, up: room > 2 ? 9 : 0, cool: 0 }; }
  if (all || room === 3) { if (!all) pull(w, ['e2', 'b2']); w.cyc = { mode: 'idle', t: 0, k: 0, n: 6, r: [], x: [], om: 1, path: 0 }; w.marks = []; }
  if (all || room === 4) { if (!all) pull(w, ['t', 'l', 'm', 'r']); const f = w.fnt; f.st.fill(-1); f.fill = f.ok = f.held = f.pass = 0; f.done = room > 4; f.gone = room > 4 ? 1 : 0; w.lift = { t: room > 4 ? 1 : 0, mode: room > 4 ? 'up' : 'wait', on: 0 }; }
  if (all || room === 5) { if (!all) pull(w, ['c']); const r = w.ring; r.st.fill(-1); r.on = room > 4 ? 1 : 0; r.I = r.heat = r.lit = r.phi = 0; w.items = [{ id: 99, k: 'mag', x: K.MAGNET[0], y: K.MAGNET[1], z: K.MAGNET[2], vx: 0, vy: 0, vz: 0, w: K.MAG.s, h: K.MAG.h, home: [...K.MAGNET], held: false, ground: null }]; }
  w.p = { x: R.at[0], y: R.at[1], z: R.at[2], vx: 0, vy: 0, vz: 0, w: PW, h: PH, dir: R.dir, ground: null, air: 0, jb: 9, hold: null, safe: [...R.at], walk: 0, q: 0, ride: null, fl: 0, trail: 0 };
  place(w, true);
}
export const lens = w => w.rail.on.map(i => w.tubes[i].L * K.RAIL.a);      // each tube with half a gap at both ends
export const gapX = w => { let x = K.RAIL.x0; const X = [x]; for (const l of lens(w)) X.push(x += l); return X; };
const liftAt = t => { const L = K.LIFT, u = ez(t), k = 1 - u, y = k ** 3 * L.a[0] + 3 * k * k * u * (L.a[0] + 13) + 3 * k * u * u * (L.b[0] + 4.5) + u ** 3 * L.b[0], z = k ** 3 * L.a[1] + 3 * k * k * u * (L.a[1] - 2) + 3 * k * u * u * (L.b[1] + 9) + u ** 3 * L.b[1]; return [y, z]; };
function place(w, snap) { // put everything that moves in its new place, and note how far it went
  const M = w.mov, put = (n, x, y, z) => { const m = M[n]; m.dx = snap ? 0 : x - m.x; m.dy = snap ? 0 : y - m.y; m.dz = snap ? 0 : z - m.z; m.x = x; m.y = y; m.z = z; m.boxes.forEach((b, i) => { const r = m.rel[i]; b.x0 = r.x0 + x; b.x1 = r.x1 + x; b.y0 = r.y0 + y; b.y1 = r.y1 + y; b.z0 = r.z0 + z; b.z1 = r.z1 + z; }); };
  const s = w.sled; put('sled', K.SLED.x + s.dx, K.SLED.y + s.dy, s.z); K.SLABS.forEach((q, i) => put('slab' + i, 0, q.y - 15 * (1 - ez((w.rail.up - i * .34) / 1.5)), 0)); const [y, z] = liftAt(w.lift.t); put('lift', K.LIFT.x, y, z);
}
export const solids = w => { const S = []; for (const m of Object.values(w.mov)) for (const b of m.boxes) S.push(b); for (const o of w.items) if (!o.held) S.push(o.box = { x0: o.x - o.w, x1: o.x + o.w, y0: o.y, y1: o.y + o.h, z0: o.z - o.w, z1: o.z + o.w, item: o }); return S; };
const each = function* (S) { yield* K.STATIC; yield* S; };
const free = (b, S, me) => { for (const s of each(S)) if (s.item !== me && hit(b, s)) return false; return true; };
function move(w, b, S, dt, me) { // one axis at a time; stop at whatever is in the way; low steps are simply walked up
  for (const [a, lo, hi] of [['x', 'x0', 'x1'], ['z', 'z0', 'z1']]) {
    const v = b['v' + a], a0 = b[a]; if (!v) continue; b[a] += v * dt;
    for (const s of each(S)) if (s.item !== me && hit(b, s)) {
      if (me === b && s.y1 - b.y <= .42 && b.ground && b.vy < 3) { const y = b.y; b.y = s.y1 + EPS; if (free(b, S, me)) continue; b.y = y; }
      { const a1 = b[a]; b[a] = a0; const was = hit(b, s); b[a] = a1; if (was) continue; }
      b[a] = v > 0 ? s[lo] - b.w - EPS : s[hi] + b.w + EPS; b['v' + a] = 0;
    }
  }
  const dy = b.vy * dt; b.y += dy; b.ground = null; let top = -1e9;
  for (const s of each(S)) if (s.item !== me && hit(b, s)) { if (dy <= 0 && s.y1 - b.y < Math.max(.3, -dy + .05)) { if (s.y1 > top) { top = s.y1; b.ground = s; } } else if (dy > 0) { b.y = s.y0 - b.h - EPS; b.vy = 0; } }
  if (b.ground) { b.landV = -b.vy; b.y = top; b.vy = 0; }
  if (b.vy <= 0) for (const i of K.ISLES) if (b.y <= i.y + EPS && b.y > i.y - 1.2 && K.onIsle(i, b.x, b.z) && b.y >= top) { b.landV = b.ground ? b.landV : -b.vy; b.y = i.y; b.vy = 0; b.ground = b.ground || i; }
}
export const onSled = w => w.p.ground && w.p.ground.mov === 'sled', onLift = w => w.p.ground && w.p.ground.mov === 'lift';
const inField = p => K.FIELDS.find(f => p.x > f.x0 - .05 && p.x < f.x1 && p.y > f.y0 && p.y < f.y1 && p.z > f.z0 && p.z < f.z1);
const railSlot = (w, x) => { const X = gapX(w); let i = 0; while (i < X.length - 1 && x > (X[i] + X[i + 1]) / 2) i++; return i; };

// What can be done right here
export function look(w) {
  const p = w.p; if (p.ride || w.won) return null; const fx = -Math.sin(p.dir), fz = -Math.cos(p.dir), L = [], add = (t, o, r = 1.45, k = -.2) => { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d < r && Math.abs(o.y - p.y) < 1.3 && dx * fx + dz * fz > k * d) L.push({ t, d, x: o.x, y: o.y, z: o.z, ...o.o }); }, tube = p.hold && p.hold.L;
  if (!p.hold) {
    K.DOMES.forEach((d, i) => { if (p.q !== d.q) add('touch', { ...d, o: { i } }); }); for (const id of SK) { const s = K.SOCK[id], n = w.s[id], t = w.have && n < 3 ? 'add' : n ? 'take' : null; if (t && !(id === 'c' && !w.ring.on) && !('tlmr'.includes(id) && w.fnt.done)) add(t, { ...s, o: { id } }); }
    K.FLIP.forEach((f, i) => { if (w.sled.mode === 'idle') add('flip', { ...f, o: { i } }); }); if (!w.rail.shot && !w.rail.cool) add('launch', K.FIRE);
    if (onSled(w) && w.sled.mode === 'idle') L.push({ t: 'ride', d: .5, x: w.mov.sled.x, y: K.SLED.y, z: w.sled.z }); const c = K.CYC; if (w.cyc.mode === 'idle' && Math.hypot(p.x - c.x, p.z - c.z) < 1.25 && Math.abs(p.y - c.y) < .5) L.push({ t: 'spin', d: .5, x: c.x, y: c.y, z: c.z });
    if (!w.rail.shot) for (const t of w.tubes) { const o = tubeAt(w, t); if (t.at === 'rack') add('tube', { x: o.x, y: K.RACK.y, z: K.RACK.z, o: { id: t.id, h: t.L * K.RAIL.a + .5 } }, 1.5); else if (t.at === 'rail') { const h = t.L * K.RAIL.a / 2, dx = Math.max(0, Math.abs(o.x - p.x) - h), dz = o.z - p.z; if (Math.hypot(dx, dz) < 1.35 && dz * fz > -.2) L.push({ t: 'tube', d: Math.hypot(dx * 3, dz) + .1, x: o.x, y: 41.2, z: o.z, id: t.id, h: 1.5 }); } }
  } else if (tube) {
    const R = K.RAIL, X = gapX(w), dz = R.z - p.z; if (!w.rail.shot && w.rail.on.length < 4 && p.x > R.x0 - 1 && p.x < 65 && Math.abs(dz) < 1.75 && dz * fz > -.2) { const i = railSlot(w, p.x); L.push({ t: 'set', d: Math.abs(dz), i, x: X[i], y: 41.2, z: R.z, h: 1.5 }); }
    if (Math.abs(p.z - K.RACK.z) < 1.6 && p.x > K.RACK.x - 1.2 && p.x < K.RACK.x + K.RACK.dx * 6 + 1.2) L.push({ t: 'back', d: 1.2, x: K.RACK.x + K.RACK.dx * p.hold.id, y: 41, z: K.RACK.z, h: 1.2 });
  } else return { t: 'drop' };
  let best = null; for (const a of L) if (!best || a.d < best.d) best = a; if (best || p.hold) return best;
  for (const o of w.items) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(Math.max(0, Math.abs(dx) - o.w), Math.max(0, Math.abs(dz) - o.w)); if (d < REACH - .3 && o.y < p.y + 1.7 && o.y > p.y - 1.1 && dx * fx + dz * fz > -.35 * Math.hypot(dx, dz)) best = { t: 'lift', o, x: o.x, y: o.y, z: o.z, h: o.h + .5 }; }
  return best;
}
export function tubeAt(w, t) { // where a tube belongs right now: standing in the rack, or lying on the rail
  const R = K.RAIL; if (t.at === 'rack') return { x: K.RACK.x + K.RACK.dx * t.id, y: K.RACK.y + .42 + (t.L * R.a - R.gap) / 2, z: K.RACK.z, up: 1 }; const X = gapX(w), i = w.rail.on.indexOf(t.id); return i < 0 ? { x: w.p.x, y: w.p.y + 1.6, z: w.p.z, up: 0 } : { x: (X[i] + X[i + 1]) / 2, y: R.y, z: R.z, up: 0 };
}
// Where a thing would be put down: one step ahead, the first free place from chest height downwards
export function spot(w, S) { const p = w.p, o = p.hold; if (!o || o.L) return null; const fx = -Math.sin(p.dir), fz = -Math.cos(p.dir), d = PW + o.w + .25; for (const k of [1, 1.12, .86]) for (const y of [.95, .6, .3, .05]) { const b = { x: p.x + fx * d * k, y: p.y + y, z: p.z + fz * d * k, w: o.w - .01, h: o.h }; if (free(b, S, o) && !(Math.abs(b.x - p.x) < b.w + PW && Math.abs(b.z - p.z) < b.w + PW)) return b; } return null; }
const zap = w => { const p = w.p; if (p.q) emit(w, 'zap', { q: p.q }); p.q = 0; };
function act(w, S) {
  const p = w.p, a = look(w); if (!a) return emit(w, 'nope');
  if (a.t === 'touch') { p.q = K.DOMES[a.i].q; return emit(w, 'touch', { q: p.q, x: a.x, y: a.y, z: a.z }); }
  if (a.t === 'add') { w.have--; w.s[a.id]++; return emit(w, 'add', { id: a.id, n: w.s[a.id] }); } if (a.t === 'take') { const n = pull(w, [a.id]); return emit(w, 'take', { id: a.id, n }); }
  if (a.t === 'flip') { w.flip = -w.flip; return emit(w, 'flip', { i: a.i }); }
  if (a.t === 'ride') { const s = w.sled; s.mode = 'charge'; s.t = 0; p.ride = 'sled'; p.vx = p.vz = 0; return emit(w, 'ride'); }
  if (a.t === 'spin') { const c = w.cyc; c.mode = 'charge'; c.t = 0; p.ride = 'cyc'; p.vx = p.vy = p.vz = 0; c.from = [p.x, p.y, p.z]; return emit(w, 'spin'); }
  if (a.t === 'tube') { const t = w.tubes[a.id]; if (t.at === 'rail') w.rail.on.splice(w.rail.on.indexOf(t.id), 1); t.at = 'hand'; p.hold = t; w.rail.gain = []; return emit(w, 'lift', { L: t.L }); }
  if (a.t === 'set') { p.hold.at = 'rail'; w.rail.on.splice(a.i, 0, p.hold.id); p.hold = null; w.rail.gain = []; return emit(w, 'set', { x: a.x }); } if (a.t === 'back') { p.hold.at = 'rack'; p.hold = null; return emit(w, 'set', { x: a.x, z: a.z }); }
  if (a.t === 'launch') { w.rail.shot = { mode: 'wait', t: 0, x: K.RAIL.x0 - .5, v: 0, e: 0, i: 0 }; w.rail.gain = []; return emit(w, 'launch'); }
  if (a.t === 'drop') { const s = spot(w, S), o = p.hold; if (!s) return emit(w, 'nope'); Object.assign(o, { x: s.x, y: s.y, z: s.z, vx: p.vx * .3, vy: 0, vz: p.vz * .3, held: false, ground: null }); p.hold = null; return emit(w, 'drop', { o }); }
  if (a.t === 'lift') { a.o.held = true; a.o.ground = null; p.hold = a.o; emit(w, 'lift', { o: a.o }); }
}

// —— The sled ——
export const net = w => { const s = w.sled, E = 1 + w.s.e1, B = w.s.b1 * w.flip * (s.side ? -1 : 1); return [E, B]; };      // push to the east from the clouds, push to the west from the magnets
function sled(w, dt) {
  const s = w.sled, S = K.SLED, p = w.p; s.t += dt; if (s.mode === 'idle') { s.dx += (0 - s.dx) * Math.min(1, dt * 6); s.z = s.side ? S.z1 : S.z0; return; }
  if (s.mode === 'charge') { if (s.t > .5 && !p.q) { p.q = 1; emit(w, 'bolt', { x: p.x, y: p.y, z: p.z }); } if (s.t > 1.15) { s.mode = 'go'; s.t = 0; s.v = s.vx = 0; } }
  else if (s.mode === 'go') {
    const d = s.side ? 1 : -1, to = s.side ? S.z0 : S.z1, [E, B] = net(w); s.v = ap(s.v, S.v, 26 * dt); const left = Math.abs(to - s.z); if (left < 1.1) s.v = Math.max(1.2, S.v * left / 1.1); const f = s.v / S.v; s.vx += S.k * (E * Math.min(1, s.t * 3) - B * f) * dt; if (E === B) s.vx *= Math.exp(-dt * 3); s.dx += s.vx * dt; s.z += d * s.v * dt;
    if (Math.abs(s.dx) > S.edge) { s.mode = 'fall'; s.t = 0; s.vy = 0; emit(w, 'tip', { side: Math.sign(s.dx) }); } else if (d < 0 ? s.z <= to : s.z >= to) { s.z = to; s.side = 1 - s.side; s.mode = 'idle'; s.v = 0; p.ride = null; zap(w); emit(w, 'dock'); }
  } else if (s.mode === 'fall') { s.vy -= G * .8 * dt; s.dx += s.vx * dt; s.z += (s.side ? 1 : -1) * s.v * dt; s.dy += s.vy * dt; if (s.dy < -9) { s.dy = s.dx = s.v = 0; s.mode = 'idle'; p.ride = null; respawn(w); } }
}
// —— The rail —— the ball gains or loses at every gap, depending on where the beat is at that moment
export const wave = w => Math.sin(Math.PI * w.ac);
function rail(w, dt) {
  const R = K.RAIL, r = w.rail, s = r.shot, v1 = R.a / R.half; if (r.done) r.up += dt; r.cool = Math.max(0, r.cool - dt);
  { const L = 2.35, T = Math.PI / 3; if (r.done && r.th >= T) { r.om = 0; r.th += (T - r.th) * Math.min(1, dt * 9); } else { r.om += (-G / L * Math.sin(r.th) - r.om * (r.done ? 0 : .55)) * dt; r.th += r.om * dt; if (r.done && r.th >= T) { r.th = T; emit(w, 'latch'); } } }
  if (!s) return; s.t += dt;
  if (s.mode === 'wait') { const a = ((w.ac - .5) % 2 + 2) % 2, b = a - dt / R.half; if (s.t > .55 && b < 0) { s.mode = 'run'; s.x = R.x0; s.e = 1; s.v = v1; s.i = 1; s.ac = w.ac; r.gain[0] = 1; emit(w, 'gap', { x: s.x, g: 1, e: 1, i: 0 }); } }
  else if (s.mode === 'run') {
    const X = gapX(w); s.x += s.v * dt; if (s.i < X.length && s.x >= X[s.i]) { const g = (s.i % 2 ? -1 : 1) * Math.sin(Math.PI * (w.ac - (s.x - X[s.i]) / s.v / R.half)); s.e += g; r.gain[s.i] = g; emit(w, 'gap', { x: X[s.i], g, e: Math.max(0, s.e), i: s.i }); s.i++; if (s.e < .05) { s.mode = 'die'; s.t = 0; s.v = -.8; emit(w, 'fizz', { x: s.x }); } else s.v = v1 * Math.sqrt(s.e); }
    if (s.x >= R.bell - .32) { s.mode = 'hit'; s.t = 0; const c = clamp(1 - .1064 * s.e, -1, 1); r.om = Math.sqrt(2 * G / 2.35 * (1 - c)) * 1.0; r.th = Math.max(0, r.th); if (s.e >= R.need) r.done = true; emit(w, 'bell', { e: s.e }); s.v = 0; }
  } else if (s.mode === 'die') { s.x += s.v * dt; if (s.t > .8) { r.shot = null; r.cool = .2; } } else if (s.t > .9) { r.shot = null; r.cool = .5; }
}
// —— The spiral —— the time for half a turn never changes; the radius of the last turn, and with it the speed, is set by the magnet
const UE = [1, 1.5, 2, 3];
export function plan(w) { const C = K.CYC, b = 1 + w.s.b2 / 3, n = 2 * Math.ceil(C.n * b * b / UE[w.s.e2] / 2 - 1e-6), r = [], x = []; for (let k = 1; k <= n; k++) r.push(C.R * Math.sqrt(k / n)); x[n - 1] = C.R; for (let k = n - 1; k > 0; k--) x[k - 1] = x[k] + (k % 2 ? -2 : 2) * r[k - 1]; return { n, r, x, om: C.v * b / C.R, v: C.v * b }; }
function spiral(w, dt) {
  const C = K.CYC, c = w.cyc, p = w.p; if (c.mode === 'idle') return; c.t += dt;
  if (c.mode === 'charge') { if (!c.pl) c.pl = plan(w); const u = ez(c.t / .95); p.x = c.from[0] + (C.x + c.pl.x[0] - c.from[0]) * u; p.y = c.from[1] + (C.y + C.up - c.from[1]) * u; p.z = c.from[2] + (C.z - c.from[2]) * u; p.dir += (Math.PI - p.dir) * Math.min(1, dt * 5); if (c.t > .55 && !p.q) { p.q = 1; emit(w, 'bolt', { x: p.x, y: p.y, z: p.z, small: 1 }); } if (c.t > 1.1) { Object.assign(c, c.pl); c.pl = null; c.mode = 'spin'; c.k = 0; c.a = 0; emit(w, 'kick', { x: p.x, z: p.z, k: 1, n: c.n }); } }
  else if (c.mode === 'spin') {
    c.a += c.om * dt; while (c.a >= Math.PI) { c.a -= Math.PI; c.k++; const x = C.x + c.x[c.k]; emit(w, 'kick', { x, z: C.z, k: c.k + 1, n: c.n }); if (c.k === c.n - 1) { const q = c.a / c.om; p.x = C.x + C.R; p.z = C.z - c.v * q; p.y = C.y + C.up - G * q * q / 2; p.vx = 0; p.vy = -G * q; p.vz = -c.v; p.dir = 0; c.mode = 'fly'; c.t = 0; p.ride = 'fly'; emit(w, 'fling', { v: c.v }); return; } }
    const r = c.r[c.k], q = c.k % 2 ? 1 : -1, m = c.x[c.k] - q * r, a = c.a; p.x = C.x + m + q * r * Math.cos(a); p.z = C.z - q * r * Math.sin(a); p.y = C.y + C.up; const vx = -q * Math.sin(a), vz = -q * Math.cos(a), sp = r * c.om; p.dir = Math.atan2(-vx, -vz); p.vx = vx * sp; p.vz = vz * sp;
  } else if (c.mode === 'fly' && p.ride !== 'fly') { c.mode = 'idle'; c.t = 0; }
}
// —— The fountain —— every spark is pushed by the real force, twice a frame
const bump = (x, c) => Math.exp(-(((x - c) / .8) ** 2));
function fountain(w, dt) {
  const F = K.FNT, f = w.fnt, W1 = TAU * F.v * .972 / (2 * (F.wall - F.src)), n = f.n, k = Math.min(1, dt * 3.5); f.bt += (1 + w.s.t - f.bt) * k; f.l += (w.s.l - f.l) * k; f.m += (w.s.m - f.m) * k; f.r += (w.s.r - f.r) * k; if (f.gone >= 1) return;
  f.acc += f.done ? 0 : dt * 74; while (f.acc > 1) { f.acc--; let g = 0; for (; g < n; g++) { f.nx = (f.nx + 1) % n; if (f.st[f.nx] < 0) break; } if (g === n) break; const i = f.nx, c = 1 - rnd() * (1 - Math.cos(.34)), s = Math.sqrt(1 - c * c), a = rnd() * TAU; f.x[i] = F.src + rnd() * F.v * dt; f.y[i] = f.z[i] = 0; f.u[i] = F.v * c; f.v[i] = F.v * s * Math.cos(a); f.q[i] = F.v * s * Math.sin(a); f.age[i] = f.bn[i] = 0; f.st[i] = 0; }
  let held = 0, inn = 0, all = 0; const sub = 2, h = dt / sub, w2 = 8.5;
  for (let i = 0; i < n; i++) { let st = f.st[i]; if (st < 0) continue; f.age[i] += dt; for (let q = 0; q < sub; q++) {
    const x = f.x[i], y = f.y[i], z = f.z[i], u0 = f.u[i]; let Bx, dB = 0; if (st === 0) Bx = f.bt * W1; else { const a = bump(x, F.L), b = bump(x, F.M), c = bump(x, F.R); Bx = w2 * (1 + 3.4 * (f.l * a + f.m * b + f.r * c)); dB = w2 * 3.4 * -2 / .64 * (f.l * a * (x - F.L) + f.m * b * (x - F.M) + f.r * c * (x - F.R)); }
    const tx = Bx * h / 2, ty = -y / 2 * dB * h / 2, tz = -z / 2 * dB * h / 2, s = 2 / (1 + tx * tx + ty * ty + tz * tz), u = f.u[i], v = f.v[i], r = f.q[i], a = u + (v * tz - r * ty), b = v + (r * tx - u * tz), c = r + (u * ty - v * tx); f.u[i] = u + s * (b * tz - c * ty); f.v[i] = v + s * (c * tx - a * tz); f.q[i] = r + s * (a * ty - b * tx); f.x[i] = x + f.u[i] * h; f.y[i] = y + f.v[i] * h; f.z[i] = z + f.q[i] * h;
    if (st === 2 && u0 * f.u[i] < 0 && f.bn[i] < 9) f.bn[i]++;      // turned back at one end
    if (st === 0 && f.x[i] >= F.wall) { all++; if (Math.hypot(f.y[i], f.z[i]) > F.hole) { f.hits.push([f.y[i], f.z[i], w.t]); if (f.hits.length > 40) f.hits.shift(); st = -1; f.pass += (0 - f.pass) * .03; break; } f.pass += (1 - f.pass) * .03; st = 1; }
    else if (st === 1 && f.x[i] > F.M) { const c = rnd() * 2 - 1, s = Math.sqrt(1 - c * c), a = rnd() * TAU; f.u[i] = F.v * c; f.v[i] = F.v * s * Math.cos(a); f.q[i] = F.v * s * Math.sin(a); st = 2; f.age[i] = 0; }
    else if (st > 0 && (f.x[i] > F.R + 1.9 || f.x[i] < F.wall + .3 && f.u[i] < 0)) { st = -1; break; }
  } if (st === 2) { if (f.bn[i] > 1) held++; if (f.age[i] > (f.done ? 1.6 : 5.5) + (i % 7) * .4) st = -1; } f.st[i] = st; }
  f.held += (held - f.held) * Math.min(1, dt * 4); f.fill = clamp(f.held / 190); if (!f.done) { f.ok = f.held > 165 ? f.ok + dt : Math.max(0, f.ok - dt); if (f.ok > 1.1) { f.done = true; f.gone = 0; emit(w, 'ember'); } } else f.gone = Math.min(1, f.gone + dt / 3);
}
function lift(w, dt) {
  const l = w.lift; if (l.mode === 'wait') { l.on = w.fnt.done && w.fnt.gone > .6 && onLift(w) ? l.on + dt : 0; if (l.on > .8) { l.mode = 'go'; emit(w, 'rise'); if (pull(w, ['t', 'l', 'm', 'r'])) emit(w, 'bring'); } }
  else if (l.mode === 'go') { l.t = Math.min(1, l.t + dt / 11); const p = w.p, m = w.mov.lift, q = K.LIFT.w - .42; p.x = clamp(p.x, m.x - q, m.x + q); p.z = clamp(p.z, m.z - q, m.z + q); if (l.t >= 1) { l.mode = 'up'; l.on = 0; emit(w, 'dock'); } } else if (!w.ring.on && (l.on += dt) > .9) { w.ring.on = 1; emit(w, 'pour'); }
}
// —— The ring —— sparks of one sign drift up, the other sign down; a twisted field carries each one over the top and under the bottom in turn
function ring(w, dt) {
  const R = K.RING, r = w.ring, p = w.p, m = w.items[0]; if (!r.on || w.room !== 5) { r.phi = 0; return; } const x = p.hold === m ? p.x : m.x, y = (p.hold === m ? p.y + 1.5 : m.y + .35), z = p.hold === m ? p.z : m.z, rr = Math.hypot(x - R.x, z - R.z), f = Math.exp(-(((y - R.y) / 1.9) ** 2)) * Math.exp(-((rr / 2.7) ** 2)), e = clamp(Math.abs(f - r.phi) / dt / .5); r.phi = f; r.emf = e;
  r.I = r.lit ? Math.min(1, r.I + dt) : e > r.I ? r.I + (e - r.I) * Math.min(1, dt * 7) : r.I * Math.exp(-dt / 1.5); if (!r.lit) { r.heat = clamp(r.heat + (r.I > .45 ? dt / 1.5 : -dt * .25)); if (r.heat >= 1) { r.lit = 1; w.won = true; w.wonT = 0; emit(w, 'win'); } }
  const n = r.n, vd = .62 / (1 + .45 * w.s.c), Om = 3.6 * r.I; r.acc += dt * (r.lit ? 260 : 150); while (r.acc > 1) { r.acc--; let g = 0; for (; g < n; g++) { r.nx = (r.nx + 1) % n; if (r.st[r.nx] < 0) break; } if (g === n) break; const i = r.nx, q = .55 * Math.sqrt(rnd()), a = rnd() * TAU; r.a[i] = r.lit ? rnd() * TAU : Math.PI / 2 + (rnd() - .5) * 5; r.u[i] = q * Math.cos(a); r.h[i] = q * Math.sin(a); r.sg[i] = i % 2 ? 1 : -1; r.va[i] = (.75 + rnd() * .5) * (rnd() < .5 ? 1 : -1) * 1.25; r.age[i] = 0; r.st[i] = 0; }
  let k = 0; const c = Math.cos(Om * dt), s = Math.sin(Om * dt); for (let i = 0; i < n; i++) { if (r.st[i] < 0) continue; r.age[i] += dt; r.a[i] += r.va[i] * dt; if (r.st[i] === 0) { const d = Math.sign(r.va[i]), u = r.u[i], h = r.h[i]; r.u[i] = u * c - d * h * s; r.h[i] = d * u * s + h * c + r.sg[i] * vd * dt; k++; if (Math.hypot(r.u[i], r.h[i]) > R.a) { r.st[i] = 1; r.age[i] = 0; } else if (r.age[i] > 9) r.st[i] = -1; } else { r.h[i] += r.sg[i] * (1.1 + r.age[i] * 1.6) * dt; if (r.age[i] > 1.5) r.st[i] = -1; } } r.keep += (k / n - r.keep) * Math.min(1, dt * 2);
}
function respawn(w) { const p = w.p; [p.x, p.y, p.z] = p.safe; p.vx = p.vy = p.vz = 0; p.ground = null; p.q = 0; p.ride = null; p.fl = 0; if (p.hold && p.hold.L) { p.hold.at = 'rack'; p.hold = null; } if (w.cyc.mode !== 'idle') { w.cyc.mode = 'idle'; w.cyc.t = 0; } emit(w, 'fall'); }

export function step(w, inp, dt = DT) {
  const p = w.p; w.t += dt; if (w.won) w.wonT += dt; const C = w.cyc, om = C.mode === 'spin' ? C.om / Math.PI : p.x > 84 && p.z > -26 && p.x < 112 ? K.CYC.v * (1 + w.s.b2 / 3) / K.CYC.R / Math.PI : 1 / K.RAIL.half; w.bps = om; w.ac = C.mode === 'spin' ? C.k + C.a / Math.PI + .5 : w.ac + dt * om;
  sled(w, dt); rail(w, dt); spiral(w, dt); if (w.room === 4 || w.room === 3 && p.z < -20 || w.fnt.done && w.fnt.gone < 1) fountain(w, dt); lift(w, dt); ring(w, dt); place(w); let S = solids(w);
  for (const b of [p, ...w.items]) { if (b.held) continue; const m = b.ground && b.ground.mov ? w.mov[b.ground.mov] : null; if (m) { b.x += m.dx; b.y += m.dy; b.z += m.dz; } }
  for (const m of Object.values(w.mov)) for (const s of m.boxes) for (const b of [p, ...w.items]) if (!b.held && !b.ride && hit(b, s) && s.y1 - b.y < .6) { b.y = s.y1 + EPS; b.vy = Math.max(b.vy, 0); }
  if (inp.act) act(w, S), S = solids(w);
  if (p.ride === 'sled') { const m = w.mov.sled; p.x += (m.x - p.x) * Math.min(1, dt * 12); p.y = m.y; p.z += (m.z - p.z) * Math.min(1, dt * 18); if (w.sled.mode !== 'charge') { p.x = m.x; p.z = m.z; } p.vx = p.vz = p.vy = 0; const to = w.sled.side ? Math.PI : 0; let d = to - p.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); p.dir += d * Math.min(1, dt * 8); p.ground = m.boxes[0]; }
  else if (p.ride !== 'cyc') {
    const fly = p.ride === 'fly', tube = p.hold && p.hold.L, sp = tube ? 4.3 : p.hold ? 4.6 : 5, ml = Math.hypot(inp.mx || 0, inp.mz || 0), mx = ml > 1 ? inp.mx / ml : inp.mx || 0, mz = ml > 1 ? inp.mz / ml : inp.mz || 0, f = !p.ground && p.q && !fly ? inField(p) : null, acc = (p.ground ? 38 : 17) * dt; p.fl = f ? 1 : 0;
    if (!fly) { if (!f) p.vx = ap(p.vx, mx * sp, acc); p.vz = ap(p.vz, mz * sp, acc); if (ml > .1) { let d = Math.atan2(-mx, -mz) - p.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); p.dir += d * (1 - Math.exp(-dt * 14)); } }
    p.air = p.ground ? 0 : p.air + dt; p.jb = inp.jump ? 0 : p.jb + dt; if (p.jb < .13 && p.air < .1 && !fly) { p.vy = p.hold ? 6.6 : JUMP; emit(w, 'jump'); p.jb = 9; p.air = 1; p.ground = null; }
    p.vy -= G * dt; if (f) { const a = OM * p.q * f.s * dt, c = Math.cos(a), s = Math.sin(a), k = Math.exp(-dt * 1.15), vx = p.vx, vy = p.vy; p.vx = (vx * c - vy * s) * k; p.vy = (vx * s + vy * c) * k; }
    const R = K.RING; if (p.hold && p.hold.k === 'mag' && w.ring.on && p.vy < 0) { const r = Math.hypot(p.x - R.x, p.z - R.z), h = p.y + 1.5 - R.y; if (r < 3.6) { p.vy += -p.vy * G / 2.0 * dt * Math.exp(-((h / 2.5) ** 2)); if (Math.abs(h) < 4) { p.vx += (R.x - p.x) * 5 * dt; p.vz += (R.z - p.z) * 5 * dt; p.vx *= Math.exp(-dt * 2.2); p.vz *= Math.exp(-dt * 2.2); } } }
    p.vy = Math.max(p.vy, -34); const air = !p.ground, vy = p.vy, y0 = p.y, zf = p.z; p.landV = 0; move(w, p, S, dt, p);
    if (fly) { const lv = K.ISLES[5].y + .04; if (y0 > lv && p.y <= lv && !p.ground) { const u = (y0 - lv) / (y0 - p.y), z = zf + (p.z - zf) * u; w.marks.push({ x: p.x, y: lv, z, k: w.s.b2, e: w.s.e2 }); if (w.marks.length > 8) w.marks.shift(); emit(w, 'mark', { x: p.x, y: lv, z }); } if (p.ground) { p.ride = null; w.cyc.mode = 'idle'; w.cyc.t = 0; p.vz *= .25; zap(w); if (p.z < -27) { emit(w, 'made'); if (pull(w, ['e2', 'b2'])) emit(w, 'bring'); } } else if (Math.abs(p.vz) < 1) p.ride = null; }
    if (p.ground && air && vy < -2) emit(w, 'land', { v: -vy });
  }
  p.walk += p.ride ? 0 : Math.hypot(p.vx, p.vz) * dt; if (p.ground && p.ground.gnd) zap(w); p.trail = p.fl || p.ride === 'cyc' || p.ride === 'fly' ? 1 : Math.max(0, p.trail - dt * .9);
  if (p.hold && p.hold.L && Math.hypot(p.x - 57, p.z - 6) > 17) { p.hold.at = 'rack'; p.hold = null; emit(w, 'set', {}); }
  K.QUANTA.forEach((q, i) => { if (!w.got[i] && Math.hypot(p.x - q.x, p.z - q.z) < 1.5 && Math.abs(p.y - q.y) < 1.6) { w.got[i] = 1; w.have++; emit(w, 'quantum', { i, x: q.x, y: q.y + 1.1, z: q.z }); } });
  for (const o of w.items) { // the magnet
    if (o.held) { o.x = p.x; o.y = p.y + 1.15; o.z = p.z; continue; } const R = K.RING, f = (o.ground ? 14 : .4) * dt; o.vx = ap(o.vx, 0, f); o.vz = ap(o.vz, 0, f); o.vy -= G * dt; if (w.ring.on && o.vy < 0 && Math.hypot(o.x - R.x, o.z - R.z) < 3.6) o.vy += -o.vy * G / 2.0 * dt * Math.exp(-(((o.y + .35 - R.y) / 2.5) ** 2)); const a = !o.ground, vy = o.vy; move(w, o, S, dt, o); if (o.ground && a && vy < -1.5) emit(w, 'thud', { o, v: -vy }); if (o.y < 52) { [o.x, o.y, o.z] = o.home; o.vx = o.vy = o.vz = 0; }
  }
  // Which part are we in; whoever falls is put back where he last stood firmly
  const r = w.room; let to = r; if (p.z < -62) to = p.y > 60 ? 5 : r; else if (p.x < 46) to = 0; else if (p.x < 79 && p.y > 40) to = p.z > 2.4 && p.x < 70 ? 2 : p.z < -3 ? 1 : r === 0 || r > 2 ? 1 : r; else if (p.x >= 85 && p.z > -26) to = 3; else if (p.z < -27.5 && p.x > 84 && p.y < 45) to = p.ground || r === 4 ? 4 : r; else if (p.y > 60) to = 5; if (to !== r && !p.ride) { w.room = to; if (!w.seen[to]) { w.seen[to] = true; emit(w, 'room', { r: to }); } }
  const low = w.lift.mode === 'go' ? -99 : p.x < 30 ? 33 : p.x < 48 ? 31.5 : p.z < -62 ? 53 : p.x > 84 && p.z < -20 ? 29 : 31; if (!p.ride || p.ride === 'fly') { if (p.y < low) respawn(w); else if (p.ground && !p.ground.mov && !p.ground.item && !p.ground.torus) { p.st = (p.st || 0) + dt; if (p.st > .35) { p.st = 0; const g = p.ground; if (g.r ? K.onIsle(g, p.x, p.z) && Math.hypot(p.x - g.x, p.z - g.z) < K.rimOf(g, Math.atan2(p.z - g.z, p.x - g.x)) - 1 : g.stair ? p.y < 66 : p.x > g.x0 + .5 && p.x < g.x1 - .5 && p.z > g.z0 + .5 && p.z < g.z1 - .5) p.safe = [p.x, p.y, p.z]; } } }
  w.near = look(w);
}
