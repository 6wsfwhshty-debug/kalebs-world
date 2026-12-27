// The game window, saving, and the link between the game and the home network. Arrives with updates.
'use strict';
const { app, BrowserWindow, protocol, net, session, ipcMain, screen } = require('electron'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url'), { Lan } = require('./lan.js');
exports.start = ctx => {
  const GAME = path.join(ctx.dir, 'game'), TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', woff2: 'font/woff2', png: 'image/png', mp3: 'audio/mpeg', json: 'application/json', glb: 'model/gltf-binary' };
  const CSP = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-src 'none'";
  protocol.handle('kaleb', async r => { try { const u = new URL(r.url), f = path.normalize(path.join(GAME, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname))); if (u.host !== 'game' || !f.startsWith(GAME + path.sep)) return new Response('', { status: 404 }); return new Response(await fs.promises.readFile(f), { headers: { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream', 'content-security-policy': CSP, 'cache-control': 'no-store' } }); } catch { return new Response('', { status: 404 }); } });
  const ses = session.defaultSession, okay = ['pointerLock', 'fullscreen', 'keyboardLock']; ses.setPermissionRequestHandler((w, p, cb) => cb(okay.includes(p))); ses.setPermissionCheckHandler((w, p) => okay.includes(p));
  const WF = path.join(app.getPath('userData'), 'window.json'); let was = {}; try { was = JSON.parse(fs.readFileSync(WF, 'utf8')); } catch { }
  const area = screen.getPrimaryDisplay().workAreaSize, win = new BrowserWindow({ width: Math.min(1600, area.width), height: Math.min(900, area.height), minWidth: 900, minHeight: 560, show: false, backgroundColor: '#9cc4de', title: "Kaleb's World", icon: ctx.icon, autoHideMenuBar: true, webPreferences: { preload: path.join(ctx.dir, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false } });
  win.removeMenu(); if (was.full) win.setFullScreen(true); else if (was.max !== false) win.maximize(); win.once('ready-to-show', () => win.show()); win.on('page-title-updated', e => e.preventDefault());
  win.on('close', () => { try { fs.writeFileSync(WF, JSON.stringify({ full: win.isFullScreen(), max: win.isMaximized() })); } catch { } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', (e, u) => { if (!String(u || e.url).startsWith('kaleb://game/')) e.preventDefault(); });
  win.webContents.on('before-input-event', (e, k) => { if (k.type !== 'keyDown') return; if (k.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } if (k.control && ['r', 'R', '+', '-', '=', 'w', 'W'].includes(k.key) && k.key.toLowerCase() !== 'w') e.preventDefault(); });
  let crashes = 0; win.webContents.on('render-process-gone', () => { lan.stop(); if (crashes++ < 2 && !win.isDestroyed()) setTimeout(() => !win.isDestroyed() && win.reload(), 500); });

  const tell = (c, d) => { if (!win.isDestroyed()) win.webContents.send(c, d); }, lan = new Lan((c, d) => tell('lan', [c, d]), process.env.KW_PORT ? +process.env.KW_PORT : undefined), mine = e => e.senderFrame && e.senderFrame.url.startsWith('kaleb://game/') && e.sender === win.webContents;
  const on = (n, f) => ipcMain.handle(n, (e, ...a) => { if (!mine(e)) throw Error('no'); return f(...a); });
  on('info', () => ({ version: ctx.version, canUpdate: ctx.canUpdate })); on('good', () => ctx.good()); on('quit', () => win.close());
  on('lan-start', () => lan.start()); on('lan-dial', a => lan.dialAddress(String(a).trim().slice(0, 40))); ipcMain.on('lan-send', (e, m) => { if (mine(e)) lan.send(m); }); win.webContents.on('did-start-navigation', (e, u, inPage, main) => { if ((e.isMainFrame ?? main) && !(e.isSameDocument ?? inPage)) lan.stop(); });
  let last = { state: ctx.canUpdate ? 'current' : 'off' }; const check = async () => { if (last.state !== 'ready') last = await ctx.check(); tell('update', last); return last; }; on('update-check', check); on('update-state', () => last); on('update-restart', () => ctx.restart());
  if (ctx.canUpdate) { const t = setInterval(check, 15 * 60e3); win.on('closed', () => clearInterval(t)); setTimeout(check, 30e3); } win.on('closed', () => lan.stop());
  win.loadURL('kaleb://game/index.html'); return { win: () => win };
};
