import { describe, expect, it } from "vitest";
import { DEFAULT_LUNAR_PREF } from "./lunar";
import { planUpcoming, type PlanInput } from "./upcoming-plan";

const gio = {
  id: "e1",
  title: "Giỗ ông nội",
  kind: "memorial",
  calendar: "lunar" as const,
  day: 10,
  month: 3,
  year: 2018,
  recurrence: "yearly" as const,
};
const rule = (daysBefore: number, channels: ("push" | "email")[] = ["push"]) => ({
  ruleId: `r${daysBefore}`,
  daysBefore,
  timeOfDay: "07:00",
  channels,
  event: gio,
  sound: null,
});
const base: PlanInput = {
  rules: [rule(3), rule(0)],
  lunar: DEFAULT_LUNAR_PREF,
  sound: "chieng",
  timezone: "Asia/Ho_Chi_Minh",
  locale: "vi",
  now: new Date("2026-12-23T08:00:00Z"),
  days: 370,
  limit: 200,
};

describe("lời nhắc sắp tới cho app", () => {
  it("giỗ âm 10/3 năm 2027 (16/04): nhắc trước 3 ngày và đúng ngày, 07:00 giờ VN", () => {
    const r = planUpcoming(base);
    expect(r.map((x) => x.at)).toEqual(["2027-04-13T00:00:00.000Z", "2027-04-16T00:00:00.000Z"]);
    expect(r[0].title).toBe("Giỗ ông nội, còn 3 ngày");
    expect(r[1].title).toBe("Giỗ ông nội, hôm nay");
    expect(r[1]).toMatchObject({ url: "/events/e1", sound: "chieng" });
  });
  it("bỏ lời nhắc đã qua, chỉ gửi email, hoặc đã chuẩn bị xong", () => {
    const now = new Date("2027-04-13T01:00:00Z");
    expect(planUpcoming({ ...base, now, days: 30 })).toHaveLength(1);
    expect(planUpcoming({ ...base, rules: [rule(0, ["email"])] })).toEqual([]);
    expect(planUpcoming({ ...base, done: new Set(["e1|2027-04-16"]) })).toEqual([]);
  });
  it("mùng 1 và Rằm khi bật; giới hạn số lượng, sớm nhất trước", () => {
    const lunar = { ...DEFAULT_LUNAR_PREF, enabled: true };
    const r = planUpcoming({ ...base, lunar, limit: 3 });
    // Mùng 1 tháng Chạp Bính Ngọ = 08/01/2027.
    expect(r[0].at).toBe("2027-01-07T23:00:00.000Z");
    expect(r[0].title).toContain("Mùng 1");
    expect(r).toHaveLength(3);
  });
});
