# Cài KOTES lên Android

## Cách 1. File APK (app riêng)

1. Trên GitHub mở **Actions → Mobile (Expo)**, chọn lượt chạy có mục `kotes-android` ở phần **Artifacts**, tải về (cần đăng nhập GitHub). Chưa có thì bấm **Run workflow**, đợi khoảng 20 phút.
2. Giải nén, chép file `…arm64-v8a…apk` sang điện thoại (máy đời cũ không cài được thì dùng `…armeabi-v7a…`).
3. Mở file trên điện thoại, cho phép "Cài ứng dụng không rõ nguồn gốc" khi được hỏi.
4. Mở KOTES rồi chọn một trong hai:
   - **Dùng luôn, không cần đăng nhập:** không cần máy chủ, không cần mạng. Sự kiện nằm trên điện thoại, điện thoại tự nhắc. Gỡ app là mất dữ liệu. Có lịch, sự kiện, đổi ngày, nhắc mùng 1 và Rằm; nhóm gia đình, gia phả, huyền học, AI chỉ có khi nối máy chủ.
   - **Đăng nhập máy chủ KOTES:** dán địa chỉ cố định (`https://….ts.net`, xem [INSTALL_IPHONE.md](INSTALL_IPHONE.md), mục Tailscale), đăng nhập, bấm **Cho phép**. Đang dùng không đăng nhập mà chuyển sang cách này thì mọi sự kiện được mang theo.
5. Thêm sự kiện đầu tiên thì app xin quyền thông báo, bấm **Cho phép**. Lỡ từ chối thì vào **Cài đặt → Bật thông báo**.

Máy tính chạy KOTES tắt thì app vẫn nhắc và vẫn xem được lịch, sự kiện (bản lưu gần nhất), chỉ chưa thêm hay sửa được. Sự kiện thêm trên web được cập nhật khi mở app.

Cài bản mới: tải APK mới rồi cài đè, không mất đăng nhập hay dữ liệu. Bản này để cài thẳng, chưa ký để đưa lên Google Play.

## Cách 2. Thêm từ Chrome

Mở địa chỉ KOTES bằng Chrome → **⋮** → **Thêm vào màn hình chính**. Đủ mọi tính năng của bản web, nhưng thông báo do máy chủ gửi nên máy tính phải bật.
