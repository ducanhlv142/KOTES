import { describe, expect, it } from "vitest";
import { fromOpenAI, toOpenAI } from "./local-provider";

describe("adapter mô hình cục bộ (API kiểu OpenAI)", () => {
  it("đổi tin nhắn, công cụ, ảnh và kết quả công cụ", () => {
    const body = toOpenAI(
      {
        system: "hệ thống",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: "xem ảnh" },
              { type: "image", source: { type: "base64", media_type: "image/png", data: "AAA" } },
            ],
          },
          {
            role: "assistant",
            content: [
              { type: "tool_use", id: "t1", name: "day_info", input: { date: "2026-12-17" } },
            ],
          },
          {
            role: "user",
            content: [{ type: "tool_result", tool_use_id: "t1", content: "Thứ năm" }],
          },
        ],
        tools: [{ name: "day_info", description: "d", input_schema: { type: "object" } }],
        forceTool: "day_info",
        maxTokens: 50,
      },
      "qwen",
    );
    expect(body.model).toBe("qwen");
    expect(body.messages[0]).toEqual({ role: "system", content: "hệ thống" });
    expect(body.messages[1]).toMatchObject({
      role: "user",
      content: [
        { type: "text" },
        { type: "image_url", image_url: { url: "data:image/png;base64,AAA" } },
      ],
    });
    expect(body.messages[2]).toMatchObject({
      role: "assistant",
      tool_calls: [
        { id: "t1", function: { name: "day_info", arguments: '{"date":"2026-12-17"}' } },
      ],
    });
    expect(body.messages[3]).toEqual({ role: "tool", tool_call_id: "t1", content: "Thứ năm" });
    expect(body.tool_choice).toEqual({ type: "function", function: { name: "day_info" } });
  });

  it("đổi phản hồi về khối nội dung", () => {
    const r = fromOpenAI({
      choices: [
        {
          message: {
            content: "ok",
            tool_calls: [
              { id: "c", type: "function", function: { name: "x", arguments: '{"a":1}' } },
            ],
          },
          finish_reason: "tool_calls",
        },
      ],
      usage: { prompt_tokens: 3, completion_tokens: 4 },
    });
    expect(r.content).toEqual([
      { type: "text", text: "ok" },
      { type: "tool_use", id: "c", name: "x", input: { a: 1 } },
    ]);
    expect(r.stopReason).toBe("tool_use");
    expect(r.usage).toEqual({ input: 3, output: 4 });
  });
});
