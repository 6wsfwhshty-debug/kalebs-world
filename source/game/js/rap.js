// Kaleb's World: the ones who come with extras. Some bring a gun, and one brings a microphone.
"use strict";
// ---------- what each one carries. d: damage, c: seconds between shots, r: how close it wants to be
const CGUN = { rifle: { d: 15, c: .16, r: 30, s: .022 }, sniper: { d: 150, c: 2.1, r: 70, s: .004 }, shot: { d: 78, c: 1.15, r: 11, s: .02 }, rocket: { d: 0, c: 2.9, r: 38, s: .015 }, p9: { d: 34, c: .4, r: 24, s: .02 } }, CGK = Object.keys(CGUN);
// how many have come so far, kept between games: every 7th is armed and every 20th is the MC. When both land together he gets both
function catKind() { let n = 0; try { n = +localStorage.getItem('gw:cn') || 0; } catch { } n = (Math.floor(n) || 0) + 1; try { localStorage.setItem('gw:cn', n); } catch { } return { mc: n % 20 === 0 ? 1 : 0, gk: n % 7 === 0 ? CGK[Math.random() * CGK.length | 0] : '' }; }
function catArm(c) { if (!c.gk || !vmM[c.gk]) return; const g = c.gm = new T.Group(), m = new T.Mesh(vmM[c.gk].geometry, gunMat); g.add(m); if (slM[c.gk]) { const s = new T.Mesh(slM[c.gk].geometry, gunMat); g.add(s); } g.scale.setScalar(c.gk === 'p9' ? 1.7 : 1.25); g.visible = false; scene.add(g); }
const _cg = new T.Vector3();
function catGunPose(c, sc) {
  if (!c.gm) return; const b = c.b && !(c.b.dead > 0) ? c.b : null; let D; if (b) D = eyeAt(b, 1).sub(_cg.set(c.x, c.y + .62, c.z)).normalize(); else D = new T.Vector3(c.dx || 0, 0, c.dz || 1).normalize(); c.gd = c.gd ? c.gd.lerp(D, .25).normalize() : D.clone(); c.gq = Math.max(0, (c.gq || 0) - .09);
  const v = new T.Vector3(cam.position.x - c.x, 0, cam.position.z - c.z).normalize(), g = c.gm; g.visible = c.g.visible && !c.leap; g.position.set(c.x, c.y + (c.mc ? .78 : .60) * sc, c.z).addScaledVector(v, .16).addScaledVector(c.gd, .16 - c.gq * .16); g.lookAt(g.position.x - c.gd.x, g.position.y - c.gd.y, g.position.z - c.gd.z);
}
const catMuz = c => { const m = MUZ[c.gk], k = c.gm ? c.gm.scale.x : 1.3, D = c.gd || new T.Vector3(0, 0, 1); return new T.Vector3(c.x, c.y + .62, c.z).addScaledVector(D, .2 - m[2] * k); };
function catBang(c, M, to) { c.gq = 1; const s = shotAt[c.gk]; play(s[0], { p: M, vol: s[1] * .55, ref: 11 }); puff(M, 1, 0xffc070, .3, .3, .5, .07, 1); if (to) streak(M, to, c.gk === 'sniper' ? 1.6 : 1); }
// one shot at b. k makes it stronger, and dead on
function catShoot(c, b, k) {
  const G = CGUN[c.gk], A = eyeAt(b, 1), O = new T.Vector3(c.x, c.y + .72, c.z), D = A.clone().sub(O).normalize(); c.gd = D.clone(); const M = catMuz(c); c.sc_ = (c.sc_ || 0) + 1; if (k === undefined) { D.x += rnd(G.s); D.y += rnd(G.s); D.z += rnd(G.s); D.normalize(); }
  if (c.gk === 'rocket' && k === undefined) { const v = D.multiplyScalar(RKV); shots.push({ k: 'r', p: M, v, t: 8, r: 3.2, o: { dmg: 1.2, red: 1, safe: 1 } }); window.NET?.shot('r', M, v); c.gq = 1; play('rocket', { p: M, vol: .55, ref: 12 }); puff(M, 4, 0xcfcac0, 1.4, .3, 1.4, .6); return; }
  if (k !== undefined) { catBang(c, M, A); if (c.gk === 'rocket') puff(A, 6, 0xffa040, 3, .4, 1.4, .35, 1); return k; } const h = trail(O, D, 110), dm = G.d * (c.gk === 'shot' ? clamp(1.5 - h.t / 20, .2, 1.3) : 1); catBang(c, M, h.p); STY.c = 'cat'; if (h.k === 'peer') { if (TB.on) NET.hit(h.b, dm * .4, 'body', null); } else if (h.k === 'bot') hitTarget(h.b, dm, 'body', h.p); else if (h.k) { h.glass.slice(0, 2).forEach(g => shatter(g, O, D)); puff(h.p, 2, 0xb9b0a4, 1, .1, .4, .4); } STY.c = '';
}
// ---------- the MC
const MCW = 6, MCH = 5; let mcImg = null;
function mcPhoto(c) { c.w = 2.38; c.h = 1.9; c.pose = 0; c.pt = 0; const go = () => { if (c.gone) return; const t = c.tex = new T.Texture(mcImg); t.colorSpace = T.SRGBColorSpace; t.repeat.set(1 / MCW, 1 / MCH); t.needsUpdate = true; c.m.material.map = t; c.m.material.needsUpdate = true; c.m.visible = true; }; if (mcImg?.complete && mcImg.width) return go(); const im = mcImg ??= new Image(); im.addEventListener('load', go, { once: true }); if (!im.src) im.src = 'art/mc.webp'; }
const mcPose = (c, l) => { c.pose = [1, 2, 4, 3][l]; c.pt = 0; };
function mcFrame(c, dt) { if (!c.tex) return; c.pt += dt; if (c.pose && c.pt > .42) { c.pose = 0; c.pt = 0; } const f = c.pose ? Math.min(MCW - 1, c.pt * 26 | 0) : (c.pt * 9 | 0) % MCW; c.tex.offset.set(f / MCW, 1 - (c.pose + 1) / MCH); const r = c.rap?.b; if (r) { const R = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), s = (r.x - c.x) * R.x + (r.z - c.z) * R.z; if (Math.abs(s) > .4) c.fx = s < 0 ? -1 : 1; } c.m.scale.x = c.w * (c.fx || 1); }
// a song: four beats to get ready, then the rival's eight beats and his answer, twice. Same seed, same song on every PC
const RAPB = [132, 156]; // beats a minute: the usual song, and the armed mix
function rapSong(seed, mix) {
  let s = seed % 2147483647 || 7; const R = () => (s = s * 48271 % 2147483647) / 2147483647, bt = 60 / RAPB[mix ? 1 : 0], N = []; for (let r = 0; r < 2; r++) { const L = []; let last = -1; for (let i = 0; i < 16; i++) if (i % 2 === 0 ? R() < .86 : R() < (mix ? .55 : .3)) { let l = R() * 4 | 0; if (l === last && R() < .6) l = (l + 1 + (R() * 3 | 0)) % 4; last = l; L.push([i / 2, l]); } for (const [q, l] of L) { N.push({ t: (4 + r * 16 + q) * bt, l, me: 0, miss: R() < .28 }); N.push({ t: (4 + r * 16 + 8 + q) * bt, l, me: 1 }); } } N.sort((a, b) => a.t - b.t); return { N, bt, T: 36 * bt + .7, n: N.filter(q => q.me).length };
}
const rapVoice = (l, me, p, mix) => play(me ? 'rapHi' : 'rapLo', { p, vol: .8, ref: 15, vary: 0, wet: .12, rate: [1, 1.1892, 1.3348, 1.4983][l] * (mix ? 1.1225 : 1) });
// the strongest one around that he can walk up to
function rapPick(c, foes) { let b = null, bh = 0; for (const q of foes.length ? foes : bots) { if (q.dead || q.T_ || q.kind === 'jetp' || q.kind === 'sniper' && Math.abs(q.y - c.y) > 3) continue; const d = Math.hypot(q.x - c.x, q.z - c.z); if (d > 60 || Math.abs(q.y - c.y) > 12 || CAT.L.some(o => o !== c && o.mc && o.b === q)) continue; const h = q.hp + (q === c.b ? 60 : 0) - d * .5; if (h > bh || !b) { bh = h; b = q; } } return b; }
function rapStart(c, b) { c.rap = { b, t: 0, i: 0, beat: -1, seed: 1 + (Math.random() * 2e9 | 0), hp: b.hp, w: 0, f: [9, 9, 9, 9, 9, 9, 9, 9], dn: 0 }; Object.assign(c.rap, rapSong(c.rap.seed, !!c.gk)); toast(c.gk ? 'Rap battle! The armed mix!' : 'Rap battle!'); }
function rapEnd(c) { const r = c.rap; c.rap = null; c.rcd = 9; if (r?.pan) rapPanGone(r); }
// everything a song does as its time passes. real: this is the game that runs him, so his notes hurt
function rapTick(c, dt, real) {
  const r = c.rap, b = r.b, mix = !!c.gk, P = new T.Vector3(c.x, c.y + 1, c.z); r.t += dt; const B = new T.Vector3(b.x, b.y + 1.4, b.z);
  const bar = Math.floor(r.t / r.bt / 4 + .001); if (bar !== r.beat && bar < 9) { r.beat = bar; play((mix ? 'rapMix' : 'rapBar') + (bar & 1), { p: P, vol: .75, ref: 18, vary: 0, wet: .06 }); }
  for (; r.i < r.N.length && r.N[r.i].t <= r.t; r.i++) {
    const n = r.N[r.i]; const late = r.t - n.t > .4; if (n.me) { mcPose(c, n.l); r.f[4 + n.l] = 0; r.dn++; if (!late) rapVoice(n.l, 1, P, mix); const dm = r.hp * 1.04 / r.n; if (real) { const last = r.dn >= r.n; r.ac = (r.ac || 0) + dm; let k = last ? b.hp + 5 : r.ac; if (b.kind === 'tank') k = last ? Math.max(130, k) : k < 126 ? 0 : k; if (b.peer) k = dm * .55; if (k) r.ac = 0; if (mix) catShoot(c, b, k); if (k) { STY.c = 'cat'; if (b.peer) NET.hit(b, k, 'body', null); else hitTarget(b, k, 'body', B); STY.c = ''; } } else if (mix && !late) { c.b = b; catBang(c, catMuz(c), B); } if (!mix) streak(P, B, .9); chunk(B, 3, LANEC[n.l], 3, .07); }
    else { r.f[n.l] = n.miss ? 5 : 0; if (!n.miss) { if (!late) rapVoice(n.l, 0, B, mix); if (real) hurtCat(c, 7); } }
  }
  for (let i = 0; i < 8; i++) r.f[i] += dt;
}
// ---------- the arrows over their heads
const LANEC = [0xff8a3a, 0xffd84a, 0x5fe08a, 0xc58bff], LANEA = [Math.PI, Math.PI / 2, -Math.PI / 2, 0];
function rapPan(r) { const k = document.createElement('canvas'); k.width = 512; k.height = 300; const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(catQ, new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false })); m.renderOrder = 6; m.scale.set(4.1, 2.4, 1); scene.add(m); return r.pan = { k, g: k.getContext('2d'), t, m, d: 0 }; }
function rapPanGone(r) { const p = r.pan; scene.remove(p.m); p.t.dispose(); p.m.material.dispose(); r.pan = null; }
function rapArrow(g, x, y, l, s, fill, line) { g.save(); g.translate(x, y); g.rotate(LANEA[l]); g.scale(s, s); g.beginPath(); g.moveTo(17, 0); g.lineTo(1, -16); g.lineTo(1, -6); g.lineTo(-15, -6); g.lineTo(-15, 6); g.lineTo(1, 6); g.lineTo(1, 16); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = line; g.stroke(); if (fill) { g.fillStyle = fill; g.fill(); } g.restore(); }
const laneHex = c => '#' + c.toString(16).padStart(6, '0');
function rapDraw(c, dt) {
  const r = c.rap, b = r.b, p = r.pan || rapPan(r); p.m.visible = walking; p.m.position.set((c.x + b.x) / 2, Math.max(c.y, b.y) + (b.kind === 'tank' ? 4.8 : 3.75), (c.z + b.z) / 2); p.m.rotation.set(0, Math.atan2(cam.position.x - p.m.position.x, cam.position.z - p.m.position.z), 0); if ((p.d -= dt) > 0) return; p.d = .03;
  const g = p.g, mix = !!c.gk, R = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), mr = (c.x - b.x) * R.x + (c.z - b.z) * R.z > 0, X = (me_, l) => (me_ === mr ? 290 : 38) + l * 55; g.clearRect(0, 0, 512, 300); g.fillStyle = mix ? 'rgba(52,8,16,.80)' : 'rgba(10,14,34,.78)'; g.beginPath(); g.roundRect(4, 4, 504, 292, 22); g.fill(); g.lineWidth = 5; g.strokeStyle = mix ? '#ff5a3c' : '#46d9ff'; g.stroke();
  g.save(); g.beginPath(); g.rect(8, 8, 496, 236); g.clip(); for (const n of r.N) { const q = n.t - r.t; if (q > 1.35 || q < (n.miss ? -.25 : 0)) continue; rapArrow(g, X(!!n.me, n.l), 46 + q * 165, n.l, 1.12, laneHex(LANEC[n.l]), '#0a0e22'); } for (let i = 0; i < 8; i++) { const l = i % 4, m = i > 3, hot = r.f[i] < .16; rapArrow(g, X(m, l), 46, l, hot ? 1.36 : 1.12, hot ? '#ffffff' : 'rgba(150,160,185,.45)', hot ? laneHex(LANEC[l]) : 'rgba(220,228,245,.75)'); } g.restore();
  const w = clamp(.5 + .5 * r.dn / r.n - r.N.slice(0, r.i).filter(n => !n.me && !n.miss).length * .006, .1, 1) * 440, x0 = 36; g.fillStyle = '#e0443a'; g.fillRect(x0, 256, 440, 20); g.fillStyle = '#4bd66f'; g.fillRect(mr ? x0 + 440 - w : x0, 256, w, 20); g.lineWidth = 4; g.strokeStyle = '#05070f'; g.strokeRect(x0, 256, 440, 20);
  const cd = Math.floor(r.t / r.bt); if (cd < 4) { g.font = '900 104px Overpass,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = '#05070f'; const s = ['3', '2', '1', 'GO!'][cd]; g.strokeText(s, 256, 158); g.fillStyle = '#fff14d'; g.fillText(s, 256, 158); } p.t.needsUpdate = true;
}
// a rival can't walk off or shoot while the song is on
function rapHeld(b, dt) { b.rap -= dt; b.laser = 0; b.aim = 0; b.see = 0; b.los = false; b.cool = Math.max(b.cool || 0, .8); if (b.kind !== 'tank') { walkBot(b, null, 0, dt); b.cr = .18 + .16 * Math.sin(U.time.value * 13.8); } if (b.rpy !== undefined) face(b, b.rpy, dt, 4); }
function rapHold(c, b, dt) { const y = Math.atan2(c.x - b.x, c.z - b.z); if (b.peer) return; if (window.NET?.guest) { if ((c.rhT = (c.rhT || 0) - dt) < 0) { c.rhT = .25; NET.rap(b.nid, y); } } else { b.rap = .4; b.rpy = y; } }
// what he does each frame. True: he has taken care of moving
function mcStep(c, dt) {
  c.rcd = (c.rcd ?? .5) - dt; const b = c.b; if (c.rap) { const r = c.rap; if (r.b.dead > 0 || r.b.dead === true) { if (r.dn > 2) { mcPose(c, 2); const p = new T.Vector3(c.x, c.y + 1.4, c.z); for (const k of LANEC) chunk(p, 6, k, 5, .09); sty('Won the rap battle!', 0, '#46d9ff'); } rapEnd(c); return false; } if (Math.hypot(r.b.x - c.x, r.b.z - c.z) > 15 || r.t > r.T || r.b.gone || !r.b.peer && !bots.includes(r.b) || r.b.peer && !NET.walkers().includes(r.b)) { rapEnd(c); return false; } c.b = r.b; rapHold(c, r.b, dt); walkBot(c, null, 0, dt); rapTick(c, dt, true); return true; }
  if (b && c.rcd < 0 && Math.hypot(b.x - c.x, b.z - c.z) < (b.kind === 'tank' ? 6.5 : 4.4) && Math.abs(b.y - c.y) < 2.2) { rapStart(c, b); return true; } return false;
}
// a friend's one: which enemy he means, his shots, and his song, kept in step with their game
function rapHeard(c, q) {
  const ref = q[12]; let b = null; if (typeof ref === 'number' && ref) b = bots.find(b => b.nid === ref) || null; else if (typeof ref === 'string' && window.NET) b = NET.walkers().find(p => p.peer === ref) || (ref === NET.me ? { x: me.x, y: me.y, z: me.z, cr: 0 } : null); if (b || !c.lun) c.b = b;
  const n = +q[11] || 0, s = +q[13] || 0, t = clamp(+q[14] || 0, 0, 40); if (n > (c.sc_ || 0)) { c.sc_ = n; if (walking && !s && c.gk && c.gm && b) { const M = catMuz(c); catBang(c, M, c.gk === 'rocket' ? null : eyeAt(b, 1)); } }
  if (!s || !b) { if (c.rap) rapEnd(c); return; } if (!c.rap || c.rap.seed !== s) { if (c.rap) rapEnd(c); if (!walking) return; c.rap = { b, t, i: 0, beat: Math.floor(t / 4), seed: s, hp: 1, f: [9, 9, 9, 9, 9, 9, 9, 9], dn: 0, ...rapSong(s, !!c.gk) }; const r = c.rap; r.beat = Math.floor(t / r.bt / 4); if (t < .5) r.beat = -1; while (r.i < r.N.length && r.N[r.i].t < t) if (r.N[r.i++].me) r.dn++; } else { c.rap.b = b; if (Math.abs(c.rap.t - t) > .25) c.rap.t = t; }
}
// ---------- the music, made here
const rapSaw = p => 2 * (p - Math.floor(p + .5));
function rapLoop(r, mix, v) {
  const bt = 60 / RAPB[mix ? 1 : 0], n = Math.round(r * bt * 4), a = new Float32Array(n + r * .12 | 0), R0 = mix ? 41.2 : 49, L = mix ? [[0, 0], [.5, 0], [1, 3], [1.5, 0], [2, 0], [2.5, 6], [3, v ? 5 : 3], [3.5, v ? 3 : 1]] : [[0, 0], [.75, 0], [1.5, 7], [2, 5], [2.75, 5], [3.5, v ? 3 : 10]], K = mix ? [0, .5, 1.5, 2, 2.5, 3.25] : [0, 1.5, 2, 3.5], S = [1, 3];
  const add = (q, d, f) => { const i0 = q * bt * r | 0, m = d * r | 0; for (let i = 0; i < m && i0 + i < a.length; i++) a[i0 + i] += f(i / r, i / m); };
  for (const [q, s] of L) { const f = R0 * 2 ** (s / 12) * 2; let l = 0; add(q, bt * .46, (t, u) => { const x = mix ? Math.tanh((rapSaw(f * t) + rapSaw(f * 1.007 * t) + rapSaw(f * 1.498 * t) * .7) * 1.8) : rapSaw(f * t) + .6 * Math.sin(6.2832 * f * .5 * t); l += (x - l) * (mix ? .22 : .10) * (1 - u * .6); return l * (mix ? .34 : .52) * Math.min(1, t * 200) * (1 - u) ** .5; }); }
  for (const q of K) add(q, .2, (t, u) => Math.sin(6.2832 * (46 * t + 7 * (1 - Math.exp(-t * 30)))) * .95 * (1 - u) ** 2 + (t < .004 ? wn() * .3 : 0)); for (const q of S) { let h = 0; add(q, .19, (t, u) => { const x = wn(); h += (x - h) * .25; return ((x - h) * .42 + Math.sin(6.2832 * 190 * t) * .35 * Math.exp(-t * 28)) * (1 - u) ** 2.2; }); }
  for (let i = 0; i < (mix ? 16 : 8); i++) { let h = 0; add(i * (mix ? .25 : .5), i % 4 === 2 ? .09 : .035, (t, u) => { const x = wn(); h += (x - h) * .6; return (x - h) * .20 * (1 - u) ** 2; }); }
  if (!mix) for (const [q, s] of v ? [[.5, 15], [1.25, 12], [2.5, 10], [3, 7]] : [[.5, 12], [1.25, 15], [2.5, 19], [3, 17]]) { const f = R0 * 4 * 2 ** (s / 12); add(q, .16, (t, u) => (Math.sin(6.2832 * f * t) > 0 ? 1 : -1) * .07 * (1 - u)); }
  for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * 1.15) * .8; return a;
}
// a sung note: a buzz through three vowel shapes
function rapNote(r, f, F, d) { const n = r * d | 0, a = new Float32Array(n), Y = F.map(() => [0, 0]); for (let i = 0; i < n; i++) { const t = i / r, u = i / n, w = f * (1 + .06 * Math.exp(-t * 40)) * t + .05 * Math.sin(6.2832 * 6 * t), x = rapSaw(w) * .8 + rapSaw(w * 2.003) * .25; let s = 0; F.forEach(([c, b, g], j) => { const y = Y[j], k = Math.exp(-3.1416 * b / r), o = x * (1 - k) + 2 * k * Math.cos(6.2832 * c / r) * y[0] - k * k * y[1]; y[1] = y[0]; y[0] = o; s += o * g; }); a[i] = Math.tanh(s * 1.4) * Math.min(1, t * 120) * Math.min(1, (1 - u) * 5); } let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) a[i] *= .8 / (m || 1); return a; }
Object.assign(MAKE, { rapBar0: { n: 1, f: r => rapLoop(r, 0, 0) }, rapBar1: { n: 1, f: r => rapLoop(r, 0, 1) }, rapMix0: { n: 1, f: r => rapLoop(r, 1, 0) }, rapMix1: { n: 1, f: r => rapLoop(r, 1, 1) }, rapHi: { n: 1, f: r => rapNote(r, 330, [[760, 90, 1], [1250, 110, .7], [2700, 160, .35]], .2) }, rapLo: { n: 1, f: r => rapNote(r, 147, [[480, 80, 1], [980, 100, .7], [2300, 160, .25]], .21) } });
