// Đăng nhập hãng AI theo OAuth + PKCE. Phần đang dở nằm trong một cookie mã hoá, gắn với người dùng:
// kẻ khác gửi link quay về thì trình duyệt này không có cookie khớp nên không nối nhầm tài khoản.

import { createHash, randomBytes } from "node:crypto";

export const PENDING_COOKIE = "kotes-ai-connect";
export const PENDING_PURPOSE = "ai-connect";
export const PENDING_SECONDS = 600;

export interface Pending {
  provider: "openrouter" | "chatgpt";
  userId: string;
  state: string;
  verifier: string;
  nonce: string;
  redirectUri: string;
  clientId: string;
  at: number;
}

const random = () => randomBytes(32).toString("base64url");
export const challengeOf = (verifier: string) =>
  createHash("sha256").update(verifier).digest("base64url");

export function newPending(
  p: Pick<Pending, "provider" | "userId" | "redirectUri" | "clientId">,
  statePrefix = "",
): Pending {
  return {
    ...p,
    state: statePrefix + random(),
    verifier: random(),
    nonce: random(),
    at: Date.now(),
  };
}

export function matches(
  p: Pending | null,
  got: { provider: string; userId: string; state: string | null },
  now = Date.now(),
): p is Pending {
  return Boolean(
    p &&
    p.provider === got.provider &&
    p.userId === got.userId &&
    p.state === got.state &&
    now - p.at < PENDING_SECONDS * 1000,
  );
}

/** Địa chỉ người dùng đang mở (có thể qua tunnel). */
export function originOf(h: Headers): URL | null {
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return null;
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  const proto = h.get("x-forwarded-proto")?.split(",")[0].trim() ?? (local ? "http" : "https");
  try {
    return new URL(`${proto}://${host}`);
  } catch {
    return null;
  }
}

/** Mở ngay trên máy đang chạy KOTES, không qua tunnel hay proxy. */
export function isThisMachine(h: Headers): boolean {
  const o = originOf(h);
  return Boolean(
    o &&
    o.protocol === "http:" &&
    ["localhost", "127.0.0.1"].includes(o.hostname) &&
    !h.get("cf-ray"),
  );
}

/** Nơi nhận chỉ chấp nhận https, hoặc http trên chính máy này. */
export const canReturn = (o: URL | null): o is URL =>
  Boolean(o && (o.protocol === "https:" || ["localhost", "127.0.0.1"].includes(o.hostname)));

export function openRouterUrl(base: string, p: Pending): string {
  const u = new URL("/auth", base);
  u.search = new URLSearchParams({
    callback_url: p.redirectUri,
    code_challenge: challengeOf(p.verifier),
    code_challenge_method: "S256",
    key_label: "KOTES",
    state: p.state,
  }).toString();
  return u.toString();
}

/** Lần đầu xin mã ứng dụng riêng bằng tên đăng ký chung này; lần sau dùng mã đã cấp. */
export const CHATGPT_REGISTER = "dynamic_agent_client";
export const CHATGPT_USE = "chatgpt.tokens.use.direct";
export const CHATGPT_RESOURCE = "https://api.openai.com/v1";

export function chatgptUrl(base: string, p: Pending, hostId: string): string {
  const u = new URL("/api/accounts/authorize", base);
  u.search = new URLSearchParams({
    client_id: p.clientId,
    ...(p.clientId === CHATGPT_REGISTER ? { agent_name_hint: "KOTES" } : {}),
    ext_agent_host_id: hostId,
    response_type: "code",
    redirect_uri: p.redirectUri,
    scope: `openid profile email offline_access resource.invoke ${CHATGPT_USE}`,
    resource: CHATGPT_RESOURCE,
    state: p.state,
    nonce: p.nonce,
    code_challenge: challengeOf(p.verifier),
    code_challenge_method: "S256",
  }).toString();
  return u.toString();
}

/** Mã máy cố định, không lộ gì: băm từ AUTH_SECRET theo dạng UUID. */
export function hostIdOf(secret: string): string {
  const h = createHash("sha256").update(`kotes-host:${secret}`).digest("hex");
  return `urn:uuid:${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
