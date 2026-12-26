// Adapter cho mô hình chạy cục bộ qua API kiểu OpenAI (Ollama, llama.cpp server, LM Studio, vLLM…).
// Bật bằng AI_PROVIDER=local, LOCAL_AI_URL (vd http://localhost:11434/v1) và LOCAL_AI_MODEL.

import {
  AIError,
  type AIProvider,
  type AIRequest,
  type AIResponse,
  type ContentBlock,
} from "./provider";

type OAMessage =
  | { role: "system" | "user"; content: string | OAPart[] }
  | { role: "assistant"; content: string | null; tool_calls?: OAToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };
type OAPart = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };
type OAToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };

/** Đổi yêu cầu dạng Anthropic sang dạng OpenAI chat.completions. */
export function toOpenAI(req: AIRequest, model: string) {
  const messages: OAMessage[] = [{ role: "system", content: req.system }];
  for (const m of req.messages) {
    if (typeof m.content === "string") {
      messages.push({ role: m.role, content: m.content } as OAMessage);
      continue;
    }
    if (m.role === "assistant") {
      const text = m.content
        .filter((b) => b.type === "text")
        .map((b) => (b as { text: string }).text)
        .join("\n");
      const calls = m.content.flatMap((b) =>
        b.type === "tool_use"
          ? [
              {
                id: b.id,
                type: "function" as const,
                function: { name: b.name, arguments: JSON.stringify(b.input) },
              },
            ]
          : [],
      );
      messages.push({
        role: "assistant",
        content: text || null,
        ...(calls.length ? { tool_calls: calls } : {}),
      });
      continue;
    }
    const parts: OAPart[] = [];
    for (const b of m.content) {
      if (b.type === "tool_result")
        messages.push({ role: "tool", tool_call_id: b.tool_use_id, content: b.content });
      else if (b.type === "text") parts.push({ type: "text", text: b.text });
      else if (b.type === "image")
        parts.push({
          type: "image_url",
          image_url: { url: `data:${b.source.media_type};base64,${b.source.data}` },
        });
    }
    if (parts.length) messages.push({ role: "user", content: parts });
  }
  return {
    model,
    max_tokens: req.maxTokens ?? 1024,
    messages,
    ...(req.tools
      ? {
          tools: req.tools.map((t) => ({
            type: "function",
            function: { name: t.name, description: t.description, parameters: t.input_schema },
          })),
        }
      : {}),
    ...(req.forceTool
      ? { tool_choice: { type: "function", function: { name: req.forceTool } } }
      : {}),
  };
}

/** Đổi phản hồi OpenAI về khối nội dung dạng Anthropic. */
export function fromOpenAI(json: {
  choices: {
    message: { content?: string | null; tool_calls?: OAToolCall[] };
    finish_reason?: string;
  }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}): AIResponse {
  const msg = json.choices?.[0]?.message ?? {};
  const content: ContentBlock[] = [];
  if (msg.content) content.push({ type: "text", text: msg.content });
  for (const c of msg.tool_calls ?? []) {
    let input: Record<string, unknown> = {};
    try {
      input = JSON.parse(c.function.arguments || "{}");
    } catch {
      throw new AIError("Mô hình trả về tham số công cụ không phải JSON");
    }
    content.push({ type: "tool_use", id: c.id, name: c.function.name, input });
  }
  const finish = json.choices?.[0]?.finish_reason ?? "stop";
  return {
    content,
    stopReason:
      finish === "tool_calls" ? "tool_use" : finish === "length" ? "max_tokens" : "end_turn",
    usage: { input: json.usage?.prompt_tokens ?? 0, output: json.usage?.completion_tokens ?? 0 },
  };
}

/** Lời báo khi hãng AI từ chối, nói rõ người dùng cần làm gì. */
export function providerError(name: string, status: number): AIError {
  if (status === 401 || status === 403)
    return new AIError(`${name} không nhận đăng nhập nữa. Vào Cài đặt, mục AI để nối lại.`, 502);
  if (status === 402) return new AIError(`Tài khoản ${name} đã hết tiền hoặc hết hạn mức.`, 502);
  if (status === 429)
    return new AIError(`${name} báo đã dùng nhiều quá, thử lại sau ít phút.`, 503);
  return new AIError(`${name} lỗi ${status}`);
}

/** Mô hình nhỏ đôi khi viết JSON ra thành chữ thay vì gọi công cụ được yêu cầu: nhặt lại. */
export function rescueTool(req: AIRequest, res: AIResponse): AIResponse {
  if (!req.forceTool || res.content.some((b) => b.type === "tool_use")) return res;
  const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("\n");
  const from = text.indexOf("{");
  const to = text.lastIndexOf("}");
  if (from < 0 || to <= from) return res;
  try {
    const input = JSON.parse(text.slice(from, to + 1)) as Record<string, unknown>;
    return { ...res, content: [{ type: "tool_use", id: "text", name: req.forceTool, input }] };
  } catch {
    return res;
  }
}

export class LocalProvider implements AIProvider {
  constructor(
    private baseUrl: string,
    private model: string,
    private apiKey?: string,
    private timeoutMs = 120_000,
    /** Tên hiện trong lời báo lỗi, và phần thêm vào thân yêu cầu cho từng hãng. */
    private opts: { name?: string; minTokens?: number; extra?: Record<string, unknown> } = {},
  ) {}

  async complete(req: AIRequest): Promise<AIResponse> {
    const name = this.opts.name ?? "Mô hình cục bộ";
    const body = toOpenAI(req, this.model);
    // Mô hình biết suy luận tính cả phần nghĩ vào giới hạn, nên chừa thêm chỗ cho câu trả lời.
    body.max_tokens = Math.max(body.max_tokens, this.opts.minTokens ?? 0);
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(this.apiKey ? { authorization: `Bearer ${this.apiKey}` } : {}),
        },
        body: JSON.stringify({ ...body, ...this.opts.extra }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      throw new AIError(
        (err as Error).name === "TimeoutError"
          ? `${name} phản hồi quá lâu`
          : `Không kết nối được ${name}`,
      );
    }
    if (!res.ok) throw providerError(name, res.status);
    return rescueTool(req, fromOpenAI(await res.json()));
  }
}
