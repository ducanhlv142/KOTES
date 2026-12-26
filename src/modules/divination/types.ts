// Kiến trúc plugin Huyền học: mỗi hệ thống là một DivinationSystem độc lập.
// Phần "tính" (rút bài, gieo quẻ, lập lá số, tra bảng) luôn do code làm và có test; AI chỉ diễn giải.

import type { SolarDate } from "@/core/lunar";
import type { Rng } from "./rng";

export type Category =
  "calendar" | "astrology" | "cards" | "casting" | "numerology" | "image" | "dream";

export const CATEGORY_LABELS: Record<Category, string> = {
  calendar: "Ngày giờ & tuổi",
  astrology: "Chiêm tinh & lá số",
  cards: "Bài",
  casting: "Gieo quẻ & rút thẻ",
  numerology: "Thần số",
  image: "Xem qua ảnh",
  dream: "Giấc mơ",
};

export type Purpose = "love" | "work" | "day" | "self" | "general";
export const PURPOSE_LABELS: Record<Purpose, string> = {
  love: "Tình duyên",
  work: "Công việc",
  day: "Chọn ngày",
  self: "Hiểu bản thân",
  general: "Tổng quát",
};

export type Field =
  | { name: string; type: "date"; label: string; required?: boolean; profile?: "birthDate" }
  | { name: string; type: "time"; label: string; required?: boolean; profile?: "birthTime" }
  | { name: string; type: "gender"; label: string; required?: boolean; profile?: "gender" }
  | {
      name: string;
      type: "text";
      label: string;
      required?: boolean;
      placeholder?: string;
      maxLength?: number;
      profile?: "fullName";
    }
  | {
      name: string;
      type: "select";
      label: string;
      options: { value: string; label: string }[];
      default: string;
    }
  | { name: string; type: "place"; label: string; required?: boolean; profile?: "place" }
  | { name: string; type: "image"; label: string; required?: boolean };

export type Tone = "good" | "bad" | "neutral";

export interface ReadingItem {
  label?: string;
  value: string;
  note?: string;
  tone?: Tone;
}

export interface ReadingCard {
  /** id trong bộ bài/quẻ, dùng để vẽ hình */
  id: string;
  name: string;
  position?: string;
  reversed?: boolean;
  keywords: string;
}

export interface Reading {
  title: string;
  summary?: string;
  cards?: ReadingCard[];
  /** collapsed: phần tra thêm, gấp lại cho đỡ dài. */
  sections: { heading: string; items: ReadingItem[]; collapsed?: boolean }[];
}

export interface ComputeContext {
  rng: Rng;
  today: SolarDate;
  now: Date;
  timeZone: string;
}

export interface DivinationSystem {
  id: string;
  name: string;
  nameEn: string;
  category: Category;
  purposes: Purpose[];
  /** Vùng/văn hóa gốc */
  origin: string;
  summary: string;
  fields: Field[];
  /** draw: kết quả ngẫu nhiên (có seed); compute: tính theo dữ liệu nhập; ai: cần AI mới có kết quả */
  mode: "draw" | "compute" | "ai";
  compute(input: Record<string, unknown>, ctx: ComputeContext): Reading;
  /** Lời dặn thêm cho AI khi diễn giải hệ này */
  aiFocus?: string;
  /** Nguồn bảng tra / trường phái được chọn */
  dataSource: string;
}
