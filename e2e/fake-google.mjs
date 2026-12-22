// Google giả cho E2E: nạp trước máy chủ (NODE_OPTIONS=--import), chỉ đổi các lượt gọi tới Google.
// Mã đăng nhập (code) chứa sẵn hồ sơ người dùng do test tạo; token được ký thật bằng khóa tạm.

import { createSign, generateKeyPairSync } from "node:crypto";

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
  return real(input, init);
};
