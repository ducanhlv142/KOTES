#!/usr/bin/env bash
# Mở thử APK trên máy ảo: cài được, chạy không văng, chụp màn hình. Dùng trong CI (mobile.yml).
set -euo pipefail
APK=$(ls "$1"/*x86_64*.apk | head -1)
OUT=$2
PKG=com.kolf.kotes
mkdir -p "$OUT"
adb install -r "$APK"
adb logcat -c
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 30
adb exec-out screencap -p > "$OUT/1-mo-app.png"
adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true
adb pull /sdcard/ui.xml "$OUT/ui.xml" >/dev/null 2>&1 || true
adb shell dumpsys package $PKG | grep -E "versionCode|EXACT_ALARM|POST_NOTIFICATIONS" > "$OUT/package.txt" || true
adb logcat -d -b crash > "$OUT/crash.txt"
adb logcat -d -s ReactNativeJS:V AndroidRuntime:E > "$OUT/log.txt"
if ! adb shell pidof $PKG >/dev/null; then
  echo "App đã văng:"; cat "$OUT/crash.txt" "$OUT/log.txt"; exit 1
fi
if ! grep -q "ts.net" "$OUT/ui.xml"; then
  echo "Không thấy màn hình đăng nhập:"; cat "$OUT/log.txt"; exit 1
fi
echo "App mở được, màn hình đăng nhập hiện đúng."
