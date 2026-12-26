import type { DivinationSystem } from "./types";
import { hopTuoi, tuoiHan } from "./systems/vn-calendar";
import { ngayTotXau } from "./systems/good-day";
import { chaldean, thanSoHoc } from "./systems/numerology";
import { lenormand, omikuji, rune, tarot } from "./systems/cards";
import { kinhDich } from "./systems/iching";
import { batTu, chiemTinh, cuuTinh, jyotish, maya } from "./systems/astrology";
import { baCaPhe, chiTay, tuongMat } from "./systems/ai-only";
import { giaiMong } from "./systems/dream";
import { tuVi } from "./systems/tu-vi";
import { batTrach } from "./systems/bat-trach";
import { boiKieu, xinXam } from "./systems/vn-draw";

/** Hệ dựng sẵn, theo đợt: (1) Việt Nam, (2) quốc tế, (3) qua ảnh. Gói JSON (đợt 4) nạp thêm ở server. */
export const BUILT_IN: DivinationSystem[] = [
  ngayTotXau,
  tuoiHan,
  hopTuoi,
  tuVi,
  batTrach,
  xinXam,
  boiKieu,
  thanSoHoc,
  tarot,
  kinhDich,
  giaiMong,
  chiemTinh,
  batTu,
  cuuTinh,
  jyotish,
  maya,
  chaldean,
  lenormand,
  rune,
  omikuji,
  chiTay,
  baCaPhe,
  tuongMat,
];

const ids = new Set<string>();
for (const s of BUILT_IN) {
  if (ids.has(s.id)) throw new Error(`Trùng id hệ bói: ${s.id}`);
  ids.add(s.id);
}

/** Thông tin hiển thị (không có hàm) để gửi xuống client. */
export function describe(s: DivinationSystem) {
  return {
    id: s.id,
    name: s.name,
    nameEn: s.nameEn,
    category: s.category,
    purposes: s.purposes,
    origin: s.origin,
    summary: s.summary,
    fields: s.fields,
    mode: s.mode,
    dataSource: s.dataSource,
  };
}
export type SystemInfo = ReturnType<typeof describe>;
