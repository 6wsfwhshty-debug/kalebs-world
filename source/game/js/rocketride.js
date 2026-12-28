// Kaleb's World: riding a rocket. Aim a loaded launcher and hold R, then jump off before it goes.
"use strict";
const RK = { t: 0, lk: 0, pad: 0, hold: .9 }, RKT = 10, RKTOP = .1;
RIDE.rk = { n: 'Rocket', verb: 'Ride', geo: merge([
  _cyl(.2, 1.9, 0, 0, 0, 0xf2f4f6, 'z', 24), ringLoft(smoothS([[.94, .2, -.2, .2, 1], [1.2, .17, -.17, .17, 1], [1.45, .09, -.09, .09, 1], [1.58, .01, -.01, .01, 1]], 14), 0xe8543f, 22), _cyl(.206, .1, 0, 0, .62, 0xffd21f, 'z', 24), _cyl(.206, .07, 0, 0, -.62, 0x4a545c, 'z', 24), _cyl(.16, .22, 0, 0, -1.04, 0x59636b, 'z', 20), _cyl(.12, .03, 0, 0, -1.16, 0xff9a3a, 'z', 18),
  ...[0, 1, 2, 3].map(i => { const a = Math.PI / 4 + i * Math.PI / 2; return { g: new T.BoxGeometry(.04, .34, .5), c: 0xe8543f, m: M4(-Math.sin(a) * .34, Math.cos(a) * .34, -.74, 1, 1, 1, 0, 0, a) }; })]).scale(.5, .5, .5),
  w: .5, d: 1.4, h: 1.7, road: 50, land: 50, steer: 1, hp: 1000, mass: .4, tx: .2, tz: .8, pts: [[0, 1.4], [0, -1]], cam: 5.4, rider: [0, 0, 0], num: [] };
{ const m = rideM.rk = new T.InstancedMesh(RIDE.rk.geo, new T.MeshLambertMaterial({ vertexColors: true }), RMAX); m.castShadow = true; m.frustumCulled = false; m.count = 0; m.setColorAt(0, new T.Color(1, 1, 1)); }
// red flashes for the last three seconds: two in the first, four in the next, eight in the last
const rkRate = t => t > 2 ? 2 : t > 1 ? 4 : 8, rkRed = t => t <= 3 && t * rkRate(t) % 1 > .5, rkCol = t => rkRed(t) ? 0xff1206 : 0xffffff;
function rkBeep(o, t, p) { const r = rkRed(t); if (r && !o.red) { if (p) { const d = p.distanceTo(cam.position); if (d < 60) blip(1150 + (3 - t) * 260, .05, .07 * (1 - d / 60)); } else blip(1150 + (3 - t) * 260, .05, .08); } o.red = r; }
const rkReady = () => walking && gun === 'rocket' && adsOn && ammo.rocket > 0 && reT <= 0 && cool <= 0 && !drv && !fly && !me.ch && !me.dead && !me.ej && !me.sw && !me.pan && !TB.hold;
function rkGo() {
  const D = new T.Vector3(); cam.getWorldDirection(D); const O = cam.position.clone(), h = trail(O, D, 4.5); if (h.k && h.t < 4.5) { toast('You need more room in front of you to ride a rocket.'); return; }
  if (endless()) ammo.rocket = Math.max(ammo.rocket, 1); else ammo.rocket--; const yaw = Math.atan2(D.x, D.z), p = clamp(-Math.asin(clamp(D.y, -1, 1)), -1.2, 1.2);
  adsOn = false; firing = false; liftK = 0; calm(); drv = { k: 'rk', ty: 0, x: O.x + D.x * 1.2, y: O.y - .35 + Math.max(0, D.y) * 1.2, z: O.z + D.z * 1.2, yaw, pitch: p, roll: 0, ay: yaw, ap: p, v: 16, vy: 0, ax: 0, wv: 0, st: 0, lx: 0, ly: 0, cy: yaw, hp: 1000, spin: 1, th: .6, ab: 0, c: 0xffffff, t: RKT, sp: 1 };
  startFly(null, .3); play('rocket', { vol: 1, wet: .35 }); puff(O.clone().addScaledVector(D, .4), 12, 0xcfcac0, 3, .5, 2.6, 1); shake = Math.max(shake, .35); buzz(.8, .6, 220); scare = 8; motor(true); drawAmmo(); hud(true); toast(PAD.on ? 'Steer with the right stick. Press Y to jump off before it blows up!' : 'Steer with the mouse. Press E or Space to jump off before it blows up!');
}
function rkFly(c, gas, dt) {
  c.t -= dt; rkBeep(c, c.t); c.c = rkCol(c.t); const j = keys[' '] || liftK > 0; if (!j) c.sp = 0; else if (!c.sp) return rkOff(); if (c.t <= 0) return rkBoom(c, new T.Vector3(c.x, c.y, c.z));
  c.ay -= c.st * 1.9 * dt; const e = wrapA(c.ay - c.yaw), k = 1 - Math.exp(-dt * 5); c.yaw += clamp(e * k, -2.6 * dt, 2.6 * dt); c.pitch += clamp((c.ap - c.pitch) * k, -2.4 * dt, 2.4 * dt); c.roll = lerp(c.roll, clamp(-e * .9, -.8, .8), 1 - Math.exp(-dt * 6)); if (c.y > 330) c.ap = Math.max(c.ap, .05);
  c.v += clamp((gas > .1 ? 50 : gas < -.1 ? 22 : 36) - c.v, -24 * dt, 34 * dt); c.th = .35 + c.v / 80; c.ab = gas > .1 ? 1 : 0;
  const D = jetDir(c.yaw, c.pitch), P = new T.Vector3(c.x, c.y, c.z), l = c.v * dt, h = trail(P, D, l + .9); h.glass.forEach(g => shatter(g, P, D)); if (h.k) return rkBoom(c, h.p.clone(), h); P.addScaledVector(D, l); c.x = clamp(P.x, -HF + 6, HF - 6); c.y = P.y; c.z = clamp(P.z, -HF + 6, HF - 6);
  const B = P.addScaledVector(D, -.72); puff(B, 1, 0xb9b4ac, .5, .3, 1.4, .8); if (Math.random() < .85) puff(B, 1, 0xffa040, .4, .28, .5, .13, 1); shake = Math.max(shake, .035);
}
// it goes off with you on it
function rkBoom(c, p, h) {
  drv = null; motor(false); const D = jetDir(c.yaw, c.pitch); Object.assign(me, { x: c.x, y: c.y + .2, z: c.z, yaw: c.yaw + Math.PI, pitch: 0, vy: 0, on: false, top: c.y }); pushOut(me); const o = { dmg: 2, red: 1 }; if (h?.k === 'peer') { NET.hit(h.b, 150, 'body', p.clone()); o.dmg = .6; }
  boom(p.addScaledVector(D, h ? -.1 : 0), 4.05, o); hurtMe(400); RK.lk = 1; if (!me.dead) { startFly(null, .3); startReload(); } hud(true);
}
// jump off, and the rocket carries on without you for whatever time it has left
function rkOff() {
  const c = drv; if (!c) return; drv = null; motor(false); RK.lk = 1; const D = jetDir(c.yaw, c.pitch); calm(); Object.assign(me, { x: c.x, y: c.y + .5, z: c.z, yaw: c.yaw + Math.PI, pitch: clamp(-c.pitch, -1, .6), on: false, top: c.y + .5 }); pushOut(me); me.vx = D.x * c.v * .3; me.vz = D.z * c.v * .3; me.vy = 6.5; wantJump = false; liftK = 0; if (!walking) return;
  const M = new T.Vector3(c.x, c.y, c.z).addScaledVector(D, .6), v = D.clone().multiplyScalar(c.v), t = Math.max(.05, c.t); shots.push({ k: 'r', p: M, v, t, r: 4.05, jm: 1, rk: { red: c.red }, o: { dmg: 2, red: 1, safe: 1 } }); window.NET?.shot('k', M, v, Math.round(t * 100) / 100);
  if (!me.dead) { startFly(null, .3); startReload(); if (canChute()) toast(PAD.on ? 'Press Y again for your parachute.' : 'Press E again for your parachute.'); } hud(true);
}
// rockets flying with nobody on them, drawn like the ones that have a rider
const rkLoose = () => shots.filter(s => s.rk).map(s => { const l = s.v.length() || 1; return Object.assign(s.rk, { k: 'rk', x: s.p.x, y: s.p.y, z: s.p.z, yaw: Math.atan2(s.v.x, s.v.z), pitch: -Math.asin(clamp(s.v.y / l, -1, 1)), roll: 0, c: rkCol(s.t) }); });
const rkCam = () => { const c = drv, D = jetDir(c.ay, clamp(c.ap, -1.15, 1.15)), R = RIDE.rk.cam + c.v * .03, P = new T.Vector3(c.x - D.x * R, c.y + 1.75 - D.y * R, c.z - D.z * R); P.y = Math.max(P.y, Math.max(0, hAt(P.x, P.z)) + .6); return { p: clearCam({ p: P, l: P }).p, l: new T.Vector3(P.x + D.x * 60, P.y + D.y * 60, P.z + D.z * 60) }; };
// words that glow at the bottom of the launcher's sight while you hold R, in the sight's own color
const rkText = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: dot.material.color.clone(), depthTest: false, depthWrite: false, transparent: true })); rkText.renderOrder = 3; rkText.visible = false;
function rkSight() {
  rkText.visible = RK.t > 0 && gun === 'rocket' && dot.visible; if (!rkText.visible) return; const m = rkText.material; if (!m.map) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1024; c.height = 144; g.font = '800 112px "Overpass","Avenir Next",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = g.shadowColor = '#ffb01f'; g.shadowBlur = 18; g.fillText('Rocket Ride Ready', 512, 80, 984); m.map = new T.CanvasTexture(c); m.map.colorSpace = T.SRGBColorSpace; m.needsUpdate = true; vmG.add(rkText); }
  const s = GUNS.rocket.sight, w = .1; rkText.position.set(s[0], s[1] - .0345, RET.rocket.z - .01); rkText.scale.set(w, w * 144 / 1024, 1); m.opacity = dot.material.opacity;
}
function stepRk(dt) {
  for (const s of shots) if (s.rk) rkBeep(s.rk, s.t, s.p);
  const e = RK.el ??= (() => { const c = document.createElement('style'); c.textContent = '#ctx.rk{opacity:0;pointer-events:none}#rk.on b span{font-size:34px;line-height:1}#rk{position:fixed;left:50%;bottom:34px;transform:translateX(-50%);width:270px;text-align:center;color:#fff;font-weight:800;font-size:18px;text-shadow:0 1px 3px #000;z-index:2;pointer-events:none}#rk.on{bottom:auto;top:74px}#rk[hidden]{display:none}#rk div{height:12px;margin-top:4px;border-radius:7px;background:#0a1626aa;border:2px solid #fff;overflow:hidden}#rk i{display:block;height:100%;background:#ffd21f}#rk.red i{background:#ff2a1a}#rk.red b{color:#ff6a58}'; document.head.append(c); const d = document.createElement('div'); d.id = 'rk'; d.hidden = true; d.innerHTML = '<b></b><div><i></i></div>'; document.body.append(d); return d; })();
  const on = drv?.k === 'rk' && walking, ok = rkReady(), h = keys.r || RK.pad; if (!h) RK.lk = 0; RK.t = ok && h && !RK.lk ? RK.t + dt : 0; if (RK.t >= RK.hold) { RK.t = 0; RK.lk = 1; rkGo(); }
  e.hidden = !on && (!ok || RK.t > 0); if (e.hidden) return; e.className = (on ? 'on' : '') + (on && rkRed(drv?.t ?? 9) ? ' red' : ''); const w = on ? `<span>${Math.max(0, Math.ceil(drv?.t ?? 0))}</span><br>${PAD.on ? PAD.ps ? 'Triangle' : 'Y' : 'E or Space'} to jump off` : PAD.on ? `Hold ${PAD.ps ? 'Square' : 'X'} to ride the rocket` : 'Hold R to ride the rocket'; if (RK.w !== w) e.firstChild.innerHTML = RK.w = w; e.querySelector('i').style.width = clamp(on ? (drv?.t ?? 0) / RKT : RK.t / RK.hold, 0, 1) * 100 + '%';
}
