// Phía server: danh sách hệ (dựng sẵn + gói JSON), chạy một lần bói, lưu lịch sử, AI diễn giải.

import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { HttpError, notFound } from "@/lib/http";
import { todayIn } from "@/lib/dates";
import { guardAI, recordUsage } from "@/modules/ai/quota";
import { getKnowledge } from "@/modules/knowledge/loader";
import { offlineInterpretation, referencesFor } from "@/modules/knowledge/interpret";
import { inputSchema } from "./fields";
import { interpret } from "./interpret";
import { loadPacks } from "./packs";
import { BUILT_IN } from "./registry";
import { newSeed, seeded, seedFrom } from "./rng";
import { asksForGambling } from "./safety";
import { TAROT } from "./data/tarot";
import type { DivinationSystem, Reading } from "./types";

let packCache: { at: number; systems: DivinationSystem[] } | null = null;

/** Hệ dựng sẵn + gói JSON (đọc lại thư mục gói mỗi phút, không cần khởi động lại). */
export async function allSystems(): Promise<DivinationSystem[]> {
  if (!packCache || Date.now() - packCache.at > 60_000) {
    const { systems, errors } = await loadPacks(env.DIVINATION_PACKS_DIR);
    for (const e of errors) console.warn(`[divination] Bỏ qua gói ${e}`);
    packCache = { at: Date.now(), systems };
  }
  return [...BUILT_IN, ...packCache.systems];
}

export async function getProfile(userId: string) {
  return db.divinationProfile.findUnique({ where: { userId } });
}

/** Hệ mà người dùng được dùng (tướng mặt chỉ hiện khi đã đồng ý riêng). */
export async function systemsFor(userId: string) {
  const [systems, profile] = await Promise.all([allSystems(), getProfile(userId)]);
  return systems.filter((s) => s.id !== "tuong-mat" || profile?.faceConsent);
}

export async function findSystem(userId: string, id: string) {
  const s = (await systemsFor(userId)).find((x) => x.id === id);
  if (!s) throw notFound("Không có hệ bói này");
  return s;
}

export interface ImageInput {
  mediaType: string;
  base64: string;
}

export async function runReading(
  userId: string,
  systemId: string,
  raw: Record<string, unknown>,
  image?: ImageInput,
) {
  const system = await findSystem(userId, systemId);
  const input = inputSchema(system.fields).parse(raw) as Record<string, unknown>;
  const question =
    typeof input.question === "string"
      ? input.question
      : typeof input.dream === "string"
        ? input.dream
        : "";
  if (question && asksForGambling(question)) {
    throw new HttpError(
      400,
      "KOTES không đưa ra số lô đề, xổ số hay cá cược. Bạn có thể hỏi về ý nghĩa thay vì con số.",
    );
  }
  if (system.fields.some((f) => f.type === "image" && "required" in f && f.required) && !image) {
    throw new HttpError(400, "Cần chọn ảnh");
  }
  const user = await db.user.findUnique({ where: { id: userId }, select: { timezone: true } });
  const timeZone = user?.timezone ?? "Asia/Ho_Chi_Minh";
  const seed = newSeed();
  const reading = system.compute(input, {
    rng: seeded(seed),
    today: todayIn(timeZone),
    now: new Date(),
    timeZone,
  });
  // Không lưu ảnh; đánh dấu đã dùng ảnh để biết khi xem lại.
  const stored = { ...input, ...(image ? { image: "(ảnh không lưu)" } : {}) };
  const row = await db.divinationReading.create({
    data: {
      userId,
      systemId,
      input: JSON.stringify(stored),
      seed,
      result: JSON.stringify(reading),
    },
  });
  let aiText: string | null = null;
  if (system.mode === "ai")
    aiText = (await interpretReading(userId, row.id, { image, question })).text;
  return { id: row.id, reading, aiText, system };
}

/**
 * Diễn giải một lần xem. Có AI thì AI diễn giải (kèm tri thức tham khảo có nguồn) và lưu lại;
 * AI chưa cấu hình, bị tắt hay hết lượt thì trả lời ghép từ mẫu soạn sẵn (không lưu).
 */
export async function interpretReading(
  userId: string,
  readingId: string,
  opts: { image?: ImageInput; question?: string } = {},
): Promise<{ text: string; offline: boolean }> {
  const row = await db.divinationReading.findUnique({ where: { id: readingId } });
  if (!row || row.userId !== userId) throw notFound("Không tìm thấy lần xem này");
  if (row.aiText && !opts.image) return { text: row.aiText, offline: false };
  const system = (await allSystems()).find((s) => s.id === row.systemId);
  if (!system) throw notFound("Hệ bói không còn");
  const question = opts.question ?? (JSON.parse(row.input).question as string | undefined);
  if (question && asksForGambling(question))
    throw new HttpError(400, "KOTES không đưa ra số lô đề, xổ số hay cá cược.");
  const reading = JSON.parse(row.result) as Reading;
  const kb = await getKnowledge();
  let provider;
  try {
    provider = await guardAI(userId);
  } catch (err) {
    // Hệ chỉ chạy bằng AI (xem ảnh, giải mộng tự do) thì không có bản soạn sẵn.
    if (
      system.mode === "ai" ||
      !(err instanceof HttpError) ||
      ![403, 429, 503].includes(err.status)
    )
      throw err;
    return { text: offlineInterpretation(kb, system, reading, question), offline: true };
  }
  const r = await interpret(provider, system, reading, {
    question,
    image: opts.image,
    references: referencesFor(kb, system, reading),
  });
  await recordUsage(userId, "divination", r.usage);
  await db.divinationReading.update({ where: { id: readingId }, data: { aiText: r.text } });
  return { text: r.text, offline: false };
}

export async function listReadings(userId: string, take = 50) {
  return db.divinationReading.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take });
}

export async function getReading(userId: string, id: string) {
  const row = await db.divinationReading.findUnique({ where: { id } });
  if (!row || row.userId !== userId) throw notFound("Không tìm thấy lần xem này");
  return {
    ...row,
    reading: JSON.parse(row.result) as Reading,
    input: JSON.parse(row.input) as Record<string, unknown>,
  };
}

export async function deleteReading(userId: string, id: string) {
  await db.divinationReading.deleteMany({ where: { id, userId } });
}

/** "Lá bài hôm nay": cố định theo người và ngày, không lưu. */
export function dailyCard(userId: string, isoDate: string) {
  const rng = seeded(seedFrom(`${userId}|${isoDate}|tarot`));
  const card = TAROT[rng.int(TAROT.length)];
  const reversed = rng.next() < 0.5;
  return { ...card, reversed, keywords: reversed ? card.rev : card.up };
}
