import { z } from "zod";
import { isValidSolarDate, MAX_YEAR, MIN_YEAR, type SolarDate } from "@/core/lunar";
import { fromIso } from "@/core/recurrence";
import type { Field } from "./types";
import { getPlace, type Place } from "./places";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày dạng YYYY-MM-DD")
  .refine((s) => {
    const d = fromIso(s);
    return isValidSolarDate(d) && d.year >= MIN_YEAR && d.year <= MAX_YEAR;
  }, `Ngày không hợp lệ (năm ${MIN_YEAR}–${MAX_YEAR})`);

/** Zod schema sinh từ khai báo field của từng hệ thống. */
export function inputSchema(fields: Field[]) {
  const shape: Record<string, z.ZodType> = {};
  for (const f of fields) {
    let s: z.ZodType;
    switch (f.type) {
      case "date":
        s = isoDate;
        break;
      case "time":
        s = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Giờ dạng HH:MM");
        break;
      case "gender":
        s = z.enum(["male", "female"]);
        break;
      case "text":
        s = z
          .string()
          .trim()
          .min(1, `Cần ${f.label.toLowerCase()}`)
          .max(f.maxLength ?? 300);
        break;
      case "select":
        s = z.enum(f.options.map((o) => o.value) as [string, ...string[]]).default(f.default);
        break;
      case "place":
        s = z.string().refine((v) => Boolean(getPlace(v)), "Chọn nơi sinh trong danh sách");
        break;
      case "image":
        s = z.string().min(1);
        break;
    }
    const required = f.type === "select" || ("required" in f && f.required);
    shape[f.name] = required ? s : s.optional().or(z.literal("").transform(() => undefined));
  }
  return z.object(shape);
}

export const getDate = (input: Record<string, unknown>, name: string): SolarDate | null =>
  typeof input[name] === "string" && input[name] ? fromIso(input[name] as string) : null;

export function getTime(
  input: Record<string, unknown>,
  name: string,
): { hour: number; minute: number } | null {
  const v = input[name];
  if (typeof v !== "string" || !v) return null;
  const [hour, minute] = v.split(":").map(Number);
  return { hour, minute };
}

export const getText = (input: Record<string, unknown>, name: string): string =>
  typeof input[name] === "string" ? (input[name] as string) : "";

export const getPlaceField = (input: Record<string, unknown>, name: string): Place | undefined =>
  getPlace(input[name]);
