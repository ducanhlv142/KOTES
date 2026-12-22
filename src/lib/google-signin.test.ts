import { describe, expect, it } from "vitest";
import { googleButton, googleOwnsEmail } from "./google-signin";

describe("đăng nhập Google", () => {
  it("chỉ tin email do Google quản lý và đã xác minh", () => {
    expect(googleOwnsEmail({ email: "a@gmail.com", email_verified: true })).toBe(true);
    expect(googleOwnsEmail({ email: "a@cty.vn", email_verified: true, hd: "cty.vn" })).toBe(true);
    expect(googleOwnsEmail({ email: "a@yahoo.com", email_verified: true })).toBe(false);
    expect(googleOwnsEmail({ email: "a@gmail.com", email_verified: false })).toBe(false);
    expect(googleOwnsEmail({ email: "a@gmail.com.evil.vn", email_verified: true })).toBe(false);
  });
  it("nút theo địa chỉ đang mở", () => {
    expect(googleButton("localhost:3000", "http://localhost:3000")).toBe("button");
    expect(googleButton("may.t1.ts.net", "https://may.t1.ts.net")).toBe("button");
    expect(googleButton("localhost:3000", "https://may.t1.ts.net")).toBe("link");
    expect(googleButton("x.trycloudflare.com", "https://x.trycloudflare.com")).toBe("hidden");
    expect(googleButton("192.168.1.5:3000", "http://localhost:3000")).toBe("hidden");
  });
});
