# REDLINE: MERIDIAN

## Play on Windows

1. Extract the **entire ZIP** (right-click → Extract All). Keep the Assets folder next to Play.html.
2. Open **Play.html** in an up-to-date browser with hardware acceleration and WebGL 2, such as Edge or Chrome. Alternatively double-click **Launch.cmd**, which opens that same page in the default browser. It does not install anything. No server, sign-in, internet or programming tools are needed to play.
3. Choose **Free Drive → Start drive** for practice, or **Continue** for the first career event. Use WASD, C for camera, Escape to pause. See [Controls](Controls.md).

For older integrated graphics, try Settings → Display → Very Low, 75% resolution and a 30 FPS cap. Lower the browser window size if necessary. This is a starting suggestion, not a verified performance claim. If the graphics warning appears, check hardware acceleration and WebGL 2 support.

## Saves

The game saves to the browser profile (key `meridian.v1`), including settings, credits, car builds, records and career progress. The active event is saved every five simulated seconds, when paused and when leaving the page. Starting another event replaces that checkpoint. Replay footage is temporary. Keep using the same browser, profile and file location. Private windows, blocked storage, clearing browser data, moving files or switching between preview and offline play can lose or separate saves. “Session only” means the browser refused storage.

See [Known limitations](Limitations.md) and [Testing](Testing.md). All vehicle and environment art is procedurally generated. Engine and music audio is synthesized. Three.js and Barlow Condensed are bundled locally with their licenses in Assets.

## Optional source backup

The extracted folder also contains the original source in `src`, unit tests in `test`, and build files. No build is required for players. For development with Node 22 and npm, run `npm ci`, `npm test`, `npm run check`, `npm run build` and `npm start` from this folder. Open port 3000 or set PORT. The server serves only the game files, a JSON status route and the release ZIP if placed one directory above the game. The static page works without that server.
