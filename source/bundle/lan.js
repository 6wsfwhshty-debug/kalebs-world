// Finds other copies of the game on the home network and keeps one connection to each. No internet and no accounts.
'use strict';
const dgram = require('dgram'), tcp = require('net'), os = require('os'), crypto = require('crypto');
const FIND = 47810, HELLO = 'KALEB1 ', MAX = 96 * 1024;
const v4 = a => String(a || '').replace(/^::ffff:/, ''), home = a => { const p = v4(a).split('.').map(Number); return p.length === 4 && p.every(n => n >= 0 && n < 256 && Number.isInteger(n)) && (p[0] === 10 || p[0] === 127 || p[0] === 192 && p[1] === 168 || p[0] === 172 && p[1] > 15 && p[1] < 32 || p[0] === 169 && p[1] === 254); };
const nets = () => Object.values(os.networkInterfaces()).flat().filter(i => i && (i.family === 'IPv4' || i.family === 4) && !i.internal && home(i.address));
class Lan {
  constructor(tell, port = 47811) { this.tell = tell; this.want = port; this.id = ''; this.links = new Map(); this.dialing = new Set(); this.miss = new Map(); this.on = null; }
  start() {
    return this.on ??= new Promise((ok, no) => {
      this.id = crypto.randomBytes(8).toString('hex'); const srv = this.srv = tcp.createServer(s => this.wire(s, false)); let n = 0; srv.maxConnections = 24;
      srv.on('error', e => { if (e.code === 'EADDRINUSE' && ++n < 10) srv.listen(this.want + n, '0.0.0.0'); else { this.stop(); no(Error('Could not open the network: ' + e.code)); } });
      srv.on('listening', () => { this.port = srv.address().port; this.find(); ok({ id: this.id, addr: this.addr() }); }); srv.listen(this.want, '0.0.0.0');
      this.tick = setInterval(() => { const t = Date.now(); for (const l of this.links.values()) if (t - l.seen > 9000) l.s.destroy(); else l.s.write('\n'); }, 2000);
    });
  }
  addr() { return nets().map(i => i.address + (this.port === 47811 ? '' : ':' + this.port)); }
  find() {
    const u = this.udp = dgram.createSocket({ type: 'udp4', reuseAddr: true }); u.on('error', () => { }); const pack = r => Buffer.from(JSON.stringify({ kw: 1, id: this.id, port: this.port, r }));
    u.on('message', (b, f) => { if (b.length > 300 || !home(f.address)) return; let m; try { m = JSON.parse(b.toString()); } catch { return; } if (m?.kw !== 1 || typeof m.id !== 'string' || !/^[0-9a-f]{16}$/.test(m.id) || m.id === this.id || !(m.port > 1023 && m.port < 65536)) return; if (this.links.has(m.id)) return; if (!m.r) u.send(pack(1), f.port, f.address, () => { }); setTimeout(async () => { if (!this.on || this.links.has(m.id) || await this.dial(f.address, m.port) !== false || !this.on || this.links.has(m.id)) return; if ((this.miss.get(m.id) || 0) < 3) this.miss.set(m.id, (this.miss.get(m.id) || 0) + 1); if (this.miss.get(m.id) === 3) { this.miss.set(m.id, 4); this.tell('shut', f.address); } }, this.id < m.id ? 0 : 700); });
    const call = () => { for (const i of nets()) { const a = i.address.split('.').map(Number), k = i.netmask.split('.').map(Number); u.send(pack(0), FIND, a.map((v, j) => (v & k[j]) | (~k[j] & 255)).join('.'), () => { }); } u.send(pack(0), FIND, '255.255.255.255', () => { }); };
    u.bind(FIND, () => { try { u.setBroadcast(true); } catch { } call(); this.shout = setInterval(call, 2000); });
  }
  dial(host, port) { const k = host + ':' + port; if (this.dialing.has(k) || this.links.size > 20) return Promise.resolve(null); this.dialing.add(k); return new Promise(ok => { const s = tcp.connect({ host, port }); s.setTimeout(4000, () => s.destroy()); s.on('connect', () => { s.setTimeout(0); this.wire(s, true, ok); }); s.on('error', () => { }); s.on('close', () => { this.dialing.delete(k); ok(false); }); }); }
  async dialAddress(a) { const m = /^(\d{1,3}(?:\.\d{1,3}){3})(?::(\d{4,5}))?$/.exec(a); if (!m || !home(m[1])) return false; await this.start(); const has = () => [...this.links.values()].some(l => v4(l.s.remoteAddress) === m[1]); return has() || !!await this.dial(m[1], +(m[2] || 47811)) || has(); }
  wire(s, out, done) {
    if (!home(s.remoteAddress)) return s.destroy(); s.setNoDelay(true); s.on('error', () => { }); let buf = '', l = null; const late = setTimeout(() => l || s.destroy(), 5000); s.setEncoding('utf8'); s.write(HELLO + this.id + '\n');
    s.on('data', t => { if (l) l.seen = Date.now(); buf += t; let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); if (line.length > MAX) return s.destroy(); if (!l) { const id = line.slice(HELLO.length); if (!line.startsWith(HELLO) || !/^[0-9a-f]{16}$/.test(id) || id === this.id) return s.destroy(); clearTimeout(late); l = { s, id, seen: Date.now(), by: out ? this.id : id }; const o = this.links.get(id); if (o) { if (o.by <= l.by) { done?.(true); return s.destroy(); } this.links.set(id, l); o.s.destroy(); this.tell('up', id); /* anything sent on the old line may be lost: say it all again */ } else { this.links.set(id, l); this.tell('up', id); } done?.(true); } else if (line) { let m; try { m = JSON.parse(line); } catch { return s.destroy(); } if (this.links.get(id_(l)) === l) this.tell('msg', { from: l.id, m }); } } if (buf.length > MAX) s.destroy(); });
    s.on('close', () => { clearTimeout(late); if (l && this.links.get(l.id) === l) { this.links.delete(l.id); this.tell('down', l.id); } });
  }
  send(m) { if (!this.on) return; const t = JSON.stringify(m.m); if (!t || t.length > MAX) return; const b = t + '\n', go = l => { if (l.s.writableLength > 4e6) l.s.destroy(); else l.s.write(b); }; if (m.to) { const l = this.links.get(m.to); if (l) go(l); } else for (const l of this.links.values()) go(l); }
  stop() { clearInterval(this.tick); clearInterval(this.shout); try { this.udp?.close(); } catch { } this.udp = null; this.srv?.close(); for (const l of [...this.links.values()]) l.s.destroy(); this.links.clear(); this.on = null; }
}
const id_ = l => l.id;
exports.Lan = Lan;
