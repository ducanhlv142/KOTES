import Link from "next/link";
import { Shell } from "@/components/shell";
import { SignOutButton } from "@/components/sign-out-button";
import { getDayInfo } from "@/core/lunar";
import { todayIn } from "@/lib/dates";
import { getI18n } from "@/i18n/server";
import type { SolarDate } from "@/core/lunar";

/** Khung app (thanh bên, thanh dưới) cho cả người đã đăng nhập lẫn khách. */
export async function AppShell({
  children,
  user,
  divination = true,
}: {
  children: React.ReactNode;
  user: { name: string | null; email: string | null; today: SolarDate; ai: boolean } | null;
  divination?: boolean;
}) {
  const { t, cal } = await getI18n();
  const info = getDayInfo(user?.today ?? todayIn());
  const today = {
    solar: `${cal.weekdays[info.weekday]} ${cal.solar(info.solar, false)}`,
    lunar: cal.lunarLabeled(info.lunar),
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
              {t.common.signIn}
            </Link>
          )}
        </div>
      }
    >
      {children}
    </Shell>
  );
}
