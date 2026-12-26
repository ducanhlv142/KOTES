// Tài khoản AI riêng của từng người: lưu (mã hoá), đổi mô hình, làm mới token, ngắt.

import { createRemoteJWKSet, jwtVerify } from "jose";
import { db } from "@/lib/db";
import { seal, unseal } from "@/lib/secret-box";
import { LocalProvider } from "../local-provider";
import { AIError, AnthropicProvider, type AIProvider } from "../provider";
import { ResponsesProvider } from "../responses-provider";
import {
  isProvider,
  OPENROUTER_FREE,
  PROVIDER_NAMES,
  type AiProviderId,
  OPENROUTER_URL,
  OPENAI_AUTH_URL,
  OPENAI_API_URL,
} from "./catalog";
import { defaultModel, GEMINI_BASE, listModels } from "./models";
import { CHATGPT_RESOURCE, CHATGPT_USE, type Pending } from "./oauth";

const PURPOSE = "ai-connection";

/** Khoá thường chỉ có `token`; ChatGPT thêm token làm mới và hạn dùng. */
interface Secret {
  token: string;
  refresh?: string;
  expiresAt?: number;
}

export interface Connection {
  id: string;
  provider: AiProviderId;
  account: string | null;
  model: string | null;
}

export async function activeConnection(userId: string): Promise<Connection | null> {
  const c = await db.aiConnection.findFirst({
    where: { userId, active: true, secret: { not: null } },
    select: { id: true, provider: true, account: true, model: true },
  });
  return c && isProvider(c.provider) ? { ...c, provider: c.provider } : null;
}

async function save(
  userId: string,
  provider: AiProviderId,
  p: { secret: Secret; account: string | null; model: string | null },
) {
  const data = {
    active: true,
    secret: seal(p.secret, PURPOSE),
    account: p.account,
    model: p.model,
  };
  await db.$transaction([
    db.aiConnection.updateMany({ where: { userId }, data: { active: false } }),
    db.aiConnection.upsert({
      where: { userId_provider: { userId, provider } },
      create: { userId, provider, ...data },
      update: data,
    }),
    db.user.update({ where: { id: userId }, data: { aiEnabled: true } }),
  ]);
}

/** Khoá người dùng dán vào: hỏi thử danh sách mô hình, sai khoá thì báo ngay chứ không lưu. */
export async function connectKey(userId: string, provider: AiProviderId, key: string) {
  const models = await listModels(provider, key);
  const model = defaultModel(provider, models);
  if (!model) throw new AIError(`${PROVIDER_NAMES[provider]} không có mô hình nào dùng được`);
  await save(userId, provider, {
    secret: { token: key },
    account: `…${key.slice(-4)}`,
    model,
  });
}

export async function finishOpenRouter(p: Pending, code: string) {
  const res = await fetch(`${OPENROUTER_URL}/api/v1/auth/keys`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code, code_verifier: p.verifier, code_challenge_method: "S256" }),
    signal: AbortSignal.timeout(15_000),
  });
  const key = res.ok ? ((await res.json()) as { key?: string }).key : null;
  if (!key) throw new AIError(`OpenRouter không cấp khoá (${res.status})`);
  await save(p.userId, "openrouter", {
    secret: { token: key },
    account: null,
    model: OPENROUTER_FREE,
  });
}

// ───── ChatGPT ─────

/** Mã ứng dụng ChatGPT đã cấp cho người này, nếu từng nối. */
export async function chatgptClient(userId: string): Promise<string | null> {
  const c = await db.aiConnection.findUnique({
    where: { userId_provider: { userId, provider: "chatgpt" } },
    select: { clientId: true },
  });
  return c?.clientId ?? null;
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  id_token?: string;
  expires_in?: number;
  scope?: string;
}

async function chatgptToken(form: Record<string, string>): Promise<TokenResponse | null> {
  const res = await fetch(`${OPENAI_AUTH_URL}/api/accounts/oauth/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ ...form, resource: CHATGPT_RESOURCE }),
    signal: AbortSignal.timeout(15_000),
  });
  if (res.ok) return (await res.json()) as TokenResponse;
  if (res.status >= 500) throw new AIError("Máy chủ đăng nhập ChatGPT đang lỗi, thử lại sau");
  return null;
}

const secretOf = (t: TokenResponse, old?: Secret): Secret => ({
  token: t.access_token,
  refresh: t.refresh_token ?? old?.refresh,
  expiresAt: Date.now() + (t.expires_in ?? 3600) * 1000,
});

export async function finishChatgpt(
  p: Pending,
  got: { code: string; clientId: string | null },
): Promise<"ok" | "no-plan"> {
  const registering = !p.clientId.startsWith("oaiapp_");
  const clientId = got.clientId ?? (registering ? null : p.clientId);
  if (!clientId || (!registering && clientId !== p.clientId))
    throw new AIError("ChatGPT trả về mã ứng dụng không khớp");
  // Giữ mã ứng dụng trước khi đổi token: đổi hỏng thì lần sau không phải đăng ký lại.
  await db.aiConnection.upsert({
    where: { userId_provider: { userId: p.userId, provider: "chatgpt" } },
    create: { userId: p.userId, provider: "chatgpt", clientId },
    update: { clientId },
  });
  const t = await chatgptToken({
    grant_type: "authorization_code",
    client_id: clientId,
    code: got.code,
    code_verifier: p.verifier,
    redirect_uri: p.redirectUri,
  });
  if (!t?.id_token) throw new AIError("ChatGPT không cấp quyền");
  const { payload } = await jwtVerify(
    t.id_token,
    createRemoteJWKSet(new URL("/.well-known/jwks.json", OPENAI_AUTH_URL)),
    { issuer: OPENAI_AUTH_URL, audience: clientId },
  );
  if (payload.nonce !== p.nonce) throw new AIError("Phiên đăng nhập ChatGPT không khớp");
  if (!t.scope?.split(" ").includes(CHATGPT_USE)) return "no-plan";
  const models = await listModels("chatgpt", t.access_token);
  await save(p.userId, "chatgpt", {
    secret: secretOf(t),
    account: typeof payload.email === "string" ? payload.email : null,
    model: defaultModel("chatgpt", models),
  });
  return "ok";
}

/** Token làm mới dùng một lần rồi đổi, nên hai yêu cầu cùng lúc phải chờ chung một lượt đổi. */
const refreshing = new Map<string, Promise<string>>();

async function chatgptAccess(id: string): Promise<string> {
  const c = await db.aiConnection.findUnique({
    where: { id },
    select: { secret: true, clientId: true },
  });
  const s = unseal<Secret>(c?.secret, PURPOSE);
  const expired = new AIError("ChatGPT không nhận đăng nhập nữa. Vào Cài đặt, mục AI để nối lại.");
  if (!s || !c?.clientId) throw expired;
  if ((s.expiresAt ?? 0) > Date.now() + 60_000) return s.token;
  if (!s.refresh) throw expired;
  const t = await chatgptToken({
    grant_type: "refresh_token",
    client_id: c.clientId,
    refresh_token: s.refresh,
  });
  if (!t) throw expired;
  await db.aiConnection.updateMany({
    where: { id, secret: c.secret },
    data: { secret: seal(secretOf(t, s), PURPOSE) },
  });
  return t.access_token;
}

function freshAccess(id: string): Promise<string> {
  const running = refreshing.get(id);
  if (running) return running;
  const p = chatgptAccess(id).finally(() => refreshing.delete(id));
  refreshing.set(id, p);
  return p;
}

// ───── Dùng ─────

async function tokenOf(id: string, provider: AiProviderId): Promise<string> {
  if (provider === "chatgpt") return freshAccess(id);
  const c = await db.aiConnection.findUnique({ where: { id }, select: { secret: true } });
  const s = unseal<Secret>(c?.secret, PURPOSE);
  if (!s)
    throw new AIError(`Khoá ${PROVIDER_NAMES[provider]} không đọc được. Vào Cài đặt để nối lại.`);
  return s.token;
}

/** Provider của tài khoản AI người dùng tự nối; null nếu chưa nối. */
export async function ownProvider(userId: string): Promise<AIProvider | null> {
  const c = await activeConnection(userId);
  if (!c?.model) return null;
  const { id, model, provider } = c;
  const name = PROVIDER_NAMES[provider];
  if (provider === "chatgpt")
    return new ResponsesProvider(OPENAI_API_URL, model, () => freshAccess(id), name);
  const token = await tokenOf(id, provider);
  if (provider === "openai")
    return new ResponsesProvider(OPENAI_API_URL, model, async () => token, name);
  if (provider === "anthropic") return new AnthropicProvider(token, model, 120_000, true);
  if (provider === "gemini")
    return new LocalProvider(GEMINI_BASE, model, token, 120_000, { name, minTokens: 4000 });
  return new LocalProvider(`${OPENROUTER_URL}/api/v1`, model, token, 120_000, {
    name,
    minTokens: 4000,
    extra: { reasoning: { exclude: true } },
  });
}

/** Danh sách mô hình của tài khoản đang dùng, nhớ trong một giờ. */
const modelCache = new Map<string, { at: number; list: Awaited<ReturnType<typeof listModels>> }>();

export async function modelsOf(c: Connection) {
  const key = `${c.id}:${c.provider}`;
  const hit = modelCache.get(key);
  if (hit && Date.now() - hit.at < 3600_000) return hit.list;
  const list = await listModels(c.provider, await tokenOf(c.id, c.provider));
  modelCache.set(key, { at: Date.now(), list });
  return list;
}

export async function setModel(userId: string, model: string) {
  const c = await activeConnection(userId);
  if (!c || !(await modelsOf(c)).some((m) => m.id === model)) return;
  await db.aiConnection.update({ where: { id: c.id }, data: { model } });
}

/** Ngắt và xoá khoá. ChatGPT thì thu hồi luôn phía họ; trả về false nếu chưa thu hồi được. */
export async function disconnect(userId: string): Promise<boolean> {
  const c = await db.aiConnection.findFirst({ where: { userId, active: true } });
  if (!c) return true;
  let revoked = true;
  const s = unseal<Secret>(c.secret, PURPOSE);
  if (c.provider === "chatgpt" && s?.refresh && c.clientId)
    revoked = await revokeChatgpt(s.refresh, c.clientId);
  modelCache.delete(`${c.id}:${c.provider}`);
  await db.aiConnection.update({ where: { id: c.id }, data: { secret: null, active: false } });
  return revoked;
}

async function revokeChatgpt(refresh: string, clientId: string): Promise<boolean> {
  try {
    const signal = AbortSignal.timeout(8000);
    const conf = await fetch(`${OPENAI_AUTH_URL}/.well-known/openid-configuration`, { signal });
    const { revocation_endpoint } = (await conf.json()) as { revocation_endpoint?: string };
    if (!revocation_endpoint?.startsWith(OPENAI_AUTH_URL)) return false;
    const res = await fetch(revocation_endpoint, {
      method: "POST",
      body: new URLSearchParams({
        token: refresh,
        token_type_hint: "refresh_token",
        client_id: clientId,
      }),
      signal,
    });
    return res.ok;
  } catch {
    return false;
  }
}
