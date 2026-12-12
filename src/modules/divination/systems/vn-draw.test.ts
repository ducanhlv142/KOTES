import { describe, expect, it } from "vitest";
import { boiKieu, castKeo, KIEU, XAM, xinXam } from "./vn-draw";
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
    expect(new Set(KIEU.map((k) => k.luc + k.bat)).size).toBe(KIEU.length);
    for (const k of KIEU) {
      expect(k.luc.split(/\s+/).length).toBe(6); // câu lục 6 chữ
      expect(k.bat.split(/\s+/).length).toBe(8); // câu bát 8 chữ
    }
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

  it("bói Kiều trả một cặp lục bát và ghi lại câu hỏi", () => {
    const r = boiKieu.compute({ question: "Việc nhà" }, ctx(7));
    expect(r.sections[0]).toEqual({ heading: "Điều hỏi", items: [{ value: "Việc nhà" }] });
    expect(r.summary?.split("\n")).toHaveLength(2);
  });
});
