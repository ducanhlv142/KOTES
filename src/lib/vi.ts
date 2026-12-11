// Cách gọi ngày tháng kiểu Việt. Dùng chung cho server và client.

import type { LunarDate, SolarDate } from "@/core/lunar";

export const WEEKDAYS = [
  "Chủ nhật",
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
];
/** Nhãn cột lịch tháng, bắt đầu từ thứ hai như lịch Việt. */
export const WEEKDAY_SHORT = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

const LUNAR_MONTHS = [
  "Giêng",
  "Hai",
  "Ba",
  "Tư",
  "Năm",
  "Sáu",
  "Bảy",
  "Tám",
  "Chín",
  "Mười",
  "Mười một",
  "Chạp",
];

export function lunarMonthName(month: number, isLeap = false): string {
  return `tháng ${LUNAR_MONTHS[month - 1]}${isLeap ? " nhuận" : ""}`;
}

/** Ngày âm kiểu nói: "mùng 3", "15", "30". */
export function lunarDayName(day: number): string {
  return day <= 10 ? `mùng ${day}` : String(day);
}

/** "12 tháng Ba", "mùng 10 tháng Sáu nhuận" */
export function formatLunar(l: LunarDate): string {
  return `${lunarDayName(l.day)} ${lunarMonthName(l.month, l.isLeap)}`;
}

/** Ngắn gọn cho ô lịch: "1/3", "15", "1/6n" */
export function lunarShort(l: LunarDate): string {
  return l.day === 1 ? `${l.day}/${l.month}${l.isLeap ? "n" : ""}` : String(l.day);
}

export function formatSolar(d: SolarDate, withYear = true): string {
  const dd = String(d.day).padStart(2, "0");
  const mm = String(d.month).padStart(2, "0");
  return withYear ? `${dd}/${mm}/${d.year}` : `${dd}/${mm}`;
}

export function solarMonthTitle(year: number, month: number): string {
  return `Tháng ${month}, ${year}`;
}

export function countdownText(days: number): string {
  if (days === 0) return "Hôm nay";
  if (days === 1) return "Ngày mai";
  if (days === 2) return "Ngày kia";
  if (days > 0) return `Còn ${days} ngày`;
  return `${-days} ngày trước`;
}

export const KIND_LABELS: Record<string, string> = {
  memorial: "Ngày giỗ",
  birthday: "Sinh nhật",
  wedding: "Ngày cưới",
  anniversary: "Kỷ niệm",
  holiday: "Ngày lễ",
  other: "Khác",
};

export const RECURRENCE_LABELS: Record<string, string> = {
  yearly: "Hằng năm",
  monthly: "Hằng tháng",
  once: "Một lần",
};
