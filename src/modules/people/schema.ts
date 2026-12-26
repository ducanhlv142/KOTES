import { z } from "zod";
import { MAX_YEAR, MIN_YEAR } from "@/core/lunar";
import { eventInputSchema } from "@/modules/events/schema";

const day = z.number().int().min(1).max(31).nullable().optional();
const month = z.number().int().min(1).max(12).nullable().optional();
// Cụ kỵ mất từ trước 1900 vẫn ghi được; chỉ phần đổi lịch âm dương mới cần từ MIN_YEAR.
const year = z.number().int().min(1000).max(MAX_YEAR).nullable().optional();
const cal = z.enum(["solar", "lunar"]).nullable().optional();

export const personInputSchema = z
  .object({
    fullName: z.string().trim().min(1, "Cần họ tên").max(120),
    nickname: z.string().trim().max(60).nullable().optional(),
    gender: z.enum(["male", "female", "other"]).nullable().optional(),
    familyId: z.string().min(1).nullable().optional(),
    birthCalendar: cal,
    birthDay: day,
    birthMonth: month,
    birthYear: year,
    birthIsLeap: z.boolean().default(false),
    /** Đã mất, kể cả khi chưa rõ ngày. */
    deceased: z.boolean().default(false),
    deathCalendar: cal,
    deathDay: day,
    deathMonth: month,
    deathYear: year,
    deathIsLeap: z.boolean().default(false),
    fatherId: z.string().min(1).nullable().optional(),
    motherId: z.string().min(1).nullable().optional(),
    spouseId: z.string().min(1).nullable().optional(),
    /** Con đã có sẵn trong gia phả. Không gửi thì giữ nguyên. */
    childIds: z.array(z.string().min(1)).max(100).optional(),
  })
  .superRefine((p, ctx) => {
    // Kiểm tra ngày bằng đúng luật của sự kiện (tháng nhuận, ngày 30, 29/02…).
    const check = (prefix: "birth" | "death", label: string) => {
      const d = p[`${prefix}Day`];
      const m = p[`${prefix}Month`];
      if (!d && !m) return;
      // Chỉ nhớ tháng thì được, chỉ có ngày thì nhiều khả năng là quên chọn tháng.
      if (!m) {
        ctx.addIssue({
          code: "custom",
          path: [`${prefix}Day`],
          message: `${label}: cần cả ngày và tháng`,
        });
        return;
      }
      const y = p[`${prefix}Year`];
      const known = Boolean(y && y >= MIN_YEAR);
      const r = eventInputSchema.safeParse({
        title: "x",
        kind: "other",
        calendar: p[`${prefix}Calendar`] ?? (prefix === "death" ? "lunar" : "solar"),
        day: d ?? 1,
        month: m,
        year: known ? y : null,
        isLeapMonth: (known || !y) && p[`${prefix}IsLeap`],
      });
      if (!r.success)
        ctx.addIssue({
          code: "custom",
          path: [`${prefix}Day`],
          message: `${label}: ${r.error.issues[0].message}`,
        });
    };
    check("birth", "Ngày sinh");
    check("death", "Ngày mất");
    if (p.birthYear && p.deathYear && p.deathYear < p.birthYear)
      ctx.addIssue({
        code: "custom",
        path: ["deathDay"],
        message: "Năm mất đang trước năm sinh",
      });
    if (p.fatherId && p.fatherId === p.motherId)
      ctx.addIssue({
        code: "custom",
        path: ["motherId"],
        message: "Cha và mẹ phải là hai người khác nhau",
      });
  })
  // Có ngày mất thì đương nhiên là đã mất.
  .transform((p) => ({
    ...p,
    deceased: p.deceased || Boolean(p.deathDay || p.deathMonth || p.deathYear),
  }));

export type PersonInput = z.infer<typeof personInputSchema>;
