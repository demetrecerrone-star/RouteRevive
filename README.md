# Orvia: Ternwake Isle

Original fantasy RPG prototype. Android app bundles the web renderer and 3D assets for offline play in a full-screen WebView. Browser and APK saves are separate. Current release: 0.2.0, application ID com.orvia.game, Android 8 or later with a WebGL 2-capable Android System WebView.

## Controls

Use the left joystick or tap the terrain to travel. Drag the bottom-right minimap left or right to orbit, or up and down to tilt. You can use both controls at once. Pinch the world with two fingers to zoom. Tap the cave bat to enter auto-attack range. Gear holds your Amber Crysta socket. Desktop testing: WASD or arrow keys to walk, wheel to zoom, minimap drag to orbit.

## Build

With JDK, Node 22, and Android SDK platform 35 / build-tools 35.0.0:

```sh
bash scripts/restore-assets.sh
node tests/camera.mjs
node tests/models.mjs
node tests/loop.mjs
node tests/town.mjs
bash android/build.sh --unsigned
```

The GitHub Actions workflow produces an unsigned APK for verification. For an installable build use the Orvia signing keystore (never check it in), set ORVIA_KEYSTORE plus ORVIA_KEY_PASS_FILE and run the build script without --unsigned.

See dist/credits.html for Kenney and Quaternius art and Three.js attribution. Orvia is not affiliated with Iruna Online.
