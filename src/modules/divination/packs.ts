// Gói dữ liệu JSON (Đợt 4): thêm hệ bói mới bằng file JSON trong thư mục `divination-packs/`
// (hoặc DIVINATION_PACKS_DIR), không cần build lại app. File sai định dạng bị bỏ qua và ghi log.

import { z } from "zod";
import { getDate, getText } from "./fields";
import type { DivinationSystem } from "./types";

const base = {
  format: z.literal("kotes-divination-pack"),
  version: z.literal(1),
  id: z.string().regex(/^[a-z0-9-]{2,40}$/),
  name: z.string().min(1).max(80),
  nameEn: z.string().max(80).default(""),
  origin: z.string().max(120),
  category: z.enum(["calendar", "astrology", "cards", "casting", "numerology"]),
  purposes: z.array(z.enum(["love", "work", "day", "self", "general"])).min(1),
  summary: z.string().max(400),
  dataSource: z.string().max(400),
  aiFocus: z.string().max(600).optional(),
};

const drawPack = z.object({
  ...base,
  type: z.literal("draw"),
  /** Các kiểu rút: số lá → tên vị trí */
  spreads: z
    .array(z.object({ label: z.string(), positions: z.array(z.string()).min(1).max(12) }))
    .min(1)
    .max(6),
  allowReversed: z.boolean().default(false),
  items: z
    .array(
      z.object({
        id: z.string().max(40),
        name: z.string().max(80),
        meaning: z.string().max(300),
        reversed: z.string().max(300).optional(),
      }),
    )
    .min(2)
    .max(200),
});

const dateTablePack = z.object({
  ...base,
  type: z.literal("dateTable"),
  /** Khoảng ngày dương MM-DD (bao gồm hai đầu); được phép vắt qua năm mới, vd 12-24 → 01-20. */
  entries: z
    .array(
      z.object({
        from: z.string().regex(/^\d{2}-\d{2}$/),
        to: z.string().regex(/^\d{2}-\d{2}$/),
        name: z.string().max(80),
        meaning: z.string().max(400),
      }),
    )
    .min(1)
    .max(100),
});

export const packSchema = z.discriminatedUnion("type", [drawPack, dateTablePack]);
export type Pack = z.infer<typeof packSchema>;

const mmdd = (m: number, d: number) => m * 100 + d;
const parse = (s: string) => Number(s.slice(0, 2)) * 100 + Number(s.slice(3));

export function packToSystem(p: Pack): DivinationSystem {
  const common = {
    id: `pack-${p.id}`,
    name: p.name,
    nameEn: p.nameEn,
    category: p.category,
    purposes: p.purposes,
    origin: p.origin,
    summary: p.summary,
    dataSource: `${p.dataSource} (gói dữ liệu JSON)`,
    aiFocus: p.aiFocus,
  };
  if (p.type === "draw") {
    return {
      ...common,
      mode: "draw",
      fields: [
        {
          name: "spread",
          type: "select",
          label: "Kiểu rút",
          options: p.spreads.map((s, i) => ({ value: String(i), label: s.label })),
          default: "0",
        },
        { name: "question", type: "text", label: "Câu hỏi (không bắt buộc)", maxLength: 300 },
      ],
      compute(input, { rng }) {
        const spread = p.spreads[Number(getText(input, "spread"))] ?? p.spreads[0];
        const cards = rng
          .shuffle(p.items)
          .slice(0, spread.positions.length)
          .map((it, i) => {
            const reversed = p.allowReversed && Boolean(it.reversed) && rng.next() < 0.5;
            return {
              id: `${p.id}-${it.id}`,
              name: it.name,
              position: spread.positions[i],
              reversed,
              keywords: reversed ? it.reversed! : it.meaning,
            };
          });
        return {
          title: spread.label,
          summary: getText(input, "question") || undefined,
          cards,
          sections: [
            {
              heading: p.name,
              items: cards.map((c) => ({
                label: c.position,
                value: `${c.name}${c.reversed ? " (ngược)" : ""}`,
                note: c.keywords,
              })),
            },
          ],
        };
      },
    };
  }
  return {
    ...common,
    mode: "compute",
    fields: [
      { name: "birthDate", type: "date", label: "Ngày sinh", required: true, profile: "birthDate" },
    ],
    compute(input) {
      const d = getDate(input, "birthDate")!;
      const v = mmdd(d.month, d.day);
      const hit = p.entries.find((e) => {
        const a = parse(e.from);
        const b = parse(e.to);
        return a <= b ? v >= a && v <= b : v >= a || v <= b;
      });
      return {
        title: hit?.name ?? "Không có trong bảng",
        summary: hit?.meaning,
        sections: hit
          ? [
              {
                heading: p.name,
                items: [
                  {
                    label: `${hit.from.replace("-", "/")} – ${hit.to.replace("-", "/")}`,
                    value: hit.name,
                    note: hit.meaning,
                  },
                ],
              },
            ]
          : [],
      };
    },
  };
}

/** Đọc mọi gói trong thư mục (chỉ chạy phía server). */
export async function loadPacks(
  dir: string,
): Promise<{ systems: DivinationSystem[]; errors: string[] }> {
  const { readdir, readFile } = await import("node:fs/promises");
  const path = await import("node:path");
  const systems: DivinationSystem[] = [];
  const errors: string[] = [];
  let files: string[] = [];
  try {
    files = (await readdir(dir)).filter((f) => f.endsWith(".json"));
  } catch {
    return { systems, errors };
  }
  for (const f of files) {
    try {
      const r = packSchema.safeParse(JSON.parse(await readFile(path.join(dir, f), "utf8")));
      if (r.success) systems.push(packToSystem(r.data));
      else errors.push(`${f}: ${r.error.issues[0].path.join(".")} ${r.error.issues[0].message}`);
    } catch (err) {
      errors.push(`${f}: ${(err as Error).message}`);
    }
  }
  return { systems, errors };
}
