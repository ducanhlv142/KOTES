import { describe, expect, it } from "vitest";
import { LOCALES } from "@/core/i18n";
import { signinEmail } from "./signin-email";

describe("email đăng nhập", () => {
  const url = "https://kotes.example/api/auth/callback/nodemailer?token=a&email=b%40c.d";
  it("có đủ 5 ngôn ngữ, link nằm trong cả bản chữ và HTML", () => {
    for (const l of LOCALES) {
      const m = signinEmail(l, url, "kotes.example", "042917");
      expect(m.subject).toContain("KOTES");
      expect(m.subject).toContain("042917");
      expect(m.html).toContain("042917");
      expect(m.text).toContain(url);
      expect(m.html).toContain(`lang="${l}"`);
      expect(m.html).toContain(url.replace(/&/g, "&amp;"));
    }
    expect(signinEmail("en", url, "h", "1").subject).toBe("1 is your KOTES sign-in code");
    expect(signinEmail("ja", url, "h", "1").html).toContain("KOTES にログイン");
  });
  it("thoát ký tự HTML trong địa chỉ", () => {
    expect(signinEmail("vi", url, '<b>"x"</b>', "1").html).toContain(
      "&lt;b&gt;&quot;x&quot;&lt;/b&gt;",
    );
  });
});
