"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { isLocale } from "@/core/i18n";
import { LOCALE_COOKIE } from "./server";

/** Đổi ngôn ngữ giao diện: lưu cookie, và lưu vào tài khoản nếu đã đăng nhập. */
export async function setLocaleAction(fd: FormData) {
  const locale = fd.get("locale");
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  const id = (await auth())?.user?.id;
  if (id) await db.user.update({ where: { id }, data: { locale } });
  revalidatePath("/", "layout");
}
