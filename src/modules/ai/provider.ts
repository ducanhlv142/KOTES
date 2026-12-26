// Tầng AI trừu tượng. Mặc định gọi Claude API qua fetch (không phụ thuộc SDK) — đổi nhà cung cấp chỉ cần implement AIProvider.

import { env } from "@/lib/env";
import { LocalProvider, providerError } from "./local-provider";

export type ContentBlock =
  | { type: "text"; text: string }
  | { type: "image"; source: { type: "base64"; media_type: string; data: string } }
  | { type: "tool_use"; id: string; name: string; input: Record<string, unknown> }
  | { type: "tool_result"; tool_use_id: string; content: string; is_error?: boolean };

export interface AIMessage {
  role: "user" | "assistant";
  content: string | ContentBlock[];
}

export interface AITool {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

export interface AIRequest {
  system: string;
  messages: AIMessage[];
  tools?: AITool[];
  /** Bắt buộc gọi đúng một tool (để lấy JSON có cấu trúc). */
  forceTool?: string;
  maxTokens?: number;
}

export interface AIResponse {
  content: ContentBlock[];
  stopReason: string;
  usage: { input: number; output: number };
}

export interface AIProvider {
  complete(req: AIRequest): Promise<AIResponse>;
}

export class AIError extends Error {
  constructor(
    message: string,
    public status = 502,
  ) {
    super(message);
  }
}

export class AnthropicProvider implements AIProvider {
  constructor(
    private apiKey: string,
    private model: string,
    private timeoutMs = 45_000,
    /** Khoá do người dùng tự nối: lỗi khoá thì chỉ họ chỗ nối lại. */
    private own = false,
  ) {}

  async complete(req: AIRequest): Promise<AIResponse> {
    let res: Response;
    try {
      res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": this.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: req.maxTokens ?? 1024,
          system: req.system,
          messages: req.messages,
          ...(req.tools ? { tools: req.tools } : {}),
          ...(req.forceTool ? { tool_choice: { type: "tool", name: req.forceTool } } : {}),
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      throw new AIError(
        (err as Error).name === "TimeoutError"
          ? "AI phản hồi quá lâu"
          : "Không kết nối được dịch vụ AI",
      );
    }
    if (!res.ok) {
      if (this.own) throw providerError("Claude", res.status);
      const detail = await res.text().catch(() => "");
      if (res.status === 429)
        throw new AIError("Dịch vụ AI đang quá tải, thử lại sau ít phút", 503);
      // Chi tiết lỗi của khoá máy chủ chỉ ghi vào nhật ký, không gửi xuống trình duyệt.
      console.error(`Claude API ${res.status}: ${detail.slice(0, 300)}`);
      throw new AIError("Dịch vụ AI lỗi, thử lại sau ít phút");
    }
    const json = (await res.json()) as {
      content: ContentBlock[];
      stop_reason: string;
      usage: { input_tokens: number; output_tokens: number };
    };
    return {
      content: json.content,
      stopReason: json.stop_reason,
      usage: { input: json.usage.input_tokens, output: json.usage.output_tokens },
    };
  }
}

let provider: AIProvider | null | undefined;

/** Provider đang dùng; null nếu chưa cấu hình ANTHROPIC_API_KEY. Test có thể thay bằng setProvider. */
export function getProvider(): AIProvider | null {
  if (provider === undefined) {
    if (env.AI_PROVIDER === "local")
      provider =
        env.LOCAL_AI_URL && env.LOCAL_AI_MODEL
          ? new LocalProvider(env.LOCAL_AI_URL, env.LOCAL_AI_MODEL, env.LOCAL_AI_KEY)
          : null;
    else
      provider = env.ANTHROPIC_API_KEY
        ? new AnthropicProvider(env.ANTHROPIC_API_KEY, env.AI_MODEL)
        : null;
  }
  return provider;
}

export function setProvider(p: AIProvider | null) {
  provider = p;
}

export function firstToolInput(res: AIResponse, name: string): Record<string, unknown> {
  const block = res.content.find((b) => b.type === "tool_use" && b.name === name);
  if (!block || block.type !== "tool_use") throw new AIError("AI không trả về đúng định dạng");
  return block.input;
}

export function textOf(res: AIResponse): string {
  return res.content
    .filter((b): b is { type: "text"; text: string } => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
}
