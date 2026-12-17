#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SDK="${ANDROID_HOME:?Set ANDROID_HOME to the Android SDK directory}"
if [[ -x "$SDK/android-15/aapt2" ]]; then TOOLS="$SDK/android-15"; else TOOLS="$SDK/build-tools/35.0.0"; fi
if [[ -f "$SDK/android-35/android.jar" ]]; then JAR="$SDK/android-35/android.jar"; else JAR="$SDK/platforms/android-35/android.jar"; fi
OUT="${ORVIA_OUT:-$ROOT/build/android}"
mkdir -p "$OUT"; OUT="$(cd "$OUT" && pwd)"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP/classes" "$TMP/dex" "$TMP/assets/orvia"
cp -r "$ROOT/dist/." "$TMP/assets/orvia/"
"$TOOLS/aapt2" compile --dir "$ROOT/android/res" -o "$TMP/res.zip"
"$TOOLS/aapt2" link -I "$JAR" --manifest "$ROOT/android/AndroidManifest.xml" -o "$TMP/base.apk" -A "$TMP/assets" "$TMP/res.zip"
if command -v javac >/dev/null; then COMPILER=(javac); else COMPILER=(java -m jdk.compiler/com.sun.tools.javac.Main); fi
"${COMPILER[@]}" -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$JAR:$TOOLS/core-lambda-stubs.jar" -d "$TMP/classes" "$ROOT/android/src/com/orvia/game/MainActivity.java"
(cd "$TMP/classes" && zip -qr "$TMP/code.jar" .)
"$TOOLS/d8" --lib "$JAR" --min-api 26 --output "$TMP/dex" "$TMP/code.jar"
(cd "$TMP/dex" && zip -q -0 "$TMP/base.apk" classes.dex)
"$TOOLS/zipalign" -f 4 "$TMP/base.apk" "$OUT/Orvia-0.1.0-unsigned.apk"
"$TOOLS/zipalign" -c 4 "$OUT/Orvia-0.1.0-unsigned.apk"
unzip -tq "$OUT/Orvia-0.1.0-unsigned.apk"
if [[ "${1:-}" != --unsigned ]]; then
  keytool -exportcert -alias orvia -keystore "${ORVIA_KEYSTORE:?Set ORVIA_KEYSTORE}" -storepass:file "${ORVIA_KEY_PASS_FILE:?Set ORVIA_KEY_PASS_FILE}" > "$TMP/actual.der"
  openssl x509 -in "$ROOT/android/signing-public.pem" -outform DER > "$TMP/expected.der"
  cmp -s "$TMP/actual.der" "$TMP/expected.der" || { echo "Wrong Orvia signing key; refusing to create an incompatible update." >&2; exit 1; }
  "${TOOLS}/apksigner" sign --ks "${ORVIA_KEYSTORE:?Set ORVIA_KEYSTORE}" --ks-pass "file:${ORVIA_KEY_PASS_FILE:?Set ORVIA_KEY_PASS_FILE}" --v4-signing-enabled false --out "$OUT/Orvia-0.1.0.apk" "$OUT/Orvia-0.1.0-unsigned.apk"
  "$TOOLS/apksigner" verify --verbose --print-certs "$OUT/Orvia-0.1.0.apk"
fi
