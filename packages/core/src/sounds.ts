// Âm thanh thông báo. File do scripts/gen-sounds.py tổng hợp bằng code (không vướng bản quyền),
// nằm ở apps/mobile/assets/sounds (đóng vào app) và public/sounds (nghe thử trên web).
// Thông báo trình duyệt không đổi được tiếng: trình duyệt và hệ điều hành tự quyết.

export const SOUND_IDS = [
  "default",
  "chuong_chua",
  "chieng",
  "mo_go",
  "chuong_gio",
  "dan_tranh",
  "sao_truc",
] as const;

export type SoundId = (typeof SOUND_IDS)[number];

export const SOUND_NAME_VI: Record<SoundId, string> = {
  default: "Mặc định của máy",
  chuong_chua: "Chuông chùa",
  chieng: "Chiêng",
  mo_go: "Mõ gỗ",
  chuong_gio: "Chuông gió",
  dan_tranh: "Đàn tranh",
  sao_truc: "Sáo trúc",
};

/** Tên file âm thanh trong app (null = tiếng mặc định của máy). */
export const soundFile = (id: SoundId): string | null => (id === "default" ? null : `${id}.wav`);

/** Kênh thông báo Android cho từng âm thanh (Android gắn âm thanh vào kênh, không đổi được sau khi tạo). */
export const androidChannel = (id: SoundId): string => (id === "default" ? "reminders" : `reminders_${id}`);

export const isSoundId = (v: unknown): v is SoundId => SOUND_IDS.includes(v as SoundId);
