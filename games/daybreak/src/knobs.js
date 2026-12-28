// What one pulls and pushes: the two levers of the opening, the slider that shares one current between the gap and the magnet of the spiral, and the slider for the tube of the fountain
import * as T from 'three';
import { U, std, lerp, merge } from './gfx.js';
import * as K from './level.js';
import { V, rbox, at, cyl, tor, sph, lathe, rod, pipe, rx, rz, noUv } from './parts.js';
import { POS, NEG, MAGC, AMB, cA, tint, lit, ease } from './ink.js';
const TILT = -.30;
export const KNOBS = {
  badge(e) { // a round plate: coral + beside azure -, or a white horseshoe on violet; s and l: a small horseshoe and a large one
    this.bg ||= {}; if (this.bg[e]) return this.bg[e]; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), R = (a, b, w, h) => { x.beginPath(); x.roundRect(a - w / 2, b - h / 2, w, h, 9); x.fill(); };
    if (e === 'e') { x.fillStyle = POS; x.fillRect(0, 0, 128, 256); x.fillStyle = NEG; x.fillRect(128, 0, 128, 256); x.fillStyle = '#fff'; R(70, 128, 72, 22); R(70, 128, 22, 72); R(186, 128, 72, 22); } else { x.fillStyle = MAGC; x.fillRect(0, 0, 256, 256); const k = e === 's' ? .5 : 1; x.translate(128, 128); x.scale(k, k); x.translate(-128, -128); x.strokeStyle = '#fff'; x.lineWidth = 40; x.beginPath(); x.moveTo(74, 70); x.lineTo(74, 132); x.arc(128, 132, 54, Math.PI, 0, true); x.lineTo(182, 70); x.stroke(); x.fillStyle = MAGC; x.fillRect(48, 92, 56, 13); x.fillRect(152, 92, 56, 13); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return this.bg[e] = std({ map: t, roughness: .4 }, { key: 'bdg', cut: 1, uniforms: { uBg: { value: .25 } }, fpars: 'uniform float uBg;', color: 'xE+=diffuseColor.rgb*uBg;' });
  },
  knobs() {
    const S = [], Go = [], Cu = [], Wh = [], pl = { e: [], b: [], s: [], l: [] }, plate = (k, x, y, z) => { const put = g => at(rx(g, TILT), x, y, z); Go.push(put(tor(.235, .024, 8, 44)), put(at(rx(cyl(.235, .06, 36), Math.PI / 2), 0, 0, -.035))); pl[k].push(put(new T.CircleGeometry(.225, 40))); };
    // the levers: to the left is off, to the right is on
    this.lv = {}; for (const [k, o] of Object.entries(K.PULL)) {
      S.push(at(rbox(.72, .16, .72, .05), o.x, o.y + .07, o.z), at(cyl(.25, .52, 30, .20), o.x, o.y + .40, o.z), at(rbox(.62, .24, .44, .05), o.x, o.y + .76, o.z)); plate(k, o.x, o.y + .46, o.z + .32); for (const z of [-.10, .10]) Go.push(at(rx(cyl(.12, .05, 26), Math.PI / 2), o.x, o.y + .88, o.z + z)); Go.push(at(rx(cyl(.035, .30, 12), Math.PI / 2), o.x, o.y + .88, o.z));
      const g = this.group(o.x, o.y + .88, o.z), m = this.glow(AMB, 1.2); this.add(at(cyl(.036, .62, 14), 0, .31, 0), this.gold, { to: g }); this.add(at(sph(.115, 24, 16), 0, .68, 0), m, { to: g, cast: false }); g.rotation.z = .85; this.lv[k] = { g, m, h: this.halo.take() };
    }
    // the sliders: a golden contact on a copper coil
    this.sl = {}; const bench = (id, q, a, b, lamps) => {
      const x0 = q.x[0], x1 = q.x.at(-1), L = x1 - x0, xm = (x0 + x1) / 2, { y, z } = q, turns = Math.round((L + .52) / .066), H = []; S.push(at(rbox(L + 1.5, .14, .60, .04), xm, y + .07, z)); for (const [x, k] of [[x0 - .50, a], [x1 + .50, b]]) { S.push(at(rbox(.44, .74, .46, .05), x, y + .50, z), at(rbox(.54, .10, .56, .035), x, y + .90, z)); plate(k, x, y + .54, z + .27); }
      for (let i = 0; i <= turns * 12; i++) { const t = i / 12 / turns, a = i / 12 * Math.PI * 2; H.push(V(x0 - .26 + t * (L + .52), y + .52 + Math.cos(a) * .135, z + Math.sin(a) * .135)); } Cu.push(pipe(H, .026, 6)); Wh.push(at(rz(cyl(.108, L + .56, 24), Math.PI / 2), xm, y + .52, z)); Go.push(at(rz(cyl(.030, L + .60, 12), Math.PI / 2), xm, y + .82, z)); for (const x of q.x) Go.push(at(rbox(.035, .075, .02, .006), x, y + .09, z + .305));
      const g = this.group(q.x[q.from], y, z), m = this.glow(AMB, 1.2); this.add(merge([at(rbox(.22, .20, .20, .03), 0, .82, 0), at(rbox(.10, .10, .13, .02), 0, .70, 0), at(cyl(.034, .24, 12), 0, 1.02, 0), at(rx(tor(.075, .018, 8, 28), Math.PI / 2), 0, 1.10, 0)]), this.gold, { to: g }); this.add(at(sph(.115, 24, 16), 0, 1.21, 0), m, { to: g, cast: false });
      const lm = lamps ? [x0 - .50, x1 + .50].map(x => [-1, 0, 1].map(i => { const l = this.glow(AMB, .3); this.add(at(sph(.062, 16, 12), x + i * .15, y + .985, z), l, { cast: false }); return l; })) : null; this.sl[id] = { q, g, m, lm, x: q.x[q.from], h: this.halo.take() };
    }; bench('mix', K.SLIDE, 'e', 'b', 1); bench('tune', K.TUNE, 's', 'l', 0);
    this.add(merge(S), this.trim); this.add(merge(Go), this.gold); this.add(merge(Cu), this.copper); this.add(merge(Wh), this.wht); for (const k in pl) if (pl[k].length) this.add(merge(pl[k]), this.badge(k), { cast: false });
  },
  knobsTick(w, dt) {
    const t = U.uTime.value, H = this.halo, near = w.near;
    for (const k in this.lv) { const L = this.lv[k], o = K.PULL[k], on = w.pull[k], hot = near && near.t === 'pull' && near.k === k; L.g.rotation.z += ((on ? -.85 : .85) - L.g.rotation.z) * ease(dt, 9); L.m.color.copy(tint(cA, on ? 2.3 : hot ? 1.5 + .8 * Math.sin(t * 6) : 1.0 + .3 * Math.sin(t * 2.4))); H.set(L.h, o.x - Math.sin(L.g.rotation.z) * .68, o.y + .88 + Math.cos(L.g.rotation.z) * .68, o.z, 1.7, cA, on ? .55 : hot ? .5 : .24); }
    for (const id in this.sl) { const s = this.sl[id], i = w[id], hot = near && near.t === 'push' && near.id === id; s.x += (s.q.x[i] - s.x) * ease(dt, 11); s.g.position.x = s.x; s.m.color.copy(tint(cA, hot ? 1.7 + .8 * Math.sin(t * 6) : 1.2)); H.set(s.h, s.x, s.q.y + 1.21, s.q.z, 1.6, cA, hot ? .5 : .2); if (s.lm) [3 - i, i].forEach((n, k) => s.lm[k].forEach((m, j) => m.color.copy(lit((k ? j : 2 - j) < n ? 2.3 : 0)))); }
  }
};
