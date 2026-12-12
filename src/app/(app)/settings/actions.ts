"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/http";
import { isValidTimeZone } from "@/core/time/zone";
import { getHoliday } from "@/core/holidays";
import { setHolidayPref } from "@/modules/events/service";

export async function saveDigestAction(fd: FormData): Promise<void> {
  const userId = await requireUserId();
  const channels = z.array(z.enum(["push", "email"])).parse(fd.getAll("channels").map(String));
  const data = {
    daily: fd.get("daily") === "on",
    weekly: fd.get("weekly") === "on",
    channels: JSON.stringify(channels.length ? channels : ["push"]),
  };
  await db.digestPref.upsert({ where: { userId }, create: { userId, ...data }, update: data });
  revalidatePath("/settings");
}

export async function saveTimezoneAction(fd: FormData): Promise<void> {
  const userId = await requireUserId();
  const tz = String(fd.get("timezone") ?? "");
  if (!isValidTimeZone(tz)) return;
  await db.user.update({ where: { id: userId }, data: { timezone: tz } });
  revalidatePath("/", "layout");
}

export async function toggleHolidayAction(fd: FormData): Promise<void> {
  const userId = await requireUserId();
  const key = String(fd.get("key") ?? "");
  if (!getHoliday(key)) return;
  await setHolidayPref(userId, key, fd.get("enabled") === "1");
  revalidatePath("/", "layout");
}

export async function toggleAiAction(fd: FormData): Promise<void> {
  const userId = await requireUserId();
  await db.user.update({ where: { id: userId }, data: { aiEnabled: fd.get("enabled") === "1" } });
  revalidatePath("/", "layout");
}

export async function createIcsTokenAction(): Promise<void> {
  const userId = await requireUserId();
  const { randomBytes } = await import("node:crypto");
  await db.icsToken.create({ data: { userId, token: randomBytes(24).toString("base64url") } });
  revalidatePath("/settings");
}

export async function revokeIcsTokenAction(id: string): Promise<void> {
  const userId = await requireUserId();
  await db.icsToken.deleteMany({ where: { id, userId } });
  revalidatePath("/settings");
}

export async function unlinkTelegramAction(): Promise<void> {
  const userId = await requireUserId();
  await db.telegramLink.deleteMany({ where: { userId } });
  revalidatePath("/", "layout");
}

export async function revokeAppTokenAction(id: string): Promise<void> {
  const userId = await requireUserId();
  await db.apiToken.deleteMany({ where: { id, userId } });
  revalidatePath("/settings");
}
