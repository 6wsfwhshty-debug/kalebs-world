// Kaleb's World: melee. Fists, and hitting with the gun in your hands. New weapons only need a line in MEL and a pose.
"use strict";
// dmg: damage. reach: meters from your eyes. dt: time between hits. hit: when it lands. slow: how long the enemy forgets to shoot
const MEL = { fist: { n: 'Fists', dmg: 34, reach: 2.2, dt: .40, hit: .10, slow: .5 }, whip: { n: 'Pistol whip', dmg: 45, reach: 2.2, dt: .52, hit: .12, slow: .7 }, butt: { n: 'Gun butt', dmg: 60, reach: 2.4, dt: .68, hit: .15, slow: 1 } }, MARC = .62;
const ML = { t: 9, k: 'fist', side: 0, did: true, n: 0, held: false };
const meleeKind = () => !gun || gun === 'nade' || gun === 'c4' || gun === 'sauce' ? 'fist' : gun === 'p9' || gun === 'pistol' ? 'whip' : 'butt', canMelee = () => walking && !fly && !drv && !me.dead && !me.ch && !me.ej && !me.sw && !me.pan && !me.bus && !me.tr && !me.apart && !TB.hold && !HU.eat;
function meleeGo() {
  if (!canMelee() || ML.t < MEL[ML.k].dt) return; audio(); ML.k = meleeKind(); ML.side = gun ? 1 : ML.n & 1; ML.n++; ML.t = 0; ML.did = false; if (adsOn) { adsOn = false; hud(true); } if (reT > 0) { reT = 0; rlStop(); drawAmmo(); } if (gun) cool = Math.max(cool, MEL[ML.k].dt); play('swish', { vol: .5, wet: .06, rate: ML.k === 'butt' ? .8 : 1.05 });
}
// who is in reach: the one under the crosshair, or else the closest one in front of you
function meleeAim(O, D, reach) {
  const who = d => { const h = trail(O, d, reach), k = folkOn(O, d, h.t); return k ? { f: k.f, p: k.p, d } : h.k === 'bot' || h.k === 'peer' ? { h, d } : null; }, one = who(D); if (one) return one;
  const L = []; const add = (q, up) => { const v = new T.Vector3(q.x, q.y + up, q.z).sub(O), l = v.length(); if (l > reach + .5) return; v.divideScalar(l); const n = Math.hypot(v.x, v.z) * l, a = Math.acos(clamp((v.x * D.x + v.z * D.z) / Math.max(1e-4, Math.hypot(v.x, v.z) * Math.hypot(D.x, D.z)), -1, 1)); if (Math.abs(v.y - D.y) < 1.1 && (a < MARC || n < .9 && a < 1.3) || n < .35) L.push([a + l * .2, v]); }; for (const b of bots) if (!b.dead) add(b, 1.2); for (const f of folk) if (f.on && !f.rag) add(f, 1.2); if (window.NET?.on) for (const p of NET.foes()) add(p, 1.2); L.sort((a, b) => a[0] - b[0]); for (const [, v] of L) { const h = who(v); if (h) return h; } return null;
}
function meleeHit() {
  const M = MEL[ML.k], O = cam.position.clone(), D = new T.Vector3(); cam.getWorldDirection(D); const q = meleeAim(O, D, M.reach), thud = p => { play(ML.k === 'fist' ? 'punch' : 'clonk', { p, vol: .9, wet: .08 }); shake = Math.max(shake, .12); };
  if (q?.f) { thud(q.p); killFolk(q.f, { x: q.d.x * 3.4, y: 1.1, z: q.d.z * 3.4 }, q.p); return hitMark(true, false); }
  if (q) { const { h, d } = q, b = h.b, back = !b.bars && !b.rcOf && !b.k && b.yaw !== undefined && Math.sin(b.yaw) * d.x + Math.cos(b.yaw) * d.z > .55, dmg = M.dmg * (back ? 2 : 1); thud(h.p); if (h.k === 'peer') NET.hit(b, dmg, 'body', h.p); else { if (b.cool !== undefined && !b.boss) { b.cool = Math.max(b.cool, M.slow); b.burst = 0; } hitTarget(b, dmg, 'body', h.p); } return; }
  const h = trail(O, D, M.reach); if (h.glass.length) return shatter(h.glass[0], O, D); if (!h.k) return; strike(h, D, true); if (h.k === 'car') crime(1); if (h.k === 'park' && h.c.cop) crime(1.5); if (h.k !== 'sea') thud(h.p);
}
function stepMelee(dt) {
  ML.t += dt; if (!ML.did && ML.t >= MEL[ML.k].hit) { ML.did = true; if (canMelee()) meleeHit(); } if (gun || !walking) return; if (firing && !ML.held && !(lift?.in && panHov !== null)) { ML.held = true; meleeGo(); } if (!firing) ML.held = false;
}
// ---------- what you see. Each row: time, then moves and turns
const MLP = { butt: [[0, 0, 0, 0, 0, 0, 0], [.09, .05, .03, .09, .10, -.50, -.10], [.17, -.17, .07, -.16, .16, 1.15, .42], [.27, -.20, .04, -.10, .10, 1.28, .46], [.68, 0, 0, 0, 0, 0, 0]], whip: [[0, 0, 0, 0, 0, 0, 0], [.08, .06, .13, .10, .75, -.20, -.25], [.15, -.12, .03, -.20, -.55, .45, .55], [.23, -.13, -.02, -.17, -.62, .50, .60], [.52, 0, 0, 0, 0, 0, 0]] };
const mlPose = () => MLP[ML.k] && ML.t < MEL[ML.k].dt ? rlAt(MLP[ML.k], ML.t) : null;
// a closed fist, palm down, knuckles forward, with the sleeve behind it
const FISTR = [ell(0, .002, .006, .041, .022, .040, GL), ell(0, .006, .040, .030, .024, .034, GL), ...[0, 1, 2, 3].flatMap(i => { const x = -.030 + i * .0200, l = [0, .004, .001, -.006][i], r = [.0112, .0116, .0112, .0100][i]; return finger([x, .010, -.020], [x, .008, -.050 - l], [x, -.022, -.050 - l], [x, -.026, -.020], r, FSK); }), ...finger([-.036, -.004, .010], [-.045, -.018, -.022], [-.030, -.034, -.044], [.002, -.037, -.042], .0112, FSK)], FSLV = [pipe([[0, .004, .052], [.004, -.006, .080], [.016, -.034, .14], [.036, -.080, .22], [.060, -.135, .31], [.085, -.19, .42]], [.0335, .0375, .042, .048, .055, .060], 0xffffff, 16, .22)];
const FST = { g: null, H: [] }; function fistBuild() { FST.g = new T.Group(); for (const s of [1, -1]) { const g = new T.Group(); g.add(new T.Mesh(merge(FISTR), gunMat), new T.Mesh(merge(FSLV), sleeveMat)); g.scale.x = s; FST.g.add(g); FST.H.push(g); } vm.add(FST.g); }
const FK = [[0, 0, 0, 0, 0, 0], [.05, .015, -.02, .06, .1, 0], [.12, -.125, .125, -.27, -.10, .30], [.17, -.125, .118, -.25, -.10, .30], [.40, 0, 0, 0, 0, 0]];
// your fists: up when your hands are empty, or one jab past whatever you hold
function drawFists(dt) {
  if (!FST.g) fistBuild(); const hit = ML.k === 'fist' && ML.t < MEL.fist.dt, on = !!HANDS.on && (!gun || hit); FST.g.visible = on; vmG.visible = !!gun; if (!on && gun) return; const b = Math.sin(me.bob) * .010, c = Math.cos(me.bob * .5) * .012, br = Math.sin(U.time.value * 1.7) * .004, tall = W0 < H0;
  FST.H.forEach((g, i) => { const s = i ? -1 : 1, p = hit && ML.side === i ? rlAt(FK, ML.t) : [0, 0, 0, 0, 0]; g.visible = !gun || i === 1; g.position.set(s * ((tall ? .10 : .20) + p[0]) + c, -.20 + p[1] + b * s + br - dip * .3 - me.cr * .01 - (gun ? .16 * (1 - smooth(0, .08, ML.t) + smooth(.2, .4, ML.t)) : 0), -.44 + p[2]); g.rotation.set(.55 + p[3] * 2.5 - (me.fast ? .25 : 0) - (hit && ML.side === i ? .45 * smooth(0, .12, ML.t) * (1 - smooth(.17, .4, ML.t)) : 0), s * (.30 + p[4] * .5), s * lerp(-.75, -.1, hit && ML.side === i ? smooth(0, .12, ML.t) * (1 - smooth(.17, .4, ML.t)) : 0)); });
  if (gun) return; sleeveMat.color.setHex(TB.mine !== undefined ? TCOL[TB.mine] : TEAM.a); sleeveMat.color.multiplyScalar(.85); $('scope').hidden = true; $('xh').style.setProperty('--g', '9px'); $('xh').style.opacity = .75; if (fly) return; vmCam.aspect = W0 / H0; vmCam.fov = tall ? 60 : 46; vmCam.updateProjectionMatrix(); vmH.intensity = lerp(1.4, .5, U.night.value); vmL.intensity = lerp(2.6, .7, U.night.value); dot.visible = lens.visible = flash.visible = false; R3.autoClear = false; R3.clearDepth(); R3.render(vm, vmCam); R3.autoClear = true;
}
// how far into the swing a figure is, 0 to 1 and back
const mlSwing = b => b.ml < .45 ? Math.sin(Math.PI * Math.pow(clamp(b.ml / .45, 0, 1), .6)) : 0;
