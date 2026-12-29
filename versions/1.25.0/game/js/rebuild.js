// Kaleb's World: what gets destroyed comes back a few minutes later. Craters fill in, buildings stand up again, holes close and trees regrow.
// Whoever runs the world (you, or the host) does the rebuilding, and everyone else sees it through the usual world updates.
"use strict";
const RB = { cells: new Map(), objs: [], trees: [], dm: new Map(), t: 0, n: 0 };
const rbMins = () => PCX.set?.rb ?? 3, rbGuest = () => !!window.NET?.guest;
function rbClear() { RB.cells.clear(); RB.objs = []; RB.trees = []; RB.dm.clear(); }
// ---------- remember how it was
const rbCount = o => W.objs.filter(q => q.id !== o.id && q.t !== 'rubble' && q.t !== 'link' && (inObj(o, q.x, q.z, .3) || inObj(q, o.x, o.z, .3))).length;
function rbLand(L) { // [cell, height before, height after, surface before]
  if (!L.length) return; if (rbGuest()) { for (let i = 0; i < L.length; i += 120) NET.say({ k: 'rb', c: L.slice(i, i + 120).map(q => [q[0], Math.round(q[1] * 100), Math.round(q[2] * 100), q[3]]) }); return; }
  const now = performance.now(); for (const [k, a, b, s] of L) { const c = RB.cells.get(k); if (c && Math.abs(c.b - a) < .03) { c.b = b; c.t = now; } else RB.cells.set(k, { a, b, s, t: now }); }
}
function rbObj(o, links, heap) {
  if (o.t === 'rubble') return; const L = [o, ...links].map(q => { const { dm, hit, ...p } = q; return p; }); if (rbGuest()) { for (const q of L) NET.say({ k: 'rb', o: q, h: heap && q.id === o.id ? 1 : 0 }); return; }
  for (const q of L) rbAdd(q, heap && q.id === o.id ? 1 : 0);
}
const rbAdd = (o, h) => { RB.objs = RB.objs.filter(e => e.o.t !== o.t || Math.hypot(e.o.x - o.x, e.o.z - o.z) > .05 || Math.abs(e.o.y - o.y) > .05); RB.objs.push({ o, h, n: rbCount(o), t: performance.now() }); };
function rbTrees(L) { if (!L.length) return; if (rbGuest()) return NET.say({ k: 'rb', t: L.slice(0, 90) }); for (const q of L) if (!RB.trees.some(e => Math.hypot(e.q[0] - q[0], e.q[1] - q[1]) < .05)) RB.trees.push({ q, t: performance.now() }); }
// a guest broke something: the host does the remembering
function rbTake(d) { if (rbGuest()) return; const f = (v, a, b) => clamp(+v || 0, a, b); if (Array.isArray(d.c)) rbLand(d.c.slice(0, 200).filter(q => Array.isArray(q) && q[0] >= 0 && q[0] < W.H.length).map(q => [q[0] | 0, f(q[1], -2000, 30000) / 100, f(q[2], -2000, 30000) / 100, f(q[3], 0, 20) | 0])); if (d.o && DEF[d.o.t]) { const o = NET.cleanObj(d.o); if (o) rbAdd(o, d.h ? 1 : 0); } if (Array.isArray(d.t)) rbTrees(d.t.slice(0, 90).filter(t => Array.isArray(t) && t.length === 5).map(t => t.map(n => f(n, -500, 500)))); }
// it is saved along with the world, so a ruined city still comes back after you close the game
const rbPack = () => RB.cells.size || RB.objs.length || RB.trees.length ? { c: [...RB.cells].map(([k, c]) => [k, Math.round(c.a * 100), Math.round(c.b * 100), c.s]), o: RB.objs.map(e => { const { id, ...o } = e.o; return [o, e.h, e.n]; }), t: RB.trees.map(e => e.q) } : undefined;
function rbLoad(d) { rbClear(); if (!d) return; const t = performance.now(); try { for (const [k, a, b, s] of d.c || []) if (k >= 0 && k < W.H.length) RB.cells.set(k, { a: a / 100, b: b / 100, s, t }); for (const [o, h, n] of d.o || []) if (DEF[o.t]) RB.objs.push({ o, h, n, t }); for (const q of d.t || []) RB.trees.push({ q, t }); } catch { rbClear(); } }
// ---------- put it back
function stepRebuild() {
  const now = performance.now(); if (now < RB.t) return; RB.t = now + 2500; if (rbGuest() || match || !booted || window.NET?.on && !NET.up) return; const T_ = rbMins() * 60000; if (!T_) return;
  // damage that is still standing: the clock starts over with every new hit
  const live = new Set(); for (const o of W.objs) if ((o.dm?.length || o.hit) && o.t !== 'rubble') { live.add(o.id); const k = (o.dm?.length || 0) + (o.hit || 0) + (o.dm || []).reduce((a, e) => a + e[3], 0), e = RB.dm.get(o.id); if (!e || e.k !== k) RB.dm.set(o.id, { k, t: now }); } for (const k of RB.dm.keys()) if (!live.has(k)) RB.dm.delete(k);
  const P = []; if (walking) P.push(drv || me); if (window.NET) { P.push(...NET.walkers()); for (const c of NET.rides()) P.push(c); } const clear = (x, z, m) => !P.some(p => Math.hypot(p.x - x, p.z - z) < m), shown = [];
  // what stands up again
  const due = RB.objs.filter(e => now - e.t > T_), need = new Set(), back = []; for (const e of due) {
    const o = e.o, i = RB.objs.indexOf(e), heap = W.objs.find(q => q.t === 'rubble' && Math.hypot(q.x - o.x, q.z - o.z) < .3); if (e.h && !heap || o.t !== 'link' && rbCount(o) > e.n) { RB.objs.splice(i, 1); continue; } // cleared away or built over: leave it be
    if (P.some(p => inObj(o, p.x, p.z, 3)) || fall?.o && Math.hypot(fall.o.x - o.x, fall.o.z - o.z) < 1) continue; if (o.t === 'link') { const all = [...W.objs, ...back]; if (![-1, 1].every(s => all.some(q => q.t !== 'link' && q.t !== 'rubble' && inObj(q, o.x + Math.sin(o.r) * o.d / 2 * s, o.z + Math.cos(o.r) * o.d / 2 * s, 1.2)))) { if (now - e.t > T_ + 6e5) RB.objs.splice(i, 1); continue; } }
    RB.objs.splice(i, 1); const n = { ...o, id: uid++ }; back.push(n); if (heap) for (const q of W.objs) if (q.t === 'rubble' && Math.hypot(q.x - o.x, q.z - o.z) < .3) need.add(q.id); shown.push([o.x, o.y, o.z, Math.max(o.w, o.d) / 2]); for (const c of parked.filter(c => inObj(o, c.x, c.z, .5) && c.y < o.y + partsOf(n).top && c.id === undefined)) { parked.splice(parked.indexOf(c), 1); window.NET?.wrecked(c); }
  }
  // the ground, first where something is about to stand
  let H = null, x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [k, c] of RB.cells) { const x = k % NV * C - HF, z = (k / NV | 0) * C - HF, under = back.some(o => inObj(o, x, z, 5)); if (!under && (now - c.t < T_ || !clear(x, z, 8))) continue; RB.cells.delete(k); if (Math.abs(W.H[k] - c.b) > .03 || !under && (nearRoad(x, z, 5) || W.objs.some(o => o.t !== 'rubble' && !o.l && inObj(o, x, z, .5)))) continue; if (!H) { H = W.H = W.H.slice(); W.B = W.B.slice(); } H[k] = c.a; if (W.B[k] === 4) W.B[k] = c.s; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  if (back.length) W.objs = W.objs.filter(o => !need.has(o.id)).concat(back); if (H) { updateTerrain(x0 - C, z0 - C, x1 + C, z1 + C); gx0 = 1e9; for (const c of parked) { const g = hAt(c.x, c.z); if (c !== drv && c.x > x0 - C && c.x < x1 + C && c.z > z0 - C && c.z < z1 + C && c.y < g && c.y > g - 8) { c.y = g; window.NET?.left(c); } } if (!back.length) shown.push([(x0 + x1) / 2, hAt((x0 + x1) / 2, (z0 + z1) / 2), (z0 + z1) / 2, 4]); }
  // holes and broken windows
  let heal = null; for (const o of W.objs) { const e = RB.dm.get(o.id); if (e && now - e.t > T_) { (heal ??= new Set()).add(o.id); RB.dm.delete(o.id); shown.push([o.x, o.y, o.z, Math.max(o.w, o.d) / 2]); } } if (heal) W.objs = W.objs.map(o => heal.has(o.id) ? { ...o, dm: undefined, hit: 0 } : o);
  const grow = []; RB.trees = RB.trees.filter(e => { const [x, z] = e.q; if (now - e.t < T_ || !clear(x, z, 2.5)) return true; if (!W.trees.some(t => Math.hypot(t[0] - x, t[1] - z) < .6) && !nearRoad(x, z, 5) && !W.objs.some(o => o.t !== 'rubble' && inObj(o, x, z, 1))) grow.push(e.q); return false; }); if (grow.length) { W.trees = W.trees.concat(grow); updateTrees(); }
  if (!back.length && !H && !heal && !grow.length) return; RB.n++; needAll = dirtyHit = shadowDirty = true; for (const q of shown) wipe(new T.Vector3(q[0], q[1] + 3, q[2]), q[3] + 6); if (selId && !W.objs.some(o => o.id === selId)) select(null); saveSoon(); rbDust(shown); window.NET?.say({ k: 'rb', d: shown.slice(0, 24).map(q => q.map(v => Math.round(v * 10) / 10)) });
}
function rbDust(L) { let near = 1e9; for (const [x, y, z, r] of L.slice(0, 24)) { const d = Math.hypot(x - cam.position.x, z - cam.position.z); near = Math.min(near, d); if (d < 260) for (let i = 0; i < 6; i++) { const a = i * 1.05; puff(new T.Vector3(x + Math.sin(a) * r, y + .6, z + Math.cos(a) * r), 2, 0xcdc3b2, 1.6, 1.4, 3.6, 1.6); } wipe(new T.Vector3(x, y + 3, z), r + 6); } if (near < 140) hiss('lowpass', 260, 900, .9, clamp(16 / (near + 20), .05, .4)); }
