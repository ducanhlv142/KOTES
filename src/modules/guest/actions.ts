"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, deviceTimezone } from "@/auth";
import { getLocale } from "@/i18n/server";
import { safeNext } from "@/lib/safe-next";
import { clientIp, GUEST_IP, take } from "@/lib/rate-limit";
import { cookieOptions, SESSION_COOKIE } from "@/lib/session-cookie";
import { deleteAccount } from "@/modules/account/service";
import { acceptInvite } from "@/modules/family/service";
import { db } from "@/lib/db";
import { isGuestEmail } from "@/lib/guest";
import { forgetGuest, guestAllowed, openGuestSession, rememberedGuest } from "./cookies";
import { createGuest } from "./service";

/** id người dùng hiện tại, hoặc mở (lại) tài khoản khách; null nếu bị chặn. */
async function enter(name?: string): Promise<string | null> {
  const current = (await auth())?.user?.id;
  if (current) return current;
  if (!guestAllowed) return null;
  const old = await rememberedGuest();
  if (old) {
    await openGuestSession(old.id);
    return old.id;
  }
  if (!take(`guest:${clientIp(await headers())}`, GUEST_IP).ok) return null;
  const guest = await createGuest({
    locale: await getLocale(),
    timezone: (await deviceTimezone()) ?? "Asia/Ho_Chi_Minh",
    name,
  });
  await openGuestSession(guest.id);
  return guest.id;
}

/** "Dùng luôn, không cần đăng nhập". */
export async function startGuestAction(fd: FormData): Promise<void> {
  const next = safeNext(String(fd.get("next") ?? ""));
  if (!(await enter())) redirect(`/signin?error=guest&next=${encodeURIComponent(next)}`);
  redirect(next);
}

/** Vào nhóm gia đình từ link mời mà không cần đăng nhập. */
export async function joinAsGuestAction(token: string, fd: FormData): Promise<void> {
  const name = String(fd.get("name") ?? "")
    .trim()
    .slice(0, 60);
  const userId = await enter(name);
  if (!userId) redirect(`/signin?error=guest&next=${encodeURIComponent(`/join/${token}`)}`);
  if (name)
    await db.user.updateMany({
      where: { id: userId, OR: [{ name: null }, { name: "" }] },
      data: { name },
    });
  const family = await acceptInvite(userId, token);
  redirect(`/family?joined=${encodeURIComponent(family.name)}`);
}

/** Khách thoát hẳn: xóa tài khoản khách và mọi dữ liệu đã nhập. */
export async function exitGuestAction(): Promise<void> {
  const id = (await auth())?.user?.id;
  const user = id ? await db.user.findUnique({ where: { id }, select: { email: true } }) : null;
  if (id && isGuestEmail(user?.email)) await deleteAccount(id);
  await forgetGuest();
  (await cookies()).set(SESSION_COOKIE, "", cookieOptions(0));
  redirect("/signin");
}
