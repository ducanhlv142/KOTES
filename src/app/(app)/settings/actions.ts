"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cookieOptions, SESSION_COOKIE } from "@/lib/session-cookie";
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

/** Bật/tắt cả một nhóm ngày lễ (luật, truyền thống, phổ biến…). */
export async function toggleHolidayGroupAction(fd: FormData): Promise<void> {
  const userId = await requireUserId();
  const category = String(fd.get("category") ?? "");
  const enabled = fd.get("enabled") === "1";
  const { HOLIDAYS } = await import("@/core/holidays");
  const keys = HOLIDAYS.filter((h) => h.category === category).map((h) => h.key);
  for (const key of keys) await setHolidayPref(userId, key, enabled);
  revalidatePath("/", "layout");
}

const YEAR = 60 * 60 * 24 * 365;

/** Giao diện theo mùa: "auto", "off" hoặc giữ một mùa (lưu cookie, áp dụng ngay). */
export async function setSeasonModeAction(fd: FormData): Promise<void> {
  await requireUserId();
  const { isSeasonId } = await import("@/core/seasons");
  const { SEASON_COOKIE } = await import("@/lib/appearance");
  const mode = String(fd.get("mode") ?? "auto");
  if (mode !== "auto" && mode !== "off" && !isSeasonId(mode)) return;
  (await cookies()).set(SEASON_COOKIE, mode, { path: "/", maxAge: YEAR, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function setEffectsAction(fd: FormData): Promise<void> {
  await requireUserId();
  const { FX_COOKIE } = await import("@/lib/appearance");
  (await cookies()).set(FX_COOKIE, fd.get("enabled") === "1" ? "1" : "0", {
    path: "/",
    maxAge: YEAR,
    sameSite: "lax",
  });
  revalidatePath("/", "layout");
}

/** Tên hiển thị cho người trong nhóm gia đình; để trống thì hiện email. */
export async function saveNameAction(fd: FormData): Promise<void> {
  const id = await requireUserId();
  const name = String(fd.get("name") ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
  await db.user.update({ where: { id }, data: { name: name || null } });
  revalidatePath("/", "layout");
}

export async function signOutOthersAction(): Promise<void> {
  const { signOutOthers } = await import("@/modules/account/service");
  await signOutOthers(await requireUserId(), (await cookies()).get(SESSION_COOKIE)?.value);
  revalidatePath("/settings");
}

export async function deleteAccountAction(): Promise<void> {
  const { deleteAccount } = await import("@/modules/account/service");
  await deleteAccount(await requireUserId());
  (await cookies()).set(SESSION_COOKIE, "", cookieOptions(0));
  redirect("/signin");
}
