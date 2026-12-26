// Kinh Dịch: gieo 3 đồng xu hoặc lập quẻ Mai Hoa theo thời điểm.

import { CHI, canChiYear, solarToLunar } from "@/core/lunar";
import { localDateTime } from "@/core/time/zone";
import {
  hexagramFromTrigrams,
  hexagramOf,
  PRE_HEAVEN,
  TRIGRAMS,
  type Hexagram,
} from "../data/iching";
import { getText } from "../fields";
import type { DivinationSystem, ReadingItem } from "../types";
import pack from "../../../../knowledge-packs/k05-chu-dich.json";
import type { Rng as RngT } from "../rng";

const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Gieo 6 lần, mỗi lần 3 đồng xu (sấp 3, ngửa 2): 6 lão âm, 7 thiếu dương, 8 thiếu âm, 9 lão dương. */
export function castCoins(rng: RngT): number[] {
  return Array.from({ length: 6 }, () =>
    [0, 0, 0].reduce((s) => s + (rng.next() < 0.5 ? 3 : 2), 0),
  );
}

export function fromCast(values: number[]) {
  const primary = hexagramOf(values.map((v) => (v === 7 || v === 9 ? 1 : 0)));
  const moving = values.flatMap((v, i) => (v === 6 || v === 9 ? [i + 1] : []));
  const changed = moving.length
    ? hexagramOf(values.map((v) => (v === 9 ? 0 : v === 6 ? 1 : v === 7 ? 1 : 0)))
    : null;
  return { primary, moving, changed };
}

/** Mai Hoa theo thời gian: (chi năm + tháng âm + ngày âm) mod 8 là quẻ trên, cộng thêm chi giờ là quẻ dưới, mod 6 là hào động. */
export function meiHua(lunar: { year: number; month: number; day: number }, hourChi: number) {
  const yearNum = CHI.indexOf(canChiYear(lunar.year).chi as (typeof CHI)[number]) + 1;
  const upperSum = yearNum + lunar.month + lunar.day;
  const lowerSum = upperSum + hourChi + 1;
  const upper = PRE_HEAVEN[mod(upperSum - 1, 8)];
  const lower = PRE_HEAVEN[mod(lowerSum - 1, 8)];
  const movingLine = mod(lowerSum - 1, 6) + 1;
  const primary = hexagramFromTrigrams(upper, lower);
  const changedLines = primary.lines.map((l, i) => (i + 1 === movingLine ? 1 - l : l));
  return { primary, moving: [movingLine], changed: hexagramOf(changedLines) };
}

const LINE_NAMES = ["Sơ", "Nhị", "Tam", "Tứ", "Ngũ", "Thượng"];

/** Quái từ, Đại Tượng, hào từ của quẻ số `n` (bản dịch Ngô Tất Tố). */
export const zhouYi = (n: number) => pack.tables.que[n - 1];

/** Tên hào theo sách: "Sơ cửu", "Lục nhị", "Thượng lục"… */
export function lineName(h: { lines: readonly number[] }, line: number): string {
  const kind = h.lines[line - 1] ? "Cửu" : "Lục";
  const at = LINE_NAMES[line - 1];
  return line === 1 || line === 6 ? `${at} ${kind.toLowerCase()}` : `${kind} ${at.toLowerCase()}`;
}

function lineItem(h: Hexagram, line: number, comment: boolean): ReadingItem {
  const t = zhouYi(h.number).hao[line - 1];
  return {
    label: lineName(h, line),
    value: t.nghia,
    note: [t.han, comment && t.chuHy ? `Chu Hy: ${t.chuHy}` : ""].filter(Boolean).join("\n"),
  };
}

function judgment(h: Hexagram): ReadingItem[] {
  const t = zhouYi(h.number);
  return [
    { label: "Quái từ", value: t.thoan.nghia, note: t.thoan.han },
    { label: "Đại Tượng", value: t.tuong.nghia, note: t.tuong.han },
  ];
}

function describe(h: Hexagram) {
  return `${h.number}. ${h.name} (${TRIGRAMS[h.upper].name} trên, ${TRIGRAMS[h.lower].name} dưới)`;
}

const OLD_WORDS: ReadingItem[] = [
  { label: "thửa", value: "của nó" },
  { label: "chưng", value: "ở, tại" },
  { label: "khá", value: "có thể" },
  { label: "chót", value: "cuối cùng" },
  { label: "trinh, chính bền", value: "ngay thẳng và giữ được lâu" },
  { label: "có thửa đi", value: "nên đi, nên làm" },
];

export const kinhDich: DivinationSystem = {
  id: "kinh-dich",
  name: "Kinh Dịch",
  nameEn: "I Ching",
  category: "casting",
  purposes: ["general", "work", "self"],
  origin: "Trung Hoa cổ",
  summary:
    "Gieo quẻ bằng ba đồng xu hoặc lập quẻ Mai Hoa theo thời điểm hỏi; có quẻ chủ, hào động và quẻ biến.",
  mode: "draw",
  fields: [
    {
      name: "method",
      type: "select",
      label: "Cách lập quẻ",
      options: [
        { value: "coins", label: "Gieo 3 đồng xu (6 lần)" },
        { value: "time", label: "Mai Hoa theo thời điểm hiện tại" },
      ],
      default: "coins",
    },
    { name: "question", type: "text", label: "Điều muốn hỏi (không bắt buộc)", maxLength: 300 },
  ],
  aiFocus:
    "Giải theo quẻ chủ (hiện trạng), hào động (điểm then chốt) và quẻ biến (xu hướng); lời khuyên hành xử, không phán điều tuyệt đối.",
  dataSource:
    "64 quẻ thứ tự Văn Vương; gieo xu: sấp 3, ngửa 2; Mai Hoa: số Tiên Thiên (Càn 1…Khôn 8), chi năm + tháng + ngày âm cho quẻ trên, cộng chi giờ cho quẻ dưới, chia 6 lấy hào động. Quái từ, hào từ theo bản dịch Ngô Tất Tố; lời bình Chu Hy; câu tóm tắt do KOTES biên soạn.",
  compute(input, { rng, now: instant, timeZone }) {
    let r: { primary: Hexagram; moving: number[]; changed: Hexagram | null };
    let note = "";
    if (getText(input, "method") === "time") {
      const now = localDateTime(instant, timeZone);
      const lunar = solarToLunar(now);
      const hourChi = Math.floor((now.hour + 1) / 2) % 12;
      r = meiHua(lunar, hourChi);
      note = `Lập lúc giờ ${CHI[hourChi]}, ngày ${lunar.day}/${lunar.month} âm.`;
    } else {
      const values = castCoins(rng);
      r = fromCast(values);
      note = `Các lần gieo (dưới lên): ${values.join(", ")}.`;
    }
    return {
      title: r.primary.name,
      summary: getText(input, "question") || undefined,
      cards: [
        {
          id: `iching-${r.primary.number}`,
          name: r.primary.name,
          position: "Quẻ chủ",
          keywords: r.primary.meaning,
        },
        ...(r.changed
          ? [
              {
                id: `iching-${r.changed.number}`,
                name: r.changed.name,
                position: "Quẻ biến",
                keywords: r.changed.meaning,
              },
            ]
          : []),
      ],
      sections: [
        {
          heading: "Quẻ",
          items: [
            { label: "Quẻ chủ", value: describe(r.primary), note: r.primary.meaning },
            {
              label: "Hào động",
              value: r.moving.length
                ? r.moving.map((m) => `hào ${LINE_NAMES[m - 1]} (${m})`).join(", ")
                : "Không có hào động",
            },
            ...(r.changed
              ? [{ label: "Quẻ biến", value: describe(r.changed), note: r.changed.meaning }]
              : []),
            { label: "Cách lập", value: note },
          ],
        },
        ...(r.moving.length
          ? [{ heading: "Hào động", items: r.moving.map((m) => lineItem(r.primary, m, true)) }]
          : []),
        { heading: `Lời quẻ ${r.primary.name}`, items: judgment(r.primary) },
        ...(r.changed
          ? [{ heading: `Lời quẻ biến ${r.changed.name}`, items: judgment(r.changed) }]
          : []),
        {
          heading: `Sáu hào quẻ ${r.primary.name}`,
          collapsed: true,
          items: [1, 2, 3, 4, 5, 6].map((m) => lineItem(r.primary, m, false)),
        },
        { heading: "Chữ cổ", collapsed: true, items: OLD_WORDS },
      ],
    };
  },
};
