import { cache } from "react";
import { cookies, headers } from "next/headers";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { calendarText, isLocale, type Locale } from "@/core/i18n";
import { MESSAGES } from "./messages";

export const LOCALE_COOKIE = "kotes-locale";

export const getLocale = cache(async (): Promise<Locale> => {
  // Cookie (chọn trên máy này) trước, rồi tới cài đặt tài khoản, rồi Accept-Language.
  const c = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(c)) return c;
  const session = await auth().catch(() => null);
  const id = session?.user?.id;
  if (id) {
    const u = await db.user.findUnique({ where: { id }, select: { locale: true } });
    if (isLocale(u?.locale) && u.locale !== "vi") return u.locale;
  }
  const accept = (await headers()).get("accept-language") ?? "";
  for (const part of accept.split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLocale(code)) return code;
  }
  return "vi";
});

export async function getI18n() {
  const locale = await getLocale();
  return { locale, t: MESSAGES[locale], cal: calendarText(locale) };
}

/** generateMetadata cho tiêu đề trang theo ngôn ngữ. */
export function titleOf(key: keyof (typeof MESSAGES)["vi"]["meta"]) {
  return async () => ({ title: (await getI18n()).t.meta[key] });
}
