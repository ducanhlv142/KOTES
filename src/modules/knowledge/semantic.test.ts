import { describe, expect, it, vi } from "vitest";
import { KnowledgeBase } from "./base";
import {
  hybridSearch,
  memoryVectorCache,
  OpenAICompatibleEmbedder,
  SemanticIndex,
  type Embedder,
} from "./semantic";
import { rawPack, testPack } from "./test-fixtures";

// Embedder giả: vector theo các "khái niệm" có trong chữ, đủ để kiểm cơ chế lai.
const CONCEPTS = [/tết|năm mới|giao thừa/i, /giỗ|người mất|tưởng nhớ/i, /cưới|hôn nhân/i];
class FakeEmbedder implements Embedder {
  readonly id = "fake";
  calls = 0;
  async embed(texts: string[]) {
    this.calls += texts.length;
    return texts.map((t) => CONCEPTS.map((re) => (re.test(t) ? 1 : 0.01)));
  }
}

function kb() {
  const entry = (rawPack().entries as Record<string, unknown>[])[0];
  const k = new KnowledgeBase();
  k.add(
    testPack({
      entries: [
        { ...entry, id: "k02-thu.tet", title: "Tết Nguyên Đán", summary: "Năm mới âm lịch." },
        { ...entry, id: "k02-thu.gio", title: "Ngày giỗ", summary: "Tưởng nhớ người mất." },
        { ...entry, id: "k02-thu.cuoi", title: "Cưới hỏi", summary: "Lễ hôn nhân." },
      ],
    }),
  );
  return k;
}

describe("tìm kiếm ngữ nghĩa", () => {
  it("tìm được theo nghĩa khi không trùng chữ, và dùng lại vector đã tính", async () => {
    const k = kb();
    const emb = new FakeEmbedder();
    const cache = memoryVectorCache();
    const idx = await SemanticIndex.build(k, emb, cache);
    expect(idx.size).toBe(3);
    const hits = await hybridSearch(k, "tưởng nhớ ông bà đã khuất", { semantic: idx });
    expect(hits[0].id).toBe("k02-thu.gio");
    const before = emb.calls;
    await SemanticIndex.build(k, emb, cache);
    expect(emb.calls).toBe(before);
  });

  it("mô hình lỗi thì quay về BM25", async () => {
    const k = kb();
    const emb = new FakeEmbedder();
    const idx = await SemanticIndex.build(k, emb);
    emb.embed = async () => {
      throw new Error("máy chủ tắt");
    };
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const hits = await hybridSearch(k, "cưới hỏi", { semantic: idx });
    expect(hits[0].id).toBe("k02-thu.cuoi");
    warn.mockRestore();
  });

  it("embedder kiểu OpenAI chia lô và thử lại khi lỗi 5xx", async () => {
    let n = 0;
    const fetchMock = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      n++;
      if (n === 1) return new Response("bận", { status: 503 });
      const input = JSON.parse(String(init!.body)).input as string[];
      return Response.json({ data: input.map((_, i) => ({ index: i, embedding: [i, 1] })) });
    });
    const e = new OpenAICompatibleEmbedder("http://localhost:11434/v1", "m", {
      fetch: fetchMock as unknown as typeof fetch,
      batch: 2,
    });
    const out = await e.embed(["a", "b", "c"]);
    expect(out).toHaveLength(3);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(String(fetchMock.mock.calls[0][0])).toBe("http://localhost:11434/v1/embeddings");
  });
});
