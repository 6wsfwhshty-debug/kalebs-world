# How this repository works
Installed copies read `latest.json` when they start and every 15 minutes, then fetch changed files from `versions/<number>/`. Pushing to `main` sends an update to every PC, so test first.

- `source/game/` is the game (shared with the "Kaleb's World PC" page). `source/bundle/` is the Windows side: window, home-network multiplayer, preload. `source/build/app.js` replaces the online room and adds the update and quit buttons.
- `source/bundle/meet.js` lets two PCs find each other by game code over free public MQTT boards (sealed notes only). `source/build/app.js` then opens a direct WebRTC line; the host's PC is the hub and passes messages on. If the boards ever stop working, change the list at the top of `meet.js`.
- `source/relay/` is a Cloudflare Worker that online games can go through instead, so PCs never learn each other's internet address. It is used when `RELAY` in `meet.js` (or `KW_RELAY`) is set, and then nothing falls back to a direct line. Home-network play does not use it.
- `source/game/js/battle.js` is Red against Blue (the host builds the map, keeps score and restores the old world). `cash.js` is the money.
- `source/game/js/armory.js` has the guns, melee weapons, ammo and what a player owns; `counters.js` is where they are bought, plus darts and sticks. A new gun needs a line in GUNS, MODELS, MUZ, GRIP and GPOS2 there, and one in `shotAt` in `sound.js`.
- `source/shell/` is the launcher and updater. It is inside the installer and does not update by itself. If it or Electron must change, raise RUNTIME in both `boot.js` and `build.py`, and rebuild the installer.

## Release
1. Change files in `source/`. Put one to three short lines about the change in `source/build/news.json`.
2. `python3 source/build/build.py 1.3.1` (always a new, higher number; players see 1.3.1, or 1.4 for 1.4.0)
3. Test it, then `python3 source/build/publish.py .`, commit and push to `main`. Never edit a version folder that is already out.

## Installer
Electron 45.8.2 win32-x64, minus `default_app.asar`, `dxcompiler.dll` and every locale but en-US. Run `build/res.mjs` (npm `resedit` 3) on `electron.exe` to make `Kalebs World.exe`, copy `shell` to `resources/app` and `bundle` to `resources/bundle`, then run `makensis` with VER, ICO, SRC and OUT. Keep it under 100 MiB, GitHub's limit (1.5.0 is 99.3 MiB, so the next one needs something trimmed).
