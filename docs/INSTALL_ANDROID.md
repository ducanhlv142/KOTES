# Cài KOTES lên Android

## Cách 1. File APK (app riêng)

Cần địa chỉ cố định (`https://….ts.net`, xem [INSTALL_IPHONE.md](INSTALL_IPHONE.md), mục Tailscale) để app nối tới máy chủ KOTES.

1. Trên GitHub mở **Actions → Mobile (Expo)**, chọn lượt chạy có mục `kotes-android` ở phần **Artifacts**, tải về (cần đăng nhập GitHub). Chưa có thì bấm **Run workflow**, đợi khoảng 20 phút.
2. Giải nén, chép file `…arm64-v8a…apk` sang điện thoại (máy đời cũ không cài được thì dùng `…armeabi-v7a…`).
3. Mở file trên điện thoại, cho phép "Cài ứng dụng không rõ nguồn gốc" khi được hỏi.
4. Mở KOTES, dán địa chỉ máy chủ, đăng nhập, bấm **Cho phép**.
5. Vào **Cài đặt → Bật thông báo**. Điện thoại tự hẹn giờ nhắc, vẫn nhắc khi máy tính tắt. Sự kiện thêm trên web được cập nhật khi mở app.

Cài bản mới: tải APK mới rồi cài đè, không mất đăng nhập. Bản này để cài thẳng, chưa ký để đưa lên Google Play.

## Cách 2. Thêm từ Chrome

Mở địa chỉ KOTES bằng Chrome → **⋮** → **Thêm vào màn hình chính**. Đủ mọi tính năng của bản web, nhưng thông báo do máy chủ gửi nên máy tính phải bật.
