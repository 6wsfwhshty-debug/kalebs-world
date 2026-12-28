// Kaleb's World launcher. It finds the newest good copy of the game, fetches a newer one if there is one, and starts it.
// Everything except this file and the Electron runtime arrives as an update, in small files checked by hash.
'use strict';
const { app, BrowserWindow, protocol, net } = require('electron'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const RUNTIME = 1; // raise when an update needs a new installer
if (process.env.KW_DATA) app.setPath('userData', process.env.KW_DATA); else app.setPath('userData', path.join(app.getPath('appData'), 'Kalebs World'));
app.setAppUserModelId('kalebs.world');
app.commandLine.appendSwitch('force_high_performance_gpu'); app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
protocol.registerSchemesAsPrivileged([{ scheme: 'kaleb', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

const BUILT = path.join(__dirname, '..', 'bundle'), HOME = () => path.join(app.getPath('userData'), 'versions'), STATE = () => path.join(app.getPath('userData'), 'launcher.json');
const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const state = () => { const s = readJson(STATE()) || {}; return { tries: s.tries || {}, bad: Array.isArray(s.bad) ? s.bad : [] }; };
const saveState = s => { try { fs.writeFileSync(STATE() + '.tmp', JSON.stringify(s)); fs.renameSync(STATE() + '.tmp', STATE()); } catch { } };
const okV = v => typeof v === 'string' && /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v), newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
const okP = p => typeof p === 'string' && p.length < 120 && /^[a-z0-9_-]+(\.[a-z0-9_-]+)*(\/[a-z0-9_-]+(\.[a-z0-9_-]+)*)*$/i.test(p);
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const okM = m => m && okV(m.version) && Number.isInteger(m.runtime) && Array.isArray(m.files) && m.files.length > 0 && m.files.length < 400 && m.files.every(f => okP(f.p) && f.s >= 0 && f.s < 60e6 && /^[0-9a-f]{64}$/.test(f.h)) && m.files.some(f => f.p === 'main.js');
const whole = (dir, m) => { try { return m.files.every(f => sha(fs.readFileSync(path.join(dir, f.p))) === f.h); } catch { return false; } };

function pick() {
  const s = state(), L = [], add = dir => { const m = readJson(path.join(dir, 'bundle.json')); if (okM(m) && m.runtime <= RUNTIME) L.push({ dir, m }); };
  let names = []; try { names = fs.readdirSync(HOME()); } catch { } for (const n of names) if (okV(n) && !s.bad.includes(n)) add(path.join(HOME(), n));
  add(BUILT); L.sort((a, b) => newer(a.m.version, b.m.version) ? -1 : newer(b.m.version, a.m.version) ? 1 : 0);
  return L.find(q => q.dir === BUILT || whole(q.dir, q.m)) || { dir: BUILT, m: readJson(path.join(BUILT, 'bundle.json')) };
}

const base = () => { const b = (process.env.KW_UPDATE || readJson(path.join(__dirname, 'update.json'))?.base || ''); return /^https:\/\//.test(b) || /^http:\/\/127\.0\.0\.1:\d+\//.test(b) ? b : ''; };
async function get(url, max, ms) { const r = await net.fetch(url, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Error('HTTP ' + r.status); const b = Buffer.from(await r.arrayBuffer()); if (b.length > max) throw Error('too big'); return b; }
let busy = null;
// Resolves { state: 'off' | 'current' | 'ready' | 'installer' | 'failed', version, notes }
function update(cur, onStep = () => { }) {
  return busy ??= (async () => {
    const B = base(); if (!B) return { state: 'off' };
    try {
      const m = JSON.parse((await get(`${B}latest.json?t=${Date.now()}`, 200e3, 6000)).toString('utf8'));
      if (!okM(m)) throw Error('bad list'); const s = state(); if (!newer(m.version, cur.m.version) || s.bad.includes(m.version)) return { state: 'current' };
      if (m.runtime > RUNTIME) return { state: 'installer', version: m.version };
      const to = path.join(HOME(), m.version); if (okM(readJson(path.join(to, 'bundle.json'))) && whole(to, m)) return { state: 'ready', version: m.version, notes: m.notes };
      const tmp = path.join(HOME(), 'part-' + m.version); fs.rmSync(tmp, { recursive: true, force: true }); const have = new Map(cur.m.files.map(f => [f.h, path.join(cur.dir, f.p)])); let n = 0;
      for (const f of m.files) { let b = null; const h = have.get(f.h); if (h) try { b = fs.readFileSync(h); } catch { } if (!b || sha(b) !== f.h) b = await get(`${B}versions/${m.version}/${f.p}`, f.s + 1, 60000); if (b.length !== f.s || sha(b) !== f.h) throw Error('damaged file ' + f.p); const q = path.join(tmp, f.p); fs.mkdirSync(path.dirname(q), { recursive: true }); fs.writeFileSync(q, b); onStep(++n / m.files.length); }
      fs.writeFileSync(path.join(tmp, 'bundle.json'), JSON.stringify(m)); fs.rmSync(to, { recursive: true, force: true }); fs.renameSync(tmp, to); return { state: 'ready', version: m.version, notes: m.notes };
    } catch (e) { return { state: 'failed', why: String(e?.message || e) }; }
  })().finally(() => { busy = null; });
}
const tidy = keep => { try { for (const n of fs.readdirSync(HOME())) if (!keep.includes(n)) fs.rmSync(path.join(HOME(), n), { recursive: true, force: true }); } catch { } };

const SPLASH = t => 'data:text/html;charset=utf-8,' + encodeURIComponent(`<!doctype html><meta charset=utf-8><style>body{margin:0;height:100vh;display:grid;place-content:center;text-align:center;background:#0c4f9e;color:#fff;font:600 16px "Segoe UI",sans-serif;user-select:none}h1{font-size:34px;margin:0 0 8px}</style><h1>Kaleb's World</h1><div>${t}</div>`);
if (!app.requestSingleInstanceLock()) app.quit(); else {
  let game = null; app.on('second-instance', () => { const w = game?.win?.() || BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  let running = false; app.on('window-all-closed', () => { if (running) app.quit(); });
  app.whenReady().then(async () => {
    fs.mkdirSync(HOME(), { recursive: true }); let cur = pick(), sp = null;
    if (base()) {
      sp = new BrowserWindow({ width: 420, height: 200, frame: false, resizable: false, show: false, backgroundColor: '#0c4f9e', icon: path.join(__dirname, 'icon.png'), webPreferences: { sandbox: true } }); sp.once('ready-to-show', () => sp?.show()); sp.loadURL(SPLASH('Checking for updates')).catch(() => { });
      let on = 0; const r = await Promise.race([update(cur, () => { if (!on++) sp?.loadURL(SPLASH('Getting the new version')).catch(() => { }); }), new Promise(q => setTimeout(q, 60000, { state: 'slow' }))]); if (r.state === 'ready') cur = pick();
    }
    const go = () => { const v = cur.m.version, s = state(); if (cur.dir !== BUILT) { s.tries[v] = (s.tries[v] || 0) + 1; if (s.tries[v] > 3) { s.bad.push(v); delete s.tries[v]; saveState(s); cur = pick(); return go(); } saveState(s); }
      const ctx = { dir: cur.dir, version: v, icon: path.join(__dirname, 'icon.png'), canUpdate: !!base(), check: () => update(cur), restart: () => { app.relaunch(); app.quit(); }, good: () => { const q = state(); delete q.tries[v]; saveState(q); tidy([v, ...fs.readdirSync(HOME()).filter(n => okV(n) && newer(n, v))]); } };
      try { game = require(path.join(cur.dir, 'main.js')).start(ctx); running = true; } catch (e) { console.error(e); if (cur.dir === BUILT) throw e; const q = state(); q.bad.push(v); saveState(q); cur = pick(); go(); } };
    go(); if (sp) { const w = game.win(), x = () => { sp?.destroy(); sp = null; }; w.once('show', x); setTimeout(x, 8000); }
  }).catch(e => { require('electron').dialog.showErrorBox("Kaleb's World could not start", String(e?.message || e)); app.exit(1); });
}
