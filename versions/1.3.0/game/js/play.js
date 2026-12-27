// Groundwork: people and targets, health, driving, parachute.
"use strict";
// ---------- jointed figures, drawn as one mesh per body part
const BMAX = 17, cap = (r, l, y, c, sx = 1, sz = 1) => ({ g: new T.CapsuleGeometry(r, l, 4, 10), c, m: M4(0, y, 0, sx, 1, sz) });
const bm = (c, x, y, z, sx, sy, sz, rx = 0) => ({ g: new T.BoxGeometry(sx, sy, sz), c, m: M4(x, y, z, 1, 1, 1, rx) });
const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, envMapIntensity: .5 }), CIVN = 26;
const SKIN = [0xe0b18e, 0xc68f68, 0x8d5f41, 0x5f3f2c], OUT = [0x6b7355, 0x8a7a58, 0x565f66, 0x7a6248, 0x4f5c48];
const boardTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#d9b98a'; g.beginPath(); g.ellipse(64, 38, 25, 32, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(50, 60); g.lineTo(78, 60); g.quadraticCurveTo(120, 74, 122, 112); g.lineTo(116, 256); g.lineTo(12, 256); g.lineTo(6, 112); g.quadraticCurveTo(8, 74, 50, 60); g.fill(); g.lineWidth = 4; g.strokeStyle = '#3a2a1c'; for (const r of [14, 28, 42]) { g.beginPath(); g.ellipse(64, 128, r * .85, r, 0, 0, 7); g.stroke(); } g.beginPath(); g.ellipse(64, 38, 11, 14, 0, 0, 7); g.stroke(); g.fillStyle = '#c4342a'; g.beginPath(); g.arc(64, 128, 7, 0, 7); g.fill(); g.beginPath(); g.arc(64, 38, 4, 0, 7); g.fill(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; })();
const boardG = new T.PlaneGeometry(.72, 1.72); boardG.translate(0, .98, 0); const boardM = new T.InstancedMesh(boardG, new T.MeshLambertMaterial({ map: boardTex, alphaTest: .5, side: T.DoubleSide }), BMAX), poleM = new T.InstancedMesh(merge([bm(0x6b4a30, 0, .5, -.03, .06, 1, .04), bm(0x4f5559, 0, .04, 0, .7, .08, .5)]), new T.MeshLambertMaterial({ vertexColors: true }), BMAX); for (const m of [boardM, poleM]) { m.frustumCulled = false; m.castShadow = true; m.count = 0; }

// ---------- hits
const eyeAt = (b, y = 1.5) => new T.Vector3(b.x, b.y + y * (1 - .36 * (b.cr || 0)) * (b.sc || 1), b.z);
function sees(from, b) { const D = eyeAt(b, 1.45).sub(from), l = D.length(); if (l < .5) return true; const h = trail(from, D.divideScalar(l), l - .5, true); return !h.k; }
// where a ray meets a figure: head, body or legs
function hitBot(b, O, D, max) {
  if (b.dead) return null; let best = null; const s = (y, r, z, k = 1) => { const q = (1 - .36 * (b.cr || 0)) * (b.sc || 1); r *= b.sc || 1; const x = b.x - O.x, yy = b.y + y * q - O.y, zz = b.z - O.z, t = x * D.x + yy * D.y + zz * D.z; if (t < 0 || t > max) return; const e = Math.hypot(x - D.x * t, (yy - D.y * t) * k, zz - D.z * t); if (e < r && (!best || z === 'head')) best = { t: Math.max(.1, t - r * .6), zone: z }; };
  if (b.T_) { s(1.6, .19, 'head'); s(1, .38, 'body', .75); s(.45, .32, 'body', .9); } else { s(1.62, .155, 'head'); s(1.22, .27, 'body', .8); s(.9, .22, 'body'); s(.5, .23, 'leg', .6); s(.2, .2, 'leg', .8); } return best;
}
function hitTarget(b, dmg, zone, p) {
  if (b.boss) return hitBoss(dmg * (zone === 'head' ? 1.5 : 1), p); if (window.NET?.guest) return NET.hitBot(b, dmg, zone, p);
  if (b.dead) return; const h = zone === 'head'; dmg *= h ? 3 : zone === 'leg' ? .7 : 1; b.hp -= b.T_ ? 999 : dmg; b.see = Math.max(b.see, 9); if (!b.T_) { b.hunt = 14; if (b.cv && !b.cv.up) b.cv = null; } if (p) { puff(p, 3, b.T_ ? 0xd9b98a : 0xb9b0a4, 1, .12, .5, .4); chunk(p, 2, b.T_ ? 0xd9b98a : 0x3b4034, 2, .05); }
  const kill = b.hp <= 0; hitMark(kill, h); if (kill) { if (!b.T_) { const d = eyeAt(b, 1).sub(p && p.distanceTo(eyeAt(b, 1)) > .9 ? p : cam.position).normalize(), k = clamp(1.4 + dmg * .012, 1.6, 7); b.push3 = { x: d.x * k, y: dmg > 150 ? 2.6 : .5, z: d.z * k }; } b.dead = .001; b.t = 0; score.k++; if (h) score.h++; if (match) { match.k++; if (h) match.h++; } drawScore(h ? 'Headshot' : b.T_ ? 'Hit' : 'Down', Math.hypot(b.x - me.x, b.y - me.y, b.z - me.z)); }
}
function hitMark(kill, head) { const m = $('hitm'); m.className = kill ? 'kill' : head ? 'head' : ''; m.style.animation = 'none'; m.getBoundingClientRect(); m.style.animation = ''; m.hidden = false; hiss('highpass', kill ? 2600 : 4200, 1800, kill ? .12 : .05, .22); if (kill) blip(880, .12, .07); }
let noteT = 0; function drawScore(w, d) { const on = (practice !== 'none' || match?.ph === 'wave') && walking; $('score').hidden = !on; if (!on) return; const l = bots.filter(b => !b.dead).length; $('score').textContent = match ? `Wave ${match.wave}   Enemies ${match.queue.length + l}` : `${practice === 'targets' ? 'Targets' : 'Enemies down'} ${score.k}   Headshots ${score.h}`; if (w) { $('note').textContent = `${w}, ${Math.round(d)} m`; $('note').hidden = false; noteT = 1.6; } }
const _b = new T.Matrix4();
// riding: where hands and feet go on each machine
const SEAT = { moto: { lean: .42, hx: .30, hy: 1.12, hz: .50, wide: .17, fy: .50, fz: .02 }, jet: { lean: .32, hx: .30, hy: 1.10, hz: .56, wide: .27, fy: .54, fz: .16 }, boat: { lean: .04, hx: .20, hy: 1.24, hz: .46, wide: .14, fy: .56, fz: .46 } };
function riderOf(c, L, mask) { const R = RIDE[c.k].rider; if (!R) return; const S_ = Math.sin(c.yaw), C_ = Math.cos(c.yaw), q = c.rd ??= {}; Object.assign(q, { x: c.x + S_ * R[1] + C_ * (R[3] || 0), y: c.y + R[0] - .28, z: c.z + C_ * R[1] - S_ * (R[3] || 0), yaw: c.yaw, tilt: c.pitch, roll: c.roll, ...SEAT[c.k] }); figure(q, L, { mode: 'sit', mask }); }
const meFig = {}; let selfView = 0;
function drawBots() {
  let t = 0; for (const b of bots) { if (b.T_) { const m = M4(b.x, b.y, b.z, 1, 1, 1, 0, b.yaw); poleM.setMatrixAt(t, m); boardM.setMatrixAt(t++, m.clone().multiply(M4(0, .06, .02, 1, 1, 1, -b.fall * 1.5))); continue; } const K = botLook(b); if (b.dead && !b.rag && !b.bits) ragStart(b, b.push3); figure(b, K.L, { mask: K.mask, gun: K.gun, look: b.see > 0 && !me.dead ? me : null }); }
  const L = meLook(); if (walking && drv) { if (RIDE[drv.k].rider) riderOf(drv, L.L, L.mask); } else if (walking) { const third = me.dead || me.ch || selfView > 0; const f = meFig; Object.assign(f, { x: me.x, y: me.y, z: me.z, yaw: me.yaw + Math.PI, cr: me.sl > 0 ? 0 : me.cr, aim: gun && !me.fast && !me.pan ? 1 : 0, pit: me.pitch, air: me.on || me.sw ? 0 : 1 }); if (me.dead && !f.rag && !f.bits) ragStart(f, me.push3); if (!me.dead) f.rag = f.bits = null; if (!third) { const s = Math.sin(f.yaw), c = Math.cos(f.yaw), k = .15 + me.cr * .12; f.x -= s * k; f.z -= c * k; } if (third || !me.sw || me.pitch < -.4) figure(f, L.L, { mask: L.mask, gun: GPOS[gun] ? gun : null, mode: me.ch ? 'hang' : me.sw ? 'swim' : me.sl > 0 ? 'slide' : 'walk', fp: !third }); }
  boardM.count = poleM.count = t; boardM.instanceMatrix.needsUpdate = poleM.instanceMatrix.needsUpdate = true;
}

// ---------- health
let hp = 100, hurtT = 9, hitDir = 0;
function hurtMe(d, from) { if (window.NET?.cur) return NET.hurt(NET.cur, d); if (me.dead || !walking) return; hp -= d; hurtT = 0; shake = Math.max(shake, .25); hiss('lowpass', 700, 120, .16, .4); if (from) { const a = Math.atan2(-(from.x - me.x), -(from.z - me.z)) - me.yaw; $('dir').style.transform = `rotate(${-a}rad)`; hitDir = 1; } if (hp <= 0) { window.NET?.died(); hp = 0; me.dead = 2.8; firing = false; adsOn = false; if (drv) leaveRide(); me.ch = false; $('down').hidden = false; hud(true); } }
function stepHealth(dt) {
  hurtT += dt; if (me.dead) { me.dead -= dt; if (me.dead <= 0) { me.dead = 0; hp = 100; hurtT = 9; $('down').hidden = true; calm(); Object.assign(me, { x: me.sx, z: me.sz, vy: 0, on: true, top: -99, pitch: 0 }); me.y = floorAt(me.x, me.z, hAt(me.x, me.z) + .6); for (const b of bots) { b.see = 0; b.aim = 0; b.cv = null; } reloadAll(); hud(true); } }
  else if (hp < 100 && hurtT > 4.5) hp = Math.min(100, hp + dt * 24);
  hitDir = Math.max(0, hitDir - dt * .9); $('dir').style.opacity = hitDir; const v = Math.round(hp); if (v !== stepHealth.v) { stepHealth.v = v; $('hpB').style.width = v + '%'; $('hpB').style.background = v > 55 ? '' : v > 25 ? '#ffd21f' : '#e0402f'; $('hpN').textContent = v; } $('blood').style.opacity = me.apart ? 0 : me.dead ? 1 : clamp((70 - hp) / 70, 0, 1) * .9 + (hurtT < .25 ? .35 : 0);
}

let drv = null; const parked = [];
// keep a following camera out of walls
function clearCam(o) { const from = new T.Vector3(me.x, me.y + 1.7, me.z), D = o.p.clone().sub(from), l = D.length(), h = trail(from, D.divideScalar(l), l + .3, true); if (h.k && h.k !== 'sea' && h.k !== 'car' && h.k !== 'park') o.p.copy(from).addScaledVector(D, Math.max(.8, h.t - .45)); return o; }
// ---------- parachute
const canopy = (() => { const L = [], n = 9; for (let i = 0; i < n; i++) { const g = new T.SphereGeometry(1, 3, 8, Math.PI * 2 * i / n * .5, Math.PI / n, .32, Math.PI - .64); L.push({ g, c: i % 2 ? 0xf4f1e8 : 0xc4342a, m: new T.Matrix4().makeRotationZ(Math.PI / 2).premultiply(new T.Matrix4().makeRotationX(-Math.PI / 2)).premultiply(new T.Matrix4().makeScale(4.4, 1.9, 1.7)).premultiply(new T.Matrix4().makeTranslation(0, 5.2, 0)) }); } for (const s of [-1, 1]) for (const [x, z] of [[4, 0], [3, 1.1], [1.6, -1.2], [3, -1.1]]) { const a = new T.Vector3(s * .22, 1.62, 0), b = new T.Vector3(s * x, 5.5, z), d = b.clone().sub(a), l = d.length(); L.push({ g: new T.CylinderGeometry(.012, .012, l, 4), c: 0xe9e4d8, m: new T.Matrix4().compose(a.add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)) }); } const m = new T.Mesh(merge(L), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); m.visible = false; m.castShadow = true; m.frustumCulled = false; return m; })();
const canChute = () => walking && !drv && !me.on && !me.ch && !me.dead && !me.sw && me.y - floorAt(me.x, me.z, me.y) > 6;
function openChute() { if (!canChute()) return; me.ch = true; me.pitch = 0; adsOn = false; firing = false; startFly(null, .5); hiss('bandpass', 420, 900, .5, .4); toast('Steer with the stick. Push up to glide faster, pull down to slow.'); hud(true); }
const chuteCam = () => { const s = Math.sin(me.yaw), c = Math.cos(me.yaw), k = clamp(me.pitch, -.9, .5); return clearCam({ p: new T.Vector3(me.x + s * 8.6 * Math.cos(k), me.y + 3.4 - Math.sin(k) * 7, me.z + c * 8.6 * Math.cos(k)), l: new T.Vector3(me.x - s * 2, me.y + 2.4, me.z - c * 2) }); };
function stepPlay(dt) { if (walking) { stepBots(dt); stepHealth(dt); stepParked(dt); stepCrash(dt); hud(); } stepMatch(dt); figBegin(); drawBots(); window.NET?.draw(dt); stepPeople(dt); figEnd(); drawRides(); drawRadar(dt); canopy.visible = walking && me.ch; if (me.ch) { canopy.position.set(me.x, me.y, me.z); canopy.rotation.set(0, me.yaw + Math.PI, me.sway || 0); } }
function endPlay() { if (drv) leaveRide(); if (!match) { bots = []; practice = 'none'; endBoss(); } charges.length = 0; me.ch = false; me.dead = 0; hp = 100; $('down').hidden = true; $('blood').style.opacity = 0; putBack(); $('prac').hidden = true; }

// ---------- what shows on screen while walking
let hudK = ''; function hud(force) {
  const nr = !drv && walking && !me.ch && !me.dead ? nearRide() : null, car = drv ? 'exit' : canChute() ? 'chute' : nr ? 'drive' : '', arm = walking && !drv && !me.ch && !me.dead && !me.sw && !me.pan, fly_ = walking && drv?.k === 'heli', k = [walking, car, nr?.k, arm, fly_, gun, adsOn, match?.ph, me.low, me.sl > 0, me.fast, me.sw, me.pan].join(); if (k === hudK && !force) return; hudK = k;
  $('ctx').hidden = !walking || !car || adsOn; $('ctx').textContent = car === 'exit' ? (fly_ ? 'Jump out' : 'Get out') : car === 'chute' ? 'Parachute' : nr ? RIDE[nr.k].verb : ''; $('ctx').dataset.k = car; $('ctx').className = fly_ ? 'exit fly' : car; for (const i of ['aimB', 'ammo']) $(i).hidden = !arm || !gun; $('fire').hidden = !(arm && gun || fly_); $('hUp').hidden = $('hDn').hidden = !fly_; $('speed').className = fly_ ? 'fly' : '';
  $('jump').hidden = !arm && !(walking && me.sw && !me.dead); $('jump').textContent = me.sw ? 'Up' : 'Jump'; $('duck').hidden = !arm; $('duck').textContent = me.sl > 0 ? 'Sliding' : me.low ? 'Stand' : me.fast ? 'Slide' : 'Crouch'; $('aimB').textContent = gun === 'pistol' ? 'Coin' : gun === 'c4' ? 'Set off' : 'Aim'; $('guns').hidden = !arm; $('speed').hidden = !drv || !walking; $('hpW').hidden = !walking; press($('aimB'), adsOn); $('xh').hidden = !(arm && gun || fly_); if (fly_) { $('xh').style.setProperty('--g', '14px'); $('xh').style.opacity = 1; } $('aim').toggleAttribute('hidden', walking || editing); $('back').toggleAttribute('hidden', !walking || match?.ph === 'wave'); $('playB').toggleAttribute('hidden', walking && match?.ph === 'build'); drawScore(); if (!walking) for (const i of ['scope', 'note']) $(i).hidden = true;
}
function initPlay() {
  initFigures(); scene.add(boardM, poleM, canopy); initRides(); initMore(); initMatch(); $('ctx').addEventListener('pointerdown', e => { e.preventDefault(); audio(); const k = $('ctx').dataset.k; k === 'exit' ? leaveRide() : k === 'chute' ? openChute() : enterRide(); });
  addEventListener('keydown', e => { if (!walking || e.repeat) return; const k = e.key.toLowerCase(); if (k === 'e') drv ? leaveRide() : canChute() ? openChute() : enterRide(); });
}
