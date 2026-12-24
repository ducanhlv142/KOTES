// Giới hạn số lần làm một việc trong một khoảng thời gian (cửa sổ trượt), giữ trong bộ nhớ.
// Đủ cho KOTES vì mỗi máy chủ chạy một tiến trình web; khởi động lại thì đếm lại từ đầu.

const hits = new Map<string, number[]>();

export interface Rule {
  limit: number;
  windowMs: number;
}

/**
 * Ghi một lượt cho key nếu mọi luật còn chỗ. Trả về ok=false và số giây phải chờ nếu vượt.
 * Lượt bị từ chối không được tính, để người dùng thật không bị khóa lâu hơn.
 */
export function take(
  key: string,
  rules: Rule[],
  now = Date.now(),
): { ok: boolean; retryAfter: number } {
  const longest = Math.max(...rules.map((r) => r.windowMs));
  const list = (hits.get(key) ?? []).filter((t) => now - t < longest);
  let retryAfter = 0;
  for (const r of rules) {
    const inWindow = list.filter((t) => now - t < r.windowMs);
    if (inWindow.length >= r.limit) {
      retryAfter = Math.max(retryAfter, Math.ceil((inWindow[0] + r.windowMs - now) / 1000));
    }
  }
  if (retryAfter > 0) {
    hits.set(key, list);
    return { ok: false, retryAfter };
  }
  list.push(now);
  hits.set(key, list);
  if (hits.size > 20_000) prune(now, longest);
  return { ok: true, retryAfter: 0 };
}

function prune(now: number, maxAge: number) {
  for (const [k, v] of hits) if (!v.some((t) => now - t < maxAge)) hits.delete(k);
}

/** Chỉ dùng trong test. */
export function resetRateLimits() {
  hits.clear();
}

const MIN = 60_000;
const DAY = 24 * 60 * MIN;

/** Xin link đăng nhập: mỗi email 3 lần/10 phút, 10 lần/ngày; mỗi địa chỉ IP 10 lần/10 phút, 50 lần/ngày. */
export const SIGNIN_EMAIL: Rule[] = [
  { limit: 3, windowMs: 10 * MIN },
  { limit: 10, windowMs: DAY },
];
export const SIGNIN_IP: Rule[] = [
  { limit: 10, windowMs: 10 * MIN },
  { limit: 50, windowMs: DAY },
];

/**
 * IP người gửi. Sau Caddy (DEPLOY.md), địa chỉ thật là mục cuối X-Forwarded-For do Caddy thêm vào;
 * các mục trước có thể bị giả nên không dùng.
 */
export function clientIp(h: Headers): string {
  const xff = h.get("x-forwarded-for");
  if (xff) return xff.split(",").at(-1)!.trim();
  return h.get("x-real-ip") ?? "local";
}

/** Mở dùng không đăng nhập: mỗi địa chỉ IP 10 lần/giờ, 40 lần/ngày (cả nhà chung một mạng vẫn đủ). */
export const GUEST_IP: Rule[] = [
  { limit: 10, windowMs: 60 * MIN },
  { limit: 40, windowMs: DAY },
];
/** Nhập mã đăng nhập: mỗi email sai tối đa 6 lần/15 phút, 20 lần/ngày. */
export const CODE_TRY: Rule[] = [
  { limit: 6, windowMs: 15 * MIN },
  { limit: 20, windowMs: DAY },
];
