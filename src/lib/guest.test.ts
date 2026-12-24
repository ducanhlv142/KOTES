import { describe, expect, it } from "vitest";
import {
  displayName,
  guestCookieValue,
  isGuestEmail,
  newGuestEmail,
  readGuestCookie,
} from "./guest";
import { safeNext } from "./safe-next";

describe("dùng không đăng nhập", () => {
  it("nhận ra email khách, không nhầm email thật", () => {
    expect(isGuestEmail(newGuestEmail())).toBe(true);
    expect(isGuestEmail("a@gmail.com")).toBe(false);
    expect(isGuestEmail("guest.kotes.invalid@gmail.com")).toBe(false);
    expect(isGuestEmail(null)).toBe(false);
  });
  it("cookie khách: sửa id hoặc chữ ký thì không nhận", () => {
    const v = guestCookieValue("abc", "bi-mat");
    expect(readGuestCookie(v, "bi-mat")).toBe("abc");
    expect(readGuestCookie(v.replace("abc", "abd"), "bi-mat")).toBeNull();
    expect(readGuestCookie(v, "khac")).toBeNull();
    expect(readGuestCookie("abc.", "bi-mat")).toBeNull();
    expect(readGuestCookie(undefined, "bi-mat")).toBeNull();
  });
  it("tên hiển thị không lộ email khách", () => {
    expect(displayName({ name: null, email: newGuestEmail() }, "Khách")).toBe("Khách");
    expect(displayName({ name: "Cô Hoa", email: newGuestEmail() }, "Khách")).toBe("Cô Hoa");
    expect(displayName({ name: null, email: "a@b.vn" }, "Khách")).toBe("a@b.vn");
  });
  it("chỉ quay lại đường dẫn nội bộ", () => {
    expect(safeNext("/join/x")).toBe("/join/x");
    for (const bad of ["//evil.vn", "https://evil.vn", "/\\evil.vn", "", null])
      expect(safeNext(bad)).toBe("/dashboard");
  });
});
