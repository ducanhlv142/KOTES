import { describe, expect, it } from "vitest";
import { signInLinkTarget } from "./paste-signin-link";

describe("dán link đăng nhập", () => {
  const origin = "https://lich.example.com";
  it("nhận link xác minh của chính máy chủ", () => {
    const link = `${origin}/api/auth/callback/nodemailer?callbackUrl=%2Fdashboard&token=abc&email=a%40b.c`;
    expect(signInLinkTarget(` ${link} `, origin)).toBe(link);
  });
  it("từ chối máy chủ khác, đường dẫn khác và chuỗi không phải link", () => {
    expect(
      signInLinkTarget("https://evil.example/api/auth/callback/nodemailer?token=x", origin),
    ).toBeNull();
    expect(signInLinkTarget(`${origin}/settings`, origin)).toBeNull();
    expect(signInLinkTarget("javascript:alert(1)", origin)).toBeNull();
    expect(signInLinkTarget("không phải link", origin)).toBeNull();
  });
});
