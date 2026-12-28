// Sound: five pieces of music made beforehand, changed with the place; effects and ambience are synthesised while playing
import * as K from './level.js';
import * as Road from './track.js';
const SPB = 60 / 96, LOOP = 96 * SPB, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, hz = m => 440 * 2 ** ((m - 69) / 12), R = Math.random;
const STORM = [30, 48, 100, 118, 136, 151, 166, 181, 204, 218].map(s => Road.road(s));      // places along the stormy road
const SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90];      // five notes of D major, the key of the music
const PIECE = ['early', 'storm', 'clock', 'clock', 'aurora', 'aurora'], LEVEL = { early: 1, storm: .74, clock: 1.2, aurora: 1.05, dawn: .85 };
export class Sound {
  constructor() { this.muted = false; this.ctx = null; this.buf = {}; this.src = {}; this.st = 0; this.mode = 'menu'; this.bird = 3; this.foot = 0; this.ac = 0; this.th = 2; }
  async load(onp) {
    try {
      const C = window.AudioContext || window.webkitAudioContext; this.ctx = new C({ latencyHint: 'interactive' }); this.graph(); const r = await fetch('assets/early.m4a'), n = +r.headers.get('content-length') || 8e5, rd = r.body.getReader(), L = []; let k = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; L.push(value); k += value.length; onp?.(Math.min(1, k / n)); }
      const u = new Uint8Array(k); let o = 0; for (const x of L) { u.set(x, o); o += x.length; } this.buf.early = await this.ctx.decodeAudioData(u.buffer); this.rest();
    } catch (e) { console.warn('The game works without its music:', e); }
  }
  async rest() { for (const n of ['storm', 'clock', 'aurora', 'dawn']) try { this.buf[n] = await this.ctx.decodeAudioData(await (await fetch(`assets/${n}.m4a`)).arrayBuffer()); } catch (e) { console.warn(e); } }
  graph() {
    const c = this.ctx, G = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }; const lim = c.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 10; lim.attack.value = .003; lim.release.value = .15; lim.connect(c.destination); this.out = G(this.muted ? 0 : 1, lim); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000; this.lp.connect(this.out); this.mg = G(.44, this.lp); this.sg = G(1, this.out); this.ag = G(1.9, this.lp);
    const n = c.sampleRate * 2.4, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { l += (R() * 2 - 1 - l) * .55; d[i] = l * Math.exp(-i / n * 5.5); } } this.rv = c.createConvolver(); this.rv.buffer = b; const rg = G(.32, this.out); this.rv.connect(rg);
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = R() * 2 - 1; this.nz = nb;
    // sounds that never stop, only change in loudness: wind, distant rolling, sparks, stone moving, the buzz of coils, machines, the ring
    this.am = {}; const loop = (k, type, f, q) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = G(0, this.ag); s.buffer = this.nz; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; s.connect(fl).connect(g); s.start(0, R()); this.am[k] = { g: g.gain, f: fl.frequency }; }, osc = (k, type, f, cut) => { const s = c.createOscillator(), s2 = c.createOscillator(), fl = c.createBiquadFilter(), g = G(0, this.ag); s.type = s2.type = type; s.frequency.value = f; s2.frequency.value = f * 1.007; fl.type = 'lowpass'; fl.frequency.value = cut; s.connect(fl); s2.connect(fl); fl.connect(g); s.start(); s2.start(); this.am[k] = { g: g.gain, f: s.frequency, f2: s2.frequency, c: fl.frequency }; };
    loop('wind', 'bandpass', 380, .8); loop('roll', 'lowpass', 130, .9); loop('hiss', 'bandpass', 5200, .7); loop('stone', 'lowpass', 210, 1.2); loop('plas', 'bandpass', 820, 1.6); osc('buzz', 'sawtooth', 100, 700); osc('hum', 'triangle', 80, 900); osc('ring', 'sine', 92.5, 1400); loop('jet', 'bandpass', 760, .7); loop('brake', 'bandpass', 2300, .8); osc('clouds', 'triangle', 146.8, 620); osc('magnets', 'triangle', 146.8, 620);
  }
  wake() { this.ctx?.resume?.(); }
  mute(v) { this.muted = v; if (this.out) this.out.gain.setTargetAtTime(v ? 0 : 1, this.ctx.currentTime, .03); }
  set(k, v, f, tc = .08) { const a = this.am?.[k]; if (!a) return; const t = this.ctx.currentTime; a.g.setTargetAtTime(v, t, tc); if (f) { a.f.setTargetAtTime(f, t, tc); a.f2?.setTargetAtTime(f * 1.007, t, tc); } }
  // —— Music ——
  play(n, fade = 1.6) { // the old piece fades out, the new one comes in at the same beat
    if (this.cur === n || !this.ctx) return; const c = this.ctx, t = c.currentTime; if (!this.buf[n]) return; const old = this.src[this.cur]; if (old) { old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0, t, fade * .4); old.s.stop(t + fade * 2.4); } this.cur = n;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf[n]; let off = 0; if (n !== 'dawn') { s.loop = true; s.loopStart = .5; s.loopEnd = .5 + LOOP; if (this.t0 !== undefined) { off = (t - this.t0) % LOOP; if (off < .5) off += LOOP; } else this.t0 = t; } g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(LEVEL[n], t + (n === 'dawn' ? .05 : fade)); s.connect(g).connect(this.mg); s.start(t, off); this.src[n] = { s, g };
  }
  beat() { return this.t0 === undefined || !this.ctx || this.ctx.state !== 'running' || this.cur === 'dawn' ? null : (this.ctx.currentTime - this.t0) / SPB; }
  start(r) { this.mode = 'play'; this.wake(); this.won = false; } menu() { this.mode = 'menu'; this.won = false; this.play('early', 1.2); }
  pause(v) { if (!this.ctx) return; const t = this.ctx.currentTime; this.lp.frequency.setTargetAtTime(v ? 420 : 20000, t, .08); if (v) for (const k in this.am) this.am[k].g.setTargetAtTime(0, t, .05); }
  // —— Every frame: music, steps, ambience ——
  update(dt, w, state) {
    if (!this.ctx || this.ctx.state !== 'running') return; const p = w.p, play = state === 'play' || state === 'end', d3 = (x, y, z) => Math.hypot(p.x - x, p.y - y, p.z - z);
    if (w.won) { if (!this.won && this.buf.dawn) { this.won = true; this.play('dawn', .5); } else if (this.won && w.wonT > 37.5) this.play('aurora', 3); } else { const n = play ? PIECE[w.room] : 'early'; this.play(this.buf[n] ? n : 'early', 3); }
    const T = this.st += dt, gust = .5 + .5 * Math.sin(T * .31) * Math.sin(T * .17 + 1), air = p.ride === 'fly' ? .16 : p.ride === 'toss' ? .30 : p.fl ? .05 : !p.ground && p.vy < -9 ? .12 : 0; this.set('wind', .035 + .05 * gust + air, 300 + 260 * gust + clamp(-p.vy, 0, 25) * 22 + (p.ride === 'fly' ? 500 : p.ride === 'toss' ? 900 : 0), p.ride === 'toss' ? .05 : .2); if (!play) { for (const k of ['hiss', 'stone', 'plas', 'buzz', 'hum', 'ring', 'jet', 'brake', 'clouds', 'magnets']) this.set(k, 0); this.set('roll', .05, 90, .5); return; }
    // the lightning crackles all the time, louder the nearer one stands; now and then a low roll
    const away = Math.min(...STORM.map(q => d3(q.x, 44, q.z))), cr = sm(42, 8, away) * (w.won ? 0 : w.p.ride === 'bike' ? .6 : 1); if (cr > .01 && R() < dt * 11) { const q = R(); this.noise(2600 + 3600 * q, 1100 + 1300 * q, .03 + .06 * R(), (.02 + .07 * cr) * cr * (.4 + .9 * R()), .9, 'bandpass', 0, .5, R() * 1.4 - .7); } if ((this.th -= dt) < 0) { this.th = 3.5 + R() * 4; if (cr > .05) this.thunder(.18 + .22 * cr, R() * 2 - 1); }
    const st = sm(60, 12, away) * (w.won ? 0 : 1); this.set('roll', .04 + .08 * st * (.7 + .3 * Math.sin(T * .6) * Math.sin(T * .23)), 95 + 45 * st, .4);
    const dome = Math.min(...K.DOMES.map(d => d3(d.x, d.y + 1, d.z))), bk = w.bike, rides = bk.mode === 'go'; this.set('buzz', .030 * sm(6, 1, dome) + (w.cyc.mode === 'charge' ? .05 : 0), 100 + (w.cyc.mode === 'charge' ? w.cyc.t * 120 : 0), .05);
    { // the jets; and one voice for the push of the clouds, one for the push of the magnets: they are in tune when the two are equal
      const f = rides ? Road.field(bk.s) : { e: 0, m: 0 }, [e, m] = rides ? Road.push(bk.s, Math.max(.2, bk.v)) : [0, 0], c = rides ? Math.max(0, Road.road(bk.s).c) * bk.v * bk.v : 0, q = e > .5 ? clamp(Math.log2(Math.max(.05, (m + c) / e)), -1.6, 1.6) : 0; this.set('jet', Math.max(0, bk.gas) * .15, 620 + 34 * bk.v, .05); this.set('brake', Math.max(0, -bk.gas) * .09, 2100, .05); this.set('clouds', .024 * f.e, 146.8, .10); this.set('magnets', .024 * f.e, 146.8 * 2 ** (q * .55), .06); }
    const c = w.cyc, s = w.rail.shot, run = s && s.mode !== 'wait' && s.e; this.set('hum', c.mode === 'spin' ? .05 + .10 * (c.k + 1) / c.n : rides ? .015 + .05 * clamp(Math.abs(bk.v) / 12) : run ? .07 : 0, c.mode === 'spin' ? 70 + 26 * (c.r[c.k] || 0) * c.om / Math.PI : rides ? 56 + 7.5 * Math.abs(bk.v) : run ? 74 + 30 * Math.sqrt(s.e) * 2 : 74, .05);
    const f = w.fnt; this.set('hiss', f.done ? 0 : (w.room === 4 ? .035 : .010) * sm(26, 5, d3(95, 40, -96)), 4600 + 900 * Math.sin(T * 7.3)); const br = Math.max(Math.abs(w.pro.vb), Math.abs(w.pro.ve)); this.set('stone', w.lift.mode === 'go' ? .30 : br > .05 && p.x < 24 ? .10 + .22 * clamp(br) : 0, 150 + 30 * Math.sin(T * 3)); const r = w.ring, near = r.on ? sm(34, 6, d3(100, 67, -156)) : 0; this.set('plas', near * (.016 + .05 * r.I), 620 + 900 * r.I + 160 * Math.sin(T * 5.1), .12); this.set('ring', near * (.02 + .10 * r.I) * (w.won ? sm(14, 2, w.wonT) : 1), 92.5 * (1 + r.I * .5) + (r.lit ? 46 : 0), .1);
    // the swap of the current is heard as two knocks, high and low
    const n = Math.floor(w.ac); if (n !== this.ac) { this.ac = n; if (w.room === 2 && !w.rail.done) { const v = .10 * sm(17, 5, Math.hypot(Math.max(0, 56 - p.x, p.x - 69), p.z - K.RAIL.z)); if (v > .005) { this.tone(n % 2 ? 300 : 400, n % 2 ? 260 : 350, .05, v, 'triangle', 0, .15); this.noise(n % 2 ? 1500 : 2100, 1200, .02, v * .5, 3); } } }
    const step = Math.floor(p.walk * 4.5 / Math.PI); if (step !== this.foot) { this.foot = step; if (p.ground && Math.hypot(p.vx, p.vz) > 1) this.stepSnd(p); }
    if (p.q && R() < dt * 5) this.noise(6500, 3500, .015, .035, 1.6); if ((this.bird -= dt) < 0) { this.bird = 1 + R() * 3; this.chirp(); }
  }
  stepSnd(p) { const g = p.ground, r = .85 + R() * .3; if (g.r) { this.noise(1500 * r, 700, .085, .050, .9); this.noise(4200 * r, 2600, .05, .018, .8); } else if (g.m === 'metal' || g.item) { this.tone(520 * r, 380, .06, .045, 'triangle', 0, .3); this.noise(2300 * r, 1500, .04, .04, 2); } else { this.noise(1050 * r, 520, .055, .08, 1.3); this.tone(130 * r, 80, .05, .055); } }
  chirp() { const f = 2300 + R() * 1700, n = 2 + Math.floor(R() * 4), pan = R() * 1.6 - .8, v = .008 + R() * .014; for (let i = 0; i < n; i++) this.tone(f * (1 + (i % 2) * .16), f * (1.22 - (i % 3) * .22), .07 + R() * .05, v, 'sine', i * (.11 + R() * .03), 1, pan); }
  thunder(near, side) { if (!this.ctx || this.muted || this.ctx.state !== 'running') return; const at = .15 + (1 - near) * 1.1 + R() * .3, v = .05 + .30 * near; this.noise(260 + 500 * near, 60, 1.9 + R(), v, .5, 'lowpass', at, .8, side * .6); this.noise(120, 45, 2.6 + R(), v * 1.2, .7, 'lowpass', at + .25, .7, side * .4); if (near > .6) this.noise(1500, 300, .5, v * .35, .6, 'bandpass', at, .6, side * .6); }
  // —— Effects ——
  tone(f0, f1, d, v, type = 'sine', at = 0, rv = .3, pan = 0) { const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(g); let e = g; if (pan) { e = c.createStereoPanner(); e.pan.value = pan; g.connect(e); } e.connect(this.sg); if (rv) { const r = c.createGain(); r.gain.value = rv; e.connect(r).connect(this.rv); } o.start(t); o.stop(t + d + .02); }
  noise(f0, f1, d, v, q = 1, type = 'bandpass', at = 0, rv = .2, pan = 0) { const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nz; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0004, t + d); s.connect(f).connect(g); let e = g; if (pan) { e = c.createStereoPanner(); e.pan.value = pan; g.connect(e); } e.connect(this.sg); if (rv) { const r = c.createGain(); r.gain.value = rv; e.connect(r).connect(this.rv); } s.start(t, R() * 1.8); s.stop(t + d + .02); }
  metal(f, d, v, at = 0) { for (const [k, a] of [[1, 1], [2.32, .6], [3.87, .42], [5.21, .26], [7.4, .14]]) this.tone(f * k, f * k * .995, d / Math.sqrt(k), v * a, 'sine', at, .5); this.noise(f * 5, f * 3, .03, v * 1.2, .8, 'bandpass', at); }
  chime(list, gap, v, d = 1.2, at = 0) { list.forEach((i, k) => { const f = hz(SCALE[i]), t = at + k * gap; this.tone(f, f, d, v, 'sine', t, 1); this.tone(f * 2, f * 2, d * .6, v * .28, 'sine', t, 1); this.tone(f * 4.02, f * 4, d * .16, v * .16, 'sine', t, .6); }); }
  sfx(n, e = {}, w) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    if (n === 'jump') { this.noise(420, 1500, .16, .11, 1.1); this.tone(240, 430, .13, .10); }
    else if (n === 'land') { const v = clamp(e.v / 12); this.tone(150, 55, .10 + .08 * v, .08 + .3 * v); this.noise(900, 260, .08, .06 + .14 * v, .8, 'lowpass'); }
    else if (n === 'lift') { if (e.L) { this.metal(560 / e.L, .5, .07); this.tone(200, 330, .14, .08); } else { this.tone(330, 660, .16, .10, 'triangle'); this.metal(420, .4, .06); } }
    else if (n === 'set') { this.metal(330, .35, .08); this.tone(140, 80, .12, .22); this.noise(900, 400, .06, .10, 1); if (e.rail) { this.noise(500, 2600, .22, .14, 1, 'bandpass', .10, .4); this.metal(220, .8, .09, .28); } }
    else if (n === 'drop') this.noise(700, 300, .09, .06);
    else if (n === 'thud') { const v = clamp(e.v / 9, .2, 1); this.tone(170, 70, .14, .32 * v); this.metal(420, .35, .07 * v); }
    else if (n === 'touch') { this.noise(7000, 2400, .10, .40, .6, 'bandpass', 0, .5); this.noise(3800, 900, .20, .20, .8, 'bandpass', .015, .5); this.chime([3, 5, 8], .06, .07, .9, .05); }
    else if (n === 'zap') { this.noise(6500, 1500, .12, .26, .7, 'bandpass', 0, .4); this.tone(900, 160, .10, .10, 'sawtooth', 0, .3); }
    else if (n === 'pull') { this.noise(2600, 1500, .03, .24, 2); this.metal(210, .6, .09, .04); this.tone(70, 150, .5, .16, 'sine', .05); this.chime([4, 7], .06, .07, 1.2, .08); }
    else if (n === 'push') { this.noise(900, 500, .14, .12, 1.2); this.metal(e.id[0] === 'c' ? 150 : 380, .4, .07, .10); this.chime([3 + e.to, 5 + e.to], .04, .06, .9, .10); }
    else if (n === 'stop') this.chime([2, 5, 7, 9], .07, .08, 1.5);
    else if (n === 'flip') { for (let i = 0; i < 3; i++) this.noise(2600, 1700, .025, .20, 2, 'bandpass', i * .05); for (let i = 0; i < 4; i++) this.metal(120 + i * 14, .7, .07, .16 + i * .09); this.tone(75, 40, .4, .24, 'sine', .2); }
    else if (n === 'ride' || n === 'spin') { this.tone(110, 330, .9, .10, 'triangle', 0, .5); this.noise(500, 3400, 1, .07, 1, 'bandpass', 0, .5); }
    else if (n === 'clang') { this.metal(e.k === 'b' ? 98 : 131, 1.6, .16); this.tone(70, 40, .3, .34); this.noise(900, 240, .16, .22, .8, 'lowpass'); this.chime(e.k === 'b' ? [3, 5, 7] : [5, 7, 9], .08, .08, 1.4, .10); }
    else if (n === 'tip') { this.tone(330, 90, .7, .12, 'triangle', 0, .5); this.noise(900, 300, .5, .14, .8); }
    else if (n === 'dock') { this.tone(110, 48, .25, .34); this.noise(700, 200, .2, .24, .8, 'lowpass'); this.chime([2, 4, 5], .09, .06, 1, .05); }
    else if (n === 'launch') { this.tone(90, 260, .8, .12, 'triangle', 0, .5); this.noise(400, 2600, .8, .08, 1, 'bandpass', 0, .5); }
    else if (n === 'gap') { // every push a step higher; a gap without a push is only a dull click
      if (e.g > .5) { const i = [3, 5, 7, 8, 10][Math.min(4, e.i)]; this.chime([i, i + 2], .02, .15, 1.5); this.noise(2200 + 900 * e.e, 900, .16, .20, .8, 'bandpass', 0, .5); this.tone(70 + 14 * e.e, 42, .22, .30); this.tone(160 + 60 * e.e, 330 + 160 * e.e, .20, .07, 'sawtooth', 0, .4); } else { this.tone(150, 105, .14, .12, 'triangle'); if (e.g < -.2) this.tone(330, 90, .5, .12, 'triangle', .02, .4); } }
    else if (n === 'toss') { const v = clamp(.35 + e.e * .13); this.tone(120, 38, .5, .42 * v); this.noise(380, 3400, .22, .40 * v, .7, 'bandpass', 0, .6); this.noise(3800, 500, 1.2, .26 * v, .7, 'bandpass', .16, .6); this.tone(220, 700, .3, .10 * v, 'triangle', 0, .5); }
    else if (n === 'caught') { this.tone(120, 46, .28, .36); this.noise(800, 200, .25, .26, .8, 'lowpass'); this.chime([0, 3, 5, 8, 10, 12], .07, .11, 2, .06); }
    else if (n === 'spill') { this.tone(300, 80, .35, .13, 'triangle', 0, .3); this.noise(800, 240, .2, .20, .8, 'lowpass', .05); }
    else if (n === 'kick') { const u = e.k / e.n; this.tone(70 + 60 * u, 42, .16, .26); this.noise(3200 + 3000 * u, 1400, .07, .14 + .12 * u, .9, 'bandpass', 0, .3); this.tone(220 + 440 * u, 330 + 620 * u, .09, .05, 'sawtooth', 0, .3); }
    else if (n === 'fling') { this.noise(700, 3600, .35, .34, .7, 'bandpass', 0, .5); this.noise(3600, 500, 1.3, .22, .7, 'bandpass', .3, .5); this.tone(180, 520, .4, .12, 'triangle', 0, .5); }
    else if (n === 'mark') { this.noise(700, 200, .5, .20, .6, 'lowpass', 0, .8); this.chime([2, 0], .12, .05, 1); } else if (n === 'made') this.chime([0, 3, 5, 8, 10], .08, .10, 2);
    else if (n === 'ember') { this.chime([0, 3, 5, 7, 8, 10], .09, .10, 2.4); this.noise(300, 3000, 1.2, .14, .7, 'bandpass', 0, .8); }
    else if (n === 'rise') { this.tone(60, 90, 1.2, .24); this.chime([3, 5, 7], .14, .06, 1.6, .2); } else if (n === 'pour') { this.noise(500, 4200, 1.6, .22, .7, 'bandpass', 0, .8); this.chime([4, 7, 9, 11], .16, .07, 2, .4); }
    else if (n === 'room') { if (e.r) this.chime([0, 3, 5, 8], .11, .065, 2); }
    else if (n === 'win') { this.chime([0, 2, 3, 5, 7, 8, 10, 12], .07, .11, 2.8); this.noise(300, 7000, 1.6, .20, .6, 'bandpass', 0, 1); this.tone(73, 110, 1.6, .26, 'sine'); }
    else if (n === 'nope') { this.tone(150, 130, .07, .16, 'triangle'); this.tone(135, 115, .08, .16, 'triangle', .09); }
    else if (n === 'fall' || n === 'reset') this.noise(2400, 240, .5, .16, .9, 'bandpass', 0, .7);
    else if (n === 'ui') this.tone(660, 990, .09, .10, 'sine', 0, .5);
  }
}
