// Cài đặt thông báo của người dùng: âm thanh mặc định và nhắc mùng 1/Rằm.

import { z } from "zod";
import { db } from "@/lib/db";
import { isSoundId, SOUND_IDS, type SoundId } from "@/core/sounds";
import type { Channel } from "@/modules/events/schema";
import { DEFAULT_LUNAR_PREF, lunarPrefSchema, type LunarPrefInput } from "./lunar";

export interface NotifyPrefs {
  sound: SoundId;
  lunar: LunarPrefInput;
}

export const notifyPrefsPatchSchema = z
  .object({ sound: z.enum(SOUND_IDS), lunar: lunarPrefSchema })
  .partial();

export async function getNotifyPrefs(userId: string): Promise<NotifyPrefs> {
  const [user, pref] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId }, select: { notifySound: true } }),
    db.lunarReminderPref.findUnique({ where: { userId } }),
  ]);
  return {
    sound: isSoundId(user.notifySound) ? user.notifySound : "default",
    lunar: pref
      ? {
          enabled: pref.enabled,
          days: JSON.parse(pref.days) as (1 | 15)[],
          daysBefore: JSON.parse(pref.daysBefore) as number[],
          timeOfDay: pref.timeOfDay,
          channels: JSON.parse(pref.channels) as Channel[],
          sound: isSoundId(pref.sound) ? pref.sound : null,
        }
      : DEFAULT_LUNAR_PREF,
  };
}

export async function saveNotifyPrefs(
  userId: string,
  patch: z.infer<typeof notifyPrefsPatchSchema>,
): Promise<NotifyPrefs> {
  if (patch.sound)
    await db.user.update({ where: { id: userId }, data: { notifySound: patch.sound } });
  if (patch.lunar) {
    const l = patch.lunar;
    const data = {
      enabled: l.enabled,
      days: JSON.stringify([...l.days].sort((a, b) => a - b)),
      daysBefore: JSON.stringify([...l.daysBefore].sort((a, b) => b - a)),
      timeOfDay: l.timeOfDay,
      channels: JSON.stringify(l.channels),
      sound: l.sound,
    };
    await db.lunarReminderPref.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
  }
  return getNotifyPrefs(userId);
}
