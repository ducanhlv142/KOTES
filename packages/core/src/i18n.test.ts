import { describe, expect, it } from "vitest";
import { anniversaryText, calendarText, holidayName } from "./i18n";
import { canChiYear } from "./lunar";
import { HOLIDAYS } from "./holidays";

describe("i18n lịch", () => {
  const l = { day: 4, month: 11, year: 2026, isLeap: false };
  it("ngày âm theo từng ngôn ngữ", () => {
    expect(calendarText("vi").lunarLabeled(l)).toBe("mùng 4 tháng Mười một âm lịch");
    expect(calendarText("zh").lunarLabeled(l)).toBe("农历冬月初四");
    expect(calendarText("zh").lunar({ ...l, day: 21, month: 12 })).toBe("腊月廿一");
    expect(calendarText("ja").lunarLabeled(l)).toBe("旧暦11月4日");
    expect(calendarText("ko").lunarLabeled(l)).toBe("음력 11월 4일");
    expect(calendarText("zh").lunar({ day: 15, month: 6, year: 2025, isLeap: true })).toBe(
      "闰六月十五",
    );
  });
  it("Can Chi, con giáp, tiết khí", () => {
    const y = canChiYear(2026);
    expect(calendarText("zh").canChi(y)).toBe("丙午");
    expect(calendarText("ko").canChi(y)).toBe("병오");
    expect(calendarText("ja").zodiac(y.chi)).toBe("うま");
    expect(calendarText("zh").zodiac("Mão")).toBe("兔");
    expect(calendarText("ja").solarTerm("Kinh trập")).toBe("啓蟄");
    expect(calendarText("ko").solarTerm("Đại tuyết")).toBe("대설");
  });
  it("đếm ngược và tiêu đề tháng", () => {
    expect(calendarText("zh").countdown(0)).toBe("今天");
    expect(calendarText("ja").countdown(8)).toBe("あと8日");
    expect(calendarText("ko").monthTitle(2026, 12)).toBe("2026년 12월");
  });
  it("mọi ngày lễ đều có tên dịch", () => {
    for (const loc of ["zh", "ja", "ko"] as const)
      for (const h of HOLIDAYS) expect(holidayName(loc, h.key, "?")).not.toBe("?");
    expect(anniversaryText("ko", "memorial", 9)).toBe("9주기");
  });
});
