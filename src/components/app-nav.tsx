"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { CalendarDays, LayoutGrid, ListTodo, Plus, Settings, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { navGroups, type Item, type NavFlags } from "@/components/nav-items";
import { useI18n } from "@/i18n/client";
import { BrandMark } from "@/components/brand-mark";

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

/** Nền mục đang chọn trượt tới mục mới thay vì nhảy. */
function useSlidingIndicator(path: string) {
  const nav = useRef<HTMLElement>(null);
  const [box, setBox] = useState<{ top: number; height: number; animate: boolean } | null>(null);
  useLayoutEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>('[aria-current="page"]');
    setBox((prev) =>
      el ? { top: el.offsetTop, height: el.offsetHeight, animate: prev !== null } : null,
    );
  }, [path]);
  return { nav, box };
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
  const { nav, box } = useSlidingIndicator(usePathname());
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
      <aside className="glass sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-white/5 md:flex">
        <Link href="/dashboard" className="group flex items-start gap-3 px-4 pt-5 pb-4">
          <BrandMark
            size={38}
            className="shrink-0 transition-transform duration-300 group-hover:-rotate-6"
          />
          <span className="min-w-0">
            <span className="block text-sm leading-snug font-semibold text-ink">{today.solar}</span>
            <span className="block text-sm leading-snug text-kim">{today.lunar}</span>
          </span>
        </Link>
        <nav ref={nav} className="relative flex-1 overflow-y-auto px-3" aria-label={t.nav.main}>
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-x-3 rounded-lg bg-accent/15 shadow-[inset_2px_0_0_var(--accent),0_0_24px_-8px_rgb(115_87_255/0.6)]",
              box?.animate &&
                "transition-[top,height] duration-300 ease-[cubic-bezier(.2,.8,.2,1)]",
            )}
            style={box ? { top: box.top, height: box.height } : { display: "none" }}
          />
          {navGroups(flags).map((group, i) => (
            <ul key={i} className="border-t border-line py-2">
              {group.map(({ href, key, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active(href) ? "page" : undefined}
                    className={cn(
                      "relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-[15px] text-muted transition-colors hover:bg-paper/70 hover:text-ink",
                      active(href) && "font-semibold text-ink hover:bg-transparent hover:text-ink",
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
              active("/settings") && "bg-accent/15 font-semibold text-ink",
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
        className="glass fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-white/5 pb-[env(safe-area-inset-bottom)] md:hidden"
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
              <span className="press btn-primary flex size-12 items-center justify-center rounded-2xl text-white">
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
                (href === "/more" ? moreActive : active(href)) && "text-accent-ink",
              )}
            >
              <Icon
                className={cn(
                  "size-5 transition-transform duration-300 ease-[cubic-bezier(.34,1.4,.64,1)]",
                  (href === "/more" ? moreActive : active(href)) && "-translate-y-0.5 scale-110",
                )}
                aria-hidden
                strokeWidth={1.9}
              />
              {t.nav[key]}
            </Link>
          ),
        )}
      </nav>
    </>
  );
}
