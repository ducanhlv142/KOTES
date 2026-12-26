// Danh sách mô hình lấy từ chính hãng AI, không ghi cứng tên: mô hình mới ra là có ngay.

import { AIError } from "../provider";
import { providerError } from "../local-provider";
import {
  OPENROUTER_FREE,
  PROVIDER_NAMES,
  type AiModel,
  type AiProviderId,
  OPENROUTER_URL,
  OPENAI_API_URL,
} from "./catalog";

export const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/openai";

async function getJson(provider: AiProviderId, url: string, headers: Record<string, string>) {
  let res: Response;
  try {
    res = await fetch(url, { headers, signal: AbortSignal.timeout(15_000) });
  } catch {
    throw new AIError(`Không kết nối được ${PROVIDER_NAMES[provider]}`);
  }
  if (!res.ok) throw providerError(PROVIDER_NAMES[provider], res.status);
  return (await res.json()) as Record<string, unknown>;
}

interface OpenRouterModel {
  id: string;
  name: string;
  created?: number;
  supported_parameters?: string[];
  architecture?: { input_modalities?: string[]; output_modalities?: string[] };
}
const VENDORS = ["anthropic", "openai", "google", "deepseek", "qwen", "x-ai", "meta-llama"];

/** Mô hình miễn phí đứng đầu, rồi vài mô hình mới nhất của các hãng quen thuộc biết gọi công cụ. */
export function pickOpenRouter(list: OpenRouterModel[]): AiModel[] {
  const usable = list.filter(
    (m) =>
      m.supported_parameters?.includes("tools") &&
      (m.architecture?.output_modalities ?? ["text"]).every((x) => x === "text"),
  );
  const out: AiModel[] = [
    { id: OPENROUTER_FREE, name: "Miễn phí (OpenRouter tự chọn)", free: true },
  ];
  const newest = (a: OpenRouterModel, b: OpenRouterModel) => (b.created ?? 0) - (a.created ?? 0);
  for (const v of VENDORS)
    for (const m of usable
      .filter((x) => x.id.startsWith(`${v}/`) && !x.id.endsWith(":free"))
      .sort(newest)
      .slice(0, 5))
      out.push({ id: m.id, name: m.name });
  for (const m of usable
    .filter((x) => x.id.endsWith(":free"))
    .sort(newest)
    .slice(0, 12))
    out.push({ id: m.id, name: m.name, free: true });
  return out;
}

const SKIP =
  /embed|tts|whisper|audio|image|realtime|moderation|dall|sora|veo|imagen|live|transcribe|search|instruct|computer|codex|aqa|robotics/i;

export async function listModels(provider: AiProviderId, token: string): Promise<AiModel[]> {
  const bearer = { authorization: `Bearer ${token}` };
  if (provider === "openrouter") {
    const j = await getJson(provider, `${OPENROUTER_URL}/api/v1/models`, {});
    return pickOpenRouter((j.data as OpenRouterModel[] | undefined) ?? []);
  }
  if (provider === "chatgpt") {
    const j = await getJson(provider, `${OPENAI_API_URL}/v1/models`, bearer);
    const all = (j.models ?? []) as { slug: string; display_name?: string; visibility?: string }[];
    return all
      .filter((m) => m.visibility === "list")
      .map((m) => ({ id: m.slug, name: m.display_name ?? m.slug }));
  }
  if (provider === "anthropic") {
    const j = await getJson(provider, "https://api.anthropic.com/v1/models?limit=50", {
      "x-api-key": token,
      "anthropic-version": "2023-06-01",
    });
    return ((j.data ?? []) as { id: string; display_name?: string }[]).map((m) => ({
      id: m.id,
      name: m.display_name ?? m.id,
    }));
  }
  const url = provider === "gemini" ? `${GEMINI_BASE}/models` : `${OPENAI_API_URL}/v1/models`;
  const j = await getJson(provider, url, bearer);
  return ((j.data ?? []) as { id: string; created?: number }[])
    .map((m) => ({ ...m, id: m.id.replace(/^models\//, "") }))
    .filter(
      (m) => (provider === "gemini" ? /^gemini-/ : /^(gpt|o\d)/).test(m.id) && !SKIP.test(m.id),
    )
    .sort(
      (a, b) =>
        (b.created ?? 0) - (a.created ?? 0) || b.id.localeCompare(a.id, "en", { numeric: true }),
    )
    .slice(0, 30)
    .map((m) => ({ id: m.id, name: m.id }));
}

/** Mô hình đặt sẵn: loại cân bằng của từng hãng nếu có, không thì cái đầu danh sách. */
export function defaultModel(provider: AiProviderId, models: AiModel[]): string | null {
  const prefer: Partial<Record<AiProviderId, RegExp>> = {
    gemini: /^gemini-[\d.]+-flash$/,
    anthropic: /sonnet/,
    openai: /^gpt-[\d.]+(-mini)?$/,
  };
  const re = prefer[provider];
  return (re && models.find((m) => re.test(m.id))?.id) ?? models[0]?.id ?? null;
}
