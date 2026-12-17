// Nạp gói tri thức từ thư mục `knowledge-packs/` (và KNOWLEDGE_PACKS_DIR nếu có).
// Gói sai định dạng bị bỏ qua, lỗi ghi lại để `pnpm knowledge:check` báo.

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { KnowledgeBase } from "./base";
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
      if (parsed.success) result.packs.push({ pack: parsed.data, file });
      else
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
