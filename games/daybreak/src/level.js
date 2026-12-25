// The place. Every solid is an axis-aligned box: x east, y up, z south (north is -z). Metres
// One way through, one part per island: Leap (0, 1) > Storm (2) > Rail (3) > Spiral (4) > Fountain (5) > Ring (6). The next island can only be reached by solving the one before
const L = [], B = (x0, x1, y0, y1, z0, z1, m = 'stone', o = {}) => { const b = { x0, x1, y0, y1, z0, z1, m, ...o }; L.push(b); return b; };
export const MAG = { s: .35, h: .7, m: .5 };

// Islands: round, flat on top
const rim = (a, s) => 1 + .06 * Math.sin(a * 3 + s) + .05 * Math.sin(a * 5 + s * 2.3) + .03 * Math.sin(a * 9 + s * 4.1);
export const ISLES = [{ x: 0, y: 46, z: 0, r: 13, s: 1.3 }, { x: 29.5, y: 43.4, z: -.6, r: 7.4, s: 4.2 }, { x: 59.5, y: 41, z: -3, r: 12, s: 2.6 }, { x: 61.6, y: 41, z: -51.6, r: 16, s: 5.6 },
  { x: 97, y: 41, z: -53, r: 13.5, s: .7 }, { x: 100, y: 38.6, z: -93, r: 15.5, s: 5.2 }, { x: 100, y: 64, z: -154, r: 19, s: 2.1 }];
export const rimOf = (i, a) => i.r * rim(a, i.s);
export const onIsle = (i, x, z) => { const dx = x - i.x, dz = z - i.z; return Math.hypot(dx, dz) < rimOf(i, Math.atan2(dz, dx)) - .15; };
// Which part a place belongs to; r is the part one was in before
export const roomAt = (x, y, z, r, ground) => x < 46.2 ? 0 : z > -30 ? 1 : x < 84 && z > -75 ? 2 : z > -77 ? 3 : y > 60 ? 5 : z > -112 && (ground || r === 4) ? 4 : r;

// 1 Leap. Two gaps full of magnetic field. A charged body that falls there drifts sideways instead. The lines of the second gap run the wrong way until its magnets are turned round
B(9.4, 13.6, 44.6, 46.04, -2.3, 2.3); B(21.6, 25.2, 42, 43.44, -2.8, 2.8); B(33.4, 37, 42, 43.44, -2.3, 2.3); B(46.4, 50.6, 39.6, 41.04, -2.8, 2.8);
export const FIELDS = [{ x0: 13.6, x1: 21.6, y0: 33, y1: 55, z0: -7.5, z1: 7.5, y: 45.6 }, { x0: 37, x1: 46.4, y0: 31, y1: 53, z0: -7.5, z1: 7.5, y: 43 }];
export const DOMES = [{ x: 8.1, y: 46, z: -4.8 }, { x: 31.8, y: 43.4, z: -4.6 }];      // whoever comes near is charged, always positive
for (const d of DOMES) B(d.x - .42, d.x + .42, d.y, d.y + 1.9, d.z - .42, d.z + .42, 'none');
export const DRIPS = [{ x: 15.6, y: 49.8, z: -4.6 }, { x: 41.7, y: 47.2, z: 4.6 }];      // positive drops that show which way one would drift
export const TURN = { x: 32.4, y: 43.4, z: 3.3 };      // the lever that turns the second pair of magnets
B(47.4, 50.2, 40.98, 41.07, -2.2, 2.2, 'metal', { gnd: 1 });

// Quanta: three in all. They follow the robot, and fit into sockets
export const QUANTA = [{ x: 28.4, y: 43.4, z: -.3, room: 0 }, { x: 54.4, y: 41, z: -1.6, room: 1 }, { x: 62, y: 41, z: -44.6, room: 2 }];
for (const q of QUANTA) B(q.x - .34, q.x + .34, q.y, q.y + .62, q.z - .34, q.z + .34, 'none');

// 2 Storm. A sled between a positive and a negative cloud, under lightning that never stops. The electric push goes east, the magnetic one west
B(59.2, 64.8, 39.6, 41.04, -18, -12.4); B(59.2, 64.8, 39.6, 41.04, -41.4, -36.4); B(60.6, 63.4, 40.98, 41.07, -17.7, -15.9, 'metal', { gnd: 1 });
export const SLED = { x: 62, y: 41.04, z0: -19.05, z1: -35.35, w: .95, h: .26, v: 6.6, edge: 1.15, k: 3.2 }, ARCH = [-22.6, -26.4, -30.2, -34], CROWN = { x: 62, y: 47.4, z: -19.05 };

// 3 Rail. Tubes of different lengths; the current swaps its poles on a steady beat
export const RAIL = { x0: 51.2, z: -50, y: 42.2, a: 1.1, gap: .14, bell: 67.1, half: .625, need: 4.95 };      // half: seconds between two swaps, exactly one beat of the music
export const TUBES = [1.732, 3.4, 1, 2.6, 1.414, 1, 2], RACK = { x: 53, dx: .98, z: -46, y: 41 };
B(50.2, 65.4, 41, 42.42, RAIL.z - .34, RAIL.z + .34, 'none'); B(RACK.x - .62, RACK.x + RACK.dx * 6 + .62, 41, 41.42, RACK.z - .42, RACK.z + .42, 'none');
export const FIRE = { x: 50.6, y: 41, z: RAIL.z + 1.8 }; for (const s of [-1, 1]) B(65.9, 68.3, 41, 46.4, RAIL.z + s * 1.62 - .3, RAIL.z + s * 1.62 + .3, 'none');
B(75, 78, 39.6, 41.04, -52.3, -47.7); B(85.2, 88.6, 39.6, 41.04, -52.3, -47.7);
export const SLABS = [0, 1, 2, 3, 4].map(i => ({ x0: 78.1 + i * 1.42, x1: 78.1 + i * 1.42 + 1.32, z0: RAIL.z - 1.25, z1: RAIL.z + 1.25, y: 41.04 }));

// 4 Spiral. The machine throws you: how far depends on the magnet alone
B(91.2, 99.4, 40, 43.04, -69, -59.2); B(99.4, 102.8, 40, 43.04, -63.4, -59.2); for (let i = 0; i < 4; i++) B(94.2, 99.8, 40.5, 41 + .41 * (i + 1), -59.2, -59.2 + .62 * (4 - i));
export const CYC = { x: 97, z: -64.1, y: 43.04, R: 2.9, v: 11, n: 6, up: .6 };
for (let i = 0; i < 26; i++) { const a = (i + .5) / 26 * Math.PI * 2, x = CYC.x + 3.42 * Math.cos(a), z = CYC.z - 3.42 * Math.sin(a); if (Math.abs(z - CYC.z) > .55 && !(x > 99.2 && z < CYC.z)) B(x - .24, x + .24, 43, 43.4, z - .24, z + .24, 'none'); }      // the low copper rim: easily stepped over
B(97, 103, 37, 38.64, -82.4, -78.2);

// 5 Fountain. Sparks from a point spread, gather, spread again; two pinched ends hold them
export const FNT = { y: 40.2, z: -97.2, src: 89.7, wall: 95.1, L: 98.5, M: 101.1, R: 103.7, hole: .17, n: 420, v: 6 };
B(88.8, 105, 38.4, 39.34, -98.4, -96); B(94.94, 95.26, 38.6, 42.4, -99.2, -95.2, 'none');
export const LIFT = { x: 100, w: 1.9, h: .3, a: [38.94, -106.6], b: [64.04, -133] };      // [height, z] below and above
B(97.3, 102.7, 62, 64.04, -139.6, -135);

// 6 Ring. A ring has no ends to leak from, but it still leaks, until its field is twisted
export const RING = { x: 100, z: -156, y: 67.3, R: 5.4, a: 1.15, gang: 71.64, n: 560 };
{ const R = RING, n = 19; for (let i = 0; i < n; i++) { const t = (i - .5) * (Math.PI / 2) / (n - 1), x = R.x - 9.7 * Math.sin(t), z = R.z + 9.7 * Math.cos(t); B(x - .86, x + .86, 62.6, 64 + .402 * (i + 1), z - .86, z + .86, 'stair', { stair: 1 }); }
  B(R.x - 10.6, R.x - .95, R.gang - .36, R.gang, R.z - .8, R.z + .8, 'walk');
  for (let i = 0; i < 16; i++) { const t = (i + .5) / 16 * Math.PI * 2, x = R.x + R.R * Math.cos(t), z = R.z + R.R * Math.sin(t); B(x - .98, x + .98, R.y - 1.2, R.y + 1.3, z - .98, z + .98, 'none', { torus: 1 }); }
  for (let i = 0; i < 8; i++) { const t = (i + .5) / 8 * Math.PI * 2, x = R.x + 6.2 * Math.cos(t), z = R.z + 6.2 * Math.sin(t); B(x - .24, x + .24, 64, R.y - 1, z - .24, z + .24, 'none'); } }
export const DEMO = { x: 106.4, y: 64, z: -143.4 }; B(DEMO.x - .5, DEMO.x + .5, 64, 64.95, DEMO.z - .5, DEMO.z + .5, 'none');
const MP = { x: 104, y: 64, z: -142.6 }; B(MP.x - .5, MP.x + .5, 64, 64.5, MP.z - .5, MP.z + .5);
export const MAGNET = [MP.x, 64.52, MP.z];

// Sockets. k: what a quantum strengthens there ('e' the electric field, 'b' the magnetic one)
export const SOCK = { e1: { x: 57.7, y: 41, z: -9.6, k: 'e' }, b1: { x: 66.3, y: 41, z: -9.6, k: 'b' }, e2: { x: 92.6, y: 43.04, z: -60.4, k: 'e' }, b2: { x: 101.4, y: 43.04, z: -60.4, k: 'b' },
  t: { x: 92.4, y: 38.6, z: -94.7, k: 'b' }, l: { x: FNT.L, y: 38.6, z: -94.7, k: 'b' }, m: { x: FNT.M, y: 38.6, z: -94.7, k: 'b' }, r: { x: FNT.R, y: 38.6, z: -94.7, k: 'b' }, c: { x: 95.4, y: 64, z: -142.8, k: 'b' } };
for (const s of Object.values(SOCK)) B(s.x - .3, s.x + .3, s.y, s.y + .95, s.z - .3, s.z + .3, 'none');
for (const f of [TURN, FIRE]) B(f.x - .2, f.x + .2, f.y, f.y + .5, f.z - .2, f.z + .2, 'none');

// Buildings. Gates carry the number of the part behind them. d: the way one walks through, x or z; w: clear width; on: it stands on the landing stone
export const GATES = [{ n: 1, x: 8.5, y: 46, z: 0, d: 'x', w: 4.4 }, { n: 2, x: 51.6, y: 41, z: 0, d: 'x', w: 4.8 }, { n: 3, x: 62, y: 41, z: -38.9, d: 'z', w: 5, on: 1 }, { n: 4, x: 89.6, y: 41, z: -50, d: 'x', w: 4.4 }, { n: 5, x: 100, y: 38.6, z: -83.2, d: 'z', w: 5.2 }, { n: 6, x: 100, y: 64, z: -137.4, d: 'z', w: 5, on: 1 }];
for (const g of GATES) for (const s of [-1, 1]) { const o = s * (g.w / 2 + .5), a = g.d === 'x' ? [.42, .5] : [.5, .42], x = g.x + (g.d === 'x' ? 0 : o), z = g.z + (g.d === 'x' ? o : 0); B(x - a[0], x + a[0], g.y, g.y + 6, z - a[1], z + a[1], 'none'); }
export const PAVILION = { x: 28.4, y: 43.4, z: -.3, r: 2.0, h: 3 }; for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) B(28.4 + a * 2 - .2, 28.4 + a * 2 + .2, 43.4, 46.4, -.3 + b * 2 - .2, -.3 + b * 2 + .2, 'none');
export const POSTS = [[59.4, -17.3], [64.6, -17.3]]; for (const [x, z] of POSTS) B(x - .4, x + .4, 41, 47, z - .4, z + .4, 'none');      // they carry the ring that the lightning strikes
// Towers: [isle, x, z, width, height, roof]. Roofs: 0 battlements, 1 round dome, 2 onion dome, 3 pointed
export const TOWERS = [[0, -4.4, -8.6, 3, 7.6, 1], [0, -1.6, -10, 1.7, 5, 2], [0, 4.6, -8.8, 1.5, 3.4, 0], [1, 31, 5, 1.2, 3.2, 1], [2, 51.6, -8, 2, 5.6, 2], [2, 53.8, -9.6, 1.4, 3.6, 0], [2, 69, -1, 2.4, 7, 1], [2, 67.6, 1.9, 1.5, 4.4, 2], [3, 53.4, -60.4, 2.8, 7.2, 1], [3, 56.3, -62, 1.7, 4.8, 2], [3, 71, -60, 2, 5.6, 0],
  [4, 107.2, -51, 2.6, 7.4, 1], [4, 106, -47.6, 1.6, 4.6, 2], [4, 105.2, -60, 1.6, 3.8, 0], [5, 90.6, -101.8, 2.6, 7.8, 1], [5, 93.2, -103.6, 1.6, 5, 2], [5, 110.4, -100.2, 2.2, 6, 0], [6, 113.6, -161, 2.8, 9.4, 1], [6, 111.2, -164.4, 1.8, 6.4, 2], [6, 87, -161.4, 2.4, 7.6, 1], [6, 91, -168.6, 1.8, 5.4, 0]];
for (const [i, x, z, w, h] of TOWERS) B(x - w / 2 - .08, x + w / 2 + .08, ISLES[i].y, ISLES[i].y + h, z - w / 2 - .08, z + w / 2 + .08, 'none');
// Trees: [x, z, size, colour, big]
export const TREES = [[[-9, 5.6, 1.15, 0], [7.4, 8.8, 1.05, 1], [-10.4, -3.4, 1, 1], [1.6, -11, 1, 0]], [[27, 5, .95, 1], [26.6, -4.8, .95, 0]], [[53.6, 5.6, 1.1, 1], [58, 7, 1, 0], [66, -12.2, .8, 1], [64.4, 6.4, 1.05, 2]], [[49.4, -57.6, 1.05, 1], [61, -64.2, 1.1, 0], [66, -62.6, 1.1, 2], [74, -56.4, 1.05, 0]],
  [[106.8, -57, 1.1, 1], [102.6, -43, 1.1, 0], [95.6, -42.6, 1.1, 2], [87.6, -57.4, 1, 0]], [[87.4, -90, 1.1, 0], [108.6, -82.6, 1.05, 1], [112, -88.6, 1.1, 2], [112.6, -96.6, 1.05, 0], [106.6, -105.4, .95, 1]], [[88, -142.8, 1.2, 0], [114.4, -146.6, 1.15, 1], [116, -154.4, 1.1, 0], [84.4, -154.6, 1.1, 2], [99, -171.4, 1.2, 1], [104.4, -168.2, 1.2, 0]]];
TREES.forEach((T, i) => { for (const [x, z, s, , big] of T) { const r = (big ? .66 : .30) * s, y = ISLES[i].y; B(x - r, x + r, y, y + 4, z - r, z + r, 'none'); } });
// The golden line on the ground: where one comes in, past the machine, and out again
export const PATHS = [[[1.2, 4.6], [4.4, 1.7], [7.4, .3], [9.4, 0], [13.3, 0]], [[21.9, 0], [25, 0], [27.1, -.1]], [[46.7, 0], [51.6, 0], [55.6, -3.4], [60.6, -8.6], [62, -12.4], [62, -17.8]], [[62, -36.7], [62, -43.4], [62.4, -46], [64, -47], [70.4, -47], [73.4, -49.2], [75, -50], [77.7, -50]], [[85.4, -50], [89.6, -50], [92.4, -51], [95.8, -54.4], [97, -56.6]], [[100, -78.5], [100, -92.8]], [[100, -135.3], [100, -143.6], [100.4, -145.2]]], PATHS2 = [null, [[29.7, -.1], [33.4, 0], [36.7, 0]], null, null, null, [[106.6, -93.4], [106.8, -100.4], [104.6, -103.4], [100.4, -104.6]], null];

export const STATIC = L;
// Where each part starts: place, and which way to look (radians, 0 is north, positive turns left)
export const ROOMS = [{ at: [1.2, 46, 4.6], dir: -.86, name: 'Leap' }, { at: [50, 41.07, 1], dir: -1.2, name: 'Storm' }, { at: [62, 41.04, -37.6], dir: 0, name: 'Rail' }, { at: [87, 41.04, -50], dir: -1.2, name: 'Spiral' }, { at: [100, 38.64, -81], dir: 0, name: 'Fountain' }, { at: [100, 64.04, -135.9], dir: 0, name: 'Ring' }];
