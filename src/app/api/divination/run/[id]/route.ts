import type { NextRequest } from "next/server";
import { HttpError, handle, requireUserId } from "@/lib/http";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/modules/ai/vision";
import { runReading } from "@/modules/divination/service";
import { DISCLAIMER } from "@/modules/divination/safety";

/** POST multipart: các trường của hệ + "image" (nếu có). Ảnh chỉ chuyển cho AI, không lưu. */
export const POST = handle(
  async (req: NextRequest, ctx: RouteContext<"/api/divination/run/[id]">) => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    const fd = await req.formData().catch(() => {
      throw new HttpError(400, "Dữ liệu gửi lên không hợp lệ");
    });
    const raw: Record<string, unknown> = {};
    let image: { mediaType: string; base64: string } | undefined;
    for (const [k, v] of fd.entries()) {
      if (v instanceof File) {
        if (!v.size) continue;
        if (!(IMAGE_TYPES as readonly string[]).includes(v.type))
          throw new HttpError(400, "Chỉ nhận ảnh JPG, PNG, WEBP hoặc GIF");
        if (v.size > MAX_IMAGE_BYTES) throw new HttpError(400, "Ảnh lớn hơn 5 MB");
        image = {
          mediaType: v.type,
          base64: Buffer.from(await v.arrayBuffer()).toString("base64"),
        };
        raw[k] = "image";
      } else raw[k] = v;
    }
    const r = await runReading(userId, id, raw, image);
    return Response.json({
      id: r.id,
      reading: r.reading,
      aiText: r.aiText,
      disclaimer: DISCLAIMER,
    });
  },
);
