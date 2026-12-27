// Stands in for the online room: the same calls, carried over the home network by the Windows program. Also the update and quit buttons.
'use strict';
{
const N = window.kwNative, freeze = Object.freeze; let boot = null;
const make = async () => {
  let hear = null; const early = []; N.onLan((c, d) => hear ? hear(c, d) : early.push([c, d])); const me = await N.lanStart(), rooms = new Map(), up = new Set(); let live = true;
  class Room {
    constructor(name) { this.name = name; this.P = new Map(); this.mine = {}; this.subs = new Set(); this.ons = new Set(); this.snap = freeze([]); this.dirty = 0; this.sendT = 0; this.gone = false; this.put(me.id, {}); }
    put(id, pr) { const o = this.P.get(id); this.P.set(id, freeze({ peer: id, by: null, isMe: id === me.id, sameTab: id === me.id, kind: 'viewer', guest: false, presence: freeze(pr), updatedAt: Date.now() })); this.touch(); return !o; }
    cut(id) { if (this.P.delete(id)) this.touch(); }
    touch() { this.snap = freeze([...this.P.values()]); if (!this.dirty) { this.dirty = 1; setTimeout(() => { this.dirty = 0; for (const s of [...this.subs]) this.give(s); }, 16); } }
    give(s) { if (this.gone || !this.subs.has(s)) return; const joined = [], updated = [], left = [], now = this.P; for (const p of now.values()) { const o = s.was.get(p.peer); if (!o) joined.push(p); else if (o !== p) updated.push(p); } for (const [id, p] of s.was) if (!now.has(id)) left.push(p); s.was = new Map(now); if (joined.length || updated.length || left.length) try { s.f({ peers: this.snap, joined, updated, left }); } catch (e) { console.error(e); } }
    onPeers(f) { const s = { f, was: new Map() }; this.subs.add(s); setTimeout(() => this.give(s), 0); return () => this.subs.delete(s); }
    on(topic, f) { const s = { topic, f }; this.ons.add(s); return () => this.ons.delete(s); }
    hear(from, topic, data) { const p = this.P.get(from); if (!p) return; for (const s of [...this.ons]) if (s.topic === topic) try { s.f({ peer: from, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, topic, data }); } catch (e) { console.error(e); } }
    peers() { return this.snap; } connected() { return live && !this.gone; } onConnection(f) { setTimeout(() => f(this.connected()), 0); return () => { }; }
    async emit(topic, data) { if (!this.gone) N.lanSend({ m: { t: 'e', r: this.name, k: topic, d: data } }); }
    async presence(patch) { if (this.gone) return; const q = { ...this.mine }; for (const k in patch) if (patch[k] === null) delete q[k]; else q[k] = patch[k]; this.mine = q; this.put(me.id, { ...q }); if (!this.sendT) this.sendT = setTimeout(() => { this.sendT = 0; if (!this.gone) this.say(); }, 30); }
    say(to) { N.lanSend({ to, m: { t: 'p', r: this.name, d: this.mine } }); }
    async leave() { if (this.gone) return; this.gone = true; clearTimeout(this.sendT); rooms.delete(this.name); N.lanSend({ m: { t: 'l', r: this.name } }); this.subs.clear(); this.ons.clear(); }
  }
  const lobby = new Room(''), else_ = new Map(); rooms.set('', lobby); // else_: who is in rooms this copy has not joined yet
  lobby.join = async name => { let r = rooms.get(name); if (!r) { r = new Room(name); for (const [id, pr] of else_.get(name) || []) r.put(id, pr); rooms.set(name, r); r.say(); } return r; };
  hear = (c, d) => {
    if (c === 'up') { up.add(d); lobby.put(d, {}); for (const r of rooms.values()) r.say(d); }
    else if (c === 'down') { up.delete(d); for (const r of rooms.values()) r.cut(d); for (const m of else_.values()) m.delete(d); }
    else if (c === 'msg') { const { from, m } = d; if (!m || typeof m !== 'object' || typeof m.r !== 'string' || m.r.length > 48) return; const r = rooms.get(m.r), far = () => { let q = else_.get(m.r); if (!q) { if (else_.size > 60) else_.delete(else_.keys().next().value); else_.set(m.r, q = new Map()); } return q; };
      if (m.t === 'p') { const pr = m.d && typeof m.d === 'object' && !Array.isArray(m.d) ? m.d : {}; if (m.r) far().set(from, pr); r?.put(from, pr); } else if (m.t === 'e') r?.hear(from, String(m.k), m.d); else if (m.t === 'l' && m.r) { else_.get(m.r)?.delete(from); r?.cut(from); } }
  }; for (const q of early) hear(...q);
  window.kwNet = { me, up }; return lobby;
};
if (N) window.claude = freeze({ use: async n => n === 'room' ? boot ??= make() : n === 'desktop' ? { window: {} } : null });

const $q = i => document.getElementById(i), el = (t, a = {}, ...k) => { const e = document.createElement(t); Object.assign(e, a); e.append(...k); return e; };
if (N) addEventListener('DOMContentLoaded', () => {
  // updates
  const line = $q('upN'), btn = $q('upB'); let st = { state: 'current' };
  const show = s => { st = s; line.textContent = { ready: `Version ${s.version} is ready. It starts the next time you open the game.`, installer: `Version ${s.version} needs a new installer. Ask for the link.`, failed: 'Could not check for updates. The game still works, and it will try again later.', off: 'This copy does not get updates yet.' }[s.state] || 'You have the newest version. New ones arrive by themselves.'; btn.hidden = s.state === 'off' || s.state === 'installer'; btn.textContent = s.state === 'ready' ? 'Restart and update' : 'Check for updates'; };
  btn.onclick = async () => { if (st.state === 'ready') return N.updateRestart(); btn.disabled = true; line.textContent = 'Checking…'; try { show(await N.updateCheck()); } finally { btn.disabled = false; } };
  N.updateState().then(show); let told = ''; N.onUpdate(s => { show(s); if (s.state === 'ready' && told !== s.version) { told = s.version; try { toast('A new version is ready. Open Settings to restart into it.'); } catch { } } });
  $q('quitB').onclick = () => N.quit();
  // joining by address, for networks where the PCs can't find each other
  const go = $q('mpGo'), inp = $q('mpA'); go.onclick = async () => { const v = inp.value.trim(); go.disabled = true; $q('mpI').textContent = 'Connecting…'; let ok = false; try { await window.claude.use('room'); ok = await N.lanDial(v); } catch { } go.disabled = false; $q('mpI').textContent = ok ? 'Connected. If that player is hosting, their game is listed above.' : 'No answer from that address. Check the number, and that the other PC has Multiplayer open.'; }; inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go.onclick(); };
  $q('mpB').addEventListener('click', () => window.claude.use('room').then(() => { const a = window.kwNet.me.addr; $q('mpMe').textContent = a.length ? `This PC's address: ${a.join(' or ')}` : 'This PC is not on a network.'; }).catch(() => { $q('mpMe').textContent = 'The network could not be opened on this PC.'; }));
  const t0 = setInterval(() => { if ($q('load')?.classList.contains('off')) { clearInterval(t0); N.good(); window.kwStarted = 1; } }, 500);
});
}
