// Tìm kiếm ngữ nghĩa (embedding) chạy cục bộ, ghép với BM25 thành tìm kiếm lai.
//
// Bật bằng LOCAL_AI_URL (API kiểu OpenAI, vd Ollama http://localhost:11434/v1) và
// LOCAL_EMBED_MODEL (vd "nomic-embed-text", "bge-m3"). Không cấu hình thì chỉ dùng BM25.
// Vector lưu ở knowledge/indexes/ theo checksum từng mục: dữ liệu đổi thì chỉ tính lại mục đổi,
// không cần huấn luyện lại gì.

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { KnowledgeBase } from "./base";
import { entryChecksum } from "./integrity";
import type { SearchHit } from "./search";

export interface Embedder {
  /** Tên duy nhất của mô hình, dùng làm khóa bộ nhớ đệm. */
  readonly id: string;
  embed(texts: string[]): Promise<number[][]>;
}

/** Gọi /embeddings của máy chủ kiểu OpenAI; thử lại khi lỗi mạng hoặc 5xx. */
export class OpenAICompatibleEmbedder implements Embedder {
  readonly id: string;
  constructor(
    private url: string,
    private model: string,
    private opts: {
      key?: string;
      fetch?: typeof fetch;
      batch?: number;
      retries?: number;
      timeoutMs?: number;
    } = {},
  ) {
    this.id = `${new URL(url).host}/${model}`;
  }

  async embed(texts: string[]): Promise<number[][]> {
    const out: number[][] = [];
    const size = this.opts.batch ?? 32;
    for (let i = 0; i < texts.length; i += size)
      out.push(...(await this.call(texts.slice(i, i + size))));
    return out;
  }

  private async call(input: string[], attempt = 0): Promise<number[][]> {
    const f = this.opts.fetch ?? fetch;
    try {
      const res = await f(`${this.url.replace(/\/$/, "")}/embeddings`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(this.opts.key ? { authorization: `Bearer ${this.opts.key}` } : {}),
        },
        body: JSON.stringify({ model: this.model, input }),
        signal: AbortSignal.timeout(this.opts.timeoutMs ?? 60_000),
      });
      if (res.status >= 500) throw new Error(`HTTP ${res.status}`);
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { fatal: true });
      const json = (await res.json()) as { data: { index: number; embedding: number[] }[] };
      return json.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
    } catch (err) {
      if ((err as { fatal?: boolean }).fatal || attempt >= (this.opts.retries ?? 2)) throw err;
      await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
      return this.call(input, attempt + 1);
    }
  }
}

export interface VectorCache {
  get(key: string): number[] | undefined;
  set(key: string, v: number[]): void;
  save(): Promise<void>;
}

export function memoryVectorCache(): VectorCache {
  const m = new Map<string, number[]>();
  return { get: (k) => m.get(k), set: (k, v) => void m.set(k, v), save: async () => {} };
}

/** Bộ nhớ đệm vector trong một file JSON (knowledge/indexes/<mô hình>.json, không commit). */
export async function fileVectorCache(file: string): Promise<VectorCache> {
  let data: Record<string, number[]> = {};
  try {
    data = JSON.parse(await readFile(file, "utf8"));
  } catch {
    /* chưa có file */
  }
  let dirty = false;
  return {
    get: (k) => data[k],
    set: (k, v) => {
      data[k] = v;
      dirty = true;
    },
    save: async () => {
      if (!dirty) return;
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, JSON.stringify(data));
      dirty = false;
    },
  };
}

function normalize(v: number[]): number[] {
  const n = Math.hypot(...v) || 1;
  return v.map((x) => x / n);
}

const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

export class SemanticIndex {
  private constructor(
    private ids: string[],
    private vectors: number[][],
    private embedder: Embedder,
  ) {}

  /** Nhúng các mục của kho; mục chưa đổi lấy lại từ bộ nhớ đệm. */
  static async build(
    kb: KnowledgeBase,
    embedder: Embedder,
    cache: VectorCache = memoryVectorCache(),
  ) {
    const entries = kb.allEntries();
    const keys = entries.map((e) =>
      createHash("sha256")
        .update(`${embedder.id}|${e.checksum ?? entryChecksum(e)}`)
        .digest("hex"),
    );
    const missing = entries.flatMap((e, i) => (cache.get(keys[i]) ? [] : [i]));
    if (missing.length) {
      const vecs = await embedder.embed(
        missing.map((i) => {
          const e = entries[i];
          return [e.title, ...(e.aliases ?? []), e.summary, e.body ?? ""].join("\n").slice(0, 4000);
        }),
      );
      missing.forEach((i, j) => cache.set(keys[i], vecs[j]));
      await cache.save();
    }
    return new SemanticIndex(
      entries.map((e) => e.id),
      keys.map((k) => normalize(cache.get(k)!)),
      embedder,
    );
  }

  get size() {
    return this.ids.length;
  }

  async search(query: string, limit = 20): Promise<{ id: string; score: number }[]> {
    const [q] = await this.embedder.embed([query]);
    const qn = normalize(q);
    return this.ids
      .map((id, i) => ({ id, score: dot(qn, this.vectors[i]) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }
}

/**
 * Tìm kiếm lai: gộp xếp hạng BM25 và ngữ nghĩa bằng Reciprocal Rank Fusion.
 * Không có chỉ mục ngữ nghĩa, hoặc mô hình lỗi, thì trả kết quả BM25.
 */
export async function hybridSearch(
  kb: KnowledgeBase,
  query: string,
  opts: {
    semantic?: SemanticIndex | null;
    limit?: number;
    kind?: "entry" | "line";
    packId?: string;
  } = {},
): Promise<SearchHit[]> {
  const limit = opts.limit ?? 10;
  const lexical = kb.search(query, { limit: limit * 3, kind: opts.kind, packId: opts.packId });
  if (!opts.semantic || opts.kind === "line") return lexical.slice(0, limit);
  let semantic: { id: string; score: number }[];
  try {
    semantic = await opts.semantic.search(query, limit * 3);
  } catch (err) {
    console.warn(`[knowledge] tìm ngữ nghĩa lỗi, dùng BM25: ${(err as Error).message}`);
    return lexical.slice(0, limit);
  }
  const K = 60;
  const fused = new Map<string, number>();
  lexical.forEach((h, r) => fused.set(h.id, (fused.get(h.id) ?? 0) + 1 / (K + r + 1)));
  semantic.forEach((h, r) => fused.set(h.id, (fused.get(h.id) ?? 0) + 1 / (K + r + 1)));
  const byId = new Map(lexical.map((h) => [h.id, h]));
  const hits: SearchHit[] = [];
  for (const [id, score] of [...fused].sort((a, b) => b[1] - a[1])) {
    let hit = byId.get(id);
    if (!hit) {
      const e = kb.entry(id);
      const p = kb.packOf(id);
      if (!e || !p || (opts.packId && p.id !== opts.packId)) continue;
      hit = {
        id,
        packId: p.id,
        kind: "entry",
        title: e.title,
        snippet: e.summary,
        tags: e.tags,
        score,
      };
    }
    hits.push({ ...hit, score });
    if (hits.length >= limit) break;
  }
  return hits;
}
