// Nơi sinh cho chiêm tinh (giờ địa phương → UTC, vĩ độ/kinh độ cho cung Mọc).
// Danh sách đầy đủ lấy từ GeoNames (data/places.tsv.gz, sinh bằng scripts/gen-places.mjs):
// mọi nơi từ 5.000 dân, thủ phủ, và mọi địa điểm ở Việt Nam. Không thấy thì tra thêm
// OpenStreetMap (places-online.ts). Nơi đã chọn lưu nguyên JSON trong hồ sơ.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { z } from "zod";
import { HTML_LANG, type Locale } from "@/core/i18n";
import type { Place, PlaceOption } from "./place-types";

export type { Place, PlaceOption } from "./place-types";

/** Danh sách cũ (hồ sơ lưu trước khi có kho GeoNames vẫn đọc được). */
const LEGACY: Place[] = [
  { id: "hanoi", name: "Hà Nội", lat: 21.0285, lon: 105.8542, tz: "Asia/Ho_Chi_Minh" },
  { id: "hcm", name: "TP. Hồ Chí Minh", lat: 10.7769, lon: 106.7009, tz: "Asia/Ho_Chi_Minh" },
  { id: "danang", name: "Đà Nẵng", lat: 16.0544, lon: 108.2022, tz: "Asia/Ho_Chi_Minh" },
  { id: "hue", name: "Huế", lat: 16.4637, lon: 107.5909, tz: "Asia/Ho_Chi_Minh" },
  { id: "haiphong", name: "Hải Phòng", lat: 20.8449, lon: 106.6881, tz: "Asia/Ho_Chi_Minh" },
  { id: "cantho", name: "Cần Thơ", lat: 10.0452, lon: 105.7469, tz: "Asia/Ho_Chi_Minh" },
  { id: "nhatrang", name: "Nha Trang", lat: 12.2388, lon: 109.1967, tz: "Asia/Ho_Chi_Minh" },
  { id: "dalat", name: "Đà Lạt", lat: 11.9404, lon: 108.4583, tz: "Asia/Ho_Chi_Minh" },
  { id: "vinh", name: "Vinh", lat: 18.6796, lon: 105.6813, tz: "Asia/Ho_Chi_Minh" },
  { id: "tokyo", name: "Tokyo", lat: 35.6762, lon: 139.6503, tz: "Asia/Tokyo" },
  { id: "osaka", name: "Osaka", lat: 34.6937, lon: 135.5023, tz: "Asia/Tokyo" },
  { id: "seoul", name: "Seoul", lat: 37.5665, lon: 126.978, tz: "Asia/Seoul" },
  { id: "beijing", name: "Bắc Kinh", lat: 39.9042, lon: 116.4074, tz: "Asia/Shanghai" },
  { id: "shanghai", name: "Thượng Hải", lat: 31.2304, lon: 121.4737, tz: "Asia/Shanghai" },
  { id: "taipei", name: "Đài Bắc", lat: 25.033, lon: 121.5654, tz: "Asia/Taipei" },
  { id: "bangkok", name: "Bangkok", lat: 13.7563, lon: 100.5018, tz: "Asia/Bangkok" },
  { id: "singapore", name: "Singapore", lat: 1.3521, lon: 103.8198, tz: "Asia/Singapore" },
  { id: "delhi", name: "New Delhi", lat: 28.6139, lon: 77.209, tz: "Asia/Kolkata" },
  { id: "sydney", name: "Sydney", lat: -33.8688, lon: 151.2093, tz: "Australia/Sydney" },
  { id: "london", name: "London", lat: 51.5074, lon: -0.1278, tz: "Europe/London" },
  { id: "paris", name: "Paris", lat: 48.8566, lon: 2.3522, tz: "Europe/Paris" },
  { id: "berlin", name: "Berlin", lat: 52.52, lon: 13.405, tz: "Europe/Berlin" },
  { id: "amsterdam", name: "Amsterdam", lat: 52.3676, lon: 4.9041, tz: "Europe/Amsterdam" },
  { id: "moscow", name: "Moskva", lat: 55.7558, lon: 37.6173, tz: "Europe/Moscow" },
  { id: "newyork", name: "New York", lat: 40.7128, lon: -74.006, tz: "America/New_York" },
  {
    id: "losangeles",
    name: "Los Angeles",
    lat: 34.0522,
    lon: -118.2437,
    tz: "America/Los_Angeles",
  },
  { id: "toronto", name: "Toronto", lat: 43.6532, lon: -79.3832, tz: "America/Toronto" },
  { id: "mexico", name: "Mexico City", lat: 19.4326, lon: -99.1332, tz: "America/Mexico_City" },
  { id: "saopaulo", name: "São Paulo", lat: -23.5505, lon: -46.6333, tz: "America/Sao_Paulo" },
];

const validTz = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

const placeSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().trim().min(1).max(120),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  tz: z.string().max(64).refine(validTz),
  cc: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .optional(),
});

/** Đọc nơi sinh: JSON đã lưu, id GeoNames ("gn:1583992") hoặc id cũ ("danang"). */
export function getPlace(v: unknown): Place | undefined {
  if (typeof v !== "string" || !v) return undefined;
  if (v.startsWith("{")) {
    try {
      const r = placeSchema.safeParse(JSON.parse(v));
      return r.success ? r.data : undefined;
    } catch {
      return undefined;
    }
  }
  if (v.startsWith("gn:")) {
    const row = rows().find((r) => r.id === v);
    return row ? toPlace(row, "vi") : undefined;
  }
  return LEGACY.find((p) => p.id === v);
}

/** Giá trị để đặt sẵn cho ô nơi sinh (JSON), từ bất kỳ dạng nào đã lưu. */
export function placeValue(v: unknown): string {
  const p = getPlace(v);
  return p ? JSON.stringify(p) : "";
}

// ───── Kho GeoNames ─────

interface Row {
  id: string;
  name: string;
  vi: string;
  zh: string;
  ja: string;
  ko: string;
  cc: string;
  region: string;
  lat: number;
  lon: number;
  pop: number;
  tz: string;
  /** Khóa tìm kiếm đã bỏ dấu, viết liền. */
  keys: string[];
  /** Các chữ đầu từ (bỏ dấu) để khớp "nang" với "Đà Nẵng". */
  words: string[];
}

/** Bỏ dấu, đ→d, chữ thường, bỏ khoảng trắng và dấu câu. */
export const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");

const words = (s: string) =>
  s
    .split(/[\s,()'.-]+/)
    .map(fold)
    .filter(Boolean);

const DATA_FILE = join(process.cwd(), "data", "places.tsv.gz");

let cache: Row[] | null = null;
function rows(): Row[] {
  return (cache ??= loadRows(process.env.PLACES_DATA ?? DATA_FILE));
}

function loadRows(file: string): Row[] {
  const tsv = gunzipSync(readFileSync(file)).toString("utf8");
  return tsv.split("\n").map((line) => {
    const [id, name, ascii, vi, zh, ja, ko, aka, cc, region, lat, lon, pop, tz] = line.split("\t");
    const viName = vi || (cc === "VN" ? name : "");
    return {
      id: `gn:${id}`,
      name,
      vi: viName,
      zh,
      ja,
      ko,
      cc,
      region,
      lat: Number(lat),
      lon: Number(lon),
      pop: Number(pop),
      tz,
      keys: [
        ...new Set(
          [fold(name), fold(ascii), viName && fold(viName), ...(aka ? aka.split("|") : [])].filter(
            Boolean,
          ),
        ),
      ],
      words: [...new Set([...words(name), ...words(viName)])],
    };
  });
}

// Tên riêng hay dùng mà GeoNames không có dạng tiếng Việt chuẩn.
const VI_OVERRIDE: Record<string, string> = { "gn:1566083": "TP. Hồ Chí Minh" };

function nameIn(r: Row, locale: Locale): string {
  if (locale === "vi") return VI_OVERRIDE[r.id] ?? (r.vi || r.name);
  if (locale === "zh") return r.zh || r.name;
  if (locale === "ja") return r.ja || r.zh || r.name;
  if (locale === "ko") return r.ko || r.name;
  return r.name;
}

const regionNames = new Map<Locale, Intl.DisplayNames>();
export function countryName(cc: string | undefined, locale: Locale): string {
  if (!cc) return "";
  let d = regionNames.get(locale);
  if (!d)
    regionNames.set(locale, (d = new Intl.DisplayNames([HTML_LANG[locale]], { type: "region" })));
  try {
    return d.of(cc) ?? cc;
  } catch {
    return cc;
  }
}

function toPlace(r: Row, locale: Locale): Place {
  return { id: r.id, name: nameIn(r, locale), lat: r.lat, lon: r.lon, tz: r.tz, cc: r.cc };
}

function toOption(r: Row, locale: Locale): PlaceOption {
  const name = nameIn(r, locale);
  const country = countryName(r.cc, locale);
  const region =
    r.region &&
    fold(r.region) !== fold(r.name) &&
    locale !== "zh" &&
    locale !== "ja" &&
    locale !== "ko"
      ? r.region
      : "";
  return {
    ...toPlace(r, locale),
    label: country ? `${name}, ${country}` : name,
    detail: [region, country].filter(Boolean).join(", "),
    source: "geonames",
  };
}

/** Nước hay gặp nhất với người dùng ngôn ngữ này: xếp lên trước khi điểm ngang nhau. */
const HOME: Record<Locale, string> = { vi: "VN", en: "", zh: "CN", ja: "JP", ko: "KR" };

/**
 * Tìm nơi sinh trong kho GeoNames. Khớp tên có dấu, không dấu, viết liền, chữ đầu từ, tên cũ
 * (Saigon, Peking) và tên chữ Hán/Nhật/Hàn; xếp theo độ khớp rồi theo dân số.
 * Ô tìm trống thì gợi ý các thành phố lớn của nước quen thuộc.
 */
export function searchPlaces(query: string, locale: Locale, limit = 8): PlaceOption[] {
  const all = rows();
  const home = HOME[locale];
  const q = fold(query);
  if (!q) {
    return all
      .filter((r) => (home ? r.cc === home : true))
      .slice(0, limit)
      .map((r) => toOption(r, locale));
  }
  const raw = query.trim();
  const cjk = /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7a3]/.test(raw);
  const qWords = words(query);
  const scored: { r: Row; s: number }[] = [];
  for (const r of all) {
    let s = 0;
    if (cjk) {
      for (const n of [r.zh, r.ja, r.ko]) {
        if (!n) continue;
        if (n === raw || n.replace(/[市县縣区區]$/, "") === raw) s = Math.max(s, 100);
        else if (n.startsWith(raw)) s = Math.max(s, 70);
      }
    } else {
      for (const k of r.keys) {
        if (k === q) s = Math.max(s, 100);
        else if (k.startsWith(q)) s = Math.max(s, 72);
        else if (q.length >= 4 && k.includes(q)) s = Math.max(s, 30);
      }
      // Trùng nguyên từ ("nang" với "Đà Nẵng") hơn là chỉ khớp đầu chuỗi ("Nanning").
      if (qWords.length && qWords.every((w) => r.words.includes(w))) s = Math.max(s, 85);
      else if (s < 72 && qWords.length && qWords.every((w) => r.words.some((x) => x.startsWith(w))))
        s = Math.max(s, 60);
    }
    if (!s) continue;
    s += Math.log10(r.pop + 10) * 4 + (home && r.cc === home ? 8 : 0);
    scored.push({ r, s });
  }
  scored.sort((a, b) => b.s - a.s);
  const out: PlaceOption[] = [];
  const seen = new Set<string>();
  for (const { r } of scored) {
    const o = toOption(r, locale);
    // Bỏ trùng: cùng tên, cùng nước, gần nhau (GeoNames có cả thành phố lẫn quận cùng tên).
    const key = `${o.label}|${Math.round(r.lat)}|${Math.round(r.lon)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(o);
    if (out.length >= limit) break;
  }
  return out;
}
