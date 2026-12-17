// Bát Trạch: cung phi theo năm sinh âm lịch và giới tính, tám hướng tốt xấu.
// Hướng được suy ra bằng phép "Bát biến du niên" (đổi từng hào của quẻ bản mệnh),
// rồi đặt quẻ vào phương vị Hậu Thiên. Bảng hướng trong gói tri thức K07 được test đối chiếu.

import { solarToLunar } from "@/core/lunar";
import { TRIGRAMS, type TrigramKey } from "../data/iching";
import { getDate, getText } from "../fields";
import type { DivinationSystem, Tone } from "../types";

/** Số quái (Lạc Thư) → quẻ. 5 không có quẻ: nam đổi về 2 (Khôn), nữ về 8 (Cấn). */
export const KUA_TRIGRAM: Record<number, TrigramKey> = {
  1: "Thủy",
  2: "Địa",
  3: "Lôi",
  4: "Phong",
  6: "Thiên",
  7: "Trạch",
  8: "Sơn",
  9: "Hỏa",
};

/** Phương vị Hậu Thiên của tám quẻ. */
export const LATER_HEAVEN: Record<TrigramKey, string> = {
  Thủy: "Bắc",
  Hỏa: "Nam",
  Lôi: "Đông",
  Trạch: "Tây",
  Thiên: "Tây Bắc",
  Địa: "Tây Nam",
  Sơn: "Đông Bắc",
  Phong: "Đông Nam",
};

export const DU_NIEN = [
  { name: "Sinh Khí", tone: "good", flip: 2 },
  { name: "Ngũ Quỷ", tone: "bad", flip: 1 },
  { name: "Diên Niên", tone: "good", flip: 0 },
  { name: "Lục Sát", tone: "bad", flip: 1 },
  { name: "Họa Hại", tone: "bad", flip: 2 },
  { name: "Thiên Y", tone: "good", flip: 1 },
  { name: "Tuyệt Mệnh", tone: "bad", flip: 0 },
  { name: "Phục Vị", tone: "good", flip: 1 },
] as const satisfies readonly { name: string; tone: Tone; flip: 0 | 1 | 2 }[];

const mod9 = (n: number) => {
  const r = ((n % 9) + 9) % 9;
  return r === 0 ? 9 : r;
};

/** Số quái theo năm âm lịch: nam (11 − năm mod 9), nữ (năm mod 9 + 4), quy về 1–9. */
export function kuaNumber(lunarYear: number, gender: "male" | "female"): number {
  const y = lunarYear % 9;
  const n = gender === "male" ? mod9(11 - y) : mod9(y + 4);
  if (n === 5) return gender === "male" ? 2 : 8;
  return n;
}

const trigramOfLines = (lines: number[]) =>
  (Object.keys(TRIGRAMS) as TrigramKey[]).find((k) =>
    TRIGRAMS[k].lines.every((v, i) => v === lines[i]),
  )!;

/** Tám hướng theo phép du niên: hào được đổi lần lượt trên, giữa, dưới, giữa, trên, giữa, dưới, giữa. */
export function eightMansions(kua: number) {
  const start = KUA_TRIGRAM[kua];
  const lines = [...TRIGRAMS[start].lines] as number[];
  return DU_NIEN.map((s) => {
    lines[s.flip] = 1 - lines[s.flip];
    const tri = trigramOfLines(lines);
    return {
      star: s.name,
      tone: s.tone as Tone,
      trigram: TRIGRAMS[tri].name,
      direction: LATER_HEAVEN[tri],
    };
  });
}

export const EAST_GROUP = new Set([1, 3, 4, 9]);

export const batTrach: DivinationSystem = {
  id: "bat-trach",
  name: "Cung phi Bát Trạch",
  nameEn: "Eight Mansions (Kua number)",
  category: "calendar",
  purposes: ["day", "general"],
  origin: "Trung Hoa, dùng rộng rãi ở Việt Nam khi chọn hướng nhà, bàn thờ",
  summary:
    "Cung phi theo năm sinh và giới tính, nhóm Đông tứ hay Tây tứ, bốn hướng tốt và bốn hướng xấu.",
  mode: "compute",
  fields: [
    {
      name: "birthDate",
      type: "date",
      label: "Ngày sinh (dương lịch)",
      required: true,
      profile: "birthDate",
    },
    { name: "gender", type: "gender", label: "Giới tính", required: true, profile: "gender" },
  ],
  aiFocus:
    "Giải thích đây là quan niệm phong thủy truyền thống, gợi ý cách bố trí nhẹ nhàng; không khuyên sửa nhà tốn kém hay hứa hẹn sức khỏe, tiền bạc.",
  dataSource:
    "Năm sinh lấy theo năm âm lịch (đổi ở Tết, không ở Lập Xuân như một số sách). Số quái: nam 11 − (năm mod 9), nữ (năm mod 9) + 4, quy về 1–9; số 5 nam về Khôn, nữ về Cấn. Tám hướng suy từ phép Bát biến du niên và phương vị Hậu Thiên.",
  compute(input) {
    const birth = getDate(input, "birthDate")!;
    const gender = (getText(input, "gender") as "male" | "female") || "male";
    const lunarYear = solarToLunar(birth).year;
    const kua = kuaNumber(lunarYear, gender);
    const palace = TRIGRAMS[KUA_TRIGRAM[kua]].name;
    const dirs = eightMansions(kua);
    return {
      title: `Cung ${palace}, ${EAST_GROUP.has(kua) ? "Đông tứ mệnh" : "Tây tứ mệnh"}`,
      summary: `Năm âm lịch ${lunarYear}, ${gender === "male" ? "nam" : "nữ"}: số quái ${kua}. Đây là quan niệm phong thủy dân gian, dùng để tham khảo.`,
      sections: [
        {
          heading: "Hướng tốt",
          items: dirs
            .filter((d) => d.tone === "good")
            .map((d) => ({ label: d.star, value: d.direction, tone: d.tone })),
        },
        {
          heading: "Hướng xấu",
          items: dirs
            .filter((d) => d.tone === "bad")
            .map((d) => ({ label: d.star, value: d.direction, tone: d.tone })),
        },
      ],
    };
  },
};
