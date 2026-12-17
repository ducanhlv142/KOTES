import { describe, expect, it } from "vitest";
import path from "node:path";
import { loadKnowledgeBase } from "./loader";
import { offlineInterpretation, referencesFor } from "./interpret";
import { tuVi } from "@/modules/divination/systems/tu-vi";
import { batTrach } from "@/modules/divination/systems/bat-trach";
import { seeded } from "@/modules/divination/rng";

const { kb } = await loadKnowledgeBase([path.join(process.cwd(), "knowledge-packs")]);
const ctx = {
  rng: seeded(1),
  today: { year: 2026, month: 12, day: 17 },
  now: new Date(),
  timeZone: "Asia/Ho_Chi_Minh",
};

describe("diễn giải không cần AI", () => {
  it("Tử Vi: tham khảo lấy đúng gói K03, có nguồn và lời nhắc không dùng AI", () => {
    const reading = tuVi.compute(
      { birthDate: "1995-08-20", birthTime: "14:30", gender: "male" },
      ctx,
    );
    const refs = referencesFor(kb, tuVi, reading);
    expect(refs.length).toBeGreaterThan(0);
    expect(refs.every((r) => r.id.startsWith("k03-tu-vi."))).toBe(true);
    const text = offlineInterpretation(kb, tuVi, reading);
    expect(text).toMatch(/^Tử Vi Đẩu Số: Mệnh/);
    expect(text).toMatch(/không dùng AI/);
    expect(text).not.toMatch(/chắc chắn|tử vong|chết/);
  });
  it("Bát Trạch: nêu hướng tốt, hướng xấu và tham khảo K07", () => {
    const reading = batTrach.compute({ birthDate: "1990-06-15", gender: "male" }, ctx);
    expect(reading.title).toBe("Cung Khảm, Đông tứ mệnh");
    const text = offlineInterpretation(kb, batTrach, reading, "hướng bàn thờ");
    expect(text).toMatch(/Điểm thuận: Sinh Khí: Đông Nam/);
    expect(text).toMatch(/Điểm cần lưu ý/);
    expect(text).toMatch(/k07|Bát Trạch/);
    // Mục phong thủy do KOTES biên soạn: phải gắn cờ chưa xác minh khi đưa cho AI.
    const refs = referencesFor(kb, batTrach, reading);
    expect(refs.length).toBeGreaterThan(0);
    expect(refs.every((r) => r.unverified)).toBe(true);
  });
});
