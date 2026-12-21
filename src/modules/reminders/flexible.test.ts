import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { jdToSolar, lunarToSolar, solarToJd } from "@/core/lunar";
import { SOUND_IDS, soundFile } from "@/core/sounds";
import { zonedToUtc } from "@/core/time/zone";
import { eventInputSchema } from "@/modules/events/schema";
import { expoSound } from "@/modules/notifications/channels";
import { dueLunarReminders, lunarDayTitle, lunarPrefSchema, lunarReminderMessage } from "./lunar";

const VN = "Asia/Ho_Chi_Minh";
const base = { title: "Giỗ", kind: "memorial", calendar: "lunar", day: 10, month: 3 } as const;
const rule = (daysBefore: number, timeOfDay = "07:00") => ({
  daysBefore,
  timeOfDay,
  channels: ["push"] as const,
  enabled: true,
});

describe("lời nhắc linh hoạt của sự kiện", () => {
  it("nhận nhắc trước bất kỳ số ngày nào đến 365, giờ riêng từng lời nhắc", () => {
    const r = eventInputSchema.safeParse({
      ...base,
      reminders: [rule(200, "20:30"), rule(10, "06:15"), rule(0)],
    });
    expect(r.success).toBe(true);
    expect(eventInputSchema.safeParse({ ...base, reminders: [rule(366)] }).success).toBe(false);
  });

  it("chặn hai lời nhắc trùng ngày và giờ, nhưng cho cùng ngày khác giờ", () => {
    expect(eventInputSchema.safeParse({ ...base, reminders: [rule(1), rule(1)] }).success).toBe(
      false,
    );
    expect(
      eventInputSchema.safeParse({ ...base, reminders: [rule(1, "07:00"), rule(1, "19:00")] })
        .success,
    ).toBe(true);
  });

  it("âm thanh riêng của sự kiện phải nằm trong danh mục", () => {
    expect(eventInputSchema.safeParse({ ...base, sound: "chuong_chua" }).success).toBe(true);
    expect(eventInputSchema.safeParse({ ...base, sound: null }).success).toBe(true);
    expect(eventInputSchema.safeParse({ ...base, sound: "nhac-xin" }).success).toBe(false);
  });
});

describe("âm thanh", () => {
  it("iOS đọc tên file, Android đọc kênh; giá trị lạ thì về mặc định", () => {
    expect(expoSound("chuong_chua")).toEqual({
      sound: "chuong_chua.wav",
      channelId: "reminders_chuong_chua",
    });
    expect(expoSound("default")).toEqual({ sound: "default", channelId: "reminders" });
    expect(expoSound(undefined)).toEqual({ sound: "default", channelId: "reminders" });
    expect(expoSound("xyz" as never)).toEqual({ sound: "default", channelId: "reminders" });
  });

  it("mỗi âm thanh có file ở app và web, và được khai báo cho expo-notifications", () => {
    const appJson = readFileSync(path.join(process.cwd(), "apps/mobile/app.json"), "utf8");
    for (const id of SOUND_IDS) {
      const file = soundFile(id);
      if (!file) continue;
      expect(file).toMatch(/^[a-z0-9_]+\.wav$/); // tên tài nguyên Android hợp lệ
      for (const dir of ["apps/mobile/assets/sounds", "public/sounds"])
        expect(existsSync(path.join(process.cwd(), dir, file)), `${dir}/${file}`).toBe(true);
      expect(appJson).toContain(`./assets/sounds/${file}`);
      // iOS giới hạn âm thanh thông báo 30 giây; file WAV 22,05 kHz 16-bit mono.
      const bytes = readFileSync(path.join(process.cwd(), "public/sounds", file)).length;
      expect(bytes / (22050 * 2)).toBeLessThan(30);
    }
  });
});

describe("nhắc mùng 1 và Rằm", () => {
  // Rằm tháng Mười một năm Bính Ngọ.
  const ram = lunarToSolar({ year: 2026, month: 11, day: 15, isLeap: false })!;
  const dayBefore = jdToSolar(solarToJd(ram) - 1);
  const pref = {
    userId: "u",
    timezone: VN,
    days: [15],
    daysBefore: [1, 0],
    timeOfDay: "06:00",
    channels: ["push" as const],
  };

  it("đến giờ thì nhắc trước 1 ngày, đúng ngày thì nhắc lần nữa; chưa đến giờ thì chưa nhắc", () => {
    const at = (d: typeof ram, hhmm: string) => zonedToUtc(d, hhmm, VN);
    expect(dueLunarReminders([pref], at(dayBefore, "05:59"))).toHaveLength(0);
    const eve = dueLunarReminders([pref], at(dayBefore, "06:05"));
    expect(eve).toHaveLength(1);
    expect(eve[0]).toMatchObject({ daysBefore: 1, lunar: { day: 15, month: 11 } });
    const onDay = dueLunarReminders([pref], at(ram, "06:01"));
    expect(onDay.map((d) => d.daysBefore)).toEqual([0]);
    expect(onDay[0].periodKey).not.toBe(eve[0].periodKey);
  });

  it("không nhắc ngày không chọn, không nhắc khi trễ quá 6 giờ", () => {
    expect(dueLunarReminders([{ ...pref, days: [1] }], zonedToUtc(ram, "06:01", VN))).toHaveLength(
      0,
    );
    expect(dueLunarReminders([pref], zonedToUtc(ram, "12:30", VN))).toHaveLength(0);
  });

  it("tên gọi và nội dung thông báo", () => {
    expect(lunarDayTitle({ year: 2026, month: 7, day: 15, isLeap: false })).toBe(
      "Rằm tháng Bảy (lễ Vu Lan)",
    );
    expect(lunarDayTitle({ year: 2026, month: 11, day: 1, isLeap: false })).toBe(
      "Mùng 1 tháng Mười một",
    );
    const msg = lunarReminderMessage(ram, { year: 2026, month: 11, day: 15, isLeap: false }, 1);
    expect(msg.title).toBe("Rằm tháng Mười một, ngày mai");
    expect(msg.body).toContain("15 tháng Mười một âm lịch");
    const en = lunarReminderMessage(
      ram,
      { year: 2026, month: 11, day: 15, isLeap: false },
      1,
      "en",
    );
    expect(en.title).toBe("Full moon of lunar month 11, tomorrow");
    expect(en.body).toContain("day 15 of lunar month 11");
    expect(lunarDayTitle({ year: 2026, month: 11, day: 15, isLeap: false }, "zh")).toBe(
      "农历冬月十五",
    );
    expect(lunarDayTitle({ year: 2026, month: 8, day: 15, isLeap: false }, "ko")).toBe(
      "추석 (음력 8월 15일)",
    );
    expect(
      lunarReminderMessage(ram, { year: 2026, month: 11, day: 15, isLeap: false }, 0, "ja").title,
    ).toBe("旧暦11月15日（満月）（今日）");
    expect(lunarDayTitle({ year: 2026, month: 8, day: 15, isLeap: false }, "en")).toBe(
      "Mid-Autumn Festival",
    );
  });

  it("cài đặt phải có ít nhất một ngày, một lần nhắc, một kênh", () => {
    const ok = {
      enabled: true,
      days: [1, 15],
      daysBefore: [0, 1],
      timeOfDay: "06:00",
      channels: ["push"],
      sound: null,
    };
    expect(lunarPrefSchema.safeParse(ok).success).toBe(true);
    expect(lunarPrefSchema.safeParse({ ...ok, days: [] }).success).toBe(false);
    expect(lunarPrefSchema.safeParse({ ...ok, days: [2] }).success).toBe(false);
    expect(lunarPrefSchema.safeParse({ ...ok, daysBefore: [1, 1] }).success).toBe(false);
    expect(lunarPrefSchema.safeParse({ ...ok, timeOfDay: "25:00" }).success).toBe(false);
  });
});
