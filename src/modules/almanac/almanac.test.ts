import { describe, expect, it } from "vitest";
import { getDayInfo, solarToLunar } from "@/core/lunar";
import { addDays } from "@/core/recurrence";
import raw from "../../../knowledge/raw/lunar-javascript/day-yi-ji.json";
import { ACTIVITIES, almanacOn, clashYears, markOf, STARS, starOf } from "./day";
import { birthChi, findDays, judge, PURPOSES, yearNotes } from "./find";

const d = (year: number, month: number, day: number) => ({ year, month, day });
const zh = (ids: number[]) => ids.map((i) => ACTIVITIES[i].zh);
const START = d(2026, 1, 1);
const year = Array.from({ length: 730 }, (_, i) => almanacOn(addDays(START, i)));

describe("lịch vạn niên", () => {
  it("khớp thư viện gốc ở các ngày mẫu", () => {
    const a = almanacOn(d(2026, 12, 26));
    expect(a.star.zh).toBe("胃");
    expect(zh(a.should)).toEqual(
      "纳采,订盟,祭祀,祈福,求嗣,塑绘,解除,拆卸,修造,动土,竖柱,上梁,安门,置产,开池,掘井,纳畜,安床,栽种,造畜稠,破土,移柩,立碑".split(
        ",",
      ),
    );
    expect(zh(a.avoid)).toContain("嫁娶");
    const tet = almanacOn(d(2027, 2, 6));
    expect(tet.star.zh).toBe("氐");
    expect(zh(tet.should)).toContain("嫁娶");
    expect(almanacOn(d(2000, 1, 1)).allBad).toBe(true);
  });

  it("đủ 720 tổ hợp; bỏ hẳn các việc chữa bệnh", () => {
    expect(raw.yi.flat()).toHaveLength(720);
    expect(raw.ji.flat()).toHaveLength(720);
    for (const w of ["治病", "求医", "针灸", "探病"])
      expect(ACTIVITIES.some((a) => a.zh === w)).toBe(false);
    for (const a of ACTIVITIES) for (const v of Object.values(a)) expect(v.trim()).not.toBe("");
  });

  it("28 sao xoay vòng, 14 tốt 14 xấu", () => {
    expect(STARS.filter((s) => s.good)).toHaveLength(14);
    const { jd } = getDayInfo(START);
    expect(starOf(jd)).toBe(starOf(jd + 28));
  });

  it("một việc không vừa nên vừa tránh", () => {
    for (const a of year) for (const i of a.should) expect(a.avoid).not.toContain(i);
  });

  it("ngày kiêng dân gian đúng ngày âm", () => {
    for (const a of year) {
      const { day, month } = solarToLunar(a.solar);
      expect(a.taboos.includes("tamNuong")).toBe([3, 7, 13, 18, 22, 27].includes(day));
      expect(a.taboos.includes("nguyetKy")).toBe([5, 14, 23].includes(day));
      expect(a.taboos.includes("nguyetTan")).toBe(solarToLunar(addDays(a.solar, 1)).day === 1);
      if (month === 1 && day === 13) expect(a.taboos).toContain("duongCong");
    }
  });

  it("dấu trên lịch: có cả hai loại nhưng không phủ kín tháng", () => {
    const m = year.map(markOf);
    const share = (v: string | null) => m.filter((x) => x === v).length / m.length;
    expect(share("good")).toBeGreaterThan(0.2);
    expect(share("bad")).toBeLessThan(0.45);
    expect(share(null)).toBeGreaterThan(0.1);
  });

  it("tuổi xung", () => {
    // Ngày Tuất xung tuổi Thìn: 2012, 2000, 1988…
    const a = almanacOn(d(2026, 12, 26));
    expect(a.clash).toBe(4);
    expect(clashYears(a.clash, 2026)).toEqual([2012, 2000, 1988, 1976, 1964]);
  });
});

describe("tìm ngày đẹp", () => {
  it("việc nào cũng có ngày trong một năm, và ngày gợi ý không phạm điều loại", () => {
    for (const purpose of PURPOSES) {
      const r = findDays({ from: START, days: 365, purpose, who: [{ name: "A", chi: 0 }] });
      expect(r.length, purpose).toBeGreaterThan(3);
      for (const x of r) {
        expect(x.day.allBad).toBe(false);
        expect(x.day.clash).not.toBe(0);
        expect(x.reasons.length).toBeGreaterThan(1);
      }
      expect(r.map((x) => x.score)).toEqual(r.map((x) => x.score).sort((a, b) => b - a));
    }
  });
  it("ngày ghi kiêng việc đó thì loại; phạm Tam Nương thì điểm thấp hơn", () => {
    expect(judge(almanacOn(d(2026, 12, 26)), "wedding", [])).toBeNull();
    const ok = year.find((a) => !a.taboos.length && judge(a, "wedding", []))!;
    const with3 = judge({ ...ok, taboos: ["tamNuong"] }, "wedding", [])!;
    expect(with3.score).toBeLessThan(judge(ok, "wedding", [])!.score);
  });
  it("chỉ cuối tuần", () => {
    for (const x of findDays({
      from: START,
      days: 200,
      purpose: "moving",
      who: [],
      weekendOnly: true,
    }))
      expect([0, 6]).toContain(getDayInfo(x.solar).weekday);
  });
  it("sinh trước Tết tính tuổi năm cũ", () => {
    const b = { birthYear: 1996, birthMonth: 1, birthDay: 20, birthCalendar: "solar" };
    expect(birthChi(b)).toEqual({ chi: 11, year: 1995 });
    expect(birthChi({ ...b, birthMonth: 6 })).toEqual({ chi: 0, year: 1996 });
    expect(birthChi({ ...b, birthYear: null })).toBeNull();
  });
  it("Kim Lâu chỉ nhắc khi cưới hoặc làm nhà", () => {
    // 1997 tới 2026: 30 tuổi mụ, 30 chia 9 dư 3 là phạm Kim Lâu.
    const p = [{ name: "A", year: 1997, chi: 1 }];
    expect(yearNotes("wedding", p, 2026).map((n) => n.k)).toEqual(["kimLau"]);
    expect(yearNotes("travel", p, 2026)).toEqual([]);
  });
});
