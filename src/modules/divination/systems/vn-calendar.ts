// Ngày giờ tốt xấu, tuổi & hạn, xem tuổi hợp — theo lịch Việt (UTC+7).

import {
  CAN,
  CHI,
  canChiDay,
  canChiYear,
  getDayInfo,
  solarToJd,
  solarToLunar,
  zodiac,
  type CanChi,
} from "@/core/lunar";
import { solarTermIndexAt } from "@/core/lunar/astronomy";
import { formatLunar, formatSolar, WEEKDAYS } from "@/lib/vi";
import { getDate, getText } from "../fields";
import type { DivinationSystem, ReadingItem } from "../types";

const mod = (n: number, m: number) => ((n % m) + m) % m;
const chiIndex = (chi: string) => CHI.indexOf(chi as (typeof CHI)[number]);
const canIndex = (can: string) => CAN.indexOf(can as (typeof CAN)[number]);

// ───── 12 thần hoàng đạo / hắc đạo ─────
export const TWELVE_GODS = [
  { name: "Thanh Long", good: true },
  { name: "Minh Đường", good: true },
  { name: "Thiên Hình", good: false },
  { name: "Chu Tước", good: false },
  { name: "Kim Quỹ", good: true },
  { name: "Thiên Đức (Bảo Quang)", good: true },
  { name: "Bạch Hổ", good: false },
  { name: "Ngọc Đường", good: true },
  { name: "Thiên Lao", good: false },
  { name: "Huyền Vũ", good: false },
  { name: "Tư Mệnh", good: true },
  { name: "Câu Trận", good: false },
] as const;

/** Vị trí khởi Thanh Long theo chi của tháng (cho ngày) hoặc chi của ngày (cho giờ). */
function thanhLongStart(chi: number): number {
  // Dần/Thân → Tý, Mão/Dậu → Dần, Thìn/Tuất → Thìn, Tỵ/Hợi → Ngọ, Ngọ/Tý → Thân, Mùi/Sửu → Tuất
  return mod(mod(chi - 2, 6) * 2, 12);
}

export function godOf(baseChi: number, targetChi: number) {
  return TWELVE_GODS[mod(targetChi - thanhLongStart(baseChi), 12)];
}

/** Chi của tháng theo tiết khí (tháng Dần bắt đầu từ Lập Xuân). */
export function solarMonthChi(jd: number): number {
  const idx = solarTermIndexAt(jd + 1);
  return mod(Math.floor((idx + 3) / 2) + 2, 12);
}

export const TRUC = [
  "Kiến",
  "Trừ",
  "Mãn",
  "Bình",
  "Định",
  "Chấp",
  "Phá",
  "Nguy",
  "Thành",
  "Thâu",
  "Khai",
  "Bế",
] as const;
const TRUC_GOOD = new Set(["Trừ", "Định", "Chấp", "Thành", "Khai"]);
const TRUC_BAD = new Set(["Phá", "Nguy", "Bế"]);

export function trucOf(jd: number): (typeof TRUC)[number] {
  return TRUC[mod(chiIndex(canChiDay(jd).chi) - solarMonthChi(jd), 12)];
}

export const HOURS = CHI.map((chi, i) => ({
  chi,
  range: `${String(mod(i * 2 - 1, 24)).padStart(2, "0")}h–${String(i * 2 + 1).padStart(2, "0")}h`,
}));

export function goodHours(dayChi: number) {
  return HOURS.map((h, i) => ({ ...h, god: godOf(dayChi, i) }));
}

// Lục Diệu (Tiểu Lục Nhâm) — giờ xuất hành Lý Thuần Phong
export const LUC_DIEU = [
  { name: "Đại An", tone: "good", text: "Mọi việc yên ổn, đi hướng nào cũng thuận." },
  { name: "Lưu Niên", tone: "bad", text: "Việc dây dưa, chậm trễ; nên kiên nhẫn." },
  { name: "Tốc Hỷ", tone: "good", text: "Tin vui đến nhanh, gặp gỡ thuận lợi." },
  { name: "Xích Khẩu", tone: "bad", text: "Dễ cãi vã, hiểu lầm; giữ lời nói." },
  { name: "Tiểu Cát", tone: "good", text: "Khá tốt, có người giúp, việc nhỏ dễ thành." },
  { name: "Không Vong", tone: "bad", text: "Dễ hụt hẫng, mất mát; tránh việc quan trọng." },
] as const;

export function lucDieu(lunarMonth: number, lunarDay: number, hourChi: number) {
  return LUC_DIEU[mod(lunarMonth - 1 + lunarDay - 1 + hourChi, 6)];
}

export const ngayTotXau: DivinationSystem = {
  id: "ngay-tot-xau",
  name: "Xem ngày giờ tốt xấu",
  nameEn: "Auspicious days & hours",
  category: "calendar",
  purposes: ["day", "general"],
  origin: "Việt Nam / Trung Hoa",
  summary:
    "Ngày hoàng đạo hay hắc đạo, trực, giờ hoàng đạo và giờ xuất hành Lý Thuần Phong của một ngày.",
  mode: "compute",
  fields: [{ name: "date", type: "date", label: "Ngày cần xem", required: true }],
  dataSource:
    "Thập nhị thần (Thanh Long…Câu Trận) khởi theo chi tháng/ngày; tháng tính theo tiết khí (Lập Xuân mở tháng Dần); 12 trực theo chi ngày so với chi tháng tiết; Lục Diệu theo tháng + ngày âm + giờ.",
  compute(input) {
    const d = getDate(input, "date")!;
    const jd = solarToJd(d);
    const info = getDayInfo(d);
    const dayChi = chiIndex(info.dayCanChi.chi);
    const dayGod = godOf(solarMonthChi(jd), dayChi);
    const truc = trucOf(jd);
    const hours = goodHours(dayChi);
    return {
      title: `${WEEKDAYS[info.weekday]}, ${formatSolar(d)}`,
      summary: `${formatLunar(info.lunar)} âm lịch, ngày ${info.dayCanChi.name}. Ngày ${dayGod.good ? "hoàng đạo" : "hắc đạo"} (${dayGod.name}), trực ${truc}.`,
      sections: [
        {
          heading: "Ngày",
          items: [
            {
              label: "Thần trực nhật",
              value: `${dayGod.name}: ngày ${dayGod.good ? "hoàng đạo" : "hắc đạo"}`,
              tone: dayGod.good ? "good" : "bad",
            },
            {
              label: "Trực",
              value: truc,
              tone: TRUC_GOOD.has(truc) ? "good" : TRUC_BAD.has(truc) ? "bad" : "neutral",
              note: TRUC_GOOD.has(truc)
                ? "Trực tốt cho khởi sự"
                : TRUC_BAD.has(truc)
                  ? "Trực xấu, tránh việc lớn"
                  : "Trực trung bình",
            },
            { label: "Tiết khí", value: info.solarTerm },
          ],
        },
        {
          heading: "Giờ hoàng đạo",
          items: hours
            .filter((h) => h.god.good)
            .map((h) => ({
              label: `Giờ ${h.chi}`,
              value: h.range,
              note: h.god.name,
              tone: "good" as const,
            })),
        },
        {
          heading: "Giờ xuất hành (Lý Thuần Phong)",
          items: HOURS.map((h, i) => {
            const l = lucDieu(info.lunar.month, info.lunar.day, i);
            return { label: `${h.chi} ${h.range}`, value: l.name, note: l.text, tone: l.tone };
          }),
        },
      ],
    };
  },
};

// ───── Tuổi, mệnh, hạn ─────
const NAP_AM = [
  "Hải Trung Kim",
  "Lư Trung Hỏa",
  "Đại Lâm Mộc",
  "Lộ Bàng Thổ",
  "Kiếm Phong Kim",
  "Sơn Đầu Hỏa",
  "Giản Hạ Thủy",
  "Thành Đầu Thổ",
  "Bạch Lạp Kim",
  "Dương Liễu Mộc",
  "Tuyền Trung Thủy",
  "Ốc Thượng Thổ",
  "Tích Lịch Hỏa",
  "Tùng Bách Mộc",
  "Trường Lưu Thủy",
  "Sa Trung Kim",
  "Sơn Hạ Hỏa",
  "Bình Địa Mộc",
  "Bích Thượng Thổ",
  "Kim Bạch Kim",
  "Phú Đăng Hỏa",
  "Thiên Hà Thủy",
  "Đại Trạch Thổ",
  "Thoa Xuyến Kim",
  "Tang Đố Mộc",
  "Đại Khê Thủy",
  "Sa Trung Thổ",
  "Thiên Thượng Hỏa",
  "Thạch Lựu Mộc",
  "Đại Hải Thủy",
];

/** Vị trí 0..59 trong hoa giáp (Giáp Tý = 0). */
export function sexagenary(cc: CanChi): number {
  const c = canIndex(cc.can);
  const z = chiIndex(cc.chi);
  return mod(6 * c - 5 * z, 60);
}

export function napAm(cc: CanChi): { name: string; element: Element } {
  const name = NAP_AM[Math.floor(sexagenary(cc) / 2)];
  return { name, element: name.split(" ").at(-1) as Element };
}

export type Element = "Kim" | "Mộc" | "Thủy" | "Hỏa" | "Thổ";
const GENERATES: Record<Element, Element> = {
  Mộc: "Hỏa",
  Hỏa: "Thổ",
  Thổ: "Kim",
  Kim: "Thủy",
  Thủy: "Mộc",
};
const CONTROLS: Record<Element, Element> = {
  Mộc: "Thổ",
  Thổ: "Thủy",
  Thủy: "Hỏa",
  Hỏa: "Kim",
  Kim: "Mộc",
};

export function elementRelation(
  a: Element,
  b: Element,
): { text: string; tone: "good" | "bad" | "neutral" } {
  if (a === b) return { text: `cùng hành ${a} (bình hòa)`, tone: "neutral" };
  if (GENERATES[a] === b) return { text: `${a} sinh ${b} (tương sinh)`, tone: "good" };
  if (GENERATES[b] === a) return { text: `${b} sinh ${a} (tương sinh)`, tone: "good" };
  if (CONTROLS[a] === b) return { text: `${a} khắc ${b} (tương khắc)`, tone: "bad" };
  return { text: `${b} khắc ${a} (tương khắc)`, tone: "bad" };
}

export const SAO_NAM = [
  "La Hầu",
  "Thổ Tú",
  "Thủy Diệu",
  "Thái Bạch",
  "Thái Dương",
  "Vân Hớn",
  "Kế Đô",
  "Thái Âm",
  "Mộc Đức",
];
export const SAO_NU = [
  "Kế Đô",
  "Vân Hớn",
  "Mộc Đức",
  "Thái Âm",
  "Thổ Tú",
  "La Hầu",
  "Thái Dương",
  "Thái Bạch",
  "Thủy Diệu",
];
const SAO_TONE: Record<string, "good" | "bad" | "neutral"> = {
  "La Hầu": "bad",
  "Kế Đô": "bad",
  "Thái Bạch": "bad",
  "Thái Dương": "good",
  "Thái Âm": "good",
  "Mộc Đức": "good",
  "Thổ Tú": "neutral",
  "Thủy Diệu": "neutral",
  "Vân Hớn": "neutral",
};

/** Sao chiếu mệnh theo tuổi mụ (Cửu Diệu): nam 10 tuổi khởi La Hầu, nữ 10 tuổi khởi Kế Đô. */
export function saoHan(tuoiMu: number, gender: "male" | "female") {
  const list = gender === "male" ? SAO_NAM : SAO_NU;
  const name = list[mod(tuoiMu - 10, 9)];
  return { name, tone: SAO_TONE[name] };
}

const TAM_TAI: Record<number, number[]> = {};
for (const [group, years] of [
  [
    [8, 0, 4],
    [2, 3, 4],
  ], // Thân Tý Thìn → Dần Mão Thìn
  [
    [2, 6, 10],
    [8, 9, 10],
  ], // Dần Ngọ Tuất → Thân Dậu Tuất
  [
    [5, 9, 1],
    [11, 0, 1],
  ], // Tỵ Dậu Sửu → Hợi Tý Sửu
  [
    [11, 3, 7],
    [5, 6, 7],
  ], // Hợi Mão Mùi → Tỵ Ngọ Mùi
] as const)
  for (const g of group) TAM_TAI[g] = [...years];

export const tamTaiYears = (birthChi: number) => TAM_TAI[birthChi];

/** Kim Lâu: tuổi mụ chia 9 dư 1, 3, 6, 8. */
export function kimLau(tuoiMu: number): string | null {
  return (
    { 1: "Kim Lâu Thân", 3: "Kim Lâu Thê", 6: "Kim Lâu Tử", 8: "Kim Lâu Lục Súc" }[
      mod(tuoiMu, 9)
    ] ?? null
  );
}

const HOANG_OC = [
  "Nhất Cát",
  "Nhì Nghi",
  "Tam Địa Sát",
  "Tứ Tấn Tài",
  "Ngũ Thọ Tử",
  "Lục Hoang Ốc",
];
/** Hoang Ốc: 10 tuổi khởi Nhất Cát, mỗi chục tiến một cung, số lẻ đếm tiếp. */
export function hoangOc(tuoiMu: number) {
  const name = HOANG_OC[mod(Math.floor(tuoiMu / 10) - 1 + (tuoiMu % 10), 6)];
  return { name, good: ["Nhất Cát", "Nhì Nghi", "Tứ Tấn Tài"].includes(name) };
}

export const tuoiHan: DivinationSystem = {
  id: "tuoi-han",
  name: "Tuổi, mệnh và hạn năm",
  nameEn: "Age, element & yearly omens",
  category: "calendar",
  purposes: ["self", "general"],
  origin: "Việt Nam",
  summary:
    "Con giáp, mệnh ngũ hành nạp âm, sao chiếu mệnh, Tam Tai, Kim Lâu (cưới hỏi), Hoang Ốc (làm nhà) cho một năm.",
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
    {
      name: "year",
      type: "select",
      label: "Năm xem",
      options: [0, 1, 2].map((n) => ({
        value: String(n),
        label: n === 0 ? "Năm nay" : `${n} năm tới`,
      })),
      default: "0",
    },
  ],
  dataSource:
    "Năm sinh âm lịch tính từ ngày sinh dương; tuổi mụ = năm xem − năm sinh âm + 1. Nạp âm theo bảng 60 hoa giáp; Cửu Diệu theo bảng phổ biến (nam 10 tuổi La Hầu, nữ 10 tuổi Kế Đô); Tam Tai theo tam hợp; Kim Lâu tuổi mụ chia 9 dư 1/3/6/8; Hoang Ốc khởi Nhất Cát ở 10 tuổi.",
  compute(input, ctx) {
    const birth = solarToLunar(getDate(input, "birthDate")!);
    const gender = getText(input, "gender") as "male" | "female";
    const year = solarToLunar(ctx.today).year + Number(input.year ?? 0);
    const tuoi = year - birth.year + 1;
    const cc = canChiYear(birth.year);
    const menh = napAm(cc);
    const yearCc = canChiYear(year);
    const sao = saoHan(tuoi, gender);
    const tt = tamTaiYears(chiIndex(cc.chi));
    const tamTaiNow = tt.includes(chiIndex(yearCc.chi));
    const kl = kimLau(tuoi);
    const ho = hoangOc(tuoi);
    const items: ReadingItem[] = [
      { label: "Sao chiếu mệnh", value: sao.name, tone: sao.tone },
      {
        label: "Tam Tai",
        value: tamTaiNow ? `Năm ${yearCc.name} phạm Tam Tai` : "Không phạm",
        note: `Tuổi ${cc.chi} gặp Tam Tai các năm ${tt.map((i) => CHI[i]).join(", ")}`,
        tone: tamTaiNow ? "bad" : "good",
      },
      { label: "Kim Lâu (cưới hỏi)", value: kl ?? "Không phạm", tone: kl ? "bad" : "good" },
      { label: "Hoang Ốc (làm nhà)", value: ho.name, tone: ho.good ? "good" : "bad" },
    ];
    return {
      title: `Tuổi ${cc.name} (${zodiac(birth.year)}), năm ${yearCc.name} ${year}`,
      summary: `${tuoi} tuổi mụ. Mệnh ${menh.name} (hành ${menh.element}).`,
      sections: [
        {
          heading: "Bản mệnh",
          items: [
            { label: "Năm sinh âm", value: `${cc.name} ${birth.year}` },
            { label: "Con giáp", value: zodiac(birth.year) },
            { label: "Mệnh", value: `${menh.name} (${menh.element})` },
            {
              label: "Năm xem",
              value: `${yearCc.name}: mệnh ${napAm(yearCc).name}`,
              note: elementRelation(menh.element, napAm(yearCc).element).text,
            },
          ],
        },
        { heading: `Hạn năm ${year}`, items },
      ],
    };
  },
};

// ───── Xem tuổi hợp ─────
const LUC_HOP = [
  [0, 1],
  [2, 11],
  [3, 10],
  [4, 9],
  [5, 8],
  [6, 7],
];
const LUC_HAI = [
  [0, 7],
  [1, 6],
  [2, 5],
  [3, 4],
  [8, 11],
  [9, 10],
];
const CAN_HOP = [
  [0, 5],
  [1, 6],
  [2, 7],
  [3, 8],
  [4, 9],
];
const pairIn = (list: number[][], a: number, b: number) =>
  list.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

export function chiRelation(
  a: number,
  b: number,
): { text: string; tone: "good" | "bad" | "neutral"; score: number } {
  if (a === b) return { text: "cùng tuổi", tone: "neutral", score: 0 };
  if (mod(a - b, 4) === 0) return { text: "tam hợp", tone: "good", score: 2 };
  if (pairIn(LUC_HOP, a, b)) return { text: "lục hợp", tone: "good", score: 2 };
  if (mod(a - b, 12) === 6) return { text: "lục xung", tone: "bad", score: -2 };
  if (pairIn(LUC_HAI, a, b)) return { text: "lục hại", tone: "bad", score: -1 };
  return { text: "bình thường", tone: "neutral", score: 0 };
}

export const hopTuoi: DivinationSystem = {
  id: "hop-tuoi",
  name: "Xem tuổi hợp",
  nameEn: "Age compatibility",
  category: "calendar",
  purposes: ["love", "work"],
  origin: "Việt Nam / Trung Hoa",
  summary: "So mệnh ngũ hành, địa chi (tam hợp, lục hợp, xung, hại) và thiên can của hai người.",
  mode: "compute",
  fields: [
    {
      name: "a",
      type: "date",
      label: "Ngày sinh người thứ nhất",
      required: true,
      profile: "birthDate",
    },
    { name: "b", type: "date", label: "Ngày sinh người thứ hai", required: true },
    {
      name: "purpose",
      type: "select",
      label: "Xem cho",
      options: [
        { value: "love", label: "Vợ chồng, người yêu" },
        { value: "work", label: "Làm ăn, cộng sự" },
      ],
      default: "love",
    },
  ],
  dataSource:
    "Nạp âm 60 hoa giáp; tam hợp, lục hợp, lục xung, lục hại của 12 chi; ngũ hợp thiên can. Điểm tổng chỉ để tham khảo.",
  compute(input) {
    const people = (["a", "b"] as const).map((k) => {
      const l = solarToLunar(getDate(input, k)!);
      const cc = canChiYear(l.year);
      return { year: l.year, cc, menh: napAm(cc) };
    });
    const [p, q] = people;
    const el = elementRelation(p.menh.element, q.menh.element);
    const chi = chiRelation(chiIndex(p.cc.chi), chiIndex(q.cc.chi));
    const canHop = pairIn(CAN_HOP, canIndex(p.cc.can), canIndex(q.cc.can));
    const score =
      (el.tone === "good" ? 2 : el.tone === "bad" ? -2 : 0) + chi.score + (canHop ? 1 : 0);
    const verdict =
      score >= 3 ? "Rất hợp" : score >= 1 ? "Khá hợp" : score >= 0 ? "Bình thường" : "Cần dung hòa";
    return {
      title: `${p.cc.name} và ${q.cc.name}`,
      summary: `${verdict} (điểm ${score} trên thang −5 đến +5). Hợp tuổi chỉ là một góc nhìn; sự thấu hiểu quan trọng hơn.`,
      sections: [
        {
          heading: "Chi tiết",
          items: [
            {
              label: "Mệnh",
              value: `${p.menh.name} và ${q.menh.name}`,
              note: el.text,
              tone: el.tone,
            },
            { label: "Địa chi", value: `${p.cc.chi} và ${q.cc.chi}: ${chi.text}`, tone: chi.tone },
            {
              label: "Thiên can",
              value: `${p.cc.can} và ${q.cc.can}${canHop ? ": ngũ hợp" : ""}`,
              tone: canHop ? "good" : "neutral",
            },
          ],
        },
      ],
    };
  },
};
