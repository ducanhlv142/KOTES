import { describe, expect, it } from "vitest";
import { seal, unseal } from "@/lib/secret-box";
import { fromEvents, toResponses } from "../responses-provider";
import { rescueTool } from "../local-provider";
import { defaultModel, pickOpenRouter } from "./models";
import {
  canReturn,
  challengeOf,
  chatgptUrl,
  CHATGPT_REGISTER,
  hostIdOf,
  isThisMachine,
  matches,
  newPending,
  openRouterUrl,
  originOf,
} from "./oauth";

describe("cất khoá", () => {
  it("mở lại đúng; sai mục đích, sai bí mật hoặc bị sửa thì không mở được", () => {
    const box = seal({ token: "sk-abc" }, "ai", "bí mật");
    expect(box).not.toContain("sk-abc");
    expect(unseal(box, "ai", "bí mật")).toEqual({ token: "sk-abc" });
    expect(unseal(box, "khác", "bí mật")).toBeNull();
    expect(unseal(box, "ai", "bí mật khác")).toBeNull();
    expect(
      unseal(box.slice(0, -2) + (box.endsWith("AA") ? "BB" : "AA"), "ai", "bí mật"),
    ).toBeNull();
    expect(unseal("rác", "ai", "bí mật")).toBeNull();
  });
});

describe("đăng nhập hãng AI", () => {
  const p = newPending({
    provider: "openrouter",
    userId: "u1",
    redirectUri: "https://a.vn/x",
    clientId: "",
  });

  it("chỉ nhận lại đúng người, đúng hãng, đúng phiên, còn hạn", () => {
    const got = { provider: "openrouter", userId: "u1", state: p.state };
    expect(matches(p, got)).toBe(true);
    expect(matches(null, got)).toBe(false);
    expect(matches(p, { ...got, userId: "u2" })).toBe(false);
    expect(matches(p, { ...got, state: "khac" })).toBe(false);
    expect(matches(p, { ...got, state: null })).toBe(false);
    expect(matches(p, { ...got, provider: "chatgpt" })).toBe(false);
    expect(matches(p, got, p.at + 601_000)).toBe(false);
  });

  it("link đăng nhập có mã thử PKCE nhưng không lộ mã gốc", () => {
    const u = new URL(openRouterUrl("https://openrouter.ai", p));
    expect(u.searchParams.get("code_challenge")).toBe(challengeOf(p.verifier));
    expect(u.searchParams.get("callback_url")).toBe("https://a.vn/x");
    expect(u.toString()).not.toContain(p.verifier);
    const first = new URL(
      chatgptUrl("https://auth.openai.com", { ...p, clientId: CHATGPT_REGISTER }, hostIdOf("s")),
    );
    expect(first.searchParams.get("agent_name_hint")).toBe("KOTES");
    const again = new URL(
      chatgptUrl("https://auth.openai.com", { ...p, clientId: "oaiapp_1" }, hostIdOf("s")),
    );
    expect(again.searchParams.has("agent_name_hint")).toBe(false);
    expect(hostIdOf("s")).toMatch(
      /^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it("ChatGPT chỉ nối khi mở ngay trên máy đang chạy, không qua tunnel hay mạng nhà", () => {
    const h = (o: Record<string, string>) => new Headers(o);
    expect(isThisMachine(h({ host: "localhost:3000" }))).toBe(true);
    expect(isThisMachine(h({ host: "127.0.0.1:3000" }))).toBe(true);
    expect(isThisMachine(h({ host: "192.168.1.5:3000" }))).toBe(false);
    expect(isThisMachine(h({ host: "x.trycloudflare.com", "x-forwarded-proto": "https" }))).toBe(
      false,
    );
    expect(isThisMachine(h({ host: "localhost:3000", "x-forwarded-host": "a.vn" }))).toBe(false);
    expect(isThisMachine(h({ host: "localhost:3000", "cf-ray": "1" }))).toBe(false);
    expect(canReturn(originOf(h({ host: "192.168.1.5:3000", "x-forwarded-proto": "http" })))).toBe(
      false,
    );
    expect(canReturn(originOf(h({ host: "a.vn", "x-forwarded-proto": "https" })))).toBe(true);
  });
});

describe("mô hình", () => {
  it("OpenRouter: miễn phí đứng đầu, chỉ lấy mô hình biết gọi công cụ, mới trước", () => {
    const m = (id: string, created: number, tools = true) => ({
      id,
      name: id,
      created,
      supported_parameters: tools ? ["tools"] : [],
    });
    const ids = pickOpenRouter([
      m("openai/cu", 1),
      m("openai/moi", 2),
      m("openai/khong-tool", 3, false),
      m("hang-la/x", 9),
      m("hang-la/y:free", 9),
    ]).map((x) => x.id);
    expect(ids).toEqual(["openrouter/free", "openai/moi", "openai/cu", "hang-la/y:free"]);
  });
  it("chọn sẵn loại cân bằng, không có thì cái đầu", () => {
    const l = (...ids: string[]) => ids.map((id) => ({ id, name: id }));
    expect(defaultModel("gemini", l("gemini-9-pro", "gemini-9-flash"))).toBe("gemini-9-flash");
    expect(defaultModel("anthropic", l("claude-opus-9", "claude-sonnet-9"))).toBe(
      "claude-sonnet-9",
    );
    expect(defaultModel("chatgpt", l("a", "b"))).toBe("a");
    expect(defaultModel("openai", [])).toBeNull();
  });
});

describe("OpenAI Responses", () => {
  it("đổi yêu cầu: không gửi giới hạn chữ, giữ cặp gọi công cụ và kết quả", () => {
    const b = toResponses(
      {
        system: "S",
        messages: [
          { role: "user", content: "hỏi" },
          {
            role: "assistant",
            content: [{ type: "tool_use", id: "c", name: "f", input: { a: 1 } }],
          },
          { role: "user", content: [{ type: "tool_result", tool_use_id: "c", content: "ok" }] },
        ],
        maxTokens: 10,
      },
      "m",
    );
    expect(b).toMatchObject({ store: false, stream: true, instructions: "S" });
    expect(JSON.stringify(b)).not.toContain("max");
    expect(b.input.slice(1)).toEqual([
      { type: "function_call", call_id: "c", name: "f", arguments: '{"a":1}' },
      { type: "function_call_output", call_id: "c", output: "ok" },
    ]);
  });

  const sse = (...e: object[]) => e.map((x) => `event: x\ndata: ${JSON.stringify(x)}\n\n`).join("");
  it("đọc luồng: chữ và gọi công cụ", () => {
    const item = { type: "function_call", call_id: "c", name: "f", arguments: '{"a":2}' };
    const r = fromEvents(
      sse(
        { type: "response.output_text.delta", delta: "Chào" },
        { type: "response.output_item.done", item },
        { type: "response.completed", response: { output: [], usage: { input_tokens: 3 } } },
      ),
    );
    expect(r.content).toEqual([{ type: "tool_use", id: "c", name: "f", input: { a: 2 } }]);
    expect(r.usage.input).toBe(3);
    const t = fromEvents(
      sse(
        { type: "response.output_text.delta", delta: "Chào" },
        { type: "response.completed", response: {} },
      ),
    );
    expect(t.content).toEqual([{ type: "text", text: "Chào" }]);
  });
  it("đứt giữa chừng hoặc hết lượt thì báo lỗi, không trả nửa câu", () => {
    expect(() => fromEvents(sse({ type: "response.output_text.delta", delta: "Ch" }))).toThrow(
      /ngắt/,
    );
    const code = "subscription_sharing_usage_limit_exceeded";
    expect(() =>
      fromEvents(sse({ type: "response.failed", response: { error: { code } } })),
    ).toThrow(/hết lượt/);
  });
  it("mô hình viết JSON ra chữ thì vẫn nhặt được", () => {
    const base = { stopReason: "end_turn", usage: { input: 0, output: 0 } };
    const req = { system: "", messages: [], forceTool: "f" };
    const text = 'Đây:\n```json\n{"a":1}\n```';
    expect(
      rescueTool(req, { ...base, content: [{ type: "text", text }] }).content[0],
    ).toMatchObject({
      type: "tool_use",
      input: { a: 1 },
    });
    expect(
      rescueTool(req, { ...base, content: [{ type: "text", text: "không" }] }).content[0].type,
    ).toBe("text");
  });
});
