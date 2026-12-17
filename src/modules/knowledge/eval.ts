// Bộ câu hỏi kiểm định truy xuất: mỗi câu có mục mong đợi, đáp án và nguồn tham chiếu độc lập.

import { readFile } from "node:fs/promises";
import type { KnowledgeBase } from "./base";

const readJson = async <T>(f: string): Promise<T> => JSON.parse(await readFile(f, "utf8")) as T;

export interface Question {
  id: string;
  question: string;
  /** Mục hoặc câu văn bản phải có trong 5 kết quả đầu. */
  expect: string[];
  /** Chuỗi phải có trong nội dung mục mong đợi (đáp án). */
  answer: string;
  /** Nguồn tham chiếu độc lập để người kiểm đối chiếu đáp án. */
  reference: string;
  kind?: "entry" | "line";
}

function docText(kb: KnowledgeBase, id: string): string {
  const line = /^(k\d\d-[a-z0-9-]+)\.([a-z0-9-]+):(\d+)$/.exec(id);
  if (line) return kb.text(line[1], line[2])?.lines[Number(line[3]) - 1] ?? "";
  const e = kb.entry(id);
  if (!e) return "";
  return [
    e.title,
    e.summary,
    e.body ?? "",
    JSON.stringify(e.data ?? ""),
    ...(e.variants ?? []).map((v) => v.text),
  ].join("\n");
}

export async function runEval(kb: KnowledgeBase, file: string) {
  const { questions, thresholds } = await readJson<{
    questions: Question[];
    thresholds: { recallAt5: number; mrr: number };
  }>(file);
  const rows = questions.map((q) => {
    const hits = kb.search(q.question, { limit: 5, kind: q.kind });
    const ranks = q.expect.map((id) => hits.findIndex((h) => h.id === id));
    const best = Math.min(...ranks.map((r) => (r < 0 ? Infinity : r)));
    const answerOk = q.expect.some((id) =>
      docText(kb, id).toLowerCase().includes(q.answer.toLowerCase()),
    );
    return {
      id: q.id,
      question: q.question,
      rank: best === Infinity ? null : best + 1,
      answerOk,
      top: hits[0]?.id ?? null,
    };
  });
  const n = rows.length;
  const recallAt1 = rows.filter((r) => r.rank === 1).length / n;
  const recallAt5 = rows.filter((r) => r.rank !== null).length / n;
  const mrr = rows.reduce((s, r) => s + (r.rank ? 1 / r.rank : 0), 0) / n;
  const answerAccuracy = rows.filter((r) => r.answerOk).length / n;
  const passed = recallAt5 >= thresholds.recallAt5 && mrr >= thresholds.mrr && answerAccuracy === 1;
  return { questions: n, recallAt1, recallAt5, mrr, answerAccuracy, thresholds, passed, rows };
}
