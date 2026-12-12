import { describe, expect, it } from "vitest";
import {
  canChiDay,
  canChiYear,
  getDayInfo,
  jdToLunar,
  jdToSolar,
  leapMonthOfYear,
  lunarMonthLength,
  lunarToSolar,
  solarToJd,
  solarToLunar,
  zodiac,
  solarTermStartingOn,
  SOLAR_TERMS,
} from "./index";

const tet = (y: number) => lunarToSolar({ year: y, month: 1, day: 1, isLeap: false });
const s = (year: number, month: number, day: number) => ({ year, month, day });

describe("Tết Việt Nam (UTC+7) — khác lịch Trung Quốc", () => {
  it.each([
    [1985, s(1985, 1, 21)], // TQ: 20/02/1985
    [2007, s(2007, 2, 17)], // TQ: 18/02/2007
    [2025, s(2025, 1, 29)],
    [2026, s(2026, 2, 17)],
    [2027, s(2027, 2, 6)],
  ])("Tết %i", (y, expected) => {
    expect(tet(y)).toEqual(expected);
  });

  it.each([
    [1990, s(1990, 1, 27)],
    [2000, s(2000, 2, 5)],
    [2008, s(2008, 2, 7)],
    [2010, s(2010, 2, 14)],
    [2020, s(2020, 1, 25)],
    [2023, s(2023, 1, 22)],
    [2024, s(2024, 2, 10)],
    [2028, s(2028, 1, 26)],
    [2029, s(2029, 2, 13)],
    [2030, s(2030, 2, 2)], // TQ: 03/02/2030 (Sóc 23:07 giờ VN)
  ])("Tết %i (đối chiếu bổ sung)", (y, expected) => {
    expect(tet(y)).toEqual(expected);
  });
});

describe("tháng nhuận", () => {
  it.each([
    [2017, 6],
    [2020, 4],
    [2023, 2],
    [2025, 6],
  ])("năm %i nhuận tháng %i", (y, m) => {
    expect(leapMonthOfYear(y)).toBe(m);
  });

  it("năm không nhuận → null", () => {
    expect(leapMonthOfYear(2024)).toBeNull();
    expect(leapMonthOfYear(2026)).toBeNull();
  });

  it("nhận diện ngày thuộc tháng nhuận 6 năm 2025", () => {
    // Tháng 6 nhuận 2025 bắt đầu ngày 25/07/2025
    expect(solarToLunar(s(2025, 7, 25))).toEqual({ year: 2025, month: 6, day: 1, isLeap: true });
    expect(lunarToSolar({ year: 2025, month: 6, day: 1, isLeap: true })).toEqual(s(2025, 7, 25));
  });

  it("tháng nhuận không tồn tại → null", () => {
    expect(lunarToSolar({ year: 2024, month: 3, day: 1, isLeap: true })).toBeNull();
    expect(lunarToSolar({ year: 2025, month: 5, day: 1, isLeap: true })).toBeNull();
  });
});

describe("độ dài tháng", () => {
  it("ngày 30 không tồn tại ở tháng thiếu", () => {
    // tìm 1 tháng thiếu trong 2025 và kiểm tra
    let found = false;
    for (let m = 1; m <= 12; m++) {
      if (lunarMonthLength(2025, m) === 29) {
        expect(lunarToSolar({ year: 2025, month: m, day: 30, isLeap: false })).toBeNull();
        found = true;
      }
    }
    expect(found).toBe(true);
  });
});

describe("chuyển đổi mẫu", () => {
  it("1/1/2000 = 25/11 âm Kỷ Mão", () => {
    expect(solarToLunar(s(2000, 1, 1))).toEqual({ year: 1999, month: 11, day: 25, isLeap: false });
  });
  it("Rằm Trung Thu 2024 = 17/09/2024", () => {
    expect(lunarToSolar({ year: 2024, month: 8, day: 15, isLeap: false })).toEqual(s(2024, 9, 17));
  });
  it("Giỗ Tổ Hùng Vương 10/3 âm 2025 = 07/04/2025", () => {
    expect(lunarToSolar({ year: 2025, month: 3, day: 10, isLeap: false })).toEqual(s(2025, 4, 7));
  });
  it("ngoài phạm vi báo lỗi", () => {
    expect(() => solarToLunar(s(1899, 12, 31))).toThrow(RangeError);
    expect(() => solarToLunar(s(2101, 1, 1))).toThrow(RangeError);
    expect(() => solarToLunar(s(2025, 2, 30))).toThrow(RangeError);
  });
});

describe("Can Chi & con giáp", () => {
  it("năm", () => {
    expect(canChiYear(2025).name).toBe("Ất Tỵ");
    expect(canChiYear(2026).name).toBe("Bính Ngọ");
    expect(canChiYear(1984).name).toBe("Giáp Tý");
    expect(zodiac(2026)).toBe("Ngựa");
    expect(zodiac(2024)).toBe("Rồng");
  });
  it("ngày: 1/1/2000 là Mậu Ngọ", () => {
    expect(canChiDay(solarToJd(s(2000, 1, 1))).name).toBe("Mậu Ngọ");
  });
  it("getDayInfo: mùng 1 Tết 2026", () => {
    const info = getDayInfo(s(2026, 2, 17));
    expect(info.lunar).toEqual({ year: 2026, month: 1, day: 1, isLeap: false });
    expect(info.yearCanChi.name).toBe("Bính Ngọ");
    expect(info.weekday).toBe(2); // Thứ Ba
  });
  it("tiết khí: Đông chí 2025 vào ngày 21/12, Xuân phân 2025 vào ngày 20/03", () => {
    expect(getDayInfo(s(2025, 12, 21)).solarTermStart).toBe("Đông chí");
    expect(getDayInfo(s(2025, 3, 20)).solarTermStart).toBe("Xuân phân");
    expect(getDayInfo(s(2025, 6, 21)).solarTermStart).toBe("Hạ chí");
  });
});

describe("tính nhất quán 1900–2100", () => {
  const start = solarToJd(s(1900, 1, 1));
  const end = solarToJd(s(2100, 12, 31));

  it("round-trip dương → âm → dương cho mọi ngày", () => {
    for (let jd = start; jd <= end; jd++) {
      const lunar = jdToLunar(jd);
      const back = lunarToSolar(lunar);
      expect(back, `jd=${jd}`).toEqual(jdToSolar(jd));
    }
  });

  it("ngày âm liên tục: ngày +1 hoặc về mùng 1; tháng 29/30 ngày; năm 12/13 tháng", () => {
    let prev = jdToLunar(start);
    const monthLens = new Set<number>();
    for (let jd = start + 1; jd <= end; jd++) {
      const cur = jdToLunar(jd);
      if (cur.day === prev.day + 1) {
        expect([cur.year, cur.month, cur.isLeap]).toEqual([prev.year, prev.month, prev.isLeap]);
      } else {
        expect(cur.day).toBe(1);
        monthLens.add(prev.day);
        expect([29, 30]).toContain(prev.day);
      }
      prev = cur;
    }
    expect([...monthLens].sort()).toEqual([29, 30]);
  });

  it("mỗi năm âm 1901–2099 có Tết, và 0 hoặc 1 tháng nhuận", () => {
    for (let y = 1901; y <= 2099; y++) {
      const t = tet(y)!;
      expect(t.year === y && (t.month === 1 || t.month === 2)).toBe(true);
      const leap = leapMonthOfYear(y);
      if (leap !== null) {
        expect(lunarMonthLength(y, leap, true)).not.toBeNull();
      }
    }
  });
});

describe("đối chiếu thiên văn độc lập (ephem, UTC+7)", async () => {
  const fx = (await import("./fixtures/astro-1900-2100.json")).default as {
    newMoons: number[][]; // [y, m, d, phút trong ngày giờ VN]
    solarTerms: number[][]; // [idx, y, m, d, phút trong ngày giờ VN]
  };
  const start = solarToJd(s(1900, 1, 1));
  const end = solarToJd(s(2100, 12, 31));
  // Thuật toán xấp xỉ chỉ chính xác cỡ vài phút (≤ ~7 phút với tiết khí, ~1 phút với Sóc): bỏ qua hiện tượng sát nửa đêm.
  const nearMidnight = (minute: number) => minute < 10 || minute > 1430;

  it("mọi điểm Sóc là mùng 1 âm lịch", () => {
    const bad: string[] = [];
    let checked = 0;
    for (const [y, m, d, min] of fx.newMoons) {
      const jd = solarToJd(s(y, m, d));
      if (jd < start || jd > end || nearMidnight(min)) continue;
      checked++;
      if (jdToLunar(jd).day !== 1) bad.push(`${d}/${m}/${y}`);
    }
    expect(checked).toBeGreaterThan(2400);
    expect(bad).toEqual([]);
  });

  it("ngày vào tiết khí khớp thiên văn", () => {
    const bad: string[] = [];
    let checked = 0;
    for (const [idx, y, m, d, min] of fx.solarTerms) {
      const jd = solarToJd(s(y, m, d));
      if (jd < start || jd > end || nearMidnight(min)) continue;
      checked++;
      if (solarTermStartingOn(jd) !== SOLAR_TERMS[idx])
        bad.push(`${SOLAR_TERMS[idx]} ${d}/${m}/${y}`);
    }
    expect(checked).toBeGreaterThan(4700);
    expect(bad).toEqual([]);
  });
});
