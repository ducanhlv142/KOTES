import {
  ArrowLeftRight,
  CalendarDays,
  GitFork,
  ListTodo,
  MessageCircle,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";

export type Item = { href: string; label: string; icon: typeof Sun };

export interface NavFlags {
  divination?: boolean;
  ai?: boolean;
}

/** Nhóm điều hướng; dùng chung cho thanh bên và trang "Thêm" trên điện thoại. */
export function navGroups({ divination = true, ai = true }: NavFlags): Item[][] {
  return [
    [
      { href: "/dashboard", label: "Hôm nay", icon: Sun },
      { href: "/calendar", label: "Lịch tháng", icon: CalendarDays },
      { href: "/events", label: "Sự kiện", icon: ListTodo },
    ],
    [
      { href: "/family", label: "Gia đình", icon: Users },
      { href: "/people", label: "Gia phả", icon: GitFork },
    ],
    [
      ...(divination ? [{ href: "/divination", label: "Huyền học", icon: Sparkles }] : []),
      ...(ai ? [{ href: "/assistant", label: "Trợ lý", icon: MessageCircle }] : []),
      { href: "/convert", label: "Đổi ngày", icon: ArrowLeftRight },
    ],
  ];
}
