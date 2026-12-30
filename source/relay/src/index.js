// The middleman for Kaleb's World online games. Every player talks to this and never to each other, so nobody's game is ever told another player's internet address.
// It passes on sealed packets it can't read. It keeps nothing and never mentions an address.
import { DurableObject } from 'cloudflare:workers';
const SEATS = 7, BIG = 262144, GRACE = 20000, HEX = /^[0-9a-f]{32}$/;
export default {
  async fetch(q, env) {
    const m = /^\/r\/([0-9a-f]{32})$/.exec(new URL(q.url).pathname);
    if (!m) return new Response("Kaleb's World relay is running.\n", { headers: { 'content-type': 'text/plain' } });
    if (q.headers.get('upgrade') !== 'websocket') return new Response('Open the game to join.\n', { status: 426 });
    return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(new Request('https://room/', { headers: { upgrade: 'websocket' } })); // the player's address stops here
  }
};
// Seat 0 is the host, 1 to 7 are guests. From the host a packet is a run of [who (one bit a guest), length (4 bytes), bytes]. From a guest it is just the bytes, and only the host gets it.
// To a guest: the bytes. To the host: [seat, bytes].
export class Room extends DurableObject {
  constructor(c, e) { super(c, e); this.S = new Map(); this.all = 0; }
  async fetch() {
    if (this.all > 24) return new Response('Busy', { status: 429 });
    const [a, b] = Object.values(new WebSocketPair()); b.accept(); b.binaryType = 'arraybuffer'; this.all++; let me = null, tok = 120, at = Date.now(), shut = 0;
    const end = () => { if (shut) return; shut = 1; this.all--; clearTimeout(late); try { b.close(1000); } catch { } if (me && me.w === b) { me.w = null; me.t = setTimeout(() => this.free(me), GRACE); } };
    let late = setTimeout(end, 6000); b.addEventListener('close', end); b.addEventListener('error', end);
    b.addEventListener('message', e => {
      const n = Date.now(); tok = Math.min(120, tok + (n - at) * .05); at = n; if (--tok < 0) return end(); /* fifty packets a second is plenty */ if (me) { clearTimeout(late); late = setTimeout(end, 15000); } // a PC that goes quiet has lost its connection
      if (typeof e.data === 'string') { let m; try { m = JSON.parse(e.data); } catch { return end(); } if (!me) { if (!HEX.test(m?.t)) return end(); me = this.sit(b, m); if (!me) return end(); } else if (m?.hi) say(b, { hi: 1 }); else if (m?.bye) { this.free(me); end(); } else if (me.n === 0 && Number.isInteger(m?.kick)) { const s = this.S.get(m.kick); if (s && s.n) this.free(s); } return; }
      if (!me || me.w !== b) return end(); const d = new Uint8Array(e.data); if (d.length > BIG) return end();
      if (me.n) { const h = this.S.get(0)?.w; if (!h) return; const o = new Uint8Array(d.length + 1); o[0] = me.n; o.set(d, 1); return put(h, o); }
      const v = new DataView(d.buffer, d.byteOffset, d.length); for (let i = 0; i + 5 <= d.length;) { const who = d[i], l = v.getUint32(i + 1); i += 5; if (i + l > d.length) return end(); const p = d.slice(i, i + l); i += l; for (let s = 1; s <= SEATS; s++) if (who >> (s - 1) & 1) { const w = this.S.get(s)?.w; if (w) put(w, p); } }
    });
    return new Response(null, { status: 101, webSocket: a });
  }
  sit(w, m) { // the secret a PC made up when it first sat down gets it the same seat back if its connection blinks
    let s = [...this.S.values()].find(q => q.k === m.t), back = !!s; const no = c => { say(w, { no: c }); return null; };
    if (s) { if (!!m.h !== !s.n) return no('seat'); clearTimeout(s.t); const o = s.w; s.w = w; try { o?.close(1000); } catch { } }
    else { let n = 0; if (m.h) { if (this.S.has(0)) return no('taken'); } else { if (!this.S.has(0)) return no('none'); for (n = 1; this.S.has(n); n++); if (n > SEATS) return no('full'); } s = { n, k: m.t, w, t: 0 }; this.S.set(n, s); }
    say(w, { me: s.n, back }); return s;
  }
  free(s) { if (this.S.get(s.n) !== s) return; clearTimeout(s.t); this.S.delete(s.n); const w = s.w; s.w = null; if (w) { say(w, { no: 'gone' }); try { w.close(1000); } catch { } } if (s.n) { const h = this.S.get(0)?.w; if (h) say(h, { down: s.n }); } else for (const g of [...this.S.values()]) this.free(g); }
}
const put = (w, b) => { try { w.send(b); } catch { } }, say = (w, o) => put(w, JSON.stringify(o));
