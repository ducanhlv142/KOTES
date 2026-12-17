// Chỉ mục tìm kiếm offline: gõ có dấu hay không dấu đều được, xếp hạng BM25.

import type { KnowledgePack } from "./schema";

export interface SearchDoc {
  /** id mục, hoặc "<pack>.<text>:<số dòng>" với dòng văn bản */
  id: string;
  packId: string;
  kind: "entry" | "line";
  title: string;
  snippet: string;
  tags: string[];
}

export interface SearchHit extends SearchDoc {
  score: number;
}

/** Bỏ dấu tiếng Việt, đ → d, chữ thường. */
export function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

export function tokenize(s: string): string[] {
  return fold(s)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 0);
}

interface Posting {
  doc: number;
  tf: number;
}

export class SearchIndex {
  private docs: SearchDoc[] = [];
  private lengths: number[] = [];
  private postings = new Map<string, Posting[]>();
  private exact: string[] = [];

  add(doc: SearchDoc, text: string, weightTitle = 3) {
    const i = this.docs.length;
    this.docs.push(doc);
    const tokens = [
      ...Array.from({ length: weightTitle }, () => tokenize(doc.title)).flat(),
      ...tokenize(doc.tags.join(" ")),
      ...tokenize(text),
    ];
    this.lengths.push(tokens.length);
    this.exact.push(`${doc.title} ${text}`.toLowerCase());
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const [t, n] of tf) {
      const list = this.postings.get(t) ?? [];
      list.push({ doc: i, tf: n });
      this.postings.set(t, list);
    }
  }

  get size() {
    return this.docs.length;
  }

  search(query: string, opts: { limit?: number; packId?: string; kind?: SearchDoc["kind"] } = {}) {
    const terms = [...new Set(tokenize(query))];
    if (!terms.length) return [];
    const N = this.docs.length;
    const avg = this.lengths.reduce((a, b) => a + b, 0) / Math.max(N, 1);
    const k1 = 1.2;
    const b = 0.75;
    const scores = new Map<number, number>();
    const matched = new Map<number, number>();
    for (const t of terms) {
      const list = this.postings.get(t);
      if (!list) continue;
      const idf = Math.log(1 + (N - list.length + 0.5) / (list.length + 0.5));
      for (const { doc, tf } of list) {
        const norm = tf + k1 * (1 - b + (b * this.lengths[doc]) / avg);
        scores.set(doc, (scores.get(doc) ?? 0) + (idf * tf * (k1 + 1)) / norm);
        matched.set(doc, (matched.get(doc) ?? 0) + 1);
      }
    }
    const q = query.trim().toLowerCase();
    const hits: SearchHit[] = [];
    for (const [doc, s] of scores) {
      const d = this.docs[doc];
      if (opts.packId && d.packId !== opts.packId) continue;
      if (opts.kind && d.kind !== opts.kind) continue;
      // Đủ mọi từ thì được ưu tiên; khớp nguyên cụm có dấu thì cộng thêm.
      let score = s * (matched.get(doc)! === terms.length ? 1.5 : 1);
      const exact = q.length > 2 && this.exact[doc].includes(q);
      if (exact) score *= 2;
      // Câu văn bản ngắn nên BM25 dễ đẩy lên cao; khi tìm chung mà không khớp nguyên cụm thì
      // ưu tiên mục giải thích hơn từng câu thơ.
      else if (!opts.kind && d.kind === "line") score *= 0.5;
      hits.push({ ...d, score });
    }
    return hits.sort((a, b) => b.score - a.score).slice(0, opts.limit ?? 20);
  }
}

export function buildIndex(packs: KnowledgePack[]): SearchIndex {
  const idx = new SearchIndex();
  for (const p of packs) {
    for (const e of p.entries) {
      idx.add(
        {
          id: e.id,
          packId: p.id,
          kind: "entry",
          title: e.title,
          snippet: e.summary,
          tags: [...e.tags, ...(e.aliases ?? [])],
        },
        [e.summary, e.body ?? "", ...(e.variants ?? []).map((v) => `${v.region} ${v.text}`)].join(
          "\n",
        ),
      );
    }
    for (const t of p.texts) {
      t.lines.forEach((line, i) => {
        idx.add(
          {
            id: `${p.id}.${t.id}:${i + 1}`,
            packId: p.id,
            kind: "line",
            title: `${t.title}, câu ${i + 1}`,
            snippet: line,
            tags: [],
          },
          line,
          0,
        );
      });
    }
  }
  return idx;
}
