import path from "node:path";
import { describe, expect, it } from "vitest";
import { runEval } from "./eval";
import { BUILT_IN_DIR, loadKnowledgeBase } from "./loader";

describe("bộ câu hỏi kiểm định", () => {
  it("đạt ngưỡng truy xuất và mọi đáp án nằm trong mục mong đợi", async () => {
    const { kb } = await loadKnowledgeBase([BUILT_IN_DIR]);
    const r = await runEval(kb, path.join(process.cwd(), "knowledge", "eval", "questions.json"));
    expect(r.questions).toBeGreaterThanOrEqual(30);
    expect(r.answerAccuracy).toBe(1);
    expect(r.recallAt5).toBeGreaterThanOrEqual(r.thresholds.recallAt5);
    expect(r.mrr).toBeGreaterThanOrEqual(r.thresholds.mrr);
  });
});
