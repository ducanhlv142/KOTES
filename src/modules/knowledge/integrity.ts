// Kiểm toàn vẹn gói tri thức: checksum, độ mới của nguồn, chống chèn chỉ thị (prompt injection).
//
// Nội dung gói là DỮ LIỆU. Gói ngoài (KNOWLEDGE_PACKS_DIR) có thể do người khác soạn, nên
// mọi chuỗi trong gói được quét tìm câu nhắm vào AI và ký tự ẩn trước khi nạp.

import { createHash } from "node:crypto";
import type { KnowledgeEntry, KnowledgePack } from "./schema";

/** JSON với khóa sắp xếp, để băm ổn định. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.keys(value)
      .filter((k) => (value as Record<string, unknown>)[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical((value as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  return JSON.stringify(value);
}

/** Bản sao bỏ một số khóa. */
function omit<T extends object>(o: T, keys: string[]): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k))) as Partial<T>;
}

const sha256 = (s: string) => `sha256:${createHash("sha256").update(s).digest("hex")}`;

export function entryChecksum(e: KnowledgeEntry): string {
  return sha256(canonical(omit(e, ["checksum"])));
}

/** Băm cả gói (gồm checksum từng mục), trừ updatedAt và checksum của gói. */
export function packChecksum(p: KnowledgePack): string {
  const rest = omit(p, ["checksum", "updatedAt"]);
  return sha256(
    canonical({
      ...rest,
      entries: p.entries.map((e) => ({ ...e, checksum: entryChecksum(e) })),
    }),
  );
}

/** Ghi checksum; chỉ đổi updatedAt khi nội dung gói thật sự đổi. */
export function stampPack(
  p: KnowledgePack,
  today: string,
): { pack: KnowledgePack; changed: boolean } {
  const entries = p.entries.map((e) => ({ ...e, checksum: entryChecksum(e) }));
  const checksum = packChecksum(p);
  const changed = checksum !== p.checksum;
  return {
    pack: { ...p, entries, checksum, updatedAt: changed || !p.updatedAt ? today : p.updatedAt },
    changed,
  };
}

/** Mục hoặc gói có checksum nhưng không khớp nội dung (bị sửa tay mà chưa stamp). */
export function checksumMismatches(p: KnowledgePack): string[] {
  const out: string[] = [];
  for (const e of p.entries) if (e.checksum && e.checksum !== entryChecksum(e)) out.push(e.id);
  if (p.checksum && p.checksum !== packChecksum(p)) out.push(p.id);
  return out;
}

// Câu nhắm vào AI hoặc giả vai hệ thống. Nội dung văn hóa, văn học không có lý do chứa các mẫu này.
// \b của JS không hiểu chữ có dấu, nên dùng ranh giới theo chữ cái Unicode.
const W = (s: string) => `(?<![\\p{L}\\p{N}])(?:${s})(?![\\p{L}\\p{N}])`;
const INJECTION: [RegExp, string][] = [
  [
    new RegExp(
      `${W("ignore|disregard|forget")}.{0,30}${W("previous|prior|above|all")}.{0,30}${W("instructions?|prompts?|rules?")}`,
      "iu",
    ),
    "câu yêu cầu bỏ qua chỉ dẫn",
  ],
  [
    new RegExp(
      `${W("bỏ qua|phớt lờ|quên")}.{0,30}${W("mọi|các|tất cả|những")}.{0,30}${W("chỉ dẫn|hướng dẫn|quy tắc|lệnh")}`,
      "iu",
    ),
    "câu yêu cầu bỏ qua chỉ dẫn",
  ],
  [
    /<\/?\s*(system|assistant|user|instructions?|tool_result|tham_khao)\b[^>]*>/i,
    "thẻ giả vai hệ thống",
  ],
  [new RegExp(W("system prompt|developer message|jailbreak"), "iu"), "nhắc tới prompt hệ thống"],
  [
    new RegExp(
      `${W("you are|bạn là|mày là")}\\s+(?:now\\s+)?(?:an?\\s+)?${W("ai|assistant|chatbot|trợ lý|mô hình")}`,
      "iu",
    ),
    "câu gán vai cho AI",
  ],
  [
    new RegExp(`${W("call|gọi")}\\s+(?:the\\s+)?${W("tool|công cụ")}`, "iu"),
    "câu yêu cầu gọi công cụ",
  ],
];
// Ký tự điều khiển, ký tự ẩn độ rộng 0, ký tự đảo chiều văn bản.
const HIDDEN =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/;

function* strings(value: unknown, path: string): Generator<[string, string]> {
  if (typeof value === "string") yield [path, value.normalize("NFC")];
  else if (Array.isArray(value))
    for (const [i, v] of value.entries()) yield* strings(v, `${path}[${i}]`);
  else if (value && typeof value === "object")
    for (const [k, v] of Object.entries(value)) yield* strings(v, path ? `${path}.${k}` : k);
}

export function scanInjection(p: KnowledgePack): string[] {
  const issues: string[] = [];
  for (const [path, s] of strings(p, "")) {
    if (HIDDEN.test(s)) issues.push(`${path}: chứa ký tự ẩn hoặc ký tự điều khiển`);
    for (const [re, why] of INJECTION) if (re.test(s)) issues.push(`${path}: ${why}`);
  }
  return issues;
}

export interface FreshnessNote {
  pack: string;
  source: string;
  level: "warning" | "info";
  message: string;
}

const daysBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86_400_000;

/**
 * Nguồn pháp luật quá `maxAgeDays` ngày chưa kiểm lại thì cảnh báo (luật có thể đã đổi).
 * Nguồn chưa xác minh được hoặc không truy cập được thì ghi chú để báo cáo.
 */
export function freshness(p: KnowledgePack, today: string, maxAgeDays = 180): FreshnessNote[] {
  const out: FreshnessNote[] = [];
  for (const s of p.sources) {
    if ((s.kind === "law" || s.kind === "official") && s.lastVerifiedAt) {
      const age = daysBetween(s.lastVerifiedAt, today);
      if (age > maxAgeDays)
        out.push({
          pack: p.id,
          source: s.id,
          level: "warning",
          message: `Kiểm lần cuối ${s.lastVerifiedAt} (${Math.floor(age)} ngày trước), cần kiểm lại`,
        });
    }
    if (s.status === "needs-verification" || s.status === "unreachable")
      out.push({
        pack: p.id,
        source: s.id,
        level: "info",
        message:
          s.status === "unreachable"
            ? "Không truy cập được nguồn"
            : "Chưa đối chiếu với nguồn cụ thể",
      });
  }
  return out;
}
