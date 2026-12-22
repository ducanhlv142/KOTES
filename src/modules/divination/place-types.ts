// Kiểu dữ liệu nơi sinh dùng chung cho máy chủ và giao diện (không đọc file, không gọi mạng).

/** Nơi sinh đã chọn, lưu nguyên dạng JSON trong hồ sơ để tính giờ UTC và cung Mọc. */
export interface Place {
  /** "gn:<id GeoNames>", "osm:<id OpenStreetMap>" hoặc id cũ ("hanoi"). */
  id: string;
  name: string;
  lat: number;
  lon: number;
  /** Múi giờ IANA, vd "Asia/Ho_Chi_Minh". */
  tz: string;
  /** Mã nước ISO 3166 (VN, JP…). */
  cc?: string;
}

/** Một dòng gợi ý khi tìm nơi sinh. */
export interface PlaceOption extends Place {
  /** "Đà Nẵng, Việt Nam" để hiện trong danh sách. */
  label: string;
  /** Vùng/tỉnh (nếu có) và tên nước theo ngôn ngữ người dùng. */
  detail: string;
  source: "geonames" | "osm" | "legacy";
}
