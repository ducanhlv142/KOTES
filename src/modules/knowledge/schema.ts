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
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const checksum = z.string().regex(/^sha256:[0-9a-f]{64}$/);

/** Giấy phép được chấp nhận. Nguồn có giấy phép khác bị từ chối khi kiểm. */
export const LICENSES = {
  "public-domain": "Phạm vi công cộng",
  law: "Văn bản quy phạm pháp luật (không thuộc đối tượng bảo hộ quyền tác giả)",
  MIT: "MIT",
  "CC0-1.0": "CC0 1.0",
  "CC-BY-4.0": "CC BY 4.0",
  "compiled-kotes": "KOTES tự biên soạn",
  reference: "Chỉ tham khảo phương pháp; không phân phối nội dung nguồn",
} as const;

/** Trạng thái xác minh nguồn. */
export const SOURCE_STATUS = {
  verified: "Đã đối chiếu với nguồn vào ngày lastVerifiedAt",
  "needs-verification": "Chưa đối chiếu được với một nguồn cụ thể",
  unreachable: "Không truy cập được nguồn lần kiểm gần nhất",
  "not-applicable":
    "Tác phẩm truyền thống hoặc nội dung tự soạn, không có tài liệu trực tuyến để đối chiếu",
} as const;

/** Độ tin cậy của một mục. */
export const CONFIDENCE = {
  verified: "Có test đối chiếu với code tính toán hoặc văn bản gốc",
  sourced: "Lấy từ nguồn nêu rõ, chưa kiểm độc lập",
  disputed: "Các trường phái khác nhau; đã ghi trường phái",
  unverified: "KOTES biên soạn, chưa xác minh",
} as const;

/** Tình trạng rà soát. */
export const REVIEW = {
  "expert-reviewed": "Đã có người có chuyên môn rà soát",
  "machine-checked": "Đã kiểm bằng test tự động",
  unreviewed: "Chưa rà soát",
} as const;

export const sourceSchema = z.object({
  id: z.string().regex(idPart).max(60),
  title: z.string().min(1).max(300),
  author: z.string().max(200).optional(),
  publisher: z.string().max(200).optional(),
  year: z.union([z.number().int(), z.string().max(20)]).optional(),
  url: z.string().url().optional(),
  /** Quyền dùng: "public-domain", "law" (văn bản quy phạm), "MIT", "compiled-kotes"… */
  license: z.enum(Object.keys(LICENSES) as [keyof typeof LICENSES, ...(keyof typeof LICENSES)[]]),
  licenseNote: z.string().max(300).optional(),
  kind: z.enum(["law", "official", "public-domain-text", "dataset", "reference", "compiled"]),
  /** Được phép phân phối nội dung lấy từ nguồn này hay không. */
  distributable: z.boolean(),
  /** primary: văn bản gốc; secondary: bản sao, tin bài; compiled: tự tổng hợp. */
  authority: z.enum(["primary", "secondary", "compiled"]),
  status: z.enum(
    Object.keys(SOURCE_STATUS) as [keyof typeof SOURCE_STATUS, ...(keyof typeof SOURCE_STATUS)[]],
  ),
  jurisdiction: z.string().max(10).optional(),
  publishedAt: isoDate.optional(),
  effectiveAt: isoDate.optional(),
  retrievedAt: isoDate.optional(),
  lastVerifiedAt: isoDate.optional(),
  verificationNote: z.string().max(600).optional(),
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
  /** Tên gọi khác, để tìm kiếm. */
  aliases: z.array(z.string().max(80)).max(20).optional(),
  confidence: z.enum(
    Object.keys(CONFIDENCE) as [keyof typeof CONFIDENCE, ...(keyof typeof CONFIDENCE)[]],
  ),
  review: z.enum(Object.keys(REVIEW) as [keyof typeof REVIEW, ...(keyof typeof REVIEW)[]]),
  /** Với mục pháp luật: phạm vi áp dụng (mã quốc gia) và ngày có hiệu lực. */
  jurisdiction: z.string().max(10).optional(),
  effectiveAt: isoDate.optional(),
  /** Dữ liệu có cấu trúc kèm theo (vd: bảng con, danh sách). */
  data: z.unknown().optional(),
  /** sha256 của nội dung mục (không gồm chính trường này), do `pnpm knowledge stamp` ghi. */
  checksum: checksum.optional(),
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
    /** Ngày nội dung gói đổi lần cuối và sha256 toàn gói, do `pnpm knowledge stamp` ghi. */
    updatedAt: isoDate.optional(),
    checksum: checksum.optional(),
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
    p.entries.forEach((e, i) => {
      if (e.nature === "legal" && (!e.jurisdiction || !e.effectiveAt))
        ctx.addIssue({
          code: "custom",
          message: `Mục pháp luật "${e.id}" phải có jurisdiction và effectiveAt`,
          path: ["entries", i],
        });
      if (e.confidence === "disputed" && !e.school)
        ctx.addIssue({
          code: "custom",
          message: `Mục "${e.id}" ghi có tranh luận nhưng không nêu trường phái`,
          path: ["entries", i, "school"],
        });
      if (
        e.authored === "compiled" &&
        (e.confidence === "sourced" || e.confidence === "verified") &&
        e.nature !== "computed"
      )
        ctx.addIssue({
          code: "custom",
          message: `Mục tự biên soạn "${e.id}" không được ghi độ tin cậy "${e.confidence}"`,
          path: ["entries", i, "confidence"],
        });
    });
    for (const s of p.sources) {
      if ((s.kind === "law" || s.kind === "official") && !s.lastVerifiedAt)
        ctx.addIssue({
          code: "custom",
          message: `Nguồn pháp luật "${s.id}" phải có lastVerifiedAt`,
          path: ["sources"],
        });
      if (s.status === "verified" && !s.lastVerifiedAt)
        ctx.addIssue({
          code: "custom",
          message: `Nguồn "${s.id}" ghi đã xác minh nhưng thiếu ngày`,
          path: ["sources"],
        });
    }
    p.texts.forEach((t, i) => {
      if (!p.sources.find((s) => s.id === t.source)?.distributable)
        ctx.addIssue({
          code: "custom",
          message: `Văn bản "${t.id}" lấy từ nguồn không được phép phân phối`,
          path: ["texts", i, "source"],
        });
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
