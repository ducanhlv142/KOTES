// Sinh data/places.tsv.gz: danh sách nơi sinh cho Huyền học, lấy từ GeoNames (CC BY 4.0).
// Giữ: mọi nơi từ 5.000 dân, thủ phủ tỉnh/thủ đô, và mọi địa điểm ở Việt Nam (cities500).
// Cột: id, tên, tên ASCII, tên tiếng Việt, tên chữ Hán, tên tiếng Nhật, tên tiếng Hàn,
//      bí danh tìm kiếm (|), mã nước, vùng, vĩ độ, kinh độ, dân số, múi giờ.
// Chạy lại: node scripts/gen-places.mjs   (cần devDependencies cities-500-structured, cities.json)

import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const src = join(dirname(require.resolve("cities-500-structured")), "cities500.txt");
const admin1 = new Map(
  JSON.parse(readFileSync(join(process.cwd(), "node_modules/cities.json/admin1.json"), "utf8")).map(
    (a) => [a.code, a.name],
  ),
);

// Dấu chỉ tiếng Việt mới có (bỏ á, é, ê, ô, ã… vì tiếng Tây Ban Nha, Pháp, Bồ Đào Nha cũng dùng).
const VI_ONLY = /[ăđơưạảầấậẩẫằắặẳẵẹẻẽềếệểễịỉọỏồốộổỗờớợởỡụủừứựửữỳỵỷỹ]/i;
const HAN = /^[\u4e00-\u9fff]+(市|县|縣|区|區)?$/;
const KANA = /[\u3040-\u30ff]/;
const HANGUL = /^[\uac00-\ud7a3\s]+$/;
const fold = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
const clean = (s) =>
  s
    .replace(/[\t\n|]/g, " ")
    .replace(/Ð/g, "Đ")
    .trim();
// Tên gọi quen ở Việt Nam mà GeoNames thiếu hoặc xếp quá sau.
const EXTRA_AKA = { 1566083: ["saigon", "thanhphohochiminh", "tphochiminh", "tphcm", "hcm"] };

const rows = [];
for (const line of readFileSync(src, "utf8").split("\n")) {
  if (!line) continue;
  const c = line.split("\t");
  const [id, name, ascii, alts, lat, lon, , fcode, cc, , a1] = c;
  const pop = Number(c[14] || 0);
  const tz = c[17];
  if (!tz) continue;
  const seat = fcode === "PPLC" || fcode === "PPLA";
  if (!(pop >= 5000 || seat || cc === "VN")) continue;
  const list = alts ? alts.split(",") : [];
  const base = fold(ascii || name);
  // Tên tiếng Việt: bản có dấu mà bỏ dấu ra trùng tên gốc ("Đà Nẵng" ~ "Da Nang"), hoặc
  // tên riêng tiếng Việt của thành phố nước ngoài ("Bắc Kinh") với nơi đông dân.
  const vi =
    list.find((a) => VI_ONLY.test(a) && fold(a) === base) ??
    list.find((a) => VI_ONLY.test(a) && fold(a).length >= 4 && base.startsWith(fold(a))) ??
    (cc !== "VN" && pop >= 300_000
      ? list.find((a) => VI_ONLY.test(a) && a.length <= 30 && !/\s{2}/.test(a))
      : undefined) ??
    "";
  const ja = list.find((a) => KANA.test(a) && a.length <= 12) ?? "";
  const zh = list.find((a) => HAN.test(a) && a.length <= 8) ?? "";
  const ko = list.find((a) => HANGUL.test(a) && a.length <= 12) ?? "";
  // Bí danh Latin ngắn cho thành phố lớn (Saigon, Peking…) để gõ tên cũ vẫn ra.
  let aka =
    pop >= 100_000
      ? [...new Set(list.filter((a) => /^[\p{Script=Latin}\s'.-]{3,24}$/u.test(a)).map(fold))]
          .filter((f) => f !== base && f.length >= 3)
          .slice(0, pop >= 1_000_000 ? 30 : 12)
      : [];
  aka.unshift(...(EXTRA_AKA[id] ?? []));
  rows.push([
    id,
    clean(name),
    clean(ascii),
    clean(vi),
    clean(zh),
    clean(ja),
    clean(ko),
    aka.join("|"),
    cc,
    // Mã tỉnh Việt Nam trong GeoNames đã theo 34 tỉnh mới, bảng tên vùng còn cũ: bỏ trống cho khỏi sai.
    cc === "VN" ? "" : clean(admin1.get(`${cc}.${a1}`) ?? ""),
    Number(lat).toFixed(4),
    Number(lon).toFixed(4),
    String(pop),
    tz,
  ]);
}
rows.sort((a, b) => Number(b[12]) - Number(a[12]));
const tsv = rows.map((r) => r.join("\t")).join("\n");
const out = join(dirname(new URL(import.meta.url).pathname), "../data/places.tsv.gz");
writeFileSync(out, gzipSync(tsv, { level: 9 }));
console.log(`${rows.length} nơi, ${(tsv.length / 1e6).toFixed(1)} MB → ${out}`);
