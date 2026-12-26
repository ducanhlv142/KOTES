// OpenAI Responses API: dùng cho gói ChatGPT của người dùng (token) và cho khoá OpenAI.
// Gói ChatGPT bắt buộc store=false, stream=true và không nhận max_output_tokens.

import { providerError, rescueTool } from "./local-provider";
import {
  AIError,
  type AIProvider,
  type AIRequest,
  type AIResponse,
  type ContentBlock,
} from "./provider";

type Item = Record<string, unknown>;

export function toResponses(req: AIRequest, model: string) {
  const input: Item[] = [];
  for (const m of req.messages) {
    if (typeof m.content === "string") {
      input.push({ role: m.role, content: m.content });
      continue;
    }
    const parts: Item[] = [];
    for (const b of m.content) {
      if (b.type === "text")
        parts.push({ type: m.role === "user" ? "input_text" : "output_text", text: b.text });
      else if (b.type === "image")
        parts.push({
          type: "input_image",
          image_url: `data:${b.source.media_type};base64,${b.source.data}`,
        });
    }
    if (parts.length) input.push({ role: m.role, content: parts });
    for (const b of m.content) {
      if (b.type === "tool_use")
        input.push({
          type: "function_call",
          call_id: b.id,
          name: b.name,
          arguments: JSON.stringify(b.input),
        });
      else if (b.type === "tool_result")
        input.push({ type: "function_call_output", call_id: b.tool_use_id, output: b.content });
    }
  }
  return {
    model,
    instructions: req.system,
    input,
    store: false,
    stream: true,
    ...(req.tools
      ? {
          tools: req.tools.map((t) => ({
            type: "function",
            name: t.name,
            description: t.description,
            parameters: t.input_schema,
            strict: false,
          })),
        }
      : {}),
    ...(req.forceTool ? { tool_choice: { type: "function", name: req.forceTool } } : {}),
  };
}

/** Gom luồng sự kiện (SSE) thành một câu trả lời. Chỉ `response.completed` mới tính là xong. */
export function fromEvents(raw: string): AIResponse {
  const items: Item[] = [];
  let deltas = "";
  let done: Item | null = null;
  for (const line of raw.split(/\r?\n/)) {
    if (!line.startsWith("data:")) continue;
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") continue;
    let e: Item;
    try {
      e = JSON.parse(data) as Item;
    } catch {
      continue;
    }
    if (e.type === "response.output_text.delta") deltas += String(e.delta ?? "");
    else if (e.type === "response.output_item.done") items.push(e.item as Item);
    else if (e.type === "response.completed") done = e.response as Item;
    else if (e.type === "response.failed" || e.type === "error") {
      const err = ((e.response as Item | undefined)?.error ?? e.error ?? e) as Item;
      throw (
        limitError(String(err.code ?? "")) ?? new AIError("ChatGPT không trả lời được, thử lại")
      );
    }
  }
  if (!done) throw new AIError("ChatGPT ngắt giữa chừng, thử lại");
  const output = Array.isArray(done.output) && done.output.length ? (done.output as Item[]) : items;
  const content: ContentBlock[] = [];
  for (const it of output) {
    if (it.type === "message")
      for (const p of (it.content as Item[] | undefined) ?? [])
        if (p.type === "output_text") content.push({ type: "text", text: String(p.text ?? "") });
    if (it.type === "function_call") {
      try {
        content.push({
          type: "tool_use",
          id: String(it.call_id),
          name: String(it.name),
          input: JSON.parse(String(it.arguments || "{}")) as Record<string, unknown>,
        });
      } catch {
        throw new AIError("Mô hình trả về tham số công cụ không phải JSON");
      }
    }
  }
  if (!content.length && deltas) content.push({ type: "text", text: deltas });
  const usage = (done.usage ?? {}) as { input_tokens?: number; output_tokens?: number };
  return {
    content,
    stopReason: content.some((b) => b.type === "tool_use") ? "tool_use" : "end_turn",
    usage: { input: usage.input_tokens ?? 0, output: usage.output_tokens ?? 0 },
  };
}

export function limitError(code: string): AIError | null {
  if (code === "subscription_sharing_usage_limit_exceeded")
    return new AIError(
      "Gói ChatGPT của bạn đã hết lượt lúc này. Xem lượt dùng trong ChatGPT.",
      503,
    );
  if (code === "subscription_sharing_user_not_eligible")
    return new AIError("Tài khoản ChatGPT này chưa có gói Plus hoặc Pro nên chưa dùng được ở đây.");
  if (code === "subscription_sharing_invalid_user")
    return new AIError("ChatGPT không nhận đăng nhập nữa. Vào Cài đặt, mục AI để nối lại.");
  return null;
}

export class ResponsesProvider implements AIProvider {
  constructor(
    private base: string,
    private model: string,
    private token: () => Promise<string>,
    private name: string,
    private timeoutMs = 120_000,
  ) {}

  async complete(req: AIRequest): Promise<AIResponse> {
    const token = await this.token();
    try {
      const res = await fetch(`${this.base}/v1/responses`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify(toResponses(req, this.model)),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: { code?: string } } | null;
        throw limitError(j?.error?.code ?? "") ?? providerError(this.name, res.status);
      }
      return rescueTool(req, fromEvents(await res.text()));
    } catch (err) {
      if (err instanceof AIError) throw err;
      throw new AIError(
        (err as Error).name === "TimeoutError"
          ? `${this.name} phản hồi quá lâu`
          : `Không kết nối được ${this.name}`,
      );
    }
  }
}
