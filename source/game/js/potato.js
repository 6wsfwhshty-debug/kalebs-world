// Kaleb's World: Super Potato graphics, for laptops and old PCs. Same game, same rules, far less to draw.
"use strict";
const POT = { on: false, was: new Map() };
// a tree in a few dozen triangles, sized to stand where the real one stood
function potTree(g0, i) {
  g0.computeBoundingBox(); const B = g0.boundingBox, h = B.max.y, w = Math.max(B.max.x, -B.min.x, B.max.z, -B.min.z), bark = 0x6d5a48, cyl = (r0, r1, H, y, c, n = 5) => ({ g: new T.CylinderGeometry(r1, r0, H, n, 1, true), c, m: M4(0, y + H / 2, 0) }), ball = (r, y, sy, c) => ({ g: new T.IcosahedronGeometry(1, 0), c, m: M4(0, y, 0, r, sy, r) });
  const kind = potKinds[i]; if (kind === 'pine') return merge([cyl(.2, .14, h * .25, -.2, bark), cyl(w * .95, 0, h * .45, h * .14, 0x3d6b3a, 6), cyl(w * .72, 0, h * .40, h * .36, 0x457642, 6), cyl(w * .46, 0, h * .36, h * .64, 0x4d8249, 6)]);
  if (kind === 'palm') return merge([cyl(.24, .15, h * .82, -.2, 0x9a8464), ...[0, 1, 2, 3, 4, 5].map(k => ({ g: new T.PlaneGeometry(1.0, w * .95).translate(0, w * .45, 0), c: k % 2 ? 0x8fae5c : 0x7f9f50, m: M4(0, h * .8, 0, 1, 1, 1, 1.75, k * 1.047, 0) }))]);
  if (kind === 'cactus') return merge([cyl(.34, .28, h, -.2, 0x5c8a50, 6), ...[[1, .42, .30], [-1, .54, .26]].flatMap(([e, y, H]) => [{ g: new T.BoxGeometry(.7, .26, .26), c: 0x5c8a50, m: M4(e * .5, h * y, 0) }, { g: new T.CylinderGeometry(.15, .18, h * H, 5), c: 0x5c8a50, m: M4(e * .85, h * (y + H / 2 - .03), 0) }])]);
  return merge([cyl(.3, .16, h * .5, -.3, bark), ball(w * .82, h * .66, h * .32, 0x6f9446), ball(w * .5, h * .83, h * .2, 0x84a856)]);
}
const potKinds = ['oak', 'pine', 'palm', 'cactus'];
// a car from three boxes: body, glass, roof
function potCar(g0) {
  g0.computeBoundingBox(); const b = g0.boundingBox, w = b.max.x - b.min.x, d = b.max.z - b.min.z, y = Math.max(.24, b.min.y), h = b.max.y, tall = h > 2.3, z = tall ? 0 : -d * .06, l = tall ? d * .97 : d * .52, mid = tall ? h * .42 : h * .58, bx = (y0, y1, W, D, Z, c) => ({ g: new T.BoxGeometry(W, y1 - y0, D), c, m: M4(0, (y0 + y1) / 2, Z) });
  return merge([bx(y, mid, w * .92, d * .98, 0, 0xffffff), bx(mid, h * (tall ? .74 : .92), w * .80, l, z, 0x34424e), bx(h * (tall ? .74 : .92), h, w * .78, l * (tall ? 1 : .84), z, 0xffffff)]);
}
let potGeo = null;
function potMake() {
  const leaf = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true }), car = new T.MeshLambertMaterial({ vertexColors: true });
  potGeo = { tree: treeMesh.map((L, i) => potTree(L[0].geometry, i)), leaf, cars: carV.map(m => potCar(m.geometry)), car };
}
function potato(on) {
  if (!on) pplLoad(true); if (on === POT.on) return; POT.on = on; if (!potGeo) potMake();
  const swap = (m, g, t) => { if (on) { POT.was.set(m, [m.geometry, m.material]); if (g) m.geometry = g; if (t) m.material = t; } else { const w = POT.was.get(m); if (w) [m.geometry, m.material] = w; } };
  treeMesh.forEach((L, i) => L.forEach(m => swap(m, potGeo.tree[i], potGeo.leaf))); carV.forEach((m, i) => swap(m, potGeo.cars[i], potGeo.car));
  // the big shaders have a short version of themselves inside
  for (const m of [terrainMat, matFlat, matRound, glsFlat, glsRound, ...[].concat(roadMesh.material)]) { m.defines ??= {}; if (on) m.defines.POT = ''; else delete m.defines.POT; m.needsUpdate = true; }
  sunL.castShadow = !on; if (on) { POT.env = scene.environment; scene.environment = null; } else { scene.environment = null; refreshEnv(); } trX = 1e9; if (typeof booted !== 'undefined' && booted) refreshObjs(); shadowDirty = true;
}
// parts too thin to see at this resolution are left out of the picture. You still bump into them
const potPart = p => { const m = p.m, a = [m[0] * m[0] + m[1] * m[1] + m[2] * m[2], m[4] * m[4] + m[5] * m[5] + m[6] * m[6], m[8] * m[8] + m[9] * m[9] + m[10] * m[10]].sort((x, y) => x - y); return a[1] > .03; };
