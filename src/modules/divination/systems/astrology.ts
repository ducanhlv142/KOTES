// Chiêm tinh phương Tây, Bát tự (Tứ Trụ), Cửu Tinh, lịch Maya Tzolk'in, chiêm tinh Vệ Đà (cung Trăng, nakshatra).
// Vị trí thiên thể tính bằng astronomy-engine (MIT).

import * as Astro from "astronomy-engine";
import { CAN, CHI, canChiDay, canChiYear, solarToJd, type SolarDate } from "@/core/lunar";
import { addDays } from "@/core/recurrence";
import { zonedToUtc } from "@/core/time/zone";
import { formatSolar } from "@/lib/vi";
import { getDate, getPlaceField, getText, getTime } from "../fields";
import type { DivinationSystem, ReadingItem } from "../types";

const mod = (n: number, m: number) => ((n % m) + m) % m;

export const SIGNS = [
  ["Bạch Dương", "Aries", "Hỏa"],
  ["Kim Ngưu", "Taurus", "Đất"],
  ["Song Tử", "Gemini", "Khí"],
  ["Cự Giải", "Cancer", "Nước"],
  ["Sư Tử", "Leo", "Hỏa"],
  ["Xử Nữ", "Virgo", "Đất"],
  ["Thiên Bình", "Libra", "Khí"],
  ["Bọ Cạp", "Scorpio", "Nước"],
  ["Nhân Mã", "Sagittarius", "Hỏa"],
  ["Ma Kết", "Capricorn", "Đất"],
  ["Bảo Bình", "Aquarius", "Khí"],
  ["Song Ngư", "Pisces", "Nước"],
] as const;

export const signOf = (lon: number) => SIGNS[Math.floor(mod(lon, 360) / 30)];
const deg = (lon: number) => `${Math.floor(mod(lon, 30))}°`;

const BODIES: [Astro.Body, string][] = [
  [Astro.Body.Sun, "Mặt Trời"],
  [Astro.Body.Moon, "Mặt Trăng"],
  [Astro.Body.Mercury, "Sao Thủy"],
  [Astro.Body.Venus, "Sao Kim"],
  [Astro.Body.Mars, "Sao Hỏa"],
  [Astro.Body.Jupiter, "Sao Mộc"],
  [Astro.Body.Saturn, "Sao Thổ"],
  [Astro.Body.Uranus, "Sao Thiên Vương"],
  [Astro.Body.Neptune, "Sao Hải Vương"],
  [Astro.Body.Pluto, "Sao Diêm Vương"],
];

/** Kinh độ hoàng đạo (nhiệt đới, xuân phân của ngày) nhìn từ Trái Đất. */
export function eclipticLongitude(body: Astro.Body, at: Date): number {
  if (body === Astro.Body.Moon) return Astro.EclipticGeoMoon(at).lon;
  return Astro.Ecliptic(Astro.GeoVector(body, at, true)).elon;
}

/** Cung Mọc từ giờ sao địa phương và vĩ độ. */
export function ascendant(at: Date, lat: number, lon: number): number {
  const ramc = (Astro.SiderealTime(at) * 15 + lon) * (Math.PI / 180);
  const eps =
    (23.4392911 - 0.0130042 * ((at.getTime() - Date.UTC(2000, 0, 1, 12)) / 3.15576e12)) *
    (Math.PI / 180);
  const phi = lat * (Math.PI / 180);
  const asc = Math.atan2(
    Math.cos(ramc),
    -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps)),
  );
  return mod((asc * 180) / Math.PI, 360);
}

function birthInstant(input: Record<string, unknown>) {
  const date = getDate(input, "birthDate")!;
  const time = getTime(input, "birthTime");
  const place = getPlaceField(input, "place");
  const tz = place?.tz ?? "Asia/Ho_Chi_Minh";
  const hhmm = time
    ? `${String(time.hour).padStart(2, "0")}:${String(time.minute).padStart(2, "0")}`
    : "12:00";
  return { date, time, place, at: zonedToUtc(date, hhmm, tz) };
}

const birthFields = [
  { name: "birthDate", type: "date", label: "Ngày sinh", required: true, profile: "birthDate" },
  { name: "birthTime", type: "time", label: "Giờ sinh (nếu biết)", profile: "birthTime" },
  { name: "place", type: "place", label: "Nơi sinh", profile: "place" },
] as const;

export const chiemTinh: DivinationSystem = {
  id: "chiem-tinh",
  name: "Chiêm tinh (lá số phương Tây)",
  nameEn: "Western natal chart",
  category: "astrology",
  purposes: ["self", "love", "work"],
  origin: "Hy Lạp – La Mã, phương Tây hiện đại",
  summary: "Cung Mặt Trời, Mặt Trăng, các hành tinh và cung Mọc (cần giờ và nơi sinh).",
  mode: "compute",
  fields: [...birthFields],
  aiFocus:
    "Giải thích Mặt Trời (bản chất), Mặt Trăng (cảm xúc), cung Mọc (ấn tượng ban đầu) và vài hành tinh nổi bật; giọng gợi mở.",
  dataSource:
    "Hoàng đạo nhiệt đới; vị trí hành tinh bằng astronomy-engine (MIT); cung Mọc từ giờ sao địa phương. Không có giờ sinh thì tính lúc 12:00 và bỏ qua cung Mọc; Mặt Trăng có thể lệch cung khi sinh gần lúc chuyển cung.",
  compute(input) {
    const { date, time, place, at } = birthInstant(input);
    const planets: ReadingItem[] = BODIES.map(([b, name]) => {
      const lon = eclipticLongitude(b, at);
      const s = signOf(lon);
      return { label: name, value: `${s[0]} ${deg(lon)}`, note: s[1] };
    });
    const sun = signOf(eclipticLongitude(Astro.Body.Sun, at));
    const moon = signOf(eclipticLongitude(Astro.Body.Moon, at));
    const asc = time && place ? signOf(ascendant(at, place.lat, place.lon)) : null;
    const elements = BODIES.slice(0, 7).reduce<Record<string, number>>((acc, [b]) => {
      const e = signOf(eclipticLongitude(b, at))[2];
      acc[e] = (acc[e] ?? 0) + 1;
      return acc;
    }, {});
    return {
      title: `Mặt Trời ${sun[0]}, Mặt Trăng ${moon[0]}${asc ? `, Mọc ${asc[0]}` : ""}`,
      summary: `Sinh ${formatSolar(date)}${time ? ` lúc ${input.birthTime}` : ""}${place ? ` tại ${place.name}` : ""}.`,
      sections: [
        {
          heading: "Bộ ba chính",
          items: [
            { label: "Mặt Trời", value: sun[0], note: `nhóm ${sun[2]}` },
            { label: "Mặt Trăng", value: moon[0], note: `nhóm ${moon[2]}` },
            { label: "Cung Mọc", value: asc ? asc[0] : "Cần giờ và nơi sinh" },
          ],
        },
        { heading: "Các hành tinh", items: planets },
        {
          heading: "Cân bằng nguyên tố (7 thiên thể cổ điển)",
          items: Object.entries(elements).map(([e, n]) => ({ label: e, value: String(n) })),
        },
      ],
    };
  },
};

// ───── Bát tự ─────
const STEM_ELEMENT = ["Mộc", "Mộc", "Hỏa", "Hỏa", "Thổ", "Thổ", "Kim", "Kim", "Thủy", "Thủy"];
const BRANCH_ELEMENT = [
  "Thủy",
  "Thổ",
  "Mộc",
  "Mộc",
  "Thổ",
  "Hỏa",
  "Hỏa",
  "Thổ",
  "Kim",
  "Kim",
  "Thổ",
  "Thủy",
];

/** Bốn trụ năm/tháng/ngày/giờ. Năm đổi ở Lập Xuân, tháng theo tiết, giờ Tý (từ 23h) tính sang ngày sau. */
export function fourPillars(date: SolarDate, hour: number | null, at: Date) {
  const sunLon = eclipticLongitude(Astro.Body.Sun, at);
  // Tháng tiết: Dần bắt đầu ở 315°, mỗi tháng 30°.
  const monthChi = mod(Math.floor(mod(sunLon - 315, 360) / 30) + 2, 12);
  const beforeSpring = date.month <= 2 && monthChi !== 2 && monthChi !== 3;
  const year = canChiYear(beforeSpring ? date.year - 1 : date.year);
  const yearCan = CAN.indexOf(year.can as (typeof CAN)[number]);
  const monthCan = mod((yearCan % 5) * 2 + 2 + mod(monthChi - 2, 12), 10);
  const dayDate = hour !== null && hour >= 23 ? addDays(date, 1) : date;
  const day = canChiDay(solarToJd(dayDate));
  const dayCan = CAN.indexOf(day.can as (typeof CAN)[number]);
  const pillar = (c: number, z: number) => ({
    can: CAN[c],
    chi: CHI[z],
    name: `${CAN[c]} ${CHI[z]}`,
    c,
    z,
  });
  const hourPillar =
    hour === null
      ? null
      : (() => {
          const z = Math.floor((hour + 1) / 2) % 12;
          return pillar(mod((dayCan % 5) * 2 + z, 10), z);
        })();
  return {
    year: pillar(yearCan, CHI.indexOf(year.chi as (typeof CHI)[number])),
    month: pillar(monthCan, monthChi),
    day: pillar(dayCan, CHI.indexOf(day.chi as (typeof CHI)[number])),
    hour: hourPillar,
  };
}

/** Tàng can (can ẩn trong chi), can chính đứng đầu. */
export const HIDDEN_STEMS: number[][] = [
  [9], // Tý: Quý
  [5, 9, 7], // Sửu: Kỷ Quý Tân
  [0, 2, 4], // Dần: Giáp Bính Mậu
  [1], // Mão: Ất
  [4, 1, 9], // Thìn: Mậu Ất Quý
  [2, 4, 6], // Tỵ: Bính Mậu Canh
  [3, 5], // Ngọ: Đinh Kỷ
  [5, 3, 1], // Mùi: Kỷ Đinh Ất
  [6, 8, 4], // Thân: Canh Nhâm Mậu
  [7], // Dậu: Tân
  [4, 7, 3], // Tuất: Mậu Tân Đinh
  [8, 0], // Hợi: Nhâm Giáp
];

const ELEMENT_ORDER = ["Mộc", "Hỏa", "Thổ", "Kim", "Thủy"]; // thứ tự tương sinh
export const TEN_GODS = [
  ["Tỷ Kiên", "Kiếp Tài"], // cùng hành
  ["Thực Thần", "Thương Quan"], // ta sinh
  ["Thiên Tài", "Chính Tài"], // ta khắc
  ["Thất Sát", "Chính Quan"], // khắc ta
  ["Thiên Ấn", "Chính Ấn"], // sinh ta
] as const;

/** Thập thần của can `other` so với nhật chủ `day` (chỉ số can 0–9). */
export function tenGod(day: number, other: number): string {
  const e = (c: number) => ELEMENT_ORDER.indexOf(STEM_ELEMENT[c]);
  const rel = mod(e(other) - e(day), 5); // 0 cùng, 1 ta sinh, 2 ta khắc, 3 khắc ta, 4 sinh ta
  const samePolarity = day % 2 === other % 2;
  return TEN_GODS[rel][samePolarity ? 0 : 1];
}

/**
 * Đại vận Bát tự: dương nam, âm nữ đi thuận tới tiết sau; ngược lại đi nghịch về tiết trước.
 * Số ngày tới tiết chia 3 ra tuổi khởi vận (một ngày ứng bốn tháng), làm tròn tới tháng.
 */
export function luckPillars(
  at: Date,
  pillars: ReturnType<typeof fourPillars>,
  gender: "male" | "female",
  count = 8,
) {
  const forward = (pillars.year.c % 2 === 0) === (gender === "male");
  const lon = eclipticLongitude(Astro.Body.Sun, at);
  const offset = mod(lon - 315, 30); // độ đã đi trong tháng tiết hiện tại
  const target = forward ? mod(lon - offset + 30, 360) : mod(lon - offset, 360);
  const startSearch = forward ? at : new Date(at.getTime() - 40 * 86_400_000);
  const hit = Astro.SearchSunLongitude(target, startSearch, 45);
  const days = hit ? Math.abs(hit.date.getTime() - at.getTime()) / 86_400_000 : 0;
  const months = Math.round((days / 3) * 12);
  const startAge = { years: Math.floor(months / 12), months: months % 12 };
  const step = forward ? 1 : -1;
  const list = Array.from({ length: count }, (_, i) => {
    const c = mod(pillars.month.c + step * (i + 1), 10);
    const z = mod(pillars.month.z + step * (i + 1), 12);
    return { name: `${CAN[c]} ${CHI[z]}`, c, z, fromAge: startAge.years + i * 10 };
  });
  return { forward, startAge, pillars: list };
}

export const batTu: DivinationSystem = {
  id: "bat-tu",
  name: "Bát tự (Tứ Trụ)",
  nameEn: "BaZi / Four Pillars (Saju)",
  category: "astrology",
  purposes: ["self", "work"],
  origin: "Trung Hoa; ở Hàn Quốc gọi là Saju",
  summary:
    "Bốn trụ năm, tháng, ngày, giờ sinh; nhật chủ, ngũ hành, tàng can, thập thần và đại vận.",
  mode: "compute",
  fields: [
    ...birthFields,
    { name: "gender", type: "gender", label: "Giới tính (để tính đại vận)", profile: "gender" },
  ],
  aiFocus:
    "Giải nhật chủ và ngũ hành mạnh/yếu bằng lời dễ hiểu; tránh phán số mệnh, chỉ gợi ý cách cân bằng.",
  dataSource:
    "Năm đổi tại Lập Xuân, tháng theo tiết (kinh độ Mặt Trời), ngày theo Can Chi lịch Việt, giờ Tý từ 23h tính sang ngày sau; can tháng/giờ theo quy tắc Ngũ Hổ Độn, Ngũ Thử Độn. Tàng can theo bảng phổ biến; thập thần theo quan hệ ngũ hành và âm dương với nhật chủ; đại vận dương nam âm nữ thuận, số ngày tới tiết chia 3 ra tuổi khởi vận. Chưa xác định dụng thần vì các phái khác nhau.",
  compute(input) {
    const { date, time, at } = birthInstant(input);
    const p = fourPillars(date, time?.hour ?? null, at);
    const pillars = [
      ["Năm", p.year],
      ["Tháng", p.month],
      ["Ngày", p.day],
      ["Giờ", p.hour],
    ] as const;
    const count: Record<string, number> = { Kim: 0, Mộc: 0, Thủy: 0, Hỏa: 0, Thổ: 0 };
    for (const [, x] of pillars) {
      if (!x) continue;
      count[STEM_ELEMENT[x.c]]++;
      count[BRANCH_ELEMENT[x.z]]++;
    }
    const gender = getText(input, "gender") as "male" | "female" | "";
    const hidden: ReadingItem[] = pillars.flatMap(([label, x]) =>
      x
        ? [
            {
              label,
              value: `${CAN[x.c]}: ${label === "Ngày" ? "Nhật chủ" : tenGod(p.day.c, x.c)}`,
              note: `Tàng can ${HIDDEN_STEMS[x.z].map((c) => `${CAN[c]} (${tenGod(p.day.c, c)})`).join(", ")}`,
            },
          ]
        : [],
    );
    const luck = gender ? luckPillars(at, p, gender) : null;
    return {
      title: pillars.map(([, x]) => x?.name ?? "?").join(" · "),
      summary: `Nhật chủ ${p.day.can} (hành ${STEM_ELEMENT[p.day.c]}).${time ? "" : " Chưa có giờ sinh nên thiếu trụ giờ."}`,
      sections: [
        {
          heading: "Tứ trụ",
          items: pillars.map(([label, x]) => ({
            label,
            value: x ? x.name : "Chưa rõ",
            note: x ? `${STEM_ELEMENT[x.c]} / ${BRANCH_ELEMENT[x.z]}` : undefined,
          })),
        },
        {
          heading: "Ngũ hành",
          items: Object.entries(count).map(([e, n]) => ({
            label: e,
            value: String(n),
            tone: n === 0 ? "bad" : "neutral",
          })),
        },
        { heading: "Thập thần và tàng can", items: hidden },
        ...(luck
          ? [
              {
                heading: `Đại vận (${luck.forward ? "thuận" : "nghịch"}, khởi vận ${luck.startAge.years} tuổi ${luck.startAge.months} tháng)`,
                items: luck.pillars.map((l) => ({ label: `Từ ${l.fromAge} tuổi`, value: l.name })),
              },
            ]
          : []),
      ],
    };
  },
};

// ───── Cửu Tinh (Nine Star Ki) ─────
export const NINE_STARS = [
  "Nhất Bạch Thủy",
  "Nhị Hắc Thổ",
  "Tam Bích Mộc",
  "Tứ Lục Mộc",
  "Ngũ Hoàng Thổ",
  "Lục Bạch Kim",
  "Thất Xích Kim",
  "Bát Bạch Thổ",
  "Cửu Tử Hỏa",
];
const digitalRoot = (n: number) => 1 + ((n - 1) % 9);
export function yearStar(year: number): number {
  return digitalRoot(
    11 -
      digitalRoot(
        String(year)
          .split("")
          .reduce((s, d) => s + Number(d), 0),
      ) +
      9,
  );
}

export const cuuTinh: DivinationSystem = {
  id: "cuu-tinh",
  name: "Cửu Tinh",
  nameEn: "Nine Star Ki",
  category: "astrology",
  purposes: ["self", "general"],
  origin: "Nhật Bản (Kyūsei), gốc Lạc Thư Trung Hoa",
  summary: "Sao bản mệnh theo năm sinh (năm đổi ở Lập Xuân) và sao của năm nay.",
  mode: "compute",
  fields: [
    { name: "birthDate", type: "date", label: "Ngày sinh", required: true, profile: "birthDate" },
  ],
  dataSource: "Sao năm = 11 − tổng chữ số năm (rút gọn); năm đổi tại Lập Xuân (~4/2).",
  compute(input, ctx) {
    const d = getDate(input, "birthDate")!;
    const at = zonedToUtc(d, "12:00", "Asia/Ho_Chi_Minh");
    const lon = eclipticLongitude(Astro.Body.Sun, at);
    const before = d.month <= 2 && mod(lon - 315, 360) > 300;
    const y = before ? d.year - 1 : d.year;
    const star = yearStar(y);
    const now = yearStar(ctx.today.year);
    return {
      title: NINE_STARS[star - 1],
      summary: `Năm tính sao: ${y}${before ? " (sinh trước Lập Xuân)" : ""}.`,
      sections: [
        {
          heading: "Sao",
          items: [
            { label: "Sao bản mệnh", value: NINE_STARS[star - 1] },
            { label: `Sao năm ${ctx.today.year}`, value: NINE_STARS[now - 1] },
          ],
        },
      ],
    };
  },
};

// ───── Maya Tzolk'in ─────
export const TZOLKIN = [
  "Imix",
  "Ik'",
  "Ak'b'al",
  "K'an",
  "Chikchan",
  "Kimi",
  "Manik'",
  "Lamat",
  "Muluk",
  "Ok",
  "Chuwen",
  "Eb'",
  "B'en",
  "Ix",
  "Men",
  "K'ib'",
  "Kab'an",
  "Etz'nab'",
  "Kawak",
  "Ajaw",
];
const TZOLKIN_VI = [
  "Cá sấu",
  "Gió",
  "Đêm",
  "Hạt giống",
  "Rắn",
  "Cái chết",
  "Con nai",
  "Ngôi sao",
  "Nước",
  "Con chó",
  "Con khỉ",
  "Con đường",
  "Cây sậy",
  "Báo đốm",
  "Đại bàng",
  "Kền kền",
  "Trái đất",
  "Dao đá",
  "Cơn bão",
  "Mặt trời",
];

/** Tương quan GMT 584283: ngày JDN 584283 là 4 Ajaw. */
export function tzolkin(jdn: number) {
  return { number: mod(jdn - 584283 + 3, 13) + 1, sign: mod(jdn - 584283 + 19, 20) };
}

export const maya: DivinationSystem = {
  id: "maya",
  name: "Lịch Maya Tzolk'in",
  nameEn: "Maya Tzolk'in day sign",
  category: "astrology",
  purposes: ["self"],
  origin: "Maya, Trung Mỹ",
  summary: "Ký hiệu ngày và con số (1–13) trong vòng 260 ngày của lịch Maya ứng với ngày sinh.",
  mode: "compute",
  fields: [
    { name: "birthDate", type: "date", label: "Ngày sinh", required: true, profile: "birthDate" },
  ],
  dataSource: "Tương quan Goodman–Martinez–Thompson (584283).",
  compute(input) {
    const d = getDate(input, "birthDate")!;
    const t = tzolkin(solarToJd(d));
    return {
      title: `${t.number} ${TZOLKIN[t.sign]}`,
      summary: `Ký hiệu ${TZOLKIN_VI[t.sign].toLowerCase()}, con số ${t.number}.`,
      sections: [
        {
          heading: "Tzolk'in",
          items: [
            { label: "Ký hiệu ngày", value: `${TZOLKIN[t.sign]} (${TZOLKIN_VI[t.sign]})` },
            { label: "Con số", value: String(t.number) },
          ],
        },
      ],
    };
  },
};

// ───── Chiêm tinh Vệ Đà ─────
export const NAKSHATRAS = [
  "Ashwini",
  "Bharani",
  "Krittika",
  "Rohini",
  "Mrigashira",
  "Ardra",
  "Punarvasu",
  "Pushya",
  "Ashlesha",
  "Magha",
  "Purva Phalguni",
  "Uttara Phalguni",
  "Hasta",
  "Chitra",
  "Swati",
  "Vishakha",
  "Anuradha",
  "Jyeshtha",
  "Mula",
  "Purva Ashadha",
  "Uttara Ashadha",
  "Shravana",
  "Dhanishta",
  "Shatabhisha",
  "Purva Bhadrapada",
  "Uttara Bhadrapada",
  "Revati",
];
const RASHI = [
  "Mesha",
  "Vrishabha",
  "Mithuna",
  "Karka",
  "Simha",
  "Kanya",
  "Tula",
  "Vrishchika",
  "Dhanu",
  "Makara",
  "Kumbha",
  "Meena",
];

/** Ayanamsa Lahiri xấp xỉ tuyến tính (đủ cho cung/nakshatra, sai số dưới 0,01°/thế kỷ). */
export function lahiri(at: Date): number {
  const years = (at.getTime() - Date.UTC(2000, 0, 1, 12)) / 3.15576e10;
  return 23.85305 + (50.2771 / 3600) * years;
}

export const jyotish: DivinationSystem = {
  id: "jyotish",
  name: "Chiêm tinh Vệ Đà (Jyotish)",
  nameEn: "Vedic astrology basics",
  category: "astrology",
  purposes: ["self"],
  origin: "Ấn Độ",
  summary:
    "Cung Mặt Trăng (Rashi), Mặt Trời và nakshatra (chòm sao Mặt Trăng) theo hoàng đạo thiên văn.",
  mode: "compute",
  fields: [...birthFields],
  dataSource: "Hoàng đạo sidereal, ayanamsa Lahiri xấp xỉ; vị trí bằng astronomy-engine.",
  compute(input) {
    const { at } = birthInstant(input);
    const ay = lahiri(at);
    const moon = mod(eclipticLongitude(Astro.Body.Moon, at) - ay, 360);
    const sun = mod(eclipticLongitude(Astro.Body.Sun, at) - ay, 360);
    const nak = Math.floor(moon / (360 / 27));
    const pada = Math.floor((moon % (360 / 27)) / (360 / 108)) + 1;
    return {
      title: `Trăng ${RASHI[Math.floor(moon / 30)]}, ${NAKSHATRAS[nak]}`,
      summary: "Trong chiêm tinh Vệ Đà, cung Mặt Trăng thường được coi trọng hơn cung Mặt Trời.",
      sections: [
        {
          heading: "Vị trí sidereal",
          items: [
            { label: "Mặt Trăng (Chandra rashi)", value: RASHI[Math.floor(moon / 30)] },
            { label: "Nakshatra", value: `${NAKSHATRAS[nak]}, pada ${pada}` },
            { label: "Mặt Trời", value: RASHI[Math.floor(sun / 30)] },
          ],
        },
      ],
    };
  },
};
