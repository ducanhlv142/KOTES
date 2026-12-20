import { describe, expect, it } from "vitest";
import { MESSAGES } from "./messages";

type Tree = { [k: string]: string | Tree };
function leaves(o: Tree, prefix = ""): [string, string][] {
  return Object.entries(o).flatMap(([k, v]) =>
    typeof v === "string" ? [[prefix + k, v] as [string, string]] : leaves(v, `${prefix}${k}.`),
  );
}
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("bản dịch giao diện", () => {
  const base = new Map(leaves(MESSAGES.vi as unknown as Tree));
  for (const loc of ["en", "zh", "ja", "ko"] as const) {
    it(`${loc}: đủ khóa, không rỗng, giữ nguyên chỗ điền`, () => {
      const l = new Map(leaves(MESSAGES[loc] as unknown as Tree));
      expect([...l.keys()].sort()).toEqual([...base.keys()].sort());
      for (const [k, v] of l) {
        expect(v.trim(), k).not.toBe("");
        expect(placeholders(v), k).toEqual(placeholders(base.get(k)!));
      }
    });
  }
});
