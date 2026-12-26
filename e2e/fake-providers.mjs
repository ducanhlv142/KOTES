// Google, OpenRouter và ChatGPT giả cho E2E: nạp trước máy chủ (NODE_OPTIONS=--import), chỉ đổi các lượt gọi tới họ.
// Mã đăng nhập (code) chứa sẵn hồ sơ người dùng do test tạo; token được ký thật bằng khóa tạm.

import { createHash, createSign, generateKeyPairSync } from "node:crypto";

const ISS = "https://accounts.google.com";
const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "e2e", alg: "RS256", use: "sig" };
const b64 = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
const json = (v) =>
  new Response(JSON.stringify(v), { headers: { "content-type": "application/json" } });
const real = globalThis.fetch;

globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input));
  if (url.origin === ISS && url.pathname === "/.well-known/openid-configuration")
    return json({
      issuer: ISS,
      authorization_endpoint: `${ISS}/o/oauth2/v2/auth`,
      token_endpoint: "https://oauth2.googleapis.com/token",
      userinfo_endpoint: "https://openidconnect.googleapis.com/v1/userinfo",
      jwks_uri: "https://www.googleapis.com/oauth2/v3/certs",
      response_types_supported: ["code"],
      subject_types_supported: ["public"],
      id_token_signing_alg_values_supported: ["RS256"],
    });
  if (url.href === "https://www.googleapis.com/oauth2/v3/certs") return json({ keys: [jwk] });
  if (url.href === "https://oauth2.googleapis.com/token") {
    const body = new URLSearchParams(String(init?.body ?? ""));
    const profile = JSON.parse(Buffer.from(body.get("code"), "base64url").toString());
    const now = Math.floor(Date.now() / 1000);
    const head = `${b64({ alg: "RS256", kid: "e2e" })}.${b64({
      iss: ISS,
      aud: process.env.AUTH_GOOGLE_ID,
      iat: now,
      exp: now + 600,
      ...profile,
    })}`;
    const sig = createSign("RSA-SHA256").update(head).sign(privateKey, "base64url");
    return json({
      access_token: "e2e",
      token_type: "Bearer",
      expires_in: 600,
      id_token: `${head}.${sig}`,
    });
  }
  if (url.origin === "https://openrouter.ai") return openRouter(url, init);
  if (url.origin === "https://auth.openai.com") return openAiAuth(url, init);
  if (url.origin === "https://api.openai.com") return openAiApi(url, init);
  return real(input, init);
};

const sha = (v) => createHash("sha256").update(v).digest("base64url");
const fail = (status) => new Response("{}", { status });
const bearer = (init) => new Headers(init?.headers).get("authorization");

/** Trang đăng nhập giả đưa thẳng code_challenge làm mã: đổi được khoá nghĩa là PKCE đúng. */
function openRouter(url, init) {
  if (url.pathname === "/api/v1/auth/keys") {
    const b = JSON.parse(init.body);
    return sha(b.code_verifier) === b.code ? json({ key: "sk-or-e2e" }) : fail(403);
  }
  if (url.pathname === "/api/v1/models")
    return json({
      data: [{ id: "openai/gpt-e2e", name: "GPT E2E", supported_parameters: ["tools"] }],
    });
  if (bearer(init) !== "Bearer sk-or-e2e") return fail(401);
  const { model } = JSON.parse(init.body);
  return json({ choices: [{ message: { content: `Chào từ ${model}` }, finish_reason: "stop" }] });
}

function openAiAuth(url, init) {
  if (url.pathname === "/.well-known/jwks.json") return json({ keys: [jwk] });
  if (url.pathname === "/.well-known/openid-configuration")
    return json({ revocation_endpoint: "https://auth.openai.com/revoke" });
  if (url.pathname === "/revoke") return new Response(null, { status: 200 });
  const b = new URLSearchParams(String(init?.body ?? ""));
  const [challenge, nonce] = (b.get("code") ?? "").split(".");
  if (sha(b.get("code_verifier") ?? "") !== challenge) return fail(400);
  const now = Math.floor(Date.now() / 1000);
  const head = `${b64({ alg: "RS256", kid: "e2e" })}.${b64({
    iss: "https://auth.openai.com",
    aud: b.get("client_id"),
    sub: "u",
    email: "me@example.com",
    nonce,
    iat: now,
    exp: now + 600,
  })}`;
  const sig = createSign("RSA-SHA256").update(head).sign(privateKey, "base64url");
  return json({
    access_token: "gpt-e2e-token",
    refresh_token: "r1",
    id_token: `${head}.${sig}`,
    expires_in: 3600,
    scope: "openid email offline_access resource.invoke chatgpt.tokens.use.direct",
  });
}

function openAiApi(url, init) {
  if (bearer(init) !== "Bearer gpt-e2e-token") return fail(401);
  if (url.pathname === "/v1/models")
    return json({ models: [{ slug: "gpt-e2e", display_name: "GPT E2E", visibility: "list" }] });
  const events = [
    { type: "response.output_text.delta", delta: "Chào từ gói ChatGPT" },
    { type: "response.completed", response: { output: [] } },
  ];
  return new Response(events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(""));
}
