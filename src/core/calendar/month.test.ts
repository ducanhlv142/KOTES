import { describe, expect, it } from "vitest";
import { monthGrid, shiftMonth } from "./month";

describe("monthGrid", () => {
  it("tháng 12/2026 bắt đầu từ thứ hai 30/11", () => {
    const weeks = monthGrid(2026, 12);
    expect(weeks[0][0].iso).toBe("2026-11-30");
    expect(weeks[0][1]).toMatchObject({ iso: "2026-12-01", inMonth: true, weekday: 2 });
    expect(weeks.at(-1)!.at(-1)!.weekday).toBe(0);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(weeks.flat().filter((c) => c.inMonth)).toHaveLength(31);
  });
  it("ô có ngày âm đúng (Tết 2026 = 17/02)", () => {
    const tet = monthGrid(2026, 2)
      .flat()
      .find((c) => c.iso === "2026-02-17")!;
    expect(tet.lunar).toMatchObject({ day: 1, month: 1, year: 2026 });
  });
  it("shiftMonth qua năm", () => {
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
  });
});
