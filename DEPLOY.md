# Đưa KOTES lên máy chủ

KOTES cần **HTTPS** để thông báo đẩy, cài PWA trên iPhone và webhook Telegram hoạt động. Có hai cách:

- **[Bấm đúp `Phat-hanh.bat`](#cách-1-bấm-đúp-phat-hanhbat):** dành cho gia đình, một VPS trống, không phải gõ lệnh. Dữ liệu là một file SQLite, chép thẳng được từ máy đang chạy `kotes.bat`.
- **[Docker Compose tự tay](#cách-2-docker-compose-tự-tay):** dùng PostgreSQL, tự chỉnh mọi thứ.

## Cách 1: bấm đúp `Phat-hanh.bat`

### Cần có

| Thứ | Ghi chú |
| --- | --- |
| VPS trống, **Ubuntu 24.04**, RAM 2 GB, ổ đĩa 20 GB trở lên | RAM 1 GB thì script tự thêm swap, build chậm hơn |
| Tên miền | Chưa mua thì bấm Enter khi được hỏi, dùng tạm `<ip>.sslip.io` miễn phí |

Có tên miền thì vào trang quản lý DNS nơi mua, thêm bản ghi loại **A**, tên **@**, giá trị là IP của VPS.

### Lần đầu

1. Bấm đúp `Phat-hanh.bat` trong thư mục KOTES.
2. Điền IP của VPS, tên đăng nhập (thường là `root`), tên miền.
3. Gõ mật khẩu VPS một lần. Lúc gõ màn hình không hiện gì. Từ lần sau không hỏi nữa.
4. Chọn có chép dữ liệu đang có trên máy lên không. Phần dùng ở chế độ không đăng nhập gắn với trình duyệt nên không theo sang link mới; muốn mang theo thì đăng nhập bằng email trên máy trước.
5. Chờ 5 đến 15 phút, link `https://…` hiện ở cuối.

Chép dữ liệu xong thì **thôi chạy `kotes.bat`** trên máy đó, nếu không mỗi lời nhắc sẽ được gửi hai lần.

### Mỗi lần có bản mới

Bấm đúp `Phat-hanh.bat`, bấm Enter. Nó tự lấy code mới nhất từ nhánh `main` trên GitHub, không cần `git pull`. Dữ liệu trên máy chủ giữ nguyên.

Muốn đổi email, Google, Telegram, khoá AI: sửa `.env` trên máy (bấm 7 trong `kotes.bat`), rồi chạy lại `Phat-hanh.bat`.

### Script làm gì

- Không lấy được code mới, hoặc build lỗi: dừng, web cũ vẫn chạy.
- Bản mới không chạy được: tự quay về bản cũ, dữ liệu như trước khi cập nhật.
- Mỗi ngày 3 giờ sáng tự sao lưu trên máy chủ, giữ 14 bản. Mỗi lần phát hành tải thêm một bản về máy, ở `.kotes-local/sao-luu/`.
- Chỉ gửi mã nguồn, các biến cần thiết trong `.env` và (nếu đồng ý) dữ liệu, đi thẳng từ máy tới VPS qua SSH. Mật khẩu VPS không được lưu; script tạo khóa SSH riêng ở `~/.ssh/kotes_vps`.
- Trên máy chủ mọi thứ nằm trong `/opt/kotes`. Chỉ mở cổng 80 và 443.

| Lệnh (cmd, trong thư mục KOTES) | Tác dụng |
| --- | --- |
| `Phat-hanh.bat --setup` | Đổi VPS hoặc tên miền |
| `Phat-hanh.bat --backup` | Tải bản sao lưu mới nhất về máy |
| `Phat-hanh.bat --restore <file>` | Khôi phục máy chủ từ một file sao lưu |
| `Phat-hanh.bat --move-data` | Chép dữ liệu trên máy này lên, thay dữ liệu trên máy chủ |
| `Phat-hanh.bat --status` | Xem máy chủ đang chạy gì |

CI (`.github/workflows/vps.yml`) chạy thử phần `.bat` trên Windows và cài thật qua SSH lên một máy Ubuntu: cài lần đầu, cập nhật, bản hỏng tự quay lui, khôi phục.

## Cách 2: Docker Compose tự tay

Một VPS (1 vCPU, 1 GB RAM là đủ để chạy; build cần thêm swap) chạy Docker Compose, Caddy tự cấp chứng chỉ.

### 1. Chuẩn bị

- VPS Ubuntu có Docker (`curl -fsSL https://get.docker.com | sh`).
- Tên miền trỏ bản ghi A về IP của VPS, vd `lich.example.com`.
- Clone repo lên VPS.

### 2. Cấu hình

```bash
cp .env.example .env
```

Điền tối thiểu:

| Biến | Giá trị |
| --- | --- |
| `AUTH_SECRET` | `openssl rand -base64 32` |
| `AUTH_URL` | `https://lich.example.com` |
| `DOMAIN` | `lich.example.com` |
| `POSTGRES_PASSWORD` | mật khẩu mạnh |
| `EMAIL_SERVER`, `EMAIL_FROM` | SMTP gửi link đăng nhập và lời nhắc (vd `smtp://user:pass@smtp.example.com:587`) |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | `npx web-push generate-vapid-keys` |

Tùy chọn: `ANTHROPIC_API_KEY` (trợ lý AI) hoặc `AI_PROVIDER=local` + `LOCAL_AI_URL` + `LOCAL_AI_MODEL` (mô hình cục bộ), `KNOWLEDGE_PACKS_DIR` (gói tri thức thêm), `AUTH_GOOGLE_ID/SECRET` (đăng nhập Google), các biến `TELEGRAM_*`.

### 3. Chạy

```bash
docker compose --profile https up -d --build
docker compose logs -f web worker
```

Compose gồm: `db` (PostgreSQL 17), `migrate` (tạo/cập nhật bảng bằng `prisma db push` rồi thoát), `web` (Next.js), `worker` (gửi lời nhắc mỗi phút), `caddy` (HTTPS). Kiểm tra: `https://lich.example.com/api/health` trả `{"ok":true}`.

Telegram (nếu dùng): sau khi có HTTPS, chạy một lần

```bash
docker compose run --rm web node --env-file=.env scripts/telegram-webhook.mjs
```

### 4. Cập nhật phiên bản

```bash
git pull
docker compose --profile https up -d --build
```

`migrate` chạy lại trước web/worker. Nếu thay đổi schema có thể làm mất dữ liệu, `prisma db push` dừng và báo lỗi thay vì xóa; khi đó sao lưu rồi xử lý thủ công.

### 5. Sao lưu

```bash
# Sao lưu (nên đặt cron hằng ngày và chép file ra ngoài VPS)
docker compose exec -T db pg_dump -U kotes kotes | gzip > kotes-$(date +%F).sql.gz
# Khôi phục vào CSDL trống
gunzip -c kotes-2026-12-11.sql.gz | docker compose exec -T db psql -U kotes kotes
```

## Chạy không cần Docker (một máy, SQLite)

```bash
pnpm install
pnpm exec prisma migrate deploy
pnpm build
pnpm start            # web
pnpm worker           # terminal khác hoặc dịch vụ hệ thống
```

SQLite (file `dev.db`) đủ cho một gia đình; đặt reverse proxy có HTTPS phía trước.

## Kiểm thử

```bash
pnpm test             # unit
pnpm build && pnpm e2e  # end-to-end (Playwright, CSDL riêng ở e2e/.data)
```

CI trên GitHub Actions (`.github/workflows/ci.yml`) chạy lint, typecheck, unit test, build, E2E và build image Docker cho mỗi lần push.
