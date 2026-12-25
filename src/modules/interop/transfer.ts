// Định dạng xuất/nhập sự kiện (JSON đầy đủ, CSV gọn). Hàm thuần.

import { z } from "zod";
import { eventInputSchema, type EventInput } from "@/modules/events/schema";
import { fold } from "@/lib/fold";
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
  /** Đã có sự kiện trùng tên và ngày: bỏ chọn sẵn để nhập lại file không bị nhân đôi. */
  duplicate?: boolean;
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

/** Tên cột người dùng hay viết → tên cột chuẩn (so sau khi bỏ dấu, chữ thường). */
const COLUMN_ALIASES: Record<string, (typeof CSV_COLUMNS)[number]> = {
  ten: "title",
  "ten su kien": "title",
  "su kien": "title",
  loai: "kind",
  lich: "calendar",
  "am/duong": "calendar",
  ngay: "day",
  thang: "month",
  nam: "year",
  nhuan: "isLeapMonth",
  "thang nhuan": "isLeapMonth",
  lap: "recurrence",
  "lap lai": "recurrence",
  "ghi chu": "note",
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
  const header: string[] = rows[0].map((h) => {
    const name = fold(h);
    return COLUMN_ALIASES[name] ?? CSV_COLUMNS.find((c) => c.toLowerCase() === name) ?? name;
  });
  const idx = (k: string) => header.indexOf(k);
  // Cột "Ngày" có thể ghi gọn 16/11 hoặc 16/11/2010, khi đó không cần cột tháng.
  const dayCell = idx("day") >= 0 ? (rows[1][idx("day")] ?? "") : "";
  if (idx("title") < 0 || idx("day") < 0 || (idx("month") < 0 && !/\d\D\d/.test(dayCell))) {
    return [{ line: 1, title: "", input: null, errors: ["Thiếu cột bắt buộc: title, day, month"] }];
  }
  return rows.slice(1).map((cells, n) => {
    const get = (k: string) => (idx(k) >= 0 ? (cells[idx(k)] ?? "").trim() : "");
    const lower = (k: string) => get(k).toLowerCase();
    const [d, m, y] = get("day").split(/\s*[/.-]\s*/);
    const written: Record<string, string> = m ? { day: d, month: m, year: y ?? "" } : {};
    const num = (k: string) => {
      const v = written[k] || get(k);
      return v ? Number(v) : undefined;
    };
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

type Existing = { title: string; calendar: string; day: number; month: number };
/** Hai sự kiện coi là một: cùng tên (không kể hoa thường, dấu), cùng loại lịch, ngày, tháng. */
export const sameKey = (e: Existing) => [fold(e.title), e.calendar, e.day, e.month].join("|");

export function markDuplicates(rows: ImportRow[], existing: Existing[]): ImportRow[] {
  const seen = new Set(existing.map(sameKey));
  return rows.map((r) => {
    if (!r.input) return r;
    const key = sameKey(r.input);
    if (seen.has(key)) return { ...r, duplicate: true };
    seen.add(key);
    return r;
  });
}
