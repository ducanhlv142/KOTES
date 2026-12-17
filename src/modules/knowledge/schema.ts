// Định dạng gói tri thức KOTES (kotes-knowledge-pack, schemaVersion 1).
// Cùng tinh thần với divination-packs: file JSON đặt trong thư mục, không cần build lại app.
//
// Nguyên tắc:
// - Mỗi mục ghi rõ bản chất: số liệu tính toán, quan niệm tín ngưỡng, phong tục, văn bản,
//   quy định pháp luật, thuật ngữ hay phương pháp.
// - Mục lấy từ nguồn phải trỏ tới ít nhất một nguồn trong `sources`; mục KOTES tự viết
//   thì đánh dấu authored = "compiled".
// - Bảng quy tắc (tables) là dữ liệu tra cứu; test đối chiếu chúng với code tính toán.

import { z } from "zod";

export const DOMAINS = {
  K01: "Lịch pháp",
  K02: "Văn hóa và phong tục Việt Nam",
  K03: "Tử Vi Đẩu Số",
  K04: "Bát Tự và Tứ Trụ",
  K05: "Kinh Dịch",
  K06: "Tarot",
  K07: "Phong thủy và xem tuổi",
  K08: "Thần số học",
  K09: "Văn học và tri thức dân gian",
  K10: "Thuật ngữ xem qua hình ảnh",
} as const;
export type Domain = keyof typeof DOMAINS;

export const NATURES = {
  computed: "Số liệu tính toán (thiên văn, lịch pháp)",
  belief: "Quan niệm tín ngưỡng, huyền học",
  custom: "Phong tục, tập quán",
  literature: "Văn bản văn học, dân gian",
  legal: "Quy định pháp luật",
  terminology: "Thuật ngữ",
  method: "Phương pháp, quy tắc lập",
} as const;
export type Nature = keyof typeof NATURES;

const idPart = /^[a-z0-9][a-z0-9-]*$/;
const semver = /^\d+\.\d+\.\d+$/;

export const sourceSchema = z.object({
  id: z.string().regex(idPart).max(60),
  title: z.string().min(1).max(300),
  author: z.string().max(200).optional(),
  publisher: z.string().max(200).optional(),
  year: z.union([z.number().int(), z.string().max(20)]).optional(),
  url: z.string().url().optional(),
  /** Quyền dùng: "public-domain", "law" (văn bản quy phạm), "MIT", "compiled-kotes"… */
  license: z.string().min(1).max(120),
  kind: z.enum(["law", "official", "public-domain-text", "dataset", "reference", "compiled"]),
  note: z.string().max(600).optional(),
});

const sourceRef = z.object({
  ref: z.string().regex(idPart),
  /** Vị trí trong nguồn: điều, khoản, câu số… */
  locator: z.string().max(120).optional(),
});

export const entrySchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9.-]{2,100}$/),
  title: z.string().min(1).max(160),
  summary: z.string().min(1).max(800),
  body: z.string().max(8000).optional(),
  nature: z.enum(Object.keys(NATURES) as [Nature, ...Nature[]]),
  tags: z.array(z.string().max(40)).max(20).default([]),
  /** Vùng miền áp dụng: "toan-quoc", "bac", "trung", "nam" hoặc tên vùng cụ thể. */
  region: z.string().max(60).optional(),
  /** Biến thể theo vùng hay theo gia đình; không phải quy định bắt buộc. */
  variants: z.array(z.object({ region: z.string().max(60), text: z.string().max(800) })).optional(),
  /** Trường phái (với huyền học) khi các phái khác nhau. */
  school: z.string().max(120).optional(),
  authored: z.enum(["source", "compiled"]),
  sources: z.array(sourceRef).default([]),
  /** Dữ liệu có cấu trúc kèm theo (vd: bảng con, danh sách). */
  data: z.unknown().optional(),
});

const textSchema = z.object({
  id: z.string().regex(idPart).max(60),
  title: z.string().min(1).max(200),
  source: z.string().regex(idPart),
  /** Dòng văn bản, đánh số từ 1. */
  lines: z.array(z.string().min(1).max(300)).min(1).max(10000),
});

export const packSchema = z
  .object({
    format: z.literal("kotes-knowledge-pack"),
    schemaVersion: z.literal(1),
    id: z.string().regex(/^k(0[1-9]|10)-[a-z0-9-]{2,40}$/),
    version: z.string().regex(semver),
    domain: z.enum(Object.keys(DOMAINS) as [Domain, ...Domain[]]),
    title: z.string().min(1).max(160),
    description: z.string().max(1200),
    language: z.literal("vi"),
    license: z.string().min(1).max(200),
    sources: z.array(sourceSchema).min(1),
    entries: z.array(entrySchema).default([]),
    /** Bảng quy tắc tra cứu, đối chiếu với code bằng test. */
    tables: z.record(z.string().regex(/^[a-zA-Z0-9-]+$/), z.unknown()).default({}),
    texts: z.array(textSchema).default([]),
  })
  .superRefine((p, ctx) => {
    const ids = new Set<string>();
    const sourceIds = new Set(p.sources.map((s) => s.id));
    if (sourceIds.size !== p.sources.length)
      ctx.addIssue({ code: "custom", message: "Trùng id nguồn trong gói", path: ["sources"] });
    p.entries.forEach((e, i) => {
      if (!e.id.startsWith(`${p.id}.`))
        ctx.addIssue({
          code: "custom",
          message: `id "${e.id}" phải bắt đầu bằng "${p.id}."`,
          path: ["entries", i, "id"],
        });
      if (ids.has(e.id))
        ctx.addIssue({ code: "custom", message: `Trùng id "${e.id}"`, path: ["entries", i, "id"] });
      ids.add(e.id);
      if (e.authored === "source" && e.sources.length === 0)
        ctx.addIssue({
          code: "custom",
          message: `Mục "${e.id}" ghi lấy từ nguồn nhưng không trỏ nguồn nào`,
          path: ["entries", i, "sources"],
        });
      e.sources.forEach((s, j) => {
        if (!sourceIds.has(s.ref))
          ctx.addIssue({
            code: "custom",
            message: `Nguồn "${s.ref}" không có trong gói`,
            path: ["entries", i, "sources", j],
          });
      });
    });
    p.texts.forEach((t, i) => {
      if (!sourceIds.has(t.source))
        ctx.addIssue({
          code: "custom",
          message: `Nguồn "${t.source}" của văn bản không có trong gói`,
          path: ["texts", i, "source"],
        });
    });
  });

export type KnowledgePack = z.infer<typeof packSchema>;
export type KnowledgeEntry = z.infer<typeof entrySchema>;
export type KnowledgeSource = z.infer<typeof sourceSchema>;
export type KnowledgeText = z.infer<typeof textSchema>;

/** So sánh semver: >0 nếu a mới hơn b. */
export function compareVersion(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
}
