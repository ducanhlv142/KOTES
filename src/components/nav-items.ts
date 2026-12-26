import {
  ArrowLeftRight,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  GitFork,
  ListTodo,
  MessageCircle,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";

import type { Messages } from "@/i18n/messages";

export type NavKey = keyof Messages["nav"];
export type Item = { href: string; key: NavKey; icon: typeof Sun };

export interface NavFlags {
  divination?: boolean;
  ai?: boolean;
}

/** Nhóm điều hướng; dùng chung cho thanh bên và trang "Thêm" trên điện thoại. */
export function navGroups({ divination = true, ai = true }: NavFlags): Item[][] {
  const groups: Item[][] = [
    [
      { href: "/dashboard", key: "today", icon: Sun },
      { href: "/calendar", key: "calendar", icon: CalendarDays },
      { href: "/events", key: "events", icon: ListTodo },
      ...(divination
        ? [{ href: "/good-days", key: "goodDays" as const, icon: CalendarCheck }]
        : []),
    ],
    [
      { href: "/family", key: "family", icon: Users },
      { href: "/people", key: "people", icon: GitFork },
    ],
    [
      ...(divination ? [{ href: "/divination", key: "divination" as const, icon: Sparkles }] : []),
      ...(ai ? [{ href: "/assistant", key: "assistant" as const, icon: MessageCircle }] : []),
      { href: "/knowledge", key: "knowledge", icon: BookOpen },
      { href: "/convert", key: "convert", icon: ArrowLeftRight },
    ],
  ];
  return groups;
}
