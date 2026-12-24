// Tiến trình nhắc nhở: chạy `pnpm worker` song song với web server.
// Mỗi phút (đầu phút) chạy một nhịp; Ctrl+C để dừng sau khi nhịp đang chạy xong.
import { tick } from "./engine";
import { cleanupGuests } from "@/modules/guest/service";
import { db } from "@/lib/db";
import { pushConfigured } from "@/lib/env";

let running = false;
let stopping = false;
let timer: NodeJS.Timeout | undefined;

const DAY = 86_400_000;
let nextCleanup = 0;

/** Mỗi ngày một lần: xóa tài khoản khách bỏ trống và mã, phiên đã hết hạn. */
async function cleanup(now: Date) {
  if (now.getTime() < nextCleanup) return;
  nextCleanup = now.getTime() + DAY;
  const expired = { where: { expires: { lt: now } } };
  const guests = await cleanupGuests(now);
  await db.verificationToken.deleteMany(expired);
  await db.session.deleteMany(expired);
  if (guests) console.log(`[worker] dọn ${guests} tài khoản dùng thử bỏ trống`);
}

async function runOnce() {
  if (running) return; // nhịp trước chưa xong thì bỏ qua
  running = true;
  const started = Date.now();
  try {
    const r = await tick(new Date());
    await cleanup(new Date());
    if (r.scheduled || r.sent || r.failed || r.digests) {
      console.log(
        `[worker] ${new Date().toISOString()} lên lịch ${r.scheduled}, gửi ${r.sent}, lỗi ${r.failed}, bản tin ${r.digests} (${Date.now() - started} ms)`,
      );
    }
  } catch (err) {
    console.error("[worker] lỗi nhịp:", err);
  } finally {
    running = false;
  }
}

function scheduleNext() {
  if (stopping) return;
  const ms = 60_000 - (Date.now() % 60_000) + 50;
  timer = setTimeout(async () => {
    await runOnce();
    scheduleNext();
  }, ms);
}

async function shutdown() {
  stopping = true;
  clearTimeout(timer);
  while (running) await new Promise((r) => setTimeout(r, 100));
  await db.$disconnect();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

console.log(
  `[worker] KOTES worker chạy. Web Push: ${pushConfigured ? "bật" : "chưa cấu hình VAPID"}.`,
);
void runOnce().then(scheduleNext);
