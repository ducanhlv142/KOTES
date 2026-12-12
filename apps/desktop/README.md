# KOTES — app Windows & macOS (Tauri 2)

Cửa sổ riêng cho máy chủ KOTES của bạn, chạy nền dưới khay hệ thống và hiện thông báo máy tính cho sự kiện hôm nay (sau 7 giờ sáng, mỗi việc một lần).

- Lần đầu mở: nhập địa chỉ máy chủ (vd `https://lich.example.com`), đăng nhập như trên web.
- Đóng cửa sổ thì app ẩn xuống khay; thoát hẳn bằng menu khay. Menu khay có "Đổi máy chủ…".
- Trang web KOTES trong app chỉ được cấp quyền thông báo (`capabilities/default.json`).

## Build

Cần Rust và Node 22.

```bash
pnpm install --filter "@kotes/desktop"
cd apps/desktop
pnpm dev        # chạy thử
pnpm build      # ra .msi/.exe (Windows) hoặc .dmg (macOS)
```

Không có máy Mac: chạy workflow **Desktop (Tauri)** trên GitHub Actions (Run workflow, hoặc đẩy tag `v0.1.0`) để nhận bản Windows và macOS. Bản chưa ký số: Windows hiện cảnh báo SmartScreen ("More info → Run anyway"), macOS cần chuột phải → Mở lần đầu. Ký số macOS cần tài khoản Apple Developer.

Sinh lại icon: `pnpm icons` (từ `public/icons/icon-1024.png`, tạo bằng `python3 scripts/gen-icons.py`).
