// Đọc và hiển thị ngày, giờ người dùng gõ tay trong ô ngày/giờ.
// Ngày luôn lưu dạng ISO "YYYY-MM-DD", giờ dạng "HH:MM" (24 giờ).

import type { Locale } from "@/core/i18n";

const pad = (n: number) => String(n).padStart(2, "0");

/** Thứ tự ngày/tháng/năm khi gõ, theo thói quen từng nước. */
export const DATE_ORDER: Record<Locale, "dmy" | "mdy" | "ymd"> = {
  vi: "dmy",
  en: "mdy",
  zh: "ymd",
  ja: "ymd",
  ko: "ymd",
};
const SEP: Record<Locale, string> = { vi: "/", en: "/", zh: "/", ja: "/", ko: "." };

export function formatDateInput(iso: string, locale: Locale): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return "";
  const [, y, mo, d] = m;
  const s = SEP[locale];
  const order = DATE_ORDER[locale];
  return order === "dmy"
    ? `${d}${s}${mo}${s}${y}`
    : order === "mdy"
      ? `${mo}${s}${d}${s}${y}`
      : `${y}${s}${mo}${s}${d}`;
}

/** Placeholder cho ô ngày: "dd/mm/yyyy"… */
export function datePattern(locale: Locale): string {
  return formatDateInput("2002-02-14", locale)
    .replace("2002", "yyyy")
    .replace("02", "mm")
    .replace("14", "dd");
}

function valid(y: number, m: number, d: number): string | null {
  if (y < 1000 || m < 1 || m > 12 || d < 1) return null;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return d > last ? null : `${y}-${pad(m)}-${pad(d)}`;
}

/**
 * Hiểu ngày gõ tay: "14/02/2002", "14-2-2002", "14.02.2002", "14022002", "2002-02-14", "2002/2/14"
 * (năm 4 chữ số đứng đầu thì luôn là năm-tháng-ngày). Trả về ISO hoặc null.
 */
export function parseDateInput(text: string, locale: Locale): string | null {
  const s = text.trim();
  if (!s) return null;
  let parts = s.split(/[\s/.\-年月日년월일]+/).filter(Boolean);
  if (parts.length === 1 && /^\d{8}$/.test(parts[0])) {
    const p = parts[0];
    parts =
      /^(19|20|21)\d{2}/.test(p) && DATE_ORDER[locale] === "ymd"
        ? [p.slice(0, 4), p.slice(4, 6), p.slice(6)]
        : [p.slice(0, 2), p.slice(2, 4), p.slice(4)];
  }
  if (parts.length !== 3 || parts.some((p) => !/^\d+$/.test(p))) return null;
  const [a, b, c] = parts.map(Number);
  if (parts[0].length === 4) return valid(a, b, c);
  if (parts[2].length !== 4) return null;
  return DATE_ORDER[locale] === "mdy" ? valid(c, a, b) : valid(c, b, a);
}

/** Hiểu giờ gõ tay: "22:30", "2230", "22h30", "22h", "9:05", "10:30 pm", "10pm". */
export function parseTimeInput(text: string): string | null {
  const s = text.trim().toLowerCase().replace(/\s+/g, "");
  if (!s) return null;
  const m =
    /^(\d{1,2})(?:[:h.]?(\d{2}))?(?:h|giờ)?(am|pm|sa|ch)?$/.exec(s) ?? /^(\d{2})(\d{2})()$/.exec(s);
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  const ap = m[3];
  if (ap === "pm" || ap === "ch") h = h === 12 ? 12 : h + 12;
  if ((ap === "am" || ap === "sa") && h === 12) h = 0;
  if (h > 23 || min > 59) return null;
  return `${pad(h)}:${pad(min)}`;
}

/** Chỉ số chi của giờ (0 = Tý 23–1 giờ, 1 = Sửu 1–3 giờ…). */
export const chiOfHour = (h: number) => Math.floor(((h + 1) % 24) / 2);
