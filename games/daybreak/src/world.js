// The rules, and nothing about pictures: walking, charge, the two bridges, the motorbike, the tubes, the spiral, the sparks, the ring
import * as K from './level.js';
import * as Rd from './track.js';
export const G = 22, DT = 1 / 120, PW = .3, PH = 1.15, OM = 7.3;      // OM: how fast a charged robot turns in the field of the two gaps
const JUMP = 7.42, REACH = 1.35, EPS = 1e-4, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ap = (v, to, d) => v < to ? Math.min(to, v + d) : Math.max(to, v - d), ez = t => { t = clamp(t); return t * t * (3 - 2 * t); }, rnd = Math.random;
const hit = (b, s) => b.x + b.w > s.x0 && b.x - b.w < s.x1 && b.z + b.w > s.z0 && b.z - b.w < s.z1 && b.y + b.h > s.y0 && b.y < s.y1;
const emit = (w, t, o = {}) => w.ev.push({ t, ...o });

export function create(room = 0) {
  const F = K.FNT, w = { t: 0, ev: [], room, seen: [], p: null, items: [], mov: {}, ac: 0, beat: K.RAIL.half, near: null, won: false, wonT: 0, marks: [] }, M = w.mov, mk = (n, boxes) => { M[n] = { n, boxes: boxes.map(b => ({ ...b, mov: n })), rel: boxes, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 }; };
  const l = K.LIFT.w; mk('bike', [{ x0: -.62, x1: .62, y0: 0, y1: 1.05, z0: -.62, z1: .62, m: 'metal' }]); for (const k in K.BRIDGE) { const q = K.BRIDGE[k]; mk('bridge' + k, [{ x0: -q.w, x1: q.w, y0: -.36, y1: 0, z0: -q.l, z1: q.l, m: k === 'b' ? 'metal' : 'stone' }]); } mk('lift', [{ x0: -l, x1: l, y0: -K.LIFT.h, y1: 0, z0: -l, z1: l, m: 'stone' }]);
  w.tubes = K.TUBES.map((t, id) => ({ id, L: t.L, at: 'rack' })); const f = n => new Float32Array(n);
  w.fnt = { n: F.n, x: f(F.n), y: f(F.n), z: f(F.n), u: f(F.n), v: f(F.n), q: f(F.n), age: f(F.n), st: new Int8Array(F.n).fill(-1), bn: new Uint8Array(F.n), nx: 0, acc: 0, bt: 1, c: [0, 0], pass: 0, held: 0, fill: 0, ok: 0, done: false, hits: [] };
  const n = K.RING.n; w.ring = { on: 0, I: 0, phi: 0, heat: 0, lit: 0, keep: 0, n, a: f(n), u: f(n), h: f(n), va: f(n), sg: new Int8Array(n), age: f(n), st: new Int8Array(n).fill(-1), nx: 0, acc: 0 };
  enter(w, room, true); return w;
}
// Start at a part of the level, or start that part again
export function enter(w, room, all) {
  const R = K.ROOMS[room]; w.room = room; w.near = null; w.won = false; w.wonT = 0;
  if (all) w.seen = [0, 1, 2, 3, 4, 5].map(i => i <= room);
  if (all || room === 0) { w.flip = room ? 1 : -1; w.pull = { b: 0, e: 0 }; w.pro = { b: 0, e: 0, vb: 0, ve: 0, fb: 0, fe: 0 }; }
  if (all || room === 1) { w.bike = { side: room > 1 ? 1 : 0, s: room > 1 ? Rd.LEN : 0, n: 0, v: 0, u: 0, f: 0, gas: 0, mode: 'idle', t: 0, stop: 0, falls: 0, x: 0, y: 0, z: 0, th: 0, roll: 0, pitch: 0 }; stand(w.bike); }
  if (all || room === 2) { for (const t of w.tubes) t.at = 'rack'; w.rail = { on: [], shot: null, marks: [], done: room > 2, tries: 0, cool: 0 }; }
  if (all || room === 3) { w.mix = K.SLIDE.from; w.cyc = { mode: 'idle', t: 0, k: 0, n: 6, r: [], x: [], om: 1, path: 0 }; w.marks = []; }
  if (all || room === 4) { w.tune = room > 4 ? 3 : K.TUNE.from; w.co = room > 4 ? [0, 4] : [...K.COILS.from]; const f = w.fnt; f.c = w.co.map(i => K.COILS.x[i]); f.bt = BT[w.tune]; f.st.fill(-1); f.fill = f.ok = f.held = f.pass = 0; f.done = room > 4; f.gone = room > 4 ? 1 : 0; w.lift = { t: room > 4 ? 1 : 0, mode: room > 4 ? 'up' : 'wait', on: 0 }; }
  if (all || room === 5) { const r = w.ring; r.st.fill(-1); r.on = room > 4 ? 1 : 0; r.I = r.heat = r.lit = r.phi = 0; w.items = [{ id: 99, k: 'mag', x: K.MAGNET[0], y: K.MAGNET[1], z: K.MAGNET[2], vx: 0, vy: 0, vz: 0, w: K.MAG.s, h: K.MAG.h, home: [...K.MAGNET], held: false, ground: null }]; }
  w.p = { x: R.at[0], y: R.at[1], z: R.at[2], vx: 0, vy: 0, vz: 0, w: PW, h: PH, dir: R.dir, ground: null, air: 0, jb: 9, hold: null, safe: [...R.at], walk: 0, q: 0, ride: null, fl: 0, trail: 0 };
  place(w, true);
}
// Where the tubes on the rail begin, measured along it: a gap before each one, and one after the last
export const starts = w => { const X = []; let s = K.RAIL.gap; for (const i of w.rail.on) { X.push(s); s += w.tubes[i].L + K.RAIL.gap; } X.push(s); return X; };
const used = w => w.rail.on.reduce((a, i) => a + w.tubes[i].L, 0), fits = (w, t) => used(w) + t.L <= K.RAIL.room;
const liftAt = t => { const L = K.LIFT, u = ez(t), k = 1 - u, y = k ** 3 * L.a[0] + 3 * k * k * u * (L.a[0] + 13) + 3 * k * u * u * (L.b[0] + 4.5) + u ** 3 * L.b[0], z = k ** 3 * L.a[1] + 3 * k * k * u * (L.a[1] - 2) + 3 * k * u * u * (L.b[1] + 9) + u ** 3 * L.b[1]; return [y, z]; };
function place(w, snap) { // put everything that moves in its new place, and note how far it went
  const M = w.mov, put = (n, x, y, z) => { const m = M[n]; m.dx = snap ? 0 : x - m.x; m.dy = snap ? 0 : y - m.y; m.dz = snap ? 0 : z - m.z; m.x = x; m.y = y; m.z = z; m.boxes.forEach((b, i) => { const r = m.rel[i]; b.x0 = r.x0 + x; b.x1 = r.x1 + x; b.y0 = r.y0 + y; b.y1 = r.y1 + y; b.z0 = r.z0 + z; b.z1 = r.z1 + z; }); };
  const s = w.bike; put('bike', s.x, s.y, s.z); for (const k in K.BRIDGE) { const q = K.BRIDGE[k]; put('bridge' + k, q.x, q.lo + (q.hi - q.lo) * w.pro[k], q.z); } const [y, z] = liftAt(w.lift.t); put('lift', K.LIFT.x, y, z);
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
export const onLift = w => w.p.ground && w.p.ground.mov === 'lift';
const inField = (w, p) => { const f = K.FIELDS.findIndex(f => p.x > f.x0 - .05 && p.x < f.x1 && p.y > f.y0 && p.y < f.y1 && p.z > f.z0 && p.z < f.z1); return f < 0 ? 0 : sideOf(w, f); };
export const sideOf = (w, i) => i ? w.flip : 1;      // which way the lines of a gap run: 1 north, -1 south
const railSlot = (w, x) => { const X = starts(w), s = (x - K.RAIL.x) / K.RAIL.cos; let i = 0; while (i < X.length - 1 && s > X[i] + w.tubes[w.rail.on[i]].L / 2) i++; return i; }, besideRail = p => p.x > K.RAIL.x - .5 && p.x < K.STEPS.top + .2 && p.z > K.RAIL.z && p.z < K.RAIL.z + 3.5, byRack = p => p.z > K.RACK.z - .2 && p.z < K.RACK.z + 1.8 && p.x > K.RACK.x - 1 && p.x < K.RACK.x + K.RACK.n + 1;

// What can be done right here
// Something that slides: one stands beside its handle and pushes it away, one place at a time. not: a place already taken
function push_(w, L, id, q, i, fz, not = -9) { const p = w.p, x = q.x[i], dx = p.x - x, dir = dx < 0 ? 1 : -1, to = i + dir; if (Math.abs(dx) > .95 || p.z < q.z - .2 || p.z > q.z + 1.5 || Math.abs(p.y - q.y) > .6 || fz > .5 || to < 0 || to >= q.x.length || to === not) return; L.push({ t: 'push', id, dir, to, d: .35 + Math.abs(dx) * .5, x, y: q.y, z: q.z }); }
export function look(w) {
  const p = w.p; if (p.ride === 'bike' && w.bike.mode === 'go' && w.bike.t > 1.6 && w.bike.s < .6 && Math.abs(w.bike.v) < .15) return { t: 'off', x: p.x, y: p.y, z: p.z }; if (p.ride || w.won) return null; const fx = -Math.sin(p.dir), fz = -Math.cos(p.dir), L = [], add = (t, o, r = 1.45, k = -.2) => { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d < r && Math.abs(o.y - p.y) < 1.3 && dx * fx + dz * fz > k * d) L.push({ t, d, x: o.x, y: o.y, z: o.z, ...o.o }); }, tube = p.hold && p.hold.L;
  if (!p.hold) {
    for (const k in K.PULL) if (!w.pull[k]) add('pull', { ...K.PULL[k], o: { k } });
    if (w.cyc.mode === 'idle') push_(w, L, 'mix', K.SLIDE, w.mix, fz); if (!w.fnt.done) { push_(w, L, 'tune', K.TUNE, w.tune, fz); for (const j of [0, 1]) push_(w, L, 'co' + j, K.COILS, w.co[j], fz, w.co[1 - j]); }
    add('flip', K.TURN); if (!w.rail.shot && !w.rail.cool && Math.hypot(p.x - K.PAD.x, p.z - K.PAD.z) < .95 && Math.abs(p.y - K.PAD.y) < .6) L.push({ t: 'launch', d: .3, x: K.PAD.x, y: K.PAD.y, z: K.PAD.z });
    const b = w.bike; if (b.mode === 'idle' && !b.side && Math.hypot(p.x - b.x, p.z - b.z) < 3 && Math.abs(p.y - b.y) < 1.3) L.push({ t: 'ride', d: .5, x: b.x, y: b.y, z: b.z }); const c = K.CYC; if (w.cyc.mode === 'idle' && Math.hypot(p.x - c.x, p.z - c.z) < 1.25 && Math.abs(p.y - c.y) < .5) L.push({ t: 'spin', d: .5, x: c.x, y: c.y, z: c.z });
    if (!w.rail.shot) for (const t of w.tubes) { const o = tubeAt(w, t), h = Math.abs(o.d[0]) * t.L / 2, dx = Math.max(0, Math.abs(o.x - p.x) - h); if (t.at === 'rack' && byRack(p) && dx < .7 && fz < .3) L.push({ t: 'tube', d: dx * 2 + Math.abs(o.x - p.x) * .2 + .3, x: o.x, y: o.y, z: o.z, id: t.id }); else if (t.at === 'rail' && besideRail(p) && dx < .5 && fz < .3) L.push({ t: 'tube', d: dx * 2 + Math.abs(o.x - p.x) * .2 + .3, x: o.x, y: o.y, z: o.z, id: t.id }); }
  } else if (tube) {
    if (!w.rail.shot && besideRail(p) && w.rail.on.length < 4 && fz < .3) { const i = railSlot(w, p.x), [x, y, z] = K.onRail(starts(w)[i] + p.hold.L / 2); L.push({ t: fits(w, p.hold) ? 'set' : 'long', d: .5, i, x, y, z }); }
    if (byRack(p)) { const o = tubeAt(w, { ...p.hold, at: 'rack' }); L.push({ t: 'back', d: 1.2, x: o.x, y: o.y, z: o.z }); }
  } else return { t: 'drop' };
  let best = null; for (const a of L) if (!best || a.d < best.d) best = a; if (best || p.hold) return best;
  for (const o of w.items) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(Math.max(0, Math.abs(dx) - o.w), Math.max(0, Math.abs(dz) - o.w)); if (d < REACH - .3 && o.y < p.y + 1.7 && o.y > p.y - 1.1 && dx * fx + dz * fz > -.35 * Math.hypot(dx, dz)) best = { t: 'lift', o, x: o.x, y: o.y, z: o.z, h: o.h + .5 }; }
  return best;
}
// Where a tube belongs right now, and which way it points: in the rack from corner to corner, or on the rail
export function tubeAt(w, t) {
  if (t.at === 'rack') { const { a, b, L } = K.TUBES[t.id], R = K.RACK, up = a[1] === b[1] ? .16 : 0; return { x: R.x + (a[0] + b[0]) / 2, y: R.y + (a[1] + b[1]) / 2 + up, z: R.z - (a[2] + b[2]) / 2, d: [(b[0] - a[0]) / L, (b[1] - a[1]) / L, -(b[2] - a[2]) / L] }; }
  const i = w.rail.on.indexOf(t.id); if (i < 0) return { x: w.p.x, y: w.p.y + 1.6, z: w.p.z, d: [Math.cos(w.p.dir), 0, -Math.sin(w.p.dir)] }; const [x, y, z] = K.onRail(starts(w)[i] + t.L / 2); return { x, y, z, d: [K.RAIL.cos, K.RAIL.sin, 0] };
}
// Where a thing would be put down: one step ahead, the first free place from chest height downwards
export function spot(w, S) { const p = w.p, o = p.hold; if (!o || o.L) return null; const fx = -Math.sin(p.dir), fz = -Math.cos(p.dir), d = PW + o.w + .25; for (const k of [1, 1.12, .86]) for (const y of [.95, .6, .3, .05]) { const b = { x: p.x + fx * d * k, y: p.y + y, z: p.z + fz * d * k, w: o.w - .01, h: o.h }; if (free(b, S, o) && !(Math.abs(b.x - p.x) < b.w + PW && Math.abs(b.z - p.z) < b.w + PW)) return b; } return null; }
const zap = w => { const p = w.p; if (p.q) emit(w, 'zap', { q: p.q }); p.q = 0; };
function act(w, S) {
  const p = w.p, a = look(w); if (!a || a.t === 'long') return emit(w, 'nope');
  if (a.t === 'pull') { w.pull[a.k] = 1; return emit(w, 'pull', { k: a.k, x: a.x, y: a.y, z: a.z }); }
  if (a.t === 'push') { if (a.id === 'mix' || a.id === 'tune') w[a.id] = a.to; else w.co[+a.id[2]] = a.to; return emit(w, 'push', { id: a.id, to: a.to, dir: a.dir, x: a.x, y: a.y, z: a.z }); }
  if (a.t === 'flip') { w.flip = -w.flip; return emit(w, 'flip'); }
  if (a.t === 'ride') { const b = w.bike; b.mode = 'on'; b.t = 0; b.from = [p.x, p.y, p.z, p.dir]; p.ride = 'bike'; p.ground = null; p.vx = p.vy = p.vz = 0; return emit(w, 'ride'); }
  if (a.t === 'off') { const b = w.bike; b.mode = 'off'; b.t = 0; b.v = b.u = b.n = 0; b.from = [p.x, p.y, p.z]; b.to = [...K.PIER]; return emit(w, 'jump'); }
  if (a.t === 'spin') { const c = w.cyc; c.mode = 'charge'; c.t = 0; p.ride = 'cyc'; p.vx = p.vy = p.vz = 0; c.from = [p.x, p.y, p.z]; return emit(w, 'spin'); }
  if (a.t === 'tube') { const t = w.tubes[a.id]; if (t.at === 'rail') w.rail.on.splice(w.rail.on.indexOf(t.id), 1); t.at = 'hand'; p.hold = t; w.rail.marks = []; return emit(w, 'lift', { L: t.L }); }
  if (a.t === 'set') { p.hold.at = 'rail'; w.rail.on.splice(a.i, 0, p.hold.id); p.hold = null; w.rail.marks = []; return emit(w, 'set', { x: a.x, y: a.y, z: a.z, rail: 1 }); } if (a.t === 'back') { p.hold.at = 'rack'; p.hold = null; return emit(w, 'set', { x: a.x, y: a.y, z: a.z }); }
  if (a.t === 'launch') { w.rail.shot = { mode: 'wait', t: 0, s: -.5, u: 0, i: 0, e: 0, from: [p.x, p.y, p.z] }; w.rail.marks = []; w.rail.tries++; p.ride = 'linac'; p.ground = null; p.vx = p.vy = p.vz = 0; return emit(w, 'launch'); }
  if (a.t === 'drop') { const s = spot(w, S), o = p.hold; if (!s) return emit(w, 'nope'); Object.assign(o, { x: s.x, y: s.y, z: s.z, vx: p.vx * .3, vy: 0, vz: p.vz * .3, held: false, ground: null }); p.hold = null; return emit(w, 'drop', { o }); }
  if (a.t === 'lift') { a.o.held = true; a.o.ground = null; p.hold = a.o; emit(w, 'lift', { o: a.o }); }
}

// —— The two bridges —— with the current on the field is strong, and the bridge comes up
function bridges(w, dt) {
  const o = w.pro, p = w.p; for (const k in K.BRIDGE) { const q = K.BRIDGE[k], on = w.pull[k] > 0; o['f' + k] += ((on ? 1 : 0) - o['f' + k]) * Math.min(1, dt * 2.4); o['v' + k] += ((on ? 1.12 * o['f' + k] ** 2 : 0) - o[k]) * 7 * dt - o['v' + k] * (on ? 3 : 4.4) * dt; o[k] += o['v' + k] * dt; if (o[k] >= 1) { if (o['v' + k] > .12) emit(w, 'clang', { k, x: q.x, y: q.hi, z: q.z, v: o['v' + k] }); o[k] = 1; o['v' + k] = 0; } const his = Math.abs(p.x - q.x) < q.w && Math.abs(p.z - q.z) < q.l && p.y < q.hi - .4; if (o[k] < 0 && !his) { o[k] += (0 - o[k]) * Math.min(1, dt * 2); o['v' + k] *= 1 - Math.min(1, dt * 6); }
    if (his && !on && o[k] < .7) { o['v' + k] -= 12 * dt; if (o[k] < -2.2) respawn(w); } }      // the weak field does not carry him: down they go
}
// —— The ride —— only two keys: jets to the back and jets to the front (see track.js)
export const SEAT = .80;      // how high he sits above the road
function stand(b) { const q = Rd.place(b.s, b.n); b.x = q.x; b.z = q.z; b.th = q.th; b.y = Rd.Y + Rd.depth(b.s) * b.n * b.n; }
function sit(w) { const b = w.bike, p = w.p; const o = -Math.sin(b.roll) * SEAT; p.x = b.x + Math.cos(b.th) * o; p.y = b.y + SEAT * Math.cos(b.roll); p.z = b.z + Math.sin(b.th) * o; p.dir = -b.th; p.vx = Math.sin(b.th) * b.v; p.vy = 0; p.vz = -Math.cos(b.th) * b.v; p.ground = null; p.air = 0; }
const hop = (p, a, b, u, h) => { p.x = a[0] + (b[0] - a[0]) * u; p.y = a[1] + (b[1] - a[1]) * u + h * 4 * u * (1 - u); p.z = a[2] + (b[2] - a[2]) * u; };
function bike(w, dt, inp) {
  const b = w.bike, p = w.p; b.t += dt; b.gas = 0; if (b.mode === 'idle') return;
  const calm = () => { b.roll += (0 - b.roll) * Math.min(1, dt * 6); b.pitch += (0 - b.pitch) * Math.min(1, dt * 6); };
  if (b.mode === 'on') { const u = Math.min(1, b.t / .5), d = Math.atan2(Math.sin(-b.th - b.from[3]), Math.cos(-b.th - b.from[3])); hop(p, b.from, [b.x, b.y + SEAT, b.z], u, .55); p.dir = b.from[3] + d * ez(u); calm(); if (u >= 1) { b.mode = 'go'; b.t = 0; p.q = 1; emit(w, 'touch', { i: 3 }); sit(w); } }
  else if (b.mode === 'off') { const u = Math.min(1, b.t / .5); hop(p, b.from, b.to, u, .6); calm(); if (u >= 1) { b.mode = 'idle'; p.ride = null; p.y += .01; p.vx = p.vy = p.vz = 0; zap(w); if (b.side) emit(w, 'dock'); } }
  else if (b.mode === 'go') {
    const left = Rd.LEN - b.s, lim = Math.sqrt(2 * 7.5 * Math.max(0, left)) + .5; b.gas = clamp(inp.th || 0, -1, 1); const off = Rd.ride(b, b.gas, dt); if (b.v > lim) { b.v = lim; b.gas = -1; }      // at the end it brakes by itself
    b.roll += (-b.f / Rd.A * .30 + 2 * Rd.depth(b.s) * b.n - b.roll) * Math.min(1, dt * 7); b.pitch += (b.gas * .10 - b.pitch) * Math.min(1, dt * 6); stand(b); sit(w); for (let i = b.stop + 1; i < Rd.STOPS.length; i++) if (b.s >= Rd.STOPS[i]) { b.stop = i; emit(w, 'stop', { i }); }
    if (off && left > 4) { const q = Math.sign(b.n); b.mode = 'fall'; b.t = 0; b.side_ = q; b.falls++; b.seen = b.s; const c = Math.cos(b.th), s = Math.sin(b.th), o = q * Math.max(2.6, Math.abs(b.u)), f = b.v * .8; b.vx = s * f + c * o; b.vz = -c * f + s * o; b.vy = 1.6; emit(w, 'tip', { side: q, s: b.s, v: b.v }); }
    else if (left < .05) { b.s = Rd.LEN; b.v = b.u = b.n = 0; b.side = 1; stand(b); b.mode = 'off'; b.t = 0; b.from = [p.x, p.y, p.z]; b.to = [b.x + 2.5, Rd.Y, b.z]; emit(w, 'jump'); }
  } else if (b.mode === 'fall') {
    b.vy -= G * .62 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.roll -= b.side_ * 1.5 * dt; b.pitch -= .35 * dt; { const o = -Math.sin(b.roll) * SEAT; p.x = b.x + Math.cos(b.th) * o; p.y = b.y + SEAT * Math.cos(b.roll); p.z = b.z + Math.sin(b.th) * o; } p.vx = b.vx; p.vy = b.vy; p.vz = b.vz;
    if (b.t > 1.25) { b.s = Rd.STOPS[b.stop]; b.n = b.v = b.u = b.f = b.roll = b.pitch = 0; b.mode = 'go'; b.t = 0; stand(b); sit(w); p.q = 1; emit(w, 'fall', { ride: 1 }); }
  }
}
// —— The rail —— the current flashes on the beat, one way and then the other. Whoever is in a gap at that moment is pushed; inside a tube nothing pushes, and he keeps his speed
export const wave = w => { const s = Math.sin(Math.PI * w.ac); return Math.sign(s) * s ** 8; };
function rail(w, dt) {
  const R = K.RAIL, r = w.rail, s = r.shot, p = w.p; r.cool = Math.max(0, r.cool - dt); if (!s) return; s.t += dt; const X = starts(w), n = r.on.length, len = i => w.tubes[r.on[i]].L, at = q => { const [x, y, z] = K.onRail(q); p.x = x; p.y = y - .62; p.z = z; };
  if (s.mode === 'wait') { // drawn into the mouth, charged, and off with the next flash that pushes
    const k = ez(s.t / .7), [x, y, z] = K.onRail(-.5), f = s.from; p.x = f[0] + (x - f[0]) * k; p.y = f[1] + (y - .62 - f[1]) * k; p.z = f[2] + (z - f[2]) * k; let d = -Math.PI / 2 - p.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); p.dir += d * Math.min(1, dt * 8); if (s.t > .3 && !p.q) { p.q = 1; emit(w, 'touch', { i: 4 }); }
    const a = ((w.ac - .5) % 2 + 2) % 2; if (s.t > .85 && a - dt / R.half < 0) { s.mode = 'run'; s.e = 1; s.i = 0; s.u = a * R.half * R.v; s.ac = w.ac - a; s.n = 0; r.marks.push({ s: R.gap / 2, k: 1, hit: 1 }); emit(w, 'gap', { s: R.gap / 2, g: 1, e: 1, i: 0 }); } }
  else if (s.mode === 'run') {
    let v = R.v * Math.sqrt(s.e); s.u += v * dt;
    while (s.i < n && s.u >= len(s.i)) { const over = (s.u - len(s.i)) / v, c = Math.sin(Math.PI * (w.ac - over / R.half)), g = (s.i % 2 ? 1 : -1) * Math.sign(c) * c ** 8; s.e += g; s.i++; emit(w, 'gap', { s: X[s.i] - R.gap / 2, g, e: Math.max(0, s.e), i: s.i }); if (s.e < .06) { s.mode = 'back'; s.t = 0; s.v = 0; return; } v = R.v * Math.sqrt(s.e); s.u = over * v; }
    const to = X[s.i] + s.u; for (; (s.n + 1) / 4 <= w.ac - s.ac && r.marks.length < 60;) { s.n++; const q = to - ((w.ac - s.ac) - s.n / 4) * R.half * v; if (q > R.len) continue; if (s.n % 4) { r.marks.push({ s: q, k: 0 }); continue; } const past = s.u < .06 * v, soon = s.i < n && len(s.i) - s.u < .06 * v; r.marks.push({ s: past ? X[s.i] - R.gap / 2 : soon ? X[s.i] + len(s.i) + R.gap / 2 : q, k: 1, hit: past || soon ? 1 : 0 }); }      // where he was at every quarter of a beat, as in a photograph with a flashing light
    s.s += (to - s.s) * (1 - Math.exp(-dt * 24)); at(s.s); p.vx = v * R.cos; p.vy = v * R.sin; p.vz = 0; p.dir = -Math.PI / 2;
    if (s.s >= R.len) { const V = R.fling * Math.sqrt(s.e); p.vx = V * R.cos; p.vy = V * R.sin; p.ride = 'toss'; p.ground = null; p.toss = 0; r.shot = null; r.cool = .8; emit(w, 'toss', { e: s.e }); } }
  else { s.v = Math.min(5, s.v + 6 * dt); s.s -= s.v * dt; at(s.s); p.vx = -s.v * R.cos; p.vy = -s.v * R.sin; if (s.s < -.5) { r.shot = null; r.cool = .6; p.ride = null; [p.x, p.y, p.z] = [K.PAD.x, K.PAD.y + .3, K.PAD.z]; p.vx = -1.5; p.vy = 0; zap(w); emit(w, 'spill'); } }
}
// —— The spiral —— the time for half a turn never changes; the radius of the last turn, and with it the speed, is set by the magnet
const UE = [1, 1.5, 2, 3];      // one current for both: what the slider gives to the magnet, it takes from the gap
export function plan(w) { const C = K.CYC, b = 1 + w.mix / 3, n = 2 * Math.ceil(C.n * b * b / UE[3 - w.mix] / 2 - 1e-6), r = [], x = []; for (let k = 1; k <= n; k++) r.push(C.R * Math.sqrt(k / n)); x[n - 1] = C.R; for (let k = n - 1; k > 0; k--) x[k - 1] = x[k] + (k % 2 ? -2 : 2) * r[k - 1]; return { n, r, x, om: C.v * b / C.R, v: C.v * b }; }
function spiral(w, dt) {
  const C = K.CYC, c = w.cyc, p = w.p; if (c.mode === 'idle') return; c.t += dt;
  if (c.mode === 'charge') { if (!c.pl) c.pl = plan(w); const u = ez(c.t / .95); p.x = c.from[0] + (C.x + c.pl.x[0] - c.from[0]) * u; p.y = c.from[1] + (C.y + C.up - c.from[1]) * u; p.z = c.from[2] + (C.z - c.from[2]) * u; p.dir += (Math.PI - p.dir) * Math.min(1, dt * 5); p.q = 1; if (c.t > 1.1) { Object.assign(c, c.pl); c.pl = null; c.mode = 'spin'; c.k = 0; c.a = 0; emit(w, 'kick', { x: p.x, z: p.z, k: 1, n: c.n }); } }
  else if (c.mode === 'spin') {
    c.a += c.om * dt; while (c.a >= Math.PI) { c.a -= Math.PI; c.k++; const x = C.x + c.x[c.k]; emit(w, 'kick', { x, z: C.z, k: c.k + 1, n: c.n }); if (c.k === c.n - 1) { const q = c.a / c.om; p.x = C.x + C.R; p.z = C.z - c.v * q; p.y = C.y + C.up - G * q * q / 2; p.vx = 0; p.vy = -G * q; p.vz = -c.v; p.dir = 0; c.mode = 'fly'; c.t = 0; p.ride = 'fly'; emit(w, 'fling', { v: c.v }); return; } }
    const r = c.r[c.k], q = c.k % 2 ? 1 : -1, m = c.x[c.k] - q * r, a = c.a; p.x = C.x + m + q * r * Math.cos(a); p.z = C.z - q * r * Math.sin(a); p.y = C.y + C.up; const vx = -q * Math.sin(a), vz = -q * Math.cos(a), sp = r * c.om; p.dir = Math.atan2(-vx, -vz); p.vx = vx * sp; p.vz = vz * sp;
  } else if (c.mode === 'fly' && p.ride !== 'fly') { c.mode = 'idle'; c.t = 0; }
}
// —— The fountain —— every spark is pushed by the real force, twice a frame
export const BT = [1, 1.33, 1.67, 2, 2.5, 3];      // the field of the tube at every place of its slider; at 2 every spark has gone round exactly once when it comes to the wall, and they all meet in one point
const bump = (x, c) => Math.exp(-(((x - c) / .8) ** 2));
function fountain(w, dt) {
  const F = K.FNT, f = w.fnt, W1 = TAU * F.v * .972 / (2 * (F.wall - F.src)), n = f.n, k = Math.min(1, dt * 3.5); f.bt += (BT[w.tune] - f.bt) * k; for (const j of [0, 1]) f.c[j] = ap(f.c[j], K.COILS.x[w.co[j]], dt * 2.6); if (f.gone >= 1) return; const [c1, c2] = f.c;
  f.acc += f.done ? 0 : dt * 74; while (f.acc > 1) { f.acc--; let g = 0; for (; g < n; g++) { f.nx = (f.nx + 1) % n; if (f.st[f.nx] < 0) break; } if (g === n) break; const i = f.nx, c = 1 - rnd() * (1 - Math.cos(.34)), s = Math.sqrt(1 - c * c), a = rnd() * TAU; f.x[i] = F.src + rnd() * F.v * dt; f.y[i] = f.z[i] = 0; f.u[i] = F.v * c; f.v[i] = F.v * s * Math.cos(a); f.q[i] = F.v * s * Math.sin(a); f.age[i] = f.bn[i] = 0; f.st[i] = 0; }
  let held = 0, inn = 0, all = 0; const sub = 2, h = dt / sub, w2 = 8.5;
  for (let i = 0; i < n; i++) { let st = f.st[i]; if (st < 0) continue; f.age[i] += dt; for (let q = 0; q < sub; q++) {
    const x = f.x[i], y = f.y[i], z = f.z[i], u0 = f.u[i]; let Bx, dB = 0; if (st === 0) Bx = f.bt * W1; else { const a = bump(x, c1), b = bump(x, c2); Bx = w2 * (1 + 3.4 * (a + b)); dB = w2 * 3.4 * -2 / .64 * (a * (x - c1) + b * (x - c2)); }
    const tx = Bx * h / 2, ty = -y / 2 * dB * h / 2, tz = -z / 2 * dB * h / 2, s = 2 / (1 + tx * tx + ty * ty + tz * tz), u = f.u[i], v = f.v[i], r = f.q[i], a = u + (v * tz - r * ty), b = v + (r * tx - u * tz), c = r + (u * ty - v * tx); f.u[i] = u + s * (b * tz - c * ty); f.v[i] = v + s * (c * tx - a * tz); f.q[i] = r + s * (a * ty - b * tx); f.x[i] = x + f.u[i] * h; f.y[i] = y + f.v[i] * h; f.z[i] = z + f.q[i] * h;
    if (st === 2 && u0 * f.u[i] < 0 && f.bn[i] < 9) f.bn[i]++;      // turned back at one end
    if (st === 0 && f.x[i] >= F.wall) { all++; if (Math.hypot(f.y[i], f.z[i]) > F.hole) { f.hits.push([f.y[i], f.z[i], w.t]); if (f.hits.length > 40) f.hits.shift(); st = -1; f.pass += (0 - f.pass) * .03; break; } f.pass += (1 - f.pass) * .03; st = 1; }
    else if (st === 1 && f.x[i] > F.M) { const c = rnd() * 2 - 1, s = Math.sqrt(1 - c * c), a = rnd() * TAU; f.u[i] = F.v * c; f.v[i] = F.v * s * Math.cos(a); f.q[i] = F.v * s * Math.sin(a); st = 2; f.age[i] = 0; }
    else if (st > 0 && (f.x[i] > F.R + 1.9 || f.x[i] < F.wall + .3 && f.u[i] < 0)) { st = -1; break; }
  } if (st === 2) { if (f.bn[i] > 1) held++; if (f.age[i] > (f.done ? 1.6 : 5.5) + (i % 7) * .4) st = -1; } f.st[i] = st; }
  f.held += (held - f.held) * Math.min(1, dt * 4); f.fill = clamp(f.held / 190); if (!f.done) { f.ok = f.held > 165 ? f.ok + dt : Math.max(0, f.ok - dt); if (f.ok > 1.1) { f.done = true; f.gone = 0; emit(w, 'ember'); } } else f.gone = Math.min(1, f.gone + dt / 3);
}
function lift(w, dt) {
  const l = w.lift; if (l.mode === 'wait') { l.on = w.fnt.done && w.fnt.gone > .6 && onLift(w) ? l.on + dt : 0; if (l.on > .8) { l.mode = 'go'; emit(w, 'rise'); } }
  else if (l.mode === 'go') { l.t = Math.min(1, l.t + dt / 11); const p = w.p, m = w.mov.lift, q = K.LIFT.w - .42; p.x = clamp(p.x, m.x - q, m.x + q); p.z = clamp(p.z, m.z - q, m.z + q); if (l.t >= 1) { l.mode = 'up'; l.on = 0; emit(w, 'dock'); } } else if (!w.ring.on && (l.on += dt) > .9) { w.ring.on = 1; emit(w, 'pour'); }
}
// —— The ring —— sparks of one sign drift up, the other sign down; a twisted field carries each one over the top and under the bottom in turn
function ring(w, dt) {
  const R = K.RING, r = w.ring, p = w.p, m = w.items[0]; if (!r.on || w.room !== 5) { r.phi = 0; return; } const x = p.hold === m ? p.x : m.x, y = (p.hold === m ? p.y + 1.5 : m.y + .35), z = p.hold === m ? p.z : m.z, rr = Math.hypot(x - R.x, z - R.z), f = Math.exp(-(((y - R.y) / 1.9) ** 2)) * Math.exp(-((rr / 2.7) ** 2)), e = clamp(Math.abs(f - r.phi) / dt / .5); r.phi = f; r.emf = e;
  r.I = r.lit ? Math.min(1, r.I + dt) : e > r.I ? r.I + (e - r.I) * Math.min(1, dt * 7) : r.I * Math.exp(-dt / 1.5); if (!r.lit) { r.heat = clamp(r.heat + (r.I > .45 ? dt / 1.5 : -dt * .25)); if (r.heat >= 1) { r.lit = 1; w.won = true; w.wonT = 0; emit(w, 'win'); } }
  const n = r.n, vd = .62, Om = 3.6 * r.I; r.acc += dt * (r.lit ? 260 : 150); while (r.acc > 1) { r.acc--; let g = 0; for (; g < n; g++) { r.nx = (r.nx + 1) % n; if (r.st[r.nx] < 0) break; } if (g === n) break; const i = r.nx, q = .55 * Math.sqrt(rnd()), a = rnd() * TAU; r.a[i] = r.lit ? rnd() * TAU : Math.PI / 2 + (rnd() - .5) * 5; r.u[i] = q * Math.cos(a); r.h[i] = q * Math.sin(a); r.sg[i] = i % 2 ? 1 : -1; r.va[i] = (.75 + rnd() * .5) * (rnd() < .5 ? 1 : -1) * 1.25; r.age[i] = 0; r.st[i] = 0; }
  let k = 0; const c = Math.cos(Om * dt), s = Math.sin(Om * dt); for (let i = 0; i < n; i++) { if (r.st[i] < 0) continue; r.age[i] += dt; r.a[i] += r.va[i] * dt; if (r.st[i] === 0) { const d = Math.sign(r.va[i]), u = r.u[i], h = r.h[i]; r.u[i] = u * c - d * h * s; r.h[i] = d * u * s + h * c + r.sg[i] * vd * dt; k++; if (Math.hypot(r.u[i], r.h[i]) > R.a) { r.st[i] = 1; r.age[i] = 0; } else if (r.age[i] > 9) r.st[i] = -1; } else { r.h[i] += r.sg[i] * (1.1 + r.age[i] * 1.6) * dt; if (r.age[i] > 1.5) r.st[i] = -1; } } r.keep += (k / n - r.keep) * Math.min(1, dt * 2);
}
function respawn(w) { const p = w.p; [p.x, p.y, p.z] = p.safe; p.vx = p.vy = p.vz = 0; p.ground = null; p.q = 0; p.ride = null; p.fl = 0; if (p.hold && p.hold.L) { p.hold.at = 'rack'; p.hold = null; } if (w.cyc.mode !== 'idle') { w.cyc.mode = 'idle'; w.cyc.t = 0; } emit(w, 'fall'); }

export function step(w, inp, dt = DT) {
  const p = w.p; w.t += dt; if (w.won) w.wonT += dt; const C = w.cyc, om = C.mode === 'spin' ? C.om / Math.PI : w.room === 3 ? K.CYC.v * (1 + w.mix / 3) / K.CYC.R / Math.PI : 1 / K.RAIL.half; w.bps = om; w.ac = C.mode === 'spin' ? C.k + C.a / Math.PI + .5 : w.ac + dt * om;
  bridges(w, dt); bike(w, dt, inp); rail(w, dt); spiral(w, dt); if (w.room === 4 || w.room === 3 && p.z < -70 || w.fnt.done && w.fnt.gone < 1) fountain(w, dt); lift(w, dt); ring(w, dt); place(w); let S = solids(w);
  for (const b of [p, ...w.items]) { if (b.held) continue; const m = b.ground && b.ground.mov ? w.mov[b.ground.mov] : null; if (m) { b.x += m.dx; b.y += m.dy; b.z += m.dz; } }
  for (const m of Object.values(w.mov)) for (const s of m.boxes) for (const b of [p, ...w.items]) if (!b.held && !b.ride && hit(b, s) && s.y1 - b.y < .6) { b.y = s.y1 + EPS; b.vy = Math.max(b.vy, 0); }
  if (inp.act) act(w, S), S = solids(w);
  if (p.ride !== 'cyc' && p.ride !== 'linac' && p.ride !== 'bike') {
    const toss = p.ride === 'toss', fly = p.ride === 'fly' || toss, tube = p.hold && p.hold.L, sp = tube ? 4.3 : p.hold ? 4.6 : 5, ml = Math.hypot(inp.mx || 0, inp.mz || 0), mx = ml > 1 ? inp.mx / ml : inp.mx || 0, mz = ml > 1 ? inp.mz / ml : inp.mz || 0, f = !p.ground && p.q && !fly ? inField(w, p) : 0, acc = (p.ground ? 38 : 17) * dt; p.fl = f ? 1 : 0;
    if (!fly) { if (!f) p.vx = ap(p.vx, mx * sp, acc); p.vz = ap(p.vz, mz * sp, acc); if (ml > .1) { let d = Math.atan2(-mx, -mz) - p.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); p.dir += d * (1 - Math.exp(-dt * 14)); } }
    p.air = p.ground ? 0 : p.air + dt; p.jb = inp.jump ? 0 : p.jb + dt; if (p.jb < .13 && p.air < .1 && !fly) { p.vy = p.hold ? 6.6 : JUMP; emit(w, 'jump'); p.jb = 9; p.air = 1; p.ground = null; }
    p.vy -= G * dt; if (f) { const a = OM * p.q * f * dt, c = Math.cos(a), s = Math.sin(a), k = Math.exp(-dt * 1.15), vx = p.vx, vy = p.vy; p.vx = (vx * c - vy * s) * k; p.vy = (vx * s + vy * c) * k; }
    const R = K.RING; if (p.hold && p.hold.k === 'mag' && w.ring.on && p.vy < 0) { const r = Math.hypot(p.x - R.x, p.z - R.z), h = p.y + 1.5 - R.y; if (r < 3.6) { p.vy += -p.vy * G / 2.0 * dt * Math.exp(-((h / 2.5) ** 2)); if (Math.abs(h) < 4) { p.vx += (R.x - p.x) * 5 * dt; p.vz += (R.z - p.z) * 5 * dt; p.vx *= Math.exp(-dt * 2.2); p.vz *= Math.exp(-dt * 2.2); } } }
    p.vy = Math.max(p.vy, -34); const air = !p.ground, vy = p.vy, y0 = p.y, zf = p.z; p.landV = 0; move(w, p, S, dt, p);
    if (toss) { p.toss += dt; if (p.ground) { p.ride = null; p.vx *= .22; zap(w); if (p.x > K.TARGET.x - 2) { w.rail.done = true; emit(w, 'caught'); } } } else if (fly) { const lv = K.ISLES[5].y + .04; if (y0 > lv && p.y <= lv && !p.ground) { const u = (y0 - lv) / (y0 - p.y), z = zf + (p.z - zf) * u; w.marks.push({ x: p.x, y: lv, z, k: w.mix }); if (w.marks.length > 8) w.marks.shift(); emit(w, 'mark', { x: p.x, y: lv, z }); } if (p.ground) { p.ride = null; w.cyc.mode = 'idle'; w.cyc.t = 0; p.vz *= .25; zap(w); if (p.z < -77) { emit(w, 'made'); } } else if (Math.abs(p.vz) < 1) p.ride = null; }
    if (p.ground && air && vy < -2) emit(w, 'land', { v: -vy });
  }
  p.walk += p.ride ? 0 : Math.hypot(p.vx, p.vz) * dt; if (p.ground && p.ground.gnd) zap(w); p.trail = p.fl || p.ride === 'cyc' || p.ride === 'fly' || p.ride === 'toss' ? 1 : Math.max(0, p.trail - dt * .9);
  if (p.hold && p.hold.L && w.room !== 2) { p.hold.at = 'rack'; p.hold = null; emit(w, 'set', {}); }
  if (!p.q && !p.ride) { const d = K.DOMES.findIndex(d => Math.hypot(p.x - d.x, p.z - d.z) < 1.65 && Math.abs(p.y - d.y) < 1.2), c = K.CYC; if (d >= 0) { p.q = 1; emit(w, 'touch', { i: d }); } else if (Math.hypot(p.x - c.x, p.z - c.z) < 1 && Math.abs(p.y - c.y) < .6 && C.mode === 'idle') { p.q = 1; emit(w, 'touch', { i: 2 }); } }      // near anything positive he becomes positive too
  for (const o of w.items) { // the magnet
    if (o.held) { o.x = p.x; o.y = p.y + 1.15; o.z = p.z; continue; } const R = K.RING, f = (o.ground ? 14 : .4) * dt; o.vx = ap(o.vx, 0, f); o.vz = ap(o.vz, 0, f); o.vy -= G * dt; if (w.ring.on && o.vy < 0 && Math.hypot(o.x - R.x, o.z - R.z) < 3.6) o.vy += -o.vy * G / 2.0 * dt * Math.exp(-(((o.y + .35 - R.y) / 2.5) ** 2)); const a = !o.ground, vy = o.vy; move(w, o, S, dt, o); if (o.ground && a && vy < -1.5) emit(w, 'thud', { o, v: -vy }); if (o.y < 52) { [o.x, o.y, o.z] = o.home; o.vx = o.vy = o.vz = 0; }
  }
  // Which part are we in; whoever falls is put back where he last stood firmly
  const r = w.room, to = K.roomAt(p.x, p.y, p.z, r, p.ground); if (to !== r && !p.ride) { w.room = to; if (!w.seen[to]) { w.seen[to] = true; emit(w, 'room', { r: to }); } }
  const low = w.lift.mode === 'go' ? -99 : p.safe[1] - 11.4; if (!p.ride || p.ride === 'fly' || p.ride === 'toss') { if (p.y < low) respawn(w); else if (p.ground && !p.ground.mov && !p.ground.item && !p.ground.torus) { p.st = (p.st || 0) + dt; if (p.st > .35) { p.st = 0; const g = p.ground; if (g.r ? K.onIsle(g, p.x, p.z) && Math.hypot(p.x - g.x, p.z - g.z) < K.rimOf(g, Math.atan2(p.z - g.z, p.x - g.x)) - 1 : g.stair ? p.y < 66 : p.x > g.x0 + .5 && p.x < g.x1 - .5 && p.z > g.z0 + .5 && p.z < g.z1 - .5) p.safe = [p.x, p.y, p.z]; } } }
  w.near = look(w);
}
