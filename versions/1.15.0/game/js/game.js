// Groundwork: tools, camera, walking, saving, screen controls.
"use strict";
const $ = i => document.getElementById(i), cv = $('c');
let R3; try { R3 = new T.WebGLRenderer({ canvas: cv, antialias: !window.PCX, powerPreference: 'high-performance' }); } catch (e) { $('loadP').textContent = 'This browser could not start 3D graphics.'; throw e; }
R3.toneMapping = T.ACESFilmicToneMapping; R3.toneMappingExposure = 1; R3.shadowMap.enabled = true; R3.shadowMap.type = T.PCFSoftShadowMap; R3.shadowMap.autoUpdate = false;
let PR = Math.min(devicePixelRatio || 1, 2);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(55, 1, 1, 5000); scene.fog = new T.FogExp2(0xcfe3ee, .00052);
const sunL = new T.DirectionalLight(0xffffff, 3), hemi = new T.HemisphereLight(0xffffff, 0x887755, 1.2); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048);
const built = new PartSet(), roadSet = new PartSet();
scene.add(sky, terrainGroup, water, roadMesh, railMesh, treeGroup, built.group, roadSet.group, lampMesh, bulbMesh, carMesh, headMesh, tailMesh, sunL, sunL.target, hemi);
const toastE = $('toast'); let toastT; const toast = s => { toastE.textContent = window.PCX ? PCX.say(s) : s; toastE.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastE.classList.remove('on'), 2600); };

// ---------- time of day
const LC = h => new T.Color(h);
// A day is four stages: morning 0 to 1, midday 1 to 2, evening 2 to 3, night 3 to 4. The light glides between these points. At 3.03 and 3.96 the sun and the moon change places in the dark.
const DAYK = [
  { p: 0, el: 1.5, az: -96, sc: 0xff7a44, si: 1.7, hs: 0x8f95bd, hg: 0x5c4c4c, hi: 1.55, top: 0x36528f, hor: 0xeb9c72, night: .5 },
  { p: .1, el: 7, az: -88, sc: 0xffa968, si: 2.7, hs: 0xa3b0d6, hg: 0x7a6656, hi: 1.9, top: 0x4470b4, hor: 0xf3c69c, night: .18 },
  { p: .3, el: 17, az: -72, sc: 0xffd2a0, si: 2.9, hs: 0xb2c8e8, hg: 0x7d7560, hi: 2.1, top: 0x4781cb, hor: 0xecdcc4, night: 0 },
  { p: .6, el: 31, az: -50, sc: 0xffe8c8, si: 3, hs: 0xb8d2ee, hg: 0x7d7a62, hi: 2.25, top: 0x3b7ccd, hor: 0xd3e0e6, night: 0 },
  { p: 1.1, el: 50, az: -10, sc: 0xfff2de, si: 3.1, hs: 0xbfd9f5, hg: 0x8a8060, hi: 2.4, top: 0x2169c6, hor: 0xb9d8ee, night: 0 },
  { p: 1.6, el: 55, az: 24, sc: 0xfff4e2, si: 3.1, hs: 0xbfd9f5, hg: 0x8a8060, hi: 2.5, top: 0x1f66c4, hor: 0xb4d6ee, night: 0 },
  { p: 2.1, el: 40, az: 46, sc: 0xffeccc, si: 3.1, hs: 0xbad2f0, hg: 0x8a7a5e, hi: 2.4, top: 0x2b6dc4, hor: 0xc4dbe8, night: 0 },
  { p: 2.5, el: 20, az: 60, sc: 0xffd090, si: 3.2, hs: 0xb0c2e2, hg: 0x8a7258, hi: 2.2, top: 0x3d72ba, hor: 0xecd3ac, night: .02 },
  { p: 2.75, el: 10, az: 68, sc: 0xffac64, si: 3.2, hs: 0xa9b4da, hg: 0x8a6856, hi: 2, top: 0x466cab, hor: 0xf6c290, night: .26 },
  { p: 2.92, el: 3, az: 75, sc: 0xff7238, si: 2.2, hs: 0x9088ba, hg: 0x6a5058, hi: 1.7, top: 0x344b90, hor: 0xf49a62, night: .6 },
  { p: 3.02, el: .5, az: 79, sc: 0x000000, si: .5, hs: 0x6f76ae, hg: 0x3c3848, hi: 1.7, top: 0x16244f, hor: 0x9a6070, night: .86 },
  { p: 3.035, el: 26, az: -72, sc: 0x000000, si: .5, hs: 0x6a74ae, hg: 0x363546, hi: 1.75, top: 0x131f48, hor: 0x84586e, night: .9 },
  { p: 3.12, el: 32, az: -56, sc: 0x7f98cc, si: 1.3, hs: 0x5a70aa, hg: 0x2c3142, hi: 2.2, top: 0x091330, hor: 0x2a3458, night: 1 },
  { p: 3.45, el: 44, az: -14, sc: 0x9db8ee, si: 1.5, hs: 0x5470a8, hg: 0x2c3142, hi: 2.35, top: 0x060d22, hor: 0x1a2a4a, night: 1 },
  { p: 3.84, el: 34, az: 34, sc: 0x8fa8dc, si: 1.4, hs: 0x5470a8, hg: 0x2c3142, hi: 2.3, top: 0x081130, hor: 0x25335a, night: 1 },
  { p: 3.95, el: 24, az: 50, sc: 0x000000, si: .5, hs: 0x6874ae, hg: 0x3a3848, hi: 1.75, top: 0x18264f, hor: 0x6c5672, night: .92 },
  { p: 3.965, el: .3, az: -100, sc: 0x000000, si: .5, hs: 0x6e78ac, hg: 0x40404c, hi: 1.7, top: 0x1c2c58, hor: 0x80607a, night: .88 }];
DAYK.push({ ...DAYK[0], p: 4 }); const dirOf = t => new T.Vector3(Math.sin(t.az * .01745) * Math.cos(t.el * .01745), Math.sin(t.el * .01745), Math.cos(t.az * .01745) * Math.cos(t.el * .01745)); for (const k of DAYK) { k.d = dirOf(k); for (const c of ['sc', 'hs', 'hg', 'top', 'hor']) k[c] = LC(k[c]); }
function dayAt(p) { p = (p % 4 + 4) % 4; let i = 1; while (DAYK[i].p < p) i++; const a = DAYK[i - 1], b = DAYK[i], t = (p - a.p) / (b.p - a.p), v = { d: a.d.clone().lerp(b.d, t).normalize() }; for (const c of ['sc', 'hs', 'hg', 'top', 'hor']) v[c] = a[c].clone().lerp(b[c], t); for (const c of ['si', 'hi', 'night']) v[c] = lerp(a[c], b[c], t); return v; }
const STAGE = ['Morning', 'Midday', 'Evening', 'Night'], MID = [1.35, 2.72, 3.4, .4], todOf = p => [3, 0, 1, 2][p | 0]; let tod = 0, day = 1.35, dayLen = 1800, cur = null, gl = 0, dayT = 0, envT = 0, envN = 0;
function applyTime(v) { U.sun.value.copy(v.d); U.sunCol.value.copy(v.sc); U.top.value.copy(v.top); U.hor.value.copy(v.hor); U.night.value = v.night; sunL.color.copy(v.sc); sunL.intensity = v.si; hemi.color.copy(v.hs); hemi.groundColor.copy(v.hg); hemi.intensity = v.hi; scene.fog.color.copy(v.hor); shadowDirty = true; const on = v.night > .15; bulbMesh.material.color.setHex(on ? 0xffd9a0 : 0x777777); headMesh.material.color.setHex(on ? 0xfff2cf : 0x99958a); }
let shadowDirty = true;
// jump to a stage; the clock carries on from there
function setTime(i, now) { setDay(MID[i], now); }
function setDay(p, now) { day = (p % 4 + 4) % 4; tod = todOf(day); if (now || !cur) { cur = dayAt(day); gl = 0; applyTime(cur); refreshEnv(); envN = cur.night; envT = 0; } else gl = 1; }
function stepTime(dt) {
  if (dayLen && booted && !window.NET?.guest) { const w = day | 0; day = (day + dt / dayLen) % 4; if ((day | 0) !== w) { tod = todOf(day); toast(['Morning', 'Midday', 'Evening is coming', 'Night has fallen'][day | 0] + '.'); } }
  dayT += dt; envT += dt; if (!cur) return;
  if (gl > 0) { const t = dayAt(day), k = 1 - Math.exp(-dt * 2.6); gl -= dt * .32; if (gl <= 0) cur = t; else { cur.d.lerp(t.d, k).normalize(); for (const c of ['sc', 'hs', 'hg', 'top', 'hor']) cur[c].lerp(t[c], k); for (const c of ['si', 'hi', 'night']) cur[c] = lerp(cur[c], t[c], k); } applyTime(cur); if (gl <= 0) { refreshEnv(); envT = 0; envN = cur.night; } return; }
  if (dayT > Math.min(1, dayLen / 1800) && dayLen) { dayT = 0; cur = dayAt(day); applyTime(cur); if (envT > 25 || envT > 4 && Math.abs(cur.night - envN) > .06) { envT = 0; envN = cur.night; refreshEnv(); } }
}

// ---------- undo. A step keeps references; edits always swap in new arrays.
let past = [], future = [], dirtyHit = true;
const snap = () => ({ H: W.H, B: W.B, objs: W.objs, trees: W.trees, roads: W.roads, noT: W.noT, trk: W.trk, cut: W.cut });
function begin() { past.push(snap()); if (past.length > 30) past.shift(); future = []; W.H = W.H.slice(); W.B = W.B.slice(); W.objs = W.objs.slice(); W.trees = W.trees.slice(); W.roads = W.roads.slice(); btns(); }
function restore(s) { Object.assign(W, s); refreshAll(); if (selId && !W.objs.some(o => o.id === selId)) select(null); else if (selId) drawSel(); btns(); saveSoon(); }
const undo = () => { if (past.length) { future.push(snap()); restore(past.pop()); } }, redo = () => { if (future.length) { past.push(snap()); restore(future.pop()); } };
const btns = () => { $('undo').disabled = !past.length; $('redo').disabled = !future.length; };
function refreshRoads() { updateRoads(); roadSet.fill(roadParts.filter(p => p.k)); if (booted) refreshDetail(); dirtyHit = shadowDirty = true; }
function refreshAll() { updateTerrain(); refreshRoads(); refreshObjs(); updateTrees(); shadowDirty = true; }

// ---------- ground shaping
const brush = { r: 46 };
function protect(objOnly) {           // 1 = free, 0 = under a building or road
  const M = new Float32Array(NV * NV).fill(1); const soft = (x, z, r0, r1) => { for (let j = Math.max(0, Math.ceil((z - r1 + HF) / C)); j <= Math.min(N, (z + r1 + HF) / C); j++) for (let i = Math.max(0, Math.ceil((x - r1 + HF) / C)); i <= Math.min(N, (x + r1 + HF) / C); i++) { const d = Math.hypot(i * C - HF - x, j * C - HF - z), k = j * NV + i; M[k] = Math.min(M[k], smooth(r0, r1, d)); } };
  if (!objOnly) for (const r of W.roads) for (const p of r.p) if (hAt(p[0], p[2]) > p[1] - 1.6) soft(p[0], p[2], 9, 22);
  for (const o of W.objs) if (!o.l && !o.float) { const r = Math.hypot(o.w, o.d) / 2; soft(o.x, o.z, r + 3, r + 16); }
  return M;
}
let stroke = null;
// ---------- the eraser: rubs out stretches of road, buildings or trees under it, all in one undo
const ERASE = [['all', 'Everything', 'Drag over anything you want gone. Undo brings it back.'], ['road', 'Roads', 'Drag along a road to cut that stretch out. The rest stays.'], ['bld', 'Buildings', 'Drag over buildings, structures and vehicles.'], ['tree', 'Trees', 'Drag over trees.']], eraser = { k: 'all', r: 9 }; let erT = 0;
const banAuto = o => { if (o && !o.u && (o.t === 'sta' || o.t === 'stop')) W.noT = [...(W.noT || []), [Math.round(o.x), Math.round(o.z)]]; };
const objGap = (o, x, z) => { const [a, b] = toLocal(o, x, z); return Math.hypot(Math.max(0, Math.abs(a) - o.w / 2), Math.max(0, Math.abs(b) - o.d / 2)); };
function underEraser(x, z, over) { const r = eraser.r, O = [], k = eraser.k; if (k === 'all' || k === 'bld') for (const o of W.objs) if (o.t !== 'track' && (over ? over === o.id : objGap(o, x, z) < r * .55)) O.push(o); if (k !== 'tree' && !over) for (const u of drawnIds()) if (linePts(lineObjs(u)).some(p => Math.hypot(p.x - x, p.z - z) < r * .55 + 1.5)) for (const o of W.objs) if (o.u === u && !O.includes(o)) O.push(o); return O; }
const roadUnder = (p, x, z) => Math.hypot(p[0] - x, p[2] - z) < eraser.r + 3;
function eraseAt(x, z, over) {
  const e = act; let n = 0, k = eraser.k; const O = underEraser(x, z, over); if (O.length) { const S2 = new Set(O); for (const o of O) banAuto(o); W.objs = W.objs.filter(o => !S2.has(o) && !(o.t === 'link' && O.some(b => b.t !== 'link' && [-1, 1].some(s => inObj(b, o.x + Math.sin(o.r) * s * o.d / 2, o.z + Math.cos(o.r) * s * o.d / 2, 1.5))))); n += O.length; e.objs = 1; }
  if (O.length && over) k = '';
  if (k === 'all' || k === 'road') { let cut = false; const out = []; for (const r of W.roads) { if (!r.p.some(p => roadUnder(p, x, z))) { out.push(r); continue; } cut = true; let run_ = []; const flush = () => { if (run_.length > 3) out.push({ p: run_ }); run_ = []; }; for (const p of r.p) if (roadUnder(p, x, z)) flush(); else run_.push(p); flush(); } if (cut) { W.roads = out; rehashRoads(); e.roads = 1; n++; } }
  if (k === 'all' || k === 'tree') { const m = W.trees.length; W.trees = W.trees.filter(t => Math.hypot(t[0] - x, t[1] - z) > eraser.r); if (m !== W.trees.length) { e.trees = 1; n++; } }
  if (n) { e.n = (e.n || 0) + n; e.dirty = 1; hiss('bandpass', 900, 300, .12, .16); if (O.length) for (const o of O.slice(0, 3)) puff(new T.Vector3(o.x, o.y + 2, o.z), 8, 0xb8ab98, 4, 3, 6, .9); }
}
// redraw what changed, at most a few times a second while you drag
function eraseDraw(force) { const e = act?.k === 'erase' ? act : null, q = e || eraseDraw.e; if (!q?.dirty) return; const t = performance.now(); if (!force && t - erT < 160) return; erT = t; q.dirty = 0; if (q.objs) refreshObjs(); if (q.roads) { refreshRoads(); if (force) q.roads = 0; } if (q.trees) updateTrees(); shadowDirty = true; }
function eraseEnd(e) { eraseDraw.e = e; eraseDraw(true); eraseDraw.e = null; if (!e.n) { past.pop(); btns(); } else saveSoon(); }
const LAND = [['mountain', 'Mountain', 'Hold and drag. The land rises under your finger.'], ['hills', 'Hills', 'Drag to roll out gentle hills.'], ['river', 'River', 'Drag to cut a river. Roads turn into bridges.'], ['beach', 'Beach', 'Drag along the water to lay sand.'], ['forest', 'Forest', 'Drag to plant trees that suit the ground.'], ['flat', 'Flatten', 'Drag to level land to the height where you started.'], ['trail', 'Trail', 'Drag from the foot of a mountain to the top. A path zigzags up, with places to stop and shoot.'], ['lower', 'Lower', 'Hold to push the land down.'], ['snow', 'Snow', 'Drag to cover the ground in snow.'], ['desert', 'Desert', 'Drag to turn grass into desert.'], ['grass', 'Grass', 'Drag to bring back green ground.'], ['clear', 'Clear', 'Drag to wipe trees, buildings and roads.']];
function landStart(x, z) { begin(); const s = past[past.length - 1]; stroke = { x, z, H0: s.H, M: protect(true), h: hAt(x, z), last: null, box: [x, z, x, z], R: Math.random }; }
function landAt(x, z, dt) {
  const t = land, r = t === 'river' ? brush.r * .62 : brush.r, H = W.H, B = W.B, st = stroke; let hit = false;
  if (t === 'forest') { const n = Math.ceil(r * r / 330); for (let i = 0; i < n && W.trees.length < TREE_MAX; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r, tx = x + Math.sin(a) * d, tz = z + Math.cos(a) * d; plant(tx, tz); } if (W.trees.length >= TREE_MAX) toast('That is as many trees as this version holds.'); updateTrees(); shadowDirty = true; return; }
  if (t === 'clear') { const nt = W.trees.length, no = W.objs.length, nr = W.roads.length; W.trees = W.trees.filter(q => Math.hypot(q[0] - x, q[1] - z) > r * .8); W.objs = W.objs.filter(o => Math.hypot(o.x - x, o.z - z) > r * .6 + Math.min(o.w, o.d) / 2); W.roads = W.roads.filter(q => !q.p.some(p => Math.hypot(p[0] - x, p[2] - z) < r * .4)); if (nt !== W.trees.length) updateTrees(); if (no !== W.objs.length) refreshObjs(); if (nr !== W.roads.length) refreshRoads(); shadowDirty = true; return; }
  for (let j = Math.max(1, Math.ceil((z - r + HF) / C)); j <= Math.min(N - 1, (z + r + HF) / C); j++) for (let i = Math.max(1, Math.ceil((x - r + HF) / C)); i <= Math.min(N - 1, (x + r + HF) / C); i++) {
    const px = i * C - HF, pz = j * C - HF, d = Math.hypot(px - x, pz - z) / r; if (d >= 1) continue; const k = j * NV + i, ed = smooth(HF - 8, HF - 70, Math.max(Math.abs(px), Math.abs(pz))), m = st.M[k] * ed; let f = 1 - d * d; f *= f;
    if (t === 'mountain') H[k] = Math.min(170, H[k] + f * m * dt * r * 1.25 * (.35 + 1.25 * ridge(px * .011, pz * .011, 77, 4)));
    else if (t === 'hills') H[k] += f * m * Math.min(1, dt * 2.2) * clamp(st.H0[k] + 5 + r * .28 * fbm(px * .014, pz * .014, 31, 3) * 1.3 - H[k], 0, 40);
    else if (t === 'lower') H[k] = Math.max(-12, H[k] - f * m * dt * r * .5);
    else if (t === 'river') { const w = st.M[k] * ed, q = -3.6 + smooth(.42, 1, d + (vnoise(px * .06, pz * .06, 8) - .5) * .16) * (st.H0[k] + 3.6); if (st.H0[k] > -3.6) H[k] = lerp(H[k], Math.min(H[k], q), smooth(.2, .8, w)); }
    else if (t === 'beach') { const q = .5 + (1 - f) * 2.2; H[k] = lerp(H[k], Math.min(Math.max(H[k], .4), q + 1), f * m * Math.min(1, dt * 4)); if (f > .25) B[k] = H[k] < 12 ? 2 : B[k]; }
    else if (t === 'flat') H[k] = lerp(H[k], Math.max(st.h, 1.6), Math.min(1, f * 1.8) * m * Math.min(1, dt * 7));
    else if (d + vnoise(px * .08, pz * .08, 5) * .35 < 1) B[k] = t === 'snow' ? 3 : t === 'desert' ? 2 : 0;
  }
  if (st.box) { st.box = [Math.min(st.box[0], x - r - 10), Math.min(st.box[1], z - r - 10), Math.max(st.box[2], x + r + 10), Math.max(st.box[3], z + r + 10)]; } updateTerrain(x - r, z - r, x + r, z + r); st.treesT = 1; shadowDirty = true;
}
function plant(x, z) { if (!inWorld(x, z)) return; const h = hAt(x, z); if (h < 1.9 || slopeAt(x, z) > .85 || nearRoad(x, z, 8.5)) return; for (const o of W.objs) if (Math.abs(o.x - x) < 40 && Math.abs(o.z - z) < 40 && inObj(o, x, z, 2.2)) return; const b = biomeAt(x, z); W.trees.push([+x.toFixed(1), +z.toFixed(1), +(.7 + Math.random() * .7).toFixed(2), b === 2 ? (h < 8 ? 2 : 3) : b === 3 || h > 34 || Math.random() < .3 ? 0 : 1, +(Math.random() * 6.28).toFixed(2)]); }
function landEnd() { const river = land === 'river', bx = stroke?.box; stroke = null; if (bx && ['mountain', 'hills', 'lower', 'flat', 'beach'].includes(land)) regrade(bx); W.trees = W.trees.filter(t => hAt(t[0], t[1]) > .7); if (river) refreshRoads(); updateTrees(); shadowDirty = true; saveSoon(); }

// ---------- buildings on the ground
const toLocal = (o, x, z) => { const c = Math.cos(o.r), s = Math.sin(o.r), dx = x - o.x, dz = z - o.z; return [dx * c - dz * s, dx * s + dz * c]; };
const inObj = (o, x, z, m) => { const [a, b] = toLocal(o, x, z); return Math.abs(a) < o.w / 2 + m && Math.abs(b) < o.d / 2 + m; };
function settle(o, y, keep) {          // level the ground under a building
  const r = Math.hypot(o.w, o.d) / 2 + 13, M = keep || null;
  for (let j = Math.max(1, Math.ceil((o.z - r + HF) / C)); j <= Math.min(N - 1, (o.z + r + HF) / C); j++) for (let i = Math.max(1, Math.ceil((o.x - r + HF) / C)); i <= Math.min(N - 1, (o.x + r + HF) / C); i++) {
    const px = i * C - HF, pz = j * C - HF, [a, b] = toLocal(o, px, pz), d = Math.hypot(Math.max(0, Math.abs(a) - o.w / 2), Math.max(0, Math.abs(b) - o.d / 2)), k = j * NV + i; let f = 1 - smooth(3.4, 13, d); if (f <= 0) continue;
    const n = nearRoad(px, pz, 16); if (n) f *= smooth(9, 15, n.d); if (M && d > 3.4) f *= M[k]; W.H[k] = lerp(W.H[k], y - .12, f);
  }
}
function groundFor(o) { const h = hAt(o.x, o.z); return Math.max(h, DEF[o.t].blk ? Math.max(h, 0) : .9); }
function dropTrees(test) { const n = W.trees.length; W.trees = W.trees.filter(t => !test(t[0], t[1])); return n !== W.trees.length; }
function placeAt(x, z, y, extra) {
  const D = DEF[piece]; if (!inWorld(x, z, 10)) return toast('That is past the edge of the world.'); begin();
  let r = extra?.r ?? window.PCX?.turn ?? (stamp ? stamp.r : D.ride ? view.yaw + 2.2 : D.blk ? 0 : Math.round(view.yaw / (Math.PI / 12)) * (Math.PI / 12)); const n = !D.blk && !stamp && window.PCX?.turn == null && nearRoad(x, z, 26); if (n) { r = Math.atan2(n.x - x, n.z - z); if (n.d < RW + 1 + (D.pad || 0) + (stamp?.d ?? D.d) / 2) { const a = n.d < .5 ? [-n.dz, n.dx] : [x - n.x, z - n.z], l = Math.hypot(...a), q = RW + 1.6 + (D.pad || 0) + (stamp?.d ?? D.d) / 2; x = n.x + a[0] / l * q; z = n.z + a[1] / l * q; } }
  if (D.ride && !stamp) { extra = { ...extra }; } const o = newObj(piece, x, 0, z, r, stamp ? { ...stamp, id: uid++, x, z, y: 0, r, l: 0 } : { s: DEF[piece].s ?? (Math.random() * 1000 | 0), ...(D.ride && piece !== 'rmoto' && piece !== 'rfj' && !D.float ? { c: TEAM.a } : {}) }); if (D.ride && D.float && hAt(x, z) > -.8) { past.pop(); btns(); return toast('Boats need water. Tap a lake, river or the sea.'); }
  if (y !== undefined) { o.y = y; o.l = 1; } else if (D.float || (piece === 'pier')) { const h = hAt(x, z); o.y = h < 0 ? (piece === 'pier' ? 1 : .1) : h + .4; o.l = 1; } else { o.y = groundFor(o); if (!D.blk && hAt(x, z) > -1.5) { settle(o, o.y, protect()); updateTerrain(x - 60, z - 60, x + 60, z + 60); } }
  W.objs.push(o); if (dropTrees((a, b) => inObj(o, a, b, 3.6))) updateTrees(); else if (!D.blk) updateTrees(); refreshObjs(); saveSoon(); lastPlaced = o.id; pop(o.id); return o;
}
// the height you stand at on a flat roof, or null for pitched ones
const roofY = o => { const D = DEF[o.t]; if (isLod(o)) return o.y + .15 + 4.2 + o.f * (o.ws === 2 ? 3.6 : 3.1); if (o.t === 'garage') return o.y + .1 + o.f * 3.3; if (o.t === 'shop') return o.y + 4.4 + (o.f - 1) * 3.1; if (D.home) return o.rt === 'flat' ? o.y + .45 + o.f * 3 : null; return o.t === 'block' ? o.y + o.f - .95 : null; };
function linkRoofs(A, B, quietly) {
  const no = s => { if (!quietly) toast(s); return null; }, a = roofY(A), b = roofY(B); if (a === null || b === null) return no('Catwalks need flat roofs at both ends.'); const L = [A, B].map(roofBox), edge = (o, t, x, z) => { const [u, v] = toLocal(o, x, z), k = Math.min((t.w / 2 - 1.25) / Math.max(Math.abs(u - t.x), 1e-3), (t.d / 2 - 1.25) / Math.max(Math.abs(v), 1e-3), 1), p = t.x + (u - t.x) * k, q = v * k, c = Math.cos(o.r), s = Math.sin(o.r); return [o.x + p * c + q * s, o.z - p * s + q * c]; };
  const P = edge(A, L[0], B.x, B.z), Q = edge(B, L[1], P[0], P[1]), P2 = edge(A, L[0], Q[0], Q[1]), dx = Q[0] - P2[0], dz = Q[1] - P2[1], d = Math.hypot(dx, dz), dh = b - a; if (d < 2.5) return no('Those two are too close together.'); if (d > 80) return no('Those two are too far apart.'); if (Math.abs(dh) > d * .85) return no('Too steep. Pick roofs closer in height.');
  const o = newObj('link', +((P2[0] + Q[0]) / 2).toFixed(2), +(Math.min(a, b) + 1.02).toFixed(2), +((P2[1] + Q[1]) / 2).toFixed(2), Math.atan2(dx, dz), { d: +d.toFixed(2), dh: +dh.toFixed(2), l: 1, s: 1 }); W.objs.push(o); return o;
}
const roofBox = o => { if (!isLod(o)) return { x: 0, w: o.w, d: o.d }; const T_ = tiersOf(o), t = T_[T_.length - 1]; return t.round ? { x: 0, w: t.w * .7, d: t.d * .7 } : t; };
let linkA = 0, lastPlaced = 0;
const swap = (id, ch) => { const i = W.objs.findIndex(o => o.id === id); if (i < 0) return; const o = { ...W.objs[i], ...ch }; W.objs[i] = o; return o; };
function pop() { }

// ---------- roads and cities
const STYLES = [['suburb', 'Suburb', 'Drag a road and homes line it. Tap once for a whole block.'], ['town', 'Small town', 'Drag a main street. Tap once for a whole block.'], ['down', 'Downtown', 'Drag an avenue and towers rise. Tap once for a whole block.'], ['ind', 'Industrial', 'Drag a road lined with warehouses.'], ['road', 'Road only', 'Drag a plain road. It bridges any water.'], ['rail', 'Train track', 'Drag to lay a track. It comes with stations and a train. Start at the end of a track to make it longer.'], ['stat', 'Train station', 'Tap a track you drew to add a station.']];
let city = 'suburb';
function cleanPath(pts, snapEnds = true) {
  let a = pts[0].slice(), b = pts[pts.length - 1].slice(); const L = Math.hypot(b[0] - a[0], b[1] - a[1]); let dev = 0;
  for (const p of pts) dev = Math.max(dev, Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / (L || 1)); const straight = dev < Math.max(7, L * .09);
  if (snapEnds) for (const e of [a, b]) { const n = nearRoad(e[0], e[1], 34); if (!n) continue; let q = [n.x, n.z]; for (const r of W.roads) for (const k of [r.p[0], r.p[r.p.length - 1]]) if (Math.hypot(k[0] - n.x, k[2] - n.z) < 15) q = [k[0], k[2]]; const o = e === a ? b : a; if (Math.hypot(q[0] - o[0], q[1] - o[1]) > 20) { e[0] = q[0]; e[1] = q[1]; } }
  if (straight) { if (snapEnds) { const n = nearRoad(a[0], a[1], 3), base = n ? Math.atan2(n.dx, n.dz) : 0, an = Math.atan2(b[0] - a[0], b[1] - a[1]), q = Math.round((an - base) / (Math.PI / 2)) * Math.PI / 2 + base; if (Math.abs(Math.atan2(Math.sin(an - q), Math.cos(an - q))) < .16 && !nearRoad(b[0], b[1], 1)) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); b = [a[0] + Math.sin(q) * l, a[1] + Math.cos(q) * l]; } } pts = [a, b]; }
  else { const d = [pts[0]]; for (const p of pts) if (Math.hypot(p[0] - d[d.length - 1][0], p[1] - d[d.length - 1][1]) > 18) d.push(p); if (d.length > 2) d.pop(); pts = [a, ...d.slice(1), b]; for (let k = 0; k < 3; k++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; o.push([p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25], [p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75]); } o.push(pts[pts.length - 1]); pts = o; } }
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const n = Math.max(2, Math.round(len / 4)), out = []; let i = 1, acc = 0, seg = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
  for (let k = 0; k <= n; k++) { const s = Math.min(len - 1e-4, len * k / n); while (s > acc + seg && i < pts.length - 1) { acc += seg; i++; seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); } const t = seg ? (s - acc) / seg : 0; out.push([lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)]); }
  return out.filter(p => inWorld(p[0], p[1], 14));
}
// height along a road: follows the land, never steeper than about 1 in 5, and meets the roads it touches
function profile(q) {
  const G = .82, n = q.length, pin = q.map(p => { const r = nearRoad(p[0], p[1], 7.5); return r ? r.h : null; }), t = q.map(p => Math.max(hAt(p[0], p[1]) + .3, 2.2)), hi = t.slice(), lo = t.slice(), a = Array(n).fill(-1e9), b = Array(n).fill(1e9); pin.forEach((v, i) => { if (v !== null) a[i] = b[i] = v; });
  for (let i = 1; i < n; i++) { hi[i] = Math.max(hi[i], hi[i - 1] - G); lo[i] = Math.min(lo[i], lo[i - 1] + G); a[i] = Math.max(a[i], a[i - 1] - G); b[i] = Math.min(b[i], b[i - 1] + G); } for (let i = n - 2; i >= 0; i--) { hi[i] = Math.max(hi[i], hi[i + 1] - G); lo[i] = Math.min(lo[i], lo[i + 1] + G); a[i] = Math.max(a[i], a[i + 1] - G); b[i] = Math.min(b[i], b[i + 1] + G); }
  const fit = i => (v => a[i] > b[i] ? (a[i] + b[i]) / 2 : clamp(v, a[i], b[i])); let h = t.map((_, i) => pin[i] ?? fit(i)((hi[i] + lo[i]) / 2)); for (let k = 0; k < 14; k++) h = h.map((v, i) => pin[i] ?? (i && i < n - 1 ? (h[i - 1] + v * 2 + h[i + 1]) / 4 : v)); return h;
}
function grade(road, M) {             // cut and fill the land to carry the road, with banks that widen as they get taller
  const p = road.p; let dm = 0; for (const q of p) dm = Math.max(dm, Math.abs(hAt(q[0], q[2]) - q[1])); const R = clamp(24 + dm * 1.7, 24, 72), best = new Map();
  for (let s = 0; s < p.length - 1; s++) { const A = p[s], B = p[s + 1], dx = B[0] - A[0], dz = B[2] - A[2], l2 = dx * dx + dz * dz || 1; for (let j = Math.max(1, Math.ceil((Math.min(A[2], B[2]) - R + HF) / C)); j <= Math.min(N - 1, (Math.max(A[2], B[2]) + R + HF) / C); j++) for (let i = Math.max(1, Math.ceil((Math.min(A[0], B[0]) - R + HF) / C)); i <= Math.min(N - 1, (Math.max(A[0], B[0]) + R + HF) / C); i++) { const x = i * C - HF, z = j * C - HF, t = clamp(((x - A[0]) * dx + (z - A[2]) * dz) / l2, 0, 1), d = Math.hypot(x - A[0] - dx * t, z - A[2] - dz * t); if (d > R) continue; const k = j * NV + i, b = best.get(k); if (!b || d < b[0]) best.set(k, [d, A[1] + (B[1] - A[1]) * t]); } }
  for (const [k, [d, y]] of best) { if (W.H[k] < -.4) continue; const e = clamp(14 + Math.abs(W.H[k] - y) * 1.7, 20, R); if (d >= e) continue; const m = d < 10 && !nearRoad(k % NV * C - HF, (k / NV | 0) * C - HF, 9.5) ? 1 : M[k]; W.H[k] = lerp(W.H[k], y - .46, (1 - smooth(9.5, e, d)) * m); }
}
// nothing may stick up through a road
function shave() { for (const r of W.roads) for (let s = 0; s < r.p.length - 1; s++) { const A = r.p[s], B = r.p[s + 1], dx = B[0] - A[0], dz = B[2] - A[2], l2 = dx * dx + dz * dz || 1; for (let j = Math.max(1, Math.ceil((Math.min(A[2], B[2]) - 10 + HF) / C)); j <= Math.min(N - 1, (Math.max(A[2], B[2]) + 10 + HF) / C); j++) for (let i = Math.max(1, Math.ceil((Math.min(A[0], B[0]) - 10 + HF) / C)); i <= Math.min(N - 1, (Math.max(A[0], B[0]) + 10 + HF) / C); i++) { const x = i * C - HF, z = j * C - HF, t = clamp(((x - A[0]) * dx + (z - A[2]) * dz) / l2, 0, 1); if (Math.hypot(x - A[0] - dx * t, z - A[2] - dz * t) > 9.9) continue; const k = j * NV + i, y = A[1] + (B[1] - A[1]) * t - .42; if (W.H[k] > y) W.H[k] = y; } } }
function regrade(bx) {                // after the land moves, lay the roads that cross it again
  const hit = W.roads.filter(r => r.p.some(p => p[0] > bx[0] && p[0] < bx[2] && p[2] > bx[1] && p[2] < bx[3])); if (!hit.length) return; W.roads = W.roads.filter(r => !hit.includes(r)); rehashRoads();
  for (const r of hit) { const q = r.p.map(p => [p[0], p[2]]), h = profile(q), n = { p: q.map((p, i) => [p[0], +h[i].toFixed(2), p[1]]) }; grade(n, protect()); W.roads.push(n); rehashRoads(); } shave(); dropTrees((a, b) => !!nearRoad(a, b, 8.5)); updateTerrain(); refreshRoads();
}
function trimRoad(q) {
  const on = i => { const p = q[i], n = nearRoad(p[0], p[1], 7); if (!n) return false; const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], x = b[0] - a[0], z = b[1] - a[1]; return Math.abs(x * n.dx + z * n.dz) / ((Math.hypot(x, z) * Math.hypot(n.dx, n.dz)) || 1) > .9; };
  for (const rev of [0, 1]) { if (rev) q.reverse(); let k = 0; while (k < q.length && on(k)) k++; if (k > 1 && k < q.length - 3) { const n = nearRoad(q[k][0], q[k][1], 12); q.splice(0, k); if (n) q[0] = [n.x, n.z]; } if (rev) q.reverse(); } return q;
}
function addRoad(pts, snapEnds) {
  const q = trimRoad(cleanPath(pts, snapEnds)); if (q.length < 4) return null; const M = protect(), h = profile(q), road = { p: q.map((p, i) => [+p[0].toFixed(2), +h[i].toFixed(2), +p[1].toFixed(2)]) }; grade(road, M);
  W.roads.push(road); rehashRoads();
  W.objs = W.objs.filter(o => o.l || !road.p.some(p => inObj(o, p[0], p[2], 5))); dropTrees((a, b) => { const n = nearRoad(a, b, 8.5); return !!n; }); return road;
}
function clash(o, m) { if (drawnPts().some(p => inObj(o, p.x, p.z, 3.2))) return true; const near_ = W.objs.filter(q => q.t !== 'link' && !isAuto(q)); const R1 = Math.hypot(o.w, o.d) / 2, ax = (a, b) => { const v = [[Math.cos(a.r), -Math.sin(a.r)], [Math.sin(a.r), Math.cos(a.r)]]; for (const [x, z] of v) { const ex = q => Math.abs((Math.cos(q.r) * x - Math.sin(q.r) * z) * q.w / 2) + Math.abs((Math.sin(q.r) * x + Math.cos(q.r) * z) * q.d / 2); if (Math.abs((b.x - a.x) * x + (b.z - a.z) * z) > ex(a) + ex(b) + m) return true; } return false; }; for (const b of near_) { if (Math.hypot(b.x - o.x, b.z - o.z) > R1 + Math.hypot(b.w, b.d) / 2 + m) continue; if (!ax(o, b) && !ax(b, o)) return true; } return false; }
const pick = (R, a) => a[R() * a.length | 0];
function lot(style, R, c) {          // what stands on a lot; c is 0 at the road's ends, 1 in the middle
  const e = { s: R() * 1000 | 0 };
  if (style === 'suburb') { const t = pick(R, ['house', 'house', 'cottage', 'brick', 'villa']), D = DEF[t]; Object.assign(e, { t, w: D.w - 1 + R() * 3, d: D.d - .5 + R() * 1.5, set: 7 + R() * 2, gap: 6 }); if (t !== 'brick' && t !== 'villa') { e.c = pick(R, WALLS.slice(0, 6).concat(0xffffff)); e.rc = pick(R, ROOFS.slice(0, 6)); e.rt = pick(R, ['gable', 'hip', 'steep']); } }
  else if (style === 'town') { const q = R(); if (q < .72) Object.assign(e, { t: 'shop', w: 8 + R() * 4, d: 11, f: 1 + (R() * 3 | 0), c: pick(R, [0xb8553f, 0xd9c3a0, 0xf2ead9, 0x9fb5bd, 0xe3b04f, 0x7f9a80]), m: pick(R, [1, 1, 0, 2]), set: 1.1, gap: .5 }); else if (q < .92) Object.assign(e, { t: 'flats', w: 13 + R() * 4, d: 12, f: 3 + (R() * 2 | 0), c: pick(R, [0xb8553f, 0xd9c3a0, 0xcfc8bb]), set: 2, gap: 2 }); else Object.assign(e, { t: 'gas', set: 1.5, gap: 3 }); }
  else if (style === 'ind') Object.assign(e, { t: 'works', w: 20 + R() * 14, d: 14 + R() * 6, c: pick(R, [0x9fb5bd, 0xd9c3a0, 0xcfc8bb, 0x7f9a80]), rc: pick(R, [0x5d6b78, 0x9a5a3c]), set: 6, gap: 6 });
  else { const q = R() * .75 + c * .4; if (q > .93) Object.assign(e, { t: 'sky', w: 22 + R() * 5, d: 22 + R() * 4, f: 36 + R() * 18 | 0 }); else if (q > .6) Object.assign(e, { t: 'tower', w: 17 + R() * 6, d: 17 + R() * 5, f: 14 + R() * 18 | 0, ws: R() < .7 ? 2 : 3 }); else if (q > .3) Object.assign(e, { t: 'office', w: 16 + R() * 7, d: 15 + R() * 4, f: 7 + R() * 9 | 0, ws: pick(R, [1, 3, 2]) }); else Object.assign(e, { t: 'flats', w: 14 + R() * 5, d: 13 + R() * 3, f: 5 + R() * 6 | 0, c: pick(R, [0xb8553f, 0xd9c3a0, 0x9c7f6a]) }); e.set = 2; e.gap = 3; if (e.ws === 2) e.c = pick(R, [0x6f93a8, 0x7f8d96, 0x5f8a8c, 0x8a8f9c, 0x4f6f94]); else if (e.t !== 'flats') e.c = pick(R, [0xcfc8bb, 0xb9a88f, 0xe4ddd0, 0xa3a9aa]); }
  if (style === 'down' && e.s % 23 === 0) { for (const k in e) if (k !== 's') delete e[k]; Object.assign(e, { t: 'casino', set: 4.2, gap: 3 }); }
  const D = DEF[e.t]; e.w ??= D.w; e.d ??= D.d; e.w = Math.round(e.w * 2) / 2; e.d = Math.round(e.d * 2) / 2; for (const k in e) if (e[k] === undefined) delete e[k]; return e;
}
function fillRoad(road, style, seed) {
  if (style === 'road' || !road) return 0; const p = road.p, R = rng(seed), L = (p.length - 1) * 4; let made = 0, prev = null;
  for (const sd of [-1, 1]) { let s = 2; let guard = 0; prev = null; while (s < L && guard++ < 400) {
    const e = lot(style, R, 1 - Math.abs(s / L * 2 - 1)); const mid = s + e.w / 2; if (mid + e.w / 2 > L + 2) { s += 6; if (e.w > L - s) break; continue; }
    const k = clamp(Math.round(mid / 4), 0, p.length - 1), [dx, dz] = dirAt(p, k), nx = -dz * sd, nz = dx * sd, off = RW + e.set + e.d / 2, x = p[k][0] + nx * off, z = p[k][2] + nz * off, r = Math.atan2(-nx, -nz); const { set, gap, t, ...ex } = e;
    const o = newObj(t, +x.toFixed(2), 0, +z.toFixed(2), r, ex); let ok = inWorld(x, z, 26) && !clash(o, Math.min(gap, 1)), lo = 1e9, hi = -1e9;
    if (ok) for (const a of [-.5, 0, .5]) for (const b of [-.5, 0, .5]) { const X = a * o.w, Z = b * o.d, c = Math.cos(r), q = Math.sin(r), wx = x + X * c + Z * q, wz = z - X * q + Z * c, h = hAt(wx, wz); lo = Math.min(lo, h); hi = Math.max(hi, h); const n = nearRoad(wx, wz, 6.5); if (n) ok = false; }
    if (!ok || lo < .8 || hi - lo > 13) { s += 5; continue; }
    o.y = Math.max(p[k][1] + clamp((lo + hi) / 2 - p[k][1], -.6, .8), 1.4); settle(o, o.y); W.objs.push(o); made++; s += e.w + gap; if (prev && style !== 'suburb' && R() < .75 && roofY(o) !== null && roofY(prev) !== null && Math.hypot(o.x - prev.x, o.z - prev.z) < (o.w + prev.w) / 2 + 9) linkRoofs(prev, o, true); prev = o;
    if (style === 'suburb') for (let q = 0; q < 2; q++) if (R() < .75) W.trees.push([+(x + (R() - .5) * 5 - nx * -(o.d / 2 + 4) + dx * 6).toFixed(1), +(z + (R() - .5) * 5 - nz * -(o.d / 2 + 4) + dz * 6).toFixed(1), +(.5 + R() * .4).toFixed(2), biomeAt(x, z) === 2 ? 2 : 1, +(R() * 6.28).toFixed(2)]);
  } }
  dropTrees((a, b) => { if (nearRoad(a, b, 8)) return true; for (const o of W.objs) if (Math.abs(o.x - a) < 24 && Math.abs(o.z - b) < 24 && inObj(o, a, b, DEF[o.t].home ? 3.8 : 2.2)) return true; return false; }); return made;
}
// join a new road to the rest of the network by the shortest clear line
function autoConnect(road) {
  const box = r => r.b ??= r.p.reduce((b, p) => [Math.min(b[0], p[0]), Math.max(b[1], p[0]), Math.min(b[2], p[2]), Math.max(b[3], p[2])], [1e9, -1e9, 1e9, -1e9]), touch = (a, b) => { const A = box(a), B = box(b); if (A[0] > B[1] + 6 || B[0] > A[1] + 6 || A[2] > B[3] + 6 || B[2] > A[3] + 6) return false; return a.p.some(p => b.p.some(q => Math.hypot(p[0] - q[0], p[2] - q[2]) < 5.2)); };
  const mine = new Set([road]), todo = [road]; while (todo.length) { const r = todo.pop(); for (const q of W.roads) if (!mine.has(q) && touch(r, q)) { mine.add(q); todo.push(q); } }
  const rest = W.roads.filter(r => !mine.has(r)); if (!rest.length) return null; const C0 = []; for (const r of mine) r.p.forEach((p, i) => { const e = i === 0 || i === r.p.length - 1; if (!e && i % 3) return; for (const q of rest) q.p.forEach((k, j) => { const f = j === 0 || j === q.p.length - 1; if (!f && j % 3) return; const d = Math.hypot(p[0] - k[0], p[2] - k[2]); if (d < 190) C0.push([d - (e ? 14 : 0) - (f ? 10 : 0) + Math.abs(p[1] - k[1]) * 1.5, p, k]); }); });
  C0.sort((a, b) => a[0] - b[0]); for (const [, p, k] of C0.slice(0, 260)) { const n = Math.ceil(Math.hypot(p[0] - k[0], p[2] - k[2]) / 4); let ok = true; for (let i = 0; i <= n && ok; i++) { const x = lerp(p[0], k[0], i / n), z = lerp(p[2], k[2], i / n); for (const o of W.objs) if (!o.l && Math.abs(o.x - x) < 45 && Math.abs(o.z - z) < 45 && inObj(o, x, z, 6)) { ok = false; break; } } if (ok) return addRoad([[p[0], p[2]], [k[0], k[2]]], false); } return null;
}
function cityBlock(x, z, style, seed, ang = 0) {
  const a = { suburb: 64, town: 56, down: 80, ind: 88, road: 60 }[style], h = a / 2, n = nearRoad(x, z, h + 40), L = [];
  if (n) { const p = W.roads[n.ri].p, l = Math.hypot(n.dx, n.dz) || 1, dx = n.dx / l, dz = n.dz / l; ang = Math.atan2(dx, dz); let sx = x - n.x, sz = z - n.z, d = Math.hypot(sx, sz); if (d < 1) { sx = -dz; sz = dx; d = 1; } sx = -dz * Math.sign(-dz * sx + dx * sz || 1); sz = dx * Math.sign(-dz * (x - n.x) + dx * (z - n.z) || 1);
    let ends = [p[0], p[p.length - 1]], bx = n.x, bz = n.z, bd = h * .95; for (const q of nodes) { const t = (q.x - n.x) * dx + (q.z - n.z) * dz, e = Math.hypot(q.x - n.x - dx * t, q.z - n.z - dz * t); if (e < 3) for (const g of [t - h, t + h]) if (Math.abs(g) < bd) { bd = Math.abs(g); bx = n.x + dx * g; bz = n.z + dz * g; } } x = bx + sx * h; z = bz + sz * h; }
  const c = Math.cos(ang), s = Math.sin(ang), g = (u, v) => [x + u * c + v * s, z - u * s + v * c];
  for (const [p, q] of [[g(-h, -h), g(-h, h)], [g(h, -h), g(h, h)], [g(-h, -h), g(h, -h)], [g(-h, h), g(h, h)]]) { let on = 0; for (let i = 0; i <= 8; i++) if (nearRoad(lerp(p[0], q[0], i / 8), lerp(p[1], q[1], i / 8), 5)) on++; if (on > 6) continue; const r = addRoad([p, q], false); if (r) L.push(r); }
  if (L.length) autoConnect(L[0]);
  let m = 0; L.forEach((r, i) => m += fillRoad(r, style, seed + i * 13)); if (L.length) { const o = { suburb: 'park', town: 'park', down: 'park' }[style]; if (o) { const D = DEF[o], q = newObj(o, x, 0, z, ang, {}); q.y = Math.max(hAt(x, z), 1.4); for (let sc = 28; sc >= 14; sc -= 4) { q.w = q.d = sc; if (!clash(q, 1.5)) { settle(q, q.y); W.objs.push(q); break; } } } } return m;
}
function afterCity() { shave(); refreshAll(); saveSoon(); }

// ---------- finding what is under a finger
const ray = new T.Raycaster(), ndc = new T.Vector2();
function rayFrom(sx, sy) { ndc.set(sx / innerWidth * 2 - 1, 1 - sy / innerHeight * 2); ray.setFromCamera(ndc, cam); return ray.ray; }
function hitGround(r, sea = true) { let t = 0; const o = r.origin, d = r.direction; for (let i = 0; i < 900; i++) { const y = o.y + d.y * t, x = o.x + d.x * t, z = o.z + d.z * t, inside = Math.abs(x) < HF && Math.abs(z) < HF, g = Math.max(inside ? hAt(x, z) : -13, sea ? 0 : -13), gap = y - g; if (gap < .06) return new T.Vector3(x, g, z); if (d.y > 0 && y > 200) return null; t += Math.max(.05, gap * (inside || d.y > 0 ? .42 : .6)); if (t > 4500) return null; } return null; }
function hitObj(r) {
  let best = null; for (const o of W.objs) { if (o.t === 'track') continue; const top = partsOf(o).top, c = Math.cos(o.r), s = Math.sin(o.r), px = r.origin.x - o.x, pz = r.origin.z - o.z, O = [px * c - pz * s, r.origin.y - o.y, px * s + pz * c], D = [r.direction.x * c - r.direction.z * s, r.direction.y, r.direction.x * s + r.direction.z * c], lo = [-o.w / 2, 0, -o.d / 2], hi = [o.w / 2, top, o.d / 2]; let t0 = 0, t1 = 1e9, ax = -1, sg = 0;
    for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-9) { if (O[i] < lo[i] || O[i] > hi[i]) { t1 = -1; break; } continue; } let a = (lo[i] - O[i]) / D[i], b = (hi[i] - O[i]) / D[i], g = -1; if (a > b) { [a, b] = [b, a]; g = 1; } if (a > t0) { t0 = a; ax = i; sg = g; } t1 = Math.min(t1, b); if (t1 < t0) break; }
    if (t1 >= t0 && ax >= 0 && (!best || t0 < best.t)) best = { t: t0, o, ax, sg, top, l: [O[0] + D[0] * t0, O[1] + D[1] * t0, O[2] + D[2] * t0] }; } return best;
}

// ---------- building camera
const view = { x: 0, z: 0, y: 5, dist: 220, yaw: .5, pitch: .62 }; let mode = null, land = 'mountain', piece = null, stamp = null, selId = 0, walking = false, fly = null;
function camPose() { const cp = Math.cos(view.pitch), p = new T.Vector3(view.x + Math.sin(view.yaw) * cp * view.dist, view.y + Math.sin(view.pitch) * view.dist, view.z + Math.cos(view.yaw) * cp * view.dist); p.y = Math.max(p.y, (inWorld(p.x, p.z, 0) ? Math.max(hAt(p.x, p.z), 0) : 0) + 3); return { p, l: new T.Vector3(view.x, view.y, view.z) }; }
function pan(dx, dy) { const k = 2 * view.dist * Math.tan(cam.fov * .00873) / innerHeight, s = Math.sin(view.yaw), c = Math.cos(view.yaw), f = dy * k / Math.max(.45, Math.sin(view.pitch)); view.x = clamp(view.x - dx * k * c - f * s, -HF, HF); view.z = clamp(view.z + dx * k * s - f * c, -HF, HF); }
const orbit = (dx, dy) => { view.yaw -= dx * .0085; view.pitch = clamp(view.pitch + dy * .007, .12, 1.5); }, zoom = f => { view.dist = clamp(view.dist * f, 16, 1000); };

// ---------- walking
const me = { x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, on: true, bob: 0 }, keys = {}; 
const RAD = .32, STEP = .56;
function topOf(s, a, b) { const h = s.y1 - s.y0; if (s.k === 'prism' || s.k === 'hip') return s.y0 + h * clamp(1 - Math.abs(b) / s.hz, 0, 1); if (s.k === 'wedge') return s.y0 + h * clamp((s.hz - b) / (2 * s.hz), 0, 1); if (s.k === 'pyr') return s.y0 + h * clamp(1 - Math.max(Math.abs(a) / s.hx, Math.abs(b) / s.hz), 0, 1); return s.y1; }
function floorAt(x, z, feet, who = me) { let g = who === me && me.sw ? hAt(x, z) : Math.max(hAt(x, z), -.9); const n = nearRoad(x, z, RW + .2); if (n && n.h <= feet + STEP) g = Math.max(g, n.h + .02);
  for (const s of near(x, z)) { const [a, b] = loc(s, x, z); if (s.k === 'tube') { if (Math.abs(Math.hypot(a, b) - s.hx) > .3) continue; } else if (s.k === 'cyl' ? a * a + b * b > (s.hx + .1) ** 2 : Math.abs(a) > s.hx + .12 || Math.abs(b) > s.hz + .12) continue; const t = topOf(s, a, b); if (t > feet + STEP || t <= g || inWell(s, a, b) || s.dm && holed(s, x, t - .05, z)) continue; g = t; }
  if (who === me && lift && lift.y <= feet + STEP + .15 && lift.y > g) { const [a, b] = toLocal(lift.o, x, z); if (Math.abs(a - lift.I.x) < 1.05 && Math.abs(b - lift.I.z) < 1.25) g = lift.y; } return g; }
function pushOut(me) { for (let k = 0; k < 3; k++) for (const s of near(me.x, me.z)) { if (s.y0 > me.y + (me.ht || 1.72) || s.y1 <= me.y + STEP) continue; const [a, b] = loc(s, me.x, me.z); if (s.k !== 'box' && s.k !== 'cyl' && s.k !== 'tube' && topOf(s, a, b) <= me.y + STEP) continue; if (s.k === 'prism' || s.k === 'hip' || inWell(s, a, b, .8)) continue; let na = a, nb = b;
  if (s.k === 'tube') { const d = Math.hypot(a, b); if (Math.abs(d - s.hx) > RAD + .12 || d < .01) continue; if (s.win === 14 && b > 0 && Math.abs(a) < .55 && me.y - s.y0 < 1) continue; if (wayThrough(s, a, b, me)) continue; const r = d < s.hx ? s.hx - RAD - .12 : s.hx + RAD + .12; na = a / d * r; nb = b / d * r; }
  else if (s.k === 'cyl') { const d = Math.hypot(a, b), r = s.hx + RAD; if (d >= r || d < 1e-4) continue; if (s.dm && wayThrough(s, a, b, me)) continue; na = a / d * r; nb = b / d * r; } else { const ox = s.hx + RAD - Math.abs(a), oz = s.hz + RAD - Math.abs(b); if (ox <= 0 || oz <= 0) continue; if ((s.dm || s.win) && (s.hz < .3 ? wayThrough(s, a, b, me) : s.dm && holed(s, me.x, me.y + .8, me.z, .1))) continue; if (ox < oz) na = a + (Math.sign(a) || 1) * ox; else nb = b + (Math.sign(b) || 1) * oz; }
  me.x = s.x + na * s.c + nb * s.s; me.z = s.z - na * s.s + nb * s.c; } }
const turnHead = (dx, dy) => { if (me.apart) { me.camA -= dx * .006; me.pitch = clamp(me.pitch - dy * .005, -1.3, .4); return; } if (drv?.k === 'fj') { drv.ay -= dx * .0044; drv.ap = clamp(drv.ap + dy * .0042, -1.15, 1.15); return; } if (drv?.k === 'tank') { drv.ay -= dx * .0042; drv.ap = clamp(drv.ap + dy * .0036, -.32, .5); return; } if (drv) { drv.lx -= dx * .007; drv.ly = clamp(drv.ly + dy * .005, -.2, .9); return; } const k = cam.fov / baseFov * help; me.yaw -= dx * .0064 * k; me.pitch = clamp(me.pitch - dy * .0056 * k, -1.35, 1.35); };
const stick = { id: null, x: 0, y: 0, bx: 0, by: 0 }; let lookId = null, wantJump = false;
// me.low: crouching. me.sl: sliding. me.vx, me.vz: speed you carry from a slide or a blast. me.sw: swimming. me.cr: how far down you are, 0 to 1
const calm = () => Object.assign(me, { low: false, sl: 0, vx: 0, vz: 0, sw: 0, cr: 0, apart: 0, tr: null, bus: null, ht: 1.72, blast: 0, run: 0, air: 1, sv: 0, eh: 0 });
const headRoom = () => { for (const q of near(me.x, me.z)) { const [a, b] = loc(q, me.x, me.z); if (q.k === 'tube' || Math.abs(a) > q.hx + .1 || Math.abs(b) > q.hz + .1 || q.y0 < me.y + .9 || q.y0 > me.y + 1.72 || inWell(q, a, b)) continue; return false; } return true; };
function duck() {
  if (!walking || drv || me.ch || me.dead || me.sw) return; if (me.sl > 0) return; if (me.low) { if (headRoom()) me.low = false; return hud(true); } me.low = true; const v = Math.hypot(me.mx || 0, me.mz || 0); if (v > 6.4) { if (me.on) goSlide(); else me.sl = -1; } hud(true);
}
function goSlide() { const v = Math.hypot(me.mx, me.mz) || 1, k = Math.max(12.2, Math.min(v * 1.12, 19)) / v; me.vx = me.mx * k; me.vz = me.mz * k; me.sl = .01; me.low = true; hiss('bandpass', 700, 260, .7, .22); hud(true); }
const onLadder = () => { for (const o of W.objs) { if (o.t !== 'ladder') continue; const [a, b] = toLocal(o, me.x, me.z); if (Math.abs(a) < .6 && b > -.4 && b < .95 && me.y > o.y - .7 && me.y < o.y + o.f + .25) return o; } return null; };
function stepWalk(dt) {
  if (me.dead || me.ej) return; if (drv) return stepDrive(dt); if (lift && lift.in && lift.to !== null) return;
  let mx = stick.x + (keys.d ? 1 : 0) - (keys.a ? 1 : 0), my = stick.y + (keys.s ? 1 : 0) - (keys.w ? 1 : 0); const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
  if (me.ch) { me.yaw -= mx * dt * 1.25; me.sway = lerp(me.sway || 0, -mx * .3, 1 - Math.exp(-dt * 3)); const f = 7.5 - my * 5; me.vy = lerp(me.vy, -5.2 - Math.max(0, -my) * 2.4, 1 - Math.exp(-dt * 3.4)); me.x = clamp(me.x - Math.sin(me.yaw) * f * dt, -HF + 4, HF - 4); me.z = clamp(me.z - Math.cos(me.yaw) * f * dt, -HF + 4, HF - 4); pushOut(me); me.y += me.vy * dt; const g = floorAt(me.x, me.z, me.y); if (me.y <= g + .05) { me.y = g; me.ch = false; me.on = true; me.vy = 0; me.top = g; startFly(null, .35); hud(true); } return; }
  if (me.bus) return; if (me.tr) return stepAboard(dt, mx, my); if (me.sw) return stepSwim(dt, mx, my, l);
  const aim = ads > .4, touch = stick.id !== null, push = touch ? l > .93 : !!keys.shift && my < -.3, was = me.fast; me.run = push && !aim && !firing && !me.low ? Math.min(1, me.run + dt / (touch ? .4 : .12)) : Math.max(0, me.run - dt * 6); me.fast = me.run > .6; if (was !== me.fast) hud(true);
  if (stick.id !== null && lookId === null && !aim && !firing) { me.yaw -= Math.sign(mx) * mx * mx * dt * 1.7; mx *= .35; me.pitch *= Math.exp(-dt * .5 * l); }
  const s = Math.sin(me.yaw), c = Math.cos(me.yaw);
  // a ladder: forward goes up, back goes down
  const ld = onLadder(); if (ld && (l > .2 || !me.on) && !(wantJump)) { const top = ld.y + ld.f, up = -my * (me.pitch < -.75 ? -1 : 1), fwd = Math.sin(me.yaw) * Math.sin(ld.r) + Math.cos(me.yaw) * Math.cos(ld.r); if (!(me.on && (fwd < .25 || up <= 0))) { me.vy = 0; me.vx = me.vz = 0; me.sl = 0; me.top = me.y; me.y += up * (keys.shift || touch && l > .93 ? 5.4 : 3.6) * dt; me.bob += Math.abs(up) * dt * 5; const S_ = Math.sin(ld.r), C_ = Math.cos(ld.r), [a, b] = toLocal(ld, me.x, me.z), k = 1 - Math.exp(-dt * 9), da = -a * k, db = (.52 - b) * k; me.x += da * C_ + db * S_; me.z += -da * S_ + db * C_; me.on = false; if (me.y > top - .02) { me.x -= S_ * 1.35; me.z -= C_ * 1.35; me.y = Math.max(top, floorAt(me.x, me.z, top + .4)); me.top = me.y; me.vy = 0; } const g = floorAt(me.x, me.z, me.y); if (up < 0 && me.y <= g) { me.y = g; me.on = true; } me.mx = me.mz = 0; crouchTo(dt); return; } }
  const sp = (me.sl > 0 ? 1.4 : me.low ? 2.7 : aim ? 2.7 : lerp(5.4, 8.9, me.run)) * (hAt(me.x, me.z) < -.5 && me.y < .3 ? .55 : 1), ix = (mx * c + my * s) * sp, iz = (-mx * s + my * c) * sp;
  // sliding: loses speed on the flat, gains it downhill
  if (me.sl > 0) { me.sl += dt; let v = Math.hypot(me.vx, me.vz); if (v > .1) { const dx = me.vx / v, dz = me.vz / v, h0 = floorAt(me.x, me.z, me.y), fall_ = clamp((h0 - floorAt(me.x + dx, me.z + dz, me.y)), -.6, .8), n = Math.max(0, v + (fall_ * 15 - 6.6 - v * .25) * dt); me.vx = dx * n; me.vz = dz * n; v = n; if (me.on && Math.random() < dt * 16) puff(new T.Vector3(me.x, me.y + .1, me.z), 1, 0xb9ad98, .7, .25, 1, .5); } if (v < 3.8 || me.sl > 6) { me.sl = 0; me.vx = me.vz = 0; if (headRoom()) me.low = false; hud(true); } }
  else { const k = Math.exp(-dt * (me.on ? 8 : .22)); me.vx *= k; me.vz *= k; }
  const tx = ix + me.vx, tz = iz + me.vz, sv = Math.hypot(tx, tz), n = Math.max(1, Math.ceil(sv * dt / .16)), ox = me.x, oz = me.z; me.mx = tx; me.mz = tz;
  for (let i = 0; i < n; i++) { const px = me.x, pz = me.z; me.x += tx * dt / n; me.z += tz * dt / n; pushOut(me); if (me.on && hAt(me.x, me.z) > me.y + STEP + .5) { me.x = px; me.z = pz; } if (me.on) { const q = floorAt(me.x, me.z, me.y); if (q > me.y) me.y = Math.min(q, me.y + .13 + (q - me.y) * .25); } }
  if (me.vx || me.vz) { const got = Math.hypot(me.x - ox, me.z - oz); if (got < sv * dt * .45) { me.vx *= .4; me.vz *= .4; } }
  me.x = clamp(me.x, -HF + 4, HF - 4); me.z = clamp(me.z, -HF + 4, HF - 4);
  let g = floorAt(me.x, me.z, me.y); jpFly(dt, ix, iz); if (me.on && wantJump) { if (me.low && me.sl <= 0) { if (headRoom()) me.low = false; } else { me.vy = 6.4; me.on = false; me.top = me.y; if (me.sl > 0) { me.sl = 0; me.vx *= .92; me.vz *= .92; me.low = false; } } hud(true); } wantJump = false;
  if (me.on) { if (g < me.y - .8) { me.on = false; me.vy = 0; me.top = me.y; } else me.y = lerp(me.y, g, 1 - Math.exp(-dt * 30)); }
  else { me.vy = Math.max(me.vy - 17 * dt, -46); me.top = Math.max(me.top, me.y); if (me.vy > 0) for (const q of near(me.x, me.z)) { const [a, b] = loc(q, me.x, me.z); if (q.k !== 'tube' && Math.abs(a) < q.hx && Math.abs(b) < q.hz && !inWell(q, a, b) && !(q.dm && holed(q, me.x, q.y0, me.z)) && q.y0 > me.y + me.ht - .32 && q.y0 < me.y + me.ht + .08 + me.vy * dt) me.vy = 0; } const k = Math.max(1, Math.ceil(-me.vy * dt / .4)); for (let i = 0; i < k && !me.on; i++) { me.y += me.vy * dt / k; g = floorAt(me.x, me.z, me.y); if (me.vy <= 0 && me.y <= g) { me.y = g; me.on = true; } } if (me.on) land_(); }
  if (hAt(me.x, me.z) < -1.35 && me.y < -.55 && floorAt(me.x, me.z, me.y) < -.85) { me.sw = 1; me.sv = Math.max(-6, me.vy * .4); me.low = false; me.sl = 0; me.air = 1; adsOn = false; firing = false; splash(me.x, me.z, me.vy < -6 ? 16 : 6); hud(true); if (!swam) { swam = 1; toast('You can swim. Look down and push forward to dive. Jump brings you up, or out onto a dock.'); } }
  const mv = Math.hypot(me.x - ox, me.z - oz); if (me.on && !(me.sl > 0)) me.bob += mv * 1.9; crouchTo(dt);
}
let swam = 0; const splash = (x, z, n) => { puff(new T.Vector3(x, .1, z), n, 0xe4f3f8, 2.4, .4, 1.6, .7); hiss('lowpass', 1400, 200, .3, .3); };
function land_() { const drop = me.top - me.y, vy = me.vy; me.vy = 0; if (drop > 2) { shake = Math.max(shake, Math.min(.6, drop * .04)); hiss('lowpass', 500, 90, .15, .3); } const safe = me.blast ? 24 : 7; me.blast = 0; if (drop > safe && hAt(me.x, me.z) > -1) hurtMe((drop - safe) * 6.5); if (me.sl < 0) { me.sl = 0; if (me.low && Math.hypot(me.mx, me.mz) > 5) goSlide(); } }
function crouchTo(dt) { me.cr = lerp(me.cr, me.low ? 1 : 0, 1 - Math.exp(-dt * 13)); me.ht = me.low ? 1.02 : headRoom() ? 1.72 : me.ht; me.eh = lerp(me.eh, me.sl > 0 ? 1.02 : me.low ? .72 : 0, 1 - Math.exp(-dt * 13)); }
// swimming: float at the surface, dive by looking down, come up for air
function stepSwim(dt, mx, my, l) {
  if (l > .93 && stick.id !== null && lookId === null) { me.yaw -= Math.sign(mx) * mx * mx * dt * 1.7; mx *= .35; } const TOP = -1.42 + Math.sin(U.time.value * 1.6) * .035, s = Math.sin(me.yaw), c = Math.cos(me.yaw), under = me.y < TOP - .25, dive = my < -.3 && (me.pitch < -.42 || under), sp = keys.shift || stick.id !== null && l > .93 ? 5.4 : 3.8, cp = dive ? Math.cos(me.pitch) : 1;
  let vy = dive ? Math.sin(me.pitch) * -my * sp : 0; if (keys[' ']) vy = 3.4; if (keys.c) vy = -3; if (wantJump) { wantJump = false; if (!under) { const x = me.x - s * 1.05, z = me.z - c * 1.05, f = floorAt(x, z, 1.5, null); if (f > -.75 && f < 2.1) { me.sw = 0; me.x = x; me.z = z; me.y = f; me.on = true; me.vy = 0; me.top = f; pushOut(me); splash(me.x, me.z, 5); return hud(true); } } else me.sv = 4.4; }
  if (!vy) vy = under ? 1.1 : (TOP - me.y) * 5; me.sv = lerp(me.sv, vy, 1 - Math.exp(-dt * 4)); const x0 = me.x, z0 = me.z; me.x += (mx * c + my * s * cp) * sp * dt; me.z += (-mx * s + my * c * cp) * sp * dt; pushOut(me); me.x = clamp(me.x, -HF + 4, HF - 4); me.z = clamp(me.z, -HF + 4, HF - 4); me.y += me.sv * dt; if (me.y > TOP) { me.y = lerp(me.y, TOP, 1 - Math.exp(-dt * 8)); if (me.sv > 0) me.sv = 0; }
  const b = hAt(me.x, me.z), f = floorAt(me.x, me.z, me.y); if (me.y < f) { me.y = f; if (me.sv < 0) me.sv = 0; } me.on = true; me.vy = 0; me.top = me.y; me.mx = me.mz = 0; me.vx = me.vz = 0; me.cr = 0; me.eh = lerp(me.eh, 0, .2); me.ht = 1.72;
  if (b > -1.2 && me.y > -1.7 || f > -1.2 && b < f - .1) { me.sw = 0; me.y = floorAt(me.x, me.z, me.y + .3); hud(true); return; } if (!under && l > .3 && Math.random() < dt * 7) puff(new T.Vector3(me.x - s * .5, .06, me.z - c * .5), 1, 0xe4f3f8, .6, .25, .9, .5);
  me.air = me.y + 1.6 < -.12 ? me.air - dt / 25 : Math.min(1, me.air + dt); if (me.air <= 0) { me.air = .05; hurtMe(12); }
}
const eye = () => { if (drv) return driveCam(); if (me.bus) return busCam(); if (me.ch) return chuteCam(); if (me.apart) return apartCam(); if (me.ej) return ejectCam(); const h = me.dead ? lerp(.35, 1.66, clamp((me.dead - 2.2) / .6, 0, 1)) : 1.66 - (me.eh || 0) + Math.sin(me.bob) * (.03 + .03 * (me.run || 0)) * (1 - ads * .8), P = me.pitch + recP, Y = me.yaw + recY; return { p: new T.Vector3(me.x, me.y + h, me.z), l: new T.Vector3(me.x - Math.sin(Y) * Math.cos(P) * 10, me.y + h + Math.sin(P) * 10, me.z - Math.cos(Y) * Math.cos(P) * 10) }; };
function dropIn(at) {
  if (walking || picking) return; if (!(at && at.t)) at = null; settleTransit(); const r = rayFrom(innerWidth / 2, innerHeight / 2), g = hitGround(r), h = hitObj(r); let x = g ? g.x : view.x, z = g ? g.z : view.z, yaw = view.yaw; if (!inWorld(x, z, 12)) { x = clamp(x, -HF + 40, HF - 40); z = clamp(z, -HF + 40, HF - 40); }
  const o = at || (h && !DEF[h.o.t].ride && !isAuto(h.o) && (!g || h.t < g.distanceTo(cam.position)) ? h.o : W.objs.find(q => !DEF[q.t].ride && !isAuto(q) && inObj(q, x, z, .4))); if (o) { const D = DEF[o.t], q = o.d / 2 + (D.home ? 5 : 7), dx = D.home ? -o.w * .16 : 0; x = o.x + Math.sin(o.r) * q + Math.cos(o.r) * dx; z = o.z + Math.cos(o.r) * q - Math.sin(o.r) * dx; yaw = o.r; }
  setMode(null); select(null); fightStep = false; wear.length = 0; walking = true; buildHits(); Object.assign(me, { x, z, yaw, pitch: 0, vy: 0, on: true, y: 999 }); const rd = nearRoad(x, z, RW + .2); me.y = hAt(x, z); updateNear(); me.y = floorAt(x, z, Math.max(hAt(x, z), rd ? rd.h : -9, 0) + .3); pushOut(me);
  calm(); me.inf = 0; Object.assign(me, { sx: me.x, sz: me.z, top: me.y, ch: false, dead: 0 }); takeOut(); if (match) { const b = objById(match.base); if (b && b !== o) { const q = b.d / 2 + 5; me.sx = b.x + Math.sin(b.r) * q; me.sz = b.z + Math.cos(b.r) * q; } } hp = 100; ads = 0; adsOn = false; recP = recY = 0; reloadAll(); drawGuns(); startFly(eye(), .95); layout(); if (match || at) return drawMatch(); if (TR.say) { toast(TR.say); TR.say = ''; return; } toast(hinted ? 'Tap Build to pop back up.' : 'Tap Aim to look down the sights. Play has matches, targets and enemies.'); hinted = 1;
}
let hinted = 0;
function popOut() { if (!walking) return; endPlay(); walking = false; firing = false; adsOn = false; ads = 0; cam.fov = baseFov; cam.updateProjectionMatrix(); clearNear(); wipe(); shots.length = 0; $('lift').hidden = true; clearMore(); refreshObjs(); if (fightStep) { saveSoon(); if (!match) toast('Undo puts back everything you shot.'); } stick.id = null; lookId = null; stick.x = stick.y = 0; Object.assign(view, { x: me.x, z: me.z, y: Math.max(me.y, 0), yaw: me.yaw, dist: 90, pitch: .62 }); startFly(camPose(), .85); layout(); drawMatch(); }
function startFly(to, T0) { const d = new T.Vector3(); cam.getWorldDirection(d); fly = { p: cam.position.clone(), l: cam.position.clone().addScaledVector(d, 60), t: 0, T: matchMedia('(prefers-reduced-motion:reduce)').matches ? .01 : T0 }; }

// grass around your feet
const tuft = (() => { const P = [], K = [], R = rng(2), a = new T.Color(0x5b8a38), b = new T.Color(0xa9cd68); for (let i = 0; i < 9; i++) { const x = (R() - .5) * .7, z = (R() - .5) * .7, h = .12 + R() * .2, t = R() * 6.28, w = .018, lx = (R() - .5) * .3, lz = (R() - .5) * .3; P.push(x - Math.sin(t) * w, 0, z - Math.cos(t) * w, x + Math.sin(t) * w, 0, z + Math.cos(t) * w, x + lx, h, z + lz); for (const c of [a, a, b]) K.push(c.r, c.g, c.b); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return g; })();
const GM = 2600, grass = new T.InstancedMesh(tuft, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), GM); grass.frustumCulled = false; grass.receiveShadow = true; grass.visible = false; scene.add(grass); let gx0 = 1e9, gz0 = 0, nearT = 0;
function updateGrass() { if (Math.hypot(me.x - gx0, me.z - gz0) < 3) return; gx0 = me.x; gz0 = me.z; let n = 0; const q = .92, R0 = 25, ci = Math.round(me.x / q), cj = Math.round(me.z / q), r = Math.ceil(R0 / q); for (let j = -r; j <= r && n < GM; j++) for (let i = -r; i <= r && n < GM; i++) { const a = ci + i, b = cj + j, h1 = hash2(a, b, 3), x = (a + h1) * q, z = (b + hash2(a, b, 4)) * q, d = Math.hypot(x - me.x, z - me.z); if (d > R0 || h1 < d / R0 * .5) continue; const y = hAt(x, z); if (y < 2.5 || y > 60 || biomeAt(x, z) || slopeAt(x, z) > .6 || nearRoad(x, z, 6.4)) continue; let ok = true; for (const s of near(x, z)) { const [u, v] = loc(s, x, z); if (Math.abs(u) < s.hx + .15 && Math.abs(v) < s.hz + .15) { ok = false; break; } } if (ok) grass.setMatrixAt(n++, M4(x, y - .03, z, .8 + h1 * .7, .7 + h1, .8 + h1 * .7, 0, h1 * 6.28)); } grass.count = n; grass.instanceMatrix.needsUpdate = true; }

// ---------- fingers
const ptr = new Map(); let act = null, ghost = null;
const lineG = new T.BufferGeometry(), line = new T.Mesh(lineG, new T.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: .8, depthTest: false, side: T.DoubleSide })); line.visible = false; line.frustumCulled = false; line.renderOrder = 6; scene.add(line);
const ringG = new T.RingGeometry(.965, 1, 64), ring = new T.LineLoop(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffffff, depthTest: false })); ring.visible = false; ring.frustumCulled = false; ring.renderOrder = 6; scene.add(ring);
function drawRing(x, z, r) { const p = []; for (let i = 0; i < 56; i++) { const a = i / 56 * 6.283, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; p.push(X, Math.max(hAt(X, Z), 0) + .5, Z); } ring.geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3)); ring.visible = true; }
function drawLine(pts) { const P = [], I = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * 5, nz = (b[0] - a[0]) / l * 5, y = Math.max(hAt(p[0], p[1]), 0) + 1.2; P.push(p[0] + nx, y, p[1] + nz, p[0] - nx, y, p[1] - nz); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); lineG.setAttribute('position', new T.Float32BufferAttribute(P, 3)); lineG.setIndex(I); line.visible = pts.length > 1; }
function cancelAct() { if (!act) return; if (act.k === 'land') { if (performance.now() - act.t < 260) { stroke = null; const s = past.pop(); if (s) restore(s); } else landEnd(); } if (act.k === 'move' && act.on) endMove(); if (act.k === 'erase') eraseEnd(act); line.visible = ring.visible = false; act = null; }
function endMove() { const o = W.objs.find(q => q.id === selId); if (!o) return; if (!o.l) { const n = { ...o, y: groundFor(o) }; W.objs[W.objs.indexOf(o)] = n; if (!DEF[o.t].blk && hAt(o.x, o.z) > -1.5) { settle(n, n.y, protect()); updateTerrain(n.x - 60, n.z - 60, n.x + 60, n.z + 60); } dropTrees((a, b) => inObj(n, a, b, 2)); updateTrees(); } refreshObjs(); drawSel(); saveSoon(); }
cv.addEventListener('pointerdown', e => { audio(); touchy = e.pointerType !== 'mouse';
  e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); try { cv.setPointerCapture(e.pointerId); } catch { }
  const p = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), b: e.button }; ptr.set(e.pointerId, p); if (fly) return;
  if (walking) { if (e.pointerType !== 'mouse' && p.x < innerWidth * .5 && stick.id === null) { stick.id = e.pointerId; stick.bx = clamp(p.x, 66, innerWidth - 66); stick.by = clamp(p.y, 66, innerHeight - 66); moveStick(p); } else if (lookId === null) lookId = e.pointerId; return; }
  if (ptr.size === 2) { cancelAct(); act = { k: 'two', g: gest() }; return; } if (ptr.size > 2) return;
  if (e.button === 2 || e.button === 1) { act = { k: 'orbit' }; return; }
  const r = rayFrom(p.x, p.y), g = hitGround(r);
  if (mode === 'land' && land === 'trail' && g) { act = { k: 'trail', a: [g.x, g.z], b: null }; return; }
  if (mode === 'land' && g) { landStart(g.x, g.z); act = { k: 'land', t: p.t, g }; drawRing(g.x, g.z, land === 'river' ? brush.r * .62 : brush.r); landAt(g.x, g.z, .02); return; }
  if (mode === 'erase' && g) { const h = hitObj(r), over = h && h.t < g.distanceTo(cam.position) + .01 ? h.o.id : 0; begin(); act = { k: 'erase', g, sx: p.x, sy: p.y }; eraseAt(g.x, g.z, over); eraseDraw(true); drawRing(g.x, g.z, eraser.r); return; }
  if (mode === 'city' && g) { act = { k: 'road', pts: [[g.x, g.z]], rail: city === 'rail' || city === 'stat' }; return; }
  if (selId) { const h = hitObj(r); if (h && h.o.id === selId && !isAuto(h.o)) { act = { k: 'move', o: h.o, g0: planeHit(r, h.o.y + h.l[1]), on: false }; return; } }
  act = { k: 'pan' };
});
function planeHit(r, y) { const t = (y - r.origin.y) / r.direction.y; return t > 0 && t < 3000 ? [r.origin.x + r.direction.x * t, r.origin.z + r.direction.z * t, y] : null; }
const gest = () => { const [a, b] = [...ptr.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, a: Math.atan2(b.y - a.y, b.x - a.x) }; };
function moveStick(p) { let x = (p.x - stick.bx) / 52, y = (p.y - stick.by) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; const s = $('stick').style; s.left = stick.bx - 60 + 'px'; s.top = stick.by - 60 + 'px'; s.bottom = 'auto'; $('nub').style.transform = `translate(${x * 33}px,${y * 33}px)`; }
addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (walking) { if (e.pointerId === stick.id) moveStick(p); else if (e.pointerId === lookId) turnHead(dx, dy); return; }
  if (!act || fly) return;
  if (act.k === 'two' && ptr.size >= 2) { const g = gest(), o = act.g; pan(g.x - o.x, g.y - o.y); zoom(o.d / g.d); let da = g.a - o.a; da = Math.atan2(Math.sin(da), Math.cos(da)); view.yaw += da; act.g = g; }
  else if (act.k === 'pan') { if (Math.hypot(p.x - p.sx, p.y - p.sy) > 7 || act.on) { if (!act.on) { act.on = 1; pan(p.x - p.sx, p.y - p.sy); } else pan(dx, dy); } }
  else if (act.k === 'erase') { const g = hitGround(rayFrom(p.x, p.y)); if (g) { const a = act.g, d = Math.hypot(g.x - a.x, g.z - a.z), n = Math.min(24, Math.ceil(d / Math.max(3, eraser.r * .6))); for (let i = 1; i <= n; i++) eraseAt(lerp(a.x, g.x, i / n), lerp(a.z, g.z, i / n), 0); act.g = g; drawRing(g.x, g.z, eraser.r); eraseDraw(); } }
  else if (act.k === 'orbit') orbit(dx, dy);
  else if (act.k === 'trail') { const g = hitGround(rayFrom(p.x, p.y)); if (g) { act.b = [g.x, g.z]; const a = act.a, n = Math.max(2, Math.ceil(Math.hypot(g.x - a[0], g.z - a[1]) / 6)); drawLine(Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], g.x, i / n), lerp(a[1], g.z, i / n)])); } }
  else if (act.k === 'road') { const g = hitGround(rayFrom(p.x, p.y)); if (g) { const l = act.pts[act.pts.length - 1]; if (Math.hypot(g.x - l[0], g.z - l[1]) > 3) { act.pts.push([g.x, g.z]); if (Math.hypot(p.x - p.sx, p.y - p.sy) > 12) { act.on = 1; const q = cleanPath(act.pts, !act.rail); if (q.length > 1) drawLine(q); } } } }
  else if (act.k === 'move' && act.g0) { if (!act.on && Math.hypot(p.x - p.sx, p.y - p.sy) < 8) return; const q = planeHit(rayFrom(p.x, p.y), act.g0[2]); if (!q) return; if (!act.on) { act.on = 1; begin(); } let x = act.o.x + q[0] - act.g0[0], z = act.o.z + q[1] - act.g0[1]; if (!inWorld(x, z, 10)) return; if (DEF[act.o.t].blk && !DEF[act.o.t].ride) { x = Math.round(x * 2) / 2; z = Math.round(z * 2) / 2; } const o = swap(selId, { x, z }); if (o && !o.l) swap(selId, { y: groundFor(o) }); refreshObjs(); }
});
function up(e) {
  const p = ptr.get(e.pointerId); if (!p) return; ptr.delete(e.pointerId);
  if (walking) { if (lift?.in && Math.hypot(p.x - p.sx, p.y - p.sy) < 10 && performance.now() - p.t < 450) pressAt(p.x, p.y); if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; const s = $('stick').style; s.left = s.top = s.bottom = ''; $('nub').style.transform = ''; } if (e.pointerId === lookId) lookId = null; return; }
  const a = act; if (!a) return; if (a.k === 'two') { if (ptr.size < 2) act = ptr.size ? { k: 'pan', on: 1 } : null; return; } act = null; line.visible = ring.visible = false;
  const still = Math.hypot(p.x - p.sx, p.y - p.sy) < 9;
  if (a.k === 'erase') eraseEnd(a); else if (a.k === 'land') landEnd();
  else if (a.k === 'trail') { if (!a.b || still || Math.hypot(a.b[0] - a.a[0], a.b[1] - a.a[1]) < 25) return toast('Drag from the bottom of a mountain to the top.'); begin(); const r = makeTrail(a.a[0], a.a[1], a.b[0], a.b[1]); if (!r) { undo(); future.pop(); btns(); return toast('No way through there. Start on dry land, clear of buildings.'); } updateTerrain(); updateTrees(); refreshObjs(); saveSoon(); toast(`Trail done, with ${r} ${r === 1 ? 'landing' : 'landings'}. Walk up it to try the view.`); }
  else if (a.k === 'road' && a.rail) { if (city === 'stat') addStation(p.x, p.y); else if (a.on && !still) drawTrack(a.pts); else toast('Drag to lay a track.'); }
  else if (a.k === 'road') { if (a.on && !still) { const q = cleanPath(a.pts); if (q.length < 5) return toast('Drag a little further for a road.'); begin(); const r = addRoad(a.pts); if (!r) { undo(); future.pop(); btns(); return; } autoConnect(r); const n = fillRoad(r, city, Math.random() * 1e6 | 0); afterCity(); if (city !== 'road' && !n) toast('No room for buildings there. The road is in.'); } else tapCity(p); }
  else if (a.k === 'move') { if (a.on) endMove(); else tap(p); } else if (a.k === 'pan' && !a.on) tap(p);
}
addEventListener('pointerup', up); addEventListener('pointercancel', up);
function tapCity(p) { const r = rayFrom(p.x, p.y), h = hitObj(r), g = hitGround(r); if (h && (!g || h.t < g.distanceTo(cam.position))) return select(h.o.id); if (!g) return; if (city === 'road') return toast('Drag to draw a road.'); if (g.y < .5) return toast('Tap on dry land for a block.'); begin(); const n = cityBlock(g.x, g.z, city, Math.random() * 1e6 | 0); if (!n) { undo(); future.pop(); btns(); return toast('Too steep or crowded for a block here.'); } afterCity(); }
function tap(p) {
  if (picking) { const r = rayFrom(p.x, p.y), h = hitObj(r), g = hitGround(r); return pickBase(h && !isAuto(h.o) && (!g || h.t < g.distanceTo(cam.position) + .01) ? h.o : null); }
  const r = rayFrom(p.x, p.y), h = hitObj(r), g = hitGround(r), over = h && (!g || h.t < g.distanceTo(cam.position) + .01);
  if (mode === 'build' && piece) { const D = DEF[piece];
    if (over && piece === 'catw' && roofY(h.o) !== null && h.o.t !== 'link') { const A = W.objs.find(q => q.id === linkA); if (!A || A.id === h.o.id) { linkA = h.o.id; return toast('Now tap the building to link it to.'); } linkA = 0; begin(); if (!linkRoofs(A, h.o)) { undo(); future.pop(); btns(); return; } refreshObjs(); saveSoon(); return; }
    if (over && piece === 'ladder' && !DEF[h.o.t].ride && !DEF[h.o.t].blk) return ladderOn(h);
    if (over) { if (!D.blk || D.ride && h.ax !== 1 || DEF[h.o.t].ride) return select(h.o.id); if (D.ride) { const o = h.o, ry = roofY(o); const c = Math.cos(o.r), s = Math.sin(o.r); return placeAt(o.x + h.l[0] * c + h.l[2] * s, o.z - h.l[0] * s + h.l[2] * c, ry ?? o.y + h.top, { r: o.r }); } const o = h.o, w = stamp?.w ?? D.w, d = stamp?.d ?? D.d, f = stamp?.f ?? D.f, c = Math.cos(o.r), s = Math.sin(o.r); let [a, , b] = h.l, y; const sn = (v, m) => Math.abs(v) < m * .3 ? 0 : v; if (h.ax === 1) { y = o.y + h.top; a = sn(a, o.w); b = sn(b, o.d); } else { y = o.y; if (h.ax === 0) { a = h.sg * -0 + (h.l[0] > 0 ? 1 : -1) * (o.w / 2 + w / 2); b = sn(b, o.d); } else { b = (h.l[2] > 0 ? 1 : -1) * (o.d / 2 + d / 2); a = sn(a, o.w); } } return placeAt(o.x + a * c + b * s, o.z - a * s + b * c, y, { r: o.r }); }
    if (g) return placeAt(g.x, g.z); return; }
  select(over ? h.o.id : null);
}
cv.addEventListener('wheel', e => { e.preventDefault(); if (!walking) zoom(Math.exp(e.deltaY * .0012)); }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
for (const n of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (!e.target.closest?.('.scroll,.sw,#edit,#menu')) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase(); if (k === 'tab') { e.preventDefault(); walking ? popOut() : dropIn(); } else if (k === ' ' && walking) { e.preventDefault(); if (!e.repeat) wantJump = true; keys[' '] = 1; } else if ((e.metaKey || e.ctrlKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else keys[{ arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' }[k] || k] = 1; if (k === 'c' && walking && !e.repeat) duck(); if (e.code === 'ShiftRight' && walking && !e.repeat) breakApart(); });
addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys[{ arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' }[k] || k] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
{ const s = $('spin'); let l = null; s.addEventListener('pointerdown', e => { l = [e.clientX, e.clientY]; s.setPointerCapture(e.pointerId); }); s.addEventListener('pointermove', e => { if (l) { orbit(e.clientX - l[0], e.clientY - l[1]); l = [e.clientX, e.clientY]; } }); for (const n of ['pointerup', 'pointercancel']) s.addEventListener(n, () => l = null); }
$('zi').onclick = () => zoomTo(.68); $('zo').onclick = () => zoomTo(1.47); let zt = null; const zoomTo = f => zt = clamp((zt || view.dist) * f, 16, 1000);

// ---------- panels
const thumbs = {};
const press = (el, on) => el.setAttribute('aria-pressed', !!on);
function layout() { for (const i of ['dock', 'cam', 'walk', 'undo', 'redo', 'menuB', 'tod']) $(i).toggleAttribute('hidden', walking); for (const i of ['back', 'stick']) $(i).toggleAttribute('hidden', !walking); hud(true); grass.visible = walking; gx0 = 1e9; shadowDirty = true; }
function setMode(m) { mode = m; if (m !== 'build') { piece = null; stamp = null; } if (m === 'land' || m === 'city' || m === 'erase') select(null); ring.material.color.setHex(m === 'erase' ? 0xff3b2f : 0xffffff); document.querySelectorAll('#tabs button').forEach(b => press(b, b.dataset.m === m)); $('shelf').hidden = !m; if (m) drawShelf(); }
function drawShelf() {
  const list = mode === 'erase' ? ERASE.map(a => ['e_' + a[0], a[1], eraser.k === a[0]]) : mode === 'land' ? LAND.map(a => [a[0], a[1], land === a[0]]) : mode === 'city' ? STYLES.map(a => [a[0], a[1], city === a[0]]) : Object.entries(DEF).filter(([, d]) => d.g === group).map(([k, d]) => [k, d.n, piece === k]);
  $('tools').innerHTML = list.map(([k, n, on]) => `<button class="tool" data-k="${k}" aria-pressed="${!!on}"><img alt="" draggable="false" src="${thumbs[k] || ''}">${n}</button>`).join('');
  $('hint').textContent = mode === 'erase' ? ERASE.find(a => a[0] === eraser.k)[2] : mode === 'land' ? LAND.find(a => a[0] === land)[2] : mode === 'city' ? STYLES.find(a => a[0] === city)[2] : stamp ? 'Tap anywhere to stamp a copy.' : piece === 'ladder' ? 'Tap a wall and it reaches the roof. Or tap the ground.' : piece === 'pow' ? 'Tap the ground or a roof. Grab it for ten seconds of infinite ammo.' : piece === 'catw' ? 'Tap one flat roof, then another, to join them. Or tap the ground.' : piece ? (DEF[piece].blk ? 'Tap the ground to place it. Tap a block to stack or join.' : 'Tap the ground to place it. Tap a building to change it.') : 'Pick something, then tap the ground.';
  if (window.PCX) $('hint').textContent = PCX.say($('hint').textContent); $('sizes').innerHTML = mode === 'erase' ? [['Small', 9], ['Medium', 20], ['Large', 42]].map(([n, r]) => `<button class="pill" data-r="${r}" aria-pressed="${eraser.r === r}">${n}</button>`).join('') : mode === 'land' ? [['Small', 22], ['Medium', 46], ['Large', 90]].map(([n, r]) => `<button class="pill" data-r="${r}" aria-pressed="${brush.r === r}">${n}</button>`).join('') : mode === 'build' ? ['Homes', 'City', 'Structures', 'Vehicles', 'Kaleb', 'Landmarks', 'Outdoors', 'Blocks'].map(n => `<button class="pill" data-g="${n}" aria-pressed="${group === n}">${n}</button>`).join('') : ''; $('sizes').hidden = mode === 'city'; $('sizes').className = mode === 'build' ? 'sizes scroll' : 'sizes';
}
let group = 'Homes';
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) { select(null); setMode(mode === b.dataset.m ? null : b.dataset.m); } };
$('tools').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k, s = $('tools').scrollLeft; if (mode === 'erase') eraser.k = k.slice(2); else if (mode === 'land') land = k; else if (mode === 'city') city = k; else { stamp = null; piece = piece === k ? null : k; select(null); } drawShelf(); $('tools').scrollLeft = s; };
$('sizes').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.r) { if (mode === 'erase') eraser.r = +b.dataset.r; else brush.r = +b.dataset.r; } else { group = b.dataset.g; piece = null; stamp = null; } const s = $('sizes').scrollLeft; drawShelf(); $('sizes').scrollLeft = s; if (b.dataset.g) $('tools').scrollLeft = 0; };
$('undo').onclick = undo; $('redo').onclick = redo; $('walk').onclick = () => { $('prac').hidden = true; dropIn(); }; $('back').onclick = popOut; $('jump').addEventListener('pointerdown', e => { e.preventDefault(); wantJump = true; }); $('duck').addEventListener('pointerdown', e => { e.preventDefault(); audio(); duck(); });
$('tod').onclick = () => { if (window.NET?.guest) return toast('The host sets the time of day.'); setTime((tod + 1) % 4); toast(STAGE[day | 0] + '.'); saveSoon(); };

const box = new T.LineSegments(new T.EdgesGeometry(up5(new T.BoxGeometry(1, 1, 1))), new T.LineBasicMaterial({ color: 0xffd21f })); box.visible = false; box.frustumCulled = false; scene.add(box);
let editing = false;
function select(id) { selId = id || 0; editing = false; drawSel(); }
function drawSel() { const o = W.objs.find(q => q.id === selId); $('sel').hidden = !o; box.visible = !!o; $('shelf').hidden = !!o || !mode; if (!o) { $('cam').hidden = walking; $('aim').toggleAttribute('hidden', false); return; } const top = partsOf(o).top; box.position.set(o.x, o.y, o.z); box.rotation.y = o.r; box.scale.set(o.w + .6, top + .3, o.d + .6); $('selN').textContent = DEF[o.t].n; $('bEdit').textContent = editing ? 'Done' : 'Edit'; for (const i of ['bEdit', 'bTurn', 'bCopy']) $(i).hidden = isAuto(o); $('edit').hidden = !editing; $('cam').hidden = editing || walking; $('aim').toggleAttribute('hidden', editing); if (editing) drawEdit(o); }
const MATS = [[0, 'Plaster'], [1, 'Brick'], [2, 'Siding'], [3, 'Concrete'], [5, 'Wood'], [10, 'Stone'], [6, 'Grass'], [8, 'Light']], WINS = [[1, 'Windows'], [3, 'Strips'], [2, 'All glass']], RTS = [['gable', 'Gable'], ['hip', 'Hip'], ['steep', 'Steep'], ['flat', 'Flat']];
function drawEdit(o) {
  const D = DEF[o.t], fl = !D.fixed && !D.blk, e = $('edit'), sc = e.scrollTop, sw = e.querySelectorAll('.sw'), sl = [...sw].map(q => q.scrollLeft);
  const st = (k, n, v) => `<div class="f"><span>${n}</span><div class="step"><button data-s="${k}" data-d="-1" aria-label="${n} down">−</button><span>${v}</span><button data-s="${k}" data-d="1" aria-label="${n} up">+</button></div></div>`, m = v => (Math.round(v * 10) / 10) + ' m', cs = (k, n, L) => `<div class="f"><span>${n}</span><div class="sw">${L.map(c => `<button data-c="${k}" data-v="${c}" style="background:#${c.toString(16).padStart(6, '0')}" aria-label="${n} colour" aria-pressed="${o[k] === c}"></button>`).join('')}</div></div>`, ch = (k, n, L, df = 0) => `<div class="f"><span>${n}</span><div class="sw">${L.map(([v, t]) => `<button class="pill" data-c="${k}" data-v="${v}" aria-pressed="${(o[k] ?? df) === v}">${t}</button>`).join('')}</div></div>`;
  if (D.ride) { e.innerHTML = (D.ride === 'car' ? ch('ty', 'Body', SHAPE.map((q, i) => [i, q.n[0].toUpperCase() + q.n.slice(1)]).filter(q => q[0] !== 5 && q[0] !== 7)) : '') + cs('c', 'Color', [...new Set([TEAM.a, TEAM.b, 0xc4342a, 0xf28a1e, 0xffd21f, 0x1f8a4c, 0x12a5a0, 0x6a3fa0, 0x15191d, 0x8f9498, 0xf4f1e8])]) + st('r', 'Angle', Math.round(((o.r * 57.2958) % 360 + 360) % 360) + '°'); return; }
  e.innerHTML = (o.dm?.length ? '<button class="act pri" data-fix="1">Repair damage</button>' : '') + st('f', fl ? 'Floors' : 'Height', fl ? o.f : m(o.f)) + st('w', 'Width', m(o.w)) + st('d', 'Depth', m(o.d)) + cs('c', 'Color', WALLS.concat(o.ws === 2 ? [0x6f93a8, 0x4f6f94, 0x5f8a8c] : [])) + (D.home || D.fixed || o.t === 'roof' ? cs('rc', o.t === 'roof' ? 'Ends' : 'Accent', ROOFS) : '') + (D.home ? ch('rt', 'Roof', RTS) + ch('ws', 'Windows', [[4, 'Classic'], [5, 'Big']]) + ch('m', 'Walls', MATS.slice(0, 6)) + `<div class="f"><span>Rooms</span><div class="sw"><button class="pill" data-room="1">Rearrange</button></div></div>` : '') + (D.home ? ch('pat', 'Patio', [[1, 'On'], [0, 'Off']], 1) : '') + (D.make === blockParts ? ch('led', 'Ledges', [[1, 'On'], [0, 'Off']], 1) : '') + (D.make === blockParts || D.make === shopParts ? ch('scf', 'Scaffold', [[1, 'On'], [0, 'Off']], o.s % 4 === 0 && (o.t === 'shop' || o.f <= 12) ? 1 : 0) : '') + (D.make === blockParts || D.make === shopParts ? ch('ws', 'Windows', WINS) + ch('m', 'Walls', MATS.slice(0, 6)) : '') + (D.blk ? ch('m', 'Made of', o.t === 'roof' ? [[4, 'Tiles'], ...MATS] : MATS) + (['block', 'wall', 'col'].includes(o.t) ? ch('ws', 'Windows', [[0, 'None'], ...WINS]) : '') : '') + st('y', 'Lift', m(o.y - Math.max(hAt(o.x, o.z), 0))) + st('r', 'Angle', Math.round(((o.r * 57.2958) % 360 + 360) % 360) + '°');
  e.scrollTop = sc; e.querySelectorAll('.sw').forEach((q, i) => q.scrollLeft = sl[i] || 0);
}
function change(ch, ground) { begin(); let o = swap(selId, ch); if (!o) return; if (ground && !o.l && !DEF[o.t].blk) { settle(o, o.y, protect()); updateTerrain(o.x - 60, o.z - 60, o.x + 60, o.z + 60); dropTrees((a, b) => inObj(o, a, b, 1.5)); updateTrees(); } refreshObjs(); drawSel(); saveSoon(); }
$('edit').onclick = e => { const b = e.target.closest('button'), o = W.objs.find(q => q.id === selId); if (!b || !o) return; const D = DEF[o.t], fl = !D.fixed && !D.blk;
  if (b.dataset.fix) return change({ dm: undefined, hit: 0 }); if (b.dataset.room) return change({ s: o.s + 1 }); if (b.dataset.c) { const k = b.dataset.c; return change({ [k]: k === 'rt' ? b.dataset.v : +b.dataset.v }); }
  const k = b.dataset.s, s = +b.dataset.d; if (!k) return; if (k === 'r') return change({ r: o.r + s * Math.PI / 12 }, 1); if (k === 'y') return change({ y: Math.round((o.y + s) * 100) / 100, l: 1 });
  if (k === 'f') return change({ f: fl ? clamp(o.f + s * (o.f >= 14 ? 2 : 1), 1, D.home ? 5 : 90) : Math.max(.5, Math.round((o.f + s * (o.f >= 20 ? 4 : o.f > 3 ? 1 : .5)) * 10) / 10) });
  const v = o[k], q = v >= 20 ? 2 : v > 2 ? 1 : .5, lo = D.home ? (k === 'w' ? 8 : 6) : fl ? 7 : .5; change({ [k]: clamp(Math.round((v + s * q) * 10) / 10, lo, 160) }, 1); };
$('bEdit').onclick = () => { editing = !editing; const o = W.objs.find(q => q.id === selId); if (editing && o) { view.x = o.x; view.z = o.z; zt = clamp(Math.max(o.w, o.d, partsOf(o).top) * 2.6, 30, 420); } drawSel(); }; $('bTurn').onclick = () => { const o = W.objs.find(q => q.id === selId); if (o) change({ r: o.r + Math.PI / 4 }, 1); };
$('bDel').onclick = () => { begin(); banAuto(W.objs.find(o => o.id === selId)); W.objs = W.objs.filter(o => o.id !== selId); select(null); refreshObjs(); saveSoon(); };
$('bCopy').onclick = () => { const o = W.objs.find(q => q.id === selId); if (!o) return; const c = { ...o, dm: undefined, hit: 0 }; select(null); setMode('build'); group = DEF[c.t].g; piece = c.t; stamp = c; drawShelf(); };

// ---------- saving on this device
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem(k); } catch { } } };
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, unb = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
function pack() { const h = new Int16Array(W.H.length); for (let i = 0; i < h.length; i++) h[i] = Math.round(W.H[i] * 100); const rle = []; for (let i = 0; i < W.B.length;) { let n = 1; while (n < 255 && W.B[i + n] === W.B[i]) n++; rle.push(n, W.B[i]); i += n; } return { v: 1, name: W.name, tod, day: +day.toFixed(3), view: { ...view }, H: b64(new Uint8Array(h.buffer)), B: b64(Uint8Array.from(rle)), objs: W.objs.map(({ id, ...o }) => ({ ...o, x: +o.x.toFixed(2), y: +o.y.toFixed(2), z: +o.z.toFixed(2), r: +o.r.toFixed(3) })), trees: W.trees, roads: W.roads.map(r => r.p), noT: W.noT, trk: W.trk, cut: W.cut, rb: rbPack() }; }
function unpack(d) { const h = new Int16Array(unb(d.H).buffer), H = new Float32Array(NV * NV), B = new Uint8Array(NV * NV), r = unb(d.B); for (let i = 0; i < H.length; i++) H[i] = h[i] / 100; for (let i = 0, k = 0; i < r.length; i += 2) for (let n = 0; n < r[i]; n++) B[k++] = r[i + 1]; Object.assign(W, { name: d.name, H, B, objs: d.objs.filter(o => DEF[o.t]).map(o => ({ ...o, id: uid++ })), trees: d.trees, roads: d.roads.map(p => ({ p })), noT: d.noT, trk: d.trk, cut: d.cut }); rbLoad(d.rb); Object.assign(view, d.view); setDay(d.day ?? MID[d.tod || 0], 1); }
const packNow = () => { if (!match || match.net) return pack(); const k = snap(); Object.assign(W, mended()); const p = pack(); Object.assign(W, k); return p; };
const index = () => { try { return JSON.parse(store.get('gw:index')) || []; } catch { return []; } }; let saveT, warned;
function saveNow() { clearTimeout(saveT); saveT = null; if (window.NET?.guest || TB.on) return; W.id ??= 'w' + Date.now().toString(36); const ok = store.set('gw:w:' + W.id, JSON.stringify(packNow())); if (!ok) { if (!warned) toast('This phone is not letting the world save.'); warned = 1; return; } const l = index().filter(w => w.id !== W.id); l.unshift({ id: W.id, name: W.name, t: Date.now() }); store.set('gw:index', JSON.stringify(l)); store.set('gw:last', W.id); }
function saveSoon() { if (!booted) return; clearTimeout(saveT); saveT = setTimeout(saveNow, 1500); } addEventListener('pagehide', () => saveT && saveNow()); document.addEventListener('visibilitychange', () => { if (document.hidden && saveT) saveNow(); });
let booted = false, fresh1 = false;
function clean() { match = picking = null; flagG.visible = false; drawMatch(); past = []; future = []; btns(); select(null); setMode(null); refreshAll(); view.y = Math.max(hAt(view.x, view.z), 0); }
function newWorld(kind) { if (saveT) saveNow(); rbClear(); if (kind === 'kaleb') { Object.assign(W, { noT: null, trk: null, cut: null }); sample(); Object.assign(view, HOME); setTime(0, 1); clean(); saveNow(); return; } const seed = Math.random() * 9000 | 0, n = STARTS.find(s => s[0] === kind)[1], g = generate(kind, seed); Object.assign(W, { id: null, name: n + ' ' + (index().filter(w => w.name.startsWith(n)).length + 1), H: g.H, B: g.B, objs: [], roads: [], trees: [], noT: null, trk: null, cut: null }); rehashRoads(); W.trees = scatterTrees(kind, seed, kind === 'plains' ? 250 : kind === 'desert' ? 260 : 1100); Object.assign(view, { x: 0, z: 40, dist: 520, yaw: .4, pitch: .6 }); clean(); saveNow(); }
const HOME = { x: 18, z: 62, dist: 470, yaw: .3, pitch: .36 };
function sample() {
  const g = generate('island', 412); Object.assign(W, { id: null, name: 'Kaleb City', H: g.H, B: g.B, objs: [], roads: [], trees: [] }); rehashRoads(); W.trees = scatterTrees('island', 412, 1500); piece = null;
  // a calm shelf for the town, then a river, then three neighbourhoods and a few landmarks
  brush.r = 90; land = 'flat'; stroke = { H0: W.H.slice(), M: protect(), h: 7 }; for (const [x, z] of [[-150, 130], [-70, 150], [20, 140], [100, 150], [-110, 70], [60, 70], [-30, 80], [130, 90]]) for (let k = 0; k < 8; k++) landQuiet(x, z, .1);
  land = 'river'; brush.r = 46; stroke = { H0: W.H.slice(), M: protect(true) }; let rv = []; for (let i = 0; i <= 60; i++) { const t = i / 60; rv.push([lerp(-60, 60, t) + Math.sin(t * 7) * 34, lerp(-60, 430, t)]); } for (const [x, z] of rv) landQuiet(x, z, .1);
  stroke = null; W.trees = W.trees.filter(t => hAt(t[0], t[1]) > 1); const main = addRoad([[-260, 118], [250, 118]], false); updateRoads(); cityBlock(-120, 157, 'down', 21); updateRoads(); cityBlock(-200, 157, 'down', 27); updateRoads(); cityBlock(135, 157, 'suburb', 33); updateRoads(); cityBlock(200, 157, 'suburb', 35); updateRoads();
  const r = addRoad([[-120, 80], [-120, 20], [-90, -10]], true); autoConnect(r); fillRoad(r, 'town', 5); const r2 = addRoad([[135, 100], [150, 60], [190, 20], [200, -20]], true); autoConnect(r2); fillRoad(r2, 'suburb', 9); fillRoad(main, 'town', 12);
  const put = (t, x, z, r, ex = {}) => { const o = newObj(t, x, 0, z, r, { s: 1, ...ex }); o.y = Math.max(hAt(x, z), 1); settle(o, o.y); W.objs = W.objs.filter(q => Math.hypot(q.x - x, q.z - z) > (q.w + o.w) / 2 || q.t === 'link'); W.objs.push(o); W.trees = W.trees.filter(k => !inObj(o, k[0], k[1], 6)); };
  put('letters', 70, -70, .12, { w: 82, d: 14, f: 32 }); put('water', 40, 170, 0); put('board', 40, 101, -.25); put('watch', -30, 60, 0, {}); shave(); for (const [k, r, c] of [['rheli', .5], ['rfj', 1.571, 0x9aa6b0], ['rtank', .36], ['rtruck', 1.571], ['rmoto', 1.2, 0x2b2f33], ['rcar', 1.571]]) { let x, z, ok = 0; const J = k === 'rfj'; for (let i = 0; i < 160; i++) { const h = k === 'rheli' || J; x = 70 + (i >> 1) * (i & 1 ? 2 : -2) * .9; z = h ? 88 : 109.5; if (Math.abs(x) < 240 && hAt(x, z) > 3 && slopeAt(x, z) < .25 && !W.objs.some(q => inObj(q, x, z, J ? 11 : h ? 6 : 3.4) || !h && inObj(q, x + 8, z, 2.5)) && !nearRoad(x, z, h ? 13 : 7.4)) { ok = 1; break; } } if (J && !ok) continue; const o = newObj(k, x, 0, z, r, { c: c ?? TEAM.a }); o.y = hAt(x, z); { W.objs.push(o); W.trees = W.trees.filter(t => !inObj(o, t[0], t[1], 5)); } } { let b = null; for (const [x, z] of rv) if (hAt(x, z) < -1.4 && !nearRoad(x, z, 14) && (!b || Math.hypot(x - 30, z - 100) < Math.hypot(b[0] - 30, b[1] - 100))) b = [x, z]; if (b) W.objs.push(newObj('rboat', b[0], 0, b[1], .2, {})); } extras(rv); brush.r = 46; land = 'mountain'; stroke = null;
}
const _ut = { on: true }; function landQuiet(x, z, dt) { const u = updateTerrain; quiet = true; landAt(x, z, dt); quiet = false; }
let quiet = false; { const f = updateTerrain; updateTerrain = function (...a) { if (!quiet) f(...a); }; }
$('menuB').onclick = () => { if (saveT) saveNow(); $('menu').hidden = false; $('wname').value = W.name; const n = W.objs.length, pc = [built, detail].reduce((n, s) => n + s.group.children.reduce((a, m) => a + m.count, 0), 0), ld = pc + W.trees.length * 1.5; $('stats').textContent = `${n} buildings, ${W.roads.length} roads, ${W.trees.length} trees. Load on this phone: ${ld < 9000 ? 'light' : ld < 22000 ? 'medium' : 'heavy'}.`; drawWorlds(); };
$('close').onclick = () => { $('menu').hidden = true; }; $('wname').oninput = e => { W.name = e.target.value || 'Untitled'; saveSoon(); };
function drawWorlds() { const box = $('worlds'); box.textContent = ''; const L = index(); if (!L.length) { const p = document.createElement('p'); p.textContent = 'Worlds save by themselves as you build.'; box.append(p); } for (const w of L) { const d = document.createElement('div'), b = document.createElement('b'); d.className = 'wrow'; b.textContent = w.name; const o = document.createElement('button'), x = document.createElement('button'); o.className = 'act'; x.className = 'act del'; o.textContent = w.id === W.id ? 'Open now' : 'Open'; o.disabled = w.id === W.id; x.textContent = 'Delete'; o.onclick = () => { if (load(w.id)) $('menu').hidden = true; }; x.onclick = () => { if (x.dataset.sure) { store.del('gw:w:' + w.id); store.set('gw:index', JSON.stringify(index().filter(q => q.id !== w.id))); if (w.id === W.id) W.id = null; drawWorlds(); } else { x.dataset.sure = 1; x.textContent = 'Sure?'; setTimeout(() => { if (x.isConnected) { delete x.dataset.sure; x.textContent = 'Delete'; } }, 2500); } }; d.append(b, o, x); box.append(d); } }
function load(id) { try { const d = JSON.parse(store.get('gw:w:' + id)); if (!d) throw 0; if (saveT) saveNow(); unpack(d); W.id = id; store.set('gw:last', id); clean(); return true; } catch { toast('That world could not be opened.'); return false; } }
$('starts').innerHTML = STARTS.map(([k, n]) => `<button data-k="${k}"><img alt="">${n}</button>`).join(''); $('starts').onclick = e => { const b = e.target.closest('button'); if (b) { newWorld(b.dataset.k); $('menu').hidden = true; } };

// ---------- little pictures for the shelves
function makeThumbs() {
  const w = 160, h = 125, sc = new T.Scene(), c = new T.PerspectiveCamera(30, w / h, .5, 3000), set = new PartSet(), l = new T.DirectionalLight(0xfff4e2, 3), a = document.createElement('canvas'), g = a.getContext('2d'); a.width = w; a.height = h; l.position.set(4, 6, 5); sc.add(set.group, l, new T.HemisphereLight(0xcfe3ff, 0x9a927a, 1.7)); sc.background = new T.Color(0xcfe0ee);
  R3.setPixelRatio(1); R3.setSize(w, h, false); cam.aspect = w / h; const sh = R3.shadowMap.enabled; R3.shadowMap.enabled = false;
  const shot = (k, s, cm) => { R3.render(s, cm); g.drawImage(cv, 0, 0, w, h); thumbs[k] = a.toDataURL('image/jpeg', .82); };
  for (const k in DEF) { const D = DEF[k], o = newObj(k, 0, 0, 0, 0, { s: 1, l: 1 }), P = partsOf(o).filter(p => p.m[13] > -3.5); set.fill(P); if (D.ride) { if (set.v) sc.remove(set.v); set.v = new T.Group(); const mk = (g, y, z, x = 0, c = D.c) => { const m = new T.InstancedMesh(g, shinyMat, 1); m.setMatrixAt(0, M4(x, y, z)); m.setColorAt(0, new T.Color(c)); set.v.add(m); }; mk(RIDE[D.ride].geo, 0, 0); if (D.ride === 'heli') { mk(rotorGeo, 3.2, -.2, 0, 0xffffff); mk(tailGeo, 2.45, -5.55, .16, 0xffffff); } sc.add(set.v); } else if (set.v) { sc.remove(set.v); set.v = null; } const top = P.top || partsOf(o).top, r = Math.max(Math.hypot(D.w, D.d) * .5, top * .55), dist = r / Math.tan(.262) * 1.12; c.position.set(dist * .58, top * .45 + dist * .34, dist * .74); c.lookAt(0, top * .46, 0); shot(k, sc, c); }
  { const pt = []; for (let i = 0; i < 9; i++) pt.push(Math.sin(i * .5) * 3, 6, (i - 4) * 4, i % 4 === 2 ? 1 : 0, 6); set.fill(partsOf(newObj('track', 0, 0, 0, 0, { s: 1, l: 1, pt }))); c.position.set(24, 17, 22); c.lookAt(0, 4, 0); shot('rail', sc, c); thumbs.stat = thumbs.sta; }
  // land and city pictures come from tiny worlds
  const keep = snap(), v0 = { ...view }; R3.shadowMap.enabled = sh; R3.shadowMap.needsUpdate = true;
  const look = (k, x, z, d, yaw, pitch) => { Object.assign(view, { x, z, y: Math.max(hAt(x, z), 0), dist: d, yaw, pitch }); refreshAll(); const p = camPose(); cam.position.copy(p.p); cam.lookAt(p.l); cam.near = 1; cam.updateProjectionMatrix(); sortTrees(x, z, 60, 420); aimSun(x, view.y, z, Math.min(300, d)); R3.shadowMap.needsUpdate = true; sky.position.copy(cam.position); shot(k, scene, cam); };
  for (const [k] of STARTS) { if (k === 'kaleb') { sample(); look('s_' + k, 20, 40, 430, .3, .4); continue; } const q = generate(k, 412); Object.assign(W, { H: q.H, B: q.B, objs: [], roads: [], trees: [] }); rehashRoads(); W.trees = scatterTrees(k, 412, 700); look('s_' + k, 0, 0, 820, .5, .5); }
  const flat = h => { const H = new Float32Array(NV * NV).fill(h); Object.assign(W, { H, B: new Uint8Array(NV * NV), objs: [], roads: [], trees: [] }); rehashRoads(); }, br = brush.r, l0 = land;
  const paint = (t, h, pts, r, n = 1, seed) => { flat(h); if (seed) seed(); land = t; brush.r = r; stroke = { H0: W.H.slice(), M: new Float32Array(NV * NV).fill(1), h: 3 }; for (const [x, z] of pts) for (let i = 0; i < n; i++) landQuiet(x, z, .1); };
  const LN = Array.from({ length: 24 }, (_, i) => [Math.sin(i * .5) * 22, i * 9 - 105]);
  paint('mountain', 3, [[0, 0], [40, 20]], 60, 9); look('mountain', 0, 0, 170, .5, .35); makeTrail(-52, 52, 4, -2); refreshAll(); look('trail', -10, 12, 120, .2, .5); paint('hills', 3, [[0, 0], [45, 30], [-40, 20]], 40, 9); look('hills', 0, 0, 130, .5, .4); paint('river', 4, LN, 34); look('river', 0, 0, 130, .35, .6);
  paint('beach', 5, [[0, 0], [30, -30], [-30, 30], [60, -60], [-60, 60]], 32, 6, () => { for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) W.H[j * NV + i] = clamp(5 - (i + j - N) * .45, -10, 6); }); look('beach', 0, 0, 110, .3, .5);
  paint('forest', 3, [[0, 0], [20, 10], [-20, -8], [-12, 16]], 30, 2); look('forest', 0, 0, 78, .5, .4); paint('flat', 9, [[0, 0]], 40, 12, () => { for (let k = 0; k < W.H.length; k++) W.H[k] = 4 + 26 * fbm((k % NV) * .09, (k / NV | 0) * .09, 4, 3); }); look('flat', 0, 0, 130, .5, .5);
  paint('lower', 14, [[0, 0]], 38, 7); look('lower', 0, 0, 120, .5, .6); paint('snow', 4, [[0, 0], [20, 5]], 44, 2, () => { for (let k = 0; k < W.H.length; k++) W.H[k] = 4 + 14 * fbm((k % NV) * .07, (k / NV | 0) * .07, 4, 3); }); look('snow', 0, 0, 120, .5, .5);
  paint('desert', 4, [[0, 0], [20, 5]], 44, 2, () => { for (let k = 0; k < W.H.length; k++) W.H[k] = 6 + 14 * fbm((k % NV) * .07, (k / NV | 0) * .07, 4, 3); }); look('desert', 0, 0, 120, .5, .5); flat(4); look('grass', 0, 0, 60, .5, .5);
  flat(4); stroke = null; W.trees = Array.from({ length: 40 }, (_, i) => [hash2(i, 1, 1) * 90 - 45, hash2(i, 2, 1) * 60 - 60, .8, i % 2, i]); for (let i = 0; i < 9; i++) W.trees.push([hash2(i, 5, 1) * 60 - 30, 20 + hash2(i, 6, 1) * 22, .8, i % 2, i]); look('clear', 0, 0, 90, .1, .55);
  for (const [k] of STYLES) { if (k === 'rail' || k === 'stat') continue; flat(4); const r = addRoad([[-90, 0], [90, 0]], false); fillRoad(r, k, 11); look(k, 0, 0, { suburb: 74, town: 66, down: 190, ind: 110, road: 60 }[k], .55, .42); }
  thumbs.e_all = thumbs.clear; thumbs.e_road = thumbs.road; thumbs.e_bld = thumbs.town; thumbs.e_tree = thumbs.forest; brush.r = br; land = l0; stroke = null; Object.assign(W, keep); Object.assign(view, v0); STARTS.forEach(([k], i) => $('starts').querySelectorAll('img')[i].src = thumbs['s_' + k]);
  for (const k in set.m) { set.m[k].geometry.dispose(); set.m[k].dispose(); }
}

// ---------- frame
let W0 = 0, H0 = 0, baseFov = 60; function resize() { W0 = innerWidth; H0 = innerHeight; R3.setPixelRatio(PR); R3.setSize(W0, H0, false); cam.aspect = W0 / H0; baseFov = W0 < H0 ? 64 : 52; cam.fov = baseFov; if (viewOff) cam.setViewOffset(W0, H0, 0, viewOff * H0, W0, H0); cam.updateProjectionMatrix(); window.PCX?.size(); } addEventListener('resize', resize);
let sx0 = 0, sz0 = 0, sr0 = 0;
function aimSun(x, y, z, r) { const q = r * 2 / 2048 * 8; x = Math.round(x / q) * q; z = Math.round(z / q) * q; const c = sunL.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 1400; c.updateProjectionMatrix(); sunL.target.position.set(x, y, z); sunL.position.copy(U.sun.value).multiplyScalar(620).add(sunL.target.position); sunL.shadow.bias = -.0004; sunL.shadow.normalBias = clamp(r * .0045, .06, 1.4); sx0 = x; sz0 = z; sr0 = r; }
let viewOff = 0, last = 0, slow = 0, frames = 0, shT = 0, raf = true;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || .016), real = now - last; last = now; U.time.value += dt; stepTime(dt); moveCars(dt); stepTransit(dt);
  if (stroke && act?.k === 'land') { const p = [...ptr.values()][0], g = p && hitGround(rayFrom(p.x, p.y)); if (g) { const a = act.g, d = Math.hypot(g.x - a.x, g.z - a.z), sp = Math.max(6, brush.r * .3), still = ['mountain', 'hills', 'lower', 'flat', 'beach'].includes(land), n = Math.min(8, Math.floor(d / sp)); if (n) { for (let i = 1; i <= n; i++) landAt(lerp(a.x, g.x, i / n), lerp(a.z, g.z, i / n), still ? dt / n : dt); act.g = g; } else if (still) landAt(g.x, g.z, dt); drawRing(g.x, g.z, land === 'river' ? brush.r * .62 : brush.r); } }
  if (zt) { view.dist = lerp(view.dist, zt, 1 - Math.exp(-dt * 11)); if (Math.abs(view.dist - zt) < zt * .01) zt = null; }
  if (walking) { if ((nearT -= dt) < 0 || lift?.to != null) { nearT = .18; updateNear(); } stepLift(dt); if (!fly) stepWalk(dt); updateGrass(); } else { const g = Math.max(hAt(view.x, view.z), 0); if (!stroke) view.y = lerp(view.y, g, 1 - Math.exp(-dt * 6)); }
  stepPlay(dt); stepCombat(dt); const to = walking ? eye() : camPose(); if (shake > .01) { const q = 1 - ads * .8; to.p.x += rnd(shake * .12 * q); to.p.y += rnd(shake * .12 * q); to.l.x += rnd(shake * .16 * q); to.l.y += rnd(shake * .16 * q); }
  if (fly) { fly.t += dt / fly.T; const k = smooth(0, 1, fly.t); cam.position.lerpVectors(fly.p, to.p, k); cam.lookAt(new T.Vector3().lerpVectors(fly.l, to.l, k)); if (fly.t >= 1) fly = null; } else { cam.position.copy(to.p); cam.lookAt(to.l); }
  const wantOff = editing && !walking ? (W0 < H0 ? .24 : .12) : 0; if (Math.abs(viewOff - wantOff) > .002) { viewOff = lerp(viewOff, wantOff, 1 - Math.exp(-dt * 10)); if (Math.abs(viewOff - wantOff) <= .002) viewOff = wantOff; if (viewOff) cam.setViewOffset(W0, H0, 0, viewOff * H0, W0, H0); else cam.clearViewOffset(); }
  const hv = Math.tan(cam.fov * .00873), nr = walking ? (drv || me.ch ? .4 : clamp(.285 / Math.sqrt(1 + hv * hv * (1 + cam.aspect * cam.aspect)), .15, .26)) : clamp(view.dist * .02, .5, 6); if (Math.abs(cam.near - nr) > .01) { cam.near = nr; cam.updateProjectionMatrix(); }
  if (walking) { const f = baseFov * (gun && !drv && !me.ch ? lerp(1, GUNS[gun].zoom, smooth(0, 1, ads)) : drv ? 1 + Math.min(Math.abs(drv.v), 110) * .003 : 1); if (Math.abs(f - cam.fov) > .01) { cam.fov = f; cam.updateProjectionMatrix(); } } cam.updateMatrixWorld(); stepGun(dt);
  if (walking) sortTrees(cam.position.x, cam.position.z, PCX.L.tr, 150); else sortTrees(view.x, view.z, clamp(150 - view.dist, 0, PCX.L.tr) | 0, 420);
  sky.position.copy(cam.position); water.position.set(cam.position.x, 0, cam.position.z);
  stepMore(dt); stepSound(dt); window.PCX?.step(dt); const r = walking ? (window.PCX ? 105 : 75) : clamp(view.dist * 1.15, 70, 520), fx = walking ? me.x - Math.sin(me.yaw) * 40 : view.x, fz = walking ? me.z - Math.cos(me.yaw) * 40 : view.z; shT += dt;
  if (shadowDirty && shT > (window.PCX ? .025 : .07) || Math.hypot(fx - sx0, fz - sz0) > r * .14 || r / sr0 > 1.18 || r / sr0 < .8) { aimSun(fx, walking ? me.y : view.y, fz, r); R3.shadowMap.needsUpdate = true; shadowDirty = false; shT = 0; }
  smoke.material.uniforms.h.value = H0 * PR / Math.tan(cam.fov * .00873) * .5; if (window.PCX) PCX.render(dt, real); else { R3.render(scene, cam); drawGun(dt); }
  // drop resolution a little if the phone is struggling
  if (!window.PCX && real < 250 && ++frames > 40) { slow = slow * .95 + real * .05; if (frames > 130 && slow > 30 && PR > .9) { PR = Math.max(.9, PR * .82); resize(); frames = 0; slow = 16; } }
  if (raf) requestAnimationFrame(frame);
}
function boot(hot) {
  window.PCX?.init();
  initCombat(); setTime(0, 1); btns();
  makeThumbs(); let ok = false; const id = store.get('gw:last'); if (hot?.w) try { unpack(hot.w); W.id = hot.id; ok = true; } catch { } if (!store.get('gw:kaleb')) fresh1 = true; if (!ok && id && !fresh1) try { const d = JSON.parse(store.get('gw:w:' + id)); if (d) { unpack(d); W.id = id; ok = true; } } catch { }
  if (!ok) { sample(); Object.assign(view, HOME); } clean(); setDay(day, 1); resize(); const p = camPose(); cam.position.copy(p.p); booted = true; window.PCX?.ready(); if (fresh1 && !ok) { store.set('gw:kaleb', '1'); saveNow(); } $('load').classList.add('off'); if (raf) requestAnimationFrame(frame);
  try { window.claude?.hot?.snapshot?.(() => ({ id: W.id, w: pack() })); } catch { }
}
raf = !location.hash.includes('still');
setTimeout(() => { const h = window.claude?.hot; try { h?.ready ? h.ready(boot) : boot(h?.data); } catch (e) { console.error(e); $('loadP').textContent = 'Something went wrong while starting.'; } }, 60);
