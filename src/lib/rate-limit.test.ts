import { beforeEach, describe, expect, it } from "vitest";
import { clientIp, resetRateLimits, SIGNIN_EMAIL, take } from "./rate-limit";

describe("giới hạn số lần", () => {
  beforeEach(() => resetRateLimits());
  it("3 lần/10 phút cho mỗi email, lần thứ 4 phải chờ", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < 3; i++) expect(take("a", SIGNIN_EMAIL, t0 + i * 1000).ok).toBe(true);
    const r = take("a", SIGNIN_EMAIL, t0 + 5000);
    expect(r.ok).toBe(false);
    expect(r.retryAfter).toBe(595);
    expect(take("b", SIGNIN_EMAIL, t0 + 5000).ok).toBe(true);
    expect(take("a", SIGNIN_EMAIL, t0 + 10 * 60_000 + 1).ok).toBe(true);
  });
  it("10 lần/ngày dù rải đều", () => {
    let t = 0;
    for (let i = 0; i < 10; i++) expect(take("a", SIGNIN_EMAIL, (t += 11 * 60_000)).ok).toBe(true);
    expect(take("a", SIGNIN_EMAIL, (t += 11 * 60_000)).ok).toBe(false);
  });
  it("lấy IP do proxy thêm vào cuối X-Forwarded-For", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "6.6.6.6, 1.2.3.4" }))).toBe("1.2.3.4");
    expect(clientIp(new Headers())).toBe("local");
  });
});
