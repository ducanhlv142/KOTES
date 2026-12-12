import { describe, expect, it } from "vitest";
import { allowedRedirect, hashToken } from "./tokens";

describe("token app", () => {
  it("chỉ quay về scheme của app hoặc localhost", () => {
    expect(allowedRedirect("kotes://auth")).toBe(true);
    expect(allowedRedirect("kotes-desktop://auth")).toBe(true);
    expect(allowedRedirect("http://localhost:1420/cb")).toBe(true);
    expect(allowedRedirect("https://evil.example/cb")).toBe(false);
    expect(allowedRedirect("http://localhost.evil.com/cb")).toBe(false);
    expect(allowedRedirect("javascript:alert(1)")).toBe(false);
    expect(allowedRedirect("không phải url")).toBe(false);
  });
  it("chỉ lưu bản băm", () => {
    expect(hashToken("kt_abc")).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken("kt_abc")).not.toContain("abc");
  });
});
