// Tử Vi Đẩu Số — an lá số 12 cung theo phép an sao phổ biến ở Việt Nam.
// Phần này chỉ an sao (tính toán, có test); luận giải để AI gợi ý bằng lời mềm.

import mieuVuong from "../../../../knowledge-packs/k03-mieu-vuong.json";
import {
  CAN,
  CHI,
  canChiYear,
  solarToLunar,
  type CanChi,
  type LunarDate,
  type SolarDate,
} from "@/core/lunar";
import { addDays } from "@/core/recurrence";
import { getDate, getText, getTime } from "../fields";
import type { DivinationSystem, ReadingItem } from "../types";
import { napAm } from "./vn-calendar";

const mod = (n: number, m: number) => ((n % m) + m) % m;

export const PALACES = [
  "Mệnh",
  "Huynh Đệ",
  "Phu Thê",
  "Tử Tức",
  "Tài Bạch",
  "Tật Ách",
  "Thiên Di",
  "Nô Bộc",
  "Quan Lộc",
  "Điền Trạch",
  "Phúc Đức",
  "Phụ Mẫu",
] as const;

const CUC: Record<string, { n: number; name: string }> = {
  Thủy: { n: 2, name: "Thủy nhị cục" },
  Mộc: { n: 3, name: "Mộc tam cục" },
  Kim: { n: 4, name: "Kim tứ cục" },
  Thổ: { n: 5, name: "Thổ ngũ cục" },
  Hỏa: { n: 6, name: "Hỏa lục cục" },
};

/** Can của cung Dần theo can năm (Ngũ Hổ Độn). */
const DAN_CAN = [2, 4, 6, 8, 0]; // Giáp/Kỷ→Bính, Ất/Canh→Mậu, Bính/Tân→Canh, Đinh/Nhâm→Nhâm, Mậu/Quý→Giáp

export function palaceCan(yearCan: number, chi: number): number {
  return mod(DAN_CAN[yearCan % 5] + mod(chi - 2, 12), 10);
}

/** Vị trí Tử Vi theo số cục và ngày âm: lẻ lùi, chẵn tiến. */
export function tuViPosition(cuc: number, lunarDay: number): number {
  let x = 0;
  while ((lunarDay + x) % cuc !== 0) x++;
  const q = (lunarDay + x) / cuc;
  const base = 2 + (q - 1);
  return mod(x % 2 === 1 ? base - x : base + x, 12);
}

export const LOC_TON = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0]; // theo can năm Giáp..Quý
export const KHOI_VIET: [number, number][] = [
  [1, 7], // Giáp: Sửu, Mùi
  [0, 8], // Ất: Tý, Thân
  [11, 9], // Bính: Hợi, Dậu
  [11, 9], // Đinh
  [1, 7], // Mậu
  [0, 8], // Kỷ
  [6, 2], // Canh: Ngọ, Dần
  [6, 2], // Tân
  [3, 5], // Nhâm: Mão, Tỵ
  [3, 5], // Quý
];
export const TU_HOA: [string, string, string, string][] = [
  ["Liêm Trinh", "Phá Quân", "Vũ Khúc", "Thái Dương"],
  ["Thiên Cơ", "Thiên Lương", "Tử Vi", "Thái Âm"],
  ["Thiên Đồng", "Thiên Cơ", "Văn Xương", "Liêm Trinh"],
  ["Thái Âm", "Thiên Đồng", "Thiên Cơ", "Cự Môn"],
  ["Tham Lang", "Thái Âm", "Hữu Bật", "Thiên Cơ"],
  ["Vũ Khúc", "Tham Lang", "Thiên Lương", "Văn Khúc"],
  ["Thái Dương", "Vũ Khúc", "Thái Âm", "Thiên Đồng"],
  ["Cự Môn", "Thái Dương", "Văn Khúc", "Văn Xương"],
  ["Thiên Lương", "Tử Vi", "Tả Phù", "Vũ Khúc"],
  ["Phá Quân", "Cự Môn", "Thái Âm", "Tham Lang"],
];
/** Độ sáng của sao ở từng cung (chi 0 = Tý); bảng bảy bậc theo lối Trung Hoa. */
export const DO_SANG: Record<string, string[]> = mieuVuong.tables["do-sang"];
export const doSang = (star: string, chi: number) => DO_SANG[star]?.[chi] || null;
const withLight = (chi: number) => (star: string) => {
  const d = doSang(star, chi);
  return d ? `${star} (${d.toLowerCase()})` : star;
};

const HOA_NAMES = ["Hóa Lộc", "Hóa Quyền", "Hóa Khoa", "Hóa Kỵ"];
/** Triệt theo can năm (hai cung liền nhau). */
export const TRIET: [number, number][] = [
  [8, 9],
  [6, 7],
  [4, 5],
  [2, 3],
  [0, 1],
];

export const MAIN_STARS = [
  "Tử Vi",
  "Thiên Cơ",
  "Thái Dương",
  "Vũ Khúc",
  "Thiên Đồng",
  "Liêm Trinh",
  "Thiên Phủ",
  "Thái Âm",
  "Tham Lang",
  "Cự Môn",
  "Thiên Tướng",
  "Thiên Lương",
  "Thất Sát",
  "Phá Quân",
];

export const TRUONG_SINH = [
  "Tràng Sinh",
  "Mộc Dục",
  "Quan Đới",
  "Lâm Quan",
  "Đế Vượng",
  "Suy",
  "Bệnh",
  "Tử",
  "Mộ",
  "Tuyệt",
  "Thai",
  "Dưỡng",
] as const;
/** Cung khởi Tràng Sinh theo hành của cục. */
export const TRUONG_SINH_START: Record<string, number> = {
  Thủy: 8,
  Thổ: 8,
  Mộc: 11,
  Kim: 5,
  Hỏa: 2,
};

export const THAI_TUE = [
  "Thái Tuế",
  "Thiếu Dương",
  "Tang Môn",
  "Thiếu Âm",
  "Quan Phù",
  "Tử Phù",
  "Tuế Phá",
  "Long Đức",
  "Bạch Hổ",
  "Phúc Đức",
  "Điếu Khách",
  "Trực Phù",
] as const;

export const BAC_SI = [
  "Bác Sĩ",
  "Lực Sĩ",
  "Thanh Long",
  "Tiểu Hao",
  "Tướng Quân",
  "Tấu Thư",
  "Phi Liêm",
  "Hỷ Thần",
  "Bệnh Phù",
  "Đại Hao",
  "Phục Binh",
  "Quan Phủ",
] as const;

/** Nhóm tam hợp của chi năm: 0 Thân Tý Thìn, 1 Tỵ Dậu Sửu, 2 Dần Ngọ Tuất, 3 Hợi Mão Mùi. */
const group = (yz: number) => yz % 4;
/** Theo nhóm tam hợp: Thiên Mã, Đào Hoa, khởi Hỏa Tinh, khởi Linh Tinh, khởi tiểu vận. */
export const BY_GROUP = {
  thienMa: [2, 11, 8, 5],
  daoHoa: [9, 6, 3, 0],
  hoaStart: [2, 3, 1, 9],
  linhStart: [10, 10, 3, 10],
  tieuVanStart: [10, 7, 4, 1],
} as const;

export interface Chart {
  lunar: LunarDate;
  year: CanChi;
  hourChi: number;
  menh: number;
  than: number;
  cuc: { n: number; name: string; napAm: string };
  /** Theo chi 0..11: tên cung, can, các sao */
  palaces: {
    chi: number;
    can: number;
    name: string;
    main: string[];
    minor: string[];
    truongSinh: string;
    thaiTue: string;
    bacSi: string;
  }[];
  gender: "male" | "female";
  tuan: [number, number];
  triet: [number, number];
  /** Hướng đại vận: 1 thuận (theo chiều kim đồng hồ), -1 nghịch */
  direction: 1 | -1;
}

/**
 * An lá số. `hour` là giờ đồng hồ (0–23) ở Việt Nam; 23h thuộc giờ Tý của ngày hôm sau.
 * Tháng nhuận an như tháng thường (một trong các cách phổ biến).
 */
export function buildChart(birth: SolarDate, hour: number, gender: "male" | "female"): Chart {
  const day = hour === 23 ? addDays(birth, 1) : birth;
  const lunar = solarToLunar(day);
  const year = canChiYear(lunar.year);
  const yc = CAN.indexOf(year.can as (typeof CAN)[number]);
  const yz = CHI.indexOf(year.chi as (typeof CHI)[number]);
  const h = Math.floor((hour + 1) / 2) % 12;

  const monthPos = 2 + (lunar.month - 1);
  const menh = mod(monthPos - h, 12);
  const than = mod(monthPos + h, 12);

  const menhCan = palaceCan(yc, menh);
  const na = napAm({ can: CAN[menhCan], chi: CHI[menh], name: `${CAN[menhCan]} ${CHI[menh]}` });
  const cuc = { ...CUC[na.element], napAm: na.name };

  const palaces = Array.from({ length: 12 }, (_, chi) => ({
    chi,
    can: palaceCan(yc, chi),
    name: PALACES[mod(menh - chi, 12)],
    main: [] as string[],
    minor: [] as string[],
    truongSinh: "",
    thaiTue: "",
    bacSi: "",
  }));
  const put = (pos: number, star: string, main = false) =>
    (main ? palaces[mod(pos, 12)].main : palaces[mod(pos, 12)].minor).push(star);

  // 14 chính tinh
  const z = tuViPosition(cuc.n, lunar.day);
  [
    ["Tử Vi", 0],
    ["Thiên Cơ", -1],
    ["Thái Dương", -3],
    ["Vũ Khúc", -4],
    ["Thiên Đồng", -5],
    ["Liêm Trinh", -8],
  ].forEach(([s, d]) => put(z + (d as number), s as string, true));
  const f = mod(4 - z, 12);
  [
    ["Thiên Phủ", 0],
    ["Thái Âm", 1],
    ["Tham Lang", 2],
    ["Cự Môn", 3],
    ["Thiên Tướng", 4],
    ["Thiên Lương", 5],
    ["Thất Sát", 6],
    ["Phá Quân", 10],
  ].forEach(([s, d]) => put(f + (d as number), s as string, true));

  // Phụ tinh chính
  const lt = LOC_TON[yc];
  put(lt, "Lộc Tồn");
  put(lt + 1, "Kình Dương");
  put(lt - 1, "Đà La");
  put(KHOI_VIET[yc][0], "Thiên Khôi");
  put(KHOI_VIET[yc][1], "Thiên Việt");
  put(4 + (lunar.month - 1), "Tả Phù");
  put(10 - (lunar.month - 1), "Hữu Bật");
  put(10 - h, "Văn Xương");
  put(4 + h, "Văn Khúc");
  put(11 + h, "Địa Kiếp");
  put(11 - h, "Địa Không");

  // Tứ hóa gắn theo sao
  TU_HOA[yc].forEach((star, i) => {
    const p = palaces.find((x) => x.main.includes(star) || x.minor.includes(star));
    if (p) p.minor.push(HOA_NAMES[i]);
  });

  const tuanStart = mod(yz - yc + 10, 12);
  const yangYear = yc % 2 === 0;
  const direction = (yangYear === (gender === "male") ? 1 : -1) as 1 | -1;

  // Vòng Tràng Sinh theo cục; vòng Bác Sĩ theo Lộc Tồn (cùng chiều đại vận); vòng Thái Tuế theo chi năm.
  const ts = TRUONG_SINH_START[na.element];
  TRUONG_SINH.forEach((s, i) => (palaces[mod(ts + direction * i, 12)].truongSinh = s));
  BAC_SI.forEach((s, i) => (palaces[mod(lt + direction * i, 12)].bacSi = s));
  THAI_TUE.forEach((s, i) => (palaces[mod(yz + i, 12)].thaiTue = s));

  // Sao theo nhóm tam hợp và theo chi năm.
  const g = group(yz);
  put(BY_GROUP.thienMa[g], "Thiên Mã");
  put(BY_GROUP.daoHoa[g], "Đào Hoa");
  put(3 - yz, "Hồng Loan");
  put(3 - yz + 6, "Thiên Hỷ");
  // Hỏa Tinh, Linh Tinh (cách an phổ biến trong sách Việt): khởi giờ Tý ở cung theo nhóm,
  // dương nam âm nữ Hỏa thuận Linh nghịch; âm nam dương nữ ngược lại.
  put(BY_GROUP.hoaStart[g] + direction * h, "Hỏa Tinh");
  put(BY_GROUP.linhStart[g] - direction * h, "Linh Tinh");

  return {
    lunar,
    year,
    hourChi: h,
    menh,
    than,
    cuc,
    palaces,
    tuan: [tuanStart, mod(tuanStart + 1, 12)],
    triet: TRIET[yc % 5],
    direction,
    gender,
  };
}

/** Cung tiểu vận ở tuổi mụ `age`: khởi 1 tuổi theo nhóm tam hợp, nam thuận nữ nghịch. */
export function tieuVan(chart: Chart, age: number): number {
  const yz = CHI.indexOf(chart.year.chi as (typeof CHI)[number]);
  const start = BY_GROUP.tieuVanStart[group(yz)];
  return mod(start + (chart.gender === "male" ? 1 : -1) * (age - 1), 12);
}

/** Cung đại vận đang đi ở tuổi mụ `age`. */
export function currentDecade(chart: Chart, age: number): number | null {
  for (let i = 0; i < 12; i++) {
    const chi = mod(chart.menh + chart.direction * i, 12);
    const from = decadeStart(chart, chi);
    if (age >= from && age < from + 10) return chi;
  }
  return null;
}

/** Tuổi bắt đầu đại vận của mỗi cung (tuổi âm). */
export function decadeStart(chart: Chart, chi: number): number {
  const steps = mod((chi - chart.menh) * chart.direction, 12);
  return chart.cuc.n + steps * 10;
}

export const tuVi: DivinationSystem = {
  id: "tu-vi",
  name: "Tử Vi Đẩu Số",
  nameEn: "Zi Wei Dou Shu (Purple Star astrology)",
  category: "astrology",
  purposes: ["self", "work", "love"],
  origin: "Trung Hoa, rất phổ biến ở Việt Nam",
  summary:
    "Lá số 12 cung từ ngày giờ sinh âm lịch: cung Mệnh, Thân, cục, 14 chính tinh, phụ tinh, tứ hóa và đại vận.",
  mode: "compute",
  fields: [
    {
      name: "birthDate",
      type: "date",
      label: "Ngày sinh (dương lịch)",
      required: true,
      profile: "birthDate",
    },
    { name: "birthTime", type: "time", label: "Giờ sinh", required: true, profile: "birthTime" },
    { name: "gender", type: "gender", label: "Giới tính", required: true, profile: "gender" },
  ],
  aiFocus:
    "Nói về cung Mệnh, Thân và các chính tinh thủ Mệnh, Quan Lộc, Tài Bạch, Phu Thê bằng lời gợi mở về tính cách và xu hướng; không phán chắc chắn chuyện sống chết, bệnh tật hay tiền bạc.",
  dataSource:
    "Giờ Việt Nam; 23h tính sang ngày hôm sau. An Mệnh/Thân theo tháng và giờ, cục theo nạp âm cung Mệnh, Tử Vi theo cục và ngày (lẻ lùi chẵn tiến), Thiên Phủ đối xứng trục Dần–Thân. Khôi Việt, Tứ Hóa theo cách phổ biến ở sách Việt (Nhâm hóa Khoa Tả Phù, có sách dùng Thiên Phủ). Có vòng Tràng Sinh, Bác Sĩ, Thái Tuế, Hỏa Linh (cách sách Việt), Thiên Mã, Đào Hoa, Hồng Loan, Thiên Hỷ, tiểu vận. Độ sáng miếu, vượng, đắc, lợi, bình, bất, hãm theo bảng của iztro (lối Trung Hoa, sách Việt có chỗ khác). Chưa có các sao nhỏ khác; xem báo cáo bao phủ trong docs/knowledge. Tháng nhuận an như tháng thường.",
  compute(input, { today }) {
    const birth = getDate(input, "birthDate")!;
    const time = getTime(input, "birthTime") ?? { hour: 12, minute: 0 };
    const gender = (getText(input, "gender") as "male" | "female") ?? "male";
    const c = buildChart(birth, time.hour, gender);
    const order = Array.from({ length: 12 }, (_, i) => mod(c.menh - i, 12)); // Mệnh, Huynh Đệ, …
    const label = (chi: number) => `${CAN[c.palaces[chi].can]} ${CHI[chi]}`;
    const marks = (chi: number) =>
      [
        chi === c.than ? "Thân cư" : null,
        c.tuan.includes(chi) ? "Tuần" : null,
        c.triet.includes(chi) ? "Triệt" : null,
      ].filter(Boolean);

    const palaceItems: ReadingItem[] = order.map((chi) => {
      const p = c.palaces[chi];
      const extra = marks(chi);
      return {
        label: `${p.name} (${label(chi)})`,
        value: p.main.length ? p.main.map(withLight(chi)).join(", ") : "Vô chính diệu",
        note: [
          p.minor.map(withLight(chi)).join(", "),
          `${p.truongSinh}; ${p.bacSi}; ${p.thaiTue}`,
          extra.join(", "),
          `đại vận từ ${decadeStart(c, chi)} tuổi`,
        ]
          .filter(Boolean)
          .join("; "),
        tone: p.name === "Mệnh" ? "good" : "neutral",
      };
    });

    const menh = c.palaces[c.menh];
    const age = today.year - c.lunar.year + 1;
    const decade = currentDecade(c, age);
    const tv = tieuVan(c, age);
    return {
      title: `Mệnh ${label(c.menh)}, ${c.cuc.name}`,
      summary: `Năm ${c.year.name}, ${c.lunar.day}/${c.lunar.month}${c.lunar.isLeap ? " nhuận" : ""} âm lịch, giờ ${CHI[c.hourChi]}. Mệnh có ${menh.main.length ? menh.main.join(", ") : "vô chính diệu"}; Thân cư ${c.palaces[c.than].name}. Bản mệnh nạp âm cung Mệnh: ${c.cuc.napAm}.`,
      sections: [
        { heading: "Mười hai cung", items: palaceItems },
        {
          heading: "Thông tin chung",
          items: [
            {
              label: "Âm dương",
              value: `${CAN.indexOf(c.year.can as never) % 2 === 0 ? "Dương" : "Âm"} ${gender === "male" ? "nam" : "nữ"}`,
            },
            {
              label: "Đại vận",
              value: c.direction === 1 ? "Đi thuận" : "Đi nghịch",
              note: `Bắt đầu từ ${c.cuc.n} tuổi ở cung Mệnh`,
            },
            {
              label: `Năm ${today.year} (${age} tuổi mụ)`,
              value: `Đại vận ở ${decade === null ? "chưa tới" : c.palaces[decade].name}, tiểu vận ở ${c.palaces[tv].name}`,
            },
            { label: "Tuần", value: `${CHI[c.tuan[0]]}, ${CHI[c.tuan[1]]}` },
            { label: "Triệt", value: `${CHI[c.triet[0]]}, ${CHI[c.triet[1]]}` },
          ],
        },
      ],
    };
  },
};
