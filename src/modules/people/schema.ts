import { z } from "zod";
import { MAX_YEAR, MIN_YEAR } from "@/core/lunar";
import { eventInputSchema } from "@/modules/events/schema";

const day = z.number().int().min(1).max(31).nullable().optional();
const month = z.number().int().min(1).max(12).nullable().optional();
const year = z.number().int().min(MIN_YEAR).max(MAX_YEAR).nullable().optional();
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
    deathCalendar: cal,
    deathDay: day,
    deathMonth: month,
    deathYear: year,
    deathIsLeap: z.boolean().default(false),
    fatherId: z.string().min(1).nullable().optional(),
    motherId: z.string().min(1).nullable().optional(),
    spouseId: z.string().min(1).nullable().optional(),
  })
  .superRefine((p, ctx) => {
    // Kiểm tra ngày bằng đúng luật của sự kiện (tháng nhuận, ngày 30, 29/02…).
    const check = (prefix: "birth" | "death", label: string) => {
      const d = p[`${prefix}Day`];
      const m = p[`${prefix}Month`];
      if (!d && !m) return;
      if (!d || !m) {
        ctx.addIssue({
          code: "custom",
          path: [`${prefix}Day`],
          message: `${label}: cần cả ngày và tháng`,
        });
        return;
      }
      const r = eventInputSchema.safeParse({
        title: "x",
        kind: "other",
        calendar: p[`${prefix}Calendar`] ?? (prefix === "death" ? "lunar" : "solar"),
        day: d,
        month: m,
        year: p[`${prefix}Year`],
        isLeapMonth: p[`${prefix}IsLeap`],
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
    if (p.fatherId && p.fatherId === p.motherId)
      ctx.addIssue({
        code: "custom",
        path: ["motherId"],
        message: "Cha và mẹ phải là hai người khác nhau",
      });
  });

export type PersonInput = z.infer<typeof personInputSchema>;
