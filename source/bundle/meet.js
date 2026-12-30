// How two games find each other over the internet. Both know the same game code. They leave each other sealed notes on free public message boards (MQTT over secure WebSocket),
// just long enough to agree on a direct line between the PCs. No game data passes through here, and a note can only be read or written by someone who has the code.
'use strict';
const crypto = require('crypto'), { promisify } = require('util'), scrypt = promisify(crypto.scrypt);
const BOARDS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'], ICE = ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'];
const ABC = 'BCDFGHJKMNPQRSTVWXYZ23456789'; // no vowels and nothing that looks like something else
const tidy = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), okC = c => c.length === 8 && [...c].every(q => ABC.includes(q)), show = c => c.slice(0, 4) + '-' + c.slice(4);
const str = s => { const b = Buffer.from(s); return Buffer.concat([Buffer.from([b.length >> 8, b.length & 255]), b]); }, pack = (h, ...p) => { const b = Buffer.concat(p); let n = b.length; const l = []; do { let q = n & 127; n >>= 7; if (n) q |= 128; l.push(q); } while (n); return Buffer.concat([Buffer.from([h, ...l]), b]); };

// The relay (source/relay): when there is one, online play goes through it and the PCs never learn each other's internet address. Packets are sealed with the game code, so the relay can't read them.
const RELAY = '';
class Relay {
  constructor(url, key, host, tell) { Object.assign(this, { url, key, host, tell, up: false, dead: false, sat: false, tok: crypto.randomBytes(16).toString('hex'), q: [], size: 0, last: 0, tries: 0, lost: Date.now() }); this.beat = setInterval(() => { if (!this.up) return; if (Date.now() - this.heard > 12000) return this.again(this.w); this.w.send('{"hi":1}'); }, 5000); this.dial(); }
  dial() {
    if (this.dead) return; let w; try { w = this.w = new WebSocket(this.url); } catch { return this.again(this.w = null); } w.binaryType = 'arraybuffer'; w.onerror = () => { }; w.onclose = () => this.again(w); this.slow = setTimeout(() => this.again(w), 9000);
    w.onopen = () => w.send(JSON.stringify({ h: this.host ? 1 : 0, t: this.tok })); w.onmessage = e => { if (this.w === w) { this.heard = Date.now(); this.got(e.data); } };
  }
  again(w) { if (this.w !== w) return; this.w = null; clearTimeout(this.slow); try { w?.close(); } catch { } if (this.up) { this.up = false; this.lost = Date.now(); this.tries = 0; this.tell('state', 0); } if (this.dead) return; if (this.sat && !this.host && Date.now() - this.lost > 25000) return this.no('gone'); this.re = setTimeout(() => this.dial(), Math.min(400 * 1.7 ** this.tries++, 15000)); }
  no(why) { if (this.dead) return; this.end(); this.tell('line', { no: why }); }
  got(d) {
    if (typeof d === 'string') { let m; try { m = JSON.parse(d); } catch { return; } if (m.no) { if (this.host && m.no === 'gone') return; return this.no(String(m.no)); } if (Number.isInteger(m.me)) { clearTimeout(this.slow); if (this.sat && !m.back) { if (!this.host) return this.no('gone'); this.q = []; this.size = 0; } this.up = this.sat = true; this.tries = 0; this.tell('state', 1); this.tell('line', { me: m.me, back: !!m.back }); this.flush(); } else if (Number.isInteger(m.down)) this.tell('line', { down: m.down }); return; }
    let b = Buffer.from(d), seat = 0; if (this.host) { seat = b[0]; b = b.subarray(1); } if (b.length < 29) return; try { const c = crypto.createDecipheriv('aes-256-gcm', this.key, b.subarray(0, 12)); c.setAuthTag(b.subarray(12, 28)); c.setAAD(Buffer.from(this.host ? 'g' : 'h')); this.tell('pkt', [seat, Buffer.concat([c.update(b.subarray(28)), c.final()]).toString()]); } catch { }
  }
  put(who, s, loose) { if (this.dead || loose && (!this.up || this.size > 3e5 || this.w.bufferedAmount > 3e5)) return; const l = this.q[this.q.length - 1]; if (l && l.who === who && l.n + s.length < 9e4) { l.t.push(s); l.n += s.length; } else this.q.push({ who, t: [s], n: s.length }); this.size += s.length; if (this.size > 8e6) return this.no('gone'); if (this.up && !this.wait) this.wait = setTimeout(() => this.flush(), Math.max(0, 50 - (Date.now() - this.last))); }
  // everything said in the last twentieth of a second goes in one packet
  flush() {
    clearTimeout(this.wait); this.wait = 0; if (!this.up || !this.q.length) return; this.last = Date.now(); const L = []; let n = 0; while (this.q.length && n < 9e4 && (this.host || !L.length)) { const q = this.q.shift(), t = Buffer.from(q.t.join('\n')), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', this.key, iv); c.setAAD(Buffer.from(this.host ? 'h' : 'g')); const x = Buffer.concat([c.update(t), c.final()]), b = Buffer.concat([iv, c.getAuthTag(), x]); this.size -= q.n; n += b.length; if (this.host) { const h = Buffer.alloc(5); h[0] = q.who; h.writeUInt32BE(b.length, 1); L.push(h); } L.push(b); }
    this.w.send(Buffer.concat(L)); if (this.q.length) this.wait = setTimeout(() => this.flush(), 50);
  }
  kick(n) { if (this.up) this.w.send(JSON.stringify({ kick: n })); }
  end() { if (this.dead) return; if (this.up) { try { this.flush(); this.w.send('{"bye":1}'); } catch { } } this.dead = true; this.up = false; clearInterval(this.beat); clearTimeout(this.re); clearTimeout(this.slow); clearTimeout(this.wait); try { this.w?.close(); } catch { } this.w = null; }
}

// one message board: just enough MQTT 3.1.1 to listen on one topic and post to another
class Board {
  constructor(url, topic, hear, state) { Object.assign(this, { url, topic, hear, state, up: false, dead: false, wait: 1500 }); this.dial(); }
  dial() {
    if (this.dead) return; let buf = Buffer.alloc(0), w; const again = () => { if (this.w !== w) return; this.w = null; clearInterval(this.ping); clearTimeout(this.slow); if (this.up) { this.up = false; this.state(); } if (!this.dead) this.re = setTimeout(() => this.dial(), this.wait = Math.min(this.wait * 1.7, 30000)); };
    try { w = this.w = new WebSocket(this.url, 'mqtt'); } catch { this.w = w = undefined; return again(); } w.binaryType = 'arraybuffer'; w.onerror = () => { }; w.onclose = again; this.slow = setTimeout(() => { try { w.close(); } catch { } again(); }, 9000);
    w.onopen = () => w.send(pack(0x10, str('MQTT'), Buffer.from([4, 2, 0, 50]), str('kw' + crypto.randomBytes(8).toString('hex'))));
    w.onmessage = e => { buf = Buffer.concat([buf, Buffer.from(e.data)]); for (;;) { let n = 0, k = 1, m = 1; if (buf.length < 2) return; for (;; k++) { if (k > 4) return w.close(); if (k >= buf.length) return; n += (buf[k] & 127) * m; m *= 128; if (!(buf[k] & 128)) break; } k++; if (n > 65536) return w.close(); if (buf.length < k + n) return; const h = buf[0] >> 4, b = buf.subarray(k, k + n); buf = buf.subarray(k + n);
      if (h === 2) { if (b[1]) return w.close(); w.send(pack(0x82, Buffer.from([0, 1]), str(this.topic), Buffer.from([0]))); this.ping = setInterval(() => w.readyState === 1 && w.send(Buffer.from([0xc0, 0])), 25000); } else if (h === 9) { clearTimeout(this.slow); if (b[2] === 128) return w.close(); this.up = true; this.wait = 1500; this.state(); } else if (h === 3 && n > 2) { const t = b.readUInt16BE(0); if (b.length >= 2 + t) this.hear(b.subarray(2 + t)); } } };
  }
  post(topic, b) { if (this.up && this.w?.readyState === 1) this.w.send(pack(0x30, str(topic), b)); }
  end() { this.dead = true; clearTimeout(this.re); clearTimeout(this.slow); clearInterval(this.ping); try { this.w?.close(); } catch { } this.w = null; }
}
class Meet {
  constructor(tell) { this.tell = tell; this.boards = []; this.n = 0; }
  async open(me, code) {
    this.close(); const host = !code, turn = ++this.n, c = host ? Array.from({ length: 8 }, () => ABC[crypto.randomInt(ABC.length)]).join('') : tidy(code); if (!okC(c)) return null;
    const k = await scrypt(c, 'kalebs-world meet 1', 48, { N: 32768, r: 8, p: 1, maxmem: 64e6 }); if (turn !== this.n) return null; this.key = k.subarray(0, 32); this.me = host ? 'h' : String(me); this.id = String(me); this.top = 'kalebsworld/' + k.subarray(32).toString('hex') + '/'; this.seen = new Set();
    const R = process.env.KW_RELAY ?? RELAY; if (R) { this.relay = new Relay(R + '/r/' + k.subarray(32).toString('hex'), this.key, host, this.tell); return { code: show(c), host, relay: true }; }
    const L = process.env.KW_BOARDS ? process.env.KW_BOARDS.split(',') : BOARDS; this.boards = L.map(u => new Board(u, this.top + this.me, b => this.hear(b), () => this.tell('state', this.boards.filter(q => q.up).length)));
    return { code: show(c), host, ice: process.env.KW_STUN ? process.env.KW_STUN.split(',') : ICE };
  }
  hear(b) { try { if (b.length < 30) return; const d = crypto.createDecipheriv('aes-256-gcm', this.key, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); d.setAAD(Buffer.from(this.me)); const q = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString()); if (this.seen.has(q.i) || typeof q.f !== 'string' || !/^[0-9a-f]{16}$/.test(q.f)) return; this.seen.add(q.i); if (this.seen.size > 2000) this.seen.delete(this.seen.values().next().value); this.tell('msg', { from: q.f, m: q.m }); } catch { } }
  send(to, m) { if (!this.boards.length || !(to === 'h' || /^[0-9a-f]{16}$/.test(to))) return; const t = JSON.stringify({ i: crypto.randomBytes(9).toString('base64'), f: this.id, m }); if (t.length > 24000) return; const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', this.key, iv); c.setAAD(Buffer.from(to)); const x = Buffer.concat([c.update(t), c.final()]), b = Buffer.concat([iv, c.getAuthTag(), x]); for (const q of this.boards) q.post(this.top + to, b); }
  close() { this.n++; this.relay?.end(); this.relay = null; for (const b of this.boards) b.end(); this.boards = []; }
}
exports.Meet = Meet; exports.BOARDS = BOARDS;
