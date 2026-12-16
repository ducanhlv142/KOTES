"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, LayoutGrid, ListTodo, Plus, Settings, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { navGroups, type Item, type NavFlags } from "@/components/nav-items";
import { useI18n } from "@/i18n/client";

export type { NavFlags };

const MOBILE: Item[] = [
  { href: "/dashboard", key: "today", icon: Sun },
  { href: "/calendar", key: "calendarShort", icon: CalendarDays },
  { href: "/events/new", key: "addEvent", icon: Plus },
  { href: "/events", key: "events", icon: ListTodo },
  { href: "/more", key: "more", icon: LayoutGrid },
];

function useActive() {
  const path = usePathname();
  return (href: string) =>
    href === "/events"
      ? path === "/events" || (path.startsWith("/events/") && path !== "/events/new")
      : path === href || path.startsWith(`${href}/`);
}

export function AppNav({
  flags,
  today,
  footer,
}: {
  flags: NavFlags;
  /** Dòng ngày hôm nay dưới tên app, vd "Thứ bảy 12/12, mùng 4 tháng Mười một". */
  today: { solar: string; lunar: string };
  footer?: React.ReactNode;
}) {
  const active = useActive();
  const { t } = useI18n();
  const moreActive = [
    "/family",
    "/people",
    "/divination",
    "/assistant",
    "/convert",
    "/settings",
    "/more",
  ].some((h) => active(h));

  return (
    <>
      {/* Máy tính: thanh bên */}
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-line bg-surface md:flex">
        <Link href="/dashboard" className="block px-5 pt-5 pb-4">
          <span className="block text-2xl font-extrabold tracking-tight text-son">KOTES</span>
          <span className="mt-1 block text-sm leading-snug text-ink">{today.solar}</span>
          <span className="block text-sm leading-snug text-kim">{today.lunar}</span>
        </Link>
        <nav className="flex-1 overflow-y-auto px-3" aria-label={t.nav.main}>
          {navGroups(flags).map((group, i) => (
            <ul key={i} className="border-t border-line py-2">
              {group.map(({ href, key, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active(href) ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-2.5 py-2 text-[15px] text-muted hover:bg-paper hover:text-ink",
                      active(href) &&
                        "bg-son-soft font-semibold text-son hover:bg-son-soft hover:text-son",
                    )}
                  >
                    <Icon
                      className="size-[18px]"
                      aria-hidden
                      strokeWidth={active(href) ? 2.3 : 1.8}
                    />
                    {t.nav[key]}
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </nav>
        <div className="border-t border-line px-3 py-3">
          <Link
            href="/settings"
            aria-current={active("/settings") ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-2.5 py-2 text-[15px] text-muted hover:bg-paper hover:text-ink",
              active("/settings") && "bg-son-soft font-semibold text-son",
            )}
          >
            <Settings className="size-[18px]" aria-hidden strokeWidth={1.8} />
            {t.nav.settings}
          </Link>
          {footer}
        </div>
      </aside>

      {/* Điện thoại: thanh dưới, nút thêm sự kiện ở giữa, chừa vùng an toàn của iPhone */}
      <nav
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        aria-label={t.nav.main}
      >
        {MOBILE.map(({ href, key, icon: Icon }) =>
          href === "/events/new" ? (
            <Link
              key={href}
              href={href}
              aria-label={t.nav[key]}
              className="flex items-center justify-center py-1.5"
            >
              <span className="flex size-12 items-center justify-center rounded-2xl bg-son text-white shadow-[0_6px_16px_-6px_var(--son)]">
                <Icon className="size-6" aria-hidden strokeWidth={2.4} />
              </span>
            </Link>
          ) : (
            <Link
              key={href}
              href={href}
              aria-current={(href === "/more" ? moreActive : active(href)) ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-muted",
                (href === "/more" ? moreActive : active(href)) && "text-son",
              )}
            >
              <Icon className="size-5" aria-hidden strokeWidth={1.9} />
              {t.nav[key]}
            </Link>
          ),
        )}
      </nav>
    </>
  );
}
