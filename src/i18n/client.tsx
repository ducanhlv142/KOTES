"use client";

import { createContext, useContext, useMemo } from "react";
import { calendarText, type Locale } from "@/core/i18n";
import type { Messages } from "./messages";

const Ctx = createContext<{ locale: Locale; t: Messages } | null>(null);

export function I18nProvider({
  locale,
  messages,
  children,
}: {
  locale: Locale;
  messages: Messages;
  children: React.ReactNode;
}) {
  return <Ctx.Provider value={{ locale, t: messages }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n cần I18nProvider");
  const cal = useMemo(() => calendarText(v.locale), [v.locale]);
  return { ...v, cal };
}
