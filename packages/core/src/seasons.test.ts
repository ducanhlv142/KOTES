import { describe, expect, it } from "vitest";
import { nextSeason, seasonOn } from "./seasons";

const on = (y: number, m: number, d: number) => seasonOn({ year: y, month: m, day: d });

describe("mùa lễ", () => {
  it("Giáng sinh tháng 12, đếm ngược tới 25/12", () => {
    expect(on(2026, 12, 22)).toMatchObject({ id: "christmas", daysToPeak: 3 });
    expect(on(2026, 12, 25)?.daysToPeak).toBe(0);
    expect(on(2026, 11, 30)).toBeNull();
  });
  it("năm mới cuối tháng 12 đếm tới 1/1 năm sau", () => {
    expect(on(2026, 12, 30)).toMatchObject({
      id: "new-year",
      daysToPeak: 2,
      peak: { year: 2027, month: 1, day: 1 },
    });
  });
  it("Tết từ 23 tháng Chạp tới Rằm tháng Giêng, Tết quan trọng hơn Valentine", () => {
    // Tết Đinh Mùi 2027 rơi vào 6/2/2027; 23 tháng Chạp là 30/1/2027.
    expect(on(2027, 1, 30)).toMatchObject({ id: "tet", peak: { year: 2027, month: 2, day: 6 } });
    expect(on(2027, 2, 10)).toMatchObject({ id: "tet", daysToPeak: -4 });
    expect(on(2026, 2, 10)?.id).toBe("tet"); // Tết 2026 là 17/2
    expect(on(2028, 2, 10)?.id).toBe("valentine"); // Tết 2028 là 26/1, Rằm 9/2
  });
  it("Trung Thu, Vu Lan theo lịch âm", () => {
    expect(on(2026, 9, 25)).toMatchObject({ id: "trung-thu", daysToPeak: 0 });
    expect(on(2026, 8, 27)).toMatchObject({ id: "vu-lan", daysToPeak: 0 });
  });
  it("8/3, 20/10, Halloween", () => {
    expect(on(2026, 3, 8)?.id).toBe("women");
    expect(on(2026, 10, 19)?.id).toBe("women");
    expect(on(2026, 10, 30)?.id).toBe("halloween");
  });

  it("giữ một mùa: tìm được Valentine dù Tết 2027 trùng ngày", () => {
    const v = nextSeason("valentine", { year: 2026, month: 12, day: 22 });
    expect(v?.peak).toEqual({ year: 2027, month: 2, day: 14 });
    expect(v?.daysToPeak).toBe(54);
  });
});
