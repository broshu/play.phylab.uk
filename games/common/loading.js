// What all levels do while loading: hand everything to the graphics card in small portions, so that the page stays alive (and the endless stairs keep moving)

export const rest = () => new Promise(r => setTimeout(r));

// Wait until the graphics card has finished what it was given, without holding up the page
export const settled = gl => new Promise(ok => {
  const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (!s) return ok();
  const t0 = performance.now(), look = () => { if (gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.SIGNALED || performance.now() - t0 > 20000) { gl.deleteSync(s); ok(); } else setTimeout(look, 2); }; setTimeout(look);
});

// Draw everything once, so that nothing has to be prepared during play. say(0…1) reports how far this has come
export async function drawAll({ R, scene, cam, post, draw, say }) {
  const gl = R.getContext(), was = [], all = [], first = [], seen = new Set();
  scene.traverse(o => { was.push([o, o.visible, o.frustumCulled, o.layers.mask]); o.visible = true; o.frustumCulled = false; if ((o.isMesh || o.isPoints || o.isLine) && o.material) all.push(o); });
  // The driver gets the programs first, all of them, because it can build many side by side
  const look = o => { const a = o.geometry.attributes; return [[].concat(o.material).map(m => m.uuid), !!o.isInstancedMesh, !!o.instanceColor, o.castShadow, o.customDepthMaterial?.uuid, o.layers.mask, Object.keys(a).map(n => n + a[n].itemSize)].join(); };
  for (const o of all) { const k = look(o); if (!seen.has(k)) { seen.add(k); first.push(o); } }
  const C = [], kinds = [], known = new Set(); let t = performance.now(); C.push(...post.programs());
  for (const [i, o] of first.entries()) {
    C.push(R.compileAsync(o, cam, scene).catch(e => console.warn(e))); const p = [].concat(o.material).map(m => R.properties.get(m).currentProgram?.id), k = [p, !!o.isInstancedMesh, o.castShadow, o.castShadow && o.customDepthMaterial?.uuid].join(); if (!known.has(k)) { known.add(k); kinds.push(o); }
    if (performance.now() - t > 24) { await say(.12 * i / first.length); t = performance.now(); }
  }
  let ready = 0; for (const c of C) c.then(() => { ready++; }); const t0 = performance.now(); while (ready < C.length && performance.now() - t0 < 25000) { await new Promise(r => setTimeout(r, 30)); await say(.12 + .38 * ready / C.length); }
  // Then one example of each way of drawing, and after them the rest, which only has to be sent over. A fast device gets more at a time
  const mask = new Map(was.map(w => [w[0], w[3]])), head = new Set(kinds), L = [...kinds, ...all.filter(o => !head.has(o))]; for (const o of all) o.layers.mask = 0; draw(); await settled(gl); await say(.54); t = performance.now(); draw(); await settled(gl); const empty = performance.now() - t;
  for (let i = 0, n = 2; i < L.length;) {
    const P = L.slice(i, i + (i < kinds.length ? Math.min(n, kinds.length - i) : n)); let v = 0, k = 0; while (k < P.length && (!k || v < 4e5)) v += P[k++].geometry.attributes.position.count; P.length = k; i += k;
    t = performance.now(); for (const o of P) o.layers.mask = mask.get(o); draw(); await settled(gl); for (const o of P) o.layers.mask = 0; const d = Math.max(3, performance.now() - t - empty); n = Math.max(1, Math.min(500, Math.round(n * Math.max(.5, Math.min(3, (45 + empty) / d)))));
    await say(.56 + .44 * (i < kinds.length ? .8 * i / kinds.length : .8 + .2 * i / L.length));
  }
  for (const [o, v, f, m] of was) { o.visible = v; o.frustumCulled = f; o.layers.mask = m; }
}

// How fast this device draws the level is remembered, so it has to be measured only once
export const speed = (key, gl) => { const d = gl.getExtension('WEBGL_debug_renderer_info'), card = d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : ''; return { get(q) { try { const s = JSON.parse(localStorage.getItem(key)); return s && s.card === card && s.q === q && s.a >= 0 && s.c > 0 ? s : null; } catch { return null; } }, set(q, a, c) { try { localStorage.setItem(key, JSON.stringify({ card, q, a: +a.toFixed(2), c: +c.toFixed(2) })); } catch { } } }; };
