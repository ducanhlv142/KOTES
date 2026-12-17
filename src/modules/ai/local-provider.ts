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
  const msg = json.choices[0]?.message ?? {};
  const content: ContentBlock[] = [];
  if (msg.content) content.push({ type: "text", text: msg.content });
  for (const c of msg.tool_calls ?? []) {
    let input: Record<string, unknown> = {};
    try {
      input = JSON.parse(c.function.arguments || "{}");
    } catch {
      throw new AIError("Mô hình cục bộ trả về tham số công cụ không phải JSON");
    }
    content.push({ type: "tool_use", id: c.id, name: c.function.name, input });
  }
  const finish = json.choices[0]?.finish_reason ?? "stop";
  return {
    content,
    stopReason:
      finish === "tool_calls" ? "tool_use" : finish === "length" ? "max_tokens" : "end_turn",
    usage: { input: json.usage?.prompt_tokens ?? 0, output: json.usage?.completion_tokens ?? 0 },
  };
}

export class LocalProvider implements AIProvider {
  constructor(
    private baseUrl: string,
    private model: string,
    private apiKey?: string,
    private timeoutMs = 120_000,
  ) {}

  async complete(req: AIRequest): Promise<AIResponse> {
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(this.apiKey ? { authorization: `Bearer ${this.apiKey}` } : {}),
        },
        body: JSON.stringify(toOpenAI(req, this.model)),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      throw new AIError(
        (err as Error).name === "TimeoutError"
          ? "Mô hình cục bộ phản hồi quá lâu"
          : "Không kết nối được mô hình cục bộ",
      );
    }
    if (!res.ok) throw new AIError(`Mô hình cục bộ lỗi ${res.status}`);
    return fromOpenAI(await res.json());
  }
}
