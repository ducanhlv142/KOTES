// Thần số học Pythagoras và Chaldean.

import { formatSolar } from "@/lib/vi";
import { getDate, getText } from "../fields";
import type { DivinationSystem } from "../types";

/** Bỏ dấu tiếng Việt, giữ chữ cái A–Z. */
export function latinLetters(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
}

const sumDigits = (n: number) =>
  String(n)
    .split("")
    .reduce((s, d) => s + Number(d), 0);

/** Rút gọn về 1–9, giữ số chủ đạo 11, 22, 33. */
export function reduce(n: number, keepMaster = true): number {
  while (n > 9 && !(keepMaster && (n === 11 || n === 22 || n === 33))) n = sumDigits(n);
  return n;
}

const PYTH = (ch: string) => ((ch.charCodeAt(0) - 65) % 9) + 1;
const VOWELS = new Set(["A", "E", "I", "O", "U"]);

export function lifePath(d: { year: number; month: number; day: number }): number {
  return reduce(reduce(d.day) + reduce(d.month) + reduce(sumDigits(d.year)));
}

export function nameNumbers(name: string) {
  const letters = latinLetters(name).split("");
  const total = (pred: (c: string) => boolean) =>
    reduce(letters.filter(pred).reduce((s, c) => s + PYTH(c), 0));
  return {
    expression: total(() => true),
    soul: total((c) => VOWELS.has(c)),
    personality: total((c) => !VOWELS.has(c)),
  };
}

const MEANING: Record<number, string> = {
  1: "Tiên phong, độc lập, thích tự mở đường.",
  2: "Tinh tế, hợp tác, giỏi lắng nghe và hòa giải.",
  3: "Sáng tạo, vui vẻ, giỏi diễn đạt.",
  4: "Kỷ luật, thực tế, xây nền móng vững.",
  5: "Tự do, ưa trải nghiệm, thích thay đổi.",
  6: "Chăm lo, trách nhiệm, hướng về gia đình.",
  7: "Trầm tư, thích tìm hiểu, sống nội tâm.",
  8: "Tham vọng, giỏi tổ chức, hướng tới thành tựu.",
  9: "Bao dung, lý tưởng, muốn giúp người.",
  11: "Số chủ đạo: trực giác mạnh, truyền cảm hứng.",
  22: "Số chủ đạo: biến ý tưởng lớn thành việc thật.",
  33: "Số chủ đạo: tận tâm chữa lành, nâng đỡ người khác.",
};

export const thanSoHoc: DivinationSystem = {
  id: "than-so-hoc",
  name: "Thần số học",
  nameEn: "Pythagorean numerology",
  category: "numerology",
  purposes: ["self", "work", "love"],
  origin: "Hy Lạp cổ (Pythagoras), phổ biến hiện đại",
  summary:
    "Số chủ đạo từ ngày sinh; số biểu đạt, linh hồn, nhân cách từ họ tên; năm cá nhân hiện tại.",
  mode: "compute",
  fields: [
    {
      name: "birthDate",
      type: "date",
      label: "Ngày sinh (dương lịch)",
      required: true,
      profile: "birthDate",
    },
    {
      name: "fullName",
      type: "text",
      label: "Họ tên đầy đủ",
      required: true,
      profile: "fullName",
      maxLength: 120,
    },
  ],
  dataSource:
    "Hệ Pythagoras: A=1…I=9 lặp lại; bỏ dấu tiếng Việt; nguyên âm A E I O U; số chủ đạo rút gọn ngày, tháng, năm riêng rồi cộng, giữ 11/22/33.",
  compute(input, ctx) {
    const d = getDate(input, "birthDate")!;
    const name = getText(input, "fullName");
    const lp = lifePath(d);
    const n = nameNumbers(name);
    const personalYear = reduce(
      reduce(d.day) + reduce(d.month) + reduce(sumDigits(ctx.today.year)),
      false,
    );
    const row = (label: string, v: number) => ({ label, value: String(v), note: MEANING[v] });
    return {
      title: `Số chủ đạo ${lp}`,
      summary: MEANING[lp],
      sections: [
        {
          heading: "Ngày sinh",
          items: [
            row("Số chủ đạo (đường đời)", lp),
            row("Số ngày sinh", reduce(d.day)),
            { label: "Ngày sinh", value: formatSolar(d) },
          ],
        },
        {
          heading: `Họ tên: ${latinLetters(name)}`,
          items: [
            row("Số biểu đạt", n.expression),
            row("Số linh hồn", n.soul),
            row("Số nhân cách", n.personality),
          ],
        },
        { heading: `Năm ${ctx.today.year}`, items: [row("Năm cá nhân", personalYear)] },
      ],
    };
  },
};

const CHALDEAN: Record<string, number> = {
  A: 1,
  I: 1,
  J: 1,
  Q: 1,
  Y: 1,
  B: 2,
  K: 2,
  R: 2,
  C: 3,
  G: 3,
  L: 3,
  S: 3,
  D: 4,
  M: 4,
  T: 4,
  E: 5,
  H: 5,
  N: 5,
  X: 5,
  U: 6,
  V: 6,
  W: 6,
  O: 7,
  Z: 7,
  F: 8,
  P: 8,
};

export function chaldeanNumber(name: string): { compound: number; single: number } {
  const compound = latinLetters(name)
    .split("")
    .reduce((s, c) => s + (CHALDEAN[c] ?? 0), 0);
  return { compound, single: reduce(compound, false) };
}

export const chaldean: DivinationSystem = {
  id: "chaldean",
  name: "Thần số Chaldean",
  nameEn: "Chaldean numerology",
  category: "numerology",
  purposes: ["self", "work"],
  origin: "Lưỡng Hà cổ (Babylon)",
  summary: "Giá trị rung động của tên gọi theo bảng Chaldean (1–8), kèm số ghép.",
  mode: "compute",
  fields: [
    {
      name: "fullName",
      type: "text",
      label: "Tên thường dùng",
      required: true,
      profile: "fullName",
      maxLength: 120,
    },
  ],
  dataSource: "Bảng Chaldean truyền thống (không dùng số 9 cho chữ cái); bỏ dấu tiếng Việt.",
  compute(input) {
    const name = getText(input, "fullName");
    const r = chaldeanNumber(name);
    return {
      title: `Tên mang số ${r.single}`,
      summary: MEANING[r.single],
      sections: [
        {
          heading: latinLetters(name),
          items: [
            { label: "Số ghép", value: String(r.compound) },
            { label: "Số đơn", value: String(r.single), note: MEANING[r.single] },
          ],
        },
      ],
    };
  },
};
