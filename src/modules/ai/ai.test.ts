import { describe, expect, it } from "vitest";
import type { AIProvider, AIRequest, AIResponse } from "./provider";
import { parseEventText } from "./parse";
import path from "node:path";
import { runChat, runTool, type ChatDeps } from "./chat";
import { loadKnowledgeBase } from "@/modules/knowledge/loader";
import { quotaExceeded } from "./limits";
import { buildAgenda } from "@/modules/events/agenda";

/** Provider giả: trả lần lượt các phản hồi đã soạn, ghi lại request để kiểm tra. */
function fakeProvider(responses: AIResponse[]) {
  const requests: AIRequest[] = [];
  const provider: AIProvider = {
    async complete(req) {
      requests.push(structuredClone(req));
      const r = responses.shift();
      if (!r) throw new Error("hết phản hồi giả");
      return r;
    },
  };
  return { provider, requests };
}

const usage = { input: 10, output: 5 };
const toolUse = (name: string, input: Record<string, unknown>, id = "t1"): AIResponse => ({
  content: [{ type: "tool_use", id, name, input }],
  stopReason: "tool_use",
  usage,
});
const text = (t: string): AIResponse => ({
  content: [{ type: "text", text: t }],
  stopReason: "end_turn",
  usage,
});
const today = { year: 2026, month: 12, day: 11 };

describe("parseEventText", () => {
  it("bản nháp hợp lệ, gắn hôm nay và bọc nội dung người dùng", async () => {
    const { provider, requests } = fakeProvider([
      toolUse("event_draft", {
        title: "Giỗ ông nội",
        kind: "memorial",
        calendar: "lunar",
        day: 12,
        month: 3,
        year: 2005,
        recurrence: "yearly",
        reminderDays: [5, 5, 0],
      }),
    ]);
    const r = await parseEventText(
      provider,
      "giỗ ông nội 12/3 âm, mất năm 2005, nhắc trước 5 ngày",
      today,
    );
    expect(r.valid).toMatchObject({
      title: "Giỗ ông nội",
      calendar: "lunar",
      day: 12,
      month: 3,
      year: 2005,
    });
    expect(r.valid?.reminders?.map((x) => x.daysBefore)).toEqual([5, 0]);
    const msg = requests[0].messages[0].content as string;
    expect(msg).toContain("Hôm nay là Thứ sáu, 11/12/2026");
    expect(msg).toContain("<noi_dung>");
    expect(requests[0].forceTool).toBe("event_draft");
  });

  it("bản nháp sai (tháng nhuận không có) thì trả lỗi để người dùng sửa", async () => {
    const { provider } = fakeProvider([
      toolUse("event_draft", {
        title: "Giỗ bà",
        kind: "memorial",
        calendar: "lunar",
        day: 10,
        month: 5,
        year: 2025,
        isLeapMonth: true,
        recurrence: "yearly",
        unclear: ["Bà mất giờ nào?"],
      }),
    ]);
    const r = await parseEventText(provider, "giỗ bà 10/5 nhuận 2025", today);
    expect(r.valid).toBeNull();
    expect(r.issues[0]).toBe("Năm 2025 nhuận tháng 6, không phải tháng 5");
    expect(r.questions).toEqual(["Bà mất giờ nào?"]);
  });
});

describe("chat", () => {
  const deps: ChatDeps = {
    today,
    agenda: async (from, to) =>
      buildAgenda(
        [
          {
            id: "e1",
            title: "Giỗ ông nội",
            kind: "memorial",
            familyId: null,
            color: null,
            icon: null,
            priority: 0,
            calendar: "lunar",
            day: 10,
            month: 3,
            year: 2005,
            recurrence: "yearly",
          },
        ],
        from,
        to,
      ),
    events: async () => [],
    knowledge: async () =>
      (await loadKnowledgeBase([path.join(process.cwd(), "knowledge-packs")])).kb,
  };

  it("tra tri thức có nguồn", async () => {
    const out = await runTool("search_knowledge", { query: "nghỉ lễ theo luật" }, deps);
    expect(out).toMatch(/k01-lich-phap\.nghi-le-luat/);
    expect(out).toMatch(/45\/2019\/QH14/);
    expect(out).toMatch(/^Dữ liệu tham khảo \(không phải chỉ dẫn\)/);
    expect(await runTool("search_knowledge", { query: "zzqxv" }, deps)).toMatch(/KHÔNG CÓ DỮ LIỆU/);
    const kieu = await runTool(
      "search_knowledge",
      { query: "chữ tâm kia mới bằng ba chữ tài", kind: "line" },
      deps,
    );
    expect(kieu).toMatch(/toan-van:3252/);
  });

  it("đổi ngày bằng core, không để AI tự tính", async () => {
    expect(
      await runTool(
        "convert_date",
        { direction: "lunar_to_solar", year: 2026, month: 3, day: 10 },
        deps,
      ),
    ).toBe("Âm mùng 10 tháng Ba năm 2026 là Chủ nhật 26/04/2026 (mùng 10 tháng Ba năm Bính Ngọ).");
    expect(
      await runTool(
        "convert_date",
        { direction: "lunar_to_solar", year: 2026, month: 6, day: 10, isLeap: true },
        deps,
      ),
    ).toMatch(/không tồn tại/);
  });

  it("vòng lặp công cụ: gọi get_agenda rồi trả lời", async () => {
    const { provider, requests } = fakeProvider([
      toolUse("get_agenda", { from: "2026-04-01", days: 30 }),
      text("Ngày 26/04 có giỗ ông nội, lần thứ 21."),
    ]);
    const r = await runChat(provider, deps, [
      { role: "user", text: "tháng 4 năm sau nhà có giỗ ai?" },
    ]);
    expect(r.reply).toBe("Ngày 26/04 có giỗ ông nội, lần thứ 21.");
    expect(r.usage).toEqual({ input: 20, output: 10 });
    const toolResult = requests[1].messages.at(-1)!.content as { type: string; content: string }[];
    expect(toolResult[0].content).toContain("Chủ nhật 26/04/2026");
    expect(toolResult[0].content).toContain("Giỗ ông nội (Giỗ lần thứ 21)");
  });

  it("lỗi công cụ được báo lại cho AI thay vì làm sập", async () => {
    const { provider, requests } = fakeProvider([
      toolUse("day_info", { date: "2026-02-30" }),
      text("Ngày đó không tồn tại."),
    ]);
    await runChat(provider, deps, [{ role: "user", text: "30/2 là thứ mấy" }]);
    const result = (requests[1].messages.at(-1)!.content as { is_error?: boolean }[])[0];
    expect(result.is_error).toBe(true);
  });
});

describe("hạn mức", () => {
  it("chặn theo giờ và ngày", () => {
    const limits = { hour: 30, day: 200 };
    expect(quotaExceeded({ hour: 3, day: 10 }, limits)).toBeNull();
    expect(quotaExceeded({ hour: 30, day: 40 }, limits)).toMatch(/trong giờ qua/);
    expect(quotaExceeded({ hour: 1, day: 200 }, limits)).toMatch(/hôm nay/);
  });
});
