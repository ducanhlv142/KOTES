import type { NextRequest } from "next/server";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { handle, HttpError, requireUserId } from "@/lib/http";
import { allSystems, getReading } from "@/modules/divination/service";

/** Biểu tượng KUVKO chính thức (public/brand) dạng data URI để vẽ trong ảnh chia sẻ. */
let symbol: Promise<string> | null = null;
const brandSymbol = () =>
  (symbol ??= readFile(join(process.cwd(), "public/brand/kuvko-symbol-on-dark.svg")).then(
    (b) => `data:image/svg+xml;base64,${b.toString("base64")}`,
  ));

const FONT_DIR = join(process.cwd(), "node_modules/@fontsource/be-vietnam-pro/files");
let fonts: { name: string; data: Buffer; weight: 400 | 800; style: "normal" }[] | null = null;

async function loadFonts() {
  if (!fonts) {
    const f = (subset: string, w: 400 | 800) =>
      readFile(join(FONT_DIR, `be-vietnam-pro-${subset}-${w}-normal.woff`));
    const [l4, v4, l8, v8] = await Promise.all([
      f("latin", 400),
      f("vietnamese", 400),
      f("latin", 800),
      f("vietnamese", 800),
    ]);
    fonts = [
      { name: "BVP", data: l4, weight: 400, style: "normal" },
      { name: "BVPvi", data: v4, weight: 400, style: "normal" },
      { name: "BVP", data: l8, weight: 800, style: "normal" },
      { name: "BVPvi", data: v8, weight: 800, style: "normal" },
    ];
  }
  return fonts;
}

/**
 * GET — ảnh 1080×1350 để chia sẻ kết quả rút bài/gieo quẻ.
 * Chỉ cho hệ rút ngẫu nhiên và không kèm câu hỏi, ngày sinh hay tên.
 */
export const GET = handle(
  async (_req: NextRequest, ctx: RouteContext<"/api/divination/readings/[id]/card">) => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    const row = await getReading(userId, id);
    const system = (await allSystems()).find((s) => s.id === row.systemId);
    if (!system || system.mode !== "draw")
      throw new HttpError(400, "Chỉ chia sẻ được kết quả rút bài, gieo quẻ");
    const cards = (row.reading.cards ?? []).slice(0, 4);
    const logo = await brandSymbol();
    return new ImageResponse(
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background:
            "radial-gradient(900px 600px at 15% -10%, rgba(115,87,255,0.35), transparent 60%), #080B12",
          color: "#f6f6f2",
          padding: 80,
          fontFamily: "BVP, BVPvi",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh trong ImageResponse */}
        <img src={logo} alt="KUVKO" width={83} height={72} />
        <div style={{ fontSize: 36, marginTop: 12, color: "#e3b85c" }}>{system.name}</div>
        <div style={{ fontSize: 64, fontWeight: 800, marginTop: 40, lineHeight: 1.1 }}>
          {row.reading.title}
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 56, gap: 28 }}>
          {cards.map((c) => (
            <div
              key={c.id + (c.position ?? "")}
              style={{
                display: "flex",
                flexDirection: "column",
                background: "#151032",
                border: "1px solid rgba(115,87,255,0.3)",
                borderRadius: 24,
                padding: "28px 36px",
              }}
            >
              {c.position ? (
                <div style={{ fontSize: 28, color: "#9aa1b8" }}>{c.position}</div>
              ) : null}
              <div
                style={{ fontSize: 44, fontWeight: 800 }}
              >{`${c.name}${c.reversed ? " (ngược)" : ""}`}</div>
              <div style={{ fontSize: 30, color: "#d8d6cf", marginTop: 6 }}>{c.keywords}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: "auto", fontSize: 24, color: "#9aa1b8" }}>
          Giải trí và tham khảo
        </div>
      </div>,
      { width: 1080, height: 1350, fonts: await loadFonts() },
    );
  },
);
