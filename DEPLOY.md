# Triển khai KOTES

KOTES cần **HTTPS** để Web Push, cài PWA trên iPhone và webhook Telegram hoạt động. Cách gọn nhất: một VPS (1 vCPU, 1 GB RAM là đủ cho gia đình) chạy Docker Compose, Caddy tự cấp chứng chỉ.

## 1. Chuẩn bị

- VPS Ubuntu có Docker (`curl -fsSL https://get.docker.com | sh`).
- Tên miền trỏ bản ghi A về IP của VPS, vd `lich.example.com`.
- Clone repo lên VPS.

## 2. Cấu hình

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

## 3. Chạy

```bash
docker compose --profile https up -d --build
docker compose logs -f web worker
```

Compose gồm: `db` (PostgreSQL 17), `migrate` (tạo/cập nhật bảng bằng `prisma db push` rồi thoát), `web` (Next.js), `worker` (gửi lời nhắc mỗi phút), `caddy` (HTTPS). Kiểm tra: `https://lich.example.com/api/health` trả `{"ok":true}`.

Telegram (nếu dùng): sau khi có HTTPS, chạy một lần

```bash
docker compose run --rm web node --env-file=.env scripts/telegram-webhook.mjs
```

## 4. Cập nhật phiên bản

```bash
git pull
docker compose --profile https up -d --build
```

`migrate` chạy lại trước web/worker. Nếu thay đổi schema có thể làm mất dữ liệu, `prisma db push` dừng và báo lỗi thay vì xóa; khi đó sao lưu rồi xử lý thủ công.

## 5. Sao lưu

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
