"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, CalendarDays, ListTodo, Settings, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/dashboard", label: "Hôm nay", icon: Sun },
  { href: "/calendar", label: "Lịch tháng", icon: CalendarDays },
  { href: "/events", label: "Sự kiện", icon: ListTodo },
  { href: "/convert", label: "Đổi ngày", icon: ArrowLeftRight },
  { href: "/settings", label: "Cài đặt", icon: Settings },
];

export function AppNav({ divination = true }: { divination?: boolean }) {
  const path = usePathname();
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  return (
    <>
      {/* Desktop: thanh trên */}
      <header className="sticky top-0 z-20 hidden border-b border-line bg-paper/90 backdrop-blur md:block">
        <nav className="mx-auto flex max-w-5xl items-center gap-1 px-6 py-3">
          <Link href="/dashboard" className="mr-6 text-lg font-extrabold tracking-tight text-son">
            KOTES
          </Link>
          {[
            ...ITEMS.slice(0, 3),
            { href: "/family", label: "Gia đình" },
            ...(divination ? [{ href: "/divination", label: "Huyền học" }] : []),
            ITEMS[3],
            { href: "/assistant", label: "Trợ lý" },
            ITEMS[4],
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={active(href) ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium text-muted hover:text-ink",
                active(href) && "bg-surface text-ink shadow-[inset_0_-2px_0_var(--son)]",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>

      {/* Mobile: thanh dưới, chừa vùng an toàn của iPhone */}
      <nav
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        aria-label="Điều hướng chính"
      >
        {ITEMS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={active(href) ? "page" : undefined}
            className={cn(
              "flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-muted",
              active(href) && "text-son",
            )}
          >
            <Icon className="size-5" aria-hidden strokeWidth={active(href) ? 2.4 : 1.8} />
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
