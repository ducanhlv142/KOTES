// Tra thêm nơi sinh trên OpenStreetMap (Photon, không cần khóa) khi kho GeoNames không có,
// vd xã, thị trấn nhỏ. Chỉ máy chủ gọi ra ngoài; trình duyệt không kết nối tới bên thứ ba.
// Tắt bằng PLACES_ONLINE=0. Lỗi mạng hay quá 3 giây thì bỏ qua, chỉ dùng kết quả offline.

import tzlookup from "@photostructure/tz-lookup";
import type { Locale } from "@/core/i18n";
import { countryName } from "./places";
import type { PlaceOption } from "./place-types";

const ENDPOINT = process.env.PLACES_ONLINE_URL ?? "https://photon.komoot.io/api/";
// Loại địa điểm có người ở (Photon trả cả đường, quán, núi…).
const KEEP = new Set([
  "city",
  "town",
  "village",
  "hamlet",
  "suburb",
  "district",
  "locality",
  "county",
  "state",
  "borough",
  "municipality",
]);

interface Feature {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_id: number;
    osm_type: string;
    osm_value?: string;
    type?: string;
    name?: string;
    state?: string;
    county?: string;
    countrycode?: string;
  };
}

export const onlineEnabled = () => process.env.PLACES_ONLINE !== "0";

export async function searchPlacesOnline(
  query: string,
  locale: Locale,
  limit = 5,
): Promise<PlaceOption[]> {
  if (!onlineEnabled() || query.trim().length < 3) return [];
  const url = new URL(ENDPOINT);
  url.searchParams.set("q", query.trim().slice(0, 100));
  url.searchParams.set("limit", String(limit * 3));
  // Photon chỉ có tên tiếng Anh/Đức/Pháp; tên gốc địa phương (tiếng Việt) vẫn nằm trong "name".
  if (locale === "en") url.searchParams.set("lang", "en");
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "KOTES (self-hosted calendar app)", Accept: "application/json" },
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { features?: Feature[] };
    const out: PlaceOption[] = [];
    for (const f of data.features ?? []) {
      const p = f.properties;
      const kind = p.type ?? p.osm_value ?? "";
      if (!p.name || !KEEP.has(kind)) continue;
      const [lon, lat] = f.geometry.coordinates;
      let tz: string;
      try {
        tz = tzlookup(lat, lon);
      } catch {
        continue;
      }
      const cc = p.countrycode?.toUpperCase();
      const country = countryName(cc, locale);
      const region = [p.county, p.state].filter(Boolean).join(", ");
      out.push({
        id: `osm:${p.osm_type}${p.osm_id}`,
        name: p.name.slice(0, 120),
        lat: Number(lat.toFixed(4)),
        lon: Number(lon.toFixed(4)),
        tz,
        cc: cc && /^[A-Z]{2}$/.test(cc) ? cc : undefined,
        label: country ? `${p.name}, ${country}` : p.name,
        detail: [region, country].filter(Boolean).join(", "),
        source: "osm",
      });
      if (out.length >= limit) break;
    }
    return out;
  } catch {
    return [];
  }
}
