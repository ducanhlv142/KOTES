#!/usr/bin/env bash
# Cài hoặc cập nhật KOTES trên máy chủ Ubuntu/Debian. Phat-hanh.bat gửi file lên rồi gọi script này:
#   install.sh <thư mục nhận>
# Trong thư mục nhận:
#   code.tgz      mã nguồn (git archive)
#   env.in        cấu hình KEY=giá trị, mỗi dòng một biến
#   domain        tên miền
#   kotes.db      (tùy chọn) dữ liệu thay cho dữ liệu trên máy chủ
#   take-secrets  (tùy chọn) lấy cả AUTH_SECRET, VAPID_* trong env.in thay cho khóa đang dùng
#
# Build xong bản mới mới dừng bản cũ. Bản mới không chạy được thì quay về bản cũ.
set -Eeuo pipefail
umask 022

INBOX="${1:?thiếu thư mục nhận}"
HOME_DIR=/opt/kotes
APP="$HOME_DIR/app"
IMAGE=kotes-vps

step() { printf '\n\033[1;35m›\033[0m \033[1m%s\033[0m\n' "$*"; }
ok() { printf '  \033[32m✓\033[0m %s\n' "$*"; }
fail() {
  printf '\n\033[31m✗ %s\033[0m\n' "$*" >&2
  exit 1
}
trap 'rm -rf "$INBOX"' EXIT
trap 'printf "\n\033[31m✗ Dừng ở dòng %s của install.sh\033[0m\n" "$LINENO" >&2' ERR

[ "$(id -u)" = 0 ] || fail "Cần quyền root"
[ -s "$INBOX/code.tgz" ] && [ -s "$INBOX/domain" ] || fail "Thiếu file gửi lên, chạy lại Phat-hanh.bat"
DOMAIN="$(tr -d '[:space:]' <"$INBOX/domain")"
[[ "$DOMAIN" =~ ^[a-z0-9.-]+$ ]] || fail "Tên miền không hợp lệ: $DOMAIN"

compose() {
  docker compose --project-directory "$HOME_DIR" --env-file "$HOME_DIR/site.env" \
    -f "$APP/deploy/vps/compose.yml" "$@"
}
running() { [ -n "$(docker ps -q --filter label=com.docker.compose.project=kotes-vps --filter "label=com.docker.compose.service=$1")" ]; }

# ---------------------------------------------------------------- máy chủ
step "Kiểm tra máy chủ"
command -v apt-get >/dev/null || fail "Máy chủ phải chạy Ubuntu hoặc Debian. Cài lại VPS, chọn Ubuntu 24.04."
free_mb=$(df -Pm /opt | awk 'NR==2 {print $4}')
[ "$free_mb" -ge 6000 ] || fail "Ổ đĩa còn ${free_mb} MB, cần ít nhất 6000 MB để build."
ram_mb=$(awk '/^MemTotal/ {print int($2/1024)}' /proc/meminfo)
swap_mb=$(awk '/^SwapTotal/ {print int($2/1024)}' /proc/meminfo)
ok "RAM ${ram_mb} MB, ổ đĩa còn ${free_mb} MB"
# Build Next.js cần khoảng 3 GB; máy nhỏ thì mượn thêm ổ đĩa.
if [ $((ram_mb + swap_mb)) -lt 3500 ] && [ ! -e /swapfile-kotes ]; then
  if (fallocate -l 3G /swapfile-kotes && chmod 600 /swapfile-kotes &&
    mkswap /swapfile-kotes && swapon /swapfile-kotes) >/dev/null 2>&1; then
    echo '/swapfile-kotes none swap sw 0 0' >>/etc/fstab
    ok "Thêm 3 GB bộ nhớ phụ (swap)"
  else
    rm -f /swapfile-kotes
    printf '  ! Không tạo được swap; máy ít RAM có thể build không nổi\n'
  fi
fi

if ! command -v docker >/dev/null; then
  step "Cài Docker (vài phút)"
  command -v curl >/dev/null || { apt-get update -qq && apt-get install -y -qq curl ca-certificates; }
  curl -fsSL https://get.docker.com -o "$INBOX/get-docker.sh" || fail "Không tải được bộ cài Docker"
  sh "$INBOX/get-docker.sh" >"$INBOX/docker.log" 2>&1 || {
    tail -20 "$INBOX/docker.log" >&2
    fail "Cài Docker không được"
  }
  systemctl enable --now docker >/dev/null 2>&1 || true
fi
ver="$(docker compose version --short 2>/dev/null | tr -d v || true)"
[ -n "$ver" ] && [ "$(printf '%s\n2.30.0\n' "$ver" | sort -V | head -1)" = 2.30.0 ] ||
  fail "Docker Compose trên máy chủ quá cũ hoặc chưa có (${ver:-không có}), cần 2.30 trở lên."
ok "Docker Compose $ver"

if ! running caddy; then
  for p in 80 443; do
    if ss -Hltn "sport = :$p" | grep -q .; then
      fail "Cổng $p trên máy chủ đang có chương trình khác dùng (web khác?). Dùng VPS trống cho KOTES."
    fi
  done
fi
if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then
  ufw allow 80/tcp >/dev/null && ufw allow 443 >/dev/null
  ok "Tường lửa: đã mở cổng 80, 443"
fi

# ---------------------------------------------------------------- mã nguồn, cấu hình
step "Mã nguồn và cấu hình"
mkdir -p "$HOME_DIR"/{data,backups,caddy}
chown 1000:1000 "$HOME_DIR"/{data,backups}
chmod 700 "$HOME_DIR"/{data,backups}
rm -rf "$APP.new"
mkdir -p "$APP.new"
tar -xzf "$INBOX/code.tgz" -C "$APP.new" || fail "File mã nguồn gửi lên bị hỏng, chạy lại Phat-hanh.bat"

declare -A CFG=()
load() { # load <file> [mẫu khóa bỏ qua nếu đã có]
  local line key
  while IFS= read -r line || [ -n "$line" ]; do
    line="${line%$'\r'}"
    key="${line%%=*}"
    [[ "$line" == *=* && "$key" =~ ^[A-Z][A-Z0-9_]*$ ]] || continue
    if [ -n "${2:-}" ] && [[ "$key" =~ $2 ]] && [ -n "${CFG[$key]:-}" ]; then continue; fi
    CFG[$key]="${line#*=}"
  done <"$1"
}
[ -f "$HOME_DIR/kotes.env" ] && load "$HOME_DIR/kotes.env"
if [ -f "$INBOX/env.in" ]; then
  if [ -e "$INBOX/take-secrets" ]; then load "$INBOX/env.in"; else load "$INBOX/env.in" '^(AUTH_SECRET|VAPID_(PUBLIC|PRIVATE)_KEY)$'; fi
fi
[ -n "${CFG[AUTH_SECRET]:-}" ] || CFG[AUTH_SECRET]="$(head -c 32 /dev/urandom | base64 -w0)"
write_env() (
  umask 077
  for k in "${!CFG[@]}"; do printf '%s=%s\n' "$k" "${CFG[$k]}"; done | sort >"$HOME_DIR/kotes.env.tmp"
  chmod 600 "$HOME_DIR/kotes.env.tmp"
  mv "$HOME_DIR/kotes.env.tmp" "$HOME_DIR/kotes.env"
)
write_env
printf 'DOMAIN=%s\n' "$DOMAIN" >"$HOME_DIR/site.env"

had_app=0
if [ -d "$APP" ]; then
  had_app=1
  rm -rf "$APP.old"
  mv "$APP" "$APP.old"
fi
mv "$APP.new" "$APP"
ok "Đã nhận mã nguồn"

restore_code() {
  [ "$had_app" = 1 ] || return 0
  rm -rf "$APP"
  mv "$APP.old" "$APP"
}

# ---------------------------------------------------------------- build
step "Build bản mới (lần đầu 5 đến 15 phút, đừng tắt cửa sổ)"
had_image=0
if docker image inspect "$IMAGE:latest" >/dev/null 2>&1; then
  had_image=1
  docker tag "$IMAGE:latest" "$IMAGE:old"
fi
if ! compose build web; then
  restore_code
  fail "Build không được. Web đang chạy vẫn là bản cũ."
fi
ok "Build xong"

if [ -z "${CFG[VAPID_PUBLIC_KEY]:-}" ] || [ -z "${CFG[VAPID_PRIVATE_KEY]:-}" ]; then
  read -r pub priv < <(docker run --rm "$IMAGE:latest" node -e \
    'const k=require("web-push").generateVAPIDKeys();console.log(k.publicKey,k.privateKey)')
  CFG[VAPID_PUBLIC_KEY]="$pub"
  CFG[VAPID_PRIVATE_KEY]="$priv"
  write_env
  ok "Sinh khóa thông báo đẩy"
fi

# ---------------------------------------------------------------- dữ liệu
wait_web() { # chờ web trả lời, tối đa 2 phút
  local _
  for _ in $(seq 1 60); do
    if compose exec -T web node -e \
      "fetch('http://localhost:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" 2>/dev/null; then
      return 0
    fi
    sleep 2
  done
  return 1
}

rollback() {
  printf '\n  ! %s. Đang quay về bản cũ…\n' "$1" >&2
  compose logs --tail 40 web worker >&2 || true
  if [ "$had_image" = 1 ] && [ "$had_app" = 1 ]; then
    docker tag "$IMAGE:old" "$IMAGE:latest"
    restore_code
    if [ -n "${before:-}" ]; then
      compose down >/dev/null 2>&1 || true
      rm -f "$HOME_DIR"/data/kotes.db{,-wal,-shm}
      cp -p "$before" "$HOME_DIR/data/kotes.db"
    fi
    compose up -d >&2 || true
    wait_web || fail "Bản mới không chạy được, bản cũ cũng chưa lên lại. Dữ liệu còn ở $HOME_DIR/backups."
    fail "Bản mới không chạy được, đã quay về bản cũ. Dữ liệu còn nguyên."
  fi
  fail "KOTES chưa chạy được. Chép đoạn chữ ở trên gửi cho người làm KOTES."
}

step "Dữ liệu"
before=""
if [ -f "$HOME_DIR/data/kotes.db" ]; then
  # Dừng trước rồi mới sao lưu, để không mất thứ vừa ghi.
  compose stop web worker >/dev/null 2>&1 || true
  compose run --rm -T tools node deploy/vps/backup.mjs || rollback "Sao lưu không được"
  before="$(ls -t "$HOME_DIR"/backups/kotes-*.db | head -1)"
fi
if [ -s "$INBOX/kotes.db" ]; then
  rm -f "$HOME_DIR"/data/kotes.db{,-wal,-shm}
  install -o 1000 -g 1000 -m 600 "$INBOX/kotes.db" "$HOME_DIR/data/kotes.db"
  ok "Đã chép dữ liệu gửi lên"
fi
compose run --rm -T tools node_modules/.bin/prisma migrate deploy >"$INBOX/migrate.log" 2>&1 || {
  tail -20 "$INBOX/migrate.log" >&2
  rollback "Cập nhật bảng dữ liệu không được"
}
ok "Bảng dữ liệu đã đúng bản mới"

# ---------------------------------------------------------------- chạy
step "Khởi động"
compose up -d --remove-orphans || rollback "Không khởi động được"
# Đổi tên miền hoặc Caddyfile thì Caddy phải nạp lại.
compose up -d --force-recreate --no-deps caddy >/dev/null 2>&1 || rollback "Caddy không khởi động được"
wait_web || rollback "Web không trả lời sau 2 phút"
# Hỏng thì container cứ tắt rồi bật lại: phải chạy liền một mạch, chưa khởi động lại lần nào.
sleep 8
[ "$(docker inspect -f '{{.State.Status}} {{.RestartCount}}' "$(compose ps -aq worker)")" = "running 0" ] ||
  rollback "Tiến trình gửi lời nhắc không chạy"
ok "Web và tiến trình gửi lời nhắc đang chạy"

if [ -n "${CFG[TELEGRAM_BOT_TOKEN]:-}" ] && [ -n "${CFG[TELEGRAM_WEBHOOK_SECRET]:-}" ]; then
  compose exec -T web node scripts/telegram-webhook.mjs >/dev/null 2>&1 &&
    ok "Bot Telegram đã trỏ về máy chủ" || printf '  ! Chưa trỏ được bot Telegram\n'
fi

# Sao lưu 3 giờ sáng (giờ Việt Nam) mỗi ngày.
cat >/etc/systemd/system/kotes-backup.service <<UNIT
[Unit]
Description=Sao luu KOTES
[Service]
Type=oneshot
ExecStart=$(command -v docker) compose --project-directory $HOME_DIR --env-file $HOME_DIR/site.env -f $APP/deploy/vps/compose.yml run --rm -T tools node deploy/vps/backup.mjs
UNIT
cat >/etc/systemd/system/kotes-backup.timer <<UNIT
[Unit]
Description=Sao luu KOTES moi ngay
[Timer]
OnCalendar=*-*-* 20:00:00 UTC
Persistent=true
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload && systemctl enable --now kotes-backup.timer >/dev/null 2>&1 &&
  ok "Tự sao lưu mỗi ngày lúc 3 giờ sáng, giữ 14 bản"

# Dọn chỗ: bộ nhớ đệm build (không đụng dữ liệu).
docker builder prune -af >/dev/null 2>&1 || true
docker image prune -f >/dev/null 2>&1 || true
rm -rf "$APP.old"
touch "$HOME_DIR/installed"
ok "Xong trên máy chủ"
