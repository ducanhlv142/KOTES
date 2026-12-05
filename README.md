# KOTES

Web app (PWA) quản lý và nhắc lịch **giỗ, sinh nhật, lễ Tết theo Âm lịch Việt Nam và Dương lịch**, có tích hợp AI. Giao diện tiếng Việt mặc định.

> Trạng thái: **Phase 2 hoàn tất** (nền tảng + `core/lunar`). Xem lộ trình ở cuối.

## Công nghệ

Next.js (App Router) · TypeScript strict · Tailwind CSS · Prisma 7 (SQLite dev / PostgreSQL deploy) · Auth.js (magic link + Google) · Zod · Vitest.

## Chạy local

```bash
pnpm install
cp .env.example .env        # điền AUTH_SECRET (openssl rand -base64 32)
pnpm exec prisma migrate dev
pnpm dev                    # http://localhost:3000
```

Khi dev không cần SMTP: link đăng nhập được in ra console của server.

Lệnh hữu ích: `pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm format`.

## Cấu trúc

```
src/core        lịch âm, recurrence, ngày lễ (TS thuần, dùng được cả client)
src/modules     events, people, families, reminders, notifications, ai, calendar-export
src/worker      scheduler nhắc nhở (tiến trình riêng)
src/app         routes & UI
prisma/         schema + migrations
```

## Biến môi trường

Xem `.env.example` (database, auth, email, AI, VAPID, Telegram).

## Chuyển sang PostgreSQL

```bash
pnpm db:provider postgresql   # đổi provider trong schema
# đặt DATABASE_URL=postgresql://... rồi
pnpm exec prisma migrate deploy
```

## Lộ trình

1. Nền tảng ✅ · 2. `core/lunar` ✅ · 3. Events & recurrence · 4. UI lịch + PWA · 5. Reminders & worker · 6. AI · 7. Gia đình & gia phả · 8. AI ảnh, ICS, import/export, Telegram · 9. E2E, Docker, deploy.

## Lịch âm (`src/core/lunar`)

Thuật toán thiên văn của Hồ Ngọc Đức, tính theo **UTC+7** (khác lịch Trung Quốc UTC+8: Tết 1985, 2007, 2030… lệch ngày). Hỗ trợ 1900–2100: đổi âm↔dương, tháng nhuận, Can Chi (năm/tháng/ngày), con giáp, 24 tiết khí.

Test (`pnpm test`) gồm: các mốc Tết, round-trip mọi ngày 1900–2100, tính liên tục của tháng/năm âm, và đối chiếu độc lập với thư viện thiên văn `ephem` (fixture sinh bằng `python3 scripts/gen-lunar-fixture.py`).
