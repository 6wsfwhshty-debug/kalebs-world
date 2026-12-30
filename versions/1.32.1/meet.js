// How two games find each other over the internet. Both know the same game code. They leave each other sealed notes on free public message boards (MQTT over secure WebSocket),
// just long enough to agree on a direct line between the PCs. No game data passes through here, and a note can only be read or written by someone who has the code.
'use strict';
const crypto = require('crypto'), { promisify } = require('util'), scrypt = promisify(crypto.scrypt);
const BOARDS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'], ICE = ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'];
const ABC = 'BCDFGHJKMNPQRSTVWXYZ23456789'; // no vowels and nothing that looks like something else
const tidy = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), okC = c => c.length === 8 && [...c].every(q => ABC.includes(q)), show = c => c.slice(0, 4) + '-' + c.slice(4);
const str = s => { const b = Buffer.from(s); return Buffer.concat([Buffer.from([b.length >> 8, b.length & 255]), b]); }, pack = (h, ...p) => { const b = Buffer.concat(p); let n = b.length; const l = []; do { let q = n & 127; n >>= 7; if (n) q |= 128; l.push(q); } while (n); return Buffer.concat([Buffer.from([h, ...l]), b]); };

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
    const L = process.env.KW_BOARDS ? process.env.KW_BOARDS.split(',') : BOARDS; this.boards = L.map(u => new Board(u, this.top + this.me, b => this.hear(b), () => this.tell('state', this.boards.filter(q => q.up).length)));
    return { code: show(c), host, ice: process.env.KW_STUN ? process.env.KW_STUN.split(',') : ICE };
  }
  hear(b) { try { if (b.length < 30) return; const d = crypto.createDecipheriv('aes-256-gcm', this.key, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); d.setAAD(Buffer.from(this.me)); const q = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString()); if (this.seen.has(q.i) || typeof q.f !== 'string' || !/^[0-9a-f]{16}$/.test(q.f)) return; this.seen.add(q.i); if (this.seen.size > 2000) this.seen.delete(this.seen.values().next().value); this.tell('msg', { from: q.f, m: q.m }); } catch { } }
  send(to, m) { if (!this.boards.length || !(to === 'h' || /^[0-9a-f]{16}$/.test(to))) return; const t = JSON.stringify({ i: crypto.randomBytes(9).toString('base64'), f: this.id, m }); if (t.length > 24000) return; const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', this.key, iv); c.setAAD(Buffer.from(to)); const x = Buffer.concat([c.update(t), c.final()]), b = Buffer.concat([iv, c.getAuthTag(), x]); for (const q of this.boards) q.post(this.top + to, b); }
  close() { this.n++; for (const b of this.boards) b.end(); this.boards = []; }
}
exports.Meet = Meet; exports.BOARDS = BOARDS;
