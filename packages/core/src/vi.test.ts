import { describe, expect, it } from "vitest";
import { countdownText, formatLunar, lunarShort } from "./vi";

describe("cách gọi ngày âm", () => {
  it("mùng cho ngày 1–10", () => {
    expect(formatLunar({ year: 2026, month: 1, day: 1, isLeap: false })).toBe("mùng 1 tháng Giêng");
    expect(formatLunar({ year: 2025, month: 6, day: 10, isLeap: true })).toBe(
      "mùng 10 tháng Sáu nhuận",
    );
    expect(formatLunar({ year: 2025, month: 12, day: 23, isLeap: false })).toBe("23 tháng Chạp");
  });
  it("ô lịch hiện tháng vào mùng 1", () => {
    expect(lunarShort({ year: 2025, month: 6, day: 1, isLeap: true })).toBe("1/6n");
    expect(lunarShort({ year: 2025, month: 6, day: 2, isLeap: false })).toBe("2");
  });
  it("đếm ngược", () => {
    expect([0, 1, 2, 9].map(countdownText)).toEqual([
      "Hôm nay",
      "Ngày mai",
      "Ngày kia",
      "Còn 9 ngày",
    ]);
  });
});
