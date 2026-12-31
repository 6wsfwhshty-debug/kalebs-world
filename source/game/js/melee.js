// Kaleb's World: melee. Fists, and hitting with the gun in your hands. New weapons only need a line in MEL and a pose.
"use strict";
// dmg: damage. reach: meters from your eyes. dt: time between hits. hit: when it lands. slow: how long the enemy forgets to shoot
const MEL = { fist: { n: 'Fists', dmg: 34, reach: 2.2, dt: .40, hit: .10, slow: .5 }, whip: { n: 'Pistol whip', dmg: 45, reach: 2.2, dt: .52, hit: .12, slow: .7 }, butt: { n: 'Gun butt', dmg: 60, reach: 2.4, dt: .68, hit: .15, slow: 1 },
  stick: { n: 'Stick', dmg: 42, reach: 2.7, dt: .42, hit: .13, slow: .6, s: 'thwack', kb: 1 }, bat: { n: 'Metal bat', dmg: 90, reach: 2.8, dt: .62, hit: .19, slow: 1.4, s: 'clang', kb: 2.6 }, crow: { n: 'Crowbar', dmg: 78, reach: 2.6, dt: .50, hit: .16, slow: 1, s: 'clonk', kb: 1.3, rip: 5 }, pan: { n: 'Frying pan', dmg: 72, reach: 2.4, dt: .54, hit: .17, slow: 1.8, s: 'gong', kb: 1.7 } }, MARC = .62;
const ML = { t: 9, k: 'fist', side: 0, did: true, n: 0, held: false };
const meleeKind = () => GUNS[gun]?.mel ? gun : !gun || gun === 'nade' || gun === 'c4' || gun === 'sauce' ? 'fist' : gun === 'p9' || gun === 'pistol' || GUNS[gun].pst ? 'whip' : 'butt', canMelee = () => walking && !fly && !drv && !me.dead && !me.ch && !me.ej && !me.sw && !me.pan && !me.bus && !me.tr && !me.apart && !TB.hold && !HU.eat;
function meleeGo() {
  if (!canMelee() || ML.t < MEL[ML.k].dt) return; audio(); ML.k = meleeKind(); ML.side = GUNS[gun]?.mel ? 0 : gun ? 1 : ML.n & 1; ML.n++; ML.t = 0; ML.did = false; if (adsOn) { adsOn = false; hud(true); } if (reT > 0) { reT = 0; rlStop(); drawAmmo(); } if (gun) cool = Math.max(cool, MEL[ML.k].dt); play('swish', { vol: .5, wet: .06, rate: ML.k === 'butt' ? .8 : 1.05 });
}
// who is in reach: the one under the crosshair, or else the closest one in front of you
function meleeAim(O, D, reach) {
  const who = d => { const h = trail(O, d, reach), k = folkOn(O, d, h.t); return k ? { f: k.f, p: k.p, d } : h.k === 'bot' || h.k === 'peer' ? { h, d } : null; }, one = who(D); if (one) return one;
  const L = []; const add = (q, up) => { const v = new T.Vector3(q.x, q.y + up, q.z).sub(O), l = v.length(); if (l > reach + .5) return; v.divideScalar(l); const n = Math.hypot(v.x, v.z) * l, a = Math.acos(clamp((v.x * D.x + v.z * D.z) / Math.max(1e-4, Math.hypot(v.x, v.z) * Math.hypot(D.x, D.z)), -1, 1)); if (Math.abs(v.y - D.y) < 1.1 && (a < MARC || n < .9 && a < 1.3) || n < .35) L.push([a + l * .2, v]); }; for (const b of bots) if (!b.dead) add(b, 1.2); for (const f of folk) if (f.on && !f.rag) add(f, 1.2); if (window.NET?.on) for (const p of NET.foes()) add(p, 1.2); L.sort((a, b) => a[0] - b[0]); for (const [, v] of L) { const h = who(v); if (h) return h; } return null;
}
function meleeHit() {
  const M = MEL[ML.k], O = cam.position.clone(), D = new T.Vector3(); cam.getWorldDirection(D); const q = meleeAim(O, D, M.reach), thud = p => { play(M.s || (ML.k === 'fist' ? 'punch' : 'clonk'), { p, vol: .9, wet: M.s ? .2 : .08 }); shake = Math.max(shake, .12); };
  if (q?.f) { thud(q.p); { const kb = M.kb || 1; killFolk(q.f, { x: q.d.x * 3.4 * kb, y: 1.1 * kb, z: q.d.z * 3.4 * kb }, q.p); if (ML.k === 'stick') stickSnap(); } return hitMark(true, false); }
  if (q) { const { h, d } = q, b = h.b, back = !b.bars && !b.rcOf && !b.k && b.yaw !== undefined && Math.sin(b.yaw) * d.x + Math.cos(b.yaw) * d.z > .55, dmg = M.dmg * (back ? 2 : 1); thud(h.p); if (ML.k === 'stick') ML.hit = { b, t: performance.now() }; if (h.k === 'peer') NET.hit(b, dmg, 'body', h.p); else { if (b.cool !== undefined && !b.boss) { b.cool = Math.max(b.cool, M.slow); b.burst = 0; } hitTarget(b, dmg, 'body', h.p); } return; }
  const h = trail(O, D, M.reach); if (h.glass.length) return shatter(h.glass[0], O, D); if (!h.k) return; strike(h, D, !M.rip); for (let i = 1; i < (M.rip || 0); i++) strike(h, D, h.k !== 'obj' || i > 1); if (h.k === 'car') crime(1); if (h.k === 'park' && h.c.cop) crime(1.5); if (h.k !== 'sea') thud(h.p);
}
function stepMelee(dt) {
  if (XT.parry) pryShots();
  if (ML.hit) { if (ML.hit.b.dead) stickSnap(); else if (performance.now() - ML.hit.t > 1500) ML.hit = null; } ML.t += dt; if (!ML.did && ML.t >= MEL[ML.k].hit) { ML.did = true; if (canMelee()) meleeHit(); } if (gun || !walking) return; if (firing && !ML.held && !(lift?.in && panHov !== null)) { ML.held = true; meleeGo(); } if (!firing) ML.held = false;
}
// ---------- what you see. Each row: time, then moves and turns
const MLP = { butt: [[0, 0, 0, 0, 0, 0, 0], [.09, .05, .03, .09, .10, -.50, -.10], [.17, -.17, .07, -.16, .16, 1.15, .42], [.27, -.20, .04, -.10, .10, 1.28, .46], [.68, 0, 0, 0, 0, 0, 0]], whip: [[0, 0, 0, 0, 0, 0, 0], [.08, .06, .13, .10, .75, -.20, -.25], [.15, -.12, .03, -.20, -.55, .45, .55], [.23, -.13, -.02, -.17, -.62, .50, .60], [.52, 0, 0, 0, 0, 0, 0]] };
const mlPose = () => GUNS[ML.k]?.mel ? gun === ML.k && ML.t < MEL[ML.k].dt ? rlAt(SWG.of(ML.k), ML.t) : null : MLP[ML.k] && ML.t < MEL[ML.k].dt ? rlAt(MLP[ML.k], ML.t) : null;
// a closed fist, palm down, knuckles forward, with the sleeve behind it
const FISTR = [ell(0, .002, .006, .041, .022, .040, GL), ell(0, .006, .040, .030, .024, .034, GL), ...[0, 1, 2, 3].flatMap(i => { const x = -.030 + i * .0200, l = [0, .004, .001, -.006][i], r = [.0112, .0116, .0112, .0100][i]; return finger([x, .010, -.020], [x, .008, -.050 - l], [x, -.022, -.050 - l], [x, -.026, -.020], r, FSK); }), ...finger([-.036, -.004, .010], [-.045, -.018, -.022], [-.030, -.034, -.044], [.002, -.037, -.042], .0112, FSK)], FSLV = [pipe([[0, .004, .052], [.004, -.006, .080], [.016, -.034, .14], [.036, -.080, .22], [.060, -.135, .31], [.085, -.19, .42]], [.0335, .0375, .042, .048, .055, .060], 0xffffff, 16, .22)];
const FST = { g: null, H: [] }; function fistBuild() { FST.g = new T.Group(); for (const s of [1, -1]) { const g = new T.Group(); g.add(new T.Mesh(merge(FISTR), gunMat), new T.Mesh(merge(FSLV), sleeveMat)); g.scale.x = s; FST.g.add(g); FST.H.push(g); } vm.add(FST.g); }
const FK = [[0, 0, 0, 0, 0, 0], [.05, .015, -.02, .06, .1, 0], [.12, -.125, .125, -.27, -.10, .30], [.17, -.125, .118, -.25, -.10, .30], [.40, 0, 0, 0, 0, 0]];
// your fists: up when your hands are empty, or one jab past whatever you hold
function drawFists(dt) {
  if (!FST.g) fistBuild(); const hit = ML.k === 'fist' && ML.t < MEL.fist.dt, on = !!HANDS.on && !JB.o && (!gun || hit); FST.g.visible = on; vmG.visible = !!gun; if (!on && gun) return; const b = Math.sin(me.bob) * .010, c = Math.cos(me.bob * .5) * .012, br = Math.sin(U.time.value * 1.7) * .004, tall = W0 < H0;
  FST.H.forEach((g, i) => { const s = i ? -1 : 1, p = hit && ML.side === i ? rlAt(FK, ML.t) : [0, 0, 0, 0, 0]; g.visible = !gun || i === 1; g.position.set(s * ((tall ? .10 : .20) + p[0]) + c, -.20 + p[1] + b * s + br - dip * .3 - me.cr * .01 - (gun ? .16 * (1 - smooth(0, .08, ML.t) + smooth(.2, .4, ML.t)) : 0), -.44 + p[2]); g.rotation.set(.55 + p[3] * 2.5 - (me.fast ? .25 : 0) - (hit && ML.side === i ? .45 * smooth(0, .12, ML.t) * (1 - smooth(.17, .4, ML.t)) : 0), s * (.30 + p[4] * .5), s * lerp(-.75, -.1, hit && ML.side === i ? smooth(0, .12, ML.t) * (1 - smooth(.17, .4, ML.t)) : 0)); });
  if (gun) return; sleeveMat.color.setHex(TB.mine !== undefined ? TCOL[TB.mine] : TEAM.a); sleeveMat.color.multiplyScalar(.85); $('scope').hidden = true; $('xh').style.setProperty('--g', '9px'); $('xh').style.opacity = JB.o ? 0 : .75; if (fly) return; vmCam.aspect = W0 / H0; vmCam.fov = tall ? 60 : 46; vmCam.updateProjectionMatrix(); vmH.intensity = lerp(1.4, .5, U.night.value); vmL.intensity = lerp(2.6, .7, U.night.value); dot.visible = lens.visible = flash.visible = false; R3.autoClear = false; R3.clearDepth(); R3.render(vm, vmCam); R3.autoClear = true;
}
// how far into the swing a figure is, 0 to 1 and back
const mlSwing = b => b.ml < .45 ? Math.sin(Math.PI * Math.pow(clamp(b.ml / .45, 0, 1), .6)) : 0;
// ---------- sending things back: a swing that meets a rocket, a grenade or a bullet returns it to where you look
const PRY = { fz: 0, t: -1e4, el: null, by: new Map(), buf: null, d: null }, pryOn = () => !!XT.parry && walking && ML.t < .3 && canMelee();
const pryLoad = async u => { try { audio(); const b = Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0)); PRY.buf = await AC.decodeAudioData(b.buffer); return true; } catch { PRY.buf = null; return false; } };
try { PRY.d = localStorage.getItem('gw:psnd'); } catch { }
// your own sound for it, kept on this computer
function pryPick(done) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'audio/*'; i.onchange = () => { const f = i.files[0]; if (!f) return; if (f.size > 1e6) return toast('That sound is too big. Pick one under 1 MB.'); const r = new FileReader(); r.onload = async () => { if (!await pryLoad(r.result)) { if (PRY.d) pryLoad(PRY.d); return toast('That file is not a sound this game can play.'); } PRY.d = r.result; try { localStorage.setItem('gw:psnd', r.result); } catch { toast('It works now, but there was no room to save it.'); } prySound(); done(); }; r.readAsDataURL(f); }; i.click();
}
function pryDrop() { PRY.d = PRY.buf = null; try { localStorage.removeItem('gw:psnd'); } catch { } prySound(); }
function prySound() { if (PRY.d && !PRY.buf) pryLoad(PRY.d); if (PRY.buf) { SND.b.parryU = [PRY.buf]; play('parryU', { vol: .95, wet: .1, vary: 0 }); } else play('parry', { vol: .95, wet: .2 }); }
function pryFx(p) {
  chunk(p, 12, 0xffe08a, 7, .045); puff(p, 3, 0xfff2c0, 1, .5, .5, .16, 1); const n = performance.now(); if (n - PRY.t < 140) return; prySound(); shake = Math.max(shake, .4); sty('Parry', 100, '#8fe8ff'); if (n - PRY.t > 450) { if (!window.NET?.on) PRY.fz = .09; if (!matchMedia('(prefers-reduced-motion:reduce)').matches) { const e = PRY.el ??= (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:2;background:#fff;opacity:0;pointer-events:none'; document.body.append(d); return d; })(); e.animate([{ opacity: .42 }, { opacity: 0 }], { duration: 160, easing: 'ease-out' }); } } PRY.t = n;
}
function pryShots() {
  if (!pryOn()) return; const E = cam.position.clone(), D = new T.Vector3(); cam.getWorldDirection(D); const fl = Math.hypot(D.x, D.z) || 1e-4;
  for (const s of [...shots]) {
    if (s.rk || s.k === 'x' || s.pn === ML.n) continue; const R = s.p.clone().sub(E), d = R.length(), sp = s.v.length(), fr = Math.hypot(R.x, R.z), face_ = (R.x * D.x + R.z * D.z) / (fl * (fr || 1e-4)), t = sp > 1 ? -R.dot(s.v) / (sp * sp) : -1; if (!(d < 3.6 || t > 0 && t < .11 && R.clone().addScaledVector(s.v, t).length() < 2.2) || face_ < .25 && fr > .9) continue;
    const i = shots.indexOf(s); if (i < 0) continue; shots.splice(i, 1); window.NET?.shotGone(s); const M = E.clone().addScaledVector(D, .9), h = trail(E, D, 400), v = h.p.clone().sub(M); if (h.t < 1.2 || v.dot(D) <= 0) v.copy(D); v.normalize().multiplyScalar(s.k === 'c' ? 32 : clamp(sp * 1.5, 75, 200));
    if (s.k === 'c') shots.push({ k: 'c', p: M, v, t: 8, pn: ML.n }); else { shots.push({ k: s.k === 'n' ? 'n' : 'r', par: 1, pn: ML.n, p: M, v, t: 8, r: Math.max(s.r || 0, 4.05), jm: 1, o: { dmg: Math.max(s.o?.dmg || 0, 2), red: 1, safe: 1 } }); window.NET?.shot('r', M, v); } pryFx(M);
  }
}
// a bullet that would have hit you. True means it did not
function pryHit(q, dmg) {
  if (!pryOn()) return false; const E = cam.position.clone(), D = new T.Vector3(); cam.getWorldDirection(D); let to = null; if (q) { to = new T.Vector3(q.x, (q.y ?? me.y) + (q.boss ? 1.6 : 1.2), q.z).sub(E).normalize(); if (to.x * D.x + to.z * D.z < .15 * Math.hypot(to.x, to.z) * Math.hypot(D.x, D.z)) return false; }
  const n = performance.now(), k = q || PRY; if (n - (PRY.by.get(k) || -1e4) < 70) return true; if (PRY.by.size > 60) PRY.by.clear(); PRY.by.set(k, n); let d = D, h = trail(E, D, 400); if (to && h.k !== 'bot' && h.k !== 'peer') { const g = trail(E, to, 400); if (g.k === 'bot' || g.k === 'peer') { h = g; d = to; } }
  const M = E.clone().addScaledVector(d, .9), P = clamp(dmg * 5, 50, 150); streak(M, h.p, 2); window.NET?.tracer(M, h.p, 'rifle', 0); h.glass.slice(0, 3).forEach(g => shatter(g, E, d)); if (h.k === 'peer') NET.hit(h.b, P, 'body', h.p); else if (h.k === 'bot') hitTarget(h.b, P, 'body', h.p); else strike(h, d, true); pryFx(M); return true;
}
// a friend's rocket can go off on their computer before your swing gets there. If you were swinging at it, it still counts
function pryBlast(q) {
  if (!pryOn()) return false; const E = cam.position.clone(), D = new T.Vector3(), R = q.clone().sub(E); cam.getWorldDirection(D); const fr = Math.hypot(R.x, R.z); if (R.length() > 4.5 || fr > .9 && (R.x * D.x + R.z * D.z) / (fr * (Math.hypot(D.x, D.z) || 1e-4)) < .1) return false;
  const M = E.clone().addScaledVector(D, .9), v = D.clone().multiplyScalar(80); shots.push({ k: 'r', par: 1, pn: ML.n, p: M, v, t: 8, r: 4.05, jm: 1, o: { dmg: 2, red: 1, safe: 1 } }); window.NET?.shot('r', M, v); pryFx(M); return true;
}
