// Kaleb's World: photos that jump off the screen and fight beside you. Flat, always turned to face you.
"use strict";
const CAT = { L: [], R: new Map(), id: 0, cur: null, HP: 500, MAX: 8 }, clawL = [];
const clawT = (() => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; g.lineCap = 'round'; for (const [x, w] of [[30, 9], [62, 13], [94, 9]]) { g.strokeStyle = '#fff'; g.lineWidth = w; g.beginPath(); g.moveTo(x + 16, 12); g.quadraticCurveTo(x + 6, 62, x - 18, 116); g.stroke(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })(), catBar = [new T.MeshBasicMaterial({ color: 0x10243c }), new T.MeshBasicMaterial({ color: 0x46d36a })], catTeam = [0xd8392b, 0x2a6fe0].map(c => new T.MeshBasicMaterial({ color: c })), catQ = new T.PlaneGeometry(1, 1);
// the flat body, and the photo that goes on it
function catBody() {
  const g = new T.Group(), m = new T.Mesh(catQ, new T.MeshBasicMaterial({ transparent: true, alphaTest: .4, side: T.DoubleSide })), bars = catBar.map((k, i) => { const b = new T.Mesh(catQ, k); b.position.z = .02 + i * .01; return b; }); g.add(m, ...bars); m.visible = false; scene.add(g); return { g, m, bars };
}
function catPhoto(c) {
  const { n, m } = c, im = new Image(); im.onload = () => { if (c.gone) return; const k = document.createElement('canvas'), x = k.getContext('2d'), a = im.width / im.height, B = 9; k.height = 288; k.width = Math.round(288 * a); const G = x.createLinearGradient(0, 0, k.width, 0); ['#ff5d5d', '#ffb02e', '#fff14d', '#4dff7a', '#46d9ff', '#a89bff', '#ff7dee'].forEach((q, i) => G.addColorStop(i / 6, q)); x.fillStyle = G; x.beginPath(); x.roundRect(0, 0, k.width, k.height, 24); x.fill(); x.save(); x.beginPath(); x.roundRect(B, B, k.width - B * 2, k.height - B * 2, 17); x.clip(); x.drawImage(im, 0, 0, k.width, k.height); x.restore(); const t = c.tex = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; m.material.map = t; m.material.needsUpdate = true; m.visible = true; c.h = clamp(1.05 / Math.sqrt(a), .74, 1.15); c.w = c.h * a; }; im.src = `art/p${String(n + 1).padStart(2, '0')}.jpg`;
}
// n: which photo. It starts where it hung on the screen and leaps to the ground ahead of you
function catOut(n) {
  if (!walking) return; const old = CAT.L.filter(c => !c.gone); if (old.length >= CAT.MAX) catGone(old[0]);
  const f = new T.Vector3((150 / W0) * 2 - 1, .12, .5).unproject(cam).sub(cam.position).normalize(), D = new T.Vector3(); cam.getWorldDirection(D); const l = Math.hypot(D.x, D.z) || 1, q = { x: me.x + D.x / l * 5 + D.z / l * 2.6, y: me.y, z: me.z + D.z / l * 5 - D.x / l * 2.6 }; pushOut(q); let y = floorAt(q.x, q.z, me.y + 1, null); if (y < -.3) { q.x = me.x; q.z = me.z; y = Math.max(me.y, 0); }
  const { g, m, bars } = catBody();
  const c = { n, g, m, bars, ...catKind(), nid: ++CAT.id, ac: 0, hc: 0, x: q.x, y, z: q.z, w: 1.3, h: 1.1, hp: CAT.HP, walk: 0, vy: 0, cr: .9, sc: 1, cool: .4, hs: .2 + Math.random(), hitT: 0, lun: 0, stk: 0, id: Math.random() * 6.28 }; const P = cam.position.clone().addScaledVector(f, 1.6); c.leap = { a: P, b: new T.Vector3(q.x, y, q.z), t: 0, T: .75, h: 1.6, s: .3 }; CAT.L.push(c); play('mew', { p: P, vol: .8, ref: 16 });
  c.mc ? mcPhoto(c) : catPhoto(c); catArm(c); return c;
}
function catGone(c, quiet) { c.gone = 1; if (c.rap) rapEnd(c); if (c.gm) { scene.remove(c.gm); c.gm = null; } scene.remove(c.g); c.tex?.dispose(); c.m.material.dispose(); if (!quiet) { const p = new T.Vector3(c.x, c.y + .6, c.z); puff(p, 14, 0xf2ecff, 2.2, .5, 1.6, .7); chunk(p, 8, 0xff9df2, 3, .08); chunk(p, 8, 0x6fd9ff, 3, .08); play('mew', { p, vol: .55, rate: .72, ref: 16 }); } }
const catClear = () => { for (const c of CAT.L) if (!c.gone) catGone(c, 1); CAT.L = []; CAT.cur = null; for (const k of clawL.splice(0)) { scene.remove(k.s); k.s.material.dispose(); } };
function hurtCat(c, d) { if (c.gone) return; if (c.peer) { c.hitT = .14; window.NET?.hurtCat(c, d); return; } c.hp -= d; c.hitT = .14; if (c.hp <= 0) catGone(c); }
// an enemy's blast
const catBlast = (p, r, m) => { for (const c of CAT.L) if (!c.gone) { const d = Math.hypot(c.x - p.x, c.y + .6 - p.y, c.z - p.z); if (d < r * 2.3) hurtCat(c, 110 * m * (1 - d / (r * 2.4))); } };
// a shot at the other team's cats. The nearest one along the line
function catRay(O, D, max) { let best = null; if (!TB.on || TB.ph !== 'fight') return null; for (const [id, M] of CAT.R) { if (TB.team[id] === undefined || TB.team[id] === TB.mine) continue; for (const c of M.values()) { if (c.gone) continue; const x = c.x - O.x, y = c.y + c.h / 2 - O.y, z = c.z - O.z, t = x * D.x + y * D.y + z * D.z; if (t > 0 && t < max && Math.hypot(x - D.x * t, y - D.y * t, z - D.z * t) < Math.max(c.w, c.h) * .5 && (!best || t < best.t)) best = { t: Math.max(.1, t - .1), zone: 'body', b: c }; } } return best; }
// in a team battle, they go for the other team
const catFoes = () => TB.on && TB.ph === 'fight' && window.NET ? NET.walkers().filter(p => TB.team[p.peer] !== undefined && !TB.mate(p)) : [];
// while an enemy thinks, the nearest cat can stand in for you, so it looks, chases and shoots there instead
function catSwap(b) {
  if (b.w) { const M = b.w === 'me' ? CAT.L.length : CAT.R.get(b.w)?.size; if (!M) return null; } if (!CAT.L.length && !CAT.R.size || b.T_ || b.dead) return null; const D = q => Math.hypot(b.x - q.x, b.z - q.z); let c = null, bd = me.dead || !walking || b.w && b.w !== 'me' ? 1e9 : D(me) * 1.15; if (window.NET) for (const p of NET.walkers()) if (!b.w || p.peer === b.w) bd = Math.min(bd, D(p) * 1.15); const see = q => { if (q.gone || q.leap || q.far) return; const d = D(q) * (q === b.ct ? .8 : 1); if (d < bd && d < 110) { bd = d; c = q; } }; if (!b.w || b.w === 'me') CAT.L.forEach(see); for (const [q, M] of CAT.R) if (!b.w || q === b.w) M.forEach(see); b.ct = c; if (!c) return null; b.see = Math.max(b.see, 2);
  const k = { x: me.x, y: me.y, z: me.z, cr: me.cr, dead: me.dead, ch: me.ch }, d0 = drv; Object.assign(me, { x: c.x, y: c.y, z: c.z, cr: .9, dead: 0, ch: false }); drv = null; CAT.cur = c; return () => { Object.assign(me, k); drv = d0; CAT.cur = null; };
}
const catLeap = (c, x, y, z, h) => { const a = new T.Vector3(c.x, c.y, c.z), b = new T.Vector3(x, y, z), d = a.distanceTo(b); c.leap = { a, b, t: 0, T: clamp(d / 15, .32, 1.5), h: h ?? clamp(d * .22, .7, 9), s: 1 }; c.stk = 0; };
function claw(b) { const s = new T.Sprite(new T.SpriteMaterial({ map: clawT, transparent: true, depthWrite: false, color: 0xffe3e3 })); s.position.copy(eyeAt(b, 1.05)); s.position.addScaledVector(cam.position.clone().sub(s.position).normalize(), .55); s.material.rotation = rnd(.7); if (Math.random() < .5) s.scale.x = -1; scene.add(s); clawL.push({ s, t: .26, f: Math.random() < .5 ? -1 : 1 }); }
function drawCat(c, up, sc, night) {
    const g = c.g, yaw = Math.atan2(cam.position.x - c.x, cam.position.z - c.z), k = Math.sin(Math.PI * c.lun); g.position.set(c.x, c.y + c.h / 2 * sc + .04 + up, c.z); if (c.b && k) { const x = c.b.x - c.x, z = c.b.z - c.z, l = Math.hypot(x, z) || 1; g.position.x += x / l * k * .45; g.position.z += z / l * k * .45; } g.rotation.set(0, yaw, Math.sin(c.walk * .55) * .10 * (c.mv || 0) + k * .35, 'YXZ'); g.scale.setScalar(sc * (1 + k * .12)); c.m.scale.set(c.w, c.h, 1);
    if (c.hitT > 0) c.m.material.color.setRGB(1.4 * night, .45 * night, .45 * night); else c.m.material.color.setScalar(night); const q = clamp(c.hp / CAT.HP, 0, 1), W = .7; c.bars.forEach((b, j) => { b.visible = (q < 1 || TB.on) && !c.leap; if (j) b.material = catTeam[TB.on ? c.peer ? TB.team[c.peer] : TB.mine : -1] || catBar[1]; b.position.y = c.h / 2 + .13; if (j) { b.scale.set(W * q, .06, 1); b.position.x = -W * (1 - q) / 2; } else b.scale.set(W + .05, .11, 1); }); catBar[1].color.setHex(0x46d36a);
    const now = performance.now(), ft = clamp((now - (c.ft_ || now)) / 1000, 0, .1); c.ft_ = now; if (c.mc) { mcFrame(c, ft); if (c.rap) rapDraw(c, ft); } catGunPose(c, sc);
}
function stepCats(dt) {
  stepGuests(dt);
  for (let i = clawL.length - 1; i >= 0; i--) { const k = clawL[i]; k.t -= dt; if (k.t <= 0) { scene.remove(k.s); k.s.material.dispose(); clawL.splice(i, 1); continue; } const q = 1 - k.t / .26, s = .75 + q * .4; k.s.scale.set(s, s, 1); k.s.material.opacity = 1 - q * q; }
  if (!CAT.L.length) return; if (!walking || !XT.style) return catClear(); CAT.L = CAT.L.filter(c => !c.gone); const night = lerp(.96, .5, U.night.value), foes = catFoes();
  CAT.L.forEach((c, i) => {
    c.cool -= dt; c.hs -= dt; c.hitT -= dt; c.lun = Math.max(0, c.lun - dt * 4.5); let up = 0, sc = 1;
    if (c.leap) { const L = c.leap; L.t += dt; const t = Math.min(1, L.t / L.T); c.x = lerp(L.a.x, L.b.x, t); c.z = lerp(L.a.z, L.b.z, t); c.y = lerp(L.a.y, L.b.y, t) + Math.sin(Math.PI * t) * L.h; sc = lerp(L.s, 1, smooth(0, .8, t)); if (t >= 1) { c.leap = null; c.vy = 0; c.y = L.b.y; } }
    else {
      let b = null, bd = 95; for (const q of foes.length ? foes : bots) { if (q.dead || q.T_) continue; const d = Math.hypot(q.x - c.x, (q.y - c.y) * 1.5, q.z - c.z) + (CAT.L.some(o => o !== c && o.b === q) ? 7 : 0) - (q === c.b ? 4 : 0); if (d < bd) { bd = d; b = q; } } if (c.mc) b = c.rap ? c.rap.b : (c.pkT = (c.pkT || 0) - dt) < 0 || !c.b || c.b.dead ? (c.pkT = .5, rapPick(c, foes)) : c.b; c.b = b; const G = !c.mc && CGUN[c.gk], sa = me.yaw + Math.PI + (i % 2 ? 1 : -1) * (1.15 + (i >> 1) * .5); // waiting: beside and behind you, out of your aim
      const gx = b ? b.x : me.x + Math.sin(sa) * 3.4, gz = b ? b.z : me.z + Math.cos(sa) * 3.4, gy = b ? b.y : me.y, dx = gx - c.x, dz = gz - c.z, d = Math.hypot(dx, dz), rapping = c.mc && mcStep(c, dt); if (b || !c.gd) { c.dx = dx; c.dz = dz; } if (G && b && (c.lt = (c.lt || 0) - dt) < 0) { c.lt = .15; c.los = d < G.r * 1.7 && sees(new T.Vector3(c.x, c.y + .72, c.z), b); }
      const near = b ? c.mc ? d < (b.kind === 'tank' ? 5.5 : 3.6) && Math.abs(gy - c.y) < 2 : G ? c.los && d < G.r : d < 1.6 && Math.abs(gy - c.y) < 1.4 : d < 1.3;
      if (b && c.hs < 0 && d < 24) { c.hc++; c.hs = 1.5 + Math.random() * 1.9; play('catHiss', { p: new T.Vector3(c.x, c.y + .6, c.z), vol: .75, ref: 13, vary: .12 }); }
      if (G && b && c.los && c.cool <= 0 && !(c.gk === 'rocket' && Math.hypot(b.x - me.x, b.y - me.y, b.z - me.z) < 8)) { c.cool = G.c * (.9 + Math.random() * .25); catShoot(c, b); }
      if (rapping) { } else if (near) { c.stk = 0; walkBot(c, null, 0, dt); if (b && !G && !c.mc && c.cool <= 0) { c.ac++; c.cool = .62 + Math.random() * .16; c.lun = 1; play('scratch', { p: new T.Vector3(b.x, b.y + 1, b.z), vol: .7, ref: 12, vary: .12 }); claw(b); STY.c = 'cat'; if (b.peer) NET.hit(b, 12, 'body', null); else hitTarget(b, 36, 'body', eyeAt(b, 1)); STY.c = ''; } }
      else {
        if ((c.side = (c.side || 0) - dt) < 0) c.ang = 0; const a = Math.atan2(dx, dz) + (c.ang || 0), ok = walkBot(c, [Math.sin(a), Math.cos(a)], Math.min(b ? 8.2 : 6.5, d / dt), dt); for (const o of CAT.L) if (o !== c && !o.leap) { const x = c.x - o.x, z = c.z - o.z, l = Math.hypot(x, z); if (l < .9 && l > .01) { c.x += x / l * dt * 2; c.z += z / l * dt * 2; } }
        if (!ok && !(c.ang && c.side > .3)) { c.ang = (Math.random() < .5 ? 1 : -1) * (.8 + Math.random() * .9); c.side = .7; } c.best = Math.min((c.best ?? 1e9) + dt * .8, d); c.stk = d > c.best + .4 || !ok || d < 4 && Math.abs(gy - c.y) > 1.4 ? c.stk + dt : Math.max(0, c.stk - dt);
        if (b && !c.mc && d < 6.5 && d > 2.6 && Math.abs(gy - c.y) < 2.5 && (c.pn = (c.pn || 0) - dt) < 0 && sees(new T.Vector3(c.x, c.y + .7, c.z), b)) { c.pn = 2.2; catLeap(c, gx - dx / d * 1.1, gy, gz - dz / d * 1.1, .9); }
        else if ((c.stk > 1.3 || d > 45 && !b) && d > 1.5) { const q = { x: gx - dx / d * 1.1, y: gy, z: gz - dz / d * 1.1 }; pushOut(q); const y = floorAt(q.x, q.z, gy + .6, null); if (y > -.3 && Math.abs(y - gy) < 2) catLeap(c, q.x, y, q.z, Math.max(3, d * .3, gy - c.y + 3)); else c.stk = 0; c.best = undefined; }
      }
      if (TB.on) { c.x = clamp(c.x, 1 - AX, AX - 1); c.z = clamp(c.z, 1 - AZ, AZ - 1); } const f = floorAt(c.x, c.z, c.y, null); if (f < c.y - .5) { c.vy -= 18 * dt; c.y = Math.max(f, c.y + c.vy * dt); } else { c.vy = 0; c.y = lerp(c.y, f, .35); } up = Math.abs(Math.sin(c.walk * .55)) * .17 * (c.mv || 0);
    }
    drawCat(c, up, sc, night);
  });
}

// ---------- other players' cats. Their game moves them; this one shows them, and lets enemies here go for them
const catList = () => CAT.L.filter(c => !c.gone).map(c => [c.nid, c.n, Math.round(c.x * 50) / 50, Math.round(c.y * 50) / 50, Math.round(c.z * 50) / 50, Math.round(c.hp), c.ac, c.hc, c.leap ? 1 : 0, ...(c.mc || c.gk ? [c.mc, CGK.indexOf(c.gk), c.sc_ || 0, c.b ? c.b.nid ?? c.b.peer ?? 0 : 0, c.rap ? c.rap.seed : 0, c.rap ? Math.round(c.rap.t * 100) / 100 : 0] : [])]);
function catHeard(peer, L) {
  if (!Array.isArray(L)) return; let M = CAT.R.get(peer); if (!M) { if (!L.length) return; CAT.R.set(peer, M = new Map()); } const seen = new Set(), num = (v, a, b) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : 0;
  for (const q of L.slice(0, CAT.MAX)) { if (!Array.isArray(q)) continue; const id = num(q[0], 0, 1e9) | 0, n = num(q[1], 0, SPIC.length - 1) | 0, x = num(q[2], -2000, 2000), y = num(q[3], -30, 900), z = num(q[4], -2000, 2000); seen.add(id); let c = M.get(id); if (!c) { c = { n, ...catBody(), peer, nid: id, x, y, z, w: 1.3, h: 1.1, walk: 0, hitT: 0, lun: 0, ac: q[6], hc: q[7], cr: .9, sc: 1, mc: q[9] ? 1 : 0, gk: CGK[num(q[10], -1, 9) | 0] || '', sc_: num(q[11], 0, 1e9) }; M.set(id, c); c.mc ? mcPhoto(c) : catPhoto(c); catArm(c); if (walking) play('mew', { p: new T.Vector3(x, y + .6, z), vol: .8, ref: 16 }); }
    if (q[5] < c.hp) c.hitT = .14; Object.assign(c, { tx: x, ty: y, tz: z, hp: num(q[5], 0, CAT.HP), leap: q[8] ? 1 : null }); if (c.mc || c.gk) rapHeard(c, q); const p = new T.Vector3(x, y + .6, z); if (q[7] > c.hc) { c.hc = q[7]; if (walking) play('catHiss', { p, vol: .75, ref: 13, vary: .12 }); } if (q[6] > c.ac) { c.ac = q[6]; c.lun = 1; let b = null, bd = 3.2; for (const o of bots) if (!o.T_) { const d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; b = o; } } if (TB.on) { for (const o of window.NET?.walkers() || []) if (TB.team[o.peer] !== TB.team[peer]) { const d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; b = o; } } const d = Math.hypot(me.x - x, me.z - z); if (d < bd && !me.dead && TB.mine !== TB.team[peer]) b = { x: me.x + (x - me.x) / (d || 1) * 1.5, y: me.y + .3, z: me.z + (z - me.z) / (d || 1) * 1.5 }; } c.b = b; if (walking) { play('scratch', { p, vol: .7, ref: 12, vary: .12 }); if (b) claw(b); } } }
  for (const [id, c] of M) if (!seen.has(id)) { catGone(c, !walking); M.delete(id); } M.t = 3; if (!M.size) CAT.R.delete(peer);
}
const catLeft = peer => { for (const [k, M] of [...CAT.R]) if (!peer || k === peer) { for (const c of M.values()) catGone(c, 1); CAT.R.delete(k); } };
function stepGuests(dt) {
  if (!CAT.R.size) return; if (!window.NET) return catLeft(); const night = lerp(.96, .5, U.night.value), k = 1 - Math.exp(-dt * 12);
  for (const [id, M] of [...CAT.R]) { if ((M.t -= dt) < 0) { catLeft(id); continue; } for (const c of M.values()) { c.g.visible = walking; const ox = c.x, oz = c.z; if (Math.hypot(c.tx - c.x, c.tz - c.z) > 30) { c.x = c.tx; c.y = c.ty; c.z = c.tz; } c.x = lerp(c.x, c.tx, k); c.y = lerp(c.y, c.ty, k); c.z = lerp(c.z, c.tz, k); const mv = Math.hypot(c.x - ox, c.z - oz); c.walk += mv * 2.5; c.mv = lerp(c.mv || 0, mv > dt * .8 ? 1 : 0, .15); c.hitT -= dt; c.lun = Math.max(0, c.lun - dt * 4.5); if (c.b?.dead > 2) c.b = null; if (c.rap) { if (walking) rapTick(c, dt, false); else rapEnd(c); } drawCat(c, c.leap ? 0 : Math.abs(Math.sin(c.walk * .55)) * .17 * c.mv, 1, night); } }
}
