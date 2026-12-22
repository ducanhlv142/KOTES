import { describe, expect, it } from "vitest";
import { leapMonthOfYear, lunarMonthLength, lunarToSolar } from "../lunar";
import { holidaysBetween, HOLIDAYS } from "../holidays";
import { nextOccurrence, occurrencesBetween, toIso, type RecurringSpec } from "./index";

const s = (year: number, month: number, day: number) => ({ year, month, day });
const isoOf = (spec: RecurringSpec, from: string, to: string) =>
  occurrencesBetween(spec, parse(from), parse(to)).map((o) => o.iso);
const parse = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return s(y, m, d);
};

describe("lễ âm lịch hằng năm — đối chiếu ngày đã biết", () => {
  const lunarYearly = (month: number, day: number): RecurringSpec => ({
    calendar: "lunar",
    month,
    day,
    recurrence: "yearly",
  });
  it.each([
    ["Giỗ Tổ 2025", lunarYearly(3, 10), "2025-04-07"],
    ["Giỗ Tổ 2026", lunarYearly(3, 10), "2026-04-26"],
    ["Vu Lan 2025 (năm nhuận tháng 6)", lunarYearly(7, 15), "2025-09-06"],
    ["Trung Thu 2025", lunarYearly(8, 15), "2025-10-06"],
    ["Trung Thu 2026", lunarYearly(8, 15), "2026-09-25"],
    ["Tết 2027", lunarYearly(1, 1), "2027-02-06"],
  ])("%s", (_name, spec, expected) => {
    const y = Number(expected.slice(0, 4));
    expect(isoOf(spec, `${y}-01-01`, `${y}-12-31`)).toContain(expected);
  });
});

describe("giỗ: tháng nhuận", () => {
  // Mất ngày 10 tháng 6 nhuận năm 2017; 2025 cũng nhuận tháng 6, 2026 không nhuận.
  const base: RecurringSpec = {
    calendar: "lunar",
    day: 10,
    month: 6,
    year: 2017,
    isLeapMonth: true,
    recurrence: "yearly",
  };
  const regular2025 = toIso(lunarToSolar({ year: 2025, month: 6, day: 10, isLeap: false })!);
  const leap2025 = toIso(lunarToSolar({ year: 2025, month: 6, day: 10, isLeap: true })!);
  const regular2026 = toIso(lunarToSolar({ year: 2026, month: 6, day: 10, isLeap: false })!);

  it("tiền đề: 2017 và 2025 nhuận tháng 6, 2026 không nhuận", () => {
    expect(leapMonthOfYear(2017)).toBe(6);
    expect(leapMonthOfYear(2025)).toBe(6);
    expect(leapMonthOfYear(2026)).toBeNull();
  });

  it("regular_month (mặc định): cúng tháng thường", () => {
    const occ = occurrencesBetween(base, s(2025, 1, 1), s(2026, 12, 31));
    expect(occ.map((o) => o.iso)).toEqual([regular2025, regular2026]);
    expect(occ.map((o) => o.anniversary)).toEqual([8, 9]);
  });

  it("leap_month: năm có nhuận đúng tháng thì cúng tháng nhuận, không thì tháng thường", () => {
    const occ = occurrencesBetween(
      { ...base, leapMonthPolicy: "leap_month" },
      s(2025, 1, 1),
      s(2026, 12, 31),
    );
    expect(occ.map((o) => o.iso)).toEqual([leap2025, regular2026]);
    expect(occ[1].adjusted).toBe(true);
  });

  it("both: năm nhuận cúng cả hai", () => {
    expect(isoOf({ ...base, leapMonthPolicy: "both" }, "2025-01-01", "2025-12-31")).toEqual([
      regular2025,
      leap2025,
    ]);
  });

  it("không trả về ngày trước ngày mất", () => {
    const occ = occurrencesBetween(base, s(2017, 1, 1), s(2017, 12, 31));
    expect(occ).toHaveLength(1);
    expect(occ[0].anniversary).toBe(0);
    expect(occ[0].lunar).toMatchObject({ month: 6, day: 10, isLeap: true });
  });
});

describe("giỗ: ngày 30 âm rơi vào tháng thiếu", () => {
  // Tháng 12 âm năm 2025 có 29 ngày.
  const spec: RecurringSpec = { calendar: "lunar", day: 30, month: 12, recurrence: "yearly" };
  it("tiền đề", () => expect(lunarMonthLength(2025, 12)).toBe(29));
  it("use_29 → ngày 29", () => {
    const [o] = occurrencesBetween(
      { ...spec, day30Policy: "use_29" },
      s(2026, 1, 1),
      s(2026, 3, 1),
    );
    expect(o.lunar).toMatchObject({ year: 2025, month: 12, day: 29 });
    expect(o.adjusted).toBe(true);
  });
  it("use_1_next → mùng 1 tháng sau (Tết 2026)", () => {
    const [o] = occurrencesBetween(
      { ...spec, day30Policy: "use_1_next" },
      s(2026, 1, 1),
      s(2026, 3, 1),
    );
    expect(o.iso).toBe("2026-02-17");
  });
  it("tháng đủ thì giữ ngày 30", () => {
    expect(lunarMonthLength(2025, 1)).toBe(30);
    const [o] = occurrencesBetween({ ...spec, month: 1 }, s(2025, 1, 1), s(2025, 12, 31));
    expect(o.lunar.day).toBe(30);
    expect(o.adjusted).toBe(false);
  });
});

describe("dương lịch", () => {
  const feb29: RecurringSpec = {
    calendar: "solar",
    day: 29,
    month: 2,
    year: 1996,
    recurrence: "yearly",
  };
  it("29/02 năm không nhuận: feb28 / mar1", () => {
    expect(isoOf(feb29, "2025-01-01", "2025-12-31")).toEqual(["2025-02-28"]);
    expect(isoOf({ ...feb29, feb29Policy: "mar1" }, "2025-01-01", "2025-12-31")).toEqual([
      "2025-03-01",
    ]);
    expect(isoOf(feb29, "2028-01-01", "2028-12-31")).toEqual(["2028-02-29"]);
  });
  it("tròn N tuổi", () => {
    expect(occurrencesBetween(feb29, s(2026, 1, 1), s(2026, 12, 31))[0].anniversary).toBe(30);
  });
  it("hằng tháng ngày 31 → ngày cuối tháng", () => {
    expect(
      isoOf(
        { calendar: "solar", day: 31, month: 1, recurrence: "monthly" },
        "2026-01-01",
        "2026-04-30",
      ),
    ).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30"]);
  });
  it("một lần", () => {
    const once: RecurringSpec = {
      calendar: "solar",
      day: 20,
      month: 6,
      year: 2027,
      recurrence: "once",
    };
    expect(nextOccurrence(once, s(2026, 12, 11))?.iso).toBe("2027-06-20");
    expect(nextOccurrence(once, s(2027, 6, 21))).toBeNull();
  });
});

describe("âm lịch hằng tháng", () => {
  it("Rằm trong năm âm 2025 có 13 lần (nhuận tháng 6)", () => {
    const from = lunarToSolar({ year: 2025, month: 1, day: 1, isLeap: false })!;
    const to = lunarToSolar({ year: 2025, month: 12, day: 29, isLeap: false })!;
    const occ = occurrencesBetween(
      { calendar: "lunar", day: 15, month: 1, recurrence: "monthly" },
      from,
      to,
    );
    expect(occ).toHaveLength(13);
    expect(occ.every((o) => o.lunar.day === 15)).toBe(true);
    expect(occ.filter((o) => o.lunar.isLeap)).toHaveLength(1);
  });
});

describe("nextOccurrence", () => {
  it("vượt qua cuối năm", () => {
    const tet: RecurringSpec = { calendar: "lunar", day: 1, month: 1, recurrence: "yearly" };
    expect(nextOccurrence(tet, s(2026, 12, 11))?.iso).toBe("2027-02-06");
    expect(nextOccurrence(tet, s(2026, 2, 17))?.iso).toBe("2026-02-17");
  });
  it("mọi sự kiện hằng năm luôn có lần kế tiếp trong vòng ~13 tháng (1900–2099)", () => {
    const specs: RecurringSpec[] = [
      { calendar: "lunar", day: 30, month: 12, recurrence: "yearly" },
      {
        calendar: "lunar",
        day: 10,
        month: 4,
        isLeapMonth: true,
        recurrence: "yearly",
        leapMonthPolicy: "leap_month",
      },
      { calendar: "solar", day: 29, month: 2, recurrence: "yearly" },
    ];
    for (const spec of specs) {
      for (let y = 1901; y < 2100; y += 7) {
        const n = nextOccurrence(spec, s(y, 6, 1));
        expect(n, `${JSON.stringify(spec)} @ ${y}`).not.toBeNull();
        expect(n!.date.year - y).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe("ngày lễ", () => {
  it("dataset hợp lệ, key duy nhất", () => {
    expect(new Set(HOLIDAYS.map((h) => h.key)).size).toBe(HOLIDAYS.length);
  });
  it("Giao thừa = trước mùng 1 Tết một ngày (kể cả khi tháng Chạp thiếu)", () => {
    const occ = holidaysBetween(s(2026, 2, 1), s(2026, 2, 28)).filter(
      (h) => h.holiday.key === "giao-thua",
    );
    expect(occ.map((o) => o.iso)).toEqual(["2026-02-16"]);
    expect(occ[0].lunar).toMatchObject({ month: 12, day: 29 });
  });
  it("Mùng 1/Rằm không trùng với Tết, Rằm tháng Giêng, Vu Lan", () => {
    const list = holidaysBetween(s(2026, 2, 17), s(2026, 3, 3));
    const byIso = (iso: string) => list.filter((h) => h.iso === iso).map((h) => h.holiday.key);
    expect(byIso("2026-02-17")).toEqual(["tet-nguyen-dan"]);
    expect(byIso("2026-03-03")).toEqual(["ram-thang-gieng"]);
  });
  it("tôn trọng bật/tắt của người dùng", () => {
    const off = holidaysBetween(s(2026, 1, 1), s(2026, 12, 31), {
      "tet-duong-lich": false,
      valentine: true,
    });
    expect(off.some((h) => h.holiday.key === "tet-duong-lich")).toBe(false);
    expect(off.some((h) => h.holiday.key === "valentine")).toBe(true);
  });
  it("lễ nghỉ theo luật có đủ trong năm 2026", () => {
    const keys = new Set(
      holidaysBetween(s(2026, 1, 1), s(2026, 12, 31))
        .filter((h) => h.holiday.category === "public")
        .map((h) => `${h.holiday.key}@${h.iso}`),
    );
    expect(keys).toEqual(
      new Set([
        "tet-duong-lich@2026-01-01",
        "tet-nguyen-dan@2026-02-17",
        "gio-to-hung-vuong@2026-04-26",
        "giai-phong-mien-nam@2026-04-30",
        "quoc-te-lao-dong@2026-05-01",
        "quoc-khanh@2026-09-02",
      ]),
    );
  });
});

describe("ngày phổ biến", () => {
  it("Valentine bật sẵn; Ngày của Mẹ, của Cha tính theo Chủ nhật trong tháng", async () => {
    const { holidaysBetween, nthWeekdayJd } = await import("../holidays");
    const keys = (y: number) =>
      holidaysBetween({ year: y, month: 1, day: 1 }, { year: y, month: 12, day: 31 }).map(
        (h) => `${h.holiday.key}@${h.iso}`,
      );
    const y2026 = keys(2026);
    expect(y2026).toContain("valentine@2026-02-14");
    expect(y2026).toContain("ngay-cua-me@2026-05-10");
    expect(y2026).toContain("ngay-cua-cha@2026-06-21");
    expect(y2026).toContain("dem-giang-sinh@2026-12-24");
    expect(keys(2027)).toContain("ngay-cua-me@2027-05-09");
    expect(nthWeekdayJd(2026, 2, 5, 0)).toBeNull();
  });
});
