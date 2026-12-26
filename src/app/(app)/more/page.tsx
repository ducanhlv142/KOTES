import Link from "next/link";
import { ChevronRight, Settings } from "lucide-react";
import { navGroups } from "@/components/nav-items";
import { currentUser } from "@/lib/session";
import { divinationEnabled } from "@/modules/divination/page-data";
import { SignOutButton } from "@/components/sign-out-button";
import { displayName } from "@/lib/guest";
import { getI18n } from "@/i18n/server";
import { titleOf } from "@/i18n/server";

export const generateMetadata = titleOf("more");

/** Trên điện thoại: mọi mục không nằm ở thanh dưới. */
export default async function MorePage() {
  const user = await currentUser();
  const { t } = await getI18n();
  const groups = navGroups({ divination: await divinationEnabled(user.id), ai: user.aiEnabled })
    .map((g) => g.filter((i) => !["/dashboard", "/calendar", "/events"].includes(i.href)))
    .filter((g) => g.length > 0);
  groups.push([{ href: "/settings", key: "settings", icon: Settings }]);

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-2xl font-bold">{t.more.title}</h1>
      <p className="mt-1 text-sm text-muted">{displayName(user, t.guest.name)}</p>
      {groups.map((g, i) => (
        <ul key={i} className="mt-5 divide-y divide-line overflow-hidden rounded-xl bg-surface">
          {g.map(({ href, key, icon: Icon }) => (
            <li key={href}>
              <Link href={href} className="flex items-center gap-3 px-4 py-3.5 hover:bg-paper">
                <Icon className="size-5 text-muted" aria-hidden strokeWidth={1.8} />
                <span className="flex-1 font-medium">{t.nav[key]}</span>
                <ChevronRight className="size-4 text-muted" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ))}
      <div className="mt-6 text-sm text-muted">
        {user.guest ? (
          <div className="rounded-xl bg-surface p-4">
            <p>{t.guest.statusHint}</p>
            <Link
              href="/signin"
              className="tap mt-3 inline-block font-semibold text-accent-ink underline underline-offset-4"
            >
              {t.guest.bannerCta}
            </Link>
          </div>
        ) : (
          <SignOutButton />
        )}
      </div>
    </div>
  );
}
