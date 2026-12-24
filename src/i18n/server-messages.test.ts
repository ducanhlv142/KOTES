import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SERVER_MESSAGES, translateMessage } from "./server-messages";
import { eventInputSchema } from "@/modules/events/schema";
import { personInputSchema } from "@/modules/people/schema";

const VI = /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i;

describe("dịch câu của máy chủ", () => {
  it("mọi câu có đủ 5 thứ tiếng, giữ đủ phần thay đổi", () => {
    for (const row of SERVER_MESSAGES) {
      const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
      for (const s of row) {
        expect(s.trim(), row[0]).not.toBe("");
        expect(holes(s), row[0]).toBe(holes(row[0]));
      }
    }
  });

  it("câu cố định, câu có phần thay đổi, câu mặc định của Zod", () => {
    expect(translateMessage("vi", "Cần tiêu đề")).toBe("Cần tiêu đề");
    expect(translateMessage("en", "Cần tiêu đề")).toBe("Enter a name");
    expect(translateMessage("en", "Link này dành cho a@b.vn. Hãy đăng nhập bằng email đó.")).toBe(
      "This link is for a@b.vn. Sign in with that address.",
    );
    expect(translateMessage("vi", "Too big: expected number to be <=2100")).toBe(
      "Dữ liệu không hợp lệ",
    );
  });

  it("lỗi thật của form sự kiện và người thân đều dịch được", () => {
    const base = { title: "x", kind: "custom", recurrence: "yearly" };
    const bad = [
      { ...base, calendar: "solar", day: 31, month: 4 },
      { ...base, calendar: "solar", day: 30, month: 2, year: 2027 },
      { ...base, calendar: "solar", day: 1, month: 4, recurrence: "once" },
      { ...base, calendar: "lunar", day: 31, month: 4 },
      { ...base, calendar: "lunar", day: 1, month: 5, year: 2025, isLeapMonth: true },
      { ...base, calendar: "lunar", day: 1, month: 5, year: 2026, isLeapMonth: true },
      { ...base, calendar: "lunar", day: 30, month: 6, year: 2025, isLeapMonth: true },
      { ...base, title: "", calendar: "lunar", day: 1, month: 5 },
    ].map((v) => eventInputSchema.safeParse(v));
    const people = [
      { fullName: "" },
      { fullName: "A", birthDay: 3 },
      {
        fullName: "A",
        deathCalendar: "lunar",
        deathDay: 1,
        deathMonth: 5,
        deathYear: 2025,
        deathIsLeap: true,
      },
      { fullName: "A", fatherId: "1", motherId: "1" },
    ].map((v) => personInputSchema.safeParse(v));
    for (const r of [...bad, ...people]) {
      expect(r.success).toBe(false);
      for (const i of r.error!.issues) expect(translateMessage("en", i.message)).not.toMatch(VI);
    }
  });

  it("mọi HttpError viết cố định trong code đều có bản dịch", () => {
    const files = [
      "src/lib/http.ts",
      "src/modules/family/service.ts",
      "src/modules/family/rules.ts",
      "src/modules/events/service.ts",
      "src/modules/events/assignments.ts",
      "src/modules/ai/quota.ts",
      "src/modules/divination/service.ts",
      "src/app/api/import/route.ts",
      "src/app/api/ai/vision/route.ts",
      "src/app/(app)/family/actions.ts",
      "src/app/(app)/events/actions.ts",
      "src/app/(app)/people/actions.ts",
    ];
    for (const f of files) {
      const src = readFileSync(f, "utf8");
      const found = src.matchAll(
        /(?:HttpError\(\d+, |notFound\(|forbidden\(|what = |error: |return )"([^"]+)"/g,
      );
      for (const [, msg] of found)
        if (VI.test(msg)) expect(translateMessage("en", msg), `${f}: ${msg}`).not.toMatch(VI);
    }
  });
});
