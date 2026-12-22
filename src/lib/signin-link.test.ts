import { describe, expect, it } from "vitest";
import { callbackTarget, confirmLink } from "./signin-link";

const origin = "https://kotes.example";
const cb = `${origin}/api/auth/callback/nodemailer?callbackUrl=x&token=abc&email=a%40b.c`;

describe("link đăng nhập qua trang xác nhận", () => {
  it("gửi link trang xác nhận, đọc ngược ra link callback", () => {
    const link = confirmLink(cb);
    expect(link.startsWith(`${origin}/signin/verify?u=`)).toBe(true);
    expect(callbackTarget(link, origin)).toBe(cb);
    expect(callbackTarget(cb, origin)).toBe(cb);
  });
  it("từ chối máy chủ khác và đường dẫn lạ", () => {
    expect(callbackTarget(confirmLink(cb), "https://other.example")).toBeNull();
    expect(
      callbackTarget(
        `${origin}/signin/verify?u=${encodeURIComponent("https://evil.example/api/auth/callback/x")}`,
        origin,
      ),
    ).toBeNull();
    expect(
      callbackTarget(
        `${origin}/signin/verify?u=${encodeURIComponent(`${origin}/settings`)}`,
        origin,
      ),
    ).toBeNull();
  });
});
