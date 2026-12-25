// The place. Every solid is an axis-aligned box: x east, y up, z south (north is -z). Metres
const L = [], B = (x0, x1, y0, y1, z0, z1, m = 'stone', o = {}) => { const b = { x0, x1, y0, y1, z0, z1, m, ...o }; L.push(b); return b; };
export const MAG = { s: .35, h: .7, m: .5 };

// Islands: round, flat on top
const rim = (a, s) => 1 + .06 * Math.sin(a * 3 + s) + .05 * Math.sin(a * 5 + s * 2.3) + .03 * Math.sin(a * 9 + s * 4.1);
export const ISLES = [{ x: 0, y: 46, z: 0, r: 13, s: 1.3 }, { x: 29.5, y: 43.4, z: -.6, r: 7.4, s: 4.2 }, { x: 62, y: 41, z: 0, r: 15.5, s: 2.6 }, { x: 62, y: 41, z: -44, r: 6.8, s: 3.4 },
  { x: 97, y: 41, z: -3, r: 13.5, s: .7 }, { x: 100, y: 38.6, z: -43, r: 15.5, s: 5.2 }, { x: 100, y: 64, z: -104, r: 19, s: 2.1 }];
export const rimOf = (i, a) => i.r * rim(a, i.s);
export const onIsle = (i, x, z) => { const dx = x - i.x, dz = z - i.z; return Math.hypot(dx, dz) < rimOf(i, Math.atan2(dz, dx)) - .15; };

// 1 Leap. Two gaps full of magnetic field. A charged body that falls there drifts sideways instead
B(9.4, 13.6, 44.6, 46.04, -2.3, 2.3); B(21.6, 25.2, 42, 43.44, -2.8, 2.8); B(33.4, 37, 42, 43.44, -2.3, 2.3); B(46.4, 50.6, 39.6, 41.04, -2.8, 2.8);
export const FIELDS = [{ x0: 13.6, x1: 21.6, y0: 33, y1: 55, z0: -7.5, z1: 7.5, s: 1 }, { x0: 37, x1: 46.4, y0: 31, y1: 53, z0: -7.5, z1: 7.5, s: -1 }];      // s: +1 the lines run north, -1 south
export const DOMES = [{ x: 9.6, y: 46, z: -5, q: 1 }, { x: 9.6, y: 46, z: 5, q: -1 }, { x: 31.2, y: 43.4, z: -4.6, q: 1 }, { x: 31.2, y: 43.4, z: 3.6, q: -1 }];
for (const d of DOMES) B(d.x - .42, d.x + .42, d.y, d.y + 1.9, d.z - .42, d.z + .42, 'none');
export const DRIPS = [{ x: 15.4, y: 49.4, z: -4.4 }, { x: 40.4, y: 46.8, z: 4.4 }];      // charged drops that show which way each sign goes
B(47.2, 50.2, 40.98, 41.07, -2.3, 2.3, 'metal', { gnd: 1 });

// Quanta: three in all. They follow the robot, and fit into sockets
export const QUANTA = [{ x: 28.2, y: 43.4, z: -.6 }, { x: 54.6, y: 41, z: -4.2 }, { x: 62, y: 41, z: -45.6 }];
for (const q of QUANTA) B(q.x - .34, q.x + .34, q.y, q.y + .62, q.z - .34, q.z + .34, 'none');

// 2 Storm. A sled between two thunderclouds: the electric push goes east, the magnetic one depends on which way you move
B(59.2, 64.8, 39.6, 41.04, -18, -12.8); B(59.2, 64.8, 39.6, 41.04, -41.4, -36.4);
export const SLED = { x: 62, y: 41.04, z0: -19.05, z1: -35.35, w: .95, h: .26, v: 6.6, edge: 1.15, k: 3.2 }, ARCH = [-22.4, -25.7, -29, -32.3], FLIP = [{ x: 64.1, y: 41.04, z: -14.2 }, { x: 64.1, y: 41.04, z: -39.8 }];

// 3 Rail. Tubes of different lengths; the current swaps its poles on a steady beat
export const RAIL = { x0: 51.2, z: 5.2, y: 42.2, a: 1.1, gap: .14, bell: 67.1, half: .625, need: 4.7 };      // half: seconds between two swaps, exactly one beat of the music
export const TUBES = [1.732, 3.4, 1, 2.6, 1.414, 1, 2], RACK = { x: 53, dx: .98, z: 9.2, y: 41 };
B(50.2, 65.4, 41, 42.42, 4.86, 5.54, 'none'); B(RACK.x - .62, RACK.x + RACK.dx * 6 + .62, 41, 41.42, RACK.z - .42, RACK.z + .42, 'none');
export const FIRE = { x: 50.6, y: 41, z: 7 }; for (const s of [-1, 1]) B(66.9, 67.3, 41, 45.4, 5.2 + s * 1.3 - .2, 5.2 + s * 1.3 + .2, 'none');
B(75, 78, 39.6, 41.04, -2.3, 2.3); B(85.2, 88.6, 39.6, 41.04, -2.3, 2.3);
export const SLABS = [0, 1, 2, 3, 4].map(i => ({ x0: 78.1 + i * 1.42, x1: 78.1 + i * 1.42 + 1.32, z0: -1.25, z1: 1.25, y: 41.04 }));

// 4 Spiral. The machine throws you: how far depends on the magnet alone
B(91.2, 99.4, 40, 43.04, -19, -9.2); B(99.4, 102.8, 40, 43.04, -13.4, -9.2); for (let i = 0; i < 4; i++) B(94.2, 99.8, 40.5, 41 + .41 * (i + 1), -9.2, -9.2 + .62 * (4 - i));
export const CYC = { x: 97, z: -14.1, y: 43.04, R: 2.9, v: 11, n: 6, up: .6 };
for (let i = 0; i < 26; i++) { const a = (i + .5) / 26 * Math.PI * 2, x = CYC.x + 3.42 * Math.cos(a), z = CYC.z - 3.42 * Math.sin(a); if (Math.abs(z - CYC.z) > .55 && !(x > 99.2 && z < CYC.z)) B(x - .24, x + .24, 43, 43.4, z - .24, z + .24, 'none'); }      // the low copper rim: easily stepped over
B(97, 103, 37, 38.64, -32.4, -28.2);

// 5 Fountain. Sparks from a point spread, gather, spread again; two pinched ends hold them
export const FNT = { y: 40.2, z: -47.2, src: 89.7, wall: 95.1, L: 98.5, M: 101.1, R: 103.7, hole: .17, n: 420, v: 6 };
B(88.8, 105, 38.4, 39.34, -48.4, -46); B(94.94, 95.26, 38.6, 42.4, -49.2, -45.2, 'none');
export const LIFT = { x: 100, w: 1.9, h: .3, a: [38.94, -56.6], b: [64.04, -83] };      // [height, z] below and above
B(97.3, 102.7, 62, 64.04, -89.6, -85);

// 6 Ring. A ring has no ends to leak from, but it still leaks, until its field is twisted
export const RING = { x: 100, z: -106, y: 67.3, R: 5.4, a: 1.15, gang: 71.64, n: 560 };
{ const R = RING, n = 19; for (let i = 0; i < n; i++) { const t = (i - .5) * (Math.PI / 2) / (n - 1), x = R.x - 9.7 * Math.sin(t), z = R.z + 9.7 * Math.cos(t); B(x - .86, x + .86, 62.6, 64 + .402 * (i + 1), z - .86, z + .86, 'stone', { stair: 1 }); }
  B(R.x - 10.6, R.x - .95, R.gang - .36, R.gang, R.z - .8, R.z + .8);
  for (let i = 0; i < 16; i++) { const t = (i + .5) / 16 * Math.PI * 2, x = R.x + R.R * Math.cos(t), z = R.z + R.R * Math.sin(t); B(x - .98, x + .98, R.y - 1.2, R.y + 1.3, z - .98, z + .98, 'none', { torus: 1 }); }
  for (let i = 0; i < 8; i++) { const t = (i + .5) / 8 * Math.PI * 2, x = R.x + 6.2 * Math.cos(t), z = R.z + 6.2 * Math.sin(t); B(x - .24, x + .24, 64, R.y - 1, z - .24, z + .24, 'none'); } }
export const DEMO = { x: 106.4, y: 64, z: -93.4 }; B(DEMO.x - .5, DEMO.x + .5, 64, 64.95, DEMO.z - .5, DEMO.z + .5, 'none');
const MP = { x: 104, y: 64, z: -92.6 }; B(MP.x - .5, MP.x + .5, 64, 64.5, MP.z - .5, MP.z + .5);
export const MAGNET = [MP.x, 64.52, MP.z];

// Sockets. k: what a quantum strengthens there ('e' the electric field, 'b' the magnetic one)
export const SOCK = { e1: { x: 58, y: 41, z: -10.6, k: 'e' }, b1: { x: 66, y: 41, z: -10.6, k: 'b' }, e2: { x: 92.6, y: 43.04, z: -10.4, k: 'e' }, b2: { x: 101.4, y: 43.04, z: -10.4, k: 'b' },
  t: { x: 92.4, y: 38.6, z: -44.7, k: 'b' }, l: { x: FNT.L, y: 38.6, z: -44.7, k: 'b' }, m: { x: FNT.M, y: 38.6, z: -44.7, k: 'b' }, r: { x: FNT.R, y: 38.6, z: -44.7, k: 'b' }, c: { x: 95.4, y: 64, z: -92.8, k: 'b' } };
for (const s of Object.values(SOCK)) B(s.x - .3, s.x + .3, s.y, s.y + .95, s.z - .3, s.z + .3, 'none');
for (const f of [...FLIP, FIRE]) B(f.x - .2, f.x + .2, f.y, f.y + .5, f.z - .2, f.z + .2, 'none');

// Scenery you cannot walk through: columns [x, y, z, height, radius], ruins, trees [x, z, size, colour, big]
export const COLS = [[10, 46.04, -1.9, 3.2, .3], [10, 46.04, 1.9, 2.1, .3], [24.7, 43.44, -2.4, 2.6, .3], [24.7, 43.44, 2.4, 3.4, .3], [34, 43.44, -1.9, 3.2, .3], [34, 43.44, 1.9, 1.7, .3], [50.1, 41.04, -2.45, 3.4, .3], [50.1, 41.04, 2.45, 2.7, .3],
  [59.7, 41.04, -13.3, 3.6, .32], [64.3, 41.04, -13.3, 3.6, .32], [59.7, 41.04, -40.9, 3, .32], [64.3, 41.04, -40.9, 1.8, .32], [75.4, 41.04, -1.9, 3.2, .3], [75.4, 41.04, 1.9, 2.4, .3], [88.2, 41.04, -1.9, 2.2, .3], [88.2, 41.04, 1.9, 3.2, .3], [97.5, 38.64, -31.9, 2.8, .32], [102.5, 38.64, -31.9, 3.6, .32], [97.8, 64.04, -89.1, 3.8, .34], [102.2, 64.04, -89.1, 3.8, .34]];
export const RUINS = [[-8.4, 46, -6.2, 2.4, 1.1, .8, .5], [-7.2, 46, -4.2, 1.1, .7, .9, 1.1], [-9.4, 46, 3.6, 1, 1.6, 1, .2], [67.4, 41, -10.8, 2.2, 1.1, .8, .5], [69, 41, 10.6, 1, .7, 1, .4], [104.6, 41, 4.6, 2.2, .9, .8, -.3], [88.2, 38.6, -38.4, 2.2, 1, .8, .7], [112, 38.6, -45, 1.2, 1.5, 1, .3], [113.6, 64, -99, 2.4, 1.2, .9, .4], [88.4, 64, -93.4, 1.3, .9, 1, .8]];
export const TREES = [[[-8.8, 6.4, 1.15, 0], [7.8, 8.6, 1.05, 1], [-10.2, -1.6, 1, 1], [-4.6, -9.6, 1.25, 0, 1], [5.2, -9.6, 1.05, 2]], [[27.4, 4.6, 1.05, 1], [26.6, -5.6, .95, 0]], [[51.6, -7.4, 1.15, 0], [54, -11.6, 1.05, 1], [72.4, -9, 1.2, 2, 1]], [[57.7, -45.4, 1, 1], [66.7, -45, .95, 0]],
  [[107.2, -5.4, 1.2, 0, 1], [102.4, 7, 1.1, 1], [94.8, 7.2, 1.15, 2], [87.6, -7.4, 1, 0], [107.4, 2, .95, 1]], [[88, -51.4, 1.1, 0], [107.6, -33.4, 1.05, 1], [111.2, -37.4, 1.2, 2, 1], [112.4, -49.6, 1.05, 0], [107.6, -53.6, 1, 1]], [[84.6, -106.4, 1.15, 0], [115.6, -99.2, 1.15, 1], [115.8, -108.6, 1.15, 0], [85.2, -112.6, 1.1, 2], [92, -120, 1.2, 1], [108.6, -120, 1.3, 0, 1]]];
for (const [x, y, z, h, r] of COLS) B(x - r * 1.06, x + r * 1.06, y, y + h, z - r * 1.06, z + r * 1.06, 'none');
for (const [x, y, z, w, h, d, a] of RUINS) { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), p = (w * c + d * s) * .43, q = (w * s + d * c) * .43; B(x - p, x + p, y, y + h - .05, z - q, z + q, 'none'); }
TREES.forEach((T, i) => { for (const [x, z, s, , big] of T) { const r = (big ? .66 : .30) * s, y = ISLES[i].y; B(x - r, x + r, y, y + 4, z - r, z + r, 'none'); } });

export const STATIC = L;
// Where each part starts: place, and which way to look (radians, 0 is north, positive turns left)
export const ROOMS = [{ at: [1.2, 46, 4.6], dir: -.86, name: 'Leap' }, { at: [58.4, 41, -5], dir: 0, name: 'Storm' }, { at: [58.6, 41, 11.4], dir: 0, name: 'Rail' }, { at: [92.4, 41, -.4], dir: -.35, name: 'Spiral' }, { at: [100, 38.64, -31], dir: 0, name: 'Fountain' }, { at: [100, 64.04, -87.6], dir: 0, name: 'Ring' }];
