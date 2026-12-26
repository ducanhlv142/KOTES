import { describe, expect, it } from "vitest";
import { boiKieu, castKeo, KIEU_TEXT, XAM, XAM_QUAN_AM, xinXam } from "./vn-draw";
import { seeded } from "../rng";

const ctx = (seed: number) => ({
  rng: seeded(seed),
  today: { year: 2026, month: 1, day: 1 },
  now: new Date(),
  timeZone: "Asia/Ho_Chi_Minh",
});

describe("xin xăm và bói Kiều", () => {
  it("bộ dữ liệu không trùng", () => {
    expect(new Set(XAM.map((x) => x.verse)).size).toBe(XAM.length);
    expect(KIEU_TEXT).toHaveLength(3254);
  });

  it("keo chỉ được khi một sấp một ngửa", () => {
    const seq = (vals: number[]) => () => vals.shift()!;
    expect(castKeo(seq([0.1, 0.9])).ok).toBe(true);
    expect(castKeo(seq([0.1, 0.2])).ok).toBe(false);
    expect(castKeo(seq([0.7, 0.9])).ok).toBe(false);
  });

  it("cùng seed thì cùng thẻ, có tối đa ba lần xin keo", () => {
    const a = xinXam.compute({}, ctx(42));
    const b = xinXam.compute({}, ctx(42));
    expect(a).toEqual(b);
    const keo = a.sections.find((s) => s.heading === "Xin keo")!;
    expect(keo.items.length).toBeGreaterThanOrEqual(2);
    expect(keo.items.length).toBeLessThanOrEqual(4);
  });

  it("xăm Quan Âm đủ 100 thẻ, bốn câu thơ bảy chữ, không dính số đề hay bệnh tật", () => {
    expect(XAM_QUAN_AM.map((x) => x.n)).toEqual(Array.from({ length: 100 }, (_, i) => i + 1));
    for (const x of XAM_QUAN_AM) {
      expect(x.tho).toHaveLength(4);
      for (const v of [x.y, x.khuyen])
        expect(v).not.toMatch(/lô đề|xổ số|cá cược|ung thư|sẽ chết/i);
    }
    expect(XAM_QUAN_AM.filter((x) => x.tho.every((c) => c.length === 7)).length).toBeGreaterThan(
      95,
    );
    const r = xinXam.compute({}, ctx(3));
    expect(r.title).toMatch(/^Thẻ số \d+: /);
    expect(xinXam.compute({ set: "kotes" }, ctx(3)).sections.at(-1)!.heading).toBe("Lời bàn");
  });

  it("bói Kiều trả một cặp lục bát và ghi lại câu hỏi", () => {
    const r = boiKieu.compute({ question: "Việc nhà" }, ctx(7));
    expect(r.sections[0]).toEqual({ heading: "Điều hỏi", items: [{ value: "Việc nhà" }] });
    expect(r.summary?.split("\n")).toHaveLength(2);
    const [luc, bat] = r.summary!.split("\n");
    const i = KIEU_TEXT.indexOf(luc);
    expect(i % 2).toBe(0);
    expect(KIEU_TEXT[i + 1]).toBe(bat);
  });
});
