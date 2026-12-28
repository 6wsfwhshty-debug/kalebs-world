// Kaleb's World: style. Flashy play fills a meter on the left, and each move you pull off is named under it.
"use strict";
const STY = { v: 0, hold: 0, L: [], c: '', q: 0, el: null, rk: -1, dirty: 0, kt: 0, kn: 0 };
const SRANK = [[60, 'Decent', '#9ecbff'], [180, 'Cool', '#6dff9a'], [340, 'Blazing', '#ffe14d'], [540, 'Awesome', '#ffab3d'], [780, 'Superstar', '#ff6b5e'], [1060, 'Kaleb mode!', '#ff9df2']], SMAX = 1400;
function sty(name, pts, col = '#fff') { if (!XT.style || STY.q || !walking) return; STY.v = Math.min(SMAX, STY.v + pts); STY.hold = 1.6; const l = STY.L[0]; if (l && l.n === name && l.t > 2.6) { l.x++; l.t = 4; } else { STY.L.unshift({ n: name, col, x: 1, t: 4, id: Math.random() }); if (STY.L.length > 7) STY.L.length = 7; } STY.dirty = 1; }
// b went down because of you. c is how: a coin, a blast, a vehicle, or plain shooting
function styKill(b, zone, c = STY.c) {
  if (!XT.style || STY.q || !walking) return; if (b.T_) return sty('Target', 20, '#d8e2ee'); if (b.boss) return sty('Helicopter down', 400, '#ff6b5e'); sty('Kill', 60); STY.kn = STY.kt > 0 ? STY.kn + 1 : 1; STY.kt = 1.8;
  if (!c && zone === 'head') sty('Headshot', 30, '#ff8f7a'); if (c === 'boom') sty('Blown up', 30, '#ffab3d'); if (c === 'ride') sty('Road kill', 35, '#ffab3d'); if (b.kind === 'heavy') sty('Heavy down', 50, '#9ecbff');
  if (!drv && !me.dead) { if (me.sl > 0) sty('Slide kill', 40, '#6dff9a'); else if (!me.on && !me.sw) sty('Mid-air', 40, '#6dff9a'); } if (!c && Math.hypot(b.x - me.x, b.y - me.y, b.z - me.z) > 70) sty('Long shot', 40, '#9ecbff');
  if (STY.kn > 1) sty(STY.kn === 2 ? 'Double kill' : STY.kn === 3 ? 'Triple kill' : 'Multikill', 25 * STY.kn, '#ff9df2');
}
const styClear = () => { STY.v = STY.hold = STY.kt = STY.kn = 0; STY.L = []; STY.dirty = 1; };
function stepStyle(dt) {
  const S = STY; S.q = 0; if (!XT.style) { if (S.el && !S.el.hidden) { styClear(); S.el.hidden = true; } return; } if (!S.el) { const e = S.el = document.createElement('div'); e.id = 'sty'; e.hidden = true; e.innerHTML = '<b></b><div><i></i></div><ul></ul>'; document.body.append(e); }
  if (!walking || me.dead) { if (S.v || S.L.length) styClear(); } S.kt -= dt; if ((S.hold -= dt) < 0) S.v = Math.max(0, S.v - dt * (16 + Math.max(0, S.rk) * 14)); for (let i = S.L.length - 1; i >= 0; i--) if ((S.L[i].t -= dt) <= 0) { S.L.splice(i, 1); S.dirty = 1; }
  let rk = -1; SRANK.forEach((r, i) => { if (S.v >= r[0]) rk = i; }); const e = S.el, on = walking && (S.v > 0 || S.L.length > 0); if (e.hidden === on) e.hidden = !on; if (!on) { S.rk = -1; return; }
  if (rk !== S.rk || S.dirty) { const b = e.children[0], up = rk > S.rk; S.rk = rk; b.textContent = rk < 0 ? '' : SRANK[rk][1]; e.style.setProperty('--k', rk < 0 ? '#fff' : SRANK[rk][2]); if (up) { b.style.animation = 'none'; b.getBoundingClientRect(); b.style.animation = ''; } }
  if (S.dirty) { S.dirty = 0; const u = e.children[2]; u.textContent = ''; for (const l of S.L) { const q = document.createElement('li'); q.textContent = `+${l.n}${l.x > 1 ? ' x' + l.x : ''}`; q.style.color = l.col; if (l.t > 3.9) q.className = 'new'; u.append(q); } }
  const lo = rk < 0 ? 0 : SRANK[rk][0], hi = rk + 1 < SRANK.length ? SRANK[rk + 1][0] : SMAX; e.children[1].firstChild.style.transform = `scaleX(${clamp((S.v - lo) / (hi - lo), 0, 1)})`; const U_ = e.children[2].children; S.L.forEach((l, i) => { if (U_[i]) U_[i].style.opacity = Math.min(1, l.t * 1.6); });
}
