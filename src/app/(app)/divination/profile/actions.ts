"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/http";
import { getPlace } from "@/modules/divination/places";

const opt = (s: z.ZodString) => s.or(z.literal("")).transform((v) => v || null);
const schema = z.object({
  fullName: opt(z.string().trim().max(120)),
  birthDate: opt(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  birthTime: opt(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)),
  gender: z.enum(["male", "female", ""]).transform((v) => v || null),
  // Lưu lại dạng JSON chuẩn (tên, tọa độ, múi giờ) đã kiểm tra.
  place: opt(z.string().max(600))
    .refine((v) => !v || Boolean(getPlace(v)), "Nơi sinh không hợp lệ")
    .transform((v) => (v ? JSON.stringify(getPlace(v)) : null)),
});

export async function saveDivinationProfile(fd: FormData): Promise<void> {
  const userId = await requireUserId();
  const data = schema.parse(
    Object.fromEntries(
      ["fullName", "birthDate", "birthTime", "gender", "place"].map((k) => [
        k,
        String(fd.get(k) ?? ""),
      ]),
    ),
  );
  const flags = {
    faceConsent: fd.get("faceConsent") === "on",
    enabled: fd.get("enabled") === "on",
  };
  await db.divinationProfile.upsert({
    where: { userId },
    create: { userId, ...data, ...flags },
    update: { ...data, ...flags },
  });
  revalidatePath("/", "layout");
}
