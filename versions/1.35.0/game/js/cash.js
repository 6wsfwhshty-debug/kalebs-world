// Kaleb's World: money. Kept in cents so it always adds up.
"use strict";
const CASH = { v: 0, el: null }, CASHMAX = 9e13, usd = c => '$' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
try { if (localStorage.getItem('gw:cashR') !== '1') { localStorage.setItem('gw:cash', '0'); localStorage.setItem('gw:cashR', '1'); } } catch { } // everyone started over at zero, once, with 1.7.1
try { CASH.v = clamp(Math.round(+localStorage.getItem('gw:cash')) || 0, 0, CASHMAX); if (localStorage.getItem('gw:cashD') !== '1') { CASH.v = Math.round(CASH.v / 10); localStorage.setItem('gw:cash', String(CASH.v)); localStorage.setItem('gw:cashD', '1'); } } catch { } // divided by ten, once, with 1.35.0
function drawCash() { const e = CASH.el ??= document.getElementById('cash'); if (e) e.firstChild.textContent = usd(CASH.v); }
function earn(c, why) {
  c = Math.round(c); if (!(c > 0)) return; CASH.v = Math.min(CASHMAX, CASH.v + c); try { localStorage.setItem('gw:cash', String(CASH.v)); } catch { } drawCash(); const e = CASH.el, b = document.createElement('i'); b.textContent = `+${usd(c)} ${why}`; e.append(b); while (e.querySelectorAll('i').length > 4) e.querySelector('i').remove(); setTimeout(() => b.remove(), 2400); blip(1320, .07, .05, 1760);
}
const PAY = { win: 10000 }; // money comes from quests (quests.js), battles and the casino. Taking people down pays nothing

// ---------- people on the pavements can be hit
function folkOn(O, D, max) { let best = null; if (match?.ph === 'wave' || match?.ph === 'over') return null; for (const f of folk) { if (!f.on || f.rag || f.hit > 0 || Math.hypot(f.x - O.x, f.z - O.z) > 260) continue; const h = hitBot(f, O, D, best ? best.t : max); if (h) best = { t: h.t, f, p: O.clone().addScaledVector(D, h.t) }; } return best; }
function killFolk(f, push, p) { if (!f.on || f.rag || f.hit > 0) return; ragStart(f, push); f.hit = 7; if (!f.rag) { f.on = false; f.hit = 0; } scare = 8; if (p) puff(p, 3, 0xb9b0a4, 1, .12, .5, .4); crime(15); }
