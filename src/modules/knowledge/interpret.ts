// Diễn giải không cần AI và tra tri thức tham khảo cho AI.
// Kết quả bói luôn do code tính; ở đây chỉ ghép lời từ mẫu soạn sẵn và gói tri thức.

import type { DivinationSystem, Reading, ReadingItem } from "@/modules/divination/types";
import type { KnowledgeBase } from "./base";
import type { SearchHit } from "./search";

/** Gói tri thức liên quan tới từng hệ (để tra đúng chỗ). */
export const SYSTEM_PACKS: Record<string, string[]> = {
  "tu-vi": ["k03-tu-vi"],
  "bat-tu": ["k04-bat-tu"],
  "kinh-dich": ["k05-kinh-dich"],
  tarot: ["k06-tarot"],
  "bat-trach": ["k07-phong-thuy"],
  "tuoi-han": ["k07-phong-thuy", "k01-lich-phap"],
  "hop-tuoi": ["k07-phong-thuy"],
  "ngay-tot-xau": ["k07-phong-thuy", "k01-lich-phap"],
  "than-so-hoc": ["k08-than-so"],
  chaldean: ["k08-than-so"],
  "boi-kieu": ["k09-truyen-kieu", "k09-dan-gian"],
  "xin-xam": ["k09-xam-quan-am", "k09-dan-gian"],
  "giai-mong": ["k09-giai-mong", "k09-dan-gian"],
  "chi-tay": ["k10-tuong-hinh"],
  "tuong-mat": ["k10-tuong-hinh"],
  "ba-ca-phe": ["k10-tuong-hinh"],
};

export interface Reference {
  id: string;
  title: string;
  summary: string;
  citation: string;
  /** Mục KOTES tự soạn, chưa xác minh: AI phải nói rõ, không trình bày như sự thật đã kiểm chứng. */
  unverified: boolean;
}

/** Mục tự soạn chưa có test hay nguồn kiểm chứng (kể cả mục ghi khác biệt trường phái). */
function isUnverified(kb: KnowledgeBase, id: string): boolean {
  const e = kb.entry(id);
  return !!e && e.authored === "compiled" && e.confidence !== "verified";
}

/** Tối đa `limit` mục tri thức liên quan tới kết quả, kèm nguồn. */
export function referencesFor(
  kb: KnowledgeBase,
  system: Pick<DivinationSystem, "id" | "name">,
  reading: Reading,
  limit = 3,
): Reference[] {
  const packs = SYSTEM_PACKS[system.id];
  const terms = [
    system.name,
    reading.title,
    ...(reading.cards ?? []).map((c) => c.name),
    ...reading.sections.flatMap((s) => s.items.slice(0, 4).map((i) => i.value)),
  ]
    .join(" ")
    .slice(0, 400);
  const seen = new Set<string>();
  const hits: SearchHit[] = [];
  for (const packId of packs ?? [undefined]) {
    for (const h of kb.search(terms, { limit: 8, packId, kind: "entry" })) {
      if (seen.has(h.id)) continue;
      seen.add(h.id);
      hits.push(h);
    }
  }
  return hits
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((h) => ({
      id: h.id,
      title: h.title,
      summary: h.snippet,
      citation: kb
        .cite(h.id)
        .map((c) => c.text)
        .join("; "),
      unverified: isUnverified(kb, h.id),
    }));
}

const pick = (items: ReadingItem[], tone: "good" | "bad", n: number) =>
  items
    .filter((i) => i.tone === tone)
    .slice(0, n)
    .map((i) => (i.label ? `${i.label}: ${i.value}` : i.value));

const CLOSING = {
  good: "Nhiều dấu hiệu thuận; cứ làm việc đã định, giữ sự chuẩn bị chu đáo.",
  bad: "Có vài điểm cần lưu ý; nên chậm lại một nhịp, bàn với người thân trước khi quyết.",
  mixed: "Thuận và chưa thuận đan xen; chọn việc nhỏ làm trước, việc lớn để dành thời điểm khác.",
  none: "Kết quả mang tính mô tả; hãy đọc như một gợi ý để tự suy ngẫm.",
} as const;

/** Lời diễn giải ghép từ mẫu: tóm tắt, điểm thuận, điểm lưu ý, tri thức tham khảo, gợi ý. */
export function offlineInterpretation(
  kb: KnowledgeBase,
  system: Pick<DivinationSystem, "id" | "name">,
  reading: Reading,
  question?: string,
): string {
  const items = reading.sections.flatMap((s) => s.items);
  const good = pick(items, "good", 3);
  const bad = pick(items, "bad", 3);
  const parts: string[] = [`${system.name}: ${reading.title}.`];
  if (reading.summary) parts.push(reading.summary);
  if (question)
    parts.push(
      `Về điều bạn hỏi ("${question.slice(0, 120)}"), hãy đọc các ý dưới đây như gợi ý tham khảo.`,
    );
  if (reading.cards?.length)
    parts.push(
      reading.cards
        .map(
          (c) =>
            `${c.position ? `${c.position}: ` : ""}${c.name}${c.reversed ? " (ngược)" : ""} — ${c.keywords}`,
        )
        .join("\n"),
    );
  if (good.length) parts.push(`Điểm thuận: ${good.join("; ")}.`);
  if (bad.length) parts.push(`Điểm cần lưu ý: ${bad.join("; ")}.`);
  const refs = referencesFor(kb, system, reading, 2);
  if (refs.length)
    parts.push(
      `Tham khảo:\n${refs.map((r) => `• ${r.title}: ${r.summary}${r.citation ? ` (Nguồn: ${r.citation})` : ""}`).join("\n")}`,
    );
  const key =
    good.length && bad.length ? "mixed" : good.length ? "good" : bad.length ? "bad" : "none";
  parts.push(CLOSING[key]);
  parts.push("Đây là diễn giải soạn sẵn, không dùng AI; chỉ để giải trí và tham khảo.");
  return parts.join("\n\n");
}
