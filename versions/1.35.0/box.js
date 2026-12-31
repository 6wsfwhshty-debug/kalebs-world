// The suggestion box. A suggestion is sealed on the sender's PC so only the game's maker can open it, then left on the same free message boards that help games find each other.
// The sender's PC keeps its copy and leaves it again each time the game opens, until it hears back that it arrived.
// When an idea makes it into the game, the maker leaves a signed note under that idea's number. Only the sender's PC knows the number is theirs, and only the maker can sign it.
'use strict';
const crypto = require('crypto'), fs = require('fs'), path = require('path'), { BOARDS } = require('./meet.js');
const PUB = Buffer.from('A5jwHW5Caqiiel2ehiVUXwVmNjvDcMt+nu94Ju012yUE', 'base64'), TOP = 'kalebsworld/box1/', ACK = 'kalebsworld/box1a/', DONE = 'kalebsworld/box1d/', GOT = 'kalebsworld/box1e/', KEEP = 180 * 864e5, BIG = 200000, DAY = 864e5;
const str = s => { const b = Buffer.from(s); return Buffer.concat([Buffer.from([b.length >> 8, b.length & 255]), b]); }, pack = (h, ...p) => { const b = Buffer.concat(p); let n = b.length; const l = []; do { let q = n & 127; n >>= 7; if (n) q |= 128; l.push(q); } while (n); return Buffer.concat([Buffer.from([h, ...l]), b]); };
const seal = o => { const e = crypto.createECDH('prime256v1'), me = e.generateKeys(null, 'compressed'), k = Buffer.from(crypto.hkdfSync('sha256', e.computeSecret(PUB), me, 'box', 32)), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', k, iv), x = Buffer.concat([c.update(JSON.stringify(o)), c.final()]); return Buffer.concat([me, iv, c.getAuthTag(), x]); };
const unseal = (e, b) => { const me = b.subarray(0, 33), k = Buffer.from(crypto.hkdfSync('sha256', e.computeSecret(me), me, 'box', 32)), d = crypto.createDecipheriv('aes-256-gcm', k, b.subarray(33, 45)); d.setAuthTag(b.subarray(45, 61)); return JSON.parse(Buffer.concat([d.update(b.subarray(61)), d.final()]).toString()); };

const b64u = b => b.toString('base64url'), pubPt = crypto.ECDH.convertKey(PUB, 'prime256v1', undefined, undefined, 'uncompressed'), jwk = { kty: 'EC', crv: 'P-256', x: b64u(pubPt.subarray(1, 33)), y: b64u(pubPt.subarray(33, 65)) };
const sign = (e, id) => { const d = e.getPrivateKey(); return crypto.sign('sha256', Buffer.from('done:' + id), { key: crypto.createPrivateKey({ key: { ...jwk, d: b64u(Buffer.concat([Buffer.alloc(32 - d.length), d])) }, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }); };
const signed = (id, s) => { try { return s.length === 64 && crypto.verify('sha256', Buffer.from('done:' + id), { key: crypto.createPublicKey({ key: jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, s); } catch { return false; } };
// one message board, as in meet.js, but it can leave notes that stay and hear when one was taken
class Line {
  constructor(url, up, hear) { this.url = url; this.n = 1; this.w8 = new Map(); this.up = false; let buf = Buffer.alloc(0), w; try { w = this.w = new WebSocket(url, 'mqtt'); } catch { return; } w.binaryType = 'arraybuffer'; w.onerror = () => { }; w.onclose = () => { this.up = false; clearInterval(this.ping); };
    this.slow = setTimeout(() => { try { if (!this.up) w.close(); } catch { } }, 12000); w.onopen = () => w.send(pack(0x10, str('MQTT'), Buffer.from([4, 2, 0, 50]), str('kwb' + crypto.randomBytes(8).toString('hex'))));
    w.onmessage = e => { buf = Buffer.concat([buf, Buffer.from(e.data)]); for (;;) { let n = 0, k = 1, m = 1; if (buf.length < 2) return; for (;; k++) { if (k > 4) return w.close(); if (k >= buf.length) return; n += (buf[k] & 127) * m; m *= 128; if (!(buf[k] & 128)) break; } k++; if (n > BIG + 400) return w.close(); if (buf.length < k + n) return; const h = buf[0], b = buf.subarray(k, k + n); buf = buf.subarray(k + n);
      if (h >> 4 === 2) { if (b[1]) return w.close(); this.up = true; this.ping = setInterval(() => w.readyState === 1 && w.send(Buffer.from([0xc0, 0])), 25000); up(this); } else if (h >> 4 === 4) { const i = b.readUInt16BE(0), f = this.w8.get(i); this.w8.delete(i); f?.(); } else if (h >> 4 === 3 && n > 2) { const t = b.readUInt16BE(0), q = h >> 1 & 3; if (b.length >= 2 + t + (q ? 2 : 0)) hear(b.subarray(2, 2 + t).toString(), Buffer.from(b.subarray(2 + t + (q ? 2 : 0)))); } } }; }
  go(b) { if (this.up && this.w.readyState === 1) this.w.send(b); }
  sub(t) { const i = this.n++; this.go(pack(0x82, Buffer.from([i >> 8, i & 255]), str(t), Buffer.from([0]))); }
  stay(t, b, took) { const i = this.n++; if (took) this.w8.set(i, took); this.go(pack(0x33, str(t), Buffer.from([i >> 8, i & 255]), b)); }
  end() { clearTimeout(this.slow); clearInterval(this.ping); try { this.w?.close(); } catch { } }
}
class Box {
  constructor(dir, tell) { this.tell = tell; this.fo = path.join(dir, 'box-out.json'); this.fi = path.join(dir, 'box-in.json'); this.L = []; this.R = []; this.key = null; this.busy = 0; const rd = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } }; this.out = rd(this.fo, []); this.in = rd(this.fi, { list: [], seen: [] }); this.in.thx ??= []; }
  save(f, d) { try { fs.writeFileSync(f + '.t', JSON.stringify(d)); fs.renameSync(f + '.t', f); } catch { } }
  boards() { return process.env.KW_BOARDS ? process.env.KW_BOARDS.split(',') : BOARDS; }
  // ---------- sending
  send(s) {
    const t = (v, n) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, n), o = { t: t(s?.t, 80), d: t(s?.d, 1000), f: t(s?.f, 16), a: Date.now(), n: crypto.randomBytes(12).toString('hex') }; if (!o.t) return { err: 'title' }; if (typeof s.p === 'string' && s.p.startsWith('data:image/jpeg;base64,') && s.p.length < 140000) o.p = s.p;
    if (this.out.filter(q => o.a - q.a < DAY).length >= 10) return { err: 'many' }; const id = crypto.randomBytes(8).toString('hex'), b = seal(o); if (b.length > BIG) return { err: 'big' }; this.out.push({ id, n: o.n, a: o.a, t: o.t, b: b.toString('base64'), ok: 0 }); this.save(this.fo, this.out); return new Promise(done => this.flush(done));
  }
  // leave everything that has not been picked up yet, and look for good news about the rest. Calls back once a board has taken the newest one
  flush(done) {
    if (!done && this.t) return; // one is already running
    const now = Date.now(); this.out = this.out.filter(q => q.dn ? !q.saw || now - q.a < DAY : now - q.a < KEEP); const W = this.out.filter(q => !q.ok), Y = this.out.filter(q => q.ok && !q.dn), Z = this.in.thx = this.in.thx.filter(q => now - q.a < 60 * DAY); if (!W.length && !Y.length && !Z.length) return done?.({ ok: 1 }); for (const l of this.L) l.end(); const last = W[W.length - 1]; let said = 0; const fin = r => { if (!said) { said = 1; done?.(r); } };
    this.L = this.boards().map(u => new Line(u, l => { for (const q of W) l.sub(ACK + q.id); for (const q of Y) l.sub(DONE + q.id); for (const q of Z) { l.sub(GOT + q.id); setTimeout(() => this.in.thx.includes(q) && l.stay(DONE + q.id, Buffer.from(q.s, 'base64')), 1200); } setTimeout(() => { for (const q of W) if (!q.ok) l.stay(TOP + q.id, Buffer.from(q.b, 'base64'), () => q === last && fin({ ok: 1 })); }, 1200); }, (t, b) => { if (this.heard(t, b)) return; const q = t.startsWith(ACK) && W.find(q => q.id === t.slice(ACK.length)); if (q && !q.ok && b.toString() === q.n) { q.ok = 1; delete q.b; this.save(this.fo, this.out); for (const l of this.L) { l.stay(TOP + q.id, Buffer.alloc(0)); l.stay(ACK + q.id, Buffer.alloc(0)); } fin({ ok: 1 }); } }));
    clearTimeout(this.t); this.t = setTimeout(() => { fin({ later: 1 }); for (const l of this.L) l.end(); this.L = []; this.t = null; }, 25000); setTimeout(() => fin({ later: 1 }), 14000);
  }
  // a note about an idea: it was added (for the sender), or the sender has seen that (for the maker)
  heard(t, b) {
    if (t.startsWith(DONE)) { const q = this.out.find(q => q.id === t.slice(DONE.length)); if (q && b.length) { if (!q.dn && signed(q.id, b)) { q.dn = 1; q.ok = 1; delete q.b; this.save(this.fo, this.out); this.tell('added', 1); } if (q.dn && signed(q.id, b)) for (const l of this.L) { l.stay(GOT + q.id, Buffer.from(q.n)); l.stay(DONE + q.id, Buffer.alloc(0)); } } return true; }
    if (t.startsWith(GOT)) { const q = this.in.thx.find(q => q.id === t.slice(GOT.length)); if (q && b.length && (!q.n || b.toString() === q.n)) { this.in.thx = this.in.thx.filter(e => e !== q); this.save(this.fi, this.in); for (const l of [...this.L, ...this.R]) l.stay(GOT + q.id, Buffer.alloc(0)); } return true; } return false;
  }
  // ideas of yours that were added and that you have not been told about yet
  news() { return this.out.filter(q => q.dn && !q.saw).map(q => ({ id: q.id, t: q.t || '' })); }
  saw(L) { for (const q of this.out) if (Array.isArray(L) && L.includes(q.id)) q.saw = 1; this.save(this.fo, this.out); }
  // ---------- reading: only the right words make the key that opens them
  async open(words) {
    if (!this.key) { const s = await new Promise((ok, no) => crypto.pbkdf2(String(words).slice(0, 40), 'kalebs-world box 1', 600000, 32, 'sha256', (e, k) => e ? no(e) : ok(k))), e = crypto.createECDH('prime256v1'); try { e.setPrivateKey(s); } catch { return null; } if (!e.getPublicKey(null, 'compressed').equals(PUB)) return null; this.key = e; }
    if (!this.R.some(l => l.up)) { for (const l of this.R) l.end(); this.R = this.boards().map(u => new Line(u, l => { l.sub(TOP + '+'); for (const q of this.in.thx) l.sub(GOT + q.id); }, (t, b) => this.heard(t, b) || this.got(t.slice(TOP.length), b))); } return this.list();
  }
  got(id, b) {
    if (!/^[0-9a-f]{16}$/.test(id) || b.length < 62) return; let o; try { o = unseal(this.key, b); } catch { return; } const thanks = () => { if (/^[0-9a-f]{24}$/.test(o.n)) for (const l of this.R) { l.stay(ACK + id, Buffer.from(o.n)); l.stay(TOP + id, Buffer.alloc(0)); } }; if (this.in.seen.includes(id)) return thanks(); if (this.in.list.length >= 300 || !o || typeof o.t !== 'string') return;
    this.in.list.unshift({ id, n: /^[0-9a-f]{24}$/.test(o.n) ? o.n : '', t: o.t.slice(0, 80), d: String(o.d || '').slice(0, 1000), f: String(o.f || '').slice(0, 16), a: Math.min(+o.a || 0, Date.now()), p: typeof o.p === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(o.p) && o.p.length < 140000 ? o.p : '', nw: 1 }); this.in.list.sort((a, b) => b.a - a.a); this.in.seen.push(id); this.in.seen = this.in.seen.slice(-3000); this.save(this.fi, this.in); thanks(); this.tell('new', this.in.list.length);
  }
  list() { return this.key ? { on: this.R.filter(l => l.up).length, list: this.in.list } : null; }
  mark(id, k) { if (!this.key) return null; const q = this.in.list.find(q => q.id === id); if (q && k === 'del') this.in.list = this.in.list.filter(e => e !== q); else if (q && k === 'done') { this.in.list = this.in.list.filter(e => e !== q); const s = sign(this.key, id); this.in.thx.push({ id, n: q.n || '', s: s.toString('base64'), a: Date.now() }); for (const l of this.R) { l.sub(GOT + id); l.stay(DONE + id, s); } } else if (k === 'seen') for (const e of this.in.list) e.nw = 0; this.save(this.fi, this.in); return this.list(); }
  shut() { for (const l of this.R) l.end(); this.R = []; }
  close() { this.shut(); clearTimeout(this.t); for (const l of this.L) l.end(); this.L = []; }
}
exports.Box = Box;
