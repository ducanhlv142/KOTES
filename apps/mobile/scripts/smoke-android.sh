#!/usr/bin/env bash
# Thử APK trên máy ảo như một người dùng mới, không có máy chủ: mở app, bấm dùng luôn, thêm một sự kiện,
# xem hệ điều hành đã nhận báo thức chưa, tắt hẳn app rồi mở lại xem dữ liệu còn không.
# Dùng trong CI (mobile.yml). Máy ảo chạy tiếng Anh nên app hiện tiếng Anh.
set -euo pipefail
APK=$(ls "$1"/*x86_64*.apk | head -1)
OUT=$2
PKG=com.kolf.kotes
mkdir -p "$OUT"
N=0

shot() { N=$((N + 1)); adb exec-out screencap -p > "$OUT/$N-$1.png" || true; }
dump() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb pull /sdcard/ui.xml "$OUT/ui.xml" >/dev/null 2>&1; }

# Tâm của phần tử có chữ (hoặc nhãn) khớp mẫu, dạng "x y"; không thấy thì trả lỗi.
find_xy() {
  python3 - "$OUT/ui.xml" "$1" <<'PY'
import re, sys, xml.etree.ElementTree as E
want = re.compile(sys.argv[2])
hit = None
for n in E.parse(sys.argv[1]).iter("node"):
    if want.search(n.get("text", "")) or want.search(n.get("content-desc", "")):
        x1, y1, x2, y2 = map(int, re.findall(r"\d+", n.get("bounds")))
        if x2 > x1 and y2 > y1: hit = ((x1 + x2) // 2, (y1 + y2) // 2)
print(*hit) if hit else sys.exit(1)
PY
}

fail() {
  shot loi
  dump || true
  adb logcat -d -b crash > "$OUT/crash.txt" || true
  adb logcat -d -s ReactNativeJS:V AndroidRuntime:E > "$OUT/log.txt" || true
  seen=$(python3 -c 'import sys,xml.etree.ElementTree as E; print(" | ".join(t for n in E.parse(sys.argv[1]).iter("node") for t in [n.get("text") or n.get("content-desc")] if t)[:600])' "$OUT/ui.xml" 2>/dev/null || true)
  echo "::error title=Thử APK::$1. Trên màn hình: $seen"
  tail -c 1500 "$OUT/crash.txt" "$OUT/log.txt" || true
  echo "--- quyền"; adb shell dumpsys package $PKG | grep -E "POST_NOTIFICATIONS|EXACT_ALARM" || true
  echo "--- báo thức có nhắc tới KOTES"; adb shell dumpsys alarm | grep -F "$PKG" | head -20 || true
  exit 1
}

# Chờ chữ hiện ra (tối đa $2 giây, mặc định 30); $3=scroll thì cuộn xuống để tìm.
wait_for() {
  local end=$((SECONDS + ${2:-30}))
  while [ $SECONDS -lt $end ]; do
    adb shell pidof $PKG >/dev/null || fail "App đã văng khi chờ '$1'"
    if dump && XY=$(find_xy "$1"); then return 0; fi
    [ "${3:-}" = scroll ] && adb shell input swipe 540 1300 540 750 300
    sleep 1
  done
  fail "Không thấy '$1'"
}
tap() { wait_for "$@"; adb shell input tap $XY; sleep 1; }

# Mở app và chờ tiến trình lên; từ lúc đó mà mất tiến trình mới coi là văng.
launch() {
  adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null
  for _ in $(seq 1 30); do adb shell pidof $PKG >/dev/null && return 0; sleep 1; done
  fail "App không khởi động"
}

adb install -r "$APK"
adb logcat -c
launch

wait_for "Use it now, no sign-in needed" 90
shot mo-app
tap "Use it now, no sign-in needed"
wait_for "Add an event on" 60 scroll
shot hom-nay

tap "Add an event on"
tap "^Grandfather"
adb shell input text "Smoke%stest"
sleep 1
shot them
tap "^Create event$" 60 scroll
# Lần đầu thêm sự kiện: app xin quyền thông báo.
tap "^(Allow|ALLOW)$" 40
# Nút này chỉ có ở trang xem sự kiện, tức là đã lưu xong.
wait_for "^Edit event$" 30 scroll
sleep 5
shot chi-tiet

adb shell dumpsys package $PKG | grep -E "versionCode|EXACT_ALARM|POST_NOTIFICATIONS" > "$OUT/package.txt" || true
ALARMS=$(adb shell dumpsys alarm | grep -cE "^ +(RTC|ELAPSED)[A-Z_]* #.*$PKG" || true)
[ "$ALARMS" -gt 0 ] || fail "Đã thêm sự kiện mà hệ điều hành không có báo thức nào của KOTES"

adb shell am force-stop $PKG
launch
tap "^Events$" 60
wait_for "Smoke test"
shot mo-lai

adb logcat -d -b crash > "$OUT/crash.txt"
adb logcat -d -s ReactNativeJS:V AndroidRuntime:E > "$OUT/log.txt"
echo "::notice title=Thử APK::Dùng không đăng nhập chạy được: thêm sự kiện, $ALARMS báo thức đã đặt, tắt mở lại vẫn còn dữ liệu."
