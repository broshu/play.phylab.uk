// The road of part 2, and what happens to a charged motorbike on it. It has no handlebars: only its speed decides whether it stays on the road.
// The clouds push it to the right, the magnets push it to the left, and harder the faster it goes: straight on only while the two are equal.
// s: metres along the road; n: metres to the right of its middle; th: heading, 0 is north, positive turns right
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ez = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const V1 = 12, A = 10, WID = 1.5, LAMP = 2, VMAX = 17, Y = 41.04;      // V1: the right speed where the magnets stand one by one; A: push of the clouds; WID: half the width of the road; LAMP: metres a second for every lamp on the bike
const B1 = A / V1, HOLD = 12, LOOSE = 2.6, DAMP = 3.1, G = 22, R0 = V1 * V1 / A;      // HOLD, LOOSE: how firmly the road itself holds the bike, where it is a deep channel and where it is almost flat; R0: in a bend this wide the clouds alone are just right at V1
// Pieces: straight { L } or bend { r, a: degrees, positive to the right, q: metres to ease in and out }
const P0 = { x: 62, z: -19.5, th: 0 }, END = { x: 37.0, z: -47.4 };
const PIECES = [{ k: 'dock', L: 1 }, { k: 'left', r: 8, a: -90, q: 3 }, { k: 'run1', L: 8 }, { k: 'two', L: 31 }, { k: 'rest', L: 5 }, { k: 'right', r: R0, a: 90, q: 5 }, { k: 'run2', L: 5 }, { k: 'one', L: 42 }, { k: 'round', r: R0, a: 180, q: 5 }, { k: 'run3', L: 15 }, { k: 'three', L: 21 }, { k: 'run4', L: 0 }, { k: 'last', r: 9, a: -90, q: 4 }, { k: 'end', L: 0 }];
const DS = .1, len = p => p.L ?? Math.abs(p.a) * Math.PI / 180 * p.r + p.q, bend = (p, u) => p.L !== undefined ? 0 : Math.sign(p.a) / p.r * ez(Math.min(u, len(p) - u) / p.q);
function lay(pieces, keep) { let { x, z, th } = P0, s = 0; const X = [], Z = [], T = [], C = [], at = {}; for (const p of pieces) { const l = len(p); at[p.k] = s; let u = 0; while (u < l - 1e-9) { const h = Math.min(DS, l - u), c = bend(p, u + h / 2); if (keep) { const i = Math.round(s / DS); if (X.length <= i) { X.push(x); Z.push(z); T.push(th); C.push(c); } } th += c * h / 2; x += Math.sin(th) * h; z -= Math.cos(th) * h; th += c * h / 2; u += h; s += h; } } at.stop = s; X.push(x); Z.push(z); T.push(th); C.push(0); return { x, z, th, s, X, Z, T, C, at }; }
{ const e = lay(PIECES); PIECES.find(p => p.k === 'run4').L = END.z - e.z; PIECES.find(p => p.k === 'end').L = END.x - e.x; }      // the last two straights bring it to the island
const W = lay(PIECES, true); export const AT = W.at, LEN = W.s;
export const road = s => { const q = clamp(s / DS, 0, W.X.length - 1.001), i = Math.floor(q), f = q - i, m = K => K[i] + (K[i + 1] - K[i]) * f, th = m(W.T), over = s < 0 ? s : s > LEN ? s - LEN : 0; return { x: m(W.X) + Math.sin(th) * over, z: m(W.Z) - Math.cos(th) * over, th, c: over ? 0 : m(W.C) }; };      // c: how sharply it bends
export const place = (s, n) => { const p = road(s); return { ...p, x: p.x + Math.cos(p.th) * n, z: p.z + Math.sin(p.th) * n }; };
// What acts where. e: the clouds (0 to 1); m: how many magnets stand together
const F = 4, ramp = (s, a, b, f = F, g = F) => Math.min(ez((s - a) / f), ez((b - s) / g));
export const ZONES = [{ m: 2, a: AT.two, b: AT.rest }, { m: 1, a: AT.one, b: AT.round, f: 5 }, { m: 0, a: AT.round, b: AT.run3 }, { m: 3, a: AT.three, b: AT.run4 }];
export const field = s => ({ e: Math.max(ramp(s, ZONES[0].a, ZONES[0].b), ramp(s, ZONES[1].a, ZONES[2].b, F, 5), ramp(s, ZONES[3].a, ZONES[3].b)), m: 2 * ramp(s, ZONES[0].a, ZONES[0].b) + (s < ZONES[1].b + 5 ? Math.min(ez((s - ZONES[1].a) / F), 1 - ez((s - ZONES[1].b) / 5)) : 0) + 3 * ramp(s, ZONES[3].a, ZONES[3].b) });
export const STOPS = [0, AT.rest + 2.5, AT.run3 + 2];      // where one starts again after a fall
export const right = s => { const f = field(s), c = Math.max(0, road(s).c), b = B1 * f.m, a = A * f.e; return a < .5 ? null : c > 1e-4 ? (Math.sqrt(b * b + 4 * c * a) - b) / 2 / c : b > .01 ? a / b : null; };      // the right speed at a place
export const depth = s => { const k = HOLD + (LOOSE - HOLD) * field(s).e; return k / 2 / G; };      // the road is hollow: so many metres higher at the side, times n squared
export const push = (s, v) => { const f = field(s); return [A * f.e, B1 * f.m * v]; };      // to the right by the clouds, to the left by the magnets
// One step of the ride. b: { s, n, v, u }, gas: -1 (jets to the front) to 1 (jets to the back). True when it slides off
export function ride(b, gas, dt) {
  const v = b.v, u = Math.max(0, v), a = gas > 0 ? gas * (.42 * u + 3 * Math.exp(-u * u / 4)) : gas * (v > 0 ? .5 * v + 1.4 * Math.exp(-u * u / 4) : 1.6), [e, m] = push(b.s, v), c = road(b.s).c; b.v = clamp(v + a * dt, -3, VMAX); if (gas < 0 && v > 0 && b.v < 0) b.v = 0;
  const f = field(b.s).e, k = HOLD + (LOOSE - HOLD) * f; b.f = e - m - c * v * v; b.u += (b.f - k * b.n - DAMP * (1 + (1 - f) * .9) * b.u) * dt; b.n += b.u * dt; b.s = Math.max(-.2, b.s + b.v * dt); if (b.s <= -.2) b.v = Math.max(0, b.v); return Math.abs(b.n) > WID;
}
