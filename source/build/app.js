// Stands in for the online room: the same calls, carried over the home network, or directly between PCs over the internet with a game code. Also the update and quit buttons.
'use strict';
{
const N = window.kwNative, freeze = Object.freeze; let boot = null;
const make = async () => {
  let hear = null; const early = []; N.onLan((c, d) => hear ? hear(c, d) : early.push([c, d])); let me; try { me = await N.lanStart(); } catch { me = { id: [...crypto.getRandomValues(new Uint8Array(8))].map(v => v.toString(16).padStart(2, '0')).join(''), addr: [], off: 1 }; }
  const rooms = new Map(), up = new Set(); let live = true; // up: PCs on the home network. Players from the internet are in Web.wire
  const out = (o, loose) => { N.lanSend(o); Web.send(o, loose); };
  class Room {
    constructor(name) { this.name = name; this.P = new Map(); this.mine = {}; this.subs = new Set(); this.ons = new Set(); this.snap = freeze([]); this.dirty = 0; this.sendT = 0; this.gone = false; this.born = Date.now(); this.put(me.id, {}); }
    put(id, pr) { const o = this.P.get(id); this.P.set(id, freeze({ peer: id, by: null, isMe: id === me.id, sameTab: id === me.id, kind: 'viewer', guest: false, presence: freeze(pr), updatedAt: Date.now() })); this.touch(); return !o; }
    cut(id) { if (this.P.delete(id)) this.touch(); }
    touch() { this.snap = freeze([...this.P.values()]); if (!this.dirty) { this.dirty = 1; setTimeout(() => { this.dirty = 0; for (const s of [...this.subs]) this.give(s); }, 16); } }
    give(s) { if (this.gone || !this.subs.has(s)) return; const joined = [], updated = [], left = [], now = this.P; for (const p of now.values()) { const o = s.was.get(p.peer); if (!o) joined.push(p); else if (o !== p) updated.push(p); } for (const [id, p] of s.was) if (!now.has(id)) left.push(p); s.was = new Map(now); if (joined.length || updated.length || left.length) try { s.f({ peers: this.snap, joined, updated, left }); } catch (e) { console.error(e); } }
    onPeers(f) { const s = { f, was: new Map() }; this.subs.add(s); setTimeout(() => this.give(s), 0); return () => this.subs.delete(s); }
    on(topic, f) { const s = { topic, f }; this.ons.add(s); return () => this.ons.delete(s); }
    hear(from, topic, data) { const p = this.P.get(from); if (!p) return; for (const s of [...this.ons]) if (s.topic === topic) try { s.f({ peer: from, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, topic, data }); } catch (e) { console.error(e); } }
    peers() { return this.snap; } connected() { return live && !this.gone; } onConnection(f) { setTimeout(() => f(this.connected()), 0); return () => { }; }
    async emit(topic, data) { if (!this.gone) out({ m: { t: 'e', r: this.name, k: topic, d: data } }, topic === 'x'); }
    async presence(patch) { if (this.gone) return; const q = { ...this.mine }; for (const k in patch) if (patch[k] === null) delete q[k]; else q[k] = patch[k]; this.mine = q; this.put(me.id, { ...q }); if (!this.sendT) this.sendT = setTimeout(() => { this.sendT = 0; if (!this.gone) this.say(undefined, this.name && Date.now() - this.born > 4000); }, 30); if (!this.name && 'host' in patch) Web.hosting(patch.host); }
    say(to, loose) { out({ to, m: { t: 'p', r: this.name, d: this.mine } }, loose); }
    async leave() { if (this.gone) return; clearTimeout(this.sendT); out({ m: { t: 'l', r: this.name } }); this.gone = true; rooms.delete(this.name); this.subs.clear(); this.ons.clear(); Web.left(); }
  }
  const lobby = new Room(''), else_ = new Map(); rooms.set('', lobby); // else_: who is in rooms this copy has not joined yet
  lobby.join = async name => { let r = rooms.get(name); if (!r) { r = new Room(name); for (const [id, pr] of else_.get(name) || []) r.put(id, pr); rooms.set(name, r); r.say(); } return r; };
  const obj = v => v && typeof v === 'object' && !Array.isArray(v), linkUp = id => { lobby.P.has(id) || lobby.put(id, {}); for (const r of rooms.values()) r.say(id); };
  const linkDown = id => { if (up.has(id) || Web.wire.has(id)) return; for (const r of rooms.values()) r.cut(id); for (const m of else_.values()) m.delete(id); Web.relay(id, { t: 'l', r: Web.room }); };
  const take = (from, m, loose) => {
    if (!obj(m) || typeof m.r !== 'string' || m.r.length > 48 || from === me.id) return; const r = rooms.get(m.r), far = () => { let q = else_.get(m.r); if (!q) { if (else_.size > 60) else_.delete(else_.keys().next().value); else_.set(m.r, q = new Map()); } return q; };
    if (m.t === 'p') { if (loose && !r?.P.has(from)) return; const pr = obj(m.d) ? m.d : {}; if (m.r) far().set(from, pr); if (r?.put(from, pr) && m.r) Web.newcomer(from, r); } else if (m.t === 'e') r?.hear(from, String(m.k), m.d); else if (m.t === 'l' && m.r) { else_.get(m.r)?.delete(from); r?.cut(from); }
  };
  hear = (c, d) => {
    if (c === 'up') { up.add(d); linkUp(d); } else if (c === 'down') { up.delete(d); if (Web.wire.has(d)) linkUp(d); else linkDown(d); }
    else if (c === 'shut') { Web.shut = d; Web.show(); }
    else if (c === 'msg') { const { from, m } = d; if (m?.t === 'y') { if (typeof m.f === 'string' && !up.has(m.f) && rooms.get(m.m?.r)?.P.has(from)) take(m.f, m.m); } else { take(from, m); Web.relay(from, m); } }
  };

  // ---------- players from the internet. The host's PC is the hub: each guest has one sealed line to it, and it passes everyone's messages on.
  // With a relay the line runs through it, so no PC is told another's internet address. Without one it is direct
  const Web = {
    wire: new Map(), room: '', mode: '', code: '', err: '', shut: '', boards: 0, ice: [], last: new Map(), turn: 0, t: 0,
    show() { window.kwNet?.draw?.(); },
    send(o, loose) { if (!this.wire.size) return; if (o.to) { const l = this.wire.get(o.to); if (l && !up.has(o.to)) this.put(l, { m: o.m }, loose); } else for (const l of this.wire.values()) if (!up.has(l.id)) this.put(l, { m: o.m }, loose); },
    put(l, f, loose) { if (!l.ok) return; if (l.bit) return this.post(l.bit, loose ? { ...f, z: 1 } : f, loose); const s = JSON.stringify(f), c = loose && l.b?.readyState === 'open' && s.length < 1150 ? l.b : l.a; if (s.length > 98304 || c.readyState !== 'open') return; if (c === l.a && c.bufferedAmount > 6e6) return this.drop(l); if (loose && c.bufferedAmount > 3e5) return; try { c.send(s); } catch { } },
    q: [], post(bit, f, loose) { const s = JSON.stringify(f), o = this.q[this.q.length - 1]; if (s.length > 98304) return; if (o && o[1] === s && !(o[0] & bit)) o[0] |= bit; else this.q.push([bit, s, !!loose]); if (this.q.length === 1) queueMicrotask(() => this.flush()); }, flush() { const L = this.q; this.q = []; for (const o of L) N.meetPut(...o); },
    seat(n) { for (const l of this.wire.values()) if (l.seat === n) return l; },
    seated(id, n) { const l = { id, seat: n, bit: this.mode === 'host' ? 1 << n - 1 : 1, ok: true, a: { close() { } }, pc: { close() { } }, end: () => N.meetKick(n) }; this.wire.set(id, l); return l; },
    hello() { const n = this.turn, go = () => { if (n !== this.turn || this.hub) return; this.post(1, { w: { k: 'hello', id: me.id, v: window.PCX?.V || '' } }); setTimeout(go, 3000); }; go(); },
    onLine(m) {
      if (m.no) { const h = this.wire.get(this.hub); if (this.mode === 'host') { this.code = ''; this.err = 'No game code this time. Leave the game and host again to retry.'; this.show(); } else if (h) this.drop(h); else this.fail(m.no === 'full' ? 'That game is full.' : m.no === 'none' ? 'No open game has that code. Check it, and that your friend is still hosting. The code changes each time they host.' : 'That game closed.'); }
      else if (m.down) { const l = this.seat(m.down); if (l) this.drop(l); } else if (m.me !== undefined) { if (this.mode === 'guest' && !this.hub) { this.say = 'Found it. Connecting…'; this.show(); this.hello(); } else if (this.mode === 'host' && !m.back) for (const l of [...this.wire.values()]) this.drop(l); }
    },
    onPkt([n, t]) { for (const s of t.split('\n')) { let f; try { f = JSON.parse(s); } catch { continue; } if (!obj(f)) continue; const l = this.mode === 'host' ? this.seat(n) : this.wire.get(this.hub); if (obj(f.w)) this.word(n, l, f.w); else if (l && obj(f.m)) this.got(l, f, f.z === 1); } },
    word(n, l, w) {
      const okI = typeof w.id === 'string' && /^[0-9a-f]{16}$/.test(w.id) && w.id !== me.id;
      if (this.mode === 'host' && w.k === 'hello' && okI && n > 0 && n < 8) { const b = 1 << n - 1; if (l ? l.id !== w.id : this.wire.has(w.id) || rooms.get(this.room)?.P.has(w.id) && !up.has(w.id)) return; if (w.v !== (window.PCX?.V || '')) return this.post(b, { w: { k: 'no', w: 'ver' } }); this.post(b, { w: { k: 'ok', id: me.id } }); if (!l) { this.seated(w.id, n); this.show(); if (!up.has(w.id)) linkUp(w.id); } }
      else if (this.mode === 'guest' && !this.hub) { if (w.k === 'no') this.fail('That game is on a different version. Restart both games so they update, then try again.'); else if (w.k === 'ok' && okI) { this.hub = w.id; this.seated(w.id, 0); this.say = 'Connected. Getting the world…'; this.show(); if (!up.has(w.id)) linkUp(w.id); } }
    },
    got(l, f, loose) { if (this.mode === 'guest' && typeof f.f === 'string') { if (/^[0-9a-f]{16}$/.test(f.f) && !up.has(f.f)) take(f.f, f.m, loose); return; } if (up.has(l.id)) return; take(l.id, f.m, loose); this.relay(l.id, f.m, loose); },
    // hub only: pass on what one player said to those who can't hear them directly
    relay(from, m, loose) { if (this.mode !== 'host' || !this.room || !obj(m) || m.r !== this.room) return; if (m.t === 'e' && m.k === 'm' && Number.isInteger(m.d?.s)) this.last.set(from, m.d.s); const lan = up.has(from); for (const l of this.wire.values()) if (l.id !== from && !up.has(l.id)) this.put(l, { f: from, m }, loose); if (!lan) for (const id of rooms.get(this.room)?.P.keys() || []) if (id !== from && up.has(id)) N.lanSend({ to: id, m: { t: 'y', f: from, m } }); },
    newcomer(id, r) { if (this.mode !== 'host' || r.name !== this.room) return; const lan = up.has(id), l = this.wire.get(id); for (const p of r.P.values()) { if (p.peer === id || p.peer === me.id || lan && up.has(p.peer)) continue; const d = { ...p.presence }, s = this.last.get(p.peer); if (typeof d.q === 'number' && s !== undefined) d.q = Math.min(d.q, s); const m = { t: 'p', r: r.name, d }; if (lan) N.lanSend({ to: id, m: { t: 'y', f: p.peer, m } }); else if (l) this.put(l, { f: p.peer, m }); } },
    hosting(name) { if (name) { if (this.mode !== 'host' || this.room !== name) this.host(name); } else if (this.mode === 'host') this.stop(); },
    left() { if (this.mode === 'guest') this.stop(); },
    async host(name) { this.stop(); const n = ++this.turn; this.mode = 'host'; this.room = name; this.show(); let q; try { q = await N.meetOpen(me.id, null); } catch { } if (n !== this.turn) return; if (!q) this.err = 'No game code this time. Leave the game and host again to retry.'; else { this.code = q.code; this.ice = q.ice; } this.show(); },
    async join(code) {
      this.stop(); const n = ++this.turn; this.mode = 'guest'; this.err = ''; this.say = 'Looking for that game…'; this.show(); let q; try { q = await N.meetOpen(me.id, code); } catch { } if (n !== this.turn) return; if (!q) { this.stop(); this.err = 'That is not a game code. It has 8 letters and numbers, like BKR7-4WXM.'; return this.show(); }
      this.rel = !!q.relay; this.ice = q.ice; this.code = q.code; const at = Math.random().toString(36).slice(2, 10), t0 = Date.now(); this.at = at; const ask = () => { if (n !== this.turn || this.mode !== 'guest') return; const s = (Date.now() - t0) / 1000, l = this.wire.get(this.hub); if (l?.ok) { if (s > 60 && !rooms.has(this.room)) return this.fail('That game did not answer. Try again.'); if (!this.room) setTimeout(ask, 1000); return; }
        if (!this.hub && s > 20 && !(this.rel && this.boards)) return this.fail(this.boards ? 'No open game has that code. Check it, and that your friend is still hosting. The code changes each time they host.' : 'The online service did not answer. Check this PC\'s internet connection and try again.'); if (s > 50) return this.fail(this.rel ? 'That game did not answer. Try again.' : 'Found the game, but the two networks would not connect. Try again, or have someone else host.'); if (!this.rel && !this.hub && this.boards) N.meetSend('h', { k: 'hello', a: at, v: window.PCX?.V || '' }); setTimeout(ask, this.boards ? 2500 : 500); }; ask();
    },
    fail(t) { this.stop(); this.err = t; this.show(); },
    stop() { this.flush(); this.turn++; const L = [...this.wire.values()]; this.wire.clear(); for (const l of L) { l.ok = false; try { l.a.close(); } catch { } setTimeout(() => l.pc.close(), 300); if (!up.has(l.id)) { for (const r of rooms.values()) r.cut(l.id); for (const m of else_.values()) m.delete(l.id); } } this.mode = this.room = this.code = this.err = this.say = ''; this.hub = null; this.boards = 0; this.last.clear(); N.meetClose(); this.show(); },
    drop(l) { if (this.wire.get(l.id) !== l) { try { l.pc.close(); } catch { } return; } this.wire.delete(l.id); clearTimeout(l.t); l.ok = false; l.end?.(); try { l.pc.close(); } catch { } if (l.id === this.hub) { for (const r of rooms.values()) if (r.name) for (const id of [...r.P.keys()]) if (id !== me.id && !up.has(id)) r.cut(id); linkDown(l.id); this.stop(); } else linkDown(l.id); this.show(); },
    line(id, at) {
      const pc = new RTCPeerConnection({ iceServers: this.ice.map(urls => ({ urls })) }), l = { id, at, pc, ok: false }; l.a = pc.createDataChannel('a', { negotiated: true, id: 1 }); l.b = pc.createDataChannel('b', { negotiated: true, id: 2, maxRetransmits: 0 }); this.wire.set(id, l); l.t = setTimeout(() => l.ok || this.drop(l), 45000);
      l.a.onopen = () => { if (this.wire.get(id) !== l) return; l.ok = true; if (this.mode === 'guest') { this.say = 'Connected. Getting the world…'; N.meetClose(); } this.show(); if (!up.has(id)) linkUp(id); }; l.a.onclose = () => this.drop(l); pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') this.drop(l); };
      const got = loose => e => { if (this.wire.get(id) !== l || typeof e.data !== 'string' || e.data.length > 98304) return; let f; try { f = JSON.parse(e.data); } catch { return; } if (obj(f) && obj(f.m)) this.got(l, f, loose); }; l.a.onmessage = got(false); l.b.onmessage = got(true); return l;
    },
    // The browser hides this PC's home address in its offer. The other player may be in the same house, so put it back
    async full(pc) { await new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 5000); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); }); const A = me.addr.map(a => a.split(':')[0]); return pc.localDescription.sdp.split('\r\n').flatMap(s => { const p = s.split(' '); return s.startsWith('a=candidate:') && p[2]?.toLowerCase() === 'udp' && p[4]?.endsWith('.local') ? [s, ...A.map(a => { const q = [...p]; q[4] = a; return q.join(' '); })] : [s]; }).join('\r\n'); },
    async note(from, m) {
      if (!obj(m)) return; const okA = typeof m.a === 'string' && m.a.length < 12;
      if (this.mode === 'host' && m.k === 'hello' && okA) { let l = this.wire.get(from); if (l && l.at === m.a) { if (l.sdp && !l.ok) N.meetSend(from, { k: 'offer', a: m.a, id: me.id, s: l.sdp }); return; } const no = m.v !== (window.PCX?.V || '') ? 'ver' : !l && this.wire.size > 6 ? 'full' : ''; if (no) return N.meetSend(from, { k: 'no', a: m.a, w: no }); if (l) this.drop(l); l = this.line(from, m.a); try { await l.pc.setLocalDescription(await l.pc.createOffer()); l.sdp = await this.full(l.pc); if (this.wire.get(from) === l) N.meetSend(from, { k: 'offer', a: m.a, id: me.id, s: l.sdp }); } catch (e) { console.warn(e); this.drop(l); } }
      else if (this.mode === 'host' && m.k === 'answer') { const l = this.wire.get(from); if (l && l.at === m.a && !l.ans && typeof m.s === 'string') { l.ans = 1; try { await l.pc.setRemoteDescription({ type: 'answer', sdp: m.s }); } catch (e) { console.warn(e); this.drop(l); } } }
      else if (this.mode === 'guest' && m.a === this.at) {
        if (m.k === 'no') return this.fail(m.w === 'ver' ? 'That game is on a different version. Restart both games so they update, then try again.' : 'That game is full.');
        if (m.k === 'offer' && typeof m.s === 'string' && from === m.id && from !== me.id && !this.hub) { this.hub = from; this.say = 'Found it. Connecting…'; this.show(); const l = this.line(from, m.a), n = this.turn; try { await l.pc.setRemoteDescription({ type: 'offer', sdp: m.s }); await l.pc.setLocalDescription(await l.pc.createAnswer()); const s = await this.full(l.pc); let k = 0; const go = () => { if (n !== this.turn || l.ok || this.wire.get(from) !== l || k++ > 9) return; N.meetSend('h', { k: 'answer', a: m.a, s }); setTimeout(go, 3000); }; go(); } catch (e) { console.warn(e); this.drop(l); } }
      }
    }
  };
  N.onMeet((c, d) => { if (c === 'state') { Web.boards = d; Web.show(); } else if (c === 'msg') Web.note(d.from, d.m); else if (c === 'line') Web.onLine(d); else if (c === 'pkt') Web.onPkt(d); });
  // a guest's line is up and the host has said which game is open: go in
  lobby.onPeers(({ peers }) => { if (Web.mode !== 'guest' || Web.room) return; const p = peers.find(p => p.peer === Web.hub && p.presence.host); if (!p || !Web.wire.get(Web.hub)?.ok) return; Web.room = String(p.presence.host).slice(0, 40); window.PCX.netDbg.joinGame(Web.room, p.peer); });
  for (const q of early) hear(...q);
  window.kwNet = { me, up, Web, draw: null }; return lobby;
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
  // online: a game code to give friends, and a place to type theirs
  const GET = 'https://github.com/6wsfwhshty-debug/kalebs-world/raw/main/Kalebs-World-Setup.exe', cc = $q('mcC'), ci = $q('mcI'), cg = $q('mcGo'), cp = $q('mcCopy'); let addrs = '', seen = false; const eye = el('button', { className: 'act', type: 'button', textContent: 'Show this PC\'s home address', onclick: () => { seen = !seen; eye.textContent = seen ? 'Hide home address' : 'Show this PC\'s home address'; draw(); } }); $q('mpMe').before(el('div', { className: 'btns' }, eye));
  const draw = () => { const W = window.kwNet?.Web; if (!W) return; const host = W.mode === 'host', busy = W.mode === 'guest'; $q('mcH').hidden = !host; cc.textContent = W.code && host ? W.code : ''; cp.hidden = !W.code; $q('mcS').textContent = W.err && host ? W.err : !W.code ? 'Getting a game code…' : W.boards ? `Friends anywhere can join with this code while your game is open.` : 'Connecting to the online service. Players on your home network can already join.'; $q('mcJ').textContent = busy ? W.say : !host && W.err || ''; cg.disabled = busy && !W.room; eye.parentNode.hidden = !window.kwNet.me.addr.length; $q('mpMe').textContent = (seen || !window.kwNet.me.addr.length ? addrs : '') + (W.shut ? ` A PC was found at home, but it is not letting this one connect. Join with a game code instead, or allow Kaleb's World in Windows Firewall on both PCs.` : ''); };
  const link = () => window.claude.use('room').then(() => { window.kwNet.draw = draw; const a = window.kwNet.me.addr; addrs = window.kwNet.me.off ? 'The home network could not be opened on this PC. Game codes still work.' : a.length ? `This PC's address: ${a.join(' or ')}.` : 'This PC is not on a network.'; draw(); });
  $q('mpB').addEventListener('click', link); cg.onclick = async () => { await link(); window.kwNet.Web.join(ci.value); }; ci.oninput = () => { const v = ci.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); ci.value = v.length > 4 ? v.slice(0, 4) + '-' + v.slice(4) : v; }; ci.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !cg.disabled) cg.onclick(); };
  cp.onclick = async () => { await N.copy(`Come play Kaleb's World with me!\n\n1. Download and install it on a Windows PC: ${GET}\n2. Open it, then choose Play, then Multiplayer.\n3. Type this game code and press Join: ${window.kwNet.Web.code}\n\nThe code works while my game is open.`); cp.textContent = 'Invite copied'; setTimeout(() => cp.textContent = 'Copy invite', 2500); };
  // joining by address, for home networks where the PCs can't find each other
  const go = $q('mpGo'), inp = $q('mpA'); go.onclick = async () => { const v = inp.value.trim(); go.disabled = true; $q('mpI').textContent = 'Connecting…'; let ok = false; try { await link(); ok = await N.lanDial(v); } catch { } go.disabled = false; $q('mpI').textContent = ok ? 'Connected. If that player is hosting, their game is listed above.' : 'No answer from that address. Use a game code instead, or check the number and that the other PC has Multiplayer open.'; }; inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go.onclick(); };
  const t0 = setInterval(() => { if ($q('load')?.classList.contains('off')) { clearInterval(t0); N.good(); window.kwStarted = 1; } }, 500);
});
}
