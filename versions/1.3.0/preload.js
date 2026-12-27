'use strict';
const { contextBridge, ipcRenderer: I } = require('electron');
contextBridge.exposeInMainWorld('kwNative', { info: () => I.invoke('info'), good: () => I.invoke('good'), quit: () => I.invoke('quit'), lanStart: () => I.invoke('lan-start'), lanDial: a => I.invoke('lan-dial', a), lanSend: m => I.send('lan-send', m), onLan: f => { I.on('lan', (e, d) => f(d[0], d[1])); }, updateCheck: () => I.invoke('update-check'), updateState: () => I.invoke('update-state'), updateRestart: () => I.invoke('update-restart'), onUpdate: f => { I.on('update', (e, d) => f(d)); } });
