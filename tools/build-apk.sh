#!/usr/bin/env bash
# Đóng gói game thành APK Android (WebView) mà không cần Android SDK.
# Cần: java 17+ (javac, keytool), maven (mvn), python3, unzip. Công cụ lấy từ Maven Central (android/build-tools/pom.xml).
# Dùng: tools/build-apk.sh [out.apk]
#   KEYSTORE / KEYSTORE_PASS / KEY_ALIAS: khoá ký. Mặc định tạo khoá mới ở android/build/polyeths.p12 —
#   hãy giữ file này: bản cập nhật sau phải ký cùng khoá thì mới cài đè lên bản cũ được.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
A="$ROOT/android"; B="$A/build"
OUT="${1:-$B/the-polyeths.apk}"
rm -rf "$B/tmp"; mkdir -p "$B/tmp" "$B/lib"

echo "== Tải công cụ"
(cd "$A/build-tools" && mvn -q dependency:copy-dependencies -DoutputDirectory="$B/lib")
CLI="$(ls "$B"/lib/apktool-cli-*.jar)"
case "$(uname -s)" in
  Darwin) OS=macosx ;;
  Linux) OS=linux ;;
  *) echo "Chỉ hỗ trợ Linux / macOS (Windows: chạy trong WSL)"; exit 1 ;;
esac
(cd "$B/tmp" && unzip -q -o "$CLI" "prebuilt/$OS/aapt2" prebuilt/android-framework.jar)
AAPT2="$B/tmp/prebuilt/$OS/aapt2"; chmod +x "$AAPT2"
FRAMEWORK="$B/tmp/prebuilt/android-framework.jar"
ANDROID_JAR="$(ls "$B"/lib/android-4*.jar)"

echo "== Chép game vào assets/www"
W="$B/tmp/assets/www"; mkdir -p "$W"
cp -r "$ROOT/index.html" "$ROOT/css" "$ROOT/js" "$W/"

echo "== aapt2: tài nguyên + manifest"
"$AAPT2" compile --dir "$A/res" -o "$B/tmp/res.zip"
"$AAPT2" link -o "$B/tmp/base.apk" -I "$FRAMEWORK" --manifest "$A/AndroidManifest.xml" \
  -A "$B/tmp/assets" "$B/tmp/res.zip" --min-sdk-version 21 --target-sdk-version 34

echo "== javac + dx"
mkdir -p "$B/tmp/classes"
javac --release 8 -nowarn -cp "$ANDROID_JAR" -d "$B/tmp/classes" $(find "$A/src" -name '*.java')
java -cp "$(ls "$B"/lib/dalvik-dx-*.jar)" com.android.dx.command.Main --dex --min-sdk-version=21 \
  --output="$B/tmp/classes.dex" "$B/tmp/classes"

echo "== Ghép classes.dex + căn lề"
python3 "$A/build-tools/zipalign.py" "$B/tmp/base.apk" "$B/tmp/classes.dex" "$B/tmp/unsigned.apk"

echo "== Ký"
KEYSTORE="${KEYSTORE:-$B/polyeths.p12}"; KEYSTORE_PASS="${KEYSTORE_PASS:-polyeths}"; KEY_ALIAS="${KEY_ALIAS:-polyeths}"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storetype PKCS12 -storepass "$KEYSTORE_PASS" -alias "$KEY_ALIAS" \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=The Polyeths" -noprompt
fi
SIGNCP="$(ls "$B"/lib/apksig-*.jar)"
javac -nowarn -cp "$SIGNCP" -d "$B/tmp" "$A/build-tools/ApkSign.java"
# apksig 2.3.0 dùng API nội bộ sun.security.* (Java 9+ cần mở ra)
OPENS=""
for p in sun.security.x509 sun.security.pkcs sun.security.util; do
  OPENS="$OPENS --add-exports java.base/$p=ALL-UNNAMED --add-opens java.base/$p=ALL-UNNAMED"
done
java $OPENS -cp "$SIGNCP:$B/tmp" ApkSign "$KEYSTORE" "$KEYSTORE_PASS" "$KEY_ALIAS" "$B/tmp/unsigned.apk" "$OUT"
echo "== Xong: $OUT ($(du -h "$OUT" | cut -f1))"
