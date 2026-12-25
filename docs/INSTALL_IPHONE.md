# Cài KOTES lên iPhone

Có ba cách. Cách nào cũng cần **một máy chủ KOTES chạy HTTPS** mà iPhone truy cập được, vì dữ liệu và lời nhắc nằm ở máy chủ.

| Cách                                 | Chi phí                    | Cần Mac | Thông báo đẩy  | Hợp với                                             |
| ------------------------------------ | -------------------------- | ------- | -------------- | --------------------------------------------------- |
| A. Web app trên Màn hình chính (PWA) | Miễn phí                   | Không   | Có (iOS 16.4+) | Dùng hằng ngày, nên làm trước                       |
| B. App iOS build bằng EAS            | Apple Developer 99 USD/năm | Không   | Có             | Muốn app thật, chia cho vài máy hoặc lên TestFlight |
| C. Expo Go                           | Miễn phí                   | Không   | Không          | Xem thử app native vài phút                         |

## Bước 0. Có máy chủ HTTPS

### Lâu dài: VPS

Làm theo [DEPLOY.md](../DEPLOY.md): VPS + tên miền + Docker Compose, Caddy tự cấp HTTPS. Có địa chỉ cố định, máy tính không cần bật.

### Thử nhanh: chạy trên laptop Windows + Cloudflare Tunnel

Không cần VPS hay tên miền, nhưng laptop phải bật và địa chỉ đổi mỗi lần chạy.

1. Mở thư mục repo (vd `D:\Devv\Code\KOTES`), chạy trong cmd hoặc PowerShell:

   ```powershell
   .\kotes.bat --tunnel
   ```

   Script tự cài Node.js và cloudflared nếu thiếu (bằng winget), cài thư viện, tạo `.env` với `AUTH_SECRET` và khóa thông báo đẩy, cập nhật CSDL, build, rồi chạy web + tiến trình gửi lời nhắc. Cuối cùng nó in địa chỉ dạng `https://xxxx.trycloudflare.com` và chép sẵn vào clipboard. Lần sau chạy lại chỉ mất vài giây vì không cài lại hay build lại nếu không có gì đổi.

2. Email đăng nhập (tùy chọn): mở `.env`, điền Gmail với [mật khẩu ứng dụng](https://myaccount.google.com/apppasswords), rồi chạy lại `kotes.bat --tunnel`:

   ```
   EMAIL_SERVER="smtp://ten.cua.m%40gmail.com:MATKHAUUNGDUNG@smtp.gmail.com:587"
   EMAIL_FROM="KOTES <ten.cua.m@gmail.com>"
   ```

   Không đặt thì link đăng nhập in ra cửa sổ `kotes.bat`; chép link đó gửi sang điện thoại (Zalo, Ghi chú…) rồi dán vào app như bước A4.

Mỗi lần chạy lại `--tunnel` địa chỉ sẽ đổi, nên phải thêm lại app vào Màn hình chính. Muốn địa chỉ cố định thì xem mục dưới.

### Địa chỉ cố định trên laptop: Tailscale Funnel (miễn phí)

Địa chỉ dạng `https://ten-may.ten-tailnet.ts.net`, giữ nguyên qua mọi lần tắt bật, nên chỉ thêm vào Màn hình chính một lần và thông báo đẩy không bị mất. Laptop vẫn phải bật thì iPhone mới vào được.

1. Chạy `kotes.bat`, bấm **T** (hoặc `.\kotes.bat --setup-fixed --tunnel`). Script tự cài Tailscale bằng winget nếu thiếu.
2. Lần đầu trình duyệt mở trang đăng nhập Tailscale: tạo tài khoản (đăng nhập bằng Google cũng được).
3. Nếu cửa sổ in link `https://login.tailscale.com/...` để bật Funnel: mở link, bấm cho phép. Làm một lần.
4. Cửa sổ in **Trên iPhone: https://….ts.net**. Mở bằng Safari, thêm vào Màn hình chính.

Từ đó chọn **2** (hoặc `--tunnel`) sẽ dùng địa chỉ cố định này. Muốn quay về Cloudflare: `.\kotes.bat --no-fixed --tunnel`.

### Đăng nhập bằng Google (tùy chọn)

Chạy `kotes.bat`, bấm **G**. Cửa sổ in sẵn các dòng "Authorized redirect URI" để dán vào Google Cloud, rồi hỏi Client ID và Client secret, lưu vào `.env`. Muốn dùng Google trên điện thoại thì đặt địa chỉ cố định (**T**) trước: Google chỉ chấp nhận địa chỉ đã đăng ký, còn `trycloudflare.com` đổi mỗi lần chạy nên nút Google tự ẩn.

## Cách A. Web app trên Màn hình chính

1. Trên iPhone mở **Safari** (bắt buộc Safari), vào địa chỉ máy chủ.
2. Bấm nút **Chia sẻ** (ô vuông có mũi tên) → **Thêm vào Màn hình chính** → **Thêm**.
3. Mở KOTES từ biểu tượng mới trên Màn hình chính (không mở trong Safari nữa).
4. Bấm **Dùng luôn, không cần đăng nhập**. Muốn dùng trên nhiều máy hay lập nhóm gia đình thì nhập email → **Gửi mã đăng nhập**, rồi gõ mã 6 số trong email (bàn phím iPhone thường tự gợi ý mã).

   Đừng bấm link trong email: iPhone sẽ mở Safari, mà Safari và app trên Màn hình chính không dùng chung đăng nhập. Đang dùng không đăng nhập mà đăng nhập sau thì mọi thứ đã nhập được giữ lại.

5. Vào **Cài đặt → Bật thông báo** → **Cho phép**. Bấm **Gửi thông báo thử** để kiểm tra.

## Cách B. App iOS build bằng EAS (không cần Mac)

Cần: tài khoản [Apple Developer Program](https://developer.apple.com/programs/) (99 USD/năm), tài khoản [Expo](https://expo.dev) miễn phí, máy chủ HTTPS ở bước 0.

1. Trên laptop:

   ```powershell
   cd D:\Devv\Code\KOTES\apps\mobile
   npx eas-cli@latest login
   npx eas-cli@latest init
   ```

   `init` tự điền `extra.eas.projectId` trong `app.json`. Sửa `extra.apiUrl` thành địa chỉ máy chủ.

2. Đăng ký iPhone:

   ```powershell
   npx eas-cli@latest device:create
   ```

   Chọn tạo link, mở link bằng Safari trên iPhone, cài hồ sơ theo hướng dẫn (Cài đặt → Đã tải về hồ sơ → Cài đặt).

3. Build (chạy trên máy Mac của Expo, khoảng 15–30 phút):

   ```powershell
   npx eas-cli@latest build -p ios --profile preview
   ```

   Lần đầu EAS hỏi đăng nhập Apple ID và tự tạo chứng chỉ, provisioning profile và khóa thông báo đẩy: chọn đồng ý.

   Hoặc trên GitHub: thêm secret `EXPO_TOKEN`, vào Actions → **Mobile (Expo)** → Run workflow → `ios` (vẫn phải làm bước 1, 2 và một lần build tay để EAS lưu chứng chỉ).

4. Khi build xong, mở link (hoặc quét QR) trên iPhone → **Cài đặt**.
5. Bật **Chế độ nhà phát triển**: Cài đặt → Quyền riêng tư & Bảo mật → Chế độ nhà phát triển → bật, khởi động lại máy, xác nhận.
6. Mở app, kiểm tra địa chỉ máy chủ, bấm **Đăng nhập**. Trang đăng nhập mở trong app: nhập email, rồi sao chép link trong email và dán vào ô **Dán link đăng nhập** ngay trên trang đó, rồi bấm **Cho phép**.
7. Vào tab Cài đặt của app → bật thông báo.

Muốn thêm iPhone khác: chạy lại `device:create` cho máy đó rồi build lại. Lên TestFlight thì dùng `--profile production` và `npx eas-cli@latest submit -p ios`.

## Cách C. Expo Go (xem thử)

1. Cài **Expo Go** từ App Store. App dùng Expo SDK 58: nếu Expo Go báo phiên bản không hợp, App Store chưa có bản cho SDK 58, dùng cách A hoặc B.
2. Trên laptop:

   ```powershell
   cd D:\Devv\Code\KOTES\apps\mobile
   npx expo start --tunnel
   ```

3. Quét mã QR bằng Camera iPhone → mở bằng Expo Go → nhập địa chỉ máy chủ → đăng nhập như cách B bước 6.

Expo Go không nhận thông báo đẩy.

## Gặp lỗi

| Hiện tượng                                                     | Cách xử lý                                                                                                     |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Không có "Thêm vào Màn hình chính"                             | Phải mở bằng Safari, không phải Chrome hay trình duyệt trong Zalo/Facebook                                     |
| Đăng nhập xong nhưng app trên Màn hình chính vẫn đòi đăng nhập | Bấm thẳng link trong email nên đã đăng nhập ở Safari; làm lại bước A4 bằng cách dán link                       |
| "Link không đúng" khi dán                                      | Link phải cùng địa chỉ máy chủ đang mở; tunnel đổi địa chỉ thì gửi lại link mới                                |
| Không có nút Bật thông báo                                     | Phải mở từ Màn hình chính, iOS 16.4 trở lên, máy chủ có `VAPID_*` và chạy `pnpm start` (không phải `pnpm dev`) |
| Không nhận lời nhắc                                            | Kiểm tra `pnpm worker` (hoặc service `worker` trong Docker) đang chạy; thử **Gửi thông báo thử** ở Cài đặt     |
| App EAS không mở được                                          | Chưa bật Chế độ nhà phát triển, hoặc iPhone chưa đăng ký trước khi build                                       |

## Cài thử app bằng file IPA (Sideloadly)

Bản app riêng, cài qua cáp bằng Apple ID miễn phí. Hết hạn sau 7 ngày; cài **đè** lên (đừng xóa app) thì dùng tiếp, dữ liệu còn nguyên.

1. GitHub → **Actions → Mobile (Expo) → Run workflow**, bỏ tick APK, tick **IPA**. Khoảng 20 phút, dùng máy Mac nên tốn hạn mức GitHub gấp khoảng 10 lần bản Android. Tải `kotes-iphone` ở phần Artifacts, giải nén ra `KOTES.ipa`.
2. Cài [Sideloadly](https://sideloadly.io) trên Windows, cắm iPhone bằng cáp, bấm **Tin cậy** trên iPhone.
3. Kéo `KOTES.ipa` vào Sideloadly, nhập Apple ID (nên dùng một Apple ID phụ), bấm **Start**.
4. iPhone: **Cài đặt → Cài đặt chung → VPN & Quản lý thiết bị** → tin cậy Apple ID vừa dùng. Rồi **Quyền riêng tư & Bảo mật → Chế độ nhà phát triển** → bật, máy khởi động lại.
5. Mở KOTES, bấm **Dùng luôn, không cần đăng nhập** (không cần máy chủ), hoặc dán địa chỉ `https://….ts.net` rồi đăng nhập. Thêm sự kiện đầu tiên thì bấm **Cho phép** thông báo; điện thoại tự hẹn giờ nhắc.
