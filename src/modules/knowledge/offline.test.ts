// Kho tri thức phải chạy được khi không có mạng và không có AI.

import { afterEach, describe, expect, it, vi } from "vitest";
import { offlineInterpretation } from "./interpret";
import { BUILT_IN_DIR, loadKnowledgeBase } from "./loader";
import { hybridSearch } from "./semantic";
import { batTrach } from "@/modules/divination/systems/bat-trach";
import { seeded } from "@/modules/divination/rng";

describe("chạy offline", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("nạp, tìm, tra bảng, trích nguồn và diễn giải mà không gọi mạng", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("không có mạng");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const { kb, errors } = await loadKnowledgeBase([BUILT_IN_DIR]);
    expect(errors).toEqual([]);
    expect(
      (await hybridSearch(kb, "giỗ tổ hùng vương", { semantic: null })).length,
    ).toBeGreaterThan(0);
    expect(kb.lookup("k03-tu-vi/loc-ton/Giáp")).not.toBeNull();
    expect(kb.cite("k09-truyen-kieu.toan-van:1")[0].text).toMatch(/câu 1/);
    const reading = batTrach.compute(
      { birthDate: "1990-06-15", gender: "male" },
      {
        rng: seeded(1),
        today: { year: 2026, month: 12, day: 17 },
        now: new Date(),
        timeZone: "Asia/Ho_Chi_Minh",
      },
    );
    const text = offlineInterpretation(kb, batTrach, reading);
    expect(text).toMatch(/không dùng AI/);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
