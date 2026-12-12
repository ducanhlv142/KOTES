import Link from "next/link";
import { Shell } from "@/components/shell";
import { SignOutButton } from "@/components/sign-out-button";
import { getDayInfo } from "@/core/lunar";
import { todayIn } from "@/lib/dates";
import { formatLunar, WEEKDAYS } from "@/lib/vi";
import type { SolarDate } from "@/core/lunar";

/** Khung app (thanh bên, thanh dưới) cho cả người đã đăng nhập lẫn khách. */
export function AppShell({
  children,
  user,
  divination = true,
}: {
  children: React.ReactNode;
  user: { name: string | null; email: string | null; today: SolarDate; ai: boolean } | null;
  divination?: boolean;
}) {
  const info = getDayInfo(user?.today ?? todayIn());
  const today = {
    solar: `${WEEKDAYS[info.weekday]} ${info.solar.day}/${info.solar.month}`,
    lunar: `${formatLunar(info.lunar)} âm lịch`,
  };
  return (
    <Shell
      flags={{ divination, ai: user?.ai ?? false }}
      today={today}
      footer={
        <div className="mt-2 border-t border-line px-1 pt-2 text-sm text-muted">
          {user ? (
            <>
              <p className="truncate px-1.5 pb-1 font-medium text-ink">{user.name ?? user.email}</p>
              <SignOutButton />
            </>
          ) : (
            <Link href="/signin" className="py-1 font-medium text-son hover:underline">
              Đăng nhập
            </Link>
          )}
        </div>
      }
    >
      {children}
    </Shell>
  );
}
