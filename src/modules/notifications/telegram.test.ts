import { describe, expect, it } from "vitest";
import { makeLinkCode, verifyLinkCode } from "./telegram-link";
import { handleBotText, type BotDeps } from "./telegram-bot";

const SECRET = "s3cret";

describe("mã kết nối Telegram", () => {
  it("hợp lệ, vừa giới hạn /start, hết hạn sau 30 phút, chống sửa", () => {
    const now = Date.UTC(2026, 11, 11);
    const code = makeLinkCode("cmabc123xyz0000000000000", SECRET, now);
    expect(code.length).toBeLessThanOrEqual(64);
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(verifyLinkCode(code, SECRET, now + 60_000)).toBe("cmabc123xyz0000000000000");
    expect(verifyLinkCode(code, SECRET, now + 31 * 60_000)).toBeNull();
    expect(verifyLinkCode(code, "khac", now)).toBeNull();
    expect(verifyLinkCode(code.replace("cmabc", "cmabd"), SECRET, now)).toBeNull();
  });
});

describe("bot", () => {
  const linked = new Map<string, string>();
  const deps: BotDeps = {
    verifyCode: (c) => (c === "good" ? "u1" : null),
    linkUser: async (u, c) => void linked.set(c, u),
    unlinkChat: async (c) => linked.delete(c),
    userForChat: async (c) =>
      linked.has(c) ? { id: linked.get(c)!, today: { year: 2026, month: 4, day: 20 } } : null,
    agenda: async () => [],
  };
  it("kết nối, tra cứu, hủy", async () => {
    expect(await handleBotText("9", "/start bad", deps)).toMatch(/không hợp lệ/);
    expect(await handleBotText("9", "/saptoi", deps)).toMatch(/Chưa kết nối/);
    expect(await handleBotText("9", "/start good", deps)).toMatch(/Đã kết nối/);
    expect(await handleBotText("9", "/homnay@KotesBot", deps)).toBe(
      "Thứ hai, 20/04/2026\nÂm lịch: mùng 4 tháng Ba năm Bính Ngọ\nNgày Giáp Tý, tiết Cốc vũ",
    );
    expect(await handleBotText("9", "/saptoi", deps)).toBe("14 ngày tới không có gì cần nhớ.");
    expect(await handleBotText("9", "/huy", deps)).toMatch(/Đã ngừng/);
  });
});
