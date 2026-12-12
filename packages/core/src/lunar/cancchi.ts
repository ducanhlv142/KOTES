import { jdToDate, solarTermIndexAt, VN_TZ } from "./astronomy";
import type { CanChi } from "./types";

export const CAN = [
  "Giáp",
  "Ất",
  "Bính",
  "Đinh",
  "Mậu",
  "Kỷ",
  "Canh",
  "Tân",
  "Nhâm",
  "Quý",
] as const;
export const CHI = [
  "Tý",
  "Sửu",
  "Dần",
  "Mão",
  "Thìn",
  "Tỵ",
  "Ngọ",
  "Mùi",
  "Thân",
  "Dậu",
  "Tuất",
  "Hợi",
] as const;
export const CON_GIAP = [
  "Chuột",
  "Trâu",
  "Hổ",
  "Mèo",
  "Rồng",
  "Rắn",
  "Ngựa",
  "Dê",
  "Khỉ",
  "Gà",
  "Chó",
  "Lợn",
] as const;

const mod = (n: number, m: number) => ((n % m) + m) % m;

function make(canIdx: number, chiIdx: number): CanChi {
  const can = CAN[mod(canIdx, 10)];
  const chi = CHI[mod(chiIdx, 12)];
  return { can, chi, name: `${can} ${chi}` };
}

/** Can Chi của năm âm lịch. */
export function canChiYear(lunarYear: number): CanChi {
  return make(lunarYear + 6, lunarYear + 8);
}

/** Can Chi của tháng âm (tháng Giêng = Dần). Tháng nhuận dùng cùng Can Chi với tháng trước. */
export function canChiMonth(lunarYear: number, lunarMonth: number): CanChi {
  return make(lunarYear * 12 + lunarMonth + 3, lunarMonth + 1);
}

/** Can Chi của ngày theo ngày Julian. */
export function canChiDay(jd: number): CanChi {
  return make(jd + 9, jd + 1);
}

/** Con giáp của năm âm. */
export function zodiac(lunarYear: number): string {
  return CON_GIAP[mod(lunarYear + 8, 12)];
}

/** 24 tiết khí; index 0 ứng với kinh độ 0° (Xuân phân). */
export const SOLAR_TERMS = [
  "Xuân phân",
  "Thanh minh",
  "Cốc vũ",
  "Lập hạ",
  "Tiểu mãn",
  "Mang chủng",
  "Hạ chí",
  "Tiểu thử",
  "Đại thử",
  "Lập thu",
  "Xử thử",
  "Bạch lộ",
  "Thu phân",
  "Hàn lộ",
  "Sương giáng",
  "Lập đông",
  "Tiểu tuyết",
  "Đại tuyết",
  "Đông chí",
  "Tiểu hàn",
  "Đại hàn",
  "Lập xuân",
  "Vũ thủy",
  "Kinh trập",
] as const;

/** Tiết khí có hiệu lực vào cuối ngày jd (theo giờ VN). */
export function currentSolarTerm(jd: number, tz = VN_TZ): string {
  return SOLAR_TERMS[solarTermIndexAt(jd + 1, tz)];
}

/** Tên tiết khí bắt đầu đúng ngày jd, hoặc null nếu hôm đó không phải ngày vào tiết. */
export function solarTermStartingOn(jd: number, tz = VN_TZ): string | null {
  // Chỉ số tại 0h đầu ngày kế tiếp khác 0h hôm nay ⇒ thời điểm vào tiết nằm trong ngày jd.
  const next = solarTermIndexAt(jd + 1, tz);
  return next !== solarTermIndexAt(jd, tz) ? SOLAR_TERMS[next] : null;
}

/** Ngày dương (y/m/d) của một ngày Julian — tiện cho test/hiển thị. */
export { jdToDate };
