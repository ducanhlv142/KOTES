# KOTES — app iOS & Android (Expo)

Dùng chung lõi lịch âm `@kotes/core` với bản web; dữ liệu lấy từ máy chủ KOTES qua API bằng token app.

## Chạy thử

```bash
pnpm install                    # ở thư mục gốc repo
cd apps/mobile
npx expo start                  # quét QR bằng app Expo Go (Android/iPhone)
```

Đổi `extra.apiUrl` trong `app.json` thành địa chỉ máy chủ của bạn (hoặc nhập ở màn hình đăng nhập). Đăng nhập mở trang `/connect` của máy chủ trong trình duyệt, bấm "Cho phép" để quay về app (scheme `kotes://`).

Thông báo đẩy không chạy trong Expo Go trên mọi nền tảng; cần bản build (bên dưới) và máy thật.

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

Hôm nay (tờ lịch âm dương, sắp tới) · Lịch tháng · Sự kiện (xem, thêm, xóa) · Đổi ngày (chạy offline) · Cài đặt (bật thông báo, gửi thử, đăng xuất). Thông báo có nút "Nhắc lại sau 1 giờ" và "Đã chuẩn bị xong".
