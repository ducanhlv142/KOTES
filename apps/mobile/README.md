# KOTES — app iOS & Android (Expo)

Dùng chung lõi lịch âm `@kotes/core` với bản web. Dữ liệu ở một trong hai chỗ: trên điện thoại (nút "Dùng luôn", `src/lib/book.ts`), hoặc trên máy chủ KOTES qua API bằng token app. `api()` tự chọn, màn hình không cần biết.

## Chạy thử

```bash
pnpm install                    # ở thư mục gốc repo
cd apps/mobile
npx expo start                  # quét QR bằng app Expo Go (Android/iPhone)
```

Bấm "Dùng luôn" là dùng được ngay. Muốn nối máy chủ thì nhập địa chỉ ở màn hình đăng nhập (hoặc điền sẵn `extra.apiUrl` trong `app.json`). Đăng nhập mở trang `/connect` của máy chủ trong trình duyệt, bấm "Cho phép" để quay về app (scheme `kotes://`).

Thông báo đẩy không chạy trong Expo Go trên mọi nền tảng; cần bản build (bên dưới) và máy thật.

## Build APK trên GitHub (không cần tài khoản Expo)

**Actions → Mobile (Expo) → Run workflow** (giữ dấu tick APK). Xong thì tải `kotes-android` ở phần Artifacts. Cách cài: [docs/INSTALL_ANDROID.md](../../docs/INSTALL_ANDROID.md).

Bản này không có dịch vụ đẩy; app tự hẹn giờ nhắc trên máy (`src/lib/local-reminders.ts`). Có `extra.eas.projectId` thì app chuyển sang nhận thông báo đẩy từ máy chủ.

## Build bằng EAS (không cần máy Mac)

```bash
npx eas-cli@latest login
npx eas-cli@latest init           # điền extra.eas.projectId vào app.json
npx eas-cli@latest build -p android --profile preview   # ra file .apk cài thẳng
npx eas-cli@latest build -p ios --profile preview       # cần tài khoản Apple Developer
```

Hoặc chạy workflow **Mobile (Expo)** trên GitHub (Actions → Run workflow) sau khi thêm secret `EXPO_TOKEN`.

- Android: `.apk` cài trực tiếp; bản `production` ra `.aab` để lên Google Play.
- iPhone: cài lên máy thật hay TestFlight/App Store đều cần Apple Developer Program (99 USD/năm). EAS build trên máy Mac của Expo nên bạn không cần Mac.

## Màn hình

Hôm nay (tờ lịch âm dương, sắp tới) · Lịch tháng · Sự kiện (xem, thêm, sửa, xóa) · Đổi ngày (chạy offline) · Cài đặt (bật thông báo, gửi thử, đăng xuất). Thông báo có nút "Nhắc lại sau 1 giờ" và "Đã chuẩn bị xong".
