// Kaleb's World: how enemies find their way, use cover, and fight.
"use strict";
const LEVEL = { easy: { acc: .15, dmg: 6, react: 1.3, gap: 1.9, team: ['soldier', 'soldier', 'soldier', 'soldier', 'soldier', 'rusher'] }, hard: { acc: .32, dmg: 10, react: .55, gap: 1.1, team: ['soldier', 'soldier', 'soldier', 'soldier', 'soldier', 'rusher', 'rusher', 'heavy', 'sniper'] } };
const KIND = { soldier: { hp: 100, run: 3.5, out: OUT, dmg: 1, note: 'Down' }, rusher: { hp: 65, run: 5.3, out: [0xa8402f, 0x9a3b34], dmg: .75, note: 'Rusher down' }, heavy: { hp: 340, run: 2.1, out: [0x3b3f45], sc: 1.18, dmg: 1, note: 'Heavy down' }, sniper: { hp: 80, run: 0, out: [0x39424a], dmg: 1, note: 'Sniper down' } };
let bots = [], practice = 'none', score = { k: 0, h: 0 }, charges = [];

// ---------- the wide map: which way to walk through the streets, 2 m squares around a goal
const NQ = 2, NR = 75, NW = NR * 2 + 1;
class Wide {
  constructor() { this.D = new Float32Array(NW * NW); this.B = new Uint8Array(NW * NW); this.Y = new Float32Array(NW * NW); this.ok = false; }
  build(x0, z0, goal) {
    this.x = Math.round(x0 / NQ) * NQ; this.z = Math.round(z0 / NQ) * NQ; const { D, B, Y } = this, ox = this.x - NR * NQ, oz = this.z - NR * NQ; D.fill(1e9); B.fill(0);
    for (let j = 0, k = 0; j < NW; j++) for (let i = 0; i < NW; i++, k++) { const x = ox + i * NQ, z = oz + j * NQ; if (!inWorld(x, z, 6)) { B[k] = 1; continue; } let y = hAt(x, z); if (y < .2) { const r = nearRoad(x, z, RW - 1); if (r) y = r.h; else B[k] = 1; } Y[k] = y; }
    for (const o of W.objs) { if (o.t === 'link' || o.t === 'rubble' || o.t === 'track' || o.t === 'runway' || DEF[o.t].ride) continue; const R = Math.hypot(o.w, o.d) / 2 + 1, i0 = Math.max(0, Math.floor((o.x - R - ox) / NQ)), i1 = Math.min(NW - 1, Math.ceil((o.x + R - ox) / NQ)), j0 = Math.max(0, Math.floor((o.z - R - oz) / NQ)), j1 = Math.min(NW - 1, Math.ceil((o.z + R - oz) / NQ)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (inObj(o, ox + i * NQ, oz + j * NQ, .55)) B[j * NW + i] = 2; }
    // spread out from the goal, nearest first
    const Q = new Int32Array(NW * NW * 2); let h = 0, t = 0; const put = (k, d) => { if (d < D[k] && t < Q.length) { D[k] = d; Q[t++] = k; } };
    if (goal) { for (let j = 0, k = 0; j < NW; j++) for (let i = 0; i < NW; i++, k++) if (B[k] !== 1 && inObj(goal, ox + i * NQ, oz + j * NQ, .6)) put(k, 0); } else put(NR * NW + NR, 0);
    while (h < t) { const k = Q[h++], i = k % NW, j = k / NW | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= NW || v >= NW) continue; const n = v * NW + u; if (B[n] === 1 || B[n] === 2 || Math.abs(Y[n] - Y[k]) > 1.5) continue; put(n, D[k] + 1); } }
    this.ok = true;
  }
  cell(x, z) { const i = Math.round((x - this.x) / NQ) + NR, j = Math.round((z - this.z) / NQ) + NR; return i < 1 || j < 1 || i > NW - 2 || j > NW - 2 ? -1 : j * NW + i; }
  dist(x, z) { const k = this.cell(x, z); return k < 0 ? 1e9 : this.D[k]; }
  dir(x, z) {
    const k = this.cell(x, z); if (k < 0 || !this.ok) return null; let bd = this.D[k], g = null; const D = this.D, i = k % NW, j = k / NW | 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const d = D[k + b * NW + a]; if (d > 1e8 || a && b && (D[k + a] > 1e8 || D[k + b * NW] > 1e8)) continue; const e = d + (a && b ? -.4 : 0); if (e < bd) { bd = e; g = [a, b]; } } if (!g) return null;
    const px = this.x + (i + g[0] - NR) * NQ - x, pz = this.z + (j + g[1] - NR) * NQ - z, l = Math.hypot(px, pz) || 1; return [px / l, pz / l];
  }
}
// ---------- the close map: doors, rooms and stairs around you, worked out a little each frame
const FQ = .5, FMAX = 11000;
class Close {
  constructor() { this.a = { X: new Float32Array(FMAX), Y: new Float32Array(FMAX), Z: new Float32Array(FMAX), P: new Int32Array(FMAX), n: 0, m: new Map() }; this.b = { ...this.a, X: new Float32Array(FMAX), Y: new Float32Array(FMAX), Z: new Float32Array(FMAX), P: new Int32Array(FMAX), m: new Map() }; this.busy = false; this.age = 9; this.gx = 1e9; this.gy = this.gz = 0; }
  key(x, z) { return Math.round((x + 600) / FQ) * 4096 + Math.round((z + 600) / FQ); }
  find(F, x, y, z, tol = .9) { const l = F.m.get(this.key(x, z)); if (l) for (const i of l) if (Math.abs(F.Y[i] - y) < tol) return i; return -1; }
  add(F, k, x, y, z, p) { const i = F.n++; F.X[i] = x; F.Y[i] = y; F.Z[i] = z; F.P[i] = p; const l = F.m.get(k); if (l) l.push(i); else F.m.set(k, [i]); }
  start() { const F = this.b; F.n = 0; F.m.clear(); this.h = 0; this.gx = me.x; this.gy = me.y; this.gz = me.z; this.busy = true; this.age = 0; const x = Math.round(me.x / FQ) * FQ, z = Math.round(me.z / FQ) * FQ; this.add(F, this.key(x, z), me.x, me.y, me.z, -1); }
  step(dt) {
    this.age += dt; if (!this.busy) { if (this.age > 1 && Math.hypot(me.x - this.gx, (me.y - this.gy) * 2, me.z - this.gz) > 2.2 || this.age > 6) this.start(); return; }
    const F = this.b, t0 = performance.now(), T_ = { x: 0, y: 0, z: 0 }, Q_ = { x: 0, y: 0, z: 0 };
    while (this.h < F.n) {
      const i = this.h++, x0 = Math.round(F.X[i] / FQ) * FQ, z0 = Math.round(F.Z[i] / FQ) * FQ, y0 = F.Y[i];
      for (const [a, b] of [[FQ, 0], [-FQ, 0], [0, FQ], [0, -FQ]]) {
        const x = x0 + a, z = z0 + b; if (Math.hypot(x - this.gx, z - this.gz) > 27 || F.n >= FMAX) continue; const k = this.key(x, z); if (this.find(F, x, y0, z, .8) >= 0) continue;
        let y = floorAt(x, z, y0, null); const hop = y < y0 - STEP && y > y0 - 1.55; if (Math.abs(y - y0) > STEP && !hop) { const m = floorAt(x0 + a / 2, z0 + b / 2, y0, null); if (Math.abs(m - y0) > STEP) continue; y = floorAt(x, z, m, null); if (Math.abs(y - m) > STEP) continue; } if (y < -.3 || y > this.gy + 2.4) continue; T_.x = x; T_.y = y; T_.z = z; pushOut(T_); if (Math.hypot(T_.x - x, T_.z - z) > .27) continue; const y1 = floorAt(T_.x, T_.z, y, null); if (Math.abs(y1 - y0) > (hop ? 1.6 : STEP + .2)) continue; { const mx = (T_.x + F.X[i]) / 2, mz = (T_.z + F.Z[i]) / 2; Q_.x = mx; Q_.y = Math.max(y0, y1) - .02; Q_.z = mz; pushOut(Q_); if (Math.hypot(Q_.x - mx, Q_.z - mz) > .26) continue; } this.add(F, k, T_.x, y1, T_.z, i);
      } if ((i & 15) === 0 && performance.now() - t0 > 2.2) return;
    } this.busy = false; const q = this.a; this.a = F; this.b = q;
  }
  dir(b) {
    const F = this.a; if (F.n < 30) return null; let i = this.find(F, b.x, b.y, b.z); if (i < 0) { let bd = 1.3; for (const [u, v] of [[FQ, 0], [-FQ, 0], [0, FQ], [0, -FQ], [FQ, FQ], [-FQ, FQ], [FQ, -FQ], [-FQ, -FQ]]) { const n = this.find(F, b.x + u, b.y, b.z + v); if (n >= 0) { const d = Math.hypot(F.X[n] - b.x, F.Z[n] - b.z); if (d < bd) { bd = d; i = n; } } } if (i < 0) return null; }
    let t = F.P[i]; if (t < 0) return norm2(me.x - b.x, me.z - b.z); const u = F.P[t]; if (u >= 0 && Math.abs(F.Y[u] - F.Y[i]) < .06) t = u; const up = F.Y[t] - b.y; if (up > STEP - .04 && up < 1.7 && Math.hypot(F.X[t] - b.x, F.Z[t] - b.z) < 1) b.y = F.Y[t]; return norm2(F.X[t] - b.x, F.Z[t] - b.z);
  }
}
const norm2 = (x, z) => { const l = Math.hypot(x, z); return l < .01 ? null : [x / l, z / l]; };
const toMe = new Wide(), toBase = new Wide(), close = new Close(); let wideT = 0;
function stepNav(dt) {
  if (!bots.some(b => !b.T_)) return; wideT -= dt; if (!me.dead && !(drv && flies(drv.k)) && (!toMe.ok || wideT < 0 && Math.hypot(me.x - toMe.x, me.z - toMe.z) > 7 || wideT < -8)) { wideT = 1.6; toMe.build(me.x, me.z, W.objs.find(o => !DEF[o.t].ride && o.t !== 'link' && o.t !== 'rubble' && inObj(o, me.x, me.z, .4))); }
  if (!me.dead) close.step(dt);
}

// ---------- enemies
const clearLine = (A, B) => { const D = B.clone().sub(A), l = D.length(); return l < .3 || !trail(A, D.divideScalar(l), l - .2, true).k; };
function spot(cx, cz, near0, far0, ang, wide, hide) {
  for (let t = 0; t < 90; t++) { const a = ang + (Math.random() - .5) * (t < 45 ? 1.5 : 6.28), k = t < 65 ? 1 : .6, d = (near0 + Math.random() * (far0 - near0)) * k, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; if (!inWorld(x, z, 16) || hAt(x, z) < .6 || slopeAt(x, z) > .7 || W.objs.some(o => o.t !== 'link' && Math.abs(o.x - x) < 45 && Math.abs(o.z - z) < 45 && inObj(o, x, z, 1.2)) || bots.some(b => Math.hypot(b.x - x, b.z - z) < 1.6)) continue; if (wide?.ok && wide.dist(x, z) > 1e8 && t < 80) continue; const y = floorAt(x, z, hAt(x, z) + .5, null); if (hide !== undefined && t < 45 && sees(new T.Vector3(x, y + 1.4, z), me) === hide) continue; return { x, y, z }; } return null;
}
function roofSpot(cx, cz) {
  const L = W.objs.filter(o => o.id !== match?.base && !DEF[o.t].blk && roofY(o) !== null && !bots.some(b => b.on === o.id)).map(o => [Math.hypot(o.x - cx, o.z - cz), roofY(o) - hAt(o.x, o.z), o]).filter(q => q[0] > 28 && q[0] < 130 && q[1] > 5 && q[1] < 60); if (!L.length) return null; L.sort(() => Math.random() - .5);
  for (const [, , o] of L.slice(0, 6)) { const t = roofBox(o), [u, v] = toLocal(o, cx, cz), k = Math.min((t.w / 2 - 1) / Math.max(Math.abs(u - t.x), .01), (t.d / 2 - 1) / Math.max(Math.abs(v), .01)), p = t.x + (u - t.x) * k, q = v * k, c = Math.cos(o.r), s = Math.sin(o.r); return { x: o.x + p * c + q * s, y: roofY(o), z: o.z - p * s + q * c, on: o.id }; } return null;
}
function makeBot(kind, p, i) {
  const T_ = kind === 'target', K = KIND[kind] || {}; const b = { ...p, T_, kind, i, sc: K.sc || 1, hp: T_ ? 100 : K.hp * (match ? 1 + match.wave * .03 : 1), yaw: Math.random() * 6, walk: 0, t: 0, see: 0, cool: 1 + Math.random() * 2, dead: 0, fall: 0, burst: 0, cr: 0, skin: SKIN[Math.random() * 4 | 0], out: T_ ? 0 : K.out[Math.random() * K.out.length | 0], legs: kind === 'rusher' ? 0x2f3337 : 0, x0: p.x, z0: p.z, slide: T_ && i % 3 === 2, vy: 0, aim: 0, hunt: match ? 1e9 : 0, laser: 0, wait: Math.random() * 3 };
  if (T_) b.yaw = Math.atan2(me.x - b.x, me.z - b.z); b.goBase = !!match && (kind === 'heavy' || (kind === 'rusher' ? Math.random() < .65 : Math.random() < .25)); return b;
}
function spawnPractice(i, old) {
  const kind = practice === 'targets' ? 'target' : LEVEL[practice].team[i], back = me.yaw + Math.PI, p = kind === 'target' ? spot(me.x, me.z, 9 + i * 5, 20 + i * 8, back, null, false) : kind === 'sniper' ? roofSpot(me.x, me.z) : spot(me.x, me.z, 26, 64, back + (Math.random() - .5) * 3, toMe, true); if (!p) { if (old) old.dead = 3; return; }
  const b = makeBot(kind, p, i), j = old ? bots.indexOf(old) : -1; if (j >= 0) bots[j] = b; else bots.push(b);
}
function setPractice(k) { practice = k; bots = []; endBoss(); if (k === 'boss') { score = { k: 0, h: 0 }; drawScore(); return spawnBoss(500); } charges.length = 0; score = { k: 0, h: 0 }; toMe.ok = false; if (k !== 'none' && k !== 'targets') { toMe.build(me.x, me.z); wideT = 1; } const n = k === 'targets' ? 10 : LEVEL[k]?.team.length || 0; for (let i = 0; i < n; i++) spawnPractice(i); drawScore(); toast(k === 'none' ? 'Practice is off.' : k === 'targets' ? 'Knock down the targets. Aim for the red dots.' : 'Enemies are nearby. They shoot back, and they will follow you inside.'); }

// one step across the ground, sliding along walls
function walkBot(b, d, sp, dt) {
  if (!d) { b.mv = lerp(b.mv || 0, 0, .2); return false; } let [dx, dz] = d; for (const q of bots) if (q !== b && !q.dead && Math.abs(q.y - b.y) < 1) { const x = b.x - q.x, z = b.z - q.z, l = Math.hypot(x, z); if (l < 1 && l > .01) { dx += x / l * (1 - l) * .9; dz += z / l * (1 - l) * .9; } }
  const ox = b.x, oz = b.z, n = Math.max(1, Math.ceil(sp * dt / .2)); for (let i = 0; i < n; i++) { const px = b.x, pz = b.z; b.x += dx * sp * dt / n; b.z += dz * sp * dt / n; pushOut(b); const f = floorAt(b.x, b.z, b.y, null); if (f < -.35 || hAt(b.x, b.z) > b.y + STEP + .6 || !inWorld(b.x, b.z, 5)) { b.x = px; b.z = pz; break; } if (f > b.y) b.y = Math.min(f, b.y + .13 + (f - b.y) * .3); }
  const mv = Math.hypot(b.x - ox, b.z - oz); b.walk += mv * 2.5; b.mv = lerp(b.mv || 0, 1, .15); return mv > sp * dt * .3;
}
const face = (b, a, dt, k = 6) => { const d = Math.atan2(Math.sin(a - b.yaw), Math.cos(a - b.yaw)); b.yaw += clamp(d, -dt * k, dt * k); return Math.abs(d); };
// look for somewhere to hide: a couple of tries each frame, shared by everyone
let coverT = 0; function findCover(dt) {
  coverT -= dt; if (coverT > 0 || me.dead) return; const b = bots.find(b => b.want > 0 && !b.dead); if (!b) return; coverT = .03; b.want--; const a = Math.random() * 6.28, r = 2.5 + Math.random() * 11, q = { x: b.x + Math.sin(a) * r, y: b.y, z: b.z + Math.cos(a) * r }, d = Math.hypot(q.x - me.x, q.z - me.z); if (d < 7 || d > 60) return; const x0 = q.x, z0 = q.z; pushOut(q); if (Math.hypot(q.x - x0, q.z - z0) > .5) return; q.y = floorAt(q.x, q.z, b.y, null); if (Math.abs(q.y - b.y) > 1.2 || q.y < -.2) return;
  const E = eyeAt(me, 1.5), low = new T.Vector3(q.x, q.y + .85, q.z); if (clearLine(E, low) || !clearLine(eyeAt(b, 1), low.clone().setY(q.y + 1))) return; let pk = null; if (clearLine(E, low.clone().setY(q.y + 1.5))) pk = [q.x, q.z]; else { const nx = (q.z - me.z) / d, nz = -(q.x - me.x) / d; for (const s of Math.random() < .5 ? [1.2, -1.2] : [-1.2, 1.2]) { const p = { x: q.x + nx * s, y: q.y, z: q.z + nz * s }, px = p.x; pushOut(p); if (Math.abs(p.x - px) < .3 && clearLine(E, new T.Vector3(p.x, q.y + 1.45, p.z))) { pk = [p.x, p.z]; break; } } } if (!pk) return; b.want = 0; b.cv = { x: q.x, z: q.z, px: pk[0], pz: pk[1], st: 'to', t: 5, n: 0, up: false };
}
function useCover(b, dt) {
  const c = b.cv; c.t -= dt; const go = (x, z, sp) => { const d = Math.hypot(x - b.x, z - b.z); if (d < .3) { b.mv = lerp(b.mv || 0, 0, .3); return true; } walkBot(b, norm2(x - b.x, z - b.z), Math.min(sp, d / dt), dt); return false; };
  if (c.st === 'to') { b.crT = 0; c.up = false; if (go(c.x, c.z, KIND[b.kind].run * 1.25)) { c.st = 'hide'; c.t = .7 + Math.random() * 1.3; } else if (c.t < 0) b.cv = null; }
  else if (c.st === 'hide') { b.crT = 1; c.up = false; go(c.x, c.z, 2.5); if (b.los && Math.random() < dt * 1.5) { b.cv = null; b.want = 12; } else if (c.t < 0) { c.st = 'peek'; c.t = 1.5 + Math.random() * 1.4; b.cool = .25 + Math.random() * .3; } }
  else { b.crT = 0; c.up = true; go(c.px, c.pz, 2.8); if (c.t < 0) { if (++c.n > 2) b.cv = null; else { c.st = 'hide'; c.t = 1 + Math.random() * 1.6; } } }
}
function stepBots(dt) {
  if ((noteT -= dt) < 0 && !$('note').hidden) $('note').hidden = true; const Lv0 = LEVEL[match ? match.lvl : practice] || LEVEL.easy; stepNav(dt); findCover(dt); stepCharges(dt); let nl = 0; const crowd = Math.max(1, bots.filter(b => b.los && !b.dead).length / 3) ** -.75, base = match && objById(match.base);
  if (window.NET?.guest) { NET.guestStep(dt); laserM.count = 0; return; }
  const one = (b, i) => {
    const Lv = b.w ? wtLv(b.w) > 3 ? LEVEL.hard : LEVEL.easy : Lv0;
    if (b.dead) { b.dead += dt; b.laser = 0; b.fall = Math.min(1, b.fall + dt * (b.T_ ? 7 : 2.6)); if (b.kind === 'sniper' && !objById(b.on)) b.y = Math.max(b.y - dt * 14, floorAt(b.x, b.z, b.y, null)); if (b.kind === 'tank') tankDies(b); if (b.kind === 'jetp') dropPack(b); if (b.T_ && b.dead > 2.2) { b.dead = 0; b.hp = 100; b.fall = .99; } else if (!b.T_ && !b.w && !b.q && b.dead > (b.kind === 'tank' ? 9 : 5.5)) { if (match) bots.splice(bots.indexOf(b), 1); else spawnPractice(b.i, b); } return; }
    if (b.T_) { if (b.fall > 0) b.fall = Math.max(0, b.fall - dt * 3); if (b.slide) { const q = Math.sin(U.time.value * .8 + i) * 3.5, x = b.x0 + Math.cos(b.yaw) * q, z = b.z0 - Math.sin(b.yaw) * q; b.x = x; b.z = z; b.y = floorAt(x, z, b.y + .5, null); } return; }
    if (b.lz) return rcAir(b, dt); if (b.rap > 0) return rapHeld(b, dt); const dx = me.x - b.x, dz = me.z - b.z, d = Math.hypot(dx, dz), alive = !me.dead, K = KIND[b.kind]; b.scan = (b.scan ?? Math.random() * .4) - dt; b.see -= dt; b.hunt -= dt; b.crT = 0; b.push = (b.push ?? -4 - Math.random() * 9) + dt * (b.push > 0 ? -1 : 1); if (b.push > 0 && b.push <= dt) b.push = -8 - Math.random() * 7; else if (b.push > -dt * 1.5 && b.push <= 0) { b.push = 5; b.cv = null; } b.nol = b.los ? 0 : (b.nol || 0) + dt; if (match && b.nol > 14) b.goBase = true;
    if (!match && !b.w && !b.q && d > 135 && b.kind !== 'sniper') { spawnPractice(b.i, b); return; }
    if (b.scan < 0) { b.scan = .3 + Math.random() * .15; const f = Math.sin(b.yaw) * dx + Math.cos(b.yaw) * dz, far = b.kind === 'sniper' ? 170 : b.kind === 'jetp' || b.kind === 'tank' ? 120 : 85; b.los = alive && !b.quit && d < far && (b.see > 0 || b.hunt > 0 || f > -d * .2 || d < 9) && sees(eyeAt(b), me); if (b.los) { if (b.see <= 0) b.cool = Math.max(b.cool, Lv.react * (.8 + Math.random() * .6)); b.see = 5; b.hunt = Math.max(b.hunt, 14); } }
    const fight = b.see > 0 && alive && !b.quit, toP = Math.atan2(dx, dz); if (b.kind === 'tank') return tankBot(b, base, d, dt, Lv); if (b.kind === 'jetp') return flyBot(b, d, dt, Lv, fight);
    if (b.kind === 'sniper') {
      if (!objById(b.on)) { b.hp = 0; b.dead = .001; score.k++; if (match) match.k++; drawScore(); return; } b.aim = 1; b.mv = 0; b.cr = lerp(b.cr, b.laser > 0 ? 0 : .55, .08); if (fight) face(b, toP, dt, 3); b.ch = (b.ch ?? -1.5) + dt; if (!b.los || !alive) b.ch = Math.min(b.ch, 0); b.laser = b.ch > 0 ? b.ch : 0;
      if (b.laser && nl < 4) { const A = eyeAt(b, 1.45), B = eyeAt(me, 1.2), D = B.clone().sub(A), l = D.length(); laserM.setMatrixAt(nl++, new T.Matrix4().compose(A.addScaledVector(D, .5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), D.divideScalar(l)), new T.Vector3(.028, .028, l))); }
      if (b.ch > (Lv.acc > .2 ? 1.5 : 2.1)) { b.ch = -2.2 - Math.random() * 1.5; const mvn = Math.hypot(stick.x, stick.y) > .5 ? .35 : .85; botFire(b, d, { acc: mvn, dmg: Lv.dmg * 4.2 }, true); } return;
    }
    b.aim = clamp(b.aim + (fight || b.lob ? 5 : -3) * dt, 0, 1); let mvd = true, wantMove = false;
    if (b.kind === 'heavy') heavy(b, base, d, fight, dt, Lv);
    else if (match && b.goBase && base && !(fight && b.los && d < 16)) {        // go and plant a charge on the base
      const [u, v] = toLocal(base, b.x, b.z), gap = Math.hypot(Math.max(0, Math.abs(u) - base.w / 2), Math.max(0, Math.abs(v) - base.d / 2)); if (gap < 2.6) { b.crT = 1; b.aim = 0; face(b, Math.atan2(base.x - b.x, base.z - b.z), dt); walkBot(b, null, 0, dt); b.plant = (b.plant || 0) + dt; if (b.plant > 2.4) { b.plant = -5; charges.push({ x: b.x, y: b.y + .2, z: b.z, t: 3.2, u: 0 }); b.goBase = Math.random() < .5; } }
      else { wantMove = true; const g = toBase.dir(b.x, b.z) || norm2(base.x - b.x, base.z - b.z); mvd = walkBot(b, g, K.run, dt); if (g) face(b, fight && b.los && d < 40 ? toP : Math.atan2(g[0], g[1]), dt); }
    } else if (b.cv && (b.kind === 'soldier' || b.kind === 'police') && !(b.push > 0)) { useCover(b, dt); if (b.cv && b.cv.st === 'to') face(b, Math.atan2(b.cv.x - b.x, b.cv.z - b.z), dt); else face(b, toP, dt); }
    else if (fight && b.los && (b.kind === 'rusher' ? d < 7 : b.push > 0 ? d < 6 : d < 38)) {      // trade shots, stepping side to side
      if ((b.kind === 'soldier' || b.kind === 'police') && !(b.want > 0) && (b.wc = (b.wc || 0) - dt) < 0) { b.want = 16; b.wc = 3.5; } b.t -= dt; if (b.t <= 0) { b.t = .8 + Math.random() * 1.4; b.sd = [-1, 0, 1][Math.random() * 3 | 0]; } face(b, toP, dt); const s = b.sd || 0; walkBot(b, s ? [dz / d * s, -dx / d * s] : null, 2.4, dt); if (b.want === 0 && b.t > 1.8) b.crT = 1;
    } else if (b.hunt > 0 && alive) {                     // come and find you, through doors and up stairs
      wantMove = true; const g = (CAT.cur ? norm2(dx, dz) : window.NET?.cur ? NET.wide(b) : (d < 30 ? close.dir(b) : null) || toMe.dir(b.x, b.z)) || (match && base ? toBase.dir(b.x, b.z) : null) || norm2(dx, dz); mvd = walkBot(b, g, K.run * (match ? 1 : .8), dt); if (g) face(b, fight && b.los ? toP : Math.atan2(g[0], g[1]), dt);
    } else { b.t -= dt; if (b.t <= 0) { b.t = 4 + Math.random() * 5; const a = Math.random() * 6.28; b.g = [b.x + Math.sin(a) * 14, b.z + Math.cos(a) * 14]; b.go = Math.random() < .8; } const g = b.go && b.g ? norm2(b.g[0] - b.x, b.g[1] - b.z) : null; if (!walkBot(b, g, 1.6, dt) && g) b.t = Math.min(b.t, .3); if (g) face(b, Math.atan2(g[0], g[1]), dt, 4); }
    b.cr = lerp(b.cr, b.crT, 1 - Math.exp(-dt * 9)); const gy = floorAt(b.x, b.z, b.y, null); if (gy < b.y - .7) { b.vy -= 17 * dt; b.y = Math.max(gy, b.y + b.vy * dt); } else { b.vy = 0; b.y = lerp(b.y, gy, .35); }
    // stuck behind something for a while and out of sight: come back in from the street
    b.stk = wantMove && !mvd ? (b.stk || 0) + dt : Math.max(0, (b.stk || 0) - dt * .5); if (wantMove && (b.pt = (b.pt || 0) + dt) > 7) { if (b.px !== undefined && Math.hypot(b.x - b.px, b.z - b.pz, (b.y - b.py) * 2) < 1.6) b.stk = 9; b.px = b.x; b.py = b.y; b.pz = b.z; b.pt = 0; } if (b.stk > 4 && !b.los) { b.stk = 0; b.px = undefined; const p = match && base ? spot(base.x, base.z, 40, 75, match.ang, toBase, true) : spot(me.x, me.z, 24, 50, Math.random() * 6, wtNav(), true); if (p) { b.x = p.x; b.y = p.y; b.z = p.z; } }
    if (b.kind !== 'heavy' && fight && b.los && (!b.cv || b.cv.up || b.cv.st === 'to' && d < 14) && !(b.plant > 0)) { b.cool -= dt; if (b.cool <= 0) { if (b.burst <= 0) b.burst = b.kind === 'rusher' ? 6 : 3 + (Math.random() * 3 | 0); b.cool = --b.burst > 0 ? (b.kind === 'rusher' ? .085 : .13) : Lv.gap * (.7 + Math.random() * .7); botFire(b, d, { acc: Lv.acc * crowd * (b.kind === 'rusher' ? clamp(1.5 - d / 18, .2, 1) : 1), dmg: Lv.dmg * K.dmg * (.55 + crowd * .45) }); } }
  }; const rc = isRc() ? drv : null; if (rc) drv = null; bots.slice().forEach((b, i) => { const u = catSwap(b) || window.NET?.swap(b); one(b, i); if (u) u(); }); if (rc && RC.c === rc) drv = rc;
  laserM.count = nl; laserM.instanceMatrix.needsUpdate = true;
}
// the big one: finds a clear shot at your base and sends rockets
function heavy(b, base, d, fight, dt, Lv) {
  b.lt = (b.lt ?? 2 + Math.random() * 2) - dt; b.chk = (b.chk || 0) - dt; const M = () => eyeAt(b, 1.4); if (base && b.chk < 0) { b.chk = .7; const top = partsOf(base).top, A = M(), P = new T.Vector3(base.x + rnd(base.w * .25), base.y + Math.min(top * .6, 2 + Math.random() * 9), base.z + rnd(base.d * .25)), D = P.clone().sub(A), l = D.length(); b.at = null; if (l < 62) { D.divideScalar(l); const h = trail(A, D, l, true); if (h.k === 'obj' && h.id === base.id) b.at = h.p; } }
  const mine = fight && b.los && d < 45 && (!base || !b.at || b.i % 2), tgt = mine ? new T.Vector3(me.x + rnd(1.6), me.y + .1, me.z + rnd(1.6)) : b.at;
  if (tgt) { walkBot(b, null, 0, dt); const e = face(b, Math.atan2(tgt.x - b.x, tgt.z - b.z), dt, 2.6); b.lob = b.lt < 1.2; if (b.lob && !b.beep) { b.beep = 1; blip(300, .5, .06, 620); } if (b.lt < 0 && e < .15) { b.lt = Lv.gap * 2.6 + Math.random() * 2; b.beep = 0; const A = M().add(new T.Vector3(Math.sin(b.yaw), 0, Math.cos(b.yaw))), D = tgt.clone().sub(A).normalize(); shots.push({ k: 'r', foe: 1, p: A, v: D.multiplyScalar(34), t: 6 }); window.NET?.foeShot(shots[shots.length - 1]); heard('rocket', A); puff(A, 4, 0xcfcac0, 1.4, .3, 1.6, .7); } }
  else { b.lob = false; const g = (base ? toBase : wtNav()).dir(b.x, b.z) || norm2((base || me).x - b.x, (base || me).z - b.z); const q = base && toLocal(base, b.x, b.z), gap = base ? Math.hypot(Math.max(0, Math.abs(q[0]) - base.w / 2), Math.max(0, Math.abs(q[1]) - base.d / 2)) : d; if (base || b.hunt > 0) walkBot(b, gap > (base ? 2.5 : 8) ? g : null, KIND.heavy.run, dt); if (g) face(b, Math.atan2(g[0], g[1]), dt); }
}
function botFire(b, d, L, big) {
  const M = eyeAt(b, 1.4).add(new T.Vector3(Math.sin(b.yaw) * .75 + Math.cos(b.yaw) * .1, 0, Math.cos(b.yaw) * .75 - Math.sin(b.yaw) * .1)), run_ = Math.hypot(stick.x, stick.y) > .6 ? .6 : 1, hit = Math.random() < (big ? L.acc : L.acc * clamp(1.35 - d / 75, .15, 1.1) * run_) * (drv ? .35 : 1) * (me.ch ? .5 : 1);
  const A = eyeAt(me, hit ? 1.1 : 1.2 + rnd(.7)); if (!hit) { A.x += rnd(1.3) + Math.sign(rnd()) * .5; A.z += rnd(1.3); } const D = A.sub(M).normalize(), h = trail(M, D, hit ? d + Math.abs(me.y - b.y) : 160, true); h.glass.slice(0, 2).forEach(g => shatter(g, M, D)); streak(M, h.p, big ? 1.8 : 1); puff(M, 1, 0xffc070, .3, .3, .5, .07, 1); heard(big ? 'sniper' : b.kind === 'police' ? 'pistol' : 'rifle', M);
  if (hit && (!h.k || h.t > d - .6)) hurtMe(L.dmg * (.8 + Math.random() * .4), b); else if (!hit && h.k && h.k !== 'obj') strike(h, D, true); else if (h.k === 'obj') { mark(h.p, h.n, .13); puff(h.p, 1, 0xcfc8bb, .8, .2, .7, .4); }
}
// charges beep faster and faster, then go off
function stepCharges(dt) { for (let i = charges.length - 1; i >= 0; i--) { const c = charges[i]; c.t -= dt; c.u -= dt; if (c.u < 0) { c.u = Math.max(.12, c.t * .22); c.lit = .08; blip(1250, .06, clamp(9 / (Math.hypot(c.x - me.x, c.z - me.z) + 8), .02, .14)); } c.lit -= dt; if (c.t <= 0) { charges.splice(i, 1); byFoe = true; boom(new T.Vector3(c.x, c.y + .5, c.z), 2.9); byFoe = false; } } chargeM.count = Math.min(8, charges.length); charges.slice(0, 8).forEach((c, i) => { chargeM.setMatrixAt(i, M4(c.x, c.y, c.z)); chargeM.setColorAt(i, _c.setHex(c.lit > 0 ? 0xff5a3a : 0x5a2320)); }); chargeM.instanceMatrix.needsUpdate = true; if (chargeM.instanceColor) chargeM.instanceColor.needsUpdate = true; }
let byFoe = false; const laserM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: .7, depthWrite: false }), 4), chargeM = new T.InstancedMesh(new T.BoxGeometry(.42, .26, .3), new T.MeshBasicMaterial({ color: 0xffffff }), 8); for (const m of [laserM, chargeM]) { m.frustumCulled = false; m.count = 0; }
