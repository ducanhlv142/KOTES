# syntax=docker/dockerfile:1
# Một image cho cả web, worker và bước tạo bảng (chạy lệnh khác nhau trong docker-compose).
FROM node:22-bookworm-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable
WORKDIR /app

FROM base AS build
COPY . .
# postgresql (mặc định) hoặc sqlite
ARG DB_PROVIDER=postgresql
# Cài đủ script để Prisma tải engine vào node_modules (cần cho `prisma db push` lúc chạy).
# Lúc build chưa có CSDL thật: chỉ cần URL đúng loại để Prisma chọn đúng driver (không kết nối).
# Chỉ cài web và gói dùng chung, bỏ qua app mobile/desktop trong apps/.
RUN pnpm install --frozen-lockfile --filter "kotes..." \
  && node scripts/db-provider.mjs "$DB_PROVIDER" \
  && pnpm exec prisma generate \
  && if [ "$DB_PROVIDER" = "postgresql" ]; then export DATABASE_URL=postgresql://build:build@localhost:5432/build; fi \
  && AUTH_SECRET=build-only pnpm build

FROM base AS runner
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app /app
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://localhost:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node_modules/.bin/next", "start"]
