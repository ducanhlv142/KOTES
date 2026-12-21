import { describe, expect, it } from "vitest";
import { localDateTime, zonedToUtc, zoneOffsetMs } from "@/core/time/zone";
import { daysUntil, dueReminders, nextRetryAt, type RuleInput } from "./schedule";
import { digestMessage, reminderMessage } from "@/modules/notifications/message";

const VN = "Asia/Ho_Chi_Minh";

describe("múi giờ", () => {
  it("07:00 giờ VN = 00:00 UTC", () => {
    expect(zonedToUtc({ year: 2026, month: 4, day: 23 }, "07:00", VN).toISOString()).toBe(
      "2026-04-23T00:00:00.000Z",
    );
  });
  it("đúng quanh đổi giờ mùa hè (New York)", () => {
    // 08/03/2026 là ngày đổi giờ ở Mỹ: 09:00 EDT = 13:00 UTC.
    expect(
      zonedToUtc({ year: 2026, month: 3, day: 8 }, "09:00", "America/New_York").toISOString(),
    ).toBe("2026-03-08T13:00:00.000Z");
    expect(
      zonedToUtc({ year: 2026, month: 1, day: 8 }, "09:00", "America/New_York").toISOString(),
    ).toBe("2026-01-08T14:00:00.000Z");
  });
  it("ngày địa phương", () => {
    const t = new Date("2026-12-10T18:30:00Z");
    expect(localDateTime(t, VN)).toMatchObject({
      year: 2026,
      month: 12,
      day: 11,
      hour: 1,
      minute: 30,
    });
    expect(zoneOffsetMs(t, VN)).toBe(7 * 3600_000);
  });
});

describe("dueReminders", () => {
  // Giỗ Tổ 2026 = 26/04 (10/3 âm). Nhắc trước 3 ngày lúc 07:00 → 23/04 07:00 VN = 23/04 00:00 UTC.
  const rule = (o: Partial<RuleInput> = {}): RuleInput => ({
    ruleId: "r1",
    daysBefore: 3,
    timeOfDay: "07:00",
    channels: ["push", "email"],
    event: {
      id: "e1",
      title: "Giỗ ông nội",
      kind: "memorial",
      calendar: "lunar",
      day: 10,
      month: 3,
      year: 2005,
      recurrence: "yearly",
    },
    recipients: [{ userId: "u1", timezone: VN }],
    ...o,
  });

  it("chưa tới giờ thì chưa nhắc", () => {
    expect(dueReminders([rule()], new Date("2026-04-22T23:59:00Z"))).toEqual([]);
  });

  it("đến giờ: mỗi kênh một lời nhắc, kèm lần xảy ra", () => {
    const due = dueReminders([rule()], new Date("2026-04-23T00:00:30Z"));
    expect(due.map((d) => d.channel)).toEqual(["push", "email"]);
    expect(due[0]).toMatchObject({ ruleId: "r1", userId: "u1", eventId: "e1" });
    expect(due[0].occurrence.iso).toBe("2026-04-26");
    expect(due[0].occurrence.anniversary).toBe(21);
  });

  it("vẫn nhắc nếu worker trễ trong khoảng cho phép, bỏ nếu quá trễ", () => {
    expect(dueReminders([rule()], new Date("2026-04-23T05:00:00Z"))).toHaveLength(2);
    expect(dueReminders([rule()], new Date("2026-04-23T07:00:00Z"))).toHaveLength(0);
  });

  it("mỗi người nhận theo múi giờ riêng", () => {
    const r = rule({
      channels: ["push"],
      recipients: [
        { userId: "vn", timezone: VN },
        { userId: "jp", timezone: "Asia/Tokyo" },
      ],
    });
    // 07:00 Tokyo = 22:00 UTC ngày 22; lúc đó ở VN mới 05:00 → chỉ người ở Nhật được nhắc.
    expect(dueReminders([r], new Date("2026-04-22T22:00:10Z")).map((d) => d.userId)).toEqual([
      "jp",
    ]);
  });

  it("nhắc đúng ngày (daysBefore = 0)", () => {
    const due = dueReminders(
      [rule({ daysBefore: 0, channels: ["push"] })],
      new Date("2026-04-26T00:00:10Z"),
    );
    expect(due).toHaveLength(1);
    expect(daysUntil(due[0].occurrence.iso, new Date("2026-04-26T00:00:10Z"), VN)).toBe(0);
  });
});

describe("thử lại", () => {
  it("lùi dần rồi bỏ cuộc", () => {
    const now = new Date("2026-01-01T00:00:00Z");
    expect(nextRetryAt(1, now)?.toISOString()).toBe("2026-01-01T00:01:00.000Z");
    expect(nextRetryAt(4, now)?.toISOString()).toBe("2026-01-01T02:00:00.000Z");
    expect(nextRetryAt(5, now)).toBeNull();
  });
});

describe("nội dung thông báo", () => {
  it("lời nhắc", () => {
    const m = reminderMessage({
      eventId: "e1",
      title: "Giỗ ông nội",
      kind: "memorial",
      date: { year: 2026, month: 4, day: 26 },
      lunar: { year: 2026, month: 3, day: 10, isLeap: false },
      anniversary: 21,
      daysUntil: 3,
    });
    expect(m.title).toBe("Giỗ ông nội, còn 3 ngày");
    expect(m.body).toBe("Chủ nhật, 26/04/2026 (mùng 10 tháng Ba âm lịch). Giỗ lần thứ 21.");
    expect(m.url).toBe("/events/e1");
  });
  it("lời nhắc tiếng Anh", () => {
    const m = reminderMessage({
      eventId: "e1",
      title: "Grandpa",
      kind: "memorial",
      date: { year: 2026, month: 4, day: 26 },
      lunar: { year: 2026, month: 3, day: 10, isLeap: false },
      anniversary: 21,
      daysUntil: 3,
      tasks: ["Buy flowers"],
      locale: "en",
    });
    expect(m.title).toBe("Grandpa, in 3 days");
    expect(m.body).toBe(
      "Sunday, Apr 26, 2026 (day 10 of lunar month 3). 21st death anniversary.\nYour tasks: Buy flowers.",
    );
    expect(m.actions?.snooze).toBe("Remind me in 1 hour");
    expect(m.lang).toBe("en");
  });
  it("lời nhắc tiếng Trung, Nhật, Hàn", () => {
    const base = {
      eventId: "e1",
      title: "X",
      kind: "memorial",
      date: { year: 2026, month: 4, day: 26 },
      lunar: { year: 2026, month: 3, day: 10, isLeap: false },
      anniversary: 21,
      daysUntil: 1,
    };
    const zh = reminderMessage({ ...base, locale: "zh", tasks: ["买花", "订餐"] });
    expect(zh.title).toBe("X，明天");
    expect(zh.body).toBe(
      "星期日，2026/04/26（农历三月初十）。第21周年忌。\n你的分工：买花；订餐。",
    );
    const ja = reminderMessage({ ...base, locale: "ja" });
    expect(ja.title).toBe("X（明日）");
    expect(ja.body).toMatch(/^日曜日、.+（旧暦3月10日）。.+。$/);
    expect(ja.actions?.done).toBe("準備完了");
    const ko = reminderMessage({ ...base, locale: "ko" });
    expect(ko.title).toBe("X, 내일");
    expect(ko.body.startsWith("일요일, ")).toBe(true);
    expect(ko.lang).toBe("ko");
  });
  it("bản tin rỗng thì không gửi", () => {
    expect(digestMessage("weekly", [], "2026-12-07")).toBeNull();
  });
});
