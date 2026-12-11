// Định dạng xuất/nhập sự kiện (JSON đầy đủ, CSV gọn). Hàm thuần.

import { z } from "zod";
import { eventInputSchema, type EventInput } from "@/modules/events/schema";
import { parseCsv, toCsv } from "./csv";

export const CSV_COLUMNS = [
  "title",
  "kind",
  "calendar",
  "day",
  "month",
  "year",
  "isLeapMonth",
  "recurrence",
  "note",
] as const;

export interface ExportEvent extends EventInput {
  familyName?: string | null;
}

export function eventsToCsv(events: ExportEvent[]): string {
  return toCsv([
    [...CSV_COLUMNS],
    ...events.map((e) => [
      e.title,
      e.kind,
      e.calendar,
      e.day,
      e.month,
      e.year ?? "",
      e.isLeapMonth ? "1" : "",
      e.recurrence,
      e.note ?? "",
    ]),
  ]);
}

export interface ImportRow {
  line: number;
  input: EventInput | null;
  title: string;
  errors: string[];
}

const KIND_ALIASES: Record<string, string> = {
  giỗ: "memorial",
  "ngày giỗ": "memorial",
  "sinh nhật": "birthday",
  cưới: "wedding",
  "ngày cưới": "wedding",
  "kỷ niệm": "anniversary",
  khác: "other",
};
const CAL_ALIASES: Record<string, string> = {
  âm: "lunar",
  "âm lịch": "lunar",
  dương: "solar",
  "dương lịch": "solar",
};
const REC_ALIASES: Record<string, string> = {
  "hằng năm": "yearly",
  "hằng tháng": "monthly",
  "một lần": "once",
};

function validate(line: number, raw: Record<string, unknown>): ImportRow {
  const r = eventInputSchema.safeParse(raw);
  return {
    line,
    title: String(raw.title ?? ""),
    input: r.success ? r.data : null,
    errors: r.success
      ? []
      : r.error.issues.map((i) =>
          i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message,
        ),
  };
}

/** CSV: dòng đầu là tiêu đề cột (thứ tự tùy ý), chấp nhận cả từ tiếng Việt cho kind/calendar/recurrence. */
export function parseEventsCsv(text: string): ImportRow[] {
  const rows = parseCsv(text);
  if (rows.length < 2) return [];
  const header = rows[0].map((h) => h.trim());
  const idx = (k: string) => header.indexOf(k);
  if (idx("title") < 0 || idx("day") < 0 || idx("month") < 0) {
    return [{ line: 1, title: "", input: null, errors: ["Thiếu cột bắt buộc: title, day, month"] }];
  }
  return rows.slice(1).map((cells, n) => {
    const get = (k: string) => (idx(k) >= 0 ? (cells[idx(k)] ?? "").trim() : "");
    const lower = (k: string) => get(k).toLowerCase();
    const num = (k: string) => (get(k) ? Number(get(k)) : undefined);
    return validate(n + 2, {
      title: get("title"),
      kind: KIND_ALIASES[lower("kind")] ?? (lower("kind") || "other"),
      calendar: CAL_ALIASES[lower("calendar")] ?? (lower("calendar") || "lunar"),
      day: num("day"),
      month: num("month"),
      year: num("year") ?? null,
      isLeapMonth: ["1", "true", "x", "có", "nhuận"].includes(lower("isLeapMonth")),
      recurrence: REC_ALIASES[lower("recurrence")] ?? (lower("recurrence") || "yearly"),
      note: get("note") || null,
    });
  });
}

export const exportFileSchema = z.object({
  format: z.literal("kotes"),
  version: z.literal(1),
  events: z.array(z.record(z.string(), z.unknown())).max(5000),
});

export function parseEventsJson(text: string): ImportRow[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return [{ line: 0, title: "", input: null, errors: ["File không phải JSON hợp lệ"] }];
  }
  const f = exportFileSchema.safeParse(data);
  if (!f.success)
    return [
      {
        line: 0,
        title: "",
        input: null,
        errors: ["Không phải file xuất từ KOTES (format: kotes, version: 1)"],
      },
    ];
  // Bỏ liên kết nhóm/người khi nhập: dữ liệu vào phạm vi cá nhân của người nhập.
  return f.data.events.map((e, i) => validate(i + 1, { ...e, familyId: null, personId: null }));
}
