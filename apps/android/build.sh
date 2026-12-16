#!/usr/bin/env bash
# Run from the repository root. Requires Android platform 35, build-tools 35,
# Java 21, the Eclipse Java compiler, zip, and a private signing keystore.
set -euo pipefail
: "${BUILD_TOOLS:?}" "${ANDROID_JAR:?}" "${ECJ_JAR:?}" "${KEYSTORE:?}" "${KS_PASS:?}"
dest="${1:?Pass output APK path}"
stage=$(mktemp -d)
mkdir -p "$stage/res/drawable-xxxhdpi" "$stage/classes" "$stage/dex"
cp public/icon-192.png "$stage/res/drawable-xxxhdpi/launcher.png"
VITE_EDITION=android CODEORIGIN_BASE=/ node_modules/.bin/vite build --outDir "$stage/web"
"$BUILD_TOOLS/aapt2" compile --dir "$stage/res" -o "$stage/res.zip"
"$BUILD_TOOLS/aapt2" link -I "$ANDROID_JAR" -A "$stage/web" --manifest apps/android/AndroidManifest.xml -o "$stage/app.apk" "$stage/res.zip"
java -jar "$ECJ_JAR" -proc:none -1.8 -bootclasspath "$ANDROID_JAR:$BUILD_TOOLS/core-lambda-stubs.jar" -d "$stage/classes" apps/android/MainActivity.java apps/android/PhotoProvider.java
(cd "$stage/classes" && zip -qr "$stage/classes.jar" .)
"$BUILD_TOOLS/d8" --release --min-api 26 --lib "$ANDROID_JAR" --output "$stage/dex" "$stage/classes.jar"
(cd "$stage/dex" && zip -q "$stage/app.apk" classes.dex)
"$BUILD_TOOLS/zipalign" -p 4 "$stage/app.apk" "$stage/aligned.apk"
"$BUILD_TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-key-alias codeorigin --ks-pass env:KS_PASS --v4-signing-enabled false --out "$dest" "$stage/aligned.apk"
"$BUILD_TOOLS/apksigner" verify --verbose "$dest"
"$BUILD_TOOLS/zipalign" -c 4 "$dest"
