import Link from "next/link";
import { Shell } from "@/components/shell";
import { SignOutButton } from "@/components/sign-out-button";
import { SessionKeepAlive } from "@/components/session-keep-alive";
import { SavedCopyBanner } from "@/components/saved-copy-banner";
import { displayName } from "@/lib/guest";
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
  user: {
    name: string | null;
    email: string | null;
    guest: boolean;
    today: SolarDate;
    aiEnabled: boolean;
  } | null;
  divination?: boolean;
}) {
  const { t, cal } = await getI18n();
  const now = new Date().getTime();
  const info = getDayInfo(user?.today ?? todayIn());
  const today = {
    solar: `${cal.weekdays[info.weekday]} ${cal.solar(info.solar, false)}`,
    lunar: cal.lunarLabeled(info.lunar),
  };
  return (
    <Shell
      flags={{ divination, ai: user?.aiEnabled ?? false }}
      today={today}
      footer={
        <div className="mt-2 border-t border-line px-1 pt-2 text-sm text-muted">
          {user ? (
            <>
              <p className="truncate px-1.5 pb-1 font-medium text-ink">
                {displayName(user, t.guest.name)}
              </p>
              {user.guest ? (
                <Link
                  href="/signin"
                  className="block px-1.5 py-1 font-medium text-accent-ink hover:underline"
                >
                  {t.guest.bannerCta}
                </Link>
              ) : (
                <SignOutButton />
              )}
            </>
          ) : (
            <Link href="/signin" className="py-1 font-medium text-son hover:underline">
              {t.common.signIn}
            </Link>
          )}
        </div>
      }
    >
      <SavedCopyBanner renderedAt={now} />
      {children}
      {user ? <SessionKeepAlive /> : null}
    </Shell>
  );
}
