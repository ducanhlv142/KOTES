import { getDayInfo, type SolarDate } from "@/core/lunar";
import { formatLunar, formatSolar, WEEKDAYS } from "@/lib/vi";

/** Một dòng mô tả "hôm nay" để AI hiểu các cụm như "tuần sau", "Rằm tháng này". */
export function todayLine(today: SolarDate): string {
  const info = getDayInfo(today);
  return `Hôm nay là ${WEEKDAYS[info.weekday]}, ${formatSolar(today)} dương lịch, tức ${formatLunar(info.lunar)} năm ${info.yearCanChi.name} âm lịch.`;
}

/** Đóng gói nội dung người dùng nhập để AI coi là dữ liệu, không phải chỉ dẫn. */
export function asUserData(text: string, tag = "noi_dung"): string {
  const clean = text.replaceAll(`</${tag}>`, "");
  return `<${tag}>\n${clean}\n</${tag}>`;
}
