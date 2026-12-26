// A game controller (Xbox layout). Shared by the levels
// In play: left stick or D-pad walks, right stick looks, A jumps, X / B / RT uses, LB and RB zoom, holding Y restarts the part, Menu pauses
// On the title, pause and end screens: stick or D-pad chooses, A presses, B goes back
// It takes over by itself: as soon as a controller is connected or used, the page shows its buttons; a key or a touch during play switches back
const DEAD = .18, HOLD = .6, LEGEND = [['L', 'Move'], ['A', 'Jump'], ['X', 'Use'], ['R', 'Look'], ['LB</kbd><kbd>RB', 'Zoom'], ['Y', 'Hold to restart this part'], ['&#9776;', 'Pause']];
// Shown half transparent when play begins
const L_ = (d, x, y, t, k = '', a = 'start') => `<path class="ln" d="${d}"/><text x="${x}" y="${y}" text-anchor="${a}">${k && `<tspan class="k">${k}</tspan> `}${t}</text>`, O = (x, y, r, t = '') => `<circle cx="${x}" cy="${y}" r="${r}"/>${t && `<text class="f" x="${x}" y="${y + 6}" text-anchor="middle">${t}</text>`}`;
const CARD = `<svg viewBox="0 0 824 400" role="img" aria-label="Controller buttons"><path class="b" d="M262 104C286 92 330 96 346 106H454C470 96 514 92 538 104C574 122 604 232 602 290C600 338 558 346 532 312C516 290 502 276 480 276H320C298 276 284 290 268 312C242 346 200 338 198 290C196 232 226 122 262 104Z"/><path d="M262 96C280 78 322 78 342 96M458 96C478 78 520 78 538 96"/>
${O(290, 166, 27)}${O(290, 166, 15)}${O(448, 230, 27)}${O(448, 230, 15)}<path d="M345 208h14v15h15v14h-15v15h-14v-15h-15v-14h15z"/>${O(510, 138, 14, 'Y')}${O(482, 166, 14, 'X')}${O(538, 166, 14, 'B')}${O(510, 194, 14, 'A')}${O(376, 160, 8)}${O(424, 160, 8)}
${L_('M263 166H172', 160, 173, 'Move', '', 'end')}${L_('M280 80L262 62H172', 160, 69, 'Zoom', 'LB RB', 'end')}${L_('M424 152V52', 424, 38, 'Pause', '', 'middle')}${L_('M520 128L560 92H626', 638, 99, 'Restart', 'Hold Y')}${L_('M552 166H626', 638, 173, 'Use', 'X B')}${L_('M521 203L556 240H626', 638, 247, 'Jump', 'A')}${L_('M448 257V346', 448, 374, 'Look', '', 'middle')}</svg>`;
const SCREEN = { menu: '#title', pause: '#pz', end: '#end' };

export function makePad(g) { // g: screen(), stick, turn(dx, dy), zoom(k), jump(), act(), again(), pause(v), wake()
  let prev = null, shown = false, held = 0, way = '', wait = 0, id = -1, mark = null;
  const body = document.body, keys = document.getElementById('keys');
  if (keys) { const d = document.createElement('div'); d.id = 'padKeys'; d.innerHTML = LEGEND.map(([k, v]) => `<span><kbd>${k}</kbd>${v}</span>`).join(''); keys.after(d); }
  const card = document.createElement('div'); card.id = 'padCard'; card.innerHTML = CARD; document.getElementById('hud').append(card);
  const unmark = () => { mark?.classList.remove('pf'); mark = null; };
  const use = v => { if (body.classList.contains('pad') === v) return; body.classList.toggle('pad', v); if (!v) unmark(); };
  for (const n of ['keydown', 'touchstart']) addEventListener(n, () => { if (g.screen() === 'play') use(false); }, { passive: true });
  addEventListener('gamepaddisconnected', e => { if (e.gamepad.index !== id) return; id = -1; prev = null; g.stick.x = g.stick.y = 0; if (g.screen() === 'play') g.pause(true); use(false); });

  const stick = (x, y) => { const l = Math.hypot(x, y); if (l < DEAD) return [0, 0]; const k = Math.min(1, (l - DEAD) / (.95 - DEAD)) / l; return [x * k, y * k]; };
  const active = p => p.buttons.some(b => b.pressed) || p.axes.slice(0, 4).some(a => Math.abs(a) > .5);
  const choose = e => { unmark(); mark = e; e.classList.add('pf'); e.focus({ preventScroll: true }); };
  const items = s => [...document.querySelectorAll(`${s} button, ${s} a`)].filter(e => !e.disabled && !e.hidden && e.getClientRects().length);
  const current = L => L.includes(document.activeElement) ? document.activeElement : L.find(e => e.matches('.btn')) || L[0];
  function move(L, from, dx, dy) { // the nearest button in that direction
    const at = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = at(from); let best = null, m = Infinity;
    for (const e of L) { if (e === from) continue; const [u, v] = at(e), along = (u - x) * dx + (v - y) * dy, off = Math.abs((u - x) * dy - (v - y) * dx); if (along > 4 && along + off * 2.5 < m) { m = along + off * 2.5; best = e; } }
    return best;
  }

  return function poll(dt) {
    g.stick.x = g.stick.y = 0;
    const all = [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected); if (!all.length) return;
    const p = all.find(active) || all.find(p => p.index === id) || all[0], B = p.buttons.map(b => b.pressed);
    if (p.index !== id) { id = p.index; prev = null; use(true); }
    const was = prev, dn = i => was && B[i] && !was[i]; prev = B;      // what is already held when the controller first shows up does not count
    if (active(p)) { use(true); g.wake(); }
    const [lx, ly] = stick(p.axes[0] || 0, p.axes[1] || 0), x = lx + (B[15] ? 1 : 0) - (B[14] ? 1 : 0), y = ly + (B[13] ? 1 : 0) - (B[12] ? 1 : 0), s = g.screen();
    if (s === 'play') {
      unmark(); way = ''; if (!shown && body.classList.contains('pad')) { shown = true; card.classList.add('go'); } g.stick.x = x; g.stick.y = -y;
      const [rx, ry] = stick(p.axes[2] || 0, p.axes[3] || 0); if (rx || ry) g.turn(rx * Math.abs(rx) * .4 * dt * 900 + rx * .6 * dt * 900, ry * Math.abs(ry) * .4 * dt * 620 + ry * .6 * dt * 620);
      const z = (B[4] ? 1 : 0) - (B[5] ? 1 : 0); if (z) g.zoom(Math.exp(z * dt * .9));
      if (dn(0)) g.jump(); if (dn(1) || dn(2) || dn(7)) g.act();
      if (dn(3)) held = dt; else if (held > 0 && B[3]) { held += dt; if (held >= HOLD) { held = -1; g.again(); } } else held = 0;
      if (dn(9)) g.pause(true); return;
    }
    held = 0; const sel = SCREEN[s]; if (!sel) return;
    if (s === 'pause' && (dn(9) || dn(1))) return g.pause(false);
    const L = items(sel); if (!L.length) return;
    if (body.classList.contains('pad') && (!mark || !L.includes(mark))) choose(current(L));
    const d = Math.abs(x) > Math.abs(y) ? (x > .5 ? 'r' : x < -.5 ? 'l' : '') : (y > .5 ? 'd' : y < -.5 ? 'u' : ''); wait -= dt;
    if (d && mark && (d !== way || wait <= 0)) { const e = move(L, mark, d === 'r' ? 1 : d === 'l' ? -1 : 0, d === 'd' ? 1 : d === 'u' ? -1 : 0); if (e) choose(e); wait = d !== way ? .4 : .16; } way = d;
    if (mark && (dn(0) || dn(9))) { const e = mark; unmark(); e.click(); }
  };
}
