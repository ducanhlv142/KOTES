// Nạp gói tri thức từ thư mục `knowledge-packs/` (và KNOWLEDGE_PACKS_DIR nếu có).
// Gói sai định dạng bị bỏ qua, lỗi ghi lại để `pnpm knowledge:check` báo.

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { KnowledgeBase } from "./base";
import { checksumMismatches, scanInjection } from "./integrity";
import { fileVectorCache, hybridSearch, OpenAICompatibleEmbedder, SemanticIndex } from "./semantic";
import { packSchema, type KnowledgePack } from "./schema";

export interface LoadResult {
  packs: { pack: KnowledgePack; file: string }[];
  errors: { file: string; message: string }[];
}

export async function loadPackDir(dir: string): Promise<LoadResult> {
  const result: LoadResult = { packs: [], errors: [] };
  let files: string[];
  try {
    files = (await readdir(dir)).filter((f) => f.endsWith(".json")).sort();
  } catch {
    return result;
  }
  for (const f of files) {
    const file = path.join(dir, f);
    try {
      const parsed = packSchema.safeParse(JSON.parse(await readFile(file, "utf8")));
      if (parsed.success) {
        // Gói bị sửa sau khi đóng dấu, hoặc chứa câu nhắm vào AI, thì không nạp.
        const tampered = checksumMismatches(parsed.data);
        const injected = scanInjection(parsed.data);
        if (tampered.length)
          result.errors.push({
            file,
            message: `Checksum không khớp: ${tampered.slice(0, 5).join(", ")}`,
          });
        else if (injected.length)
          result.errors.push({
            file,
            message: `Nội dung không an toàn: ${injected.slice(0, 5).join("; ")}`,
          });
        else result.packs.push({ pack: parsed.data, file });
      } else
        result.errors.push({
          file,
          message: parsed.error.issues
            .slice(0, 8)
            .map((i) => `${i.path.join(".")}: ${i.message}`)
            .join("; "),
        });
    } catch (err) {
      result.errors.push({ file, message: (err as Error).message });
    }
  }
  return result;
}

export const BUILT_IN_DIR = path.join(process.cwd(), "knowledge-packs");

export async function loadKnowledgeBase(dirs: string[]): Promise<{
  kb: KnowledgeBase;
  errors: LoadResult["errors"];
}> {
  const kb = new KnowledgeBase();
  const errors: LoadResult["errors"] = [];
  for (const [i, dir] of dirs.entries()) {
    const r = await loadPackDir(dir);
    errors.push(...r.errors);
    for (const { pack, file } of r.packs) kb.add(pack, i === 0 ? "built-in" : file);
  }
  return { kb, errors };
}

let cached: Promise<KnowledgeBase> | null = null;

/** Kho tri thức dùng chung trên máy chủ (nạp một lần). */
export function getKnowledge(): Promise<KnowledgeBase> {
  cached ??= (async () => {
    const extra = process.env.KNOWLEDGE_PACKS_DIR;
    const { kb, errors } = await loadKnowledgeBase(extra ? [BUILT_IN_DIR, extra] : [BUILT_IN_DIR]);
    for (const e of errors) console.warn(`[knowledge] ${e.file}: ${e.message}`);
    for (const w of kb.warnings) console.warn(`[knowledge] ${w}`);
    return kb;
  })();
  return cached;
}

/** Cho test: xóa bộ nhớ đệm. */
export function resetKnowledgeCache() {
  cached = null;
}

let semantic: Promise<SemanticIndex | null> | null = null;
let semanticFailedAt = 0;
/** Mô hình embedding lỗi thì chờ 5 phút mới thử dựng lại, để mỗi lượt tìm không phải chờ. */
const SEMANTIC_RETRY_MS = 5 * 60_000;

/**
 * Chỉ mục ngữ nghĩa nếu có mô hình embedding cục bộ (LOCAL_AI_URL + LOCAL_EMBED_MODEL).
 * Lỗi khi dựng thì trả null để tìm kiếm quay về BM25.
 */
export function getSemanticIndex(): Promise<SemanticIndex | null> {
  if (!semantic && Date.now() - semanticFailedAt < SEMANTIC_RETRY_MS) return Promise.resolve(null);
  semantic ??= (async () => {
    const url = process.env.LOCAL_AI_URL;
    const model = process.env.LOCAL_EMBED_MODEL;
    if (!url || !model) return null;
    try {
      const embedder = new OpenAICompatibleEmbedder(url, model, { key: process.env.LOCAL_AI_KEY });
      const file = path.join(
        process.cwd(),
        "knowledge",
        "indexes",
        `${embedder.id.replace(/[^a-zA-Z0-9.-]+/g, "_")}.json`,
      );
      return await SemanticIndex.build(await getKnowledge(), embedder, await fileVectorCache(file));
    } catch (err) {
      console.warn(`[knowledge] không dựng được chỉ mục ngữ nghĩa: ${(err as Error).message}`);
      semantic = null;
      semanticFailedAt = Date.now();
      return null;
    }
  })();
  return semantic;
}

/** Tìm trong kho: lai BM25 + ngữ nghĩa khi có mô hình embedding, nếu không thì BM25. */
export async function searchKnowledge(
  query: string,
  opts: { limit?: number; kind?: "entry" | "line"; packId?: string } = {},
) {
  return hybridSearch(await getKnowledge(), query, { ...opts, semantic: await getSemanticIndex() });
}
