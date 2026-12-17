import { z } from "zod";
import { MAX_YEAR, MIN_YEAR, daysInSolarMonth, leapMonthOfYear, lunarMonthLength } from "../lunar";
import { SOUND_IDS } from "../sounds";

export const EVENT_KINDS = [
  "memorial",
  "birthday",
  "wedding",
  "anniversary",
  "holiday",
  "other",
] as const;
export const CHANNELS = ["push", "email", "telegram"] as const;

export type EventKind = (typeof EVENT_KINDS)[number];
export type Channel = (typeof CHANNELS)[number];

/** Nhắc trước tối đa một năm. */
export const MAX_DAYS_BEFORE = 365;

export const reminderRuleSchema = z.object({
  daysBefore: z.number().int().min(0).max(MAX_DAYS_BEFORE),
  timeOfDay: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Giờ nhắc dạng HH:MM")
    .default("07:00"),
  channels: z.array(z.enum(CHANNELS)).min(1).max(3).default(["push"]),
  enabled: z.boolean().default(true),
});

export type ReminderRuleInput = z.infer<typeof reminderRuleSchema>;

/** Nhắc mặc định khi tạo sự kiện không chỉ định: trước 3 ngày, trước 1 ngày, đúng ngày — 07:00, push. */
export const DEFAULT_REMINDERS: ReminderRuleInput[] = [3, 1, 0].map((daysBefore) => ({
  daysBefore,
  timeOfDay: "07:00",
  channels: ["push"],
  enabled: true,
}));

const nullableText = (max: number) => z.string().trim().max(max).nullable().optional();

export const eventInputSchema = z
  .object({
    title: z.string().trim().min(1, "Cần tiêu đề").max(200),
    kind: z.enum(EVENT_KINDS),
    calendar: z.enum(["solar", "lunar"]),
    day: z.number().int().min(1).max(31),
    month: z.number().int().min(1).max(12),
    year: z.number().int().min(MIN_YEAR).max(MAX_YEAR).nullable().optional(),
    isLeapMonth: z.boolean().default(false),
    recurrence: z.enum(["yearly", "monthly", "once"]).default("yearly"),
    leapMonthPolicy: z.enum(["regular_month", "leap_month", "both"]).default("regular_month"),
    day30Policy: z.enum(["use_29", "use_1_next"]).default("use_29"),
    feb29Policy: z.enum(["feb28", "mar1"]).default("feb28"),
    note: nullableText(2000),
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, "Màu dạng #RRGGBB")
      .nullable()
      .optional(),
    icon: nullableText(40),
    priority: z.number().int().min(0).max(3).default(0),
    familyId: z.string().min(1).nullable().optional(),
    personId: z.string().min(1).nullable().optional(),
    reminders: z.array(reminderRuleSchema).max(10).optional(),
    /** Âm thanh riêng của sự kiện trên app điện thoại; null = theo cài đặt chung. */
    sound: z.enum(SOUND_IDS).nullable().optional(),
  })
  .superRefine((e, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });

    const keys = (e.reminders ?? []).map((r) => `${r.daysBefore}@${r.timeOfDay}`);
    if (new Set(keys).size !== keys.length) issue("reminders", "Có hai lời nhắc trùng ngày và giờ");

    if (e.recurrence === "once" && e.year == null) issue("year", "Sự kiện một lần cần có năm");

    if (e.calendar === "solar") {
      if (e.isLeapMonth) issue("isLeapMonth", "Tháng nhuận chỉ áp dụng cho lịch âm");
      // Không có năm: cho phép 29/02 (lặp hằng năm theo feb29Policy).
      const max = daysInSolarMonth(e.year ?? 2000, e.month);
      if (e.day > max)
        issue("day", `Tháng ${e.month}${e.year ? `/${e.year}` : ""} chỉ có ${max} ngày`);
      return;
    }

    if (e.day > 30) issue("day", "Ngày âm lịch tối đa là 30");
    if (e.recurrence === "monthly" && e.isLeapMonth) {
      issue("isLeapMonth", "Sự kiện hằng tháng không gắn với tháng nhuận");
    }
    if (e.year == null) {
      if (e.isLeapMonth && e.recurrence === "once")
        issue("year", "Cần năm để xác định tháng nhuận");
      return;
    }
    if (e.isLeapMonth && leapMonthOfYear(e.year) !== e.month) {
      const leap = leapMonthOfYear(e.year);
      issue(
        "isLeapMonth",
        leap
          ? `Năm ${e.year} nhuận tháng ${leap}, không phải tháng ${e.month}`
          : `Năm ${e.year} không có tháng nhuận`,
      );
      return;
    }
    const len = lunarMonthLength(e.year, e.month, e.isLeapMonth);
    if (len !== null && e.day > len) {
      issue(
        "day",
        `Tháng ${e.month}${e.isLeapMonth ? " nhuận" : ""} năm ${e.year} âm lịch chỉ có ${len} ngày`,
      );
    }
  });

export type EventInput = z.infer<typeof eventInputSchema>;

/** Body PATCH: object bất kỳ, sẽ gộp với bản ghi hiện có rồi validate lại toàn bộ bằng eventInputSchema. */
export const eventPatchSchema = z.record(z.string(), z.unknown());
